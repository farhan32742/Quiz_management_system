const mysql = require('mysql2/promise');

async function fixActivityLogsTable() {
    let connection;

    try {
        // Create database connection
        connection = await mysql.createConnection({
            host: 'localhost',
            user: 'root',
            password: '0713',
            database: 'online_exam_platform',
            multipleStatements: true
        });

        console.log('Connected to MySQL database');

        // Check if activity_logs table exists
        const [tables] = await connection.execute(
            "SHOW TABLES LIKE 'activity_logs'"
        );

        if (tables.length === 0) {
            console.log('activity_logs table does not exist, creating it...');
            // Create activity_logs table
            const createTableQuery = `
                CREATE TABLE activity_logs (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    user_id INT NOT NULL,
                    activity_type VARCHAR(100) NOT NULL,
                    description TEXT,
                    ip_address VARCHAR(45),
                    user_agent TEXT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                    INDEX idx_user_id (user_id),
                    INDEX idx_activity_type (activity_type),
                    INDEX idx_created_at (created_at)
                );
            `;

            await connection.execute(createTableQuery);
            console.log('activity_logs table created successfully');
        } else {
            console.log('activity_logs table exists, checking columns...');

            // Check if activity_type column exists
            const [columns] = await connection.execute(
                "SHOW COLUMNS FROM activity_logs LIKE 'activity_type'"
            );

            if (columns.length === 0) {
                console.log('activity_type column missing, adding it...');
                await connection.execute(
                    "ALTER TABLE activity_logs ADD COLUMN activity_type VARCHAR(100) NOT NULL AFTER user_id"
                );
                console.log('activity_type column added successfully');
            } else {
                console.log('activity_type column already exists');
            }
        }

    } catch (error) {
        console.error('Error fixing activity_logs table:', error);
        console.error('Error details:', error.message);
    } finally {
        if (connection) {
            await connection.end();
            console.log('Database connection closed');
        }
    }
}

// Run the script
fixActivityLogsTable();
