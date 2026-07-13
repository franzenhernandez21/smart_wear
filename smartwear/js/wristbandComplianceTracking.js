// =================================================
// CONFIG
// =================================================
const API = 'http://localhost:3000';

// =================================================
// ZONE STYLING MAP
// =================================================
const ZONE_CLS_MAP = {
    'Raw Food Preparation Area': 'zone-kitchen',
    'Cooking / Grill Area':      'zone-kitchen',
    'Ready-to-Eat Assembly':     'zone-kitchen',
    'Cold Storage Area':         'zone-storage',
    'Kitchen Prep':              'zone-kitchen',
    'Packaging':                 'zone-packaging',
    'Storage':                   'zone-storage',
    'Available':                 'zone-storage'
};

// =================================================
// BUILD EMPLOYEES — NOW FROM MONGODB (not localStorage!)
// =================================================
async function buildEmployees() {
    let staff = [];
    try {
        const res = await fetch(`${API}/api/staff`);
        staff = await res.json();
    } catch (err) {
        console.error('Failed to fetch staff from database:', err);
        return [];
    }
    if (!Array.isArray(staff) || staff.length === 0) return [];

    return staff.map((emp, idx) => {
        const zone    = (emp.zones && emp.zones.length > 0) ? emp.zones[0] : 'Kitchen Prep';
        const zoneCls = ZONE_CLS_MAP[zone] || 'zone-kitchen';

        return {
            id:                emp.empID,
            name:              emp.name,
            avatar:            `profiles/profile${(idx % 5) + 1}.jpg`,
            initials:          emp.initials || (emp.name || '').slice(0, 2).toUpperCase(),
            color:             emp.color || 'av-indigo',
            zone, zoneCls,
            score:             100,
            wristbandId:       emp.wbId  || '—',
            wbStatus:          emp.wbStatus || 'Not Bound',
            role:              emp.role  || 'Kitchen Staff',
            shift:             emp.shift || '—',
            email:             emp.email || '—',
            contact:           emp.contact || '—',
            lastWashTimestamp: null,
            lastWashDuration:  0,
            isCompliant:       true,
            washCount:         0
        };
    });
}

// =================================================
// NAVIGATION
// =================================================
const EXISTING_PAGES = [
    'dashboard.html', 'employee_management.html', 'ppe_management.html',
    'detection_monitoring.html', 'wristbandComplianceTracking.html',
    'ppe_replacement_alert.html', 'reports_analytics.html'
];
function navigateTo(page) {
    if (EXISTING_PAGES.includes(page)) window.location.href = page;
    else showToast('This page is still under development.', 'warning');
}

// =================================================
// STATE
// =================================================
let EMPLOYEES     = [];
let washLog        = [];
let complianceLog  = [];
let currentView    = 'monitoring';

// =================================================
// INITIALIZATION
// =================================================
document.addEventListener('DOMContentLoaded', async function () {
    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.toggle('active',
            item.getAttribute('data-page') === 'wristbandComplianceTracking.html');
    });

    initSidebarCollapse();
    injectStyles();
    await loadData();
    renderEmployeeList();
    renderActivityList();
    populateZoneFilter();
    renderComplianceLog();
    renderTopRanking();
    updateStats();
    updateNotCompliantBadge();
    startLiveSimulation();
});

// =================================================
// LOAD DATA — REAL API (MongoDB staff + handwash logs)
// =================================================
async function loadData() {
    EMPLOYEES = await buildEmployees();

    try {
        const res  = await fetch(`${API}/api/handwash`);
        const logs = await res.json();

        washLog = logs.map(log => {
            const emp = EMPLOYEES.find(e =>
                (e.wristbandId || '').toUpperCase().replace(/\s/g, '') ===
                (log.uid || '').toUpperCase().replace(/\s/g, '')
            ) || {
                name: log.name || 'Unknown', initials: log.initials || '??', color: log.color || 'av-indigo',
                zone: 'Kitchen', zoneCls: 'zone-kitchen', id: log.empID || '---',
                score: 0, wristbandId: log.uid, role: log.role || 'Kitchen Staff',
                avatar: 'profiles/profile1.jpg', lastWashTimestamp: null, lastWashDuration: 0,
                isCompliant: true, washCount: 0
            };

            const durationSec = Math.round((log.duration || 0) / 1000);
            const ts          = new Date(log.timestamp);
            const timeStr     = ts.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
            const dateStr     = ts.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            const status      = durationSec >= 20 ? 'pass' : 'fail';

            emp.washCount = (emp.washCount || 0) + 1;
            const isLatest = !emp.lastWashTimestamp || ts > emp.lastWashTimestamp;
            if (isLatest) {
                emp.lastWashTimestamp = ts;
                emp.lastWashDuration  = durationSec;
                emp.isCompliant       = durationSec >= 20;
                emp.score             = durationSec >= 20 ? 100 : Math.round((durationSec / 20) * 100);
            }

            return { time: timeStr, date: dateStr, emp, duration: durationSec, required: 20, status, timestamp: ts };
        });

        washLog.sort((a, b) => b.timestamp - a.timestamp);

        complianceLog = washLog.map((w, i) => ({
            id:        `log-real-${i}`,
            timestamp: w.timestamp,
            emp:       w.emp,
            duration:  w.duration,
            status:    w.status === 'pass' ? 'compliant' : 'not_compliant'
        }));

    } catch (err) {
        console.error('Failed to fetch handwash logs:', err);
        washLog       = [];
        complianceLog = [];
    }
}

// =================================================
// HELPERS
// =================================================
function minsAgo(ts) {
    if (!ts) return null;
    return Math.floor((Date.now() - ts.getTime()) / 60000);
}

// Next handwash is due every 40 mins after the last wash
function getCountdownInfo(emp) {
    if (!emp.lastWashTimestamp) return { label: 'No wash yet', cls: 'ec-blue' };
    const dueAt = emp.lastWashTimestamp.getTime() + 40 * 60 * 1000;
    const diff  = dueAt - Date.now();
    if (diff <= 0) {
        const overMins = Math.floor(-diff / 60000);
        return { label: `Overdue ${overMins}m`, cls: 'ec-red' };
    }
    const mins = Math.floor(diff / 60000);
    const secs = Math.floor((diff % 60000) / 1000);
    return { label: `${mins}m ${secs}s`, cls: mins < 5 ? 'ec-amber' : 'ec-green' };
}

// Employees with more than 5 handwash logs are hidden from the main
// carousel (para hindi cluttered) — pero makikita pa rin lahat via "View All"
function getMainDisplayEmployees() {
    return EMPLOYEES.filter(e => (e.washCount || 0) <= 5);
}

