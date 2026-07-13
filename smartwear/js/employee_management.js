// =================================================
// API BASE URL  (UNCHANGED)
// =================================================
const API = 'http://localhost:3000/api';

// =================================================
// FETCH EMPLOYEES FROM MONGODB  (UNCHANGED)
// =================================================
async function getEmployees() {
    try {
        const res = await fetch(`${API}/staff`);
        return await res.json();
    } catch (err) {
        console.error('Cannot connect to server:', err);
        return [];
    }
}

// =================================================
// NAVIGATION  (UNCHANGED)
// =================================================
function navigateTo(page) {
    window.location.href = page;
}

function viewEmployee(empId) {
    sessionStorage.setItem('view_emp_id', empId);
    window.location.href = 'employee_profile.html';
}

// =================================================
// FORMAT LAST SEEN
// =================================================
function formatLastSeen(lastSeen) {
    if (!lastSeen) return 'Never';
    const diff = Math.floor((Date.now() - new Date(lastSeen)) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)} mins ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} hrs ago`;
    return `${Math.floor(diff / 86400)} days ago`;
}

// =================================================
// RENDER TABLE
// =================================================
async function renderTable(employees = null) {
    if (!employees) employees = await getEmployees();
    const tbody = document.querySelector('tbody');
    if (!tbody) return;

    if (employees.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align:center; padding: 48px 24px; color: #94a3b8;">
                    <div style="font-size:32px; margin-bottom:12px;">👥</div>
                    <div style="font-size:15px; font-weight:600;">No employees yet</div>
                    <div style="font-size:13px; margin-top:4px;">Click "Add New Employee" to register one.</div>
                </td>
            </tr>`;
        updateCount(0, employees);
        return;
    }

    tbody.innerHTML = employees.map(emp => {
        // Online/Offline dot
        const isOnline = emp.onlineStatus === 'Online';
        const onlineDot = `<span style="
            display:inline-block;
            width:10px; height:10px;
            border-radius:50%;
            background:${isOnline ? '#22c55e' : '#94a3b8'};
            margin-right:6px;
            box-shadow:${isOnline ? '0 0 6px #22c55e' : 'none'};
        "></span>`;

        const wbBadge = emp.wbStatus === 'Bound'
            ? `<span class="wb-tag wb-bound">${emp.wbId || 'N/A'}</span>`
            : `<span class="wb-tag wb-none">—</span>`;

        const wbStatusBadge = emp.wbStatus === 'Bound'
            ? `<span class="status-badge status-bound">Registered</span>`
            : `<span class="status-badge status-notbound">Not Registered</span>`;

        const roleTag = emp.role
            ? `<span class="role-tag ${emp.role.includes('Supervisor') || emp.role.includes('Manager') ? 'role-sup' : ''}">${emp.role}</span>`
            : `<span class="role-tag">—</span>`;

        const zoneLabel = emp.zones && emp.zones.length > 0
            ? emp.zones[0].replace(' Area', '').slice(0, 10)
            : '—';
        const zoneCls = zoneLabel.includes('Cold') ? 'zone-c' : zoneLabel.includes('Raw') ? 'zone-b' : 'zone-a';

        // PPE status badge
        const ppeBadge = emp.lastPPEStatus === 'COMPLIANT'
            ? `<span style="color:#22c55e; font-weight:600; font-size:12px;">✅ Compliant</span>`
            : emp.lastPPEStatus === 'NON-COMPLIANT'
            ? `<span style="color:#ef4444; font-weight:600; font-size:12px;">❌ Non-Compliant</span>`
            : `<span style="color:#94a3b8; font-size:12px;">—</span>`;

        return `
        <tr data-id="${emp.empID}">
            <td>
                <div class="emp-cell">
                    <div class="emp-avatar ${emp.color || 'av-indigo'}">${emp.initials || emp.name.slice(0,2).toUpperCase()}</div>
                    <div class="emp-meta">
                        <div class="emp-name">
                            ${onlineDot}${emp.name}
                        </div>
                        <div class="emp-id">${emp.empID}</div>
                        <div style="font-size:11px; color:#94a3b8; margin-top:2px;">
                            ${isOnline ? '🟢 Online' : '⚫ Offline'} · ${formatLastSeen(emp.lastSeen)}
                        </div>
                    </div>
                </div>
            </td>
            <td>${roleTag}</td>
            <td><span class="zone-tag ${zoneCls}">${zoneLabel}</span></td>
            <td class="contact-cell">${emp.email || emp.contact || '—'}</td>
            <td>${wbBadge}</td>
            <td>${wbStatusBadge}</td>
            <td>
                <div class="action-group">
                    <button class="pill-btn view-pill" onclick="viewEmployee('${emp.empID}')">View</button>
                    <button class="pill-btn edit-pill" onclick="openEditModal(this)">Edit</button>
                    <button class="pill-btn bind-pill" onclick="openBindModal(this)">Register</button>
                    <button class="pill-btn delete-pill" onclick="openDeleteModal(this)">Delete</button>
                </div>
            </td>
        </tr>`;
    }).join('');

    updateCount(employees.length, employees);
}

