// =================================================
// NAVIGATION  (UNCHANGED)
// =================================================
const EXISTING_PAGES = [
    'dashboard.html',
    'employee_management.html',
    'ppe_management.html',
    'detection_monitoring.html',
    'wristbandComplianceTracking.html',
    'ppe_replacement_alert.html',
    'reports_analytics.html'
];

function navigateTo(page) {
    if (EXISTING_PAGES.includes(page)) {
        window.location.href = page;
    } else {
        showToast('This page is still under development.', 'warning');
    }
}

function goBack() {
    history.back();
}

// =================================================
// DATA STORAGE  (field names unchanged — internal data model)
// =================================================
const EMPLOYEES = [
    {
        id: 'EMP-001',
        name: 'John Smith',
        short: 'John S.',
        avatar: 'profiles/profile1.jpg',
        zone: 'Kitchen Prep',
        zoneCls: 'zone-kitchen',
        zoneShort: 'Kitchen',
        lastWashMinsAgo: 12,
        washInterval: 30,
        score: 100,
        ppe: { Mask: true, Gloves: true, Apron: true, Hat: false },
        wristbandId: 'SNR-001'
    },
    {
        id: 'EMP-002',
        name: 'Sarah Johnson',
        short: 'Sarah J.',
        avatar: 'profiles/profile2.jpg',
        zone: 'Packaging',
        zoneCls: 'zone-packaging',
        zoneShort: 'Packaging',
        lastWashMinsAgo: 28,
        washInterval: 30,
        score: 72,
        ppe: { Mask: false, Gloves: true, Apron: true, Hat: true },
        wristbandId: 'SNR-002'
    },
    {
        id: 'EMP-003',
        name: 'Mike Chen',
        short: 'Mike C.',
        avatar: 'profiles/profile3.jpg',
        zone: 'Cold Storage',
        zoneCls: 'zone-storage',
        zoneShort: 'Storage',
        lastWashMinsAgo: 8,
        washInterval: 30,
        score: 95,
        ppe: { Mask: true, Gloves: true, Apron: true, Hat: true },
        wristbandId: 'SNR-003'
    },
    {
        id: 'EMP-004',
        name: 'Emma Wilson',
        short: 'Emma W.',
        avatar: 'profiles/profile4.jpg',
        zone: 'Packaging',
        zoneCls: 'zone-packaging',
        zoneShort: 'Packaging',
        lastWashMinsAgo: 5,
        washInterval: 30,
        score: 90,
        ppe: { Mask: true, Gloves: false, Apron: true, Hat: true },
        wristbandId: 'SNR-004'
    }
];

let washLog = [
    { time: '10:42 AM', emp: EMPLOYEES[0], duration: 22, required: 20, status: 'pass' },
    { time: '10:38 AM', emp: EMPLOYEES[1], duration: 9, required: 20, status: 'fail' },
    { time: '10:31 AM', emp: EMPLOYEES[2], duration: 25, required: 20, status: 'pass' },
    { time: '10:22 AM', emp: EMPLOYEES[3], duration: 31, required: 20, status: 'pass' }
];

let ppeAlerts = [
    {
        id: 1,
        time: '10:00 AM',
        emp: EMPLOYEES[1],
        ppe: 'Mask',
        minsWithout: 8,
        severity: 'high',
        msg: 'Alert sent to employee automatically',
        dismissed: false
    },
    {
        id: 2,
        time: '09:45 AM',
        emp: EMPLOYEES[3],
        ppe: 'Gloves',
        minsWithout: 3,
        severity: 'med',
        msg: 'Reminder sent via PPE sensor buzz',
        dismissed: false
    }
];

let nextAlertId = 3;
let currentView = 'active';

// =================================================
// INITIALIZATION  (UNCHANGED)
// =================================================
document.addEventListener('DOMContentLoaded', function () {
    const currentPage = 'wristbandComplianceTracking.html';
    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.remove('active');
        if (item.getAttribute('data-page') === currentPage) {
            item.classList.add('active');
        }
    });

    initSidebarCollapse();
    initViewSwitcher();
    renderEmployeeList();
    renderActivityTable();
    renderAlertCards();
    renderWashLogTable();
    populateLogEmployeeSelect();
    updateStats();
    wireButtons();
    wireSearch();
    startLiveSimulation();
});

