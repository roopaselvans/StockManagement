import express from 'express';
import Notification from '../models/Notification.js';
import { authenticate } from '../middleware/auth.js';
import { requireStaff } from '../middleware/roleCheck.js';

const router = express.Router();

// Get all notifications
router.get('/', authenticate, requireStaff, async (req, res, next) => {
    try {
        const filters = {
            is_read: req.query.is_read === 'true' ? 1 : req.query.is_read === 'false' ? 0 : undefined,
            type: req.query.type,
            limit: req.query.limit || 100
        };
        const notifications = await Notification.getAll(filters);
        res.json(notifications);
    } catch (error) {
        next(error);
    }
});

// Get unread count
router.get('/unread-count', authenticate, requireStaff, async (req, res, next) => {
    try {
        const count = await Notification.getUnreadCount();
        res.json({ count });
    } catch (error) {
        next(error);
    }
});

// Mark as read
router.put('/:id/read', authenticate, requireStaff, async (req, res, next) => {
    try {
        await Notification.markAsRead(req.params.id);
        res.json({ message: 'Notification marked as read' });
    } catch (error) {
        next(error);
    }
});

export default router;

