// =================================================
// NAVIGATION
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
// DATA STORAGE
// =================================================
const STAFF_LIST = [
    'John Smith', 'Sarah Johnson', 'Mike Chen',
    'Emma Wilson', 'Jane Doe', 'Carlos Reyes', 'Ana Lim'
];

let reportStore = [
    {
        id: 1,
        name: 'Employee Summary',
        type: 'Daily',
        dateRange: 'Nov 6 – Nov 11',
        generatedOn: '2024-11-11 20:40',
        data: { compliance: 92, violations: 3, employees: 12 }
    },
    {
        id: 2,
        name: 'PPE Usage Report',
        type: 'Weekly',
        dateRange: 'Nov 1 – Nov 7',
        generatedOn: '2024-11-07 08:00',
        data: { compliance: 95, violations: 5, employees: 15 }
    },
    {
        id: 3,
        name: 'Zone Compliance Audit',
        type: 'Monthly',
        dateRange: 'Oct 1 – Oct 31',
        generatedOn: '2024-11-01 09:00',
        data: { compliance: 94, violations: 8, employees: 18 }
    }
];

let scheduledReports = [
    { id: 1, name: 'Daily Summary', freq: 'Daily', time: 'Auto-generated at 11:59 PM', active: true },
    { id: 2, name: 'Weekly Report', freq: 'Weekly', time: 'Every Monday at 8:00 AM', active: true }
];

let nextReportId = 4;

// =================================================
// INITIALIZATION
// =================================================
document.addEventListener('DOMContentLoaded', function () {
    // Set active page
    const currentPage = 'reports_analytics.html';
    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.remove('active');
        if (item.getAttribute('data-page') === currentPage) {
            item.classList.add('active');
        }
    });

    // Initialize sidebar collapse
    initSidebarCollapse();

    // Initialize other features
    wireDateButtons();
    wireCustomDateRange();
    populateEmployeeFilter();
    wireTableButtons();
    wireScheduleItems();
    updateQuickStats();

    // Wire buttons
    document.getElementById('generateBtn')?.addEventListener('click', generateReport);
    document.getElementById('scheduleBtn')?.addEventListener('click', openScheduleModal);
});

// =================================================
// SIDEBAR COLLAPSE
// =================================================
function initSidebarCollapse() {
    const sidebar = document.getElementById("sidebar");
    const mainWrapper = document.getElementById("mainWrapper");

    if (!sidebar || !mainWrapper) return;

    sidebar.addEventListener("mouseleave", () => {
        sidebar.classList.add("collapsed");
        mainWrapper.classList.add("expanded");
    });

    sidebar.addEventListener("mouseenter", () => {
        sidebar.classList.remove("collapsed");
        mainWrapper.classList.remove("expanded");
    });
}

// =================================================
// POPULATE EMPLOYEE FILTER
// =================================================
function populateEmployeeFilter() {
    const empSelect = document.getElementById('filterEmployee');
    if (!empSelect) return;

    STAFF_LIST.forEach(name => {
        const opt = document.createElement('option');
        opt.value = name;
        opt.textContent = name;
        empSelect.appendChild(opt);
    });
}

// =================================================
// DATE RANGE BUTTONS
// =================================================
function wireDateButtons() {
    const today = new Date().toISOString().split('T')[0];
    const dateFrom = document.getElementById('dateFrom');
    const dateTo = document.getElementById('dateTo');

    document.querySelectorAll('.date-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.date-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            const label = btn.textContent.trim();

            if (label === 'Today') {
                if (dateFrom) dateFrom.value = today;
                if (dateTo) dateTo.value = today;
            } else if (label === 'This Month') {
                const firstDay = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
                    .toISOString().split('T')[0];
                if (dateFrom) dateFrom.value = firstDay;
                if (dateTo) dateTo.value = today;
            }
        });
    });

    if (dateFrom) dateFrom.value = today;
    if (dateTo) dateTo.value = today;
}

