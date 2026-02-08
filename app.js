const canvas = document.getElementById('gaugeCanvas');
const ctx = canvas.getContext('2d');
const dbDisplay = document.getElementById('dbDisplay');
const maxDbDisplay = document.getElementById('maxDb');
const avgDbDisplay = document.getElementById('avgDb');
const startBtn = document.getElementById('startBtn');
const resetBtn = document.getElementById('resetBtn');
const alertBox = document.getElementById('alertBox');

let audioContext;
let analyser;
let microphone;
let dataArray;
let animationId;

let currentDb = 0;
let smoothedDb = 0;
let maxDb = 0;
let totalDb = 0;
let dbCount = 0;

// Gauge Constants
const centerX = canvas.width / 2;
const centerY = canvas.height / 2;
const radius = 150;
const startAngle = 0.75 * Math.PI;
const endAngle = 2.25 * Math.PI;

function drawGauge() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw Background Arcs (Zones)
    const zones = [
        { start: 0, end: 30, color: '#00a8ff' }, // Tranquilo
        { start: 30, end: 65, color: '#4cd137' }, // Discurso
        { start: 65, end: 100, color: '#fbc531' }, // Ruido
        { start: 100, end: 120, color: '#e84118' } // Peligro
    ];

    zones.forEach(zone => {
        const s = startAngle + (zone.start / 120) * (endAngle - startAngle);
        const e = startAngle + (zone.end / 120) * (endAngle - startAngle);
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, s, e);
        ctx.strokeStyle = zone.color;
        ctx.lineWidth = 20;
        ctx.stroke();
    });

    // Draw Ticks
    ctx.strokeStyle = '#ffffff33';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 120; i += 10) {
        const angle = startAngle + (i / 120) * (endAngle - startAngle);
        const xStart = centerX + Math.cos(angle) * (radius - 10);
        const yStart = centerY + Math.sin(angle) * (radius - 10);
        const xEnd = centerX + Math.cos(angle) * (radius + 10);
        const yEnd = centerY + Math.sin(angle) * (radius + 10);
        ctx.beginPath();
        ctx.moveTo(xStart, yStart);
        ctx.lineTo(xEnd, yEnd);
        ctx.stroke();
        
        // Text
        ctx.fillStyle = '#a0a0a0';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        const tx = centerX + Math.cos(angle) * (radius - 30);
        const ty = centerY + Math.sin(angle) * (radius - 30);
        ctx.fillText(i, tx, ty);
    }

    // Draw Needle (using smoothed value)
    const needleAngle = startAngle + (Math.min(smoothedDb, 120) / 120) * (endAngle - startAngle);
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(centerX + Math.cos(needleAngle) * (radius - 20), centerY + Math.sin(needleAngle) * (radius - 20));
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Center Hub
    ctx.beginPath();
    ctx.arc(centerX, centerY, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
}

async function startMicrophone() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
        analyser = audioContext.createAnalyser();
        microphone = audioContext.createMediaStreamSource(stream);
        microphone.connect(analyser);

        analyser.fftSize = 256;
        const bufferLength = analyser.frequencyBinCount;
        dataArray = new Uint8Array(bufferLength);

        startBtn.textContent = 'Midiendo... ☀️';
        startBtn.disabled = true;
        update();
    } catch (err) {
        console.error('Error al acceder al micrófono:', err);
        alert('No se pudo acceder al micrófono. Por favor, activa los permisos.');
    }
}

function update() {
    animationId = requestAnimationFrame(update);
    analyser.getByteFrequencyData(dataArray);

    let sum = 0;
    for (let i = 0; i < dataArray.length; i++) {
        sum += dataArray[i];
    }
    const average = sum / dataArray.length;
    
    // Simple dB estimation mapping (0-255 -> 0-120 dB)
    currentDb = Math.round((average / 255) * 120);

    // Smoothing (Interpolation) for the needle
    smoothedDb += (currentDb - smoothedDb) * 0.15;

    // Update Display
    dbDisplay.textContent = `${Math.round(smoothedDb)} dB`;

    // Max & Avg logic
    if (currentDb > maxDb) {
        maxDb = currentDb;
        maxDbDisplay.textContent = `${maxDb} dB`;
    }
    
    totalDb += currentDb;
    dbCount++;
    avgDbDisplay.textContent = `${Math.round(totalDb / dbCount)} dB`;

    // Alert Logic
    if (smoothedDb >= 100) {
        alertBox.classList.remove('hidden');
        document.body.style.backgroundColor = '#300';
    } else {
        alertBox.classList.add('hidden');
        document.body.style.backgroundColor = '#0b0b0d';
    }

    drawGauge();
}

startBtn.addEventListener('click', () => {
    startMicrophone();
});

resetBtn.addEventListener('click', () => {
    maxDb = 0;
    totalDb = 0;
    dbCount = 0;
    maxDbDisplay.textContent = '0 dB';
    avgDbDisplay.textContent = '0 dB';
});

// Initial draw
drawGauge();
