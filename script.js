const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

// Set up canvas
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;
ctx.translate(canvas.width/2, canvas.height/2);

// DNA and simulation parameters
const params = {
    // DNA sequence
    dnaSequence: "ATGCAAGGTTCAGTCATCGCTAATTTGGCAACG",
    customSequence: false,
    
    // Base wave encoding
    baseFrequencies: {
        'A': 261.63, // C4 - Do
        'T': 293.66, // D4 - Re
        'G': 329.63, // E4 - Mi
        'C': 349.23  // F4 - Fa
    },
    basePhases: {
        'A': 0,           // Phase 0
        'T': Math.PI/2,   // Phase π/2
        'G': Math.PI,     // Phase π
        'C': 3*Math.PI/2  // Phase 3π/2
    },
    
    // Visualization
    wavesVisible: true,
    interferenceVisible: true,
    hologramVisible: true,
    resonanceVisible: true,
    
    // Wave properties
    waveAmplitude: 40,
    waveDecay: 0.02,
    phaseVelocity: 0.01,
    
    // Hologram properties
    hologramResolution: 80,
    resonanceThreshold: 0.7,
    
    // Display settings
    baseColors: {
        'A': 'rgba(50, 200, 50, 0.8)',    // Green
        'T': 'rgba(200, 50, 50, 0.8)',    // Red
        'G': 'rgba(50, 50, 200, 0.8)',    // Blue
        'C': 'rgba(200, 200, 50, 0.8)'    // Yellow
    },
    sequenceBaseSize: 15,
    
    // Animation
    rotationEnabled: true,
    rotationSpeed: 0.001,
    
    // Analysis
    autoCorrelation: true,
    showFrequencySpectrum: true
};

// Internal state
let currentPhase = 0;
let dnaWaves = [];
let interferencePattern = [];
let resonancePoints = [];
let frequencySpectrum = [];

// Sample DNA sequences
const sampleSequences = {
    "Human Insulin Gene Start": "ATGGCCCTGTGGATGCGCCTCCTGCCCCTGCTGGCGCTGCTGGCCCTCTGGGGACCTGACCCAGCCGCAGCCTTTGTGAACCAACACCTGTGCGGCTCACACCT",
    "BRCA1 Cancer Gene Fragment": "ATGCTTGAACTAGTAGTTTCTCCTAACTTCTGAAGACTCTGTAAAAATGAAAAT",
    "Telomere Repeated Sequence": "TTAGGGTTAGGGTTAGGGTTAGGGTTAGGGTTAGGGTTAGGGTTAGGGTTAGGG",
    "COVID-19 Spike Protein Fragment": "ATGTTTGTTTTTCTTGTTTTATTGCCACTAGTCTCTAGTCAGTGTGTTAATCTT",
    "Fibonacci DNA Pattern": "AGTCAGTCAGTCAGTCAGTCAGTCAGTCAGTCAGTCAGTCAGTCAGTCAGTCAGT",
    "Codon Start Sites": "ATGATGATGATGATGATGATGATGATGATGATGATGATGATGATGATGATGATGATG"
};

// Utility functions
function validateDNA(sequence) {
    return sequence.toUpperCase().split('').every(base => "ATGC".includes(base));
}

function createWavesFromDNA() {
    dnaWaves = [];
    
    // Convert DNA sequence to uppercase and filter out non-ATGC characters
    const validDNA = params.dnaSequence.toUpperCase().split('')
        .filter(base => "ATGC".includes(base));
    
    // Create wave for each base
    validDNA.forEach((base, index) => {
        const frequency = params.baseFrequencies[base];
        const phase = params.basePhases[base];
        const position = (index - validDNA.length/2) * params.sequenceBaseSize * 1.2;
        
        dnaWaves.push({
            base: base,
            frequency: frequency,
            phase: phase,
            position: position,
            amplitude: params.waveAmplitude,
            color: params.baseColors[base]
        });
    });
}

