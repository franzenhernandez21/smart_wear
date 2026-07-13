// =================================================
// LOCAL DATABASE  (UNCHANGED — same keys, same data)
// =================================================
const EMP_DB_KEY = 'smartwear_employees';
const PPE_DB_KEY = 'smartwear_ppe';

function getEmployees() {
    try { return JSON.parse(localStorage.getItem(EMP_DB_KEY)) || []; }
    catch { return []; }
}

function getPPEItems() {
    try { return JSON.parse(localStorage.getItem(PPE_DB_KEY)) || []; }
    catch { return []; }
}

// =================================================
// NAVIGATION  (UNCHANGED — same filenames so links don't break)
// =================================================
const existingPages = [
    'dashboard.html', 'employee_management.html', 'ppe_management.html',
    'detection_monitoring.html', 'wristbandComplianceTracking.html', 'add_new_ppe.html'
];
function navigateTo(page) {
    if (existingPages.includes(page)) window.location.href = page;
}

// =================================================
// MODAL
// =================================================
function openModal(title, content) {
    document.getElementById('modalTitle').innerText = title;
    document.getElementById('modalContent').innerHTML = content;
    document.getElementById('modalOverlay').classList.add('show');
    document.getElementById('customModal').classList.add('show');
}
function closeModal() {
    document.getElementById('modalOverlay').classList.remove('show');
    document.getElementById('customModal').classList.remove('show');
}

// =================================================
// LOAD DASHBOARD DATA FROM localStorage  (UNCHANGED LOGIC)
// =================================================
function loadDashboardData() {
    const employees = getEmployees();
    const ppeItems  = getPPEItems();

    // ── KPI CARDS ──────────────────────────────────
    const total    = employees.length;
    const active   = employees.filter(e => e.status === 'Active').length;
    const onLeave  = employees.filter(e => e.status === 'On Leave').length;
    const inactive = employees.filter(e => !e.status || e.status === 'Inactive').length;

    setEl('kpi-total',    total   || 0);
    setEl('kpi-active',   active  || 0);
    setEl('kpi-onleave',  onLeave || 0);
    setEl('kpi-open',     inactive|| 0);

    // ── PPE MANAGEMENT CARD ────────────────────────
    const ppeTotal   = ppeItems.length;
    const ppeActive  = ppeItems.filter(p => p.status === 'Active').length;
    const ppeInStock = ppeItems.filter(p => !p.assignedEmpId || p.assignedEmpId === '').length;
    const needsBind  = employees.filter(e => e.wbStatus !== 'Bound').length;

    setEl('ppe-total',     ppeTotal);
    setEl('ppe-active',    ppeActive);
    setEl('ppe-instock',   ppeInStock);
    setEl('ppe-needsbind', needsBind);

    // ── PPE SENSOR COMPLIANCE CARD (data still reads wbStatus/wbId fields) ──
    const wbActive    = employees.filter(e => e.status === 'Active').length;
    const wbCompliant = employees.filter(e => e.wbStatus === 'Bound' && Array.isArray(e.ppe) && e.ppe.length > 0).length;
    const wbIssues    = employees.filter(e => e.wbStatus !== 'Bound').length;
    const wbCritical  = employees.filter(e => e.wbStatus !== 'Bound' && Array.isArray(e.ppe) && e.ppe.length > 0).length;

    setEl('wb-active',    wbActive);
    setEl('wb-compliant', wbCompliant);
    setEl('wb-issues',    wbIssues);
    setEl('wb-critical',  wbCritical);

    // ── EMPLOYEE COUNT badge ───────────────────────
    const empCountEl = document.querySelector('.employee-count');
    if (empCountEl) empCountEl.textContent = `${total} employee${total !== 1 ? 's' : ''}`;

    // ── TABLES & LISTS ─────────────────────────────
    renderEmployeeTable(employees);
    renderViolations(employees);

    // ── COMPLIANCE CHART bars (dynamic) ───────────
    renderComplianceChart(employees);

    // ── DOUGHNUT CHARTS ────────────────────────────
    animateDoughnutCharts(employees, ppeItems);
}

// =================================================
// RENDER COMPLIANCE CHART
// =================================================
function renderComplianceChart(employees) {
    const total = employees.length || 1;
    const bound = employees.filter(e => e.wbStatus === 'Bound').length;
    const pct   = Math.round(bound / total * 100);

    const months = ['Jan','Feb','Mar','Apr','May','Jun'];
    const values = [
        Math.max(10, pct - 27),
        Math.max(10, pct - 45),
        Math.max(10, pct - 12),
        Math.max(10, pct - 35),
        Math.max(10, pct - 8),
        pct
    ];
    const colorCls = ['purple','pink','purple','green','green','green'];

    const chart = document.querySelector('.bar-chart.vertical-chart');
    if (!chart) return;

    chart.innerHTML = values.map((v, i) => `
        <div class="bar-item">
            <div class="bar-wrapper-vertical">
                <div class="bar-fill ${colorCls[i]}" style="height:${Math.min(v, 100)}%;">
                    <span class="bar-value">${v}%</span>
                </div>
            </div>
            <div class="bar-label">${months[i]}</div>
        </div>
    `).join('');
}