// =================================================
// INJECT GLOBAL STYLES
// =================================================
function injectStyles() {
    if (document.getElementById('swReportStyles')) return;
    const s = document.createElement('style');
    s.id = 'swReportStyles';
    s.textContent = `
        #reportButtonsWrap { display:flex; gap:10px; align-items:center; }
        .rpt-gen-btn {
            display:flex; align-items:center; gap:8px;
            padding:9px 16px; border:none; border-radius:10px; cursor:pointer;
            font-size:13px; font-weight:700; font-family:'Segoe UI',sans-serif;
            background:linear-gradient(135deg,#667eea,#764ba2);
            color:white; box-shadow:0 3px 10px rgba(102,126,234,0.3);
            transition:all 0.22s ease; white-space:nowrap;
        }
        .rpt-gen-btn img { width:15px; height:15px; filter:brightness(0) invert(1); flex-shrink:0; }
        .rpt-gen-btn:hover { transform:translateY(-2px); box-shadow:0 6px 18px rgba(102,126,234,0.4); }
        .rpt-gen-btn:active { transform:translateY(0); }
        .rpt-gen-btn.btn-hw {
            background:linear-gradient(135deg,#34d399,#059669);
            box-shadow:0 3px 10px rgba(16,185,129,0.3);
        }
        .rpt-gen-btn.btn-hw:hover { box-shadow:0 6px 18px rgba(16,185,129,0.4); }
        .view-all-btn {
            padding:7px 14px; border:2px solid #e2e8f0; border-radius:10px;
            background:white; color:#667eea; font-size:12px; font-weight:700;
            font-family:inherit; cursor:pointer; transition:all 0.2s ease; margin-left:auto;
        }
        .view-all-btn:hover { border-color:#667eea; background:#f8fafc; }
        .activity-list.compact { display:flex; flex-direction:column; gap:6px; }
        .activity-item-compact {
            display:flex; align-items:center; gap:10px;
            padding:8px 12px; border-radius:10px;
            background:#f8fafc; transition:all 0.2s; cursor:pointer;
        }
        .activity-item-compact:hover { background:#f0f4f8; }
        .aic-time { font-family:'Courier New',monospace; font-size:11px; color:#94a3b8; min-width:98px; flex-shrink:0; }
        .aic-name { flex:1; font-size:13px; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .aic-zone { font-size:11px; color:#94a3b8; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:90px; }
        .aic-pill { flex-shrink:0; padding:3px 10px; border-radius:20px; font-size:11px; font-weight:700; }
        .aic-pill.pass { background:#d1fae5; color:#065f46; }
        .aic-pill.fail { background:#fee2e2; color:#991b1b; }
        .ec-amber { background: linear-gradient(135deg,#fffbeb,#fef3c7); border: 1.5px solid #fde68a; }
        .ec-amber .ec-detail-label { color: #92400e; }
        .ec-amber .ec-detail-value { color: #d97706; }
        .rank-list { display:flex; flex-direction:column; gap:10px; }
        .rank-item {
            display:flex; align-items:center; gap:12px;
            padding:12px 16px; border-radius:14px; background:#f8fafc;
            border:2px solid #e2e8f0; transition:all 0.2s;
        }
        .rank-item:hover { border-color:#fbbf24; background:#fffbeb; }
        .rank-medal { font-size:20px; font-weight:800; width:28px; text-align:center; flex-shrink:0; color:#92400e; }
        .rank-avatar { width:38px; height:38px; border-radius:50%; object-fit:cover; flex-shrink:0; border:2px solid #e2e8f0; }
        .rank-info { flex:1; display:flex; flex-direction:column; min-width:0; }
        .rank-name { font-size:14px; font-weight:700; color:#2d3748; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .rank-zone { font-size:11px; color:#94a3b8; }
        .rank-score { font-size:16px; flex-shrink:0; }
        .rpt-overlay {
            position:fixed; inset:0; z-index:99998;
            background:rgba(0,0,0,0.45);
            display:flex; align-items:center; justify-content:center;
            animation:rmoIn 0.2s ease;
        }
        @keyframes rmoIn { from{opacity:0} to{opacity:1} }
        .rpt-modal {
            background:white; border-radius:24px;
            width:min(960px,94vw); max-height:90vh; overflow-y:auto;
            padding:32px; box-shadow:0 24px 60px rgba(0,0,0,0.25);
            animation:rmoUp 0.28s ease;
        }
        @keyframes rmoUp { from{opacity:0;transform:translateY(22px)} to{opacity:1;transform:translateY(0)} }
        .rpt-modal::-webkit-scrollbar { width:5px; }
        .rpt-modal::-webkit-scrollbar-thumb { background:#e2e8f0; border-radius:4px; }
        .rpt-mhead { display:flex; align-items:flex-start; justify-content:space-between; margin-bottom:24px; gap:16px; }
        .rpt-mhead-left { display:flex; align-items:center; gap:14px; }
        .rpt-mhead-icon { width:48px; height:48px; border-radius:14px; flex-shrink:0; display:flex; align-items:center; justify-content:center; }
        .rpt-mhead-icon img { width:24px; height:24px; filter:brightness(0) invert(1); }
        .rpt-mtitle { font-size:22px; font-weight:800; color:#2d3748; margin:0 0 3px; }
        .rpt-mmeta  { font-size:13px; color:#94a3b8; }
        .rpt-mhead-actions { display:flex; align-items:center; gap:10px; flex-shrink:0; }
        .rpt-close { width:36px; height:36px; border-radius:10px; border:2px solid #e2e8f0; background:white; font-size:18px; cursor:pointer; display:flex; align-items:center; justify-content:center; color:#64748b; transition:all 0.2s; flex-shrink:0; }
        .rpt-close:hover { background:#f8fafc; border-color:#cbd5e0; color:#2d3748; }
        .rpt-dl-btn { display:flex; align-items:center; gap:8px; padding:9px 18px; border:none; border-radius:10px; cursor:pointer; font-size:13px; font-weight:700; font-family:'Segoe UI',sans-serif; background:linear-gradient(135deg,#f97316,#ea580c); color:white; box-shadow:0 3px 10px rgba(234,88,12,0.3); transition:all 0.22s ease; }
        .rpt-dl-btn:hover { transform:translateY(-1px); box-shadow:0 6px 16px rgba(234,88,12,0.4); }
        .rpt-dl-btn:active { transform:translateY(0); }
        .rpt-dl-btn:disabled { opacity:0.65; cursor:not-allowed; transform:none; }
        .dl-anim-overlay { position:fixed; inset:0; z-index:99999; background:rgba(0,0,0,0.55); display:flex; flex-direction:column; align-items:center; justify-content:center; gap:20px; animation:rmoIn 0.2s ease; }
        .dl-anim-box { background:white; border-radius:24px; padding:40px 48px; display:flex; flex-direction:column; align-items:center; gap:20px; box-shadow:0 24px 60px rgba(0,0,0,0.3); min-width:280px; }
        .dl-icon-wrap { width:72px; height:72px; border-radius:50%; background:linear-gradient(135deg,#fff7ed,#ffedd5); display:flex; align-items:center; justify-content:center; }
        .dl-arrow { width:28px; height:28px; border-left:4px solid #ea580c; border-bottom:4px solid #ea580c; border-radius:0 0 0 6px; position:relative; animation:dlBounce 0.8s ease-in-out infinite; }
        .dl-arrow::after { content:''; position:absolute; bottom:-8px; left:50%; transform:translateX(-50%); border-left:8px solid transparent; border-right:8px solid transparent; border-top:10px solid #ea580c; }
        @keyframes dlBounce { 0%,100%{transform:translateY(-6px);opacity:0.5;} 50%{transform:translateY(4px);opacity:1;} }
        .dl-bar-wrap { width:220px; height:8px; background:#e5e7eb; border-radius:8px; overflow:hidden; }
        .dl-bar { height:100%; border-radius:8px; width:0%; background:linear-gradient(90deg,#f97316,#ea580c); transition:width 0.12s linear; }
        .dl-label { font-size:15px; font-weight:700; color:#2d3748; text-align:center; }
        .dl-sub { font-size:13px; color:#94a3b8; text-align:center; margin-top:-8px; }
        .rpt-stat-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:12px; margin-bottom:24px; }
        .rpt-stat-box  { border-radius:14px; padding:14px 16px; }
        .rpt-stat-lbl  { font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.5px; margin-bottom:4px; }
        .rpt-stat-val  { font-size:28px; font-weight:800; }
        .rpt-sec { font-size:15px; font-weight:700; color:#2d3748; margin:20px 0 12px; padding-bottom:8px; border-bottom:2px solid #e2e8f0; }
        .rpt-tbl { width:100%; border-collapse:collapse; font-size:13px; }
        .rpt-tbl th { background:#f8fafc; color:#64748b; font-weight:700; font-size:11px; text-transform:uppercase; letter-spacing:0.4px; padding:10px 14px; text-align:left; border-bottom:2px solid #e2e8f0; }
        .rpt-tbl td { padding:11px 14px; border-bottom:1px solid #f1f5f9; color:#2d3748; font-weight:500; }
        .rpt-tbl tr:last-child td { border-bottom:none; }
        .rpt-tbl tr:hover td { background:#f8fafc; }
        .r-pill { display:inline-block; padding:3px 10px; border-radius:20px; font-size:11px; font-weight:700; }
        .r-pill.ok      { background:#d1fae5; color:#065f46; }
        .r-pill.warn    { background:#fee2e2; color:#991b1b; }
        .r-pill.bound   { background:#dbeafe; color:#1e40af; }
        .r-pill.unbound { background:#fef3c7; color:#92400e; }
        .r-pill.pass    { background:#d1fae5; color:#065f46; }
        .r-pill.fail    { background:#fee2e2; color:#991b1b; }
    `;
    document.head.appendChild(s);
}

