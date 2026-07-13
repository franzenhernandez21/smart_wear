// =================================================
// API BASE URL  (UNCHANGED)
// =================================================
const API = 'http://localhost:3000/api';

// =================================================
// NAVIGATION  (UNCHANGED)
// =================================================
function navigateTo(page) {
    window.location.href = page;
}

// =================================================
// FETCH EMPLOYEE FROM MONGODB  (UNCHANGED)
// =================================================
async function getEmployee(empID) {
    try {
        const res = await fetch(`${API}/staff`);
        const employees = await res.json();
        return employees.find(e => e.empID === empID) || null;
    } catch (err) {
        console.error('Cannot connect to server:', err);
        return null;
    }
}

// =================================================
// FORMAT HELPERS  (UNCHANGED)
// =================================================
function formatDate(dateStr) {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    if (isNaN(d)) return dateStr;
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

function formatLastSeen(lastSeen) {
    if (!lastSeen) return 'Never';
    const diff = Math.floor((Date.now() - new Date(lastSeen)) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)} mins ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} hrs ago`;
    return `${Math.floor(diff / 86400)} days ago`;
}

function setInfoValue(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
}

// =================================================
// PPE ICON MAP  (UNCHANGED)
// =================================================
const PPE_ICONS = {
    'Hairnet':   { icon: 'icons/hairnet_icon.png', meta: 'Size: Universal' },
    'Face Mask': { icon: 'icons/mask_icon.png',    meta: 'Type: Surgical'  },
    'Gloves':    { icon: 'icons/gloves_icon.png',  meta: 'Size: Medium'    },
    'Apron':     { icon: 'icons/apron_icon.png',   meta: 'Material: Waterproof' },
};

// =================================================
// BUILD PPE CARDS  (UNCHANGED)
// =================================================
function buildPPECards(ppeList) {
    const grid = document.querySelector('.ppe-items-grid');
    if (!grid) return;

    if (!ppeList || ppeList.length === 0) {
        grid.innerHTML = `
            <div style="grid-column:1/-1; text-align:center; padding:32px; color:#94a3b8;">
                <div style="font-size:28px; margin-bottom:8px;">🧤</div>
                <div style="font-weight:600;">No PPE assigned</div>
            </div>`;
        return;
    }

    grid.innerHTML = ppeList.map(name => {
        const info = PPE_ICONS[name] || { icon: 'icons/information_icon.png', meta: '' };
        return `
        <div class="ppe-card">
            <div class="ppe-card-icon">
                <img src="${info.icon}" alt="${name}">
            </div>
            <div class="ppe-card-content">
                <div class="ppe-card-title">${name}</div>
                <div class="ppe-card-meta">${info.meta}</div>
            </div>
            <div class="ppe-card-badge ppe-badge-assigned">
                <img src="icons/check_icon.png" alt="Check">
                Assigned
            </div>
        </div>`;
    }).join('');
}

// =================================================
// LOAD EMPLOYEE PROFILE FROM MONGODB
// =================================================
async function loadEmployeeProfile() {
    const empID = sessionStorage.getItem('view_emp_id');
    if (!empID) {
        showPlaceholderProfile();
        return;
    }

    const emp = await getEmployee(empID);
    if (!emp) {
        showPlaceholderProfile();
        return;
    }

    // Store globally
    window._currentEmpId = emp.empID;

    // ── Avatar ──
    const avatarEl = document.querySelector('.profile-avatar');
    if (avatarEl) {
        avatarEl.innerHTML = `
            <div style="
                width:150px; height:150px; border-radius:50%;
                background: linear-gradient(135deg, #667eea, #764ba2);
                display:flex; align-items:center; justify-content:center;
                font-size:52px; font-weight:800; color:white; letter-spacing:1px;
                box-shadow: 0 8px 24px rgba(102,126,234,0.35);
            ">${emp.initials || emp.name.slice(0,2).toUpperCase()}</div>`;
    }

    // ── Status badge ──
    const statusBadge = document.querySelector('.status-badge');
    if (statusBadge) {
        const isActive = emp.status === 'Active';
        statusBadge.textContent = isActive ? 'Active' : 'Inactive';
        statusBadge.className = `status-badge ${isActive ? 'status-active' : 'status-inactive-badge'}`;
    }

    // ── Online status ──
    const isOnline = emp.onlineStatus === 'Online';
    const onlineEl = document.querySelector('.profile-avatar-section');
    if (onlineEl) {
        const existingDot = onlineEl.querySelector('.online-dot');
        if (!existingDot) {
            const dot = document.createElement('div');
            dot.className = 'online-dot';
            dot.innerHTML = `
                <span style="
                    display:inline-flex; align-items:center; gap:6px;
                    font-size:12px; font-weight:600;
                    color:${isOnline ? '#22c55e' : '#94a3b8'};
                    margin-top:8px;
                ">
                    <span style="
                        width:10px; height:10px; border-radius:50%;
                        background:${isOnline ? '#22c55e' : '#94a3b8'};
                        box-shadow:${isOnline ? '0 0 6px #22c55e' : 'none'};
                        display:inline-block;
                    "></span>
                    ${isOnline ? 'Online' : 'Offline'} · ${formatLastSeen(emp.lastSeen)}
                </span>`;
            onlineEl.appendChild(dot);
        }
    }

    // ── Basic Info ──
    setInfoValue('info-fullname', emp.name || '—');
    setInfoValue('info-empid',    emp.empID || '—');
    setInfoValue('info-role',     emp.role || '—');
    setInfoValue('info-contact',  emp.contact || '—');
    setInfoValue('info-email',    emp.email || '—');

    // ── PPE Sensor & Work Info ──
    setInfoValue('info-wbid',     emp.wbId || '—');
    setInfoValue('info-hiredate', formatDate(emp.hireDate));

    const wbStatusEl = document.getElementById('info-wbstatus');
    if (wbStatusEl) {
        if (emp.wbStatus === 'Bound') {
            wbStatusEl.innerHTML = `<img src="icons/check_icon.png" alt="Registered" class="status-icon"> Registered`;
            wbStatusEl.className = 'info-value status-bound';
        } else {
            wbStatusEl.innerHTML = `<span style="color:#f59e0b;">⚠</span> Not Registered`;
            wbStatusEl.className = 'info-value';
            wbStatusEl.style.color = '#f59e0b';
        }
    }

    // ── PPE Status ──
    const ppeStatusEl = document.querySelector('.stat-value');
    if (ppeStatusEl && emp.lastPPEStatus) {
        ppeStatusEl.textContent = emp.lastPPEStatus === 'COMPLIANT' ? '✅ Compliant' : '❌ Non-Compliant';
        ppeStatusEl.style.color = emp.lastPPEStatus === 'COMPLIANT' ? '#22c55e' : '#ef4444';
    }

    // ── PPE Section ──
    const ppeList = emp.ppe || [];
    const ppeCount = document.getElementById('ppe-count');
    if (ppeCount) ppeCount.textContent = `${ppeList.length}/4`;

    const ppeDateEl = document.getElementById('ppe-date');
    if (ppeDateEl) ppeDateEl.textContent = formatDate(emp.hireDate) || '—';

    const ppeRoleEl = document.getElementById('ppe-role');
    if (ppeRoleEl) ppeRoleEl.textContent = emp.role || '—';

    buildPPECards(ppeList);

    // ── Prefill edit modal ──
    prefillEditModal(emp);

    // ── Update delete modal ──
    const delName = document.querySelector('#deactivateModal .modal-employee-name');
    const delId   = document.querySelector('#deactivateModal .modal-employee-id');
    if (delName) delName.textContent = emp.name;
    if (delId)   delId.textContent   = `Employee ID: ${emp.empID}`;

    // ── Update print modal ──
    const printName = document.querySelector('#printModal .modal-employee-name');
    const printId   = document.querySelector('#printModal .modal-employee-id');
    if (printName) printName.textContent = emp.name;
    if (printId)   printId.textContent   = `Employee ID: ${emp.empID}`;
}

