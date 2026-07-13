// =================================================
// LOCAL DATABASE
// =================================================
const PPE_DB_KEY = 'smartwear_ppe';
const EMP_DB_KEY = 'smartwear_employees';

function getPPEItems() {
    try { return JSON.parse(localStorage.getItem(PPE_DB_KEY)) || []; }
    catch { return []; }
}

function savePPEItems(items) {
    localStorage.setItem(PPE_DB_KEY, JSON.stringify(items));
}

function getEmployees() {
    try { return JSON.parse(localStorage.getItem(EMP_DB_KEY)) || []; }
    catch { return []; }
}

// =================================================
// HELPERS
// =================================================
const TYPE_MAP = {
    'Hairnet':   { cls: 'ppe-hairnet', src: 'icons/hairnet_icon.png' },
    'Face Mask': { cls: 'ppe-mask',    src: 'icons/mask_icon.png'    },
    'Mask':      { cls: 'ppe-mask',    src: 'icons/mask_icon.png'    },
    'Gloves':    { cls: 'ppe-gloves',  src: 'icons/gloves_icon.png'  },
    'Apron':     { cls: 'ppe-apron',   src: 'icons/apron_icon.png'   }
};

const STATUS_MAP = {
    'Active':            { cls: 'active',           label: 'Active'            },
    'Inactive':          { cls: 'inactive',          label: 'Inactive'          },
    'Needs Replacement': { cls: 'needs-replacement', label: 'Needs Replacement' },
    'Overdue':           { cls: 'overdue',           label: 'Overdue'           }
};

const ZONE_CSS = {
    'Kitchen Prep':              'zone-kitchen',
    'Grill Operators':           'zone-kitchen',
    'Food Prep Line':            'zone-kitchen',
    'General Kitchen':           'zone-kitchen',
    'Raw Food Preparation Area': 'zone-kitchen',
    'Cooking / Grill Area':      'zone-kitchen',
    'Ready-to-Eat Assembly':     'zone-kitchen',
    'Cold Storage':              'zone-storage',
    'Cold Storage Area':         'zone-storage',
    'Storage':                   'zone-storage',
    'Packaging':                 'zone-packaging',
    'Available':                 'zone-available'
};

// =================================================
// NAVIGATION
// =================================================
const existingPages = [
    'dashboard.html', 'employee_management.html', 'ppe_management.html',
    'detection_monitoring.html', 'wristbandComplianceTracking.html', 'ppe_inventory.html'
];

function navigateTo(page) {
    if (existingPages.includes(page)) window.location.href = page;
    else showToast('This page is still under development.', 'warning');
}

function goBack() { history.back(); }
function addNewPPE() { navigateTo('ppe_inventory.html'); }

// =================================================
// SIDEBAR COLLAPSE
// =================================================
const sidebar = document.getElementById("sidebar");
const mainWrapper = document.getElementById("mainWrapper");

if (sidebar && mainWrapper) {
    sidebar.addEventListener("mouseleave", () => { sidebar.classList.add("collapsed"); mainWrapper.classList.add("expanded"); });
    sidebar.addEventListener("mouseenter", () => { sidebar.classList.remove("collapsed"); mainWrapper.classList.remove("expanded"); });
}