function calculateInterferencePattern() {
    interferencePattern = [];
    
    // Create grid for interference calculation
    const size = Math.min(canvas.width, canvas.height) * 0.8;
    const resolution = params.hologramResolution;
    const step = size / resolution;
    
    for (let i = 0; i < resolution; i++) {
        for (let j = 0; j < resolution; j++) {
            // Calculate position
            const x = (i - resolution/2) * step;
            const y = (j - resolution/2) * step;
            
            // Calculate wave contributions from each DNA base
            let realPart = 0;
            let imagPart = 0;
            
            dnaWaves.forEach(wave => {
                // Distance from wave source
                const dx = x - wave.position;
                const dy = y;
                const distance = Math.sqrt(dx*dx + dy*dy);
                
                // Wave calculation (complex wave with amplitude decay)
                const k = 2 * Math.PI / (wave.frequency / 10); // Wavelength conversion
                const amplitude = wave.amplitude * Math.exp(-distance * params.waveDecay);
                const angle = k * distance + wave.phase + currentPhase;
                
                // Add to total field (complex addition)
                realPart += amplitude * Math.cos(angle);
                imagPart += amplitude * Math.sin(angle);
            });
            
            // Calculate interference intensity (squared magnitude)
            const intensity = realPart*realPart + imagPart*imagPart;
            const phase = Math.atan2(imagPart, realPart);
            
            // Store interference point
            interferencePattern.push({
                x: x,
                y: y,
                intensity: intensity,
                phase: phase
            });
        }
    }
}

function findResonancePatterns() {
    resonancePoints = [];
    
    // Find local maxima in interference pattern
    interferencePattern.forEach((point, index) => {
        if (point.intensity > params.resonanceThreshold * params.waveAmplitude * params.waveAmplitude) {
            // Check if it's a local maximum
            const isMaximum = isLocalMaximum(index);
            
            if (isMaximum) {
                resonancePoints.push({
                    x: point.x,
                    y: point.y,
                    intensity: point.intensity,
                    phase: point.phase
                });
            }
        }
    });
}

function isLocalMaximum(index) {
    const point = interferencePattern[index];
    const resolution = params.hologramResolution;
    
    // Check neighboring points
    const neighbors = [
        index - resolution - 1, // Top-left
        index - resolution,     // Top
        index - resolution + 1, // Top-right
        index - 1,              // Left
        index + 1,              // Right
        index + resolution - 1, // Bottom-left
        index + resolution,     // Bottom
        index + resolution + 1  // Bottom-right
    ];
    
    // Ensure each neighbor is valid and has lower intensity
    return neighbors.every(neighborIndex => {
        if (neighborIndex < 0 || neighborIndex >= interferencePattern.length) {
            return true; // Edge of grid, consider it valid
        }
        
        return point.intensity >= interferencePattern[neighborIndex].intensity;
    });
}

function calculateFrequencySpectrum() {
    // Simple Fourier transform visualization
    frequencySpectrum = [];
    
    // Count occurrences of each base
    const baseCounts = { 'A': 0, 'T': 0, 'G': 0, 'C': 0 };
    dnaWaves.forEach(wave => {
        baseCounts[wave.base]++;
    });
    
    // Create spectrum entries
    for (const base in params.baseFrequencies) {
        frequencySpectrum.push({
            base: base,
            frequency: params.baseFrequencies[base],
            amplitude: baseCounts[base] / dnaWaves.length,
            color: params.baseColors[base]
        });
    }
    
    // Calculate repeating patterns for autocorrelation
    if (params.autoCorrelation) {
        const sequence = dnaWaves.map(wave => wave.base).join('');
        
        // Find repeating patterns
        for (let length = 2; length <= 6; length++) {
            const patterns = {};
            
            for (let i = 0; i <= sequence.length - length; i++) {
                const pattern = sequence.substring(i, i + length);
                if (!patterns[pattern]) {
                    patterns[pattern] = 0;
                }
                patterns[pattern]++;
            }
            
            // Add significant repeating patterns to spectrum
            for (const pattern in patterns) {
                if (patterns[pattern] >= 2) {
                    // Calculate "frequency" based on pattern
                    let patternFrequency = 0;
                    for (let i = 0; i < pattern.length; i++) {
                        patternFrequency += params.baseFrequencies[pattern[i]] / pattern.length;
                    }
                    
                    frequencySpectrum.push({
                        base: pattern,
                        frequency: patternFrequency,
                        amplitude: patterns[pattern] / (sequence.length / length),
                        color: 'rgba(255, 255, 255, 0.8)',
                        isPattern: true
                    });
                }
            }
        }
    }
}

