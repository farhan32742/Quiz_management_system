// Exam functionality

let examData = null;
let currentQuestionIndex = 0;
let answers = {};
let timerInterval = null;
let endTime = null;
let participationId = null;

// Initialize exam
async function initializeExam() {
    try {
        if (!requireRole(['Student'])) return;
        
        // Get exam ID and participation ID from URL
        const urlParams = new URLSearchParams(window.location.search);
        const examId = urlParams.get('id');
        participationId = urlParams.get('participation');
        
        if (!examId || !participationId) {
            showToast('Invalid exam link', 'danger');
            window.location.href = 'student-dashboard.html';
            return;
        }
        
        // Load exam data
        examData = await apiRequest(`/exams/${examId}`);
        document.getElementById('examName').textContent = examData.exam_name;
        
        // Calculate end time
        const participation = await apiRequest(`/exams/participation/${participationId}`);
        const startTime = new Date(participation.start_time);
        endTime = new Date(startTime.getTime() + (examData.duration_minutes * 60000));
        
        // Start timer
        startTimer();

        // Load existing answers
        await loadExistingAnswers();

        // Load questions
        loadQuestions();

        // Update navigation
        updateQuestionNavigation();
        
    } catch (error) {
        console.error('Error initializing exam:', error);
        showToast('Error loading exam', 'danger');
        window.location.href = 'student-dashboard.html';
    }
}

function startTimer() {
    function updateTimer() {
        const now = new Date();
        const timeLeft = endTime - now;
        
        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            autoSubmitExam();
            return;
        }
        
        const hours = Math.floor(timeLeft / (1000 * 60 * 60));
        const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((timeLeft % (1000 * 60)) / 1000);
        
        document.getElementById('timeRemaining').textContent = 
            `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        
        // Change color when less than 5 minutes remain
        if (timeLeft < 5 * 60 * 1000) {
            document.getElementById('timer').style.color = '#e74a3b';
        }
    }
    
    updateTimer();
    timerInterval = setInterval(updateTimer, 1000);
}

function loadQuestions() {
    const examContent = document.getElementById('examContent');
    const questionNav = document.getElementById('questionNav');
    
    examContent.innerHTML = '';
    questionNav.innerHTML = '';
    
    examData.questions.forEach((question, index) => {
        // Create question navigation button
        const navButton = document.createElement('button');
        navButton.className = 'btn btn-sm btn-secondary';
        navButton.style.width = '40px';
        navButton.style.height = '40px';
        navButton.textContent = index + 1;
        navButton.onclick = () => showQuestion(index);
        questionNav.appendChild(navButton);
        
        // Create question content
        const questionDiv = document.createElement('div');
        questionDiv.className = 'question-card';
        questionDiv.id = `question-${index}`;
        questionDiv.style.display = index === 0 ? 'block' : 'none';
        
        let optionsHtml = '';
        const type = question.question_type.toLowerCase();
        if (type.includes('mcq') && question.options && question.options.length > 0) {
            optionsHtml = `
                <div class="options mt-3">
                    ${question.options.map((option, optIndex) => `
                        <label class="option-label" onclick="selectOption(${index}, '${option.letter}')">
                            <input type="radio" name="question-${index}" value="${option.letter}">
                            ${option.letter}. ${option.text.replace(/`/g, '&#96;')}
                        </label>
                    `).join('')}
                </div>
            `;
        } else if (type.includes('true') && type.includes('false')) {
            optionsHtml = `
                <div class="options mt-3">
                    <label class="option-label" onclick="selectOption(${index}, 'True')">
                        <input type="radio" name="question-${index}" value="True">
                        True
                    </label>
                    <label class="option-label ms-3" onclick="selectOption(${index}, 'False')">
                        <input type="radio" name="question-${index}" value="False">
                        False
                    </label>
                </div>
            `;
        } else if (type.includes('fill') || (type.includes('mcq') && (!question.options || question.options.length === 0))) {
            optionsHtml = `
                <div class="mt-3">
                    <input type="text" class="form-control"
                           oninput="updateAnswer(${index}, this.value)"
                           placeholder="Type your answer here..."
                           value="">
                </div>
            `;
        } else {
            // SHORT_ANSWER
            optionsHtml = `
                <div class="mt-3">
                    <textarea class="form-control" rows="4"
                              oninput="updateAnswer(${index}, this.value)"
                              placeholder="Type your answer here..."></textarea>
                </div>
            `;
        }

        const cloBadge = (question.clo_number && Number.isFinite(Number(question.clo_number)))
            ? `<span class="badge bg-secondary ms-2">CLO ${question.clo_number}</span>`
            : '';

        questionDiv.innerHTML = `
            <h5>Question ${index + 1} (${question.marks} marks) ${cloBadge}</h5>
            <p class="mb-3"></p>
            ${optionsHtml}
        `;

        questionDiv.querySelector('p').textContent = question.question_text;

        // Set values
        if (type.includes('mcq') && question.options && question.options.length > 0) {
            question.options.forEach((option) => {
                if (answers[index] === option.letter) {
                    questionDiv.querySelector(`input[value="${option.letter}"]`).checked = true;
                }
            });
        } else if (type.includes('true') && type.includes('false')) {
            if (answers[index] === 'True') {
                questionDiv.querySelector(`input[value="True"]`).checked = true;
            }
            if (answers[index] === 'False') {
                questionDiv.querySelector(`input[value="False"]`).checked = true;
            }
        } else if (type.includes('fill') || (type.includes('mcq') && (!question.options || question.options.length === 0))) {
            questionDiv.querySelector('input').value = answers[index] || '';
        } else {
            questionDiv.querySelector('textarea').value = answers[index] || '';
        }

        examContent.appendChild(questionDiv);
    });
    
    // Update navigation buttons
    updateNavigationButtons();
}

