// Admin Settings JavaScript
document.addEventListener('DOMContentLoaded', function() {
    // Initialize the page
    initializePage();

    // Load initial data
    loadAllData();
});

// Initialize page
function initializePage() {
    // Check authentication
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = 'login.html';
        return;
    }

    // Set user name and enforce role guard (Admins only)
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    document.getElementById('userName').textContent = user.firstName + ' ' + user.lastName || 'Admin';
    if (user.role && user.role !== 'Admin') {
        // Non-admins should not use admin settings; redirect to their dashboard
        window.location.href = user.role === 'Teacher' ? 'teacher-dashboard.html' : 'index.html';
        return;
    }

    // Initialize tooltips
    const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
    tooltipTriggerList.map(function (tooltipTriggerEl) {
        return new bootstrap.Tooltip(tooltipTriggerEl);
    });

    // Handle URL hash for tab activation
    handleUrlHash();
}

// Load all data for all tabs
function loadAllData() {
    loadClasses();
    loadSemesters();
    loadBatches();
    loadSections();
    loadDepartments();
    loadQualifications();
    loadExams();
    loadAssignments();
}

// ===== CLASSES MANAGEMENT =====

async function loadClasses() {
    try {
        const response = await fetch('/api/admin/classes', {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        if (response.ok) {
            const data = await response.json();
            displayClasses(data.classes);
        } else {
            showAlert('Failed to load classes', 'danger');
        }
    } catch (error) {
        console.error('Load classes error:', error);
        showAlert('Error loading classes', 'danger');
    }
}

function displayClasses(classes) {
    const tbody = document.querySelector('#classesTable tbody');
    tbody.innerHTML = '';

    classes.forEach(cls => {
        const row = `
            <tr>
                <td>${cls.class_name}</td>
                <td>${cls.description || '-'}</td>
                <td>${new Date(cls.created_at).toLocaleDateString()}</td>
                <td>
                    <button class="btn btn-sm btn-outline-primary me-1" onclick="editClass(${cls.id}, '${cls.class_name}', '${cls.description || ''}')">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteClass(${cls.id}, '${cls.class_name}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
        tbody.innerHTML += row;
    });
}

function showAddClassModal() {
    showModal('Add Class', `
        <form id="classForm">
            <div class="mb-3">
                <label for="className" class="form-label">Class Name *</label>
                <input type="text" class="form-control" id="className" required>
            </div>
            <div class="mb-3">
                <label for="classDescription" class="form-label">Description</label>
                <textarea class="form-control" id="classDescription" rows="3"></textarea>
            </div>
        </form>
    `, 'Save Class', () => saveClass());
}

function editClass(id, name, description) {
    showModal('Edit Class', `
        <form id="classForm">
            <input type="hidden" id="classId" value="${id}">
            <div class="mb-3">
                <label for="className" class="form-label">Class Name *</label>
                <input type="text" class="form-control" id="className" value="${name}" required>
            </div>
            <div class="mb-3">
                <label for="classDescription" class="form-label">Description</label>
                <textarea class="form-control" id="classDescription" rows="3">${description}</textarea>
            </div>
        </form>
    `, 'Update Class', () => updateClass(id));
}

async function saveClass() {
    const className = document.getElementById('className').value;
    const description = document.getElementById('classDescription').value;

    try {
        const response = await fetch('/api/admin/classes', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ className, description })
        });

        if (response.ok) {
            showAlert('Class created successfully', 'success');
            loadClasses();
            closeModal();
        } else {
            const error = await response.json();
            showAlert(error.error || 'Failed to create class', 'danger');
        }
    } catch (error) {
        console.error('Save class error:', error);
        showAlert('Error creating class', 'danger');
    }
}

async function updateClass(id) {
    const className = document.getElementById('className').value;
    const description = document.getElementById('classDescription').value;

    try {
        const response = await fetch(`/api/admin/classes/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ className, description })
        });

        if (response.ok) {
            showAlert('Class updated successfully', 'success');
            loadClasses();
            closeModal();
        } else {
            const error = await response.json();
            showAlert(error.error || 'Failed to update class', 'danger');
        }
    } catch (error) {
        console.error('Update class error:', error);
        showAlert('Error updating class', 'danger');
    }
}

async function deleteClass(id, name) {
    if (!confirm(`Are you sure you want to delete "${name}"?`)) {
        return;
    }

    try {
        const response = await fetch(`/api/admin/classes/${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        if (response.ok) {
            showAlert('Class deleted successfully', 'success');
            loadClasses();
        } else {
            const error = await response.json();
            showAlert(error.error || 'Failed to delete class', 'danger');
        }
    } catch (error) {
        console.error('Delete class error:', error);
        showAlert('Error deleting class', 'danger');
    }
}

// ===== SEMESTERS MANAGEMENT =====

async function loadSemesters() {
    try {
        const response = await fetch('/api/admin/semesters', {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        if (response.ok) {
            const data = await response.json();
            displaySemesters(data.semesters);
        } else {
            showAlert('Failed to load semesters', 'danger');
        }
    } catch (error) {
        console.error('Load semesters error:', error);
        showAlert('Error loading semesters', 'danger');
    }
}

function displaySemesters(semesters) {
    const tbody = document.querySelector('#semestersTable tbody');
    tbody.innerHTML = '';

    semesters.forEach(sem => {
        const row = `
            <tr>
                <td>${sem.semester_name}</td>
                <td>${sem.description || '-'}</td>
                <td>${new Date(sem.created_at).toLocaleDateString()}</td>
                <td>
                    <button class="btn btn-sm btn-outline-primary me-1" onclick="editSemester(${sem.id}, '${sem.semester_name}', '${sem.description || ''}')">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteSemester(${sem.id}, '${sem.semester_name}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
        tbody.innerHTML += row;
    });
}

function showAddSemesterModal() {
    showModal('Add Semester', `
        <form id="semesterForm">
            <div class="mb-3">
                <label for="semesterName" class="form-label">Semester Name *</label>
                <input type="text" class="form-control" id="semesterName" required>
            </div>
            <div class="mb-3">
                <label for="semesterDescription" class="form-label">Description</label>
                <textarea class="form-control" id="semesterDescription" rows="3"></textarea>
            </div>
        </form>
    `, 'Save Semester', () => saveSemester());
}

function editSemester(id, name, description) {
    showModal('Edit Semester', `
        <form id="semesterForm">
            <input type="hidden" id="semesterId" value="${id}">
            <div class="mb-3">
                <label for="semesterName" class="form-label">Semester Name *</label>
                <input type="text" class="form-control" id="semesterName" value="${name}" required>
            </div>
            <div class="mb-3">
                <label for="semesterDescription" class="form-label">Description</label>
                <textarea class="form-control" id="semesterDescription" rows="3">${description}</textarea>
            </div>
        </form>
    `, 'Update Semester', () => updateSemester(id));
}

async function saveSemester() {
    const semesterName = document.getElementById('semesterName').value;
    const description = document.getElementById('semesterDescription').value;

    try {
        const response = await fetch('/api/admin/semesters', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ semesterName, description })
        });

        if (response.ok) {
            showAlert('Semester created successfully', 'success');
            loadSemesters();
            closeModal();
        } else {
            const error = await response.json();
            showAlert(error.error || 'Failed to create semester', 'danger');
        }
    } catch (error) {
        console.error('Save semester error:', error);
        showAlert('Error creating semester', 'danger');
    }
}

