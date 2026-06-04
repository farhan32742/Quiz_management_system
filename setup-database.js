const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

async function setupDatabase() {
    let connection;

    try {
        // Create database connection with default credentials
        connection = await mysql.createConnection({
            host: 'localhost',
            user: 'root',
            password: '0713',
            multipleStatements: true
        });

        console.log('Connected to MySQL server');

        // Create database if it doesn't exist
        await connection.execute('CREATE DATABASE IF NOT EXISTS online_exam_platform');
        await connection.query('USE online_exam_platform');
        console.log('Database created/selected successfully');

        // Read and execute schema
        const schemaPath = path.join(__dirname, 'database', 'schema.sql');
        const schema = fs.readFileSync(schemaPath, 'utf8');

        await connection.query(schema);
        console.log('Database schema created successfully');

        // Create test teacher user
        const hashedPassword = await bcrypt.hash('teacher123', 10);

        // Check if teacher user already exists
        const [existingUsers] = await connection.execute(
            'SELECT id FROM users WHERE username = ?',
            ['testteacher']
        );

        if (existingUsers.length === 0) {
            // Create test teacher user
            const [userResult] = await connection.execute(
                'INSERT INTO users (username, email, password_hash, first_name, last_name, role_id, is_approved, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                ['testteacher', 'teacher@test.com', hashedPassword, 'Test', 'Teacher', 2, true, true]
            );

            const userId = userResult.insertId;

            // Create teacher profile
            await connection.execute(
                'INSERT INTO teachers (user_id, teacher_id, department, qualification) VALUES (?, ?, ?, ?)',
                [userId, 'T001', 'Computer Science', 'M.Sc.']
            );

            console.log('Test teacher user created successfully');
            console.log('Username: testteacher');
            console.log('Password: teacher123');
        } else {
            console.log('Test teacher user already exists');
        }

        // Create test student user
        const studentHashedPassword = await bcrypt.hash('student123', 10);

        const [existingStudentUsers] = await connection.execute(
            'SELECT id FROM users WHERE username = ?',
            ['teststudent']
        );

        if (existingStudentUsers.length === 0) {
            // Create test student user
            const [studentUserResult] = await connection.execute(
                'INSERT INTO users (username, email, password_hash, first_name, last_name, role_id, is_approved, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                ['teststudent', 'student@test.com', studentHashedPassword, 'Test', 'Student', 3, true, true]
            );

            const studentUserId = studentUserResult.insertId;

            // Create student profile
            await connection.execute(
                'INSERT INTO students (user_id, student_id, class_id, semester_id, batch_id, section_id) VALUES (?, ?, ?, ?, ?, ?)',
                [studentUserId, 'S001', 1, 1, 1, 1]
            );

            console.log('Test student user created successfully');
            console.log('Username: teststudent');
            console.log('Password: student123');
        } else {
            console.log('Test student user already exists');
        }

        // Assign teacher to class
        const [teacherResult] = await connection.execute(
            'SELECT id FROM teachers WHERE user_id = (SELECT id FROM users WHERE username = "testteacher")'
        );

        if (teacherResult.length > 0) {
            const teacherId = teacherResult[0].id;

            // Check if assignment already exists
            const [existingAssignment] = await connection.execute(
                'SELECT id FROM class_teacher_assignments WHERE teacher_id = ? AND class_id = ?',
                [teacherId, 1]
            );

            if (existingAssignment.length === 0) {
                await connection.execute(
                    'INSERT INTO class_teacher_assignments (teacher_id, class_id, semester_id, batch_id, section_id, is_active) VALUES (?, ?, ?, ?, ?, ?)',
                    [teacherId, 1, 1, 1, 1, true]
                );
                console.log('Teacher assigned to Class 10 successfully');
            } else {
                console.log('Teacher already assigned to class');
            }
        }

        console.log('\n=== SETUP COMPLETE ===');
        console.log('Database initialized with test data');
        console.log('You can now:');
        console.log('1. Login as teacher: testteacher / teacher123');
        console.log('2. Login as student: teststudent / student123');
        console.log('3. Access teacher results at: /exams/teacher/results');

    } catch (error) {
        console.error('Setup error:', error);
        console.error('Error details:', error.message);
    } finally {
        if (connection) {
            await connection.end();
            console.log('Database connection closed');
        }
    }
}

// Run setup
setupDatabase();
