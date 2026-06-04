
let currentUser = null;
let upcomingExamsData = [];
let cachedProfile = null;
let currentSection = 'dashboard';
let refreshInterval = null;

// Navigation functions (enhanced with auto-refresh handling)

// Load dashboard data
async function loadDashboard() {
    try {
        // Load user info
        currentUser = getUser();
        document.getElementById('userNameDisplay').textContent = `${currentUser.firstName} ${currentUser.lastName}`;
        
        // Load stats
        await loadStats();
        
        // Load upcoming exams
        await loadUpcomingExams();

        // Load my exams
        await loadMyExams();

        // Load recent results
        await loadRecentResults();
        
        // Start auto-refresh for dashboard
        startAutoRefresh();
        
    } catch (error) {
        console.error('Error loading dashboard:', error);
        showToast('Error loading dashboard data', 'danger');
    }
}

async function loadStats() {
    try {
        console.log('Loading stats...');

        // Clear cached profile to ensure fresh data after login
        cachedProfile = null;
        
        // Get user profile to filter exams by Class/Semester/Batch/Section
        if (!cachedProfile) {
            cachedProfile = await apiRequest('/users/me');
        }
        const profile = cachedProfile;
        console.log('User profile:', profile);
        const { class_id: classId, semester_id: semesterId, batch_id: batchId, section_id: sectionId } = profile.studentInfo || {};

        // Get assigned exams
        console.log('Fetching assigned exams...');
        let exams = [];
        try {
            exams = await apiRequest('/exams/assigned/me');
            console.log('Assigned exams:', exams);
            if (!Array.isArray(exams)) {
                console.warn('Assigned exams is not an array:', exams);
                exams = [];
            }
        } catch (examError) {
            console.error('Error fetching assigned exams:', examError);
            exams = [];
        }

        // Exams are already filtered by backend based on assignment logic
        const upcomingExams = exams.filter(exam => new Date(exam.end_time) > new Date());

        // Get results
        console.log('Fetching exam results...');
        let results = [];
        try {
            results = await apiRequest('/exams/results/me');
            console.log('Exam results:', results);
            if (!Array.isArray(results)) {
                console.warn('Exam results is not an array:', results);
                results = [];
            }
        } catch (resultError) {
            console.error('Error fetching exam results:', resultError);
            results = [];
        }

        // All results represent attempted/completed exams
        const completedExams = results;

        // Calculate average score only from graded results (where percentage is available and not pending)
        const gradedResults = results.filter(result =>
            result.percentage !== null &&
            result.percentage !== undefined &&
            !(result.status && result.status.toLowerCase().includes('pending'))
        );
        const totalPercentage = gradedResults.reduce((sum, result) => sum + result.percentage, 0);
        const averageScore = gradedResults.length > 0 ? (totalPercentage / gradedResults.length).toFixed(1) : 0;

        // Update stats
        const upcomingExamsCountElem = document.getElementById('upcomingExamsCount');
        const completedExamsCountElem = document.getElementById('completedExamsCount');
        const averageScoreElem = document.getElementById('averageScore');

        updateCounter('upcomingExamsCount', upcomingExams.length);
        updateCounter('completedExamsCount', completedExams.length);
        updateCounter('averageScore', `${averageScore}%`);

        // Remove loading animation classes
        upcomingExamsCountElem.classList.remove('stats-loading');
        completedExamsCountElem.classList.remove('stats-loading');
        averageScoreElem.classList.remove('stats-loading');

        console.log('Stats loaded successfully');

    } catch (error) {
        console.error('Error loading stats:', error);
        console.error('Error details:', error.message);

        // Show error in UI
        const upcomingExamsCountElem = document.getElementById('upcomingExamsCount');
        const completedExamsCountElem = document.getElementById('completedExamsCount');
        const averageScoreElem = document.getElementById('averageScore');

        if (upcomingExamsCountElem) {
            upcomingExamsCountElem.textContent = 'Error';
            upcomingExamsCountElem.classList.remove('stats-loading');
        }
        if (completedExamsCountElem) {
            completedExamsCountElem.textContent = 'Error';
            completedExamsCountElem.classList.remove('stats-loading');
        }
        if (averageScoreElem) {
            averageScoreElem.textContent = 'Error';
            averageScoreElem.classList.remove('stats-loading');
        }

        // Show user-friendly error message
        showToast('Failed to load dashboard statistics. Please check your connection and try again.', 'danger');
    }
}

