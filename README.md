# Diggernaut — Arcade Edition

A fast-paced 16-bit subterranean digging action roguelike inspired by *Super Motherload*, *Downwell*, and *Spelunky*. Tunnel deeper into procedurally carved caverns, harvest glowing Unobtanium veins, trigger explosive ore chain reactions, dodge falling boulders and patrolling Cave Hornets, and spin your Diggerang helicopter to survive huge drops.

## Controls
- **Move**: Arrow keys or `WASD`
- **Jump / Helicopter Hover**: `Space`, `Up`, or `W` (hold in mid-air to spin the Diggerang helicopter and break your fall; wall-slide and wall-jump off shaft walls)
- **Dig & Shovel Strike**: Push into blocks to auto-dig, or hold `Z` / `X` / `J` / `Shift` + direction for rapid digging, upward digging, and smashing Cave Hornets
- **Pause**: `P` or `Esc` · **Mute**: `M` · **Quick Restart**: `R` · **Fullscreen**: `F`

## Open Web Arcade — Arcade Edition
This fork is hosted at https://openwebarcade.com/games/diggernaut. Original game, design, and pixel art by **Ryan Malm** ([Rybar/diggernaut](https://github.com/Rybar/diggernaut)), released under the MIT License (see `LICENSE`).

Arcade Edition upgrades:
- Full-viewport crisp pixel scaling (`16:9`, zero scrollbars) and touch controls on mobile.
- Fixed prototype digging switch fallthroughs, feeler coordinates, ore physics, debug overlays, and restart state resets.
- Added working falling boulder traps with gem drops, 3×3 chain-reacting explosive ore, dense Unobtanium veins, patrolling Cave Hornets, Diggerang helicopter hover, wall-jumps, particles, headlamp lighting, and procedural Web Audio SFX.
- Full arcade scoring loop with combo chains, depth strata milestones, and live Open Web Arcade leaderboard reporting (`window.OWA.score`).

Run `./build-owa.sh` to create the self-contained static build in `owa/`.
