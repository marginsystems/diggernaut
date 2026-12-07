// Diggernaut — Arcade Edition entry point
var signal = new Signal();

const canvas = document.getElementById('canvas');
const canvasContext = canvas.getContext('2d');
canvas.width = 544;
canvas.height = 306;
canvasContext.imageSmoothingEnabled = false;

// Directions & tile types
const LEFT = 0;
const RIGHT = 1;
const UP = 2;
const DOWN = 3;

const TILE_EMPTY = 0;
const TILE_DIRT = 1;
const TILE_UNBREAKABLE_STONE = 2;
const TILE_UNBREAKABLE_METAL = 3;
const TILE_UNOBTANIUM = 4;
const TILE_FALLING_ROCK = 5;
const TILE_EXPLOSIVE = 6;
const TILE_DENSE_UNOBTANIUM = 7;

const GAMESTATE_TITLE = 0;
const GAMESTATE_PLAY = 1;
const GAMESTATE_GAME_OVER = 2;
const GAMESTATE_CREDITS = 3;

const FRAMERATE = 60;
const view = {
    x: 0,
    y: 0,
    width: 544,
    height: 306
};

const mapConfig = {
    widthInTiles: 36,
    heightInTiles: 420,
    tileSize: 32,
    mapStartY: 8
};

var gameState = GAMESTATE_TITLE;
var ticker = 0;
var loader = new AssetLoader();
var img = {};
var gameFont, tinyFont, tileMap, player;
var fps = FRAMERATE;
var then = 0;
var fpsInterval = 1000 / FRAMERATE;
const actors = [];

const PB_KEY = 'diggernaut_arcade_pb';

function loadDiggernautPB() {
    try {
        const raw = localStorage.getItem(PB_KEY);
        if (raw) {
            const p = JSON.parse(raw);
            return { score: Number(p.score) || 0, depth: Number(p.depth) || 0 };
        }
    } catch (e) {}
    return { score: 0, depth: 0 };
}

function saveDiggernautPB(score, depth) {
    try {
        localStorage.setItem(PB_KEY, JSON.stringify({ score, depth }));
    } catch (e) {}
}

const imageList = [
    'smallFont',
    '3x5font',
    'earthTiles',
    'background-earth-tiles',
    'placeholder-player',
    'basic-tiles'
];

function init() {
    img = loader.loadImages(imageList, loadingComplete);
}

function loadingComplete() {
    gameFont = new spriteFont(255, 128, 6, 9, img['smallFont']);
    tinyFont = new spriteFont(320, 240, 4, 6, img['3x5font']);

    generateMap(mapConfig);
    populateMap();

    const startX = Math.floor(mapConfig.widthInTiles / 2) * mapConfig.tileSize + 8;
    const startY = mapConfig.mapStartY * mapConfig.tileSize - 24;
    player = new Player(startX, startY);

    if (window.OWA && typeof window.OWA.ready === 'function') {
        window.OWA.ready();
    }
    begin(fps);
}

function begin(targetFps) {
    fpsInterval = 1000 / targetFps;
    then = performance.now();
    mainLoop(then);
}

function mainLoop(now) {
    requestAnimationFrame(mainLoop);
    const elapsed = now - then;
    if (elapsed >= fpsInterval) {
        then = now - (elapsed % fpsInterval);
        gameLoop();
    }
}

function gameLoop() {
    ticker++;
    CameraShake.update();

    if (Key.justPressed(Key.f)) {
        if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
            document.documentElement.requestFullscreen().catch(function () {});
        } else if (document.fullscreenElement && document.exitFullscreen) {
            document.exitFullscreen().catch(function () {});
        }
    }

    switch (gameState) {
        case GAMESTATE_TITLE:
            titleScreen.update();
            titleScreen.draw();
            break;
        case GAMESTATE_PLAY:
            playScreen.update();
            playScreen.draw();
            break;
        case GAMESTATE_GAME_OVER:
            gameOverScreen.update();
            gameOverScreen.draw();
            break;
        case GAMESTATE_CREDITS:
            creditsScreen.update();
            creditsScreen.draw();
            break;
    }
    Key.update();
}

