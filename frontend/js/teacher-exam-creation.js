// BEGIN: Teacher Exam Creation System (Frontend)

let allExams = [];
let allQuizQuestions = [];
let filteredQuizQuestions = [];
let selectedQuizQuestions = []; // This will hold questions selected for a new quiz

document.addEventListener('DOMContentLoaded', function() {
    initializePage();
    loadAllData();
});

function initializePage() {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = 'login.html';
        return;
    }

    const user = JSON.parse(localStorage.getItem('user') || '{}');
    document.getElementById('userName').textContent = user.firstName + ' ' + user.lastName || 'Teacher';
    if (user.role && user.role !== 'Teacher') {
        window.location.href = user.role === 'Admin' ? 'admin-dashboard.html' : 'index.html';
        return;
    }

    const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
    tooltipTriggerList.map(function (tooltipTriggerEl) {
        return new bootstrap.Tooltip(tooltipTriggerEl);
    });

    handleUrlHash();
}

function loadAllData() {
    loadExams();
}

function handleUrlHash() {
    const hash = window.location.hash.substring(1); // Remove '#'
    if (hash) {
        const targetTab = document.getElementById(`${hash}-tab`);
        if (targetTab) {
            new bootstrap.Tab(targetTab).show();
        }
    }
}

function showModal(title, content, buttonText, onSave) {
    // Remove existing modal if present
    const existingModal = document.getElementById('dynamicModal');
    if (existingModal) {
        existingModal.remove();
    }

    // Create modal HTML
    const modalHTML = `
        <div class="modal fade" id="dynamicModal" tabindex="-1" aria-labelledby="dynamicModalLabel" aria-hidden="true">
            <div class="modal-dialog modal-lg">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title" id="dynamicModalLabel">${title}</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                    </div>
                    <div class="modal-body">
                        ${content}
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                        <button type="button" class="btn btn-primary" id="modalSaveBtn">${buttonText}</button>
                    </div>
                </div>
            </div>
        </div>
    `;

    // Add modal to body
    document.body.insertAdjacentHTML('beforeend', modalHTML);

    // Show modal
    const dynamicModalElement = document.getElementById('dynamicModal');
    if (dynamicModalElement) {
        const modal = new bootstrap.Modal(dynamicModalElement, { backdrop: 'static', keyboard: false });
        modal.show();
    } else {
        console.error('Dynamic modal element not found after insertion.');
        return; // Exit if modal element is not found
    }

    // Attach save event
    document.getElementById('modalSaveBtn').addEventListener('click', onSave);

    // Remove form submission prevention to allow normal form behavior
    // The save button will handle the submission

    // Prevent accidental closing on scroll or touch events inside modal
    const modalDialog = document.querySelector('#dynamicModal .modal-dialog');
    if (modalDialog) {
        modalDialog.addEventListener('wheel', function(e) {
            e.stopPropagation();
        });
        modalDialog.addEventListener('touchstart', function(e) {
            e.stopPropagation();
        });
        modalDialog.addEventListener('touchmove', function(e) {
            e.stopPropagation();
        });
    }

    // Clean up modal when hidden
    document.getElementById('dynamicModal').addEventListener('hidden.bs.modal', function() {
        this.remove();
    });
}

// Close modal
function closeModal() {
    const modal = bootstrap.Modal.getInstance(document.getElementById('dynamicModal'));
    if (modal) {
        modal.hide();
    }
}


function showAddExamModal() {
    showModal('Add Exam', `
        <form id="examForm">
            <div class="mb-3">
                <label for="examName" class="form-label">Exam Name *</label>
                <input type="text" class="form-control" id="examName" required>
            </div>
            <div class="mb-3">
                <label for="totalMarks" class="form-label">Total Marks</label>
                <input type="number" class="form-control" id="totalMarks" min="0" readonly>
                <small class="text-muted">Auto-calculated from sections</small>
            </div>

            <!-- Question Sections -->
            <div class="mb-4">
                <h5 class="mb-3">Question Sections</h5>

                <!-- Section Tabs -->
                <ul class="nav nav-tabs" id="sectionTabs" role="tablist">
                    <li class="nav-item" role="presentation">
                        <button class="nav-link active" id="mcq-tab" data-bs-toggle="tab" data-bs-target="#mcq-section" type="button" role="tab">
                            <i class="fas fa-list me-1"></i>MCQ
                        </button>
                    </li>
                    <li class="nav-item" role="presentation">
                        <button class="nav-link" id="fill-blanks-tab" data-bs-toggle="tab" data-bs-target="#fill-blanks-section" type="button" role="tab">
                            <i class="fas fa-edit me-1"></i>Fill in Blanks
                        </button>
                    </li>
                    <li class="nav-item" role="presentation">
                        <button class="nav-link" id="true-false-tab" data-bs-toggle="tab" data-bs-target="#true-false-section" type="button" role="tab">
                            <i class="fas fa-check-circle me-1"></i>True/False
                        </button>
                    </li>
                    <li class="nav-item" role="presentation">
                        <button class="nav-link" id="short-answer-tab" data-bs-toggle="tab" data-bs-target="#short-answer-section" type="button" role="tab">
                            <i class="fas fa-file-alt me-1"></i>Short Answer
                        </button>
                    </li>
                </ul>

                <div class="tab-content" id="sectionTabContent">
                    <!-- MCQ Section -->
                    <div class="tab-pane fade show active" id="mcq-section" role="tabpanel">
                        <div class="card border-0">
                            <div class="card-body">
                                <div class="row">
                                    <div class="col-md-6">
                                        <label for="mcqQuantity" class="form-label">Number of Questions</label>
                                        <input type="number" class="form-control" id="mcqQuantity" min="0" value="0" onchange="updateSectionVisibility('mcq'); calculateTotalMarks();">
                                    </div>
                                    <div class="col-md-6">
                                        <label for="mcqMarks" class="form-label">Marks per Question</label>
                                        <input type="number" class="form-control" id="mcqMarks" min="0" step="0.5" value="0" onchange="calculateTotalMarks()">
                                    </div>
                                </div>
                                <div id="mcqQuestionsSection" class="mt-3" style="display: none;">
                                    <h6 class="mb-2">MCQ Questions</h6>
                                    <div id="mcqQuestionsContainer"></div>
                                    <button type="button" class="btn btn-outline-primary btn-sm mt-2" onclick="addQuestion('MCQ')">
                                        <i class="fas fa-plus me-1"></i>Add MCQ Question
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Fill in the Blanks Section -->
                    <div class="tab-pane fade" id="fill-blanks-section" role="tabpanel">
                        <div class="card border-0">
                            <div class="card-body">
                                <div class="row">
                                    <div class="col-md-6">
                                        <label for="fillBlanksQuantity" class="form-label">Number of Questions</label>
                                        <input type="number" class="form-control" id="fillBlanksQuantity" min="0" value="0" onchange="updateSectionVisibility('fillBlanks'); calculateTotalMarks();">
                                    </div>
                                    <div class="col-md-6">
                                        <label for="fillBlanksMarks" class="form-label">Marks per Question</label>
                                        <input type="number" class="form-control" id="fillBlanksMarks" min="0" step="0.5" value="0" onchange="calculateTotalMarks()">
                                    </div>
                                </div>
                                <div id="fillBlanksQuestionsSection" class="mt-3" style="display: none;">
                                    <h6 class="mb-2">Fill in the Blanks Questions</h6>
                                    <div id="fillBlanksQuestionsContainer"></div>
                                    <button type="button" class="btn btn-outline-primary btn-sm mt-2" onclick="addQuestion('FILL_BLANKS')">
                                        <i class="fas fa-plus me-1"></i>Add Fill in Blanks Question
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- True/False Section -->
                    <div class="tab-pane fade" id="true-false-section" role="tabpanel">
                        <div class="card border-0">
                            <div class="card-body">
                                <div class="row">
                                    <div class="col-md-6">
                                        <label for="trueFalseQuantity" class="form-label">Number of Questions</label>
                                        <input type="number" class="form-control" id="trueFalseQuantity" min="0" value="0" onchange="updateSectionVisibility('trueFalse'); calculateTotalMarks();">
                                    </div>
                                    <div class="col-md-6">
                                        <label for="trueFalseMarks" class="form-label">Marks per Question</label>
                                        <input type="number" class="form-control" id="trueFalseMarks" min="0" step="0.5" value="0" onchange="calculateTotalMarks()">
                                    </div>
                                </div>
                                <div id="trueFalseQuestionsSection" class="mt-3" style="display: none;">
                                    <h6 class="mb-2">True/False Questions</h6>
                                    <div id="trueFalseQuestionsContainer"></div>
                                    <button type="button" class="btn btn-outline-primary btn-sm mt-2" onclick="addQuestion('TRUE_FALSE')">
                                        <i class="fas fa-plus me-1"></i>Add True/False Question
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Short Answers Section -->
                    <div class="tab-pane fade" id="short-answer-section" role="tabpanel">
                        <div class="card border-0">
                            <div class="card-body">
                                <div class="row">
                                    <div class="col-md-6">
                                        <label for="shortAnswersQuantity" class="form-label">Number of Questions</label>
                                        <input type="number" class="form-control" id="shortAnswersQuantity" min="0" value="0" onchange="updateSectionVisibility('shortAnswer'); calculateTotalMarks();">
                                    </div>
                                    <div class="col-md-6">
                                        <label for="shortAnswersMarks" class="form-label">Marks per Question</label>
                                        <input type="number" class="form-control" id="shortAnswersMarks" min="0" step="0.5" value="0" onchange="calculateTotalMarks()">
                                    </div>
                                </div>
                                <div id="shortAnswersQuestionsSection" class="mt-3" style="display: none;">
                                    <h6 class="mb-2">Short Answer Questions</h6>
                                    <div id="shortAnswersQuestionsContainer"></div>
                                    <button type="button" class="btn btn-outline-primary btn-sm mt-2" onclick="addQuestion('SHORT_ANSWER')">
                                        <i class="fas fa-plus me-1"></i>Add Short Answer Question
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                </div>
            </div>

            <!-- Questions Container (will be populated based on sections) -->
            <div class="mb-4" id="questionsSection" style="display: none;">
                <h5 class="mb-3">Questions</h5>
                <div id="questionsContainer">
                </div>
                <button type="button" class="btn btn-outline-primary btn-sm" onclick="addQuestion()">
                    <i class="fas fa-plus me-1"></i>Add Question
                </button>
            </div>
        </form>
    `, 'Save Exam', () => saveExam());

    // Clear any existing values to avoid prefill
    const form = document.getElementById('examForm');
    if (form) form.reset();
    const totalMarks = document.getElementById('totalMarks');
    if (totalMarks) totalMarks.value = '0';

    // Initialize total marks calculation
    calculateTotalMarks();

    // Initialize section visibility based on current quantities
    updateSectionVisibility('mcq');
    updateSectionVisibility('fillBlanks');
    updateSectionVisibility('trueFalse');
    updateSectionVisibility('shortAnswer');

}