async function updateSemester(id) {
    const semesterName = document.getElementById('semesterName').value;
    const description = document.getElementById('semesterDescription').value;

    try {
        const response = await fetch(`/api/admin/semesters/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ semesterName, description })
        });

        if (response.ok) {
            showAlert('Semester updated successfully', 'success');
            loadSemesters();
            closeModal();
        } else {
            const error = await response.json();
            showAlert(error.error || 'Failed to update semester', 'danger');
        }
    } catch (error) {
        console.error('Update semester error:', error);
        showAlert('Error updating semester', 'danger');
    }
}

async function deleteSemester(id, name) {
    if (!confirm(`Are you sure you want to delete "${name}"?`)) {
        return;
    }

    try {
        const response = await fetch(`/api/admin/semesters/${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        if (response.ok) {
            showAlert('Semester deleted successfully', 'success');
            loadSemesters();
        } else {
            const error = await response.json();
            showAlert(error.error || 'Failed to delete semester', 'danger');
        }
    } catch (error) {
        console.error('Delete semester error:', error);
        showAlert('Error deleting semester', 'danger');
    }
}

// ===== BATCHES MANAGEMENT =====

async function loadBatches() {
    try {
        const response = await fetch('/api/admin/batches', {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        if (response.ok) {
            const data = await response.json();
            displayBatches(data.batches);
        } else {
            showAlert('Failed to load batches', 'danger');
        }
    } catch (error) {
        console.error('Load batches error:', error);
        showAlert('Error loading batches', 'danger');
    }
}

function displayBatches(batches) {
    const tbody = document.querySelector('#batchesTable tbody');
    tbody.innerHTML = '';

    batches.forEach(batch => {
        const row = `
            <tr>
                <td>${batch.batch_name}</td>
                <td>${batch.academic_year}</td>
                <td>${batch.description || '-'}</td>
                <td>${new Date(batch.created_at).toLocaleDateString()}</td>
                <td>
                    <button class="btn btn-sm btn-outline-primary me-1" onclick="editBatch(${batch.id}, '${batch.batch_name}', ${batch.academic_year}, '${batch.description || ''}')">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteBatch(${batch.id}, '${batch.batch_name}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
        tbody.innerHTML += row;
    });
}

function showAddBatchModal() {
    showModal('Add Batch', `
        <form id="batchForm">
            <div class="mb-3">
                <label for="batchName" class="form-label">Batch *</label>
                <input type="text" class="form-control" id="batchName" required>
            </div>
            <div class="mb-3">
                <label for="academicYear" class="form-label">Academic Year *</label>
                <select class="form-control" id="academicYear" required></select>
            </div>
            <div class="mb-3">
                <label for="batchDescription" class="form-label">Description</label>
                <textarea class="form-control" id="batchDescription" rows="3"></textarea>
            </div>
        </form>
    `, 'Save Batch', () => saveBatch());
    populateAcademicYearSelect();
}

function editBatch(id, name, year, description) {
    // Parse start year from batch name (e.g., "2025-2026" -> 2025)
    let startYear = year;
    if (typeof name === 'string' && /^\d{4}-\d{4}$/.test(name)) {
        startYear = name.split('-')[0];
    }
    showModal('Edit Batch', `
        <form id="batchForm">
            <input type="hidden" id="batchId" value="${id}">
            <div class="mb-3">
                <label for="batchName" class="form-label">Batch *</label>
                <input type="text" class="form-control" id="batchName" required readonly>
            </div>
            <div class="mb-3">
                <label for="academicYear" class="form-label">Academic Year *</label>
                <select class="form-control" id="academicYear" required></select>
            </div>
            <div class="mb-3">
                <label for="batchDescription" class="form-label">Description</label>
                <textarea class="form-control" id="batchDescription" rows="3">${description}</textarea>
            </div>
        </form>
    `, 'Update Batch', () => updateBatch(id));
    populateAcademicYearSelect(startYear);
    document.getElementById('batchName').value = formatBatchRange(startYear);
    document.getElementById('academicYear').addEventListener('change', function() {
        document.getElementById('batchName').value = formatBatchRange(this.value);
    });
}

async function saveBatch() {
    const startYear = document.getElementById('academicYear').value;
    const batchName = document.getElementById('batchName').value.trim();
    const academicYear = startYear; // Send only the start year for DB
    const description = document.getElementById('batchDescription').value;

    try {
        const response = await fetch('/api/admin/batches', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ batchName, academicYear, description })
        });

        if (response.ok) {
            showAlert('Batch created successfully', 'success');
            loadBatches();
            closeModal();
        } else {
            const error = await response.json();
            showAlert(error.error || 'Failed to create batch', 'danger');
        }
    } catch (error) {
        console.error('Save batch error:', error);
        showAlert('Error creating batch', 'danger');
    }
}

async function updateBatch(id) {
    const startYear = document.getElementById('academicYear').value;
    const batchName = document.getElementById('batchName').value.trim(); // Use actual field value
    const academicYear = startYear; // Send only the start year for DB
    const description = document.getElementById('batchDescription').value;

    try {
        const response = await fetch(`/api/admin/batches/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ batchName, academicYear, description })
        });

        if (response.ok) {
            showAlert('Batch updated successfully', 'success');
            loadBatches();
            closeModal();
        } else {
            const error = await response.json();
            showAlert(error.error || 'Failed to update batch', 'danger');
        }
    } catch (error) {
        console.error('Update batch error:', error);
        showAlert('Error updating batch', 'danger');
    }
}
// Helper to format batch range as YYYY-YYYY
function formatBatchRange(year) {
    const startYear = parseInt(year);
    if (isNaN(startYear)) return '';
    return `${startYear}-${startYear + 1}`;
}

// Helper to populate academic year select (e.g., 2025, 2026, ...)
function populateAcademicYearSelect(selectedYear) {
    const select = document.getElementById('academicYear');
    select.innerHTML = '';
    const currentYear = new Date().getFullYear();
    for (let y = currentYear; y <= currentYear + 5; y++) {
        const option = document.createElement('option');
        option.value = y;
        option.textContent = y;
        if (selectedYear && parseInt(selectedYear) === y) option.selected = true;
        select.appendChild(option);
    }
    // Set batchName field on initial load
    const batchNameInput = document.getElementById('batchName');
    if (batchNameInput) batchNameInput.value = formatBatchRange(select.value);
}

async function deleteBatch(id, name) {
    if (!confirm(`Are you sure you want to delete "${name}"?`)) {
        return;
    }

    try {
        const response = await fetch(`/api/admin/batches/${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        if (response.ok) {
            showAlert('Batch deleted successfully', 'success');
            loadBatches();
        } else {
            const error = await response.json();
            showAlert(error.error || 'Failed to delete batch', 'danger');
        }
    } catch (error) {
        console.error('Delete batch error:', error);
        showAlert('Error deleting batch', 'danger');
    }
}

// ===== SECTIONS MANAGEMENT =====

async function loadSections() {
    try {
        const response = await fetch('/api/admin/sections', {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        if (response.ok) {
            const data = await response.json();
            displaySections(data.sections);
        } else {
            showAlert('Failed to load sections', 'danger');
        }
    } catch (error) {
        console.error('Load sections error:', error);
        showAlert('Error loading sections', 'danger');
    }
}

function displaySections(sections) {
    const tbody = document.querySelector('#sectionsTable tbody');
    tbody.innerHTML = '';

    sections.forEach(section => {
        const row = `
            <tr>
                <td>${section.section_name}</td>
                <td>${section.description || '-'}</td>
                <td>${new Date(section.created_at).toLocaleDateString()}</td>
                <td>
                    <button class="btn btn-sm btn-outline-primary me-1" onclick="editSection(${section.id}, '${section.section_name}', '${section.description || ''}')">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteSection(${section.id}, '${section.section_name}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
        tbody.innerHTML += row;
    });
}

function showAddSectionModal() {
    showModal('Add Section', `
        <form id="sectionForm">
            <div class="mb-3">
                <label for="sectionName" class="form-label">Section Name *</label>
                <input type="text" class="form-control" id="sectionName" required>
            </div>
            <div class="mb-3">
                <label for="sectionDescription" class="form-label">Description</label>
                <textarea class="form-control" id="sectionDescription" rows="3"></textarea>
            </div>
        </form>
    `, 'Save Section', () => saveSection());
}

function editSection(id, name, description) {
    showModal('Edit Section', `
        <form id="sectionForm">
            <input type="hidden" id="sectionId" value="${id}">
            <div class="mb-3">
                <label for="sectionName" class="form-label">Section Name *</label>
                <input type="text" class="form-control" id="sectionName" value="${name}" required>
            </div>
            <div class="mb-3">
                <label for="sectionDescription" class="form-label">Description</label>
                <textarea class="form-control" id="sectionDescription" rows="3">${description}</textarea>
            </div>
        </form>
    `, 'Update Section', () => updateSection(id));
}

async function saveSection() {
    const sectionName = document.getElementById('sectionName').value;
    const description = document.getElementById('sectionDescription').value;

    try {
        const response = await fetch('/api/admin/sections', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ sectionName, description })
        });

        if (response.ok) {
            showAlert('Section created successfully', 'success');
            loadSections();
            closeModal();
        } else {
            const error = await response.json();
            showAlert(error.error || 'Failed to create section', 'danger');
        }
    } catch (error) {
        console.error('Save section error:', error);
        showAlert('Error creating section', 'danger');
    }
}

async function updateSection(id) {
    const sectionName = document.getElementById('sectionName').value;
    const description = document.getElementById('sectionDescription').value;

    try {
        const response = await fetch(`/api/admin/sections/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ sectionName, description })
        });

        if (response.ok) {
            showAlert('Section updated successfully', 'success');
            loadSections();
            closeModal();
        } else {
            const error = await response.json();
            showAlert(error.error || 'Failed to update section', 'danger');
        }
    } catch (error) {
        console.error('Update section error:', error);
        showAlert('Error updating section', 'danger');
    }
}

async function deleteSection(id, name) {
    if (!confirm(`Are you sure you want to delete "${name}"?`)) {
        return;
    }

    try {
        const response = await fetch(`/api/admin/sections/${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        if (response.ok) {
            showAlert('Section deleted successfully', 'success');
            loadSections();
        } else {
            const error = await response.json();
            showAlert(error.error || 'Failed to delete section', 'danger');
        }
    } catch (error) {
        console.error('Delete section error:', error);
        showAlert('Error deleting section', 'danger');
    }
}

// ===== DEPARTMENTS MANAGEMENT =====

async function loadDepartments() {
    try {
        const response = await fetch('/api/admin/departments', {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        if (response.ok) {
            const data = await response.json();
            displayDepartments(data.departments);
        } else {
            showAlert('Failed to load departments', 'danger');
        }
    } catch (error) {
        console.error('Load departments error:', error);
        showAlert('Error loading departments', 'danger');
    }
}

function displayDepartments(departments) {
    const tbody = document.querySelector('#departmentsTable tbody');
    tbody.innerHTML = '';

    departments.forEach(dept => {
        const row = `
            <tr>
                <td>${dept.department_name}</td>
                <td>${dept.description || '-'}</td>
                <td>${new Date(dept.created_at).toLocaleDateString()}</td>
                <td>
                    <button class="btn btn-sm btn-outline-primary me-1" onclick="editDepartment(${dept.id}, '${dept.department_name}', '${dept.description || ''}')">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteDepartment(${dept.id}, '${dept.department_name}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
        tbody.innerHTML += row;
    });
}

function showAddDepartmentModal() {
    showModal('Add Department', `
        <form id="departmentForm">
            <div class="mb-3">
                <label for="departmentName" class="form-label">Department Name *</label>
                <input type="text" class="form-control" id="departmentName" required>
            </div>
            <div class="mb-3">
                <label for="departmentDescription" class="form-label">Description</label>
                <textarea class="form-control" id="departmentDescription" rows="3"></textarea>
            </div>
        </form>
    `, 'Save Department', () => saveDepartment());
}

function editDepartment(id, name, description) {
    showModal('Edit Department', `
        <form id="departmentForm">
            <input type="hidden" id="departmentId" value="${id}">
            <div class="mb-3">
                <label for="departmentName" class="form-label">Department Name *</label>
                <input type="text" class="form-control" id="departmentName" value="${name}" required>
            </div>
            <div class="mb-3">
                <label for="departmentDescription" class="form-label">Description</label>
                <textarea class="form-control" id="departmentDescription" rows="3">${description}</textarea>
            </div>
        </form>
    `, 'Update Department', () => updateDepartment(id));
}

async function saveDepartment() {
    const departmentName = document.getElementById('departmentName').value;
    const description = document.getElementById('departmentDescription').value;

    try {
        const response = await fetch('/api/admin/departments', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ departmentName, description })
        });

        if (response.ok) {
            showAlert('Department created successfully', 'success');
            loadDepartments();
            closeModal();
        } else {
            const error = await response.json();
            showAlert(error.error || 'Failed to create department', 'danger');
        }
    } catch (error) {
        console.error('Save department error:', error);
        showAlert('Error creating department', 'danger');
    }
}

async function updateDepartment(id) {
    const departmentName = document.getElementById('departmentName').value;
    const description = document.getElementById('departmentDescription').value;

    try {
        const response = await fetch(`/api/admin/departments/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ departmentName, description })
        });

        if (response.ok) {
            showAlert('Department updated successfully', 'success');
            loadDepartments();
            closeModal();
        } else {
            const error = await response.json();
            showAlert(error.error || 'Failed to update department', 'danger');
        }
    } catch (error) {
        console.error('Update department error:', error);
        showAlert('Error updating department', 'danger');
    }
}

async function deleteDepartment(id, name) {
    if (!confirm(`Are you sure you want to delete "${name}"?`)) {
        return;
    }

    try {
        const response = await fetch(`/api/admin/departments/${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        if (response.ok) {
            showAlert('Department deleted successfully', 'success');
            loadDepartments();
        } else {
            const error = await response.json();
            showAlert(error.error || 'Failed to delete department', 'danger');
        }
    } catch (error) {
        console.error('Delete department error:', error);
        showAlert('Error deleting department', 'danger');
    }
}

// ===== QUALIFICATIONS MANAGEMENT =====

async function loadQualifications() {
    try {
        const response = await fetch('/api/admin/qualifications', {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        if (response.ok) {
            const data = await response.json();
            displayQualifications(data.qualifications);
        } else {
            showAlert('Failed to load qualifications', 'danger');
        }
    } catch (error) {
        console.error('Load qualifications error:', error);
        showAlert('Error loading qualifications', 'danger');
    }
}

function displayQualifications(qualifications) {
    const tbody = document.querySelector('#qualificationsTable tbody');
    tbody.innerHTML = '';

    qualifications.forEach(qual => {
        const row = `
            <tr>
                <td>${qual.qualification_name}</td>
                <td>${qual.description || '-'}</td>
                <td>${new Date(qual.created_at).toLocaleDateString()}</td>
                <td>
                    <button class="btn btn-sm btn-outline-primary me-1" onclick="editQualification(${qual.id}, '${qual.qualification_name}', '${qual.description || ''}')">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteQualification(${qual.id}, '${qual.qualification_name}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
        tbody.innerHTML += row;
    });
}

function showAddQualificationModal() {
    showModal('Add Qualification', `
        <form id="qualificationForm">
            <div class="mb-3">
                <label for="qualificationName" class="form-label">Qualification Name *</label>
                <input type="text" class="form-control" id="qualificationName" required>
            </div>
            <div class="mb-3">
                <label for="qualificationDescription" class="form-label">Description</label>
                <textarea class="form-control" id="qualificationDescription" rows="3"></textarea>
            </div>
        </form>
    `, 'Save Qualification', () => saveQualification());
}

function editQualification(id, name, description) {
    showModal('Edit Qualification', `
        <form id="qualificationForm">
            <input type="hidden" id="qualificationId" value="${id}">
            <div class="mb-3">
                <label for="qualificationName" class="form-label">Qualification Name *</label>
                <input type="text" class="form-control" id="qualificationName" value="${name}" required>
            </div>
            <div class="mb-3">
                <label for="qualificationDescription" class="form-label">Description</label>
                <textarea class="form-control" id="qualificationDescription" rows="3">${description}</textarea>
            </div>
        </form>
    `, 'Update Qualification', () => updateQualification(id));
}

async function saveQualification() {
    const qualificationName = document.getElementById('qualificationName').value;
    const description = document.getElementById('qualificationDescription').value;

    try {
        const response = await fetch('/api/admin/qualifications', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ qualificationName, description })
        });

        if (response.ok) {
            showAlert('Qualification created successfully', 'success');
            loadQualifications();
            closeModal();
        } else {
            const error = await response.json();
            showAlert(error.error || 'Failed to create qualification', 'danger');
        }
    } catch (error) {
        console.error('Save qualification error:', error);
        showAlert('Error creating qualification', 'danger');
    }
}

