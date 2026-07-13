// =================================================
// API BASE URL
// =================================================
const API = 'http://localhost:3000/api';

// =================================================
// NAVIGATION
// =================================================
function navigateTo(page) {
    window.location.href = page;
}

// =================================================
// FORMAT HELPERS
// =================================================
function formatTime(timestamp) {
    if (!timestamp) return '—';
    return new Date(timestamp).toLocaleTimeString('en-US', { hour12: false });
}

function formatLastSeen(timestamp) {
    if (!timestamp) return 'Never';
    const diff = Math.floor((Date.now() - new Date(timestamp)) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)} mins ago`;
    return `${Math.floor(diff / 3600)} hrs ago`;
}

// =================================================
// FETCH LOGS FROM MONGODB
// =================================================
async function fetchLogs() {
    try {
        const res = await fetch(`${API}/logs`);
        return await res.json();
    } catch (err) {
        console.error('Cannot fetch logs:', err);
        return [];
    }
}

// =================================================
// BUILD LOG OBJECT
// =================================================
function buildLogEntry(log) {
    const isCompliant = log.ppeStatus === 'Complete' || log.ppeStatus === 'COMPLIANT';
    return {
        _id:        log._id,
        empID:      log.empID || '—',
        name:       log.name || 'Unknown',
        initials:   log.initials || (log.name ? log.name.slice(0,2).toUpperCase() : '??'),
        color:      log.color || 'av-indigo',
        role:       log.role || 'Kitchen Staff',
        wbId:       log.wbId || '—',
        zone:       log.zone || 'Main Kitchen Entrance',
        time:       formatTime(log.timestamp),
        timestamp:  log.timestamp,
        ppeLabel:   isCompliant ? 'Complete' : 'Incomplete',
        ppeCls:     isCompliant ? 'ppe-complete' : 'ppe-missing',
        status:     isCompliant ? 'GRANTED' : 'DENIED',
        statusCls:  isCompliant ? 'status-granted' : 'status-denied',
        statusIcon: isCompliant ? 'icons/check_icon.png' : 'icons/x_icon.png',
        notes: isCompliant
            ? 'All PPE requirements met. Entry granted without issues.'
            : 'Entry denied: PPE not detected. Employee was notified.'
    };
}

// =================================================
// PAGINATION STATE
// =================================================
let currentPage  = 1;
const ROWS_PER_PAGE = 10;

// =================================================
// RENDER ENTRY LOGS TABLE (with pagination)
// =================================================
function renderEntryLogs(logs) {
    const tbody = document.querySelector('.logs-table tbody');
    if (!tbody) return;

    if (!logs || logs.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align:center;padding:40px 24px;color:#94a3b8;">
                    <div style="font-size:28px;margin-bottom:8px;">📋</div>
                    <div style="font-size:14px;font-weight:600;">No entry logs yet</div>
                    <div style="font-size:12px;margin-top:4px;">Tap a card on the reader to see logs here.</div>
                </td>
            </tr>`;
        renderPagination(0);
        return;
    }

    const totalPages = Math.ceil(logs.length / ROWS_PER_PAGE);
    if (currentPage > totalPages) currentPage = totalPages;

    const start    = (currentPage - 1) * ROWS_PER_PAGE;
    const pageLogs = logs.slice(start, start + ROWS_PER_PAGE);

    tbody.innerHTML = pageLogs.map(log => `
        <tr>
            <td class="time-cell">${log.time}</td>
            <td>
                <div class="employee-cell">
                    <div class="emp-avatar ${log.color}">${log.initials}</div>
                    <div class="emp-meta">
                        <div class="emp-name">${log.name}</div>
                        <div class="emp-id">${log.empID}</div>
                    </div>
                </div>
            </td>
            <td class="zone-cell">${log.zone}</td>
            <td><span class="ppe-badge ${log.ppeCls}">${log.ppeLabel}</span></td>
            <td>
                <span class="entry-status ${log.statusCls}">
                    <img src="${log.statusIcon}" alt="${log.status}">
                    ${log.status}
                </span>
            </td>
            <td class="actions-cell">
                <button class="view-btn" onclick="openEntryModal('${log._id}')">View Details</button>
            </td>
        </tr>
    `).join('');

    renderPagination(logs.length);
}

