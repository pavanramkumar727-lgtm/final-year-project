// ========================================
// LEAVEFLOW — MAIN APP
// ========================================

let currentUser = null;
let calYear = new Date().getFullYear();
let calMonth = new Date().getMonth();

// ── INIT ──────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  const stored = sessionStorage.getItem('lf_user');
  if (!stored) { window.location.href = 'index.html'; return; }

  currentUser = JSON.parse(stored);
  initUI();
  renderDashboard();
  renderLogs();
  renderCalendar();
});

function initUI() {
  const initials = currentUser.name.split(' ').map(n => n[0]).join('');
  document.getElementById('sidebarAvatar').textContent = initials;
  document.getElementById('sidebarName').textContent = currentUser.name;
  document.getElementById('sidebarRole').textContent = currentUser.role === 'admin' ? '🛡️ Admin' : '👤 Employee';
  document.getElementById('pageSubtitle').textContent = `Welcome back, ${currentUser.name.split(' ')[0]}!`;

  // Profile
  document.getElementById('profileAvatar').textContent = initials;
  document.getElementById('profileName').textContent = currentUser.name;
  document.getElementById('profileEmail').textContent = currentUser.email;
  document.getElementById('profileNameInput').value = currentUser.name;
  document.getElementById('profileEmailInput').value = currentUser.email;
  const roleEl = document.getElementById('profileRole');
  roleEl.textContent = currentUser.role === 'admin' ? '🛡️ Administrator' : '👤 Employee';
  roleEl.className = 'role-badge ' + (currentUser.role === 'admin' ? 'role-admin' : 'role-employee');

  // Hide admin nav for employees
  if (currentUser.role !== 'admin') {
    document.getElementById('adminNav').style.display = 'none';
  }

  updatePendingBadge();
  setTodayDates();
  sysLog('info', 'Dashboard loaded', currentUser.email);
}

function setTodayDates() {
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('startDate').value = today;
  document.getElementById('endDate').value = today;
  calcDays();
}

// ── STORAGE HELPERS ───────────────────────
function getLeaves() { return JSON.parse(localStorage.getItem('lf_leaves') || '[]'); }
function saveLeaves(l) { localStorage.setItem('lf_leaves', JSON.stringify(l)); }

function getMyLeaves() {
  return getLeaves().filter(l => l.email === currentUser.email);
}

function seedData() {
  if (getLeaves().length > 0) return;
  const now = new Date();
  const fmt = (d) => d.toISOString().split('T')[0];
  const d = (offset) => { const x = new Date(now); x.setDate(x.getDate() + offset); return fmt(x); };

  const seed = [
    { id: uid(), email: 'emp@company.com', name: 'Jamie Smith', type: 'Annual', from: d(-20), to: d(-18), days: 3, reason: 'Family vacation', status: 'Approved', priority: 'Normal', contact: '', created: d(-25) },
    { id: uid(), email: 'emp@company.com', name: 'Jamie Smith', type: 'Sick',   from: d(-10), to: d(-10), days: 1, reason: 'Fever and cold', status: 'Approved', priority: 'Normal', contact: '', created: d(-10) },
    { id: uid(), email: 'emp@company.com', name: 'Jamie Smith', type: 'Annual', from: d(5),   to: d(7),   days: 3, reason: 'Holiday trip', status: 'Pending',  priority: 'Normal', contact: '9876543210', created: fmt(now) },
    { id: uid(), email: 'admin@company.com', name: 'Alex Johnson', type: 'Personal', from: d(-5), to: d(-4), days: 2, reason: 'Personal errands', status: 'Approved', priority: 'Normal', contact: '', created: d(-6) },
  ];
  saveLeaves(seed);

  // Seed logs
  const logs = JSON.parse(localStorage.getItem('lf_logs') || '[]');
  if (logs.length === 0) {
    const seedLogs = [
      { level: 'auth', msg: 'User login successful', user: 'emp@company.com', time: new Date(now - 86400000*2).toISOString() },
      { level: 'success', msg: 'Leave request submitted', user: 'emp@company.com', time: new Date(now - 86400000).toISOString() },
      { level: 'info', msg: 'Leave approved by admin', user: 'admin@company.com', time: new Date(now - 3600000).toISOString() },
    ];
    localStorage.setItem('lf_logs', JSON.stringify(seedLogs));
  }
}

function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