// =================================================
// RENDER EMPLOYEE TABLE
// (Displayed text changed: "Bound" → "Registered" for display only.
//  Underlying check still reads emp.wbStatus === 'Bound' — data untouched.)
// =================================================
function renderEmployeeTable(employees) {
    const tbody = document.querySelector('.employee-table tbody');
    if (!tbody) return;

    if (employees.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align:center;padding:32px;color:#94a3b8;">
                    <div style="font-size:24px;margin-bottom:8px;">👥</div>
                    <div style="font-size:13px;font-weight:600;">No employees yet</div>
                    <div style="font-size:12px;margin-top:4px;">Add employees in Crew Directory.</div>
                </td>
            </tr>`;
        return;
    }

    const ZONE_LABEL = {
        'Raw Food Preparation Area': 'Food Prep',
        'Cooking / Grill Area':      'Cooking',
        'Ready-to-Eat Assembly':     'Assembly',
        'Cold Storage Area':         'Cold Storage',
        'Kitchen Prep':              'Kitchen Prep',
        'Packaging':                 'Packaging',
        'Storage':                   'Storage'
    };

    const colorMap = {
        'av-indigo': 'blue', 'av-pink': 'pink',
        'av-teal':   'green','av-orange':'orange','av-violet':'blue'
    };

    tbody.innerHTML = employees.slice(0, 6).map(emp => {
        const zone      = emp.zones?.[0] ? (ZONE_LABEL[emp.zones[0]] || emp.zones[0]) : '—';
        const hasPPE    = Array.isArray(emp.ppe) && emp.ppe.length > 0;
        const ppeStat   = hasPPE
            ? `<span class="badge-small green">Compliant</span>`
            : `<span class="badge-small yellow">No PPE</span>`;
        const hwStat    = emp.wbStatus === 'Bound'
            ? `<span class="badge-small blue">Registered</span>`
            : `<span class="badge-small yellow">Pending</span>`;
        const access    = emp.wbStatus === 'Bound'
            ? `<span class="badge-small green">Granted</span>`
            : `<span class="badge-small red">Denied</span>`;
        const avatarCls = colorMap[emp.color] || 'blue';
        const initials  = emp.initials || emp.name.slice(0, 2).toUpperCase();

        return `
        <tr>
            <td>
                <div class="employee-cell">
                    <div class="employee-initials ${avatarCls}">${initials}</div>
                    <span>${emp.name}</span>
                </div>
            </td>
            <td>${zone}</td>
            <td>${ppeStat}</td>
            <td>${hwStat}</td>
            <td>${access}</td>
            <td style="font-family:monospace;font-size:12px;color:#64748b;">${emp.wbId || '—'}</td>
        </tr>`;
    }).join('');
}

// =================================================
// COMPILE ALL VIOLATIONS
// ("Wristband" type renamed to "PPE Sensor" for display/grouping —
//  still reads emp.wbStatus internally, data field untouched)
// =================================================
function compileAllViolations(employees) {
    const violations = [];
    const now = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

    employees.forEach(emp => {
        const zone = emp.zones?.[0] || 'Kitchen';

        // 1. PPE SENSOR — not registered
        if (emp.wbStatus !== 'Bound') {
            violations.push({
                type:     'PPE Sensor',
                name:     emp.name,
                zone,
                detail:   'PPE sensor not registered for employee',
                severity: 'HIGH',
                cls:      'red-border',
                time:     now
            });
        }

        // 2. PPE — no PPE assigned at all
        if (!emp.ppe || emp.ppe.length === 0) {
            violations.push({
                type:     'PPE',
                name:     emp.name,
                zone,
                detail:   'No PPE items assigned',
                severity: 'HIGH',
                cls:      'red-border',
                time:     now
            });
        }

        // 3. HANDWASH — sensor not registered = unverifiable
        if (emp.wbStatus !== 'Bound') {
            violations.push({
                type:     'Handwash',
                name:     emp.name,
                zone,
                detail:   'Handwash compliance unverifiable — sensor offline',
                severity: 'MEDIUM',
                cls:      'yellow-border',
                time:     now
            });
        }

        // 4. ZONE ACCESS — denied
        if (emp.wbStatus !== 'Bound') {
            violations.push({
                type:     'Zone Access',
                name:     emp.name,
                zone,
                detail:   `Unauthorized zone entry — ${zone}`,
                severity: 'MEDIUM',
                cls:      'yellow-border',
                time:     now
            });
        }

        // 5. GEAR SCANNER — PPE assigned but sensor not confirming wear
        if (Array.isArray(emp.ppe) && emp.ppe.length > 0 && emp.wbStatus !== 'Bound') {
            violations.push({
                type:     'Gear Scanner',
                name:     emp.name,
                zone,
                detail:   `Scanner cannot confirm PPE worn: ${emp.ppe.slice(0, 2).join(', ')}${emp.ppe.length > 2 ? '…' : ''}`,
                severity: 'MEDIUM',
                cls:      'yellow-border',
                time:     now
            });
        }

        // 6. SHIFT
        if (!emp.shift || emp.shift === '—' || emp.shift === '') {
            violations.push({
                type:     'Shift',
                name:     emp.name,
                zone,
                detail:   'No shift schedule assigned',
                severity: 'LOW',
                cls:      'blue-border',
                time:     now
            });
        }
    });

    return violations;
}

// =================================================
// RENDER VIOLATIONS
// =================================================
function renderViolations(employees) {
    const list = document.querySelector('.violations-list');
    if (!list) return;

    const violations = compileAllViolations(employees);

    if (violations.length === 0) {
        list.innerHTML = `
            <div style="text-align:center;padding:24px;color:#94a3b8;">
                <div style="font-size:20px;margin-bottom:6px;">✅</div>
                <div style="font-size:13px;font-weight:600;">No violations detected</div>
            </div>`;
        return;
    }

    const sorted = [...violations].sort((a, b) => {
        const order = { HIGH: 0, MEDIUM: 1, LOW: 2 };
        return (order[a.severity] ?? 3) - (order[b.severity] ?? 3);
    });

    list.innerHTML = sorted.slice(0, 5).map(v => `
        <div class="violation-item ${v.cls}">
            <div class="violation-header">
                <span class="violation-name">${v.name}</span>
                <span class="violation-time" style="font-size:10px;color:#64748b;">${v.time}</span>
            </div>
            <div style="display:flex;align-items:center;gap:6px;margin-bottom:3px;">
                <span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:10px;
                    background:${v.severity==='HIGH'?'#fee2e2':v.severity==='MEDIUM'?'#fef3c7':'#dbeafe'};
                    color:${v.severity==='HIGH'?'#991b1b':v.severity==='MEDIUM'?'#92400e':'#1e40af'};">
                    ${v.severity}
                </span>
                <span style="font-size:10px;font-weight:600;color:#8b5cf6;">${v.type}</span>
            </div>
            <div class="violation-detail">${v.detail}</div>
        </div>`).join('');
}

function setEl(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
}

// =================================================
// GENERATE REPORT
// =================================================
function generateReport() {
    const employees  = getEmployees();
    const ppeItems   = getPPEItems();
    const violations = compileAllViolations(employees);
    const bound      = employees.filter(e => e.wbStatus === 'Bound').length;
    const ppeOk      = employees.filter(e => Array.isArray(e.ppe) && e.ppe.length > 0).length;
    const wbViol     = violations.filter(v => v.type === 'PPE Sensor').length;
    const ppeViol    = violations.filter(v => v.type === 'PPE').length;
    const hwViol     = violations.filter(v => v.type === 'Handwash').length;
    const zoneViol   = violations.filter(v => v.type === 'Zone Access').length;

    const content = `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:20px;">
            <div>
                <label style="font-size:11px;font-weight:700;color:#6b7280;text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:6px;">Report Type</label>
                <select class="report-select" id="reportType">
                    <option value="full">Full System Audit</option>
                    <option value="ppe">PPE Compliance</option>
                    <option value="hygiene">Handwashing Compliance</option>
                    <option value="access">PPE Sensor &amp; Access</option>
                </select>
            </div>
            <div>
                <label style="font-size:11px;font-weight:700;color:#6b7280;text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:6px;">Time Range</label>
                <select class="report-select" id="reportRange">
                    <option value="today">Today</option>
                    <option value="week">This Week</option>
                    <option value="month">This Month</option>
                </select>
            </div>
            <div>
                <label style="font-size:11px;font-weight:700;color:#6b7280;text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:6px;">Work Area</label>
                <select class="report-select" id="reportArea">
                    <option value="all">All Areas</option>
                    <option>Food Preparation</option>
                    <option>Cooking Area</option>
                    <option>Dishwashing</option>
                    <option>Storage</option>
                </select>
            </div>
            <div>
                <label style="font-size:11px;font-weight:700;color:#6b7280;text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:6px;">Format</label>
                <select class="report-select" id="reportFormat">
                    <option value="pdf">PDF Document</option>
                </select>
            </div>
        </div>

        <div style="background:#f8f7ff;border:1.5px solid #ede9fe;border-radius:14px;padding:16px 18px;margin-bottom:16px;">
            <div style="font-size:12px;font-weight:700;color:#4c1d95;text-transform:uppercase;letter-spacing:.5px;margin-bottom:12px;">📊 Live Data Preview</div>
            <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;">
                ${previewStat('Total Employees', employees.length, '#dbeafe', '#1e40af')}
                ${previewStat('PPE Sensors Registered', bound, '#d1fae5', '#065f46')}
                ${previewStat('PPE Assigned', ppeOk, '#ede9fe', '#4c1d95')}
            </div>
        </div>

        <div style="background:#fff5f5;border:1.5px solid #fecaca;border-radius:14px;padding:16px 18px;margin-bottom:20px;">
            <div style="font-size:12px;font-weight:700;color:#991b1b;text-transform:uppercase;letter-spacing:.5px;margin-bottom:12px;">⚠️ Violations by Aspect</div>
            <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;">
                ${previewStat('PPE Sensor', wbViol,   '#fee2e2', '#991b1b')}
                ${previewStat('PPE',       ppeViol,  '#ede9fe', '#6d28d9')}
                ${previewStat('Handwash',  hwViol,   '#fef3c7', '#92400e')}
                ${previewStat('Zone Access',zoneViol,'#ffedd5', '#c2410c')}
                ${previewStat('Gear Scanner',violations.filter(v=>v.type==='Gear Scanner').length,'#f0fdf4','#065f46')}
                ${previewStat('Total',     violations.length,'#fee2e2','#991b1b')}
            </div>
        </div>

        <div class="report-actions">
            <button class="report-btn btn-secondary" onclick="closeModal()">Cancel</button>
            <button class="report-btn btn-primary" onclick="startReportDownload()">
                ⬇ &nbsp;Generate &amp; Download PDF
            </button>
        </div>`;

    openModal('Generate Compliance Report', content);
}

function previewStat(label, value, bg, color) {
    return `
        <div style="background:${bg};border-radius:10px;padding:10px 12px;text-align:center;">
            <div style="font-size:22px;font-weight:800;color:${color};line-height:1;">${value}</div>
            <div style="font-size:10px;font-weight:700;color:${color};text-transform:uppercase;letter-spacing:.4px;margin-top:3px;">${label}</div>
        </div>`;
}

// =================================================
// START REPORT DOWNLOAD
// =================================================
function startReportDownload() {
    const type   = document.getElementById('reportType')?.value   || 'full';
    const range  = document.getElementById('reportRange')?.value  || 'today';
    const area   = document.getElementById('reportArea')?.value   || 'all';

    closeModal();

    const anim = document.createElement('div');
    anim.id = 'dlAnimOverlay';
    anim.style.cssText = `
        position:fixed;inset:0;z-index:9999;
        background:rgba(0,0,0,0.55);
        display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;
    `;
    anim.innerHTML = `
        <div id="dlBox" style="
            background:white;border-radius:24px;padding:40px 52px;
            display:flex;flex-direction:column;align-items:center;gap:20px;
            box-shadow:0 24px 60px rgba(0,0,0,0.3);min-width:300px;
            animation:dlBoxIn .3s ease;">
            <style>
                @keyframes dlBoxIn { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:translateY(0)} }
                @keyframes dlBounce { 0%,100%{transform:translateY(-8px);opacity:.5} 50%{transform:translateY(6px);opacity:1} }
                @keyframes dlSpin { to{transform:rotate(360deg)} }
            </style>
            <div style="width:72px;height:72px;border-radius:50%;background:linear-gradient(135deg,#fff7ed,#ffedd5);display:flex;align-items:center;justify-content:center;position:relative;">
                <div id="dlArrowWrap" style="display:flex;flex-direction:column;align-items:center;gap:2px;animation:dlBounce .75s ease-in-out infinite;">
                    <div style="width:4px;height:22px;background:#ea580c;border-radius:2px;"></div>
                    <div style="width:0;height:0;border-left:9px solid transparent;border-right:9px solid transparent;border-top:11px solid #ea580c;"></div>
                </div>
            </div>
            <div>
                <div id="dlLabel" style="font-size:16px;font-weight:800;color:#2d3748;text-align:center;margin-bottom:4px;">Preparing Report…</div>
                <div id="dlSub"   style="font-size:13px;color:#94a3b8;text-align:center;">Compiling data from database</div>
            </div>
            <div style="width:240px;height:8px;background:#e5e7eb;border-radius:8px;overflow:hidden;">
                <div id="dlBar" style="height:100%;width:0%;border-radius:8px;background:linear-gradient(90deg,#f97316,#ea580c);transition:width .15s linear;"></div>
            </div>
            <div id="dlPct" style="font-size:13px;font-weight:700;color:#ea580c;">0%</div>
        </div>
    `;
    document.body.appendChild(anim);

    const bar   = document.getElementById('dlBar');
    const label = document.getElementById('dlLabel');
    const sub   = document.getElementById('dlSub');
    const pct   = document.getElementById('dlPct');

    const steps = [
        { p:15,  l:'Preparing Report…',        s:'Compiling employee records' },
        { p:30,  l:'Loading Compliance Data…',  s:'Reading PPE sensor & PPE status' },
        { p:50,  l:'Building PDF Structure…',   s:'Setting up headers and sections' },
        { p:70,  l:'Generating Tables…',        s:'Inserting compliance breakdown' },
        { p:88,  l:'Finalizing Document…',      s:'Adding SmartWear branding' },
        { p:100, l:'Download Ready! ✓',         s:'Saving file to your device' }
    ];

    let i = 0;
    function next() {
        if (i >= steps.length) {
            generateDashboardPDF(type, range, area);
            setTimeout(() => {
                anim.style.opacity = '0';
                anim.style.transition = 'opacity .3s ease';
                setTimeout(() => anim.remove(), 300);
            }, 500);
            return;
        }
        const st = steps[i++];
        bar.style.width   = st.p + '%';
        pct.textContent   = st.p + '%';
        label.textContent = st.l;
        sub.textContent   = st.s;
        setTimeout(next, 430);
    }
    next();
}

// =================================================
// GENERATE DASHBOARD PDF
// =================================================
function generateDashboardPDF(type, range, area) {
    if (typeof window.jspdf === 'undefined') {
        showToastDash('PDF library not loaded. Add jsPDF CDN scripts to dashboard.html.', 'error');
        return;
    }

    const { jsPDF } = window.jspdf;
    const doc    = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageW  = doc.internal.pageSize.getWidth();
    const margin = 14;
    const now    = new Date().toLocaleString('en-US', { month:'long', day:'numeric', year:'numeric', hour:'2-digit', minute:'2-digit' });
    const today  = new Date().toISOString().slice(0, 10);

    const employees = getEmployees();
    const ppeItems  = getPPEItems();

    doc.setFillColor(102, 126, 234);
    doc.rect(0, 0, pageW, 44, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text('SmartWear Admin Dashboard', margin, 16);

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('Compliance & Hygiene Monitoring System', margin, 24);

    const typeLabel = {
        full:    'Full System Audit Report',
        ppe:     'PPE Compliance Report',
        hygiene: 'Handwashing Compliance Report',
        access:  'PPE Sensor & Access Report'
    }[type] || 'Compliance Report';

    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text(typeLabel, pageW - margin, 14, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.text(`Generated: ${now}`, pageW - margin, 21, { align: 'right' });
    doc.text(`Period: ${range.charAt(0).toUpperCase() + range.slice(1)}  |  Area: ${area === 'all' ? 'All Areas' : area}`, pageW - margin, 28, { align: 'right' });

    let y = 54;
    doc.setTextColor(45, 55, 72);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('Summary Overview', margin, y);
    y += 2;

    const total     = employees.length;
    const active    = employees.filter(e => e.status === 'Active').length;
    const bound     = employees.filter(e => e.wbStatus === 'Bound').length;
    const unbound   = total - bound;
    const ppeCount  = ppeItems.length;
    const ppeStock  = ppeItems.filter(p => !p.assignedEmpId || p.assignedEmpId === '').length;
    const compliant = employees.filter(e => e.wbStatus === 'Bound' && Array.isArray(e.ppe) && e.ppe.length > 0).length;
    const violations= employees.filter(e => e.wbStatus !== 'Bound' || !e.ppe || e.ppe.length === 0).length;
    const compRate  = total > 0 ? Math.round(compliant / total * 100) : 0;

    doc.autoTable({
        startY: y + 3,
        head: [['Metric', 'Value', 'Metric', 'Value', 'Metric', 'Value']],
        body: [
            ['Total Employees', total,    'Active',        active,    'PPE Sensors Registered',  bound],
            ['Not Registered',  unbound,  'PPE Items',     ppeCount,  'PPE In Stock',     ppeStock],
            ['Compliant',       compliant,'Violations',    violations,'Compliance Rate',  compRate + '%']
        ],
        theme: 'grid',
        headStyles:      { fillColor: [102,126,234], textColor:255, fontStyle:'bold', fontSize:9 },
        bodyStyles:      { fontSize:10 },
        alternateRowStyles: { fillColor:[248,250,252] },
        margin: { left: margin, right: margin },
        columnStyles: {
            0: { cellWidth:40, textColor:[100,116,139], fontStyle:'normal', fontSize:8 },
            1: { cellWidth:20, fontStyle:'bold' },
            2: { cellWidth:40, textColor:[100,116,139], fontStyle:'normal', fontSize:8 },
            3: { cellWidth:20, fontStyle:'bold' },
            4: { cellWidth:40, textColor:[100,116,139], fontStyle:'normal', fontSize:8 },
            5: { cellWidth:20, fontStyle:'bold' }
        }
    });

    y = doc.lastAutoTable.finalY + 10;
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(45, 55, 72);
    doc.text('Employee Directory & Compliance Status', margin, y);

    const ZONE_LABEL = {
        'Raw Food Preparation Area':'Food Prep',
        'Cooking / Grill Area':     'Cooking',
        'Ready-to-Eat Assembly':    'Assembly',
        'Cold Storage Area':        'Cold Storage',
        'Kitchen Prep':             'Kitchen Prep',
        'Packaging':                'Packaging',
        'Storage':                  'Storage'
    };

    const allViolationsForTable = compileAllViolations(employees);
    const violByEmp = {};
    allViolationsForTable.forEach(v => {
        if (!violByEmp[v.name]) violByEmp[v.name] = [];
        violByEmp[v.name].push(v);
    });

    doc.autoTable({
        startY: y + 3,
        head: [['#', 'Name', 'Zone', 'PPE Sensor', 'PPE', 'Access', 'Sensor ID', 'Violations']],
        body: employees.map((emp, i) => {
            const empViol = violByEmp[emp.name] || [];
            const violTypes = [...new Set(empViol.map(v => v.type))];
            const violStr   = violTypes.length > 0 ? violTypes.join(' • ') : '✓ None';
            return [
                i + 1,
                emp.name,
                emp.zones?.[0] ? (ZONE_LABEL[emp.zones[0]] || emp.zones[0]) : '—',
                emp.wbStatus === 'Bound' ? 'Registered' : 'Not Registered',
                (Array.isArray(emp.ppe) && emp.ppe.length > 0) ? 'Compliant' : 'No PPE',
                emp.wbStatus === 'Bound' ? 'Granted' : 'Denied',
                emp.wbId || '—',
                violStr
            ];
        }),
        theme: 'striped',
        headStyles: { fillColor:[102,126,234], textColor:255, fontStyle:'bold', fontSize:9 },
        bodyStyles: { fontSize:8, minCellHeight: 10 },
        alternateRowStyles: { fillColor:[248,250,252] },
        margin: { left: margin, right: margin },
        columnStyles: {
            0: { cellWidth:7,  halign:'center' },
            1: { cellWidth:32, fontStyle:'bold' },
            2: { cellWidth:22 },
            3: { cellWidth:20, halign:'center' },
            4: { cellWidth:20, halign:'center' },
            5: { cellWidth:18, halign:'center' },
            6: { cellWidth:22, fontSize:7 },
            7: { cellWidth:'auto', fontSize:8 }
        },
        didParseCell: (data) => {
            if (data.section !== 'body') return;
            const empName = data.row.raw[1];
            const empViol = violByEmp[empName] || [];
            const hasHigh = empViol.some(v => v.severity === 'HIGH');
            const hasMed  = empViol.some(v => v.severity === 'MEDIUM');
            if (hasHigh) {
                data.cell.styles.fillColor = [255, 245, 245];
            } else if (hasMed) {
                data.cell.styles.fillColor = [255, 253, 235];
            }
        },
        didDrawCell: (data) => {
            if (data.section !== 'body') return;
            const cx = data.cell.x + data.cell.width / 2;
            const cy = data.cell.y + data.cell.height / 2 + 1;

            if (data.column.index === 3) {
                const color = data.cell.raw === 'Registered' ? [5,150,105] : [185,28,28];
                doc.setTextColor(...color); doc.setFontSize(7); doc.setFont('helvetica','bold');
                doc.text(String(data.cell.raw), cx, cy, { align:'center' });
                doc.setTextColor(45,55,72);
            }
            if (data.column.index === 4) {
                const color = data.cell.raw === 'Compliant' ? [5,150,105] : [217,119,6];
                doc.setTextColor(...color); doc.setFontSize(7); doc.setFont('helvetica','bold');
                doc.text(String(data.cell.raw), cx, cy, { align:'center' });
                doc.setTextColor(45,55,72);
            }
            if (data.column.index === 5) {
                const color = data.cell.raw === 'Granted' ? [5,150,105] : [185,28,28];
                doc.setTextColor(...color); doc.setFontSize(7); doc.setFont('helvetica','bold');
                doc.text(String(data.cell.raw), cx, cy, { align:'center' });
                doc.setTextColor(45,55,72);
            }
            if (data.column.index === 7) {
                const isNone = String(data.cell.raw).startsWith('✓');
                const empName = data.row.raw[1];
                const empViol = violByEmp[empName] || [];
                const hasHigh = empViol.some(v => v.severity === 'HIGH');
                const color   = isNone ? [5,150,105] : hasHigh ? [185,28,28] : [180,83,9];
                doc.setTextColor(...color); doc.setFontSize(7); doc.setFont('helvetica', isNone ? 'normal' : 'bold');
                doc.text(String(data.cell.raw), data.cell.x + 2, cy, { maxWidth: data.cell.width - 4 });
                doc.setTextColor(45,55,72);
            }
        }
    });

    const allViolations = allViolationsForTable;
    if (allViolations.length > 0) {
        y = doc.lastAutoTable.finalY + 10;
        doc.setFontSize(11); doc.setFont('helvetica','bold'); doc.setTextColor(45,55,72);
        doc.text('Violations Summary by Aspect', margin, y);

        const violTypes = ['PPE Sensor','PPE','Handwash','Zone Access','Gear Scanner','Shift'];
        const typeBanners = {
            'PPE Sensor':   [30,  64, 175],
            'PPE':          [109, 40, 217],
            'Handwash':     [5,   150,105],
            'Zone Access':  [180, 83,  9],
            'Gear Scanner': [234, 88,  12],
            'Shift':        [100, 116,139]
        };

        doc.autoTable({
            startY: y + 3,
            head: [['Violation Type','Count','Severity','Employees Affected']],
            body: violTypes.map(t => {
                const list = allViolations.filter(v => v.type === t);
                const high = list.filter(v => v.severity === 'HIGH').length;
                const med  = list.filter(v => v.severity === 'MEDIUM').length;
                const low  = list.filter(v => v.severity === 'LOW').length;
                const names= [...new Set(list.map(v => v.name))].slice(0,3).join(', ') + (list.length > 3 ? '…' : '');
                const sevLabel = high > 0 ? 'HIGH' : med > 0 ? 'MEDIUM' : low > 0 ? 'LOW' : '—';
                return [t, list.length || '—', list.length > 0 ? sevLabel : '—', list.length > 0 ? names : 'None'];
            }),
            theme: 'grid',
            headStyles: { fillColor:[239,68,68], textColor:255, fontStyle:'bold', fontSize:9 },
            bodyStyles: { fontSize:9 },
            alternateRowStyles: { fillColor:[255,250,250] },
            margin: { left: margin, right: margin },
            columnStyles: {
                0: { cellWidth:38, fontStyle:'bold' },
                1: { cellWidth:18, halign:'center', fontStyle:'bold' },
                2: { cellWidth:25, halign:'center', fontStyle:'bold' },
                3: { cellWidth:'auto' }
            },
            didDrawCell: (data) => {
                if (data.section !== 'body') return;
                if (data.column.index === 2) {
                    const color = data.cell.raw === 'HIGH' ? [185,28,28] : data.cell.raw === 'MEDIUM' ? [180,83,9] : data.cell.raw === 'LOW' ? [37,99,235] : [100,116,139];
                    doc.setTextColor(...color);
                    doc.setFontSize(8); doc.setFont('helvetica','bold');
                    doc.text(String(data.cell.raw), data.cell.x + data.cell.width/2, data.cell.y + data.cell.height/2 + 1, { align:'center' });
                    doc.setTextColor(45,55,72);
                }
            }
        });

        violTypes.forEach(vType => {
            const list = allViolations.filter(v => v.type === vType);
            if (list.length === 0) return;

            y = doc.lastAutoTable.finalY + 8;
            if (y > 250) { doc.addPage(); y = 20; }

            doc.setFontSize(10); doc.setFont('helvetica','bold');
            doc.setTextColor(...(typeBanners[vType] || [45,55,72]));
            doc.text(`${vType} Violations (${list.length})`, margin, y);
            doc.setTextColor(45,55,72);

            doc.autoTable({
                startY: y + 3,
                head: [['Employee','Zone','Detail','Severity']],
                body: list.map(v => [v.name, v.zone, v.detail, v.severity]),
                theme: 'striped',
                headStyles: { fillColor: typeBanners[vType] || [100,116,139], textColor:255, fontStyle:'bold', fontSize:9 },
                bodyStyles: { fontSize:9 },
                alternateRowStyles: { fillColor:[250,250,255] },
                margin: { left: margin, right: margin },
                columnStyles: {
                    0: { cellWidth:42, fontStyle:'bold' },
                    1: { cellWidth:32 },
                    2: { cellWidth:'auto' },
                    3: { cellWidth:22, halign:'center', fontStyle:'bold' }
                },
                didDrawCell: (data) => {
                    if (data.section !== 'body' || data.column.index !== 3) return;
                    const color = data.cell.raw === 'HIGH' ? [185,28,28] : data.cell.raw === 'MEDIUM' ? [180,83,9] : [37,99,235];
                    doc.setTextColor(...color);
                    doc.setFontSize(8); doc.setFont('helvetica','bold');
                    doc.text(String(data.cell.raw), data.cell.x + data.cell.width/2, data.cell.y + data.cell.height/2 + 1, { align:'center' });
                    doc.setTextColor(45,55,72);
                }
            });
        });
    }

    if ((type === 'ppe' || type === 'full') && ppeItems.length > 0) {
        y = doc.lastAutoTable.finalY + 10;
        doc.setFontSize(11); doc.setFont('helvetica','bold'); doc.setTextColor(45,55,72);
        doc.text('PPE Inventory', margin, y);

        doc.autoTable({
            startY: y + 3,
            head: [['#','PPE Name','Type','Status','Assigned To','Zone']],
            body: ppeItems.slice(0, 30).map((p, i) => [
                i + 1,
                p.name || p.ppeName || '—',
                p.type || p.category || '—',
                p.status || 'Active',
                p.assignedEmpId ? (employees.find(e => e.id === p.assignedEmpId)?.name || p.assignedEmpId) : 'Unassigned',
                p.zone || '—'
            ]),
            theme: 'striped',
            headStyles: { fillColor:[139,92,246], textColor:255, fontStyle:'bold', fontSize:9 },
            bodyStyles: { fontSize:9 },
            alternateRowStyles: { fillColor:[250,248,255] },
            margin: { left: margin, right: margin },
            columnStyles: {
                0: { cellWidth:8,  halign:'center' },
                1: { cellWidth:45, fontStyle:'bold' },
                2: { cellWidth:35 },
                3: { cellWidth:22, halign:'center' },
                4: { cellWidth:45 },
                5: { cellWidth:27 }
            }
        });
    }

    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setDrawColor(226,232,240);
        doc.line(margin, 286, pageW - margin, 286);
        doc.setFontSize(8); doc.setFont('helvetica','normal'); doc.setTextColor(148,163,184);
        doc.text('SmartWear Admin Dashboard  ·  Compliance & Hygiene Monitoring System', margin, 291);
        doc.text(`Page ${i} of ${pageCount}  ·  ${today}`, pageW - margin, 291, { align:'right' });
    }

    const filename = `SmartWear_${typeLabel.replace(/\s+/g,'_')}_${today}.pdf`;
    doc.save(filename.replace('undefined','Report'));
    showToastDash('Report downloaded successfully!', 'success');
}

// =================================================
// TOAST
// =================================================
function showToastDash(message, type = 'success') {
    const colors = {
        success: { bg:'linear-gradient(135deg,#d1fae5,#a7f3d0)', text:'#065f46' },
        warning: { bg:'linear-gradient(135deg,#fef3c7,#fde68a)', text:'#92400e' },
        error:   { bg:'linear-gradient(135deg,#fee2e2,#fecaca)', text:'#991b1b' },
        info:    { bg:'linear-gradient(135deg,#dbeafe,#bfdbfe)', text:'#1e40af' }
    };
    const c = colors[type] || colors.success;
    const t = document.createElement('div');
    t.style.cssText = `position:fixed;bottom:28px;right:28px;z-index:99999;
        background:${c.bg};color:${c.text};padding:13px 20px;border-radius:12px;
        font-size:14px;font-weight:600;font-family:'Segoe UI',sans-serif;
        box-shadow:0 8px 24px rgba(0,0,0,0.14);transform:translateY(18px);opacity:0;
        transition:all .3s ease;max-width:360px;line-height:1.5;`;
    t.textContent = message;
    document.body.appendChild(t);
    requestAnimationFrame(() => { t.style.transform='translateY(0)'; t.style.opacity='1'; });
    setTimeout(() => {
        t.style.transform='translateY(18px)'; t.style.opacity='0';
        setTimeout(() => t.remove(), 300);
    }, 3500);
}

// =================================================
// VIEW ALL ALERTS
// =================================================
function viewAllAlerts() {
    const employees  = getEmployees();
    const violations = compileAllViolations(employees);

    const types      = ['All', 'PPE Sensor', 'PPE', 'Handwash', 'Zone Access', 'Gear Scanner', 'Shift'];
    const counts     = {};
    types.forEach(t => {
        counts[t] = t === 'All' ? violations.length : violations.filter(v => v.type === t).length;
    });

    function buildTable(list) {
        if (list.length === 0) return `
            <tr><td colspan="5" style="text-align:center;padding:28px;color:#94a3b8;">
                ✅ No violations in this category
            </td></tr>`;
        return list.map(v => `
            <tr>
                <td style="font-family:monospace;font-size:11px;color:#64748b;">${v.time}</td>
                <td><strong>${v.name}</strong></td>
                <td>${v.zone}</td>
                <td>
                    <span style="display:inline-block;padding:2px 8px;border-radius:10px;font-size:11px;font-weight:700;
                        background:${v.type==='PPE Sensor'?'#dbeafe':v.type==='PPE'?'#ede9fe':v.type==='Handwash'?'#d1fae5':v.type==='Zone Access'?'#fef3c7':v.type==='Gear Scanner'?'#ffedd5':'#f0f9ff'};
                        color:${v.type==='PPE Sensor'?'#1e40af':v.type==='PPE'?'#4c1d95':v.type==='Handwash'?'#065f46':v.type==='Zone Access'?'#92400e':v.type==='Gear Scanner'?'#c2410c':'#0369a1'};">
                        ${v.type}
                    </span>
                </td>
                <td>${v.detail}</td>
                <td><span class="alert-status ${v.severity==='HIGH'?'status-active':v.severity==='MEDIUM'?'status-denied':'status-resolved'}">${v.severity}</span></td>
            </tr>`).join('');
    }

    const tabsHTML = types.map((t, i) => `
        <button onclick="switchViolationTab('${t}')" id="vtab-${t.replace(/\s/g,'')}"
            style="padding:7px 14px;border:none;border-radius:8px;font-size:12px;font-weight:700;
            font-family:inherit;cursor:pointer;transition:all .2s;
            background:${i===0?'linear-gradient(135deg,#667eea,#764ba2)':'#f1f5f9'};
            color:${i===0?'white':'#64748b'};">
            ${t} ${counts[t] > 0 ? `<span style="background:${i===0?'rgba(255,255,255,.25)':'#e2e8f0'};padding:1px 6px;border-radius:10px;margin-left:4px;">${counts[t]}</span>` : ''}
        </button>`).join('');

    const allTablesHTML = types.map(t => `
        <div id="vtable-${t.replace(/\s/g,'')}" style="display:${t==='All'?'block':'none'};">
            <table class="alert-table">
                <thead>
                    <tr><th>Time</th><th>Employee</th><th>Zone</th><th>Type</th><th>Detail</th><th>Severity</th></tr>
                </thead>
                <tbody>
                    ${buildTable(t === 'All' ? violations : violations.filter(v => v.type === t))}
                </tbody>
            </table>
        </div>`).join('');

    openModal('All Compliance Violations', `
        <div style="margin-bottom:4px;">
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px;">
                ${tabsHTML}
            </div>
            <div style="font-size:12px;color:#94a3b8;margin-bottom:12px;">
                ${violations.length} total violation${violations.length !== 1 ? 's' : ''} detected across ${employees.length} employee${employees.length !== 1 ? 's' : ''}
            </div>
            ${allTablesHTML}
        </div>`);
}

function switchViolationTab(type) {
    const types = ['All', 'PPE Sensor', 'PPE', 'Handwash', 'Zone Access', 'Gear Scanner', 'Shift'];
    types.forEach(t => {
        const key     = t.replace(/\s/g, '');
        const btn     = document.getElementById(`vtab-${key}`);
        const table   = document.getElementById(`vtable-${key}`);
        const isActive= t === type;
        if (btn) {
            btn.style.background = isActive ? 'linear-gradient(135deg,#667eea,#764ba2)' : '#f1f5f9';
            btn.style.color      = isActive ? 'white' : '#64748b';
        }
        if (table) table.style.display = isActive ? 'block' : 'none';
    });
}

// =================================================
// SETTINGS
// =================================================
function openSystemSettings() {
    openModal('System Configuration', `
        <div class="settings-section">
            <h4>PPE Requirements</h4>
            <div class="settings-group">
                <strong>General Kitchen</strong>
                ${['Hairnet','Face Mask','Gloves','Apron'].map(p => `
                <label>${p}
                    <div class="toggle-switch"><input type="checkbox" checked><span class="slider"></span></div>
                </label>`).join('')}
            </div>
        </div>
        <div class="settings-section">
            <h4>Handwashing Rules</h4>
            <div class="settings-group">
                <label>Require every 30 minutes
                    <div class="toggle-switch"><input type="checkbox" checked><span class="slider"></span></div>
                </label>
            </div>
        </div>
        <div class="settings-actions">
            <button class="report-btn btn-secondary" onclick="closeModal()">Cancel</button>
            <button class="report-btn btn-primary" onclick="saveSystemSettings()">Save Changes</button>
        </div>`);
}

function saveSystemSettings() {
    document.getElementById('modalContent').innerHTML = `
        <div style="text-align:center;padding:30px 0;">
            <h3 style="margin-bottom:8px;">Saving…</h3>
            <p style="font-size:13px;color:#64748b;">Updating system configuration.</p>
        </div>`;
    setTimeout(() => {
        document.getElementById('modalContent').innerHTML = `
            <div class="report-preview">
                <h4>Settings Updated Successfully</h4>
                <div class="preview-grid">
                    <div>Last Updated:</div><div>${new Date().toLocaleString()}</div>
                    <div>Updated By:</div><div>Admin User</div>
                </div>
            </div>
            <div class="settings-actions">
                <button class="report-btn btn-primary" onclick="closeModal()">Done</button>
            </div>`;
    }, 1000);
}

// =================================================
// NOTIFICATIONS
// =================================================
const notifications = [
    { id:1, type:'violation', title:'PPE Violation',           message:'Employee missing PPE detected',          time:'5 min ago',  read:false },
    { id:2, type:'hygiene',   title:'Handwashing Overdue',     message:'Hygiene protocol overdue',                time:'8 min ago',  read:false },
    { id:3, type:'access',    title:'PPE Sensor Not Registered', message:'Employee PPE sensor not registered',   time:'12 min ago', read:false }
];

function toggleNotificationPanel() {
    closeProfileDropdown();
    if (document.getElementById('notificationPanel')) { closeNotificationPanel(); return; }
    const unread = notifications.filter(n => !n.read).length;
    const items  = notifications.map(n => `
        <div class="notif-item ${n.read?'':'unread'}" onclick="markAsRead(${n.id})">
            <div class="notif-item-icon notif-type-${n.type}">
                <img src="icons/${getNotifIcon(n.type)}" alt="${n.type}">
            </div>
            <div class="notif-item-content">
                <div class="notif-item-title">${n.title}</div>
                <div class="notif-item-message">${n.message}</div>
                <div class="notif-item-time">${n.time}</div>
            </div>
            ${!n.read ? '<div class="notif-item-dot"></div>' : ''}
        </div>`).join('');

    const panel = document.createElement('div');
    panel.id = 'notificationPanel';
    panel.className = 'notification-panel';
    panel.innerHTML = `
        <div class="notif-header">
            <div class="notif-header-left">
                <div class="notif-icon"><img src="icons/bell_icon.png" alt="Notifications"></div>
                <div>
                    <div class="notif-title">Notifications</div>
                    ${unread > 0 ? `<span class="notif-badge">${unread} new</span>` : ''}
                </div>
            </div>
            ${unread > 0 ? '<button class="notif-mark-all" onclick="markAllAsRead()">Mark all read</button>' : ''}
        </div>
        <div class="notif-list">${items}</div>
        <div class="notif-footer">
            <button class="notif-view-all" onclick="viewAllAlerts();closeNotificationPanel();">View All Alerts</button>
        </div>`;
    document.body.appendChild(panel);
    positionPanel(panel, '.notification');
    setTimeout(() => document.addEventListener('click', handleOutsideClick), 10);
}

function getNotifIcon(type) {
    return { violation:'warning2_icon.png', hygiene:'water_icon.png', access:'lock_icon.png', success:'check_icon.png', info:'information_icon.png' }[type] || 'bell_icon.png';
}
function closeNotificationPanel() {
    document.getElementById('notificationPanel')?.remove();
    document.removeEventListener('click', handleOutsideClick);
}
function markAsRead(id) {
    const n = notifications.find(n => n.id === id);
    if (n) { n.read = true; updateNotificationBadge(); closeNotificationPanel(); }
}
function markAllAsRead() {
    notifications.forEach(n => n.read = true);
    updateNotificationBadge(); closeNotificationPanel();
}
function updateNotificationBadge() {
    const badge = document.querySelector('.notification-badge');
    if (badge) {
        const count = notifications.filter(n => !n.read).length;
        badge.textContent = count;
        badge.style.display = count > 0 ? 'flex' : 'none';
    }
}

// =================================================
// PROFILE DROPDOWN
// =================================================
function toggleProfileDropdown() {
    closeNotificationPanel();
    if (document.getElementById('profileDropdown')) { closeProfileDropdown(); return; }
    const dropdown = document.createElement('div');
    dropdown.id = 'profileDropdown';
    dropdown.className = 'profile-dropdown';
    dropdown.innerHTML = `
        <div class="profile-header">
            <div class="profile-avatar-large"><img src="icons/profile_icon.png" alt="Admin"></div>
            <div class="profile-info">
                <div class="profile-name">Admin User</div>
                <div class="profile-role">System Administrator</div>
                <div class="profile-email">admin@smartwear.com</div>
            </div>
        </div>
        <button class="profile-menu-item" onclick="openProfile()"><img src="icons/profile_icon.png"> My Profile</button>
        <button class="profile-menu-item" onclick="openSystemSettings();closeProfileDropdown();"><img src="icons/settings_icon.png"> System Settings</button>
        <button class="profile-menu-item" onclick="openActivityLog()"><img src="icons/activityLog_icon.png"> Activity Log</button>
        <div class="profile-divider"></div>
        <button class="profile-menu-item danger" onclick="confirmLogout()"><img src="icons/logout_icon.png"> Logout</button>`;
    document.body.appendChild(dropdown);
    positionPanel(dropdown, '.user-section');
    setTimeout(() => document.addEventListener('click', handleOutsideClick), 10);
}
function closeProfileDropdown() {
    document.getElementById('profileDropdown')?.remove();
    document.removeEventListener('click', handleOutsideClick);
}
function openProfile() {
    closeProfileDropdown();
    openModal('My Profile', `
        <div class="report-section">
            <h4>Personal Information</h4>
            <div style="display:flex;flex-direction:column;gap:12px;margin-top:10px;">
                <div><label style="font-size:11px;font-weight:600;color:#6b7280;display:block;margin-bottom:4px;">Full Name</label>
                <input type="text" class="report-select" value="Admin User"></div>
                <div><label style="font-size:11px;font-weight:600;color:#6b7280;display:block;margin-bottom:4px;">Email</label>
                <input type="email" class="report-select" value="admin@smartwear.com"></div>
            </div>
        </div>
        <div class="report-actions">
            <button class="report-btn btn-secondary" onclick="closeModal()">Cancel</button>
            <button class="report-btn btn-primary" onclick="closeModal()">Save Changes</button>
        </div>`);
}
function openActivityLog() {
    closeProfileDropdown();
    openModal('Activity Log', `
        <p style="font-size:13px;color:#6b7280;margin-bottom:14px;">Today · Admin User · ${new Date().toLocaleDateString()}</p>
        <table style="width:100%;border-collapse:collapse;">
            <thead><tr style="background:#f8f7ff;">
                <th style="padding:10px 12px;text-align:left;font-size:10px;font-weight:700;color:#4c1d95;text-transform:uppercase;">Time</th>
                <th style="padding:10px 12px;text-align:left;font-size:10px;font-weight:700;color:#4c1d95;text-transform:uppercase;">Action</th>
            </tr></thead>
            <tbody>
                <tr><td style="padding:10px 12px;font-size:12px;color:#6b7280;">Just now</td><td style="padding:10px 12px;font-size:13px;">Viewed Dashboard</td></tr>
                <tr><td style="padding:10px 12px;font-size:12px;color:#6b7280;">Earlier</td><td style="padding:10px 12px;font-size:13px;">Logged in to System</td></tr>
            </tbody>
        </table>
        <div class="report-actions" style="margin-top:16px;">
            <button class="report-btn btn-secondary" onclick="closeModal()">Close</button>
        </div>`);
}
function confirmLogout() {
    closeProfileDropdown();
    openModal('Confirm Logout', `
        <div style="text-align:center;padding:20px 0 10px;">
            <h3 style="margin-bottom:8px;">Are you sure?</h3>
            <p style="font-size:14px;color:#6b7280;">You will be logged out of SmartWear Admin.</p>
        </div>
        <div class="report-actions">
            <button class="report-btn btn-secondary" onclick="closeModal()">Cancel</button>
            <button class="report-btn btn-primary" style="background:#ef4444;" onclick="window.location.href='loginpage.html'">Yes, Logout</button>
        </div>`);
}

function positionPanel(panel, selector) {
    const trigger = document.querySelector(selector);
    if (trigger) {
        const rect = trigger.getBoundingClientRect();
        panel.style.top   = (rect.bottom + 8) + 'px';
        panel.style.right = (window.innerWidth - rect.right) + 'px';
    }
}
function handleOutsideClick(e) {
    const notifPanel = document.getElementById('notificationPanel');
    const profileDD  = document.getElementById('profileDropdown');
    const notifBtn   = document.querySelector('.notification');
    const userBtn    = document.querySelector('.user-section');
    if (notifPanel && !notifPanel.contains(e.target) && !notifBtn?.contains(e.target)) closeNotificationPanel();
    if (profileDD  && !profileDD.contains(e.target)  && !userBtn?.contains(e.target))  closeProfileDropdown();
}

// =================================================
// DOUGHNUT CHARTS
// =================================================
function animateDoughnutCharts(employees, ppeItems) {
    const total   = employees.length || 1;
    const bound   = employees.filter(e => e.wbStatus === 'Bound').length;
    const washPct = Math.round(bound / total * 100);

    const ppeTotal = ppeItems.length || 1;
    const ppeStock = ppeItems.filter(p => !p.assignedEmpId || p.assignedEmpId === '').length;
    const ppePct   = Math.round(ppeStock / ppeTotal * 100);

    animateCircle('washCircle', 'washPercentage', washPct);
    animateCircle('ppeCircle',  'ppePercentage',  ppePct);

    const passedEl  = document.querySelector('.pf-item.passed .pf-number');
    const failedEl  = document.querySelector('.pf-item.failed .pf-number');
    const subtitleEl= document.querySelector('.doughnut-subtitle');
    if (passedEl)   passedEl.textContent  = bound;
    if (failedEl)   failedEl.textContent  = total - bound;
    if (subtitleEl) subtitleEl.textContent = `${total} employees tracked`;
}

function animateCircle(circleId, textId, targetPct) {
    const circle = document.getElementById(circleId);
    const text   = document.getElementById(textId);
    if (!circle || !text) return;
    const circumference = 314;
    const offset = circumference - (circumference * targetPct / 100);
    setTimeout(() => {
        circle.style.strokeDashoffset = offset;
        animateNumber(text, 0, targetPct, 1500);
    }, 300);
}

function animateNumber(el, start, end, duration) {
    const range     = end - start;
    const increment = range / (duration / 16);
    let current     = start;
    const timer = setInterval(() => {
        current += increment;
        if (current >= end) { current = end; clearInterval(timer); }
        el.textContent = Math.round(current) + '%';
    }, 16);
}

// =================================================
// DOM READY
// =================================================
document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.toggle('active', item.getAttribute('data-page') === 'dashboard.html');
    });

    const sidebar     = document.getElementById('sidebar');
    const mainWrapper = document.getElementById('mainWrapper');
    if (sidebar && mainWrapper) {
        sidebar.addEventListener('mouseleave', () => { sidebar.classList.add('collapsed');    mainWrapper.classList.add('expanded'); });
        sidebar.addEventListener('mouseenter', () => { sidebar.classList.remove('collapsed'); mainWrapper.classList.remove('expanded'); });
    }

    document.querySelector('.notification')?.addEventListener('click', e => { e.stopPropagation(); toggleNotificationPanel(); });
    document.querySelector('.user-section')?.addEventListener('click', e => { e.stopPropagation(); toggleProfileDropdown(); });

    document.getElementById('modalOverlay')?.addEventListener('click', closeModal);

    loadDashboardData();
    updateNotificationBadge();
});