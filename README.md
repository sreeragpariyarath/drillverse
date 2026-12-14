# DRILLVERSE 0.8.0 · standalone development build

Run `npm ci` and `npm run dev` from this directory with Node 24. The game needs WebGL 2. To serve the optimized build locally use `npm run build` then `npm run preview -- --port 4173 --strictPort`. Deploy the contents of dist/standalone together on a static HTTP server. Opening index.html directly via file:// will not load the modules reliably.

Press Start Digging or Space. Drag or use A/D or arrows to steer. Collect Gold, avoid hazards, and steer into bonuses while the drill keeps moving. Health runs out over time. At 85% temperature and above you lose health faster. Green crosses restore health and snowflakes cool the engine. Q attracts Gold, E activates Turbo, R protects you and Space or tapping the full Super Drill meter activates eight seconds of faster digging and 50% more Gold from broken blocks. Use P or Esc to pause and Finish & Collect to bank your haul. After reloading choose Resume or collect from your latest saved checkpoint.

On phones start upright for the portrait layout. Rotate either way during a dive to pause, then tap Resume. Tap the left or right half of the mine for a short move, hold to keep steering, or swipe to change direction. Tap an ability with a second finger while steering. Run `node tests/mobile.mjs` and `node tests/mobile-menu.mjs` against the standalone server on port 3000 or set GAME_URL.
Visit Workshop for machine upgrades, equipment and paint. Select Equipment and tap a mount on the machine to view compatible parts. Choose Missions to track goals and discoveries. Worlds lets you spend shared Gold to open new areas. Saves stay on the same browser profile and site origin. See [current scope](docs/PROGRESS.md) before distribution.

- `npm run crazygames` creates a separate ad-free SDK v3 build in dist/crazygames. This still needs portal testing.
- `npm run balance` runs the optional 3,000-run simulation. Use `GAME_URL=http://localhost:4173 npm run showroom` with the preview server for the workshop and recovery smoke test.
- `npm test` runs simulation, lifecycle and save tests.
- With the optimized server running, `npm run e2e` exercises Chromium and writes gameplay captures to evidence/. `npm run profile` samples frame intervals. Set CHROMIUM to your Chromium executable if it differs from /usr/bin/chromium. GAME_URL overrides the test URL.
- `npm run biomes` starts its own temporary Vite server and captures the five renderer fixtures.
- See [development evidence](docs/PROGRESS.md), [milestones](docs/TASKS.md) and [legacy audit](docs/LEGACY_AUDIT.md). Remaining release gates include owner review and physical-device and platform QA.

## Original handover follows

# Deepcore Rush | Codex handover
Snapshot: 12 December 2026. Owner goal: ship a commercially polished browser game with AI-led implementation, minimal cost and no prolonged pre-development research. Primary CrazyGames; fallback GamePix, then GameDistribution. No guaranteed revenue or acceptance.

## Start here
1. Extract this ZIP into a new local folder, open it in Codex, and initialize Git (`git init`) if needed. Keep the reference and legacy folders under version control.
2. Read AGENTS.md, docs/START_TASK.md and docs/DECISIONS.md. Attach reference/user-approved-direction.webp to the Codex task if image inspection is not available in its environment.
3. Run the legacy build via `cd legacy/v0.1 && python -m http.server 8000`, visit http://localhost:8000. It is a baseline, not a release candidate.
4. Paste docs/START_TASK.md into Codex. The recommended new implementation belongs in the repository root; preserve legacy unchanged.
5. Use the acceptance gates and QA register before release; verify platform rules from official sources before integrating or submitting.

## Package map
- AGENTS.md: persistent engineering and quality requirements
- docs/GDD.md: gameplay, economy, controls, progression
- docs/TDD.md: architecture, rendering, physics, saves and adapters
- docs/ART_DIRECTION.md: visual, UI, animation, audio direction
- docs/ASSET_MANIFEST.csv: tracked production assets and systems
- docs/EDGE_CASES.csv: explicit failures, expected outcomes and tests
- docs/QA_RELEASE.md: verification and performance gates
- docs/TASKS.md: dependency-based implementation milestones
- docs/PLATFORMS.md: business strategy, evidence caveats and submission
- docs/DECISIONS.md: design conflicts and resolutions
- docs/LEGACY_AUDIT.md: inspected existing code and risk findings
- docs/START_TASK.md: ready-to-paste Codex instruction
- reference/: original generated concept and user-supplied reference (the two uploaded WebP copies were byte-identical; only one retained)
- legacy/v0.1/: original HTML, JS and README, unchanged

