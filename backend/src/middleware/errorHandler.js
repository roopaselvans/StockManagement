export const errorHandler = (err, req, res, next) => {
    console.error('Error:', err);

    if (err.name === 'ValidationError') {
        return res.status(400).json({ error: err.message });
    }

    if (err.name === 'UnauthorizedError') {
        return res.status(401).json({ error: 'Unauthorized' });
    }

    if (err.code === 'SQLITE_CONSTRAINT') {
        return res.status(409).json({ error: 'Database constraint violation' });
    }

    res.status(err.status || 500).json({
        error: err.message || 'Internal server error'
    });
};

export const notFound = (req, res) => {
    res.status(404).json({ error: 'Route not found' });
};

