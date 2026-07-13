// =================================================
// LOCAL DATABASE
// =================================================
const PPE_DB_KEY = 'smartwear_ppe';

function getPPEItems() {
    try { return JSON.parse(localStorage.getItem(PPE_DB_KEY)) || []; }
    catch { return []; }
}

function savePPEItems(items) {
    localStorage.setItem(PPE_DB_KEY, JSON.stringify(items));
}

// =================================================
// AUTO-GENERATE PPE ID
// =================================================
function generatePPEId() {
    const items = getPPEItems();
    const nums = items
        .map(i => parseInt((i.id || '').replace(/\D/g, ''), 10))
        .filter(n => !isNaN(n));
    const next = nums.length > 0 ? Math.max(...nums) + 1 : 1;
    return 'PPE-' + String(next).padStart(3, '0');
}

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
        showToast(`⚠️ "${page}" is under development.`, 'warning');
    }
}

function goBack() {
    if (isFormDirty()) {
        showConfirmDialog(
            'Go back to PPE Management?',
            'Any unsaved changes will be lost.',
            () => navigateTo('ppe_management.html')
        );
    } else {
        navigateTo('ppe_management.html');
    }
}

// =================================================
// FORM STATE TRACKING
// =================================================
let formTouched = false;
function isFormDirty() { return formTouched; }
function markDirty()   { formTouched = true; }

// =================================================
// PPE TYPE SELECTION
// =================================================
function selectPPE(type) {
    document.getElementById('ppeType').value = type;

    document.querySelectorAll('.icon-option').forEach(card => card.classList.remove('selected'));

    const target = document.querySelector(`.icon-option[data-type="${type}"]`);
    if (target) {
        target.classList.add('selected');
        target.style.animation = 'none';
        void target.offsetWidth;
    }

    const display = document.getElementById('selectedPPEText');
    if (display) display.textContent = `${type} selected`;

    showToast(`✓ PPE Type set to ${type}`, 'info', 1800);
    markDirty();
}

// =================================================
// QUANTITY STEPPER
// =================================================
function changeQty(delta) {
    const input = document.getElementById('quantity');
    let val = parseInt(input.value) || 1;
    val = Math.max(1, val + delta);
    input.value = val;
    markDirty();
}

function validateQty() {
    const input = document.getElementById('quantity');
    let val = parseInt(input.value);
    if (isNaN(val) || val < 1) input.value = 1;
    markDirty();
}

// =================================================
// RFID TAG SCAN
// =================================================
let isScanning = false;

function scanTag() {
    if (isScanning) return;
    isScanning = true;

    const btn      = document.getElementById('scanBtn');
    const rfidInput = document.getElementById('rfidTag');

    btn.innerHTML = '<img src="icons/rfid_icon.png" alt="Scan" class="scan-icon"> Scanning...';
    btn.classList.add('scanning');
    showToast('📡 Scanning RFID/NFC Tag… Place tag near scanner.', 'info', 2200);

    setTimeout(() => {
        const randomTag = 'TAG-' + Math.floor(10000 + Math.random() * 90000) + '-'
            + String.fromCharCode(65 + Math.floor(Math.random() * 26));
        rfidInput.value = randomTag;
        rfidInput.classList.add('valid');

        document.getElementById('tag-detected').checked = true;
        updateTagUI();

        btn.innerHTML = '<img src="icons/rfid_icon.png" alt="Scan" class="scan-icon"> Scan Tag';
        btn.classList.remove('scanning');
        isScanning = false;

        showToast(`✅ Tag Detected: ${randomTag}`, 'success');
        markDirty();
    }, 1800);
}

// =================================================
// TAG STATUS UI UPDATE
// =================================================
function updateTagUI() {
    const detected   = document.getElementById('tag-detected').checked;
    const tagStatusBox = document.getElementById('tagStatus');
    const rfidInput  = document.getElementById('rfidTag');

    if (detected) {
        tagStatusBox.style.display = 'flex';
        tagStatusBox.style.animation = 'fadeIn 0.3s ease';
    } else {
        tagStatusBox.style.display = 'none';
        rfidInput.value = '';
        rfidInput.classList.remove('valid', 'invalid');
    }
}