async function loadUpcomingExams() {
    try {
        // Get user profile to filter exams by Class/Semester/Batch/Section
        if (!cachedProfile) {
            cachedProfile = await apiRequest('/users/me');
        }
        const profile = cachedProfile;
        const { class_id: classId, semester_id: semesterId, batch_id: batchId, section_id: sectionId } = profile.studentInfo || {};

        let exams = [];
        try {
            exams = await apiRequest('/exams/assigned/me');
            console.log('Upcoming exams:', exams);
            if (!Array.isArray(exams)) {
                console.warn('Upcoming exams is not an array:', exams);
                exams = [];
            }
        } catch (examError) {
            console.error('Error fetching assigned exams:', examError);
            exams = [];
        }



        // Exams are already filtered by backend based on assignment logic
        const upcomingExams = exams.filter(exam => new Date(exam.end_time) > new Date());
        upcomingExamsData = upcomingExams;

        const examsList = document.getElementById('upcomingExamsList');
        examsList.innerHTML = '';

        if (upcomingExams.length === 0) {
            examsList.innerHTML = '<div class="text-center text-muted py-3">No upcoming exams</div>';
            return;
        }

        upcomingExams.forEach(exam => {
            const startTimeDate = new Date(exam.start_time);
            const endTimeDate = new Date(exam.end_time);
            const now = new Date();
            const startTime = startTimeDate.toLocaleString();
            const endTime = endTimeDate.toLocaleString();

            const isBeforeStart = now < startTimeDate;
            const hasParticipated = exam.participation_status === 'COMPLETED' || exam.participation_status === 'PENDING_GRADING';

            let statusText, statusClass;
            if (hasParticipated) {
                statusText = 'Submitted';
                statusClass = 'bg-warning';
            } else {
                statusText = isBeforeStart ? 'Upcoming' : 'In Progress';
                statusClass = isBeforeStart ? 'bg-info' : 'bg-success';
            }

            const examItem = document.createElement('div');
            examItem.className = 'list-group-item';
            examItem.innerHTML = `
                <div class="d-flex justify-content-between align-items-center">
                    <div>
                        <h6 class="mb-1">${exam.exam_name}</h6>
                        <small class="text-muted">Duration: ${exam.duration_minutes} minutes</small>
                        <br>
                        <small class="text-muted">Time: ${startTime} - ${endTime}</small>
                        <br>
                        <small class="text-muted" id="countdown-${exam.id}">${isBeforeStart ? 'Starts in: calculating...' : 'Ends in: calculating...'}</small>
                    </div>
                    <div>
                        <span id="status-badge-${exam.id}" class="badge ${statusClass}">${statusText}</span>
                    </div>
                </div>
                <button id="start-btn-${exam.id}" class="btn btn-primary btn-sm mt-2" ${hasParticipated || isBeforeStart ? 'disabled' : ''} ${hasParticipated ? 'style="cursor: not-allowed;"' : (isBeforeStart ? 'style="filter: blur(0.4px); opacity: 0.6; cursor: not-allowed;"' : '')} onclick="${hasParticipated ? '' : (isBeforeStart ? '' : `startExam(${exam.id})`)}">${hasParticipated ? 'EXAM SUBMITTED' : 'Start Exam'}</button>
            `;
            examsList.appendChild(examItem);
        });

        // Start countdown updates
        updateCountdowns();
        if (countdownTimer) clearInterval(countdownTimer);
        countdownTimer = setInterval(updateCountdowns, 1000);

    } catch (error) {
        console.error('Error loading upcoming exams:', error);
    }
}

