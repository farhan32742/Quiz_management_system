let allQuestions = [];
let filteredQuestions = [];
let currentFilter = 'all';
let searchTerm = '';
let selectedQuestionsForQuiz = [];

// Check if we came from quiz modal
const urlParams = new URLSearchParams(window.location.search);
const fromQuiz = urlParams.get('fromQuiz') === 'true'; // This will always be true for this page

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
    const user = getUser();
    if (user) {
        document.getElementById('userName').textContent = user.firstName;
        // User role badge is statically set in HTML for teacher, so no dynamic update needed here for role
    } else {
        window.location.href = 'login.html';
        return;
    }

    loadAllQuestions();
    loadSelectedQuestions();
    updateStats(); // Initial update for total marks

    // Add event listener for proceed to quiz configuration button
    document.getElementById('proceedToConfigBtn').addEventListener('click', proceedToQuizConfiguration);
});

// Utility functions for authentication
function getUser() {
    const userJson = localStorage.getItem('user');
    if (!userJson) return null;
    try {
        return JSON.parse(userJson);
    } catch {
        return null;
    }
}

// Load all questions from database (teacher specific)
async function loadAllQuestions() {
    try {
        showLoading();
        
        let token = sessionStorage.getItem('token');
        if (!token) {
            token = localStorage.getItem('token');
        }

        const response = await fetch('/api/teacher/questions', {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Failed to load questions');
        }

        const data = await response.json();
        allQuestions = data.questions || [];
        
        console.log('Loaded teacher questions:', allQuestions.length);
        renderQuestions();
        updateStats();
        
    } catch (error) {
        console.error('Error loading teacher questions:', error);
        showError('Failed to load questions. Please try again.');
    }
}

// Show loading state
function showLoading() {
    const container = document.getElementById('questionsContainer');
    container.innerHTML = `
        <div class="text-center py-5">
            <i class="fas fa-spinner fa-spin fa-2x text-primary mb-3"></i>
            <p class="text-muted">Loading questions...</p>
        </div>
    `;
}

// Show error state
function showError(message) {
    const container = document.getElementById('questionsContainer');
    container.innerHTML = `
        <div class="text-center py-5">
            <i class="fas fa-exclamation-triangle fa-2x text-danger mb-3"></i>
            <p class="text-danger">${message}</p>
            <button class="btn btn-primary" onclick="loadAllQuestions()">
                <i class="fas fa-refresh me-1"></i>Retry
            </button>
        </div>
    `;
}

// Filter questions by type
function filterQuestions(type) {
    currentFilter = type;
    
    // Update active filter button
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`[data-type="${type}"]`).classList.add('active');
    
    // Apply filters
    applyFilters();
}

// Search questions
function searchQuestions() {
    searchTerm = document.getElementById('searchInput').value.toLowerCase();
    applyFilters();
}

// Apply all filters
function applyFilters() {
    filteredQuestions = allQuestions.filter(question => {
        // Type filter
        const typeMatch = currentFilter === 'all' || question.question_type === currentFilter;
        
        // Search filter
        const searchMatch = !searchTerm || 
            question.question_text.toLowerCase().includes(searchTerm) ||
            question.correct_answer.toLowerCase().includes(searchTerm);
        
        return typeMatch && searchMatch;
    });
    
    renderQuestions();
    updateStats();
}

