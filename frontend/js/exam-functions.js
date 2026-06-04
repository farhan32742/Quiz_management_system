// Exam management functions for admin dashboard

// View exam details
async function viewExam(examId) {
    try {
        const exam = await apiRequest(`/admin/exams/${examId}`);

        // Create and show modal with exam details
        const modalHtml = `
            <div class="modal fade" id="viewExamModal" tabindex="-1">
                <div class="modal-dialog modal-lg">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">Exam Details</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="row">
                                <div class="col-md-6">
                                    <h6>Basic Information</h6>
                                    <table class="table table-sm">
                                        <tr>
                                            <th>Exam Name:</th>
                                            <td>${exam.exam_name}</td>
                                        </tr>
                                        <tr>
                                            <th>Description:</th>
                                            <td>${exam.description || 'N/A'}</td>
                                        </tr>
                                        <tr>
                                            <th>Duration:</th>
                                            <td>${exam.duration_minutes} minutes</td>
                                        </tr>
                                        <tr>
                                            <th>Total Marks:</th>
                                            <td>${exam.total_marks}</td>
                                        </tr>
                                        <tr>
                                            <th>Passing Marks:</th>
                                            <td>${exam.passing_marks}</td>
                                        </tr>
                                    </table>
                                </div>
                                <div class="col-md-6">
                                    <h6>Schedule & Status</h6>
                                    <table class="table table-sm">
                                        <tr>
                                            <th>Start Time:</th>
                                            <td>${new Date(exam.start_time).toLocaleString()}</td>
                                        </tr>
                                        <tr>
                                            <th>End Time:</th>
                                            <td>${new Date(exam.end_time).toLocaleString()}</td>
                                        </tr>
                                        <tr>
                                            <th>Status:</th>
                                            <td>
                                                <span class="badge ${exam.is_published ? 'bg-success' : 'bg-warning'}">
                                                    ${exam.is_published ? 'Published' : 'Draft'}
                                                </span>
                                            </td>
                                        </tr>
                                        <tr>
                                            <th>Created By:</th>
                                            <td>${exam.first_name} ${exam.last_name}</td>
                                        </tr>
                                        <tr>
                                            <th>Created At:</th>
                                            <td>${new Date(exam.created_at).toLocaleString()}</td>
                                        </tr>
                                    </table>
                                </div>
                            </div>
                            ${exam.instructions ? `
                                <div class="mt-3">
                                    <h6>Instructions</h6>
                                    <div class="alert alert-info">
                                        ${exam.instructions}
                                    </div>
                                </div>
                            ` : ''}
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
                            <button type="button" class="btn btn-primary" onclick="editExam(${exam.id})" data-bs-dismiss="modal">Edit Exam</button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Remove existing modal if present
        const existingModal = document.getElementById('viewExamModal');
        if (existingModal) {
            existingModal.remove();
        }

        // Add modal to body
        document.body.insertAdjacentHTML('beforeend', modalHtml);

        // Show modal
        const modal = new bootstrap.Modal(document.getElementById('viewExamModal'));
        modal.show();

    } catch (error) {
        console.error('Error viewing exam:', error);
        showToast('Failed to load exam details', 'danger');
    }
}

// Edit exam
async function editExam(examId) {
    try {
        const exam = await apiRequest(`/admin/exams/${examId}`);

        // Create and show edit modal
        const modalHtml = `
            <div class="modal fade" id="editExamModal" tabindex="-1">
                <div class="modal-dialog modal-lg">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">Edit Exam</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <form id="editExamForm">
                                <input type="hidden" id="editExamId" value="${exam.id}">

                                <div class="row">
                                    <div class="col-md-6">
                                        <div class="mb-3">
                                            <label for="editExamName" class="form-label">Exam Name *</label>
                                            <input type="text" class="form-control" id="editExamName" value="${exam.exam_name}" required>
                                        </div>

                                        <div class="mb-3">
                                            <label for="editDuration" class="form-label">Duration (minutes) *</label>
                                            <input type="number" class="form-control" id="editDuration" value="${exam.duration_minutes}" min="1" required>
                                        </div>

                                        <div class="mb-3">
                                            <label for="editTotalMarks" class="form-label">Total Marks *</label>
                                            <input type="number" class="form-control" id="editTotalMarks" value="${exam.total_marks}" min="1" required>
                                        </div>

                                        <div class="mb-3">
                                            <label for="editPassingMarks" class="form-label">Passing Marks *</label>
                                            <input type="number" class="form-control" id="editPassingMarks" value="${exam.passing_marks}" min="0" required>
                                        </div>
                                    </div>

                                    <div class="col-md-6">
                                        <div class="mb-3">
                                            <label for="editStartTime" class="form-label">Start Time *</label>
                                            <input type="datetime-local" class="form-control" id="editStartTime"
                                                   value="${new Date(exam.start_time).toISOString().slice(0, 16)}" required>
                                        </div>

                                        <div class="mb-3">
                                            <label for="editEndTime" class="form-label">End Time *</label>
                                            <input type="datetime-local" class="form-control" id="editEndTime"
                                                   value="${new Date(exam.end_time).toISOString().slice(0, 16)}" required>
                                        </div>

                                        <div class="mb-3">
                                            <label for="editIsPublished" class="form-label">Status</label>
                                            <select class="form-select" id="editIsPublished">
                                                <option value="false" ${!exam.is_published ? 'selected' : ''}>Draft</option>
                                                <option value="true" ${exam.is_published ? 'selected' : ''}>Published</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>

                                <div class="mb-3">
                                    <label for="editDescription" class="form-label">Description</label>
                                    <textarea class="form-control" id="editDescription" rows="3">${exam.description || ''}</textarea>
                                </div>

                                <div class="mb-3">
                                    <label for="editInstructions" class="form-label">Instructions</label>
                                    <textarea class="form-control" id="editInstructions" rows="3">${exam.instructions || ''}</textarea>
                                </div>
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                            <button type="button" class="btn btn-primary" onclick="updateExam()">Update Exam</button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Remove existing modal if present
        const existingModal = document.getElementById('editExamModal');
        if (existingModal) {
            existingModal.remove();
        }

        // Add modal to body
        document.body.insertAdjacentHTML('beforeend', modalHtml);

        // Show modal
        const modal = new bootstrap.Modal(document.getElementById('editExamModal'));
        modal.show();

    } catch (error) {
        console.error('Error loading exam for edit:', error);
        showToast('Failed to load exam details for editing', 'danger');
    }
}

