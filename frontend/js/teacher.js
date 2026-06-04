// BEGIN: Teacher Dashboard Frontend Logic

let currentUser = null;

document.addEventListener('DOMContentLoaded', function() {
    initializeTeacherDashboard();
});

function initializeTeacherDashboard() {
    // Check user role and authentication
    // Assume `requireRole` and `getUser` functions are available globally or imported
    if (!requireRole(['Teacher'])) {
        return; // Redirect handled by requireRole
    }
    currentUser = getUser();
    
    // Load main dashboard content
    loadDashboard();
}

// Navigation function to show different sections of the dashboard
function showSection(sectionName) {
    // Hide all sections
    document.querySelectorAll('.section').forEach(section => {
        section.style.display = 'none';
    });
    
    // Show selected section
    const targetSection = document.getElementById(`${sectionName}-section`);
    if (targetSection) {
        targetSection.style.display = 'block';
    } else {
        console.warn(`Section with ID '${sectionName}-section' not found.`);
        return;
    }
    
    // Update active nav link
    document.querySelectorAll('.nav-link.sidebar-link').forEach(link => {
        link.classList.remove('active');
    });
    const activeLink = document.querySelector(`.nav-link.sidebar-link[onclick*="showSection('${sectionName}')"]`);
    if (activeLink) {
        activeLink.classList.add('active');
    }

    // Load section-specific data (if any)
    switch(sectionName) {
        case 'dashboard':
            // No specific load needed here, loadDashboard is called on init
            break;
        case 'my-exams':
            loadMyExams();
            break;
        // Add other cases for sections that need data loading on click
    }
}

async function loadDashboard() {
    try {
        document.getElementById('userName').textContent = `${currentUser.firstName} ${currentUser.lastName}`;
        await loadStats();
        await loadRecentExams();
        await loadMyExams();
        // Add other dashboard specific loads here

        // Activate default section
        const hash = window.location.hash.substring(1);
        if (hash) {
            showSection(hash); // Use showSection for hash-based navigation
        } else {
            showSection('dashboard'); // Default to dashboard section
        }

    } catch (error) {
        console.error('Error loading dashboard:', error);
        showToast('Error loading dashboard data', 'danger');
    }
}

async function loadStats() {
    try {
        const stats = await apiRequest('/api/teacher/stats');
        
        document.getElementById('totalExamsCount').textContent = stats.totalExams;
        document.getElementById('activeExamsCount').textContent = stats.activeExams;
        document.getElementById('totalStudentsCount').textContent = stats.totalStudents;
        document.getElementById('avgPassRate').textContent = `${stats.avgPassRate}%`;
    } catch (error) {
        console.error('Error loading stats:', error);
        showToast('Failed to load stats', 'danger');
        // Set default values if API fails
        document.getElementById('totalExamsCount').textContent = '0';
        document.getElementById('activeExamsCount').textContent = '0';
        document.getElementById('totalStudentsCount').textContent = '0';
        document.getElementById('avgPassRate').textContent = 'N/A';
    }
}

async function loadRecentExams() {
    try {
        const assignedClassesResponse = await apiRequest('/api/teacher/classes/assigned-to-teacher');
        const assignedClassIds = (assignedClassesResponse.classes || []).map(cls => cls.class_id); // Ensure to get class_id

        const teacherExamsResponse = await apiRequest('/api/teacher/exams?status=PUBLISHED');
        const teacherExams = teacherExamsResponse.exams || [];

        const filteredExams = teacherExams.filter(exam =>
            exam.class_id && assignedClassIds.includes(exam.class_id)
        );

        filteredExams.sort((a, b) => new Date(b.start_time).getTime() - new Date(a.start_time).getTime());

        const recentExamsList = document.getElementById('recentExamsList'); // Corrected ID
        if (recentExamsList) {
            recentExamsList.innerHTML = ''; // Clear previous content
            if (filteredExams.length > 0) {
                const table = document.createElement('table');
                table.className = 'table table-striped align-middle';
                table.innerHTML = `
                    <thead>
                        <tr>
                            <th>Exam Name</th>
                            <th>Class</th>
                            <th>Start Time</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody id="recentExamsTableBody"></tbody>
                `;
                recentExamsList.appendChild(table);
                const tbody = document.getElementById('recentExamsTableBody');

                filteredExams.slice(0, 5).forEach(exam => {
                    const row = `
                        <tr>
                            <td>${escapeHtml(exam.exam_name)}</td>
                            <td>${escapeHtml(exam.class_name || 'N/A')}</td>
                            <td>${new Date(exam.start_time).toLocaleDateString()}</td>
                            <td><span class="badge bg-success">Published</span></td>
                        </tr>
                    `;
                    tbody.insertAdjacentHTML('beforeend', row);
                });
            } else {
                recentExamsList.innerHTML = '<p class="text-muted">No recent exams found.</p>';
            }
        }

    } catch (error) {
        console.error('Error loading recent exams:', error);
        showToast('Failed to load recent exams', 'danger');
        const recentExamsList = document.getElementById('recentExamsList');
        if (recentExamsList) {
            recentExamsList.innerHTML = '<p class="text-danger">Failed to load recent exams.</p>';
        }
    }
}

