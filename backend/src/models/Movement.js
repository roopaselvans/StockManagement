import db from '../config/database.js';

class Movement {
    async create(data) {
        const { material_id, type, quantity, reason, reference, created_by } = data;
        const result = await db.run(
            `INSERT INTO movements (material_id, type, quantity, reason, reference, created_by)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [material_id, type, quantity, reason, reference || null, created_by]
        );
        return result.lastID;
    }

    async getByMaterialId(materialId, filters = {}) {
        let query = 'SELECT m.*, u.username as created_by_name FROM movements m LEFT JOIN users u ON m.created_by = u.id WHERE m.material_id = ?';
        const params = [materialId];

        if (filters.type) {
            query += ' AND m.type = ?';
            params.push(filters.type);
        }

        if (filters.startDate) {
            query += ' AND m.created_at >= ?';
            params.push(filters.startDate);
        }

        if (filters.endDate) {
            query += ' AND m.created_at <= ?';
            params.push(filters.endDate);
        }

        query += ' ORDER BY m.created_at DESC';
        return await db.all(query, params);
    }

    async getAll(filters = {}) {
        let query = `SELECT m.*, mat.name as material_name, mat.category, u.username as created_by_name 
                     FROM movements m 
                     LEFT JOIN materials mat ON m.material_id = mat.id 
                     LEFT JOIN users u ON m.created_by = u.id 
                     WHERE mat.deleted_at IS NULL`;
        const params = [];

        if (filters.type) {
            query += ' AND m.type = ?';
            params.push(filters.type);
        }

        if (filters.reason) {
            query += ' AND m.reason = ?';
            params.push(filters.reason);
        }

        if (filters.startDate) {
            query += ' AND m.created_at >= ?';
            params.push(filters.startDate);
        }

        if (filters.endDate) {
            query += ' AND m.created_at <= ?';
            params.push(filters.endDate);
        }

        query += ' ORDER BY m.created_at DESC LIMIT ?';
        params.push(filters.limit || 1000);
        return await db.all(query, params);
    }

    async getSalesReport(startDate, endDate, period = 'daily') {
        let dateFormat = "date(m.created_at)";
        if (period === 'weekly') {
            dateFormat = "strftime('%Y-W%W', m.created_at)";
        } else if (period === 'monthly') {
            dateFormat = "strftime('%Y-%m', m.created_at)";
        }

        return await db.all(
            `SELECT ${dateFormat} as period, 
                    SUM(m.quantity) as total_quantity,
                    COUNT(*) as transaction_count
             FROM movements m
             WHERE m.type = 'out' AND m.reason = 'sale'
             AND m.created_at >= ? AND m.created_at <= ?
             GROUP BY period
             ORDER BY period DESC`,
            [startDate, endDate]
        );
    }
}

export default new Movement();