// New function for Quiz with Existing Questions
function showQuizWithExistingQuestionsModal() {
    // Redirect to question bank with fromQuiz parameter
    window.location.href = 'teacher-question-bank.html?fromQuiz=true';
}

// This function loads selected questions from localStorage and displays them
function loadSelectedQuestionsFromBank() {
    const saved = localStorage.getItem('selectedQuizQuestions');
    if (saved) {
        try {
            selectedQuizQuestions = JSON.parse(saved);
            console.log('Loaded selected questions:', selectedQuizQuestions.length);
            
            // Update the UI with selected questions
            displaySelectedQuestions();
        } catch (e) {
            selectedQuizQuestions = [];
        }
    } else {
        selectedQuizQuestions = [];
        displaySelectedQuestions();
    }
}

// Display selected questions in the quiz modal
function displaySelectedQuestions() {
    const container = document.getElementById('selectedQuestionsList');
    if (!container) return;
    
    if (selectedQuizQuestions.length === 0) {
        container.innerHTML = `
            <div class="text-center text-muted">
                <i class="fas fa-info-circle me-2"></i>No questions selected yet. Click "Select Question from Question Bank" button to select questions.
            </div>
        `;
    } else {
        const html = selectedQuizQuestions.map(q => createSelectedQuestionCard(q)).join('');
        container.innerHTML = html;
    }
    
    updateQuizSelectedQuestionsSummary();
}

function createSelectedQuestionCard(question) {
    return `
        <div class="card mb-2">
            <div class="card-body p-2">
                <div class="d-flex justify-content-between align-items-start">
                    <div>
                        <small><strong>${question.question_type}:</strong> ${question.question_text.substring(0, 50)}...</small>
                    </div>
                    <button class="btn btn-sm btn-danger" onclick="removeSelectedQuestion(${question.id})">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            </div>
        </div>
    `;
}

function removeSelectedQuestion(questionId) {
    selectedQuizQuestions = selectedQuizQuestions.filter(q => q.id !== questionId);
    localStorage.setItem('selectedQuizQuestions', JSON.stringify(selectedQuizQuestions));
    displaySelectedQuestions();
}

function createQuizQuestionCard(question) {
    const typeBadge = getTypeBadge(question.question_type);
    const optionsHtml = getOptionsHtml(question);
    const isSelected = selectedQuizQuestions.some(q => q.id === question.id);
    
    return `
        <div class="card mb-3 question-card ${isSelected ? 'border-success' : ''}" data-question-id="${question.id}">
            <div class="card-body">
                <div class="d-flex justify-content-between align-items-start mb-3">
                    <div class="d-flex align-items-center">
                        ${typeBadge}
                        <span class="badge bg-primary ms-2">${question.marks} marks</span>
                        <span class="badge bg-secondary ms-1">ID: ${question.id}</span>
                    </div>
                    <div class="text-muted small">
                        ${question.exam_name ? `From: ${question.exam_name}` : 'Question Bank'}
                    </div>
                </div>
                
                <div class="question-content mb-3">
                    <p class="mb-2"><strong>Question:</strong> ${question.question_text}</p>
                    ${optionsHtml}
                    <p class="mb-0"><strong>Correct Answer:</strong> ${question.correct_answer}</p>
                </div>
                
                <div class="d-flex justify-content-between align-items-center">
                    <div class="d-flex gap-2">
                        <button type="button" class="btn btn-sm ${isSelected ? 'btn-outline-danger' : 'btn-success'}" 
                                onclick="toggleQuizQuestionSelection(${question.id})">
                            <i class="fas ${isSelected ? 'fa-times' : 'fa-plus'}"></i>
                            ${isSelected ? 'Deselect' : 'Select'}
                        </button>
                    </div>
                    ${isSelected ? `
                        <div class="d-flex gap-2 align-items-center">
                            <div>
                                <label class="form-label small mb-0">CLO:</label>
                                <select class="form-select form-select-sm" style="width: 80px;" onchange="updateSelectedQuestionClo(${question.id}, this.value)">
                                    <option value="">CLO</option>
                                    <option value="1" ${question.selectedClo == 1 ? 'selected' : ''}>1</option>
                                    <option value="2" ${question.selectedClo == 2 ? 'selected' : ''}>2</option>
                                    <option value="3" ${question.selectedClo == 3 ? 'selected' : ''}>3</option>
                                </select>
                            </div>
                            <div>
                                <label class="form-label small mb-0">Marks:</label>
                                <input type="number" class="form-control form-control-sm" 
                                       value="${question.selectedMarks || question.marks}" 
                                       min="0" step="0.5" style="width: 80px;"
                                       onchange="updateSelectedQuestionMarks(${question.id}, this.value)">
                            </div>
                        </div>
                    ` : ''}
                </div>
            </div>
        </div>
    `;
}

