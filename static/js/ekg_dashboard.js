<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Realtime EKG Monitor</title>
    <script src="https://cdn.tailwindcss.com"></script>

    <style>
        body {
            background: #f4f7f9;
        }

        #ekgCanvas {
            border-radius: 12px;
            border: 3px solid #e91e63;
            background: white;
        }

        /* Status lampu indikator */
        #status-dot.active { background: #4ade80; }
        #status-dot.inactive { background: #f87171; }
    </style>
</head>

<body class="p-8">

    <h1 class="text-4xl font-bold mb-6 text-gray-800">Realtime EKG Monitor</h1>

    <!-- STATUS SENSOR -->
    <div class="flex items-center mb-6">
        <div id="status-dot" class="w-4 h-4 rounded-full mr-3 active"></div>
        <span id="status-label" class="text-xl text-green-300">Aktif</span>
    </div>

    <!-- CANVAS EKG -->
    <div class="w-full mb-8">
        <canvas id="ekgCanvas"></canvas>
    </div>

    <!-- DATA TERAKHIR -->
    <div id="current-data" class="text-xl font-semibold mb-6">
        Data Terakhir: -
    </div>

    <!-- CARD ADVICE -->
    <div id="advice-card" class="bg-white p-6 rounded-xl shadow-xl border-l-4 border-gray-400 mb-8">
        <div id="advice-content">
            <p class="text-xl font-bold text-gray-700">Loading…</p>
            <p class="text-base text-gray-600">Menunggu data pertama.</p>
        </div>
    </div>

    <!-- RIWAYAT DATA -->
    <div class="bg-white shadow-lg rounded-xl overflow-hidden mb-8">
        <table class="min-w-full text-left">
            <thead class="bg-gray-200">
                <tr>
                    <th class="px-6 py-3 font-semibold">Waktu</th>
                    <th class="px-6 py-3 font-semibold">BPM</th>
                    <th class="px-6 py-3 font-semibold">Status</th>
                    <th class="px-6 py-3 font-semibold">Sensor</th>
                </tr>
            </thead>
            <tbody id="history-table-body"></tbody>
        </table>
    </div>

    <!-- TOMBOL -->
    <button id="toggle-sensor-button"
            class="bg-red-500 text-white px-6 py-3 rounded-xl shadow-md">
        Hentikan Monitoring
    </button>

    <!-- SCRIPT EKG -->
    <script>