// =================================================
// SIDEBAR COLLAPSE
// =================================================
function initSidebarCollapse() {
    const sidebar = document.getElementById('sidebar');
    const main    = document.getElementById('mainWrapper');
    if (!sidebar || !main) return;
    sidebar.addEventListener('mouseleave', () => { sidebar.classList.add('collapsed');    main.classList.add('expanded'); });
    sidebar.addEventListener('mouseenter', () => { sidebar.classList.remove('collapsed'); main.classList.remove('expanded'); });
}

// =================================================
// VIEW SWITCHING
// =================================================
function switchView(view) {
    currentView = view;
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.view === view));
    document.querySelectorAll('.view-panel').forEach(p => p.classList.remove('active'));
    const map = { monitoring: 'monitoringView', overdue: 'overdueView' };
    const el  = document.getElementById(map[view]);
    if (!el) return;
    setTimeout(() => {
        el.classList.add('active');
        if (view === 'overdue') renderNotCompliantCards();
    }, 50);
}

// =================================================
// RENDER EMPLOYEE LIST — CAROUSEL (main view, hides employees with >5 logs)
// =================================================
let _carouselIndex  = 0;
let _carouselTimer  = null;
let _carouselPaused = false;
const CAROUSEL_DELAY = 4000;

function renderEmployeeList() {
    const c       = document.getElementById('employeeList');
    const countEl = document.getElementById('allEmpCount');
    if (!c) return;

    if (_carouselTimer) { clearInterval(_carouselTimer); _carouselTimer = null; }

    const displayList = getMainDisplayEmployees();

    if (EMPLOYEES.length === 0) {
        c.innerHTML = `<div style="text-align:center;padding:40px 20px;color:#94a3b8;">
            <div style="font-size:32px;margin-bottom:8px;">👷</div>
            <div style="font-size:14px;font-weight:600;">No employees registered yet</div>
            <div style="font-size:12px;margin-top:4px;">Add employees in Crew Directory first.</div></div>`;
        if (countEl) countEl.textContent = '0 employees';
        return;
    }

    if (displayList.length === 0) {
        c.innerHTML = `<div style="text-align:center;padding:40px 20px;color:#94a3b8;">
            <div style="font-size:32px;margin-bottom:8px;">✅</div>
            <div style="font-size:14px;font-weight:600;">All employees have 5+ handwash logs</div>
            <div style="font-size:12px;margin-top:4px;">Click "View All" to see everyone.</div></div>`;
        if (countEl) countEl.textContent = `0 of ${EMPLOYEES.length} shown`;
        return;
    }

    if (countEl) countEl.textContent = `${displayList.length} of ${EMPLOYEES.length} employee${EMPLOYEES.length !== 1 ? 's' : ''}`;
    if (_carouselIndex >= displayList.length) _carouselIndex = 0;

    c.removeAttribute('style');

    const counter = document.createElement('div');
    counter.className = 'carousel-counter';
    counter.id = 'carouselCounter';
    counter.textContent = `${_carouselIndex + 1} / ${displayList.length}`;

    const track = document.createElement('div');
    track.className = 'carousel-track';
    track.id = 'carouselTrack';

    displayList.forEach(emp => {
        const slide = document.createElement('div');
        slide.className = 'carousel-slide';
        slide.appendChild(createEmployeeCard(emp));
        track.appendChild(slide);
    });

    const prevBtn = document.createElement('button');
    prevBtn.className = 'carousel-arrow prev';
    prevBtn.innerHTML = '&#8249;';
    prevBtn.title = 'Previous';
    prevBtn.addEventListener('click', () => { carouselGo(-1, displayList.length); _resetCarouselTimer(); });

    const nextBtn = document.createElement('button');
    nextBtn.className = 'carousel-arrow next';
    nextBtn.innerHTML = '&#8250;';
    nextBtn.title = 'Next';
    nextBtn.addEventListener('click', () => { carouselGo(1, displayList.length); _resetCarouselTimer(); });

    const dots = document.createElement('div');
    dots.className = 'carousel-dots';
    dots.id = 'carouselDots';
    displayList.forEach((_, i) => {
        const dot = document.createElement('button');
        dot.className = 'carousel-dot' + (i === _carouselIndex ? ' active' : '');
        dot.addEventListener('click', () => { carouselGoTo(i); _resetCarouselTimer(); });
        dots.appendChild(dot);
    });

    const pausedBadge = document.createElement('div');
    pausedBadge.className = 'carousel-paused-badge';
    pausedBadge.id = 'carouselPausedBadge';
    pausedBadge.textContent = '⏸ Paused';

    c.innerHTML = '';
    c.appendChild(counter);
    c.appendChild(prevBtn);
    c.appendChild(track);
    c.appendChild(nextBtn);
    c.appendChild(dots);
    c.appendChild(pausedBadge);

    _updateCarouselUI();

    c.addEventListener('mouseenter', () => {
        _carouselPaused = true;
        const b = document.getElementById('carouselPausedBadge');
        if (b) b.classList.add('visible');
    });
    c.addEventListener('mouseleave', () => {
        _carouselPaused = false;
        const b = document.getElementById('carouselPausedBadge');
        if (b) b.classList.remove('visible');
    });

    _startCarouselTimer(displayList.length);
}

