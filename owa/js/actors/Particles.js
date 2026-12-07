// Visual effects: crumble debris, sparks, blast shockwaves, and floating pixel popups
const Effects = {
    particles: [],
    popups: [],
    rings: [],
    motes: [],
    _vignetteCanvas: null,

    initAmbiance() {
        if (this.motes.length === 0) {
            for (let i = 0; i < 26; i++) {
                this.motes.push({
                    x: Math.random() * 544,
                    y: Math.random() * 306,
                    spd: 0.12 + Math.random() * 0.28,
                    drift: Math.random() * Math.PI * 2,
                    size: Math.random() < 0.35 ? 2 : 1
                });
            }
        }
        if (!this._vignetteCanvas) {
            const vc = document.createElement('canvas');
            vc.width = 544;
            vc.height = 306;
            const vctx = vc.getContext('2d');
            const grad = vctx.createRadialGradient(272, 153, 108, 272, 153, 305);
            grad.addColorStop(0, 'rgba(6, 4, 12, 0)');
            grad.addColorStop(0.72, 'rgba(6, 4, 12, 0.22)');
            grad.addColorStop(1, 'rgba(6, 4, 12, 0.62)');
            vctx.fillStyle = grad;
            vctx.fillRect(0, 0, 544, 306);
            this._vignetteCanvas = vc;
        }
    },

    drawAmbiance(stratumIdx, depth, lowHp) {
        this.initAmbiance();
        const ctx = canvasContext;
        // Stratum-matched floating cavern motes / crystal spores / magma embers
        const colors = ['#b5a592', '#8f98b8', '#55efc4', '#ff7f50'];
        const col = colors[stratumIdx] || colors[0];
        const rise = stratumIdx === 3;
        ctx.fillStyle = col;
        for (let i = 0; i < this.motes.length; i++) {
            const m = this.motes[i];
            m.y += rise ? -m.spd * 1.4 : m.spd * 0.55;
            m.x += Math.sin(ticker * 0.02 + m.drift) * 0.22;
            if (m.y < 26) m.y = 305;
            if (m.y > 306) m.y = 28;
            if (m.x < 0) m.x = 543;
            if (m.x > 544) m.x = 1;
            const twinkle = 0.28 + 0.32 * Math.sin(ticker * 0.06 + m.drift);
            ctx.globalAlpha = stratumIdx >= 2 ? twinkle + 0.15 : twinkle * 0.7;
            ctx.fillRect(Math.round(m.x), Math.round(m.y), m.size, m.size);
        }
        ctx.globalAlpha = 1;

        // Cached subterranean edge vignette deepens gently underground
        if (this._vignetteCanvas) {
            const depthAlpha = Math.min(1, 0.35 + (depth / 120) * 0.55);
            ctx.globalAlpha = depthAlpha;
            ctx.drawImage(this._vignetteCanvas, 0, 0);
            ctx.globalAlpha = 1;
        }

        // Subtle crimson pulse along edges when HP is critical (<= 30)
        if (lowHp) {
            const pulse = 0.12 + 0.1 * Math.sin(ticker * 0.18);
            ctx.strokeStyle = `rgba(255, 65, 85, ${pulse.toFixed(3)})`;
            ctx.lineWidth = 6;
            ctx.strokeRect(3, 29, 538, 274);
        }
    },

    reset() {
        this.particles.length = 0;
        this.popups.length = 0;
        this.rings.length = 0;
    },

    burst(x, y, colors, count = 10, speed = 2.6, gravity = 0.14) {
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const spd = (0.35 + Math.random() * 0.9) * speed;
            this.particles.push({
                x,
                y,
                vx: Math.cos(angle) * spd,
                vy: Math.sin(angle) * spd - 0.8,
                size: Math.random() < 0.45 ? 3 : 2,
                color: colors[i % colors.length],
                life: 16 + Math.floor(Math.random() * 18),
                maxLife: 34,
                gravity
            });
        }
        if (this.particles.length > 260) {
            this.particles.splice(0, this.particles.length - 260);
        }
    },

    ring(x, y, maxRadius, color) {
        this.rings.push({
            x,
            y,
            r: 4,
            maxRadius: maxRadius || 48,
            color: color || '#ff9f43',
            life: 14,
            maxLife: 14
        });
    },

    popup(x, y, text, color) {
        this.popups.push({
            x,
            y,
            vy: -0.65,
            text: String(text),
            color: color || '#ffeaa7',
            life: 44,
            maxLife: 44
        });
    },

    update() {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vy += p.gravity;
            p.vx *= 0.96;
            p.life--;
            if (p.life <= 0) this.particles.splice(i, 1);
        }
        for (let i = this.rings.length - 1; i >= 0; i--) {
            const r = this.rings[i];
            r.r += (r.maxRadius - r.r) * 0.32;
            r.life--;
            if (r.life <= 0) this.rings.splice(i, 1);
        }
        for (let i = this.popups.length - 1; i >= 0; i--) {
            const p = this.popups[i];
            p.y += p.vy;
            p.vy *= 0.95;
            p.life--;
            if (p.life <= 0) this.popups.splice(i, 1);
        }
    },

    draw() {
        const ctx = canvasContext;
        for (let i = 0; i < this.rings.length; i++) {
            const r = this.rings[i];
            const alpha = r.life / r.maxLife;
            ctx.save();
            ctx.globalAlpha = alpha * 0.85;
            ctx.strokeStyle = r.color;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(Math.round(r.x - view.x), Math.round(r.y - view.y), Math.round(r.r), 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        for (let i = 0; i < this.particles.length; i++) {
            const p = this.particles[i];
            const sx = Math.round(p.x - view.x);
            const sy = Math.round(p.y - view.y);
            if (sx < -8 || sx > canvas.width + 8 || sy < -8 || sy > canvas.height + 8) continue;
            ctx.fillStyle = p.color;
            ctx.globalAlpha = Math.min(1, p.life / 12);
            ctx.fillRect(sx, sy, p.size, p.size);
        }
        ctx.globalAlpha = 1;

        ctx.font = 'bold 8px monospace';
        ctx.textAlign = 'center';
        for (let i = 0; i < this.popups.length; i++) {
            const p = this.popups[i];
            const sx = Math.round(p.x - view.x);
            const sy = Math.round(p.y - view.y);
            const alpha = Math.min(1, p.life / 14);
            ctx.globalAlpha = alpha;
            ctx.fillStyle = '#09070d';
            ctx.fillText(p.text, sx + 1, sy + 1);
            ctx.fillStyle = p.color;
            ctx.fillText(p.text, sx, sy);
        }
        ctx.globalAlpha = 1;
        ctx.textAlign = 'left';
    }
};
window.Effects = Effects;