async function updateQualification(id) {
    const qualificationName = document.getElementById('qualificationName').value;
    const description = document.getElementById('qualificationDescription').value;

    try {
        const response = await fetch(`/api/admin/qualifications/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ qualificationName, description })
        });

        if (response.ok) {
            showAlert('Qualification updated successfully', 'success');
            loadQualifications();
            closeModal();
        } else {
            const error = await response.json();
            showAlert(error.error || 'Failed to update qualification', 'danger');
        }
    } catch (error) {
        console.error('Update qualification error:', error);
        showAlert('Error updating qualification', 'danger');
    }
}

async function deleteQualification(id, name) {
    if (!confirm(`Are you sure you want to delete "${name}"?`)) {
        return;
    }

    try {
        const response = await fetch(`/api/admin/qualifications/${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        if (response.ok) {
            showAlert('Qualification deleted successfully', 'success');
            loadQualifications();
        } else {
            const error = await response.json();
            showAlert(error.error || 'Failed to delete qualification', 'danger');
        }
    } catch (error) {
        console.error('Delete qualification error:', error);
        showAlert('Error deleting qualification', 'danger');
    }
}

// ===== EXAMS MANAGEMENT =====

async function loadExams() {
    try {
        const response = await fetch('/api/admin/exams', {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        if (response.ok) {
            const data = await response.json();
            console.log('Exams API response:', data); // Debug log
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
    const tbody = document.querySelector('#examsTable tbody');
    if (!tbody) {
        console.error('Exams table tbody not found');
        return;
    }

    tbody.innerHTML = '';

    if (!exams || !Array.isArray(exams)) {
        console.warn('Invalid exams data:', exams);
        return;
    }

    exams.forEach(exam => {
        try {
            // Add null checks for exam properties
            if (!exam || typeof exam !== 'object') {
                console.warn('Invalid exam object:', exam);
                return;
            }

            const status = getExamStatusBadge(exam);
            const startTime = exam.start_time ? new Date(exam.start_time).toLocaleString() : 'N/A';
            const endTime = exam.end_time ? new Date(exam.end_time).toLocaleString() : 'N/A';

            // Handle creator name - use creatorName from backend
            const teacherName = exam.creatorName || 'Unknown Creator';

            const publishButton = exam.is_published
                ? `<button class="btn btn-sm btn-outline-secondary me-1" onclick="unpublishExam(${exam.id || ''}, '${(exam.exam_name || '').replace(/'/g, "\\'")}')" title="Unpublish Exam">
                    <i class="fas fa-eye-slash"></i>
                   </button>`
                : `<button class="btn btn-sm btn-outline-success me-1" onclick="publishExam(${exam.id || ''}, '${(exam.exam_name || '').replace(/'/g, "\\'")}')" title="Publish Exam">
                    <i class="fas fa-eye"></i>
                   </button>`;

            const row = `
                <tr>
                    <td>${exam.exam_name || 'N/A'}</td>
                    <td>${teacherName}</td>
                    <td>${exam.duration_minutes || 0} min</td>
                    <td>${exam.total_marks || 0}</td>
                    <td>${status}</td>
                    <td>${startTime}</td>
                        <td>
                            <button class="btn btn-sm btn-outline-danger" onclick="deleteExam(${exam.id || ''}, '${(exam.exam_name || '').replace(/'/g, "\\'")}')" title="Delete Exam">
                                <i class="fas fa-trash"></i>
                            </button>
                        </td>
                </tr>
            `;
            tbody.innerHTML += row;
        } catch (error) {
            console.error('Error displaying exam:', exam, error);
        }
    });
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
    window.location.href = 'question-bank.html?fromQuiz=true';
}

let selectedQuizQuestions = [];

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
                            <i class="fas ${isSelected ? 'fa-times' : 'fa-plus'} me-1"></i>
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

function createSelectedQuestionCard(question) {
    const typeBadge = getTypeBadge(question.question_type);
    
    return `
        <div class="card mb-2 border-success">
            <div class="card-body p-3">
                <div class="row align-items-center">
                    <div class="col-md-6">
                        <div class="d-flex align-items-center mb-2">
                            ${typeBadge}
                            <span class="badge bg-primary ms-2">${question.selectedMarks || question.marks} marks</span>
                        </div>
                        <p class="mb-1"><strong>Question:</strong> ${question.question_text.substring(0, 100)}${question.question_text.length > 100 ? '...' : ''}</p>
                    </div>
                    <div class="col-md-3">
                        <label class="form-label small">CLO:</label>
                        <select class="form-select form-select-sm" onchange="updateSelectedQuestionClo(${question.id}, this.value)">
                            <option value="">Select CLO</option>
                            <option value="1" ${question.selectedClo == 1 ? 'selected' : ''}>CLO 1</option>
                            <option value="2" ${question.selectedClo == 2 ? 'selected' : ''}>CLO 2</option>
                            <option value="3" ${question.selectedClo == 3 ? 'selected' : ''}>CLO 3</option>
                        </select>
                    </div>
                    <div class="col-md-2">
                        <label class="form-label small">Marks:</label>
                        <input type="number" class="form-control form-control-sm" 
                               value="${question.selectedMarks || question.marks}" 
                               min="0" step="0.5"
                               onchange="updateSelectedQuestionMarks(${question.id}, this.value)">
                    </div>
                    <div class="col-md-1">
                        <button type="button" class="btn btn-sm btn-outline-danger" onclick="removeSelectedQuestion(${question.id})">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function updateSelectedQuestionClo(questionId, cloValue) {
    const question = selectedQuizQuestions.find(q => q.id === questionId);
    if (question) {
        question.selectedClo = cloValue ? parseInt(cloValue) : null;
    }
}

function updateSelectedQuestionMarks(questionId, marksValue) {
    const question = selectedQuizQuestions.find(q => q.id === questionId);
    if (question) {
        question.selectedMarks = parseFloat(marksValue) || 0;
        
        // Refresh all question cards to update the UI
        loadQuizQuestionsByType('MCQ');
        loadQuizQuestionsByType('FILL_BLANKS');
        loadQuizQuestionsByType('TRUE_FALSE');
        loadQuizQuestionsByType('SHORT_ANSWER');
        
        updateQuizSelectedQuestionsSummary();
    }
}

function removeSelectedQuestion(questionId) {
    const existingIndex = selectedQuizQuestions.findIndex(q => q.id === questionId);
    if (existingIndex >= 0) {
        selectedQuizQuestions.splice(existingIndex, 1);
        
        // Refresh all question cards to update the UI
        loadQuizQuestionsByType('MCQ');
        loadQuizQuestionsByType('FILL_BLANKS');
        loadQuizQuestionsByType('TRUE_FALSE');
        loadQuizQuestionsByType('SHORT_ANSWER');
        
        updateQuizSelectedQuestionsSummary();
    }
}

async function saveQuizWithExistingQuestions() {
    try {
        const examName = document.getElementById('quizExamName').value.trim();
        if (!examName) {
            showToast('Please enter a quiz name', 'warning');
            return;
        }

        if (selectedQuizQuestions.length === 0) {
            showToast('Please select at least one question', 'warning');
            return;
        }

        const quizData = {
            examName: examName,
            totalMarks: parseInt(document.getElementById('quizTotalMarks').value) || 0,
            sections: [{
                section_name: 'DEFAULT',
                questions: selectedQuizQuestions.map(q => ({
                    question_text: q.question_text,
                    question_type: q.question_type,
                    marks: parseFloat(q.selectedMarks || q.marks),
                    correct_answer: q.correct_answer,
                    clo_number: q.selectedClo || q.clo_number || null,
                    option_a: q.options?.option_a || '',
                    option_b: q.options?.option_b || '',
                    option_c: q.options?.option_c || '',
                    option_d: q.options?.option_d || ''
                }))
            }],
            questions: selectedQuizQuestions.map(q => ({
                question_text: q.question_text,
                question_type: q.question_type,
                marks: parseFloat(q.selectedMarks || q.marks),
                correct_answer: q.correct_answer,
                clo_number: q.selectedClo || q.clo_number || null,
                option_a: q.options?.option_a || '',
                option_b: q.options?.option_b || '',
                option_c: q.options?.option_c || '',
                option_d: q.options?.option_d || ''
            })),
            isPublished: false
        };

        let token = sessionStorage.getItem('token');
        if (!token) {
            token = localStorage.getItem('token');
        }

        const response = await fetch('/api/admin/exams', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(quizData)
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create quiz');
        }

        const result = await response.json();
        showToast('Quiz created successfully as draft!', 'success');
        
        // Close modal and refresh exams list
        const modal = bootstrap.Modal.getInstance(document.querySelector('.modal'));
        if (modal) modal.hide();
        
        loadExams();

    } catch (error) {
        console.error('Error creating quiz:', error);
        showToast(error.message || 'Failed to create quiz', 'danger');
    }
}

let allExistingQuestions = [];
let filteredExistingQuestions = [];

async function loadExistingQuestions() {
    try {
        let token = sessionStorage.getItem('token');
        if (!token) {
            token = localStorage.getItem('token');
        }

        const questionTypeFilter = document.getElementById('existingQuestionTypeFilter')?.value || '';
        const url = questionTypeFilter ? `/api/admin/questions?question_type=${questionTypeFilter}` : '/api/admin/questions';

        const response = await fetch(url, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Failed to load existing questions');
        }

        const data = await response.json();
        allExistingQuestions = data.questions || [];
        filteredExistingQuestions = [...allExistingQuestions]; // Initially, all questions are filtered

        renderExistingQuestions();

    } catch (error) {
        console.error('Error loading existing questions:', error);
        showToast('Failed to load existing questions.', 'danger');
    }
}

function renderExistingQuestions() {
    const container = document.getElementById('existingQuestionsList');
    if (!container) return;

    if (filteredExistingQuestions.length === 0) {
        container.innerHTML = `
            <div class="text-center py-3 text-muted">
                No questions found.
            </div>
        `;
        return;
    }

    container.innerHTML = filteredExistingQuestions.map(question => createExistingQuestionCard(question)).join('');
}

function createExistingQuestionCard(question) {
    const typeBadge = getTypeBadge(question.question_type);
    const optionsHtml = getOptionsHtml(question);
    
    return `
        <div class="list-group-item list-group-item-action flex-column align-items-start mb-2">
            <div class="d-flex w-100 justify-content-between">
                <h6 class="mb-1">${escapeHtml(question.question_text)}</h6>
                <small class="badge ${typeBadge.class}">${typeBadge.text}</small>
            </div>
            ${optionsHtml}
            <small><strong>Correct Answer:</strong> ${escapeHtml(question.correct_answer || 'N/A')}</small>
            <button type="button" class="btn btn-sm btn-outline-success float-end" onclick="addExistingQuestionToExam(${question.id})">
                <i class="fas fa-plus"></i> Add to Exam
            </button>
        </div>
    `;
}

// Get type badge styling - copied from question-bank.js
function getTypeBadge(type) {
    const badges = {
        'MCQ': { class: 'bg-primary', text: 'MCQ' },
        'FILL_BLANKS': { class: 'bg-warning', text: 'Fill in Blanks' },
        'TRUE_FALSE': { class: 'bg-success', text: 'True/False' },
        'SHORT_ANSWER': { class: 'bg-info', text: 'Short Answer' }
    };
    return badges[type] || { class: 'bg-secondary', text: type };
}

// Get options HTML for questions - copied from question-bank.js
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

// Utility function to escape HTML - copied from question-bank.js
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Toast notification function - copied from question-bank.js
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
            fetch('/api/admin/classes', { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } }),
            fetch('/api/admin/semesters', { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } }),
            fetch('/api/admin/batches', { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } }),
            fetch('/api/admin/sections', { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } })
        ]);

        if (classesRes.ok) {
            const classes = await classesRes.json();
            populateDropdown('classId', classes.classes, 'id', 'class_name');
        }
        if (semestersRes.ok) {
            const semesters = await semestersRes.json();
            populateDropdown('semesterId', semesters.semesters, 'id', 'semester_name');
        }
        if (batchesRes.ok) {
            const batches = await batchesRes.json();
            populateDropdown('batchId', batches.batches, 'id', 'batch_name');
        }
        if (sectionsRes.ok) {
            const sections = await sectionsRes.json();
            populateDropdown('sectionId', sections.sections, 'id', 'section_name');
        }
    } catch (error) {
        console.error('Load exam dropdown data error:', error);
    }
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
    console.log('Fill Blanks Debug:', {
        container: fillBlanksContainer,
        items: fillBlanksItems,
        itemCount: fillBlanksItems.length
    });
    fillBlanksItems.forEach((item, index) => {
        const questionText = document.getElementById(`fillBlanksQuestionText_${index}`)?.value.trim() || '';
        const cloRaw = document.getElementById(`fillBlanksClo_${index}`)?.value || '';
        const clo_number = cloRaw ? parseInt(cloRaw) : null;
        const answersRaw = document.getElementById(`fillBlanksCorrectAnswer_${index}`)?.value.trim() || ''; // Corrected ID and added null check
        const possibleAnswers = answersRaw ? answersRaw.split(',').map(ans => ans.trim()).filter(ans => ans.length > 0) : [];

        console.log('Fill Blanks Question Debug:', {
            index,
            questionText,
            cloRaw,
            clo_number,
            answersRaw,
            possibleAnswers,
            marks: parseFloat(document.getElementById('fillBlanksMarks')?.value || 0) || 1
        });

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
    console.log('Short Answer Debug:', {
        container: shortAnswerContainer,
        items: shortAnswerItems,
        itemCount: shortAnswerItems.length
    });
    shortAnswerItems.forEach((item, index) => {
        const questionText = document.getElementById(`shortAnswersQuestionText_${index}`)?.value.trim() || '';
        const cloRaw = document.getElementById(`shortAnswersClo_${index}`)?.value || '';
        const clo_number = cloRaw ? parseInt(cloRaw) : null;

        console.log('Short Answer Question Debug:', {
            index,
            questionText,
            cloRaw,
            clo_number,
            marks: parseFloat(document.getElementById('shortAnswersMarks')?.value || 0) || 1
        });

        if (questionText) {
            questions.push({
                question_text: questionText,
                question_type: 'SHORT_ANSWER',
                marks: parseFloat(document.getElementById('shortAnswersMarks')?.value || 0) || 1,
                correct_answer: '',
                clo_number
            });
        }
    });

    // Process existing questions added from the question bank
    const existingQuestionsContainer = document.getElementById('existingQuestionsList');
    const existingQuestionItems = existingQuestionsContainer ? existingQuestionsContainer.querySelectorAll('.question-item[data-question-id]') : [];
    existingQuestionItems.forEach(item => {
        const questionId = item.dataset.questionId;
        const questionType = item.dataset.questionType;
        const questionText = item.querySelector(`textarea[id$="QuestionText_${item.dataset.questionIndex}"]`)?.value.trim() || '';
        const cloRaw = item.querySelector(`select[id$="Clo_${item.dataset.questionIndex}"]`)?.value || '';
        const clo_number = cloRaw ? parseInt(cloRaw) : null;
        const marks = parseFloat(item.dataset.marks) || 1;
        let correctAnswer = '';
        let options = {};

        if (questionType === 'MCQ') {
            options.option_a = item.querySelector(`input[id$="OptionA_${item.dataset.questionIndex}"]`)?.value.trim() || '';
            options.option_b = item.querySelector(`input[id$="OptionB_${item.dataset.questionIndex}"]`)?.value.trim() || '';
            options.option_c = item.querySelector(`input[id$="OptionC_${item.dataset.questionIndex}"]`)?.value.trim() || '';
            options.option_d = item.querySelector(`input[id$="OptionD_${item.dataset.questionIndex}"]`)?.value.trim() || '';
            correctAnswer = item.querySelector(`select[id$="CorrectAnswer_${item.dataset.questionIndex}"]`)?.value || '';
        } else if (questionType === 'FILL_BLANKS') {
            correctAnswer = item.querySelector(`input[id$="CorrectAnswer_${item.dataset.questionIndex}"]`)?.value.trim() || '';
        } else if (questionType === 'TRUE_FALSE') {
            correctAnswer = item.querySelector(`select[id$="CorrectAnswer_${item.dataset.questionIndex}"]`)?.value || '';
        } else if (questionType === 'SHORT_ANSWER') {
            correctAnswer = item.querySelector(`textarea[id$="CorrectAnswer_${item.dataset.questionIndex}"]`)?.value.trim() || '';
        }

        // Only push if the question text is not empty
        if (questionText) {
            questions.push({
                question_id: questionId, // This is the ID from the question bank
                question_text: questionText,
                question_type: questionType,
                marks: marks,
                correct_answer: correctAnswer,
                clo_number: clo_number,
                ...options // Spread options for MCQ questions
            });
        }
    });

    // Sections payload mirrors teacher flow
    const sections = [{ section_name: 'DEFAULT', questions }];

    // Debug logging
    console.log('Total Questions Debug:', {
        totalQuestions: questions.length,
        questions: questions.map(q => ({ type: q.question_type, text: q.question_text.substring(0, 50) + '...' }))
    });

    // Validate that we have at least one question
    if (questions.length === 0) {
        showToast('Please add at least one question to the exam.', 'danger');
        return;
    }

    const examData = {
        examName: document.getElementById('examName')?.value || '',
        totalMarks: parseInt(document.getElementById('totalMarks')?.value || 0) || 0,
        sections,
        questions,
        isPublished: false
    };

    try {
        const token = localStorage.getItem('token');
        if (!token) {
            showAlert('Authentication token missing. Please login again.', 'danger');
            return;
        }

        const response = await fetch('/api/admin/exams', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(examData)
        });

        if (response.ok) {
            // Go to My Exams (Draft tab) so user can publish from there
            closeModal();
            showAlert('Exam created successfully', 'success');
            window.location.href = 'my-exams.html';
            return;
        } else {
            // Suppress detailed validation toasts; log only
            try { console.error('Create exam failed:', await response.json()); } catch (_) {}
            showAlert('Failed to create exam. Please try again.', 'danger');
        }
    } catch (error) {
        console.error('Save exam error:', error);
        showAlert('Error creating exam', 'danger');
    }
}

async function deleteExam(id, name) {
    if (!confirm(`Are you sure you want to delete "${name}"?`)) {
        return;
    }

    try {
        const response = await fetch(`/api/admin/exams/${id}`, {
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

// ===== CLASS-TEACHER ASSIGNMENTS MANAGEMENT =====

async function loadAssignments() {
    try {
        const response = await fetch('/api/admin/assignments', {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        if (response.ok) {
            const data = await response.json();
            displayAssignments(data.assignments);
        } else {
            showAlert('Failed to load assignments', 'danger');
        }
    } catch (error) {
        console.error('Load assignments error:', error);
        showAlert('Error loading assignments', 'danger');
    }
}

function displayAssignments(assignments) {
    const tbody = document.querySelector('#assignmentsTable tbody');
    if (!tbody) {
        console.error('Assignments table tbody not found');
        return;
    }

    tbody.innerHTML = '';

    if (!assignments || !Array.isArray(assignments)) {
        console.warn('Invalid assignments data:', assignments);
        return;
    }

    assignments.forEach(assignment => {
        try {
            // Add null checks for assignment properties
            if (!assignment || typeof assignment !== 'object') {
                console.warn('Invalid assignment object:', assignment);
                return;
            }

            const status = assignment.is_active ? '<span class="badge bg-success">Active</span>' : '<span class="badge bg-secondary">Inactive</span>';

            // Handle teacher name - check if first_name and last_name exist
            const teacherName = (assignment.first_name && assignment.last_name) ?
                `${assignment.first_name} ${assignment.last_name}` :
                (assignment.teacher_name || 'Unknown Teacher');

            const row = `
                <tr>
                    <td>${teacherName}</td>
                    <td>${assignment.class_name || 'N/A'}</td>
                    <td>${assignment.semester_name || '-'}</td>
                    <td>${assignment.batch_name || '-'}</td>
                    <td>${assignment.section_name || '-'}</td>
                    <td>${status}</td>
                    <td>
                        <button class="btn btn-sm btn-outline-primary me-1" onclick="editAssignment(${assignment.id || ''})">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-sm btn-outline-danger" onclick="deleteAssignment(${assignment.id || ''})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </td>
                </tr>
            `;
            tbody.innerHTML += row;
        } catch (error) {
            console.error('Error displaying assignment:', assignment, error);
        }
    });
}

function showAddAssignmentModal() {
    showModal('Add Class-Teacher Assignment', `
        <form id="assignmentForm">
            <div class="mb-3">
                <label for="teacherId" class="form-label">Teacher *</label>
                <select class="form-select" id="teacherId" required>
                    <option value="">Select Teacher</option>
                </select>
            </div>
            <div class="mb-3">
                <label for="classId" class="form-label">Class *</label>
                <select class="form-select" id="classId" required>
                    <option value="">Select Class</option>
                </select>
            </div>
            <div class="row">
                <div class="col-md-4">
                    <div class="mb-3">
                        <label for="semesterId" class="form-label">Semester</label>
                        <select class="form-select" id="semesterId">
                            <option value="">Select Semester</option>
                        </select>
                    </div>
                </div>
                <div class="col-md-4">
                    <div class="mb-3">
                        <label for="batchId" class="form-label">Batch</label>
                        <select class="form-select" id="batchId">
                            <option value="">Select Batch</option>
                        </select>
                    </div>
                </div>
                <div class="col-md-4">
                    <div class="mb-3">
                        <label for="sectionId" class="form-label">Section</label>
                        <select class="form-select" id="sectionId">
                            <option value="">Select Section</option>
                        </select>
                    </div>
                </div>
            </div>
        </form>
    `, 'Save Assignment', () => saveAssignment());

    // Load dropdown data
    loadDropdownData();
}

async function loadDropdownData() {
    try {
        const [teachersRes, classesRes, semestersRes, batchesRes, sectionsRes] = await Promise.all([
            fetch('/api/admin/teachers', { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } }),
            fetch('/api/admin/classes', { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } }),
            fetch('/api/admin/semesters', { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } }),
            fetch('/api/admin/batches', { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } }),
            fetch('/api/admin/sections', { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } })
        ]);

        if (teachersRes.ok) {
            const teachers = await teachersRes.json();
            populateDropdown('teacherId', teachers.teachers, 'id', 'first_name', 'last_name');
        }
        if (classesRes.ok) {
            const classes = await classesRes.json();
            populateDropdown('classId', classes.classes, 'id', 'class_name');
        }
        if (semestersRes.ok) {
            const semesters = await semestersRes.json();
            populateDropdown('semesterId', semesters.semesters, 'id', 'semester_name');
        }
        if (batchesRes.ok) {
            const batches = await batchesRes.json();
            populateDropdown('batchId', batches.batches, 'id', 'batch_name');
        }
        if (sectionsRes.ok) {
            const sections = await sectionsRes.json();
            populateDropdown('sectionId', sections.sections, 'id', 'section_name');
        }
    } catch (error) {
        console.error('Load dropdown data error:', error);
    }
}

function populateDropdown(elementId, data, valueField, textField1, textField2 = '') {
    const select = document.getElementById(elementId);
    data.forEach(item => {
        const option = document.createElement('option');
        option.value = item[valueField];
        option.textContent = textField2 ? `${item[textField1]} ${item[textField2]}` : item[textField1];
        select.appendChild(option);
    });
}

async function saveAssignment() {
    const teacherIdValue = document.getElementById('teacherId').value;
    const classIdValue = document.getElementById('classId').value;
    const semesterIdValue = document.getElementById('semesterId').value;
    const batchIdValue = document.getElementById('batchId').value;
    const sectionIdValue = document.getElementById('sectionId').value;

    const assignmentData = {
        teacherId: parseInt(teacherIdValue),
        classId: parseInt(classIdValue),
        semesterId: semesterIdValue ? parseInt(semesterIdValue) : null,
        batchId: batchIdValue ? parseInt(batchIdValue) : null,
        sectionId: sectionIdValue ? parseInt(sectionIdValue) : null
    };

    try {
        const response = await fetch('/api/admin/assignments', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify(assignmentData)
        });

        if (response.ok) {
            showAlert('Assignment created successfully', 'success');
            loadAssignments();
            closeModal();
        } else {
            const error = await response.json();
            showAlert(error.error || 'Failed to create assignment', 'danger');
        }
    } catch (error) {
        console.error('Save assignment error:', error);
        showAlert('Error creating assignment', 'danger');
    }
}

async function deleteAssignment(id) {
    if (!confirm('Are you sure you want to delete this assignment?')) {
        return;
    }

    try {
        const response = await fetch(`/api/admin/assignments/${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        if (response.ok) {
            showAlert('Assignment deleted successfully', 'success');
            loadAssignments();
        } else {
            const error = await response.json();
            showAlert(error.error || 'Failed to delete assignment', 'danger');
        }
    } catch (error) {
        console.error('Delete assignment error:', error);
        showAlert('Error deleting assignment', 'danger');
    }
}

// ===== UTILITY FUNCTIONS =====

// Show modal with dynamic content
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
    const modal = new bootstrap.Modal(document.getElementById('dynamicModal'));
    modal.show();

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

// Show alert toast
function showAlert(message, type = 'info') {
    // Remove existing alerts
    const existingAlerts = document.querySelectorAll('.alert-toast');
    existingAlerts.forEach(alert => alert.remove());

    // Create alert HTML
    const alertHTML = `
        <div class="alert alert-${type} alert-dismissible alert-toast" role="alert">
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
        </div>
    `;

    // Add alert to body
    document.body.insertAdjacentHTML('beforeend', alertHTML);

    // Auto remove after 5 seconds
    setTimeout(() => {
        const alert = document.querySelector('.alert-toast');
        if (alert) {
            alert.remove();
        }
    }, 5000);
}

// Show section (for sidebar navigation)
function showSection(section) {
    // This function can be used to navigate between different admin sections
    switch(section) {
        case 'settings':
            window.location.href = 'admin-settings.html';
            break;
        case 'dashboard':
            window.location.href = 'admin-dashboard.html';
            break;
        case 'users':
            // Could navigate to users management page
            break;
        case 'teachers':
            // Could navigate to teachers management page
            break;
        case 'exams':
            // Could navigate to exams management page
            break;
        case 'classes':
            // Could navigate to classes management page
            break;
        case 'reports':
            // Could navigate to reports page
            break;
        default:
            break;
    }
}

// Logout function
function logout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = 'login.html';
    }
}

// ===== EXAM STATUS AND PUBLISH/UNPUBLISH FUNCTIONS =====

// Get exam status badge based on current time and publish status
function getExamStatusBadge(exam) {
    const now = new Date();
    const startTime = new Date(exam.start_time);
    const endTime = new Date(exam.end_time);

    if (!exam.is_published) {
        return '<span class="badge bg-warning">Draft</span>';
    }

    if (now < startTime) {
        return '<span class="badge bg-info">Published</span>';
    }

    if (now >= startTime && now <= endTime) {
        return '<span class="badge bg-success">Active</span>';
    }

    return '<span class="badge bg-secondary">Ended</span>';
}

// Publish exam function
async function publishExam(examId, examName) {
    if (!confirm(`Are you sure you want to publish "${examName}"? Once published, students will be able to see and attempt the exam.`)) {
        return;
    }

    try {
        const response = await fetch(`/api/admin/exams/${examId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ is_published: true })
        });

        if (response.ok) {
            showAlert(`Exam "${examName}" published successfully`, 'success');
            loadExams();
        } else {
            const error = await response.json();
            showAlert(error.error || 'Failed to publish exam', 'danger');
        }
    } catch (error) {
        console.error('Publish exam error:', error);
        showAlert('Error publishing exam', 'danger');
    }
}

// Unpublish exam function
async function unpublishExam(examId, examName) {
    if (!confirm(`Are you sure you want to unpublish "${examName}"? This will hide the exam from students.`)) {
        return;
    }

    try {
        const response = await fetch(`/api/admin/exams/${examId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ is_published: false })
        });

        if (response.ok) {
            showAlert(`Exam "${examName}" unpublished successfully`, 'success');
            loadExams();
        } else {
            const error = await response.json();
            showAlert(error.error || 'Failed to unpublish exam', 'danger');
        }
    } catch (error) {
        console.error('Unpublish exam error:', error);
        showAlert('Error unpublishing exam', 'danger');
    }
}

// Edit exam function
async function editExam(examId) {
    try {
        // First, fetch the exam details
        const response = await fetch(`/api/admin/exams/${examId}`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        if (!response.ok) {
            showAlert('Failed to fetch exam details', 'danger');
            return;
        }

        const examData = await response.json();

        // Show edit modal with pre-filled data
        showEditExamModal(examData);
    } catch (error) {
        console.error('Fetch exam error:', error);
        showAlert('Error fetching exam details', 'danger');
    }
}

// Show edit exam modal
function showEditExamModal(exam) {
    const startTimeFormatted = new Date(exam.start_time).toISOString().slice(0, 16);
    const endTimeFormatted = new Date(exam.end_time).toISOString().slice(0, 16);

    showModal('Edit Exam', `
        <form id="editExamForm">
            <input type="hidden" id="editExamId" value="${exam.id}">
            <div class="mb-3">
                <label for="editExamName" class="form-label">Exam Name *</label>
                <input type="text" class="form-control" id="editExamName" value="${exam.exam_name}" required>
            </div>
            <div class="mb-3">
                <label for="editExamDescription" class="form-label">Description</label>
                <textarea class="form-control" id="editExamDescription" rows="3">${exam.description || ''}</textarea>
            </div>
            <div class="row">
                <div class="col-md-6">
                    <div class="mb-3">
                        <label for="editDurationMinutes" class="form-label">Duration (minutes) *</label>
                        <input type="number" class="form-control" id="editDurationMinutes" min="1" value="${exam.duration_minutes}" required>
                    </div>
                </div>
                <div class="col-md-6">
                    <div class="mb-3">
                        <label for="editTotalMarks" class="form-label">Total Marks *</label>
                        <input type="number" class="form-control" id="editTotalMarks" min="1" value="${exam.total_marks}" required readonly>
                    </div>
                </div>
            </div>
            <div class="row">
                <div class="col-md-6">
                    <div class="mb-3">
                        <label for="editPassingMarks" class="form-label">Passing Marks *</label>
                        <input type="number" class="form-control" id="editPassingMarks" min="0" value="${exam.passing_marks}" required>
                        <div class="invalid-feedback" id="passingMarksFeedback"></div>
                    </div>
                </div>
                <div class="col-md-6">
                    <div class="mb-3">
                        <label for="editStartTime" class="form-label">Start Time *</label>
                        <input type="datetime-local" class="form-control" id="editStartTime" value="${startTimeFormatted}" required>
                    </div>
                </div>
            </div>
            <div class="row">
                <div class="col-md-6">
                    <div class="mb-3">
                        <label for="editClassId" class="form-label">Class *</label>
                        <select class="form-select" id="editClassId" required>
                            <option value="">Select Class</option>
                        </select>
                    </div>
                </div>
                <div class="col-md-6">
                    <div class="mb-3">
                        <label for="editSemesterId" class="form-label">Semester</label>
                        <select class="form-select" id="editSemesterId">
                            <option value="">Select Semester</option>
                        </select>
                    </div>
                </div>
            </div>
            <div class="row">
                <div class="col-md-6">
                    <div class="mb-3">
                        <label for="editBatchId" class="form-label">Batch</label>
                        <select class="form-select" id="editBatchId">
                            <option value="">Select Batch</option>
                        </select>
                    </div>
                </div>
                <div class="col-md-6">
                    <div class="mb-3">
                        <label for="editSectionId" class="form-label">Section</label>
                        <select class="form-select" id="editSectionId">
                            <option value="">Select Section</option>
                        </select>
                    </div>
                </div>
            </div>
            <div class="mb-3">
                <label for="editInstructions" class="form-label">Instructions</label>
                <textarea class="form-control" id="editInstructions" rows="4">${exam.instructions || ''}</textarea>
            </div>
        </form>
    `, 'Update Exam', () => updateExam());

    // Load dropdown data and set current values
    loadEditExamDropdownData(exam);

    // Add event listener for passing marks validation
    const editPassingMarksInput = document.getElementById('editPassingMarks');
    const editTotalMarksInput = document.getElementById('editTotalMarks');
    const passingMarksFeedback = document.getElementById('passingMarksFeedback');

    if (editPassingMarksInput && editTotalMarksInput) {
        editPassingMarksInput.addEventListener('input', function() {
            const passingMarks = parseInt(this.value);
            const totalMarks = parseInt(editTotalMarksInput.value);

            if (passingMarks > totalMarks) {
                this.classList.add('is-invalid');
                passingMarksFeedback.textContent = `Passing marks cannot exceed total marks (${totalMarks}).`;
            } else {
                this.classList.remove('is-invalid');
                passingMarksFeedback.textContent = '';
            }
        });
    }

    // Populate dropdowns and then set selected values
    populateDropdownsAndSetSelected(exam);
}

// Load dropdown data for edit exam modal
async function loadEditExamDropdownData(exam) {
    try {
        const [classesRes, semestersRes, batchesRes, sectionsRes] = await Promise.all([
            fetch('/api/admin/classes', { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } }),
            fetch('/api/admin/semesters', { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } }),
            fetch('/api/admin/batches', { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } }),
            fetch('/api/admin/sections', { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } })
        ]);

        if (classesRes.ok) {
            const classes = await classesRes.json();
            populateDropdown('editClassId', classes.classes, 'id', 'class_name');
            if (exam.class_id) {
                document.getElementById('editClassId').value = exam.class_id;
            }
        }
        if (semestersRes.ok) {
            const semesters = await semestersRes.json();
            populateDropdown('editSemesterId', semesters.semesters, 'id', 'semester_name');
            if (exam.semester_id) {
                document.getElementById('editSemesterId').value = exam.semester_id;
            }
        }
        if (batchesRes.ok) {
            const batches = await batchesRes.json();
            populateDropdown('editBatchId', batches.batches, 'id', 'batch_name');
            if (exam.batch_id) {
                document.getElementById('editBatchId').value = exam.batch_id;
            }
        }
        if (sectionsRes.ok) {
            const sections = await sectionsRes.json();
            populateDropdown('editSectionId', sections.sections, 'id', 'section_name');
            if (exam.section_id) {
                document.getElementById('editSectionId').value = exam.section_id;
            }
        }
    } catch (error) {
        console.error('Load edit exam dropdown data error:', error);
    }
}