function _startCarouselTimer(len) {
    if (_carouselTimer) clearInterval(_carouselTimer);
    if (len <= 1) return;
    _carouselTimer = setInterval(() => {
        if (!_carouselPaused) carouselGo(1, len);
    }, CAROUSEL_DELAY);
}

function _resetCarouselTimer() { _startCarouselTimer(getMainDisplayEmployees().length); }

function carouselGo(dir, len) {
    _carouselIndex = (_carouselIndex + dir + len) % len;
    _updateCarouselUI();
}

function carouselGoTo(idx) {
    _carouselIndex = idx;
    _updateCarouselUI();
}

function _updateCarouselUI() {
    const track   = document.getElementById('carouselTrack');
    const dots    = document.getElementById('carouselDots');
    const counter = document.getElementById('carouselCounter');
    if (track)   track.style.transform = `translateX(-${_carouselIndex * 100}%)`;
    if (counter) counter.textContent   = `${_carouselIndex + 1} / ${getMainDisplayEmployees().length}`;
    if (dots) {
        dots.querySelectorAll('.carousel-dot').forEach((d, i) =>
            d.classList.toggle('active', i === _carouselIndex));
    }
}

// =================================================
// CREATE EMPLOYEE CARD — Handwash-focused
// =================================================
function createEmployeeCard(emp) {
    const card       = document.createElement('div');
    const scoreColor = emp.score >= 90 ? '#10b981' : emp.score >= 75 ? '#f59e0b' : '#ef4444';
    const scoreCls   = emp.score >= 90 ? 'green' : emp.score >= 75 ? 'amber' : 'red';
    const statusLabel = emp.isCompliant ? 'Compliant' : 'Not Compliant';
    const statusCls   = emp.isCompliant ? 'ok-pill' : 'critical';
    const countdown   = getCountdownInfo(emp);
    const lastMins    = minsAgo(emp.lastWashTimestamp);

    card.className = 'employee-card' + (!emp.isCompliant ? ' warn' : '');
    card.innerHTML = `
        <div class="ec-top">
            <img src="${emp.avatar}" alt="${emp.name}" class="overdue-avatar"
                onerror="this.style.display='none';this.nextElementSibling.style.display='flex';">
            <div class="emp-avatar ${emp.color}" style="display:none;width:52px;height:52px;font-size:15px;flex-shrink:0;">${emp.initials}</div>
            <div class="overdue-name-group">
                <div class="overdue-emp-name">${emp.name}<span class="overdue-emp-id">#${emp.id}</span></div>
                <div class="overdue-emp-meta">
                    <span class="zone-badge ${emp.zoneCls}">${emp.zone}</span>
                </div>
            </div>
            <span class="overdue-severity-pill ${statusCls}">${statusLabel}</span>
        </div>
        <div class="ec-details-grid">
            <div class="ec-detail-box ec-purple">
                <div class="ec-detail-label">Handwash Logs</div>
                <div class="ec-detail-value">${emp.washCount || 0}x</div>
            </div>
            <div class="ec-detail-box ec-blue">
                <div class="ec-detail-label">Last Wash</div>
                <div class="ec-detail-value">${lastMins !== null ? lastMins + ' min' + (lastMins !== 1 ? 's' : '') + ' ago' : 'Never'}</div>
            </div>
            <div class="ec-detail-box ${emp.lastWashDuration >= 20 ? 'ec-green' : 'ec-red'}">
                <div class="ec-detail-label">Duration</div>
                <div class="ec-detail-value">${emp.lastWashDuration}s <span class="ec-detail-sub">/ 20s</span></div>
            </div>
            <div class="ec-detail-box ${countdown.cls}">
                <div class="ec-detail-label">Next Wash</div>
                <div class="ec-detail-value">${countdown.label}</div>
            </div>
        </div>
        <div class="overdue-score-row">
            <div class="overdue-score-label">
                <span>Compliance Score</span>
                <span class="overdue-score-pct compliance-pct ${scoreCls}">${emp.score}%</span>
            </div>
            <div class="overdue-bar">
                <div class="overdue-bar-fill" style="width:${emp.score}%;background:${scoreColor};"></div>
            </div>
        </div>`;
    card.addEventListener('click', () => openEmployeeDetail(emp));
    return card;
}

