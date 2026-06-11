const storageMembersKey = 'membership_members';
const storageAttendanceKey = 'membership_attendance';
let members = [];
let attendanceLogs = [];
let editingMemberId = null;

const countTotalEl = document.getElementById('countTotal');
const countActiveEl = document.getElementById('countActive');
const countExpiredEl = document.getElementById('countExpired');
const memberForm = document.getElementById('memberForm');
const inputName = document.getElementById('inputName');
const inputWhatsapp = document.getElementById('inputWhatsapp');
const inputPackage = document.getElementById('inputPackage');
const inputExpiredDate = document.getElementById('inputExpiredDate');
const inputStatus = document.getElementById('inputStatus');
const btnSubmitForm = document.getElementById('btnSubmitForm');
const btnCancelEdit = document.getElementById('btnCancelEdit');
const searchInput = document.getElementById('searchInput');
const statusFilter = document.getElementById('statusFilter');
const memberTableBody = document.getElementById('memberTableBody');
const scanInput = document.getElementById('scanInput');
const scanButton = document.getElementById('scanButton');
const scanFeedback = document.getElementById('scanFeedback');
const attendanceLogBody = document.getElementById('attendanceLogBody');
const qrModalOverlay = document.getElementById('qrModalOverlay');
const btnCloseQrModal = document.getElementById('btnCloseQrModal');
const modalMemberName = document.getElementById('modalMemberName');
const modalMemberId = document.getElementById('modalMemberId');
const modalMemberPackage = document.getElementById('modalMemberPackage');
const modalMemberStatus = document.getElementById('modalMemberStatus');
const modalMemberExpired = document.getElementById('modalMemberExpired');
const qrModalCode = document.getElementById('qrModalCode');

function loadStorage() {
    const membersData = localStorage.getItem(storageMembersKey);
    const attendanceData = localStorage.getItem(storageAttendanceKey);
    members = membersData ? JSON.parse(membersData) : [];
    attendanceLogs = attendanceData ? JSON.parse(attendanceData) : [];
    if (!members.length) {
        members = [
            { id: 'MB-1001', fullName: 'Aditya Pratama', whatsapp: '6281234567890', packageName: 'Premium Enterprise', expiredDate: '2026-08-24', status: 'Aktif' },
            { id: 'MB-1002', fullName: 'Rina Kusuma', whatsapp: '6289988776655', packageName: 'VIP Executive', expiredDate: '2026-05-12', status: 'Expired' },
            { id: 'MB-1003', fullName: 'Farhan Reynaldi', whatsapp: '6285711223344', packageName: 'Basic Starter', expiredDate: '2026-07-01', status: 'Aktif' }
        ];
        saveMembers();
    }
}

function saveMembers() {
    localStorage.setItem(storageMembersKey, JSON.stringify(members));
}

function saveAttendance() {
    localStorage.setItem(storageAttendanceKey, JSON.stringify(attendanceLogs));
}

