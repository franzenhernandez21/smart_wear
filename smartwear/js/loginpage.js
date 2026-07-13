// List of existing pages
const existingPages = [
    'dashboard.html',
    'employee_management.html',
    'ppe_inventory.html',
    'detection_monitoring.html',
    'wristbandComplianceTracking.html',
    'bind_employee_wristband.html',
    'loginpage.html'
];

// ── TOAST NOTIFICATION ──
function showToast(message, type = 'warning') {
    const toast  = document.getElementById('toast');
    const iconEl = document.getElementById('toastIcon');
    const msgEl  = document.getElementById('toastMsg');

    const icons = {
        success: '✅',
        error:   '❌',
        warning: '⚠️'
    };

    toast.classList.remove('toast-success', 'toast-error', 'toast-warning', 'show');

    iconEl.textContent = icons[type] || '⚠️';
    msgEl.textContent  = message;
    toast.classList.add(`toast-${type}`);

    requestAnimationFrame(() => {
        requestAnimationFrame(() => toast.classList.add('show'));
    });

    clearTimeout(toast._hideTimeout);
    toast._hideTimeout = setTimeout(() => {
        toast.classList.remove('show');
    }, 3500);
}

// Navigation function
function navigateTo(page) {
    if (existingPages.includes(page)) {
        window.location.href = page;
    } else {
        showToast(`"${page}" is currently under development.`, 'warning');
    }
}

// Handle Login
function handleLogin() {
    const username = document.getElementById('emailInput').value.trim();
    const password = document.getElementById('passwordInput').value.trim();

    if (!username || !password) {
        showToast('Please enter your username and password.', 'warning');
        return;
    }

    if (username === 'smartwearadmin' && password === 'admin123') {
        showToast('Login successful! Redirecting...', 'success');
        setTimeout(() => navigateTo('dashboard.html'), 1500);
    } else {
        showToast('Invalid username or password. Please try again.', 'error');
    }
}

// Allow Enter key to submit
document.addEventListener('DOMContentLoaded', function () {
    document.getElementById('passwordInput').addEventListener('keydown', function (e) {
        if (e.key === 'Enter') handleLogin();
    });
    document.getElementById('emailInput').addEventListener('keydown', function (e) {
        if (e.key === 'Enter') handleLogin();
    });
});