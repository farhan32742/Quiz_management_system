let selectedQuestions = [];
let allQuestions = [];

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
    // Check authentication
    const user = getUser();
    if (!user) {
        window.location.href = 'login.html';
        return;
    }

    if (!requireRole(['Teacher'])) {
        showToast('Access denied. Teacher privileges required.', 'danger');
        window.location.href = 'login.html';
        return;
    }

    document.getElementById('userName').textContent = user.firstName;

    // Load selected questions
    loadSelectedQuestions();

    // Add event listener for save button
    document.getElementById('saveQuizToDraftBtn').addEventListener('click', saveToDraft);
});

// Get user from localStorage
function getUser() {
    const userJson = localStorage.getItem('user');
    if (!userJson) return null;
    try {
        return JSON.parse(userJson);
    } catch {
        return null;
    }
}

// Check user role
function requireRole(allowedRoles) {
    const user = getUser();
    if (!user || !user.role) return false;
    return allowedRoles.includes(user.role);
}

// Load selected questions from localStorage
function loadSelectedQuestions() {
    const saved = localStorage.getItem('selectedQuizQuestions');
    if (!saved) {
        showError('No questions selected. Please go back to the question bank and select questions.');
        return;
    }

    try {
        selectedQuestions = JSON.parse(saved);
        allQuestions = [...selectedQuestions];

        if (selectedQuestions.length === 0) {
            showError('No questions selected. Please go back to the question bank and select questions.');
            return;
        }

        // Initialize weightage to 1 for each question
        selectedQuestions.forEach(question => {
            question.weightage = 1;
        });

        renderSelectedQuestions();
        updateSummary();

    } catch (e) {
        console.error('Error loading selected questions:', e);
        showError('Error loading selected questions. Please try again.');
    }
}

// Show error message
function showError(message) {
    const container = document.getElementById('selectedQuestionsContainer');
    container.innerHTML = `
        <div class="text-center py-5">
            <i class="fas fa-exclamation-triangle fa-2x text-danger mb-3"></i>
            <p class="text-danger">${message}</p>
            <button class="btn btn-primary" onclick="goBackToQuestionBank()">
                <i class="fas fa-arrow-left me-1"></i> Go to Question Bank
            </button>
        </div>
    `;
}

// Render selected questions
function renderSelectedQuestions() {
    const container = document.getElementById('selectedQuestionsContainer');

    container.innerHTML = selectedQuestions.map((question, index) => createQuestionCard(question, index)).join('');

    // Update count
    document.getElementById('selectedQuestionsCount').textContent = `${selectedQuestions.length} questions`;
}

// Create question card HTML
function createQuestionCard(question, index) {
    const typeBadge = getTypeBadge(question.question_type);
    const optionsHtml = getOptionsHtml(question);

    return `
        <div class="card question-card mb-3">
            <div class="card-body">
                <div class="d-flex justify-content-between align-items-start mb-2">
                    <div class="d-flex align-items-center">
                        <span class="badge ${typeBadge.class} question-type-badge me-2">${typeBadge.text}</span>
                        <span class="badge bg-secondary">Question ${index + 1}</span>
                        <span class="badge bg-info ms-2">${(question.weightage || 1)} marks</span>
                    </div>
                    <div class="d-flex align-items-center gap-2">
                        <div class="form-floating input-group-sm weightage-input">
                            <input type="number" class="form-control" id="weightage-${question.id}" min="1" max="100"
                                   value="${question.weightage || 1}"
                                   onchange="updateQuestionWeightage(${question.id}, this.value)">
                            <label for="weightage-${question.id}">Weightage</label>
                        </div>
                        <div class="form-floating input-group-sm clo-input">
                            <select class="form-select" id="clo-${question.id}" onchange="updateQuestionCLO(${question.id}, this.value)">
                                <option value="" disabled ${!(question.clo_number) ? 'selected' : ''}>Select CLO</option>
                                <option value="1" ${(question.clo_number || 1) == 1 ? 'selected' : ''}>CLO 1</option>
                                <option value="2" ${(question.clo_number || 1) == 2 ? 'selected' : ''}>CLO 2</option>
                                <option value="3" ${(question.clo_number || 1) == 3 ? 'selected' : ''}>CLO 3</option>
                                <option value="4" ${(question.clo_number || 1) == 4 ? 'selected' : ''}>CLO 4</option>
                                <option value="5" ${(question.clo_number || 1) == 5 ? 'selected' : ''}>CLO 5</option>
                                <option value="6" ${(question.clo_number || 1) == 6 ? 'selected' : ''}>CLO 6</option>
                            </select>
                            <label for="clo-${question.id}">CLO</label>
                        </div>
                        <button class="btn btn-sm btn-outline-danger" onclick="removeQuestion(${question.id})">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                </div>

                <h6 class="card-title mb-3">${escapeHtml(question.question_text)}</h6>

                ${optionsHtml}

                <div class="mt-3">
                    <small class="text-muted">
                        <strong>Correct Answer:</strong> ${escapeHtml(question.correct_answer || 'N/A')}
                    </small>
                </div>
            </div>
        </div>
    `;
}