// Update exam function
async function updateExam() {
    const examId = document.getElementById('editExamId').value;
    const startTime = document.getElementById('editStartTime').value;
    const durationMinutes = parseInt(document.getElementById('editDurationMinutes').value);

    // Calculate end time by adding duration to start time
    const startDate = new Date(startTime + ':00'); // Ensure proper parsing
    const endDate = new Date(startDate.getTime() + durationMinutes * 60000); // 60000 ms per minute

    // Format end time in local time (same format as start time)
    const endTime = endDate.getFullYear() + '-' +
                    String(endDate.getMonth() + 1).padStart(2, '0') + '-' +
                    String(endDate.getDate()).padStart(2, '0') + 'T' +
                    String(endDate.getHours()).padStart(2, '0') + ':' +
                    String(endDate.getMinutes()).padStart(2, '0');

    // Collect questions data from the edit modal
    const questions = [];
    const questionsContainer = document.getElementById('editQuestionsContainer');
    if (questionsContainer) {
        const questionItems = questionsContainer.querySelectorAll('.question-item');

        questionItems.forEach((item, index) => {
            const questionText = document.getElementById(`editQuestionText_${index}`).value;
            const optionA = document.getElementById(`editOptionA_${index}`).value;
            const optionB = document.getElementById(`editOptionB_${index}`).value;
            const optionC = document.getElementById(`editOptionC_${index}`).value;
            const optionD = document.getElementById(`editOptionD_${index}`).value;

            // Get the selected correct answer
            const correctAnswerRadio = document.querySelector(`input[name="editCorrectAnswer_${index}"]:checked`);
            const correctAnswer = correctAnswerRadio ? correctAnswerRadio.value : '';

            if (questionText && optionA && optionB && optionC && optionD && correctAnswer) {
                questions.push({
                    question_text: questionText,
                    option_a: optionA,
                    option_b: optionB,
                    option_c: optionC,
                    option_d: optionD,
                    correct_answer: correctAnswer,
                    marks: 1
                });
            }
        });
    }

    const examData = {
        examName: document.getElementById('editExamName').value,
        description: document.getElementById('editExamDescription').value,
        durationMinutes: durationMinutes,
        totalMarks: parseInt(document.getElementById('editTotalMarks').value),
        passingMarks: parseInt(document.getElementById('editPassingMarks').value),
        startTime: startTime,
        endTime: endTime,
        instructions: document.getElementById('editInstructions').value,
        questions: questions
    };

    try {
        const response = await fetch(`/api/admin/exams/${examId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify(examData)
        });

        if (response.ok) {
            showAlert('Exam updated successfully', 'success');
            loadExams();
            closeModal();
        } else {
            const error = await response.json();
            if (error.details && Array.isArray(error.details)) {
                // Show detailed validation errors
                const errorMessage = error.details.join('<br>');
                showAlert(`<strong>Validation Failed:</strong><br>${errorMessage}`, 'danger');
            } else {
                showAlert(error.error || 'Failed to update exam', 'danger');
            }
        }
    } catch (error) {
        console.error('Update exam error:', error);
        showAlert('Error updating exam', 'danger');
    }
}

// Edit assignment function
async function editAssignment(id) {
    try {
        // Fetch the assignment details
        const response = await fetch(`/api/admin/assignments/${id}`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        if (!response.ok) {
            showAlert('Failed to fetch assignment details', 'danger');
            return;
        }

        const assignment = await response.json();

        // Show edit modal with pre-filled data
        showEditAssignmentModal(assignment);
    } catch (error) {
        console.error('Fetch assignment error:', error);
        showAlert('Error fetching assignment details', 'danger');
    }
}

// Show edit assignment modal
function showEditAssignmentModal(assignment) {
    showModal('Edit Class-Teacher Assignment', `
        <form id="editAssignmentForm">
            <input type="hidden" id="editAssignmentId" value="${assignment.id}">
            <div class="mb-3">
                <label for="editTeacherId" class="form-label">Teacher *</label>
                <select class="form-select" id="editTeacherId" required>
                    <option value="">Select Teacher</option>
                </select>
            </div>
            <div class="mb-3">
                <label for="editClassId" class="form-label">Class *</label>
                <select class="form-select" id="editClassId" required>
                    <option value="">Select Class</option>
                </select>
            </div>
            <div class="row">
                <div class="col-md-4">
                    <div class="mb-3">
                        <label for="editSemesterId" class="form-label">Semester</label>
                        <select class="form-select" id="editSemesterId">
                            <option value="">Select Semester</option>
                        </select>
                    </div>
                </div>
                <div class="col-md-4">
                    <div class="mb-3">
                        <label for="editBatchId" class="form-label">Batch</label>
                        <select class="form-select" id="editBatchId">
                            <option value="">Select Batch</option>
                        </select>
                    </div>
                </div>
                <div class="col-md-4">
                    <div class="mb-3">
                        <label for="editSectionId" class="form-label">Section</label>
                        <select class="form-select" id="editSectionId">
                            <option value="">Select Section</option>
                        </select>
                    </div>
                </div>
            </div>
            <div class="mb-3">
                <div class="form-check">
                    <input class="form-check-input" type="checkbox" id="editIsActive" ${assignment.is_active ? 'checked' : ''}>
                    <label class="form-check-label" for="editIsActive">
                        Active Assignment
                    </label>
                </div>
            </div>
        </form>
    `, 'Update Assignment', () => updateAssignment());

    // Load dropdown data and set current values
    loadEditDropdownData(assignment);
}

// Load dropdown data for edit modal
async function loadEditDropdownData(assignment) {
    try {
        const [teachersRes, classesRes, semestersRes, batchesRes, sectionsRes] = await Promise.all([
            fetch('/api/admin/teachers', { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } }),
            fetch('/api/admin/classes', { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } }),
            fetch('/api/admin/semesters', { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } }),
            fetch('/api/admin/batches', { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } }),
            fetch('/api/admin/sections', { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } })
        ]);

        if (teachersRes.ok) {
            const teachers = await teachersRes.json();
            populateDropdown('editTeacherId', teachers.teachers, 'id', 'first_name', 'last_name');
            document.getElementById('editTeacherId').value = assignment.teacher_id;
        }
        if (classesRes.ok) {
            const classes = await classesRes.json();
            populateDropdown('editClassId', classes.classes, 'id', 'class_name');
            document.getElementById('editClassId').value = assignment.class_id;
        }
        if (semestersRes.ok) {
            const semesters = await semestersRes.json();
            populateDropdown('editSemesterId', semesters.semesters, 'id', 'semester_name');
            if (assignment.semester_id) {
                document.getElementById('editSemesterId').value = assignment.semester_id;
            }
        }
        if (batchesRes.ok) {
            const batches = await batchesRes.json();
            populateDropdown('editBatchId', batches.batches, 'id', 'batch_name');
            if (assignment.batch_id) {
                document.getElementById('editBatchId').value = assignment.batch_id;
            }
        }
        if (sectionsRes.ok) {
            const sections = await sectionsRes.json();
            populateDropdown('editSectionId', sections.sections, 'id', 'section_name');
            if (assignment.section_id) {
                document.getElementById('editSectionId').value = assignment.section_id;
            }
        }
    } catch (error) {
        console.error('Load edit dropdown data error:', error);
    }
}

// Update assignment function
async function updateAssignment() {
    const assignmentId = document.getElementById('editAssignmentId').value;
    const teacherIdValue = document.getElementById('editTeacherId').value;
    const classIdValue = document.getElementById('editClassId').value;
    const semesterIdValue = document.getElementById('editSemesterId').value;
    const batchIdValue = document.getElementById('editBatchId').value;
    const sectionIdValue = document.getElementById('editSectionId').value;
    const isActive = document.getElementById('editIsActive').checked;

    const assignmentData = {
        teacherId: parseInt(teacherIdValue),
        classId: parseInt(classIdValue),
        semesterId: semesterIdValue ? parseInt(semesterIdValue) : null,
        batchId: batchIdValue ? parseInt(batchIdValue) : null,
        sectionId: sectionIdValue ? parseInt(sectionIdValue) : null,
        isActive: isActive
    };

    try {
        const response = await fetch(`/api/admin/assignments/${assignmentId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify(assignmentData)
        });

        if (response.ok) {
            showAlert('Assignment updated successfully', 'success');
            loadAssignments();
            closeModal();
        } else {
            const error = await response.json();
            showAlert(error.error || 'Failed to update assignment', 'danger');
        }
    } catch (error) {
        console.error('Update assignment error:', error);
        showAlert('Error updating assignment', 'danger');
    }
}