// ── PAGES ─────────────────────────────────
const pageTitles = {
  dashboard: ['Dashboard', 'Overview of your leave status'],
  apply:     ['Apply Leave', 'Submit a new leave request'],
  myleaves:  ['My Leaves', 'Your leave history & balances'],
  calendar:  ['Calendar', 'Team leave calendar'],
  requests:  ['Pending Requests', 'Review and manage requests'],
  employees: ['Employees', 'All employee leave summary'],
  logs:      ['Activity Logs', 'System and user activity'],
  profile:   ['Profile', 'Your account settings']
};

function showPage(name, navBtn) {
  document.querySelectorAll('.page-section').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  const section = document.getElementById('page-' + name);
  if (section) section.classList.add('active');
  if (navBtn) navBtn.classList.add('active');

  const [title, sub] = pageTitles[name] || [name, ''];
  document.getElementById('pageTitle').textContent = title;
  document.getElementById('pageSubtitle').textContent = sub;

  // Lazy render
  if (name === 'myleaves')   renderMyLeaves();
  if (name === 'requests')   renderPending();
  if (name === 'employees')  renderEmployees();
  if (name === 'logs')       renderLogs();
  if (name === 'calendar')   renderCalendar();
}

// ── DASHBOARD ─────────────────────────────
function renderDashboard() {
  seedData();
  const leaves = getMyLeaves();
  const pending  = leaves.filter(l => l.status === 'Pending').length;
  const approved = leaves.filter(l => l.status === 'Approved').length;

  // Calculate balance
  const usedAnnual  = leaves.filter(l => l.type === 'Annual'   && l.status === 'Approved').reduce((s,l) => s+l.days, 0);
  const usedSick    = leaves.filter(l => l.type === 'Sick'     && l.status === 'Approved').reduce((s,l) => s+l.days, 0);
  document.getElementById('statAnnual').textContent  = Math.max(0, 20 - usedAnnual);
  document.getElementById('statSick').textContent    = Math.max(0, 10 - usedSick);
  document.getElementById('statPending').textContent = pending;
  document.getElementById('statApproved').textContent = approved;

  // Recent table
  const allLeaves = currentUser.role === 'admin' ? getLeaves() : getMyLeaves();
  const recent = allLeaves.slice(0, 6);
  const tbody = document.getElementById('recentTable');
  tbody.innerHTML = recent.length === 0
    ? `<tr><td colspan="6" style="text-align:center;padding:28px;color:var(--c-muted)">No leave requests yet</td></tr>`
    : recent.map(l => `
      <tr>
        <td><div class="emp-cell"><span class="av ${avColor(l.name)}">${initials(l.name)}</span>${l.name}</div></td>
        <td>${typeIcon(l.type)} ${l.type}</td>
        <td>${fmtDate(l.from)}</td>
        <td>${fmtDate(l.to)}</td>
        <td><strong>${l.days}</strong></td>
        <td><span class="badge badge-${l.status.toLowerCase()}">${statusDot(l.status)} ${l.status}</span></td>
      </tr>`).join('');

  updatePendingBadge();
}

// ── SUBMIT LEAVE ──────────────────────────
function calcDays() {
  const from = document.getElementById('startDate').value;
  const to   = document.getElementById('endDate').value;
  if (!from || !to) return;
  const diff = Math.ceil((new Date(to) - new Date(from)) / 86400000) + 1;
  const days = Math.max(1, diff);
  const preview = document.getElementById('daysPreview');
  preview.style.display = 'block';
  document.getElementById('daysCount').textContent = days;
}

function submitLeave() {
  const type     = document.getElementById('leaveType').value;
  const priority = document.getElementById('leavePriority').value;
  const from     = document.getElementById('startDate').value;
  const to       = document.getElementById('endDate').value;
  const reason   = document.getElementById('leaveReason').value.trim();
  const contact  = document.getElementById('contactInfo').value.trim();

  if (!from || !to || !reason) {
    showToast('Please fill in all required fields.', 'warn');
    return;
  }
  if (new Date(to) < new Date(from)) {
    showToast('End date cannot be before start date.', 'error');
    return;
  }

  const days = Math.ceil((new Date(to) - new Date(from)) / 86400000) + 1;
  const leave = {
    id: uid(),
    email: currentUser.email,
    name:  currentUser.name,
    type, priority, from, to, days, reason, contact,
    status: 'Pending',
    created: new Date().toISOString().split('T')[0]
  };

  const leaves = getLeaves();
  leaves.unshift(leave);
  saveLeaves(leaves);

  sysLog('success', `Leave request submitted: ${type} (${days} days)`, currentUser.email);
  showToast(`Leave request submitted successfully! 🎉`, 'success');
  updatePendingBadge();

  // Reset form
  document.getElementById('leaveReason').value = '';
  document.getElementById('contactInfo').value = '';
  document.getElementById('daysPreview').style.display = 'none';
  setTodayDates();

  showPage('myleaves', null);
}

