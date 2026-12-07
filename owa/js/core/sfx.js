// Procedural Web Audio retro SFX synthesizer for Diggernaut — Arcade Edition
const SFX = (function () {
    let ctx = null;
    let master = null;
    let muted = false;
    let noiseBuffer = null;

    function ensure() {
        if (!ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            ctx = new AC();
            master = ctx.createGain();
            master.gain.value = muted ? 0 : 0.42;
            master.connect(ctx.destination);

            // Pre-build short white-noise buffer for dirt crunch & explosions
            const len = Math.floor(ctx.sampleRate * 0.5);
            noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
            const data = noiseBuffer.getChannelData(0);
            for (let i = 0; i < len; i++) {
                data[i] = Math.random() * 2 - 1;
            }
        }
        if (ctx.state === 'suspended') {
            ctx.resume().catch(function () {});
        }
        return ctx;
    }

    function tone(freqStart, freqEnd, dur, type, vol, delay) {
        const c = ensure();
        if (!c || muted) return;
        const t = c.currentTime + (delay || 0);
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = type || 'square';
        osc.frequency.setValueAtTime(Math.max(30, freqStart), t);
        if (freqEnd && freqEnd !== freqStart) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), t + dur);
        }
        gain.gain.setValueAtTime(vol || 0.16, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(gain);
        gain.connect(master);
        osc.start(t);
        osc.stop(t + dur + 0.01);
    }

    function noise(dur, filterFreq, filterType, vol, delay) {
        const c = ensure();
        if (!c || !noiseBuffer || muted) return;
        const t = c.currentTime + (delay || 0);
        const src = c.createBufferSource();
        src.buffer = noiseBuffer;
        const filter = c.createBiquadFilter();
        filter.type = filterType || 'bandpass';
        filter.frequency.setValueAtTime(filterFreq || 800, t);
        const gain = c.createGain();
        gain.gain.setValueAtTime(vol || 0.2, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(master);
        src.start(t);
        src.stop(t + dur + 0.01);
    }

    let lastHoverTime = 0;

    return {
        unlock() {
            ensure();
        },
        isMuted() {
            return muted;
        },
        toggleMute() {
            muted = !muted;
            if (master && ctx) {
                master.gain.setValueAtTime(muted ? 0 : 0.42, ctx.currentTime);
            }
            return muted;
        },
        start() {
            tone(262, 330, 0.08, 'square', 0.14, 0);
            tone(330, 440, 0.08, 'square', 0.14, 0.07);
            tone(523, 660, 0.14, 'square', 0.16, 0.14);
        },
        dig(isCrystal) {
            noise(0.07, isCrystal ? 1800 : 620, 'bandpass', 0.22);
            tone(isCrystal ? 520 : 190, isCrystal ? 280 : 85, 0.065, 'triangle', 0.18);
        },
        clink() {
            tone(1180, 920, 0.055, 'square', 0.11);
            tone(1620, 1340, 0.04, 'triangle', 0.09, 0.015);
        },
        swing() {
            noise(0.06, 1350, 'highpass', 0.1);
            tone(360, 170, 0.06, 'sawtooth', 0.08);
        },
        jump() {
            tone(190, 430, 0.11, 'square', 0.12);
        },
        hover() {
            const c = ensure();
            if (!c || muted) return;
            if (c.currentTime - lastHoverTime < 0.09) return;
            lastHoverTime = c.currentTime;
            noise(0.06, 950, 'bandpass', 0.08);
            tone(140, 175, 0.05, 'triangle', 0.06);
        },
        ore(combo) {
            const step = Math.min(10, Math.max(0, (combo || 1) - 1));
            const base = 520 * Math.pow(1.075, step);
            tone(base, base * 1.25, 0.08, 'triangle', 0.16);
            tone(base * 1.5, base * 1.65, 0.09, 'sine', 0.12, 0.035);
        },
        gem() {
            tone(660, 880, 0.09, 'triangle', 0.16, 0);
            tone(880, 1320, 0.14, 'sine', 0.16, 0.06);
        },
        heart() {
            tone(440, 554, 0.09, 'sine', 0.16, 0);
            tone(554, 659, 0.1, 'sine', 0.16, 0.07);
            tone(659, 880, 0.15, 'triangle', 0.16, 0.14);
        },
        rockFall() {
            noise(0.16, 260, 'lowpass', 0.25);
            tone(125, 55, 0.15, 'sawtooth', 0.16);
        },
        fuse() {
            tone(760, 1080, 0.05, 'square', 0.08);
        },
        explode() {
            noise(0.32, 340, 'lowpass', 0.36);
            tone(150, 34, 0.28, 'sawtooth', 0.24);
        },
        hornetHit() {
            tone(480, 210, 0.07, 'square', 0.16);
            tone(640, 960, 0.1, 'triangle', 0.15, 0.05);
        },
        hurt() {
            noise(0.14, 420, 'lowpass', 0.24);
            tone(220, 75, 0.18, 'sawtooth', 0.2);
        },
        milestone() {
            tone(392, 392, 0.07, 'square', 0.12, 0);
            tone(523, 523, 0.07, 'square', 0.12, 0.07);
            tone(659, 659, 0.08, 'square', 0.13, 0.14);
            tone(784, 784, 0.18, 'square', 0.15, 0.22);
        },
        gameOver() {
            tone(330, 293, 0.14, 'sawtooth', 0.15, 0);
            tone(293, 246, 0.14, 'sawtooth', 0.15, 0.14);
            tone(220, 130, 0.34, 'sawtooth', 0.18, 0.28);
        }
    };
})();
window.SFX = SFX;