async function loadMyExams() {
    try {
        // Get user profile to filter exams by Class/Semester/Batch/Section
        if (!cachedProfile) {
            cachedProfile = await apiRequest('/users/me');
        }
        const profile = cachedProfile;
        const { class_id: classId, semester_id: semesterId, batch_id: batchId, section_id: sectionId } = profile.studentInfo || {};

        let exams = [];
        try {
            exams = await apiRequest('/exams/assigned/me');
            console.log('My exams:', exams);
            if (!Array.isArray(exams)) {
                console.warn('My exams is not an array:', exams);
                exams = [];
            }
        } catch (examError) {
            console.error('Error fetching assigned exams:', examError);
            exams = [];
        }

        // Exams are already filtered by backend based on assignment logic

        const examsList = document.getElementById('myExamsList');
        examsList.innerHTML = '';

        if (exams.length === 0) {
            examsList.innerHTML = '<div class="text-center text-muted py-3">No exams assigned</div>';
            return;
        }

        exams.forEach(exam => {
            const startTime = new Date(exam.start_time).toLocaleString();
            const endTime = new Date(exam.end_time).toLocaleString();
            const now = new Date();
            const startDt = new Date(exam.start_time);
            const endDt = new Date(exam.end_time);
            const isCompleted = now > endDt;
            const isAvailable = now >= startDt && now <= endDt;
            const isUpcoming = !isAvailable && !isCompleted;

            let statusBadge = '';
            let actionButton = '';

            if (isCompleted) {
                statusBadge = '<span class="badge bg-secondary">Completed</span>';
                actionButton = '';
            } else if (isAvailable) {
                statusBadge = '<span class="badge bg-success">Available</span>';
                actionButton = `<button class="btn btn-primary btn-sm" onclick="startExam(${exam.id})">Start Exam</button>`;
            } else if (isUpcoming) {
                statusBadge = '<span class="badge bg-info">Upcoming</span>';
            } else {
                statusBadge = '<span class="badge bg-secondary">Completed</span>';
            }

            const examItem = document.createElement('div');
            examItem.className = 'list-group-item';
            examItem.innerHTML = `
                <div class="d-flex justify-content-between align-items-center">
                    <div>
                        <h6 class="mb-1">${exam.exam_name}</h6>
                        <small class="text-muted">Duration: ${exam.duration_minutes} minutes</small>
                        <br>
                        <small class="text-muted">Time: ${startTime} - ${endTime}</small>
                    </div>
                    <div class="text-end">
                        ${statusBadge}
                        <div class="mt-2">${actionButton}</div>
                    </div>
                </div>
            `;
            examsList.appendChild(examItem);
        });

    } catch (error) {
        console.error('Error loading my exams:', error);
    }
}

async function loadRecentResults() {
    try {
        // Get user profile to filter results by Class/Semester/Batch/Section
        if (!cachedProfile) {
            cachedProfile = await apiRequest('/users/me');
        }
        const profile = cachedProfile;
        const { class_id: classId, semester_id: semesterId, batch_id: batchId, section_id: sectionId } = profile.studentInfo || {};

        let results = [];
        try {
            results = await apiRequest('/exams/results/me');
            console.log('Recent results:', results);
            if (!Array.isArray(results)) {
                console.warn('Recent results is not an array:', results);
                results = [];
            }
        } catch (resultError) {
            console.error('Error fetching exam results:', resultError);
            results = [];
        }

        // Results are already filtered by backend based on assignment logic
        const recentResults = results.slice(0, 5); // Show only 5 most recent

        const resultsList = document.getElementById('recentResultsList');
        resultsList.innerHTML = '';

        if (recentResults.length === 0) {
            resultsList.innerHTML = '<div class="text-center text-muted py-3">No results available</div>';
            return;
        }

        recentResults.forEach(result => {
            const resultItem = document.createElement('div');
            resultItem.className = 'list-group-item';
            let scoreText = '';
            let statusText = '';

            if (result.status && result.status.toLowerCase().includes('pending') || result.is_passed === null) {
                scoreText = 'Score: Pending Grading';
                statusText = 'Status: <span class="badge bg-warning text-dark">Pending Result</span>';
            } else {
                scoreText = `Score: ${result.total_marks_obtained}/${result.total_marks}`;
                statusText = `Status: <span class="badge ${result.is_passed ? 'bg-success' : 'bg-danger'}">${result.is_passed ? 'Passed' : 'Failed'} (${result.percentage}%)</span>`;
            }

            resultItem.innerHTML = `
                <div class="d-flex justify-content-between align-items-center">
                    <div>
                        <h6 class="mb-1">${result.exam_name}</h6>
                        <small class="text-muted">${scoreText}</small>
                        <br>
                        <small class="text-muted">${statusText}</small>
                    </div>
                </div>
            `;
            resultsList.appendChild(resultItem);
        });

    } catch (error) {
        console.error('Error loading recent results:', error);
    }
}