function toggleQuizQuestionSelection(questionId) {
    const question = allQuizQuestions.find(q => q.id === questionId);
    if (!question) return;

    const existingIndex = selectedQuizQuestions.findIndex(q => q.id === questionId);
    
    if (existingIndex >= 0) {
        // Remove from selection
        selectedQuizQuestions.splice(existingIndex, 1);
    } else {
        // Add to selection with default values
        selectedQuizQuestions.push({
            ...question,
            selectedMarks: question.marks, // Default to original marks
            selectedClo: question.clo_number || null // Default to original CLO
        });
    }
    
    // Refresh all question cards to update the UI
    loadQuizQuestionsByType('MCQ');
    loadQuizQuestionsByType('FILL_BLANKS');
    loadQuizQuestionsByType('TRUE_FALSE');
    loadQuizQuestionsByType('SHORT_ANSWER');
    
    updateQuizSelectedQuestionsSummary();
}

function filterQuizQuestions() {
    const searchInput = document.getElementById('quizSearchQuestions');
    const searchTerm = searchInput ? searchInput.value.toLowerCase() : '';
    
    if (!searchTerm) {
        filteredQuizQuestions = [...allQuizQuestions];
    } else {
        filteredQuizQuestions = allQuizQuestions.filter(question => 
            question.question_text.toLowerCase().includes(searchTerm) ||
            question.correct_answer.toLowerCase().includes(searchTerm)
        );
    }
    
    // Reload all tabs with filtered results
    loadQuizQuestionsByType('MCQ');
    loadQuizQuestionsByType('FILL_BLANKS');
    loadQuizQuestionsByType('TRUE_FALSE');
    loadQuizQuestionsByType('SHORT_ANSWER');
}

function updateQuizSelectedQuestionsSummary() {
    const countElement = document.getElementById('quizSelectedQuestionsCount');
    const marksElement = document.getElementById('quizSelectedQuestionsMarks');
    const totalMarksElement = document.getElementById('quizTotalMarks');
    
    if (countElement && marksElement && totalMarksElement) {
        const totalMarks = selectedQuizQuestions.reduce((sum, q) => sum + parseFloat(q.selectedMarks || q.marks), 0);
        countElement.textContent = selectedQuizQuestions.length;
        marksElement.textContent = totalMarks;
        totalMarksElement.value = totalMarks; // Update the modal's total marks input
    }
}

// New functions for the redesigned quiz modal
function loadQuizQuestionsByType(questionType) {
    const containerId = `quiz${questionType.replace('_', '')}QuestionsContainer`;
    const container = document.getElementById(containerId);
    if (!container) return;

    const questions = allQuizQuestions.filter(q => q.question_type === questionType);
    
    if (questions.length === 0) {
        container.innerHTML = `
            <div class="text-center text-muted">
                <i class="fas fa-question-circle fa-2x mb-2"></i>
                <p>No ${questionType.replace('_', ' ')} questions found.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = questions.map(question => createQuizQuestionCard(question)).join('');
}

function updateAddButtonState(section) {
    const quantityInput = document.getElementById(`${section}Quantity`);
    const container = document.getElementById(`${section}QuestionsContainer`);
    const sectionElement = document.getElementById(`${section}-section`);

    if (!quantityInput || !container || !sectionElement) {
       return;
   }

    // More reliable selector: find add button within the specific section tab
    let addButton = sectionElement.querySelector('button[onclick*="add' + section.charAt(0).toUpperCase() + section.slice(1) + 'Question"]');
    if (!addButton) {
        // Fallback to global query
        addButton = document.querySelector(`#${section}QuestionsSection button[onclick*="add${section.charAt(0).toUpperCase() + section.slice(1)}Question"]`);
    }

    const maxQuestions = parseInt(quantityInput.value) || 0;
    const currentQuestions = container.children.length;

    if (currentQuestions >= maxQuestions && maxQuestions > 0) {
        if (addButton) {
            addButton.disabled = true;
            addButton.innerHTML = `<i class="fas fa-plus me-1"></i>Max ${maxQuestions} Reached`;
            addButton.style.opacity = '0.5';
            addButton.style.cursor = 'not-allowed';
        }
    } else {
        if (addButton) {
            addButton.disabled = false;
            addButton.innerHTML = `<i class="fas fa-plus me-1"></i>Add ${section.charAt(0).toUpperCase() + section.slice(1)} Question`;
            addButton.style.opacity = '1';
            addButton.style.cursor = 'pointer';
        }
    }

    // Ensure section visibility is maintained
    const sectionContainer = document.getElementById(`${section}QuestionsSection`);
    if (sectionContainer) {
        sectionContainer.style.display = 'block';
    }
}

// ===== QUESTION MANAGEMENT FUNCTIONS =====

// Update question count and manage section visibility dynamically
function updateSectionVisibility(section) {
    const quantityInput = document.getElementById(`${section}Quantity`);
    const sectionContainer = document.getElementById(`${section}QuestionsSection`);

    if (!quantityInput || !sectionContainer) {
       return;
   }

    const quantity = parseInt(quantityInput.value) || 0;

    // Always show sections - make them dynamic
    sectionContainer.style.display = 'block';

    // Check if user is trying to reduce quantity below current questions
    const container = document.getElementById(`${section}QuestionsContainer`);
    if (container) {
        const currentQuestions = container.children.length;

        if (quantity > 0 && quantity < currentQuestions) {
            while (container.children.length > quantity) {
                container.removeChild(container.lastChild);
            }
        window[`update${section.charAt(0).toUpperCase() + section.slice(1)}QuestionIndices`]();
        showToast(`Excess ${section} questions removed to match quantity ${quantity}.`, 'info');
        }
    }

    updateAddButtonState(section);

    calculateTotalMarks();
}

// Calculate total marks from all sections
function calculateTotalMarks() {
    let totalMarks = 0;

    // MCQ marks
    const mcqQuantity = parseInt(document.getElementById('mcqQuantity')?.value) || 0;
    const mcqMarks = parseFloat(document.getElementById('mcqMarks')?.value) || 0;
    totalMarks += mcqQuantity * mcqMarks;

    // Fill in Blanks marks
    const fillBlanksQuantity = parseInt(document.getElementById('fillBlanksQuantity')?.value) || 0;
    const fillBlanksMarks = parseFloat(document.getElementById('fillBlanksMarks')?.value) || 0;
    totalMarks += fillBlanksQuantity * fillBlanksMarks;

    // True/False marks
    const trueFalseQuantity = parseInt(document.getElementById('trueFalseQuantity')?.value) || 0;
    const trueFalseMarks = parseFloat(document.getElementById('trueFalseMarks')?.value) || 0;
    totalMarks += trueFalseQuantity * trueFalseMarks;

    // Short Answers marks
    const shortAnswersQuantity = parseInt(document.getElementById('shortAnswersQuantity')?.value) || 0;
    const shortAnswersMarks = parseFloat(document.getElementById('shortAnswersMarks')?.value) || 0;
    totalMarks += shortAnswersQuantity * shortAnswersMarks;

    const totalMarksInput = document.getElementById('totalMarks');
    if (totalMarksInput) {
        totalMarksInput.value = totalMarks;
    }
}