function wireCustomDateRange() {
    const dateInputs = [document.getElementById('dateFrom'), document.getElementById('dateTo')];
    dateInputs.forEach(input => {
        if (!input) return;
        input.addEventListener('change', () => {
            document.querySelectorAll('.date-btn').forEach(b => {
                b.classList.toggle('active', b.textContent.trim() === 'Custom');
            });
        });
    });
}

// =================================================
// GENERATE REPORT
// =================================================
function generateReport() {
    const checkboxes = document.querySelectorAll('.report-types input[type="checkbox"]:checked');
    if (checkboxes.length === 0) {
        showToast('Please select at least one report type.', 'warning');
        return;
    }

    const dateFrom = document.getElementById('dateFrom')?.value;
    const dateTo = document.getElementById('dateTo')?.value;

    if (!dateFrom || !dateTo) {
        showToast('Please set a date range.', 'warning');
        return;
    }

    if (new Date(dateFrom) > new Date(dateTo)) {
        showToast('"From" date cannot be after "To" date.', 'warning');
        return;
    }

    const zone = document.getElementById('filterZone')?.value || 'All Zones';
    const shift = document.getElementById('filterShift')?.value || 'All Shifts';
    const employee = document.getElementById('filterEmployee')?.value || 'All Employees';
    const ppeType = document.getElementById('filterPPE')?.value || 'All Types';

    const selectedTypes = [...checkboxes].map(cb => 
        cb.closest('label').querySelector('span:last-child').textContent.trim()
    );

    const btn = document.getElementById('generateBtn');
    const origHTML = btn.innerHTML;
    btn.innerHTML = '<img src="icons/loading_icon.png" alt="Loading"> Generating...';
    btn.style.opacity = '0.7';
    btn.disabled = true;

    setTimeout(() => {
        btn.innerHTML = origHTML;
        btn.style.opacity = '';
        btn.disabled = false;

        selectedTypes.forEach(typeName => {
            const shortType = typeName.includes('Daily') ? 'Daily'
                : typeName.includes('Weekly') ? 'Weekly'
                : typeName.includes('Monthly') ? 'Monthly'
                : 'Custom';

            const dateLabel = formatDateLabel(dateFrom, dateTo);
            const now = new Date().toLocaleString('en-US', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                hour12: false
            });

            const newReport = {
                id: nextReportId++,
                name: typeName,
                type: shortType,
                dateRange: dateLabel,
                generatedOn: now,
                data: {
                    compliance: Math.floor(Math.random() * 15) + 85,
                    violations: Math.floor(Math.random() * 10),
                    employees: Math.floor(Math.random() * 10) + 10,
                    zone, shift, employee, ppeType
                }
            };

            reportStore.unshift(newReport);
            addReportRow(newReport);
        });

        renumberRows();
        updateQuickStats();
        showToast(`${selectedTypes.length} report(s) generated successfully.`, 'success');

        document.querySelectorAll('.report-types input[type="checkbox"]').forEach(cb => cb.checked = false);
    }, 1200);
}

function formatDateLabel(from, to) {
    const f = new Date(from);
    const t = new Date(to);
    const opts = { month: 'short', day: 'numeric' };
    if (from === to) return f.toLocaleDateString('en-US', opts);
    return `${f.toLocaleDateString('en-US', opts)} – ${t.toLocaleDateString('en-US', opts)}`;
}

// =================================================
// ADD REPORT ROW
// =================================================
function addReportRow(report) {
    const tbody = document.getElementById('reportsTableBody');
    if (!tbody) return;

    const typeCls = report.type === 'Weekly' ? 'type-weekly' 
        : report.type === 'Monthly' ? 'type-monthly' : '';

    const tr = document.createElement('tr');
    tr.dataset.reportId = report.id;
    tr.innerHTML = `
        <td><span class="row-num">${reportStore.indexOf(report) + 1}</span></td>
        <td><span class="report-name">${report.name}</span></td>
        <td><span class="type-tag ${typeCls}">${report.type}</span></td>
        <td>${report.dateRange}</td>
        <td>${report.generatedOn}</td>
        <td>
            <div class="action-icons">
                <button class="icon-btn view-btn" title="View">
                    <img src="icons/eye_icon.png" alt="View">
                </button>
                <button class="icon-btn download-btn" title="Download">
                    <img src="icons/download_icon.png" alt="Download">
                </button>
            </div>
        </td>
    `;

    tr.style.opacity = '0';
    tr.style.transform = 'translateY(-8px)';
    tbody.insertBefore(tr, tbody.firstChild);

    requestAnimationFrame(() => {
        tr.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
        tr.style.opacity = '1';
        tr.style.transform = 'translateY(0)';
    });

    tr.querySelector('.view-btn').addEventListener('click', () => openViewReportModal(report));
    tr.querySelector('.download-btn').addEventListener('click', () => downloadReport(report));
}

