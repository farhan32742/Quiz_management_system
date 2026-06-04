const db = require('../config/db');
const { hashPassword } = require('../utils/hash');
const { logActivity } = require('../utils/logger');

const addAdmin = async (req, res) => {
    const { username, email, password, firstName, lastName } = req.body;

    try {
        // Check if user already exists
        const [existingUsers] = await db.execute(
            'SELECT id FROM users WHERE email = ? OR username = ?',
            [email, username]
        );

        if (existingUsers.length > 0) {
            return res.status(400).json({ error: 'User already exists' });
        }

        // Hash password
        const passwordHash = await hashPassword(password);
        
        // Get Admin role ID
        const [roles] = await db.execute('SELECT id FROM roles WHERE role_name = ?', ['Admin']);
        if (roles.length === 0) {
            return res.status(500).json({ error: 'Admin role not found' });
        }

        const roleId = roles[0].id;

        // Insert user
        const [userResult] = await db.execute(
            'INSERT INTO users (username, email, password_hash, first_name, last_name, role_id, is_approved, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [username, email, passwordHash, firstName, lastName, roleId, true, true]
        );

        const userId = userResult.insertId;

        await logActivity(userId, 'ADD_ADMIN', 'New admin added successfully');

        res.status(201).json({ message: 'Admin added successfully', userId });
    } catch (error) {
        console.error('Add admin error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

const getDashboardStats = async (req, res) => {
    try {
        // Get total users count
        const [totalUsersResult] = await db.execute('SELECT COUNT(*) as count FROM users');
        const totalUsers = totalUsersResult[0].count;

        // Get pending approvals count (users not approved)
        const [pendingApprovalsResult] = await db.execute('SELECT COUNT(*) as count FROM users WHERE is_approved = false');
        const pendingApprovals = pendingApprovalsResult[0].count;

        // Get active exams count (published exams within current time range)
        const [activeExamsResult] = await db.execute(
            'SELECT COUNT(*) as count FROM exams WHERE is_published = true AND NOW() BETWEEN start_time AND end_time'
        );
        const activeExams = activeExamsResult[0].count;

        // Get total classes count
        const [totalClassesResult] = await db.execute('SELECT COUNT(*) as count FROM classes');
        const totalClasses = totalClassesResult[0].count;

        // Get students count (role_id = 3)
        const [studentsResult] = await db.execute('SELECT COUNT(*) as count FROM users WHERE role_id = 3');
        const studentsCount = studentsResult[0].count;

        // Get teachers count (role_id = 2)
        const [teachersResult] = await db.execute('SELECT COUNT(*) as count FROM users WHERE role_id = 2');
        const teachersCount = teachersResult[0].count;

        // Get admins count (role_id = 1)
        const [adminsResult] = await db.execute('SELECT COUNT(*) as count FROM users WHERE role_id = 1');
        const adminsCount = adminsResult[0].count;

        // Get total exams count
        const [totalExamsResult] = await db.execute('SELECT COUNT(*) as count FROM exams');
        const totalExams = totalExamsResult[0].count;

        res.json({
            totalUsers,
            pendingApprovals,
            activeExams,
            totalClasses,
            studentsCount,
            teachersCount,
            adminsCount,
            totalExams
        });

    } catch (error) {
        console.error('Get dashboard stats error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};


const getPendingApprovals = async (req, res) => {
    try {
        const [pendingUsers] = await db.execute(
            `SELECT u.id, u.first_name, u.last_name, u.email, r.role_name,
                    COALESCE(t.department, '') as department,
                    COALESCE(t.qualification, '') as qualification,
                    COALESCE(t.experience_years, 0) as experience_years
             FROM users u
             JOIN roles r ON u.role_id = r.id
             LEFT JOIN teachers t ON u.id = t.user_id
             WHERE u.is_approved = false`
        );
        res.json({ users: pendingUsers });
    } catch (error) {
        console.error('Get pending approvals error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

const approveUser = async (req, res) => {
    const userId = req.params.userId;
    try {
        const [result] = await db.execute(
            'UPDATE users SET is_approved = true WHERE id = ?',
            [userId]
        );
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'User not found' });
        }
        res.json({ message: 'User approved successfully' });
    } catch (error) {
        console.error('Approve user error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

const getAllUsers = async (req, res) => {
    try {
        const [users] = await db.execute(
            `SELECT u.id, u.username, u.email, u.first_name, u.last_name,
                    r.role_name, u.is_approved, u.is_active, u.last_login,
                    u.created_at, u.updated_at
             FROM users u
             JOIN roles r ON u.role_id = r.id
             ORDER BY u.first_name, u.last_name`
        );
        res.json({ users });
    } catch (error) {
        console.error('Get all users error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

const getAllStudents = async (req, res) => {
    try {
        // Extract filter parameters from query
        const { class_id, semester_id, batch_id, section_id } = req.query;

        // Build dynamic WHERE conditions
        let whereConditions = ['u.role_id = 3'];
        let params = [];

        // Add class filter if provided and not empty
        if (class_id && class_id !== '' && class_id !== 'all') {
            whereConditions.push('s.class_id = ?');
            params.push(parseInt(class_id));
        }

        // Add semester filter if provided and not empty
        if (semester_id && semester_id !== '' && semester_id !== 'all') {
            whereConditions.push('s.semester_id = ?');
            params.push(parseInt(semester_id));
        }

        // Add batch filter if provided and not empty
        if (batch_id && batch_id !== '' && batch_id !== 'all') {
            whereConditions.push('s.batch_id = ?');
            params.push(parseInt(batch_id));
        }

        // Add section filter if provided and not empty
        if (section_id && section_id !== '' && section_id !== 'all') {
            whereConditions.push('s.section_id = ?');
            params.push(parseInt(section_id));
        }

        // Build the final query
        const whereClause = whereConditions.join(' AND ');
        const query = `
            SELECT u.id, u.username, u.email, u.first_name, u.last_name,
                   s.student_id, s.roll_number, s.contact_number,
                   s.class_id, s.semester_id, s.batch_id, s.section_id,
                   c.class_name, sem.semester_name, b.batch_name, sec.section_name,
                   u.is_approved, u.is_active, u.last_login, u.created_at
            FROM users u
            JOIN students s ON u.id = s.user_id
            LEFT JOIN classes c ON s.class_id = c.id
            LEFT JOIN semesters sem ON s.semester_id = sem.id
            LEFT JOIN batches b ON s.batch_id = b.id
            LEFT JOIN sections sec ON s.section_id = sec.id
            WHERE ${whereClause}
            ORDER BY u.first_name, u.last_name
        `;

        const [students] = await db.execute(query, params);
        res.json({ students });
    } catch (error) {
        console.error('Get all students error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

const rejectUser = async (req, res) => {
    const userId = req.params.userId;
    try {
        const [result] = await db.execute(
            'DELETE FROM users WHERE id = ?',
            [userId]
        );
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'User not found' });
        }
        res.json({ message: 'User rejected and deleted successfully' });
    } catch (error) {
        console.error('Reject user error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

const updateUser = async (req, res) => {
    console.log('updateUser controller called');
    console.log('Params:', req.params);
    console.log('Body:', req.body);
    console.log('User from middleware:', req.user ? req.user.username : 'No user');

    const { userId } = req.params;
    const { firstName, lastName, email, username, role, password } = req.body;

    try {
        // Get role ID
        const [roles] = await db.execute('SELECT id FROM roles WHERE role_name = ?', [role]);
        if (roles.length === 0) {
            return res.status(400).json({ error: 'Invalid role' });
        }
        const roleId = roles[0].id;

        // Check if user exists
        const [existingUsers] = await db.execute('SELECT id FROM users WHERE id = ?', [userId]);
        if (existingUsers.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        // Check for duplicate email/username (excluding current user)
        const [duplicates] = await db.execute(
            'SELECT id FROM users WHERE (email = ? OR username = ?) AND id != ?',
            [email, username, userId]
        );
        if (duplicates.length > 0) {
            return res.status(400).json({ error: 'Email or username already exists' });
        }

        // Prepare update query
        let updateQuery = 'UPDATE users SET first_name = ?, last_name = ?, email = ?, username = ?, role_id = ?, updated_at = NOW()';
        let params = [firstName, lastName, email, username, roleId];

        if (password) {
            const passwordHash = await hashPassword(password);
            updateQuery += ', password_hash = ?';
            params.push(passwordHash);
        }

        updateQuery += ' WHERE id = ?';
        params.push(userId);

        const [result] = await db.execute(updateQuery, params);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        await logActivity(req.user.id, 'UPDATE_USER', `Updated user ${username}`);

        res.json({ message: 'User updated successfully' });
    } catch (error) {
        console.error('Update user error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

const toggleUserStatus = async (req, res) => {
    const { userId } = req.params;
    const { isActive } = req.body;

    try {
        // Check if user exists
        const [existingUsers] = await db.execute('SELECT id, username FROM users WHERE id = ?', [userId]);
        if (existingUsers.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        const [result] = await db.execute(
            'UPDATE users SET is_active = ?, updated_at = NOW() WHERE id = ?',
            [isActive, userId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        const action = isActive ? 'activated' : 'deactivated';
        await logActivity(req.user.id, 'TOGGLE_USER_STATUS', `User ${existingUsers[0].username} ${action}`);

        res.json({ message: `User ${action} successfully` });
    } catch (error) {
        console.error('Toggle user status error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// ===== CLASSES MANAGEMENT =====

const getAllClasses = async (req, res) => {
    try {
        const [classes] = await db.execute('SELECT * FROM classes ORDER BY class_name');
        res.json({ classes });
    } catch (error) {
        console.error('Get all classes error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

const createClass = async (req, res) => {
    const { className, description } = req.body;

    try {
        const [result] = await db.execute(
            'INSERT INTO classes (class_name, description) VALUES (?, ?)',
            [className, description]
        );

        await logActivity(req.user.id, 'CREATE_CLASS', `Created class: ${className}`);

        res.status(201).json({
            message: 'Class created successfully',
            classId: result.insertId
        });
    } catch (error) {
        console.error('Create class error:', error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'Class name already exists' });
        }
        res.status(500).json({ error: 'Internal server error' });
    }
};

const updateClass = async (req, res) => {
    const { classId } = req.params;
    const { className, description } = req.body;

    try {
        const [result] = await db.execute(
            'UPDATE classes SET class_name = ?, description = ?, updated_at = NOW() WHERE id = ?',
            [className, description, classId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Class not found' });
        }

        await logActivity(req.user.id, 'UPDATE_CLASS', `Updated class: ${className}`);

        res.json({ message: 'Class updated successfully' });
    } catch (error) {
        console.error('Update class error:', error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'Class name already exists' });
        }
        res.status(500).json({ error: 'Internal server error' });
    }
};

const deleteClass = async (req, res) => {
    const { classId } = req.params;

    try {
        const [result] = await db.execute('DELETE FROM classes WHERE id = ?', [classId]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Class not found' });
        }

        await logActivity(req.user.id, 'DELETE_CLASS', `Deleted class with ID: ${classId}`);

        res.json({ message: 'Class deleted successfully' });
    } catch (error) {
        console.error('Delete class error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// ===== SEMESTERS MANAGEMENT =====

const getAllSemesters = async (req, res) => {
    try {
        const [semesters] = await db.execute('SELECT * FROM semesters ORDER BY semester_name');
        res.json({ semesters });
    } catch (error) {
        console.error('Get all semesters error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

const createSemester = async (req, res) => {
    const { semesterName, description } = req.body;

    try {
        const [result] = await db.execute(
            'INSERT INTO semesters (semester_name, description) VALUES (?, ?)',
            [semesterName, description]
        );

        await logActivity(req.user.id, 'CREATE_SEMESTER', `Created semester: ${semesterName}`);

        res.status(201).json({
            message: 'Semester created successfully',
            semesterId: result.insertId
        });
    } catch (error) {
        console.error('Create semester error:', error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'Semester name already exists' });
        }
        res.status(500).json({ error: 'Internal server error' });
    }
};

const updateSemester = async (req, res) => {
    const { semesterId } = req.params;
    const { semesterName, description } = req.body;

    try {
        const [result] = await db.execute(
            'UPDATE semesters SET semester_name = ?, description = ?, updated_at = NOW() WHERE id = ?',
            [semesterName, description, semesterId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Semester not found' });
        }

        await logActivity(req.user.id, 'UPDATE_SEMESTER', `Updated semester: ${semesterName}`);

        res.json({ message: 'Semester updated successfully' });
    } catch (error) {
        console.error('Update semester error:', error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'Semester name already exists' });
        }
        res.status(500).json({ error: 'Internal server error' });
    }
};

const deleteSemester = async (req, res) => {
    const { semesterId } = req.params;

    try {
        const [result] = await db.execute('DELETE FROM semesters WHERE id = ?', [semesterId]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Semester not found' });
        }

        await logActivity(req.user.id, 'DELETE_SEMESTER', `Deleted semester with ID: ${semesterId}`);

        res.json({ message: 'Semester deleted successfully' });
    } catch (error) {
        console.error('Delete semester error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// ===== BATCHES MANAGEMENT =====

const getAllBatches = async (req, res) => {
    try {
        const [batches] = await db.execute('SELECT * FROM batches ORDER BY academic_year DESC, batch_name');
        res.json({ batches });
    } catch (error) {
        console.error('Get all batches error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

const createBatch = async (req, res) => {
    const { batchName, academicYear, description } = req.body;

    try {
        const [result] = await db.execute(
            'INSERT INTO batches (batch_name, academic_year, description) VALUES (?, ?, ?)',
            [batchName, academicYear, description]
        );

        await logActivity(req.user.id, 'CREATE_BATCH', `Created batch: ${batchName}`);

        res.status(201).json({
            message: 'Batch created successfully',
            batchId: result.insertId
        });
    } catch (error) {
        console.error('Create batch error:', error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'Batch name already exists' });
        }
        res.status(500).json({ error: 'Internal server error' });
    }
};

const updateBatch = async (req, res) => {
    const { batchId } = req.params;
    const { batchName, academicYear, description } = req.body;

    try {
        // Get current batch name
        const [rows] = await db.execute('SELECT batch_name FROM batches WHERE id = ?', [batchId]);
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Batch not found' });
        }
        const currentName = rows[0].batch_name;

        // If batch name is being changed, check for duplicates
        if (batchName !== currentName) {
            const [dupes] = await db.execute('SELECT id FROM batches WHERE batch_name = ?', [batchName]);
            if (dupes.length > 0) {
                return res.status(400).json({ error: 'Batch name already exists' });
            }
        }

        // Proceed with update
        const [result] = await db.execute(
            'UPDATE batches SET batch_name = ?, academic_year = ?, description = ?, updated_at = NOW() WHERE id = ?',
            [batchName, academicYear, description, batchId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Batch not found' });
        }

        await logActivity(req.user.id, 'UPDATE_BATCH', `Updated batch: ${batchName}`);

        res.json({ message: 'Batch updated successfully' });
    } catch (error) {
        console.error('Update batch error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

const deleteBatch = async (req, res) => {
    const { batchId } = req.params;

    try {
        const [result] = await db.execute('DELETE FROM batches WHERE id = ?', [batchId]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Batch not found' });
        }

        await logActivity(req.user.id, 'DELETE_BATCH', `Deleted batch with ID: ${batchId}`);

        res.json({ message: 'Batch deleted successfully' });
    } catch (error) {
        console.error('Delete batch error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// ===== SECTIONS MANAGEMENT =====

const getAllSections = async (req, res) => {
    try {
        const [sections] = await db.execute('SELECT * FROM sections ORDER BY section_name');
        res.json({ sections });
    } catch (error) {
        console.error('Get all sections error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

const createSection = async (req, res) => {
    const { sectionName, description } = req.body;

    try {
        const [result] = await db.execute(
            'INSERT INTO sections (section_name, description) VALUES (?, ?)',
            [sectionName, description]
        );

        await logActivity(req.user.id, 'CREATE_SECTION', `Created section: ${sectionName}`);

        res.status(201).json({
            message: 'Section created successfully',
            sectionId: result.insertId
        });
    } catch (error) {
        console.error('Create section error:', error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'Section name already exists' });
        }
        res.status(500).json({ error: 'Internal server error' });
    }
};

const updateSection = async (req, res) => {
    const { sectionId } = req.params;
    const { sectionName, description } = req.body;

    try {
        const [result] = await db.execute(
            'UPDATE sections SET section_name = ?, description = ?, updated_at = NOW() WHERE id = ?',
            [sectionName, description, sectionId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Section not found' });
        }

        await logActivity(req.user.id, 'UPDATE_SECTION', `Updated section: ${sectionName}`);

        res.json({ message: 'Section updated successfully' });
    } catch (error) {
        console.error('Update section error:', error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'Section name already exists' });
        }
        res.status(500).json({ error: 'Internal server error' });
    }
};

const deleteSection = async (req, res) => {
    const { sectionId } = req.params;

    try {
        const [result] = await db.execute('DELETE FROM sections WHERE id = ?', [sectionId]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Section not found' });
        }

        await logActivity(req.user.id, 'DELETE_SECTION', `Deleted section with ID: ${sectionId}`);

        res.json({ message: 'Section deleted successfully' });
    } catch (error) {
        console.error('Delete section error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// ===== DEPARTMENTS MANAGEMENT =====

const getAllDepartments = async (req, res) => {
    try {
        const [departments] = await db.execute('SELECT * FROM departments ORDER BY department_name');
        res.json({ departments });
    } catch (error) {
        console.error('Get all departments error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

const createDepartment = async (req, res) => {
    const { departmentName, description } = req.body;

    try {
        const [result] = await db.execute(
            'INSERT INTO departments (department_name, description) VALUES (?, ?)',
            [departmentName, description]
        );

        await logActivity(req.user.id, 'CREATE_DEPARTMENT', `Created department: ${departmentName}`);

        res.status(201).json({
            message: 'Department created successfully',
            departmentId: result.insertId
        });
    } catch (error) {
        console.error('Create department error:', error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'Department name already exists' });
        }
        res.status(500).json({ error: 'Internal server error' });
    }
};

const updateDepartment = async (req, res) => {
    const { departmentId } = req.params;
    const { departmentName, description } = req.body;

    try {
        const [result] = await db.execute(
            'UPDATE departments SET department_name = ?, description = ?, updated_at = NOW() WHERE id = ?',
            [departmentName, description, departmentId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Department not found' });
        }

        await logActivity(req.user.id, 'UPDATE_DEPARTMENT', `Updated department: ${departmentName}`);

        res.json({ message: 'Department updated successfully' });
    } catch (error) {
        console.error('Update department error:', error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'Department name already exists' });
        }
        res.status(500).json({ error: 'Internal server error' });
    }
};

const deleteDepartment = async (req, res) => {
    const { departmentId } = req.params;

    try {
        const [result] = await db.execute('DELETE FROM departments WHERE id = ?', [departmentId]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Department not found' });
        }

        await logActivity(req.user.id, 'DELETE_DEPARTMENT', `Deleted department with ID: ${departmentId}`);

        res.json({ message: 'Department deleted successfully' });
    } catch (error) {
        console.error('Delete department error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// ===== QUALIFICATIONS MANAGEMENT =====

const getAllQualifications = async (req, res) => {
    try {
        const [qualifications] = await db.execute('SELECT * FROM qualifications ORDER BY qualification_name');
        res.json({ qualifications });
    } catch (error) {
        console.error('Get all qualifications error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

const createQualification = async (req, res) => {
    const { qualificationName, description } = req.body;

    try {
        const [result] = await db.execute(
            'INSERT INTO qualifications (qualification_name, description) VALUES (?, ?)',
            [qualificationName, description]
        );

        await logActivity(req.user.id, 'CREATE_QUALIFICATION', `Created qualification: ${qualificationName}`);

        res.status(201).json({
            message: 'Qualification created successfully',
            qualificationId: result.insertId
        });
    } catch (error) {
        console.error('Create qualification error:', error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'Qualification name already exists' });
        }
        res.status(500).json({ error: 'Internal server error' });
    }
};

const updateQualification = async (req, res) => {
    const { qualificationId } = req.params;
    const { qualificationName, description } = req.body;

    try {
        const [result] = await db.execute(
            'UPDATE qualifications SET qualification_name = ?, description = ?, updated_at = NOW() WHERE id = ?',
            [qualificationName, description, qualificationId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Qualification not found' });
        }

        await logActivity(req.user.id, 'UPDATE_QUALIFICATION', `Updated qualification: ${qualificationName}`);

        res.json({ message: 'Qualification updated successfully' });
    } catch (error) {
        console.error('Update qualification error:', error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'Qualification name already exists' });
        }
        res.status(500).json({ error: 'Internal server error' });
    }
};

const deleteQualification = async (req, res) => {
    const { qualificationId } = req.params;

    try {
        const [result] = await db.execute('DELETE FROM qualifications WHERE id = ?', [qualificationId]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Qualification not found' });
        }

        await logActivity(req.user.id, 'DELETE_QUALIFICATION', `Deleted qualification with ID: ${qualificationId}`);

        res.json({ message: 'Qualification deleted successfully' });
    } catch (error) {
        console.error('Delete qualification error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// ===== EXAMS MANAGEMENT =====

const getAllExams = async (req, res) => {
    try {
        const [exams] = await db.execute(`
            SELECT e.*, u.first_name, u.last_name, u.role_id
            FROM exams e
            JOIN users u ON e.created_by_user_id = u.id
            ORDER BY e.created_at DESC
        `);

        // Map exams to include creatorName based on role
        const examsWithCreatorName = exams.map(exam => {
            let creatorName = 'Unknown Creator';
            if (exam.role_id === 1) { // Admin role
                creatorName = `${exam.first_name} ${exam.last_name}`;
            } else if (exam.role_id === 2) { // Teacher role
                creatorName = `${exam.first_name} ${exam.last_name}`;
            }
            return {
                ...exam,
                creatorName
            };
        });

        res.json({ exams: examsWithCreatorName });
    } catch (error) {
        console.error('Get all exams error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

const getExamById = async (req, res) => {
    try {
        const { examId } = req.params;
        console.log('getExamById called with examId:', examId);

        // Validate examId
        const examIdNum = parseInt(examId);
        if (isNaN(examIdNum) || examIdNum <= 0) {
            return res.status(400).json({ error: 'Invalid exam ID' });
        }

        // Get exam details
        const [exams] = await db.execute(`
            SELECT e.*, u.first_name, u.last_name
            FROM exams e
            JOIN users u ON e.created_by_user_id = u.id
            WHERE e.id = ?
        `, [examId]);

        if (exams.length === 0) {
            console.log('Exam not found for id:', examId);
            return res.status(404).json({ error: 'Exam not found' });
        }

        const exam = exams[0];

        // Get questions for this exam
            const [questions] = await db.execute(`
            SELECT q.*, GROUP_CONCAT(
                CONCAT(qo.option_letter, ':', qo.option_text, ':', qo.is_correct)
                ORDER BY qo.option_letter
            ) as options
            FROM questions q
            LEFT JOIN question_options qo ON q.id = qo.question_id
            WHERE q.exam_id = ?
            GROUP BY q.id
            ORDER BY q.id
        `, [examId]);

        // Format questions with options
        const formattedQuestions = questions.map(question => {
            const options = {};
            const optionsArray = question.options ? question.options.split(',') : [];

            optionsArray.forEach(optionStr => {
                const [letter, text, isCorrect] = optionStr.split(':');
                options[`option_${letter.toLowerCase()}`] = text;
            });

            // Handle TRUE_FALSE questions by mapping T->A and F->B
            let option_a = options.option_a || '';
            let option_b = options.option_b || '';
            let option_c = options.option_c || '';
            let option_d = options.option_d || '';

            if (question.question_type === 'TRUE_FALSE') {
                option_a = options.option_t || '';
                option_b = options.option_f || '';
                option_c = '';
                option_d = '';
            }

            return {
                id: question.id,
                question_text: question.question_text,
                question_type: question.question_type,
                marks: question.marks,
                correct_answer: question.correct_answer,
                clo_number: question.clo_number,
                option_a: option_a,
                option_b: option_b,
                option_c: option_c,
                option_d: option_d
            };
        });

        exam.questions = formattedQuestions;

        res.json(exam);
    } catch (error) {
        console.error('Get exam by id error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

const createExam = async (req, res) => {
    const { examName, description, durationMinutes, totalMarks, passingMarks, startTime, endTime, instructions, classId, semesterId, batchId, sectionId, questions, sections } = req.body;

    // Always create as draft
    const is_published = false;

    console.log('CreateExam controller called with data:', {
        examName, description, durationMinutes, totalMarks, passingMarks, startTime, endTime, instructions, classId, semesterId, batchId, sectionId,
        questionsCount: questions?.length || 0,
        is_published,
        userId: req.user?.id
    });

    // ----------------- VALIDATION -----------------
    if (!examName || typeof examName !== 'string' || examName.trim() === '') {
        return res.status(400).json({ error: 'Exam name is required and must be a non-empty string' });
    }

    // For draft: only require exam name. All other fields are optional at this stage.
    const allQuestions = (sections && Array.isArray(sections))
        ? sections.flatMap(s => s.questions || [])
        : (Array.isArray(questions) ? questions : []);

    // Validate questions only if provided; allow zero questions and 0 total marks
    let calculatedTotalMarks = 0;
    if (allQuestions && allQuestions.length > 0) {
        for (const question of allQuestions) {
            if (!question.question_text || typeof question.question_text !== 'string' || question.question_text.trim() === '') {
                return res.status(400).json({ error: 'Each question must have text' });
            }
            if (!question.question_type || !['MCQ', 'FILL_BLANKS', 'TRUE_FALSE', 'SHORT_ANSWER'].includes(question.question_type)) {
                return res.status(400).json({ error: 'Invalid question type' });
            }
            if (question.marks === undefined || isNaN(question.marks) || question.marks < 0) {
                return res.status(400).json({ error: 'Question must have valid marks' });
            }
            // For SHORT_ANSWER, correct_answer can be empty (manual grading)
            if (question.question_type !== 'SHORT_ANSWER' &&
                (!question.correct_answer || typeof question.correct_answer !== 'string' || question.correct_answer.trim() === '')) {
                return res.status(400).json({ error: 'Each question must have a correct answer' });
            }

            if (question.question_type === 'MCQ') {
                if (!question.option_a || !question.option_b || !question.option_c || !question.option_d) {
                    return res.status(400).json({ error: 'MCQ must include 4 options (A, B, C, D)' });
                }
                if (!['A', 'B', 'C', 'D'].includes(question.correct_answer)) {
                    return res.status(400).json({ error: 'MCQ correct answer must be A, B, C, or D' });
                }
            }

            if (question.question_type === 'FILL_BLANKS') {
                if (question.marks === undefined || isNaN(question.marks) || question.marks < 0) {
                    return res.status(400).json({ error: 'FILL_BLANKS marks must be a non-negative number' });
                }
                if (!question.correct_answer || typeof question.correct_answer !== 'string') {
                    return res.status(400).json({ error: 'FILL_BLANKS must have a valid correct answer' });
                }
                const answers = question.correct_answer.split(',').map(ans => ans.trim()).filter(ans => ans.length > 0);
                if (answers.length === 0) {
                    return res.status(400).json({ error: 'FILL_BLANKS must have at least one correct answer' });
                }
            }

            if (question.question_type === 'TRUE_FALSE') {
                if (!['True', 'False', 'true', 'false'].includes(question.correct_answer)) {
                    return res.status(400).json({ error: 'TRUE_FALSE correct answer must be True or False' });
                }
                question.correct_answer = question.correct_answer.charAt(0).toUpperCase() + question.correct_answer.slice(1).toLowerCase();
            }

            calculatedTotalMarks += parseFloat(question.marks);
        }
    }

    const finalTotalMarks = calculatedTotalMarks;

    try {
        // Get a connection from the pool for transaction
        console.log('Getting database connection for transaction...');
        const connection = await db.getConnection();

        try {
            // Start transaction
            console.log('Starting transaction...');
            await connection.query('START TRANSACTION');

            // Insert exam
            console.log('Inserting exam...');
            const defaultDuration = parseInt(durationMinutes) > 0 ? parseInt(durationMinutes) : 60;
            const defaultPassing = isNaN(parseInt(passingMarks)) ? 0 : parseInt(passingMarks);
            const start = startTime ? new Date(startTime) : new Date();
            const end = endTime ? new Date(endTime) : new Date(start.getTime() + defaultDuration * 60000);
            const [examResult] = await connection.execute(
                `INSERT INTO exams (exam_name, description, created_by_user_id, duration_minutes, total_marks, passing_marks, status, term, year, start_time, end_time, instructions, is_published)
                 VALUES (?, ?, ?, ?, ?, ?, 'DRAFT', NULL, NULL, ?, ?, ?, false)`,
                [examName, description || null, req.user.id, defaultDuration, finalTotalMarks, defaultPassing, start, end, instructions || null]
            );

            const examId = examResult.insertId;
            console.log('Exam inserted with ID:', examId);

            // Normalize assignment inputs
            const normClassId = (classId === undefined || classId === '' ? null : classId);
            const normSemesterId = (semesterId === undefined || semesterId === '' ? null : semesterId);
            const normBatchId = (batchId === undefined || batchId === '' ? null : batchId);
            const normSectionId = (sectionId === undefined || sectionId === '' ? null : sectionId);

            // Insert exam assignment to classes only if classId provided (during publish)
            if (normClassId !== null) {
                console.log('Inserting exam assignment...');
                await connection.execute(
                    `INSERT INTO exam_assigned_to_classes (exam_id, class_id, semester_id, batch_id, section_id)
                     VALUES (?, ?, ?, ?, ?)`,
                    [examId, normClassId, normSemesterId, normBatchId, normSectionId]
                );
                console.log('Exam assignment inserted');
            }

            // Insert questions only if provided
            if (allQuestions && Array.isArray(allQuestions) && allQuestions.length > 0) {
                console.log('Inserting questions...');
                for (const question of allQuestions) {
                    // Insert question
                    let questionResult;
                    try {
                        // Attempt insert including CLO if column exists
                        [questionResult] = await connection.execute(
                            `INSERT INTO questions (exam_id, question_text, question_type, marks, correct_answer, clo_number)
                             VALUES (?, ?, ?, ?, ?, ?)`,
                            [
                                examId,
                                question.question_text,
                                question.question_type,
                                question.marks || 1,
                                question.correct_answer,
                                (question.clo_number ?? null)
                            ]
                        );
                    } catch (err) {
                        // Fallback if clo_number column doesn't exist
                        if (err && err.code === 'ER_BAD_FIELD_ERROR') {
                            [questionResult] = await connection.execute(
                                `INSERT INTO questions (exam_id, question_text, question_type, marks, correct_answer)
                                 VALUES (?, ?, ?, ?, ?)`,
                                [
                                    examId,
                                    question.question_text,
                                    question.question_type,
                                    question.marks || 1,
                                    question.correct_answer
                                ]
                            );
                        } else {
                            throw err;
                        }
                    }

                    const questionId = questionResult.insertId;
                    console.log('Question inserted with ID:', questionId);

                    // Insert question options based on question type
                    if (question.question_type === 'TRUE_FALSE') {
                        // For TRUE_FALSE questions, insert True and False options
                        const trueFalseOptions = [
                            { text: 'True', letter: 'T', isCorrect: question.correct_answer === 'True' },
                            { text: 'False', letter: 'F', isCorrect: question.correct_answer === 'False' }
                        ];

                        for (const option of trueFalseOptions) {
                            await connection.execute(
                                `INSERT INTO question_options (question_id, option_text, option_letter, is_correct)
                                 VALUES (?, ?, ?, ?)`,
                                [questionId, option.text, option.letter, option.isCorrect]
                            );
                        }
                    } else if (question.question_type === 'MCQ') {
                        // For MCQ questions, insert A, B, C, D options
                        const options = ['A', 'B', 'C', 'D'];
                        for (const option of options) {
                            const optionText = question[`option_${option.toLowerCase()}`] || '';
                            const isCorrect = question.correct_answer === option;

                            await connection.execute(
                                `INSERT INTO question_options (question_id, option_text, option_letter, is_correct)
                                 VALUES (?, ?, ?, ?)`,
                                [questionId, optionText, option, isCorrect]
                            );
                        }
                    }
                    // FILL_BLANKS and SHORT_ANSWER questions don't need question_options records
                    // Their correct answers are stored directly in the questions table
                    console.log('Question options inserted for question:', questionId);
                }
            }

            // Commit transaction
            console.log('Committing transaction...');
            await connection.query('COMMIT');

            await logActivity(req.user.id, 'CREATE_EXAM', `Created exam: ${examName} with ${questions?.length || 0} questions`);

            res.status(201).json({
                message: 'Exam created successfully',
                examId: examId
            });
        } catch (error) {
            // Rollback transaction on error
            console.log('Error occurred, rolling back transaction...');
            await connection.query('ROLLBACK');
            console.error('Create exam error:', error);
            console.error('Error details:', {
                message: error.message,
                code: error.code,
                errno: error.errno,
                sqlState: error.sqlState,
                sqlMessage: error.sqlMessage
            });
            res.status(500).json({ error: 'Internal server error', details: error.message });
        } finally {
            // Always release the connection
            connection.release();
        }
    } catch (error) {
        console.error('Database connection error:', error);
        res.status(500).json({ error: 'Database connection error' });
    }
};

const updateExam = async (req, res) => {
    const { examId } = req.params;
    const { examName, description, durationMinutes, totalMarks, passingMarks, startTime, endTime, instructions, isPublished, questions } = req.body;

    // Validate examId
    const examIdNum = parseInt(examId);
    if (isNaN(examIdNum) || examIdNum <= 0) {
        return res.status(400).json({ error: 'Invalid exam ID' });
    }

    try {
        // Start transaction
        await db.execute('START TRANSACTION');

        // Update exam details
        const [examResult] = await db.execute(
            `UPDATE exams SET exam_name = ?, description = ?, duration_minutes = ?, total_marks = ?, passing_marks = ?,
             start_time = ?, end_time = ?, instructions = ?, is_published = ?, updated_at = NOW() WHERE id = ?`,
            [examName, description, durationMinutes, totalMarks, passingMarks, startTime, endTime, instructions, isPublished, examId]
        );

        if (examResult.affectedRows === 0) {
            await db.execute('ROLLBACK');
            return res.status(404).json({ error: 'Exam not found' });
        }

        // Handle questions update if provided
        if (questions && Array.isArray(questions)) {
            // Delete existing questions and their options
            await db.execute('DELETE FROM question_options WHERE question_id IN (SELECT id FROM questions WHERE exam_id = ?)', [examId]);
            await db.execute('DELETE FROM questions WHERE exam_id = ?', [examId]);

            // Insert new questions
            for (const question of questions) {
                // Insert question
                const [questionResult] = await db.execute(
                    `INSERT INTO questions (exam_id, question_text, question_type, marks, correct_answer, clo_number)
                     VALUES (?, ?, ?, ?, ?, ?)`,
                    [examId, question.question_text, question.question_type, question.marks || 1, question.correct_answer, (question.clo_number ?? null)]
                );

                const questionId = questionResult.insertId;

                // Insert question options based on question type
                if (question.question_type === 'TRUE_FALSE') {
                    // For TRUE_FALSE questions, insert True and False options
                    const trueFalseOptions = [
                        { text: 'True', letter: 'T', isCorrect: question.correct_answer === 'True' },
                        { text: 'False', letter: 'F', isCorrect: question.correct_answer === 'False' }
                    ];

                    for (const option of trueFalseOptions) {
                        await db.execute(
                            `INSERT INTO question_options (question_id, option_text, option_letter, is_correct)
                             VALUES (?, ?, ?, ?)`,
                            [questionId, option.text, option.letter, option.isCorrect]
                        );
                    }
                } else if (question.question_type === 'MCQ') {
                    // For MCQ questions, insert A, B, C, D options
                    const options = ['A', 'B', 'C', 'D'];
                    for (const option of options) {
                        const optionText = question[`option_${option.toLowerCase()}`] || '';
                        const isCorrect = question.correct_answer === option;

                        await db.execute(
                            `INSERT INTO question_options (question_id, option_text, option_letter, is_correct)
                             VALUES (?, ?, ?, ?)`,
                            [questionId, optionText, option, isCorrect]
                        );
                    }
                }
                // FILL_BLANKS and SHORT_ANSWER questions don't need question_options records
                // Their correct answers are stored directly in the questions table
            }
        }

        // Commit transaction
        await db.execute('COMMIT');

        await logActivity(req.user.id, 'UPDATE_EXAM', `Updated exam: ${examName} with ${questions?.length || 0} questions`);

        res.json({ message: 'Exam updated successfully' });
    } catch (error) {
        // Rollback transaction on error
        await db.execute('ROLLBACK');
        console.error('Update exam error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

const deleteExam = async (req, res) => {
    const { examId } = req.params;

    // Validate examId
    const examIdNum = parseInt(examId);
    if (isNaN(examIdNum) || examIdNum <= 0) {
        return res.status(400).json({ error: 'Invalid exam ID' });
    }

    try {
        // Check if exam exists and fetch its publish/status and time window
        const [exams] = await db.execute('SELECT id, is_published, start_time, end_time FROM exams WHERE id = ?', [examId]);
        if (!exams || exams.length === 0) {
            return res.status(404).json({ error: 'Exam not found' });
        }

        const exam = exams[0];
        const now = new Date();
        const startTime = exam.start_time ? new Date(exam.start_time) : null;
        const endTime = exam.end_time ? new Date(exam.end_time) : null;

        // Prevent deletion if exam is currently active (published and within start/end)
        if (exam.is_published && startTime && endTime && now >= startTime && now <= endTime) {
            return res.status(400).json({ error: 'Exam cannot be deleted while it is in progress or active' });
        }

        // Prevent deletion if any participation or results exist for this exam
        // exam_participation stores attempts/attendance; exam_results stores completed/graded results
        const [participationRows] = await db.execute('SELECT COUNT(*) as cnt FROM exam_participation WHERE exam_id = ?', [examId]);
        const participationCount = (participationRows && participationRows[0] && participationRows[0].cnt) ? participationRows[0].cnt : 0;

        const [resultRows] = await db.execute('SELECT COUNT(*) as cnt FROM exam_results WHERE exam_id = ?', [examId]);
        const resultsCount = (resultRows && resultRows[0] && resultRows[0].cnt) ? resultRows[0].cnt : 0;

        if (participationCount > 0 || resultsCount > 0) {
            return res.status(400).json({ error: 'Exam cannot be deleted because students have already participated or results exist' });
        }

        // Safe to delete now
        const [result] = await db.execute('DELETE FROM exams WHERE id = ?', [examId]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Exam not found' });
        }

        await logActivity(req.user.id, 'DELETE_EXAM', `Deleted exam with ID: ${examId}`);

        res.json({ message: 'Exam deleted successfully' });
    } catch (error) {
        console.error('Delete exam error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// ===== TEACHERS MANAGEMENT =====

const getAllTeachers = async (req, res) => {
    try {
        const [teachers] = await db.execute(`
            SELECT t.id, u.first_name, u.last_name, u.email, t.department, t.qualification, t.experience_years
            FROM teachers t
            JOIN users u ON t.user_id = u.id
            WHERE u.is_approved = true AND u.is_active = true
            ORDER BY u.first_name, u.last_name
        `);
        res.json({ teachers });
    } catch (error) {
        console.error('Get all teachers error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// ===== CLASS-TEACHER ASSIGNMENTS MANAGEMENT =====

const getAllClassTeacherAssignments = async (req, res) => {
    try {
        const [assignments] = await db.execute(`
            SELECT cta.*, c.class_name, s.semester_name, b.batch_name, sec.section_name,
                   t.teacher_id, u.first_name, u.last_name
            FROM class_teacher_assignments cta
            JOIN classes c ON cta.class_id = c.id
            JOIN teachers t ON cta.teacher_id = t.id
            JOIN users u ON t.user_id = u.id
            LEFT JOIN semesters s ON cta.semester_id = s.id
            LEFT JOIN batches b ON cta.batch_id = b.id
            LEFT JOIN sections sec ON cta.section_id = sec.id
            WHERE cta.is_active = true
            ORDER BY c.class_name, u.first_name, u.last_name
        `);
        res.json({ assignments });
    } catch (error) {
        console.error('Get all class-teacher assignments error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

const createClassTeacherAssignment = async (req, res) => {
    const { teacherId, classId, semesterId, batchId, sectionIds } = req.body;

    try {
        // Validate that teacher exists
        const [teacherExists] = await db.execute('SELECT id FROM teachers WHERE id = ?', [teacherId]);
        if (teacherExists.length === 0) {
            return res.status(400).json({ error: 'Teacher not found' });
        }

        // Validate that class exists
        const [classExists] = await db.execute('SELECT id FROM classes WHERE id = ?', [classId]);
        if (classExists.length === 0) {
            return res.status(400).json({ error: 'Class not found' });
        }

        // Validate optional fields if provided
        if (semesterId) {
            const [semesterExists] = await db.execute('SELECT id FROM semesters WHERE id = ?', [semesterId]);
            if (semesterExists.length === 0) {
                return res.status(400).json({ error: 'Semester not found' });
            }
        }

        if (batchId) {
            const [batchExists] = await db.execute('SELECT id FROM batches WHERE id = ?', [batchId]);
            if (batchExists.length === 0) {
                return res.status(400).json({ error: 'Batch not found' });
            }
        }

        // Validate sections if provided
        if (sectionIds && sectionIds.length > 0) {
            for (const sectionId of sectionIds) {
                const [sectionExists] = await db.execute('SELECT id FROM sections WHERE id = ?', [sectionId]);
                if (sectionExists.length === 0) {
                    return res.status(400).json({ error: `Section ${sectionId} not found` });
                }
            }
        }

        // Create assignments for each section (or one without section if none selected)
        const assignmentIds = [];
        
        if (sectionIds && sectionIds.length > 0) {
            // Create assignment for each section
            for (const sectionId of sectionIds) {
                const [result] = await db.execute(
                    `INSERT INTO class_teacher_assignments (teacher_id, class_id, semester_id, batch_id, section_id)
                     VALUES (?, ?, ?, ?, ?)`,
                    [teacherId, classId, semesterId || null, batchId || null, sectionId]
                );
                assignmentIds.push(result.insertId);
            }
        } else {
            // Create single assignment without specific section
            const [result] = await db.execute(
                `INSERT INTO class_teacher_assignments (teacher_id, class_id, semester_id, batch_id, section_id)
                 VALUES (?, ?, ?, ?, ?)`,
                [teacherId, classId, semesterId || null, batchId || null, null]
            );
            assignmentIds.push(result.insertId);
        }

        await logActivity(req.user.id, 'CREATE_CLASS_TEACHER_ASSIGNMENT', `Assigned teacher ${teacherId} to class ${classId} with ${sectionIds ? sectionIds.length : 0} sections`);

        res.status(201).json({
            message: 'Class-teacher assignment created successfully',
            assignmentIds: assignmentIds
        });
    } catch (error) {
        console.error('Create class-teacher assignment error:', error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'This assignment already exists' });
        }
        if (error.code === 'ER_NO_REFERENCED_ROW' || error.code === 'ER_NO_REFERENCED_ROW_2') {
            return res.status(400).json({ error: 'Invalid reference: teacher, class, semester, batch, or section does not exist' });
        }
        res.status(500).json({ error: 'Internal server error' });
    }
};

const updateClassTeacherAssignment = async (req, res) => {
    const { assignmentId } = req.params;
    const { teacherId, classId, semesterId, batchId, sectionId, isActive } = req.body;

    try {
        const [result] = await db.execute(
            `UPDATE class_teacher_assignments SET teacher_id = ?, class_id = ?, semester_id = ?, batch_id = ?, section_id = ?,
             is_active = ?, updated_at = NOW() WHERE id = ?`,
            [teacherId, classId, semesterId || null, batchId || null, sectionId || null, isActive, assignmentId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Assignment not found' });
        }

        await logActivity(req.user.id, 'UPDATE_CLASS_TEACHER_ASSIGNMENT', `Updated assignment ID: ${assignmentId}`);

        res.json({ message: 'Class-teacher assignment updated successfully' });
    } catch (error) {
        console.error('Update class-teacher assignment error:', error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'This assignment already exists' });
        }
        res.status(500).json({ error: 'Internal server error' });
    }
};

const deleteClassTeacherAssignment = async (req, res) => {
    const { assignmentId } = req.params;

    try {
        const [result] = await db.execute('DELETE FROM class_teacher_assignments WHERE id = ?', [assignmentId]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Assignment not found' });
        }

        await logActivity(req.user.id, 'DELETE_CLASS_TEACHER_ASSIGNMENT', `Deleted assignment ID: ${assignmentId}`);

        res.json({ message: 'Class-teacher assignment deleted successfully' });
    } catch (error) {
        console.error('Delete class-teacher assignment error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// ===== QUESTION BANK MANAGEMENT =====

const getAllQuestions = async (req, res) => {
    try {
        const { type, search, exam_id } = req.query;
        
        // Build WHERE conditions
        let whereConditions = [];
        let params = [];
        
        // Filter by question type
        if (type && type !== 'all') {
            whereConditions.push('q.question_type = ?');
            params.push(type);
        }
        
        // Search in question text
        if (search) {
            whereConditions.push('(q.question_text LIKE ? OR q.correct_answer LIKE ?)');
            params.push(`%${search}%`, `%${search}%`);
        }
        
        // Filter by exam
        if (exam_id) {
            whereConditions.push('q.exam_id = ?');
            params.push(exam_id);
        }
        
        const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';
        
        const [questions] = await db.execute(`
            SELECT
                q.id, q.exam_id, q.question_text, q.question_type, q.marks,
                q.correct_answer, q.clo_number, q.created_at,
                e.exam_name,
                GROUP_CONCAT(CONCAT(qo.option_letter, '|||', qo.option_text) ORDER BY qo.option_letter SEPARATOR '^^^') AS options_concat
            FROM questions q
            LEFT JOIN exams e ON q.exam_id = e.id
            LEFT JOIN question_options qo ON q.id = qo.question_id
            ${whereClause}
            GROUP BY q.id
            ORDER BY q.created_at DESC
        `, params);
        
        const formattedQuestions = questions.map(question => {
            const options = {};
            if (question.options_concat) {
                question.options_concat.split('^^^').forEach(optionStr => {
                    const [letter, text] = optionStr.split('|||');
                    if (letter && text) {
                        options[`option_${letter.toLowerCase()}`] = text;
                    }
                });
            }
            return { ...question, options };
        });
        
        res.json({ questions: formattedQuestions });
    } catch (error) {
        console.error('Get all questions error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

const getQuestionById = async (req, res) => {
    try {
        const { questionId } = req.params;
        
        // Get question details
        const [questions] = await db.execute(`
            SELECT q.*, e.exam_name
            FROM questions q
            LEFT JOIN exams e ON q.exam_id = e.id
            WHERE q.id = ?
        `, [questionId]);
        
        if (questions.length === 0) {
            return res.status(404).json({ error: 'Question not found' });
        }
        
        const question = questions[0];
        
        // Get options for MCQ questions
        if (question.question_type === 'MCQ') {
            const [options] = await db.execute(`
                SELECT option_letter, option_text, is_correct
                FROM question_options
                WHERE question_id = ?
                ORDER BY option_letter
            `, [questionId]);
            
            question.options = options;
        }
        
        res.json({ question });
    } catch (error) {
        console.error('Get question by id error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

const getAllStudentResults = async (req, res) => {
    try {
        // Extract filter parameters from query
        const { class_id, semester_id, batch_id, section_id, exam_id } = req.query;

        // Build dynamic WHERE conditions
        let whereConditions = [];
        let params = [];

        // Add exam filter if provided and not empty
        if (exam_id && exam_id !== '' && exam_id !== 'all') {
            whereConditions.push('e.id = ?');
            params.push(parseInt(exam_id));
        }

        // Add class filter if provided and not empty
        if (class_id && class_id !== '' && class_id !== 'all') {
            whereConditions.push('s.class_id = ?');
            params.push(parseInt(class_id));
        }

        // Add semester filter if provided and not empty
        if (semester_id && semester_id !== '' && semester_id !== 'all') {
            whereConditions.push('s.semester_id = ?');
            params.push(parseInt(semester_id));
        }

        // Add batch filter if provided and not empty
        if (batch_id && batch_id !== '' && batch_id !== 'all') {
            whereConditions.push('s.batch_id = ?');
            params.push(parseInt(batch_id));
        }

        // Add section filter if provided and not empty
        if (section_id && section_id !== '' && section_id !== 'all') {
            whereConditions.push('s.section_id = ?');
            params.push(parseInt(section_id));
        }

        // Build the WHERE clause
        const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

        // Get completed results
        const completedQuery = `
            SELECT
                er.id as result_id,
                COALESCE(SUM(eqr.marks_obtained), er.total_marks_obtained) as total_marks_obtained,
                er.percentage,
                er.is_passed,
                er.created_at as submitted_at,
                e.exam_name,
                e.total_marks,
                e.passing_marks,
                u.first_name,
                u.last_name,
                u.email,
                u.username,
                c.class_name,
                sem.semester_name,
                b.batch_name,
                sec.section_name,
                'COMPLETED' as status
            FROM exam_results er
            JOIN exams e ON er.exam_id = e.id
            JOIN students s ON er.student_id = s.id
            JOIN users u ON s.user_id = u.id
            LEFT JOIN classes c ON s.class_id = c.id
            LEFT JOIN semesters sem ON s.semester_id = sem.id
            LEFT JOIN batches b ON s.batch_id = b.id
            LEFT JOIN sections sec ON s.section_id = sec.id
            LEFT JOIN exam_question_results eqr ON er.id = eqr.result_id
            ${whereClause}
            GROUP BY er.id, er.percentage, er.is_passed, er.created_at, e.exam_name, e.total_marks, e.passing_marks, u.first_name, u.last_name, u.email, u.username, c.class_name, sem.semester_name, b.batch_name, sec.section_name
        `;

        const [completedResults] = await db.execute(completedQuery, params);

        // Process completed results to handle manual grading status
        const processedCompletedResults = completedResults.map(result => {
            // Check if this result has placeholder values (indicating it was manually graded)
            // If percentage is 0 and is_passed is false, but we have marks, it might be a placeholder
            if (result.percentage === 0 && result.is_passed === false && result.total_marks_obtained > 0) {
                // This might be a placeholder - check if there are actual question results
                return result; // Keep as is for now, we'll handle this in the frontend
            }
            return result;
        });

        // Get pending results
        const pendingQuery = `
            SELECT
                ep.id as result_id,
                NULL as total_marks_obtained,
                NULL as percentage,
                NULL as is_passed,
                ep.end_time as submitted_at,
                e.exam_name,
                e.total_marks,
                e.passing_marks,
                u.first_name,
                u.last_name,
                u.email,
                u.username,
                c.class_name,
                sem.semester_name,
                b.batch_name,
                sec.section_name,
                'PENDING_GRADING' as status
            FROM exam_participation ep
            JOIN exams e ON ep.exam_id = e.id
            JOIN students s ON ep.student_id = s.id
            JOIN users u ON s.user_id = u.id
            LEFT JOIN classes c ON s.class_id = c.id
            LEFT JOIN semesters sem ON s.semester_id = sem.id
            LEFT JOIN batches b ON s.batch_id = b.id
            LEFT JOIN sections sec ON s.section_id = sec.id
            WHERE ep.status = 'PENDING_GRADING'
            AND ep.id NOT IN (SELECT participation_id FROM exam_results)
            ${whereClause ? `AND ${whereClause.replace('WHERE ', '')}` : ''}
        `;

        const [pendingResults] = await db.execute(pendingQuery, params);

        // Combine results and sort by submission time
        const allResults = [...processedCompletedResults, ...pendingResults];
        allResults.sort((a, b) => new Date(b.submitted_at) - new Date(a.submitted_at));

        res.json({ results: allResults });
    } catch (error) {
        console.error('Get all student results error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

const getStudentResultDetails = async (req, res) => {
    const { resultId } = req.params;

    try {
        // Validate resultId
        if (!resultId || isNaN(resultId)) {
            return res.status(400).json({ error: 'Invalid result ID' });
        }

        // First, try to get from exam_results (completed results)
        const [resultRows] = await db.execute(
            `SELECT er.*, e.exam_name, e.total_marks, e.passing_marks, 'COMPLETED' as status
             FROM exam_results er
             JOIN exams e ON er.exam_id = e.id
             WHERE er.id = ?`,
            [resultId]
        );

        let result, status, isCompleted = false;

        if (resultRows.length > 0) {
            // This is a completed result
            result = resultRows[0];
            status = 'COMPLETED';
            isCompleted = true;
        } else {
            // Check if this is a pending result (participation ID)
            const [participationRows] = await db.execute(
                `SELECT ep.*, e.exam_name, e.total_marks, e.passing_marks, 'PENDING' as status
                 FROM exam_participation ep
                 JOIN exams e ON ep.exam_id = e.id
                 WHERE ep.id = ? AND ep.status = 'PENDING_GRADING'`,
                [resultId]
            );

            if (participationRows.length === 0) {
                return res.status(404).json({ error: 'Result not found' });
            }

            result = participationRows[0];
            status = 'PENDING';
            isCompleted = false;
        }

        // Get student information
        const [studentRows] = await db.execute(
            `SELECT s.id, u.first_name, u.last_name, u.email, u.username,
                    c.class_name, sem.semester_name, b.batch_name, sec.section_name
             FROM students s
             JOIN users u ON s.user_id = u.id
             LEFT JOIN classes c ON s.class_id = c.id
             LEFT JOIN semesters sem ON s.semester_id = sem.id
             LEFT JOIN batches b ON s.batch_id = b.id
             LEFT JOIN sections sec ON s.section_id = sec.id
             WHERE s.id = ?`,
            [result.student_id]
        );

        if (studentRows.length === 0) {
            return res.status(404).json({ error: 'Student not found' });
        }

        const student = studentRows[0];

        // Prepare response data
        const responseData = {
            exam: {
                exam_name: result.exam_name,
                total_marks: result.total_marks,
                passing_marks: result.passing_marks
            },
            student: student,
            summary: {
                marks_obtained: 0, // Will be calculated from question results
                percentage: 0, // Will be calculated from question results
                is_passed: false, // Will be calculated from question results
                submitted_at: result.created_at || result.end_time,
                status: status
            },
            questions: {},
            sections: {}
        };

        if (isCompleted) {
            // Get detailed question results for completed exams
            const [questionResults] = await db.execute(
                `SELECT eqr.*, q.question_text, q.question_type, q.correct_answer, q.marks, q.clo_number
                 FROM exam_question_results eqr
                 JOIN questions q ON eqr.question_id = q.id
                 WHERE eqr.result_id = ?
                 ORDER BY q.question_type, q.id`,
                [resultId]
            );

            // Group results by question type and calculate totals
            const sections = {};
            let totalMarksByType = {};
            let obtainedMarksByType = {};
            let totalMarksObtained = 0;

            questionResults.forEach(qr => {
                const type = qr.question_type;
                if (!sections[type]) {
                    sections[type] = [];
                    totalMarksByType[type] = 0;
                    obtainedMarksByType[type] = 0;
                }
                sections[type].push({
                    question_text: qr.question_text,
                    correct_answer: qr.correct_answer,
                    student_answer: qr.student_answer,
                    marks_obtained: qr.marks_obtained,
                    marks: qr.marks,
                    is_correct: qr.is_correct,
                    clo_number: qr.clo_number
                });
                totalMarksByType[type] += parseFloat(qr.marks);
                obtainedMarksByType[type] += parseFloat(qr.marks_obtained);
                totalMarksObtained += parseFloat(qr.marks_obtained);
            });

            // Calculate overall percentage and pass/fail status
            const totalMarks = parseFloat(result.total_marks);
            const passingMarks = parseFloat(result.passing_marks);
            const percentage = totalMarks > 0 ? ((totalMarksObtained / totalMarks) * 100).toFixed(1) : 0;
            const isPassed = totalMarksObtained >= passingMarks;

            // Update summary with calculated values
            responseData.summary.marks_obtained = totalMarksObtained;
            responseData.summary.percentage = percentage;
            responseData.summary.is_passed = isPassed;

            // Create section summaries
            Object.keys(sections).forEach(type => {
                const totalQuestions = sections[type].length;
                const totalMarks = totalMarksByType[type];
                const obtainedMarks = obtainedMarksByType[type];
                const sectionPercentage = totalMarks > 0 ? ((obtainedMarks / totalMarks) * 100).toFixed(1) : 0;

                responseData.sections[type] = {
                    type: type,
                    total_questions: totalQuestions,
                    total_marks: totalMarks,
                    obtained_marks: obtainedMarks,
                    percentage: sectionPercentage
                };
            });

            responseData.questions = sections;
        } else {
            // For pending exams, only show basic information without correct/incorrect details
            const [questionRows] = await db.execute(
                `SELECT q.question_text, q.question_type, q.marks, q.correct_answer,
                        sa.answer_text as student_answer
                 FROM questions q
                 LEFT JOIN student_answers sa ON q.id = sa.question_id AND sa.participation_id = ?
                 WHERE q.exam_id = ?
                 ORDER BY q.question_type, q.id`,
                [resultId, result.exam_id]
            );

            // Group questions by type (without showing correct/incorrect status)
            const sections = {};
            let totalMarksByType = {};

            questionRows.forEach(q => {
                const type = q.question_type;
                if (!sections[type]) {
                    sections[type] = [];
                    totalMarksByType[type] = 0;
                }
                sections[type].push({
                    question_text: q.question_text,
                    student_answer: q.student_answer || 'Not answered',
                    marks: q.marks,
                    marks_obtained: 0, // Not graded yet
                    is_correct: null // Not determined yet
                });
                totalMarksByType[type] += parseFloat(q.marks);
            });

            // Create section summaries for pending exams
            Object.keys(sections).forEach(type => {
                const totalQuestions = sections[type].length;
                const totalMarks = totalMarksByType[type];

                responseData.sections[type] = {
                    type: type,
                    total_questions: totalQuestions,
                    total_marks: totalMarks,
                    obtained_marks: 0, // Not graded yet
                    percentage: 0 // Not calculated yet
                };
            });

            responseData.questions = sections;
        }

        res.json(responseData);
    } catch (error) {
        console.error('Get student result details error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};



module.exports = {
    addAdmin,
    getDashboardStats,
    getPendingApprovals,
    approveUser,
    rejectUser,
    getAllUsers,
    getAllStudents,
    updateUser,
    toggleUserStatus,
    // Classes
    getAllClasses,
    createClass,
    updateClass,
    deleteClass,
    // Semesters
    getAllSemesters,
    createSemester,
    updateSemester,
    deleteSemester,
    // Batches
    getAllBatches,
    createBatch,
    updateBatch,
    deleteBatch,
    // Sections
    getAllSections,
    createSection,
    updateSection,
    deleteSection,
    // Departments
    getAllDepartments,
    createDepartment,
    updateDepartment,
    deleteDepartment,
    // Qualifications
    getAllQualifications,
    createQualification,
    updateQualification,
    deleteQualification,
    // Exams
    getAllExams,
    getExamById,
    createExam,
    updateExam,
    deleteExam,
    // Student Results
    getAllStudentResults,
    getStudentResultDetails,
    // Teachers
    getAllTeachers,
    // Class-Teacher Assignments
    getAllClassTeacherAssignments,
    createClassTeacherAssignment,
    updateClassTeacherAssignment,
    deleteClassTeacherAssignment,
    // Question Bank
    getAllQuestions,
    getQuestionById
};