// =================================================
// RENDER PAGINATION CONTROLS
// =================================================
function renderPagination(totalCount) {
    const existing = document.getElementById('logsPagination');
    if (existing) existing.remove();

    if (totalCount === 0) return;

    const totalPages = Math.ceil(totalCount / ROWS_PER_PAGE);
    const start      = Math.min((currentPage - 1) * ROWS_PER_PAGE + 1, totalCount);
    const end        = Math.min(currentPage * ROWS_PER_PAGE, totalCount);

    const pag = document.createElement('div');
    pag.id        = 'logsPagination';
    pag.className = 'logs-pagination';
    pag.innerHTML = `
        <span class="pag-info">Showing ${start}–${end} of ${totalCount} entries</span>
        <div class="pag-controls">
            <button class="pag-btn pag-prev" onclick="changePage(-1)" ${currentPage === 1 ? 'disabled' : ''}>
                ← Previous
            </button>
            <span class="pag-page">${currentPage} / ${totalPages}</span>
            <button class="pag-btn pag-next" onclick="changePage(1)" ${currentPage === totalPages ? 'disabled' : ''}>
                Next →
            </button>
        </div>
    `;

    const note = document.querySelector('.new-entries-note');
    if (note) note.parentNode.insertBefore(pag, note);
}

function changePage(dir) {
    const totalPages = Math.ceil(currentLogs.length / ROWS_PER_PAGE);
    currentPage = Math.max(1, Math.min(currentPage + dir, totalPages));
    renderEntryLogs(currentLogs);
}

// =================================================
// RENDER LIVE FEED
// =================================================
function renderLiveFeed(logs) {
    const feedItems = document.querySelector('.feed-items');
    if (!feedItems) return;

    if (!logs || logs.length === 0) {
        feedItems.innerHTML = `
            <div style="text-align:center;padding:32px 16px;color:#94a3b8;">
                <div style="font-size:24px;margin-bottom:8px;">📡</div>
                <div style="font-size:13px;font-weight:600;">No live feed data</div>
                <div style="font-size:12px;margin-top:4px;">Waiting for card taps...</div>
            </div>`;
        return;
    }

    const feedCls = { 'GRANTED': 'feed-success', 'DENIED': 'feed-denied' };

    feedItems.innerHTML = logs.slice(0, 4).map(log => `
        <div class="feed-item ${feedCls[log.status] || 'feed-info'}">
            <div class="feed-status-indicator"></div>
            <div class="feed-time">
                <img src="icons/timeGlass_icon.png" alt="Time">
                <span>${log.time}</span>
            </div>
            <div class="feed-employee">
                <img src="icons/profile_icon.png" alt="Employee">
                <span>${log.name} - ${log.empID}</span>
            </div>
            <div class="feed-zone">
                <img src="icons/location_icon.png" alt="Zone">
                <span>Zone: ${log.zone}</span>
            </div>
            <div class="feed-alert" style="color:${log.status === 'GRANTED' ? '#10b981' : '#ef4444'};">
                <img src="${log.statusIcon}" alt="${log.status}">
                <span>${log.status === 'GRANTED'
                    ? 'PPE Compliant — Entry Granted'
                    : 'PPE Not Detected — Entry Denied'}</span>
            </div>
            <button class="view-details-btn" onclick="openEntryModal('${log._id}')">View Full Details</button>
        </div>
    `).join('');
}

// =================================================
// UPDATE SCANNER STATUS
// =================================================
function updateScannerStatus(logs) {
    if (!logs || logs.length === 0) return;

    const latest     = logs[0];
    const lastTime   = formatLastSeen(latest.timestamp);
    const todayCount = logs.filter(l => {
        const logDate = new Date(l.timestamp).toDateString();
        return logDate === new Date().toDateString();
    }).length;

    const scan01 = document.querySelector('.scanner-card.scanner-online');
    if (scan01) {
        const scansEl = scan01.querySelector('.scanner-info:nth-child(3) span');
        if (scansEl) scansEl.textContent = `Today's Scans: ${todayCount}`;
    }

    const tsEl = document.querySelector('.entry-percentage');
    if (tsEl) tsEl.textContent = `Updated: ${lastTime}`;
}