// Get type badge styling
function getTypeBadge(type) {
    const badges = {
        'MCQ': { class: 'bg-primary', text: 'MCQ' },
        'FILL_BLANKS': { class: 'bg-warning', text: 'Fill in Blanks' },
        'TRUE_FALSE': { class: 'bg-success', text: 'True/False' },
        'SHORT_ANSWER': { class: 'bg-info', text: 'Short Answer' }
    };
    return badges[type] || { class: 'bg-secondary', text: type };
}

// Get options HTML for MCQ questions
function getOptionsHtml(question) {
    let optionsHtml = '';
    if (question.question_type === 'MCQ') {
        const options = [
            { letter: 'A', text: question.options.option_a },
            { letter: 'B', text: question.options.option_b },
            { letter: 'C', text: question.options.option_c },
            { letter: 'D', text: question.options.option_d }
        ];
        optionsHtml = options.filter(option => option.text).map(option => `
            <div class="option ${question.correct_answer === option.letter ? 'correct-option' : ''}">
                <strong>${option.letter}:</strong> ${escapeHtml(option.text)}
            </div>
        `).join('');
    } else if (question.question_type === 'TRUE_FALSE') {
        const options = [
            { text: 'True', value: 'True' },
            { text: 'False', value: 'False' }
        ];
        optionsHtml = options.map(option => `
            <div class="option ${question.correct_answer === option.value ? 'correct-option' : ''}">
                ${escapeHtml(option.text)}
            </div>
        `).join('');
    }

    return optionsHtml ? `
        <div class="options-preview mt-3">
            <h6>Options:</h6>
            ${optionsHtml}
        </div>
    ` : '';
}

// Update question weightage
function updateQuestionWeightage(questionId, weightage) {
    const question = selectedQuestions.find(q => q.id === questionId);
    if (question) {
        question.weightage = parseInt(weightage) || 1;
        updateSummary();
        renderSelectedQuestions(); // Re-render to update marks display
    }
}

// Update question CLO
function updateQuestionCLO(questionId, cloNumber) {
    const question = selectedQuestions.find(q => q.id === questionId);
    if (question) {
        question.clo_number = parseInt(cloNumber) || 1;
    }
}

// Remove question from selection
function removeQuestion(questionId) {
    if (confirm('Are you sure you want to remove this question from the quiz?')) {
        selectedQuestions = selectedQuestions.filter(q => q.id !== questionId);
        renderSelectedQuestions();
        updateSummary();
        showToast('Question removed from quiz', 'info');
    }
}

// Update summary statistics
function updateSummary() {
    const totalMarks = selectedQuestions.reduce((sum, q) => sum + (q.weightage || 1), 0);

    // Update the total marks display in the form
    document.getElementById('totalMarksDisplay').textContent = totalMarks;
}

// Save quiz to draft
async function saveToDraft() {
    // Validate form
    const quizName = document.getElementById('quizNameInput').value.trim();

    if (!quizName) {
        showToast('Please enter a quiz name', 'warning');
        return;
    }

    if (selectedQuestions.length === 0) {
        showToast('Please select at least one question', 'warning');
        return;
    }

    // Calculate total marks with weightage
    const totalMarks = selectedQuestions.reduce((sum, q) => sum + (q.weightage || 1), 0);

    // Prepare quiz data for draft
    const quizData = {
        exam_name: quizName,
        description: `Quiz created from existing questions`,
        duration_minutes: 60, // Default duration
        total_marks: totalMarks,
        passing_marks: Math.ceil(totalMarks * 0.5), // Default passing marks as 50%
        start_time: formatDateForMySQL(new Date(Date.now() + 24 * 60 * 60 * 1000)), // Tomorrow
        end_time: formatDateForMySQL(new Date(Date.now() + 25 * 60 * 60 * 1000)), // Tomorrow + 1 hour
        instructions: `Quiz created from existing questions`,
        questions: selectedQuestions.map(q => ({
            question_id: q.id,
            weightage: q.weightage || 1,
            clo_number: q.clo_number || 1
        }))
    };

    try {
        showToast('Saving quiz to draft...', 'info');

        // Get token
        let token = sessionStorage.getItem('token');
        if (!token) {
            token = localStorage.getItem('token');
        }

        const response = await fetch('/api/exams/quiz-from-questions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(quizData)
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to save quiz to draft');
        }

        const result = await response.json();

        showToast('Quiz saved to draft successfully!', 'success');

        // Clear selected questions
        localStorage.removeItem('selectedQuizQuestions');

        // Redirect to teacher dashboard after a delay
        setTimeout(() => {
            window.location.href = 'teacher-dashboard.html';
        }, 2000);

    } catch (error) {
        console.error('Error saving quiz to draft:', error);
        showToast(error.message || 'Failed to save quiz to draft', 'danger');
    }
}

// Go back to question bank
function goBackToQuestionBank() {
    window.location.href = 'teacher-question-bank.html?fromQuiz=true';
}

// Logout function
function logout() {
    localStorage.clear();
    sessionStorage.clear();
    window.location.href = "/";
}

// Utility function to escape HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Helper function to format date for MySQL datetime column
function formatDateForMySQL(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

// Toast notification function
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `alert alert-${type} alert-dismissible fade show alert-toast`;
    toast.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 3000);
}
