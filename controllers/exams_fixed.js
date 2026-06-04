const db = require('../config/db');
const { logActivity } = require('../utils/logger');

const createExam = async (req, res) => {
    try {
        const { examName, description, durationMinutes, totalMarks, passingMarks, startTime, endTime, instructions, classId, semesterId, batchId, sectionId } = req.body;
        const created_by_user_id = req.user.id;

        // Validation
        if (!examName || typeof examName !== 'string' || examName.trim() === '') {
            return res.status(400).json({ error: 'Exam name is required and must be a non-empty string' });
        }
        if (!durationMinutes || isNaN(durationMinutes) || durationMinutes <= 0) {
            return res.status(400).json({ error: 'Duration must be a positive number' });
        }
        if (!totalMarks || isNaN(totalMarks) || totalMarks <= 0) {
            return res.status(400).json({ error: 'Total marks must be a positive number' });
        }
        if (passingMarks === undefined || isNaN(passingMarks) || passingMarks < 0 || passingMarks > totalMarks) {
            return res.status(400).json({ error: 'Passing marks must be a non-negative number and cannot exceed total marks' });
        }
        if (!classId) {
            return res.status(400).json({ error: 'Valid class ID is required' });
        }
        if (!startTime || isNaN(Date.parse(startTime))) {
            return res.status(400).json({ error: 'Valid start time is required' });
        }
        if (!endTime || isNaN(Date.parse(endTime))) {
            return res.status(400).json({ error: 'Valid end time is required' });
        }

        // Verify that the classId is assigned to the teacher
        const [assignedClasses] = await db.execute(
            'SELECT cta.class_id FROM class_teacher_assignments cta JOIN teachers t ON cta.teacher_id = t.id WHERE t.user_id = ? AND cta.class_id = ?',
            [created_by_user_id, classId]
        );
        if (assignedClasses.length === 0) {
            return res.status(403).json({ error: 'You are not assigned to this class and cannot create exams for it' });
        }

        const examData = {
            exam_name: examName,
            description: description || null,
            duration_minutes: parseInt(durationMinutes),
            total_marks: parseInt(totalMarks),
            passing_marks: parseInt(passingMarks),
            start_time: new Date(startTime),
            end_time: new Date(endTime),
            instructions: instructions || null,
            created_by_user_id
        };

        const queryParams = [
            examData.exam_name,
            examData.description,
            examData.duration_minutes,
            examData.total_marks,
            examData.passing_marks,
            examData.start_time,
            examData.end_time,
            examData.instructions,
            examData.created_by_user_id
        ].map(param => param === undefined ? null : param);

        const [result] = await db.execute(
            'INSERT INTO exams (exam_name, description, duration_minutes, total_marks, passing_marks, start_time, end_time, instructions, created_by_user_id, is_published) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [...queryParams, true]
        );

        const examId = result.insertId;

        // If class assignment data is provided, assign the exam to the class
        if (classId) {
            await db.execute(
                'INSERT INTO exam_assigned_to_classes (exam_id, class_id, semester_id, batch_id, section_id) VALUES (?, ?, ?, ?, ?)',
                [examId, classId, semesterId || null, batchId || null, sectionId || null]
            );
        }

        await logActivity(created_by_user_id, 'EXAM_CREATE', `Created exam: ${examName}`);

        res.status(201).json({
            message: 'Exam created successfully',
            examId: examId
        });
    } catch (error) {
        console.error('Create exam error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

const getExams = async (req, res) => {
    try {
        const userId = req.user.id;
        const role = req.user.role_name;

        let query = `
            SELECT e.*, u.first_name, u.last_name
            FROM exams e
            JOIN users u ON e.created_by_user_id = u.id
        `;
        let params = [];
        let whereConditions = [];

        if (role === 'Student') {
            whereConditions.push(`e.is_published = TRUE AND e.id IN (
                SELECT exam_id FROM exam_assigned_to_classes eatc
                JOIN students s ON eatc.class_id = s.class_id
                WHERE s.user_id = ?
            )`);
            params.push(userId);
        } else if (role === 'Teacher') {
            // Show exams created by teacher (both published and unpublished) OR exams created by admin for teacher's assigned classes (only published)
            whereConditions.push(`(
                (e.created_by_user_id = ?) OR
                (e.is_published = TRUE AND e.created_by_user_id IN (
                    SELECT u.id FROM users u JOIN roles r ON u.role_id = r.id WHERE r.role_name = 'Admin'
                ) AND e.id IN (
                    SELECT eatc.exam_id
                    FROM exam_assigned_to_classes eatc
                    JOIN class_teacher_assignments cta ON eatc.class_id = cta.class_id
                    JOIN teachers t ON cta.teacher_id = t.id
                    WHERE t.user_id = ? AND cta.is_active = TRUE
                ))
            )`);
            params.push(userId, userId);
        } else {
            // For other roles (like Admin), show all published exams
            whereConditions.push('e.is_published = TRUE');
        }

        if (whereConditions.length > 0) {
            query += ' WHERE ' + whereConditions.join(' AND ');
        }

        query += ' ORDER BY e.start_time DESC';

        const [exams] = await db.execute(query, params);
        res.json(exams);
    } catch (error) {
        console.error('Get exams error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// ... rest of the file remains the same