// Handle URL hash for tab activation
function handleUrlHash() {
    const hash = window.location.hash.substring(1); // Remove the '#'
    if (hash) {
        // Map hash to tab ID
        const tabMap = {
            'classes': 'classes-tab',
            'semesters': 'semesters-tab',
            'batches': 'batches-tab',
            'sections': 'sections-tab',
            'exams': 'exams-tab',
            'assignments': 'assignments-tab'
        };

        const tabId = tabMap[hash];
        if (tabId) {
            const tabElement = document.getElementById(tabId);
            if (tabElement) {
                // Activate the tab
                const tab = new bootstrap.Tab(tabElement);
                tab.show();
            }
        }
    }
}

// Listen for hash changes
window.addEventListener('hashchange', handleUrlHash);

// ===== TOTAL MARKS CALCULATION =====

// Calculate total marks based on question sections
function calculateTotalMarks() {
    const mcqQuantity = parseInt(document.getElementById('mcqQuantity')?.value || 0) || 0;
    const mcqMarks = parseFloat(document.getElementById('mcqMarks')?.value || 0) || 0;
    const fillBlanksQuantity = parseInt(document.getElementById('fillBlanksQuantity')?.value || 0) || 0;
    const fillBlanksMarks = parseFloat(document.getElementById('fillBlanksMarks')?.value || 0) || 0;
    const trueFalseQuantity = parseInt(document.getElementById('trueFalseQuantity')?.value || 0) || 0;
    const trueFalseMarks = parseFloat(document.getElementById('trueFalseMarks')?.value || 0) || 0;
    const shortAnswerQuantity = parseInt(document.getElementById('shortAnswersQuantity')?.value || 0) || 0;
    const shortAnswerMarks = parseFloat(document.getElementById('shortAnswersMarks')?.value || 0) || 0;

    // Include all question types in total marks calculation
    const totalMarks = (mcqQuantity * mcqMarks) +
                      (fillBlanksQuantity * fillBlanksMarks) +
                      (trueFalseQuantity * trueFalseMarks) +
                      (shortAnswerQuantity * shortAnswerMarks);

    // Add marks from existing questions
    const existingQuestions = document.querySelectorAll('.question-item[data-question-id]');
    let existingQuestionsTotalMarks = 0;
    existingQuestions.forEach(q => {
        existingQuestionsTotalMarks += parseFloat(q.dataset.marks) || 0;
    });

    document.getElementById('totalMarks').value = totalMarks + existingQuestionsTotalMarks;
}