function updateCount(n, employees = []) {
    const countEl = document.querySelector('.table-count');
    if (countEl) countEl.textContent = `${n} employee${n !== 1 ? 's' : ''}`;

    const active  = employees.filter(e => e.status === 'Active').length;
    const unbound = employees.filter(e => e.wbStatus !== 'Bound').length;
    const online  = employees.filter(e => e.onlineStatus === 'Online').length;

    document.querySelectorAll('.stat-pill').forEach(pill => {
        if (pill.textContent.includes('Total'))      pill.querySelector('strong').textContent = n;
        if (pill.textContent.includes('Active'))     pill.querySelector('strong').textContent = active;
        if (pill.textContent.includes('Unregistered')) pill.querySelector('strong').textContent = unbound;
    });
}

// =================================================
// SEARCH & FILTERS  (UNCHANGED)
// =================================================
async function applyFilters() {
    const query  = (document.getElementById('searchInput')?.value || '').toLowerCase();
    const online = document.getElementById('onlineFilter')?.value || '';
    const role   = document.getElementById('roleFilter')?.value || '';
    const status = document.getElementById('statusFilter')?.value || '';
    const zone   = document.getElementById('zoneFilter')?.value || '';

    const employees = await getEmployees();
    const filtered = employees.filter(emp => {
        const matchSearch = !query ||
            emp.name.toLowerCase().includes(query) ||
            emp.empID.toLowerCase().includes(query) ||
            (emp.role || '').toLowerCase().includes(query) ||
            (emp.email || '').toLowerCase().includes(query);

        const matchOnline = !online || emp.onlineStatus === online;
        const matchRole   = !role   || (emp.role || '').includes(role);
        const matchStatus = !status || emp.status === status;
        const matchZone   = !zone   || (emp.zones || []).some(z => z.includes(zone));

        return matchSearch && matchOnline && matchRole && matchStatus && matchZone;
    });

    renderTable(filtered);
}

// =================================================
// MODAL HELPERS  (UNCHANGED)
// =================================================
function openModal(title, icon, bodyContent, footerContent, headerGradient = null) {
    document.getElementById("modalTitle").textContent = title;
    document.getElementById("modalHeaderIcon").src = icon;
    document.getElementById("modalBody").innerHTML = bodyContent;
    document.getElementById("modalFooter").innerHTML = footerContent;
    if (headerGradient) {
        document.querySelector(".modal-header").style.background = headerGradient;
    }
    document.getElementById("globalModal").classList.add("active");
}

function closeModal() {
    document.getElementById("globalModal").classList.remove("active");
}

function getRowEmpId(button) {
    return button.closest("tr")?.getAttribute('data-id');
}

