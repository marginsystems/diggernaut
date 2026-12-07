const titleScreen = {
    draw: function () {
        const ctx = canvasContext;
        // Live subterranean shaft backdrop!
        if (tileMap) {
            view.x = Math.floor((mapConfig.widthInTiles * mapConfig.tileSize - canvas.width) / 2);
            view.y = Math.floor(mapConfig.mapStartY * mapConfig.tileSize - 118 + Math.sin(ticker * 0.015) * 6);
            tileMap.draw();
        } else {
            clearScreen('#0d0b14');
        }

        // Subtle atmospheric darkening over backdrop so title pops crisply
        const veil = ctx.createLinearGradient(0, 0, 0, canvas.height);
        veil.addColorStop(0, 'rgba(9, 7, 15, 0.72)');
        veil.addColorStop(0.55, 'rgba(9, 7, 15, 0.45)');
        veil.addColorStop(1, 'rgba(9, 7, 15, 0.88)');
        ctx.fillStyle = veil;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Animated Diggernaut hero standing at the surface
        if (player) {
            const savedX = player.x;
            const savedY = player.y;
            player.x = view.x + canvas.width / 2 - 8;
            player.y = mapConfig.mapStartY * mapConfig.tileSize - player.height;
            player.facing = Math.sin(ticker * 0.03) >= 0 ? 1 : -1;
            player.draw();
            player.x = savedX;
            player.y = savedY;
        }

        // Title plate (native retro pixel frame)
        ctx.textAlign = 'center';
        ctx.font = 'bold 34px monospace';
        ctx.fillStyle = '#09070d';
        ctx.fillText('DIGGERNAUT', canvas.width / 2 + 2, 68);
        ctx.fillStyle = '#f39c12';
        ctx.fillText('DIGGERNAUT', canvas.width / 2, 66);

        ctx.font = 'bold 9px monospace';
        ctx.fillStyle = '#55efc4';
        ctx.fillText('ARCADE EDITION  ·  ENDLESS SUBTERRANEAN DESCENT', canvas.width / 2, 82);

        // Best run badge if player has played before
        const pb = loadDiggernautPB();
        if (pb.score > 0) {
            ctx.fillStyle = 'rgba(13, 11, 20, 0.82)';
            ctx.fillRect(canvas.width / 2 - 96, 92, 192, 16);
            ctx.strokeStyle = '#5c5048';
            ctx.lineWidth = 1;
            ctx.strokeRect(canvas.width / 2 - 96.5, 92.5, 193, 16);
            ctx.font = 'bold 9px monospace';
            ctx.fillStyle = '#ffeaa7';
            ctx.fillText(`BEST: ${pb.score} PTS  ·  MAX DEPTH: ${pb.depth}M`, canvas.width / 2, 103);
        }

        // Controls card
        const cardY = 186;
        ctx.fillStyle = 'rgba(12, 10, 18, 0.84)';
        ctx.fillRect(canvas.width / 2 - 196, cardY, 392, 54);
        ctx.strokeStyle = '#6f5c4d';
        ctx.lineWidth = 1;
        ctx.strokeRect(canvas.width / 2 - 196.5, cardY + 0.5, 393, 54);

        ctx.font = 'bold 9px monospace';
        ctx.fillStyle = '#f5ebd6';
        ctx.fillText('ARROWS / WASD: MOVE & AUTO-DIG     Z / X / SHIFT: RAPID DIG & STRIKE', canvas.width / 2, cardY + 17);
        ctx.fillStyle = '#a4d4ff';
        ctx.fillText('SPACE / UP / W: JUMP · HOLD IN AIR FOR HELICOPTER HOVER · WALL-JUMP', canvas.width / 2, cardY + 32);
        ctx.fillStyle = '#a89a8c';
        ctx.fillText('P: PAUSE   ·   M: MUTE   ·   R: RESTART   ·   F: FULLSCREEN', canvas.width / 2, cardY + 46);

        // Blinking call to action button
        const pulse = Math.sin(ticker * 0.1) > -0.35;
        ctx.fillStyle = pulse ? '#2ed573' : '#1e9e54';
        ctx.fillRect(canvas.width / 2 - 118, 252, 236, 24);
        ctx.fillStyle = '#09070d';
        ctx.fillRect(canvas.width / 2 - 116, 254, 232, 20);
        ctx.font = 'bold 11px monospace';
        ctx.fillStyle = pulse ? '#7bed9f' : '#55efc4';
        ctx.fillText('PRESS SPACE, ENTER OR CLICK TO DIG', canvas.width / 2, 268);

        ctx.font = '8px monospace';
        ctx.fillStyle = '#8b7e74';
        ctx.fillText('ORIGINAL BY RYAN MALM (MIT)  ·  OPEN WEB ARCADE', canvas.width / 2, 294);
        ctx.textAlign = 'left';
    },

    update: function () {
        if (
            Key.justPressed(Key.SPACE) ||
            Key.justPressed(Key.ENTER) ||
            Key.justPressed(Key.z) ||
            Key.justPressed(Key.x)
        ) {
            SFX.start();
            signal.dispatch('startGame');
        }
    },

    onClick: function () {
        SFX.start();
        signal.dispatch('startGame');
    }
};