function renumberRows() {
    document.querySelectorAll('#reportsTableBody tr').forEach((tr, idx) => {
        const numEl = tr.querySelector('.row-num');
        if (numEl) numEl.textContent = idx + 1;
    });
}

// =================================================
// WIRE TABLE BUTTONS
// =================================================
function wireTableButtons() {
    document.querySelectorAll('#reportsTableBody tr').forEach((tr, idx) => {
        const report = reportStore[idx];
        if (!report) return;
        tr.dataset.reportId = report.id;
        tr.querySelector('.view-btn')?.addEventListener('click', () => openViewReportModal(report));
        tr.querySelector('.download-btn')?.addEventListener('click', () => downloadReport(report));
    });
}

// =================================================
// VIEW REPORT MODAL
// =================================================
function openViewReportModal(report) {
    const overlay = createModalOverlay();
    const box = makeBox('560px');

    const complianceColor = report.data.compliance >= 90 ? '#10b981' 
        : report.data.compliance >= 75 ? '#f59e0b' : '#ef4444';

    box.innerHTML = `
        ${mHeader('icons/report_icon.png', report.name, `${report.type} Report · ${report.dateRange}`, 'linear-gradient(135deg, #f5f3ff, #ede9fe)')}

        <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; margin-bottom: 20px;">
            ${statBox('Compliance Rate', `${report.data.compliance}%`, 'linear-gradient(135deg, #f0fdf4, #dcfce7)', complianceColor)}
            ${statBox('Violations', report.data.violations, 'linear-gradient(135deg, #fff5f5, #fee2e2)', '#ef4444')}
            ${statBox('Employees', report.data.employees, 'linear-gradient(135deg, #eff6ff, #dbeafe)', '#3b82f6')}
        </div>

        <div style="background: linear-gradient(135deg, #f8fafc, #f0f4f8); border: 2px solid #e2e8f0; 
            border-radius: 16px; padding: 18px; margin-bottom: 20px;">
            <div style="font-size: 12px; font-weight: 700; color: #64748b; text-transform: uppercase; 
                letter-spacing: 0.5px; margin-bottom: 12px;">Report Details</div>
            ${dRow('icons/calendar_icon.png', 'Date Range', report.dateRange)}
            ${dRow('icons/clock_icon.png', 'Generated On', report.generatedOn)}
            ${dRow('icons/tag_icon.png', 'Type', `<span style="background: linear-gradient(135deg, #f5f3ff, #ede9fe); color: #667eea; padding: 2px 10px; border-radius: 20px; font-size: 12px; font-weight: 700;">${report.type}</span>`)}
            ${report.data.zone ? dRow('icons/location_icon.png', 'Zone', report.data.zone) : ''}
            ${report.data.shift ? dRow('icons/time_icon.png', 'Shift', report.data.shift) : ''}
            ${report.data.employee && report.data.employee !== 'All Employees' ? dRow('icons/person_icon.png', 'Employee', report.data.employee) : ''}
            ${report.data.ppeType && report.data.ppeType !== 'All Types' ? dRow('icons/ppe_icon.png', 'PPE Type', report.data.ppeType) : ''}
        </div>

        <div style="margin-bottom: 20px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                <span style="font-size: 13px; font-weight: 700; color: #4a5568;">Compliance Overview</span>
                <span style="font-size: 15px; font-weight: 800; color: ${complianceColor};">${report.data.compliance}%</span>
            </div>
            <div style="background: #e2e8f0; border-radius: 20px; height: 10px; overflow: hidden;">
                <div style="width: ${report.data.compliance}%; height: 100%; 
                    background: linear-gradient(90deg, #667eea, ${complianceColor}); 
                    border-radius: 20px; transition: width 0.6s ease;"></div>
            </div>
        </div>

        <div style="display: flex; gap: 12px;">
            <button id="vr-close" class="m-btn" style="${mBtn('white', '#64748b', '#e2e8f0')}">Close</button>
            <button id="vr-dl" class="m-btn" style="${mBtn('linear-gradient(135deg, #34d399, #10b981)', 'white', 'transparent')}">
                Download CSV
            </button>
        </div>
    `;

    overlay.appendChild(box);
    document.body.appendChild(overlay);

    box.querySelector('#vr-close').onclick = () => overlay.remove();
    box.querySelector('#vr-dl').onclick = () => {
        downloadReport(report);
        overlay.remove();
    };
}

