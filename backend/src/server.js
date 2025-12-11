import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { errorHandler, notFound } from './middleware/errorHandler.js';

// Routes
import authRoutes from './routes/auth.js';
import materialsRoutes from './routes/materials.js';
import verificationsRoutes from './routes/verifications.js';
import reportsRoutes from './routes/reports.js';
import notificationsRoutes from './routes/notifications.js';

dotenv.config();

const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'Server is running' });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/materials', materialsRoutes);
app.use('/api/verifications', verificationsRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/notifications', notificationsRoutes);

// API 404 handler
app.use('/api/*', notFound);

// Serve static files from frontend
const frontendPath = join(__dirname, '../../frontend');
console.log('Serving static files from:', frontendPath);
app.use(express.static(frontendPath));

// Fallback to index.html for SPA routes (must be last, after static files)
app.get('*', (req, res) => {
    res.sendFile(join(frontendPath, 'index.html'));
});

// Error handling (must be last)
app.use(errorHandler);

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Frontend available at http://localhost:${PORT}`);
});
