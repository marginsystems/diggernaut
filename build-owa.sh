#!/bin/sh
set -e
rm -rf owa
mkdir -p owa/js/core owa/js/actors owa/js/screens owa/img
cp index.html style.css LICENSE owa/
cp js/main.js js/events.js owa/js/
cp js/core/animation.js js/core/spritesheet.js js/core/AssetLoader.js js/core/sfx.js js/core/graphics.js js/core/Signal.js js/core/util.js owa/js/core/
cp js/actors/Particles.js js/actors/TileMap.js js/actors/Ore.js js/actors/Flyer.js js/actors/Player.js owa/js/actors/
cp js/screens/titleScreen.js js/screens/playScreen.js js/screens/gameOverScreen.js js/screens/creditsScreen.js owa/js/screens/
cp img/smallFont.png img/3x5font.png img/earthTiles.png img/background-earth-tiles.png img/placeholder-player.png img/basic-tiles.png owa/img/
