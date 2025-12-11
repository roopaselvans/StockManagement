import db from '../backend/src/config/database.js';

async function clearDatabase() {
    try {
        console.log('Starting database cleanup...');

        // Delete data from tables (foreign key constraints might order this, but SQLite usually allows unless PRAGMA foreign_keys = ON is set and enforced strictly, which might be the case. Movements/Verifications ref Materials, so delete them first)
        console.log('Deleting movements...');
        await db.run('DELETE FROM movements');

        console.log('Deleting verifications...');
        await db.run('DELETE FROM verifications');

        console.log('Deleting notifications...');
        await db.run('DELETE FROM notifications');

        console.log('Deleting materials...');
        await db.run('DELETE FROM materials');

        // Reset auto-increment counters
        console.log('Resetting sequences...');
        await db.run("DELETE FROM sqlite_sequence WHERE name IN ('materials', 'movements', 'notifications', 'verifications')");

        console.log('Database cleared successfully (Users preserved).');
    } catch (error) {
        console.error('Error clearing database:', error);
    }
}

clearDatabase();
