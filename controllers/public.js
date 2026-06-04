const db = require('../config/db');

// ===== PUBLIC ENDPOINTS FOR REGISTRATION =====

// Get all classes (public for student registration)
const getAllClasses = async (req, res) => {
    try {
        const [classes] = await db.execute('SELECT id, class_name FROM classes ORDER BY class_name');
        res.json({ classes });
    } catch (error) {
        console.error('Get all classes error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// Get all semesters (public for student registration)
const getAllSemesters = async (req, res) => {
    try {
        const [semesters] = await db.execute('SELECT id, semester_name FROM semesters ORDER BY semester_name');
        res.json({ semesters });
    } catch (error) {
        console.error('Get all semesters error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// Get all batches (public for student registration)
const getAllBatches = async (req, res) => {
    try {
        const [batches] = await db.execute('SELECT id, batch_name FROM batches ORDER BY academic_year DESC, batch_name');
        res.json({ batches });
    } catch (error) {
        console.error('Get all batches error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// Get all sections (public for student registration)
const getAllSections = async (req, res) => {
    try {
        const [sections] = await db.execute('SELECT id, section_name FROM sections ORDER BY section_name');
        res.json({ sections });
    } catch (error) {
        console.error('Get all sections error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// Get all departments (public for teacher registration)
const getAllDepartments = async (req, res) => {
    try {
        const [departments] = await db.execute('SELECT id, department_name FROM departments ORDER BY department_name');
        res.json({ departments });
    } catch (error) {
        console.error('Get all departments error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// Get all qualifications (public for teacher registration)
const getAllQualifications = async (req, res) => {
    try {
        const [qualifications] = await db.execute('SELECT id, qualification_name FROM qualifications ORDER BY qualification_name');
        res.json({ qualifications });
    } catch (error) {
        console.error('Get all qualifications error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

module.exports = {
    getAllClasses,
    getAllSemesters,
    getAllBatches,
    getAllSections,
    getAllDepartments,
    getAllQualifications
};
