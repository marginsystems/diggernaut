const playScreen = {
    score: 0,
    bestScore: 0,
    bestDepth: 0,
    isNewBest: false,
    depth: 0,
    maxDepth: 0,
    nextDepthMilestone: 25,
    combo: 0,
    comboTimer: 0,
    paused: false,
    hitStop: 0,
    stratumBanner: '',
    stratumBannerTimer: 0,
    lastStratumIdx: 0,
    lastPostedScore: 0,
    lastPostMs: 0,
    pendingScoreTimer: null,

    triggerHitStop: function (frames) {
        this.hitStop = Math.max(this.hitStop, frames || 2);
    },

    reset: function () {
        const pb = loadDiggernautPB();
        this.score = 0;
        this.bestScore = pb.score;
        this.bestDepth = pb.depth;
        this.isNewBest = false;
        this.depth = 0;
        this.maxDepth = 0;
        this.nextDepthMilestone = 25;
        this.combo = 0;
        this.comboTimer = 0;
        this.paused = false;
        this.hitStop = 0;
        this.stratumBanner = 'SURFACE SHAFT';
        this.stratumBannerTimer = 95;
        this.lastStratumIdx = 0;
        this.lastPostedScore = 0;
        this.lastPostMs = 0;
        if (this.pendingScoreTimer) {
            clearTimeout(this.pendingScoreTimer);
            this.pendingScoreTimer = null;
        }
        SFX.setDepthMood(0);
        SFX.startMusic();

        actors.length = 0;
        Effects.reset();
        generateMap(mapConfig);
        populateMap();

        const startX = Math.floor(mapConfig.widthInTiles / 2) * mapConfig.tileSize + 8;
        const startY = mapConfig.mapStartY * mapConfig.tileSize - 24;
        player = new Player(startX, startY);
        view.x = clamp(player.x - canvas.width / 2, 0, tileMap.widthInTiles * tileMap.tileWidth - canvas.width);
        view.y = Math.max(0, player.y - canvas.height / 2);
    },

    addScore: function (pts, x, y, label, color) {
        if (pts <= 0) return;
        this.score += pts;
        if (this.score > this.bestScore) {
            this.bestScore = this.score;
            this.isNewBest = true;
            saveDiggernautPB(this.bestScore, Math.max(this.bestDepth, this.maxDepth));
        }
        if (x !== undefined && y !== undefined) {
            Effects.popup(x, y, label || `+${pts}`, color || '#ffeaa7');
        }
        this.maybePostScore(true);
    },

    awardComboScore: function (basePts, x, y, color) {
        this.combo = Math.min(5, this.combo + 1);
        this.comboTimer = 180; // 3 seconds to keep combo alive
        const pts = basePts * this.combo;
        const label = this.combo > 1 ? `+${pts} (${this.combo}X)` : `+${pts}`;
        this.addScore(pts, x, y, label, color);
        return pts;
    },

    maybePostScore: function (checkpoint) {
        if (this.score <= 0) return;
        const send = (val, isCp) => {
            this.lastPostedScore = Math.max(this.lastPostedScore, val);
            this.lastPostMs = Date.now();
            if (window.OWA && typeof window.OWA.score === 'function') {
                window.OWA.score(val, isCp ? { unit: 'pts', checkpoint: true } : { unit: 'pts' });
            }
        };
        if (!checkpoint) {
            if (this.pendingScoreTimer) {
                clearTimeout(this.pendingScoreTimer);
                this.pendingScoreTimer = null;
            }
            send(this.score, false);
            return;
        }
        if (this.score <= this.lastPostedScore) return;
        const elapsed = Date.now() - this.lastPostMs;
        if (elapsed >= 1600) {
            if (this.pendingScoreTimer) {
                clearTimeout(this.pendingScoreTimer);
                this.pendingScoreTimer = null;
            }
            send(this.score, true);
        } else if (!this.pendingScoreTimer) {
            this.pendingScoreTimer = setTimeout(() => {
                this.pendingScoreTimer = null;
                if (this.score > this.lastPostedScore) {
                    send(this.score, true);
                }
            }, 1600 - elapsed);
        }
    },

    checkDepthMilestones: function () {
        const currentTileY = Math.floor((player.y + player.height) / tileMap.tileHeight);
        this.depth = Math.max(0, (currentTileY - mapConfig.mapStartY) * 2);
        if (this.depth > this.maxDepth) {
            this.maxDepth = this.depth;
            if (this.maxDepth > this.bestDepth) {
                this.bestDepth = this.maxDepth;
                saveDiggernautPB(this.bestScore, this.bestDepth);
            }
            if (this.maxDepth >= this.nextDepthMilestone) {
                const bonus = 100 + Math.floor(this.nextDepthMilestone / 25) * 40;
                SFX.milestone();
                this.addScore(bonus, player.x + 8, player.y - 12, `${this.nextDepthMilestone}M! +${bonus}`, '#74b9ff');
                this.nextDepthMilestone += 25;
            }
        }

        // Depth stratum banners
        const strata = [
            { min: 0, name: 'SURFACE SHAFT' },
            { min: 50, name: 'SLATE CAVERNS' },
            { min: 120, name: 'EMERALD VEINS' },
            { min: 220, name: 'MAGMA ABYSS' }
        ];
        let idx = 0;
        for (let i = strata.length - 1; i >= 0; i--) {
            if (this.depth >= strata[i].min) {
                idx = i;
                break;
            }
        }
        if (idx > this.lastStratumIdx) {
            this.lastStratumIdx = idx;
            this.stratumBanner = strata[idx].name;
            this.stratumBannerTimer = 110;
            SFX.setDepthMood(idx);
        }
    },

    update: function () {
        if (Key.justPressed(Key.p) || Key.justPressed(Key.ESCAPE)) {
            this.paused = !this.paused;
            SFX.setMusicDucked(this.paused);
            return;
        }
        if (Key.justPressed(Key.m)) {
            SFX.toggleMute();
        }
        if (Key.justPressed(Key.r)) {
            SFX.start();
            signal.dispatch('startGame');
            return;
        }
        if (this.paused) {
            if (Key.justPressed(Key.SPACE) || Key.justPressed(Key.ENTER)) {
                this.paused = false;
                SFX.setMusicDucked(false);
            }
            return;
        }

        if (this.hitStop > 0) {
            this.hitStop--;
            return;
        }

        if (this.comboTimer > 0) {
            this.comboTimer--;
            if (this.comboTimer === 0) this.combo = 0;
        }
        if (this.stratumBannerTimer > 0) {
            this.stratumBannerTimer--;
        }

        this.handlePlayerInput();
        player.update();
        tileMap.updateHazards();

        for (let i = actors.length - 1; i >= 0; i--) {
            const a = actors[i];
            a.update();
            if (a.dead) {
                actors.splice(i, 1);
            }
        }

        Effects.update();
        this.checkDepthMilestones();
        this.followPlayer();
    },

    handlePlayerInput: function () {
        const left = Key.isDown(Key.LEFT) || Key.isDown(Key.a);
        const right = Key.isDown(Key.RIGHT) || Key.isDown(Key.d);
        const up = Key.isDown(Key.UP) || Key.isDown(Key.w);
        const down = Key.isDown(Key.DOWN) || Key.isDown(Key.s);
        const jumpDown = Key.isDown(Key.SPACE) || Key.isDown(Key.UP) || Key.isDown(Key.w);
        const jumpJustPressed = Key.justPressed(Key.SPACE) || Key.justPressed(Key.UP) || Key.justPressed(Key.w);
        const digHeld = Key.isDown(Key.z) || Key.isDown(Key.x) || Key.isDown(Key.j) || Key.isDown(Key.SHIFT);
        const digPressed = Key.justPressed(Key.z) || Key.justPressed(Key.x) || Key.justPressed(Key.j) || Key.justPressed(Key.SHIFT);

        if (left) player.moveLeft();
        else if (right) player.moveRight();

        // Jump on press, or helicopter hover while holding jump in mid-air
        if (jumpJustPressed && !digHeld) {
            player.jump();
        }
        if (jumpDown && !digHeld) {
            player.helicopter();
        } else {
            player.hovering = false;
        }

        // Explicit Dig / Shovel strike (rapid dig + upward dig + hornet melee)
        if (digHeld || digPressed) {
            let dir = player.facing > 0 ? RIGHT : LEFT;
            if (down) dir = DOWN;
            else if (up) dir = UP;
            else if (left) dir = LEFT;
            else if (right) dir = RIGHT;
            else if (player.canJump) dir = DOWN;
            player.dig(dir, false);
            player.autoDigHold = 0;
        } else if (down || left || right) {
            // Smooth auto-dig when pushing steadily into dirt/ore (intuitive single-hand flow!)
            player.autoDigHold++;
            if (player.autoDigHold >= 5) {
                const dir = down ? DOWN : (left ? LEFT : RIGHT);
                player.dig(dir, true);
            }
        } else {
            player.autoDigHold = 0;
        }

        if (Key.justReleased(Key.z) || Key.justReleased(Key.x) || Key.justReleased(Key.j)) {
            player.digCooldown = Math.min(player.digCooldown, 2);
        }
    },

    followPlayer: function () {
        const targetX = clamp(
            player.x + player.width / 2 - canvas.width / 2,
            0,
            tileMap.widthInTiles * tileMap.tileWidth - canvas.width
        );
        const targetY = clamp(
            player.y + player.height / 2 - canvas.height * 0.44,
            0,
            tileMap.heightInTiles * tileMap.tileHeight - canvas.height
        );

        view.x = Math.round(lerp(view.x, targetX, 0.16) + CameraShake.offsetX);
        view.y = Math.round(lerp(view.y, targetY, 0.16) + CameraShake.offsetY);
        view.x = clamp(view.x, 0, tileMap.widthInTiles * tileMap.tileWidth - canvas.width);
        view.y = clamp(view.y, 0, tileMap.heightInTiles * tileMap.tileHeight - canvas.height);
    },

    draw: function () {
        clearScreen('#0b0910');
        tileMap.draw();
        for (let i = 0; i < actors.length; i++) {
            actors[i].draw();
        }
        player.draw();
        Effects.draw();
        Effects.drawAmbiance(this.lastStratumIdx, this.depth, player.health > 0 && player.health <= 30);
        this.drawUI();

        if (this.paused) {
            this.drawPauseOverlay();
        }
    },

    drawUI: function () {
        const ctx = canvasContext;

        // Crisp dark retro HUD strip at top
        ctx.fillStyle = 'rgba(11, 9, 17, 0.84)';
        ctx.fillRect(0, 0, canvas.width, 26);
        ctx.fillStyle = '#3a302d';
        ctx.fillRect(0, 26, canvas.width, 1);

        // Score, Depth, Ore
        ctx.font = 'bold 10px monospace';
        ctx.fillStyle = '#ffeaa7';
        ctx.fillText(`SCORE ${String(this.score).padStart(6, '0')}`, 10, 16);

        ctx.fillStyle = '#74b9ff';
        ctx.fillText(`DEPTH ${this.depth}M`, 122, 16);

        ctx.fillStyle = '#55efc4';
        ctx.fillText(`ORE ${player.inventory.ore}`, 206, 16);

        // Active Combo badge
        if (this.combo > 1 && this.comboTimer > 0) {
            ctx.fillStyle = '#ff9f43';
            ctx.fillText(`${this.combo}X`, 264, 16);
            const barW = Math.round((this.comboTimer / 180) * 24);
            ctx.fillRect(264, 19, barW, 2);
        }

        // HP bar
        ctx.font = 'bold 8px monospace';
        ctx.fillStyle = '#ff6b6b';
        ctx.fillText('HP', 302, 15);
        ctx.fillStyle = '#2b1b22';
        ctx.fillRect(318, 8, 70, 9);
        const hpW = Math.round((player.health / player.limits.healthMax) * 68);
        ctx.fillStyle = player.health > 30 ? '#ff4757' : ((ticker >> 3) % 2 === 0 ? '#ff6b81' : '#b33939');
        ctx.fillRect(319, 9, hpW, 7);

        // Energy (Helicopter Hover) bar
        ctx.fillStyle = '#55efc4';
        ctx.fillText('HVR', 396, 15);
        ctx.fillStyle = '#14262b';
        ctx.fillRect(418, 8, 56, 9);
        const enW = Math.round((player.energy / 100) * 54);
        ctx.fillStyle = '#00d2d3';
        ctx.fillRect(419, 9, enW, 7);

        // Mute / Pause quick status
        ctx.font = 'bold 8px monospace';
        ctx.fillStyle = SFX.isMuted() ? '#ff6b6b' : '#9c8f84';
        ctx.fillText(SFX.isMuted() ? 'M:OFF' : 'M:SFX', 484, 15);
        ctx.fillStyle = '#9c8f84';
        ctx.fillText('P:II', 518, 15);

        // Stratum banner fade
        if (this.stratumBannerTimer > 0 && this.stratumBanner) {
            const alpha = Math.min(1, this.stratumBannerTimer / 25);
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = 'rgba(11, 9, 17, 0.78)';
            ctx.fillRect(canvas.width / 2 - 84, 34, 168, 18);
            ctx.strokeStyle = '#6f5c4d';
            ctx.strokeRect(canvas.width / 2 - 84.5, 34.5, 169, 18);
            ctx.font = 'bold 9px monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#ffeaa7';
            ctx.fillText(this.stratumBanner, canvas.width / 2, 46);
            ctx.restore();
            ctx.textAlign = 'left';
        }
    },

    drawPauseOverlay: function () {
        const ctx = canvasContext;
        ctx.fillStyle = 'rgba(9, 7, 15, 0.74)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = '#15111f';
        ctx.fillRect(canvas.width / 2 - 120, 96, 240, 114);
        ctx.strokeStyle = '#f39c12';
        ctx.lineWidth = 2;
        ctx.strokeRect(canvas.width / 2 - 120, 96, 240, 114);

        ctx.textAlign = 'center';
        ctx.font = 'bold 20px monospace';
        ctx.fillStyle = '#ffeaa7';
        ctx.fillText('PAUSED', canvas.width / 2, 126);

        ctx.font = 'bold 9px monospace';
        ctx.fillStyle = '#dfe6e9';
        ctx.fillText('P / ESC / SPACE : RESUME', canvas.width / 2, 152);
        ctx.fillText('R : NEW SHAFT   ·   M : TOGGLE AUDIO', canvas.width / 2, 170);
        ctx.fillStyle = '#55efc4';
        ctx.fillText(`DEPTH ${this.depth}M  ·  SCORE ${this.score}`, canvas.width / 2, 194);
        ctx.textAlign = 'left';
    },

    onClick: function () {
        if (this.paused) {
            this.paused = false;
            SFX.setMusicDucked(false);
        }
    }
};
