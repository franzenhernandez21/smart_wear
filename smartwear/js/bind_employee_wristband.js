// =================================================
// LOCAL DATABASE (localStorage) - BACKUP  (UNCHANGED)
// =================================================
const DB_KEY = 'smartwear_employees';

function getEmployees() {
    try { return JSON.parse(localStorage.getItem(DB_KEY)) || []; }
    catch { return []; }
}

function saveEmployees(employees) {
    localStorage.setItem(DB_KEY, JSON.stringify(employees));
}

function addEmployee(emp) {
    const employees = getEmployees();
    employees.push(emp);
    saveEmployees(employees);
}

// =================================================
// AUTO-GENERATE EMPLOYEE ID  (FIXED — now reads from MongoDB via API,
// instead of localStorage, so it correctly continues from the last
// empID saved in the database, e.g. EMP-012 after EMP-011)
// =================================================
async function generateEmployeeId() {
    try {
        const res = await fetch('http://localhost:3000/api/staff');
        const employees = await res.json();
        const nums = employees
            .map(e => parseInt((e.empID || '').replace(/\D/g, ''), 10))
            .filter(n => !isNaN(n));
        const next = nums.length > 0 ? Math.max(...nums) + 1 : 1;
        return 'EMP-' + String(next).padStart(3, '0');
    } catch (err) {
        console.error('Cannot fetch staff for ID generation:', err);
        return 'EMP-001';
    }
}

