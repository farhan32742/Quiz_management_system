const db = require('../config/db');

const createExamAnswersTable = async () => {
    try {
        const sql = `CREATE TABLE exam_answers (
            id INT AUTO_INCREMENT PRIMARY KEY,
            participation_id INT NOT NULL,
            question_id INT NOT NULL,
            answer_text TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (participation_id) REFERENCES exam_participation(id) ON DELETE CASCADE,
            FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE,
            UNIQUE KEY unique_answer (participation_id, question_id),
            INDEX idx_participation (participation_id),
            INDEX idx_question (question_id)
        )`;

        await db.execute(sql);
        console.log('✅ exam_answers table created successfully');

        // Also create exam_question_results table if it doesn't exist
        const sql2 = `CREATE TABLE IF NOT EXISTS exam_question_results (
            id INT AUTO_INCREMENT PRIMARY KEY,
            result_id INT NOT NULL,
            question_id INT NOT NULL,
            student_answer TEXT,
            marks_obtained DECIMAL(5,2) DEFAULT 0,
            is_correct BOOLEAN DEFAULT FALSE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (result_id) REFERENCES exam_results(id) ON DELETE CASCADE,
            FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE,
            INDEX idx_result (result_id),
            INDEX idx_question (question_id)
        )`;

        await db.execute(sql2);
        console.log('✅ exam_question_results table created/verified successfully');

    } catch (error) {
        console.error('❌ Error creating tables:', error);
    } finally {
        await db.end();
    }
};

createExamAnswersTable();