document.addEventListener('DOMContentLoaded', () => {

    /* ===========================================================
       REFERENSI ELEMEN
    ============================================================ */
    const statusDot = document.getElementById('status-dot');
    const statusLabel = document.getElementById('status-label');
    const historyTableBody = document.getElementById('history-table-body');
    const currentDataDisplay = document.getElementById('current-data');
    const adviceCard = document.getElementById('advice-card');
    const adviceContent = document.getElementById('advice-content');
    const toggleSensorButton = document.getElementById('toggle-sensor-button');

    const canvas = document.getElementById('ekgCanvas');
    const ctx = canvas.getContext('2d');

    /* ===========================================================
       SETTING CANVAS
    ============================================================ */
    canvas.style.width = "100%";      // tambahan kamu minta
    canvas.style.maxWidth = "1000px"; // tambahan kamu minta

    let animationFrameId = null;
    let currentBPM = 0;
    let currentHeartZone = { zone: 'inactive', text: 'Tidak Aktif' };
    let isActive = true;
    let autoUpdateTimeoutId = null;

    const CANVAS_HEIGHT = 300;
    const GRID_SIZE_SMALL = 6;
    const GRID_SIZE_LARGE = GRID_SIZE_SMALL * 5;
    const Y_CENTER = CANVAS_HEIGHT / 2;

    function setCanvasSize() {
        const container = canvas.parentElement;
        const width = container.offsetWidth || 800;

        canvas.width = width;
        canvas.height = CANVAS_HEIGHT;

        drawGrid();
    }

    window.addEventListener('resize', setCanvasSize);
    setCanvasSize();

    /* ===========================================================
       GRID EKG
    ============================================================ */
    function drawGrid() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        ctx.strokeStyle = "#f9d1dc";
        ctx.lineWidth = 0.4;

        for (let x = 0; x < canvas.width; x += GRID_SIZE_SMALL) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, canvas.height);
            ctx.stroke();
        }

        for (let y = 0; y < canvas.height; y += GRID_SIZE_SMALL) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(canvas.width, y);
            ctx.stroke();
        }

        ctx.strokeStyle = "#e91e63";
        ctx.lineWidth = 1;

        for (let x = 0; x < canvas.width; x += GRID_SIZE_LARGE) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, canvas.height);
            ctx.stroke();
        }

        for (let y = 0; y < canvas.height; y += GRID_SIZE_LARGE) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(canvas.width, y);
            ctx.stroke();
        }
    }

    /* ===========================================================
       BENTUK GELOMBANG EKG
    ============================================================ */
    function getEKGValue(progress, zone) {
        if (zone === "inactive" || currentBPM === 0) return Y_CENTER;

        let pStart = 0.05, pEnd = 0.15;
        let qrsStart = 0.20, qrsEnd = 0.30;
        let tStart = 0.40, tEnd = 0.60;

        let pAmp = CANVAS_HEIGHT * 0.05;
        let rAmp = CANVAS_HEIGHT * 0.45;
        let qAmp = rAmp * 0.2;
        let sAmp = rAmp * 0.3;
        let tAmp = CANVAS_HEIGHT * 0.15;

        if (zone === "tachycardia") qrsEnd = 0.28;
        if (zone === "bradycardia") pAmp *= 1.2;

        if (progress >= pStart && progress < pEnd) {
            const p = (progress - pStart) / (pEnd - pStart);
            return Y_CENTER - Math.sin(p * Math.PI) * pAmp;
        }

        if (progress >= qrsStart && progress < qrsEnd) {
            const d = qrsEnd - qrsStart;
            const r = progress - qrsStart;

            if (r / d < 0.25) return Y_CENTER + qAmp * (r / (d * 0.25));
            if (r / d < 0.5) return Y_CENTER - rAmp + rAmp * ((r / d - 0.25) / 0.25);
            return Y_CENTER + sAmp * ((r / d - 0.5) / 0.5);
        }

        if (progress >= tStart && progress < tEnd) {
            const t = (progress - tStart) / (tEnd - tStart);
            return Y_CENTER - Math.sin(t * Math.PI) * tAmp;
        }

        return Y_CENTER;
    }

    /* ===========================================================
       ANIMASI EKG
    ============================================================ */
    function animateEKG(timestamp) {
        drawGrid();

        if (!isActive || currentBPM === 0) {
            ctx.strokeStyle = "#000";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, Y_CENTER);
            ctx.lineTo(canvas.width, Y_CENTER);
            ctx.stroke();

            animationFrameId = requestAnimationFrame(animateEKG);
            return;
        }

        const timePerBeat = (60 / currentBPM) * 1000;

        ctx.strokeStyle = "#000";
        ctx.lineWidth = 2;

        ctx.beginPath();
        ctx.moveTo(0, Y_CENTER);

        for (let x = 0; x < canvas.width; x++) {
            const totalMs = (timestamp + x * 3) * 0.9;
            const cycle = totalMs % timePerBeat;
            const progress = cycle / timePerBeat;
            ctx.lineTo(x, getEKGValue(progress, currentHeartZone.zone));
        }

        ctx.stroke();

        animationFrameId = requestAnimationFrame(animateEKG);
    }

    /* ===========================================================
       FETCH DATA FLASK
    ============================================================ */
    async function fetchEKGData() {
        try {
            const res = await fetch('/api/ekg');
            return await res.json();
        } catch {
            return {
                bpm: currentBPM,
                status: currentHeartZone.zone,
                status_text: currentHeartZone.text,
                timestamp: Date.now() / 1000,
                error: true
            };
        }
    }

    /* ===========================================================
       UPDATE STATUS
    ============================================================ */
    function updateStatus(active) {
        statusDot.classList.remove('active', 'inactive');
        statusLabel.classList.remove('text-green-300', 'text-red-300');

        if (active) {
            statusDot.classList.add('active');
            statusLabel.textContent = "Aktif";
            statusLabel.classList.add('text-green-300');

            toggleSensorButton.textContent = "Hentikan Monitoring";
            toggleSensorButton.classList.replace('bg-green-500', 'bg-red-500');
        } else {
            statusDot.classList.add('inactive');
            statusLabel.textContent = "Tidak Aktif";
            statusLabel.classList.add('text-red-300');

            toggleSensorButton.textContent = "Mulai Monitoring";
            toggleSensorButton.classList.replace('bg-red-500', 'bg-green-500');
        }
    }

    /* ===========================================================
       CARD ADVICE
    ============================================================ */
    function updateAdvice(bpm, zone) {
        let title, msg, border, text;

        if (zone.zone === "tachycardia") {
            title = "PERINGATAN: Tachycardia";
            msg = "Detak jantung terlalu cepat. Periksa kondisi pasien.";
            border = "border-red-600"; text = "text-red-700";
        } 

        else if (zone.zone === "bradycardia") {
            title = "Bradycardia (Detak Lambat)";
            msg = "Pantau kondisi pasien.";
            border = "border-blue-700"; text = "text-blue-700";
        }

        else if (zone.zone === "inactive" || bpm === 0) {
            title = "Sensor Tidak Aktif";
            msg = "Tekan tombol untuk memulai monitoring.";
            border = "border-gray-400"; text = "text-gray-700";
        }

        else {
            title = "Normal";
            msg = "Detak jantung berada pada tingkat yang sehat.";
            border = "border-green-500"; text = "text-green-700";
        }

        adviceCard.className = `bg-white p-6 rounded-xl shadow-xl mb-8 border-l-4 ${border}`;
        adviceContent.innerHTML = `
            <p class="text-xl font-bold ${text} mb-2">${title}</p>
            <p class="text-base text-gray-700">${msg}</p>
        `;
    }

    /* ===========================================================
       TAMBAHKAN DATA KE TABEL
    ============================================================ */
    async function addDataPoint() {
        if (!isActive) return;

        const data = await fetchEKGData();
        currentBPM = data.bpm;
        currentHeartZone = { zone: data.status, text: data.status_text };

        updateAdvice(currentBPM, currentHeartZone);

        const t = new Date(data.timestamp * 1000).toLocaleTimeString('id-ID');
        currentDataDisplay.innerHTML = `Data Terakhir: <b>${currentBPM} BPM</b> (${data.status_text})`;

        if (historyTableBody.children.length > 10)
            historyTableBody.removeChild(historyTableBody.lastChild);

        const row = document.createElement("tr");
        row.innerHTML = `
            <td class="px-6 py-4">${t}</td>
            <td class="px-6 py-4 font-bold">${currentBPM}</td>
            <td class="px-6 py-4">${data.status_text}</td>
            <td class="px-6 py-4">Aktif</td>
        `;
        historyTableBody.prepend(row);
    }

    /* ===========================================================
       AUTO UPDATE DATA
    ============================================================ */
    function autoDataUpdate() {
        if (isActive) addDataPoint();
        autoUpdateTimeoutId = setTimeout(autoDataUpdate, 3000);
    }

    /* ===========================================================
       TOGGLE SENSOR
    ============================================================ */
    function toggleSensor() {
        isActive = !isActive;
        updateStatus(isActive);

        if (isActive) {
            addDataPoint();
            autoDataUpdate();
            if (!animationFrameId)
                requestAnimationFrame(animateEKG);
        } else {
            clearTimeout(autoUpdateTimeoutId);
            currentBPM = 0;
            currentHeartZone = { zone: "inactive", text: "Tidak Aktif" };
        }
    }

    toggleSensorButton.addEventListener("click", toggleSensor);

    /* ===========================================================
       MULAI SISTEM
    ============================================================ */
    updateStatus(true);
    addDataPoint();
    autoDataUpdate();
    animationFrameId = requestAnimationFrame(animateEKG);

});
    </script>

</body>
</html>
