const gameOverScreen = {
    gameEndState: {
        score: 0,
        bestScore: 0,
        isNewBest: false,
        maxDepth: 0,
        ore: 0,
        gems: 0,
        hornets: 0
    },

    draw: function () {
        const ctx = canvasContext;
        if (tileMap) {
            tileMap.draw();
        } else {
            clearScreen('#09070d');
        }

        ctx.fillStyle = 'rgba(9, 7, 15, 0.82)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const s = this.gameEndState || {};
        const cx = canvas.width / 2;

        ctx.fillStyle = '#16111e';
        ctx.fillRect(cx - 156, 36, 312, 232);
        ctx.strokeStyle = '#ff6b6b';
        ctx.lineWidth = 2;
        ctx.strokeRect(cx - 156, 36, 312, 232);

        ctx.textAlign = 'center';
        ctx.font = 'bold 26px monospace';
        ctx.fillStyle = '#ff4757';
        ctx.fillText('RUN ENDED', cx, 72);

        if (s.isNewBest && s.score > 0) {
            ctx.fillStyle = '#f39c12';
            ctx.fillRect(cx - 56, 80, 112, 15);
            ctx.font = 'bold 9px monospace';
            ctx.fillStyle = '#09070d';
            ctx.fillText('★ NEW HIGH SCORE ★', cx, 90);
        }

        ctx.font = 'bold 16px monospace';
        ctx.fillStyle = '#ffeaa7';
        ctx.fillText(`SCORE: ${s.score || 0}`, cx, 118);

        ctx.font = 'bold 10px monospace';
        ctx.fillStyle = '#a89a8c';
        ctx.fillText(`BEST SCORE: ${s.bestScore || 0}`, cx, 134);

        // Stats grid
        ctx.fillStyle = 'rgba(9, 7, 15, 0.65)';
        ctx.fillRect(cx - 134, 146, 268, 56);
        ctx.strokeStyle = '#4e413b';
        ctx.lineWidth = 1;
        ctx.strokeRect(cx - 134.5, 146.5, 269, 56);

        ctx.font = 'bold 10px monospace';
        ctx.fillStyle = '#74b9ff';
        ctx.fillText(`MAX DEPTH: ${s.maxDepth || 0}M`, cx - 64, 168);
        ctx.fillStyle = '#55efc4';
        ctx.fillText(`ORE MINED: ${s.ore || 0}`, cx + 64, 168);
        ctx.fillStyle = '#ff85b3';
        ctx.fillText(`GEMS FOUND: ${s.gems || 0}`, cx - 64, 190);
        ctx.fillStyle = '#ffb142';
        ctx.fillText(`HORNETS: ${s.hornets || 0}`, cx + 64, 190);

        // Restart button
        const pulse = Math.sin(ticker * 0.1) > -0.35;
        ctx.fillStyle = pulse ? '#2ed573' : '#1e9e54';
        ctx.fillRect(cx - 112, 214, 224, 24);
        ctx.fillStyle = '#09070d';
        ctx.fillRect(cx - 110, 216, 220, 20);
        ctx.font = 'bold 10px monospace';
        ctx.fillStyle = '#7bed9f';
        ctx.fillText('SPACE / R / CLICK TO DIG AGAIN', cx, 230);

        ctx.font = '8px monospace';
        ctx.fillStyle = '#9c8f84';
        ctx.fillText('PRESS ESC FOR TITLE SCREEN', cx, 256);
        ctx.textAlign = 'left';
    },

    update: function () {
        if (
            Key.justPressed(Key.SPACE) ||
            Key.justPressed(Key.ENTER) ||
            Key.justPressed(Key.r) ||
            Key.justPressed(Key.z)
        ) {
            SFX.start();
            signal.dispatch('startGame');
        } else if (Key.justPressed(Key.ESCAPE)) {
            signal.dispatch('titleScreen');
        }
    },

    onClick: function () {
        SFX.start();
        signal.dispatch('startGame');
    }
};