// =================================================
// EDIT MODAL → MongoDB  (UNCHANGED LOGIC)
// =================================================
async function openEditModal(btn) {
    const empID = getRowEmpId(btn);
    if (!empID) return;

    const employees = await getEmployees();
    const emp = employees.find(e => e.empID === empID);
    if (!emp) return;

    const body = `
        <div class="edit-profile-header">
            <div class="edit-avatar"><img src="icons/profile_icon.png"></div>
            <div>
                <div class="edit-name">${emp.name}</div>
                <div class="edit-id">Employee ID: ${emp.empID}</div>
            </div>
        </div>
        <div class="edit-section">
            <div class="edit-section-title">Employee Information</div>
            <div class="edit-form-grid">
                <div class="edit-input-group">
                    <label>Full Name</label>
                    <div class="edit-input-wrapper">
                        <img src="icons/information_icon.png">
                        <input type="text" id="edit-name" value="${emp.name}">
                    </div>
                </div>
                <div class="edit-input-group">
                    <label>Role</label>
                    <div class="edit-input-wrapper">
                        <img src="icons/briefcase_icon.png">
                        <input type="text" id="edit-role" value="${emp.role || ''}">
                    </div>
                </div>
                <div class="edit-input-group">
                    <label>Email</label>
                    <div class="edit-input-wrapper">
                        <img src="icons/email_icon.png">
                        <input type="email" id="edit-email" value="${emp.email || ''}">
                    </div>
                </div>
                <div class="edit-input-group">
                    <label>Contact</label>
                    <div class="edit-input-wrapper">
                        <img src="icons/information_icon.png">
                        <input type="text" id="edit-contact" value="${emp.contact || ''}">
                    </div>
                </div>
            </div>
        </div>`;

    const footer = `
        <button class="modal-btn modal-btn-secondary" onclick="closeModal()">Cancel</button>
        <button class="modal-btn modal-btn-primary" onclick="saveEdit('${emp.empID}')">Save Changes</button>`;

    openModal("Edit Employee Profile", "icons/pencil2_icon.png", body, footer,
        "linear-gradient(135deg, #6366f1, #4f46e5)");
}

async function saveEdit(empID) {
    const name    = document.getElementById('edit-name')?.value.trim();
    const role    = document.getElementById('edit-role')?.value.trim();
    const email   = document.getElementById('edit-email')?.value.trim();
    const contact = document.getElementById('edit-contact')?.value.trim();

    try {
        const res = await fetch(`${API}/staff/${empID}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name,
                role,
                email,
                contact,
                initials: name.trim().split(/\s+/).map(w => w[0]).join('').toUpperCase().slice(0,2)
            })
        });

        const result = await res.json();
        if (result.success) {
            closeModal();
            renderTable();
        }
    } catch (err) {
        alert('Cannot connect to server!');
    }
}

// =================================================
// REGISTER PPE SENSOR MODAL → MongoDB
// (function names/fields unchanged: openBindModal, saveBind, wbId, wbStatus)
// =================================================
async function openBindModal(btn) {
    const empID = getRowEmpId(btn);
    if (!empID) return;

    const employees = await getEmployees();
    const emp = employees.find(e => e.empID === empID);
    if (!emp) return;

    const body = `
        <strong>${emp.name}</strong><br>
        Employee ID: ${emp.empID}<br><br>
        Current PPE Sensor ID: ${emp.wbId || '—'}<br><br>
        Click Re-scan then tap RFID card on reader.
        <br><br>
        <div class="edit-input-wrapper" style="margin-top:8px;">
            <img src="icons/rfid_icon.png">
            <input type="text" id="bind-wbid" placeholder="Tap card to scan..." value="${emp.wbId || ''}" readonly>
        </div>
        <button class="modal-btn modal-btn-secondary" style="margin-top:12px;" onclick="rescanBindModal()">Re-scan</button>`;

    const footer = `
        <button class="modal-btn modal-btn-secondary" onclick="closeModal()">Cancel</button>
        <button class="modal-btn modal-btn-primary" onclick="saveBind('${emp.empID}')">Register PPE Sensor</button>`;

    openModal("Register PPE Sensor", "icons/rfid_icon.png", body, footer,
        "linear-gradient(135deg, #8b5cf6, #7c3aed)");
}

async function rescanBindModal() {
    const input = document.getElementById('bind-wbid');
    input.value = 'Tap card on reader...';

    const interval = setInterval(async () => {
        try {
            const res = await fetch(`${API}/rfid/latest`);
            const data = await res.json();
            if (data.uid) {
                input.value = data.uid;
                clearInterval(interval);
            }
        } catch (err) {
            input.value = 'Connection error!';
            clearInterval(interval);
        }
    }, 1000);
}

async function saveBind(empID) {
    const wbId = document.getElementById('bind-wbid')?.value.trim();
    if (!wbId) return;

    try {
        const res = await fetch(`${API}/staff/${empID}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ wbId, wbStatus: 'Bound' })
        });

        const result = await res.json();
        if (result.success) {
            closeModal();
            renderTable();
        }
    } catch (err) {
        alert('Cannot connect to server!');
    }
}

