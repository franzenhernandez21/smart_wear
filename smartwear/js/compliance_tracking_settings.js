    function navigateTo(page) {
        window.location.href = page;
    }

    document.addEventListener('DOMContentLoaded', function () {
        const currentPage = 'compliance_tracking_settings.html'; // Set this for each page
        const menuItems = document.querySelectorAll('.menu-item');

        menuItems.forEach(item => {
            item.classList.remove('active');
            const pageAttr = item.getAttribute('data-page');

            if (currentPage === pageAttr) {
                item.classList.add('active');
            }
        });
    });


    //modal functions for edit and add custome zone
    // Store current zone data for editing
    let currentZoneData = {};
    let currentZoneRow = null;
    let zoneIdCounter = 4; // Start from 4 since we have 3 zones

    // Open Edit Zone Modal
    function openEditZoneModal(button) {
        const row = button.closest('tr');
        currentZoneRow = row;
        
        const cells = row.querySelectorAll('td');
        const zoneId = cells[0].textContent;
        const zoneName = cells[1].querySelector('strong') ? cells[1].querySelector('strong').textContent : cells[1].textContent.split('\n')[0].trim();
        const zoneDescription = cells[1].querySelector('small') ? cells[1].querySelector('small').textContent : '';
        const handwashInterval = cells[2].textContent.replace(' min', '');
        const ppeRequired = cells[3].textContent;
        
        // Populate form
        document.getElementById('editZoneId').value = zoneId;
        document.getElementById('editZoneName').value = zoneName;
        document.getElementById('editZoneDescription').value = zoneDescription;
        document.getElementById('editHandwashInterval').value = handwashInterval;
        
        // Set PPE checkboxes
        document.getElementById('editPpeHairnet').checked = ppeRequired.includes('Hairnet');
        document.getElementById('editPpeMask').checked = ppeRequired.includes('Mask');
        document.getElementById('editPpeGloves').checked = ppeRequired.includes('Gloves');
        document.getElementById('editPpeApron').checked = ppeRequired.includes('Apron');
        
        // Show modal
        document.getElementById('editZoneModal').classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function closeEditZoneModal() {
        document.getElementById('editZoneModal').classList.remove('active');
        document.body.style.overflow = 'auto';
        currentZoneRow = null;
    }

    function saveZoneChanges() {
        if (!currentZoneRow) return;
        
        const zoneName = document.getElementById('editZoneName').value;
        const zoneDescription = document.getElementById('editZoneDescription').value;
        const handwashInterval = document.getElementById('editHandwashInterval').value;
        
        // Get selected PPE
        const ppe = [];
        if (document.getElementById('editPpeHairnet').checked) ppe.push('Hairnet');
        if (document.getElementById('editPpeMask').checked) ppe.push('Face Mask');
        if (document.getElementById('editPpeGloves').checked) ppe.push('Gloves');
        if (document.getElementById('editPpeApron').checked) ppe.push('Apron');
        
        if (!zoneName || !handwashInterval || ppe.length === 0) {
            return;
        }
        
        // Update row
        const cells = currentZoneRow.querySelectorAll('td');
        cells[1].innerHTML = `${zoneName}<br><small>${zoneDescription}</small>`;
        cells[2].textContent = `${handwashInterval} min`;
        cells[3].textContent = ppe.join(', ');
        
        closeEditZoneModal();
    }

    // Open Add Zone Modal
    function openAddZoneModal() {
        // Clear form
        document.getElementById('addZoneName').value = '';
        document.getElementById('addZoneDescription').value = '';
        document.getElementById('addHandwashInterval').value = '';
        document.getElementById('addPpeHairnet').checked = false;
        document.getElementById('addPpeMask').checked = false;
        document.getElementById('addPpeGloves').checked = false;
        document.getElementById('addPpeApron').checked = false;
        document.getElementById('addPpeBoots').checked = false;
        document.getElementById('addPpeCoat').checked = false;
        
        // Show modal
        document.getElementById('addZoneModal').classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function closeAddZoneModal() {
        document.getElementById('addZoneModal').classList.remove('active');
        document.body.style.overflow = 'auto';
    }

    function addNewZone() {
        const zoneName = document.getElementById('addZoneName').value;
        const zoneDescription = document.getElementById('addZoneDescription').value;
        const handwashInterval = document.getElementById('addHandwashInterval').value;
        
        // Get selected PPE
        const ppe = [];
        if (document.getElementById('addPpeHairnet').checked) ppe.push('Hairnet');
        if (document.getElementById('addPpeMask').checked) ppe.push('Face Mask');
        if (document.getElementById('addPpeGloves').checked) ppe.push('Gloves');
        if (document.getElementById('addPpeApron').checked) ppe.push('Apron');
        if (document.getElementById('addPpeBoots').checked) ppe.push('Safety Boots');
        if (document.getElementById('addPpeCoat').checked) ppe.push('Lab Coat');
        
        if (!zoneName || !handwashInterval || ppe.length === 0) {
            return;
        }
        
        // Add new row to table
        const tableBody = document.querySelector('.zone-table tbody');
        const newRow = document.createElement('tr');
        
        newRow.innerHTML = `
            <td>${zoneIdCounter}</td>
            <td>
                ${zoneName}
                <small>${zoneDescription}</small>
            </td>
            <td>${handwashInterval} min</td>
            <td>${ppe.join(', ')}</td>
            <td>
                <div class="table-actions">
                    <button class="edit-btn" title="Edit" onclick="openEditZoneModal(this)">
                        <img src="icons/pencil2_icon.png" alt="Edit">
                    </button>
                    <button class="remove-btn" title="Remove" onclick="openDeleteZoneModal(this)">
                        <img src="icons/x_icon.png" alt="Remove">
                    </button>
                </div>
            </td>
        `;
        
        tableBody.appendChild(newRow);
        zoneIdCounter++;
        
        closeAddZoneModal();
    }

    // Open Delete Zone Modal
    function openDeleteZoneModal(button) {
        const row = button.closest('tr');
        currentZoneRow = row;
        
        const cells = row.querySelectorAll('td');
        const zoneId = cells[0].textContent;
        const zoneName = cells[1].textContent.split('\n')[0].trim();
        const handwashInterval = cells[2].textContent;
        const ppeRequired = cells[3].textContent;
        
        document.getElementById('deleteZoneName').textContent = zoneName;
        document.getElementById('deleteZoneDetails').textContent = `Zone ID: ${zoneId} • Handwash: ${handwashInterval} • PPE: ${ppeRequired}`;
        
        document.getElementById('deleteZoneModal').classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function closeDeleteZoneModal() {
        document.getElementById('deleteZoneModal').classList.remove('active');
        document.body.style.overflow = 'auto';
        currentZoneRow = null;
    }

    function confirmDeleteZone() {
        if (currentZoneRow) {
            currentZoneRow.remove();
        }
        closeDeleteZoneModal();
    }

    // Attach event listeners when DOM loads
    document.addEventListener('DOMContentLoaded', function() {
        // Edit buttons
        const editButtons = document.querySelectorAll('.edit-btn');
        editButtons.forEach(button => {
            button.addEventListener('click', function() {
                openEditZoneModal(this);
            });
        });
        
        // Remove buttons
        const removeButtons = document.querySelectorAll('.remove-btn');
        removeButtons.forEach(button => {
            button.addEventListener('click', function() {
                openDeleteZoneModal(this);
            });
        });
        
        // Add custom zone button
        const addButton = document.querySelector('.add-custom-btn');
        if (addButton) {
            addButton.addEventListener('click', openAddZoneModal);
        }
        
        // Close modals when clicking outside
        const modals = document.querySelectorAll('.modal-overlay');
        modals.forEach(modal => {
            modal.addEventListener('click', function(e) {
                if (e.target === this) {
                    this.classList.remove('active');
                    document.body.style.overflow = 'auto';
                }
            });
        });
    });





    /* =================================================
        WORKING REMINDER INTERVAL SLIDER
    ================================================= */
    const slider = document.getElementById('reminderSlider');
    const display = document.getElementById('intervalDisplay');

    function updateSlider() {
        const min = parseInt(slider.min);
        const max = parseInt(slider.max);
        const val = parseInt(slider.value);
        const pct = ((val - min) / (max - min)) * 100;

        // update gradient fill
        slider.style.background =
            `linear-gradient(135deg, #bfaaff, #804ef3)`;

        // update label
        display.textContent = val + ' minutes';
    }

    slider.addEventListener('input', updateSlider);
    updateSlider(); // init on load 



    // SIDEBAR COLLAPSE/EXPAND LOGIC
    const sidebar = document.getElementById("sidebar");
    const mainWrapper = document.getElementById("mainWrapper");

    /* Collapse when mouse leaves sidebar */
    sidebar.addEventListener("mouseleave", () => {
        sidebar.classList.add("collapsed");
        mainWrapper.classList.add("expanded");
    });

    /* Expand when mouse enters sidebar */
    sidebar.addEventListener("mouseenter", () => {
        sidebar.classList.remove("collapsed");
        mainWrapper.classList.remove("expanded");
    });

    /* Keep expanded when clicking menu items */
    document.querySelectorAll(".menu-item").forEach(item => {
        item.addEventListener("click", () => {
            sidebar.classList.remove("collapsed");
            mainWrapper.classList.remove("expanded");
        });
    });