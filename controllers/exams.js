const db = require('../config/db');
const { logActivity } = require('../utils/logger');


// =============================
// CREATE EXAM
// =============================
const createExam = async (req, res) => {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        let {
            examName,
            description = null,
            durationMinutes = null,
            totalMarks = 0,
            passingMarks = null,
            startTime = null,
            endTime = null,
            instructions = null,
            classId = null,
            semesterId = null,
            batchId = null,
            sectionId = null,
            sections
        } = req.body;
        const created_by_user_id = req.user.id;
        console.log('createExam: req.body', req.body); // Log entire request body
        console.log('createExam: created_by_user_id', created_by_user_id); // Log created_by_user_id

        const isPublished = req.body.isPublished || false; // Default to draft

        // ----------------- VALIDATION -----------------
        const validationErrors = [];

        if (!examName || typeof examName !== 'string' || examName.trim() === '') {
            validationErrors.push('Exam name is required and must be a non-empty string');
        }

        // For published exams, these fields are mandatory
        if (isPublished) {
            if (!durationMinutes || isNaN(durationMinutes) || durationMinutes <= 0) {
                validationErrors.push('Duration in minutes is required and must be a positive number for published exams');
            }

            if (passingMarks === null || isNaN(passingMarks) || passingMarks < 0) {
                validationErrors.push('Passing marks is required and must be a non-negative number for published exams');
            }

            if (!startTime) {
                validationErrors.push('Start time is required for published exams');
            }

            if (!endTime) {
                validationErrors.push('End time is required for published exams');
            }

            if (startTime && endTime && new Date(startTime) >= new Date(endTime)) {
                validationErrors.push('End time must be after start time for published exams');
            }
        }

        // Sections with questions are always required for exam creation (draft or published)
        if (!sections || !Array.isArray(sections) || sections.length === 0) {
            validationErrors.push('At least one section with questions is required');
        }

        // Return validation errors if any
        if (validationErrors.length > 0) {
            await connection.rollback(); // Rollback before sending 400
            return res.status(400).json({ details: validationErrors });
        }

        // Previously: enforce teacher must be assigned to the selected class.
        // Relaxed: allow exam creation even if teacher isn't assigned to the class.
        // This enables teachers to create exams for any class they select in the UI.
        try {
            const [assignedClasses] = await connection.execute(
                `SELECT cta.class_id
                 FROM class_teacher_assignments cta
                 JOIN teachers t ON cta.teacher_id = t.id
                 WHERE t.user_id = ? AND cta.class_id = ?`,
                [created_by_user_id, classId]
            );
            if (assignedClasses.length === 0) {
                // Not assigned; proceed without blocking
                console.warn('Teacher not assigned to classId', classId, 'but proceeding with exam creation');
            }
        } catch (assignmentCheckError) {
            // On any error while checking, proceed without blocking creation
            console.warn('Assignment check failed, proceeding:', assignmentCheckError?.message);
        }

        // Validate sections and questions
        let calculatedTotalMarks = 0;
        let allQuestions = [];
        let sectionOrder = 1;

        for (const section of sections) {
            if (!section.section_name || typeof section.section_name !== 'string' || section.section_name.trim() === '') {
                validationErrors.push('Each section must have a name');
            }
            if (!section.questions || !Array.isArray(section.questions) || section.questions.length === 0) {
                validationErrors.push('Each section must contain at least one question');
                continue;
            }

            for (const question of section.questions) {
                if (!question.question_text || typeof question.question_text !== 'string' || question.question_text.trim() === '') {
                    await connection.rollback(); // Rollback before sending 400
                    return res.status(400).json({ error: 'Each question must have text' });
                }
                if (!question.question_type || !['MCQ', 'FILL_BLANKS', 'TRUE_FALSE', 'SHORT_ANSWER', 'SHORT_ANSWERS'].includes(question.question_type)) {
                    await connection.rollback(); // Rollback before sending 400
                    return res.status(400).json({ error: 'Invalid question type' });
                }
                if (!question.marks || isNaN(question.marks) || question.marks <= 0) {
                    await connection.rollback(); // Rollback before sending 400
                    return res.status(400).json({ error: 'Question must have valid marks' });
                }

                // For SHORT_ANSWER and SHORT_ANSWERS, correct_answer can be empty (manual grading)
                if ((question.question_type !== 'SHORT_ANSWER' && question.question_type !== 'SHORT_ANSWERS') &&
                    (!question.correct_answer || typeof question.correct_answer !== 'string' || question.correct_answer.trim() === '')) {
                    await connection.rollback(); // Rollback before sending 400
                    return res.status(400).json({ error: 'Each question must have a correct answer' });
                }

                // MCQ validation
                if (question.question_type === 'MCQ') {
                    if (!question.options || !question.options.option_a || !question.options.option_b || !question.options.option_c || !question.options.option_d) {
                        await connection.rollback(); // Rollback before sending 400
                        return res.status(400).json({ error: 'MCQ must include 4 options (A, B, C, D)' });
                    }
                    if (!['A', 'B', 'C', 'D'].includes(question.correct_answer)) {
                        await connection.rollback(); // Rollback before sending 400
                        return res.status(400).json({ error: 'MCQ correct answer must be A, B, C, or D' });
                    }
                }

                // True/False validation
                if (question.question_type === 'TRUE_FALSE') {
                    if (!['True', 'False', 'true', 'false'].includes(question.correct_answer)) {
                        await connection.rollback(); // Rollback before sending 400
                        return res.status(400).json({ error: 'TRUE_FALSE correct answer must be True or False' });
                    }
                    // Normalize to title case
                    question.correct_answer = question.correct_answer.charAt(0).toUpperCase() + question.correct_answer.slice(1).toLowerCase();
                    // For TRUE_FALSE questions, options are not required, so skip options validation
                }

                // Normalize SHORT_ANSWERS to SHORT_ANSWER for database consistency
                if (question.question_type === 'SHORT_ANSWERS') {
                    question.question_type = 'SHORT_ANSWER';
                }

                calculatedTotalMarks += parseFloat(question.marks);
                allQuestions.push(question); // Add to flat array
            }

        // Assign section order
        section.section_order = sectionOrder++;
        }

    // Set totalMarks to the calculated sum to prevent mismatch
    totalMarks = calculatedTotalMarks;

    console.log('createExam: allQuestions before DB insertion', allQuestions); // Log all questions array

        // Insert exam
        const examData = {
            exam_name: examName,
            description,
            duration_minutes: durationMinutes,
            total_marks: parseInt(totalMarks),
            passing_marks: passingMarks,
            start_time: startTime ? new Date(startTime) : null,
            end_time: endTime ? new Date(endTime) : null,
            instructions,
            created_by_user_id,
            is_published: isPublished
        };

        const [examResult] = await connection.execute(
            `INSERT INTO exams (exam_name, description, duration_minutes, total_marks, passing_marks, start_time, end_time, instructions, created_by_user_id, is_published)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                examData.exam_name,
                examData.description,
                examData.duration_minutes,
                examData.total_marks,
                examData.passing_marks,
                examData.start_time,
                examData.end_time,
                examData.instructions,
                examData.created_by_user_id,
                examData.is_published
            ]
        );
        const examId = examResult.insertId;

        // Assign exam to class if provided
        if (classId) {
            await connection.execute(
                `INSERT INTO exam_assigned_to_classes (exam_id, class_id, semester_id, batch_id, section_id)
                 VALUES (?, ?, ?, ?, ?)`,
                [examId, classId, semesterId, batchId, sectionId]
            );
        }

        // Insert sections and questions
        for (const section of sections) {
            const [sectionResult] = await connection.execute(
                `INSERT INTO exam_sections (exam_id, section_name, section_order)
                 VALUES (?, ?, ?)`,
                [examId, section.section_name, section.section_order]
            );
            const sectionId = sectionResult.insertId;

            for (const question of section.questions) {
                // Insert question into the 'questions' table
                let questionResult;
                try {
                    [questionResult] = await connection.execute(
                        `INSERT INTO questions (exam_id, question_text, question_type, marks, correct_answer, explanation)
                         VALUES (?, ?, ?, ?, ?, ?)`,
                        [
                            examId,
                            question.question_text,
                            question.question_type,
                            question.marks,
                            question.correct_answer || null,
                            question.explanation || null
                        ]
                    );
                } catch (err) {
                    console.error("Error inserting question:", err);
                    throw err; // Re-throw to trigger rollback
                }

                const questionId = questionResult.insertId;

                // Insert question options based on question type
                if (question.question_type === 'MCQ') {
                    const options = ['A', 'B', 'C', 'D'];
                    for (const optionLetter of options) {
                        const optionText = question.options[`option_${optionLetter.toLowerCase()}`] || '';
                        const isCorrect = question.correct_answer === optionLetter;
                        await connection.execute(
                            `INSERT INTO question_options (question_id, option_text, option_letter, is_correct)
                             VALUES (?, ?, ?, ?)`,
                            [questionId, optionText, optionLetter, isCorrect]
                        );
                    }
                } else if (question.question_type === 'TRUE_FALSE') {
                    const trueFalseOptions = [
                        { text: 'True', letter: 'T' },
                        { text: 'False', letter: 'F' }
                    ];

                    for (const option of trueFalseOptions) {
                        const isCorrect = question.correct_answer === option.text;
                        await connection.execute(
                            `INSERT INTO question_options (question_id, option_text, option_letter, is_correct)
                             VALUES (?, ?, ?, ?)`,
                            [questionId, option.text, option.letter, isCorrect]
                        );
                    }
                }
            }
        }

        // Commit transaction
        await connection.commit();

        // Log activity
        await logActivity(created_by_user_id, 'EXAM_CREATE', `Created exam: ${examName}`);

        res.status(201).json({
            message: 'Exam created successfully',
            examId: examId
        });
    } catch (error) {
        await connection.rollback();
        console.error('Create exam error:', error);
        res.status(500).json({ error: 'Internal server error' });
    } finally {
        connection.release();
    }
};

// =============================
// GET EXAM BY ID
// =============================
const getExamById = async (req, res) => {
    try {
        const { id } = req.params;
        const examId = parseInt(id);

        if (isNaN(examId) || examId <= 0) {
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
            return res.status(404).json({ error: 'Exam not found' });
        }

        const exam = exams[0];

        // Get sections and questions
        const [sections] = await db.execute(`
            SELECT es.*, GROUP_CONCAT(
                CONCAT(eq.id, '|||', eq.question_text, '|||', eq.question_type, '|||', eq.options, '|||', eq.correct_answer, '|||', eq.marks, '|||', eq.explanation)
                ORDER BY eq.id
            ) as questions_concat
            FROM exam_sections es
            LEFT JOIN exam_questions eq ON es.id = eq.section_id
            WHERE es.exam_id = ?
            GROUP BY es.id
            ORDER BY es.section_order
        `, [examId]);

        // Format sections with questions
        const formattedSections = sections.map(section => {
            const questions = [];
            if (section.questions_concat) {
                section.questions_concat.split(',').forEach(questionStr => {
                    const [id, text, type, options, correct_answer, marks, explanation] = questionStr.split('|||');
                    const question = {
                        id: parseInt(id),
                        question_text: text,
                        question_type: type,
                        correct_answer: correct_answer,
                        marks: parseFloat(marks),
                        explanation: explanation || null
                    };

                    if (type === 'MCQ' && options) {
                        question.options = JSON.parse(options);
                    }

                    questions.push(question);
                });
            }

            return {
                section_name: section.section_name,
                section_order: section.section_order,
                questions: questions
            };
        });

        exam.sections = formattedSections;

        res.json(exam);
    } catch (error) {
        console.error('Get exam by id error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// =============================
// GET PENDING GRADING EXAMS
// =============================
const getPendingGradingExams = async (req, res) => {
    try {
        const teacherId = req.user.id; // Assuming req.user.id is the teacher's user ID

        const [ungradedExams] = await db.execute(
            `
            SELECT
                e.id AS exam_id,
                e.exam_name,
                e.total_marks,
                se.id AS student_exam_id,
                u.first_name AS student_first_name,
                u.last_name AS student_last_name,
                COUNT(q.id) AS total_questions,
                SUM(CASE WHEN q.question_type IN ('SHORT_ANSWER', 'ESSAY') THEN 1 ELSE 0 END) AS essay_questions_count,
                SUM(CASE WHEN sa.grade IS NULL AND q.question_type IN ('SHORT_ANSWER', 'ESSAY') THEN 1 ELSE 0 END) AS ungraded_essay_questions_count
            FROM exams e
            JOIN student_exams se ON e.id = se.exam_id
            JOIN users u ON se.student_id = u.id
            JOIN questions q ON e.id = q.exam_id
            LEFT JOIN student_answers sa ON q.id = sa.question_id AND se.id = sa.student_exam_id
            WHERE e.created_by_user_id = ?
              AND e.is_published = 1
              AND se.status = 'submitted'
              AND q.question_type IN ('SHORT_ANSWER', 'ESSAY') -- Only consider questions that need manual grading
            GROUP BY e.id, se.id, u.first_name, u.last_name
            HAVING ungraded_essay_questions_count > 0;
            `,
            [teacherId]
        );

        res.json({ pendingGradingExams: ungradedExams });

    } catch (error) {
        console.error('Error fetching pending grading exams for teacher:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// Stub implementations for missing functions
const createQuizFromQuestions = async (req, res) => {
    res.status(501).json({ error: 'Not implemented' });
};

const getExams = async (req, res) => {
    res.status(501).json({ error: 'Not implemented' });
};

const updateExam = async (req, res) => {
    res.status(501).json({ error: 'Not implemented' });
};

const deleteExam = async (req, res) => {
    res.status(501).json({ error: 'Not implemented' });
};

const assignExamToClass = async (req, res) => {
    res.status(501).json({ error: 'Not implemented' });
};

const unassignExamFromClass = async (req, res) => {
    res.status(501).json({ error: 'Not implemented' });
};

const getAssignedExams = async (req, res) => {
    res.status(501).json({ error: 'Not implemented' });
};

const startExam = async (req, res) => {
    res.status(501).json({ error: 'Not implemented' });
};

const submitAnswer = async (req, res) => {
    res.status(501).json({ error: 'Not implemented' });
};

const submitExam = async (req, res) => {
    res.status(501).json({ error: 'Not implemented' });
};

const getExamResults = async (req, res) => {
    res.status(501).json({ error: 'Not implemented' });
};

const getStudentResults = async (req, res) => {
    res.status(501).json({ error: 'Not implemented' });
};

const getStudentDetailedResults = async (req, res) => {
    res.status(501).json({ error: 'Not implemented' });
};

const getTeacherStats = async (req, res) => {
    try {
        const teacherId = req.user.id;
        console.log('getTeacherStats called. teacherId:', teacherId);

        // Check if an unexpected ID parameter is present (e.g. from a misrouted request)
        if (req.params.id) {
            console.warn('getTeacherStats received unexpected ID parameter:', req.params.id);
            return res.status(400).json({ error: 'This endpoint does not accept an exam ID parameter.' });
        }

        // Total exams created by the teacher
        const [totalExamsResult] = await db.execute(
            `SELECT COUNT(*) AS totalExams FROM exams WHERE created_by_user_id = ?`,
            [teacherId]
        );
        const totalExams = totalExamsResult[0].totalExams;
        console.log('Total Exams:', totalExams);

        // Active exams (published and within start/end time) created by the teacher
        const [activeExamsResult] = await db.execute(
            `SELECT COUNT(*) AS activeExams
             FROM exams
             WHERE created_by_user_id = ?
               AND is_published = 1
               AND start_time <= NOW()
               AND end_time >= NOW()`,
            [teacherId]
        );
        const activeExams = activeExamsResult[0].activeExams;
        console.log('Active Exams:', activeExams);

        // Total students assigned to the teacher's classes
        const [totalStudentsResult] = await db.execute(
            `SELECT COUNT(DISTINCT sc.student_id) AS totalStudents
             FROM class_teacher_assignments cta
             JOIN student_classes sc ON cta.class_id = sc.class_id
             WHERE cta.teacher_id = (SELECT id FROM teachers WHERE user_id = ?)`,
            [teacherId]
        );
        const totalStudents = totalStudentsResult[0].totalStudents;
        console.log('Total Students:', totalStudents);

        // Average pass rate (simplified for now, can be expanded)
        const [avgPassRateResult] = await db.execute(
            `SELECT AVG(CASE WHEN ser.score >= e.passing_marks THEN 100 ELSE 0 END) AS avgPassRate
             FROM student_exam_results ser
             JOIN exams e ON ser.exam_id = e.id
             WHERE e.created_by_user_id = ?`,
            [teacherId]
        );
        const avgPassRate = avgPassRateResult[0].avgPassRate ? parseFloat(avgPassRateResult[0].avgPassRate).toFixed(2) : 0;
        console.log('Avg Pass Rate:', avgPassRate);
        res.json({ totalExams, activeExams, totalStudents, avgPassRate });
    } catch (error) {
        console.error('Error fetching teacher stats:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

const getClassesAssignedToTeacher = async (req, res) => {
    try {
        const teacherId = req.user.id;
        console.log('getClassesAssignedToTeacher called. teacherId:', teacherId);

        // Check for unexpected ID parameter
        if (req.params.id) {
            console.warn('getClassesAssignedToTeacher received unexpected ID parameter:', req.params.id);
            return res.status(400).json({ error: 'This endpoint does not accept an ID parameter.' });
        }

        const [classes] = await db.execute(
            `SELECT
                c.id AS class_id,
                c.class_name,
                c.description
            FROM classes c
            JOIN class_teacher_assignments cta ON c.id = cta.class_id
            WHERE cta.teacher_id = (SELECT id FROM teachers WHERE user_id = ?)`,
            [teacherId]
        );
        console.log('Classes fetched:', classes);
        res.json({ classes });
    } catch (error) {
        console.error('Error fetching classes assigned to teacher:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

const getTeacherStudents = async (req, res) => {
    res.status(501).json({ error: 'Not implemented' });
};

const getTeacherResults = async (req, res) => {
    res.status(501).json({ error: 'Not implemented' });
};

const getTeacherDetailedResult = async (req, res) => {
    res.status(501).json({ error: 'Not implemented' });
};

const getExamParticipationById = async (req, res) => {
    res.status(501).json({ error: 'Not implemented' });
};

const getStudentAnswers = async (req, res) => {
    res.status(501).json({ error: 'Not implemented' });
};

const getStudentAnswersForGrading = async (req, res) => {
    res.status(501).json({ error: 'Not implemented' });
};

const getStudentAnswersForGradingByStudent = async (req, res) => {
    res.status(501).json({ error: 'Not implemented' });
};

const submitGrades = async (req, res) => {
    res.status(501).json({ error: 'Not implemented' });
};

const getAdminPendingGradingExams = async (req, res) => {
    res.status(501).json({ error: 'Not implemented' });
};

const getAdminStudentsForGrading = async (req, res) => {
    res.status(501).json({ error: 'Not implemented' });
};

const getAdminStudentAnswersForGrading = async (req, res) => {
    res.status(501).json({ error: 'Not implemented' });
};

const submitAdminGrades = async (req, res) => {
    res.status(501).json({ error: 'Not implemented' });
};

const getTeacherExams = async (req, res) => {
    try {
        const teacherId = req.user.id;
        const { status } = req.query; // 'DRAFT', 'PUBLISHED', 'ARCHIVED'
        console.log('getTeacherExams called. teacherId:', teacherId, 'status:', status, 'req.params:', req.params);

        // Check for unexpected ID parameter
        if (req.params.id) {
            console.warn('getTeacherExams received unexpected ID parameter:', req.params.id);
            return res.status(400).json({ error: 'This endpoint does not accept an exam ID parameter when fetching by status.' });
        }

        let whereClause = `e.created_by_user_id = ?`;
        const queryParams = [teacherId];
        let selectFields = `
            e.id,
            e.exam_name,
            e.description,
            e.duration_minutes,
            e.total_marks,
            e.passing_marks,
            e.start_time,
            e.end_time,
            e.instructions,
            e.is_published,
            u.first_name AS creatorFirstName,
            u.last_name AS creatorLastName
        `;
        let joinClause = `JOIN users u ON e.created_by_user_id = u.id`;

        if (status === 'DRAFT') {
            whereClause += ` AND e.is_published = 0`;
        } else if (status === 'PUBLISHED') {
            whereClause += ` AND e.is_published = 1 AND e.end_time >= NOW()`;
            selectFields += `,
                c.class_name,
                s.semester_name,
                b.batch_name,
                e.term,
                e.academic_year
            `;
            joinClause += `
                LEFT JOIN classes c ON e.class_id = c.id
                LEFT JOIN semesters s ON e.semester_id = s.id
                LEFT JOIN batches b ON e.batch_id = b.id
            `;
        } else if (status === 'ARCHIVED') {
            whereClause += ` AND e.is_published = 1 AND e.end_time < NOW()`;
        }

        const [exams] = await db.execute(`
            SELECT ${selectFields}
            FROM exams e
            ${joinClause}
            WHERE ${whereClause}
            ORDER BY e.created_at DESC
        `, queryParams);

        res.json({ exams });
    } catch (error) {
        console.error('Error fetching teacher exams:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

const getTeacherQuestions = async (req, res) => {
    try {
        const teacherId = req.user.id;

        const [questions] = await db.execute(`
            SELECT
                q.id,
                q.exam_id,
                q.question_text,
                q.question_type,
                q.marks,
                q.correct_answer,
                q.explanation,
                q.clo_number,
                e.exam_name,
                MAX(CASE WHEN qo.option_letter = 'A' THEN qo.option_text ELSE NULL END) AS option_a,
                MAX(CASE WHEN qo.option_letter = 'B' THEN qo.option_text ELSE NULL END) AS option_b,
                MAX(CASE WHEN qo.option_letter = 'C' THEN qo.option_text ELSE NULL END) AS option_c,
                MAX(CASE WHEN qo.option_letter = 'D' THEN qo.option_text ELSE NULL END) AS option_d
            FROM questions q
            JOIN exams e ON q.exam_id = e.id
            LEFT JOIN question_options qo ON q.id = qo.question_id
            WHERE e.created_by_user_id = ?
            GROUP BY q.id, e.exam_name
            ORDER BY q.id DESC
        `, [teacherId]);

        res.json({ questions });
    } catch (error) {
        console.error('Error fetching teacher questions:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

const publishExam = async (req, res) => {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const { id } = req.params; // Exam ID
        const examId = parseInt(id);
        const created_by_user_id = req.user.id;

        const { term, academic_year, start_time, duration_minutes, passing_marks, class_id, semester_id, batch_id, section_ids } = req.body;

        // Basic validation
        const validationErrors = [];
        if (isNaN(examId) || examId <= 0) validationErrors.push('Invalid exam ID');
        if (!term) validationErrors.push('Term is required');
        if (!academic_year || isNaN(academic_year)) validationErrors.push('Academic year is required');
        if (!start_time) validationErrors.push('Start time is required');
        if (!duration_minutes || isNaN(duration_minutes) || duration_minutes <= 0) validationErrors.push('Duration in minutes is required and must be positive');
        if (passing_marks === null || isNaN(passing_marks) || passing_marks < 0) validationErrors.push('Passing marks is required and must be non-negative');
        if (!class_id || isNaN(class_id)) validationErrors.push('Class ID is required');
        if (!semester_id || isNaN(semester_id)) validationErrors.push('Semester ID is required');
        if (!batch_id || isNaN(batch_id)) validationErrors.push('Batch ID is required');

        if (validationErrors.length > 0) {
            await connection.rollback();
            return res.status(400).json({ errors: validationErrors });
        }

        // Calculate end time
        const startTimeObj = new Date(start_time);
        const endTimeObj = new Date(startTimeObj.getTime() + duration_minutes * 60 * 1000);

        // Check if the exam exists and is created by the current teacher
        const [examCheck] = await connection.execute(
            `SELECT id, is_published FROM exams WHERE id = ? AND created_by_user_id = ?`,
            [examId, created_by_user_id]
        );

        if (examCheck.length === 0) {
            await connection.rollback();
            return res.status(404).json({ error: 'Exam not found or you do not have permission to publish it.' });
        }

        if (examCheck[0].is_published) {
            await connection.rollback();
            return res.status(400).json({ error: 'Exam is already published.' });
        }

        // Update exam status to published and add schedule details
        await connection.execute(
            `UPDATE exams
             SET
                 is_published = 1,
                 term = ?,
                 academic_year = ?,
                 start_time = ?,
                 duration_minutes = ?,
                 end_time = ?,
                 passing_marks = ?,
                 class_id = ?,
                 semester_id = ?,
                 batch_id = ?
             WHERE id = ?`,
            [
                term,
                academic_year,
                startTimeObj,
                duration_minutes,
                endTimeObj,
                passing_marks,
                class_id,
                semester_id,
                batch_id,
                examId
            ]
        );

        // Insert into exam_assigned_to_classes for sections
        if (section_ids && section_ids.length > 0) {
            for (const sectionId of section_ids) {
                await connection.execute(
                    `INSERT INTO exam_assigned_to_classes (exam_id, class_id, semester_id, batch_id, section_id)
                     VALUES (?, ?, ?, ?, ?)`,
                    [examId, class_id, semester_id, batch_id, sectionId]
                );
            }
        } else {
             // If no specific sections are selected, assign to all sections of the class
            const [allSectionsInClass] = await connection.execute(
                `SELECT id FROM sections WHERE class_id = ?`,
                [class_id]
            );
            for (const section of allSectionsInClass) {
                await connection.execute(
                    `INSERT INTO exam_assigned_to_classes (exam_id, class_id, semester_id, batch_id, section_id)
                     VALUES (?, ?, ?, ?, ?)`,
                    [examId, class_id, semester_id, batch_id, section.id]
                );
            }
        }

        await connection.commit();
        await logActivity(created_by_user_id, 'EXAM_PUBLISH', `Published exam: ${examId}`);
        res.status(200).json({ message: 'Exam published successfully' });
    } catch (error) {
        await connection.rollback();
        console.error('Error publishing exam:', error);
        res.status(500).json({ error: 'Internal server error' });
    } finally {
        connection.release();
    }
};

const getStudentPendingExams = async (req, res) => {
    res.status(501).json({ error: 'Not implemented' });
};

module.exports = {
    createExam,
    createQuizFromQuestions,
    getExams,
    getExamById,
    updateExam,
    deleteExam,
    assignExamToClass,
    unassignExamFromClass,
    getAssignedExams,
    startExam,
    submitAnswer,
    submitExam,
    getExamResults,
    getStudentResults,
    getStudentDetailedResults,
    getTeacherStats,
    getClassesAssignedToTeacher,
    getTeacherStudents,
    getTeacherResults,
    getTeacherDetailedResult,
    getExamParticipationById,
    getStudentAnswers,
    getPendingGradingExams,
    getStudentAnswersForGrading,
    getStudentAnswersForGradingByStudent,
    submitGrades,
    getAdminPendingGradingExams,
    getAdminStudentsForGrading,
    getAdminStudentAnswersForGrading,
    submitAdminGrades,
    getTeacherExams,
    getTeacherQuestions,
    publishExam,
    getStudentPendingExams,
};
