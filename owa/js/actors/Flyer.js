class Hornet {
    constructor(x, y) {
        this.homeX = x;
        this.homeY = y;
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.radius = 9;
        this.phase = Math.random() * Math.PI * 2;
        this.dead = false;
        this.facing = 1;
    }

    draw() {
        if (this.dead || !inView(this, 60)) return;
        const ctx = canvasContext;
        const sx = Math.round(this.x - view.x);
        const sy = Math.round(this.y - view.y);
        const wingUp = (ticker >> 1) % 2 === 0;

        // Fluttering translucent wings
        ctx.fillStyle = '#c8e6ff';
        if (wingUp) {
            ctx.fillRect(sx - 5, sy - 8, 4, 4);
            ctx.fillRect(sx + 1, sy - 8, 4, 4);
        } else {
            ctx.fillRect(sx - 6, sy - 5, 4, 3);
            ctx.fillRect(sx + 2, sy - 5, 4, 3);
        }

        // Striped amber & charcoal body
        ctx.fillStyle = '#1b1721';
        ctx.fillRect(sx - 6, sy - 4, 12, 8);
        ctx.fillStyle = '#ffb142';
        ctx.fillRect(sx - 4, sy - 3, 3, 6);
        ctx.fillRect(sx + 1, sy - 3, 3, 6);

        // Glowing crimson eye facing travel direction
        ctx.fillStyle = '#ff3838';
        ctx.fillRect(this.facing > 0 ? sx + 3 : sx - 5, sy - 2, 2, 2);
        // Stinger
        ctx.fillStyle = '#f5f6fa';
        ctx.fillRect(this.facing > 0 ? sx - 8 : sx + 6, sy + 1, 2, 2);
    }

    update() {
        if (this.dead || !inView(this, 240)) return;

        this.phase += 0.08;
        let targetX = this.homeX + Math.sin(this.phase * 0.55) * 44;
        let targetY = this.homeY + Math.cos(this.phase * 0.9) * 18;

        if (player) {
            const px = player.x + player.width / 2;
            const py = player.y + player.height / 2;
            const distToPlayer = Math.hypot(px - this.x, py - this.y);
            if (distToPlayer < 140) {
                targetX = px;
                targetY = py;
            }
        }

        const dx = targetX - this.x;
        const dy = targetY - this.y;
        const len = Math.hypot(dx, dy) || 1;
        this.vx += (dx / len) * 0.14;
        this.vy += (dy / len) * 0.14;
        this.vx *= 0.93;
        this.vy *= 0.93;

        const nextX = this.x + this.vx;
        const nextY = this.y + this.vy;
        if (tileMap.getTileAtPosition(Math.floor(nextX / 32), Math.floor(this.y / 32)) === TILE_EMPTY) {
            this.x = nextX;
        } else {
            this.vx *= -0.7;
        }
        if (tileMap.getTileAtPosition(Math.floor(this.x / 32), Math.floor(nextY / 32)) === TILE_EMPTY) {
            this.y = nextY;
        } else {
            this.vy *= -0.7;
        }
        if (Math.abs(this.vx) > 0.1) this.facing = this.vx >= 0 ? 1 : -1;

        if (!player) return;
        const px = player.x + player.width / 2;
        const py = player.y + player.height / 2;
        const dist = Math.hypot(px - this.x, py - this.y);

        // Shovel attack hitbox kills hornet cleanly
        if (player.swingTimer > 0 && dist < 30) {
            this.kill(false);
            return;
        }

        // Player collision: stomp from above or take sting damage
        if (dist < 15) {
            if (player.yvel > 1.2 && py < this.y - 2) {
                player.yvel = -6.8;
                player.canJump = false;
                this.kill(false);
            } else {
                player.hurt(15, px < this.x ? -4.2 : 4.2, -3.5);
                this.vx = px < this.x ? 3.5 : -3.5;
            }
        }
    }

    kill(silent) {
        if (this.dead) return;
        this.dead = true;
        player.inventory.hornets++;
        if (!silent) {
            SFX.hornetHit();
            screenShake(4);
            if (playScreen.triggerHitStop) playScreen.triggerHitStop(2);
        }
        Effects.burst(this.x, this.y, ['#ffb142', '#ff5252', '#ffffff', '#2f3640'], 12, 3.2, 0.12);
        playScreen.awardComboScore(200, this.x, this.y - 10, '#ffdd59');
        // Drop ore and occasional heart crystal
        actors.push(new Ore(this.x, this.y, 'ore'));
        if (player.health < 80 && Math.random() < 0.35) {
            actors.push(new Ore(this.x, this.y, 'heart'));
        }
    }
}
