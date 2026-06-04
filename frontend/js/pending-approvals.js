async function fetchPendingApprovals() {
    try {
        const data = await apiRequest('/admin/pending-approvals');
        const container = document.getElementById('pendingApprovalsList');
        container.innerHTML = '';

        if (data.users.length === 0) {
            container.innerHTML = '<div class="alert alert-info">No pending approvals.</div>';
            return;
        }

        data.users.forEach(user => {
            const userItem = document.createElement('div');
            userItem.className = 'list-group-item d-flex justify-content-between align-items-center';

            userItem.innerHTML = `
                <div>
                    <h5>${user.first_name} ${user.last_name}</h5>
                    <p>Email: ${user.email}<br/>Role: ${user.role_name}<br/>
                    Department: ${user.department || 'Not specified'}<br/>
                    Qualification: ${user.qualification || 'Not specified'}<br/>
                    Experience: ${user.experience_years || 0} years
                    </p>
                </div>
                <div>
                    <button class="btn btn-success btn-sm me-2" onclick="approveUser(${user.id})">Approve</button>
                    <button class="btn btn-danger btn-sm" onclick="rejectUser(${user.id})">Reject</button>
                </div>
            `;

            container.appendChild(userItem);
        });
    } catch (error) {
        console.error('Error fetching pending approvals:', error);
        showToast('Failed to load pending approvals', 'danger');
    }
}

async function approveUser(userId) {
    try {
        await apiRequest(`/admin/approve-user/${userId}`, { method: 'POST' });
        showToast('User approved successfully');
        fetchPendingApprovals();
    } catch (error) {
        showToast('Failed to approve user', 'danger');
    }
}

async function rejectUser(userId) {
    try {
        await apiRequest(`/admin/reject-user/${userId}`, { method: 'POST' });
        showToast('User rejected successfully');
        fetchPendingApprovals();
    } catch (error) {
        showToast('Failed to reject user', 'danger');
    }
}

// Initialize page
document.addEventListener('DOMContentLoaded', () => {
    fetchPendingApprovals();

    // Display logged in user name
    const user = getUser();
    if (user) {
        document.getElementById('userName').textContent = user.firstName;
    }
});

// Logout function
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'login.html';
}