async function loadAvailableExams() {
    try {
        let exams = [];
        try {
            exams = await apiRequest('/exams/assigned/me');
            console.log('Available exams:', exams);
            if (!Array.isArray(exams)) {
                console.warn('Available exams is not an array:', exams);
                exams = [];
            }
        } catch (examError) {
            console.error('Error fetching assigned exams:', examError);
            exams = [];
        }

        const availableExams = exams.filter(exam => {
            const now = new Date();
            const startTime = new Date(exam.start_time);
            const endTime = new Date(exam.end_time);
            return now >= startTime && now <= endTime;
        });

        const examsList = document.getElementById('availableExamsList');
        examsList.innerHTML = '';

        if (availableExams.length === 0) {
            examsList.innerHTML = '<div class="col-12 text-center text-muted py-5"><h4>No exams available at the moment</h4></div>';
            return;
        }

        availableExams.forEach(exam => {
            const examCard = document.createElement('div');
            examCard.className = 'col-md-6 col-lg-4 mb-4';
            examCard.innerHTML = `
                <div class="card exam-card h-100">
                    <div class="card-body">
                        <h5 class="card-title">${exam.exam_name}</h5>
                        <p class="card-text text-muted">${exam.description || 'No description'}</p>
                        <div class="mb-2">
                            <small class="text-muted">Duration: ${exam.duration_minutes} minutes</small>
                        </div>
                        <div class="mb-2">
                            <small class="text-muted">Total Marks: ${exam.total_marks}</small>
                        </div>
                        <div class="mb-3">
                            <small class="text-muted">Passing Marks: ${exam.passing_marks}</small>
                        </div>
                        <button class="btn btn-primary w-100" onclick="startExam(${exam.id})">
                            Start Exam
                        </button>
                    </div>
                </div>
            `;
            examsList.appendChild(examCard);
        });

    } catch (error) {
        console.error('Error loading available exams:', error);
    }
}

async function startExam(examId) {
    try {
        const response = await apiRequest(`/exams/${examId}/start`, {
            method: 'POST'
        });
        
        if (response.resumed) {
            showToast('Resuming previous attempt', 'info');
        } else {
            showToast('Exam started successfully', 'success');
        }
        
        // Redirect to exam page with participation ID
        if (!response.participationId) {
            showToast('Participation ID missing from server response', 'danger');
            return;
        }
        window.location.href = `exam.html?id=${examId}&participation=${response.participationId}`;
        
    } catch (error) {
        console.error('Error starting exam:', error);
        showToast(error.message, 'danger');
    }
}

async function loadResults() {
    try {
        // Clear cached profile to ensure fresh data after login
        cachedProfile = null;
        
        // Get user profile to filter results by Class/Semester/Batch/Section
        if (!cachedProfile) {
            cachedProfile = await apiRequest('/users/me');
        }
        const profile = cachedProfile;
        const { class_id: classId, semester_id: semesterId, batch_id: batchId, section_id: sectionId } = profile.studentInfo || {};

        let results = [];
        try {
            results = await apiRequest('/exams/results/me');
            console.log('Results:', results);
            if (!Array.isArray(results)) {
                console.warn('Results is not an array:', results);
                results = [];
            }
        } catch (resultError) {
            console.error('Error fetching exam results:', resultError);
            results = [];
        }

        // Results are already filtered by backend based on assignment logic
        const filteredResults = results;

        const resultsTable = document.getElementById('resultsTable');
        resultsTable.innerHTML = '';

        if (filteredResults.length === 0) {
            resultsTable.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-3">No results available</td></tr>';
            return;
        }

        filteredResults.forEach(result => {
            const row = document.createElement('tr');
            let statusBadge = '';
            let scoreText = `${result.total_marks_obtained}/${result.total_marks}`;
            let percentageText = `${result.percentage}%`;

            // Check if result is pending grading or has null values (indicating manual grading required)
            if ((result.status && result.status.toLowerCase().includes('pending')) || 
                result.is_passed === null || 
                result.total_marks_obtained === null || 
                result.percentage === null ||
                (result.participation_status && result.participation_status === 'PENDING_GRADING')) {
                statusBadge = '<span class="badge bg-warning">Pending Result</span>';
                scoreText = 'Pending Grading';
                percentageText = 'N/A';
            } else {
                statusBadge = `<span class="badge ${result.is_passed ? 'bg-success' : 'bg-danger'}">${result.is_passed ? 'Passed' : 'Failed'}</span>`;
            }

            row.innerHTML = `
                <td>${result.exam_name}</td>
                <td>${scoreText}</td>
                <td>${percentageText}</td>
                <td>
                    ${statusBadge}
                </td>
                <td>${new Date(result.created_at).toLocaleDateString()}</td>
                <td>
                    <button class="btn btn-sm btn-primary" onclick="viewDetailedResults(${result.id})">
                        View Details
                    </button>
                </td>
            `;
            resultsTable.appendChild(row);
        });

    } catch (error) {
        console.error('Error loading results:', error);
    }
}

