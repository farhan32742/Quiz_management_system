const express = require('express');
const {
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
    createExam,
    updateExam,
    deleteExam,
    // Teachers
    getAllTeachers,
    // Class-Teacher Assignments
    getAllClassTeacherAssignments,
    createClassTeacherAssignment,
    updateClassTeacherAssignment,
    deleteClassTeacherAssignment,
    // Student Results
    getAllStudentResults,
    getStudentResultDetails,
    // Question Bank
    getAllQuestions,
    getQuestionById
} = require('../controllers/admin');

// Import the correct getExamById function from exams controller
const { getExamById } = require('../controllers/exams');
const { authenticateJWT, authorizeRole } = require('../middleware/auth');
const {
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
} = require('../middleware/validation');

const router = express.Router();

console.log('Admin routes loaded');

router.post('/add', authenticateJWT, authorizeRole(['Admin']), addAdmin);

// Get dashboard statistics
router.get('/stats', authenticateJWT, authorizeRole(['Admin']), getDashboardStats);

// Get pending approvals
router.get('/pending-approvals', authenticateJWT, authorizeRole(['Admin']), getPendingApprovals);

// Get all users
router.get('/users', authenticateJWT, authorizeRole(['Admin']), getAllUsers);

// Get all students
router.get('/students', authenticateJWT, authorizeRole(['Admin', 'Teacher']), getAllStudents);

// Update user
router.put('/users/:userId', (req, res, next) => {
    console.log('PUT /users/:userId route matched for userId:', req.params.userId);
    next();
}, authenticateJWT, authorizeRole(['Admin']), validateUserData, updateUser);

// Toggle user status
router.put('/users/:userId/status', authenticateJWT, authorizeRole(['Admin']), toggleUserStatus);

// Approve user
router.post('/approve-user/:userId', authenticateJWT, authorizeRole(['Admin']), approveUser);

// Reject user
router.post('/reject-user/:userId', authenticateJWT, authorizeRole(['Admin']), rejectUser);

// ===== CLASSES MANAGEMENT =====
// Allow Teachers to read classes so teacher Create Exam dropdown can populate
router.get('/classes', authenticateJWT, authorizeRole(['Admin', 'Teacher']), getAllClasses);
router.post('/classes', authenticateJWT, authorizeRole(['Admin']), validateClassData, createClass);
router.put('/classes/:classId', authenticateJWT, authorizeRole(['Admin']), validateClassData, updateClass);
router.delete('/classes/:classId', authenticateJWT, authorizeRole(['Admin']), deleteClass);

// ===== SEMESTERS MANAGEMENT =====
router.get('/semesters', authenticateJWT, authorizeRole(['Admin', 'Teacher']), getAllSemesters);
router.post('/semesters', authenticateJWT, authorizeRole(['Admin']), validateSemesterData, createSemester);
router.put('/semesters/:semesterId', authenticateJWT, authorizeRole(['Admin']), validateSemesterData, updateSemester);
router.delete('/semesters/:semesterId', authenticateJWT, authorizeRole(['Admin']), deleteSemester);

// ===== BATCHES MANAGEMENT =====
router.get('/batches', authenticateJWT, authorizeRole(['Admin', 'Teacher']), getAllBatches);
router.post('/batches', authenticateJWT, authorizeRole(['Admin']), validateBatchData, createBatch);
router.put('/batches/:batchId', authenticateJWT, authorizeRole(['Admin']), validateBatchData, updateBatch);
router.delete('/batches/:batchId', authenticateJWT, authorizeRole(['Admin']), deleteBatch);

// ===== SECTIONS MANAGEMENT =====
router.get('/sections', authenticateJWT, authorizeRole(['Admin', 'Teacher']), getAllSections);
router.post('/sections', authenticateJWT, authorizeRole(['Admin']), validateSectionData, createSection);
router.put('/sections/:sectionId', authenticateJWT, authorizeRole(['Admin']), validateSectionData, updateSection);
router.delete('/sections/:sectionId', authenticateJWT, authorizeRole(['Admin']), deleteSection);

// ===== DEPARTMENTS MANAGEMENT =====
router.get('/departments', authenticateJWT, authorizeRole(['Admin']), getAllDepartments);
router.post('/departments', authenticateJWT, authorizeRole(['Admin']), validateDepartmentData, createDepartment);
router.put('/departments/:departmentId', authenticateJWT, authorizeRole(['Admin']), validateDepartmentData, updateDepartment);
router.delete('/departments/:departmentId', authenticateJWT, authorizeRole(['Admin']), deleteDepartment);

// ===== QUALIFICATIONS MANAGEMENT =====
router.get('/qualifications', authenticateJWT, authorizeRole(['Admin']), getAllQualifications);
router.post('/qualifications', authenticateJWT, authorizeRole(['Admin']), validateQualificationData, createQualification);
router.put('/qualifications/:qualificationId', authenticateJWT, authorizeRole(['Admin']), validateQualificationData, updateQualification);
router.delete('/qualifications/:qualificationId', authenticateJWT, authorizeRole(['Admin']), deleteQualification);

// ===== EXAMS MANAGEMENT =====
router.get('/exams', authenticateJWT, authorizeRole(['Admin']), getAllExams);
router.get('/exams/:id', authenticateJWT, authorizeRole(['Admin']), getExamById);
// Create exam as simple Draft (validation handled inside controller)
router.post('/exams', authenticateJWT, authorizeRole(['Admin']), createExam);
router.put('/exams/:examId', authenticateJWT, authorizeRole(['Admin']), validateExamQuestions, updateExam);
router.delete('/exams/:examId', authenticateJWT, authorizeRole(['Admin']), deleteExam);

// ===== TEACHERS MANAGEMENT =====
router.get('/teachers', authenticateJWT, authorizeRole(['Admin']), getAllTeachers);

// ===== CLASS-TEACHER ASSIGNMENTS MANAGEMENT =====
router.get('/assignments', authenticateJWT, authorizeRole(['Admin']), getAllClassTeacherAssignments);
router.post('/assignments', authenticateJWT, authorizeRole(['Admin']), validateAssignmentData, createClassTeacherAssignment);
router.put('/assignments/:assignmentId', authenticateJWT, authorizeRole(['Admin']), validateAssignmentData, updateClassTeacherAssignment);
router.delete('/assignments/:assignmentId', authenticateJWT, authorizeRole(['Admin']), deleteClassTeacherAssignment);

// ===== STUDENT RESULTS MANAGEMENT =====
router.get('/student-results', authenticateJWT, authorizeRole(['Admin']), getAllStudentResults);
router.get('/student-result/:resultId', authenticateJWT, authorizeRole(['Admin']), getStudentResultDetails);

// ===== QUESTION BANK MANAGEMENT =====
router.get('/questions', authenticateJWT, authorizeRole(['Admin']), getAllQuestions);
router.get('/questions/:questionId', authenticateJWT, authorizeRole(['Admin']), getQuestionById);

module.exports = router;
