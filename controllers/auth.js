const db = require('../config/db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { logActivity } = require('../utils/logger');
const config = require('../config/env');

// Generate unique user code
const generateUserCode = async (prefix) => {
    const [users] = await db.execute(
        'SELECT MAX(CAST(SUBSTRING(user_code, 4) AS UNSIGNED)) as max_code FROM users WHERE user_code LIKE ?',
        [`${prefix}%`]
    );

    const maxCode = users[0].max_code || 0;
    return `${prefix}${(maxCode + 1).toString().padStart(4, '0')}`;
};

// --- Register Student ---
const registerStudent = async (req, res) => {
    try {
        const {
            username, email, password, firstName, lastName,
            classId, semesterId, batchId, sectionId,
            rollNumber, contactNumber
        } = req.body;

        // Check if user exists
        const [existingUsers] = await db.execute(
            'SELECT id FROM users WHERE email = ? OR username = ?',
            [email, username]
        );
        if (existingUsers.length > 0) {
            return res.status(400).json({ error: 'User already exists' });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        // Get Student role ID
        const [roles] = await db.execute('SELECT id FROM roles WHERE role_name = ?', ['Student']);
        if (roles.length === 0) return res.status(500).json({ error: 'Student role not found' });
        const roleId = roles[0].id;

        const userCode = await generateUserCode('ST-');

        const connection = await db.getConnection();
        await connection.beginTransaction();

        try {
            const [userResult] = await connection.execute(
                `INSERT INTO users 
                (username, email, password_hash, first_name, last_name, role_id, user_code, is_approved, is_active) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [username, email, passwordHash, firstName, lastName, roleId, userCode, true, true]
            );
            const userId = userResult.insertId;

            await connection.execute(
                `INSERT INTO students 
                (user_id, student_id, class_id, semester_id, batch_id, section_id, roll_number, contact_number) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [userId, userCode, classId, semesterId, batchId, sectionId, rollNumber, contactNumber || null]
            );

            await connection.commit();
            connection.release();

            await logActivity(userId, 'REGISTER', 'Student registered successfully');

            res.status(201).json({ message: 'Student registered successfully', userCode });
        } catch (error) {
            await connection.rollback();
            connection.release();
            throw error;
        }
    } catch (error) {
        console.error('Register student error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// --- Register Teacher ---
const registerTeacher = async (req, res) => {
    try {
        const { username, email, password, firstName, lastName, department, qualification, experienceYears } = req.body;

        const [existingUsers] = await db.execute(
            'SELECT id FROM users WHERE email = ? OR username = ?',
            [email, username]
        );
        if (existingUsers.length > 0) return res.status(400).json({ error: 'User already exists' });

        const passwordHash = await bcrypt.hash(password, 12);

        const [roles] = await db.execute('SELECT id FROM roles WHERE role_name = ?', ['Teacher']);
        if (roles.length === 0) return res.status(500).json({ error: 'Teacher role not found' });
        const roleId = roles[0].id;

        const userCode = await generateUserCode('TR-');

        const [userResult] = await db.execute(
            `INSERT INTO users
            (username, email, password_hash, first_name, last_name, role_id, user_code, is_approved, is_active)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [username, email, passwordHash, firstName, lastName, roleId, userCode, false, true]
        );
        const userId = userResult.insertId;

        await db.execute(
            `INSERT INTO teachers
            (user_id, teacher_id, department, qualification, experience_years)
            VALUES (?, ?, ?, ?, ?)`,
            [userId, userCode, department, qualification, experienceYears]
        );

        await logActivity(userId, 'REGISTER', 'Teacher registration submitted for approval');

        res.status(201).json({ message: 'Teacher registration submitted for approval', userCode });
    } catch (error) {
        console.error('Register teacher error:', error.message, 'Request body:', req.body);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// --- Register Admin ---
const registerAdmin = async (req, res) => {
    try {
        const { username, email, password, firstName, lastName } = req.body;

        const [existingUsers] = await db.execute(
            'SELECT id FROM users WHERE email = ? OR username = ?',
            [email, username]
        );
        if (existingUsers.length > 0) return res.status(400).json({ error: 'User already exists' });

        const passwordHash = await bcrypt.hash(password, 12);

        const [roles] = await db.execute('SELECT id FROM roles WHERE role_name = ?', ['Admin']);
        if (roles.length === 0) return res.status(500).json({ error: 'Admin role not found' });
        const roleId = roles[0].id;

        const userCode = await generateUserCode('AD-');

        const [userResult] = await db.execute(
            `INSERT INTO users
            (username, email, password_hash, first_name, last_name, role_id, user_code, is_approved, is_active)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [username, email, passwordHash, firstName, lastName, roleId, userCode, true, true]
        );
        const userId = userResult.insertId;

        await logActivity(userId, 'REGISTER', 'Admin registered successfully');

        res.status(201).json({ message: 'Admin registered successfully', userCode });
    } catch (error) {
        console.error('Register admin error:', error.message, 'Request body:', req.body);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// --- Login (username OR email) ---
const login = async (req, res) => {
    try {
        const { loginId, password, role } = req.body; // frontend must send "loginId" and "role"

        const [users] = await db.execute(
            `SELECT u.*, r.role_name
             FROM users u
             JOIN roles r ON u.role_id = r.id
             WHERE (u.email = ? OR u.username = ?)
               AND u.is_active = TRUE`,
            [loginId, loginId]
        );
        if (users.length === 0) return res.status(401).json({ error: 'Invalid login credentials' });

        const user = users[0];

        // Validate selected role matches user's actual role
        if (role && user.role_name.toLowerCase() !== role.toLowerCase()) {
            return res.status(401).json({ error: 'Role mismatch: Selected role does not match your account role' });
        }

        if (user.role_name === 'Teacher' && !user.is_approved) {
            return res.status(401).json({ error: 'Account pending approval' });
        }

        const isValidPassword = await bcrypt.compare(password, user.password_hash);
        if (!isValidPassword) return res.status(401).json({ error: 'Invalid login credentials' });

        await db.execute('UPDATE users SET last_login = NOW() WHERE id = ?', [user.id]);

        const token = jwt.sign(
            { userId: user.id, role: user.role_name },
            config.jwtSecret,
            { expiresIn: '8h' }
        );

        await logActivity(user.id, 'LOGIN', 'User logged in successfully');

        res.json({
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                firstName: user.first_name,
                lastName: user.last_name,
                role: user.role_name,
                userCode: user.user_code,
                isApproved: user.is_approved,
                lastLogin: user.last_login
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// --- Get Me ---
const getMe = async (req, res) => {
    try {
        const user = req.user;
        let additionalData = {};

        if (user.role_name === 'Student') {
            const [students] = await db.execute(
                `SELECT s.*, c.class_name, sem.semester_name, b.batch_name, sec.section_name 
                 FROM students s 
                 LEFT JOIN classes c ON s.class_id = c.id 
                 LEFT JOIN semesters sem ON s.semester_id = sem.id 
                 LEFT JOIN batches b ON s.batch_id = b.id 
                 LEFT JOIN sections sec ON s.section_id = sec.id 
                 WHERE s.user_id = ?`,
                [user.id]
            );
            additionalData = students[0] || {};
        } else if (user.role_name === 'Teacher') {
            const [teachers] = await db.execute(
                'SELECT * FROM teachers WHERE user_id = ?',
                [user.id]
            );
            additionalData = teachers[0] || {};
        }

        res.json({
            id: user.id,
            username: user.username,
            email: user.email,
            firstName: user.first_name,
            lastName: user.last_name,
            role: user.role_name,
            userCode: user.user_code,
            isApproved: user.is_approved,
            lastLogin: user.last_login,
            ...additionalData
        });
    } catch (error) {
        console.error('Get me error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

module.exports = { registerStudent, registerTeacher, registerAdmin, login, getMe };