// =================================================
// RENDER TABLE
// =================================================
function renderTable(items) {
    const tbody = document.getElementById('ppeTableBody');
    if (!tbody) return;

    if (items.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align:center;padding:48px 24px;color:#94a3b8;">
                    <div style="font-size:32px;margin-bottom:12px;">🦺</div>
                    <div style="font-size:15px;font-weight:600;">No PPE items yet</div>
                    <div style="font-size:13px;margin-top:4px;">Click "+ Add New PPE Item" to register one.</div>
                </td>
            </tr>`;
        updateMeta(0);
        return;
    }

    tbody.innerHTML = items.map(item => {
        const ti        = TYPE_MAP[item.type]     || { cls: 'ppe-hairnet', src: 'icons/hairnet_icon.png' };
        const si        = STATUS_MAP[item.status] || { cls: 'inactive', label: item.status || 'Unknown' };
        const zoneCls   = ZONE_CSS[item.zone] || ZONE_CSS[item.station] || 'zone-available';
        const zoneLabel = item.zone || item.station || 'N/A';

        // Assigned employee cell
        const isUnassigned = !item.assignedName || item.assignedName.trim() === '';
        const empCell = isUnassigned
            ? `<div class="employee-cell unassigned">— Unassigned</div>`
            : `<div class="employee-cell">
                <div class="avatar ${item.assignedColor || 'av-indigo'}">${item.assignedInitials || '??'}</div>
                ${item.assignedName}
               </div>`;

        return `
        <tr data-id="${item.id}">
            <td>
                <div class="ppe-type-cell">
                    <div class="ppe-icon ${ti.cls}">
                        <img src="${ti.src}" alt="${item.type}">
                    </div>
                    <span>${item.type}</span>
                </div>
            </td>
            <td><span class="rfid-badge"><span class="rfid-dot"></span>${item.rfid}</span></td>
            <td>${empCell}</td>
            <td><span class="zone-tag ${zoneCls}">${zoneLabel}</span></td>
            <td><span class="status-badge ${si.cls}"><span class="status-dot"></span>${si.label}</span></td>
            <td>
                <div class="action-group">
                    <button class="action-btn view" onclick="viewPPE('${item.id}')">View</button>
                    <button class="action-btn delete-btn" onclick="confirmDelete('${item.id}')">Delete</button>
                </div>
            </td>
        </tr>`;
    }).join('');

    updateMeta(items.length);
}

function updateMeta(n) {
    const meta = document.querySelector('.table-meta');
    if (meta) meta.textContent = `${n} item${n !== 1 ? 's' : ''} shown`;
}

// =================================================
// SEARCH & FILTERS
// =================================================
function applyFilters() {
    const query  = (document.getElementById('searchInput')?.value || '').toLowerCase();
    const status = (document.getElementById('statusFilter')?.value || '').toLowerCase();
    const type   = (document.getElementById('typeFilter')?.value || '').toLowerCase();
    const zone   = (document.getElementById('zoneFilter')?.value || '').toLowerCase();

    const filtered = getPPEItems().filter(item => {
        const matchSearch = !query ||
            (item.rfid        || '').toLowerCase().includes(query) ||
            (item.type        || '').toLowerCase().includes(query) ||
            (item.assignedName|| '').toLowerCase().includes(query) ||
            (item.zone        || '').toLowerCase().includes(query) ||
            (item.station     || '').toLowerCase().includes(query);

        const matchStatus = !status || (item.status || '').toLowerCase().replace(/\s+/g, '-').includes(status);
        const matchType   = !type   || (item.type   || '').toLowerCase().includes(type);
        const matchZone   = !zone   ||
            (item.zone    || '').toLowerCase().includes(zone) ||
            (item.station || '').toLowerCase().includes(zone);

        return matchSearch && matchStatus && matchType && matchZone;
    });

    renderTable(filtered);
}

// =================================================
// PAGINATION
// =================================================
let currentPage = 1;
function previousPage() { if (currentPage > 1) { currentPage--; updatePaginationUI(); } }
function nextPage()     { currentPage++; updatePaginationUI(); }
function goToPage(page) { currentPage = page; updatePaginationUI(); }
function updatePaginationUI() {
    document.querySelectorAll('.page-btn').forEach(btn => {
        const num = parseInt(btn.textContent);
        if (!isNaN(num)) btn.classList.toggle('active', num === currentPage);
    });
}

// =================================================
// VIEW MODAL
// =================================================
function viewPPE(itemId) {
    const item = getPPEItems().find(i => i.id === itemId);
    if (!item) return;

    const ti  = TYPE_MAP[item.type]     || { cls: 'ppe-hairnet', src: 'icons/hairnet_icon.png' };
    const si  = STATUS_MAP[item.status] || { cls: 'inactive', label: item.status || 'Unknown' };
    const emp = item.assignedEmpId ? getEmployees().find(e => e.id === item.assignedEmpId) : null;

    const statusColors = {
        'active':            { bg: '#d1fae5', color: '#065f46' },
        'inactive':          { bg: '#f3f4f6', color: '#6b7280' },
        'needs-replacement': { bg: '#fef3c7', color: '#92400e' },
        'overdue':           { bg: '#fee2e2', color: '#991b1b' }
    };
    const sc = statusColors[si.cls] || { bg: '#f3f4f6', color: '#6b7280' };

    const isUnassigned = !item.assignedName || item.assignedName.trim() === '';
    const empCard = isUnassigned
        ? `<div style="display:flex;align-items:center;gap:12px;padding:14px 16px;
                background:#f9fafb;border:2px solid #e5e7eb;border-radius:12px;">
            <div style="width:40px;height:40px;border-radius:50%;background:#e5e7eb;
                display:flex;align-items:center;justify-content:center;font-size:18px;">—</div>
            <div>
                <div style="font-size:13px;font-weight:700;color:#9ca3af;">Unassigned</div>
                <div style="font-size:12px;color:#c0c7d0;margin-top:2px;">No employee linked</div>
            </div>
           </div>`
        : `<div style="display:flex;align-items:center;gap:12px;padding:14px 16px;
                background:linear-gradient(135deg,#f5f3ff,#ede9fe);border:2px solid #ddd6fe;border-radius:12px;">
            <div class="avatar ${item.assignedColor || 'av-indigo'}"
                style="width:40px;height:40px;font-size:13px;flex-shrink:0;">
                ${item.assignedInitials || '??'}
            </div>
            <div>
                <div style="font-size:14px;font-weight:700;color:#2d3748;">${item.assignedName}</div>
                ${emp ? `<div style="font-size:12px;color:#667eea;font-weight:600;margin-top:2px;">${emp.role || 'Kitchen Staff'}</div>
                <div style="font-size:12px;color:#94a3b8;margin-top:2px;">${emp.id} · ${emp.shift || 'No shift'}</div>` : ''}
            </div>
           </div>`;

    const overlay = createModalOverlay();
    const box = makeBox('480px');

    box.innerHTML = `
        ${mHeader('icons/information_icon.png', 'PPE Item Details', item.rfid, 'linear-gradient(135deg,#667eea,#764ba2)')}

        <div style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;
            letter-spacing:0.5px;margin-bottom:8px;">PPE Information</div>
        <div style="background:linear-gradient(135deg,#f8fafc,#f0f4f8);border:2px solid #e2e8f0;
            border-radius:16px;padding:20px;margin-bottom:16px;">
            ${mRow('icons/rfid_icon.png', 'RFID Tag',
                `<span style="font-family:'Courier New',monospace;font-size:13px;font-weight:700;color:#667eea;">${item.rfid}</span>`)}
            ${mRow('icons/ppe_icon.png',        'PPE Type',  item.type)}
            ${mRow('icons/location_icon.png',   'Zone',      item.zone || item.station || 'N/A')}
            ${mRow('icons/stat_rate2_icon.png', 'Status',
                `<span style="background:${sc.bg};color:${sc.color};padding:4px 12px;
                    border-radius:20px;font-size:12px;font-weight:700;">${si.label}</span>`)}
            ${item.distributionDate ? mRow('icons/calendar_icon.png', 'Distributed', item.distributionDate) : ''}
            ${item.returnDate       ? mRow('icons/calendar_icon.png', 'Return Date', item.returnDate)       : ''}
            ${item.replacementDate  ? mRow('icons/calendar_icon.png', 'Replace By',  item.replacementDate)  : ''}
        </div>

        <div style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;
            letter-spacing:0.5px;margin-bottom:8px;">Assigned Employee</div>
        <div style="margin-bottom:${item.notes ? '16px' : '24px'};">${empCard}</div>

        ${item.notes ? `
        <div style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;
            letter-spacing:0.5px;margin-bottom:8px;">Notes</div>
        <div style="padding:14px 16px;background:#f8fafc;border:2px solid #e2e8f0;border-radius:12px;
            font-size:13px;color:#4a5568;line-height:1.6;margin-bottom:24px;">${item.notes}</div>` : ''}

        <button id="v-close" class="m-btn"
            style="background:linear-gradient(135deg,#667eea,#764ba2);color:white;
            border-color:transparent;width:100%;">Close</button>
    `;

    overlay.appendChild(box);
    document.body.appendChild(overlay);
    box.querySelector('#v-close').onclick = () => overlay.remove();
}

// =================================================
// DELETE
// =================================================
function confirmDelete(itemId) {
    const item = getPPEItems().find(i => i.id === itemId);
    if (!item) return;

    const overlay = createModalOverlay();
    const box = makeBox('440px');

    box.innerHTML = `
        <div style="text-align:center;margin-bottom:24px;">
            <div style="width:60px;height:60px;background:linear-gradient(135deg,#fee2e2,#fecaca);
                border-radius:14px;display:flex;align-items:center;justify-content:center;margin:0 auto 16px;">
                <img src="icons/trashBlack_icon.png" style="width:28px;height:28px;">
            </div>
            <div style="font-size:18px;font-weight:800;color:#2d3748;margin-bottom:6px;">Delete PPE Item</div>
            <div style="font-size:13px;color:#64748b;">${item.rfid} · ${item.type}</div>
        </div>
        <div style="background:linear-gradient(135deg,#fee2e2,#fecaca);border:2px solid #fca5a5;
            border-radius:12px;padding:16px;margin-bottom:24px;font-size:13px;color:#991b1b;line-height:1.6;">
            This will <strong>permanently remove</strong> this PPE item from inventory.
            This action <strong>cannot be undone</strong>.
        </div>
        <div style="display:flex;gap:12px;">
            <button id="d-cancel" class="m-btn" style="background:white;color:#64748b;border-color:#e2e8f0;">Cancel</button>
            <button id="d-confirm" class="m-btn"
                style="background:linear-gradient(135deg,#f87171,#ef4444);color:white;border-color:transparent;">
                Yes, Delete
            </button>
        </div>
    `;

    overlay.appendChild(box);
    document.body.appendChild(overlay);

    box.querySelector('#d-cancel').onclick  = () => overlay.remove();
    box.querySelector('#d-confirm').onclick = () => {
        const items = getPPEItems().filter(i => i.id !== itemId);
        savePPEItems(items);
        overlay.remove();
        renderTable(items);
        showToast(`${item.rfid} removed from inventory.`, 'error');
    };
}

// =================================================
// MODAL HELPERS
// =================================================
function createModalOverlay() {
    if (!document.getElementById('modal-styles')) {
        const style = document.createElement('style');
        style.id = 'modal-styles';
        style.textContent = `
            @keyframes fadeIn  { from{opacity:0}to{opacity:1} }
            @keyframes slideUp { from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)} }
            .modal-box { animation: slideUp 0.25s ease; }
            .m-btn { padding:11px 18px;border-radius:10px;font-size:14px;font-weight:600;
                font-family:'Segoe UI',sans-serif;cursor:pointer;border:2px solid;transition:all 0.2s; }
            .m-btn:hover { transform:translateY(-1px); }
        `;
        document.head.appendChild(style);
    }
    const overlay = document.createElement('div');
    overlay.style.cssText = `position:fixed;inset:0;background:rgba(15,23,42,0.75);
        backdrop-filter:blur(8px);z-index:9999;display:flex;align-items:center;
        justify-content:center;animation:fadeIn 0.2s ease;`;
    overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });
    return overlay;
}

function makeBox(width) {
    const box = document.createElement('div');
    box.className = 'modal-box';
    box.style.cssText = `background:white;border-radius:20px;padding:32px;width:${width||'500px'};
        max-width:95vw;max-height:90vh;overflow-y:auto;
        box-shadow:0 24px 64px rgba(0,0,0,0.25);font-family:'Segoe UI',sans-serif;`;
    return box;
}

function mHeader(iconSrc, title, sub, bgColor) {
    return `<div style="display:flex;align-items:center;gap:14px;margin-bottom:24px;">
        <div style="width:48px;height:48px;background:${bgColor};border-radius:12px;
            display:flex;align-items:center;justify-content:center;flex-shrink:0;">
            <img src="${iconSrc}" style="width:24px;height:24px;filter:brightness(0) invert(1);">
        </div>
        <div>
            <div style="font-size:18px;font-weight:800;color:#2d3748;">${title}</div>
            <div style="font-size:13px;color:#64748b;margin-top:2px;">${sub}</div>
        </div>
    </div>`;
}

function mRow(iconSrc, label, valueHtml) {
    return `<div style="display:flex;align-items:center;gap:10px;font-size:14px;
        padding:8px 0;border-bottom:1px solid #f1f5f9;">
        <img src="${iconSrc}" style="width:18px;height:18px;flex-shrink:0;opacity:0.5;">
        <span style="color:#64748b;font-weight:600;min-width:110px;flex-shrink:0;">${label}</span>
        <span style="color:#2d3748;font-weight:600;margin-left:auto;text-align:right;">${valueHtml}</span>
    </div>`;
}

// =================================================
// TOAST
// =================================================
function showToast(message, type = 'success') {
    const colors = {
        success: { bg: 'linear-gradient(135deg,#d1fae5,#a7f3d0)', text: '#065f46' },
        warning: { bg: 'linear-gradient(135deg,#fef3c7,#fde68a)', text: '#92400e' },
        error:   { bg: 'linear-gradient(135deg,#fee2e2,#fecaca)', text: '#991b1b' }
    };
    const c = colors[type] || colors.success;
    const toast = document.createElement('div');
    toast.style.cssText = `position:fixed;bottom:30px;right:30px;z-index:99999;
        background:${c.bg};color:${c.text};padding:14px 22px;border-radius:12px;
        font-size:14px;font-weight:600;font-family:'Segoe UI',sans-serif;
        box-shadow:0 8px 24px rgba(0,0,0,0.15);transform:translateY(20px);opacity:0;
        transition:all 0.3s ease;max-width:380px;line-height:1.5;`;
    toast.textContent = message;
    document.body.appendChild(toast);
    requestAnimationFrame(() => { toast.style.transform = 'translateY(0)'; toast.style.opacity = '1'; });
    setTimeout(() => {
        toast.style.transform = 'translateY(20px)'; toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 3500);
}

// =================================================
// DOM READY
// =================================================
document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.toggle('active', item.getAttribute('data-page') === 'ppe_management.html');
    });

    renderTable(getPPEItems());

    document.getElementById('searchInput')?.addEventListener('input', applyFilters);
    document.getElementById('statusFilter')?.addEventListener('change', applyFilters);
    document.getElementById('typeFilter')?.addEventListener('change', applyFilters);
    document.getElementById('zoneFilter')?.addEventListener('change', applyFilters);
});