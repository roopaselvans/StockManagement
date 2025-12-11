import db from '../config/database.js';

class Verification {
    async create(data) {
        const { material_id, verified_quantity, employee_name, employee_id, signature_data, remarks, action_taken, section_checked, created_by } = data;

        // Get current stock
        const material = await db.get('SELECT current_balance FROM materials WHERE id = ?', [material_id]);

        if (!material) {
            throw new Error('Material not found');
        }

        const discrepancy = verified_quantity - material.current_balance;

        const result = await db.run(
            `INSERT INTO verifications (material_id, verified_quantity, employee_name, employee_id, signature_data, remarks, action_taken, section_checked, discrepancy, created_by)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [material_id, verified_quantity, employee_name, employee_id, signature_data || null, remarks || null, action_taken || null, section_checked || null, discrepancy, created_by]
        );

        return { id: result.lastID, discrepancy };
    }

    async getByMaterialId(materialId) {
        return await db.all(
            `SELECT v.*, u.username as created_by_name 
             FROM verifications v 
             LEFT JOIN users u ON v.created_by = u.id 
             WHERE v.material_id = ? 
             ORDER BY v.created_at DESC`,
            [materialId]
        );
    }

    async getAll(filters = {}) {
        let query = `SELECT v.*, mat.name as material_name, mat.category, u.username as created_by_name 
                     FROM verifications v 
                     LEFT JOIN materials mat ON v.material_id = mat.id 
                     LEFT JOIN users u ON v.created_by = u.id 
                     WHERE mat.deleted_at IS NULL`;
        const params = [];

        if (filters.material_id) {
            query += ' AND v.material_id = ?';
            params.push(filters.material_id);
        }

        if (filters.startDate) {
            query += ' AND v.created_at >= ?';
            params.push(filters.startDate);
        }

        if (filters.endDate) {
            query += ' AND v.created_at <= ?';
            params.push(filters.endDate);
        }

        query += ' ORDER BY v.created_at DESC LIMIT ?';
        params.push(filters.limit || 1000);
        return await db.all(query, params);
    }
    async delete(id) {
        await db.run('DELETE FROM verifications WHERE id = ?', [id]);
    }

    async getById(id) {
        return await db.get('SELECT * FROM verifications WHERE id = ?', [id]);
    }
}

export default new Verification();

