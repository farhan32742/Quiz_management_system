function yearOptions(start = new Date().getFullYear() - 1, count = 6) {
  const years = [];
  for (let i = 0; i < count; i++) {
    years.push(start + i);
  }
  return years;
}

async function apiRequest(path, options = {}) {
  // Try sessionStorage first, then localStorage
  let token = sessionStorage.getItem('token');
  if (!token) {
    token = localStorage.getItem('token');
  }

  const res = await fetch('/api/exams' + (path.startsWith('/') ? path : '/' + path), {
    headers: {
      'Content-Type': 'application/json',
      'Authorization': token ? `Bearer ${token}` : undefined
    },
    credentials: 'include',
    ...options
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

async function loadTab(status) {
  const data = await apiRequest('/mine' + (status ? `?status=${status}` : ''));
  if (status === 'PUBLISHED') renderPublished(data); else if (status === 'ARCHIVED') renderArchived(data); else renderDraft(data.filter(ex=>ex.status === 'DRAFT'));
}

function renderDraft(exams) {
  const tbody = document.getElementById('draftTable');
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
    tr.innerHTML = `<td>${ex.exam_name}</td><td>${marks}</td><td><button class="btn btn-primary btn-sm">Publish</button></td>`;
    tr.querySelector('button').onclick = () => openPublishModal(ex);
    tbody.appendChild(tr);
  });
}

function renderPublished(exams) {
  const tbody = document.getElementById('publishedTable');
  tbody.innerHTML = '';
  if (!exams.length) { tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">No published exams</td></tr>'; return; }
  exams.forEach(ex => {
    const tr = document.createElement('tr');
    const sections = (ex.section_ids || '').split(',').filter(Boolean).join(', ');
    tr.innerHTML = `<td>${ex.exam_name}</td><td>${sections || '-'}</td><td>${ex.semester_id || '-'}</td><td>${ex.batch_id || '-'}</td><td>${ex.term || '-'}</td><td>${ex.year || '-'}</td><td>${ex.status}</td>`;
    tbody.appendChild(tr);
  });
}

function renderArchived(exams) {
  const tbody = document.getElementById('archivedTable');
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
    
    // Format published date - use updated_at for published exams, or show "Not Published" for drafts
    let publishedDate = 'Not Published';
    if (ex.status === 'PUBLISHED' && ex.updated_at) {
      const date = new Date(ex.updated_at);
      publishedDate = date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
    }
    
    tr.innerHTML = `
      <td>${ex.exam_name}</td>
      <td>${marks}</td>
      <td>${publishedDate}</td>
      <td><button class="btn btn-primary btn-sm">Publish</button></td>
    `;
    
    // Add click handler for all exams (both DRAFT and PUBLISHED can be republished)
    tr.querySelector('button').onclick = () => openPublishModal(ex);
    tbody.appendChild(tr);
  });
}

async function openPublishModal(exam) {
  window.__currentExam = exam;
  // Load dropdowns for class/semester/batch/sections
  // Get token from sessionStorage first, then localStorage
  let token = sessionStorage.getItem('token');
  if (!token) {
    token = localStorage.getItem('token');
  }
  
  const [classes, semesters, batches, sections] = await Promise.all([
    fetch('/api/admin/classes', { headers: { Authorization: `Bearer ${token}` } }).then(r=>r.json()).then(d=>d.classes||[]),
    fetch('/api/admin/semesters', { headers: { Authorization: `Bearer ${token}` } }).then(r=>r.json()).then(d=>d.semesters||[]),
    fetch('/api/admin/batches', { headers: { Authorization: `Bearer ${token}` } }).then(r=>r.json()).then(d=>d.batches||[]),
    fetch('/api/admin/sections', { headers: { Authorization: `Bearer ${token}` } }).then(r=>r.json()).then(d=>d.sections||[])
  ]);

  const fill = (id, items, value='id', label='class_name') => {
    const el = document.getElementById(id);
    el.innerHTML = '';
    items.forEach(it => {
      const opt = document.createElement('option');
      opt.value = it[value];
      opt.textContent = it[label] || it.semester_name || it.batch_name || it.section_name;
      el.appendChild(opt);
    });
  };

  fill('pubClass', classes, 'id', 'class_name');
  fill('pubSemester', semesters, 'id', 'semester_name');
  fill('pubBatch', batches, 'id', 'batch_name');

  const sectWrap = document.getElementById('pubSections');
  sectWrap.innerHTML = '';
  sections.forEach(s => {
    const id = `section_${s.id}`;
    const div = document.createElement('div');
    div.className = 'form-check me-3';
    div.innerHTML = `<input class="form-check-input" type="checkbox" id="${id}" value="${s.id}"><label class="form-check-label" for="${id}">${s.section_name}</label>`;
    sectWrap.appendChild(div);
  });

  const years = yearOptions();
  const yearSelect = document.getElementById('year');
  yearSelect.innerHTML = '';
  years.forEach(y => { const o = document.createElement('option'); o.value = y; o.textContent = y; yearSelect.appendChild(o); });

  // Calculate end time based on start + duration
  const startEl = document.getElementById('pubStartTime');
  const durationEl = document.getElementById('pubDuration');
  const endEl = document.getElementById('pubEndTime');
  const recalcEnd = () => {
    const startVal = startEl.value;
    const dur = parseInt(durationEl.value, 10);
    if (startVal && dur && dur > 0) {
      const startDate = new Date(startVal);
      const endDate = new Date(startDate.getTime() + dur * 60000);
      const pad = n => String(n).padStart(2, '0');
      const iso = `${endDate.getFullYear()}-${pad(endDate.getMonth()+1)}-${pad(endDate.getDate())}T${pad(endDate.getHours())}:${pad(endDate.getMinutes())}`;
      endEl.value = iso;
    } else {
      endEl.value = '';
    }
  };
  startEl.addEventListener('change', recalcEnd);
  durationEl.addEventListener('input', recalcEnd);

  const modal = new bootstrap.Modal(document.getElementById('publishModal'));
  document.getElementById('publishConfirmBtn').onclick = publishCurrentExam;
  modal.show();
}

