import express from 'express';
import Material from '../models/Material.js';
import Movement from '../models/Movement.js';
import Notification from '../models/Notification.js';
import { authenticate } from '../middleware/auth.js';
import { requireAdmin, requireStaff } from '../middleware/roleCheck.js';
import { validateMaterial, validateTakeOut } from '../utils/validators.js';
import fileUpload from 'express-fileupload';
import { parseExcelFile } from '../utils/excelParser.js';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const router = express.Router();

// Get all materials
router.get('/', authenticate, requireStaff, async (req, res, next) => {
    try {
        const filters = {
            category: req.query.category,
            search: req.query.search
        };
        const materials = await Material.getAll(filters);
        res.json(materials);
    } catch (error) {
        next(error);
    }
});

// Get single material with movements and verifications
router.get('/:id', authenticate, requireStaff, async (req, res, next) => {
    try {
        const material = await Material.findById(req.params.id);
        if (!material) {
            return res.status(404).json({ error: 'Material not found' });
        }

        const movements = await Movement.getByMaterialId(req.params.id);
        const Verification = (await import('../models/Verification.js')).default;
        const verifications = await Verification.getByMaterialId(req.params.id);

        res.json({
            ...material,
            movements,
            verifications
        });
    } catch (error) {
        next(error);
    }
});

// Create material (admin only)
router.post('/', authenticate, requireAdmin, async (req, res, next) => {
    try {
        const validation = validateMaterial(req.body);
        if (!validation.isValid) {
            return res.status(400).json({ errors: validation.errors });
        }

        const existing = await Material.findByName(req.body.name);
        if (existing) {
            return res.status(409).json({ error: 'Material name already exists' });
        }

        const materialId = await Material.create(req.body);
        const material = await Material.findById(materialId);

        // If initial stock provided, create opening balance movement
        if (req.body.current_balance > 0) {
            await Movement.create({
                material_id: materialId,
                type: 'in',
                quantity: req.body.current_balance,
                reason: 'opening_balance',
                reference: 'Initial stock',
                created_by: req.user.id
            });
        }

        res.status(201).json(material);
    } catch (error) {
        next(error);
    }
});

// Update material (admin only)
router.put('/:id', authenticate, requireAdmin, async (req, res, next) => {
    try {
        const material = await Material.findById(req.params.id);
        if (!material) {
            return res.status(404).json({ error: 'Material not found' });
        }

        const validation = validateMaterial(req.body);
        if (!validation.isValid) {
            return res.status(400).json({ errors: validation.errors });
        }

        const updated = await Material.update(req.params.id, req.body);
        res.json(updated);
    } catch (error) {
        next(error);
    }
});

// Delete material (admin only, soft delete)
router.delete('/:id', authenticate, requireAdmin, async (req, res, next) => {
    try {
        const material = await Material.findById(req.params.id);
        if (!material) {
            return res.status(404).json({ error: 'Material not found' });
        }

        await Material.softDelete(req.params.id);
        res.json({ message: 'Material deleted successfully' });
    } catch (error) {
        next(error);
    }
});

// Take-out stock endpoint
router.post('/:id/take-out', authenticate, requireStaff, async (req, res, next) => {
    try {
        const material = await Material.findById(req.params.id);
        if (!material) {
            return res.status(404).json({ error: 'Material not found' });
        }

        const validation = validateTakeOut(req.body);
        if (!validation.isValid) {
            return res.status(400).json({ errors: validation.errors });
        }

        const { quantity, purpose, reference } = req.body;

        // Validate stock availability
        if (quantity > material.current_balance) {
            return res.status(409).json({
                error: 'Requested quantity exceeds available stock.',
                available: material.current_balance,
                requested: quantity
            });
        }

        // Create movement record
        await Movement.create({
            material_id: req.params.id,
            type: 'out',
            quantity: quantity,
            reason: 'daily_operation',
            reference: `${purpose}${reference ? ': ' + reference : ''}`,
            created_by: req.user.id
        });

        // Update current balance
        const newBalance = material.current_balance - quantity;
        const updatedMaterial = await Material.updateBalance(req.params.id, newBalance);

        // Check for low stock or out of stock
        if (newBalance === 0) {
            await Notification.create({
                material_id: req.params.id,
                type: 'out_of_stock',
                message: `${material.name} is out of stock`
            });
        } else if (newBalance <= material.min_threshold) {
            await Notification.create({
                material_id: req.params.id,
                type: 'low_stock',
                message: `${material.name} is below minimum threshold (${newBalance} ${material.unit} remaining)`
            });
        }

        res.json(updatedMaterial);
    } catch (error) {
        next(error);
    }
});

// Get movements for a material
router.get('/:id/movements', authenticate, requireStaff, async (req, res, next) => {
    try {
        const material = await Material.findById(req.params.id);
        if (!material) {
            return res.status(404).json({ error: 'Material not found' });
        }

        const filters = {
            type: req.query.type,
            startDate: req.query.startDate,
            endDate: req.query.endDate
        };
        const movements = await Movement.getByMaterialId(req.params.id, filters);
        res.json(movements);
    } catch (error) {
        next(error);
    }
});

// Create manual movement (admin only)
router.post('/:id/movement', authenticate, requireAdmin, async (req, res, next) => {
    try {
        const material = await Material.findById(req.params.id);
        if (!material) {
            return res.status(404).json({ error: 'Material not found' });
        }

        const { type, quantity, reason, reference } = req.body;

        if (!type || !['in', 'out', 'adjustment'].includes(type)) {
            return res.status(400).json({ error: 'Valid type is required (in/out/adjustment)' });
        }

        if (!quantity || isNaN(quantity) || quantity <= 0) {
            return res.status(400).json({ error: 'Valid quantity is required' });
        }

        if (!reason) {
            return res.status(400).json({ error: 'Reason is required' });
        }

        // Create movement
        await Movement.create({
            material_id: req.params.id,
            type,
            quantity,
            reason,
            reference: reference || null,
            created_by: req.user.id
        });

        // Update balance
        let newBalance = material.current_balance;
        if (type === 'in') {
            newBalance += quantity;
        } else if (type === 'out') {
            newBalance -= quantity;
            if (newBalance < 0) newBalance = 0;
        } else if (type === 'adjustment') {
            newBalance = quantity; // Adjustment sets the balance directly
        }

        const updatedMaterial = await Material.updateBalance(req.params.id, newBalance);

        // Check for notifications
        if (newBalance === 0) {
            await Notification.create({
                material_id: req.params.id,
                type: 'out_of_stock',
                message: `${material.name} is out of stock`
            });
        } else if (newBalance <= material.min_threshold) {
            await Notification.create({
                material_id: req.params.id,
                type: 'low_stock',
                message: `${material.name} is below minimum threshold (${newBalance} ${material.unit} remaining)`
            });
        } else {
            // Clear existing alerts if stock is normalized
            await Notification.clearAlerts(req.params.id);
        }

        res.json(updatedMaterial);
    } catch (error) {
        next(error);
    }
});

// Excel import endpoint
router.post('/import', authenticate, requireAdmin, fileUpload(), async (req, res, next) => {
    try {
        if (!req.files || !req.files.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        const file = req.files.file;
        const uploadDir = process.env.UPLOAD_DIR || './uploads';
        const filePath = join(uploadDir, `import_${Date.now()}_${file.name}`);

        // Save file
        await file.mv(filePath);

        // Parse and import
        const result = await parseExcelFile(filePath, req.user.id);

        res.json({
            message: 'Import completed',
            success: result.success.length,
            errors: result.errors.length,
            details: result
        });
    } catch (error) {
        next(error);
    }
});

export default router;