// =================================================
// DELETE MODAL → MongoDB  (UNCHANGED)
// =================================================
async function openDeleteModal(btn) {
    const empID = getRowEmpId(btn);
    if (!empID) return;

    const employees = await getEmployees();
    const emp = employees.find(e => e.empID === empID);
    if (!emp) return;

    const body = `
        You are about to permanently delete:<br><br>
        <strong>${emp.name}</strong><br>
        Employee ID: ${emp.empID}<br><br>
        This action cannot be undone.`;

    const footer = `
        <button class="modal-btn modal-btn-secondary" onclick="closeModal()">Cancel</button>
        <button class="modal-btn modal-btn-danger" onclick="deleteEmployee('${emp.empID}')">Delete</button>`;

    openModal("Delete Employee", "icons/trashBlack_icon.png", body, footer,
        "linear-gradient(135deg, #ef4444, #dc2626)");
}

async function deleteEmployee(empID) {
    try {
        await fetch(`${API}/staff/${empID}`, { method: 'DELETE' });
        closeModal();
        renderTable();
    } catch (err) {
        alert('Cannot connect to server!');
    }
}

// =================================================
// AUTO REFRESH — every 5 seconds (UNCHANGED)
// =================================================
function startAutoRefresh() {
    setInterval(async () => {
        await renderTable();
    }, 5000);
}

// =================================================
// DOM READY  (UNCHANGED)
// =================================================
document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.toggle('active', item.getAttribute('data-page') === 'employee_management.html');
    });

    const sidebar = document.getElementById("sidebar");
    const mainWrapper = document.getElementById("mainWrapper");
    if (sidebar && mainWrapper) {
        sidebar.addEventListener("mouseleave", () => { sidebar.classList.add("collapsed"); mainWrapper.classList.add("expanded"); });
        sidebar.addEventListener("mouseenter", () => { sidebar.classList.remove("collapsed"); mainWrapper.classList.remove("expanded"); });
    }

    // Initial render
    renderTable();

    // Auto refresh every 5 seconds
    startAutoRefresh();

    // Filters
    document.getElementById('searchInput')?.addEventListener('input',    applyFilters);
    document.getElementById('onlineFilter')?.addEventListener('change',  applyFilters);
    document.getElementById('roleFilter')?.addEventListener('change',    applyFilters);
    document.getElementById('statusFilter')?.addEventListener('change',  applyFilters);
    document.getElementById('zoneFilter')?.addEventListener('change',    applyFilters);

    document.getElementById('globalModal')?.addEventListener('click', function(e) {
        if (e.target === this) closeModal();
    });
});