function todayDate() {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${now.getFullYear()}-${month}-${day}`;
}

function formatDate(value) {
    const date = new Date(value);
    return date.toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric' });
}

function formatTime(date) {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
}

function enforceAutoStatusExpiry() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    let updated = false;
    members.forEach(member => {
        const expiryDate = new Date(member.expiredDate);
        expiryDate.setHours(0, 0, 0, 0);
        if (today > expiryDate && member.status !== 'Expired') {
            member.status = 'Expired';
            updated = true;
        }
    });
    if (updated) saveMembers();
}

function renderStats() {
    const total = members.length;
    const active = members.filter(member => member.status === 'Aktif').length;
    const expired = members.filter(member => member.status === 'Expired').length;
    countTotalEl.textContent = total;
    countActiveEl.textContent = active;
    countExpiredEl.textContent = expired;
}

function renderMemberTable() {
    const filterText = searchInput.value.trim().toLowerCase();
    const filterStatus = statusFilter.value;
    const filtered = members.filter(member => {
        const matchText = member.fullName.toLowerCase().includes(filterText) || member.packageName.toLowerCase().includes(filterText) || member.id.toLowerCase().includes(filterText);
        const matchStatus = filterStatus === 'Semua' || member.status === filterStatus;
        return matchText && matchStatus;
    });
    memberTableBody.innerHTML = '';
    if (!filtered.length) {
        memberTableBody.innerHTML = '<tr><td colspan="6" class="empty-row">Tidak ada member ditemukan.</td></tr>';
        return;
    }
    filtered.forEach(member => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>
                <div class="member-info">
                    <strong>${member.fullName}</strong>
                    <span class="member-subtext">WA: +${member.whatsapp}</span>
                </div>
            </td>
            <td>${member.packageName}</td>
            <td class="qr-cell"><div class="qr-container" id="qr-${member.id}" onclick="openQrModal('${member.id}')"></div></td>
            <td>${formatDate(member.expiredDate)}</td>
            <td><span class="badge ${member.status === 'Aktif' ? 'badge-active' : 'badge-expired'}">${member.status}</span></td>
            <td>
                <div class="action-group">
                    <button class="btn btn-secondary" type="button" onclick="sendWhatsAppCard('${member.id}')">Kirim Kartu WA</button>
                    <button class="btn btn-secondary" type="button" onclick="editMemberMode('${member.id}')">Edit</button>
                    <button class="btn btn-secondary" type="button" onclick="deleteMember('${member.id}')">Hapus</button>
                </div>
            </td>
        `;
        memberTableBody.appendChild(row);
    });
    setTimeout(() => {
        filtered.forEach(member => {
            const qrContainer = document.getElementById(`qr-${member.id}`);
            if (qrContainer) {
                generateMemberQRCode(member, qrContainer, 72);
            }
        });
    }, 0);
}

