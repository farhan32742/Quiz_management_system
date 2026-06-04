const db = require('../config/db');

const logActivity = async (userId, actionType, description, details = null) => {
    try {
        await db.execute(
            'INSERT INTO activity_logs (user_id, activity_type, description) VALUES (?, ?, ?)',
            [userId, actionType, description]
        );
    } catch (error) {
        console.error('Activity logging error:', error);
        // Don't throw error as logging shouldn't break the main functionality
    }
};

module.exports = { logActivity };