// ── MY LEAVES ─────────────────────────────
function renderMyLeaves(filter = 'all') {
  const leaves = getMyLeaves().filter(l => filter === 'all' || l.status === filter);

  // Balance cards
  const used = { Annual: 0, Sick: 0, Personal: 0 };
  getMyLeaves().filter(l => l.status === 'Approved').forEach(l => {
    if (used[l.type] !== undefined) used[l.type] += l.days;
  });
  const total = { Annual: 20, Sick: 10, Personal: 5 };
  document.getElementById('balanceGrid').innerHTML = Object.entries(total).map(([type, max]) => {
    const left = Math.max(0, max - (used[type] || 0));
    const pct  = Math.round((left / max) * 100);
    return `
      <div class="balance-card ${type.toLowerCase()}">
        <div class="type">${typeIcon(type)} ${type} Leave</div>
        <div class="count">${left}</div>
        <div class="sub">${used[type]||0} of ${max} used</div>
        <div class="balance-bar"><div class="balance-fill" style="width:${pct}%"></div></div>
      </div>`;
  }).join('');

  const tbody = document.getElementById('myLeavesTable');
  tbody.innerHTML = leaves.length === 0
    ? `<tr><td colspan="7" style="text-align:center;padding:28px;color:var(--c-muted)">No leave requests found</td></tr>`
    : leaves.map(l => `
      <tr>
        <td>${typeIcon(l.type)} ${l.type}</td>
        <td>${fmtDate(l.from)}</td>
        <td>${fmtDate(l.to)}</td>
        <td><strong>${l.days}</strong></td>
        <td style="max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${l.reason}">${l.reason}</td>
        <td><span class="badge badge-${l.status.toLowerCase()}">${statusDot(l.status)} ${l.status}</span></td>
        <td>${l.status === 'Pending'
          ? `<button class="btn-sm btn-cancel" onclick="cancelLeave('${l.id}')">Cancel</button>`
          : '—'}</td>
      </tr>`).join('');
}

function filterLeaves(val) { renderMyLeaves(val); }

function cancelLeave(id) {
  openModal('Cancel Request', 'Are you sure you want to cancel this leave request?', () => {
    const leaves = getLeaves().map(l => l.id === id ? { ...l, status: 'Cancelled' } : l);
    saveLeaves(leaves);
    sysLog('warn', 'Leave request cancelled by employee', currentUser.email);
    showToast('Leave request cancelled.', 'warn');
    renderMyLeaves();
    updatePendingBadge();
  });
}

// ── ADMIN REQUESTS ─────────────────────────
function renderPending() {
  const pending = getLeaves().filter(l => l.status === 'Pending');
  const tbody = document.getElementById('pendingTable');
  tbody.innerHTML = pending.length === 0
    ? `<tr><td colspan="8" style="text-align:center;padding:28px;color:var(--c-muted)">✅ No pending requests!</td></tr>`
    : pending.map(l => `
      <tr>
        <td><div class="emp-cell"><span class="av ${avColor(l.name)}">${initials(l.name)}</span>${l.name}</div></td>
        <td>${typeIcon(l.type)} ${l.type}</td>
        <td>${fmtDate(l.from)}</td>
        <td>${fmtDate(l.to)}</td>
        <td><strong>${l.days}</strong></td>
        <td style="max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${l.reason}">${l.reason}</td>
        <td><span class="badge badge-${priorityClass(l.priority)}">${l.priority}</span></td>
        <td style="display:flex;gap:6px;flex-wrap:wrap">
          <button class="btn-sm btn-approve" onclick="decideLeave('${l.id}','Approved')">✓ Approve</button>
          <button class="btn-sm btn-reject"  onclick="decideLeave('${l.id}','Rejected')">✗ Reject</button>
        </td>
      </tr>`).join('');
}

function decideLeave(id, status) {
  const label = status === 'Approved' ? 'approve' : 'reject';
  openModal(`${status} Request`, `Are you sure you want to ${label} this leave request?`, () => {
    const leaves = getLeaves().map(l => l.id === id ? { ...l, status } : l);
    saveLeaves(leaves);
    sysLog('success', `Leave request ${status.toLowerCase()} by admin`, currentUser.email);
    showToast(`Request ${status.toLowerCase()} successfully!`, status === 'Approved' ? 'success' : 'warn');
    renderPending();
    updatePendingBadge();
    renderDashboard();
  });
}

