const API_BASE = `${window.location.origin}/api`;

// Utility functions for authentication and role checking
function getUser() {
    // Try to get user from current session storage first, then fallback to localStorage
    let userJson = sessionStorage.getItem('user');
    if (!userJson) {
        userJson = localStorage.getItem('user');
    }
    if (!userJson) return null;
    try {
        return JSON.parse(userJson);
    } catch {
        return null;
    }
}

function getCurrentRole() {
    const user = getUser();
    return user ? user.role : null;
}

function requireRole(allowedRoles) {
    const user = getUser();
    if (!user || !user.role) return false;
    return allowedRoles.includes(user.role);
}

// Role-specific storage functions
function getRoleStorageKey(role) {
    return `user_${role.toLowerCase()}`;
}

function getTokenStorageKey(role) {
    return `token_${role.toLowerCase()}`;
}

function setUserData(user, token) {
    const role = user.role;
    const userKey = getRoleStorageKey(role);
    const tokenKey = getTokenStorageKey(role);
    
    // Store in both sessionStorage (for current tab) and localStorage (for persistence)
    sessionStorage.setItem('user', JSON.stringify(user));
    sessionStorage.setItem('token', token);
    localStorage.setItem(userKey, JSON.stringify(user));
    localStorage.setItem(tokenKey, token);
    
    // Also store current user for backward compatibility and general access
    localStorage.setItem('user', JSON.stringify(user));
    localStorage.setItem('token', token);
}

function clearUserData() {
    // Clear current session
    sessionStorage.removeItem('user');
    sessionStorage.removeItem('token');
    
    // Clear all role-specific data
    localStorage.removeItem('user_admin');
    localStorage.removeItem('token_admin');
    localStorage.removeItem('user_teacher');
    localStorage.removeItem('token_teacher');
    localStorage.removeItem('user_student');
    localStorage.removeItem('token_student');
    
    // Clear generic storage
    localStorage.removeItem('user');
    localStorage.removeItem('token');
}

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

function showError(message) {
    const errorDiv = document.getElementById('errorMessage');
    if (errorDiv) {
        errorDiv.textContent = message;
        errorDiv.style.display = 'block';
    } else {
        showToast(message, 'danger');
    }
}

function clearError() {
    const errorDiv = document.getElementById('errorMessage');
    if (errorDiv) {
        errorDiv.style.display = 'none';
    }
}

function logout() {
    // Clear all stored data using the new function
    clearUserData();
    
    // Clear any cached data
    if (typeof window !== 'undefined' && window.cachedProfile !== undefined) {
        window.cachedProfile = null;
    }
    
    // Redirect to login page
    window.location.href = 'index.html';
}