async function loadPendingExams() {
    try {
        // Clear cached profile to ensure fresh data after login
        cachedProfile = null;
        
        // Get user profile to filter by Class/Semester/Batch/Section
        if (!cachedProfile) {
            cachedProfile = await apiRequest('/users/me');
        }
        const profile = cachedProfile;
        const { class_id: classId, semester_id: semesterId, batch_id: batchId, section_id: sectionId } = profile.studentInfo || {};

        // Get pending exams from participation table
        const pendingExams = await apiRequest('/exams/pending/me');
        
        const pendingExamsList = document.getElementById('pendingExamsList');
        if (!pendingExamsList) return;

        if (!pendingExams || pendingExams.length === 0) {
            pendingExamsList.innerHTML = '<div class="text-center text-muted py-3">No pending exams</div>';
            return;
        }

        // Filter pending exams by student's class, semester, batch, section
        const filteredPendingExams = pendingExams.filter(exam => {
            return exam.class_id === classId &&
                   exam.semester_id === semesterId &&
                   exam.batch_id === batchId &&
                   exam.section_id === sectionId;
        });

        if (filteredPendingExams.length === 0) {
            pendingExamsList.innerHTML = '<div class="text-center text-muted py-3">No pending exams</div>';
            return;
        }

        pendingExamsList.innerHTML = '';
        filteredPendingExams.forEach(exam => {
            const examItem = document.createElement('div');
            examItem.className = 'list-group-item';
            examItem.innerHTML = `
                <div class="d-flex justify-content-between align-items-center">
                    <div>
                        <h6 class="mb-1">${exam.exam_name}</h6>
                        <small class="text-muted">Submitted: ${new Date(exam.end_time).toLocaleString()}</small>
                    </div>
                    <div>
                        <span class="badge bg-warning">Pending Grading</span>
                    </div>
                </div>
            `;
            pendingExamsList.appendChild(examItem);
        });

    } catch (error) {
        console.error('Error loading pending exams:', error);
        const pendingExamsList = document.getElementById('pendingExamsList');
        if (pendingExamsList) {
            pendingExamsList.innerHTML = '<div class="text-center text-muted py-3">Error loading pending exams</div>';
        }
    }
}

async function loadProfile() {
    try {
        let profile = {};
        try {
            profile = await apiRequest('/users/me');
            console.log('Profile:', profile);
        } catch (profileError) {
            console.error('Error fetching user profile:', profileError);
            profile = {};
        }

        const profileInfo = document.getElementById('profileInfo');
        profileInfo.innerHTML = `
            <div class="row">
                <div class="col-md-6">
                    <h5>Personal Information</h5>
                    <table class="table table-borderless">
                        <tr>
                            <th>Name:</th>
                            <td>${profile.firstName || 'N/A'} ${profile.lastName || ''}</td>
                        </tr>
                        <tr>
                            <th>Email:</th>
                            <td>${profile.email || 'N/A'}</td>
                        </tr>
                        <tr>
                            <th>Username:</th>
                            <td>${profile.username || 'N/A'}</td>
                        </tr>
                        <tr>
                            <th>Student ID:</th>
                            <td>${profile.userCode || 'N/A'}</td>
                        </tr>
                    </table>
                </div>
                <div class="col-md-6">
                    <h5>Academic Information</h5>
                    <table class="table table-borderless">
                        <tr>
                            <th>Class:</th>
                            <td>${profile.studentInfo?.classId || 'N/A'}</td>
                        </tr>
                        <tr>
                            <th>Semester:</th>
                            <td>${profile.studentInfo?.semesterId || 'N/A'}</td>
                        </tr>
                        <tr>
                            <th>Batch:</th>
                            <td>${profile.studentInfo?.batchId || 'N/A'}</td>
                        </tr>
                        <tr>
                            <th>Section:</th>
                            <td>${profile.studentInfo?.sectionId || 'N/A'}</td>
                        </tr>
                        <tr>
                            <th>Roll Number:</th>
                            <td>${profile.studentInfo?.rollNumber || 'N/A'}</td>
                        </tr>
                    </table>
                </div>
            </div>
        `;

    } catch (error) {
        console.error('Error loading profile:', error);
    }
}

