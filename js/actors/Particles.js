// Visual effects: crumble debris, sparks, blast shockwaves, and floating pixel popups
const Effects = {
    particles: [],
    popups: [],
    rings: [],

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
