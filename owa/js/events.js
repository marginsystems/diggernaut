signal.addEventListener('startGame', function () {
    playScreen.reset();
    gameState = GAMESTATE_PLAY;
});

signal.addEventListener('gameOver', function (event) {
    const state = event.params || {};
    gameOverScreen.gameEndState = state;
    playScreen.maybePostScore(false);
    gameState = GAMESTATE_GAME_OVER;
});

signal.addEventListener('titleScreen', function () {
    SFX.stopMusic();
    gameState = GAMESTATE_TITLE;
});

signal.addEventListener('credits', function () {
    gameState = GAMESTATE_CREDITS;
});
