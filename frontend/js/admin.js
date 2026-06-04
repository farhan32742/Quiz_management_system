// Admin Dashboard JavaScript
// Utility functions for authentication and role checking
function getUser() {
    const userJson = localStorage.getItem('user');
    if (!userJson) return null;
    try {
        return JSON.parse(userJson);
    } catch {
        return null;
    }
}

function requireRole(allowedRoles) {
    const user = getUser();
    if (!user || !user.role) return false;
    return allowedRoles.includes(user.role);
}

const API_BASE = `${window.location.origin}/api`;

// API helper function
async function apiRequest(endpoint, options = {}) {
    const url = `${API_BASE}${endpoint}`;
    // Try sessionStorage first, then localStorage
    let token = sessionStorage.getItem('token');
    if (!token) {
        token = localStorage.getItem('token');
    }

    console.log('API Request:', {
        url,
        method: options.method || 'GET',
        hasToken: !!token
    });

    const defaultOptions = {
        headers: {
            'Content-Type': 'application/json',
            'Authorization': token ? `Bearer ${token}` : '',
        },
    };

    const config = {
        ...defaultOptions,
        ...options,
        headers: {
            ...defaultOptions.headers,
            ...options.headers,
        },
    };

    try {
        const response = await fetch(url, config);

        console.log('API Response:', {
            status: response.status,
            statusText: response.statusText,
            contentType: response.headers.get('content-type')
        });

        // Check if response is HTML (error page)
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('text/html')) {
            const htmlText = await response.text();
            console.error('Received HTML response instead of JSON:', htmlText.substring(0, 200));
            throw new Error('Server returned HTML instead of JSON. Check if server is running.');
        }

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Request failed');
        }

        return data;
    } catch (error) {
        console.error(`API request error (${endpoint}):`, error);
        throw error;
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

// Show/hide sections
window.showSection = function(sectionName) {
    console.log('showSection called with:', sectionName);
    // Hide all sections
    document.querySelectorAll('.section').forEach(section => {
        if (section) section.style.display = 'none';
    });
    
    // Show the selected section
    const section = document.getElementById(`${sectionName}-section`);
    if (section) {
        section.style.display = 'block';
    }
    
    // Update active nav link
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });
    const activeLink = document.querySelector(`[onclick*="showSection('${sectionName}')"]`);
    if (activeLink) activeLink.classList.add('active');
    
    // Remove hash from URL if present
    if (window.location.hash) {
        history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    
    // Load section-specific data
    switch(sectionName) {
        case 'dashboard':
            loadDashboardStats();
            break;
        case 'users':
            console.log('Loading users...');
            loadUsers();
            break;
        case 'students':
            loadStudents();
            break;
        case 'teachers':
            loadPendingTeachers();
            break;
        case 'exams':
            loadAllExams();
            break;
        case 'grading':
            loadAdminPendingGradingExams();
            break;
        case 'settings':
            // Navigate to the dedicated settings page
            window.location.href = 'admin-settings.html';
            return; // Exit early since we're navigating away
        case 'classes':
            // Navigate to settings page with classes tab active
            window.location.href = 'admin-settings.html#classes';
            return;
        case 'reports':
            loadReports();
            return;
    }
}

// Load dashboard statistics
async function loadDashboardStats() {
    try {
        const data = await apiRequest('/admin/stats');
        console.log('Dashboard stats data:', data); // Debug log
        
        // Update stats cards
        document.getElementById('totalUsersCount').textContent = data.totalUsers || 0;

        // Make pending approvals count clickable to navigate to pending approvals page
        const pendingApprovalsElem = document.getElementById('pendingApprovalsCount');
        pendingApprovalsElem.textContent = data.pendingApprovals || 0;
        pendingApprovalsElem.style.cursor = 'pointer';
        pendingApprovalsElem.style.textDecoration = 'underline';
        pendingApprovalsElem.onclick = () => {
            window.showSection('teachers');
        };

        document.getElementById('activeExamsCount').textContent = data.activeExams || 0;
        document.getElementById('totalClassesCount').textContent = data.totalClasses || 0;
        
        // Update system overview
        document.getElementById('studentsCount').textContent = data.studentsCount || 0;
        document.getElementById('teachersCount').textContent = data.teachersCount || 0;
        document.getElementById('adminsCount').textContent = data.adminsCount || 0;
        document.getElementById('totalExamsCount').textContent = data.totalExams || 0;
        
    } catch (error) {
        console.error('Error loading dashboard stats:', error);
        showToast('Failed to load dashboard statistics', 'danger');
    }
}

// Initialize filter inputs after DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    const filterInput = document.getElementById('filterInput');
    if (filterInput) {
        filterInput.addEventListener('input', () => {
            const filterValue = filterInput.value.toLowerCase();
            if (window.users) {
                const filteredUsers = window.users.filter(user => {
                    return (
                        user.first_name.toLowerCase().includes(filterValue) ||
                        user.last_name.toLowerCase().includes(filterValue) ||
                        user.email.toLowerCase().includes(filterValue) ||
                        user.username.toLowerCase().includes(filterValue) ||
                        user.role_name.toLowerCase().includes(filterValue) ||
                        (user.is_active ? 'active' : 'inactive').includes(filterValue) ||
                        (user.is_approved ? 'approved' : 'pending').includes(filterValue)
                    );
                });
                renderUsersTable(filteredUsers);
            }
        });
    }

    const studentsFilterInput = document.getElementById('studentsFilterInput');
    if (studentsFilterInput) {
        studentsFilterInput.addEventListener('input', () => {
            const filterValue = studentsFilterInput.value.toLowerCase();
            if (window.students) {
                const filteredStudents = window.students.filter(student => {
                    return (
                        student.first_name.toLowerCase().includes(filterValue) ||
                        student.last_name.toLowerCase().includes(filterValue) ||
                        student.email.toLowerCase().includes(filterValue) ||
                        student.username.toLowerCase().includes(filterValue) ||
                        (student.is_active ? 'active' : 'inactive').includes(filterValue)
                    );
                });
                renderStudentsTable(filteredStudents);
                document.getElementById('studentsCountText').textContent = `${filteredStudents.length} students`;
            }
        });
    }
});

