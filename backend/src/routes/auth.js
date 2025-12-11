import express from 'express';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import User from '../models/User.js';
import { authenticate } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/roleCheck.js';

dotenv.config();

const router = express.Router();

// Login
router.post('/login', async (req, res, next) => {
    try {
        console.log('Login attempt:', { username: req.body.username, hasPassword: !!req.body.password });
        const { username, password } = req.body;

        if (!username || !password) {
            console.log('Missing credentials');
            return res.status(400).json({ error: 'Username and password are required' });
        }

        const user = await User.findByUsername(username);
        if (!user) {
            console.log('User not found:', username);
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const isValid = await User.verifyPassword(password, user.password_hash);
        if (!isValid) {
            console.log('Invalid password for user:', username);
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const token = jwt.sign(
            { id: user.id, username: user.username, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
        );

        console.log('Login successful for user:', username);
        res.json({
            token,
            user: {
                id: user.id,
                username: user.username,
                role: user.role
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        next(error);
    }
});

// Get current user
router.get('/me', authenticate, async (req, res, next) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        res.json(user);
    } catch (error) {
        next(error);
    }
});

// Register (admin only)
router.post('/register', authenticate, requireAdmin, async (req, res, next) => {
    try {
        const { username, password, role } = req.body;

        if (!username || !password) {
            return res.status(400).json({ error: 'Username and password are required' });
        }

        if (role && !['admin', 'staff'].includes(role)) {
            return res.status(400).json({ error: 'Invalid role' });
        }

        const existingUser = await User.findByUsername(username);
        if (existingUser) {
            return res.status(409).json({ error: 'Username already exists' });
        }

        const userId = await User.create(username, password, role || 'staff');
        const newUser = await User.findById(userId);

        res.status(201).json(newUser);
    } catch (error) {
        next(error);
    }
});

// Get all users (admin only)
router.get('/users', authenticate, requireAdmin, async (req, res, next) => {
    try {
        const users = await User.getAll();
        res.json(users);
    } catch (error) {
        next(error);
    }
});

// Update user (admin only)
router.put('/users/:id', authenticate, requireAdmin, async (req, res, next) => {
    try {
        const { username, role } = req.body;
        if (!username || !role) {
            return res.status(400).json({ error: 'Username and role are required' });
        }

        const updatedUser = await User.update(req.params.id, req.body);
        res.json(updatedUser);
    } catch (error) {
        next(error);
    }
});

// Delete user (admin only)
router.delete('/users/:id', authenticate, requireAdmin, async (req, res, next) => {
    try {
        if (parseInt(req.params.id) === req.user.id) {
            return res.status(400).json({ error: 'Cannot delete yourself' });
        }

        await User.delete(req.params.id);
        res.json({ message: 'User deleted successfully' });
    } catch (error) {
        next(error);
    }
});

export default router;