// Update exam
async function updateExam() {
    try {
        const examId = document.getElementById('editExamId').value;
        const startTime = document.getElementById('editStartTime').value;
        const endTime = document.getElementById('editEndTime').value;

        // Validate date/time
        if (new Date(startTime) >= new Date(endTime)) {
            showToast('End time must be after start time', 'danger');
            return;
        }

        const examData = {
            examName: document.getElementById('editExamName').value,
            description: document.getElementById('editDescription').value,
            durationMinutes: parseInt(document.getElementById('editDuration').value),
            totalMarks: parseInt(document.getElementById('editTotalMarks').value),
            passingMarks: parseInt(document.getElementById('editPassingMarks').value),
            startTime: startTime,
            endTime: endTime,
            instructions: document.getElementById('editInstructions').value,
            isPublished: document.getElementById('editIsPublished').value === 'true'
        };

        await apiRequest(`/admin/exams/${examId}`, {
            method: 'PUT',
            body: JSON.stringify(examData)
        });

        showToast('Exam updated successfully');

        // Close modal and reload exams
        bootstrap.Modal.getInstance(document.getElementById('editExamModal')).hide();
        loadAllExams();

    } catch (error) {
        console.error('Error updating exam:', error);
        showToast(error.message || 'Failed to update exam', 'danger');
    }
}

// Make functions globally available
window.viewExam = viewExam;
window.editExam = editExam;
window.updateExam = updateExam;
