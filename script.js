// Data storage
let analysisHistory = JSON.parse(localStorage.getItem('microplasticHistory')) || [];

// DOM Content Loaded
document.addEventListener('DOMContentLoaded', function() {
    
    // Load history jika ada
    loadHistory();
    
    window.goToInput = function() {
        document.getElementById('home').classList.add('hidden');
        document.getElementById('inputSection').classList.remove('hidden');
    }
    
    window.goBack = function() {
        document.getElementById('inputSection').classList.add('hidden');
        document.getElementById('resultSection').classList.add('hidden');
        document.getElementById('home').classList.remove('hidden');
        document.getElementById('waterForm').reset();
    }
    
    // Event Listeners
    document.getElementById('enterBtn')?.addEventListener('click', goToInput);
    
    const waterForm = document.getElementById('waterForm');
    if (waterForm) {
        waterForm.addEventListener('submit', function(e) {
            e.preventDefault();
            analyzeWater();
        });
    }
});

function analyzeWater() {
    const btn = document.querySelector('.analyze-btn');
    const loader = btn.querySelector('.loader');
    const text = btn.querySelector('span');
    
    loader.classList.remove('hidden');
    text.textContent = 'Menganalisis...';
    btn.disabled = true;
    
    setTimeout(() => {
        showResults();
        loader.classList.add('hidden');
        text.textContent = 'Analisis Lagi';
        btn.disabled = false;
    }, 2000);
}

function showResults() {
    const formData = {
        volume: parseFloat(document.getElementById('volume').value) || 0,
        turbidity: parseFloat(document.getElementById('turbidity').value) || 0,
        ph: parseFloat(document.getElementById('ph').value) || 0,
        temperature: parseFloat(document.getElementById('temperature').value) || 0,
        location: document.getElementById('location').value || 'Tidak diketahui',
        timestamp: new Date().toLocaleString('id-ID')
    };
    
    // Hitung skor
    let score = 0;
    score += formData.turbidity * 2;
    if (formData.ph < 6.5 || formData.ph > 8.5) score += 20;
    if (formData.temperature > 30) score += 15;
    
    const microplasticLevel = Math.min((score * 0.15).toFixed(2), 5.0);
    const riskLevel = microplasticLevel < 1 ? 'Aman' : 
                     microplasticLevel < 3 ? 'Peringatan' : 'Bahaya';
    const riskClass = microplasticLevel < 1 ? 'safe' : 
                     microplasticLevel < 3 ? 'warning' : 'danger';
    
    // SIMPAN KE LOCAL STORAGE
    const analysisData = {
        id: Date.now(),
        ...formData,
        microplasticLevel,
        riskLevel,
        riskClass,
        score
    };
    
    analysisHistory.unshift(analysisData); // Tambah di awal
    analysisHistory = analysisHistory.slice(0, 50); // Max 50 data
    localStorage.setItem('microplasticHistory', JSON.stringify(analysisHistory));
    
    // Tampilkan hasil
    displayResult(analysisData);
    
    // Navigasi
    document.getElementById('inputSection').classList.add('hidden');
    document.getElementById('resultSection').classList.remove('hidden');
}