This package contains a plan and the existing code, not a newly completed production game. No browser/runtime QA, platform approval, trademark clearance or device profiling has been performed in this packaging turn. No actual production GLB, final textures, music or SDK integration yet.

### Specialist machines
In Worlds, the recommended machine and world have separate controls and prices. Equip a specialist there or keep your current machine. All three machines work in every unlocked sector. Endless Expedition has no native bonuses. Daily Dive stays on the standard Pioneer.

- Pioneer — Quick Cut grants 20% more drilling power against dirt and stone in Surface Mines.
- Phantom Reaper — Soul Harvest prevents Shadow Crypt curses. Drilling a skull adds up to 5 extra Super Drill charge while the meter can recharge.
- Frostbreaker — Blizzard Burst prevents sliding in Frozen Abyss, adds 30% drilling power against loose, hard and reinforced ice, and shatters loose ice immediately to either side of a directly drilled patch.

Excavator and Titan purchases carry over to Phantom Reaper and Frostbreaker. Workshop → Paint → Reset paint applies the new factory finish to an owned machine. Resetting paint replaces the four current colors and keeps mounted equipment.

### Deep encounters
Surface Mines introduces steam vents from 160 m (7 damage and 10 heat for Pioneer, 12 and 18 otherwise) and the Basalt King from 320 m (scaling damage and 15 heat). Dodge the marked lane or shield the strike. Remote vent breaks are safe.
From 100 m, avoid red eyes in Shadow Crypt and red spikes in Frozen Abyss. You can clear these traps remotely. Repairs require direct collection in both worlds. Wear rises after 350 m and direct repairs weaken after 400 m in Crypt and Abyss, 700 m elsewhere.

The Crypt Warden starts hunting from 250 m and drains up to 25 charge on hit. The Frost Titan starts from 300 m and causes two seconds of sliding unless Frostbreaker is equipped. Move the drill centre outside the marked lane before impact or block with Shield at a cost of up to three seconds of remaining protection. Attacks wait for bonus choices to clear and get faster and more frequent with depth.

Run the specialist comparison with `VITE_BALANCE=1 npx vitest run tests/difficulty.test.ts --reporter=verbose`. Each row gives dodge mode, world, level, lower medians of depth, Gold and seconds, then maximum Gold for 20 seeds. Use `node tests/hunters.mjs` for staged renderer captures.

### Difficulty and progression
Shadow Crypt and Frozen Abyss cost 15,000 and 35,000 Gold. Phantom Reaper and Frostbreaker cost 12,000 and 30,000 Gold. Existing ownership and balances carry over. The garage shows base stats. In the three named worlds an off-world machine loses 23% drill power and 22% descent speed, builds 22% more heat and wears faster. These penalties do not apply to Endless or Daily. In Shadow Crypt, Super Drill grants Reaper 1.5 s of protection if the shield is available. In Frozen Abyss, Frostbreaker gains speed, steering, cooling and damage resistance to ice hazards.

Patrols start from 160 m and wait for a clear window between pickups and bosses. Dodge the indicated lane. Rock crabs add heat, bats drain charge and wolves cause slipping. From 260 m, saws break combos, skeletal hands slow steering and icicles cause damage and slipping. Remote breaks can safely clear these obstacles. Shield stops direct hits but cannot eliminate deep wear. Drill deposits directly for full Gold. Magnet and blast payouts use a reduced rate with no added frenzy or combo multiplier.

Run `VITE_BALANCE=1 npx vitest run tests/study.test.ts --reporter=verbose` for 480 deterministic trials. Each row gives world, rig, upgrade level, ability use, lower medians for Gold, depth and five-second gain, then maximum five-second gain and maximum run Gold. Windows are sampled once per second. Runs end at death or 180 seconds. Steering responds only to marked attacks. Run `node tests/patrol.mjs` for staged captures.
