const validateExamData = (req, res, next) => {
    console.log('Validating exam data:', JSON.stringify(req.body, null, 2));
    const { examName, description, durationMinutes, totalMarks, passingMarks, startTime, endTime, classId, semesterId, batchId, sectionId } = req.body;

    const errors = [];

    if (!examName || typeof examName !== 'string' || examName.trim().length === 0) {
        errors.push('Exam name is required and must be a non-empty string');
    }

    if (description !== undefined && (typeof description !== 'string' || description.trim().length === 0)) {
        errors.push('Description must be a non-empty string if provided');
    }

    const durationMinutesNum = parseInt(durationMinutes);
    if (!durationMinutes || isNaN(durationMinutesNum) || durationMinutesNum <= 0) {
        errors.push('Duration must be a positive number');
    }

    const totalMarksNum = parseInt(totalMarks);
    if (!totalMarks || isNaN(totalMarksNum) || totalMarksNum <= 0) {
        errors.push('Total marks must be a positive number');
    }

    const passingMarksNum = parseInt(passingMarks);
    if (!passingMarks || isNaN(passingMarksNum) || passingMarksNum < 0 || passingMarksNum > totalMarksNum) {
        errors.push('Passing marks must be a non-negative number and cannot exceed total marks');
    }

    if (!startTime || isNaN(Date.parse(startTime))) {
        errors.push('Valid start time is required');
    }

    if (!endTime || isNaN(Date.parse(endTime))) {
        errors.push('Valid end time is required');
    }

    if (startTime && endTime && new Date(startTime) >= new Date(endTime)) {
        errors.push('End time must be after start time');
    }

    // Validate class assignment fields
    const classIdNum = parseInt(classId);
    if (!classId || isNaN(classIdNum) || classIdNum <= 0) {
        errors.push('Valid class ID is required');
    }

    if (semesterId) {
        const semesterIdNum = parseInt(semesterId);
        if (isNaN(semesterIdNum) || semesterIdNum <= 0) {
            errors.push('Semester ID must be a positive number');
        }
    }

    if (batchId) {
        const batchIdNum = parseInt(batchId);
        if (isNaN(batchIdNum) || batchIdNum <= 0) {
            errors.push('Batch ID must be a positive number');
        }
    }

    if (sectionId) {
        const sectionIdNum = parseInt(sectionId);
        if (isNaN(sectionIdNum) || sectionIdNum <= 0) {
            errors.push('Section ID must be a positive number');
        }
    }

    if (errors.length > 0) {
        return res.status(400).json({ error: 'Validation failed', details: errors });
    }

    next();
};

const validateUserData = (req, res, next) => {
    const { firstName, lastName, email, username, role } = req.body;

    const errors = [];

    if (!firstName || typeof firstName !== 'string' || firstName.trim().length === 0) {
        errors.push('First name is required and must be a non-empty string');
    }

    if (!lastName || typeof lastName !== 'string' || lastName.trim().length === 0) {
        errors.push('Last name is required and must be a non-empty string');
    }

    if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errors.push('Valid email is required');
    }

    if (!username || typeof username !== 'string' || username.trim().length < 3) {
        errors.push('Username is required and must be at least 3 characters long');
    }

    if (!role || typeof role !== 'string' || !['Admin', 'Teacher', 'Student'].includes(role)) {
        errors.push('Valid role is required (Admin, Teacher, or Student)');
    }

    if (errors.length > 0) {
        return res.status(400).json({ error: 'Validation failed', details: errors });
    }

    next();
};

const validateClassData = (req, res, next) => {
    const { className, description } = req.body;

    const errors = [];

    if (!className || typeof className !== 'string' || className.trim().length === 0) {
        errors.push('Class name is required and must be a non-empty string');
    }

    if (description && typeof description !== 'string') {
        errors.push('Description must be a string');
    }

    if (errors.length > 0) {
        return res.status(400).json({ error: 'Validation failed', details: errors });
    }

    next();
};

