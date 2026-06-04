const express = require('express');
const { registerStudent, registerTeacher, registerAdmin, login, getMe } = require('../controllers/auth');
const { authenticateJWT } = require('../middleware/auth');

const router = express.Router();

// Public routes
router.post('/register/student', registerStudent);
router.post('/register/teacher', registerTeacher);
router.post('/register/admin', registerAdmin);
router.post('/login', login);

// Protected routes
router.get('/me', authenticateJWT, getMe);

module.exports = router;