function generateMap(config) {
    tileMap = new TileMap(config.widthInTiles, config.heightInTiles, config.tileSize, config.tileSize);
    const midX = Math.floor(config.widthInTiles / 2);

    // Fill subterranean earth with depth-scaled distribution of ores, boulders & explosives
    for (let ty = config.mapStartY; ty < config.heightInTiles; ty++) {
        const depth = ty - config.mapStartY;
        for (let tx = 0; tx < config.widthInTiles; tx++) {
            // Solid riveted metal shaft walls on far left & right edges
            if (tx <= 1 || tx >= config.widthInTiles - 2) {
                tileMap.setTileAtPosition(tx, ty, TILE_UNBREAKABLE_METAL);
                continue;
            }
            // Bedrock floor at bottom
            if (ty >= config.heightInTiles - 2) {
                tileMap.setTileAtPosition(tx, ty, TILE_UNBREAKABLE_METAL);
                continue;
            }

            // Friendly rich starter zone right beneath the surface so minute-1 digging immediately pops!
            if (depth === 0) {
                tileMap.setTileAtPosition(tx, ty, TILE_DIRT);
                continue;
            }
            if (depth <= 5 && Math.abs(tx - midX) <= 3) {
                const r0 = Math.random();
                if (r0 < 0.34) tileMap.setTileAtPosition(tx, ty, TILE_UNOBTANIUM);
                else if (r0 < 0.44) tileMap.setTileAtPosition(tx, ty, TILE_DENSE_UNOBTANIUM);
                else tileMap.setTileAtPosition(tx, ty, TILE_DIRT);
                continue;
            }

            const r = Math.random();
            const deepFactor = Math.min(1, depth / 160);
            const stoneChance = 0.05 + deepFactor * 0.08;
            const unobChance = 0.13 + deepFactor * 0.05;
            const denseChance = 0.03 + deepFactor * 0.06;
            const rockChance = 0.055 + deepFactor * 0.03;
            const boomChance = 0.045 + deepFactor * 0.04;

            let tile = TILE_DIRT;
            if (r < stoneChance) tile = TILE_UNBREAKABLE_STONE;
            else if (r < stoneChance + unobChance) tile = TILE_UNOBTANIUM;
            else if (r < stoneChance + unobChance + denseChance) tile = TILE_DENSE_UNOBTANIUM;
            else if (r < stoneChance + unobChance + denseChance + rockChance) tile = TILE_FALLING_ROCK;
            else if (r < stoneChance + unobChance + denseChance + rockChance + boomChance) tile = TILE_EXPLOSIVE;

            tileMap.setTileAtPosition(tx, ty, tile);
        }
    }

    // Carve inviting subterranean caverns & crystal vaults as you descend
    for (let c = 0; c < 85; c++) {
        const cx = 4 + Math.floor(Math.random() * (config.widthInTiles - 8));
        const cy = config.mapStartY + 6 + Math.floor(Math.random() * (config.heightInTiles - config.mapStartY - 14));
        const rad = 1.6 + Math.random() * 2.1;
        tileMap.tileFillCircle(cx, cy, rad, TILE_EMPTY);

        // Tuck explosive or dense unobtanium vein near cavern rim
        if (Math.random() < 0.65) {
            const vx = clamp(cx + (Math.random() < 0.5 ? -2 : 2), 3, config.widthInTiles - 4);
            tileMap.setTileAtPosition(vx, cy, Math.random() < 0.5 ? TILE_DENSE_UNOBTANIUM : TILE_EXPLOSIVE);
        }
    }

    // Ensure starting shaft entry right below player is clean dirt + glowing unobtanium bait
    tileMap.setTileAtPosition(midX, config.mapStartY, TILE_DIRT);
    tileMap.setTileAtPosition(midX, config.mapStartY + 1, TILE_UNOBTANIUM);
    tileMap.setTileAtPosition(midX - 1, config.mapStartY + 2, TILE_UNOBTANIUM);
    tileMap.setTileAtPosition(midX + 1, config.mapStartY + 2, TILE_UNOBTANIUM);
    tileMap.setTileAtPosition(midX, config.mapStartY + 3, TILE_DENSE_UNOBTANIUM);
}

function populateMap() {
    actors.length = 0;
    // Populate carved caverns with patrolling Cave Hornets & bonus Gems
    for (let ty = mapConfig.mapStartY + 7; ty < mapConfig.heightInTiles - 6; ty += 5) {
        for (let tx = 4; tx < mapConfig.widthInTiles - 4; tx += 4) {
            if (
                tileMap.getTileAtPosition(tx, ty) === TILE_EMPTY &&
                tileMap.getTileAtPosition(tx + 1, ty) === TILE_EMPTY
            ) {
                const wx = tx * mapConfig.tileSize + 16;
                const wy = ty * mapConfig.tileSize + 16;
                const roll = Math.random();
                if (roll < 0.24) {
                    actors.push(new Hornet(wx, wy));
                } else if (roll < 0.36) {
                    actors.push(new Ore(wx, wy, 'gem'));
                } else if (roll < 0.42) {
                    actors.push(new Ore(wx, wy, 'heart'));
                }
            }
        }
    }
}

// Keyboard, pointer & coarse-touch listeners
window.addEventListener('keydown', function (event) { Key.onKeydown(event); }, false);
window.addEventListener('keyup', function (event) { Key.onKeyup(event); }, false);
window.addEventListener('blur', function () {
    Key.clearAll();
    if (gameState === GAMESTATE_PLAY) {
        playScreen.paused = true;
        SFX.setMusicDucked(true);
    }
}, false);

canvas.addEventListener('pointerdown', function () {
    SFX.unlock();
    if (gameState === GAMESTATE_TITLE && titleScreen.onClick) {
        titleScreen.onClick();
    } else if (gameState === GAMESTATE_PLAY && playScreen.onClick) {
        playScreen.onClick();
    } else if (gameState === GAMESTATE_GAME_OVER && gameOverScreen.onClick) {
        gameOverScreen.onClick();
    }
});

// Touch buttons wiring (mobile coarse pointer)
document.querySelectorAll('.touch-btn').forEach(function (btn) {
    const code = Number(btn.getAttribute('data-key'));
    const press = function (e) {
        e.preventDefault();
        btn.classList.add('active');
        Key.setVirtual(code, true);
    };
    const release = function (e) {
        e.preventDefault();
        btn.classList.remove('active');
        Key.setVirtual(code, false);
    };
    btn.addEventListener('pointerdown', press);
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('pointerleave', release);
});

init();