// =================================================
// ENTRY DETAILS MODAL
// =================================================
let currentLogs = [];

function openEntryModal(logId) {
    const log = currentLogs.find(l => l._id === logId);
    if (!log) return;

    document.getElementById('modalEmployeeName').textContent = log.name;
    document.getElementById('modalEmployeeId').textContent   = log.empID;
    document.getElementById('modalEmployeeRole').textContent = log.role;
    document.getElementById('modalWristbandId').textContent  = log.wbId;
    document.getElementById('modalEntryTime').textContent    = log.time;
    document.getElementById('modalEntryZone').textContent    = log.zone;
    document.getElementById('modalScannerId').textContent    = 'SCAN-01';

    const statusEl = document.getElementById('modalEntryStatus');
    statusEl.textContent      = log.status;
    statusEl.style.color      = log.status === 'GRANTED' ? '#10b981' : '#ef4444';
    statusEl.style.fontWeight = '700';

    const allPPE = ['Hairnet', 'Face Mask', 'Gloves', 'Apron'];
    const ppeMap = {
        'Hairnet':   'ppeHairnet',
        'Face Mask': 'ppeMask',
        'Gloves':    'ppeGloves',
        'Apron':     'ppeApron'
    };

    allPPE.forEach(ppeName => {
        const el = document.getElementById(ppeMap[ppeName]);
        if (!el) return;
        const detected = log.status === 'GRANTED';
        el.style.opacity = '1';
        if (detected) {
            el.classList.add('detected');
            el.classList.remove('missing');
            el.querySelector('.ppe-check-icon').src = 'icons/check_icon.png';
        } else {
            el.classList.add('missing');
            el.classList.remove('detected');
            el.querySelector('.ppe-check-icon').src = 'icons/x_icon.png';
        }
    });

    document.getElementById('modalNotes').textContent = log.notes;
    document.getElementById('entryModal').classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeEntryModal() {
    document.getElementById('entryModal').classList.remove('active');
    document.body.style.overflow = 'auto';
}

function printEntryDetails() {
    window.print();
}

// =================================================
// ACTIVITY HISTORY MODAL
// =================================================
function openActivityHistory() {
    const existing = document.getElementById('activityHistoryModal');
    if (existing) existing.remove();

    const logs = currentLogs;
    const rows = logs.map(log => `
        <tr>
            <td class="history-time">${log.time}</td>
            <td>
                <div class="history-employee-cell">
                    <div class="history-avatar">
                        <img src="icons/profile_icon.png" alt="Profile">
                    </div>
                    <div>
                        <div class="history-employee-name">${log.name}</div>
                        <div class="history-employee-id">${log.empID}</div>
                    </div>
                </div>
            </td>
            <td class="history-zone">${log.zone}</td>
            <td class="history-ppe">${log.ppeLabel}</td>
            <td>
                <span class="history-status-badge ${getStatusClass(log.status)}">
                    ${log.status}
                </span>
            </td>
        </tr>
    `).join('');

    const modal = document.createElement('div');
    modal.id        = 'activityHistoryModal';
    modal.className = 'modal-overlay active';
    modal.innerHTML = `
        <div class="history-modal-wrap">
            <div class="history-header">
                <div class="history-header-content">
                    <div class="history-icon">
                        <img src="icons/activityLog_icon.png" alt="History">
                    </div>
                    <div>
                        <h2 class="history-title">Activity History</h2>
                        <p class="history-subtitle">All entry attempts — Today, ${new Date().toLocaleDateString('en-US', {
                            weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
                        })}</p>
                    </div>
                </div>
                <button class="history-close" onclick="closeActivityHistory()">✕</button>
            </div>
            <div class="history-toolbar">
                <select class="history-filter" id="historyFilter" onchange="filterActivityHistory()">
                    <option value="all">All Entries</option>
                    <option value="GRANTED">Granted Only</option>
                    <option value="DENIED">Denied Only</option>
                </select>
                <span class="history-count" id="historyCount">${logs.length} records</span>
            </div>
            <div class="history-body">
                <table class="history-table">
                    <thead>
                        <tr>
                            <th>Time</th>
                            <th>Employee</th>
                            <th>Zone</th>
                            <th>PPE Status</th>
                            <th>Result</th>
                        </tr>
                    </thead>
                    <tbody id="historyTableBody">${rows}</tbody>
                </table>
            </div>
            <div class="history-footer">
                <button class="history-close-btn" onclick="closeActivityHistory()">Close</button>
            </div>
        </div>`;

    document.body.appendChild(modal);
    document.body.style.overflow = 'hidden';
    modal.addEventListener('click', e => { if (e.target === modal) closeActivityHistory(); });
}

function closeActivityHistory() {
    const modal = document.getElementById('activityHistoryModal');
    if (modal) modal.remove();
    document.body.style.overflow = 'auto';
}

function getStatusClass(status) {
    if (status === 'GRANTED') return 'history-status-granted';
    if (status === 'DENIED')  return 'history-status-denied';
    return 'history-status-warning';
}

function filterActivityHistory() {
    const filterValue = document.getElementById('historyFilter').value;
    const tbody       = document.getElementById('historyTableBody');
    if (!tbody) return;

    let visibleCount = 0;
    tbody.querySelectorAll('tr').forEach((row, idx) => {
        const log  = currentLogs[idx];
        const show = filterValue === 'all' || log?.status === filterValue;
        row.style.display = show ? '' : 'none';
        if (show) visibleCount++;
    });

    const countEl = document.getElementById('historyCount');
    if (countEl) countEl.textContent = `${visibleCount} record${visibleCount !== 1 ? 's' : ''}`;
}

// =================================================
// AUTO REFRESH — every 5 seconds
// =================================================
async function refreshLogs() {
    const raw = await fetchLogs();
    if (!raw || raw.length === 0) return;

    currentLogs = raw.map(buildLogEntry);
    renderEntryLogs(currentLogs);
    renderLiveFeed(currentLogs);
    updateScannerStatus(currentLogs);
}

function startAutoRefresh() {
    setInterval(refreshLogs, 5000);
}

// =================================================
// VALIDATION REPORT
// =================================================
async function compileValidationData() {
    try {
        const res    = await fetch(`${API}/staff`);
        const stored = await res.json();
        if (!stored.length) return null;

        const total    = stored.length;
        const bound    = stored.filter(e => e.wbStatus === 'Bound').length;
        const ppeOk    = stored.filter(e => e.lastPPEStatus === 'Complete').length;
        const avgScore = Math.round(stored.reduce((acc, e) => {
            return acc + (e.lastPPEStatus === 'Complete' ? 95 : e.wbStatus === 'Bound' ? 60 : 30);
        }, 0) / total);

        const perEmployee = stored.map(emp => {
            const score = emp.lastPPEStatus === 'Complete' ? 95
                        : emp.wbStatus === 'Bound' ? 60 : 30;
            return {
                id:         emp.empID,
                name:       emp.name,
                zone:       (emp.zones && emp.zones[0]) || 'General',
                wbStatus:   emp.wbStatus || 'Not Bound',
                ppeStatus:  emp.lastPPEStatus === 'Complete'   ? 'Compliant'
                          : emp.lastPPEStatus === 'Incomplete' ? 'Violation' : 'No Data',
                missingPPE: emp.lastPPEStatus === 'Incomplete' ? ['PPE not detected'] : [],
                score
            };
        });

        return { total, bound, unbound: total - bound, ppeOk,
                 ppeViolation: total - ppeOk, avgScore, perEmployee };
    } catch (err) {
        console.error('Error compiling validation data:', err);
        return null;
    }
}

async function generateValidationReport() {
    const data = await compileValidationData();
    if (!data) {
        alert('No employee data found. Please register employees first.');
        return;
    }

    const now = new Date().toLocaleString('en-US', {
        month: 'short', day: 'numeric', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });

    const rows = data.perEmployee.map(emp => `
        <tr>
            <td><strong>${emp.name}</strong>
                <span style="color:#94a3b8;font-size:11px;font-family:monospace;"> #${emp.id}</span>
            </td>
            <td>${emp.zone}</td>
            <td><span class="r-pill ${emp.wbStatus === 'Bound' ? 'bound' : 'unbound'}">${emp.wbStatus}</span></td>
            <td><span class="r-pill ${emp.ppeStatus === 'Compliant' ? 'ok' : 'warn'}">${emp.ppeStatus}</span></td>
            <td>${emp.missingPPE.length ? emp.missingPPE.join(', ') : '—'}</td>
            <td>
                <div style="display:flex;align-items:center;gap:8px;">
                    <div style="flex:1;height:6px;background:#e5e7eb;border-radius:6px;min-width:56px;">
                        <div style="width:${emp.score}%;height:100%;border-radius:6px;
                            background:${emp.score >= 90 ? '#10b981' : emp.score >= 60 ? '#f59e0b' : '#ef4444'};"></div>
                    </div>
                    <span style="font-weight:800;
                        color:${emp.score >= 90 ? '#059669' : emp.score >= 60 ? '#d97706' : '#dc2626'};">
                        ${emp.score}%
                    </span>
                </div>
            </td>
        </tr>`).join('');

    if (!document.getElementById('valRptStyles')) {
        const s = document.createElement('style');
        s.id = 'valRptStyles';
        s.textContent = `
            .rpt-overlay{position:fixed;inset:0;z-index:99998;background:rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;animation:rmoIn 0.2s ease}
            @keyframes rmoIn{from{opacity:0}to{opacity:1}}
            .rpt-modal{background:white;border-radius:24px;width:min(820px,94vw);max-height:90vh;overflow-y:auto;padding:32px;box-shadow:0 24px 60px rgba(0,0,0,0.25);animation:rmoUp 0.28s ease}
            @keyframes rmoUp{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:translateY(0)}}
            .rpt-modal::-webkit-scrollbar{width:5px}.rpt-modal::-webkit-scrollbar-thumb{background:#e2e8f0;border-radius:4px}
            .rpt-mhead{display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:24px;gap:16px}
            .rpt-mhead-left{display:flex;align-items:center;gap:14px}
            .rpt-mhead-icon{width:48px;height:48px;border-radius:14px;flex-shrink:0;display:flex;align-items:center;justify-content:center}
            .rpt-mhead-icon img{width:24px;height:24px;filter:brightness(0) invert(1)}
            .rpt-mtitle{font-size:22px;font-weight:800;color:#2d3748;margin:0 0 3px}
            .rpt-mmeta{font-size:13px;color:#94a3b8}
            .rpt-mhead-actions{display:flex;align-items:center;gap:10px;flex-shrink:0}
            .rpt-close{width:36px;height:36px;border-radius:10px;border:2px solid #e2e8f0;background:white;font-size:18px;cursor:pointer;display:flex;align-items:center;justify-content:center;color:#64748b;transition:all 0.2s}
            .rpt-close:hover{background:#f8fafc;border-color:#cbd5e0}
            .rpt-dl-btn{display:flex;align-items:center;gap:8px;padding:9px 18px;border:none;border-radius:10px;cursor:pointer;font-size:13px;font-weight:700;font-family:'Segoe UI',sans-serif;background:linear-gradient(135deg,#f97316,#ea580c);color:white;box-shadow:0 3px 10px rgba(234,88,12,0.3);transition:all 0.22s ease}
            .rpt-dl-btn:hover{transform:translateY(-1px);box-shadow:0 6px 16px rgba(234,88,12,0.4)}
            .rpt-dl-btn:disabled{opacity:0.65;cursor:not-allowed;transform:none}
            .rpt-stat-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:24px}
            .rpt-stat-box{border-radius:14px;padding:14px 16px}
            .rpt-stat-lbl{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:4px}
            .rpt-stat-val{font-size:28px;font-weight:800}
            .rpt-sec{font-size:15px;font-weight:700;color:#2d3748;margin:20px 0 12px;padding-bottom:8px;border-bottom:2px solid #e2e8f0}
            .rpt-tbl{width:100%;border-collapse:collapse;font-size:13px}
            .rpt-tbl th{background:#f8fafc;color:#64748b;font-weight:700;font-size:11px;text-transform:uppercase;letter-spacing:0.4px;padding:10px 14px;text-align:left;border-bottom:2px solid #e2e8f0}
            .rpt-tbl td{padding:11px 14px;border-bottom:1px solid #f1f5f9;color:#2d3748;font-weight:500}
            .rpt-tbl tr:last-child td{border-bottom:none}
            .rpt-tbl tr:hover td{background:#f8fafc}
            .r-pill{display:inline-block;padding:3px 10px;border-radius:20px;font-size:11px;font-weight:700}
            .r-pill.bound{background:#dbeafe;color:#1e40af}.r-pill.unbound{background:#fef3c7;color:#92400e}
            .r-pill.ok{background:#d1fae5;color:#065f46}.r-pill.warn{background:#fee2e2;color:#991b1b}
            .val-rpt-btn{display:flex;align-items:center;gap:8px;padding:9px 16px;border:none;border-radius:10px;cursor:pointer;font-size:13px;font-weight:700;font-family:'Segoe UI',sans-serif;background:linear-gradient(135deg,#667eea,#764ba2);color:white;box-shadow:0 3px 10px rgba(102,126,234,0.3);transition:all 0.22s ease;white-space:nowrap;flex-shrink:0}
            .val-rpt-btn img{width:15px;height:15px;filter:brightness(0) invert(1);flex-shrink:0}
            .val-rpt-btn:hover{transform:translateY(-2px);box-shadow:0 6px 18px rgba(102,126,234,0.4)}
            .page-header-bar{display:flex;align-items:center;justify-content:space-between}
            .dl-anim-overlay{position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,0.55);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px}
            .dl-anim-box{background:white;border-radius:24px;padding:40px 48px;display:flex;flex-direction:column;align-items:center;gap:20px;box-shadow:0 24px 60px rgba(0,0,0,0.3);min-width:280px}
            .dl-icon-wrap{width:72px;height:72px;border-radius:50%;background:linear-gradient(135deg,#fff7ed,#ffedd5);display:flex;align-items:center;justify-content:center}
            .dl-arrow{width:28px;height:28px;border-left:4px solid #ea580c;border-bottom:4px solid #ea580c;border-radius:0 0 0 6px;position:relative;animation:dlBounce 0.8s ease-in-out infinite}
            .dl-arrow::after{content:'';position:absolute;bottom:-8px;left:50%;transform:translateX(-50%);border-left:8px solid transparent;border-right:8px solid transparent;border-top:10px solid #ea580c}
            @keyframes dlBounce{0%,100%{transform:translateY(-6px);opacity:0.5}50%{transform:translateY(4px);opacity:1}}
            .dl-bar-wrap{width:220px;height:8px;background:#e5e7eb;border-radius:8px;overflow:hidden}
            .dl-bar{height:100%;border-radius:8px;width:0%;background:linear-gradient(90deg,#f97316,#ea580c);transition:width 0.12s linear}
            .dl-label{font-size:15px;font-weight:700;color:#2d3748;text-align:center}
            .dl-sub{font-size:13px;color:#94a3b8;text-align:center;margin-top:-8px}
        `;
        document.head.appendChild(s);
    }

    const overlay = document.createElement('div');
    overlay.className = 'rpt-overlay';
    overlay.id        = 'rptOverlay';
    overlay.addEventListener('click', e => { if (e.target === overlay) closeValModal(); });

    const modal = document.createElement('div');
    modal.className = 'rpt-modal';
    modal.innerHTML = `
        <div class="rpt-mhead">
            <div class="rpt-mhead-left">
                <div class="rpt-mhead-icon" style="background:linear-gradient(135deg,#667eea,#764ba2);">
                    <img src="icons/warning2_icon.png" alt="">
                </div>
                <div>
                    <h2 class="rpt-mtitle">Validation Data Report</h2>
                    <div class="rpt-mmeta">Generated: ${now} &nbsp;·&nbsp; ${data.total} employees</div>
                </div>
            </div>
            <div class="rpt-mhead-actions">
                <button class="rpt-dl-btn" id="dlBtnValidation" onclick="downloadValPDF()">⬇ Download PDF</button>
                <button class="rpt-close" onclick="closeValModal()">✕</button>
            </div>
        </div>
        <div class="rpt-stat-grid">
            <div class="rpt-stat-box" style="background:#dbeafe;">
                <div class="rpt-stat-lbl" style="color:#1e40af;">Wristband Bound</div>
                <div class="rpt-stat-val" style="color:#1e3a8a;">${data.bound}</div>
            </div>
            <div class="rpt-stat-box" style="background:#fef3c7;">
                <div class="rpt-stat-lbl" style="color:#92400e;">Not Bound</div>
                <div class="rpt-stat-val" style="color:#78350f;">${data.unbound}</div>
            </div>
            <div class="rpt-stat-box" style="background:#d1fae5;">
                <div class="rpt-stat-lbl" style="color:#065f46;">PPE Compliant</div>
                <div class="rpt-stat-val" style="color:#064e3b;">${data.ppeOk}</div>
            </div>
            <div class="rpt-stat-box" style="background:#fee2e2;">
                <div class="rpt-stat-lbl" style="color:#991b1b;">PPE Violations</div>
                <div class="rpt-stat-val" style="color:#7f1d1d;">${data.ppeViolation}</div>
            </div>
            <div class="rpt-stat-box" style="background:#ede9fe;">
                <div class="rpt-stat-lbl" style="color:#4c1d95;">Average Score</div>
                <div class="rpt-stat-val" style="color:#3b0764;">${data.avgScore}%</div>
            </div>
            <div class="rpt-stat-box" style="background:#f0fdf4;">
                <div class="rpt-stat-lbl" style="color:#14532d;">Total Employees</div>
                <div class="rpt-stat-val" style="color:#052e16;">${data.total}</div>
            </div>
        </div>
        <div class="rpt-sec">Per-Employee Breakdown</div>
        <table class="rpt-tbl">
            <thead>
                <tr>
                    <th>Name</th><th>Zone</th><th>Wristband</th>
                    <th>PPE Status</th><th>Notes</th><th>Score</th>
                </tr>
            </thead>
            <tbody>${rows}</tbody>
        </table>`;

    overlay.appendChild(modal);
    document.body.appendChild(overlay);
    window._valData = data;
}

function closeValModal() {
    const el = document.getElementById('rptOverlay');
    if (el) {
        el.style.opacity    = '0';
        el.style.transition = 'opacity 0.2s ease';
        setTimeout(() => el.remove(), 200);
    }
}

function downloadValPDF() {
    const btn = document.getElementById('dlBtnValidation');
    if (btn) btn.disabled = true;

    const anim = document.createElement('div');
    anim.className = 'dl-anim-overlay';
    anim.innerHTML = `
        <div class="dl-anim-box">
            <div class="dl-icon-wrap"><div class="dl-arrow"></div></div>
            <div class="dl-label" id="dlLbl">Preparing Report…</div>
            <div class="dl-bar-wrap"><div class="dl-bar" id="dlBar"></div></div>
            <div class="dl-sub" id="dlSub">Compiling data</div>
        </div>`;
    document.body.appendChild(anim);

    const bar   = document.getElementById('dlBar');
    const lbl   = document.getElementById('dlLbl');
    const sub   = document.getElementById('dlSub');
    const steps = [
        { pct: 20,  label: 'Preparing Report…',  sub: 'Compiling data' },
        { pct: 45,  label: 'Building Layout…',    sub: 'Setting up PDF structure' },
        { pct: 70,  label: 'Generating Tables…',  sub: 'Inserting employee records' },
        { pct: 90,  label: 'Finalizing PDF…',     sub: 'Almost done!' },
        { pct: 100, label: 'Download Ready!',      sub: 'Saving file…' }
    ];

    let i = 0;
    function next() {
        if (i >= steps.length) {
            buildValPDF();
            setTimeout(() => {
                anim.style.opacity    = '0';
                anim.style.transition = 'opacity 0.3s ease';
                setTimeout(() => { anim.remove(); if (btn) btn.disabled = false; }, 300);
            }, 400);
            return;
        }
        const s = steps[i++];
        bar.style.width = s.pct + '%';
        lbl.textContent = s.label;
        sub.textContent = s.sub;
        setTimeout(next, 420);
    }
    next();
}

function buildValPDF() {
    if (typeof window.jspdf === 'undefined') { alert('PDF library not loaded.'); return; }
    const { jsPDF } = window.jspdf;
    const data = window._valData;
    if (!data) return;

    const doc   = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const now   = new Date().toLocaleString('en-US', {
        month: 'long', day: 'numeric', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });
    const pageW  = doc.internal.pageSize.getWidth();
    const margin = 14;
    const bc     = [102, 126, 234];

    doc.setFillColor(...bc);
    doc.roundedRect(0, 0, pageW, 38, 0, 0, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18); doc.setFont('helvetica', 'bold');
    doc.text('Validation Data Report', margin, 15);
    doc.setFontSize(9); doc.setFont('helvetica', 'normal');
    doc.text('SmartWear Admin Dashboard  ·  Entrance Detection Monitoring', margin, 23);
    doc.text(`Generated: ${now}`, margin, 29);

    let y = 46;
    const stats = [
        ['Total Employees', data.total],        ['Wristband Bound', data.bound],
        ['Not Bound', data.unbound],             ['PPE Compliant', data.ppeOk],
        ['PPE Violations', data.ppeViolation],   ['Avg Score', data.avgScore + '%']
    ];

    doc.setFontSize(11); doc.setFont('helvetica', 'bold'); doc.setTextColor(45, 55, 72);
    doc.text('Summary Overview', margin, y);
    doc.autoTable({
        startY: y + 2,
        head: [['Metric', 'Value', 'Metric', 'Value', 'Metric', 'Value']],
        body: [
            [stats[0][0], stats[0][1], stats[1][0], stats[1][1], stats[2][0], stats[2][1]],
            [stats[3][0], stats[3][1], stats[4][0], stats[4][1], stats[5][0], stats[5][1]]
        ],
        theme: 'grid',
        headStyles: { fillColor: bc, textColor: 255, fontStyle: 'bold', fontSize: 9 },
        bodyStyles: { fontSize: 10, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        margin: { left: margin, right: margin }
    });

    y = doc.lastAutoTable.finalY + 8;
    doc.setFontSize(11); doc.setFont('helvetica', 'bold'); doc.setTextColor(45, 55, 72);
    doc.text('Per-Employee Breakdown', margin, y);
    doc.autoTable({
        startY: y + 3,
        head: [['#', 'Name', 'Zone', 'Wristband', 'PPE Status', 'Notes', 'Score']],
        body: data.perEmployee.map((e, i) => [
            i + 1, e.name, e.zone, e.wbStatus, e.ppeStatus,
            e.missingPPE.length ? e.missingPPE.join(', ') : '—',
            e.score + '%'
        ]),
        theme: 'striped',
        headStyles: { fillColor: bc, textColor: 255, fontStyle: 'bold', fontSize: 9 },
        bodyStyles: { fontSize: 9 },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        margin: { left: margin, right: margin }
    });

    const pc = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pc; i++) {
        doc.setPage(i);
        doc.setFontSize(8); doc.setFont('helvetica', 'normal'); doc.setTextColor(148, 163, 184);
        doc.text('SmartWear · Entrance Detection Monitoring', margin, 290);
        doc.text(`Page ${i} of ${pc}`, pageW - margin, 290, { align: 'right' });
        doc.setDrawColor(226, 232, 240);
        doc.line(margin, 286, pageW - margin, 286);
    }

    doc.save(`SmartWear_Validation_Report_${new Date().toISOString().slice(0,10)}.pdf`);
}

// =================================================
// DOM READY
// =================================================
document.addEventListener('DOMContentLoaded', async function () {
    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.toggle('active',
            item.getAttribute('data-page') === 'detection_monitoring.html');
    });

    const sidebar     = document.getElementById("sidebar");
    const mainWrapper = document.getElementById("mainWrapper");
    if (sidebar && mainWrapper) {
        sidebar.addEventListener("mouseleave", () => {
            sidebar.classList.add("collapsed");
            mainWrapper.classList.add("expanded");
        });
        sidebar.addEventListener("mouseenter", () => {
            sidebar.classList.remove("collapsed");
            mainWrapper.classList.remove("expanded");
        });
    }

    await refreshLogs();
    startAutoRefresh();

    const historyLink = document.querySelector('.view-all-link');
    if (historyLink) {
        historyLink.addEventListener('click', e => {
            e.preventDefault();
            openActivityHistory();
        });
    }

    const entryModal = document.getElementById('entryModal');
    if (entryModal) {
        entryModal.addEventListener('click', e => {
            if (e.target === entryModal) closeEntryModal();
        });
    }
});