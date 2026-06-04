const db = require('../config/db');
const { hashPassword } = require('../utils/hash');
const { logActivity } = require('../utils/logger');

const getProfile = async (req, res) => {
    try {
        const userId = req.user.id;
        const role = req.user.role_name;

        let profileData = {};

        // Get basic user info
        const [users] = await db.execute(
            'SELECT u.*, r.role_name FROM users u JOIN roles r ON u.role_id = r.id WHERE u.id = ?',
            [userId]
        );

        if (users.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        profileData = users[0];

        // Get role-specific data
        if (role === 'Student') {
            const [students] = await db.execute(
                'SELECT s.*, c.class_name, sem.semester_name, b.batch_name, sec.section_name FROM students s LEFT JOIN classes c ON s.class_id = c.id LEFT JOIN semesters sem ON s.semester_id = sem.id LEFT JOIN batches b ON s.batch_id = b.id LEFT JOIN sections sec ON s.section_id = sec.id WHERE s.user_id = ?',
                [userId]
            );
            profileData.studentInfo = students[0] || {};
        } else if (role === 'Teacher') {
            const [teachers] = await db.execute(
                'SELECT * FROM teachers WHERE user_id = ?',
                [userId]
            );
            profileData.teacherInfo = teachers[0] || {};
        }

        res.json(profileData);
    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

const updateProfile = async (req, res) => {
    try {
        const userId = req.user.id;
        const { firstName, lastName, contactNumber, address } = req.body;

        await db.execute(
            'UPDATE users SET first_name = ?, last_name = ?, updated_at = NOW() WHERE id = ?',
            [firstName, lastName, userId]
        );

        // Update role-specific info if provided
        if (req.user.role_name === 'Student') {
            if (contactNumber || address) {
                await db.execute(
                    'UPDATE students SET contact_number = COALESCE(?, contact_number), address = COALESCE(?, address) WHERE user_id = ?',
                    [contactNumber, address, userId]
                );
            }
        } else if (req.user.role_name === 'Teacher') {
            if (contactNumber) {
                await db.execute(
                    'UPDATE teachers SET contact_number = COALESCE(?, contact_number) WHERE user_id = ?',
                    [contactNumber, userId]
                );
            }
        }

        await logActivity(userId, 'PROFILE_UPDATE', 'Profile updated successfully');

        res.json({ message: 'Profile updated successfully' });
    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

const getStudents = async (req, res) => {
    try {
        const userRole = req.user.role_name;
        const userId = req.user.id;

        let query;
        let params = [];

        if (userRole === 'Admin') {
            // Admin can see all students
            query = `
                SELECT s.id, s.user_id, s.student_id, s.class_id, s.semester_id, s.batch_id, s.section_id,
                       s.roll_number, s.date_of_birth, s.contact_number, s.address, s.created_at, s.updated_at,
                       u.first_name, u.last_name, u.email, u.user_code, u.is_active,
                       c.class_name, sem.semester_name, b.batch_name, sec.section_name
                FROM students s
                JOIN users u ON s.user_id = u.id
                LEFT JOIN classes c ON s.class_id = c.id
                LEFT JOIN semesters sem ON s.semester_id = sem.id
                LEFT JOIN batches b ON s.batch_id = b.id
                LEFT JOIN sections sec ON s.section_id = sec.id
                WHERE u.is_active = TRUE
            `;
        } else if (userRole === 'Teacher') {
            // Teacher can only see students from their assigned classes
            query = `
                SELECT s.id, s.user_id, s.student_id, s.class_id, s.semester_id, s.batch_id, s.section_id,
                       s.roll_number, s.date_of_birth, s.contact_number, s.address, s.created_at, s.updated_at,
                       u.first_name, u.last_name, u.email, u.user_code, u.is_active,
                       c.class_name, sem.semester_name, b.batch_name, sec.section_name
                FROM students s
                JOIN users u ON s.user_id = u.id
                LEFT JOIN classes c ON s.class_id = c.id
                LEFT JOIN semesters sem ON s.semester_id = sem.id
                LEFT JOIN batches b ON s.batch_id = b.id
                LEFT JOIN sections sec ON s.section_id = sec.id
                INNER JOIN class_teacher_assignments cta ON (
                    cta.teacher_id = (SELECT id FROM teachers WHERE user_id = ?) AND
                    cta.class_id = s.class_id AND
                    cta.is_active = TRUE
                )
                WHERE u.is_active = TRUE
            `;
            params = [userId];
        } else {
            return res.status(403).json({ error: 'Insufficient permissions' });
        }

        const [students] = await db.execute(query, params);
        res.json(students);
    } catch (error) {
        console.error('Get students error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

const getTeachers = async (req, res) => {
    try {
        const [teachers] = await db.execute(
            `SELECT t.*, u.first_name, u.last_name, u.email, u.user_code, u.is_approved 
             FROM teachers t 
             JOIN users u ON t.user_id = u.id 
             WHERE u.is_active = TRUE`
        );

        res.json(teachers);
    } catch (error) {
        console.error('Get teachers error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

module.exports = { getProfile, updateProfile, getStudents, getTeachers };