// Drawing functions
function drawDNASequence() {
    // Draw DNA bases
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `${params.sequenceBaseSize}px Arial`;
    
    dnaWaves.forEach(wave => {
        ctx.fillStyle = wave.color;
        ctx.fillText(wave.base, wave.position, -canvas.height/2 + 30);
    });
}

function drawWaves() {
    if (!params.wavesVisible) return;
    
    // Draw individual waves
    dnaWaves.forEach(wave => {
        const waveLength = Math.min(canvas.width, canvas.height) * 0.8;
        const resolution = 150;
        const step = waveLength / resolution;
        
        ctx.beginPath();
        ctx.strokeStyle = wave.color;
        ctx.lineWidth = 1.5;
        
        for (let i = 0; i <= resolution; i++) {
            const x = (i - resolution/2) * step;
            const distance = Math.abs(x - wave.position);
            const amplitude = wave.amplitude * Math.exp(-distance * params.waveDecay / 2);
            const k = 2 * Math.PI / (wave.frequency / 10);
            const y = amplitude * Math.sin(k * distance + wave.phase + currentPhase);
            
            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }
        
        ctx.stroke();
    });
}

function drawInterferencePattern() {
    if (!params.interferenceVisible || interferencePattern.length === 0) return;
    
    // Size of each point
    const size = Math.min(canvas.width, canvas.height) * 0.8 / params.hologramResolution;
    
    // Draw interference pattern
    interferencePattern.forEach(point => {
        // Scale intensity to visible range
        const normalizedIntensity = point.intensity / (params.waveAmplitude * params.waveAmplitude * 2);
        
        // Color based on phase
        const hue = ((point.phase + Math.PI) / (2 * Math.PI)) * 360;
        const saturation = 100;
        const lightness = Math.min(normalizedIntensity * 100, 90);
        const alpha = Math.min(normalizedIntensity, 0.7);
        
        ctx.fillStyle = `hsla(${hue}, ${saturation}%, ${lightness}%, ${alpha})`;
        ctx.fillRect(point.x - size/2, point.y - size/2, size, size);
    });
}

function drawResonancePatterns() {
    if (!params.resonanceVisible || resonancePoints.length === 0) return;
    
    // Draw resonance points
    resonancePoints.forEach(point => {
        // Size based on intensity
        const size = 5 + Math.sqrt(point.intensity) / 2;
        
        // Glow effect
        ctx.shadowBlur = 5;
        ctx.shadowColor = 'white';
        
        // Draw circle
        ctx.beginPath();
        ctx.arc(point.x, point.y, size, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.02)';
        ctx.fill();
        
        // Draw connecting lines to nearby resonance points
        resonancePoints.forEach(otherPoint => {
            const dx = point.x - otherPoint.x;
            const dy = point.y - otherPoint.y;
            const distance = Math.sqrt(dx*dx + dy*dy);
            
            if (distance > 0 && distance < 100) {
                // Line strength based on distance
                const alpha = (1 - distance/100) * 0.5;
                
                ctx.beginPath();
                ctx.moveTo(point.x, point.y);
                ctx.lineTo(otherPoint.x, otherPoint.y);
                ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
                ctx.lineWidth = 1;
                ctx.stroke();
            }
        });
        
        // Reset shadow
        ctx.shadowBlur = 0;
    });
}

