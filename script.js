// --- Global Variables and Constants ---
const STORAGE_KEY = 'eventParticipants';
const registrationForm = document.getElementById('registrationForm');
const participantsTableBody = document.getElementById('participantsTableBody');
const noDataMessage = document.getElementById('no-data-message');
const exportCsvBtn = document.getElementById('exportCsvBtn');

// --- Data Management Functions ---

/**
 * Retrieves all participant records from localStorage.
 * @returns {Array<Object>} The array of participants.
 */
const getParticipants = () => {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
};

/**
 * Saves the entire participant array back to localStorage.
 * @param {Array<Object>} participants - The array of participants to save.
 */
const saveParticipants = (participants) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(participants));
};

/**
 * Generates a unique ID for a new participant.
 * @returns {string} A unique ID based on timestamp.
 */
const generateId = () => {
    return Date.now().toString();
};

// --- UI Rendering and Summary Functions ---

/**
 * Updates the summary cards (Total, Present, Absent).
 */
const updateSummary = () => {
    const participants = getParticipants();
    const total = participants.length;
    const present = participants.filter(p => p.attendance === 'Present').length;
    const absent = total - present;

    document.getElementById('count-registered').textContent = total;
    document.getElementById('count-present').textContent = present;
    document.getElementById('count-absent').textContent = absent;

    // Enable/Disable CSV export button
    exportCsvBtn.disabled = total === 0;
    noDataMessage.classList.toggle('d-none', total > 0);
    exportCsvBtn.classlist.add('clicked');
    setTimeout(() => {
        exportCsvBtn.class.list.remove('clicked');
    }, 1000);
    
};

/**
 * Renders the full list of participants into the HTML table.
 */
const renderParticipants = () => {
    const participants = getParticipants();
    participantsTableBody.innerHTML = ''; // Clear existing rows

    if (participants.length === 0) {
        updateSummary(); // Also handles the 'no data' message visibility
        return;
    }

    participants.forEach((participant, index) => {
        const row = participantsTableBody.insertRow();
        row.dataset.id = participant.id; // Store ID for easy lookup

        // Attendance Status styling and text
        const statusClass = participant.attendance === 'Present' ? 'status-present' : 'status-absent';
        const attendanceText = participant.attendance === 'Present' 
            ? <i class="bi bi-check-circle-fill"></i> Present 
            : <i class="bi bi-x-circle-fill"></i> Absent;
        
        // Action Button logic: Button text changes based on current status
        const actionBtnClass = participant.attendance === 'Present' ? 'btn-danger' : 'btn-success';
        const actionBtnIcon = participant.attendance === 'Present' ? 'bi-person-x-fill' : 'bi-person-check-fill';
        const actionBtnText = participant.attendance === 'Present' ? 'Mark Absent' : 'Mark Present';

        row.innerHTML = `
            <td>${index + 1}</td>
            <td>${participant.name}</td>
            <td>${participant.email}</td>
            <td>${participant.organization || 'N/A'}</td>
            <td>${participant.session}</td>
            <td class="${statusClass}">${attendanceText}</td>
            <td>
                <div class="btn-group action-btn-group" role="group">
                    <button type="button" class="btn ${actionBtnClass} toggle-attendance-btn" data-id="${participant.id}">
                        <i class="bi ${actionBtnIcon}"></i> ${actionBtnText}
                    </button>
                </div>
            </td>
        `;
    });

    // Re-attach event listeners for the newly rendered buttons
    attachAttendanceToggleListeners();
    updateSummary();
};

// --- Event Handling and Logic ---

/
 * Marks attendance status for a participant.
 * @param {string} id - The unique ID of the participant.
 */
const toggleAttendanceStatus = (id) => {
    let participants = getParticipants();
    const index = participants.findIndex(p => p.id === id);

    if (index > -1) {
        // Toggle the status
        const currentStatus = participants[index].attendance;
        participants[index].attendance = currentStatus === 'Present' ? 'Absent' : 'Present';
        
        saveParticipants(participants); // Persistent storage update
        renderParticipants(); // Re-render the table to reflect changes instantly
    }
};


  Attaches click event listeners to all 'Toggle Attendance' buttons.
 
const attachAttendanceToggleListeners = () => {
    document.querySelectorAll('.toggle-attendance-btn').forEach(button => {
        button.onclick = (event) => {
            const id = event.currentTarget.dataset.id;
            toggleAttendanceStatus(id);
        };
    });
};

/**
 * Custom form validation check.
 * @param {HTMLFormElement} form - The form element.
 * @returns {boolean} True if the form is valid, false otherwise.
 */
const validateForm = (form) => {
    let isValid = true;

    // Check Bootstrap's native validity
    if (!form.checkValidity()) {
        isValid = false;
    }

    // Apply Bootstrap's validation styles
    form.classList.add('was-validated');
    
    // Additional custom validation for Email format (optional, built into type="email")
    const emailInput = document.getElementById('email');
    if (!/\S+@\S+\.\S+/.test(emailInput.value)) {
        emailInput.setCustomValidity("Invalid email format.");
    } else {
        emailInput.setCustomValidity(""); // Clear custom validation error
    }

    // Re-check validity after setting custom validity
    if (!form.checkValidity()) {
        isValid = false;
    }

    return isValid;
};

/**
 * Handles the registration form submission.
 */
registrationForm.onsubmit = (event) => {
    event.preventDefault(); // Stop default form submission

    if (!validateForm(registrationForm)) {
        // Form is invalid, stop here. Validation messages are now visible.
        return;
    }

    // 1. Collect Data
    const newParticipant = {
        id: generateId(),
        name: document.getElementById('name').value.trim(),
        email: document.getElementById('email').value.trim(),
        organization: document.getElementById('organization').value.trim(),
        session: document.getElementById('session').value,
        attendance: 'Absent', // Default status
        registeredAt: new Date().toISOString()
    };

    // 2. Store Data
    const participants = getParticipants();
    participants.push(newParticipant);
    saveParticipants(participants);

    // 3. Update UI
    renderParticipants(); // Update table and summary

    // 4. Reset Form
    registrationForm.reset();
    registrationForm.classList.remove('was-validated'); // Remove validation styles
};

/**
 * (Optional Enhancement) Exports the data to a CSV file.
 */
const exportToCsv = () => {
    const participants = getParticipants();
    if (participants.length === 0) return;

    // Define CSV header
    const headers = ["ID", "Name", "Email", "Organization", "Session", "Attendance", "Registered At"];
    const csvRows = [];
    csvRows.push(headers.join(','));

    // Map participant objects to CSV rows
    for (const p of participants) {
        const row = [
            "${p.id}", // ID in quotes to handle potential non-numeric data
            "${p.name.replace(/"/g, '""')}", // Handle quotes in name
            "${p.email}",
            "${p.organization.replace(/"/g, '""')}",
            "${p.session}",
            p.attendance,
            p.registeredAt
        ];
        csvRows.push(row.join(','));
    }

    // Create a Blob and trigger the download
    const csvString = csvRows.join('\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', EventAttendance_${new Date().toLocaleDateString()}.csv);
    link.click();
};

// --- Initialization ---

/**
 * Function to run when the page first loads.
 */
const init = () => {
    renderParticipants();
    exportCsvBtn.addEventListener('click', exportToCsv);
};

// Run the initialization
document.addEventListener('DOMContentLoaded', init);
