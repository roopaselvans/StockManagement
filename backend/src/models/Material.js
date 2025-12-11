import db from '../config/database.js';

class Material {
    async getAll(filters = {}) {
        let query = `
            SELECT m.*, 
            (SELECT COALESCE(SUM(quantity), 0) FROM movements WHERE material_id = m.id AND type = 'in' AND reason != 'opening_balance') as purchased_qty,
            (SELECT COALESCE(SUM(quantity), 0) FROM movements WHERE material_id = m.id AND type = 'out') as used_qty
            FROM materials m 
            WHERE m.deleted_at IS NULL`;
        const params = [];

        if (filters.category) {
            query += ' AND m.category = ?';
            params.push(filters.category);
        }

        if (filters.search) {
            query += ' AND m.name LIKE ?';
            params.push(`%${filters.search}%`);
        }

        query += ' ORDER BY m.created_at DESC';
        return await db.all(query, params);
    }

    async findById(id) {
        return await db.get('SELECT * FROM materials WHERE id = ? AND deleted_at IS NULL', [id]);
    }

    async findByName(name) {
        return await db.get('SELECT * FROM materials WHERE name = ? AND deleted_at IS NULL', [name]);
    }

    async create(data) {
        const {
            name, category, unit, current_balance, min_threshold, purchase_price,
            opening_stock, supplier, batch_no, expiry_date, type_size,
            variant, manufacture_date, mrp, storage_location, remarks
        } = data;

        const result = await db.run(
            `INSERT INTO materials (
                name, category, unit, current_balance, min_threshold, purchase_price,
                opening_stock, supplier, batch_no, expiry_date, type_size, 
                variant, manufacture_date, mrp, storage_location, remarks
            )
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                name, category, unit, current_balance || 0, min_threshold || 0, purchase_price || 0,
                opening_stock || 0, supplier, batch_no, expiry_date, type_size,
                variant, manufacture_date, mrp, storage_location, remarks
            ]
        );
        return result.lastID;
    }

    async update(id, data) {
        const {
            name, category, unit, min_threshold, purchase_price,
            opening_stock, supplier, batch_no, expiry_date, type_size,
            variant, manufacture_date, mrp, storage_location, remarks
        } = data;

        await db.run(
            `UPDATE materials 
             SET name = ?, category = ?, unit = ?, min_threshold = ?, purchase_price = ?,
                 opening_stock = ?, supplier = ?, batch_no = ?, expiry_date = ?, type_size = ?,
                 variant = ?, manufacture_date = ?, mrp = ?, storage_location = ?, remarks = ?,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = ? AND deleted_at IS NULL`,
            [
                name, category, unit, min_threshold, purchase_price,
                opening_stock, supplier, batch_no, expiry_date, type_size,
                variant, manufacture_date, mrp, storage_location, remarks,
                id
            ]
        );
        return await this.findById(id);
    }

    async softDelete(id) {
        await db.run(
            'UPDATE materials SET deleted_at = CURRENT_TIMESTAMP WHERE id = ?',
            [id]
        );
    }

    async updateBalance(id, newBalance) {
        await db.run(
            'UPDATE materials SET current_balance = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [newBalance, id]
        );
        return await this.findById(id);
    }

    async getLowStock() {
        return await db.all(
            'SELECT * FROM materials WHERE current_balance <= min_threshold AND deleted_at IS NULL ORDER BY current_balance ASC'
        );
    }

    async getOutOfStock() {
        return await db.all(
            'SELECT * FROM materials WHERE current_balance = 0 AND deleted_at IS NULL ORDER BY name ASC'
        );
    }
}

export default new Material();