// Generic function to add a question based on type
function addQuestion(type) {
    let container;
    let questionIndex;
    let questionHtml;

    switch (type) {
        case 'MCQ':
            container = document.getElementById('mcqQuestionsContainer');
            if (!container) return;
            questionIndex = container.children.length;
            questionHtml = `
         <div class="question-item border rounded p-3 mb-3" data-question-index="${questionIndex}">
             <div class="d-flex justify-content-between align-items-center mb-2">
                 <h6 class="mb-0">MCQ Question ${questionIndex + 1}</h6>
                        <button type="button" class="btn btn-sm btn-outline-danger" onclick="removeQuestion('mcq', ${questionIndex})">
                     <i class="fas fa-trash"></i>
                 </button>
             </div>
             <div class="mb-3">
                <label class="form-label">Question Text</label>
                <textarea class="form-control" id="mcqQuestionText_${questionIndex}" rows="2" placeholder="Enter your question here..." required></textarea>
            </div>
            <div class="row">
                <div class="col-md-6">
                    <label class="form-label">Option A</label>
                    <input type="text" class="form-control" id="mcqOptionA_${questionIndex}" placeholder="Option A" required>
                </div>
                <div class="col-md-6">
                    <label class="form-label">Option B</label>
                    <input type="text" class="form-control" id="mcqOptionB_${questionIndex}" placeholder="Option B" required>
                </div>
            </div>
            <div class="row mt-2">
                <div class="col-md-6">
                    <label class="form-label">Option C</label>
                    <input type="text" class="form-control" id="mcqOptionC_${questionIndex}" placeholder="Option C" required>
                </div>
                <div class="col-md-6">
                    <label class="form-label">Option D</label>
                    <input type="text" class="form-control" id="mcqOptionD_${questionIndex}" placeholder="Option D" required>
                </div>
            </div>
            <div class="mt-3 mcq-correct-answer" id="mcqCorrectAnswer_${questionIndex}">
                <label class="form-label">Correct Answer</label>
                <div class="d-flex gap-3">
                    <div class="form-check">
                        <input class="form-check-input" type="radio" name="mcqCorrectAnswer_${questionIndex}" id="mcqCorrectA_${questionIndex}" value="A" required>
                        <label class="form-check-label" for="mcqCorrectA_${questionIndex}">A</label>
                    </div>
                    <div class="form-check">
                        <input class="form-check-input" type="radio" name="mcqCorrectAnswer_${questionIndex}" id="mcqCorrectB_${questionIndex}" value="B">
                        <label class="form-check-label" for="mcqCorrectB_${questionIndex}">B</label>
                    </div>
                    <div class="form-check">
                        <input class="form-check-input" type="radio" name="mcqCorrectAnswer_${questionIndex}" id="mcqCorrectC_${questionIndex}" value="C">
                        <label class="form-check-label" for="mcqCorrectC_${questionIndex}">C</label>
                    </div>
                    <div class="form-check">
                        <input class="form-check-input" type="radio" name="mcqCorrectAnswer_${questionIndex}" id="mcqCorrectD_${questionIndex}" value="D">
                        <label class="form-check-label" for="mcqCorrectD_${questionIndex}">D</label>
                    </div>
                </div>
            </div>
            <div class="mb-3 mt-2">
                <label class="form-label">CLO</label>
                <select class="form-select" id="mcqClo_${questionIndex}">
                    <option value="">Select CLO</option>
                    <option value="1">CLO 1</option>
                    <option value="2">CLO 2</option>
                    <option value="3">CLO 3</option>
                </select>
            </div>
        </div>
    `;
            break;
        case 'FILL_BLANKS':
            container = document.getElementById('fillBlanksQuestionsContainer');
     if (!container) return;
            questionIndex = container.children.length;
            questionHtml = `
         <div class="question-item border rounded p-3 mb-3" data-question-index="${questionIndex}">
             <div class="d-flex justify-content-between align-items-center mb-2">
                 <h6 class="mb-0">Fill in the Blanks Question ${questionIndex + 1}</h6>
                        <button type="button" class="btn btn-sm btn-outline-danger" onclick="removeQuestion('fillBlanks', ${questionIndex})">
                     <i class="fas fa-trash"></i>
                 </button>
             </div>
             <div class="mb-3">
                 <label class="form-label">Question Text *</label>
                        <textarea class="form-control" id="fillBlanksQuestionText_${questionIndex}" rows="2" placeholder="Enter your question... Use {BLANK} for blanks." required></textarea>
             </div>
             <div class="mb-3">
                        <label class="form-label">Correct Answer (comma-separated for multiple blanks) *</label>
                        <input type="text" class="form-control" id="fillBlanksCorrectAnswer_${questionIndex}" placeholder="e.g. answer1, answer2" required>
             </div>
             <div class="mb-3">
                 <label class="form-label">CLO</label>
                 <select class="form-select" id="fillBlanksClo_${questionIndex}">
                     <option value="">Select CLO</option>
                     <option value="1">CLO 1</option>
                     <option value="2">CLO 2</option>
                     <option value="3">CLO 3</option>
                 </select>
             </div>
         </div>
     `;
            break;
        case 'TRUE_FALSE':
            container = document.getElementById('trueFalseQuestionsContainer');
     if (!container) return;
            questionIndex = container.children.length;
            questionHtml = `
         <div class="question-item border rounded p-3 mb-3" data-question-index="${questionIndex}">
             <div class="d-flex justify-content-between align-items-center mb-2">
                 <h6 class="mb-0">True/False Question ${questionIndex + 1}</h6>
                        <button type="button" class="btn btn-sm btn-outline-danger" onclick="removeQuestion('trueFalse', ${questionIndex})">
                     <i class="fas fa-trash"></i>
                 </button>
             </div>
             <div class="mb-3">
                        <label class="form-label">Question Text *</label>
                 <textarea class="form-control" id="trueFalseQuestionText_${questionIndex}" rows="2" placeholder="Enter your true/false question..." required></textarea>
             </div>
             <div class="mb-3">
                        <label class="form-label">Correct Answer *</label>
                 <select class="form-select" id="trueFalseCorrectAnswer_${questionIndex}" required>
                     <option value="">Select correct answer</option>
                     <option value="True">True</option>
                     <option value="False">False</option>
                 </select>
             </div>
             <div class="mb-3">
                 <label class="form-label">CLO</label>
                 <select class="form-select" id="trueFalseClo_${questionIndex}">
                     <option value="">Select CLO</option>
                     <option value="1">CLO 1</option>
                     <option value="2">CLO 2</option>
                     <option value="3">CLO 3</option>
                 </select>
             </div>
         </div>
     `;
            break;
        case 'SHORT_ANSWER':
            container = document.getElementById('shortAnswersQuestionsContainer');
     if (!container) return;
            questionIndex = container.children.length;
            questionHtml = `
         <div class="question-item border rounded p-3 mb-3" data-question-index="${questionIndex}">
             <div class="d-flex justify-content-between align-items-center mb-2">
                 <h6 class="mb-0">Short Answer Question ${questionIndex + 1}</h6>
                        <button type="button" class="btn btn-sm btn-outline-danger" onclick="removeQuestion('shortAnswer', ${questionIndex})">
                     <i class="fas fa-trash"></i>
                 </button>
             </div>
             <div class="mb-3">
                 <label class="form-label">Question Text *</label>
                 <textarea class="form-control" id="shortAnswersQuestionText_${questionIndex}" rows="2" placeholder="Enter your short answer question..." required></textarea>
             </div>
             <div class="mb-3">
                        <label class="form-label">Sample Answer (for manual grading reference, optional)</label>
                        <textarea class="form-control" id="shortAnswersCorrectAnswer_${questionIndex}" rows="3" placeholder="Enter a sample answer or keywords..."></textarea>
             </div>
             <div class="mb-3">
                 <label class="form-label">CLO</label>
                 <select class="form-select" id="shortAnswersClo_${questionIndex}">
                     <option value="">Select CLO</option>
                     <option value="1">CLO 1</option>
                     <option value="2">CLO 2</option>
                     <option value="3">CLO 3</option>
                 </select>
             </div>
         </div>
     `;
            break;
        default:
            console.error('Unknown question type:', type);
            return;
    }

    container.insertAdjacentHTML('beforeend', questionHtml);
    updateAddButtonState(type);
    calculateTotalMarks();
}