function displayResult(data) {
    const resultCard = document.getElementById('resultCard');
    resultCard.innerHTML = `
        <div style="text-align: center; margin-bottom: 2rem;">
            <h3>📊 Hasil Analisis ${data.location}</h3>
            <div class="microplastic-level">${data.microplasticLevel} partikel/L</div>
            <div class="risk-indicator ${data.riskClass}">${data.riskLevel}</div>
            <small style="color: #64748b;">${data.timestamp}</small>
        </div>
        
        <div style="background: #f8fafc; padding: 1.5rem; border-radius: 12px; margin: 1.5rem 0;">
            <h4>📋 Data Sampel:</h4>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 1rem; font-size: 0.95rem;">
                <div><strong>💧 Volume:</strong> ${data.volume} ml</div>
                <div><strong>☁️ Kekeruhan:</strong> ${data.turbidity} NTU</div>
                <div><strong>🧪 pH:</strong> ${data.ph}</div>
                <div><strong>🌡️️ Suhu:</strong> ${data.temperature}°C</div>
            </div>
        </div>
        
        <div class="action-buttons" style="display: flex; gap: 1rem; justify-content: center; flex-wrap: wrap; margin: 2rem 0;">
            <button onclick="downloadPDF('${data.id}')" class="action-btn pdf-btn">
                📄 Download PDF
            </button>
            <button onclick="downloadCSV()" class="action-btn csv-btn">
                📊 Semua Data CSV
            </button>
            <button onclick="viewHistory()" class="action-btn history-btn">
                📈 Riwayat ( ${analysisHistory.length} )
            </button>
        </div>
        
        <div class="recommendations">
            <h4>💡 Rekomendasi:</h4>
            <ul>
                <li>${data.riskLevel === 'Aman' ? '✅ Air aman dikonsumsi' : '🚰 Gunakan filter mikro'}</li>
                <li>🔥 Rebus 1-2 menit kurangi 90% mikroplastik</li>
                <li>♻️ Pakai wadah kaca/steel bukan plastik</li>
            </ul>
        </div>
    `;
}

function loadHistory() {
    if (analysisHistory.length > 0) {
        console.log(`📊 ${analysisHistory.length} data tersimpan di localStorage`);
    }
}

// DOWNLOAD PDF
function downloadPDF(id) {
    const data = analysisHistory.find(h => h.id == id);
    if (!data) return;
    
    const pdfContent = `
Mikroplastik Air Minum - HASIL ANALISIS

Lokasi: ${data.location}
Tanggal: ${data.timestamp}

📊 HASIL:
Kadar Mikroplastik: ${data.microplasticLevel} partikel/L
Status: ${data.riskLevel}

📋 PARAMETER:
Volume: ${data.volume} ml
Kekeruhan: ${data.turbidity} NTU
pH: ${data.ph}
Suhu: ${data.temperature}°C

REKOMENDASI:
${data.riskLevel === 'Aman' ? 'Air aman untuk dikonsumsi' : 'Gunakan filter + rebus air'}
    `.trim();
    
    const blob = new Blob([pdfContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analisis_${data.location}_${data.timestamp}.txt`;
    a.click();
    URL.revokeObjectURL(url);
}

// DOWNLOAD CSV SEMUA DATA
function downloadCSV() {
    if (analysisHistory.length === 0) {
        alert('Belum ada data analisis!');
        return;
    }
    
    const headers = 'ID,Lokasi,Tanggal,Mikroplastik,Risk,Volume,Turbidity,pH,Suhu\n';
    const csvContent = headers + 
        analysisHistory.map(h => 
            `${h.id},"${h.location}",${h.timestamp},${h.microplasticLevel},${h.riskLevel},${h.volume},${h.turbidity},${h.ph},${h.temperature}`
        ).join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `riwayat_mikroplastik_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
}

// TAMPILKAN RIWAYAT
function viewHistory() {
    if (analysisHistory.length === 0) {
        alert('Belum ada riwayat analisis!');
        return;
    }
    
    let historyHtml = '<div style="max-height: 400px; overflow-y: auto;">';
    analysisHistory.slice(0, 10).forEach((data, index) => {
        historyHtml += `
            <div style="padding: 1rem; border-bottom: 1px solid #eee; display: flex; justify-content: space-between; align-items: center;">
                <div>
                    <strong>${data.location}</strong><br>
                    <small>${data.timestamp}</small>
                </div>
                <div style="text-align: right;">
                    <span class="microplastic-level">${data.microplasticLevel} p/L</span><br>
                    <span class="risk-indicator ${data.riskClass}">${data.riskLevel}</span>
                </div>
            </div>
        `;
    });
    historyHtml += '</div>';
    
    alert(`📈 RIWAYAT ANALISIS TERAKHIR (${analysisHistory.length} total):\n\n${historyHtml}`);
}

// HAPUS SEMUA DATA (untuk testing)
window.clearHistory = function() {
    if (confirm('Hapus semua riwayat analisis?')) {
        localStorage.removeItem('microplasticHistory');
        analysisHistory = [];
        alert('✅ Riwayat dihapus!');
    }
}