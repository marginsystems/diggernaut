class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.previousX = x;
        this.previousY = y;
        this.canJump = false;
        this.onWall = 0; // -1 left wall, 1 right wall
        this.width = 16;
        this.height = 24;
        this.speed = 0.85;
        this.xvel = 0;
        this.yvel = 0;
        this.xAccel = 0;
        this.yAccel = 0;
        this.digCooldown = 0;
        this.autoDigHold = 0;
        this.swingTimer = 0;
        this.swingDir = DOWN;
        this.facing = 1;
        this.hovering = false;
        this.invuln = 0;
        this.health = 100;
        this.energy = 100;
        this.friction = 0.78;
        this.walkCycle = 0;
        this.inventory = {
            ore: 0,
            gems: 0,
            hornets: 0,
            tilesDug: 0
        };

        this.limits = {
            minXVel: -4.2,
            maxXVel: 4.2,
            minYVel: -9.5,
            maxYVel: 13.5,
            hurtVelocity: 10.6,
            digCooldown: 9,
            healthMax: 100
        };

        this.gravity = 0.28;

        this.collider = {
            left: 0,
            right: 0,
            top: 0,
            bottom: 0,
            leftFeeler: { x: 0, y: 0 },
            rightFeeler: { x: 0, y: 0 },
            topFeeler: { x: 0, y: 0 },
            bottomFeeler: { x: 0, y: 0 }
        };
        this.updateCollider(x, y);
    }

    draw() {
        const ctx = canvasContext;
        const sx = Math.floor(this.x - view.x);
        const sy = Math.floor(this.y - view.y);

        // Warm headlamp cone illuminating subterranean caverns (with gentle organic flicker)
        const cx = sx + 8;
        const cy = sy + 7;
        const flicker = 86 + Math.sin(ticker * 0.19) * 3 + Math.sin(ticker * 0.43) * 1.5;
        const glow = ctx.createRadialGradient(cx, cy, 8, cx, cy, flicker);
        glow.addColorStop(0, 'rgba(255, 241, 186, 0.22)');
        glow.addColorStop(0.55, 'rgba(255, 224, 150, 0.065)');
        glow.addColorStop(1, 'rgba(255, 224, 150, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(cx - 94, cy - 94, 188, 188);

        // Blink during invulnerability frames
        if (this.invuln > 0 && ((this.invuln >> 2) % 2 === 0)) {
            return;
        }

        // Helicopter spinning Diggerang above helmet when hovering
        if (this.hovering) {
            const bladeW = (ticker % 4 < 2) ? 26 : 14;
            ctx.fillStyle = '#dfe6e9';
            ctx.fillRect(sx + 8 - Math.floor(bladeW / 2), sy - 5, bladeW, 2);
            ctx.fillStyle = '#74b9ff';
            ctx.fillRect(sx + 7, sy - 6, 2, 4);
        }

        // Boots & animated legs
        const step = Math.abs(this.xvel) > 0.35 && this.canJump ? Math.sin(this.walkCycle) * 2 : 0;
        ctx.fillStyle = '#3c2a21';
        ctx.fillRect(sx + 3, sy + 18 + (step > 0 ? 1 : 0), 4, 6);
        ctx.fillRect(sx + 9, sy + 18 + (step < 0 ? 1 : 0), 4, 6);

        // Indigo mining suit / overalls
        ctx.fillStyle = '#2e5984';
        ctx.fillRect(sx + 3, sy + 11, 10, 8);
        ctx.fillStyle = '#5386b8';
        ctx.fillRect(sx + 4, sy + 12, 8, 3);
        // Utility belt with unobtanium core
        ctx.fillStyle = '#5d4037';
        ctx.fillRect(sx + 3, sy + 16, 10, 2);
        ctx.fillStyle = '#55efc4';
        ctx.fillRect(sx + 7, sy + 16, 2, 2);

        // Head & face
        ctx.fillStyle = '#f3c6a5';
        ctx.fillRect(sx + 4, sy + 5, 8, 6);
        // Eye
        ctx.fillStyle = '#1b1721';
        ctx.fillRect(this.facing > 0 ? sx + 9 : sx + 5, sy + 7, 2, 2);

        // Hardhat + headlamp
        ctx.fillStyle = '#f39c12';
        ctx.fillRect(sx + 2, sy + 2, 12, 4);
        ctx.fillRect(sx + 4, sy + 0, 8, 3);
        ctx.fillStyle = '#ffeaa7';
        ctx.fillRect(this.facing > 0 ? sx + 11 : sx + 3, sy + 3, 2, 2);

        // Diggerang double-ended shovel (idle or active dig/swing arc!)
        if (this.swingTimer > 0) {
            ctx.fillStyle = '#ffeaa7';
            if (this.swingDir === LEFT) {
                ctx.fillRect(sx - 10, sy + 9, 12, 3);
                ctx.fillStyle = '#dfe6e9';
                ctx.fillRect(sx - 12, sy + 7, 4, 7);
            } else if (this.swingDir === RIGHT) {
                ctx.fillRect(sx + 14, sy + 9, 12, 3);
                ctx.fillStyle = '#dfe6e9';
                ctx.fillRect(sx + 24, sy + 7, 4, 7);
            } else if (this.swingDir === DOWN) {
                ctx.fillRect(sx + 6, sy + 21, 3, 10);
                ctx.fillStyle = '#dfe6e9';
                ctx.fillRect(sx + 4, sy + 29, 7, 4);
            } else if (this.swingDir === UP) {
                ctx.fillRect(sx + 6, sy - 9, 3, 10);
                ctx.fillStyle = '#dfe6e9';
                ctx.fillRect(sx + 4, sy - 11, 7, 4);
            }
        } else {
            // Slung on back / side
            ctx.fillStyle = '#c89d66';
            ctx.fillRect(this.facing > 0 ? sx + 1 : sx + 13, sy + 8, 2, 11);
            ctx.fillStyle = '#b2bec3';
            ctx.fillRect(this.facing > 0 ? sx : sx + 12, sy + 6, 4, 3);
        }
    }

    update() {
        if (this.invuln > 0) this.invuln--;
        if (this.digCooldown > 0) this.digCooldown--;
        if (this.swingTimer > 0) this.swingTimer--;

        const wasGrounded = this.canJump;
        const fallSpeedBefore = this.yvel;
        this.applyForces();
        this.handleCollisions();
        this.checkBounds();
        this.canJump = this.checkFloor();
        if (!wasGrounded && this.canJump && fallSpeedBefore > 2.2) {
            SFX.land(fallSpeedBefore);
            Effects.burst(this.x + 8, this.y + this.height, ['#9c8a76', '#6b5b4e'], 4, 1.3, 0.09);
        }
        this.onWall = this.checkWall();

        // Wall-slide slows descent nicely
        if (!this.canJump && this.onWall !== 0 && this.yvel > 2.2) {
            this.yvel = 2.2;
        }

        // Recharge energy gradually when standing on solid ground
        if (this.canJump && this.energy < 100) {
            this.energy = Math.min(100, this.energy + 0.38);
        }

        if (Math.abs(this.xvel) > 0.2) {
            this.walkCycle += 0.35;
        }
        if (Math.abs(this.xvel) < 0.05) {
            this.xvel = 0;
        }
        this.xAccel = 0;
        this.yAccel = 0;
    }

    updateCollider(x, y) {
        this.x = x;
        this.y = y;
        this.collider.top = this.y;
        this.collider.bottom = this.y + this.height;
        this.collider.left = this.x;
        this.collider.right = this.x + this.width;

        this.collider.leftFeeler.x = this.collider.left - 5;
        this.collider.leftFeeler.y = this.y + this.height / 2;
        this.collider.rightFeeler.x = this.collider.right + 5;
        this.collider.rightFeeler.y = this.y + this.height / 2;
        this.collider.topFeeler.x = this.x + this.width / 2;
        this.collider.topFeeler.y = this.collider.top - 6;
        this.collider.bottomFeeler.x = this.x + this.width / 2;
        this.collider.bottomFeeler.y = this.collider.bottom + 6;
    }

    applyForces() {
        this.previousX = this.x;
        this.previousY = this.y;
        this.yAccel += this.gravity;
        this.xvel += this.xAccel;
        this.yvel += this.yAccel;

        if (this.hovering && this.yvel > 1.35) {
            this.yvel = 1.35;
        }

        this.xvel = clamp(this.xvel, this.limits.minXVel, this.limits.maxXVel);
        this.yvel = clamp(this.yvel, this.limits.minYVel, this.limits.maxYVel);
        this.xvel *= this.friction;
    }

    handleCollisions(resolution = 4) {
        if (this.xvel !== 0) {
            const inc = this.xvel / resolution;
            for (let i = 0; i < resolution; i++) {
                const prev = this.x;
                this.updateCollider(this.x + inc, this.y);
                if (this.tileCollisionCheck(tileMap, 0)) {
                    this.updateCollider(prev, this.y);
                    this.xvel = 0;
                    break;
                }
            }
        }

        if (this.yvel !== 0) {
            const inc = this.yvel / resolution;
            for (let i = 0; i < resolution; i++) {
                const prev = this.y;
                this.updateCollider(this.x, this.y + inc);
                if (this.tileCollisionCheck(tileMap, 0)) {
                    if (this.yvel > this.limits.hurtVelocity) {
                        const fallDmg = Math.min(35, Math.round((this.yvel - this.limits.hurtVelocity) * 7) + 10);
                        this.hurt(fallDmg, 0, -2.5);
                    }
                    this.updateCollider(this.x, prev);
                    this.yvel = 0;
                    break;
                }
            }
        }
        this.updateCollider(this.x, this.y);
    }

    tileCollisionCheck(world, tileCheck) {
        const left = Math.floor(this.collider.left + 1);
        const right = Math.floor(this.collider.right - 1);
        const top = Math.floor(this.collider.top + 1);
        const bottom = Math.floor(this.collider.bottom - 1);

        const tl = world.getTileAtPosition(Math.floor(left / 32), Math.floor(top / 32));
        const tr = world.getTileAtPosition(Math.floor(right / 32), Math.floor(top / 32));
        const bl = world.getTileAtPosition(Math.floor(left / 32), Math.floor(bottom / 32));
        const br = world.getTileAtPosition(Math.floor(right / 32), Math.floor(bottom / 32));
        return tl > tileCheck || tr > tileCheck || bl > tileCheck || br > tileCheck;
    }

    moveLeft() {
        this.xAccel = -this.speed;
        this.facing = -1;
    }

    moveRight() {
        this.xAccel = this.speed;
        this.facing = 1;
    }

    checkFloor() {
        const leftFoot = tileMap.getTileAtPosition(
            Math.floor((this.collider.left + 2) / 32),
            Math.floor((this.collider.bottom + 2) / 32)
        );
        const rightFoot = tileMap.getTileAtPosition(
            Math.floor((this.collider.right - 2) / 32),
            Math.floor((this.collider.bottom + 2) / 32)
        );
        return leftFoot > 0 || rightFoot > 0;
    }

    checkWall() {
        const leftHit = tileMap.getTileAtPosition(
            Math.floor((this.collider.left - 2) / 32),
            Math.floor((this.y + this.height * 0.5) / 32)
        );
        if (leftHit > 0) return -1;
        const rightHit = tileMap.getTileAtPosition(
            Math.floor((this.collider.right + 2) / 32),
            Math.floor((this.y + this.height * 0.5) / 32)
        );
        if (rightHit > 0) return 1;
        return 0;
    }

    jump() {
        if (this.canJump) {
            this.yvel = -7.6;
            this.canJump = false;
            SFX.jump();
            Effects.burst(this.x + 8, this.y + this.height, ['#b5a592', '#7a6c60'], 5, 1.4, 0.08);
            return true;
        }
        if (this.onWall !== 0) {
            this.yvel = -6.8;
            this.xvel = -this.onWall * 4.4;
            this.facing = -this.onWall;
            SFX.jump();
            Effects.burst(this.x + (this.onWall > 0 ? 16 : 0), this.y + 12, ['#d2c5b4', '#8e7f72'], 5, 1.8, 0.08);
            return true;
        }
        return false;
    }

    helicopter() {
        if (!this.canJump && this.yvel > 0.6 && this.energy > 1) {
            this.hovering = true;
            this.energy = Math.max(0, this.energy - 0.85);
            SFX.hover();
            if (ticker % 4 === 0) {
                Effects.burst(this.x + 8, this.y - 3, ['#74b9ff', '#dfe6e9'], 1, 1.1, -0.02);
            }
        } else {
            this.hovering = false;
        }
    }

    dig(direction, isAuto = false) {
        if (this.digCooldown > 0) return false;

        let feeler;
        if (direction === LEFT) feeler = this.collider.leftFeeler;
        else if (direction === RIGHT) feeler = this.collider.rightFeeler;
        else if (direction === UP) feeler = this.collider.topFeeler;
        else feeler = this.collider.bottomFeeler;

        const tx = Math.floor(feeler.x / tileMap.tileWidth);
        const ty = Math.floor(feeler.y / tileMap.tileHeight);
        const tileVal = tileMap.getTileAtPosition(tx, ty);

        if (tileVal === TILE_EMPTY) {
            if (!isAuto) {
                this.swingDir = direction;
                this.swingTimer = 8;
                this.digCooldown = 10;
                SFX.swing();
            }
            return false;
        }

        const cx = tx * tileMap.tileWidth + tileMap.tileWidth / 2;
        const cy = ty * tileMap.tileHeight + tileMap.tileHeight / 2;
        this.swingDir = direction;
        this.swingTimer = 7;
        this.digCooldown = isAuto ? 11 : this.limits.digCooldown;

        switch (tileVal) {
            case TILE_UNBREAKABLE_STONE:
            case TILE_UNBREAKABLE_METAL:
                SFX.clink();
                Effects.burst(cx, cy, ['#dfe6e9', '#ffdd59'], 5, 2.0, 0.08);
                return false;

            case TILE_FALLING_ROCK:
                // Digging a falling boulder from side/below nudges it or clinks
                SFX.clink();
                Effects.burst(cx, cy, ['#9e8f8b', '#ffeaa7'], 4, 1.8, 0.1);
                return false;

            case TILE_EXPLOSIVE:
                tileMap.triggerFuse(tx, ty, 18, 0);
                screenShake(3);
                Effects.popup(cx, cy - 12, 'FUSE LIT!', '#ff6b6b');
                return true;

            case TILE_DIRT:
                tileMap.setTileAtPosition(tx, ty, TILE_EMPTY);
                this.inventory.tilesDug++;
                SFX.dig(false);
                screenShake(1.5);
                Effects.burst(cx, cy, ['#8a7460', '#5e4c3f', '#a68d73'], 8, 2.3, 0.14);
                playScreen.addScore(5);
                tileMap.checkUnsupportedRocksNear(tx, ty);
                return true;

            case TILE_UNOBTANIUM:
                tileMap.setTileAtPosition(tx, ty, TILE_EMPTY);
                this.inventory.tilesDug++;
                SFX.dig(true);
                screenShake(2.6);
                Effects.burst(cx, cy, ['#55efc4', '#2ed573', '#8a7460'], 12, 2.8, 0.12);
                spawnOreBurst(cx, cy, 3, 'ore');
                tileMap.checkUnsupportedRocksNear(tx, ty);
                return true;

            case TILE_DENSE_UNOBTANIUM: {
                const idx = tileMap.getIndexAtPosition(tx, ty);
                if (tileMap.hp[idx] > 1) {
                    tileMap.hp[idx]--;
                    SFX.dig(true);
                    screenShake(2.2);
                    Effects.burst(cx, cy, ['#b8ff6b', '#fff59d'], 8, 2.4, 0.1);
                    return true;
                }
                tileMap.setTileAtPosition(tx, ty, TILE_EMPTY);
                this.inventory.tilesDug++;
                SFX.dig(true);
                screenShake(3.8);
                Effects.burst(cx, cy, ['#b8ff6b', '#fff59d', '#2ed573'], 16, 3.2, 0.12);
                spawnOreBurst(cx, cy, 5, 'dense');
                tileMap.checkUnsupportedRocksNear(tx, ty);
                return true;
            }
        }
        return false;
    }

    hurt(damage, knockX = 0, knockY = 0) {
        if (this.invuln > 0) return;
        this.invuln = 48;
        this.health = Math.max(0, this.health - damage);
        if (knockX) this.xvel = knockX;
        if (knockY) this.yvel = knockY;
        SFX.hurt();
        screenShake(7);
        Effects.burst(this.x + 8, this.y + 12, ['#ff4757', '#ffeaa7'], 12, 3.0, 0.12);
        Effects.popup(this.x + 8, this.y - 6, `-${damage} HP`, '#ff6b6b');
        if (this.health <= 0) {
            this.die();
        }
    }

    die() {
        SFX.gameOver();
        signal.dispatch('gameOver', {
            score: playScreen.score,
            bestScore: playScreen.bestScore,
            isNewBest: playScreen.isNewBest,
            maxDepth: playScreen.maxDepth,
            ore: this.inventory.ore,
            gems: this.inventory.gems,
            hornets: this.inventory.hornets
        });
    }

    checkBounds() {
        const minX = tileMap.tileWidth * 2;
        const maxX = (tileMap.widthInTiles - 2) * tileMap.tileWidth - this.width;
        if (this.x < minX) {
            this.x = minX;
            this.xvel = 0;
        } else if (this.x > maxX) {
            this.x = maxX;
            this.xvel = 0;
        }
    }
}