// ── EMPLOYEES ─────────────────────────────
function renderEmployees() {
  const employees = [
    { email: 'admin@company.com', name: 'Alex Johnson', role: 'Administrator' },
    { email: 'emp@company.com',   name: 'Jamie Smith',  role: 'Engineer' },
  ];
  const tbody = document.getElementById('empTable');
  tbody.innerHTML = employees.map(emp => {
    const empLeaves = getLeaves().filter(l => l.email === emp.email && l.status === 'Approved');
    const annualUsed   = empLeaves.filter(l => l.type === 'Annual').reduce((s,l) => s+l.days, 0);
    const sickUsed     = empLeaves.filter(l => l.type === 'Sick').reduce((s,l) => s+l.days, 0);
    const totalTaken   = empLeaves.reduce((s,l) => s+l.days, 0);
    return `
      <tr>
        <td><div class="emp-cell"><span class="av ${avColor(emp.name)}">${initials(emp.name)}</span>${emp.name}</div></td>
        <td><span class="text-muted">${emp.role}</span></td>
        <td><span style="color:var(--c-green);font-weight:600">${20 - annualUsed}</span><span class="text-muted"> / 20</span></td>
        <td><span style="color:var(--c-red);font-weight:600">${10 - sickUsed}</span><span class="text-muted"> / 10</span></td>
        <td><strong>${totalTaken}</strong> days</td>
      </tr>`;
  }).join('');
}

