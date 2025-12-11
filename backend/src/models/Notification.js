import db from '../config/database.js';

class Notification {
    async create(data) {
        const { material_id, type, message } = data;
        const result = await db.run(
            'INSERT INTO notifications (material_id, type, message) VALUES (?, ?, ?)',
            [material_id, type, message]
        );
        return result.lastID;
    }

    async getAll(filters = {}) {
        let query = `SELECT n.*, mat.name as material_name 
                     FROM notifications n 
                     LEFT JOIN materials mat ON n.material_id = mat.id 
                     WHERE 1=1`;
        const params = [];

        if (filters.is_read !== undefined) {
            query += ' AND n.is_read = ?';
            params.push(filters.is_read ? 1 : 0);
        }

        if (filters.type) {
            query += ' AND n.type = ?';
            params.push(filters.type);
        }

        query += ' ORDER BY n.created_at DESC LIMIT ?';
        params.push(filters.limit || 100);
        return await db.all(query, params);
    }

    async markAsRead(id) {
        await db.run('UPDATE notifications SET is_read = 1 WHERE id = ?', [id]);
    }

    async getUnreadCount() {
        const result = await db.get('SELECT COUNT(*) as count FROM notifications WHERE is_read = 0');
        return result.count;
    }

    async clearAlerts(materialId) {
        await db.run(
            "UPDATE notifications SET is_read = 1 WHERE material_id = ? AND type IN ('low_stock', 'out_of_stock') AND is_read = 0",
            [materialId]
        );
    }
}

export default new Notification();

