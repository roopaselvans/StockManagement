import sqlite3 from 'sqlite3';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import dotenv from 'dotenv';
import { promisify } from 'util';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const dbPath = process.env.DB_PATH || './database.sqlite';

async function initDatabase() {
    return new Promise((resolve, reject) => {
        const db = new sqlite3.Database(dbPath, (err) => {
            if (err) {
                console.error('Error opening database:', err);
                reject(err);
                return;
            }
            console.log('Connected to SQLite database');
        });

        // Read and execute SQL file
        const sql = readFileSync(join(__dirname, 'init.sql'), 'utf8');

        db.exec(sql, async (err) => {
            if (err) {
                console.error('Error executing migrations:', err);
                db.close();
                reject(err);
                return;
            }
            console.log('Database schema created successfully');
            
            // Create default admin user (password: admin123)
            try {
                const bcrypt = await import('bcrypt');
                const passwordHash = await bcrypt.default.hash('admin123', 10);
                
                const run = promisify(db.run.bind(db));
                await run(
                    'INSERT OR IGNORE INTO users (username, password_hash, role) VALUES (?, ?, ?)',
                    ['admin', passwordHash, 'admin']
                );
                console.log('Default admin user created (username: admin, password: admin123)');
                db.close();
                resolve();
            } catch (error) {
                console.error('Error creating admin user:', error);
                db.close();
                reject(error);
            }
        });
    });
}

initDatabase().catch((error) => {
    console.error('Database initialization failed:', error);
    process.exit(1);
});

