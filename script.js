// ==============================================================================
// ⚠️ GANTI DENGAN URL WEB APP ANDA DI SINI
// ==============================================================================
const WEB_APP_URL = "https://script.google.com/macros/s/AKfycbzu0pTBzclS6g68N9NDnY4KoCbgw39ZTNp3nWAShzEAltH-HANBOjLMAljBAarG3g6Y/exec"; 
// ==============================================================================


// --- Inisialisasi dan Navigasi Halaman ---
const navCreate = document.getElementById('navCreate');
const navHistory = document.getElementById('navHistory');
const viewCreate = document.getElementById('viewCreate');
const viewHistory = document.getElementById('viewHistory');

// Event Listener untuk navigasi
navCreate.addEventListener('click', () => switchView('create'));
navHistory.addEventListener('click', () => switchView('history'));

function switchView(view) {
    document.querySelectorAll('.content-view').forEach(v => v.classList.remove('active'));
    document.querySelectorAll('nav button').forEach(b => b.classList.remove('active'));

    if (view === 'create') {
        viewCreate.classList.add('active');
        navCreate.classList.add('active');
    } else if (view === 'history') {
        viewHistory.classList.add('active');
        navHistory.classList.add('active');
        loadHistoryData(); 
    }
}


// --- 1. Fungsi CREATE (Pengiriman Formulir Baru) ---
document.getElementById('kendalaForm').addEventListener('submit', function(e) {
    e.preventDefault();
    const form = e.target;
    const formData = new FormData(form);
    const submitButton = document.getElementById('submitButton');
    const messageElement = document.getElementById('responseMessage');

    formData.append('action', 'create'); 
    const urlEncodedData = new URLSearchParams(formData).toString();
    
    submitButton.disabled = true;
    submitButton.textContent = '⏳ Sedang Mengirim...';
    messageElement.textContent = '';
    messageElement.className = 'message-area';

    fetch(WEB_APP_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: urlEncodedData 
    })
    .then(response => response.json())
    .then(data => {
        if (data.result === "success") {
            messageElement.textContent = '✅ Data berhasil disimpan di Google Sheets!';
            messageElement.classList.add('success');
            form.reset(); 
        } else {
            messageElement.textContent = `❌ Terjadi kesalahan: ${data.message || 'Gagal mengirim data.'}`;
            messageElement.classList.add('error');
        }
    })
    .catch(error => {
        messageElement.textContent = '❌ Gagal terhubung ke Apps Script.';
        messageElement.classList.add('error');
    })
    .finally(() => {
        submitButton.disabled = false;
        submitButton.textContent = 'Kirim Kendala';
    });
});


// --- 2. Fungsi READ (Memuat Data Histori ke Tabel) ---
function loadHistoryData() {
    const tableBody = document.querySelector('#historyTable tbody');
    const statusElement = document.getElementById('historyStatus');
    tableBody.innerHTML = '';
    
    statusElement.textContent = 'Memuat data...';
    statusElement.classList.remove('error', 'success');
    statusElement.classList.add('loading');

    fetch(`${WEB_APP_URL}?action=readAll`)
        .then(response => response.json())
        .then(data => {
            if (data.length === 0) {
                statusElement.textContent = 'Tidak ada data histori yang ditemukan.';
                statusElement.classList.add('success');
            } else {
                statusElement.textContent = 'Data berhasil dimuat.';
                statusElement.classList.add('success');
                renderTable(data);
            }
        })
        .catch(error => {
            statusElement.textContent = `❌ Gagal memuat data: ${error.message || 'Cek koneksi atau URL Apps Script.'}`;
            statusElement.classList.add('error');
            console.error("Fetch Error:", error);
        });
}