async function publishCurrentExam() {
  try {
    console.log('Publishing exam...');
    const ex = window.__currentExam;
    const term = document.getElementById('term').value;
    const year = parseInt(document.getElementById('year').value, 10);
    const classId = parseInt(document.getElementById('pubClass').value, 10);
    const semesterId = parseInt(document.getElementById('pubSemester').value, 10);
    const batchId = parseInt(document.getElementById('pubBatch').value, 10);
    const sectionIds = Array.from(document.querySelectorAll('#pubSections input:checked')).map(i=>parseInt(i.value,10));
    const startTime = document.getElementById('pubStartTime').value || null;
    const durationMinutes = parseInt(document.getElementById('pubDuration').value, 10) || null;
    const passingMarks = parseInt(document.getElementById('pubPassingMarks').value, 10);
    const endTime = document.getElementById('pubEndTime').value || null;

    // Simple client-side required validation
    const missing = [];
    if (!term) missing.push('Term');
    if (!year || isNaN(year)) missing.push('Year');
    if (!startTime) missing.push('Start Time');
    if (!durationMinutes || isNaN(durationMinutes) || durationMinutes <= 0) missing.push('Duration');
    if (passingMarks === undefined || passingMarks === null || isNaN(passingMarks)) missing.push('Passing Marks');
    if (!classId || isNaN(classId)) missing.push('Class');
    if (!semesterId || isNaN(semesterId)) missing.push('Semester');
    if (!batchId || isNaN(batchId)) missing.push('Batch');
    if (missing.length) {
      alert('Please fill required fields: ' + missing.join(', '));
      return;
    }

    console.log('Publish data:', { 
      examId: ex.id, 
      term, 
      year, 
      classId, 
      semesterId, 
      batchId, 
      sectionIds, 
      startTime, 
      durationMinutes, 
      passingMarks, 
      endTime 
    });

    const response = await apiRequest(`/${ex.id}/publish`, {
      method: 'POST',
      body: JSON.stringify({ term, year, classId, semesterId, batchId, sectionIds, startTime, durationMinutes, passingMarks, endTime })
    });

    console.log('Publish response:', response);

    // Show success message
    alert('Exam published successfully!');

    // Reload lists
    await Promise.all([
      loadTab('DRAFT'),
      loadTab('PUBLISHED'),
      loadTab('ARCHIVED')
    ]);

    bootstrap.Modal.getInstance(document.getElementById('publishModal')).hide();
  } catch (error) {
    console.error('Error publishing exam:', error);
    alert('Error publishing exam: ' + error.message);
  }
}

// Init
document.addEventListener('DOMContentLoaded', async () => {
  await loadTab('DRAFT');
  document.getElementById('published-tab').addEventListener('shown.bs.tab', () => loadTab('PUBLISHED'));
  document.getElementById('archived-tab').addEventListener('shown.bs.tab', () => loadTab('ARCHIVED'));
});


