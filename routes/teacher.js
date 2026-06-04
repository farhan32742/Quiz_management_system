const express = require('express');
const { getTeacherStats, getClassesAssignedToTeacher, getTeacherStudents, getTeacherResults, getTeacherDetailedResult, getPendingGradingExams, getStudentAnswersForGrading, getStudentAnswersForGradingByStudent, submitGrades, getTeacherExams, getTeacherQuestions, createExam, publishExam } = require('../controllers/exams');
const { authenticateJWT } = require('../middleware/auth');

const router = express.Router();

// Teacher-specific routes
router.get('/pending-grading', authenticateJWT, getPendingGradingExams);
router.get('/grading/:examId/students', authenticateJWT, getStudentAnswersForGrading);
router.get('/grading/:examId/student/:studentId', authenticateJWT, getStudentAnswersForGradingByStudent);
router.post('/grading/:examId/student/:studentId', authenticateJWT, submitGrades);
router.get('/stats', authenticateJWT, getTeacherStats);
router.get('/students', authenticateJWT, getTeacherStudents);
router.get('/results', authenticateJWT, getTeacherResults);
router.get('/results/:resultId', authenticateJWT, getTeacherDetailedResult);
router.get('/exams', authenticateJWT, getTeacherExams);
router.get('/exams/mine', authenticateJWT, getTeacherExams); // Alias for consistency
router.get('/questions', authenticateJWT, getTeacherQuestions); // Teacher question bank
router.post('/exams', authenticateJWT, createExam); // Teacher can also create exams
router.post('/exams/:id/publish', authenticateJWT, publishExam); // Teacher can publish exams
router.get('/classes/assigned-to-teacher', authenticateJWT, getClassesAssignedToTeacher); // Also moved here

module.exports = router;