// API helper function
async function apiRequest(endpoint, options = {}) {
    const url = `${API_BASE}${endpoint}`;
    // Try sessionStorage first, then localStorage
    let token = sessionStorage.getItem('token');
    if (!token) {
        token = localStorage.getItem('token');
    }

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

// Authentication functions
async function login(email, password, role) {
    console.log('Attempting to log in with:', { email, password, role }); // Log email, password, and role
    try {
        const response = await fetch(`${API_BASE}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ loginId: email, password, role }),
        });
        console.log('Response status:', response.status); // Log response status
        const data = await response.json();
        console.log('Response data:', data); // Log response data

        if (!response.ok) {
            throw new Error(data.error || 'Login failed');
        }

        // Store token and user data using the new role-specific storage
        setUserData(data.user, data.token);
        
        // Clear any cached data to ensure fresh data is loaded
        if (typeof window !== 'undefined' && window.cachedProfile !== undefined) {
            window.cachedProfile = null;
        }

        // Redirect based on role
        switch (data.user.role) {
            case 'Admin':
                window.location.href = 'admin-dashboard.html';
                break;
            case 'Teacher':
                window.location.href = 'teacher-dashboard.html';
                break;
            case 'Student':
                window.location.href = 'student-dashboard.html';
                break;
            default:
                window.location.href = 'index.html';
        }
    } catch (error) {
        showError(error.message);
    }
}

async function registerTeacher(formData) {
    try {
        const data = await apiRequest('/auth/register/teacher', {
            method: 'POST',
            body: JSON.stringify(formData)
        });
        
        // Show success message
        showToast('Registration submitted successfully! Please wait for admin approval.', 'success');
        
        // Redirect to login page after a short delay
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 3000);
    } catch (error) {
        showError(error.message || 'Registration failed');
    }
}

async function registerStudent(formData) {
    try {
        const data = await apiRequest('/auth/register/student', {
            method: 'POST',
            body: JSON.stringify(formData)
        });

        // Show success message
        showToast('Registration successful! Your student ID is: ' + data.userCode, 'success');

        // Redirect to login page after a short delay
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 3000);
    } catch (error) {
        showError(error.message || 'Registration failed');
    }
}

async function registerAdmin(formData) {
    try {
        const data = await apiRequest('/auth/register/admin', {
            method: 'POST',
            body: JSON.stringify(formData)
        });

        // Show success message
        showToast('Admin registration successful! Your admin ID is: ' + data.userCode, 'success');

        // Redirect to login page after a short delay
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 3000);
    } catch (error) {
        showError(error.message || 'Registration failed');
    }
}

// Page initialization function to handle role conflicts
function initializePageAuth() {
    // Check if there's a role mismatch
    const currentUser = getUser();
    const currentPath = window.location.pathname;
    
    if (currentUser) {
        const expectedRole = getExpectedRoleFromPath(currentPath);
        if (expectedRole && currentUser.role !== expectedRole) {
            console.warn(`Role mismatch detected. Current user: ${currentUser.role}, Expected: ${expectedRole}`);
            // Clear session and redirect to login
            clearUserData();
            showToast('Session expired. Please log in again.', 'warning');
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 2000);
            return false;
        }
        
        // Update UI with current user info
        updateUserInterface(currentUser);
    }
    
    return true;
}

function getExpectedRoleFromPath(path) {
    if (path.includes('admin-')) return 'Admin';
    if (path.includes('teacher-') || path.includes('quiz-creation.html')) return 'Teacher';
    if (path.includes('student-')) return 'Student';
    if (path.includes('my-exams.html')) return 'Admin'; // My exams is admin-only
    return null;
}

function updateUserInterface(user) {
    // Update user name in navbar if element exists
    const userNameElement = document.getElementById('userName');
    if (userNameElement) {
        userNameElement.textContent = user.firstName + ' ' + user.lastName;
    }
    
    // Update any other user-specific UI elements
    const roleElement = document.getElementById('userRole');
    if (roleElement) {
        roleElement.textContent = user.role;
    }
}

// Session restoration for role switching
function restoreUserSession() {
    const currentPath = window.location.pathname;
    const expectedRole = getExpectedRoleFromPath(currentPath);
    
    if (expectedRole) {
        // Try to restore session for the expected role
        const userKey = getRoleStorageKey(expectedRole);
        const tokenKey = getTokenStorageKey(expectedRole);
        
        const userData = localStorage.getItem(userKey);
        const tokenData = localStorage.getItem(tokenKey);
        
        if (userData && tokenData) {
            try {
                const user = JSON.parse(userData);
                // Restore session for this role
                sessionStorage.setItem('user', userData);
                sessionStorage.setItem('token', tokenData);
                // Also update current user for backward compatibility
                localStorage.setItem('user', userData);
                localStorage.setItem('token', tokenData);
                
                console.log(`Session restored for ${expectedRole}:`, user.username);
                return true;
            } catch (error) {
                console.error('Error restoring session:', error);
            }
        }
    }
    
    return false;
}

// Auto-initialize when page loads
document.addEventListener('DOMContentLoaded', function() {
    // Try to restore session first
    if (!restoreUserSession()) {
        // If no session to restore, initialize normally
        initializePageAuth();
    } else {
        // Session restored, just update UI
        const user = getUser();
        if (user) {
            updateUserInterface(user);
        }
    }
});
