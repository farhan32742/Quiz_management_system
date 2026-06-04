const express = require('express');
const router = express.Router();
const examsController = require('../controllers/exams');
const { authenticateJWT } = require('../middleware/auth');

// Route to get exams assigned to the logged-in student
router.get('/exams/assigned/me', authenticateJWT, examsController.getAssignedExams);

// Route to get exam results for the logged-in student
router.get('/exams/results/me', authenticateJWT, examsController.getStudentResults);

// Route to get pending exams for the logged-in student
router.get('/exams/pending/me', authenticateJWT, examsController.getStudentPendingExams);

module.exports = router;