function statBox(label, value, bg, color) {
    return `
        <div style="background: ${bg}; border-radius: 12px; padding: 16px; text-align: center;">
            <div style="font-size: 24px; font-weight: 800; color: ${color};">${value}</div>
            <div style="font-size: 11px; font-weight: 600; color: #64748b; margin-top: 4px;">${label}</div>
        </div>`;
}

function dRow(iconSrc, label, val) {
    return `
        <div style="display: flex; align-items: center; gap: 10px; font-size: 14px; padding: 6px 0;">
            <img src="${iconSrc}" alt="" style="width: 18px; height: 18px; flex-shrink: 0; opacity: 0.6;">
            <span style="color: #64748b; font-weight: 600; min-width: 110px; flex-shrink: 0;">${label}</span>
            <span style="color: #2d3748; font-weight: 700; margin-left: auto; text-align: right;">${val}</span>
        </div>`;
}

// =================================================
// DOWNLOAD REPORT
// =================================================
function downloadReport(report) {
    const rows = [
        ['Report Name', report.name],
        ['Type', report.type],
        ['Date Range', report.dateRange],
        ['Generated On', report.generatedOn],
        ['Compliance Rate', `${report.data.compliance}%`],
        ['Violations', report.data.violations],
        ['Employees Covered', report.data.employees],
        ['Zone', report.data.zone || 'All Zones'],
        ['Shift', report.data.shift || 'All Shifts'],
        ['Employee', report.data.employee || 'All Employees'],
        ['PPE Type', report.data.ppeType || 'All Types']
    ];

    const csv = rows.map(r => r.map(v => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${report.name.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`"${report.name}" downloaded successfully.`, 'success');
}

// =================================================
// SCHEDULE NEW REPORT MODAL
// =================================================
function openScheduleModal() {
    const overlay = createModalOverlay();
    const box = makeBox('500px');

    box.innerHTML = `
        ${mHeader('icons/calendar_icon.png', 'Schedule New Report', 'Set up an automated recurring report', 'linear-gradient(135deg, #f0fdf4, #dcfce7)')}

        <div class="m-field">
            <label class="m-label">Report Name</label>
            <input id="sch-name" class="m-input" type="text" placeholder="e.g. Daily Compliance Summary">
        </div>

        <div class="m-row">
            <div class="m-field">
                <label class="m-label">Report Type</label>
                <select id="sch-type" class="m-select">
                    <option>Daily Compliance Summary</option>
                    <option>Weekly Performance Report</option>
                    <option>Monthly Hygiene Audit</option>
                    <option>PPE Usage Report</option>
                    <option>Violation Trend Analysis</option>
                    <option>Zone-Based Compliance</option>
                </select>
            </div>
            <div class="m-field">
                <label class="m-label">Frequency</label>
                <select id="sch-freq" class="m-select">
                    <option value="Daily">Daily</option>
                    <option value="Weekly">Weekly</option>
                    <option value="Monthly">Monthly</option>
                </select>
            </div>
        </div>

        <div class="m-row">
            <div class="m-field">
                <label class="m-label">Time</label>
                <input id="sch-time" class="m-input" type="time" value="08:00">
            </div>
            <div class="m-field" id="sch-day-wrap">
                <label class="m-label">Day (for Weekly)</label>
                <select id="sch-day" class="m-select">
                    <option>Monday</option><option>Tuesday</option><option>Wednesday</option>
                    <option>Thursday</option><option>Friday</option><option>Saturday</option><option>Sunday</option>
                </select>
            </div>
        </div>

        <div class="m-field">
            <label class="m-label">Zone Filter</label>
            <select id="sch-zone" class="m-select">
                <option>All Zones</option>
                <option>Kitchen Prep</option>
                <option>Packaging</option>
                <option>Storage</option>
            </select>
        </div>

        <div style="display: flex; gap: 12px; margin-top: 8px;">
            <button id="sch-cancel" class="m-btn" style="${mBtn('white', '#64748b', '#e2e8f0')}">Cancel</button>
            <button id="sch-save" class="m-btn" style="${mBtn('linear-gradient(135deg, #667eea, #764ba2)', 'white', 'transparent')}">Save Schedule</button>
        </div>
    `;

    overlay.appendChild(box);
    document.body.appendChild(overlay);

    const freqSel = box.querySelector('#sch-freq');
    const dayWrap = box.querySelector('#sch-day-wrap');
    freqSel.addEventListener('change', () => {
        dayWrap.style.display = freqSel.value === 'Weekly' ? '' : 'none';
    });

    box.querySelector('#sch-cancel').onclick = () => overlay.remove();

    box.querySelector('#sch-save').onclick = () => {
        const name = box.querySelector('#sch-name').value.trim();
        if (!name) {
            showToast('Please enter a report name.', 'warning');
            return;
        }

        const freq = box.querySelector('#sch-freq').value;
        const time = box.querySelector('#sch-time').value;
        const day = box.querySelector('#sch-day').value;

        const timeLabel = freq === 'Daily'
            ? `Auto-generated at ${formatTime(time)}`
            : freq === 'Weekly'
            ? `Every ${day} at ${formatTime(time)}`
            : `Monthly at ${formatTime(time)}`;

        const newSched = {
            id: scheduledReports.length + 1,
            name,
            freq,
            time: timeLabel,
            active: true
        };

        scheduledReports.push(newSched);
        addScheduledItem(newSched);
        updateQuickStats();
        overlay.remove();
        showToast(`"${name}" scheduled successfully.`, 'success');
    };
}

function formatTime(time24) {
    const [h, m] = time24.split(':').map(Number);
    const period = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 || 12;
    return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

// =================================================
// ADD SCHEDULED ITEM
// =================================================
function addScheduledItem(sched) {
    const list = document.getElementById('scheduleList');
    if (!list) return;

    const iconCls = sched.freq === 'Daily' ? 'daily-icon' : 'weekly-icon';
    const iconSrc = sched.freq === 'Daily' ? 'icons/clock_icon.png' : 'icons/calendar_icon.png';

    const item = document.createElement('div');
    item.className = 'schedule-item';
    item.dataset.schedId = sched.id;
    item.innerHTML = `
        <div class="schedule-icon ${iconCls}">
            <img src="${iconSrc}" alt="${sched.freq}">
        </div>
        <div class="schedule-info">
            <div class="schedule-name">${sched.name}</div>
            <div class="schedule-time">${sched.time}</div>
        </div>
        <span class="schedule-badge active-badge">Active</span>
    `;

    item.style.opacity = '0';
    item.style.transform = 'translateX(-10px)';
    list.appendChild(item);
    requestAnimationFrame(() => {
        item.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
        item.style.opacity = '1';
        item.style.transform = 'translateX(0)';
    });

    item.addEventListener('click', () => toggleSchedule(item, sched));
}

// =================================================
// WIRE SCHEDULE ITEMS
// =================================================
function wireScheduleItems() {
    document.querySelectorAll('.schedule-item').forEach(item => {
        const schedId = parseInt(item.dataset.schedId);
        const sched = scheduledReports.find(s => s.id === schedId);
        if (sched) {
            item.addEventListener('click', () => toggleSchedule(item, sched));
        }
    });
}

function toggleSchedule(item, sched) {
    sched.active = !sched.active;
    const badge = item.querySelector('.schedule-badge');

    if (sched.active) {
        badge.className = 'schedule-badge active-badge';
        badge.textContent = 'Active';
        showToast(`"${sched.name}" is now active.`, 'success');
    } else {
        badge.className = 'schedule-badge';
        badge.style.cssText = 'background: #f3f4f6; color: #6b7280; font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 20px; flex-shrink: 0;';
        badge.textContent = 'Paused';
        showToast(`"${sched.name}" paused.`, 'warning');
    }

    updateQuickStats();
}

// =================================================
// UPDATE QUICK STATS
// =================================================
function updateQuickStats() {
    const qsValues = document.querySelectorAll('.qs-value');
    if (qsValues[0]) qsValues[0].textContent = reportStore.length;

    const avgCompliance = reportStore.length
        ? Math.round(reportStore.reduce((s, r) => s + r.data.compliance, 0) / reportStore.length)
        : 0;
    if (qsValues[1]) qsValues[1].textContent = `${avgCompliance}%`;

    const totalViolations = reportStore.reduce((s, r) => s + (r.data.violations || 0), 0);
    if (qsValues[2]) qsValues[2].textContent = totalViolations;

    const activeSchedules = scheduledReports.filter(s => s.active).length;
    if (qsValues[3]) qsValues[3].textContent = activeSchedules;
}

// =================================================
// MODAL HELPERS
// =================================================
function createModalOverlay() {
    if (!document.getElementById('modal-styles')) {
        const style = document.createElement('style');
        style.id = 'modal-styles';
        style.textContent = `
            @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
            @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
            .modal-box { animation: slideUp 0.25s ease; }
            .m-input, .m-select, .m-textarea {
                width: 100%;
                padding: 10px 14px;
                border: 2px solid #e2e8f0;
                border-radius: 10px;
                font-size: 14px;
                font-family: 'Segoe UI', sans-serif;
                color: #2d3748;
                background: white;
                outline: none;
                box-sizing: border-box;
                transition: all 0.2s;
            }
            .m-input:focus, .m-select:focus, .m-textarea:focus {
                border-color: #667eea;
                box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
            }
            .m-label {
                font-size: 13px;
                font-weight: 600;
                color: #4a5568;
                display: block;
                margin-bottom: 6px;
            }
            .m-field {
                margin-bottom: 16px;
            }
            .m-row {
                display: flex;
                gap: 12px;
            }
            .m-row .m-field {
                flex: 1;
            }
            .m-btn {
                flex: 1;
                padding: 11px 18px;
                border-radius: 10px;
                font-size: 14px;
                font-weight: 600;
                font-family: 'Segoe UI', sans-serif;
                cursor: pointer;
                border: 2px solid;
                transition: all 0.2s;
            }
            .m-btn:hover {
                transform: translateY(-1px);
            }
        `;
        document.head.appendChild(style);
    }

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
    overlay.addEventListener('click', e => {
        if (e.target === overlay) overlay.remove();
    });
    return overlay;
}

function makeBox(width) {
    const box = document.createElement('div');
    box.className = 'modal-box';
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
    `;
    return box;
}

function mHeader(iconSrc, title, sub, bgColor) {
    return `
        <div style="display: flex; align-items: center; gap: 14px; margin-bottom: 24px;">
            <div style="width: 48px; height: 48px; background: ${bgColor}; border-radius: 12px;
                display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                <img src="${iconSrc}" alt="Icon" style="width: 24px; height: 24px;">
            </div>
            <div>
                <div style="font-size: 18px; font-weight: 800; color: #2d3748;">${title}</div>
                <div style="font-size: 13px; color: #64748b; margin-top: 2px;">${sub}</div>
            </div>
        </div>`;
}

function mBtn(bg, color, border) {
    return `background: ${bg}; color: ${color}; border-color: ${border};`;
}

// =================================================
// TOAST NOTIFICATION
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