#!/usr/bin/env node

const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

async function addExplanationColumn() {
    let connection;

    try {
        console.log('🔧 Adding explanation column to questions table...');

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
            SHOW COLUMNS FROM questions LIKE 'explanation'
        `);

        if (columns.length > 0) {
            console.log('ℹ️  Explanation column already exists in questions table');
        } else {
            // Add the explanation column
            await connection.execute(`
                ALTER TABLE questions
                ADD COLUMN explanation TEXT NULL DEFAULT NULL
            `);
            console.log('✅ Explanation column added successfully to questions table');
        }

    } catch (error) {
        console.error('❌ Failed to add explanation column:');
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

addExplanationColumn();