// ===== SECTION VISIBILITY MANAGEMENT =====

// Update section visibility based on quantity
function updateSectionVisibility(sectionType) {
    let quantityId = '';
    let sectionId = '';

    switch (sectionType) {
        case 'mcq':
            quantityId = 'mcqQuantity';
            sectionId = 'mcqQuestionsSection';
            break;
        case 'fillBlanks':
            quantityId = 'fillBlanksQuantity';
            sectionId = 'fillBlanksQuestionsSection';
            break;
        case 'trueFalse':
            quantityId = 'trueFalseQuantity';
            sectionId = 'trueFalseQuestionsSection';
            break;
        case 'shortAnswer':
            quantityId = 'shortAnswersQuantity';
            sectionId = 'shortAnswersQuestionsSection';
            break;
        default:
            console.warn('Unknown section type for updateSectionVisibility:', sectionType);
            return;
    }

    const quantity = parseInt(document.getElementById(quantityId).value) || 0;
    const section = document.getElementById(sectionId);

    if (section) {
        if (quantity > 0) {
            section.style.display = 'block';
        } else {
            section.style.display = 'none';
            // Clear existing questions when quantity is 0
            const container = document.getElementById(sectionId.replace('Section', 'Container'));
            if (container) {
                container.innerHTML = '';
            }
        }
    }
}

// ===== QUESTION FUNCTIONS FOR ALL SECTIONS =====