// =================================================
// VIEW ALL EMPLOYEES MODAL
// =================================================
function openViewAllModal() {
    const wrapper = document.createElement('div');
    wrapper.className = 'overdue-grid';
    EMPLOYEES.forEach(emp => wrapper.appendChild(createEmployeeCard(emp)));

    openModal('viewall', '', `
        <div class="rpt-mhead">
            <div class="rpt-mhead-left">
                <div class="rpt-mhead-icon" style="background:linear-gradient(135deg,#667eea,#764ba2);">
                    <img src="icons/activeEmployee_icon.png" alt="">
                </div>
                <div>
                    <h2 class="rpt-mtitle">All Employees</h2>
                    <div class="rpt-mmeta">${EMPLOYEES.length} total employee${EMPLOYEES.length !== 1 ? 's' : ''}</div>
                </div>
            </div>
            <div class="rpt-mhead-actions">
                <button class="rpt-close" onclick="closeModal()">✕</button>
            </div>
        </div>
        <div id="viewAllGridHolder"></div>
    `);

    document.getElementById('viewAllGridHolder')?.appendChild(wrapper);
}

// =================================================
// RENDER ACTIVITY LIST — Recent Handwashing (left panel)
// =================================================
function renderActivityList() {
    const c = document.getElementById('activityList');
    if (!c) return;
    if (washLog.length === 0) {
        c.innerHTML = `<div style="text-align:center;padding:16px;color:#94a3b8;font-size:13px;">No wash activity yet.</div>`;
        return;
    }
    c.innerHTML = '';
    washLog.slice(0, 8).forEach(e => {
        const item = document.createElement('div');
        item.className = 'activity-item-compact';
        item.innerHTML = `
            <span class="aic-time">${e.date} · ${e.time}</span>
            <span class="aic-name" style="color:${e.status === 'pass' ? '#065f46' : '#991b1b'};">${e.emp.name}</span>
            <span class="aic-zone">${(e.emp.zone || '').split(' ')[0]}</span>
            <span class="aic-pill ${e.status === 'pass' ? 'pass' : 'fail'}">${e.status === 'pass' ? 'Compliant' : 'Not Compliant'}</span>`;
        c.appendChild(item);
    });
}

// =================================================
// RENDER TOP 5 COMPLIANCE RANKING
// =================================================
function renderTopRanking() {
    const c = document.getElementById('topRankingList');
    if (!c) return;
    if (EMPLOYEES.length === 0) {
        c.innerHTML = `<div style="text-align:center;padding:24px;color:#94a3b8;font-size:13px;">No employees yet.</div>`;
        return;
    }
    const ranked = [...EMPLOYEES].sort((a, b) => b.score - a.score).slice(0, 5);
    const medals = ['🥇', '🥈', '🥉', '4', '5'];
    c.innerHTML = ranked.map((emp, i) => `
        <div class="rank-item">
            <span class="rank-medal">${medals[i]}</span>
            <img src="${emp.avatar}" class="rank-avatar" alt="${emp.name}"
                onerror="this.style.display='none';this.nextElementSibling.style.display='flex';">
            <div class="emp-avatar ${emp.color}" style="display:none;width:38px;height:38px;font-size:13px;">${emp.initials}</div>
            <div class="rank-info">
                <span class="rank-name">${emp.name}</span>
                <span class="rank-zone">${emp.zone}</span>
            </div>
            <span class="rank-score compliance-pct ${emp.score >= 90 ? 'green' : emp.score >= 75 ? 'amber' : 'red'}">${emp.score}%</span>
        </div>
    `).join('');
}

// =================================================
// RENDER COMPLIANCE LOG TABLE
// =================================================
function populateZoneFilter() {
    const sel = document.getElementById('logFilterDept');
    if (!sel) return;
    const zones = [...new Set(EMPLOYEES.map(e => e.zone))];
    zones.forEach(z => {
        const opt = document.createElement('option');
        opt.value = z; opt.textContent = z;
        sel.appendChild(opt);
    });
}