function renderUsersTable(users) {
    const usersTable = document.getElementById('usersTable');
    usersTable.innerHTML = users.map(user => `
        <tr>
            <td>${user.first_name} ${user.last_name}</td>
            <td>${user.email}</td>
            <td>${user.username}</td>
            <td><span class="badge bg-primary">${user.role_name}</span></td>
            <td>
                <button class="btn btn-sm ${user.is_active ? 'btn-success' : 'btn-danger'}" onclick="toggleUserStatus(${user.id}, ${user.is_active})">
                    ${user.is_active ? 'Active' : 'Inactive'}
                </button>
            </td>
            <td>
                <span class="badge ${user.is_approved ? 'bg-success' : 'bg-warning'}">
                    ${user.is_approved ? 'Approved' : 'Pending'}
                </span>
            </td>
            <td>${user.last_login ? new Date(user.last_login).toLocaleString() : 'Never'}</td>
            <td>${new Date(user.created_at).toLocaleDateString()}</td>
            <td>
                <button class="btn btn-sm btn-outline-primary" onclick="editUser(${user.id})">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn btn-sm btn-outline-danger" onclick="deleteUser(${user.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

async function loadUsers() {
    try {
        const data = await apiRequest('/admin/users');
        window.users = data.users; // Store users globally for edit functionality
        renderUsersTable(window.users);
    } catch (error) {
        console.error('Error loading users:', error);
        showToast('Failed to load users', 'danger');
    }
}

// Load students
async function loadStudents(filters = {}) {
    try {
        // Build query string from filters
        const queryParams = new URLSearchParams();
        if (filters.class_id && filters.class_id !== '') queryParams.append('class_id', filters.class_id);
        if (filters.semester_id && filters.semester_id !== '') queryParams.append('semester_id', filters.semester_id);
        if (filters.batch_id && filters.batch_id !== '') queryParams.append('batch_id', filters.batch_id);
        if (filters.section_id && filters.section_id !== '') queryParams.append('section_id', filters.section_id);

        const queryString = queryParams.toString();
        const url = queryString ? `/admin/students?${queryString}` : '/admin/students';

        const data = await apiRequest(url);
        window.students = data.students; // Store students globally for edit functionality

        // Debug: Log student data structure
        console.log('Student data structure:', data.students[0]);
        console.log('All students:', data.students);

        // Apply search filter if present
        const searchFilter = document.getElementById('studentsFilterInput').value.toLowerCase();
        let studentsToRender = window.students;
        if (searchFilter) {
            studentsToRender = window.students.filter(student => {
                return (
                    student.first_name.toLowerCase().includes(searchFilter) ||
                    student.last_name.toLowerCase().includes(searchFilter) ||
                    student.email.toLowerCase().includes(searchFilter) ||
                    student.username.toLowerCase().includes(searchFilter)
                );
            });
        }

        renderStudentsTable(studentsToRender);

        // Update students count
        document.getElementById('studentsCountText').textContent = `${studentsToRender.length} students`;

        // Load filter options
        await loadFilterOptions();
    } catch (error) {
        console.error('Error loading students:', error);
        showToast('Failed to load students', 'danger');
    }
}

// Load filter options for dropdowns
async function loadFilterOptions() {
    try {
        // Store current filter values before reloading options
        const currentClassValue = document.getElementById('classFilter').value;
        const currentSemesterValue = document.getElementById('semesterFilter').value;
        const currentBatchValue = document.getElementById('batchFilter').value;
        const currentSectionValue = document.getElementById('sectionFilter').value;

        // Load classes
        const classesData = await apiRequest('/admin/classes');
        const classFilter = document.getElementById('classFilter');
        classFilter.innerHTML = '<option value="">All Classes</option>';
        classesData.classes.forEach(cls => {
            classFilter.innerHTML += `<option value="${cls.id}">${cls.class_name}</option>`;
        });

        // Load semesters
        const semestersData = await apiRequest('/admin/semesters');
        const semesterFilter = document.getElementById('semesterFilter');
        semesterFilter.innerHTML = '<option value="">All Semesters</option>';
        semestersData.semesters.forEach(sem => {
            semesterFilter.innerHTML += `<option value="${sem.id}">${sem.semester_name}</option>`;
        });

        // Load batches
        const batchesData = await apiRequest('/admin/batches');
        const batchFilter = document.getElementById('batchFilter');
        batchFilter.innerHTML = '<option value="">All Batches</option>';
        batchesData.batches.forEach(batch => {
            batchFilter.innerHTML += `<option value="${batch.id}">${batch.batch_name} (${batch.academic_year})</option>`;
        });

        // Load sections
        const sectionsData = await apiRequest('/admin/sections');
        const sectionFilter = document.getElementById('sectionFilter');
        if (sectionFilter) {
            sectionFilter.innerHTML = '<option value="">All Sections</option>';
            sectionsData.sections.forEach(sec => {
                sectionFilter.innerHTML += `<option value="${sec.id}">${sec.section_name}</option>`;
            });
        }

        // Restore previous filter values
        if (currentClassValue) classFilter.value = currentClassValue;
        if (currentSemesterValue) semesterFilter.value = currentSemesterValue;
        if (currentBatchValue) batchFilter.value = currentBatchValue;
        if (currentSectionValue) sectionFilter.value = currentSectionValue;

        // Update filter labels to show selected values
        updateFilterLabels();

    } catch (error) {
        console.error('Error loading filter options:', error);
    }
}

// Update filter labels to show selected values
function updateFilterLabels() {
    const classFilter = document.getElementById('classFilter');
    const semesterFilter = document.getElementById('semesterFilter');
    const batchFilter = document.getElementById('batchFilter');
    const sectionFilter = document.getElementById('sectionFilter');

    // Helper to get selected option text or default label
    function getSelectedText(selectElem, defaultLabel) {
        if (!selectElem) return defaultLabel;
        const selectedOption = selectElem.options[selectElem.selectedIndex];
        if (!selectedOption || selectedOption.value === '') return defaultLabel;
        return selectedOption.text;
    }

    // Update label elements to show selected values
    const classFilterLabel = document.getElementById('classFilterLabel');
    const semesterFilterLabel = document.getElementById('semesterFilterLabel');
    const batchFilterLabel = document.getElementById('batchFilterLabel');
    const sectionFilterLabel = document.getElementById('sectionFilterLabel');

    if (classFilterLabel) {
        classFilterLabel.textContent = `Class: ${getSelectedText(classFilter, 'All Classes')}`;
    }
    if (semesterFilterLabel) {
        semesterFilterLabel.textContent = `Semester: ${getSelectedText(semesterFilter, 'All Semesters')}`;
    }
    if (batchFilterLabel) {
        batchFilterLabel.textContent = `Batch: ${getSelectedText(batchFilter, 'All Batches')}`;
    }
    if (sectionFilterLabel) {
        sectionFilterLabel.textContent = `Section: ${getSelectedText(sectionFilter, 'All Sections')}`;
    }
}

// Modify applyFilters to update labels after applying filters
function applyFilters() {
    const classFilter = document.getElementById('classFilter').value;
    const semesterFilter = document.getElementById('semesterFilter').value;
    const batchFilter = document.getElementById('batchFilter').value;
    const sectionFilter = document.getElementById('sectionFilter').value;

    // Load students with backend filters
    const filters = {};
    if (classFilter) filters.class_id = classFilter;
    if (semesterFilter) filters.semester_id = semesterFilter;
    if (batchFilter) filters.batch_id = batchFilter;
    if (sectionFilter) filters.section_id = sectionFilter;

    loadStudents(filters);

    // Update filter labels to show selected values
    updateFilterLabels();
}

// Modify clearFilters to reset labels as well
function clearFilters() {
    // Reset filter inputs
    document.getElementById('classFilter').value = '';
    document.getElementById('semesterFilter').value = '';
    document.getElementById('batchFilter').value = '';
    document.getElementById('sectionFilter').value = '';
    document.getElementById('studentsFilterInput').value = '';

    // Reload all students
    loadStudents();

    // Reset filter labels
    updateFilterLabels();
}

function renderStudentsTable(students) {
    const studentsTable = document.getElementById('studentsTable');
    studentsTable.innerHTML = students.map(student => `
        <tr>
            <td><strong>${student.first_name} ${student.last_name}</strong></td>
            <td>${student.email}</td>
            <td><code>${student.username}</code></td>
            <td>
                <span class="badge ${student.is_active ? 'bg-success' : 'bg-danger'}">
                    <i class="fas fa-${student.is_active ? 'check-circle' : 'times-circle'} me-1"></i>
                    ${student.is_active ? 'Active' : 'Inactive'}
                </span>
            </td>
            <td><span class="badge bg-info">${student.class_name || 'Not Assigned'}</span></td>
            <td><span class="badge bg-secondary">${student.semester_name || 'Not Assigned'}</span></td>
            <td><span class="badge bg-primary">${student.batch_name || 'Not Assigned'}</span></td>
            <td><span class="badge bg-warning text-dark">${student.section_name || 'Not Assigned'}</span></td>
            <td>${student.last_login ? new Date(student.last_login).toLocaleString() : '<em class="text-muted">Never</em>'}</td>
            <td>${new Date(student.created_at).toLocaleDateString()}</td>
            <td>
                <div class="btn-group" role="group">
                    <button class="btn btn-sm btn-outline-primary" onclick="editStudent(${student.id})" title="Edit Student">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteStudent(${student.id})" title="Delete Student">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

// Load pending teacher approvals
async function loadPendingTeachers() {
    try {
        const data = await apiRequest('/admin/pending-approvals');
        const container = document.getElementById('pendingTeachersList');
        
        if (data.users.length === 0) {
            container.innerHTML = `
                <div class="col-12">
                    <div class="alert alert-info">
                        <i class="fas fa-info-circle me-2"></i>
                        No pending teacher approval requests.
                    </div>
                </div>
            `;
            return;
        }
        
        container.innerHTML = data.users.map(teacher => `
            <div class="col-md-6 mb-3">
                <div class="card">
                    <div class="card-body">
                        <h5 class="card-title">${teacher.first_name} ${teacher.last_name}</h5>
                        <p class="card-text">
                            <strong>Email:</strong> ${teacher.email}<br>
                            <strong>Department:</strong> ${teacher.department || 'Not specified'}<br>
                            <strong>Qualification:</strong> ${teacher.qualification || 'Not specified'}<br>
                            <strong>Experience:</strong> ${teacher.experience_years || 0} years
                        </p>
                        <div class="d-flex gap-2">
                            <button class="btn btn-success btn-sm" onclick="approveTeacher(${teacher.id})">
                                <i class="fas fa-check me-1"></i> Approve
                            </button>
                            <button class="btn btn-danger btn-sm" onclick="rejectTeacher(${teacher.id})">
                                <i class="fas fa-times me-1"></i> Reject
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `).join('');
        
    } catch (error) {
        console.error('Error loading pending teachers:', error);
        showToast('Failed to load pending teachers', 'danger');
    }
}

// Load all exams
async function loadAllExams() {
    try {
        const data = await apiRequest('/exams');
        const table = document.getElementById('allExamsTable');
        
        table.innerHTML = data.exams.map(exam => `
            <tr>
                <td>${exam.exam_name}</td>
                <td>${exam.created_by_name || 'Unknown'}</td>
                <td>
                    <span class="badge ${exam.is_published ? 'bg-success' : 'bg-warning'}">
                        ${exam.is_published ? 'Published' : 'Draft'}
                    </span>
                </td>
                <td>${exam.duration_minutes} min</td>
                <td>${exam.total_marks}</td>
                <td>${new Date(exam.start_time).toLocaleString()}</td>
                <td>${new Date(exam.end_time).toLocaleString()}</td>
                <td>
                    <button class="btn btn-sm btn-outline-warning" onclick="editExam(${exam.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                </td>
            </tr>
        `).join('');
        
    } catch (error) {
        console.error('Error loading exams:', error);
        showToast('Failed to load exams', 'danger');
    }
}

// Show add user modal
function showAddUserModal() {
    const modal = new bootstrap.Modal(document.getElementById('addUserModal'));
    modal.show();
}

// Add new user
async function addUser() {
    try {
        const formData = {
            firstName: document.getElementById('firstName').value,
            lastName: document.getElementById('lastName').value,
            email: document.getElementById('userEmail').value,
            username: document.getElementById('username').value,
            password: document.getElementById('userPassword').value,
            role: document.getElementById('userRole').value
        };
        
        await apiRequest('/admin/add-user', {
            method: 'POST',
            body: JSON.stringify(formData)
        });
        
        showToast('User added successfully');
        bootstrap.Modal.getInstance(document.getElementById('addUserModal')).hide();
        loadUsers();
        
    } catch (error) {
        showToast(error.message, 'danger');
    }
}

// Approve teacher
async function approveTeacher(userId) {
    try {
        await apiRequest(`/admin/approve-user/${userId}`, {
            method: 'POST'
        });

        showToast('Teacher approved successfully');
        loadPendingTeachers();
        loadDashboardStats();

    } catch (error) {
        showToast(error.message, 'danger');
    }
}

// Reject teacher
async function rejectTeacher(userId) {
    try {
        await apiRequest(`/admin/reject-user/${userId}`, {
            method: 'POST'
        });

        showToast('Teacher rejected successfully');
        loadPendingTeachers();

    } catch (error) {
        showToast(error.message, 'danger');
    }
}

// Edit user
function editUser(userId) {
    const user = window.users.find(u => u.id === userId);
    if (!user) {
        showToast('User not found', 'danger');
        return;
    }

    // Populate edit modal
    document.getElementById('editUserId').value = user.id;
    document.getElementById('editUserRole').value = user.role_name;
    document.getElementById('editFirstName').value = user.first_name;
    document.getElementById('editLastName').value = user.last_name;
    document.getElementById('editUserEmail').value = user.email;
    document.getElementById('editUsername').value = user.username;
    document.getElementById('editUserPassword').value = ''; // Leave blank

    // Show modal
    const modal = new bootstrap.Modal(document.getElementById('editUserModal'));
    modal.show();
}

// Delete user
async function deleteUser(userId) {
    if (!confirm('Are you sure you want to delete this user?')) return;

    try {
        await apiRequest(`/admin/reject-user/${userId}`, {
            method: 'POST'
        });

        showToast('User deleted successfully');
        loadUsers();
        loadDashboardStats();

    } catch (error) {
        showToast(error.message, 'danger');
    }
}

// Update user
async function updateUser() {
    try {
        console.log('updateUser function called');

        const userId = document.getElementById('editUserId').value;
        console.log('User ID:', userId);

        const formData = {
            role: document.getElementById('editUserRole').value,
            firstName: document.getElementById('editFirstName').value,
            lastName: document.getElementById('editLastName').value,
            email: document.getElementById('editUserEmail').value,
            username: document.getElementById('editUsername').value,
            password: document.getElementById('editUserPassword').value || undefined
        };

        console.log('Form data:', formData);

        const response = await apiRequest(`/admin/users/${userId}`, {
            method: 'PUT',
            body: JSON.stringify(formData)
        });

        console.log('API response:', response);

        showToast('User updated successfully');
        bootstrap.Modal.getInstance(document.getElementById('editUserModal')).hide();
        loadUsers();

    } catch (error) {
        console.error('Update user error:', error);
        showToast(error.message, 'danger');
    }
}

// Toggle user status
async function toggleUserStatus(userId, currentStatus) {
    const newStatus = !currentStatus;
    const action = newStatus ? 'activate' : 'deactivate';

    if (!confirm(`Are you sure you want to ${action} this user?`)) return;

    try {
        await apiRequest(`/admin/users/${userId}/status`, {
            method: 'PUT',
            body: JSON.stringify({ isActive: newStatus })
        });

        showToast(`User ${action}d successfully`);
        loadUsers();

    } catch (error) {
        showToast(error.message, 'danger');
    }
}

// Toggle student status
async function toggleStudentStatus(studentId, currentStatus) {
    const newStatus = !currentStatus;
    const action = newStatus ? 'activate' : 'deactivate';

    if (!confirm(`Are you sure you want to ${action} this student?`)) return;

    try {
        await apiRequest(`/admin/users/${studentId}/status`, {
            method: 'PUT',
            body: JSON.stringify({ isActive: newStatus })
        });

        showToast(`Student ${action}d successfully`);
        loadStudents();

    } catch (error) {
        showToast(error.message, 'danger');
    }
}

// Edit student
function editStudent(studentId) {
    const student = window.students.find(s => s.id === studentId);
    if (!student) {
        showToast('Student not found', 'danger');
        return;
    }

    // Populate edit modal
    document.getElementById('editUserId').value = student.id;
    document.getElementById('editUserRole').value = 'Student';
    document.getElementById('editFirstName').value = student.first_name;
    document.getElementById('editLastName').value = student.last_name;
    document.getElementById('editUserEmail').value = student.email;
    document.getElementById('editUsername').value = student.username;
    document.getElementById('editUserPassword').value = ''; // Leave blank

    // Show modal
    const modal = new bootstrap.Modal(document.getElementById('editUserModal'));
    modal.show();
}

// Delete student
async function deleteStudent(studentId) {
    if (!confirm('Are you sure you want to delete this student?')) return;

    try {
        await apiRequest(`/admin/reject-user/${studentId}`, {
            method: 'POST'
        });

        showToast('Student deleted successfully');
        loadStudents();
        loadDashboardStats();

    } catch (error) {
        showToast(error.message, 'danger');
    }
}

// Apply filters to students
function applyFilters() {
    const classFilter = document.getElementById('classFilter').value;
    const semesterFilter = document.getElementById('semesterFilter').value;
    const batchFilter = document.getElementById('batchFilter').value;
    const sectionFilter = document.getElementById('sectionFilter').value;

    // Load students with backend filters
    const filters = {};
    if (classFilter) filters.class_id = classFilter;
    if (semesterFilter) filters.semester_id = semesterFilter;
    if (batchFilter) filters.batch_id = batchFilter;
    if (sectionFilter) filters.section_id = sectionFilter;

    loadStudents(filters);
}

// Clear all filters
function clearFilters() {
    // Reset filter inputs
    document.getElementById('classFilter').value = '';
    document.getElementById('semesterFilter').value = '';
    document.getElementById('batchFilter').value = '';
    document.getElementById('sectionFilter').value = '';
    document.getElementById('studentsFilterInput').value = '';

    // Reload all students
    loadStudents();
}

// Load student results reports
async function loadReports() {
    try {
        const data = await apiRequest('/admin/student-results');
        window.studentResults = data.results; // Store results globally for filtering
        renderReportsTable(window.studentResults);
    } catch (error) {
        console.error('Error loading reports:', error);
        showToast('Failed to load student results', 'danger');
    }
}

// Render reports table
function renderReportsTable(results) {
    const reportsTable = document.getElementById('reportsTable');
    if (!reportsTable) {
        console.error('Reports table element not found');
        return;
    }

    if (!results || results.length === 0) {
        reportsTable.innerHTML = `
            <tr>
                <td colspan="9" class="text-center py-4">
                    <div class="alert alert-info">
                        <i class="fas fa-info-circle me-2"></i>
                        No student results found.
                    </div>
                </td>
            </tr>
        `;
        return;
    }

    reportsTable.innerHTML = results.map(result => {
        const isPending = result.status === 'PENDING' || result.status === 'PENDING_GRADING' || 
                         result.percentage === null || result.total_marks_obtained === null;
        const scoreDisplay = isPending ? 'Pending Grading' : `${result.total_marks_obtained}/${result.total_marks}`;
        
        return `
        <tr>
            <td><strong>${result.first_name} ${result.last_name}</strong></td>
            <td>${result.email}</td>
            <td>${result.exam_name}</td>
            <td><span class="badge bg-info">${result.class_name || 'N/A'}</span></td>
            <td><span class="badge bg-secondary">${result.semester_name || 'N/A'}</span></td>
            <td><span class="badge bg-primary">${result.batch_name || 'N/A'}</span></td>
            <td><span class="badge bg-warning text-dark">${result.section_name || 'N/A'}</span></td>
            <td><strong>${scoreDisplay}</strong></td>
            <td>${new Date(result.submitted_at).toLocaleString()}</td>
            <td>
                <button class="btn btn-sm btn-outline-primary" onclick="viewStudentResult(${result.result_id})" title="View Complete Result">
                    <i class="fas fa-eye"></i> View
                </button>
            </td>
        </tr>
    `;
    }).join('');

    // Update results count
    const resultsCountText = document.getElementById('resultsCountText');
    if (resultsCountText) {
        resultsCountText.textContent = `${results.length} results`;
    }

    // Calculate and update summary statistics
    updateReportsSummary(results);
}

// Update reports summary statistics
function updateReportsSummary(results) {
    if (!results || results.length === 0) {
        document.getElementById('resultsCountText').textContent = '0';
        document.getElementById('averageScoreText').textContent = '0%';
        document.getElementById('passRateText').textContent = '0%';
        document.getElementById('totalExamsText').textContent = '0';
        return;
    }

    // Filter out pending results for statistics calculation
    const completedResults = results.filter(result => 
        result.status === 'COMPLETED' && 
        result.percentage !== null && 
        result.total_marks_obtained !== null
    );
    
    // Calculate statistics
    const totalResults = results.length;
    const completedCount = completedResults.length;
    const pendingCount = totalResults - completedCount;
    
    let averageScore = '0%';
    let passRate = '0%';
    
    if (completedCount > 0) {
        const totalPercentage = completedResults.reduce((sum, result) => sum + parseFloat(result.percentage), 0);
        averageScore = (totalPercentage / completedCount).toFixed(1) + '%';
        
        const passedResults = completedResults.filter(result => result.is_passed).length;
        passRate = ((passedResults / completedCount) * 100).toFixed(1) + '%';
    }

    const uniqueExams = new Set(results.map(result => result.exam_name)).size;

    // Update UI elements
    document.getElementById('resultsCountText').textContent = `${totalResults} (${pendingCount} pending)`;
    document.getElementById('averageScoreText').textContent = averageScore;
    document.getElementById('passRateText').textContent = passRate;
    document.getElementById('totalExamsText').textContent = uniqueExams;
}

// Search reports functionality
function searchReports() {
    const searchInput = document.getElementById('reportSearch');
    if (!searchInput || !window.studentResults) return;

    const searchTerm = searchInput.value.toLowerCase().trim();

    if (!searchTerm) {
        // If search is empty, show all results
        renderReportsTable(window.studentResults);
        return;
    }

    // Filter results based on search term
    const filteredResults = window.studentResults.filter(result => {
        const studentName = `${result.first_name} ${result.last_name}`.toLowerCase();
        const email = result.email.toLowerCase();
        const examName = result.exam_name.toLowerCase();
        const className = (result.class_name || '').toLowerCase();
        const semesterName = (result.semester_name || '').toLowerCase();
        const batchName = (result.batch_name || '').toLowerCase();
        const sectionName = (result.section_name || '').toLowerCase();
        const score = result.total_marks_obtained !== null ? 
            `${result.total_marks_obtained}/${result.total_marks}` : 'Pending Grading';

        return (
            studentName.includes(searchTerm) ||
            email.includes(searchTerm) ||
            examName.includes(searchTerm) ||
            className.includes(searchTerm) ||
            semesterName.includes(searchTerm) ||
            batchName.includes(searchTerm) ||
            sectionName.includes(searchTerm) ||
            score.includes(searchTerm)
        );
    });

    // Render filtered results
    renderReportsTable(filteredResults);

    // Update results count label
    const resultsCountLabel = document.getElementById('resultsCountLabel');
    if (resultsCountLabel) {
        resultsCountLabel.textContent = `${filteredResults.length} results (filtered)`;
    }
}

// Clear report search
function clearReportSearch() {
    const searchInput = document.getElementById('reportSearch');
    if (searchInput) {
        searchInput.value = '';
    }

    // Show all results
    if (window.studentResults) {
        renderReportsTable(window.studentResults);
        const resultsCountLabel = document.getElementById('resultsCountLabel');
        if (resultsCountLabel) {
            resultsCountLabel.textContent = `${window.studentResults.length} results`;
        }
    }
}

// Export reports to CSV
function exportReports() {
    if (!window.studentResults || window.studentResults.length === 0) {
        showToast('No data to export', 'warning');
        return;
    }

    // Create CSV content
    const headers = [
        'Student Name',
        'Email',
        'Exam Name',
        'Class',
        'Semester',
        'Batch',
        'Section',
        'Score',
        'Total Marks',
        'Percentage',
        'Pass/Fail',
        'Submitted At'
    ];

    const csvContent = [
        headers.join(','),
        ...window.studentResults.map(result => [
            `"${result.first_name} ${result.last_name}"`,
            `"${result.email}"`,
            `"${result.exam_name}"`,
            `"${result.class_name || 'N/A'}"`,
            `"${result.semester_name || 'N/A'}"`,
            `"${result.batch_name || 'N/A'}"`,
            `"${result.section_name || 'N/A'}"`,
            result.total_marks_obtained,
            result.total_marks,
            `${result.percentage}%`,
            result.is_passed ? 'Pass' : 'Fail',
            `"${new Date(result.submitted_at).toLocaleString()}"`
        ].join(','))
    ].join('\n');

    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);

    link.setAttribute('href', url);
    link.setAttribute('download', `student_results_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast('Report exported successfully', 'success');
}

// View student result details
async function viewStudentResult(resultId) {
    try {
        // Show loading in modal
        const modal = new bootstrap.Modal(document.getElementById('viewResultModal'));
        const resultDetails = document.getElementById('resultDetails');
        resultDetails.innerHTML = `
            <div class="text-center">
                <div class="spinner-border text-primary" role="status">
                    <span class="visually-hidden">Loading...</span>
                </div>
                <div class="mt-2">Loading result details...</div>
            </div>
        `;
        modal.show();

        // Fetch detailed result data
        let data = await apiRequest(`/admin/student-result/${resultId}`);

        console.log('Received data from API:', JSON.stringify(data, null, 2));

        // Handle flat data structure if nested structure is missing
        if (!data.exam || !data.summary) {
            data = {
                exam: {
                    exam_name: data.exam_name,
                    total_marks: data.total_marks,
                    passing_marks: data.passing_marks
                },
                summary: {
                    marks_obtained: data.marks_obtained,
                    percentage: data.percentage,
                    is_passed: data.is_passed,
                    submitted_at: data.created_at
                },
                questions: data.questions,
                student: data.student
            };
        }

        // Defensive check for data structure
        if (!data || !data.student || !data.exam || !data.summary) {
            console.error('Data missing required fields:', data);
            throw new Error('Incomplete result data received');
        }

        // Display result details based on status
        const isPending = data.summary.status === 'PENDING';
        
        resultDetails.innerHTML = `
            <div class="row">
                <div class="col-md-6">
                    <h5 class="mb-3"><i class="fas fa-user me-2"></i>Student Information</h5>
                    <div class="card">
                        <div class="card-body">
                            <p><strong>Name:</strong> ${data.student.first_name} ${data.student.last_name}</p>
                            <p><strong>Email:</strong> ${data.student.email}</p>
                            <p><strong>Username:</strong> ${data.student.username}</p>
                            <p><strong>Class:</strong> ${data.student.class_name || 'N/A'}</p>
                            <p><strong>Semester:</strong> ${data.student.semester_name || 'N/A'}</p>
                            <p><strong>Batch:</strong> ${data.student.batch_name || 'N/A'}</p>
                            <p><strong>Section:</strong> ${data.student.section_name || 'N/A'}</p>
                        </div>
                    </div>
                </div>
                <div class="col-md-6">
                    <h5 class="mb-3"><i class="fas fa-book me-2"></i>Exam Information</h5>
                    <div class="card">
                        <div class="card-body">
                            <p><strong>Exam Name:</strong> ${data.exam.exam_name}</p>
                            <p><strong>Score:</strong> ${isPending ? 'Pending' : `${data.summary.marks_obtained}/${data.exam.total_marks}`}</p>
                            <p><strong>Percentage:</strong> ${isPending ? 'Pending' : `${data.summary.percentage}%`}</p>
                            <p><strong>Status:</strong>
                                ${isPending ? 
                                    '<span class="badge bg-warning">Pending Grading</span>' :
                                    `<span class="badge ${data.summary.is_passed ? 'bg-success' : 'bg-danger'}">${data.summary.is_passed ? 'Passed' : 'Failed'}</span>`
                                }
                            </p>
                            <p><strong>Submitted At:</strong> ${new Date(data.summary.submitted_at).toLocaleString()}</p>
                        </div>
                    </div>
                </div>
            </div>

            ${data.questions && Object.keys(data.questions).length > 0 ? `
                <div class="mt-4">
                    <h5 class="mb-3"><i class="fas fa-question-circle me-2"></i>Question Details</h5>
                    ${isPending ? 
                        '<div class="alert alert-info"><i class="fas fa-info-circle me-2"></i>This exam contains questions requiring manual grading. Detailed results will be available after grading is completed.</div>' :
                        ''
                    }
                    <div class="accordion" id="questionsAccordion">
                        ${Object.values(data.questions).flat().map((question, index) => {
                            const cloBadge = (question.clo_number && Number.isFinite(Number(question.clo_number)))
                                ? `<span class="badge bg-secondary ms-2">CLO ${question.clo_number}</span>`
                                : '';
                            return `
                            <div class="accordion-item">
                                <h2 class="accordion-header" id="heading${index}">
                                    <button class="accordion-button ${isPending ? 'bg-secondary text-white' : 'bg-primary text-white'}" type="button" data-bs-toggle="collapse" data-bs-target="#collapse${index}" aria-expanded="false" aria-controls="collapse${index}">
                                        Question ${index + 1} ${cloBadge}
                                    </button>
                                </h2>
                                <div id="collapse${index}" class="accordion-collapse collapse" aria-labelledby="heading${index}" data-bs-parent="#questionsAccordion">
                                    <div class="accordion-body">
                                        <p><strong>Question:</strong> ${question.question_text}</p>
                                        <p><strong>Your Answer:</strong> ${question.student_answer || 'Not answered'}</p>
                                        ${isPending ? '' : `<p><strong>Correct Answer:</strong> ${question.correct_answer}</p>`}
                                        <p><strong>Marks:</strong> ${isPending ? `${question.marks} (Not graded)` : `${question.marks_obtained}/${question.marks}`}</p>
                                        ${isPending ? '' : (question.explanation ? `<p><strong>Explanation:</strong> ${question.explanation}</p>` : '')}
                                    </div>
                                </div>
                            </div>
                        `;
                        }).join('')}
                    </div>
                </div>
            ` : '<div class="alert alert-info mt-3"><i class="fas fa-info-circle me-2"></i>Detailed question breakdown not available for this result.</div>'}
        `;

    } catch (error) {
        console.error('Error loading result details:', error);
        const resultDetails = document.getElementById('resultDetails');
        resultDetails.innerHTML = `
            <div class="alert alert-danger">
                <i class="fas fa-exclamation-triangle me-2"></i>
                Failed to load result details. Please try again.
            </div>
        `;
        showToast('Failed to load result details', 'danger');
    }
}

// Initialize dashboard
document.addEventListener('DOMContentLoaded', function() {
    // Check if user is authenticated
    const user = getUser();
    if (!user) {
        // Redirect to login page if not authenticated
        window.location.href = 'login.html';
        return;
    }

    // Check if user has Admin role
    if (!requireRole(['Admin'])) {
        showToast('Access denied. Admin privileges required.', 'danger');
        window.location.href = 'login.html';
        return;
    }

    document.getElementById('userName').textContent = user.firstName;

    // Handle URL hash for section activation
    const hash = window.location.hash.substring(1);
    if (hash) {
        showSection(hash);
    } else {
        // Load initial data if no hash
        loadDashboardStats();
    }

    // Add filter event listeners
    const classFilter = document.getElementById('classFilter');
    const semesterFilter = document.getElementById('semesterFilter');
    const batchFilter = document.getElementById('batchFilter');
    const sectionFilter = document.getElementById('sectionFilter');
    const studentsFilterInput = document.getElementById('studentsFilterInput');
    const clearFiltersBtn = document.getElementById('clearFiltersBtn');

    if (classFilter) {
        classFilter.addEventListener('change', applyFilters);
        classFilter.addEventListener('change', updateFilterLabels);
    }
    if (semesterFilter) {
        semesterFilter.addEventListener('change', applyFilters);
        semesterFilter.addEventListener('change', updateFilterLabels);
    }
    if (batchFilter) {
        batchFilter.addEventListener('change', applyFilters);
        batchFilter.addEventListener('change', updateFilterLabels);
    }
    if (sectionFilter) {
        sectionFilter.addEventListener('change', applyFilters);
        sectionFilter.addEventListener('change', updateFilterLabels);
    }
    if (clearFiltersBtn) clearFiltersBtn.addEventListener('click', clearFilters);

    // Add grading search event listener
    const gradingSearch = document.getElementById('gradingSearch');
    if (gradingSearch) {
        gradingSearch.addEventListener('input', searchGrading);
    }
});

// Grading functions
async function loadAdminPendingGradingExams() {
    try {
        const data = await apiRequest('/exams/admin/pending-grading');
        renderPendingGradingTable(data.exams);
    } catch (error) {
        console.error('Error loading pending grading exams:', error);
        showToast('Failed to load pending grading exams', 'danger');
    }
}

function renderPendingGradingTable(exams) {
    const table = document.getElementById('pendingGradingTable');
    if (!exams || exams.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="6" class="text-center py-4">
                    <div class="alert alert-info">
                        <i class="fas fa-info-circle me-2"></i>
                        No exams pending grading.
                    </div>
                </td>
            </tr>
        `;
        return;
    }

    table.innerHTML = exams.map(exam => `
        <tr>
            <td>${exam.exam_name}</td>
            <td>${exam.first_name} ${exam.last_name}</td>
            <td><span class="badge bg-warning text-dark">${exam.students_pending}</span></td>
            <td>${new Date(exam.end_time).toLocaleString()}</td>
            <td>
                <button class="btn btn-sm btn-outline-primary" onclick="loadAdminStudentsForGrading(${exam.id})">
                    <i class="fas fa-users me-1"></i> Grade Students
                </button>
            </td>
        </tr>
    `).join('');
}

async function loadAdminStudentsForGrading(examId) {
    try {
        const data = await apiRequest(`/exams/admin/grading/${examId}/students`);
        window.currentGradingExamId = examId;
        renderStudentsForGradingTable(data.students);

        // Show students grading section
        document.getElementById('pendingGradingSection').style.display = 'none';
        document.getElementById('studentsGradingSection').style.display = 'block';
    } catch (error) {
        console.error('Error loading students for grading:', error);
        showToast('Failed to load students for grading', 'danger');
    }
}

function renderStudentsForGradingTable(students) {
    const table = document.getElementById('studentsGradingTable');
    if (!students || students.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="5" class="text-center py-4">
                    <div class="alert alert-info">
                        <i class="fas fa-info-circle me-2"></i>
                        No students to grade for this exam.
                    </div>
                </td>
            </tr>
        `;
        return;
    }

    table.innerHTML = students.map(student => `
        <tr>
            <td>${student.first_name} ${student.last_name}</td>
            <td>${student.email}</td>
            <td>${student.username}</td>
            <td>${student.submitted_at ? new Date(student.submitted_at).toLocaleString() : 'Not submitted'}</td>
            <td>
                <button class="btn btn-sm btn-outline-primary" onclick="loadAdminStudentAnswers(${window.currentGradingExamId}, ${student.student_id})">
                    <i class="fas fa-edit me-1"></i> Grade
                </button>
            </td>
        </tr>
    `).join('');
}

async function loadAdminStudentAnswers(examId, studentId) {
    try {
        const data = await apiRequest(`/exams/admin/grading/${examId}/student/${studentId}`);
        populateGradingModal(data);
    } catch (error) {
        console.error('Error loading student answers:', error);
        showToast('Failed to load student answers', 'danger');
    }
}

function populateGradingModal(data) {
    const modal = new bootstrap.Modal(document.getElementById('gradingModal'));
    const modalBody = document.getElementById('gradingModalBody');

    // Filter questions requiring manual grading
    const manualGradingQuestions = data.questions.filter(q => 
        q.question_type === 'SHORT_ANSWER' || q.question_type === 'FILL_BLANKS'
    );

    modalBody.innerHTML = `
        <div class="row mb-3">
            <div class="col-md-6">
                <h6>Student Information</h6>
                <p><strong>Name:</strong> ${data.student.first_name} ${data.student.last_name}</p>
                <p><strong>Email:</strong> ${data.student.email}</p>
                <p><strong>Username:</strong> ${data.student.username}</p>
            </div>
            <div class="col-md-6">
                <h6>Exam Information</h6>
                <p><strong>Exam:</strong> ${data.exam.exam_name}</p>
                <p><strong>Total Marks:</strong> ${data.exam.total_marks}</p>
            </div>
        </div>

        <h6 class="mb-3">Questions Requiring Manual Grading</h6>
        <form id="gradingForm">
            ${manualGradingQuestions.map((question, index) => `
                <div class="card mb-3">
                    <div class="card-header">
                        <strong>Question ${index + 1}</strong> 
                        <span class="badge ${question.question_type === 'SHORT_ANSWER' ? 'bg-primary' : 'bg-secondary'} ms-2">
                            ${question.question_type === 'SHORT_ANSWER' ? 'Short Answer' : 'Fill in the Blanks'}
                        </span>
                        (${question.marks} marks)
                    </div>
                    <div class="card-body">
                        <p class="mb-2"><strong>Question:</strong> ${question.question_text}</p>
                        <p class="mb-2"><strong>Student Answer:</strong> ${question.student_answer || 'Not answered'}</p>
                        <p class="mb-2"><strong>Sample Answer:</strong> ${question.correct_answer || 'Not provided'}</p>
                        <div class="mb-2">
                            <label class="form-label">Marks Awarded:</label>
                            <input type="number" class="form-control" name="marks_${question.id}" min="0" max="${question.marks}" value="${question.marks_obtained || 0}" required>
                        </div>
                        <div class="mb-2">
                            <label class="form-label">Feedback:</label>
                            <textarea class="form-control" name="feedback_${question.id}" rows="2">${question.feedback || ''}</textarea>
                        </div>
                    </div>
                </div>
            `).join('')}
            <input type="hidden" name="exam_id" value="${data.exam.id}">
            <input type="hidden" name="student_id" value="${data.student.id}">
        </form>
    `;

    modal.show();
}

async function submitAdminGrades() {
    try {
        const form = document.getElementById('gradingForm');
        const formData = new FormData(form);

        const examId = formData.get('exam_id');
        const studentId = formData.get('student_id');

        const grades = [];

        // Collect grades for each question using answer.id
        const questions = form.querySelectorAll('[name^="marks_"]');
        questions.forEach(input => {
            const questionId = input.name.replace('marks_', '');
            const marksInput = form.querySelector(`[name="marks_${questionId}"]`);
            const feedbackInput = form.querySelector(`[name="feedback_${questionId}"]`);

            grades.push({
                question_id: questionId,
                marks_obtained: parseFloat(marksInput.value) || 0,
                feedback: feedbackInput ? feedbackInput.value : ''
            });
        });

        await apiRequest(`/exams/admin/grading/${examId}/student/${studentId}`, {
            method: 'POST',
            body: JSON.stringify({ grades })
        });

        // Close modal first
        bootstrap.Modal.getInstance(document.getElementById('gradingModal')).hide();

        // Show success popup
        showToast('Grades submitted successfully');

        // Redirect to reports page after a short delay
        setTimeout(() => {
            showSection('reports');
            // Reload reports to show updated data
            loadReports();
        }, 1500);
    } catch (error) {
        console.error('Error submitting grades:', error);
        // Close modal on error
        bootstrap.Modal.getInstance(document.getElementById('gradingModal')).hide();
        // Show error popup
        showToast(error.message || 'Failed to submit grades', 'danger');
    }
}

function backToPendingGrading() {
    document.getElementById('pendingGradingSection').style.display = 'block';
    document.getElementById('studentsGradingSection').style.display = 'none';
    window.currentGradingExamId = null;
}

function searchGrading() {
    const searchInput = document.getElementById('gradingSearch');
    if (!searchInput) return;

    const searchTerm = searchInput.value.toLowerCase().trim();

    // Determine which table is currently visible
    const pendingSection = document.getElementById('pendingGradingSection');
    const studentsSection = document.getElementById('studentsGradingSection');

    if (pendingSection && pendingSection.style.display !== 'none') {
        // Search in pending grading table
        const pendingTable = document.getElementById('pendingGradingTable');
        if (pendingTable) {
            const rows = pendingTable.querySelectorAll('tr');
            rows.forEach(row => {
                const text = row.textContent.toLowerCase();
                row.style.display = text.includes(searchTerm) ? '' : 'none';
            });
        }
    } else if (studentsSection && studentsSection.style.display !== 'none') {
        // Search in students grading table
        const studentsTable = document.getElementById('studentsGradingTable');
        if (studentsTable) {
            const rows = studentsTable.querySelectorAll('tr');
            rows.forEach(row => {
                const text = row.textContent.toLowerCase();
                row.style.display = text.includes(searchTerm) ? '' : 'none';
            });
        }
    }
}

// ===== SECTION MANAGEMENT =====

function showSection(sectionName) {
    // Hide all sections
    const sections = document.querySelectorAll('.section');
    sections.forEach(section => {
        section.style.display = 'none';
    });
    
    // Show selected section
    const targetSection = document.getElementById(`${sectionName}-section`);
    if (targetSection) {
        targetSection.style.display = 'block';
    }
    
    // Update navigation
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.classList.remove('active');
    });
    
    const activeLink = document.querySelector(`[onclick="showSection('${sectionName}')"]`);
    if (activeLink) {
        activeLink.classList.add('active');
    }
    
    // Load section-specific data
    switch(sectionName) {
        case 'teacher-assignments':
            loadTeacherAssignments();
            break;
        case 'teachers':
            loadPendingTeachers();
            break;
        case 'students':
            loadStudents();
            break;
        case 'users':
            loadUsers();
            break;
        case 'dashboard':
            loadDashboard();
            break;
        // Add other cases as needed
    }
}

// ===== TEACHER ASSIGNMENT MANAGEMENT =====

let allAssignments = [];
let filteredAssignments = [];

// Load teacher assignments
async function loadTeacherAssignments() {
    try {
        console.log('Loading teacher assignments...');
        const response = await apiRequest('/admin/assignments');
        allAssignments = response.assignments || [];
        filteredAssignments = [...allAssignments];
        
        console.log('Loaded assignments:', allAssignments);
        console.log('First assignment sample:', allAssignments[0]);
        renderAssignmentsTable();
        updateAssignmentsCount();
        loadClassFilterOptions();
        
    } catch (error) {
        console.error('Error loading assignments:', error);
        showToast('Failed to load assignments', 'danger');
    }
}

// Render assignments table
function renderAssignmentsTable() {
    const tableBody = document.getElementById('assignmentsTable');
    if (!tableBody) return;
    
    if (filteredAssignments.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="8" class="text-center py-4">
                    <i class="fas fa-users fa-2x text-muted mb-3"></i>
                    <p class="text-muted">No teacher assignments found.</p>
                </td>
            </tr>
        `;
        return;
    }
    
    tableBody.innerHTML = filteredAssignments.map(assignment => `
        <tr>
            <td>
                <div class="d-flex align-items-center">
                    <div class="avatar-sm bg-primary text-white rounded-circle d-flex align-items-center justify-content-center me-2">
                        <i class="fas fa-chalkboard-teacher"></i>
                    </div>
                    <div>
                        <div class="fw-bold">${assignment.first_name || 'Unknown'} ${assignment.last_name || 'Teacher'}</div>
                        <small class="text-muted">ID: ${assignment.teacher_id || 'N/A'}</small>
                    </div>
                </div>
            </td>
            <td>
                <span class="badge bg-info fs-6">${assignment.class_name}</span>
            </td>
            <td>
                ${assignment.semester_name ? `<span class="badge bg-secondary">${assignment.semester_name}</span>` : '<span class="text-muted">Not assigned</span>'}
            </td>
            <td>
                ${assignment.batch_name ? `<span class="badge bg-primary">${assignment.batch_name}</span>` : '<span class="text-muted">Not assigned</span>'}
            </td>
            <td>
                ${assignment.section_name ? `<span class="badge bg-warning text-dark">${assignment.section_name}</span>` : '<span class="text-muted">Not assigned</span>'}
            </td>
            <td>
                <span class="badge ${assignment.is_active ? 'bg-success' : 'bg-danger'}">
                    <i class="fas fa-${assignment.is_active ? 'check-circle' : 'times-circle'} me-1"></i>
                    ${assignment.is_active ? 'Active' : 'Inactive'}
                </span>
            </td>
            <td>
                <small class="text-muted">${new Date(assignment.created_at).toLocaleDateString()}</small>
            </td>
            <td>
                <div class="btn-group" role="group">
                    <button class="btn btn-sm btn-outline-primary" onclick="editAssignment(${assignment.id})" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-${assignment.is_active ? 'warning' : 'success'}" 
                            onclick="toggleAssignmentStatus(${assignment.id}, ${assignment.is_active})" 
                            title="${assignment.is_active ? 'Deactivate' : 'Activate'}">
                        <i class="fas fa-${assignment.is_active ? 'pause' : 'play'}"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteAssignment(${assignment.id})" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

// Update assignments count
function updateAssignmentsCount() {
    const countElement = document.getElementById('assignmentsCount');
    if (countElement) {
        countElement.textContent = `${filteredAssignments.length} assignments`;
    }
}

// Load class filter options
async function loadClassFilterOptions() {
    try {
        const response = await apiRequest('/admin/classes');
        const classFilter = document.getElementById('classFilter');
        if (classFilter) {
            classFilter.innerHTML = '<option value="all">All Classes</option>' +
                response.classes.map(cls => `<option value="${cls.id}">${cls.class_name}</option>`).join('');
        }
    } catch (error) {
        console.error('Error loading classes for filter:', error);
    }
}

// Apply filters
function applyAssignmentFilters() {
    const searchTerm = document.getElementById('assignmentSearchInput').value.toLowerCase();
    const statusFilter = document.getElementById('statusFilter').value;
    const classFilter = document.getElementById('classFilter').value;
    
    filteredAssignments = allAssignments.filter(assignment => {
        const matchesSearch = !searchTerm || 
            assignment.first_name.toLowerCase().includes(searchTerm) ||
            assignment.last_name.toLowerCase().includes(searchTerm) ||
            assignment.class_name.toLowerCase().includes(searchTerm);
        
        const matchesStatus = statusFilter === 'all' || 
            (statusFilter === 'active' && assignment.is_active) ||
            (statusFilter === 'inactive' && !assignment.is_active);
        
        const matchesClass = classFilter === 'all' || 
            assignment.class_id.toString() === classFilter;
        
        return matchesSearch && matchesStatus && matchesClass;
    });
    
    renderAssignmentsTable();
    updateAssignmentsCount();
}

// Show add assignment modal
async function showAddAssignmentModal() {
    document.getElementById('assignmentModalTitle').textContent = 'Add Teacher Assignment';
    document.getElementById('assignmentForm').reset();
    document.getElementById('isActiveCheck').checked = true;
    
    // Load dropdown data
    await loadAssignmentDropdownData();
    
    const modal = new bootstrap.Modal(document.getElementById('assignmentModal'));
    modal.show();
}

// Load dropdown data for assignment form
async function loadAssignmentDropdownData() {
    try {
        // Load teachers
        const teachersResponse = await apiRequest('/admin/teachers');
        const teacherSelect = document.getElementById('teacherSelect');
        teacherSelect.innerHTML = '<option value="">Select Teacher</option>' +
            teachersResponse.teachers.map(teacher => 
                `<option value="${teacher.id}">${teacher.first_name} ${teacher.last_name} (${teacher.teacher_id})</option>`
            ).join('');
        
        // Load classes
        const classesResponse = await apiRequest('/admin/classes');
        const classSelect = document.getElementById('classSelect');
        classSelect.innerHTML = '<option value="">Select Class</option>' +
            classesResponse.classes.map(cls => 
                `<option value="${cls.id}">${cls.class_name}</option>`
            ).join('');
        
        // Load semesters
        const semestersResponse = await apiRequest('/admin/semesters');
        const semesterSelect = document.getElementById('semesterSelect');
        semesterSelect.innerHTML = '<option value="">Select Semester (Optional)</option>' +
            semestersResponse.semesters.map(sem => 
                `<option value="${sem.id}">${sem.semester_name}</option>`
            ).join('');
        
        // Load batches
        const batchesResponse = await apiRequest('/admin/batches');
        const batchSelect = document.getElementById('batchSelect');
        batchSelect.innerHTML = '<option value="">Select Batch (Optional)</option>' +
            batchesResponse.batches.map(batch => 
                `<option value="${batch.id}">${batch.batch_name}</option>`
            ).join('');
        
        // Load sections as checkboxes
        const sectionsResponse = await apiRequest('/admin/sections');
        const sectionCheckboxes = document.getElementById('sectionCheckboxes');
        sectionCheckboxes.innerHTML = '<small class="text-muted">Select multiple sections if needed</small>' +
            sectionsResponse.sections.map(section => 
                `<div class="form-check">
                    <input class="form-check-input section-checkbox" type="checkbox" value="${section.id}" id="section_${section.id}">
                    <label class="form-check-label" for="section_${section.id}">
                        ${section.section_name}
                    </label>
                </div>`
            ).join('');
        
    } catch (error) {
        console.error('Error loading dropdown data:', error);
        showToast('Failed to load form data', 'danger');
    }
}

// Save assignment
async function saveAssignment() {
    const form = document.getElementById('assignmentForm');
    const formData = new FormData(form);
    
    // Get selected sections
    const selectedSections = Array.from(document.querySelectorAll('.section-checkbox:checked'))
        .map(checkbox => checkbox.value);
    
    const assignmentData = {
        teacherId: document.getElementById('teacherSelect').value,
        classId: document.getElementById('classSelect').value,
        semesterId: document.getElementById('semesterSelect').value || null,
        batchId: document.getElementById('batchSelect').value || null,
        sectionIds: selectedSections.length > 0 ? selectedSections : null,
        isActive: document.getElementById('isActiveCheck').checked
    };
    
    // Validation
    if (!assignmentData.teacherId || !assignmentData.classId) {
        showToast('Please select both Teacher and Class', 'warning');
        return;
    }
    
    try {
        const response = await apiRequest('/admin/assignments', {
            method: 'POST',
            body: JSON.stringify(assignmentData)
        });
        
        showToast('Assignment created successfully!', 'success');
        
        // Close modal and refresh data
        const modal = bootstrap.Modal.getInstance(document.getElementById('assignmentModal'));
        modal.hide();
        
        await loadTeacherAssignments();
        
    } catch (error) {
        console.error('Error saving assignment:', error);
        showToast(error.message || 'Failed to save assignment', 'danger');
    }
}

// Edit assignment
async function editAssignment(assignmentId) {
    const assignment = allAssignments.find(a => a.id === assignmentId);
    if (!assignment) return;
    
    document.getElementById('assignmentModalTitle').textContent = 'Edit Teacher Assignment';
    
    // Populate form
    document.getElementById('teacherSelect').value = assignment.teacher_id;
    document.getElementById('classSelect').value = assignment.class_id;
    document.getElementById('semesterSelect').value = assignment.semester_id || '';
    document.getElementById('batchSelect').value = assignment.batch_id || '';
    document.getElementById('isActiveCheck').checked = assignment.is_active;
    
    // Handle sections (will be set after loading dropdown data)
    window.currentAssignmentSections = assignment.section_id ? [assignment.section_id] : [];
    
    // Store assignment ID for update
    document.getElementById('assignmentForm').dataset.assignmentId = assignmentId;
    
    // Load dropdown data
    await loadAssignmentDropdownData();
    
    // Set values again after loading
    document.getElementById('teacherSelect').value = assignment.teacher_id;
    document.getElementById('classSelect').value = assignment.class_id;
    document.getElementById('semesterSelect').value = assignment.semester_id || '';
    document.getElementById('batchSelect').value = assignment.batch_id || '';
    document.getElementById('isActiveCheck').checked = assignment.is_active;
    
    // Set section checkboxes
    if (window.currentAssignmentSections) {
        document.querySelectorAll('.section-checkbox').forEach(checkbox => {
            checkbox.checked = window.currentAssignmentSections.includes(checkbox.value);
        });
    }
    
    const modal = new bootstrap.Modal(document.getElementById('assignmentModal'));
    modal.show();
}

// Toggle assignment status
async function toggleAssignmentStatus(assignmentId, currentStatus) {
    try {
        await apiRequest(`/admin/assignments/${assignmentId}`, {
            method: 'PUT',
            body: JSON.stringify({ isActive: !currentStatus })
        });
        
        showToast(`Assignment ${!currentStatus ? 'activated' : 'deactivated'} successfully!`, 'success');
        await loadTeacherAssignments();
        
    } catch (error) {
        console.error('Error toggling assignment status:', error);
        showToast('Failed to update assignment status', 'danger');
    }
}

// Delete assignment
async function deleteAssignment(assignmentId) {
    if (!confirm('Are you sure you want to delete this assignment?')) return;
    
    try {
        await apiRequest(`/admin/assignments/${assignmentId}`, {
            method: 'DELETE'
        });
        
        showToast('Assignment deleted successfully!', 'success');
        await loadTeacherAssignments();
        
    } catch (error) {
        console.error('Error deleting assignment:', error);
        showToast('Failed to delete assignment', 'danger');
    }
}

// Show toast notification
function showToast(message, type = 'info') {
    // Create toast element
    const toast = document.createElement('div');
    toast.className = `toast align-items-center text-white bg-${type} border-0`;
    toast.setAttribute('role', 'alert');
    toast.innerHTML = `
        <div class="d-flex">
            <div class="toast-body">${message}</div>
            <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
        </div>
    `;
    
    // Add to container
    let container = document.getElementById('toastContainer');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toastContainer';
        container.className = 'toast-container position-fixed top-0 end-0 p-3';
        container.style.zIndex = '9999';
        document.body.appendChild(container);
    }
    
    container.appendChild(toast);
    
    // Show toast
    const bsToast = new bootstrap.Toast(toast);
    bsToast.show();
    
    // Remove after hiding
    toast.addEventListener('hidden.bs.toast', () => {
        toast.remove();
    });
}

// Create quiz with existing questions
function createQuizWithExistingQuestions() {
    // Clear any previously selected questions
    localStorage.removeItem('selectedQuizQuestions');
    
    // Navigate to question bank with quiz creation mode
    window.location.href = 'question-bank.html?fromQuiz=true';
}