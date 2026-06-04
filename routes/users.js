const express = require('express');
const { getProfile, updateProfile, getStudents, getTeachers } = require('../controllers/users');
const { authenticateJWT, authorizeRole } = require('../middleware/auth');

const router = express.Router();

// Protected routes
router.get('/me', authenticateJWT, getProfile);
router.put('/me', authenticateJWT, updateProfile);
router.get('/students', authenticateJWT, authorizeRole(['Admin', 'Teacher']), getStudents);
router.get('/teachers', authenticateJWT, getTeachers);

module.exports = router;
