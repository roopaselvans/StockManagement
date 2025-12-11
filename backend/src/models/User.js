import db from '../config/database.js';
import bcrypt from 'bcrypt';

class User {
    async findByUsername(username) {
        return await db.get('SELECT * FROM users WHERE username = ?', [username]);
    }

    async findById(id) {
        return await db.get('SELECT id, username, role, created_at FROM users WHERE id = ?', [id]);
    }

    async create(username, password, role) {
        const passwordHash = await bcrypt.hash(password, 10);
        const result = await db.run(
            'INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)',
            [username, passwordHash, role]
        );
        return result.lastID;
    }

    async verifyPassword(password, hash) {
        return await bcrypt.compare(password, hash);
    }

    async getAll() {
        return await db.all('SELECT id, username, role, created_at FROM users ORDER BY created_at DESC');
    }

    async update(id, data) {
        const { username, password, role } = data;
        let query = 'UPDATE users SET username = ?, role = ?';
        let params = [username, role];

        if (password) {
            const passwordHash = await bcrypt.hash(password, 10);
            query += ', password_hash = ?';
            params.push(passwordHash);
        }

        query += ' WHERE id = ?';
        params.push(id);

        await db.run(query, params);
        return await this.findById(id);
    }

    async delete(id) {
        await db.run('DELETE FROM users WHERE id = ?', [id]);
    }
}

export default new User();

