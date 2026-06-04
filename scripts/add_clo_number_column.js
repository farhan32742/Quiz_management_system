#!/usr/bin/env node

const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

async function addCloNumberColumn() {
    let connection;

    try {
        console.log('🔧 Adding clo_number column to questions table...');

        // Create connection
        connection = await mysql.createConnection({
            host: process.env.MYSQL_HOST,
            user: process.env.MYSQL_USER,
            password: process.env.MYSQL_PASSWORD,
            database: process.env.MYSQL_DATABASE,
            port: process.env.MYSQL_PORT || 3306
        });

        console.log('✅ Database connection successful!');

        // Check if column already exists
        const [columns] = await connection.execute(`
            SHOW COLUMNS FROM questions LIKE 'clo_number'
        `);

        if (columns.length > 0) {
            console.log('ℹ️  clo_number column already exists in questions table');
        } else {
            // Add the clo_number column
            await connection.execute(`
                ALTER TABLE questions
                ADD COLUMN clo_number TINYINT NULL DEFAULT NULL
            `);
            console.log('✅ clo_number column added successfully to questions table');
        }

        // Add index if not exists
        const [indexes] = await connection.execute(`
            SHOW INDEX FROM questions WHERE Key_name = 'idx_clo_number'
        `);

        if (indexes.length === 0) {
            await connection.execute(`
                ALTER TABLE questions ADD INDEX idx_clo_number (clo_number)
            `);
            console.log('✅ idx_clo_number index created on clo_number');
        } else {
            console.log('ℹ️  idx_clo_number index already exists');
        }

    } catch (error) {
        console.error('❌ Failed to add clo_number column:');
        console.error('Error:', error.message);
        console.error('Code:', error.code);
        console.error('SQL State:', error.sqlState);
    } finally {
        if (connection) {
            await connection.end();
            console.log('🔌 Database connection closed.');
        }
    }
}

addCloNumberColumn();