// =================================================
// SIDEBAR COLLAPSE  (UNCHANGED)
// =================================================
function initSidebarCollapse() {
    const sidebar = document.getElementById('sidebar');
    const mainWrapper = document.getElementById('mainWrapper');

    if (!sidebar || !mainWrapper) return;

    sidebar.addEventListener('mouseleave', () => {
        sidebar.classList.add('collapsed');
        mainWrapper.classList.add('expanded');
    });

    sidebar.addEventListener('mouseenter', () => {
        sidebar.classList.remove('collapsed');
        mainWrapper.classList.remove('expanded');
    });
}

// =================================================
// VIEW SWITCHER  (UNCHANGED)
// =================================================
function initViewSwitcher() {
    const buttons = document.querySelectorAll('.action-btn');

    buttons.forEach(btn => {
        btn.addEventListener('click', () => {
            const view = btn.dataset.view;
            if (!view) return;

            buttons.forEach(b => b.classList.remove('btn-active'));
            btn.classList.add('btn-active');

            switchView(view);
        });
    });
}

function switchView(view) {
    currentView = view;

    const views = {
        'active': document.getElementById('activeMonitorView'),
        'washlog': document.getElementById('washLogView'),
        'settings': document.getElementById('settingsView')
    };

    Object.values(views).forEach(v => {
        if (v) v.classList.remove('active');
    });

    if (views[view]) {
        views[view].classList.add('active');
    }
}

// =================================================
// RENDER EMPLOYEE LIST  (UNCHANGED LOGIC)
// =================================================
function renderEmployeeList() {
    const container = document.getElementById('employeeList');
    if (!container) return;

    container.innerHTML = '';

    EMPLOYEES.forEach(emp => {
        const card = createEmployeeCard(emp);
        container.appendChild(card);
    });
}

function createEmployeeCard(emp) {
    const card = document.createElement('div');
    card.className = emp.score < 80 ? 'employee-card card-warn' : 'employee-card';
    card.dataset.empId = emp.id;

    const ppeList = Object.entries(emp.ppe);
    const nextWash = Math.max(0, emp.washInterval - emp.lastWashMinsAgo);
    const scoreColor = emp.score >= 90 ? 'green' : emp.score >= 75 ? 'amber' : 'red';
    const fillColor = emp.score >= 90 ? '#10b981' : emp.score >= 75 ? '#f59e0b' : '#ef4444';

    card.innerHTML = `
        <div class="employee-header">
            <img src="${emp.avatar}" alt="${emp.name}" class="employee-avatar" onerror="this.src='icons/profile_icon.png'">
            <div class="employee-info">
                <h3>${emp.name} <span class="emp-id">#${emp.id}</span></h3>
                <div class="employee-meta">
                    <span class="zone-badge ${emp.zoneCls}">${emp.zone}</span>
                    <span class="status-badge status-active">Active</span>
                </div>
            </div>
        </div>

        ${ppeList.length > 0 ? `
        <div class="ppe-status-row">
            <span class="ppe-label">PPE Status</span>
            <div class="ppe-items">
                ${ppeList.map(([name, ok]) => `
                    <span class="ppe-item ${ok ? 'compliant' : 'violation'}">
                        ${ok ? '✓' : '✗'} ${name}
                    </span>
                `).join('')}
            </div>
        </div>` : ''}

        <div class="wash-info-row">
            <div class="wash-stat">
                <span class="wash-label">Last Wash</span>
                <span class="wash-value ${emp.lastWashMinsAgo >= emp.washInterval ? 'warn-text' : ''}">${emp.lastWashMinsAgo} mins ago</span>
            </div>
            <div class="wash-stat">
                <span class="wash-label">Next Reminder</span>
                <span class="wash-value ${nextWash <= 5 ? 'warn-text' : ''}">${nextWash <= 0 ? 'Overdue!' : nextWash + ' mins'}</span>
            </div>
        </div>

        <div class="compliance-wrap">
            <div class="compliance-label">
                <span>PPE Sensor Score</span>
                <span class="compliance-pct ${scoreColor}">${emp.score}%</span>
            </div>
            <div class="compliance-bar">
                <div class="compliance-fill" style="width: ${emp.score}%; background: ${fillColor};"></div>
            </div>
        </div>

        ${emp.score < 80 ? `
        <button class="send-alert-btn">
            Send Alert
        </button>` : ''}
    `;

    card.addEventListener('click', (e) => {
        if (!e.target.closest('.send-alert-btn')) {
            openEmployeeDetailModal(emp);
        }
    });

    const alertBtn = card.querySelector('.send-alert-btn');
    if (alertBtn) {
        alertBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            sendWristbandAlert(emp, alertBtn);
        });
    }

    return card;
}