// Auto-refresh interval (in milliseconds)
const AUTO_REFRESH_INTERVAL = 15000; // 15 seconds
let autoRefreshTimer = null;
let countdownTimer = null;

// Initialize dashboard
document.addEventListener('DOMContentLoaded', function() {
    if (!requireRole(['Student'])) return;

    loadDashboard();

    // Start auto-refresh
    startAutoRefresh();

    // Set up section change handlers
    window.showSection = showSection;

async function startExam(examId) {
    try {
        const response = await apiRequest(`/exams/${examId}/start`, {
            method: 'POST'
        });

        if (response.resumed) {
            showToast('Resuming previous attempt', 'info');
        } else {
            showToast('Exam started successfully', 'success');
        }

        if (!response.participationId) {
            showToast('Participation ID missing from server response', 'danger');
            return;
        }
        window.location.href = `exam.html?id=${examId}&participation=${response.participationId}`;
    } catch (error) {
        console.error('Error starting exam:', error);
        showToast(error.message, 'danger');
    }
}

async function viewDetailedResults(resultId) {
    try {
        const modal = new bootstrap.Modal(document.getElementById('detailedResultsModal'));
        const contentElem = document.getElementById('detailedResultsContent');
        contentElem.innerHTML = '<div class="text-center"><div class="spinner-border" role="status"><span class="visually-hidden">Loading...</span></div></div>';
        modal.show();

        // Fetch detailed results from API
        const detailedResults = await apiRequest(`/exams/student/results/detailed/${resultId}`);

        // Build HTML content for detailed results
        let html = `<h4>${detailedResults.exam_name}</h4>`;
        let statusBadge = '';

        if (detailedResults.status && detailedResults.status.toLowerCase().includes('pending') || detailedResults.is_passed === null) {
            statusBadge = '<span class="badge bg-warning">Pending Result</span>';
            html += `<p><strong>Total Score:</strong> Pending Grading</p>`;
        } else {
            statusBadge = `<span class="badge ${detailedResults.is_passed ? 'bg-success' : 'bg-danger'}">${detailedResults.is_passed ? 'Passed' : 'Failed'}</span>`;
            html += `<p><strong>Total Score:</strong> ${detailedResults.marks_obtained}/${detailedResults.total_marks} (${detailedResults.percentage}%)</p>`;
        }

        html += `<p><strong>Status:</strong> ${statusBadge}</p>`;
        html += `<p><strong>Submitted:</strong> ${new Date(detailedResults.created_at).toLocaleString()}</p>`;

        // Display section summaries
        if (detailedResults.sections && detailedResults.sections.length > 0) {
            html += '<h5>Section Summary</h5>';
            html += '<table class="table table-sm">';
            html += '<thead><tr><th>Question Type</th><th>Questions</th><th>Marks</th><th>Percentage</th></tr></thead><tbody>';
            detailedResults.sections.forEach(section => {
                html += `<tr>
                    <td>${section.type}</td>
                    <td>${section.total_questions}</td>
                    <td>${section.obtained_marks}/${section.total_marks}</td>
                    <td>${section.percentage}%</td>
                </tr>`;
            });
            html += '</tbody></table>';
        }

        // Display questions by type
        if (detailedResults.questions) {
            for (const [questionType, questions] of Object.entries(detailedResults.questions)) {
                html += `<h5>${questionType} Questions</h5>`;
                html += '<ul class="list-group mb-3">';
                questions.forEach(q => {
                    const cloBadge = (q.clo_number && Number.isFinite(Number(q.clo_number)))
                        ? `<span class="badge bg-secondary ms-2">CLO ${q.clo_number}</span>`
                        : '';
                    
                    html += `<li class="list-group-item">
                        <div class="d-flex justify-content-between align-items-start">
                            <div class="flex-grow-1">
                                <strong>Q:</strong> ${q.question_text} ${cloBadge}<br>
                                <strong>Your Answer:</strong> ${q.student_answer || 'Not answered'}<br>
                                <strong>Correct Answer:</strong> ${q.correct_answer}<br>
                                <strong>Marks:</strong> ${q.marks_obtained}/${q.marks}
                            </div>
                            
                        </div>
                    </li>`;
                });
                html += '</ul>';
            }
        }

        contentElem.innerHTML = html;

    } catch (error) {
        console.error('Error loading detailed results:', error);
        const contentElem = document.getElementById('detailedResultsContent');
        contentElem.innerHTML = `<div class="alert alert-danger">Failed to load detailed results. Please try again later.</div>`;
    }
}

// Expose functions to global scope
window.startExam = startExam;
window.viewDetailedResults = viewDetailedResults;
});

