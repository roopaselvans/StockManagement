import sqlite3 from 'sqlite3';
import dotenv from 'dotenv';
import { promisify } from 'util';

dotenv.config();

const dbPath = process.env.DB_PATH || './database.sqlite';

const db = new sqlite3.Database(dbPath);
const run = promisify(db.run.bind(db));
const all = promisify(db.all.bind(db));

async function migrate() {
    console.log('Starting migration to enhance materials and verifications tables...');

    try {
        // 1. Add columns to materials table
        const materialColumns = [
            { name: 'opening_stock', type: 'REAL NOT NULL DEFAULT 0' },
            { name: 'supplier', type: 'TEXT' },
            { name: 'batch_no', type: 'TEXT' },
            { name: 'expiry_date', type: 'TEXT' },
            { name: 'type_size', type: 'TEXT' },
            { name: 'variant', type: 'TEXT' },
            { name: 'manufacture_date', type: 'TEXT' },
            { name: 'mrp', type: 'REAL' },
            { name: 'storage_location', type: 'TEXT' },
            { name: 'remarks', type: 'TEXT' },
        ];

        // Check which columns already exist to avoid errors
        const existingMaterialColumns = await all('PRAGMA table_info(materials)');
        const existingMaterialColumnNames = existingMaterialColumns.map(c => c.name);

        for (const col of materialColumns) {
            if (!existingMaterialColumnNames.includes(col.name)) {
                console.log(`Adding column ${col.name} to materials table...`);
                await run(`ALTER TABLE materials ADD COLUMN ${col.name} ${col.type}`);
            } else {
                console.log(`Column ${col.name} already exists in materials table.`);
            }
        }

        // 2. Add columns to verifications table
        const verificationColumns = [
            { name: 'action_taken', type: 'TEXT' },
            { name: 'section_checked', type: 'TEXT' },
        ];

        const existingVerificationColumns = await all('PRAGMA table_info(verifications)');
        const existingVerificationColumnNames = existingVerificationColumns.map(c => c.name);

        for (const col of verificationColumns) {
            if (!existingVerificationColumnNames.includes(col.name)) {
                console.log(`Adding column ${col.name} to verifications table...`);
                await run(`ALTER TABLE verifications ADD COLUMN ${col.name} ${col.type}`);
            } else {
                console.log(`Column ${col.name} already exists in verifications table.`);
            }
        }

        console.log('Migration completed successfully.');
    } catch (error) {
        console.error('Migration failed:', error);
    } finally {
        db.close();
    }
}

migrate();