function getInitials(name) {
    return name.trim().split(/\s+/).map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

const AVATAR_COLORS = ['av-indigo', 'av-pink', 'av-teal', 'av-orange', 'av-violet'];
function pickColor(id) {
    const num = parseInt(id.replace(/\D/g, ''), 10) || 0;
    return AVATAR_COLORS[num % AVATAR_COLORS.length];
}

// =================================================
// NAVIGATION  (UNCHANGED)
// =================================================
const existingPages = [
    'dashboard.html', 'employee_management.html', 'ppe_management.html',
    'detection_monitoring.html', 'wristbandComplianceTracking.html', 'bind_employee_wristband.html'
];

function navigateTo(page) {
    if (existingPages.includes(page)) window.location.href = page;
}

// =================================================
// BINDING MODAL
// =================================================
function openBindingModal() {
    document.getElementById('bindingModal').classList.add('active');
    document.getElementById('successMessage').classList.remove('active');
    document.getElementById('rfidInput').value = '';
    document.getElementById('scanningText').textContent = 'Ready to scan...';
    document.getElementById('scanningText').classList.remove('active');
}

function closeBindingModal() {
    document.getElementById('bindingModal').classList.remove('active');
}

// =================================================
// RESCAN RFID — REAL ESP32 SCAN  (UNCHANGED)
// =================================================
async function rescanRFID() {
    const scanningText = document.getElementById('scanningText');
    const rfidInput = document.getElementById('rfidInput');

    scanningText.textContent = 'Tap card on reader...';
    scanningText.classList.add('active');
    rfidInput.value = '';

    // Poll every 1 second hanggang may UID
    const interval = setInterval(async () => {
        try {
            const res = await fetch('http://localhost:3000/api/rfid/latest');
            const data = await res.json();

            if (data.uid) {
                rfidInput.value = data.uid;
                scanningText.textContent = 'Card detected! ✅';
                scanningText.classList.remove('active');
                clearInterval(interval);
            }
        } catch (err) {
            scanningText.textContent = 'Connection error. Check server.';
            scanningText.classList.remove('active');
            clearInterval(interval);
        }
    }, 1000);
}

// =================================================
// BIND WRISTBAND (function name unchanged — registers PPE sensor)
// =================================================
function bindWristband() {
    const wristbandReady = document.getElementById('wristband-ready').checked;
    const rfidVal = document.getElementById('rfidInput').value;
    const empName = document.getElementById('inp-name').value || 'New Employee';
    const empId   = document.getElementById('empIdDisplay').textContent;

    if (!wristbandReady) {
        openActionModal("PPE Sensor Not Ready", "Ensure the RFID card and PPE sensor are ready.", "Understood", "Close");
        return;
    }
    if (!rfidVal) {
        openActionModal("RFID Not Detected", "No card scanned yet.<br><br>Click <strong>Re-scan</strong>.", "OK", "Close");
        return;
    }

    document.getElementById('successMessage').classList.add('active');
    document.getElementById('status-bound').checked = true;
    document.getElementById('rfidDisplayMain').value = rfidVal;
    document.querySelector('.status-dot').className = 'status-dot status-green';
    document.querySelector('.status-text').textContent = 'Registered';

    openActionModal("Registration Successful",
        `Card <strong>${rfidVal}</strong> registered to <strong>${empName}</strong> (${empId}).`,
        "Continue", "Close", () => closeBindingModal(), "success");
}

// =================================================
// ACTION MODAL  (UNCHANGED)
// =================================================
function openActionModal(title, message, confirmText = "Confirm", cancelText = "Cancel", onConfirm = null, type = "warning") {
    document.getElementById("actionTitle").textContent = title;
    document.getElementById("actionBody").innerHTML = message;
    const confirmBtn = document.getElementById("actionConfirmBtn");
    const cancelBtn  = document.getElementById("actionCancelBtn");
    const iconCont   = document.getElementById("actionIcon");
    const iconImg    = document.getElementById("actionIconImg");
    confirmBtn.textContent = confirmText;
    cancelBtn.textContent  = cancelText;
    iconCont.className = "action-icon";
    if (type === "success") { iconCont.classList.add("action-success"); iconImg.src = "icons/check_icon.png"; }
    else if (type === "danger") { iconCont.classList.add("action-danger"); iconImg.src = "icons/x_icon.png"; }
    else { iconCont.classList.add("action-warning"); iconImg.src = "icons/warning_icon.png"; }
    confirmBtn.onclick = () => { if (onConfirm) onConfirm(); closeActionModal(); };
    cancelBtn.onclick  = closeActionModal;
    document.getElementById("actionModal").classList.add("active");
}

function closeActionModal() {
    document.getElementById("actionModal").classList.remove('active');
}

// =================================================
// SAVE EMPLOYEE
// =================================================
function saveEmployee() {
    const empId    = document.getElementById('empIdDisplay').textContent.trim();
    const fullName = document.getElementById('inp-name').value.trim();
    const contact  = document.getElementById('inp-contact').value.trim();
    const email    = document.getElementById('inp-email').value.trim();
    const shift    = document.getElementById('inp-shift').value;
    const hireDate = document.getElementById('inp-hiredate').value;
    const isBound  = document.getElementById('status-bound').checked;
    const wbId     = document.getElementById('rfidDisplayMain').value.trim();

    const roles = [...document.querySelectorAll('[id^="role"]:checked')].map(cb => cb.nextElementSibling.textContent.trim());
    const zones = [...document.querySelectorAll('[id^="zone"]:checked')].map(cb => cb.nextElementSibling.textContent.trim());
    const days  = ['mon','tue','wed','thu','fri','sat','sun']
        .filter(d => document.getElementById('day-'+d)?.checked)
        .map(d => d.charAt(0).toUpperCase() + d.slice(1));

    if (!fullName) {
        openActionModal("Missing Information", "Please enter the employee's full name.", "OK", "Close", null, "warning");
        return;
    }

    if (!isBound) {
        openActionModal("PPE Sensor Not Registered",
            "This employee won't have compliance tracking.<br><br>Save anyway?",
            "Save Anyway", "Cancel",
            () => doSave(empId, fullName, contact, email, shift, hireDate, isBound, wbId, roles, zones, days));
        return;
    }
    doSave(empId, fullName, contact, email, shift, hireDate, isBound, wbId, roles, zones, days);
}

// =================================================
// doSave — MONGODB + localStorage BACKUP  (UNCHANGED FIELDS)
// =================================================
async function doSave(empId, fullName, contact, email, shift, hireDate, isBound, wbId, roles, zones, days) {

    const ppe = [];
    if (document.getElementById('ppe1')?.checked) ppe.push('Hairnet');
    if (document.getElementById('ppe2')?.checked) ppe.push('Face Mask');
    if (document.getElementById('ppe3')?.checked) ppe.push('Gloves');
    if (document.getElementById('ppe4')?.checked) ppe.push('Apron');

    const employeeData = {
        empID: empId,
        name: fullName,
        contact,
        email,
        role: roles[0] || 'Kitchen Staff',
        shift,
        hireDate,
        zones,
        days,
        wbId,
        ppe,
        wbStatus: isBound ? 'Bound' : 'Not Bound',
        status: 'Active',
        initials: getInitials(fullName),
        color: pickColor(empId),
        createdAt: new Date().toISOString()
    };

    try {
        const response = await fetch('http://localhost:3000/api/staff', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(employeeData)
        });

        const result = await response.json();

        if (result.success) {
            // Backup sa localStorage
            addEmployee(employeeData);

            openActionModal("Employee Registered!",
                `<strong>${fullName}</strong> (${empId}) saved successfully.<br><br>
                 Card UID: ${isBound ? `<strong>${wbId}</strong>` : 'Not Registered'}<br>
                 PPE Assigned: ${ppe.length > 0 ? ppe.join(', ') : 'None'}`,
                "Done", "Close",
                async () => { clearForm(); document.getElementById('empIdDisplay').textContent = await generateEmployeeId(); },
                "success");
        } else {
            openActionModal("Save Failed", "Could not save to database. Try again.", "OK", "Close", null, "danger");
        }
    } catch (err) {
        console.error(err);
        openActionModal("Connection Error",
            "Cannot connect to server.<br>Make sure backend is running!",
            "OK", "Close", null, "danger");
    }
}