// Auto-refresh functions
function startAutoRefresh() {
    if (autoRefreshTimer) {
        clearInterval(autoRefreshTimer);
    }

    autoRefreshTimer = setInterval(() => {
        console.log(`Auto-refreshing ${currentSection} section...`);
        if (currentSection === 'dashboard') {
            loadStats();
            loadUpcomingExams();
            loadRecentResults();
        } else if (currentSection === 'myExams') {
            loadMyExams();
        } else if (currentSection === 'results') {
            loadResults();
            loadPendingExams();
        }
    }, AUTO_REFRESH_INTERVAL);
}

function stopAutoRefresh() {
    if (autoRefreshTimer) {
        clearInterval(autoRefreshTimer);
        autoRefreshTimer = null;
    }
}



// Animated counter update
function updateCounter(elementId, newValue) {
    const element = document.getElementById(elementId);
    if (!element) return;

    // Remove loading animation
    element.classList.remove('stats-loading');

    // Add update animation
    element.style.transition = 'all 0.3s ease';
    element.style.transform = 'scale(1.1)';

    // Update value
    element.textContent = newValue;

    // Reset animation
    setTimeout(() => {
        element.style.transform = 'scale(1)';
    }, 300);
}

// Update countdown timers for upcoming exams
function updateCountdowns() {
    const now = new Date();

    upcomingExamsData.forEach(exam => {
        if (exam.participation_status === 'COMPLETED' || exam.participation_status === 'PENDING_GRADING') {
            const countdownElem = document.getElementById(`countdown-${exam.id}`);
            const statusBadge = document.getElementById(`status-badge-${exam.id}`);
            const startBtn = document.getElementById(`start-btn-${exam.id}`);

            if (statusBadge) {
                statusBadge.textContent = 'Submitted';
                statusBadge.className = 'badge bg-warning';
            }
            if (startBtn) {
                startBtn.disabled = true;
                startBtn.textContent = 'EXAM SUBMITTED';
                startBtn.style.cursor = 'not-allowed';
                startBtn.onclick = null;
            }
            if (countdownElem) {
                countdownElem.textContent = 'Submitted';
            }
            return;
        }

        const countdownElem = document.getElementById(`countdown-${exam.id}`);
        if (!countdownElem) return;

        const startTime = new Date(exam.start_time);
        const endTime = new Date(exam.end_time);
        const statusBadge = document.getElementById(`status-badge-${exam.id}`);
        const startBtn = document.getElementById(`start-btn-${exam.id}`);

        let targetTime;
        let prefix;
        if (now < startTime) {
            // Upcoming: countdown to start
            targetTime = startTime;
            prefix = 'Starts in:';
            if (statusBadge) {
                statusBadge.textContent = 'Upcoming';
                statusBadge.className = 'badge bg-info';
            }
            if (startBtn) {
                startBtn.disabled = true;
                startBtn.style.filter = 'blur(0.4px)';
                startBtn.style.opacity = '0.6';
                startBtn.style.cursor = 'not-allowed';
            }
        } else if (now >= startTime && now <= endTime) {
            // In Progress: countdown to end
            targetTime = endTime;
            prefix = 'Ends in:';
            if (statusBadge) {
                statusBadge.textContent = 'In Progress';
                statusBadge.className = 'badge bg-success';
            }
            if (startBtn) {
                startBtn.disabled = false;
                startBtn.style.filter = '';
                startBtn.style.opacity = '';
                startBtn.style.cursor = '';
            }
        } else {
            // Completed
            targetTime = endTime;
            prefix = 'Ended';
            if (statusBadge) {
                statusBadge.textContent = 'Completed';
                statusBadge.className = 'badge bg-secondary';
            }
            if (startBtn) {
                startBtn.disabled = true;
                startBtn.style.display = 'none';
            }
        }

        const diff = targetTime - now;

        if (diff <= 0) {
            if (now < endTime) {
                // Just transitioned to In Progress
                if (statusBadge) {
                    statusBadge.textContent = 'In Progress';
                    statusBadge.className = 'badge bg-success';
                }
                if (startBtn) {
                    startBtn.disabled = false;
                    startBtn.style.filter = '';
                    startBtn.style.opacity = '';
                    startBtn.style.cursor = '';
                }
                countdownElem.textContent = 'Ends in: calculating...';
            } else {
                countdownElem.textContent = 'Exam ended';
                if (startBtn) {
                    startBtn.disabled = true;
                    startBtn.style.display = 'none';
                }
            }
            // Optionally, refresh the upcoming exams list to update status
            // loadUpcomingExams();
            return;
        }

        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);

        countdownElem.textContent = `${prefix} ${hours}h ${minutes}m ${seconds}s`;
    });
}

