// =================================================
// NAVIGATION
// =================================================
const existingPages = [
    'dashboard.html',
    'employee_management.html',
    'ppe_management.html',
    'detection_monitoring.html',
    'wristbandComplianceTracking.html',
    'ppe_inventory.html'
];

function navigateTo(page) {
    if (existingPages.includes(page)) {
        window.location.href = page;
    } else {
        showToast('This page is still under development.', 'warning');
    }
}

function goBack() {
    history.back();
}

// =================================================
// SIDEBAR COLLAPSE
// =================================================
const sidebar = document.getElementById("sidebar");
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

// =================================================
// INITIALIZATION
// =================================================
document.addEventListener('DOMContentLoaded', function () {
    const currentPage = 'wristbandComplianceTracking.html';
    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.remove('active');
        if (item.getAttribute('data-page') === currentPage) {
            item.classList.add('active');
        }
    });

    document.getElementById('searchInput')?.addEventListener('input', applyFilters);
    document.getElementById('typeFilter')?.addEventListener('change', applyFilters);
    document.getElementById('sortFilter')?.addEventListener('change', applySort);
});

// =================================================
// SEARCH & FILTER FUNCTIONALITY
// =================================================
function applyFilters() {
    const searchQuery = document.getElementById('searchInput')?.value.toLowerCase() || '';
    const typeFilter = document.getElementById('typeFilter')?.value.toLowerCase() || '';

    const allCards = document.querySelectorAll('.ppe-card');
    let visibleCount = 0;

    allCards.forEach(card => {
        const cardType = card.getAttribute('data-type') || '';
        const cardText = card.textContent.toLowerCase();

        const matchesSearch = !searchQuery || cardText.includes(searchQuery);
        const matchesType = !typeFilter || cardType === typeFilter;

        const isVisible = matchesSearch && matchesType;
        card.style.display = isVisible ? '' : 'none';
        if (isVisible) visibleCount++;
    });

    updateTotalCount(visibleCount);
}

function applySort() {
    const sortValue = document.getElementById('sortFilter')?.value;

    if (!sortValue) return;

    const grids = document.querySelectorAll('.ppe-cards-grid');
    grids.forEach(grid => {
        const cards = Array.from(grid.querySelectorAll('.ppe-card'));

        cards.sort((a, b) => {
            if (sortValue === 'type') {
                const typeA = a.querySelector('.ppe-info h3')?.textContent || '';
                const typeB = b.querySelector('.ppe-info h3')?.textContent || '';
                return typeA.localeCompare(typeB);
            } else if (sortValue === 'date') {
                const dateA = a.querySelector('.detail-value:last-child')?.textContent || '';
                const dateB = b.querySelector('.detail-value:last-child')?.textContent || '';
                return dateA.localeCompare(dateB);
            } else if (sortValue === 'station') {
                const stationA = a.querySelectorAll('.detail-value')[1]?.textContent || '';
                const stationB = b.querySelectorAll('.detail-value')[1]?.textContent || '';
                return stationA.localeCompare(stationB);
            }
            return 0;
        });

        cards.forEach(card => grid.appendChild(card));
    });
}

function updateTotalCount(count) {
    const totalElement = document.getElementById('totalCount');
    if (totalElement) {
        totalElement.textContent = count;
    }
}

// =================================================
// ACTION FUNCTIONS
// =================================================
function scheduleReplacement(rfidId) {
    showModal(
        'Schedule Replacement',
        `Schedule a replacement for PPE item ${rfidId}?`,
        'Schedule',
        () => {
            showToast(`Replacement scheduled for ${rfidId}`, 'success');
        }
    );
}

function sendReminder(rfidId) {
    showModal(
        'Send Reminder',
        `Send a replacement reminder for PPE item ${rfidId}?`,
        'Send',
        () => {
            showToast(`Reminder sent for ${rfidId}`, 'success');
        }
    );
}

function confirmReplacement(rfidId) {
    showModal(
        'Confirm Replacement',
        `Confirm that PPE item ${rfidId} has been replaced?`,
        'Confirm',
        () => {
            showToast(`Replacement confirmed for ${rfidId}`, 'success');
        }
    );
}

function addNote(rfidId) {
    showModal(
        'Add Note',
        `Add a note for PPE item ${rfidId}?`,
        'Save Note',
        () => {
            showToast(`Note added for ${rfidId}`, 'success');
        }
    );
}

function exportReport() {
    showToast('Exporting alert report...', 'info');
    setTimeout(() => {
        showToast('Report exported successfully', 'success');
    }, 1500);
}

// =================================================
// MODAL SYSTEM
// =================================================
function showModal(title, message, confirmText, onConfirm) {
    const existing = document.getElementById('customModal');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'customModal';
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

    overlay.innerHTML = `
        <div style="
            background: white;
            border-radius: 20px;
            padding: 32px;
            max-width: 420px;
            width: 90%;
            box-shadow: 0 24px 64px rgba(0, 0, 0, 0.25);
            animation: slideUp 0.3s ease;
        ">
            <h2 style="font-size: 20px; font-weight: 800; color: #2d3748; margin-bottom: 12px;">${title}</h2>
            <p style="font-size: 14px; color: #64748b; margin-bottom: 24px; line-height: 1.6;">${message}</p>
            <div style="display: flex; gap: 12px;">
                <button id="modalCancel" style="
                    flex: 1;
                    padding: 11px 20px;
                    border-radius: 10px;
                    border: 2px solid #e2e8f0;
                    background: white;
                    color: #64748b;
                    font-size: 14px;
                    font-weight: 600;
                    cursor: pointer;
                    transition: all 0.2s;
                ">Cancel</button>
                <button id="modalConfirm" style="
                    flex: 1;
                    padding: 11px 20px;
                    border-radius: 10px;
                    border: none;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    color: white;
                    font-size: 14px;
                    font-weight: 600;
                    cursor: pointer;
                    transition: all 0.2s;
                    box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
                ">${confirmText}</button>
            </div>
        </div>
    `;

    const style = document.createElement('style');
    style.textContent = `
        @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
        }
        @keyframes slideUp {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
        }
    `;
    document.head.appendChild(style);

    document.body.appendChild(overlay);

    overlay.addEventListener('click', e => {
        if (e.target === overlay) overlay.remove();
    });

    document.getElementById('modalCancel').onclick = () => overlay.remove();
    document.getElementById('modalConfirm').onclick = () => {
        overlay.remove();
        onConfirm();
    };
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