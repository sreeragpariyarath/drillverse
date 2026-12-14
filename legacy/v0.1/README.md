# Deepcore Rush — playable vertical slice

Open `index.html` in a modern desktop or mobile browser with WebGL 2, or serve this folder via `python -m http.server 8000`. No npm packages, external assets, or network requests are needed. The game uses a custom instanced WebGL 2 renderer and synthesized Web Audio.

Controls: A/D or arrows, pointer drag, Q magnet, E overdrive, R shield, Esc/P pause. On touch, drag the scene and use the ability buttons.

Implemented: procedural destructible terrain; actual 3D mesh drill, gems, rocks and debris; five depth palettes; chain reactions; four persistent upgrades; hull and heat; audio; title, settings, pause and garage screens; local save; responsive HUD; basic adaptive resolution. Runs are banked only on completion or explicit cash-out. In-progress runs are not saved.

Status: development vertical slice, not a finished CrazyGames submission. JavaScript syntax checked; runtime rendering, browser behavior, gameplay balance and performance require real browser validation. No CrazyGames SDK, ads, cloud saves, daily challenge, authored GLB art, advanced music, post-processing bloom, or final store artwork. Custom WebGL and JavaScript are a deliberate departure from the proposed Three.js/TypeScript stack to keep this first build fully offline and dependency-free.