function renderTable(data) {
    const tableBody = document.querySelector('#historyTable tbody');
    tableBody.innerHTML = ''; 

    data.reverse().forEach(record => { 
        const row = tableBody.insertRow();
        row.dataset.rowId = record.rowId;

        row.insertCell().textContent = record.rowId;
        
        const dateOptions = { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' };
        let timestamp = new Date(record.Timestamp);
        let formattedTime = isNaN(timestamp) ? record.Timestamp : timestamp.toLocaleString('id-ID', dateOptions);
        
        row.insertCell().textContent = formattedTime; 
        
        row.insertCell().textContent = record.Username;
        row.insertCell().textContent = record.Kendala;
        row.insertCell().textContent = record.Keterangan.length > 50 ? record.Keterangan.substring(0, 50) + '...' : record.Keterangan; 

        const actionCell = row.insertCell();
        
        const editBtn = document.createElement('button');
        editBtn.textContent = 'Edit';
        editBtn.classList.add('action-btn', 'edit-btn');
        editBtn.onclick = () => openEditModal(record); // Memanggil fungsi modal
        
        const deleteBtn = document.createElement('button');
        deleteBtn.textContent = 'Hapus';
        deleteBtn.classList.add('action-btn', 'delete-btn');
        deleteBtn.onclick = () => deleteRecord(record.rowId); // Memanggil fungsi delete

        actionCell.appendChild(editBtn);
        actionCell.appendChild(deleteBtn);
    });
}


// --- 3. Fungsi DELETE (Bagian dari CRUD) ---
function deleteRecord(rowId) {
    if (!confirm(`Apakah Anda yakin ingin menghapus data baris ID ${rowId} ini? Data akan hilang dari Google Sheets.`)) {
        return;
    }

    const formData = new FormData();
    formData.append('action', 'delete');
    formData.append('rowId', rowId);

    const urlEncodedData = new URLSearchParams(formData).toString();

    fetch(WEB_APP_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: urlEncodedData 
    })
    .then(response => response.json())
    .then(data => {
        if (data.result === "success") {
            alert(`✅ Data ID ${rowId} berhasil dihapus.`);
            loadHistoryData(); // Muat ulang tabel setelah penghapusan
        } else {
            alert(`❌ Gagal menghapus: ${data.message || 'Terjadi kesalahan pada Apps Script.'}`);
        }
    })
    .catch(error => {
        alert('❌ Kesalahan jaringan saat menghapus.');
        console.error("Delete Error:", error);
    });
}


// --- 4. Logika Modal Edit (UPDATE) ---
function createEditModal() {
    // Membuat elemen modal HTML secara dinamis jika belum ada
    let modal = document.getElementById('editModal');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'editModal';
    modal.classList.add('modal');
    modal.innerHTML = `
        <div class="modal-content">
            <span class="close-btn">&times;</span>
            <h2>Edit Data Kendala</h2>
            <form id="editForm">
                <input type="hidden" id="edit-rowId" name="rowId">
                <div class="form-group">
                    <label>ID Baris (Tidak Dapat Diubah):</label>
                    <input type="text" id="edit-display-rowId" disabled>
                </div>
                <div class="form-group">
                    <label for="edit-username">Username:</label>
                    <input type="text" id="edit-username" name="username" required>
                </div>
                <div class="form-group">
                    <label for="edit-kendala">Kategori Kendala:</label>
                    <select id="edit-kendala" name="kendala" required>
                        <option value="Bug Tampilan (UI)">Bug Tampilan (UI)</option>
                        <option value="Error Logika (Fungsi)">Error Logika (Fungsi)</option>
                        <option value="Permintaan Fitur Baru">Permintaan Fitur Baru</option>
                        <option value="Lainnya">Lainnya</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="edit-keterangan">Keterangan Detail:</label>
                    <textarea id="edit-keterangan" name="keterangan" rows="6" required></textarea>
                </div>
                <button type="submit">Simpan Perubahan</button>
            </form>
            <p id="edit-message" class="message-area"></p>
        </div>
    `;
    document.body.appendChild(modal);

    // Menutup modal
    document.querySelector('.close-btn').onclick = () => modal.style.display = "none";
    window.onclick = (event) => {
        if (event.target == modal) modal.style.display = "none";
    };

    // Event Listener untuk submit form Edit
    document.getElementById('editForm').addEventListener('submit', handleEditSubmit);
    return modal;
}

function openEditModal(record) {
    const modal = createEditModal();
    
    // Isi formulir modal dengan data dari record
    document.getElementById('edit-rowId').value = record.rowId;
    document.getElementById('edit-display-rowId').value = record.rowId;
    document.getElementById('edit-username').value = record.Username;
    // Set opsi dropdown
    document.getElementById('edit-kendala').value = record.Kendala; 
    document.getElementById('edit-keterangan').value = record.Keterangan;
    document.getElementById('edit-message').textContent = '';

    modal.style.display = "block";
}

function handleEditSubmit(e) {
    e.preventDefault();
    
    const form = e.target;
    const formData = new FormData(form);
    const messageElement = document.getElementById('edit-message');

    // Tambahkan action 'update'
    formData.append('action', 'update'); 
    
    const urlEncodedData = new URLSearchParams(formData).toString();

    messageElement.textContent = '⏳ Sedang Menyimpan...';
    messageElement.classList.remove('success', 'error');

    fetch(WEB_APP_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: urlEncodedData 
    })
    .then(response => response.json())
    .then(data => {
        if (data.result === "success") {
            messageElement.textContent = '✅ Data berhasil diperbarui!';
            messageElement.classList.add('success');
            loadHistoryData(); 
            // Tutup modal setelah jeda singkat
            setTimeout(() => document.getElementById('editModal').style.display = "none", 1500); 
        } else {
            messageElement.textContent = `❌ Gagal update: ${data.message || 'Terjadi kesalahan pada Apps Script.'}`;
            messageElement.classList.add('error');
        }
    })
    .catch(error => {
        messageElement.textContent = '❌ Kesalahan jaringan saat update.';
        messageElement.classList.add('error');
    });
}