// Add a new question to the form for a given section type
function addQuestion(sectionType) {
    let containerId = '';
    let quantityId = '';
    let sectionName = '';

    switch (sectionType) {
        case 'MCQ':
            containerId = 'mcqQuestionsContainer';
            quantityId = 'mcqQuantity';
            sectionName = 'MCQ';
            break;
        case 'FILL_BLANKS':
            containerId = 'fillBlanksQuestionsContainer';
            quantityId = 'fillBlanksQuantity';
            sectionName = 'Fill in the Blanks';
            break;
        case 'TRUE_FALSE':
            containerId = 'trueFalseQuestionsContainer';
            quantityId = 'trueFalseQuantity';
            sectionName = 'True/False';
            break;
        case 'SHORT_ANSWER':
            containerId = 'shortAnswersQuestionsContainer';
            quantityId = 'shortAnswersQuantity';
            sectionName = 'Short Answer';
            break;
        default:
            console.warn('Unknown section type for addQuestion:', sectionType);
            return;
    }

    // Check quantity limit
    const quantity = parseInt(document.getElementById(quantityId).value) || 0;
    const currentQuestions = document.querySelectorAll(`#${containerId} .question-item`).length;

    if (currentQuestions >= quantity) {
        showAlert(`Cannot add more than ${quantity} ${sectionName} questions.`, 'warning');
        return;
    }

    let questionIndex = currentQuestions;
    let questionHTML = '';

    switch (sectionType) {
        case 'MCQ':
            questionHTML = `
                <div class="question-item border rounded p-3 mb-3" data-question-index="${questionIndex}">
                    <div class="d-flex justify-content-between align-items-center mb-3">
                        <h6 class="mb-0">MCQ Question ${questionIndex + 1}</h6>
                        <button type="button" class="btn btn-sm btn-outline-danger" onclick="removeQuestion('${sectionType}', ${questionIndex})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>

                    <div class="mb-3">
                        <label class="form-label">Question Text *</label>
                        <textarea class="form-control" id="mcqQuestionText_${questionIndex}" rows="2" required></textarea>
                    </div>

                    <div class="mb-3">
                        <label class="form-label">CLO</label>
                        <select class="form-select" id="mcqClo_${questionIndex}">
                            <option value="">Select CLO</option>
                            <option value="1">CLO 1</option>
                            <option value="2">CLO 2</option>
                            <option value="3">CLO 3</option>
                        </select>
                    </div>

                    <div class="mb-3">
                        <label class="form-label">Options *</label>
                        <div class="row">
                            <div class="col-md-6">
                                <div class="input-group mb-2">
                                    <span class="input-group-text">A</span>
                                    <input type="text" class="form-control" id="mcqOptionA_${questionIndex}" required>
                                </div>
                            </div>
                            <div class="col-md-6">
                                <div class="input-group mb-2">
                                    <span class="input-group-text">B</span>
                                    <input type="text" class="form-control" id="mcqOptionB_${questionIndex}" required>
                                </div>
                            </div>
                        </div>
                        <div class="row">
                            <div class="col-md-6">
                                <div class="input-group mb-2">
                                    <span class="input-group-text">C</span>
                                    <input type="text" class="form-control" id="mcqOptionC_${questionIndex}" required>
                                </div>
                            </div>
                            <div class="col-md-6">
                                <div class="input-group mb-2">
                                    <span class="input-group-text">D</span>
                                    <input type="text" class="form-control" id="mcqOptionD_${questionIndex}" required>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="mb-3">
                        <label class="form-label">Correct Answer *</label>
                        <div class="row">
                            <div class="col-md-6">
                                <div class="form-check">
                                    <input class="form-check-input" type="radio" name="mcqCorrectAnswer_${questionIndex}" id="mcqCorrectA_${questionIndex}" value="A" required>
                                    <label class="form-check-label" for="mcqCorrectA_${questionIndex}">A</label>
                                </div>
                                <div class="form-check">
                                    <input class="form-check-input" type="radio" name="mcqCorrectAnswer_${questionIndex}" id="mcqCorrectB_${questionIndex}" value="B">
                                    <label class="form-check-label" for="mcqCorrectB_${questionIndex}">B</label>
                                </div>
                            </div>
                            <div class="col-md-6">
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
                    </div>
                </div>
            `;
            break;

        case 'FILL_BLANKS':
            questionHTML = `
                <div class="question-item border rounded p-3 mb-3" data-question-index="${questionIndex}">
                    <div class="d-flex justify-content-between align-items-center mb-3">
                        <h6 class="mb-0">Fill in the Blanks Question ${questionIndex + 1}</h6>
                        <button type="button" class="btn btn-sm btn-outline-danger" onclick="removeQuestion('${sectionType}', ${questionIndex})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>

                    <div class="mb-3">
                        <label class="form-label">Question Text (use ___ for blanks) *</label>
                        <textarea class="form-control" id="fillBlanksQuestionText_${questionIndex}" rows="2" required></textarea>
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

                    <div class="mb-3">
                        <label class="form-label">Acceptable Answers (comma separated) *</label>
                        <input type="text" class="form-control" id="fillBlanksAnswers_${questionIndex}" required>
                    </div>
                </div>
            `;
            break;

        case 'TRUE_FALSE':
            questionHTML = `
                <div class="question-item border rounded p-3 mb-3" data-question-index="${questionIndex}">
                    <div class="d-flex justify-content-between align-items-center mb-3">
                        <h6 class="mb-0">True/False Question ${questionIndex + 1}</h6>
                        <button type="button" class="btn btn-sm btn-outline-danger" onclick="removeQuestion('${sectionType}', ${questionIndex})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>

                    <div class="mb-3">
                        <label class="form-label">Question Text *</label>
                        <textarea class="form-control" id="trueFalseQuestionText_${questionIndex}" rows="2" required></textarea>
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

                    <div class="mb-3">
                        <label class="form-label">Correct Answer *</label>
                        <select class="form-select" id="trueFalseCorrectAnswer_${questionIndex}" required>
                            <option value="">Select</option>
                            <option value="True">True</option>
                            <option value="False">False</option>
                        </select>
                    </div>
                </div>
            `;
            break;

        case 'SHORT_ANSWER':
            questionHTML = `
                <div class="question-item border rounded p-3 mb-3" data-question-index="${questionIndex}">
                    <div class="d-flex justify-content-between align-items-center mb-3">
                        <h6 class="mb-0">Short Answer Question ${questionIndex + 1}</h6>
                        <button type="button" class="btn btn-sm btn-outline-danger" onclick="removeQuestion('${sectionType}', ${questionIndex})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>

                    <div class="mb-3">
                        <label class="form-label">Question Text *</label>
                        <textarea class="form-control" id="shortAnswersQuestionText_${questionIndex}" rows="2" required></textarea>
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
    }

    const container = document.getElementById(containerId);
    if (container) {
        container.insertAdjacentHTML('beforeend', questionHTML);
    }
    calculateTotalMarks();
    showAlert(`${sectionName} Question ${questionIndex + 1} added.`, 'success');
}

async function addExistingQuestionToExam(questionId) {
    const question = allExistingQuestions.find(q => q.id === questionId);
    if (!question) {
        showToast('Question not found in existing questions.', 'danger');
        return;
    }

    let containerId = '';
    let quantityId = '';
    let marksId = '';
    let sectionName = '';
    let prefix = '';

    switch (question.question_type) {
        case 'MCQ':
            containerId = 'mcqQuestionsContainer';
            quantityId = 'mcqQuantity';
            marksId = 'mcqMarks';
            sectionName = 'MCQ';
            prefix = 'mcq';
            break;
        case 'FILL_BLANKS':
            containerId = 'fillBlanksQuestionsContainer';
            quantityId = 'fillBlanksQuantity';
            marksId = 'fillBlanksMarks';
            sectionName = 'Fill in the Blanks';
            prefix = 'fillBlanks';
            break;
        case 'TRUE_FALSE':
            containerId = 'trueFalseQuestionsContainer';
            quantityId = 'trueFalseQuantity';
            marksId = 'trueFalseMarks';
            sectionName = 'True/False';
            prefix = 'trueFalse';
            break;
        case 'SHORT_ANSWER':
            containerId = 'shortAnswersQuestionsContainer';
            quantityId = 'shortAnswersQuantity';
            marksId = 'shortAnswersMarks';
            sectionName = 'Short Answer';
            prefix = 'shortAnswers';
            break;
        default:
            showToast('Unknown question type.', 'danger');
            return;
    }

    const quantityInput = document.getElementById(quantityId);
    
    // Add a debug log here
    console.log(`Debug: In addExistingQuestionToExam for type ${question.question_type}`);
    console.log(`Debug: quantityId = ${quantityId}`);
    console.log(`Debug: quantityInput element:`, quantityInput);

    // Defensive check before accessing value
    if (!quantityInput) {
        console.error(`Error: quantityInput element with ID ${quantityId} not found in DOM.`);
        showToast(`Error: Could not find quantity input for ${sectionName} questions.`, 'danger');
        return;
    }

    const currentQuantity = parseInt(quantityInput.value || 0);
    const currentQuestions = document.querySelectorAll(`#${containerId} .question-item`).length;

    // Increment the quantity for the section
    quantityInput.value = currentQuantity + 1; // Removed `if (quantityInput)` since it's checked above
    

    let questionIndex = currentQuestions;
    let questionHTML = '';
    const marksPerQuestion = parseFloat(document.getElementById(marksId)?.value || 0) || 0;

    // Dynamically create the HTML for the question, pre-filling with existing question data
    switch (question.question_type) {
        case 'MCQ':
            questionHTML = `
                <div class="question-item border rounded p-3 mb-3" data-question-id="${question.id}" data-question-index="${questionIndex}" data-question-type="${question.question_type}" data-marks="${marksPerQuestion}">
                    <div class="d-flex justify-content-between align-items-center mb-3">
                        <h6 class="mb-0">MCQ Question ${questionIndex + 1} (From Bank)</h6>
                        <button type="button" class="btn btn-sm btn-outline-danger" onclick="removeQuestion('${question.question_type}', ${questionIndex})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                    <div class="mb-3">
                        <label class="form-label">Question Text *</label>
                        <textarea class="form-control" id="${prefix}QuestionText_${questionIndex}" rows="2" required>${escapeHtml(question.question_text)}</textarea>
                    </div>
                    <div class="mb-3">
                        <label class="form-label">CLO</label>
                        <select class="form-select" id="${prefix}Clo_${questionIndex}">
                            <option value="">Select CLO</option>
                            <option value="1" ${question.clo_number == 1 ? 'selected' : ''}>CLO 1</option>
                            <option value="2" ${question.clo_number == 2 ? 'selected' : ''}>CLO 2</option>
                            <option value="3" ${question.clo_number == 3 ? 'selected' : ''}>CLO 3</option>
                        </select>
                    </div>
                    <div class="mb-3">
                        <label class="form-label">Options *</label>
                        <div class="row">
                            <div class="col-md-6">
                                <div class="input-group mb-2">
                                    <span class="input-group-text">A</span>
                                    <input type="text" class="form-control" id="${prefix}OptionA_${questionIndex}" value="${escapeHtml(question.options.option_a || '')}" required>
                                </div>
                            </div>
                            <div class="col-md-6">
                                <div class="input-group mb-2">
                                    <span class="input-group-text">B</span>
                                    <input type="text" class="form-control" id="${prefix}OptionB_${questionIndex}" value="${escapeHtml(question.options.option_b || '')}" required>
                                </div>
                            </div>
                        </div>
                        <div class="row">
                            <div class="col-md-6">
                                <div class="input-group mb-2">
                                    <span class="input-group-text">C</span>
                                    <input type="text" class="form-control" id="${prefix}OptionC_${questionIndex}" value="${escapeHtml(question.options.option_c || '')}" required>
                                </div>
                            </div>
                            <div class="col-md-6">
                                <div class="input-group mb-2">
                                    <span class="input-group-text">D</span>
                                    <input type="text" class="form-control" id="${prefix}OptionD_${questionIndex}" value="${escapeHtml(question.options.option_d || '')}" required>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="mb-3">
                        <label class="form-label">Correct Answer *</label>
                        <select class="form-select" id="${prefix}CorrectAnswer_${questionIndex}" required>
                            <option value="">Select Correct Option</option>
                            <option value="A" ${question.correct_answer === 'A' ? 'selected' : ''}>A</option>
                            <option value="B" ${question.correct_answer === 'B' ? 'selected' : ''}>B</option>
                            <option value="C" ${question.correct_answer === 'C' ? 'selected' : ''}>C</option>
                            <option value="D" ${question.correct_answer === 'D' ? 'selected' : ''}>D</option>
                        </select>
                    </div>
                    <div class="mb-3">
                        <label for="${prefix}Explanation_${questionIndex}" class="form-label">Explanation</label>
                        <textarea class="form-control" id="${prefix}Explanation_${questionIndex}" rows="2">${escapeHtml(question.explanation || '')}</textarea>
                    </div>
                </div>
            `;
            break;
        case 'FILL_BLANKS':
            questionHTML = `
                <div class="question-item border rounded p-3 mb-3" data-question-id="${question.id}" data-question-index="${questionIndex}" data-question-type="${question.question_type}" data-marks="${marksPerQuestion}">
                    <div class="d-flex justify-content-between align-items-center mb-3">
                        <h6 class="mb-0">Fill in the Blanks Question ${questionIndex + 1} (From Bank)</h6>
                        <button type="button" class="btn btn-sm btn-outline-danger" onclick="removeQuestion('${question.question_type}', ${questionIndex})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                    <div class="mb-3">
                        <label class="form-label">Question Text (Use ___ for blank) *</label>
                        <textarea class="form-control" id="${prefix}QuestionText_${questionIndex}" rows="2" required>${escapeHtml(question.question_text)}</textarea>
                    </div>
                    <div class="mb-3">
                        <label class="form-label">CLO</label>
                        <select class="form-select" id="${prefix}Clo_${questionIndex}">
                            <option value="">Select CLO</option>
                            <option value="1" ${question.clo_number == 1 ? 'selected' : ''}>CLO 1</option>
                            <option value="2" ${question.clo_number == 2 ? 'selected' : ''}>CLO 2</option>
                            <option value="3" ${question.clo_number == 3 ? 'selected' : ''}>CLO 3</option>
                        </select>
                    </div>
                    <div class="mb-3">
                        <label class="form-label">Correct Answer *</label>
                        <input type="text" class="form-control" id="${prefix}CorrectAnswer_${questionIndex}" value="${escapeHtml(question.correct_answer || '')}" required>
                    </div>
                    <div class="mb-3">
                        <label for="${prefix}Explanation_${questionIndex}" class="form-label">Explanation</label>
                        <textarea class="form-control" id="${prefix}Explanation_${questionIndex}" rows="2">${escapeHtml(question.explanation || '')}</textarea>
                    </div>
                </div>
            `;
            break;
        case 'TRUE_FALSE':
            questionHTML = `
                <div class="question-item border rounded p-3 mb-3" data-question-id="${question.id}" data-question-index="${questionIndex}" data-question-type="${question.question_type}" data-marks="${marksPerQuestion}">
                    <div class="d-flex justify-content-between align-items-center mb-3">
                        <h6 class="mb-0">True/False Question ${questionIndex + 1} (From Bank)</h6>
                        <button type="button" class="btn btn-sm btn-outline-danger" onclick="removeQuestion('${question.question_type}', ${questionIndex})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                    <div class="mb-3">
                        <label class="form-label">Question Text *</label>
                        <textarea class="form-control" id="${prefix}QuestionText_${questionIndex}" rows="2" required>${escapeHtml(question.question_text)}</textarea>
                    </div>
                    <div class="mb-3">
                        <label class="form-label">CLO</label>
                        <select class="form-select" id="${prefix}Clo_${questionIndex}">
                            <option value="">Select CLO</option>
                            <option value="1" ${question.clo_number == 1 ? 'selected' : ''}>CLO 1</option>
                            <option value="2" ${question.clo_number == 2 ? 'selected' : ''}>CLO 2</option>
                            <option value="3" ${question.clo_number == 3 ? 'selected' : ''}>CLO 3</option>
                        </select>
                    </div>
                    <div class="mb-3">
                        <label class="form-label">Correct Answer *</label>
                        <select class="form-select" id="${prefix}CorrectAnswer_${questionIndex}" required>
                            <option value="">Select Correct Option</option>
                            <option value="True" ${question.correct_answer === 'True' ? 'selected' : ''}>True</option>
                            <option value="False" ${question.correct_answer === 'False' ? 'selected' : ''}>False</option>
                        </select>
                    </div>
                    <div class="mb-3">
                        <label for="${prefix}Explanation_${questionIndex}" class="form-label">Explanation</label>
                        <textarea class="form-control" id="${prefix}Explanation_${questionIndex}" rows="2">${escapeHtml(question.explanation || '')}</textarea>
                    </div>
                </div>
            `;
            break;
        case 'SHORT_ANSWER':
            questionHTML = `
                <div class="question-item border rounded p-3 mb-3" data-question-id="${question.id}" data-question-index="${questionIndex}" data-question-type="${question.question_type}" data-marks="${marksPerQuestion}">
                    <div class="d-flex justify-content-between align-items-center mb-3">
                        <h6 class="mb-0">Short Answer Question ${questionIndex + 1} (From Bank)</h6>
                        <button type="button" class="btn btn-sm btn-outline-danger" onclick="removeQuestion('${question.question_type}', ${questionIndex})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                    <div class="mb-3">
                        <label class="form-label">Question Text *</label>
                        <textarea class="form-control" id="${prefix}QuestionText_${questionIndex}" rows="2" required>${escapeHtml(question.question_text)}</textarea>
                    </div>
                    <div class="mb-3">
                        <label class="form-label">CLO</label>
                        <select class="form-select" id="${prefix}Clo_${questionIndex}">
                            <option value="">Select CLO</option>
                            <option value="1" ${question.clo_number == 1 ? 'selected' : ''}>CLO 1</option>
                            <option value="2" ${question.clo_number == 2 ? 'selected' : ''}>CLO 2</option>
                            <option value="3" ${question.clo_number == 3 ? 'selected' : ''}>CLO 3</option>
                        </select>
                    </div>
                    <div class="mb-3">
                        <label class="form-label">Correct Answer *</label>
                        <textarea class="form-control" id="${prefix}CorrectAnswer_${questionIndex}" rows="2" required>${escapeHtml(question.correct_answer || '')}</textarea>
                    </div>
                    <div class="mb-3">
                        <label for="${prefix}Explanation_${questionIndex}" class="form-label">Explanation</label>
                        <textarea class="form-control" id="${prefix}Explanation_${questionIndex}" rows="2">${escapeHtml(question.explanation || '')}</textarea>
                    </div>
                </div>
            `;
            break;
    }

    document.getElementById(containerId).insertAdjacentHTML('beforeend', questionHTML);
    calculateTotalMarks();
    showToast(`${sectionName} Question ${questionIndex + 1} added from Question Bank.`, 'success');
}

// Remove a question from the form for a given section type
function removeQuestion(sectionType, questionIndex) {
    let containerId = '';
    switch (sectionType) {
        case 'MCQ':
            containerId = 'mcqQuestionsContainer';
            break;
        case 'FILL_BLANKS':
            containerId = 'fillBlanksQuestionsContainer';
            break;
        case 'TRUE_FALSE':
            containerId = 'trueFalseQuestionsContainer';
            break;
        case 'SHORT_ANSWER':
            containerId = 'shortAnswersQuestionsContainer';
            break;
        default:
            console.warn('Unknown section type for removeQuestion:', sectionType);
            return;
    }

    const questionItem = document.querySelector(`#${containerId} .question-item[data-question-index="${questionIndex}"]`);
    if (questionItem) {
        questionItem.remove();
        // Re-index remaining questions
        updateQuestionIndices(sectionType);
    }
}

// Update question indices after removal for a given section type
function updateQuestionIndices(sectionType) {
    let containerId = '';
    switch (sectionType) {
        case 'MCQ':
            containerId = 'mcqQuestionsContainer';
            break;
        case 'FILL_BLANKS':
            containerId = 'fillBlanksQuestionsContainer';
            break;
        case 'TRUE_FALSE':
            containerId = 'trueFalseQuestionsContainer';
            break;
        case 'SHORT_ANSWER':
            containerId = 'shortAnswersQuestionsContainer';
            break;
        default:
            console.warn('Unknown section type for updateQuestionIndices:', sectionType);
            return;
    }

    const container = document.getElementById(containerId);
    if (!container) return;

    const questionItems = container.querySelectorAll('.question-item');

    questionItems.forEach((item, index) => {
        const oldIndex = item.getAttribute('data-question-index');

        // Update IDs based on sectionType
        if (sectionType === 'MCQ') {
            // Update question text
            const qText = item.querySelector(`#mcqQuestionText_${oldIndex}`);
            if (qText) qText.id = `mcqQuestionText_${index}`;
            const cloSelMcq = item.querySelector(`#mcqClo_${oldIndex}`);
            if (cloSelMcq) cloSelMcq.id = `mcqClo_${index}`;

            // Update options
            const optA = item.querySelector(`#mcqOptionA_${oldIndex}`);
            if (optA) optA.id = `mcqOptionA_${index}`;

            const optB = item.querySelector(`#mcqOptionB_${oldIndex}`);
            if (optB) optB.id = `mcqOptionB_${index}`;

            const optC = item.querySelector(`#mcqOptionC_${oldIndex}`);
            if (optC) optC.id = `mcqOptionC_${index}`;

            const optD = item.querySelector(`#mcqOptionD_${oldIndex}`);
            if (optD) optD.id = `mcqOptionD_${index}`;

            // Update radio buttons
            const radios = item.querySelectorAll(`input[name="mcqCorrectAnswer_${oldIndex}"]`);
            radios.forEach(radio => {
                radio.name = `mcqCorrectAnswer_${index}`;
                radio.id = radio.id.replace(`_${oldIndex}`, `_${index}`);
            });

            // Update labels
            const labels = item.querySelectorAll(`label[for*="mcqCorrect"]`);
            labels.forEach(label => {
                label.setAttribute('for', label.getAttribute('for').replace(`_${oldIndex}`, `_${index}`));
            });
        } else if (sectionType === 'FILL_BLANKS') {
            const qText = item.querySelector(`#fillBlanksQuestionText_${oldIndex}`);
            if (qText) qText.id = `fillBlanksQuestionText_${index}`;

            const answers = item.querySelector(`#fillBlanksAnswers_${oldIndex}`);
            if (answers) answers.id = `fillBlanksAnswers_${index}`;
            const cloSelFill = item.querySelector(`#fillBlanksClo_${oldIndex}`);
            if (cloSelFill) cloSelFill.id = `fillBlanksClo_${index}`;
        } else if (sectionType === 'TRUE_FALSE') {
            const qText = item.querySelector(`#trueFalseQuestionText_${oldIndex}`);
            if (qText) qText.id = `trueFalseQuestionText_${index}`;
            const cloSelTf = item.querySelector(`#trueFalseClo_${oldIndex}`);
            if (cloSelTf) cloSelTf.id = `trueFalseClo_${index}`;

            const correct = item.querySelector(`#trueFalseCorrectAnswer_${oldIndex}`);
            if (correct) correct.id = `trueFalseCorrectAnswer_${index}`;
        } else if (sectionType === 'SHORT_ANSWER') {
            const qText = item.querySelector(`#shortAnswersQuestionText_${oldIndex}`);
            if (qText) qText.id = `shortAnswersQuestionText_${index}`;
            const cloSelSa = item.querySelector(`#shortAnswersClo_${oldIndex}`);
            if (cloSelSa) cloSelSa.id = `shortAnswersClo_${index}`;
        }

        // Update data-question-index
        item.setAttribute('data-question-index', index);

        // Update header
        const header = item.querySelector('h6');
        if (header) {
            let sectionName = '';
            switch (sectionType) {
                case 'MCQ': sectionName = 'MCQ Question'; break;
                case 'FILL_BLANKS': sectionName = 'Fill in the Blanks Question'; break;
                case 'TRUE_FALSE': sectionName = 'True/False Question'; break;
                case 'SHORT_ANSWER': sectionName = 'Short Answer Question'; break;
            }
            header.textContent = `${sectionName} ${index + 1}`;
        }

        // Update button onclick
        const removeBtn = item.querySelector('button[onclick*="removeQuestion"]');
        if (removeBtn) {
            removeBtn.setAttribute('onclick', `removeQuestion('${sectionType}', ${index})`);
        }
    });
}