// =================================================
// RENDER ACTIVITY TABLE  (UNCHANGED)
// =================================================
function renderActivityTable() {
    const tbody = document.getElementById('activityTableBody');
    if (!tbody) return;

    tbody.innerHTML = '';

    washLog.slice(0, 10).forEach(entry => {
        const tr = createActivityRow(entry);
        tbody.appendChild(tr);
    });
}

function createActivityRow(entry) {
    const tr = document.createElement('tr');
    const ok = entry.status === 'pass';

    tr.innerHTML = `
        <td class="mono">${entry.time}</td>
        <td>
            <div class="table-emp">
                <img src="${entry.emp.avatar}" alt="${entry.emp.name}" class="mini-avatar" onerror="this.src='icons/profile_icon.png'">
                ${entry.emp.short}
            </div>
        </td>
        <td><span class="duration-badge ${ok ? 'dur-ok' : 'dur-fail'}">${entry.duration}s</span></td>
        <td class="muted">${entry.required}s</td>
        <td><span class="zone-tag ${entry.emp.zoneCls}">${entry.emp.zoneShort}</span></td>
        <td><span class="verify-${ok ? 'pass' : 'fail'}">${ok ? '✓ Pass' : '✗ Fail'}</span></td>
    `;

    return tr;
}

// =================================================
// RENDER ALERT CARDS  (UNCHANGED)
// =================================================
function renderAlertCards() {
    const container = document.getElementById('alertsContainer');
    if (!container) return;

    container.innerHTML = '';

    ppeAlerts.filter(a => !a.dismissed).forEach(alert => {
        const card = createAlertCard(alert);
        container.appendChild(card);
    });

    updateAlertCount();
}

function createAlertCard(alert) {
    const card = document.createElement('div');
    card.className = 'alert-card';
    card.dataset.alertId = alert.id;

    card.innerHTML = `
        <div class="alert-header-row">
            <div class="alert-time mono">${alert.time}</div>
            <span class="alert-severity ${alert.severity === 'high' ? 'sev-high' : 'sev-med'}">
                ${alert.severity === 'high' ? 'High' : 'Medium'}
            </span>
        </div>
        <div class="alert-body">
            <img src="${alert.emp.avatar}" alt="${alert.emp.name}" class="alert-avatar" onerror="this.src='icons/profile_icon.png'">
            <div class="alert-details">
                <div class="alert-name">${alert.emp.name} <span class="emp-id">#${alert.emp.id}</span></div>
                <div class="alert-msg">Removed <strong>${alert.ppe}</strong> — without for ${alert.minsWithout} mins</div>
                <div class="alert-sub">${alert.msg}</div>
            </div>
        </div>
        <div class="alert-actions">
            <button class="alert-btn alert-manager">
                Send Manager Alert
            </button>
            <button class="alert-btn alert-dismiss">Dismiss</button>
        </div>
    `;

    card.querySelector('.alert-manager').addEventListener('click', () => sendManagerAlert(alert, card));
    card.querySelector('.alert-dismiss').addEventListener('click', () => dismissAlert(alert, card));

    return card;
}

// =================================================
// RENDER WASH LOG TABLE  (UNCHANGED)
// =================================================
function renderWashLogTable() {
    const tbody = document.getElementById('washLogTableBody');
    if (!tbody) return;

    tbody.innerHTML = '';

    washLog.forEach(entry => {
        const tr = createWashLogRow(entry);
        tbody.appendChild(tr);
    });
}

function createWashLogRow(entry) {
    const tr = document.createElement('tr');
    const ok = entry.status === 'pass';

    tr.innerHTML = `
        <td class="mono">${entry.time}</td>
        <td>
            <div class="table-emp">
                <img src="${entry.emp.avatar}" alt="${entry.emp.name}" class="mini-avatar" onerror="this.src='icons/profile_icon.png'">
                ${entry.emp.name}
            </div>
        </td>
        <td><span class="duration-badge ${ok ? 'dur-ok' : 'dur-fail'}">${entry.duration}s</span></td>
        <td class="muted">${entry.required}s</td>
        <td><span class="zone-tag ${entry.emp.zoneCls}">${entry.emp.zone}</span></td>
        <td><span class="verify-${ok ? 'pass' : 'fail'}">${ok ? '✓ Pass' : '✗ Fail'}</span></td>
    `;

    return tr;
}