function showPlaceholderProfile() {
    console.warn('No employee data found.');
}

// =================================================
// PREFILL EDIT MODAL  (UNCHANGED)
// =================================================
function prefillEditModal(emp) {
    const textInputs = document.querySelectorAll('#editModal input[type="text"]');
    const emailInp   = document.querySelector('#editModal input[type="email"]');
    const nameDisplay = document.querySelector('#editModal .modal-employee-name');
    const idDisplay   = document.querySelector('#editModal .modal-employee-id');

    if (nameDisplay) nameDisplay.textContent = emp.name;
    if (idDisplay)   idDisplay.textContent   = `Employee ID: ${emp.empID}`;

    if (textInputs[0]) textInputs[0].value = emp.name    || '';
    if (textInputs[1]) textInputs[1].value = emp.role    || '';
    if (textInputs[2]) textInputs[2].value = (emp.zones && emp.zones[0]) ? emp.zones[0] : '';
    if (emailInp)      emailInp.value       = emp.email  || '';
}

// =================================================
// SAVE EDIT → MongoDB  (UNCHANGED)
// =================================================
async function saveEmployeeChanges() {
    const empID = window._currentEmpId;
    if (!empID) { closeEditModal(); return; }

    const textInputs = document.querySelectorAll('#editModal input[type="text"]');
    const emailInp   = document.querySelector('#editModal input[type="email"]');

    const name  = textInputs[0]?.value.trim();
    const role  = textInputs[1]?.value.trim();
    const email = emailInp?.value.trim();

    try {
        const res = await fetch(`${API}/staff/${empID}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name,
                role,
                email,
                initials: name.split(/\s+/).map(w => w[0]).join('').toUpperCase().slice(0,2)
            })
        });

        const result = await res.json();
        if (result.success) {
            closeEditModal();
            sessionStorage.setItem('view_emp_id', empID);
            loadEmployeeProfile();
        }
    } catch (err) {
        alert('Cannot connect to server!');
    }
}

// =================================================
// DELETE → MongoDB  (UNCHANGED)
// =================================================
async function deleteEmployee() {
    const empID = window._currentEmpId;
    if (!empID) return;

    try {
        await fetch(`${API}/staff/${empID}`, { method: 'DELETE' });
        closeDeactivateModal();
        sessionStorage.removeItem('view_emp_id');
        window.location.href = 'employee_management.html';
    } catch (err) {
        alert('Cannot connect to server!');
    }
}

// =================================================
// SIDEBAR  (UNCHANGED)
// =================================================
const sidebar     = document.getElementById("sidebar");
const mainWrapper = document.getElementById("mainWrapper");

if (sidebar && mainWrapper) {
    sidebar.addEventListener("mouseleave", () => { sidebar.classList.add("collapsed");    mainWrapper.classList.add("expanded"); });
    sidebar.addEventListener("mouseenter", () => { sidebar.classList.remove("collapsed"); mainWrapper.classList.remove("expanded"); });
}

// =================================================
// MODAL FUNCTIONS  (function names unchanged)
// =================================================
function openEditModal()  { document.getElementById('editModal').classList.add('active');  document.body.style.overflow = 'hidden'; }
function closeEditModal() { document.getElementById('editModal').classList.remove('active'); document.body.style.overflow = 'auto'; }

function openBindModal()  { document.getElementById('bindModal').classList.add('active');  document.body.style.overflow = 'hidden'; }
function closeBindModal() { document.getElementById('bindModal').classList.remove('active'); document.body.style.overflow = 'auto'; }

function confirmBindWristband() {
    const checkbox = document.getElementById('wristbandReady');
    if (!checkbox.checked) {
        closeBindModal();
        setTimeout(openWristbandNotReadyModal, 200);
    } else {
        closeBindModal();
    }
}

async function rescanWristband() {
    const input = document.querySelector('#bindModal .bind-input');
    const status = document.querySelector('#bindModal .rfid-status');
    if (input) input.value = 'Tap card on reader...';
    if (status) status.textContent = 'Scanning...';

    const interval = setInterval(async () => {
        try {
            const res = await fetch(`${API}/rfid/latest`);
            const data = await res.json();
            if (data.uid) {
                if (input) input.value = data.uid;
                if (status) status.textContent = 'Card detected! ✅';
                clearInterval(interval);
            }
        } catch (err) {
            if (status) status.textContent = 'Connection error!';
            clearInterval(interval);
        }
    }, 1000);
}

function openWristbandNotReadyModal()  { document.getElementById('wristbandNotReadyModal').classList.add('active');  document.body.style.overflow = 'hidden'; }
function closeWristbandNotReadyModal() { document.getElementById('wristbandNotReadyModal').classList.remove('active'); document.body.style.overflow = 'auto'; }
function acknowledgeWarning() { closeWristbandNotReadyModal(); setTimeout(openBindModal, 200); }

function openPrintModal()  { document.getElementById('printModal').classList.add('active');  document.body.style.overflow = 'hidden'; }
function closePrintModal() { document.getElementById('printModal').classList.remove('active'); document.body.style.overflow = 'auto'; }
function printProfile()    { closePrintModal(); window.print(); }

function openDeactivateModal()  { document.getElementById('deactivateModal').classList.add('active');  document.body.style.overflow = 'hidden'; }
function closeDeactivateModal() { document.getElementById('deactivateModal').classList.remove('active'); document.body.style.overflow = 'auto'; }

// =================================================
// PPE TABS  (UNCHANGED)
// =================================================
function showAssignedPPE() {
    document.getElementById('complianceContent').style.display  = 'none';
    document.getElementById('assignedPPEContent').style.display = 'block';
}

function showComplianceHistory() {
    document.getElementById('assignedPPEContent').style.display = 'none';
    document.getElementById('complianceContent').style.display  = 'block';
}

function printPPEList() { window.print(); }

// =================================================
// DOM READY  (UNCHANGED)
// =================================================
document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.toggle('active', item.getAttribute('data-page') === 'employee_management.html');
    });

    // Load profile
    loadEmployeeProfile();

    // Header buttons
    const editBtn       = document.querySelector('.action-btn-primary');
    const rebindBtn     = document.querySelectorAll('.action-btn')[1];
    const printBtn      = document.querySelectorAll('.action-btn')[2];
    const deactivateBtn = document.querySelector('.action-btn-danger');

    if (editBtn)       editBtn.addEventListener('click',       openEditModal);
    if (rebindBtn)     rebindBtn.addEventListener('click',     openBindModal);
    if (printBtn)      printBtn.addEventListener('click',      openPrintModal);
    if (deactivateBtn) deactivateBtn.addEventListener('click', openDeactivateModal);

    // Tabs
    const tabs = document.querySelectorAll('.tab');
    tabs.forEach((tab, index) => {
        tab.addEventListener('click', function () {
            tabs.forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            index === 0 ? showComplianceHistory() : showAssignedPPE();
        });
    });

    // Close modals on backdrop
    document.querySelectorAll('.modal-overlay').forEach(modal => {
        modal.addEventListener('click', function (e) {
            if (e.target === this) {
                this.classList.remove('active');
                document.body.style.overflow = 'auto';
            }
        });
    });

    showComplianceHistory();
});