// Auto-refresh functionality
function startAutoRefresh() {
    // Clear any existing interval
    if (refreshInterval) {
        clearInterval(refreshInterval);
    }
    
    // Set up auto-refresh every 10 seconds
    refreshInterval = setInterval(async () => {
        try {
            console.log('Auto-refreshing student dashboard...');
            
            // Only refresh if we're on the dashboard section
            if (currentSection === 'dashboard') {
                // Refresh dashboard data
                await loadStats();
                await loadUpcomingExams();
                await loadMyExams();
                await loadRecentResults();
                
                // Update countdown timers
                updateCountdownTimers();
                
                console.log('Dashboard auto-refresh completed');
            }
        } catch (error) {
            console.error('Auto-refresh error:', error);
            // Don't show error toasts for auto-refresh failures
        }
    }, 10000); // 10 seconds
    
    console.log('Auto-refresh started for student dashboard');
}

function stopAutoRefresh() {
    if (refreshInterval) {
        clearInterval(refreshInterval);
        refreshInterval = null;
        console.log('Auto-refresh stopped');
    }
}

// Enhanced section switching to handle auto-refresh
function showSection(sectionName) {
    // Stop auto-refresh when leaving dashboard
    if (currentSection === 'dashboard' && sectionName !== 'dashboard') {
        stopAutoRefresh();
    }
    
    // Start auto-refresh when entering dashboard
    if (sectionName === 'dashboard' && currentSection !== 'dashboard') {
        setTimeout(() => {
            startAutoRefresh();
        }, 100);
    }
    
    // Hide all sections
    document.querySelectorAll('.section').forEach(section => {
        section.style.display = 'none';
    });
    
    // Show selected section
    document.getElementById(`${sectionName}-section`).style.display = 'block';

    // If results section, load results and pending exams
    if (sectionName === 'results') {
        loadResults();
        loadPendingExams();
    }
    
    // Update active nav link
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });
    document.querySelector(`[onclick="showSection('${sectionName}')"]`).classList.add('active');

    // Update current section
    currentSection = sectionName;
}

// Clean up on page unload
window.addEventListener('beforeunload', function() {
    stopAutoRefresh();
});

// Pause auto-refresh when tab is not visible
document.addEventListener('visibilitychange', function() {
    if (document.hidden) {
        stopAutoRefresh();
    } else if (currentSection === 'dashboard') {
        // Resume auto-refresh when tab becomes visible
        startAutoRefresh();
    }
});