// Generic function to remove a question
function removeQuestion(type, questionIndex) {
    let container;
    let updateIndicesFunc;

    switch (type) {
        case 'mcq':
            container = document.getElementById('mcqQuestionsContainer');
            updateIndicesFunc = updateMcqQuestionIndices;
            break;
        case 'fillBlanks':
            container = document.getElementById('fillBlanksQuestionsContainer');
            updateIndicesFunc = updateFillBlanksQuestionIndices;
            break;
        case 'trueFalse':
            container = document.getElementById('trueFalseQuestionsContainer');
            updateIndicesFunc = updateTrueFalseQuestionIndices;
            break;
        case 'shortAnswer':
            container = document.getElementById('shortAnswersQuestionsContainer');
            updateIndicesFunc = updateShortAnswerQuestionIndices;
            break;
        default:
            console.error('Unknown question type:', type);
            return;
    }

    if (!container) return;

    const questionItem = container.querySelector(`[data-question-index="${questionIndex}"]`);
    if (questionItem) {
        questionItem.remove();
        updateIndicesFunc(); // Call specific update function
        updateAddButtonState(type);
        calculateTotalMarks();
    }
}

// Update MCQ question indices and IDs after removal/addition
function updateMcqQuestionIndices() {
    const container = document.getElementById('mcqQuestionsContainer');
    if (!container) return;

    const questions = container.querySelectorAll('.question-item');
    questions.forEach((item, index) => {
        const oldIndex = parseInt(item.getAttribute('data-question-index'));
        item.setAttribute('data-question-index', index);
        item.querySelector('h6').textContent = `MCQ Question ${index + 1}`;
        item.querySelector('button[onclick*="removeQuestion"]').setAttribute('onclick', `removeQuestion('mcq', ${index})`);
        
        // Update IDs of input fields
        item.querySelector(`#mcqQuestionText_${oldIndex}`).id = `mcqQuestionText_${index}`;
        item.querySelector(`#mcqOptionA_${oldIndex}`).id = `mcqOptionA_${index}`;
        item.querySelector(`#mcqOptionB_${oldIndex}`).id = `mcqOptionB_${index}`;
        item.querySelector(`#mcqOptionC_${oldIndex}`).id = `mcqOptionC_${index}`;
        item.querySelector(`#mcqOptionD_${oldIndex}`).id = `mcqOptionD_${index}`;
        item.querySelector(`label[for="mcqCorrectA_${oldIndex}"]`).setAttribute('for', `mcqCorrectA_${index}`);
        item.querySelector(`input[id="mcqCorrectA_${oldIndex}"]`).id = `mcqCorrectA_${index}`;
        item.querySelector(`label[for="mcqCorrectB_${oldIndex}"]`).setAttribute('for', `mcqCorrectB_${index}`);
        item.querySelector(`input[id="mcqCorrectB_${oldIndex}"]`).id = `mcqCorrectB_${index}`;
        item.querySelector(`label[for="mcqCorrectC_${oldIndex}"]`).setAttribute('for', `mcqCorrectC_${index}`);
        item.querySelector(`input[id="mcqCorrectC_${oldIndex}"]`).id = `mcqCorrectC_${index}`;
        item.querySelector(`label[for="mcqCorrectD_${oldIndex}"]`).setAttribute('for', `mcqCorrectD_${index}`);
        item.querySelector(`input[id="mcqCorrectD_${oldIndex}"]`).id = `mcqCorrectD_${index}`;
        
        // Update names of radio buttons
        item.querySelectorAll(`input[name="mcqCorrectAnswer_${oldIndex}"]`).forEach(radio => {
            radio.name = `mcqCorrectAnswer_${index}`;
        });

        // Update CLO select
        const cloSelect = item.querySelector(`#mcqClo_${oldIndex}`);
        if (cloSelect) cloSelect.id = `mcqClo_${index}`;
    });
}

// Update Fill in the Blanks question indices and IDs after removal/addition
function updateFillBlanksQuestionIndices() {
    const container = document.getElementById('fillBlanksQuestionsContainer');
    if (!container) return;

    const questions = container.querySelectorAll('.question-item');
    questions.forEach((item, index) => {
        const oldIndex = parseInt(item.getAttribute('data-question-index'));
        item.setAttribute('data-question-index', index);
        item.querySelector('h6').textContent = `Fill in the Blanks Question ${index + 1}`;
        item.querySelector('button[onclick*="removeQuestion"]').setAttribute('onclick', `removeQuestion('fillBlanks', ${index})`);
        
        // Update IDs of input fields
        item.querySelector(`#fillBlanksQuestionText_${oldIndex}`).id = `fillBlanksQuestionText_${index}`;
        item.querySelector(`#fillBlanksCorrectAnswer_${oldIndex}`).id = `fillBlanksCorrectAnswer_${index}`;

        // Update CLO select
        const cloSelect = item.querySelector(`#fillBlanksClo_${oldIndex}`);
        if (cloSelect) cloSelect.id = `fillBlanksClo_${index}`;
    });
}

// Update True/False question indices and IDs after removal/addition
function updateTrueFalseQuestionIndices() {
    const container = document.getElementById('trueFalseQuestionsContainer');
    if (!container) return;

    const questions = container.querySelectorAll('.question-item');
    questions.forEach((item, index) => {
        const oldIndex = parseInt(item.getAttribute('data-question-index'));
        item.setAttribute('data-question-index', index);
        item.querySelector('h6').textContent = `True/False Question ${index + 1}`;
        item.querySelector('button[onclick*="removeQuestion"]').setAttribute('onclick', `removeQuestion('trueFalse', ${index})`);
        
        // Update IDs of input fields
        item.querySelector(`#trueFalseQuestionText_${oldIndex}`).id = `trueFalseQuestionText_${index}`;
        item.querySelector(`#trueFalseCorrectAnswer_${oldIndex}`).id = `trueFalseCorrectAnswer_${index}`;

        // Update CLO select
        const cloSelect = item.querySelector(`#trueFalseClo_${oldIndex}`);
        if (cloSelect) cloSelect.id = `trueFalseClo_${index}`;
    });
}

