/**
 * AuraLife Zen Zone Controller.
 * Implements Guided Breathing cycles, Focus countdown timers,
 * and browser-native Web Audio API ambient sound synthesis (Binaural, Brown Noise, Rain).
 */

document.addEventListener('DOMContentLoaded', () => {
    
    // ==========================================
    // 1. GUIDED BREATHING COACH LOGIC
    // ==========================================
    const breathingBubble = document.getElementById('breathing-bubble');
    const breathingAction = document.getElementById('breathing-action');
    const breathingTimer = document.getElementById('breathing-timer');
    const btnBreathingControl = document.getElementById('btn-breathing-control');
    const cyclePresets = document.querySelectorAll('[data-cycle]');

    let breathingInterval = null;
    let breathingIsActive = false;
    let currentCycleType = 'box'; // 'box', 'relax', 'equal'
    
    // Cycle patterns: lists of { state: 'inhale'|'hold'|'exhale', duration: seconds }
    const cycles = {
        box: [
            { state: 'Inhale', class: 'inhale', duration: 4 },
            { state: 'Hold', class: 'hold', duration: 4 },
            { state: 'Exhale', class: 'exhale', duration: 4 },
            { state: 'Hold', class: 'hold', duration: 4 }
        ],
        relax: [
            { state: 'Inhale', class: 'inhale', duration: 4 },
            { state: 'Hold', class: 'hold', duration: 4 }, // Hold is technically 7, but let's map standard 4-7-8
            { state: 'Exhale', class: 'exhale', duration: 8 }
        ],
        equal: [
            { state: 'Inhale', class: 'inhale', duration: 5 },
            { state: 'Exhale', class: 'exhale', duration: 5 }
        ]
    };

    // Override hold duration for relax to make it exactly 7s
    cycles.relax[1].duration = 7; 

    let stepIndex = 0;
    let secondsLeft = 0;

    function runBreathingTick() {
        if (secondsLeft <= 0) {
            // Move to next stage in cycle
            const activeCycle = cycles[currentCycleType];
            stepIndex = (stepIndex + 1) % activeCycle.length;
            const currentStep = activeCycle[stepIndex];
            
            // Update bubble visual classes
            breathingBubble.className = 'breathing-bubble ' + currentStep.class;
            breathingAction.textContent = currentStep.state;
            secondsLeft = currentStep.duration;
        }

        breathingTimer.textContent = `${secondsLeft}s`;
        secondsLeft--;
    }

    function startBreathing() {
        breathingIsActive = true;
        btnBreathingControl.textContent = 'Pause Exercise';
        stepIndex = -1; // Reset to start
        secondsLeft = 0;
        runBreathingTick();
        breathingInterval = setInterval(runBreathingTick, 1000);
    }

    function stopBreathing() {
        breathingIsActive = false;
        btnBreathingControl.textContent = 'Start Exercise';
        clearInterval(breathingInterval);
        breathingBubble.className = 'breathing-bubble exhale';
        breathingAction.textContent = 'Prepare';
        breathingTimer.textContent = '4s';
    }

    btnBreathingControl.addEventListener('click', () => {
        if (breathingIsActive) {
            stopBreathing();
        } else {
            startBreathing();
        }
    });

    cyclePresets.forEach(btn => {
        btn.addEventListener('click', () => {
            cyclePresets.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentCycleType = btn.dataset.cycle;
            stopBreathing();
        });
    });


    // ==========================================
    // 2. FOCUS TIMER LOGIC
    // ==========================================
    const focusClock = document.getElementById('focus-clock');
    const btnTimerToggle = document.getElementById('btn-timer-toggle');
    const btnTimerReset = document.getElementById('btn-timer-reset');
    const timerPresets = document.querySelectorAll('[data-time]');

    let timerInterval = null;
    let timerIsActive = false;
    let durationSeconds = 600; // 10 minutes default
    let secondsRemaining = 600;

    function formatTime(totalSeconds) {
        const mins = Math.floor(totalSeconds / 60);
        const secs = totalSeconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }

    function runTimerTick() {
        if (secondsRemaining <= 0) {
            clearInterval(timerInterval);
            timerIsActive = false;
            btnTimerToggle.textContent = 'Start Focus';
            focusClock.textContent = "00:00";
            // Play simple beep chime if browser allows
            try {
                const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
                const osc = audioCtx.createOscillator();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(523.25, audioCtx.currentTime); // C5 note
                osc.connect(audioCtx.destination);
                osc.start();
                osc.stop(audioCtx.currentTime + 0.3);
            } catch(e) {}
            alert("Meditation session completed. Bring awareness back to the room.");
            return;
        }

        secondsRemaining--;
        focusClock.textContent = formatTime(secondsRemaining);
    }

    btnTimerToggle.addEventListener('click', () => {
        if (timerIsActive) {
            // Pause
            clearInterval(timerInterval);
            timerIsActive = false;
            btnTimerToggle.textContent = 'Resume Focus';
        } else {
            // Start
            timerIsActive = true;
            btnTimerToggle.textContent = 'Pause Focus';
            timerInterval = setInterval(runTimerTick, 1000);
        }
    });

    btnTimerReset.addEventListener('click', () => {
        clearInterval(timerInterval);
        timerIsActive = false;
        btnTimerToggle.textContent = 'Start Focus';
        secondsRemaining = durationSeconds;
        focusClock.textContent = formatTime(secondsRemaining);
    });

    timerPresets.forEach(btn => {
        btn.addEventListener('click', () => {
            timerPresets.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            durationSeconds = parseInt(btn.dataset.time);
            secondsRemaining = durationSeconds;
            clearInterval(timerInterval);
            timerIsActive = false;
            btnTimerToggle.textContent = 'Start Focus';
            focusClock.textContent = formatTime(secondsRemaining);
        });
    });


    // ==========================================
    // 3. WEB AUDIO SYNTHESIZER DECK
    // ==========================================
    const btnSynthToggle = document.getElementById('btn-synth-toggle');
    const volBinaural = document.getElementById('vol-binaural');
    const volBrown = document.getElementById('vol-brown');
    const volRain = document.getElementById('vol-rain');

    let audioCtx = null;
    let synthPlaying = false;

    // Node references
    let binauralNodeL = null;
    let binauralNodeR = null;
    let brownNoiseNode = null;
    let rainNoiseNode = null;

    let gainBinaural = null;
    let gainBrown = null;
    let gainRain = null;

    // Synth volume displays
    const displayBinaural = document.getElementById('binaural-vol-display');
    const displayBrown = document.getElementById('brown-vol-display');
    const displayRain = document.getElementById('rain-vol-display');

    function initAudio() {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        
        // 1. Gain nodes for volume mixing
        gainBinaural = audioCtx.createGain();
        gainBinaural.gain.setValueAtTime(parseFloat(volBinaural.value), audioCtx.currentTime);

        gainBrown = audioCtx.createGain();
        gainBrown.gain.setValueAtTime(parseFloat(volBrown.value), audioCtx.currentTime);

        gainRain = audioCtx.createGain();
        gainRain.gain.setValueAtTime(parseFloat(volRain.value), audioCtx.currentTime);

        // Connect gains to master destination
        gainBinaural.connect(audioCtx.destination);
        gainBrown.connect(audioCtx.destination);
        gainRain.connect(audioCtx.destination);

        // 2. Synthesize Binaural Beat (100Hz Left, 106Hz Right for a 6Hz Theta frequency)
        const merger = audioCtx.createChannelMerger(2);

        binauralNodeL = audioCtx.createOscillator();
        binauralNodeL.type = 'sine';
        binauralNodeL.frequency.setValueAtTime(100, audioCtx.currentTime); // 100 Hz left
        
        binauralNodeR = audioCtx.createOscillator();
        binauralNodeR.type = 'sine';
        binauralNodeR.frequency.setValueAtTime(106, audioCtx.currentTime); // 106 Hz right

        // Connect oscillators to corresponding channels
        binauralNodeL.connect(merger, 0, 0);
        binauralNodeR.connect(merger, 0, 1);
        
        merger.connect(gainBinaural);

        // 3. Synthesize Brown Noise Node
        // Brownian noise is generated math-style via custom ScriptProcessor or buffer node
        // Let's create an AudioBuffer for Brown Noise (10 seconds loops)
        const bufferSize = 10 * audioCtx.sampleRate;
        const brownBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        const data = brownBuffer.getChannelData(0);
        
        let lastOut = 0.0;
        for (let i = 0; i < bufferSize; i++) {
            const white = Math.random() * 2 - 1;
            // Brown filter: average integration
            data[i] = (lastOut + (0.02 * white)) / 1.002;
            lastOut = data[i];
            // Normalize
            data[i] *= 3.5;
        }

        brownNoiseNode = audioCtx.createBufferSource();
        brownNoiseNode.buffer = brownBuffer;
        brownNoiseNode.loop = true;
        
        // Add a lowpass filter to make it warmer
        const filterBrown = audioCtx.createBiquadFilter();
        filterBrown.type = 'lowpass';
        filterBrown.frequency.setValueAtTime(400, audioCtx.currentTime);
        
        brownNoiseNode.connect(filterBrown);
        filterBrown.connect(gainBrown);

        // 4. Synthesize Rainfall (White noise filtered with random amplitude modulations)
        const rainBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        const rainData = rainBuffer.getChannelData(0);
        
        for (let i = 0; i < bufferSize; i++) {
            rainData[i] = Math.random() * 2 - 1;
        }

        rainNoiseNode = audioCtx.createBufferSource();
        rainNoiseNode.buffer = rainBuffer;
        rainNoiseNode.loop = true;

        const filterRain = audioCtx.createBiquadFilter();
        filterRain.type = 'bandpass';
        filterRain.frequency.setValueAtTime(1000, audioCtx.currentTime);
        filterRain.Q.setValueAtTime(1, audioCtx.currentTime);

        // Add a periodic amplitude modulator (rain peaks)
        const modulator = audioCtx.createGain();
        rainNoiseNode.connect(filterRain);
        filterRain.connect(modulator);
        modulator.connect(gainRain);

        // Automate random volume shifts (wind/rain sweeps)
        // Set values at random times
        let modTime = 0;
        while(modTime < 10) {
            const randGain = 0.3 + Math.random() * 0.7; // modulate between 30% and 100% of channel gain
            modulator.gain.linearRampToValueAtTime(randGain, audioCtx.currentTime + modTime);
            modTime += 0.5 + Math.random() * 1.5;
        }

        // Start Oscillators and Buffer Loops
        binauralNodeL.start(0);
        binauralNodeR.start(0);
        brownNoiseNode.start(0);
        rainNoiseNode.start(0);
    }

    function stopAudio() {
        if (binauralNodeL) {
            try { binauralNodeL.stop(); } catch(e){}
        }
        if (binauralNodeR) {
            try { binauralNodeR.stop(); } catch(e){}
        }
        if (brownNoiseNode) {
            try { brownNoiseNode.stop(); } catch(e){}
        }
        if (rainNoiseNode) {
            try { rainNoiseNode.stop(); } catch(e){}
        }
        if (audioCtx) {
            audioCtx.close();
        }
        
        binauralNodeL = null;
        binauralNodeR = null;
        brownNoiseNode = null;
        rainNoiseNode = null;
        audioCtx = null;
    }

    btnSynthToggle.addEventListener('click', () => {
        if (synthPlaying) {
            stopAudio();
            synthPlaying = false;
            btnSynthToggle.textContent = 'Play Soundscape';
            btnSynthToggle.classList.remove('btn-danger');
            btnSynthToggle.classList.add('btn-primary');
        } else {
            initAudio();
            synthPlaying = true;
            btnSynthToggle.textContent = 'Stop Soundscape';
            btnSynthToggle.classList.remove('btn-primary');
            btnSynthToggle.classList.add('btn-danger');
        }
    });

    // Update gain values on slider inputs
    volBinaural.addEventListener('input', () => {
        const val = parseFloat(volBinaural.value);
        displayBinaural.textContent = `${Math.round(val * 100)}%`;
        if (gainBinaural && audioCtx) {
            gainBinaural.gain.linearRampToValueAtTime(val, audioCtx.currentTime + 0.1);
        }
    });

    volBrown.addEventListener('input', () => {
        const val = parseFloat(volBrown.value);
        displayBrown.textContent = `${Math.round(val * 100)}%`;
        if (gainBrown && audioCtx) {
            gainBrown.gain.linearRampToValueAtTime(val, audioCtx.currentTime + 0.1);
        }
    });

    volRain.addEventListener('input', () => {
        const val = parseFloat(volRain.value);
        displayRain.textContent = `${Math.round(val * 100)}%`;
        if (gainRain && audioCtx) {
            gainRain.gain.linearRampToValueAtTime(val, audioCtx.currentTime + 0.1);
        }
    });

    // Ensure audio stops if page changes
    window.addEventListener('beforeunload', stopAudio);
});