// =================================================
// WORK STATION SELECTION
// =================================================
const stationColors = {
    'Grill Operators': '#ef4444',
    'Food Prep Line':  '#10b981',
    'Cold Storage':    '#3b82f6',
    'General Kitchen': '#f59e0b'
};

function selectStation(radio) {
    const value = radio.value;

    document.querySelectorAll('.station-card').forEach(card => card.classList.remove('active-station'));

    const parentCard = radio.closest('.station-card');
    if (parentCard) parentCard.classList.add('active-station');

    const displayText = document.getElementById('selectedStationText');
    const dot         = document.getElementById('stationDot');
    if (displayText) displayText.textContent = `${value} selected`;
    if (dot) dot.style.background = stationColors[value] || '#667eea';

    markDirty();
}

// =================================================
// DISTRIBUTION DATE
// =================================================
function onDistributionDateChange() {
    const distInput  = document.getElementById('distributionDate');
    const returnInput = document.getElementById('returnDate');

    distInput.classList.remove('invalid');
    distInput.classList.add('valid');

    if (document.getElementById('replacement-schedule').checked) toggleReplacementDate();
    if (returnInput.value) validateReturnDate();

    markDirty();
}

// =================================================
// RETURN DATE VALIDATION
// =================================================
function validateReturnDate() {
    const distValue  = document.getElementById('distributionDate').value;
    const returnValue = document.getElementById('returnDate').value;
    const helper     = document.getElementById('returnDateHelper');
    const returnInput = document.getElementById('returnDate');

    if (!returnValue) {
        returnInput.classList.remove('valid', 'invalid');
        helper.textContent = 'Optional — for reusable PPE items.';
        helper.className = 'helper-text';
        return true;
    }

    if (distValue && returnValue <= distValue) {
        returnInput.classList.add('invalid');
        returnInput.classList.remove('valid');
        helper.textContent = '⚠ Return date must be after distribution date.';
        helper.className = 'helper-text error';
        return false;
    }

    returnInput.classList.remove('invalid');
    returnInput.classList.add('valid');
    helper.textContent = '✓ Valid return date.';
    helper.className = 'helper-text success';
    return true;
}

// =================================================
// REPLACEMENT SCHEDULE
// =================================================
function toggleReplacementDate() {
    const checkbox        = document.getElementById('replacement-schedule');
    const replacementGroup = document.getElementById('replacementDateGroup');
    const distributionDate = document.getElementById('distributionDate').value;

    if (checkbox.checked) {
        if (!distributionDate) {
            showToast('⚠️ Please select a Distribution Date first.', 'warning');
            checkbox.checked = false;
            return;
        }
        replacementGroup.style.display = 'block';
        replacementGroup.style.animation = 'fadeIn 0.3s ease';
        const distDate = new Date(distributionDate);
        distDate.setDate(distDate.getDate() + 30);
        document.getElementById('replacementDate').value = distDate.toISOString().split('T')[0];
    } else {
        replacementGroup.style.display = 'none';
        document.getElementById('replacementDate').value = '';
    }
    markDirty();
}

// =================================================
// CHAR COUNT
// =================================================
function updateCharCount() {
    const notes   = document.getElementById('notes');
    const counter = document.getElementById('charCount');
    const len     = notes.value.length;
    const max     = 300;

    counter.textContent = `${len} / ${max} characters`;
    counter.className   = 'char-count';
    if (len > max * 0.9) counter.classList.add('danger');
    else if (len > max * 0.7) counter.classList.add('warning');

    markDirty();
}

// =================================================
// FORM VALIDATION
// =================================================
function validateForm() {
    let valid = true;

    const rfidTag         = document.getElementById('rfidTag').value.trim();
    const distributionDate = document.getElementById('distributionDate').value;
    const rfidInput       = document.getElementById('rfidTag');
    const distInput       = document.getElementById('distributionDate');

    if (!rfidTag) {
        rfidInput.classList.add('invalid', 'shake');
        setTimeout(() => rfidInput.classList.remove('shake'), 500);
        showToast('⚠️ Please scan the RFID/NFC tag first.', 'error');
        valid = false;
    }

    if (!distributionDate) {
        distInput.classList.add('invalid', 'shake');
        setTimeout(() => distInput.classList.remove('shake'), 500);
        if (valid) showToast('⚠️ Please select a Distribution Date.', 'error');
        valid = false;
    }

    if (!validateReturnDate()) {
        if (valid) showToast('⚠️ Return date must be after distribution date.', 'error');
        valid = false;
    }

    return valid;
}