function renderComplianceLog() {
    const tbody   = document.getElementById('complianceLogBody');
    const countEl = document.getElementById('logCount');
    const statusF = document.getElementById('logFilterStatus')?.value || 'all';
    const zoneF   = document.getElementById('logFilterDept')?.value   || 'all';
    if (!tbody) return;

    let filtered = complianceLog;
    if (statusF !== 'all') filtered = filtered.filter(r => r.status === statusF);
    if (zoneF   !== 'all') filtered = filtered.filter(r => r.emp.zone === zoneF);

    if (countEl) countEl.textContent = `${filtered.length} record${filtered.length !== 1 ? 's' : ''}`;

    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="log-empty">No records yet.</td></tr>`;
        return;
    }

    tbody.innerHTML = '';
    filtered.slice(0, 50).forEach(row => {
        const ts     = row.timestamp.toLocaleString('en-US', { month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' });
        const isComp = row.status === 'compliant';
        const tr     = document.createElement('tr');
        tr.innerHTML = `
            <td class="log-ts">${ts}</td>
            <td>
                <div class="log-emp-cell">
                    <img src="${row.emp.avatar}" class="log-emp-avatar" alt="${row.emp.name}"
                        onerror="this.style.display='none';this.nextElementSibling.style.display='flex';">
                    <div class="log-emp-initials ${row.emp.color}" style="display:none;">${row.emp.initials}</div>
                    <div class="log-emp-info">
                        <span class="log-emp-name">${row.emp.name}</span>
                        <span class="log-emp-id">#${row.emp.id}</span>
                    </div>
                </div>
            </td>
            <td><span class="zone-badge ${row.emp.zoneCls}">${row.emp.zone}</span></td>
            <td class="log-duration">
                <span class="log-dur-val ${row.duration >= 20 ? 'dur-ok' : 'dur-fail'}">${row.duration}s</span>
                <span class="log-dur-req">/ 20s</span>
            </td>
            <td><span class="log-status-pill ${isComp ? 'status-compliant' : 'status-not-compliant'}">${isComp ? '✓ Compliant' : '✗ Not Compliant'}</span></td>`;
        tbody.appendChild(tr);
    });
}

// =================================================
// RENDER NOT COMPLIANT CARDS (Overdue tab)
// =================================================
function renderNotCompliantCards() {
    const grid  = document.getElementById('overdueGrid');
    const empty = document.getElementById('overdueEmpty');
    if (!grid || !empty) return;

    const notCompliant = EMPLOYEES.filter(e => !e.isCompliant);
    grid.innerHTML = '';

    if (notCompliant.length === 0) {
        grid.style.display = 'none'; empty.style.display = 'flex';
        updateNotCompliantBadge(0); updateNotCompliantPill(0); return;
    }

    grid.style.display = 'grid'; empty.style.display = 'none';
    notCompliant.forEach(e => grid.appendChild(createNotCompliantCard(e)));
    updateNotCompliantBadge(notCompliant.length);
    updateNotCompliantPill(notCompliant.length);
}

function createNotCompliantCard(emp) {
    const card       = document.createElement('div');
    card.className   = 'overdue-card';
    const reason     = `Removed hands before 20s (${emp.lastWashDuration}s)`;
    const severity   = emp.lastWashDuration < 10 ? 'critical' : 'warning';
    const scoreColor = emp.score >= 90 ? '#10b981' : emp.score >= 75 ? '#f59e0b' : '#ef4444';
    const scoreCls   = emp.score >= 90 ? 'green' : emp.score >= 75 ? 'amber' : 'red';
    const lastMins   = minsAgo(emp.lastWashTimestamp);

    card.innerHTML = `
        <div class="overdue-card-top">
            <img src="${emp.avatar}" alt="${emp.name}" class="overdue-avatar" onerror="this.style.display='none'">
            <div class="overdue-name-group">
                <div class="overdue-emp-name">${emp.name}<span class="overdue-emp-id">#${emp.id}</span></div>
                <div class="overdue-emp-meta">
                    <span class="zone-badge ${emp.zoneCls}">${emp.zone}</span>
                </div>
            </div>
            <span class="overdue-severity-pill ${severity}">${severity === 'critical' ? 'Critical' : 'Warning'}</span>
        </div>
        <div class="nc-reason-box">
            <span class="nc-reason-label">Reason</span>
            <span class="nc-reason-text">${reason}</span>
        </div>
        <div class="overdue-time-row">
            <div class="overdue-time-box">
                <div class="overdue-time-box-label">Duration</div>
                <div class="overdue-time-box-value">${emp.lastWashDuration}s / 20s</div>
            </div>
            <div class="overdue-time-box last">
                <div class="overdue-time-box-label">Last Attempt</div>
                <div class="overdue-time-box-value">${lastMins !== null ? lastMins + ' min' + (lastMins !== 1 ? 's' : '') + ' ago' : 'Never'}</div>
            </div>
        </div>
        <div class="overdue-score-row">
            <div class="overdue-score-label">
                <span>Compliance Score</span>
                <span class="overdue-score-pct compliance-pct ${scoreCls}">${emp.score}%</span>
            </div>
            <div class="overdue-bar">
                <div class="overdue-bar-fill" style="width:${emp.score}%;background:${scoreColor};"></div>
            </div>
        </div>`;
    return card;
}

// =================================================
// OPEN EMPLOYEE DETAIL
// =================================================
function openEmployeeDetail(emp) { showToast(`Viewing: ${emp.name} (${emp.id})`, 'info'); }

// =================================================
// COMPILE HANDWASH DATA (for PDF report)
// =================================================
function compileHandwashData() {
    if (washLog.length === 0) return null;
    const total   = washLog.length;
    const passed  = washLog.filter(e => e.status === 'pass').length;
    const avgDur  = Math.round(washLog.reduce((s, e) => s + e.duration, 0) / total);
    const overdue = EMPLOYEES.filter(e => !e.isCompliant).length;
    const empFreq = {};
    washLog.forEach(entry => {
        const id = entry.emp.id;
        if (!empFreq[id]) empFreq[id] = { name: entry.emp.name, zone: entry.emp.zone, count: 0, passed: 0, totalDur: 0 };
        empFreq[id].count++; empFreq[id].totalDur += entry.duration;
        if (entry.status === 'pass') empFreq[id].passed++;
    });
    return { total, passed, failed: total - passed, passRate: Math.round(passed / total * 100), avgDur, overdue, empFreq };
}

// =================================================
// GENERATE HANDWASH REPORT
// =================================================
function generateHandwashReport() {
    const data = compileHandwashData();
    if (!data) { showToast('No handwash data available.', 'warning'); return; }

    const now     = new Date().toLocaleString('en-US', { month:'short', day:'numeric', year:'numeric', hour:'2-digit', minute:'2-digit' });
    const empRows = Object.values(data.empFreq).map(emp => {
        const rate = Math.round(emp.passed / emp.count * 100);
        const avg  = Math.round(emp.totalDur / emp.count);
        return `<tr>
            <td><strong>${emp.name}</strong></td><td>${emp.zone}</td>
            <td style="text-align:center;">${emp.count}</td>
            <td style="text-align:center;"><span class="r-pill pass">${emp.passed}</span></td>
            <td style="text-align:center;"><span class="r-pill fail">${emp.count - emp.passed}</span></td>
            <td style="text-align:center;">${avg}s</td>
            <td><div style="display:flex;align-items:center;gap:8px;">
                <div style="flex:1;height:6px;background:#e5e7eb;border-radius:6px;min-width:50px;">
                    <div style="width:${rate}%;height:100%;border-radius:6px;background:${rate>=80?'#10b981':rate>=50?'#f59e0b':'#ef4444'};"></div>
                </div>
                <span style="font-weight:800;color:${rate>=80?'#059669':rate>=50?'#d97706':'#dc2626'};">${rate}%</span>
            </div></td>
        </tr>`;
    }).join('');

    const logRows = washLog.slice(0, 20).map(e => `
        <tr>
            <td style="font-family:monospace;font-size:12px;">${e.date} ${e.time}</td>
            <td><strong>${e.emp.name}</strong></td><td>${e.emp.zone}</td>
            <td style="text-align:center;">${e.duration}s</td>
            <td style="text-align:center;">${e.required}s</td>
            <td style="text-align:center;"><span class="r-pill ${e.status==='pass'?'pass':'fail'}">${e.status==='pass'?'Pass':'Fail'}</span></td>
        </tr>`).join('');

    openModal('handwash', now, `
        <div class="rpt-mhead">
            <div class="rpt-mhead-left">
                <div class="rpt-mhead-icon" style="background:linear-gradient(135deg,#34d399,#059669);">
                    <img src="icons/water_icon.png" alt="">
                </div>
                <div>
                    <h2 class="rpt-mtitle">Handwash Data Report</h2>
                    <div class="rpt-mmeta">Generated: ${now} &nbsp;·&nbsp; ${data.total} wash events</div>
                </div>
            </div>
            <div class="rpt-mhead-actions">
                <button class="rpt-dl-btn" id="dlBtnHandwash" onclick="downloadPDF('handwash')">⬇ Download PDF</button>
                <button class="rpt-close" onclick="closeModal()">✕</button>
            </div>
        </div>
        <div class="rpt-stat-grid">
            <div class="rpt-stat-box" style="background:#d1fae5;"><div class="rpt-stat-lbl" style="color:#065f46;">Pass Rate</div><div class="rpt-stat-val" style="color:#064e3b;">${data.passRate}%</div></div>
            <div class="rpt-stat-box" style="background:#dbeafe;"><div class="rpt-stat-lbl" style="color:#1e40af;">Total Washes</div><div class="rpt-stat-val" style="color:#1e3a8a;">${data.total}</div></div>
            <div class="rpt-stat-box" style="background:#ede9fe;"><div class="rpt-stat-lbl" style="color:#4c1d95;">Avg Duration</div><div class="rpt-stat-val" style="color:#3b0764;">${data.avgDur}s</div></div>
            <div class="rpt-stat-box" style="background:#d1fae5;"><div class="rpt-stat-lbl" style="color:#065f46;">Passed</div><div class="rpt-stat-val" style="color:#064e3b;">${data.passed}</div></div>
            <div class="rpt-stat-box" style="background:#fee2e2;"><div class="rpt-stat-lbl" style="color:#991b1b;">Failed</div><div class="rpt-stat-val" style="color:#7f1d1d;">${data.failed}</div></div>
            <div class="rpt-stat-box" style="background:#fef3c7;"><div class="rpt-stat-lbl" style="color:#92400e;">Not Compliant</div><div class="rpt-stat-val" style="color:#78350f;">${data.overdue}</div></div>
        </div>
        <div class="rpt-sec">Per-Employee Summary</div>
        <table class="rpt-tbl">
            <thead><tr><th>Name</th><th>Zone</th><th style="text-align:center;">Total</th><th style="text-align:center;">Passed</th><th style="text-align:center;">Failed</th><th style="text-align:center;">Avg Dur</th><th>Pass Rate</th></tr></thead>
            <tbody>${empRows}</tbody>
        </table>
        <div class="rpt-sec">Wash Log (Latest 20)</div>
        <table class="rpt-tbl">
            <thead><tr><th>Date/Time</th><th>Employee</th><th>Zone</th><th style="text-align:center;">Duration</th><th style="text-align:center;">Required</th><th style="text-align:center;">Result</th></tr></thead>
            <tbody>${logRows}</tbody>
        </table>
    `);
}

// =================================================
// OPEN / CLOSE MODAL (generic — used for reports & View All)
// =================================================
let _currentReportType = null;
function openModal(type, generatedAt, html) {
    _currentReportType = type;
    const overlay = document.createElement('div');
    overlay.className = 'rpt-overlay'; overlay.id = 'rptOverlay';
    overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(); });
    const modal = document.createElement('div');
    modal.className = 'rpt-modal'; modal.id = 'rptModal';
    modal.innerHTML = html;
    overlay.appendChild(modal);
    document.body.appendChild(overlay);
}
function closeModal() {
    const el = document.getElementById('rptOverlay');
    if (el) { el.style.opacity = '0'; el.style.transition = 'opacity 0.2s ease'; setTimeout(() => el.remove(), 200); }
}

// =================================================
// DOWNLOAD PDF
// =================================================
function downloadPDF(type) {
    const btn = document.getElementById('dlBtnHandwash');
    if (btn) btn.disabled = true;
    showDownloadAnimation(type, () => { if (btn) btn.disabled = false; });
}

function showDownloadAnimation(type, onComplete) {
    const anim = document.createElement('div');
    anim.className = 'dl-anim-overlay'; anim.id = 'dlAnimOverlay';
    anim.innerHTML = `
        <div class="dl-anim-box">
            <div class="dl-icon-wrap"><div class="dl-arrow"></div></div>
            <div class="dl-label" id="dlAnimLabel">Preparing Report…</div>
            <div class="dl-bar-wrap"><div class="dl-bar" id="dlAnimBar"></div></div>
            <div class="dl-sub" id="dlAnimSub">Compiling data</div>
        </div>`;
    document.body.appendChild(anim);
    const bar   = document.getElementById('dlAnimBar');
    const label = document.getElementById('dlAnimLabel');
    const sub   = document.getElementById('dlAnimSub');
    const steps = [
        { pct:20, label:'Preparing Report…',  sub:'Compiling data' },
        { pct:45, label:'Building Layout…',    sub:'Setting up PDF structure' },
        { pct:70, label:'Generating Tables…',  sub:'Inserting employee records' },
        { pct:90, label:'Finalizing PDF…',     sub:'Almost done!' },
        { pct:100,label:'Download Ready!',     sub:'Saving file…' }
    ];
    let i = 0;
    function nextStep() {
        if (i >= steps.length) {
            generatePDF(type);
            setTimeout(() => {
                anim.style.opacity = '0'; anim.style.transition = 'opacity 0.3s ease';
                setTimeout(() => { anim.remove(); if (onComplete) onComplete(); }, 300);
            }, 400);
            return;
        }
        const step = steps[i++];
        bar.style.width = step.pct + '%'; label.textContent = step.label; sub.textContent = step.sub;
        setTimeout(nextStep, 420);
    }
    nextStep();
}

function generatePDF(type) {
    if (typeof window.jspdf === 'undefined') { showToast('PDF library not loaded.', 'error'); return; }
    const { jsPDF } = window.jspdf;
    const doc         = new jsPDF({ orientation:'portrait', unit:'mm', format:'a4' });
    const now         = new Date().toLocaleString('en-US', { month:'long', day:'numeric', year:'numeric', hour:'2-digit', minute:'2-digit' });
    const pageW       = doc.internal.pageSize.getWidth();
    const margin      = 14;
    const bannerColor = [52, 211, 153];

    doc.setFillColor(...bannerColor);
    doc.roundedRect(0, 0, pageW, 38, 0, 0, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18); doc.setFont('helvetica', 'bold');
    doc.text('Handwash Data Report', margin, 15);
    doc.setFontSize(9); doc.setFont('helvetica', 'normal');
    doc.text('SmartWear Admin Dashboard  ·  Smart Sink Compliance Tracking', margin, 23);
    doc.text(`Generated: ${now}`, margin, 29);

    let y = 46;
    const d = compileHandwashData();
    if (d) {
        const stats = [
            ['Pass Rate', d.passRate + '%'], ['Total Washes', d.total],
            ['Avg Duration', d.avgDur + 's'], ['Passed', d.passed],
            ['Failed', d.failed], ['Not Compliant', d.overdue]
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
            headStyles: { fillColor: bannerColor, textColor: 255, fontStyle: 'bold', fontSize: 9 },
            bodyStyles: { fontSize: 10, fontStyle: 'bold' },
            alternateRowStyles: { fillColor: [248, 250, 252] },
            margin: { left: margin, right: margin }
        });

        y = doc.lastAutoTable.finalY + 8;
        doc.setFontSize(11); doc.setFont('helvetica', 'bold'); doc.setTextColor(45, 55, 72);
        doc.text('Per-Employee Summary', margin, y);
        doc.autoTable({
            startY: y + 3,
            head: [['Name', 'Zone', 'Total', 'Passed', 'Failed', 'Avg Dur', 'Pass Rate']],
            body: Object.values(d.empFreq).map(emp => [
                emp.name, emp.zone, emp.count, emp.passed, emp.count - emp.passed,
                Math.round(emp.totalDur / emp.count) + 's',
                Math.round(emp.passed / emp.count * 100) + '%'
            ]),
            theme: 'striped',
            headStyles: { fillColor: bannerColor, textColor: 255, fontStyle: 'bold', fontSize: 9 },
            bodyStyles: { fontSize: 9 },
            alternateRowStyles: { fillColor: [248, 250, 252] },
            margin: { left: margin, right: margin }
        });

        y = doc.lastAutoTable.finalY + 8;
        doc.setFontSize(11); doc.setFont('helvetica', 'bold'); doc.setTextColor(45, 55, 72);
        doc.text('Wash Log (Latest 20)', margin, y);
        doc.autoTable({
            startY: y + 3,
            head: [['Date/Time', 'Employee', 'Zone', 'Duration', 'Required', 'Result']],
            body: washLog.slice(0, 20).map(e => [`${e.date} ${e.time}`, e.emp.name, e.emp.zone, e.duration + 's', e.required + 's', e.status === 'pass' ? 'PASS' : 'FAIL']),
            theme: 'striped',
            headStyles: { fillColor: bannerColor, textColor: 255, fontStyle: 'bold', fontSize: 9 },
            bodyStyles: { fontSize: 9 },
            alternateRowStyles: { fillColor: [248, 250, 252] },
            margin: { left: margin, right: margin }
        });
    }

    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8); doc.setFont('helvetica', 'normal'); doc.setTextColor(148, 163, 184);
        doc.text('SmartWear · Smart Sink Compliance Tracking', margin, 290);
        doc.text(`Page ${i} of ${pageCount}`, pageW - margin, 290, { align: 'right' });
        doc.setDrawColor(226, 232, 240); doc.line(margin, 286, pageW - margin, 286);
    }

    doc.save(`SmartWear_Handwash_Report_${new Date().toISOString().slice(0, 10)}.pdf`);
    showToast('PDF downloaded successfully!', 'success');
}

// =================================================
// UPDATE BADGES & STATS
// =================================================
function updateNotCompliantBadge(count) {
    if (count === undefined) count = EMPLOYEES.filter(e => !e.isCompliant).length;
    const b = document.getElementById('tabOverdueBadge');
    if (b) b.textContent = count;
}
function updateNotCompliantPill(count) {
    const p = document.getElementById('overdueCountPill');
    if (p) p.textContent = `${count} Not Compliant`;
}
function updateStats() {
    const active    = EMPLOYEES.length;
    const compliant = EMPLOYEES.filter(e => e.isCompliant).length;
    setEl('stat-active', active);
    setEl('stat-compliant', compliant);
}
function setEl(id, val) { const e = document.getElementById(id); if (e) e.textContent = val; }

// =================================================
// LIVE UPDATES — refresh countdowns/cards + poll for new logs
// =================================================
function startLiveSimulation() {
    // Refresh countdown timers & cards every 15s (no server call, just re-render)
    setInterval(() => {
        if (currentView === 'monitoring') renderEmployeeList();
        if (currentView === 'overdue')    renderNotCompliantCards();
        renderTopRanking();
        updateStats();
    }, 15000);

    // Poll server every 15s for new handwash logs
    setInterval(async () => {
        try {
            const res  = await fetch(`${API}/api/handwash`);
            const logs = await res.json();
            if (logs.length === 0) return;

            const latestServer = new Date(logs[0].timestamp);
            const latestLocal  = washLog.length > 0 ? washLog[0].timestamp : new Date(0);
            if (latestServer <= latestLocal) return;

            await loadData();
            renderActivityList();
            renderEmployeeList();
            renderComplianceLog();
            renderTopRanking();
            updateNotCompliantBadge();
            updateStats();

            const latest  = logs[0];
            const dur     = Math.round(latest.duration / 1000);
            const isComp  = dur >= 20;
            showToast(
                `${latest.name} — ${isComp ? '✓ Compliant' : '✗ Not Compliant'} (${dur}s)`,
                isComp ? 'success' : 'warning'
            );
        } catch (err) {
            console.error('Polling error:', err);
        }
    }, 15000);

    // Refresh employee list from database every 2 minutes (catches new/edited employees)
    setInterval(async () => {
        await loadData();
        renderEmployeeList();
        renderActivityList();
        renderComplianceLog();
        renderTopRanking();
        populateZoneFilter();
        updateStats();
    }, 120000);
}

// =================================================
// TOAST
// =================================================
function showToast(message, type = 'success') {
    const colors = {
        success: { bg: 'linear-gradient(135deg,#d1fae5,#a7f3d0)', text: '#065f46' },
        warning: { bg: 'linear-gradient(135deg,#fef3c7,#fde68a)', text: '#92400e' },
        error:   { bg: 'linear-gradient(135deg,#fee2e2,#fecaca)', text: '#991b1b' },
        info:    { bg: 'linear-gradient(135deg,#dbeafe,#bfdbfe)', text: '#1e40af' }
    };
    const c = colors[type] || colors.success;
    const t = document.createElement('div');
    t.style.cssText = `position:fixed;bottom:30px;right:30px;z-index:99999;
        background:${c.bg};color:${c.text};padding:14px 22px;border-radius:12px;
        font-size:14px;font-weight:600;font-family:'Segoe UI',sans-serif;
        box-shadow:0 8px 24px rgba(0,0,0,0.15);transform:translateY(20px);opacity:0;
        transition:all 0.3s ease;max-width:380px;line-height:1.5;`;
    t.textContent = message;
    document.body.appendChild(t);
    requestAnimationFrame(() => { t.style.transform = 'translateY(0)'; t.style.opacity = '1'; });
    setTimeout(() => {
        t.style.transform = 'translateY(20px)'; t.style.opacity = '0';
        setTimeout(() => t.remove(), 300);
    }, 3500);
}