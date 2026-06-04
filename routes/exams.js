const express = require('express');
const { createExam, createQuizFromQuestions, getExams, getExamById, updateExam, deleteExam, assignExamToClass, unassignExamFromClass, getAssignedExams, startExam, submitAnswer, submitExam, getExamResults, getStudentResults, getStudentDetailedResults, getAdminPendingGradingExams, getAdminStudentsForGrading, getAdminStudentAnswersForGrading, submitAdminGrades, getStudentAnswers, getExamParticipationById } = require('../controllers/exams');
const { authenticateJWT } = require('../middleware/auth');

const router = express.Router();

// Admin grading routes
router.get('/admin/pending-grading', authenticateJWT, getAdminPendingGradingExams);
router.get('/admin/grading/:examId/students', authenticateJWT, getAdminStudentsForGrading);
router.get('/admin/grading/:examId/student/:studentId', authenticateJWT, getAdminStudentAnswersForGrading);
router.post('/admin/grading/:examId/student/:studentId', authenticateJWT, submitAdminGrades);

// Student and common routes
router.get('/student/results', authenticateJWT, getStudentResults);
router.get('/student/results/detailed/:resultId', authenticateJWT, getStudentDetailedResults);
router.get('/student-answers', authenticateJWT, getStudentAnswers);

// Exam core routes
router.post('/', authenticateJWT, createExam);
router.post('/quiz-from-questions', authenticateJWT, createQuizFromQuestions);
router.get('/', authenticateJWT, getExams);
router.get('/assigned', authenticateJWT, getAssignedExams);
router.post('/submit-answer', authenticateJWT, submitAnswer);
router.post('/:id/start', authenticateJWT, startExam);
router.post('/:id/submit', authenticateJWT, submitExam);
router.get('/participation/:id', authenticateJWT, getExamParticipationById);
router.get('/:id/results', authenticateJWT, getExamResults);
router.put('/:id', authenticateJWT, updateExam);
router.delete('/:id', authenticateJWT, deleteExam);
router.post('/:id/assign', authenticateJWT, assignExamToClass);
router.delete('/:id/assign', authenticateJWT, unassignExamFromClass);
router.get('/:id', authenticateJWT, getExamById);

module.exports = router;