function drawHologram() {
    if (!params.hologramVisible || interferencePattern.length === 0) return;
    
    // Size of hologram
    const size = Math.min(canvas.width, canvas.height) * 0.4;
    const x = canvas.width/2 - size/2 - canvas.width/2;
    const y = canvas.height/2 - size/2 - canvas.height/2;
    
    // Semi-transparent background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.fillRect(x, y, size, size);
    
    // Project 3D-like hologram
    const centerX = x + size/2;
    const centerY = y + size/2;
    
    // Draw lines representing light beams
    for (let i = 0; i < resonancePoints.length; i++) {
        const point = resonancePoints[i];
        
        // Calculate height based on intensity
        const height = Math.sqrt(point.intensity) * 2;
        
        // Map to hologram position
        const pointX = centerX + point.x * 0.4;
        const pointY = centerY + point.y * 0.4;
        
        // Draw vertical line
        ctx.beginPath();
        ctx.moveTo(pointX, pointY);
        ctx.lineTo(pointX, pointY - height);
        
        // Color based on phase
        const hue = ((point.phase + Math.PI) / (2 * Math.PI)) * 360;
        ctx.strokeStyle = `hsla(${hue}, 100%, 70%, 0.7)`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        
        // Draw point at top
        ctx.beginPath();
        ctx.arc(pointX, pointY - height, 2, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${hue}, 100%, 70%, 0.9)`;
        ctx.fill();
    }
    
    // Draw frame
    ctx.strokeStyle = 'rgba(100, 200, 255, 0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, size, size);
}

function drawFrequencySpectrum() {
    if (!params.showFrequencySpectrum || frequencySpectrum.length === 0) return;
    
    // Spectrum dimensions
    const width = 200;
    const height = 120;
    const x = -canvas.width/2 + 20;
    const y = canvas.height/2 - height - 20;
    
    // Draw background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(x, y, width, height);
    
    // Draw title
    ctx.fillStyle = 'white';
    ctx.font = '12px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('Frequency Spectrum & Patterns', x + 10, y + 15);
    
    // Draw bars
    const barWidth = width / (frequencySpectrum.length + 1);
    const maxHeight = height - 30;
    
    frequencySpectrum.forEach((item, index) => {
        const barX = x + (index + 0.5) * barWidth;
        const barHeight = item.amplitude * maxHeight;
        const barY = y + height - 10 - barHeight;
        
        // Draw bar
        ctx.fillStyle = item.color;
        ctx.fillRect(barX - barWidth/3, barY, barWidth/1.5, barHeight);
        
        // Draw label
        ctx.fillStyle = 'white';
        ctx.font = '10px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(item.base, barX, y + height - 2);
    });
}

// UI interface
function createUI() {
    // Container
    const uiContainer = document.createElement('div');
    uiContainer.style.position = 'absolute';
    uiContainer.style.top = '10px';
    uiContainer.style.left = '10px';
    uiContainer.style.padding = '10px';
    uiContainer.style.backgroundColor = 'rgba(0,0,0,0.7)';
    uiContainer.style.borderRadius = '5px';
    uiContainer.style.color = 'white';
    uiContainer.style.fontFamily = 'Arial, sans-serif';
    uiContainer.style.zIndex = '1000';
    uiContainer.style.maxWidth = '300px';
    document.body.appendChild(uiContainer);
    
    // Title
    const title = document.createElement('div');
    title.textContent = 'Holographic DNA Encoding Model';
    title.style.fontWeight = 'bold';
    title.style.marginBottom = '10px';
    uiContainer.appendChild(title);
    
    // DNA input
    const dnaInputLabel = document.createElement('label');
    dnaInputLabel.textContent = 'DNA Sequence:';
    dnaInputLabel.style.display = 'block';
    dnaInputLabel.style.marginBottom = '5px';
    uiContainer.appendChild(dnaInputLabel);
    
    const dnaInput = document.createElement('textarea');
    dnaInput.value = params.dnaSequence;
    dnaInput.rows = 3;
    dnaInput.style.width = '100%';
    dnaInput.style.backgroundColor = '#222';
    dnaInput.style.color = 'white';
    dnaInput.style.border = '1px solid #444';
    dnaInput.style.borderRadius = '3px';
    dnaInput.style.padding = '5px';
    dnaInput.style.marginBottom = '10px';
    
    dnaInput.addEventListener('change', () => {
        const sequence = dnaInput.value.toUpperCase();
        
        if (validateDNA(sequence)) {
            params.dnaSequence = sequence;
            params.customSequence = true;
            createWavesFromDNA();
        } else {
            alert("Invalid DNA sequence. Please use only A, T, G, and C characters.");
            dnaInput.value = params.dnaSequence;
        }
    });
    
    uiContainer.appendChild(dnaInput);
    
    // Sample sequences dropdown
    const sampleLabel = document.createElement('label');
    sampleLabel.textContent = 'Sample Sequences:';
    sampleLabel.style.display = 'block';
    sampleLabel.style.marginBottom = '5px';
    uiContainer.appendChild(sampleLabel);
    
    const sampleSelect = document.createElement('select');
    sampleSelect.style.width = '100%';
    sampleSelect.style.backgroundColor = '#222';
    sampleSelect.style.color = 'white';
    sampleSelect.style.border = '1px solid #444';
    sampleSelect.style.borderRadius = '3px';
    sampleSelect.style.padding = '5px';
    sampleSelect.style.marginBottom = '10px';
    
    // Add option for custom sequence
    const customOption = document.createElement('option');
    customOption.value = 'custom';
    customOption.textContent = 'Custom Sequence';
    customOption.selected = params.customSequence;
    sampleSelect.appendChild(customOption);
    
    // Add options for sample sequences
    for (const [name, sequence] of Object.entries(sampleSequences)) {
        const option = document.createElement('option');
        option.value = sequence;
        option.textContent = name;
        sampleSelect.appendChild(option);
    }
    
    sampleSelect.addEventListener('change', () => {
        if (sampleSelect.value === 'custom') {
            params.customSequence = true;
            return;
        }
        
        params.dnaSequence = sampleSelect.value;
        params.customSequence = false;
        dnaInput.value = params.dnaSequence;
        createWavesFromDNA();
    });
    
    uiContainer.appendChild(sampleSelect);
    
    // Toggle buttons
    const createToggleButton = (text, property) => {
        const button = document.createElement('button');
        button.textContent = text;
        button.style.backgroundColor = params[property] ? '#555' : '#333';
        button.style.color = 'white';
        button.style.border = '1px solid #555';
        button.style.borderRadius = '3px';
        button.style.padding = '5px 10px';
        button.style.margin = '5px';
        button.style.cursor = 'pointer';
        
        button.addEventListener('click', () => {
            params[property] = !params[property];
            button.style.backgroundColor = params[property] ? '#555' : '#333';
        });
        
        return button;
    };
    
    // Button container
    const buttonContainer = document.createElement('div');
    buttonContainer.style.display = 'flex';
    buttonContainer.style.flexWrap = 'wrap';
    buttonContainer.style.margin = '0 -5px';
    buttonContainer.style.marginBottom = '10px';
    
    buttonContainer.appendChild(createToggleButton('Waves', 'wavesVisible'));
    buttonContainer.appendChild(createToggleButton('Interference', 'interferenceVisible'));
    buttonContainer.appendChild(createToggleButton('Hologram', 'hologramVisible'));
    buttonContainer.appendChild(createToggleButton('Resonance', 'resonanceVisible'));
    buttonContainer.appendChild(createToggleButton('Rotation', 'rotationEnabled'));
    buttonContainer.appendChild(createToggleButton('Auto-correlation', 'autoCorrelation'));
    
    uiContainer.appendChild(buttonContainer);
    
    // Sliders
    const createSlider = (label, property, min, max, step) => {
        const container = document.createElement('div');
        container.style.marginBottom = '10px';
        
        const labelElement = document.createElement('label');
        labelElement.textContent = label;
        labelElement.style.display = 'block';
        labelElement.style.marginBottom = '5px';
        container.appendChild(labelElement);
        
        const slider = document.createElement('input');
        slider.type = 'range';
        slider.min = min;
        slider.max = max;
        slider.step = step;
        slider.value = params[property];
        slider.style.width = '100%';
        
        slider.addEventListener('input', () => {
            params[property] = parseFloat(slider.value);
        });
        
        container.appendChild(slider);
        return container;
    };
    
    uiContainer.appendChild(createSlider('Wave Amplitude:', 'waveAmplitude', 10, 100, 5));
    uiContainer.appendChild(createSlider('Wave Decay:', 'waveDecay', 0.001, 0.05, 0.001));
    uiContainer.appendChild(createSlider('Phase Velocity:', 'phaseVelocity', 0, 0.05, 0.001));
    uiContainer.appendChild(createSlider('Resonance Threshold:', 'resonanceThreshold', 0.1, 1.5, 0.05));
    
    // DNA info panel
    const infoPanel = document.createElement('div');
    infoPanel.id = 'dna-info';
    infoPanel.style.marginTop = '10px';
    infoPanel.style.padding = '10px';
    infoPanel.style.backgroundColor = 'rgba(0,0,0,0.5)';
    infoPanel.style.borderRadius = '3px';
    infoPanel.style.fontSize = '12px';
    uiContainer.appendChild(infoPanel);
    
    return {
        infoPanel
    };
}

// Update DNA info display
function updateDNAInfo() {
    const infoPanel = document.getElementById('dna-info');
    if (!infoPanel) return;
    
    // Count bases
    const counts = { 'A': 0, 'T': 0, 'G': 0, 'C': 0 };
    dnaWaves.forEach(wave => {
        counts[wave.base]++;
    });
    
    // Calculate GC content
    const gcContent = ((counts['G'] + counts['C']) / dnaWaves.length * 100).toFixed(1);
    
    infoPanel.innerHTML = `
        <div><strong>Length:</strong> ${dnaWaves.length} bases</div>
        <div><strong>Base Counts:</strong> A=${counts['A']}, T=${counts['T']}, G=${counts['G']}, C=${counts['C']}</div>
        <div><strong>GC Content:</strong> ${gcContent}%</div>
        <div><strong>Resonance Points:</strong> ${resonancePoints.length}</div>
    `;
}

// Initialize UI
const ui = createUI();

// Main animation loop
let frameCount = 0;
function draw() {
    // Clear canvas
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.fillRect(-canvas.width/2, -canvas.height/2, canvas.width, canvas.height);
    
    // Update phase for animation
    currentPhase += params.phaseVelocity;
    if (currentPhase > Math.PI * 2) currentPhase -= Math.PI * 2;
    
    // Draw elements
    drawDNASequence();
    drawWaves();
    drawInterferencePattern();
    drawResonancePatterns();
    
    // Draw hologram (always at fixed position)
    drawHologram();
    
    // Draw frequency spectrum
    drawFrequencySpectrum();
    
    // Update DNA info display
    if (frameCount % 30 === 0) {
        updateDNAInfo();
    }
    
    // Calculate patterns for next frame
    if (frameCount % 10 === 0) {
        calculateInterferencePattern();
        findResonancePatterns();
        calculateFrequencySpectrum();
    }
    
    // Continue animation
    frameCount++;
    requestAnimationFrame(draw);
}

// Handle window resize
window.addEventListener('resize', () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    ctx.translate(canvas.width/2, canvas.height/2);
});

// Initialize
createWavesFromDNA();
calculateInterferencePattern();
findResonancePatterns();
calculateFrequencySpectrum();

// Start animation
draw();