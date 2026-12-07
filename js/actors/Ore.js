class Ore {
    constructor(x, y, kind = 'ore') {
        this.x = x;
        this.y = y;
        this.kind = kind; // 'ore' | 'dense' | 'gem' | 'heart'
        const angle = Math.random() * Math.PI * 2;
        const spd = 1.4 + Math.random() * 2.2;
        this.xvel = Math.cos(angle) * spd;
        this.yvel = Math.sin(angle) * spd - 1.5;
        this.friction = 0.88;
        this.life = 0;
        this.dead = false;
    }

    draw() {
        if (!inView(this, 60)) return;
        const ctx = canvasContext;
        const bob = Math.sin(ticker * 0.14 + this.x) * 1.5;
        const sx = Math.round(this.x - view.x);
        const sy = Math.round(this.y - view.y + bob);

        if (this.kind === 'heart') {
            ctx.fillStyle = '#ff4757';
            ctx.fillRect(sx - 4, sy - 3, 3, 3);
            ctx.fillRect(sx + 1, sy - 3, 3, 3);
            ctx.fillRect(sx - 4, sy - 1, 8, 3);
            ctx.fillRect(sx - 2, sy + 2, 4, 2);
            ctx.fillStyle = '#ffd1d8';
            ctx.fillRect(sx - 3, sy - 2, 1, 1);
            return;
        }

        if (this.kind === 'gem') {
            ctx.fillStyle = '#d63078';
            ctx.fillRect(sx - 4, sy - 4, 8, 8);
            ctx.fillStyle = '#ff6b9d';
            ctx.fillRect(sx - 3, sy - 3, 6, 6);
            ctx.fillStyle = '#ffe6f0';
            ctx.fillRect(sx - 2, sy - 2, 2, 2);
            return;
        }

        const isDense = this.kind === 'dense';
        ctx.fillStyle = isDense ? '#1e8449' : '#0f7348';
        ctx.fillRect(sx - 3, sy - 4, 6, 8);
        ctx.fillRect(sx - 4, sy - 2, 8, 4);
        ctx.fillStyle = isDense ? '#c8ff57' : '#3be898';
        ctx.fillRect(sx - 2, sy - 3, 4, 6);
        ctx.fillStyle = '#f2fff8';
        ctx.fillRect(sx - 1, sy - 2, 2, 2);
    }

    update() {
        if (this.dead) return;
        this.life++;
        if (!inView(this, 260)) return;

        this.x += this.xvel;
        this.y += this.yvel;
        this.xvel *= this.friction;
        this.yvel *= this.friction;

        if (!player) return;
        const px = player.x + player.width / 2;
        const py = player.y + player.height / 2;
        const dx = px - this.x;
        const dy = py - this.y;
        const dist = Math.hypot(dx, dy);

        // Magnet range grows slightly once spawned for 8 frames
        const magnetRange = this.kind === 'gem' || this.kind === 'heart' ? 76 : 64;
        if (this.life > 6 && dist < magnetRange && dist > 0.1) {
            const pull = clamp((magnetRange - dist) / magnetRange, 0.2, 1) * 1.65;
            this.xvel += (dx / dist) * pull;
            this.yvel += (dy / dist) * pull;
        }

        if (this.life > 4 && dist < 14) {
            this.collect();
        }
    }

    collect() {
        this.dead = true;
        if (this.kind === 'heart') {
            player.health = Math.min(player.limits.healthMax, player.health + 20);
            SFX.heart();
            Effects.burst(this.x, this.y, ['#ff6b81', '#ffffff'], 8, 2.2, 0.05);
            Effects.popup(this.x, this.y - 6, '+20 HP', '#ff6b81');
            return;
        }
        if (this.kind === 'gem') {
            player.inventory.gems++;
            player.energy = Math.min(100, player.energy + 25);
            const pts = playScreen.awardComboScore(150, this.x, this.y - 8, '#ff85b3');
            SFX.gem();
            Effects.burst(this.x, this.y, ['#ff6b9d', '#ffeaa7', '#ffffff'], 10, 2.8, 0.06);
            return pts;
        }

        const base = this.kind === 'dense' ? 40 : 25;
        player.inventory.ore++;
        player.energy = Math.min(100, player.energy + (this.kind === 'dense' ? 14 : 9));
        playScreen.awardComboScore(base, this.x, this.y - 6, this.kind === 'dense' ? '#d4ff6b' : '#55efc4');
        SFX.ore(playScreen.combo);
        Effects.burst(this.x, this.y, ['#55efc4', '#b8ff6b'], 5, 1.8, 0.04);
    }
}

function spawnOreBurst(x, y, count, kind) {
    for (let i = 0; i < count; i++) {
        actors.push(new Ore(x, y, kind));
    }
}
