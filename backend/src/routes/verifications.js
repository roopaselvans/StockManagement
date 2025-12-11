import express from 'express';
import Verification from '../models/Verification.js';
import Material from '../models/Material.js';
import Movement from '../models/Movement.js';
import Notification from '../models/Notification.js';
import { authenticate } from '../middleware/auth.js';
import { requireStaff, requireAdmin } from '../middleware/roleCheck.js';
import { validateVerification } from '../utils/validators.js';

const router = express.Router();

// Create verification
router.post('/', authenticate, requireStaff, async (req, res, next) => {
    try {
        const validation = validateVerification(req.body);
        if (!validation.isValid) {
            return res.status(400).json({ errors: validation.errors });
        }

        const material = await Material.findById(req.body.material_id);
        if (!material) {
            return res.status(404).json({ error: 'Material not found' });
        }

        console.log('Creating verification:', { ...req.body, created_by: req.user.id });

        const result = await Verification.create({
            ...req.body,
            created_by: req.user.id
        });

        console.log('Verification created:', result);

        // If there's a discrepancy, create adjustment movement
        if (result.discrepancy !== 0) {
            console.log('Processing discrepancy adjustment...');
            try {
                await Movement.create({
                    material_id: req.body.material_id,
                    type: 'adjustment',
                    quantity: req.body.verified_quantity,
                    reason: 'verification_discrepancy',
                    reference: `Verification by ${req.body.employee_name} (ID: ${req.body.employee_id})`,
                    created_by: req.user.id
                });
                console.log('Adjustment movement created');
            } catch (err) {
                console.error('Error creating movement:', err);
                throw err;
            }

            // Update material balance
            try {
                await Material.updateBalance(req.body.material_id, req.body.verified_quantity);
                console.log('Material balance updated');
            } catch (err) {
                console.error('Error updating balance:', err);
                throw err;
            }

            // Check for notifications
            try {
                if (req.body.verified_quantity === 0) {
                    await Notification.create({
                        material_id: req.body.material_id,
                        type: 'out_of_stock',
                        message: `${material.name} is out of stock`
                    });
                } else if (req.body.verified_quantity <= material.min_threshold) {
                    await Notification.create({
                        material_id: req.body.material_id,
                        type: 'low_stock',
                        message: `${material.name} is below minimum threshold (${req.body.verified_quantity} ${material.unit} remaining)`
                    });
                } else {
                    // Clear existing alerts if stock is normalized
                    await Notification.clearAlerts(req.body.material_id);
                }
            } catch (err) {
                console.error('Error creating notification:', err);
                // Don't fail the whole request for a notification error, just log it
            }
        }

        const verification = await Verification.getByMaterialId(req.body.material_id);
        res.status(201).json(verification[0]);
    } catch (error) {
        console.error('Verification creation error:', error);
        if (error.code === 'SQLITE_CONSTRAINT') {
            return res.status(400).json({ error: 'Database constraint violation. Please check input data.' });
        }
        next(error);
    }
});

// Get all verifications
router.get('/', authenticate, requireStaff, async (req, res, next) => {
    try {
        const filters = {
            material_id: req.query.material_id,
            startDate: req.query.startDate,
            endDate: req.query.endDate,
            limit: req.query.limit
        };
        const verifications = await Verification.getAll(filters);
        res.json(verifications);
    } catch (error) {
        next(error);
    }
});

// Delete verification (admin only)
router.delete('/:id', authenticate, requireAdmin, async (req, res, next) => {
    try {
        const verification = await Verification.getById(req.params.id);
        if (!verification) {
            return res.status(404).json({ error: 'Verification not found' });
        }

        await Verification.delete(req.params.id);
        res.json({ message: 'Verification deleted successfully' });
    } catch (error) {
        next(error);
    }
});

export default router;

