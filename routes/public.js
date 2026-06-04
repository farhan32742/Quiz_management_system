const express = require('express');
const {
    getAllClasses,
    getAllSemesters,
    getAllBatches,
    getAllSections,
    getAllDepartments,
    getAllQualifications
} = require('../controllers/public');

const router = express.Router();

// Public routes for registration forms (no authentication required)
router.get('/classes', getAllClasses);
router.get('/semesters', getAllSemesters);
router.get('/batches', getAllBatches);
router.get('/sections', getAllSections);
router.get('/departments', getAllDepartments);
router.get('/qualifications', getAllQualifications);

module.exports = router;