// =================================================
// CLEAR FORM
// =================================================
function clearForm() {
    ['inp-name','inp-contact','inp-email','rfidDisplayMain'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
    });
    const shift = document.getElementById('inp-shift');
    if (shift) shift.selectedIndex = 0;
    const hd = document.getElementById('inp-hiredate');
    if (hd) hd.value = '';
    document.querySelectorAll('input[type="checkbox"]').forEach(cb => cb.checked = false);
    document.getElementById('status-not-bound').checked = true;
    document.querySelector('.status-dot').className = 'status-dot status-red';
    document.querySelector('.status-text').textContent = 'Not Registered';
}

function cancelForm() {
    openActionModal("Cancel Registration", "All unsaved changes will be lost. Are you sure?",
        "Yes, Cancel", "Go Back", () => navigateTo('employee_management.html'), "danger");
}

function resetForm() {
    openActionModal("Reset Form", "All entered data will be cleared. Continue?",
        "Reset", "Cancel",
        async () => { clearForm(); document.getElementById('empIdDisplay').textContent = await generateEmployeeId(); },
        "warning");
}

// =================================================
// DOM READY  (FIXED — now async so it can await the MongoDB-based ID)
// =================================================
document.addEventListener('DOMContentLoaded', async function () {
    document.querySelectorAll('.menu-item').forEach(item => item.classList.remove('active'));
    const crewItem = document.querySelector('[data-page="employee_management.html"]');
    if (crewItem) crewItem.classList.add('active');

    const newId = await generateEmployeeId();
    const empIdEl = document.getElementById('empIdDisplay');
    if (empIdEl) {
        empIdEl.textContent = newId;
        empIdEl.closest('.form-input-id')?.classList.add('generated');
    }
    const infoEl = document.querySelector('.employee-info');
    if (infoEl) infoEl.textContent = `Employee: [New Employee] | ID: ${newId}`;

    const sidebar = document.getElementById("sidebar");
    const mainWrapper = document.getElementById("mainWrapper");
    if (sidebar && mainWrapper) {
        sidebar.addEventListener("mouseleave", () => { sidebar.classList.add("collapsed"); mainWrapper.classList.add("expanded"); });
        sidebar.addEventListener("mouseenter", () => { sidebar.classList.remove("collapsed"); mainWrapper.classList.remove("expanded"); });
    }

    document.getElementById('bindingModal')?.addEventListener('click', function (e) {
        if (e.target === this) closeBindingModal();
    });
});