const validateSemesterData = (req, res, next) => {
    const { semesterName, description } = req.body;

    const errors = [];

    if (!semesterName || typeof semesterName !== 'string' || semesterName.trim().length === 0) {
        errors.push('Semester name is required and must be a non-empty string');
    }

    if (description && typeof description !== 'string') {
        errors.push('Description must be a string');
    }

    if (errors.length > 0) {
        return res.status(400).json({ error: 'Validation failed', details: errors });
    }

    next();
};

const validateBatchData = (req, res, next) => {
    const { batchName, academicYear, description } = req.body;

    const errors = [];

    if (!batchName || typeof batchName !== 'string' || batchName.trim().length === 0) {
        errors.push('Batch name is required and must be a non-empty string');
    }

    if (!academicYear || !(typeof academicYear === 'string' || typeof academicYear === 'number') || !/^\d{4}$/.test(String(academicYear))) {
        errors.push('Academic year is required and must be a single 4-digit year (e.g., 2025)');
    }

    if (description && typeof description !== 'string') {
        errors.push('Description must be a string');
    }

    if (errors.length > 0) {
        return res.status(400).json({ error: 'Validation failed', details: errors });
    }

    next();
};

const validateSectionData = (req, res, next) => {
    const { sectionName, description } = req.body;

    const errors = [];

    if (!sectionName || typeof sectionName !== 'string' || sectionName.trim().length === 0) {
        errors.push('Section name is required and must be a non-empty string');
    }

    if (description && typeof description !== 'string') {
        errors.push('Description must be a string');
    }

    if (errors.length > 0) {
        return res.status(400).json({ error: 'Validation failed', details: errors });
    }

    next();
};

const validateDepartmentData = (req, res, next) => {
    const { departmentName, description } = req.body;

    const errors = [];

    if (!departmentName || typeof departmentName !== 'string' || departmentName.trim().length === 0) {
        errors.push('Department name is required and must be a non-empty string');
    }

    if (description && typeof description !== 'string') {
        errors.push('Description must be a string');
    }

    if (errors.length > 0) {
        return res.status(400).json({ error: 'Validation failed', details: errors });
    }

    next();
};

const validateQualificationData = (req, res, next) => {
    const { qualificationName, description } = req.body;

    const errors = [];

    if (!qualificationName || typeof qualificationName !== 'string' || qualificationName.trim().length === 0) {
        errors.push('Qualification name is required and must be a non-empty string');
    }

    if (description && typeof description !== 'string') {
        errors.push('Description must be a string');
    }

    if (errors.length > 0) {
        return res.status(400).json({ error: 'Validation failed', details: errors });
    }

    next();
};

const validateAssignmentData = (req, res, next) => {
    const { teacherId, classId, semesterId, batchId, sectionId } = req.body;

    const errors = [];

    const teacherIdNum = parseInt(teacherId);
    if (!teacherId || isNaN(teacherIdNum) || teacherIdNum <= 0) {
        errors.push('Valid teacher ID is required');
    }

    const classIdNum = parseInt(classId);
    if (!classId || isNaN(classIdNum) || classIdNum <= 0) {
        errors.push('Valid class ID is required');
    }

    if (semesterId) {
        const semesterIdNum = parseInt(semesterId);
        if (isNaN(semesterIdNum) || semesterIdNum <= 0) {
            errors.push('Semester ID must be a positive number');
        }
    }

    if (batchId) {
        const batchIdNum = parseInt(batchId);
        if (isNaN(batchIdNum) || batchIdNum <= 0) {
            errors.push('Batch ID must be a positive number');
        }
    }

    if (sectionId) {
        const sectionIdNum = parseInt(sectionId);
        if (isNaN(sectionIdNum) || sectionIdNum <= 0) {
            errors.push('Section ID must be a positive number');
        }
    }

    if (errors.length > 0) {
        return res.status(400).json({ error: 'Validation failed', details: errors });
    }

    next();
};