// Update Short Answer question indices and IDs after removal/addition
function updateShortAnswerQuestionIndices() {
    const container = document.getElementById('shortAnswersQuestionsContainer');
    if (!container) return;

    const questions = container.querySelectorAll('.question-item');
    questions.forEach((item, index) => {
        const oldIndex = parseInt(item.getAttribute('data-question-index'));
        item.setAttribute('data-question-index', index);
        item.querySelector('h6').textContent = `Short Answer Question ${index + 1}`;
        item.querySelector('button[onclick*="removeQuestion"]').setAttribute('onclick', `removeQuestion('shortAnswer', ${index})`);
        
        // Update IDs of input fields
        item.querySelector(`#shortAnswersQuestionText_${oldIndex}`).id = `shortAnswersQuestionText_${index}`;
        item.querySelector(`#shortAnswersCorrectAnswer_${oldIndex}`).id = `shortAnswersCorrectAnswer_${index}`;

        // Update CLO select
        const cloSelect = item.querySelector(`#shortAnswersClo_${oldIndex}`);
        if (cloSelect) cloSelect.id = `shortAnswersClo_${index}`;
     });
 }

// Get type badge styling
function getTypeBadge(type) {
    const badges = {
        'MCQ': { class: 'bg-primary', text: 'MCQ' },
        'FILL_BLANKS': { class: 'bg-warning', text: 'Fill in Blanks' },
        'TRUE_FALSE': { class: 'bg-success', text: 'True/False' },
        'SHORT_ANSWER': { class: 'bg-info', text: 'Short Answer' }
    };
    return `<span class="badge ${badges[type]?.class || 'bg-secondary'} question-type-badge">${badges[type]?.text || type}</span>`;
}

// Get options HTML for questions
function getOptionsHtml(question) {
    let optionsHtml = '';
    if (question.question_type === 'MCQ') {
        const options = [
            { letter: 'A', text: question.option_a },
            { letter: 'B', text: question.option_b },
            { letter: 'C', text: question.option_c },
            { letter: 'D', text: question.option_d }
        ];
        optionsHtml = options.filter(option => option.text).map(option => `
            <div class="option ${question.correct_answer === option.letter ? 'text-success fw-bold' : ''}">
                <strong>${option.letter}:</strong> ${escapeHtml(option.text)}
            </div>
        `).join('');
    } else if (question.question_type === 'TRUE_FALSE') {
        const options = [
            { text: 'True', value: 'True' },
            { text: 'False', value: 'False' }
        ];
        optionsHtml = options.map(option => `
            <div class="option ${question.correct_answer === option.value ? 'text-success fw-bold' : ''}">
                ${escapeHtml(option.text)}
            </div>
        `).join('');
    }

    return optionsHtml ? `
        <div class="options-preview mt-2 mb-2">
            <p class="mb-1"><strong>Options:</strong></p>
            ${optionsHtml}
        </div>
    ` : '';
}

// Utility function to escape HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Custom alert/toast function for consistency
function showAlert(message, type = 'info') {
    const alertContainer = document.getElementById('alertContainer');
    if (!alertContainer) {
        console.warn('Alert container not found, using default toast.');
        showToast(message, type);
        return;
    }

    // Remove any existing alerts in the container first
    alertContainer.innerHTML = '';

    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type} alert-dismissible fade show`;
    alertDiv.setAttribute('role', 'alert');
    alertDiv.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    `;
    alertContainer.appendChild(alertDiv);

    // Auto-dismiss after 5 seconds if it's not a critical error
    if (type !== 'danger') {
        setTimeout(() => {
            bootstrap.Alert.getInstance(alertDiv)?.close();
        }, 5000);
    }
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

async function loadExamDropdownData() {
    try {
        const [classesRes, semestersRes, batchesRes, sectionsRes] = await Promise.all([
            fetch('/api/teacher/classes', { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } }),
            fetch('/api/teacher/semesters', { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } }),
            fetch('/api/teacher/batches', { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } }),
            fetch('/api/teacher/sections', { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } })
        ]);

        if (classesRes.ok) {
            const classes = await classesRes.json();
            populateDropdown('classId', classes.classes, 'id', 'class_name');
            populateDropdown('pubClass', classes.classes, 'id', 'class_name'); // For publish modal
        }
        if (semestersRes.ok) {
            const semesters = await semestersRes.json();
            populateDropdown('semesterId', semesters.semesters, 'id', 'semester_name');
            populateDropdown('pubSemester', semesters.semesters, 'id', 'semester_name'); // For publish modal
        }
        if (batchesRes.ok) {
            const batches = await batchesRes.json();
            populateDropdown('batchId', batches.batches, 'id', 'batch_name');
            populateDropdown('pubBatch', batches.batches, 'id', 'batch_name'); // For publish modal
        }
        if (sectionsRes.ok) {
            const sections = await sectionsRes.json();
            // populateDropdown('sectionId', sections.sections, 'id', 'section_name');
            // For sections in publish modal, create checkboxes
            const pubSectionsContainer = document.getElementById('pubSections');
            if (pubSectionsContainer) {
                pubSectionsContainer.innerHTML = sections.sections.map(section => `
                    <div class="form-check form-check-inline">
                        <input class="form-check-input" type="checkbox" id="pubSection_${section.id}" value="${section.id}">
                        <label class="form-check-label" for="pubSection_${section.id}">${section.section_name}</label>
                    </div>
                `).join('');
            }
        }
    } catch (error) {
        console.error('Load exam dropdown data error:', error);
    }
}

function populateDropdown(elementId, data, valueField, textField1, textField2 = '') {
    const select = document.getElementById(elementId);
    if (!select) return; // Add a null check for select element

    // Clear existing options except the first one (placeholder)
    while (select.options.length > 1) {
        select.remove(1);
    }
    data.forEach(item => {
        const option = document.createElement('option');
        option.value = item[valueField];
        option.textContent = textField2 ? `${item[textField1]} ${item[textField2]}` : item[textField1];
        select.appendChild(option);
    });
}

