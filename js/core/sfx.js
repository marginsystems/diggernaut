// Procedural Web Audio retro SFX + depth-adaptive subterranean chiptune ambiance
const SFX = (function () {
    let ctx = null;
    let master = null;
    let sfxBus = null;
    let musicBus = null;
    let muted = false;
    let noiseBuffer = null;

    // Subterranean music sequencer state
    let musicTimer = null;
    let musicStep = 0;
    let stratum = 0; // 0: Surface, 1: Slate, 2: Emerald, 3: Magma
    let musicDucked = false;

    const SCALES = [
        [110.0, 130.81, 146.83, 164.81, 196.0, 220.0],   // A minor pentatonic (Surface)
        [98.0, 116.54, 130.81, 146.83, 174.61, 196.0],   // G minor (Slate Caverns)
        [123.47, 146.83, 164.81, 185.0, 220.0, 246.94],  // B dorian/crystal (Emerald Veins)
        [87.31, 103.83, 116.54, 130.81, 155.56, 174.61]  // F minor dark (Magma Abyss)
    ];
    const BASS_PAT = [0, -1, 0, 2, 3, -1, 2, 1, 0, -1, 4, 3, 2, -1, 1, 0];
    const ARP_PAT = [-1, 3, -1, 5, -1, 4, 2, -1, -1, 5, -1, 4, 3, -1, 2, -1];

    function ensure() {
        if (!ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            ctx = new AC();
            master = ctx.createGain();
            master.gain.value = muted ? 0 : 0.44;
            master.connect(ctx.destination);

            sfxBus = ctx.createGain();
            sfxBus.gain.value = 1.0;
            sfxBus.connect(master);

            musicBus = ctx.createGain();
            musicBus.gain.value = 0.28;
            musicBus.connect(master);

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

    function vary(freq, amt) {
        return freq * (1 + (Math.random() * 2 - 1) * (amt || 0.06));
    }

    function tone(freqStart, freqEnd, dur, type, vol, delay, bus) {
        const c = ensure();
        if (!c || muted) return;
        const target = bus || sfxBus;
        if (!target) return;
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
        gain.connect(target);
        osc.start(t);
        osc.stop(t + dur + 0.015);
    }

    function noise(dur, filterFreq, filterType, vol, delay) {
        const c = ensure();
        if (!c || !noiseBuffer || muted || !sfxBus) return;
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
        gain.connect(sfxBus);
        src.start(t);
        src.stop(t + dur + 0.015);
    }

    function tickMusic() {
        if (muted || !ctx || ctx.state !== 'running') return;
        const scale = SCALES[stratum] || SCALES[0];
        const idx = musicStep % 16;

        const bNote = BASS_PAT[idx];
        if (bNote >= 0) {
            const f = scale[bNote % scale.length];
            tone(f, f * 0.995, 0.2, 'triangle', 0.26, 0, musicBus);
        }

        const aNote = ARP_PAT[idx];
        if (aNote >= 0) {
            const f = scale[aNote % scale.length] * 2;
            tone(f, f, 0.14, stratum === 2 ? 'sine' : 'square', stratum === 2 ? 0.1 : 0.055, 0, musicBus);
        }

        // Subtle cavern drip shimmer every 16th bar
        if (idx === 15 && Math.random() < 0.45) {
            const drip = 720 + Math.random() * 440;
            tone(drip, drip * 1.45, 0.07, 'sine', 0.06, 0.04, musicBus);
        }

        musicStep++;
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
                master.gain.setValueAtTime(muted ? 0 : 0.44, ctx.currentTime);
            }
            return muted;
        },
        startMusic() {
            ensure();
            musicStep = 0;
            musicDucked = false;
            if (musicBus && ctx) {
                musicBus.gain.setTargetAtTime(0.28, ctx.currentTime, 0.15);
            }
            if (!musicTimer) {
                musicTimer = setInterval(tickMusic, 215);
            }
        },
        stopMusic() {
            if (musicTimer) {
                clearInterval(musicTimer);
                musicTimer = null;
            }
        },
        setMusicDucked(duck) {
            musicDucked = !!duck;
            if (musicBus && ctx) {
                musicBus.gain.setTargetAtTime(musicDucked ? 0.08 : 0.28, ctx.currentTime, 0.1);
            }
        },
        setDepthMood(stratumIdx) {
            stratum = Math.max(0, Math.min(3, stratumIdx | 0));
        },
        start() {
            tone(262, 330, 0.08, 'square', 0.14, 0);
            tone(330, 440, 0.08, 'square', 0.14, 0.07);
            tone(523, 660, 0.14, 'square', 0.16, 0.14);
        },
        dig(isCrystal) {
            noise(0.07, vary(isCrystal ? 1800 : 620, 0.12), 'bandpass', 0.21);
            tone(vary(isCrystal ? 520 : 190, 0.1), vary(isCrystal ? 280 : 85, 0.1), 0.065, 'triangle', 0.17);
        },
        clink() {
            tone(vary(1180, 0.08), vary(920, 0.08), 0.055, 'square', 0.11);
            tone(vary(1620, 0.08), vary(1340, 0.08), 0.04, 'triangle', 0.09, 0.015);
        },
        swing() {
            noise(0.06, vary(1350, 0.1), 'highpass', 0.1);
            tone(vary(360, 0.08), 170, 0.06, 'sawtooth', 0.08);
        },
        jump() {
            tone(vary(190, 0.06), vary(430, 0.06), 0.11, 'square', 0.12);
        },
        land(impact) {
            const strength = Math.min(1, Math.max(0.25, (impact || 3) / 9));
            noise(0.055, 240, 'lowpass', 0.13 * strength);
            tone(110, 58, 0.055, 'triangle', 0.1 * strength);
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
            this.stopMusic();
            tone(330, 293, 0.14, 'sawtooth', 0.15, 0);
            tone(293, 246, 0.14, 'sawtooth', 0.15, 0.14);
            tone(220, 130, 0.34, 'sawtooth', 0.18, 0.28);
        }
    };
})();
window.SFX = SFX;