// =================================================
// ACTUAL SAVE TO localStorage
// =================================================
function doSavePPE() {
    const ppeType          = document.getElementById('ppeType').value;
    const quantity         = parseInt(document.getElementById('quantity').value) || 1;
    const rfidTag          = document.getElementById('rfidTag').value.trim();
    const distributionDate = document.getElementById('distributionDate').value;
    const station          = document.querySelector('input[name="station"]:checked')?.value || 'General Kitchen';
    const notes            = document.getElementById('notes')?.value.trim() || '';
    const returnDate       = document.getElementById('returnDate')?.value || '';
    const replacementDate  = document.getElementById('replacementDate')?.value || '';

    const existing = getPPEItems();

    // Check duplicate RFID (only if quantity = 1)
    if (quantity === 1 && existing.find(i => i.rfid === rfidTag)) {
        showToast(`⚠️ RFID Tag "${rfidTag}" is already registered.`, 'warning');
        return false;
    }

    for (let q = 0; q < quantity; q++) {
        const id   = generatePPEId();
        const rfid = quantity > 1 ? `${rfidTag}-${q + 1}` : rfidTag;

        existing.push({
            id,
            rfid,
            type:             ppeType,
            zone:             station,
            station,
            status:           'Active',
            assignedEmpId:    '',
            assignedName:     '',
            assignedInitials: '',
            assignedColor:    '',
            distributionDate,
            returnDate,
            replacementDate,
            notes,
            createdAt: new Date().toISOString()
        });

        savePPEItems(existing);
    }

    return true;
}

// =================================================
// SAVE PPE ITEM
// =================================================
function savePPE() {
    if (!validateForm()) return;

    const ppeType          = document.getElementById('ppeType').value;
    const quantity         = document.getElementById('quantity').value;
    const rfidTag          = document.getElementById('rfidTag').value;
    const station          = document.querySelector('input[name="station"]:checked')?.value || '';
    const distributionDate = document.getElementById('distributionDate').value;

    showConfirmDialog(
        'Save PPE Item?',
        `${quantity}× ${ppeType} → ${station}\nTag: ${rfidTag}\nDate: ${distributionDate}`,
        () => {
            const saved = doSavePPE();
            if (saved) {
                showToast(`✅ ${quantity}× ${ppeType} saved successfully!`, 'success');
                formTouched = false;
                setTimeout(() => navigateTo('ppe_management.html'), 1400);
            }
        }
    );
}

// =================================================
// SAVE & ADD ANOTHER
// =================================================
function saveAndAddAnother() {
    if (!validateForm()) return;

    const ppeType  = document.getElementById('ppeType').value;
    const quantity = document.getElementById('quantity').value;

    const saved = doSavePPE();
    if (saved) {
        showToast(`✅ ${quantity}× ${ppeType} saved! Form cleared.`, 'success');
        resetForm();
    }
}

// =================================================
// CANCEL
// =================================================
function cancelForm() {
    if (isFormDirty()) {
        showConfirmDialog(
            'Cancel Adding PPE Item?',
            'All unsaved changes will be lost.',
            () => {
                showToast('Form cancelled.', 'warning', 1200);
                setTimeout(() => navigateTo('ppe_management.html'), 1000);
            }
        );
    } else {
        navigateTo('ppe_management.html');
    }
}

// =================================================
// RESET FORM
// =================================================
function resetForm() {
    selectPPE('Face Mask');

    document.getElementById('rfidTag').value = '';
    document.getElementById('rfidTag').classList.remove('valid', 'invalid');
    document.getElementById('quantity').value = '1';
    document.getElementById('distributionDate').value = setTodayDefault();
    document.getElementById('returnDate').value = '';
    document.getElementById('returnDate').classList.remove('valid', 'invalid');
    document.getElementById('returnDateHelper').textContent = 'Optional — for reusable PPE items.';
    document.getElementById('returnDateHelper').className = 'helper-text';
    document.getElementById('notes').value = '';
    document.getElementById('charCount').textContent = '0 / 300 characters';
    document.getElementById('charCount').className = 'char-count';
    document.getElementById('not-scanned').checked = true;
    document.getElementById('tagStatus').style.display = 'none';
    document.getElementById('replacement-schedule').checked = false;
    document.getElementById('replacementDateGroup').style.display = 'none';
    document.getElementById('replacementDate').value = '';
    document.getElementById('distributionDate').classList.remove('valid', 'invalid');

    document.getElementById('grill').checked = true;
    document.querySelectorAll('.station-card').forEach(c => c.classList.remove('active-station'));
    const grillCard = document.getElementById('card-grill');
    if (grillCard) grillCard.classList.add('active-station');
    document.getElementById('selectedStationText').textContent = 'Grill Operators selected';
    document.getElementById('stationDot').style.background = stationColors['Grill Operators'];

    formTouched = false;
}