async function saveExam() {
    // Clear previous validation errors inside modal
    const modalBody = document.querySelector('#dynamicModal .modal-body');
    if (modalBody) {
        const existingErrorDiv = modalBody.querySelector('.validation-errors');
        if (existingErrorDiv) {
            existingErrorDiv.remove();
        }
    }

    // Get current user ID
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const createdByUserId = user.id;

    if (!createdByUserId) {
        showAlert('User information not found. Please login again.', 'danger');
        return;
    }

    // Collect exam details
    const examName = document.getElementById('examName')?.value.trim();
    const totalMarks = parseFloat(document.getElementById('totalMarks')?.value) || 0; // Total marks from all questions

    // Collect questions from all sections
    const questions = [];

    // MCQ questions
    const mcqContainer = document.getElementById('mcqQuestionsContainer');
    const mcqItems = mcqContainer ? mcqContainer.querySelectorAll('.question-item') : [];
    mcqItems.forEach((item, index) => {
        const questionText = document.getElementById(`mcqQuestionText_${index}`)?.value.trim() || '';
        const cloRaw = document.getElementById(`mcqClo_${index}`)?.value || '';
        const clo_number = cloRaw ? parseInt(cloRaw) : null;
        const optionA = document.getElementById(`mcqOptionA_${index}`)?.value.trim() || '';
        const optionB = document.getElementById(`mcqOptionB_${index}`)?.value.trim() || '';
        const optionC = document.getElementById(`mcqOptionC_${index}`)?.value.trim() || '';
        const optionD = document.getElementById(`mcqOptionD_${index}`)?.value.trim() || '';

        const correctAnswerRadio = document.querySelector(`input[name="mcqCorrectAnswer_${index}"]:checked`);
        const correctAnswer = correctAnswerRadio?.value || '';

        if (questionText && optionA && optionB && optionC && optionD && correctAnswer) {
            questions.push({
                question_text: questionText,
                question_type: 'MCQ',
                marks: parseFloat(document.getElementById('mcqMarks')?.value || 0) || 1,
                correct_answer: correctAnswer,
                option_a: optionA,
                option_b: optionB,
                option_c: optionC,
                option_d: optionD,
                clo_number
            });
        }
    });

    const fillBlanksContainer = document.getElementById('fillBlanksQuestionsContainer');
    const fillBlanksItems = fillBlanksContainer ? fillBlanksContainer.querySelectorAll('.question-item') : [];
    fillBlanksItems.forEach((item, index) => {
        const questionText = document.getElementById(`fillBlanksQuestionText_${index}`)?.value.trim() || '';
        const cloRaw = document.getElementById(`fillBlanksClo_${index}`)?.value || '';
        const clo_number = cloRaw ? parseInt(cloRaw) : null;
        const answersRaw = document.getElementById(`fillBlanksCorrectAnswer_${index}`)?.value.trim() || '';
        const possibleAnswers = answersRaw ? answersRaw.split(',').map(ans => ans.trim()).filter(ans => ans.length > 0) : [];

        if (questionText && possibleAnswers.length > 0) {
            questions.push({
                question_text: questionText,
                question_type: 'FILL_BLANKS',
                marks: parseFloat(document.getElementById('fillBlanksMarks')?.value || 0) || 1,
                correct_answer: possibleAnswers.join(','),
                clo_number
            });
        }
    });

    // True/False questions
    const trueFalseContainer = document.getElementById('trueFalseQuestionsContainer');
    const trueFalseItems = trueFalseContainer ? trueFalseContainer.querySelectorAll('.question-item') : [];
    trueFalseItems.forEach((item, index) => {
        const questionText = document.getElementById(`trueFalseQuestionText_${index}`)?.value.trim() || '';
        const cloRaw = document.getElementById(`trueFalseClo_${index}`)?.value || '';
        const clo_number = cloRaw ? parseInt(cloRaw) : null;
        const correctAnswerRaw = document.getElementById(`trueFalseCorrectAnswer_${index}`)?.value || '';

        if (questionText && (correctAnswerRaw === 'True' || correctAnswerRaw === 'False')) {
            questions.push({
                question_text: questionText,
                question_type: 'TRUE_FALSE',
                marks: parseFloat(document.getElementById('trueFalseMarks')?.value || 0) || 1,
                correct_answer: correctAnswerRaw,
                clo_number
            });
        }
    });

    // Short Answer questions
    const shortAnswerContainer = document.getElementById('shortAnswersQuestionsContainer');
    const shortAnswerItems = shortAnswerContainer ? shortAnswerContainer.querySelectorAll('.question-item') : [];
    shortAnswerItems.forEach((item, index) => {
        const questionText = document.getElementById(`shortAnswersQuestionText_${index}`)?.value.trim() || '';
        const cloRaw = document.getElementById(`shortAnswersClo_${index}`)?.value || '';
        const clo_number = cloRaw ? parseInt(cloRaw) : null;
        const sampleAnswer = document.getElementById(`shortAnswersCorrectAnswer_${index}`)?.value.trim() || '';

        if (questionText) {
            questions.push({
                question_text: questionText,
                question_type: 'SHORT_ANSWER',
                marks: parseFloat(document.getElementById('shortAnswersMarks')?.value || 0) || 1,
                correct_answer: sampleAnswer, // For short answer, this is the sample answer
                clo_number
            });
        }
    });

    // Validate that we have at least one question
    if (questions.length === 0) {
        showToast('Please add at least one question to the exam.', 'danger');
        return;
    }

    const examData = {
        examName,
        totalMarks,
        sections: [
            {
                section_name: 'Manual Questions',
                questions: questions
            }
        ],
        isPublished: false // Exams are created as drafts
    };

    try {
        let token = sessionStorage.getItem('token');
        if (!token) {
            token = localStorage.getItem('token');
        }

        const response = await fetch('/api/teacher/exams', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(examData)
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create exam');
        }

        const result = await response.json();
        showAlert('Exam created successfully as draft!', 'success');

        // Close modal and refresh exams list
        const modal = bootstrap.Modal.getInstance(document.getElementById('dynamicModal'));
        if (modal) modal.hide();

        loadExams(); // Refresh the list of exams on the teacher dashboard

    } catch (error) {
        console.error('Error creating teacher exam:', error);
        showAlert(error.message || 'Failed to create teacher exam', 'danger');
    }
}


async function loadExams() {
    try {
         const response = await fetch('/api/teacher/exams', {
             headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
         });

         if (response.ok) {
            const data = await response.json();
            console.log('Teacher Exams API response:', data); // Debug log
            displayExams(data.exams);
         } else {
            showAlert('Failed to load exams', 'danger');
         }
     } catch (error) {
        console.error('Load exams error:', error);
        showAlert('Error loading exams', 'danger');
    }
}

function displayExams(exams) {
    const draftTableBody = document.getElementById('draftTable');
    const publishedTableBody = document.getElementById('publishedTable');
    const archivedTableBody = document.getElementById('archivedTable');

    if (!draftTableBody || !publishedTableBody || !archivedTableBody) {
        console.error('One or more exam table bodies not found');
        return;
    }

    // Clear existing rows
    draftTableBody.innerHTML = '';
    publishedTableBody.innerHTML = '';
    archivedTableBody.innerHTML = '';

    if (!exams || !Array.isArray(exams)) {
        console.warn('Invalid exams data:', exams);
        return;
    }

    const now = new Date();

    exams.forEach(exam => {
        try {
            if (!exam || typeof exam !== 'object') {
                console.warn('Invalid exam object:', exam);
                return;
            }

            const isPublished = exam.is_published;
            const startTime = exam.start_time ? new Date(exam.start_time) : null;
            const endTime = exam.end_time ? new Date(exam.end_time) : null;
            const statusBadge = getExamStatusBadge(exam);

            let targetTableBody;
            if (!isPublished) {
                targetTableBody = draftTableBody;
            } else if (endTime && now > endTime) {
                targetTableBody = archivedTableBody;
            } else {
                targetTableBody = publishedTableBody;
            }
            
            if (!targetTableBody) return; // Should not happen with the checks above

            const formattedStartTime = startTime ? startTime.toLocaleString() : 'N/A';

            let actionsHtml = '';
            if (!isPublished) {
                actionsHtml = `
                    <button class="btn btn-sm btn-outline-primary me-1" onclick="editExam(${exam.id || ''})" title="Edit Exam">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-success me-1" onclick="confirmPublishExam(${exam.id || ''}, '${escapeHtml(exam.exam_name || '')}')" title="Publish Exam">
                        <i class="fas fa-paper-plane"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteExam(${exam.id || ''}, '${escapeHtml(exam.exam_name || '')}')" title="Delete Exam">
                        <i class="fas fa-trash"></i>
                    </button>
                `;
            } else { // Published or Archived
                actionsHtml = `
                    <button class="btn btn-sm btn-outline-info me-1" onclick="viewExamDetails(${exam.id || ''})" title="View Details">
                        <i class="fas fa-info-circle"></i>
                    </button>
                    ${targetTableBody === publishedTableBody ? `
                        <button class="btn btn-sm btn-outline-secondary" onclick="unpublishExam(${exam.id || ''}, '${escapeHtml(exam.exam_name || '')}')" title="Unpublish Exam">
                            <i class="fas fa-eye-slash"></i>
                        </button>` : ''}
                    ${targetTableBody === archivedTableBody ? `
                         <button class="btn btn-sm btn-outline-danger" onclick="deleteExam(${exam.id || ''}, '${escapeHtml(exam.exam_name || '')}')" title="Delete Exam">
                             <i class="fas fa-trash"></i>
                         </button>` : ''}
                `;
            }
            

            const row = `
                <tr>
                    <td>${escapeHtml(exam.exam_name || 'N/A')}</td>
                    ${isPublished ? `
                        <td>${exam.sections?.length || 0}</td>
                        <td>${exam.semester_name || 'N/A'}</td>
                        <td>${exam.batch_name || 'N/A'}</td>
                        <td>${exam.term || 'N/A'}</td>
                        <td>${exam.academic_year || 'N/A'}</td>
                    ` : ''}
                    <td>${exam.total_marks || 0}</td>
                    <td>${statusBadge}</td>
                    <td>${formattedStartTime}</td>
                    <td>
                        ${actionsHtml}
                    </td>
                </tr>
            `;
            targetTableBody.insertAdjacentHTML('beforeend', row);
        } catch (error) {
            console.error('Error displaying exam:', exam, error);
        }
    });
}