function renderAttendanceLog() {
    const today = todayDate();
    const todayLogs = attendanceLogs.filter(log => log.date === today).sort((a, b) => a.time.localeCompare(b.time));
    attendanceLogBody.innerHTML = '';
    if (!todayLogs.length) {
        attendanceLogBody.innerHTML = '<tr><td colspan="3" class="empty-row">Belum ada absensi hari ini.</td></tr>';
        return;
    }
    todayLogs.forEach(log => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${log.time}</td>
            <td>${log.fullName}</td>
            <td>${log.memberId}</td>
        `;
        attendanceLogBody.appendChild(row);
    });
}

function generateMemberQRCode(member, container, size) {
    container.innerHTML = '';
    new QRCode(container, {
        text: member.id,
        width: size,
        height: size,
        colorDark: '#0f172a',
        colorLight: '#f8fafc',
        correctLevel: QRCode.CorrectLevel.H
    });
}

function clearForm() {
    memberForm.reset();
    editingMemberId = null;
    btnSubmitForm.textContent = 'Simpan Member';
    btnCancelEdit.style.display = 'none';
}

function showScanFeedback(message, isSuccess) {
    scanFeedback.textContent = message;
    scanFeedback.classList.toggle('success', isSuccess);
    scanFeedback.classList.toggle('error', !isSuccess);
}

function handleFormSubmit(event) {
    event.preventDefault();
    const fullName = inputName.value.trim();
    const whatsapp = inputWhatsapp.value.trim().replace(/\D/g, '');
    const packageName = inputPackage.value.trim();
    const expiredDate = inputExpiredDate.value;
    const status = inputStatus.value;
    if (!fullName || !whatsapp || !packageName || !expiredDate) {
        alert('Lengkapi semua field sebelum menyimpan member.');
        return;
    }
    if (editingMemberId) {
        const index = members.findIndex(member => member.id === editingMemberId);
        if (index !== -1) {
            members[index] = { id: editingMemberId, fullName, whatsapp, packageName, expiredDate, status };
        }
    } else {
        const nextId = `MB-${Date.now()}`;
        members.push({ id: nextId, fullName, whatsapp, packageName, expiredDate, status });
    }
    saveMembers();
    enforceAutoStatusExpiry();
    renderStats();
    renderMemberTable();
    clearForm();
}

function editMemberMode(id) {
    const member = members.find(item => item.id === id);
    if (!member) return;
    editingMemberId = id;
    inputName.value = member.fullName;
    inputWhatsapp.value = member.whatsapp;
    inputPackage.value = member.packageName;
    inputExpiredDate.value = member.expiredDate;
    inputStatus.value = member.status;
    btnSubmitForm.textContent = 'Update Member';
    btnCancelEdit.style.display = 'inline-flex';
}

function deleteMember(id) {
    const member = members.find(item => item.id === id);
    if (!member) return;
    if (confirm(`Hapus member ${member.fullName} (${member.id})?`)) {
        members = members.filter(item => item.id !== id);
        saveMembers();
        renderStats();
        renderMemberTable();
    }
}

function openQrModal(id) {
    const member = members.find(item => item.id === id);
    if (!member) return;
    modalMemberName.textContent = member.fullName;
    modalMemberId.textContent = `ID: ${member.id}`;
    modalMemberPackage.textContent = member.packageName;
    modalMemberStatus.textContent = member.status;
    modalMemberExpired.textContent = formatDate(member.expiredDate);
    qrModalCode.innerHTML = '';
    new QRCode(qrModalCode, {
        text: member.id,
        width: 220,
        height: 220,
        colorDark: '#0f172a',
        colorLight: '#f8fafc',
        correctLevel: QRCode.CorrectLevel.H
    });
    qrModalOverlay.classList.remove('hidden');
    document.body.classList.add('modal-open');
}

function closeQrModal() {
    qrModalOverlay.classList.add('hidden');
    document.body.classList.remove('modal-open');
}

function sendWhatsAppCard(id) {
    const member = members.find(item => item.id === id);
    if (!member) return;
    if (!member.whatsapp) {
        alert('Nomor WhatsApp member tidak tersedia.');
        return;
    }
    const message = `Halo ${member.fullName}, berikut adalah Kartu Member Digital dan QR Code Absensi Anda: ID Member ${member.id}. Harap tunjukkan QR ini saat melakukan absensi.`;
    const url = `https://web.whatsapp.com/send?phone=${member.whatsapp}&text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
}

function processAttendance() {
    const inputValue = scanInput.value.trim();
    if (!inputValue) {
        showScanFeedback('Masukkan ID member untuk melakukan absensi.', false);
        return;
    }
    const normalizedId = inputValue.replace(/\s+/g, '').toUpperCase();
    const member = members.find(item => item.id.toUpperCase() === normalizedId);
    if (!member) {
        showScanFeedback('Member tidak ditemukan. Pastikan ID benar.', false);
        return;
    }
    if (member.status === 'Expired') {
        showScanFeedback('Member Expired! Harap Bayar Iuran.', false);
        return;
    }
    const date = todayDate();
    const existingLog = attendanceLogs.find(log => log.memberId === member.id && log.date === date);
    const now = new Date();
    const time = formatTime(now);
    if (existingLog) {
        showScanFeedback(`Absensi sudah tercatat untuk ${member.fullName} pada ${existingLog.time}.`, true);
        return;
    }
    attendanceLogs.push({ memberId: member.id, fullName: member.fullName, date, time });
    saveAttendance();
    renderAttendanceLog();
    showScanFeedback(`Absensi sukses: ${member.fullName} pada ${time}.`, true);
    scanInput.value = '';
}

function bindEvents() {
    memberForm.addEventListener('submit', handleFormSubmit);
    btnCancelEdit.addEventListener('click', clearForm);
    searchInput.addEventListener('input', renderMemberTable);
    statusFilter.addEventListener('change', renderMemberTable);
    scanButton.addEventListener('click', processAttendance);
    scanInput.addEventListener('keyup', event => {
        if (event.key === 'Enter') {
            processAttendance();
        }
    });
    btnCloseQrModal.addEventListener('click', closeQrModal);
    qrModalOverlay.addEventListener('click', event => {
        if (event.target === qrModalOverlay) {
            closeQrModal();
        }
    });
    window.sendWhatsAppCard = sendWhatsAppCard;
    window.editMemberMode = editMemberMode;
    window.deleteMember = deleteMember;
    window.openQrModal = openQrModal;
}

function initializeApp() {
    loadStorage();
    enforceAutoStatusExpiry();
    renderStats();
    renderMemberTable();
    renderAttendanceLog();
    bindEvents();
}

document.addEventListener('DOMContentLoaded', initializeApp);