// Load My Exams (exams created by the current teacher) - Admin panel style
async function loadMyExams() {
    // Load draft tab by default
    await loadTab('DRAFT');
    
    // Add tab event listeners
    document.getElementById('published-tab').addEventListener('shown.bs.tab', () => loadTab('PUBLISHED'));
    document.getElementById('archived-tab').addEventListener('shown.bs.tab', () => loadTab('ARCHIVED'));
}

// Load tab data (adapted from admin-settings.js)
async function loadTab(status) {
    try {
        // Ensure the status is always defined, default to 'DRAFT'
        const currentStatus = status || 'DRAFT';
        const response = await apiRequest(`/api/teacher/exams?status=${currentStatus}`);
        const data = response.exams || [];
        
        if (currentStatus === 'PUBLISHED') {
            renderPublished(data);
        } else if (currentStatus === 'ARCHIVED') {
            renderArchived(data);
        } else {
            renderDraft(data); // Default to DRAFT
        }
    } catch (error) {
        console.error('Error loading tab:', error);
        showToast('Error loading exams: ' + error.message, 'danger');
    }
}

// Render Draft exams (adapted from admin-settings.js)
function renderDraft(exams) {
    const tbody = document.getElementById('draftTable');
    if (!tbody) return;
    tbody.innerHTML = '';
    if (!Array.isArray(exams) || exams.length === 0) {
        const tr = document.createElement('tr');
        tr.innerHTML = '<td colspan="3" class="text-center text-muted">No drafts</td>';
        tbody.appendChild(tr);
        return;
    }
    exams.forEach(ex => {
        const tr = document.createElement('tr');
        const marks = typeof ex.total_marks === 'number' ? ex.total_marks : (parseFloat(ex.total_marks) || 0);
        tr.innerHTML = `
            <td>${escapeHtml(ex.exam_name)}</td>
            <td>${marks}</td>
            <td>
                <button class="btn btn-sm btn-outline-primary me-1" onclick="editExam(${ex.id})">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn btn-sm btn-outline-success me-1" onclick="confirmPublishExam(${ex.id}, '${escapeHtml(ex.exam_name)}')">
                    <i class="fas fa-paper-plane"></i>
                </button>
                <button class="btn btn-sm btn-outline-danger" onclick="deleteExam(${ex.id}, '${escapeHtml(ex.exam_name)}')">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

// Render Published exams (adapted from admin-settings.js)
function renderPublished(exams) {
    const tbody = document.getElementById('publishedTable');
    if (!tbody) return;
    tbody.innerHTML = '';
    if (!Array.isArray(exams) || exams.length === 0) { 
        tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">No published exams</td></tr>'; 
        return; 
    }
    exams.forEach(ex => {
        const tr = document.createElement('tr');
        const sectionsCount = ex.sections?.length || 0; // Assuming sections is an array or similar
        tr.innerHTML = `
            <td>${escapeHtml(ex.exam_name)}</td>
            <td>${sectionsCount}</td>
            <td>${escapeHtml(ex.semester_name || 'N/A')}</td>
            <td>${escapeHtml(ex.batch_name || 'N/A')}</td>
            <td>${escapeHtml(ex.term || 'N/A')}</td>
            <td>${escapeHtml(ex.academic_year || 'N/A')}</td>
            <td>
                <button class="btn btn-sm btn-outline-info me-1" onclick="viewExamDetails(${ex.id})">
                    <i class="fas fa-info-circle"></i>
                </button>
                <button class="btn btn-sm btn-outline-secondary" onclick="unpublishExam(${ex.id}, '${escapeHtml(ex.exam_name)}')">
                    <i class="fas fa-eye-slash"></i>
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

// Render Archived exams (adapted from admin-settings.js)
function renderArchived(exams) {
    const tbody = document.getElementById('archivedTable');
    if (!tbody) return;
    tbody.innerHTML = '';
    if (!Array.isArray(exams) || exams.length === 0) {
        const tr = document.createElement('tr');
        tr.innerHTML = '<td colspan="4" class="text-center text-muted">No archived exams</td>';
        tbody.appendChild(tr);
        return;
    }
    exams.forEach(ex => {
        const tr = document.createElement('tr');
        const marks = typeof ex.total_marks === 'number' ? ex.total_marks : (parseFloat(ex.total_marks) || 0);
        const publishedDate = ex.start_time ? new Date(ex.start_time).toLocaleDateString() : 'N/A';
        tr.innerHTML = `
            <td>${escapeHtml(ex.exam_name)}</td>
            <td>${marks}</td>
            <td>${publishedDate}</td>
            <td>
                <button class="btn btn-sm btn-outline-info me-1" onclick="viewExamDetails(${ex.id})">
                    <i class="fas fa-info-circle"></i>
                </button>
                <button class="btn btn-sm btn-outline-danger" onclick="deleteExam(${ex.id}, '${escapeHtml(ex.exam_name)}')">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

// Helper functions (placeholders for now)
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function editExam(examId) {
    showToast(`Edit exam functionality for ID: ${examId} is not yet implemented.`, 'info');
}

function confirmPublishExam(examId, examName) {
    showToast(`Confirm publish exam functionality for ID: ${examId}, Name: ${examName} is not yet implemented.`, 'info');
}

function deleteExam(examId, examName) {
    showToast(`Delete exam functionality for ID: ${examId}, Name: ${examName} is not yet implemented.`, 'info');
}

function viewExamDetails(examId) {
    showToast(`View exam details for ID: ${examId} is not yet implemented.`, 'info');
}

function unpublishExam(examId, examName) {
    showToast(`Unpublish exam functionality for ID: ${examId}, Name: ${examName} is not yet implemented.`, 'info');
}


// Utility for showing toasts
function showToast(message, type = 'success') {
    const toastContainer = document.getElementById('toastContainer');
    if (!toastContainer) {
        console.warn('Toast container not found. Skipping toast.');
        return;
    }
    const toastId = `toast-${Date.now()}`;
    const toastHtml = `
        <div id="${toastId}" class="toast align-items-center text-white bg-${type} border-0" role="alert" aria-live="assertive" aria-atomic="true">
            <div class="d-flex">
                <div class="toast-body">
                    ${message}
                </div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
            </div>
        </div>
    `;
    toastContainer.insertAdjacentHTML('beforeend', toastHtml);
    const toastElement = new bootstrap.Toast(document.getElementById(toastId), { delay: 3000 });
    toastElement.show();
}

// Utility for making API requests
async function apiRequest(url, options = {}) {
    const token = getToken(); // Assume getToken is globally available or imported
    const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        ...(options.headers || {})
    };

    const response = await fetch(url, { ...options, headers });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown API error' }));
        throw new Error(errorData.error || 'API request failed');
    }

    return response.json();
}

// Utility for getting token (assume it's in localStorage)
function getToken() {
    return localStorage.getItem('token');
}

// Utility for getting user (assume it's in localStorage)
function getUser() {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
}

// Utility for role checking (assume it's in auth.js)
function requireRole(allowedRoles) {
    const user = getUser();
    if (!user || !user.role || !allowedRoles.includes(user.role)) {
        console.warn('Unauthorized access or role mismatch. Redirecting to login.');
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = 'login.html';
        return false;
    }
    return true;
}

// END: Teacher Dashboard Frontend Logic