function getExamStatusBadge(exam) {
    const now = new Date();
    const start = exam.start_time ? new Date(exam.start_time) : null;
    const end = exam.end_time ? new Date(exam.end_time) : null;

    if (!exam.is_published) {
        return `<span class="badge bg-secondary">Draft</span>`;
    }
    if (end && now > end) {
        return `<span class="badge bg-success">Completed</span>`;
    }
    if (start && now < start) {
        return `<span class="badge bg-warning">Upcoming</span>`;
    }
    return `<span class="badge bg-info">Active</span>`;
}

function editExam(examId) {
    showToast(`Edit exam functionality for ID: ${examId} is not yet implemented.`, 'info');
}

function viewExamDetails(examId) {
    showToast(`View exam details for ID: ${examId} is not yet implemented.`, 'info');
}

async function confirmPublishExam(examId, examName) {
    currentExamIdToPublish = examId;
    document.querySelector('#publishModal .modal-title').textContent = `Publish Exam: ${examName}`;
    
    // Reset form fields
    const publishForm = document.getElementById('publishForm');
    if(publishForm) publishForm.reset();

    // Dynamically set years
    const yearSelect = document.getElementById('year');
    if (yearSelect) {
        yearSelect.innerHTML = ''; // Clear previous options
        const currentYear = new Date().getFullYear();
        for (let i = currentYear - 2; i <= currentYear + 5; i++) {
            const option = document.createElement('option');
            option.value = i;
            option.textContent = i;
            if (i === currentYear) {
                option.selected = true;
            }
            yearSelect.appendChild(option);
        }
    }

    // Populate dropdowns for class, semester, batch, sections
    await loadExamDropdownData(); 

    const publishModal = new bootstrap.Modal(document.getElementById('publishModal'));
    publishModal.show();

    // Event listener for Start Time change to calculate End Time
    document.getElementById('pubStartTime').addEventListener('change', calculateEndTime);
    document.getElementById('pubDuration').addEventListener('change', calculateEndTime);

    document.getElementById('publishConfirmBtn').onclick = () => publishExam(examId);
}

let currentExamIdToPublish = null; // To store the exam ID when publishing

function calculateEndTime() {
    const startTimeInput = document.getElementById('pubStartTime');
    const durationInput = document.getElementById('pubDuration');
    const endTimeInput = document.getElementById('pubEndTime');

    if (startTimeInput && durationInput && endTimeInput) {
        const startTime = new Date(startTimeInput.value);
        const duration = parseInt(durationInput.value);

        if (!isNaN(startTime.getTime()) && !isNaN(duration) && duration > 0) {
            const endTime = new Date(startTime.getTime() + duration * 60 * 1000);
            endTimeInput.value = endTime.toISOString().slice(0, 16);
        } else {
            endTimeInput.value = '';
        }
    }
}

async function publishExam(examId) {
    const term = document.getElementById('term')?.value;
    const year = parseInt(document.getElementById('year')?.value);
    const startTime = document.getElementById('pubStartTime')?.value;
    const durationMinutes = parseInt(document.getElementById('pubDuration')?.value);
    const passingMarks = parseInt(document.getElementById('pubPassingMarks')?.value);
    const classId = document.getElementById('pubClass')?.value;
    const semesterId = document.getElementById('pubSemester')?.value;
    const batchId = document.getElementById('pubBatch')?.value;
    
    // Get selected sections
    const selectedSections = Array.from(document.querySelectorAll('#pubSections input[type="checkbox"]:checked'))
                               .map(checkbox => parseInt(checkbox.value));

    // Basic validation
    if (!term || !year || !startTime || !durationMinutes || isNaN(passingMarks) || passingMarks < 0 || !classId || !semesterId || !batchId) {
        showAlert('Please fill all required fields for publishing, and ensure passing marks are non-negative.', 'danger');
        return;
    }

    try {
        const token = localStorage.getItem('token');
        if (!token) {
            showAlert('Authentication token missing. Please login again.', 'danger');
            return;
        }

        const publishData = {
            term,
            academic_year: year,
            start_time: startTime,
            duration_minutes: durationMinutes,
            passing_marks: passingMarks,
            class_id: parseInt(classId),
            semester_id: parseInt(semesterId),
            batch_id: parseInt(batchId),
            section_ids: selectedSections // Array of selected section IDs
        };

        const response = await fetch(`/api/teacher/exams/${examId}/publish`, {
            method: 'POST', // Or PUT, depending on API design
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(publishData)
        });

        if (response.ok) {
            showAlert('Exam published successfully!', 'success');
            const publishModal = bootstrap.Modal.getInstance(document.getElementById('publishModal'));
            if (publishModal) publishModal.hide();
            loadExams(); // Refresh exam list
        } else {
            const errorData = await response.json();
            showAlert(errorData.error || 'Failed to publish exam', 'danger');
        }

    } catch (error) {
        console.error('Error publishing exam:', error);
        showAlert('Error publishing exam', 'danger');
    }
}


async function unpublishExam(examId, examName) {
    if (!confirm(`Are you sure you want to unpublish "${examName}"? This will make it unavailable to students.`)) {
        return;
    }

    try {
        const token = localStorage.getItem('token');
        if (!token) {
            showAlert('Authentication token missing. Please login again.', 'danger');
            return;
        }

        const response = await fetch(`/api/teacher/exams/${examId}/unpublish`, {
            method: 'POST', // Or PUT, depending on API design
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) {
            showAlert('Exam unpublished successfully.', 'success');
            loadExams(); // Refresh exam list
        } else {
            const errorData = await response.json();
            showAlert(errorData.error || 'Failed to unpublish exam', 'danger');
        }

    } catch (error) {
        console.error('Error unpublishing exam:', error);
        showAlert('Error unpublishing exam', 'danger');
    }
}


async function deleteExam(id, name) {
    if (!confirm(`Are you sure you want to delete "${name}"?`)) {
        return;
    }

    try {
        const response = await fetch(`/api/teacher/exams/${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        if (response.ok) {
            showAlert('Exam deleted successfully', 'success');
            loadExams();
        } else {
            // Try to extract a friendly message from backend
            let errMsg = 'Failed to delete exam';
            try {
                const error = await response.json();
                if (error && error.error) {
                    // If backend sent our protected-deletion message, show a user-friendly variant
                    if (error.error.includes('students have already participated') || error.error.includes('in progress') || error.error.includes('results exist')) {
                        errMsg = 'This exam cannot be deleted because students have already participated or results exist.';
                    } else {
                        errMsg = error.error;
                    }
                }
            } catch (e) {
                // ignore JSON parse errors and use fallback
            }

            showAlert(errMsg, 'danger');
        }
    } catch (error) {
        console.error('Delete exam error:', error);
        showAlert('Error deleting exam', 'danger');
    }
}

// END: Teacher Exam Creation System (Frontend)
