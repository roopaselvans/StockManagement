import express from 'express';
import Material from '../models/Material.js';
import Movement from '../models/Movement.js';
import Verification from '../models/Verification.js';
import { authenticate } from '../middleware/auth.js';
import { requireStaff } from '../middleware/roleCheck.js';
import { generateCSV, generatePDF } from '../utils/pdfGenerator.js';

const router = express.Router();

// Available stock report
router.get('/available-stock', authenticate, requireStaff, async (req, res, next) => {
    try {
        const materials = await Material.getAll();
        const format = req.query.format || 'json';

        if (format === 'csv') {
            const date = new Date().toISOString().split('T')[0];
            const filename = `${date}_available-stock.csv`;
            const csv = generateCSV(materials, ['id', 'name', 'category', 'unit', 'current_balance', 'min_threshold']);
            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            return res.send(csv);
        }

        if (format === 'pdf') {
            const date = new Date().toISOString().split('T')[0];
            const filename = `${date}_available-stock.pdf`;
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            generatePDF(materials, 'Available Stock Report', res);
            return;
        }

        res.json(materials);
    } catch (error) {
        next(error);
    }
});

// Low stock report
router.get('/low-stock', authenticate, requireStaff, async (req, res, next) => {
    try {
        const materials = await Material.getLowStock();
        const format = req.query.format || 'json';

        if (format === 'csv') {
            const date = new Date().toISOString().split('T')[0];
            const filename = `${date}_low-stock.csv`;
            const csv = generateCSV(materials, ['id', 'name', 'category', 'unit', 'current_balance', 'min_threshold']);
            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            return res.send(csv);
        }

        if (format === 'pdf') {
            const date = new Date().toISOString().split('T')[0];
            const filename = `${date}_low-stock.pdf`;
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            generatePDF(materials, 'Low Stock Report', res);
            return;
        }

        res.json(materials);
    } catch (error) {
        next(error);
    }
});

// Out of stock report
router.get('/out-of-stock', authenticate, requireStaff, async (req, res, next) => {
    try {
        const materials = await Material.getOutOfStock();
        const format = req.query.format || 'json';

        if (format === 'csv') {
            const date = new Date().toISOString().split('T')[0];
            const filename = `${date}_out-of-stock.csv`;
            const csv = generateCSV(materials, ['id', 'name', 'category', 'unit']);
            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            return res.send(csv);
        }

        if (format === 'pdf') {
            const date = new Date().toISOString().split('T')[0];
            const filename = `${date}_out-of-stock.pdf`;
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            generatePDF(materials, 'Out of Stock Report', res);
            return;
        }

        res.json(materials);
    } catch (error) {
        next(error);
    }
});

// Purchase value summary
router.get('/purchase-value', authenticate, requireStaff, async (req, res, next) => {
    try {
        const materials = await Material.getAll();
        const totalValue = materials.reduce((sum, m) => sum + (m.current_balance * m.purchase_price), 0);

        const summary = {
            total_materials: materials.length,
            total_value: totalValue,
            materials: materials.map(m => ({
                name: m.name,
                quantity: m.current_balance,
                unit_price: m.purchase_price,
                total_value: m.current_balance * m.purchase_price
            }))
        };

        const format = req.query.format || 'json';

        if (format === 'csv') {
            const date = new Date().toISOString().split('T')[0];
            const filename = `${date}_purchase-value.csv`;
            const csv = generateCSV(summary.materials, ['name', 'quantity', 'unit_price', 'total_value']);
            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            return res.send(csv);
        }

        if (format === 'pdf') {
            const date = new Date().toISOString().split('T')[0];
            const filename = `${date}_purchase-value.pdf`;
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            generatePDF(summary.materials, 'Purchase Value Summary', res);
            return;
        }

        res.json(summary);
    } catch (error) {
        next(error);
    }
});

// Sales report
router.get('/sales', authenticate, requireStaff, async (req, res, next) => {
    try {
        const period = req.query.period || 'daily';
        const startDate = req.query.startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
        const endDate = req.query.endDate || new Date().toISOString();

        const report = await Movement.getSalesReport(startDate, endDate, period);
        const format = req.query.format || 'json';

        if (format === 'csv') {
            const date = new Date().toISOString().split('T')[0];
            const filename = `${date}_sales-report.csv`;
            const csv = generateCSV(report, ['period', 'total_quantity', 'transaction_count']);
            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            return res.send(csv);
        }

        if (format === 'pdf') {
            const date = new Date().toISOString().split('T')[0];
            const filename = `${date}_sales-report.pdf`;
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            generatePDF(report, 'Sales Report', res);
            return;
        }

        res.json(report);
    } catch (error) {
        next(error);
    }
});

// Verification report
router.get('/verifications', authenticate, requireStaff, async (req, res, next) => {
    try {
        const filters = {
            startDate: req.query.startDate,
            endDate: req.query.endDate,
            limit: req.query.limit || 1000
        };
        const verifications = await Verification.getAll(filters);
        const format = req.query.format || 'json';

        if (format === 'csv') {
            const date = new Date().toISOString().split('T')[0];
            const filename = `${date}_verifications.csv`;
            const csv = generateCSV(verifications, ['created_at', 'material_name', 'employee_name', 'verified_quantity', 'discrepancy', 'remarks']);
            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            return res.send(csv);
        }

        if (format === 'pdf') {
            const date = new Date().toISOString().split('T')[0];
            const filename = `${date}_verifications.pdf`;
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            generatePDF(verifications, 'Verification Report', res);
            return;
        }

        res.json(verifications);
    } catch (error) {
        next(error);
    }
});

// Movement history
router.get('/movements', authenticate, requireStaff, async (req, res, next) => {
    try {
        const filters = {
            type: req.query.type,
            reason: req.query.reason,
            startDate: req.query.startDate,
            endDate: req.query.endDate,
            limit: req.query.limit || 1000
        };
        const movements = await Movement.getAll(filters);
        const format = req.query.format || 'json';

        if (format === 'csv') {
            const date = new Date().toISOString().split('T')[0];
            const filename = `${date}_movements.csv`;
            const csv = generateCSV(movements, ['created_at', 'material_name', 'type', 'quantity', 'reason', 'created_by_name']);
            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            return res.send(csv);
        }

        if (format === 'pdf') {
            const date = new Date().toISOString().split('T')[0];
            const filename = `${date}_movements.pdf`;
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            generatePDF(movements, 'Movement History', res);
            return;
        }

        res.json(movements);
    } catch (error) {
        next(error);
    }
});

export default router;