// =================================================
// POPULATE LOG EMPLOYEE SELECT  (UNCHANGED)
// =================================================
function populateLogEmployeeSelect() {
    const select = document.getElementById('logEmpSelect');
    if (!select) return;

    EMPLOYEES.forEach(emp => {
        const option = document.createElement('option');
        option.value = emp.id;
        option.textContent = emp.name;
        select.appendChild(option);
    });
}

// =================================================
// WIRE BUTTONS  (UNCHANGED)
// =================================================
function wireButtons() {
    document.getElementById('addLogBtn')?.addEventListener('click', addWashLog);
    document.getElementById('exportLogBtn')?.addEventListener('click', exportWashLog);
    document.getElementById('saveSettingsBtn')?.addEventListener('click', saveSettings);
}

// =================================================
// WIRE SEARCH  (UNCHANGED)
// =================================================
function wireSearch() {
    const searchInput = document.getElementById('searchInput');
    if (!searchInput) return;

    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();
        const cards = document.querySelectorAll('.employee-card');

        cards.forEach(card => {
            const empId = card.dataset.empId;
            const emp = EMPLOYEES.find(e => e.id === empId);
            if (!emp) return;

            const matches = emp.name.toLowerCase().includes(query) ||
                emp.id.toLowerCase().includes(query);

            card.style.display = matches ? '' : 'none';
        });
    });
}

// =================================================
// ADD WASH LOG  (UNCHANGED)
// =================================================
function addWashLog() {
    const empId = document.getElementById('logEmpSelect')?.value;
    const dur = parseInt(document.getElementById('logDuration')?.value) || 0;

    const emp = EMPLOYEES.find(e => e.id === empId);
    if (!emp || dur < 1) {
        showToast('Please select an employee and valid duration.', 'warning');
        return;
    }

    const required = 20;
    const pass = dur >= required;
    const now = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    const entry = { time: now, emp, duration: dur, required, status: pass ? 'pass' : 'fail' };

    washLog.unshift(entry);
    emp.lastWashMinsAgo = 0;

    renderWashLogTable();
    renderActivityTable();
    updateStats();
    renderEmployeeList();

    showToast(`${emp.name} wash logged — ${dur}s (${pass ? 'Pass' : 'Fail'})`, pass ? 'success' : 'warning');
}