// =================================================
// TOAST
// =================================================
function showToast(message, type = 'info', duration = 3000) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    clearTimeout(toast._timeout);
    toast._timeout = setTimeout(() => toast.classList.remove('show'), duration);
}

// =================================================
// CONFIRM DIALOG
// =================================================
function showConfirmDialog(title, message, onConfirm) {
    const existing = document.getElementById('confirmDialog');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'confirmDialog';
    overlay.style.cssText = `position:fixed;inset:0;background:rgba(0,0,0,0.45);z-index:9998;
        display:flex;align-items:center;justify-content:center;animation:fadeIn 0.2s ease;`;

    overlay.innerHTML = `
        <div style="background:#fff;border-radius:16px;padding:30px 32px;max-width:380px;width:90%;
            box-shadow:0 20px 60px rgba(0,0,0,0.22);animation:fadeIn 0.25s ease;">
            <div style="font-size:17px;font-weight:700;color:#111827;margin-bottom:10px;">${title}</div>
            <div style="font-size:13.5px;color:#6b7280;line-height:1.6;white-space:pre-line;margin-bottom:24px;">${message}</div>
            <div style="display:flex;gap:10px;justify-content:flex-end;">
                <button id="dialogCancel" style="padding:9px 22px;border-radius:9px;border:1.5px solid #e5e7eb;
                    background:#fff;color:#6b7280;font-size:13.5px;font-weight:600;cursor:pointer;">Cancel</button>
                <button id="dialogConfirm" style="padding:9px 22px;border-radius:9px;border:none;
                    background:linear-gradient(135deg,#6366f1,#7c3aed);color:#fff;font-size:13.5px;
                    font-weight:600;cursor:pointer;box-shadow:0 4px 12px rgba(99,102,241,0.4);">Confirm</button>
            </div>
        </div>`;

    document.body.appendChild(overlay);
    document.getElementById('dialogConfirm').onclick = () => { overlay.remove(); onConfirm(); };
    document.getElementById('dialogCancel').onclick  = () => overlay.remove();
    overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });
}

// =================================================
// SET TODAY AS DEFAULT
// =================================================
function setTodayDefault() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('distributionDate').value = today;
    return today;
}

// =================================================
// DOM READY
// =================================================
document.addEventListener('DOMContentLoaded', function () {
    setTodayDefault();
    selectPPE('Face Mask');
    formTouched = false;

    const grillCard = document.getElementById('card-grill');
    if (grillCard) grillCard.classList.add('active-station');
    document.getElementById('selectedStationText').textContent = 'Grill Operators selected';
    document.getElementById('stationDot').style.background = stationColors['Grill Operators'];

    document.querySelectorAll('.station-card').forEach(card => {
        card.addEventListener('click', function () {
            const radio = this.querySelector('input[type="radio"]');
            if (radio) { radio.checked = true; selectStation(radio); }
        });
    });

    document.getElementById('notes').addEventListener('input', updateCharCount);
    document.getElementById('distributionDate').addEventListener('change', onDistributionDateChange);

    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.toggle('active', item.getAttribute('data-page') === 'ppe_management.html');
    });

    const sidebar    = document.getElementById('sidebar');
    const mainWrapper = document.getElementById('mainWrapper');
    if (sidebar && mainWrapper) {
        sidebar.addEventListener('mouseleave', () => { sidebar.classList.add('collapsed'); mainWrapper.classList.add('expanded'); });
        sidebar.addEventListener('mouseenter', () => { sidebar.classList.remove('collapsed'); mainWrapper.classList.remove('expanded'); });
    }

    console.log('✅ PPE Inventory page loaded!');
});