async function loadExistingAnswers() {
    try {
        const existingAnswers = await apiRequest(`/exams/student-answers?participation=${participationId}`);

        // Convert from array format [{question_id, answer_text}] to object format {question_id: answer_text}
        if (Array.isArray(existingAnswers)) {
            existingAnswers.forEach(answer => {
                const questionIndex = examData.questions.findIndex(q => q.id == answer.question_id);
                if (questionIndex !== -1) {
                    answers[questionIndex] = answer.answer_text;
                }
            });
        } else {
            Object.keys(existingAnswers).forEach(questionId => {
                const questionIndex = examData.questions.findIndex(q => q.id == questionId);
                if (questionIndex !== -1) {
                    answers[questionIndex] = existingAnswers[questionId];
                }
            });
        }
    } catch (error) {
        console.error('Error loading existing answers:', error);
    }
}

function showQuestion(index) {
    if (index < 0 || index >= examData.questions.length) return;
    
    // Hide current question
    document.querySelectorAll('.question-card').forEach(card => {
        card.style.display = 'none';
    });
    
    // Show selected question
    document.getElementById(`question-${index}`).style.display = 'block';
    
    // Update current question index
    currentQuestionIndex = index;
    
    // Update navigation
    updateQuestionNavigation();
    updateNavigationButtons();
}

function navigateQuestion(direction) {
    const newIndex = currentQuestionIndex + direction;
    if (newIndex >= 0 && newIndex < examData.questions.length) {
        showQuestion(newIndex);
    }
}

function updateNavigationButtons() {
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    
    prevBtn.disabled = currentQuestionIndex === 0;
    nextBtn.disabled = currentQuestionIndex === examData.questions.length - 1;
    
    if (currentQuestionIndex === examData.questions.length - 1) {
        nextBtn.innerHTML = 'Review <i class="fas fa-check ms-1"></i>';
    } else {
        nextBtn.innerHTML = 'Next <i class="fas fa-arrow-right ms-1"></i>';
    }
}

function updateQuestionNavigation() {
    const navButtons = document.querySelectorAll('#questionNav button');
    navButtons.forEach((button, index) => {
        button.className = 'btn btn-sm';
        
        if (index === currentQuestionIndex) {
            button.className += ' btn-primary';
        } else if (answers[index]) {
            button.className += ' btn-success';
        } else {
            button.className += ' btn-secondary';
        }
        
        button.style.width = '40px';
        button.style.height = '40px';
    });
}

function selectOption(questionIndex, optionLetter) {
    answers[questionIndex] = optionLetter;
    updateAnswer(questionIndex, optionLetter);
    updateQuestionNavigation();
}

async function updateAnswer(questionIndex, answer) {
    answers[questionIndex] = answer;
    
    try {
        await apiRequest('/exams/submit-answer', {
            method: 'POST',
            body: JSON.stringify({
                questionId: examData.questions[questionIndex].id,
                answer: answer,
                participationId: participationId
            })
        });
        
        updateQuestionNavigation();
    } catch (error) {
        console.error('Error saving answer:', error);
        showToast('Error saving answer', 'danger');
    }
}

function submitExam() {
    const answeredCount = Object.keys(answers).length;
    const totalQuestions = examData.questions.length;
    
    document.getElementById('answeredCount').textContent = answeredCount;
    document.getElementById('totalQuestions').textContent = totalQuestions;
    
    const modal = new bootstrap.Modal(document.getElementById('submitModal'));
    modal.show();
}

async function confirmSubmit() {
    try {
        const modal = bootstrap.Modal.getInstance(document.getElementById('submitModal'));
        modal.hide();

        showToast('Submitting exam...', 'info');

        const response = await apiRequest(`/exams/${examData.id}/submit`, {
            method: 'POST',
            body: JSON.stringify({
                participationId: participationId
            })
        });

        clearInterval(timerInterval);
        showToast(response.message, 'success');

        setTimeout(() => {
            window.location.href = 'student-dashboard.html';
        }, 2000);

    } catch (error) {
        console.error('Error submitting exam:', error);
        showToast('Error submitting exam', 'danger');
    }
}

async function autoSubmitExam() {
    try {
        showToast('Time\'s up! Auto-submitting exam...', 'warning');

        const response = await apiRequest(`/exams/${examData.id}/submit`, {
            method: 'POST',
            body: JSON.stringify({
                participationId: participationId
            })
        });

        showToast(response.message, 'success');

        setTimeout(() => {
            window.location.href = 'student-dashboard.html';
        }, 2000);

    } catch (error) {
        console.error('Error auto-submitting exam:', error);
        showToast('Error auto-submitting exam', 'danger');
    }
}

// Prevent user from leaving the page
window.addEventListener('beforeunload', function (e) {
    if (timerInterval) {
        e.preventDefault();
        e.returnValue = '';
        return '';
    }
});

// Initialize exam
document.addEventListener('DOMContentLoaded', function() {
    initializeExam();
    
    // Expose functions to global scope
    window.selectOption = selectOption;
    window.updateAnswer = updateAnswer;
    window.navigateQuestion = navigateQuestion;
    window.submitExam = submitExam;
    window.confirmSubmit = confirmSubmit;
});
