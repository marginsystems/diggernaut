class TileMap {
    constructor(widthInTiles = 36, heightInTiles = 420, tileWidth = 32, tileHeight = 32) {
        this.widthInTiles = widthInTiles;
        this.heightInTiles = heightInTiles;
        this.tileWidth = tileWidth;
        this.tileHeight = tileHeight;
        this.data = new Uint8Array(widthInTiles * heightInTiles);
        this.hp = new Uint8Array(widthInTiles * heightInTiles);
        this.variant = new Uint8Array(widthInTiles * heightInTiles);
        this.fallingRocks = [];
        this.fuses = [];

        for (let i = 0; i < this.variant.length; i++) {
            this.variant[i] = Math.floor(Math.random() * 5);
        }
    }

    inBounds(tx, ty) {
        return tx >= 0 && tx < this.widthInTiles && ty >= 0 && ty < this.heightInTiles;
    }

    getTileAtPosition(tx, ty) {
        if (!this.inBounds(tx, ty)) return TILE_UNBREAKABLE_METAL;
        return this.data[this.widthInTiles * ty + tx];
    }

    setTileAtPosition(tx, ty, value = 1) {
        if (!this.inBounds(tx, ty)) return;
        const idx = this.widthInTiles * ty + tx;
        this.data[idx] = value;
        if (value === TILE_DENSE_UNOBTANIUM) this.hp[idx] = 2;
        else if (value === TILE_DIRT || value === TILE_UNOBTANIUM || value === TILE_EXPLOSIVE) this.hp[idx] = 1;
        else this.hp[idx] = 0;
    }

    getIndexAtPosition(tx, ty) {
        return this.widthInTiles * ty + tx;
    }

    pixelToTileGrid(x, y) {
        return {
            x: Math.floor(x / this.tileWidth),
            y: Math.floor(y / this.tileHeight)
        };
    }

    pixelToTileIndex(x, y) {
        const tx = clamp(Math.floor(x / this.tileWidth), 0, this.widthInTiles - 1);
        const ty = clamp(Math.floor(y / this.tileHeight), 0, this.heightInTiles - 1);
        return this.getIndexAtPosition(tx, ty);
    }

    tileFillCircle(tx, ty, radius, value) {
        const rad = Math.floor(radius);
        for (let y = -rad; y <= rad; y++) {
            for (let x = -rad; x <= rad; x++) {
                if (x * x + y * y <= rad * rad) {
                    const nx = tx + x;
                    const ny = ty + y;
                    if (nx > 1 && nx < this.widthInTiles - 2 && ny > mapConfig.mapStartY + 1 && ny < this.heightInTiles - 2) {
                        this.setTileAtPosition(nx, ny, value);
                    }
                }
            }
        }
    }

    checkUnsupportedRocksNear(tx, ty) {
        for (let dx = -1; dx <= 1; dx++) {
            for (let dy = -3; dy <= 0; dy++) {
                const rx = tx + dx;
                const ry = ty + dy;
                if (!this.inBounds(rx, ry)) continue;
                if (this.getTileAtPosition(rx, ry) === TILE_FALLING_ROCK) {
                    if (this.getTileAtPosition(rx, ry + 1) === TILE_EMPTY) {
                        this.triggerFallingRock(rx, ry);
                    }
                }
            }
        }
    }

    triggerFallingRock(tx, ty) {
        if (this.getTileAtPosition(tx, ty) !== TILE_FALLING_ROCK) return;
        this.setTileAtPosition(tx, ty, TILE_EMPTY);
        this.fallingRocks.push({
            x: tx * this.tileWidth,
            y: ty * this.tileHeight,
            vy: 0,
            wobble: 22,
            fellDist: 0,
            tx
        });
        Effects.burst(tx * this.tileWidth + 16, (ty + 1) * this.tileHeight, ['#9e8b76', '#695c52'], 6, 1.4, 0.12);
    }

    triggerFuse(tx, ty, delay = 18, chain = 0) {
        if (!this.inBounds(tx, ty)) return;
        for (let i = 0; i < this.fuses.length; i++) {
            if (this.fuses[i].tx === tx && this.fuses[i].ty === ty) return;
        }
        this.fuses.push({ tx, ty, timer: delay, maxTimer: delay, chain });
        SFX.fuse();
    }

    explodeAt(tx, ty, chain = 0) {
        const cx = tx * this.tileWidth + this.tileWidth / 2;
        const cy = ty * this.tileHeight + this.tileHeight / 2;
        this.setTileAtPosition(tx, ty, TILE_EMPTY);
        SFX.explode();
        screenShake(8 + Math.min(4, chain * 2));
        Effects.ring(cx, cy, 58, '#ff7b3b');
        Effects.burst(cx, cy, ['#fff2a6', '#ff9f43', '#ff4757', '#6c5ce7', '#4a3d38'], 26, 4.4, 0.11);

        let tilesBlasted = 0;
        for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
                const nx = tx + dx;
                const ny = ty + dy;
                if (!this.inBounds(nx, ny)) continue;
                // Keep outer bedrock border walls intact
                if (nx <= 1 || nx >= this.widthInTiles - 2) continue;
                const t = this.getTileAtPosition(nx, ny);
                if (t === TILE_EMPTY) continue;
                if (t === TILE_EXPLOSIVE && (dx !== 0 || dy !== 0)) {
                    this.triggerFuse(nx, ny, 9, chain + 1);
                    continue;
                }
                const bx = nx * this.tileWidth + 16;
                const by = ny * this.tileHeight + 16;
                if (t === TILE_UNOBTANIUM) {
                    spawnOreBurst(bx, by, 3, 'ore');
                } else if (t === TILE_DENSE_UNOBTANIUM) {
                    spawnOreBurst(bx, by, 5, 'dense');
                } else if (t === TILE_FALLING_ROCK) {
                    actors.push(new Ore(bx, by, 'gem'));
                }
                this.setTileAtPosition(nx, ny, TILE_EMPTY);
                tilesBlasted++;
            }
        }

        const bonus = (chain > 0 ? 120 * (chain + 1) : 60) + tilesBlasted * 5;
        playScreen.addScore(bonus, cx, cy - 12, chain > 0 ? `CHAIN x${chain + 1}! +${bonus}` : `BLAST! +${bonus}`, '#ff9f43');
        if (playScreen.triggerHitStop) playScreen.triggerHitStop(2);

        // Damage nearby hornets
        for (let i = actors.length - 1; i >= 0; i--) {
            const a = actors[i];
            if (a instanceof Hornet) {
                const d = Math.hypot(a.x - cx, a.y - cy);
                if (d < 64) {
                    a.kill(true);
                }
            }
        }

        // Hurt player if caught too close to blast
        if (player) {
            const pd = Math.hypot((player.x + player.width / 2) - cx, (player.y + player.height / 2) - cy);
            if (pd < 52) {
                player.hurt(20, (player.x + player.width / 2) < cx ? -4 : 4, -5);
            }
        }

        this.checkUnsupportedRocksNear(tx, ty - 1);
    }

    updateHazards() {
        // Update explosive fuses
        for (let i = this.fuses.length - 1; i >= 0; i--) {
            const f = this.fuses[i];
            f.timer--;
            if (f.timer % 5 === 0) {
                SFX.fuse();
                Effects.burst(f.tx * 32 + 16, f.ty * 32 + 16, ['#ffdd59', '#ff5252'], 3, 2.0, 0.06);
            }
            if (f.timer <= 0) {
                this.fuses.splice(i, 1);
                this.explodeAt(f.tx, f.ty, f.chain);
            }
        }

        // Update falling rocks
        for (let i = this.fallingRocks.length - 1; i >= 0; i--) {
            const r = this.fallingRocks[i];
            if (r.wobble > 0) {
                r.wobble--;
                if (r.wobble === 0) {
                    SFX.rockFall();
                }
                continue;
            }
            r.vy = Math.min(9.5, r.vy + 0.42);
            r.y += r.vy;
            r.fellDist += r.vy;

            // Check crushing hornets
            for (let j = actors.length - 1; j >= 0; j--) {
                const a = actors[j];
                if (a instanceof Hornet) {
                    if (a.x > r.x - 4 && a.x < r.x + 36 && a.y > r.y && a.y < r.y + 34) {
                        a.kill(true);
                    }
                }
            }

            // Check hitting player
            if (player) {
                if (
                    player.x + player.width - 2 > r.x + 3 &&
                    player.x + 2 < r.x + 29 &&
                    player.y + player.height > r.y + 4 &&
                    player.y < r.y + 30
                ) {
                    player.hurt(25, player.x + 8 < r.x + 16 ? -3.5 : 3.5, 2);
                }
            }

            const belowTy = Math.floor((r.y + this.tileHeight) / this.tileHeight);
            const tx = Math.floor((r.x + 16) / this.tileWidth);
            const tileBelow = this.getTileAtPosition(tx, belowTy);
            if (tileBelow !== TILE_EMPTY) {
                if (tileBelow === TILE_EXPLOSIVE) {
                    this.triggerFuse(tx, belowTy, 4, 0);
                }
                const landTy = belowTy - 1;
                if (r.fellDist >= this.tileHeight * 1.6) {
                    // Shatters on impact and reveals a hidden gem!
                    SFX.rockFall();
                    screenShake(4);
                    Effects.burst(r.x + 16, landTy * this.tileHeight + 24, ['#a4978e', '#6f625c', '#ff6b81', '#70a1ff'], 14, 3.2, 0.14);
                    actors.push(new Ore(r.x + 16, landTy * this.tileHeight + 16, 'gem'));
                } else {
                    // Settles cleanly back into grid
                    this.setTileAtPosition(tx, landTy, TILE_FALLING_ROCK);
                    SFX.rockFall();
                    screenShake(2);
                }
                this.fallingRocks.splice(i, 1);
            }
        }
    }

    getStratumPalette(ty) {
        const depth = Math.max(0, ty - mapConfig.mapStartY);
        if (depth < 25) return { tint: null, bg: '#161117' };
        if (depth < 60) return { tint: 'rgba(62, 46, 78, 0.22)', bg: '#14101d' };
        if (depth < 110) return { tint: 'rgba(20, 74, 68, 0.25)', bg: '#0c1a19' };
        return { tint: 'rgba(98, 28, 22, 0.26)', bg: '#1e0c0d' };
    }

    draw() {
        const ctx = canvasContext;
        const left = Math.max(0, Math.floor(view.x / this.tileWidth));
        const right = Math.min(this.widthInTiles, Math.ceil((view.x + view.width) / this.tileWidth) + 1);
        const top = Math.max(0, Math.floor(view.y / this.tileHeight));
        const bottom = Math.min(this.heightInTiles, Math.ceil((view.y + view.height) / this.tileHeight) + 1);

        const earthImg = img['earthTiles'];
        const bgImg = img['background-earth-tiles'];

        // Sky backdrop above mapStartY
        const surfaceScreenY = mapConfig.mapStartY * this.tileHeight - view.y;
        if (surfaceScreenY > 0) {
            const skyH = Math.min(canvas.height, surfaceScreenY);
            const grad = ctx.createLinearGradient(0, 0, 0, Math.max(120, surfaceScreenY));
            grad.addColorStop(0, '#0d1021');
            grad.addColorStop(0.65, '#1d2238');
            grad.addColorStop(1, '#3b2b3d');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, canvas.width, skyH);

            // Pixel stars in twilight sky
            ctx.fillStyle = '#d9d3c7';
            for (let s = 0; s < 28; s++) {
                const sx = ((s * 97 + 23) % canvas.width);
                const sy = ((s * 53 + 11) % Math.max(40, Math.min(180, Math.floor(surfaceScreenY - 16))));
                const twinkle = ((ticker >> 4) + s) % 5 === 0 ? 1 : 2;
                ctx.fillRect(sx, sy, twinkle, 1);
            }
        }

        // Draw subterranean tiles
        for (let j = top; j < bottom; j++) {
            const pal = this.getStratumPalette(j);
            const sy = j * this.tileHeight - view.y;

            for (let i = left; i < right; i++) {
                const idx = j * this.widthInTiles + i;
                const tile = this.data[idx];
                const sx = i * this.tileWidth - view.x;

                if (tile === TILE_EMPTY) {
                    if (j >= mapConfig.mapStartY) {
                        if (bgImg) {
                            const bgVar = (i * 7 + j * 13) % 3;
                            ctx.drawImage(bgImg, bgVar * 32, 0, 32, 32, sx, sy, 32, 32);
                        } else {
                            ctx.fillStyle = pal.bg;
                            ctx.fillRect(sx, sy, 32, 32);
                        }
                        if (pal.tint) {
                            ctx.fillStyle = pal.tint;
                            ctx.fillRect(sx, sy, 32, 32);
                        }
                        // Soft cave occlusion shadow from solid tiles above/left
                        if (this.getTileAtPosition(i, j - 1) !== TILE_EMPTY) {
                            ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
                            ctx.fillRect(sx, sy, 32, 5);
                        }
                        if (this.getTileAtPosition(i - 1, j) !== TILE_EMPTY) {
                            ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
                            ctx.fillRect(sx, sy, 4, 32);
                        }
                    }
                    continue;
                }

                // Draw base earth texture for earth-embedded tiles
                if (
                    tile === TILE_DIRT ||
                    tile === TILE_UNOBTANIUM ||
                    tile === TILE_DENSE_UNOBTANIUM ||
                    tile === TILE_EXPLOSIVE
                ) {
                    const v = this.variant[idx];
                    if (earthImg) {
                        ctx.drawImage(earthImg, (3 + v) * 32, 0, 32, 32, sx, sy, 32, 32);
                    } else {
                        ctx.fillStyle = '#6f5c4d';
                        ctx.fillRect(sx, sy, 32, 32);
                    }
                    if (pal.tint) {
                        ctx.fillStyle = pal.tint;
                        ctx.fillRect(sx, sy, 32, 32);
                    }
                }

                if (tile === TILE_DIRT) {
                    // Surface turf cap
                    if (j === mapConfig.mapStartY) {
                        ctx.fillStyle = '#4e7d47';
                        ctx.fillRect(sx, sy, 32, 5);
                        ctx.fillStyle = '#73ab59';
                        ctx.fillRect(sx, sy, 32, 2);
                    }
                } else if (tile === TILE_UNBREAKABLE_STONE) {
                    ctx.fillStyle = '#2d313d';
                    ctx.fillRect(sx, sy, 32, 32);
                    ctx.fillStyle = '#454c5e';
                    ctx.fillRect(sx + 2, sy + 2, 28, 4);
                    ctx.fillRect(sx + 2, sy + 2, 4, 24);
                    ctx.fillStyle = '#1b1d26';
                    ctx.fillRect(sx + 2, sy + 28, 28, 3);
                    ctx.fillRect(sx + 28, sy + 4, 3, 27);
                    ctx.fillRect(sx + 10, sy + 12, 12, 2);
                    ctx.fillRect(sx + 16, sy + 14, 2, 9);
                } else if (tile === TILE_UNBREAKABLE_METAL) {
                    ctx.fillStyle = '#3a4252';
                    ctx.fillRect(sx, sy, 32, 32);
                    ctx.fillStyle = '#5c687d';
                    ctx.fillRect(sx + 1, sy + 1, 30, 3);
                    ctx.fillStyle = '#232833';
                    ctx.fillRect(sx + 1, sy + 28, 30, 3);
                    ctx.fillRect(sx, sy, 1, 32);
                    // Corner rivets
                    ctx.fillStyle = '#8b9bb4';
                    ctx.fillRect(sx + 4, sy + 5, 2, 2);
                    ctx.fillRect(sx + 26, sy + 5, 2, 2);
                    ctx.fillRect(sx + 4, sy + 24, 2, 2);
                    ctx.fillRect(sx + 26, sy + 24, 2, 2);
                } else if (tile === TILE_UNOBTANIUM) {
                    const pulse = (Math.sin(ticker * 0.08 + i + j) + 1) * 0.5;
                    ctx.fillStyle = '#158a57';
                    ctx.fillRect(sx + 6, sy + 7, 8, 9);
                    ctx.fillRect(sx + 17, sy + 15, 9, 10);
                    ctx.fillStyle = pulse > 0.5 ? '#55efc4' : '#2ed573';
                    ctx.fillRect(sx + 8, sy + 9, 4, 5);
                    ctx.fillRect(sx + 19, sy + 17, 5, 5);
                    ctx.fillStyle = '#d2fff0';
                    ctx.fillRect(sx + 9, sy + 9, 2, 2);
                    ctx.fillRect(sx + 20, sy + 17, 2, 2);
                } else if (tile === TILE_DENSE_UNOBTANIUM) {
                    const pulse = (Math.sin(ticker * 0.11 + i * 2 + j) + 1) * 0.5;
                    ctx.fillStyle = '#1f9d55';
                    ctx.fillRect(sx + 4, sy + 5, 24, 22);
                    ctx.fillStyle = pulse > 0.5 ? '#b8ff6b' : '#7bed9f';
                    ctx.fillRect(sx + 7, sy + 7, 9, 10);
                    ctx.fillRect(sx + 17, sy + 13, 8, 11);
                    ctx.fillStyle = '#fff59d';
                    ctx.fillRect(sx + 9, sy + 9, 4, 4);
                    ctx.fillRect(sx + 19, sy + 15, 3, 4);
                    if (this.hp[idx] === 1) {
                        // Cracked overlay after first dig hit
                        ctx.fillStyle = '#141118';
                        ctx.fillRect(sx + 6, sy + 14, 18, 2);
                        ctx.fillRect(sx + 14, sy + 7, 2, 17);
                    }
                } else if (tile === TILE_FALLING_ROCK) {
                    this.drawBoulder(ctx, sx, sy);
                } else if (tile === TILE_EXPLOSIVE) {
                    const blink = ((ticker >> 3) + i + j) % 2 === 0;
                    ctx.fillStyle = '#6e1920';
                    ctx.fillRect(sx + 5, sy + 5, 22, 22);
                    ctx.fillStyle = blink ? '#ff5252' : '#d63031';
                    ctx.fillRect(sx + 8, sy + 8, 16, 16);
                    ctx.fillStyle = blink ? '#ffeaa7' : '#ff9f43';
                    ctx.fillRect(sx + 12, sy + 12, 8, 8);
                    // Warning cross
                    ctx.fillStyle = '#2d0a0e';
                    ctx.fillRect(sx + 15, sy + 8, 2, 16);
                    ctx.fillRect(sx + 8, sy + 15, 16, 2);
                }

                // Crisp exposed edge highlight where air touches solid tile
                if (this.getTileAtPosition(i, j - 1) === TILE_EMPTY && j > mapConfig.mapStartY) {
                    ctx.fillStyle = 'rgba(255, 240, 215, 0.14)';
                    ctx.fillRect(sx, sy, 32, 2);
                }
            }
        }

        // Draw active flashing fuses
        for (let i = 0; i < this.fuses.length; i++) {
            const f = this.fuses[i];
            const sx = f.tx * 32 - view.x;
            const sy = f.ty * 32 - view.y;
            if ((f.timer >> 1) % 2 === 0) {
                ctx.fillStyle = 'rgba(255, 245, 160, 0.85)';
                ctx.fillRect(sx + 2, sy + 2, 28, 28);
            }
        }

        // Draw active falling rocks
        for (let i = 0; i < this.fallingRocks.length; i++) {
            const r = this.fallingRocks[i];
            const jx = r.wobble > 0 ? ((r.wobble % 2 === 0 ? -1 : 1) * 2) : 0;
            this.drawBoulder(ctx, Math.round(r.x - view.x) + jx, Math.round(r.y - view.y));
        }
    }

    drawBoulder(ctx, sx, sy) {
        ctx.fillStyle = '#42393a';
        ctx.fillRect(sx + 4, sy + 2, 24, 28);
        ctx.fillRect(sx + 2, sy + 5, 28, 22);
        ctx.fillStyle = '#756867';
        ctx.fillRect(sx + 6, sy + 4, 20, 22);
        ctx.fillStyle = '#9e8f8b';
        ctx.fillRect(sx + 7, sy + 5, 14, 6);
        ctx.fillStyle = '#2a2326';
        ctx.fillRect(sx + 10, sy + 16, 10, 2);
        ctx.fillRect(sx + 16, sy + 12, 2, 8);
        // Subtle gem glint inside falling boulder!
        ctx.fillStyle = '#ff6b81';
        ctx.fillRect(sx + 12, sy + 11, 3, 3);
    }
}
