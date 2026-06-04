let allQuestions = [];
let filteredQuestions = [];
let currentFilter = 'all';
let searchTerm = '';
let selectedQuestionsForQuiz = [];

// Check if we came from quiz modal
const urlParams = new URLSearchParams(window.location.search);
const fromQuiz = urlParams.get('fromQuiz') === 'true';

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
    loadAllQuestions();
    loadSelectedQuestions();
    
    // Add select all and apply buttons if from quiz
    if (fromQuiz) {
        addSelectionControls();
    }
});

// Load all questions from database
async function loadAllQuestions() {
    try {
        showLoading();
        
        // Try sessionStorage first, then localStorage for token
        let token = sessionStorage.getItem('token');
        if (!token) {
            token = localStorage.getItem('token');
        }

        const response = await fetch('/api/admin/questions', {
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
        
        console.log('Loaded questions:', allQuestions.length);
        renderQuestions();
        updateStats();
        
    } catch (error) {
        console.error('Error loading questions:', error);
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
    
    return `
        <div class="card question-card mb-3 ${isSelected ? 'border-success' : ''}" ${fromQuiz ? '' : 'onclick="showQuestionDetails(' + question.id + ')"'}>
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
                
                ${fromQuiz ? `
                    <div class="mt-3">
                        <button class="btn btn-sm ${isSelected ? 'btn-danger' : 'btn-success'}" 
                                onclick="event.stopPropagation(); toggleQuestionSelection(${question.id})">
                            <i class="fas ${isSelected ? 'fa-times' : 'fa-plus'} me-1"></i>
                            ${isSelected ? 'Deselect' : 'Select'}
                        </button>
                    </div>
                ` : ''}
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

// Show question details in modal
async function showQuestionDetails(questionId) {
    try {
        const question = allQuestions.find(q => q.id === questionId);
        if (!question) return;
        
        const modalBody = document.getElementById('questionModalBody');
        modalBody.innerHTML = createQuestionDetailsHtml(question);
        
        const modal = new bootstrap.Modal(document.getElementById('questionModal'));
        modal.show();
        
    } catch (error) {
        console.error('Error showing question details:', error);
        showToast('Error loading question details', 'danger');
    }
}

// Create detailed question HTML for modal
function createQuestionDetailsHtml(question) {
    const typeBadge = getTypeBadge(question.question_type);
    let optionsDetailHtml = '';

    if (question.question_type === 'MCQ') {
        const options = [
            { letter: 'A', text: question.options.option_a },
            { letter: 'B', text: question.options.option_b },
            { letter: 'C', text: question.options.option_c },
            { letter: 'D', text: question.options.option_d }
        ];
        optionsDetailHtml = options.filter(option => option.text).map(option => `
            <div class="mb-2 ${question.correct_answer === option.letter ? 'text-success fw-bold' : ''}">
                <strong>${option.letter}:</strong> ${escapeHtml(option.text)}
            </div>
        `).join('');
    } else if (question.question_type === 'TRUE_FALSE') {
        const options = [
            { text: 'True', value: 'True' },
            { text: 'False', value: 'False' }
        ];
        optionsDetailHtml = options.map(option => `
            <div class="mb-2 ${question.correct_answer === option.value ? 'text-success fw-bold' : ''}">
                ${escapeHtml(option.text)}
            </div>
        `).join('');
    }

    return `
        <div class="row">
            <div class="col-12">
                <div class="d-flex justify-content-between align-items-center mb-3">
                    <span class="badge ${typeBadge.class} fs-6">${typeBadge.text}</span>
                </div>
                
                <h5 class="mb-3">Question Text:</h5>
                <div class="bg-light p-3 rounded mb-3">
                    ${escapeHtml(question.question_text)}
                </div>
                
                <h5 class="mb-3">Correct Answer:</h5>
                <div class="bg-light p-3 rounded mb-3">
                    ${escapeHtml(question.correct_answer || 'N/A')}
                </div>
                
                ${optionsDetailHtml ? `
                    <h5 class="mb-3">Options:</h5>
                    <div class="bg-light p-3 rounded">
                        ${optionsDetailHtml}
                    </div>
                ` : ''}
                
                <div class="row mt-4">
                    <div class="col-md-6">
                        <strong>Question ID:</strong> ${question.id}
                    </div>
                    <div class="col-md-6">
                        <strong>Exam ID:</strong> ${question.exam_id || 'N/A'}
                    </div>
                </div>
            </div>
        </div>
    `;
}

// Update statistics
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

// Add selection controls to the page
function addSelectionControls() {
    // Add apply button at the top
    const headerSection = document.querySelector('.d-flex.justify-content-between');
    if (headerSection && !document.getElementById('applyQuestionsBtn')) {
        const applyBtn = document.createElement('button');
        applyBtn.id = 'applyQuestionsBtn';
        applyBtn.className = 'btn btn-success';
        applyBtn.innerHTML = '<i class="fas fa-check me-1"></i>Apply Selected Questions';
        applyBtn.onclick = applySelectedQuestions;
        applyBtn.style.marginLeft = '10px';
        
        headerSection.appendChild(applyBtn);
    }
}

// Toggle question selection
function toggleQuestionSelection(questionId) {
    const index = selectedQuestionsForQuiz.findIndex(q => q.id === questionId);
    if (index >= 0) {
        selectedQuestionsForQuiz.splice(index, 1);
    } else {
        const question = allQuestions.find(q => q.id === questionId);
        if (question) {
            selectedQuestionsForQuiz.push(question);
        }
    }
    saveSelectedQuestions();
    renderQuestions();
    showToast(`${selectedQuestionsForQuiz.length} question(s) selected`, 'info');
}

// Check if question is selected
function isQuestionSelected(questionId) {
    return selectedQuestionsForQuiz.some(q => q.id === questionId);
}

// Apply selected questions and go back
function applySelectedQuestions() {
    if (selectedQuestionsForQuiz.length === 0) {
        showToast('Please select at least one question', 'warning');
        return;
    }
    
    saveSelectedQuestions();
    showToast('Questions selected successfully!', 'success');
    
    // Navigate to quiz creation page
    setTimeout(() => {
        window.location.href = 'quiz-creation.html';
    }, 1000);
}