// ── CALENDAR ──────────────────────────────
function renderCalendar() {
  const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  document.getElementById('calTitle').textContent = `${months[calMonth]} ${calYear}`;

  const grid = document.getElementById('calendarGrid');
  const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const leaves = getLeaves().filter(l => l.status === 'Approved');

  let html = days.map(d => `<div class="cal-header-cell">${d}</div>`).join('');

  const firstDay = new Date(calYear, calMonth, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const today = new Date();

  // Prev month filler
  for (let i = 0; i < firstDay; i++) html += `<div class="cal-cell other-month"></div>`;

  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${calYear}-${String(calMonth+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const isToday = today.getDate()===d && today.getMonth()===calMonth && today.getFullYear()===calYear;

    const dayLeaves = leaves.filter(l => l.from <= dateStr && l.to >= dateStr);
    const events = dayLeaves.map(l => `<div class="cal-event ${l.type.toLowerCase()}" title="${l.name}: ${l.type}">${l.name.split(' ')[0]}</div>`).join('');

    html += `<div class="cal-cell${isToday ? ' today' : ''}">
      <div class="cal-day">${d}</div>
      ${events}
    </div>`;
  }

  grid.innerHTML = html;
}

function prevMonth() {
  calMonth--;
  if (calMonth < 0) { calMonth = 11; calYear--; }
  renderCalendar();
}
function nextMonth() {
  calMonth++;
  if (calMonth > 11) { calMonth = 0; calYear++; }
  renderCalendar();
}

// ── LOGS ──────────────────────────────────
function sysLog(level, msg, user = '') {
  const logs = JSON.parse(localStorage.getItem('lf_logs') || '[]');
  logs.unshift({ level, msg, user, time: new Date().toISOString() });
  localStorage.setItem('lf_logs', JSON.stringify(logs.slice(0, 300)));
}

function renderLogs(searchTerm = '', levelFilter = 'all') {
  let logs = JSON.parse(localStorage.getItem('lf_logs') || '[]');
  if (levelFilter !== 'all') logs = logs.filter(l => l.level === levelFilter);
  if (searchTerm) logs = logs.filter(l => l.msg.toLowerCase().includes(searchTerm.toLowerCase()) || l.user.toLowerCase().includes(searchTerm.toLowerCase()));

  const body = document.getElementById('logBody');
  if (!body) return;

  body.innerHTML = logs.length === 0
    ? '<div style="text-align:center;padding:40px;color:var(--c-muted)">No logs to display</div>'
    : logs.map(l => `
      <div class="log-entry">
        <span class="log-time">${fmtTime(l.time)}</span>
        <span class="log-level ${l.level}">${l.level.toUpperCase()}</span>
        <span class="log-msg">${l.msg}</span>
        ${l.user ? `<span class="log-user">${l.user}</span>` : ''}
      </div>`).join('');

  // Stats
  const allLogs = JSON.parse(localStorage.getItem('lf_logs') || '[]');
  const counts = { info: 0, success: 0, warn: 0, error: 0, auth: 0 };
  allLogs.forEach(l => { if (counts[l.level] !== undefined) counts[l.level]++; });

  const stats = document.getElementById('logStats');
  if (stats) {
    stats.innerHTML = `
      <span class="log-stat">Total: <span>${allLogs.length}</span></span>
      <span class="log-stat"><span class="c-info">${counts.info}</span> Info</span>
      <span class="log-stat"><span class="c-success">${counts.success}</span> Success</span>
      <span class="log-stat"><span class="c-warn">${counts.warn}</span> Warn</span>
      <span class="log-stat"><span class="c-error">${counts.error}</span> Error</span>
      <span class="log-stat"><span style="color:var(--c-purple)">${counts.auth}</span> Auth</span>`;
  }
}

function filterLogs(val) {
  const level = document.getElementById('logLevelFilter').value;
  renderLogs(val, level);
}
function filterLogsByLevel(val) {
  const search = document.getElementById('logSearch').value;
  renderLogs(search, val);
}
function clearLogs() {
  openModal('Clear Logs', 'Are you sure you want to clear all activity logs?', () => {
    localStorage.removeItem('lf_logs');
    renderLogs();
    showToast('Logs cleared.', 'warn');
  });
}

// ── PROFILE ───────────────────────────────
function saveProfile() {
  currentUser.name = document.getElementById('profileNameInput').value || currentUser.name;
  sessionStorage.setItem('lf_user', JSON.stringify(currentUser));
  sysLog('info', 'Profile updated', currentUser.email);
  showToast('Profile saved successfully!', 'success');
  initUI();
}

// ── MODAL ─────────────────────────────────
let modalCallback = null;
function openModal(title, body, cb) {
  document.getElementById('modalTitle').textContent = title;
  document.getElementById('modalBody').innerHTML = `<p style="color:var(--c-muted);line-height:1.7">${body}</p>`;
  document.getElementById('modalConfirmBtn').onclick = () => { closeModal(); cb(); };
  document.getElementById('modalOverlay').classList.add('open');
}
function closeModal() {
  document.getElementById('modalOverlay').classList.remove('open');
}

// ── LOGOUT ────────────────────────────────
function logout() {
  openModal('Sign Out', 'Are you sure you want to sign out?', () => {
    sysLog('auth', 'User signed out', currentUser.email);
    sessionStorage.removeItem('lf_user');
    window.location.href = 'index.html';
  });
}

// ── HELPERS ───────────────────────────────
function updatePendingBadge() {
  const count = getLeaves().filter(l => l.status === 'Pending').length;
  const badge = document.getElementById('pendingBadge');
  const dot   = document.getElementById('notifDot');
  if (badge) badge.textContent = count;
  if (dot) dot.style.display = count > 0 ? 'block' : 'none';
}

function fmtDate(d) {
  if (!d) return '—';
  const [y,m,day] = d.split('-');
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return `${day} ${months[+m-1]} ${y}`;
}

function fmtTime(iso) {
  const d = new Date(iso);
  return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function initials(name) { return name.split(' ').map(n => n[0]).join('').slice(0,2).toUpperCase(); }

const avColors = ['av-green','av-purple','av-orange','av-blue','av-pink'];
function avColor(name) { return avColors[name.charCodeAt(0) % avColors.length]; }

function typeIcon(type) {
  const icons = { Annual: '🏖️', Sick: '🏥', Personal: '🙋', Maternity: '👶', Emergency: '🚨' };
  return icons[type] || '📋';
}

function statusDot(s) {
  return { Pending: '🟡', Approved: '🟢', Rejected: '🔴', Cancelled: '⚫' }[s] || '';
}

function priorityClass(p) {
  return { Normal: 'pending', High: 'approved', Urgent: 'rejected' }[p] || 'pending';
}

// ── TOAST ─────────────────────────────────
function showToast(msg, type = 'info') {
  const container = document.getElementById('toastContainer');
  const icons = { success: '✅', error: '❌', warn: '⚠️', info: 'ℹ️' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span class="toast-icon">${icons[type]||'ℹ️'}</span><span class="toast-msg">${msg}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(30px)';
    toast.style.transition = 'opacity 0.3s, transform 0.3s';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}