// =================================================
// EXPORT WASH LOG  (UNCHANGED)
// =================================================
function exportWashLog() {
    const rows = [['Time', 'Employee', 'Duration (s)', 'Required (s)', 'Zone', 'Status']];
    washLog.forEach(e => rows.push([
        e.time,
        e.emp.name,
        e.duration,
        e.required,
        e.emp.zone,
        e.status.toUpperCase()
    ]));

    const csv = rows.map(r => r.map(v => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `handwash_log_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Smart Sink handwashing log exported.', 'success');
}

// =================================================
// SAVE SETTINGS
// =================================================
function saveSettings() {
    const interval = parseInt(document.getElementById('setInterval')?.value) || 30;
    const duration = parseInt(document.getElementById('setDuration')?.value) || 20;
    const delay = parseInt(document.getElementById('setDelay')?.value) || 3;
    const mgrDelay = parseInt(document.getElementById('setMgrDelay')?.value) || 10;
    const buzz = document.getElementById('setBuzz')?.value || 'on';
    const threshold = parseInt(document.getElementById('setThreshold')?.value) || 70;

    EMPLOYEES.forEach(e => e.washInterval = interval);

    showToast('Settings saved and synced to all PPE sensors and the Smart Sink.', 'success');
}

// =================================================
// SEND ALERT  (function name unchanged)
// =================================================
function sendWristbandAlert(emp, btn) {
    if (btn.disabled) return;

    const orig = btn.innerHTML;
    btn.innerHTML = 'Sent!';
    btn.style.background = 'linear-gradient(135deg, #34d399, #10b981)';
    btn.style.color = 'white';
    btn.style.borderColor = 'transparent';
    btn.disabled = true;

    setTimeout(() => {
        btn.innerHTML = orig;
        btn.style.background = '';
        btn.style.color = '';
        btn.style.borderColor = '';
        btn.disabled = false;
    }, 3000);

    showToast(`PPE Sensor alert sent to ${emp.name}.`, 'warning');
}

// =================================================
// SEND MANAGER ALERT  (UNCHANGED)
// =================================================
function sendManagerAlert(alert, card) {
    const overlay = createModalOverlay();
    const box = makeBox('480px');

    box.innerHTML = `
        <div style="display: flex; align-items: center; gap: 14px; margin-bottom: 24px;">
            <div style="width: 48px; height: 48px; background: linear-gradient(135deg, #fff5f5, #fee2e2); border-radius: 12px;
                display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                <span style="font-size: 24px;">📞</span>
            </div>
            <div>
                <div style="font-size: 18px; font-weight: 800; color: #2d3748;">Send Manager Alert</div>
                <div style="font-size: 13px; color: #64748b; margin-top: 2px;">${alert.emp.name} — PPE Violation</div>
            </div>
        </div>

        <div style="background: linear-gradient(135deg, #fff5f5, #fee2e2); border: 2px solid #fca5a5; border-radius: 12px;
            padding: 14px; margin-bottom: 20px; font-size: 14px; color: #991b1b; line-height: 1.6;">
            <strong>${alert.emp.name}</strong> removed their <strong>${alert.ppe}</strong>
            and has been without it for <strong>${alert.minsWithout} min${alert.minsWithout !== 1 ? 's' : ''}</strong>.
        </div>

        <div style="margin-bottom: 16px;">
            <label style="font-size: 13px; font-weight: 600; color: #4a5568; display: block; margin-bottom: 8px;">Notify Manager</label>
            <select id="mgr-select" style="width: 100%; padding: 10px 14px; border: 2px solid #e2e8f0; border-radius: 10px;
                font-size: 14px; font-family: 'Segoe UI', sans-serif; color: #2d3748; background: white; outline: none;">
                <option>Floor Manager (On Duty)</option>
                <option>Shift Supervisor</option>
                <option>Store Manager</option>
                <option>All Managers</option>
            </select>
        </div>

        <div style="margin-bottom: 20px;">
            <label style="font-size: 13px; font-weight: 600; color: #4a5568; display: block; margin-bottom: 8px;">Additional Note (optional)</label>
            <textarea id="mgr-note" rows="2" style="width: 100%; padding: 10px 14px; border: 2px solid #e2e8f0; border-radius: 10px;
                font-size: 14px; font-family: 'Segoe UI', sans-serif; color: #2d3748; background: white; outline: none; resize: vertical;"
                placeholder="Add context for the manager..."></textarea>
        </div>

        <div style="display: flex; gap: 12px;">
            <button id="mgr-cancel" style="flex: 1; padding: 11px 18px; border-radius: 10px; font-size: 14px; font-weight: 600;
                font-family: 'Segoe UI', sans-serif; cursor: pointer; border: 2px solid #e2e8f0; background: white; color: #64748b;">
                Cancel
            </button>
            <button id="mgr-send" style="flex: 1; padding: 11px 18px; border-radius: 10px; font-size: 14px; font-weight: 600;
                font-family: 'Segoe UI', sans-serif; cursor: pointer; border: 2px solid transparent; 
                background: linear-gradient(135deg, #667eea, #764ba2); color: white;">
                Send Alert
            </button>
        </div>
    `;

    overlay.appendChild(box);
    document.body.appendChild(overlay);

    box.querySelector('#mgr-cancel').onclick = () => overlay.remove();
    box.querySelector('#mgr-send').onclick = () => {
        const mgr = box.querySelector('#mgr-select').value;
        overlay.remove();
        showToast(`Manager alert sent to ${mgr}.`, 'success');
    };
}

// =================================================
// DISMISS ALERT  (UNCHANGED)
// =================================================
function dismissAlert(alert, card) {
    alert.dismissed = true;

    card.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
    card.style.opacity = '0';
    card.style.transform = 'translateX(20px)';

    setTimeout(() => {
        card.remove();
        updateAlertCount();
        updateStats();
    }, 260);

    showToast(`Alert for ${alert.emp.name} dismissed.`, 'success');
}

// =================================================
// EMPLOYEE DETAIL MODAL
// =================================================
function openEmployeeDetailModal(emp) {
    const overlay = createModalOverlay();
    const box = makeBox('560px');

    const scoreColor = emp.score >= 90 ? '#059669' : emp.score >= 75 ? '#d97706' : '#dc2626';
    const nextWash = Math.max(0, emp.washInterval - emp.lastWashMinsAgo);
    const ppeList = Object.entries(emp.ppe);
    const compliantCount = ppeList.filter(([, v]) => v).length;

    box.innerHTML = `
        <div style="display: flex; align-items: center; gap: 14px; margin-bottom: 24px;">
            <img src="${emp.avatar}" alt="${emp.name}" 
                style="width: 64px; height: 64px; border-radius: 50%; object-fit: cover; border: 3px solid #e2e8f0;"
                onerror="this.src='icons/profile_icon.png'">
            <div>
                <div style="font-size: 20px; font-weight: 800; color: #2d3748;">${emp.name}</div>
                <div style="font-size: 14px; color: #64748b; margin-top: 2px;">${emp.id} · ${emp.zone}</div>
            </div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; margin-bottom: 20px;">
            ${miniStat('PPE Sensor Score', `${emp.score}%`, 'linear-gradient(135deg, #f0fdf4, #dcfce7)', scoreColor)}
            ${miniStat('Last Wash', `${emp.lastWashMinsAgo} min ago`, 'linear-gradient(135deg, #eff6ff, #dbeafe)', '#3b82f6')}
            ${miniStat('Next Reminder', `${nextWash} min`, nextWash <= 5 ? 'linear-gradient(135deg, #fff5f5, #fee2e2)' : 'linear-gradient(135deg, #fffbeb, #fef3c7)', nextWash <= 5 ? '#dc2626' : '#d97706')}
        </div>

        <div style="background: linear-gradient(135deg, #f8fafc, #f0f4f8); border: 2px solid #e2e8f0; border-radius: 16px;
            padding: 18px; margin-bottom: 20px;">
            <div style="font-size: 12px; font-weight: 700; color: #64748b; text-transform: uppercase;
                letter-spacing: 0.5px; margin-bottom: 12px;">
                PPE Status · ${compliantCount}/${ppeList.length} compliant
            </div>
            <div style="display: flex; flex-wrap: wrap; gap: 8px;">
                ${ppeList.map(([name, ok]) => `
                    <span style="display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px;
                        border-radius: 10px; font-size: 13px; font-weight: 700;
                        background: ${ok ? 'linear-gradient(135deg, #d1fae5, #a7f3d0)' : 'linear-gradient(135deg, #fee2e2, #fecaca)'};
                        color: ${ok ? '#047857' : '#dc2626'};">
                        ${ok ? '✓' : '✗'} ${name}
                    </span>`).join('')}
            </div>
        </div>

        <div style="margin-bottom: 20px;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                <span style="font-size: 13px; font-weight: 700; color: #4a5568;">PPE Sensor Score</span>
                <span style="font-size: 16px; font-weight: 800; color: ${scoreColor};">${emp.score}%</span>
            </div>
            <div style="background: #e5e7eb; border-radius: 20px; height: 10px; overflow: hidden;">
                <div style="width: ${emp.score}%; height: 100%; border-radius: 20px;
                    background: linear-gradient(90deg, #667eea, ${scoreColor});
                    transition: width 0.6s ease;"></div>
            </div>
        </div>

        <div style="background: linear-gradient(135deg, #f8fafc, #f0f4f8); border: 2px solid #e2e8f0; border-radius: 16px;
            padding: 18px; margin-bottom: 20px;">
            <div style="font-size: 12px; font-weight: 700; color: #64748b; text-transform: uppercase;
                letter-spacing: 0.5px; margin-bottom: 12px;">PPE Sensor Device</div>
            ${dRow('Sensor ID', `<span style="font-family: 'Courier New', monospace;
                font-size: 13px; font-weight: 700; color: #667eea;">${emp.wristbandId}</span>`)}
            ${dRow('Zone', emp.zone)}
            ${dRow('Battery', `${Math.floor(Math.random() * 30) + 70}%`)}
            ${dRow('Signal', 'Strong')}
            ${dRow('Last Sync', 'Just now')}
        </div>

        <div style="display: flex; gap: 12px;">
            <button id="ed-close" style="flex: 1; padding: 11px 18px; border-radius: 10px; font-size: 14px; font-weight: 600;
                font-family: 'Segoe UI', sans-serif; cursor: pointer; border: 2px solid #e2e8f0; background: white; color: #64748b;">
                Close
            </button>
            <button id="ed-alert" style="flex: 1; padding: 11px 18px; border-radius: 10px; font-size: 14px; font-weight: 600;
                font-family: 'Segoe UI', sans-serif; cursor: pointer; border: 2px solid transparent;
                background: linear-gradient(135deg, #fbbf24, #f59e0b); color: white;">
                Send PPE Sensor Alert
            </button>
        </div>
    `;

    overlay.appendChild(box);
    document.body.appendChild(overlay);

    box.querySelector('#ed-close').onclick = () => overlay.remove();
    box.querySelector('#ed-alert').onclick = () => {
        overlay.remove();
        showToast(`PPE Sensor alert sent to ${emp.name}.`, 'warning');
    };
}

function miniStat(label, value, bg, color) {
    return `
        <div style="background: ${bg}; border-radius: 12px; padding: 14px; text-align: center;">
            <div style="font-size: 20px; font-weight: 800; color: ${color};">${value}</div>
            <div style="font-size: 11px; font-weight: 600; color: #64748b; margin-top: 4px;">${label}</div>
        </div>`;
}

function dRow(label, val) {
    return `
        <div style="display: flex; align-items: center; gap: 10px; font-size: 14px; padding: 6px 0;">
            <span style="color: #64748b; font-weight: 600; min-width: 110px; flex-shrink: 0;">${label}</span>
            <span style="color: #2d3748; font-weight: 700; margin-left: auto; text-align: right;">${val}</span>
        </div>`;
}

// =================================================
// LIVE SIMULATION
// =================================================
function startLiveSimulation() {
    setInterval(() => {
        EMPLOYEES.forEach(emp => {
            emp.lastWashMinsAgo++;
            if (emp.lastWashMinsAgo === emp.washInterval) {
                showToast(`Wash reminder sent to ${emp.name} via PPE sensor.`, 'warning');
            }
        });
        if (currentView === 'active') {
            renderEmployeeList();
        }
    }, 60000);

    setInterval(() => {
        const emp = EMPLOYEES[Math.floor(Math.random() * EMPLOYEES.length)];
        const dur = Math.floor(Math.random() * 30) + 8;
        const now = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
        const entry = { time: now, emp, duration: dur, required: 20, status: dur >= 20 ? 'pass' : 'fail' };

        washLog.unshift(entry);
        emp.lastWashMinsAgo = 0;

        if (currentView === 'active') {
            renderActivityTable();
        }
        if (currentView === 'washlog') {
            renderWashLogTable();
        }
        updateStats();
        flashLiveIndicator();
    }, 30000);

    setInterval(() => {
        const emp = EMPLOYEES[Math.floor(Math.random() * EMPLOYEES.length)];
        const ppeKeys = Object.keys(emp.ppe);
        const randPpe = ppeKeys[Math.floor(Math.random() * ppeKeys.length)];

        if (emp.ppe[randPpe]) {
            emp.ppe[randPpe] = false;
            createPPEAlert(emp, randPpe, 0, 'med');
            showToast(`${emp.name} removed ${randPpe} — sensor signal lost.`, 'error');
            updateStats();

            setTimeout(() => {
                emp.ppe[randPpe] = true;
                if (currentView === 'active') {
                    renderEmployeeList();
                }
            }, 20000);
        }
    }, 45000);
}

// =================================================
// CREATE PPE ALERT  (UNCHANGED)
// =================================================
function createPPEAlert(emp, ppeItem, minsWithout, severity) {
    const newAlert = {
        id: nextAlertId++,
        time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
        emp,
        ppe: ppeItem,
        minsWithout,
        severity,
        dismissed: false,
        msg: 'Alert sent to employee automatically'
    };

    ppeAlerts.unshift(newAlert);
    if (currentView === 'active') {
        renderAlertCards();
    }
}

// =================================================
// FLASH LIVE INDICATOR  (UNCHANGED)
// =================================================
function flashLiveIndicator() {
    const dot = document.querySelector('.live-dot');
    if (!dot) return;
    dot.style.background = 'white';
    setTimeout(() => {
        dot.style.background = '#10b981';
    }, 200);
}

// =================================================
// UPDATE STATS  (UNCHANGED)
// =================================================
function updateStats() {
    const statValues = document.querySelectorAll('.stat-value');
    const active = EMPLOYEES.length;
    const compliant = EMPLOYEES.filter(e =>
        Object.values(e.ppe).every(v => v) && e.lastWashMinsAgo < e.washInterval
    ).length;
    const issues = EMPLOYEES.filter(e => Object.values(e.ppe).some(v => !v)).length;
    const critical = ppeAlerts.filter(a => !a.dismissed && a.severity === 'high').length;

    if (statValues[0]) statValues[0].textContent = active;
    if (statValues[1]) statValues[1].textContent = compliant;
    if (statValues[2]) statValues[2].textContent = issues;
    if (statValues[3]) statValues[3].textContent = critical;

    const trends = document.querySelectorAll('.stat-trend');
    if (trends[1]) trends[1].textContent = `${Math.round((compliant / active) * 100)}%`;
    if (trends[2]) trends[2].textContent = `${Math.round((issues / active) * 100)}%`;
    if (trends[3]) trends[3].textContent = `${Math.round((critical / active) * 100)}%`;
}

function updateAlertCount() {
    const badge = document.querySelector('.alert-count-badge');
    if (badge) {
        const count = ppeAlerts.filter(a => !a.dismissed).length;
        badge.textContent = `${count} urgent`;
    }
}

// =================================================
// MODAL HELPERS  (UNCHANGED)
// =================================================
function createModalOverlay() {
    const overlay = document.createElement('div');
    overlay.style.cssText = `
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.75);
        backdrop-filter: blur(8px);
        z-index: 9999;
        display: flex;
        align-items: center;
        justify-content: center;
        animation: fadeIn 0.2s ease;
    `;

    const style = document.createElement('style');
    style.textContent = '@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }';
    if (!document.getElementById('modal-fade-style')) {
        style.id = 'modal-fade-style';
        document.head.appendChild(style);
    }

    overlay.addEventListener('click', e => {
        if (e.target === overlay) overlay.remove();
    });
    return overlay;
}

function makeBox(width) {
    const box = document.createElement('div');
    box.style.cssText = `
        background: white;
        border-radius: 20px;
        padding: 32px;
        width: ${width || '500px'};
        max-width: 95vw;
        max-height: 90vh;
        overflow-y: auto;
        box-shadow: 0 24px 64px rgba(0, 0, 0, 0.25);
        font-family: 'Segoe UI', sans-serif;
        animation: slideUp 0.25s ease;
    `;

    const style = document.createElement('style');
    style.textContent = '@keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }';
    if (!document.getElementById('modal-slide-style')) {
        style.id = 'modal-slide-style';
        document.head.appendChild(style);
    }

    return box;
}

// =================================================
// TOAST NOTIFICATION  (UNCHANGED)
// =================================================
function showToast(message, type = 'success') {
    const colors = {
        success: { bg: 'linear-gradient(135deg, #d1fae5, #a7f3d0)', text: '#065f46' },
        warning: { bg: 'linear-gradient(135deg, #fef3c7, #fde68a)', text: '#92400e' },
        error: { bg: 'linear-gradient(135deg, #fee2e2, #fecaca)', text: '#991b1b' },
        info: { bg: 'linear-gradient(135deg, #dbeafe, #bfdbfe)', text: '#1e40af' }
    };
    const c = colors[type] || colors.success;

    const toast = document.createElement('div');
    toast.style.cssText = `
        position: fixed;
        bottom: 30px;
        right: 30px;
        z-index: 99999;
        background: ${c.bg};
        color: ${c.text};
        padding: 14px 22px;
        border-radius: 12px;
        font-size: 14px;
        font-weight: 600;
        font-family: 'Segoe UI', sans-serif;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
        transform: translateY(20px);
        opacity: 0;
        transition: all 0.3s ease;
        max-width: 380px;
        line-height: 1.5;
    `;
    toast.textContent = message;
    document.body.appendChild(toast);

    requestAnimationFrame(() => {
        toast.style.transform = 'translateY(0)';
        toast.style.opacity = '1';
    });

    setTimeout(() => {
        toast.style.transform = 'translateY(20px)';
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 3500);
}