// Render questions
function renderQuestions() {
    const container = document.getElementById('questionsContainer');
    
    if (filteredQuestions.length === 0) {
        container.innerHTML = `
            <div class="text-center py-5">
                <i class="fas fa-search fa-2x text-muted mb-3"></i>
                <p class="text-muted">No questions found matching your criteria.</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = filteredQuestions.map(question => createQuestionCard(question)).join('');
}

// Create question card HTML
function createQuestionCard(question) {
    const typeBadge = getTypeBadge(question.question_type);
    const optionsHtml = getOptionsHtml(question);
    const isSelected = isQuestionSelected(question.id);
    
    // Find the question in selectedQuestionsForQuiz to get its current weightage and CLO
    const selectedQuestion = selectedQuestionsForQuiz.find(q => q.id === question.id);
    const currentWeightage = selectedQuestion ? (selectedQuestion.weightage || 1) : 1;
    const currentCloNumber = selectedQuestion ? (selectedQuestion.clo_number || '') : '';

    return `
        <div class="card question-card mb-3 ${isSelected ? 'border-success' : ''}">
            <div class="card-body">
                <div class="d-flex justify-content-between align-items-start mb-2">
                    <div class="d-flex align-items-center">
                        <span class="badge ${typeBadge.class} question-type-badge me-2">${typeBadge.text}</span>
                    </div>
                    <small class="text-muted">ID: ${question.id}</small>
                </div>
                
                <h6 class="card-title mb-3">${escapeHtml(question.question_text)}</h6>
                
                ${optionsHtml}
                
                <div class="mt-3">
                    <small class="text-muted">
                        <strong>Correct Answer:</strong> ${escapeHtml(question.correct_answer || 'N/A')}
                    </small>
                </div>
                
                <div class="mt-3 d-flex align-items-center gap-2">
                    <button class="btn btn-sm ${isSelected ? 'btn-danger' : 'btn-success'}" 
                            onclick="event.stopPropagation(); toggleQuestionSelection(${question.id})">
                        <i class="fas ${isSelected ? 'fa-times' : 'fa-plus'} me-1"></i>
                        ${isSelected ? 'Deselect' : 'Select'}
                    </button>
                    ${isSelected ? `
                        <div class="form-floating input-group-sm weightage-input" style="width: 120px;">
                            <input type="number" class="form-control" id="weightage-${question.id}" min="1" max="100" 
                                   value="${currentWeightage}" 
                                   onchange="updateQuestionWeightage(${question.id}, this.value)">
                            <label for="weightage-${question.id}">Weightage</label>
                        </div>
                        <div class="form-floating input-group-sm clo-input" style="width: 120px;">
                            <select class="form-select" id="clo-${question.id}" onchange="updateQuestionCLO(${question.id}, this.value)">
                                <option value="" disabled ${currentCloNumber === '' ? 'selected' : ''}>Select CLO</option>
                                <option value="1" ${currentCloNumber == 1 ? 'selected' : ''}>CLO 1</option>
                                <option value="2" ${currentCloNumber == 2 ? 'selected' : ''}>CLO 2</option>
                                <option value="3" ${currentCloNumber == 3 ? 'selected' : ''}>CLO 3</option>
                                <option value="4" ${currentCloNumber == 4 ? 'selected' : ''}>CLO 4</option>
                                <option value="5" ${currentCloNumber == 5 ? 'selected' : ''}>CLO 5</option>
                                <option value="6" ${currentCloNumber == 6 ? 'selected' : ''}>CLO 6</option>
                            </select>
                            <label for="clo-${question.id}">CLO</label>
                        </div>
                    ` : ''}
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

// Update statistics (total questions, filtered questions)
function updateStats() {
    document.getElementById('totalQuestions').textContent = `Total: ${allQuestions.length}`;
    document.getElementById('filteredQuestions').textContent = `Showing: ${filteredQuestions.length}`;
}

// Utility function to escape HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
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

// Load selected questions from localStorage
function loadSelectedQuestions() {
    const saved = localStorage.getItem('selectedQuizQuestions');
    if (saved) {
        try {
            selectedQuestionsForQuiz = JSON.parse(saved);
        } catch (e) {
            selectedQuestionsForQuiz = [];
        }
    }
}

// Save selected questions to localStorage
function saveSelectedQuestions() {
    localStorage.setItem('selectedQuizQuestions', JSON.stringify(selectedQuestionsForQuiz));
}

// Toggle question selection
function toggleQuestionSelection(questionId) {
    const index = selectedQuestionsForQuiz.findIndex(q => q.id === questionId);
    if (index >= 0) {
        selectedQuestionsForQuiz.splice(index, 1);
    } else {
        const question = allQuestions.find(q => q.id === questionId);
        if (question) {
            selectedQuestionsForQuiz.push({ ...question, weightage: 1, clo_number: null }); // Default weightage and CLO
        }
    }
    saveSelectedQuestions();
    renderQuestions();
    updateStats(); // Update total marks when selection changes
    showToast(`${selectedQuestionsForQuiz.length} question(s) selected`, 'info');
}

// Check if question is selected
function isQuestionSelected(questionId) {
    return selectedQuestionsForQuiz.some(q => q.id === questionId);
}

// Proceed to quiz configuration page
function proceedToQuizConfiguration() {
    if (selectedQuestionsForQuiz.length === 0) {
        showToast('Please select at least one question to proceed.', 'warning');
        return;
    }
    saveSelectedQuestions();
    window.location.href = 'teacher-quiz-creation.html';
}