const validateExamQuestions = (req, res, next) => {
    const { questions } = req.body;

    const errors = [];

    if (questions && Array.isArray(questions)) {
        questions.forEach((question, index) => {
            // Validate question text
            if (!question.question_text || typeof question.question_text !== 'string' || question.question_text.trim().length === 0) {
                errors.push(`Question ${index + 1}: Question text is required and must be a non-empty string`);
            }

            // Validate marks
            if (question.marks !== undefined) {
                const marksNum = parseInt(question.marks);
                if (isNaN(marksNum) || marksNum <= 0) {
                    errors.push(`Question ${index + 1}: Marks must be a positive number`);
                }
            }

            // Validate question type
            const validQuestionTypes = ['MCQ', 'FILL_BLANKS', 'TRUE_FALSE', 'SHORT_ANSWER'];
            if (!question.question_type || typeof question.question_type !== 'string' || !validQuestionTypes.includes(question.question_type)) {
                errors.push(`Question ${index + 1}: Question type must be one of: ${validQuestionTypes.join(', ')}`);
            }

            // Validate based on question type
            if (question.question_type === 'MCQ') {
                // Validate correct answer for MCQ
                if (!question.correct_answer || typeof question.correct_answer !== 'string' || !['A', 'B', 'C', 'D'].includes(question.correct_answer)) {
                    errors.push(`Question ${index + 1}: Correct answer must be A, B, C, or D`);
                }

                // Validate options for MCQ
                const options = ['A', 'B', 'C', 'D'];
                options.forEach(option => {
                    const optionKey = `option_${option.toLowerCase()}`;
                    const optionValue = question[optionKey];

                    if (optionValue === undefined || optionValue === null || (typeof optionValue === 'string' && optionValue.trim().length === 0)) {
                        errors.push(`Question ${index + 1}: Option ${option} is required and cannot be empty`);
                    } else if (typeof optionValue !== 'string') {
                        errors.push(`Question ${index + 1}: Option ${option} must be a string`);
                    }
                });
            } else if (question.question_type === 'FILL_BLANKS') {
                // Validate correct answer for Fill in the Blanks (comma-separated list)
                if (!question.correct_answer || typeof question.correct_answer !== 'string' || question.correct_answer.trim().length === 0) {
                    errors.push(`Question ${index + 1}: Correct answer is required and must be a non-empty string`);
                } else {
                    // Validate comma-separated format
                    const answers = question.correct_answer.split(',').map(ans => ans.trim());
                    if (answers.some(ans => ans.length === 0)) {
                        errors.push(`Question ${index + 1}: Correct answer cannot contain empty values in comma-separated list`);
                    }
                }
            } else if (question.question_type === 'TRUE_FALSE') {
                // Validate correct answer for True/False
                if (!question.correct_answer || typeof question.correct_answer !== 'string' || !['True', 'False', 'true', 'false'].includes(question.correct_answer)) {
                    errors.push(`Question ${index + 1}: Correct answer must be True or False`);
                }
                // Normalize to title case if needed
                if (question.correct_answer) {
                    question.correct_answer = question.correct_answer.charAt(0).toUpperCase() + question.correct_answer.slice(1).toLowerCase();
                }
            } else if (question.question_type === 'SHORT_ANSWER') {
                // For Short Answer questions, correct_answer is optional (manual grading)
                // No validation required for correct_answer
            }
        });
    }

    if (errors.length > 0) {
        return res.status(400).json({ error: 'Validation failed', details: errors });
    }

    next();
};

module.exports = {
    validateExamData,
    validateUserData,
    validateClassData,
    validateSemesterData,
    validateBatchData,
    validateSectionData,
    validateDepartmentData,
    validateQualificationData,
    validateAssignmentData,
    validateExamQuestions
};
