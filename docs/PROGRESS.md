## RC2 · CrazyGames progress save

Initialize SDK v3 before loading the Vault. Use SDK.data for all CrazyGames progress including backup and reset. Missing SDK gives session-only play. Standalone uses browser storage. npm test passed 77 with four simulations skipped. node tests/season.mjs passed with simulated SDK storage and blocked SDK. Verify reload in live portal Preview with Data Module selected. SDK audio muting is not enabled.

## RC1 · 14 December 2026

Added least-seen bonus priority, damage reports, UTC contracts, per-machine finishes and five Expedition encounters. Expedition textures load on demand. VITE_BALANCE=1 vitest run passed 81 tests. Chromium routes, render-budget and expedition fixtures passed. After landscape CSS fix both platform builds and node tests/season.mjs passed including simulated SDK success and failure. Both ZIPs passed unzip -tq. CrazyGames Preview and physical-device checks outstanding.

## Difficulty and progression · 14 December 2026

Repriced unowned unlocks, revised remote Gold, direct repairs, shield wear and vehicle matching. Integrated three patrols and three terrain hazards. npm run build and npm run crazygames passed with chunk warnings. VITE_BALANCE=1 vitest run passed 73 tests including 480 study trials. Maximum sampled five-second Gold was 851. Level-five stacked median depths in Frozen were 1112 Pioneer, 1168 Reaper and 1808 Frostbreaker. No-steering starter simulations using abilities and buying no upgrades reached the first machine in 16–17 minutes and first paid world in 41–43 minutes. node tests/patrol.mjs and node tests/specialists.mjs passed in Chromium. Physical phone and player progression feedback pending.

## Bonus visibility · 14 December 2026

Repaint late power-up icons and restrict the relic extension to Endless Alien Core. npm test passed 62 with 3 optional simulations skipped. Both builds passed. node tests/late-icons.mjs verified staged portrait pickup recovery. tests/check-offers.test.ts sampled 100 seeds per world to 500 m or death.

## Surface Mines · 14 December 2026

Steam vents and Basalt King integrated. Inspected desktop and portrait fixtures from node tests/hunters.mjs. npm test passed 61 tests with three optional simulations skipped. New player difficulty on hardware pending.

## Encounter art · 14 December 2026

New shared generated WebP atlas on sculpted relief meshes with eye glow and sparks. Gameplay unchanged. npm test passed 58 tests with three optional simulations skipped. Standalone and CrazyGames builds passed with size warnings. Inspected desktop and portrait Chromium captures from node tests/hunters.mjs. Physical device review pending.

## Specialist difficulty · 14 December 2026

Added two recurring lane attacks and two contact traps. Reduced remote farming and skull rewards. Standalone and CrazyGames builds passed with chunk size warnings. All 61 tests passed including optional simulations. Level 5 lower median Gold across 20 automated seeds without steering was 5233 in Crypt and 5940 in Abyss. Dodging yielded 10035 and 8229 respectively. Inspected staged Chromium renders. Physical device and human difficulty tests remain open.

## Touch speed · 14 December 2026

Default lateral touch speed raised 20%. Sensitivity affects tap and hold speed plus swipe reversal. Both builds, 52 standard tests and mobile Chromium checks passed. Two optional simulations skipped. Physical phone feel pending.

## Screen-half steering · 14 December 2026

Removed the steering buttons. Touch the mine to move toward that side, hold for continuous motion or swipe to reverse. Updated instructions. node tests/mobile.mjs passed tap and hold checks in both orientations, swipe reversal, multi-touch abilities and rotation. Both platform builds and 51 standard tests passed. Two optional simulations skipped. Physical phone testing pending.

## Mobile menu artwork · 14 December 2026

Embedded compact copies of the icon, sector and workshop sheets beneath the full images. Regenerate with node scripts/menu-previews.mjs if source sheets change. Standalone and CrazyGames builds passed, 51 standard tests passed, two optional simulations skipped. node tests/menu-art.mjs verified stalled and blocked WebP downloads at 370 × 650 in Chromium. Physical iOS verification pending.

## Touch steering · 14 December 2026

Added blue arrows for tap and hold, a brief input window for quick swipes and cancellation cleanup. node tests/mobile.mjs passed with eight viewport checks, portrait and landscape arrow movement, quick swipes, simultaneous ability presses and rotation. Both platform builds passed. npm test passed 51 with two optional skips when rerun separately after a balance timeout during browser testing. Hardware confirmation pending.

## Dedicated vehicle chassis · 14 December 2026

See FLEET.md and evidence/fleet.png. Replaced shared specialist bodies and cutters. Both builds passed. npm test passed 50 with two optional skips on isolated rerun after a timeout under concurrent browser load. Chromium fleet, specialist workshop and dive fixtures passed. Physical phone review pending.

## Native machine specialties · 14 December 2026

Pioneer Quick Cut, Phantom Reaper Soul Harvest and Frostbreaker Blizzard Burst are live. Optional machine selection in Worlds, 3D silhouettes and cutter lighting, old slot IDs, painted loadouts and checkpoint compatibility. See README for rules. npm run build and npm run crazygames passed. npm test passed 50 with two optional simulations skipped. node tests/specialists.mjs checked purchases and phone layouts. node tests/specialist-dive.mjs captured both themed renderer fixtures. No physical device check or updated balance measurements.

## Pause, bonus audio and balance · 14 December 2026

Added pause bonus status and 13 sound families. Both builds, 45 standard tests, both optional simulations, pause recovery and Double Gems browser checks, and 60-dive render stress passed. See BONUS_REVIEW.md for measured results and physical test limits. No price changes.

## Bonus circle effects · 14 December 2026

All 24 perk IDs now trigger themed collection effects and short descriptions. Checked a frame per perk in Chromium using tests/bonus-effects.mjs, see evidence/bonus-effects.png. Both builds and standard suite passed. Physical phone testing pending.

## Repair and coolant effects · 14 December 2026

Five rising green crosses and a 16-shard ice burst reuse the bounded particle system. Verified both captures in portrait Chromium with tests/medicine.mjs. Both builds passed and 44 tests passed with two optional tests skipped.

## Bonus contact feedback · 14 December 2026

Cutter contact now triggers a ring, reward sound and independent confirmation. Double Gems shows a persistent multiplier and recent gains. Both platform builds passed, 44 tests passed and two optional tests skipped. Verified recovery, contact, crystal payout and banner expiry in portrait Chromium emulation with tests/bonus.mjs. Physical phones remain unverified.

## Mobile touch and rotation · 14 December 2026

Portrait-first layout without orientation lock. Pause and Super Drill handle secondary touch presses. Larger targets, separate hint and charge rows, and landscape safe-area offsets. Rotation pauses a live dive, with a media query fallback where the orientation API is unavailable. 43 standard tests and both platform builds passed. Two optional simulations skipped. Chromium emulation checked eight HUD viewport sizes, three menu sizes, real touch dispatch with steering, pause, second-finger abilities, seeded full-charge recovery and rotation. See tests/mobile*.mjs and evidence/touch-*.png. Physical phones remain unverified.

## Font-first startup and crystal fracture · 13 December 2026

Inline Exo 2 and Barlow Condensed load before the main module. The first React commit dismisses the loader. Crystal height no longer depends on the tile above. Damage separates and shortens the facets before a bounded colour-matched shatter. Both builds passed with existing chunk warnings. 43 standard tests passed and two optional simulations were skipped. Chromium boot recovery and tests/crystals.mjs passed at an emulated phone size. Physical mobile checks remain open.

## Dive polish and progression · 13 December 2026

See [dive pass](DIVE_PASS.md) for results and limitations. 42 standard tests passed and a subsequent lifecycle run passed all three tests including one new checkpoint regression (43 distinct tests). Chromium gameplay, both platform builds and the 60-dive WebGL stress test passed. The session experiment ran separately. The optional 3,000-run sweep was not repeated.

## Rendering and reliability pass · 13 December 2026

Startup now constructs only the selected drill. The renderer creates themed tile meshes and perk labels on demand. It skips empty batches and updates only populated instance ranges. npm run test:render exercises 12 rig changes across three worlds in Chromium at 300 × 160 CSS pixels with WebP blocked. WebGL bufferSubData transfers fell from 750624 bytes per sampled second frame at 395fc55 to 44916–73568 bytes. Counts stabilized at 61 geometries and 17 textures. The probe measures buffer traffic and renderer counters only. Long sessions and physical-device FPS remain open.

36 standard tests passed, optional balance skipped. Standalone and CrazyGames builds passed with the existing chunk advisory. SDK checks passed on both outputs and rejected a swapped build. Showroom passed. See tests/render-budget.mjs, tests/lifecycle.test.ts and tests/drillverse.test.ts.

## Title render budget · 13 December 2026

Baseline tag baseline-live-mine. Limit animated home rendering to 30 Hz and cache still previews until resize, quality change, terrain texture arrival or preview replacement. No gameplay simulation change. 34 tests passed including preview timing at 60, 90, 120 and 144 Hz. Optional balance suite skipped. Standalone, CrazyGames and Chromium home checks passed. Large bundle warning remains. No hardware FPS claim.

## Live mine and flow audit · 13 December 2026

See [flow audit](FLOW_AUDIT.md). Standalone and CrazyGames builds passed with a chunk size warning. 29 standard tests passed. Browser, routes, boot, home and showroom suites passed during this pass. Optional balance simulation was skipped.

## Workshop stability, launch shaft and sound pass · 13 December 2026

- Before editing, the workshop tabs shifted by 33 CSS pixels at 1260×1040 and 56 at 390×844. After reserving rack space, node tests/tray.mjs measured zero vertical movement across all three modes at six viewport sizes. This test isolates layout with the frame loop stopped. Smaller screens and real touch devices still need manual checks.
- The home view uses original SVG shaft segments around the existing Three.js machine. The sector changes the lighting. World cards and workshop illustration remain unchanged.
- Synthesized layers add material impacts, secondary debris, reflections, escalating Gold notes, differentiated abilities and stereo placement. Cached samples use a 10 ms tail fade. npm test passed 28 tests including sample checks. The optional balance suite was skipped this pass. The long Alien Core simulation has a 30 s timeout to allow concurrent browser work. Chromium e2e and both builds passed with the existing Vite chunk advisory. Listening checks on phone speakers and headphones remain open.

# DRILLVERSE 0.8.0 · 13 December 2026

Concept B is integrated into the playable build. See evidence/ for Chromium captures. The design/ directory holds the separate art review and earlier diagnostics. Its sample data and review controls are excluded from the release builds.

- Workshop has a live rig, attachment points, upgrade tray and paint controls. Part meshes are shared with the mine. World cards, missions and discoveries use saved records.
- Manual bonuses use world rows and steering contact. Missing a group gives no bonus. Auto-pick remains available. Super Drill charge replaces Frenzy. Gold blocks add three points and other broken blocks add one. Space or a tap spends 100 points for eight seconds.
- Version 4 imports earlier saves on the same origin and tracks goal progress. Keep previous keys for fallback. The checkpoint includes active pickup positions.
- npm run balance passed 3,000 unsteered simulations. Median seconds / metres / Gold were Pioneer 91 / 619 / 565, Excavator 116 / 711 / 762 and Titan 159 / 704 / 1938. These are simulation results only.
- npm run build and npm run crazygames passed with Vite's large chunk advisory. npm test passed 27 tests. Chromium e2e and showroom checks passed with software rendering. The showroom uses a controlled animation clock and triggered clicks for repeatability.
- Open checks include physical touch and frame pacing, maximum-speed pickup legibility, portal SDK verification, title and licensing review, and final lighting and art review against the supplied references. The menu and part renderer use JavaScript with typed boundaries. No public submission.

# DRILLVERSE 0.7.0 · 13 December 2026

## UI and terrain revision

25 default tests and Chromium gameplay and showroom suites passed. See evidence/equipment.png, missions.png and discoveries.png. Added Lucide notices. Bonuses recur every 240 m after the first depth trigger plus chest events. Previous balance figures predate this cadence. Physical touch and intermittent stalls still need verification. Snow and crypt terrain are a partial visual pass.


Playable development build. This section supersedes the archived 0.2 notes below. The original handover and legacy game remain intact. The screenshots in evidence/ are refreshed in place by the browser suites.

[Workshop](../evidence/titan.png) · [Portrait workshop](../evidence/mobile-shop.png) · [Shadow Crypt](../evidence/crypt.png) · [Frozen Abyss](../evidence/frozen.png) · [Shield](../evidence/shield.png)

## Play and progression

Surface Mines is free. Shadow Crypt costs 7,500 Gold and Frozen Abyss costs 20,000 Gold. Endless Expedition keeps the original continuous five-region mode. Pioneer is free, Excavator costs 5,000 Gold and Titan costs 20,000 Gold. These prices are provisional. Each machine tracks 12 upgrades, equipment and colours. Ten modules fit four slot types. Perks now use steering choices or automatic selection. Added Frenzy, missions, new effects, layered sound and a live workshop preview.

On the same origin, old schema 2 balances and records import to drillverse.v3. Pioneer inherits upgrades. A pending old reward is settled, since the old format cannot reconstruct the terrain. The prior key is retained. Version 3 saves the simulation every five seconds and when pausing. A crash may lose the latest few seconds. Resume or Finish & Collect uses the last valid checkpoint. Revision checks cannot guarantee simultaneous tab writes are atomic. No transfer across site origins or cloud sync.

## Evidence and limits

- npm run build and npm run crazygames passed strict TypeScript and Vite builds. The main JS bundle triggers the Vite size warning at about 875 kB before gzip, about 242 kB compressed. Only the portal bundle contains the SDK URL. No ads. SDK lifecycle tested with a mock.
- npm test passed 24 tests. The separate npm run balance passed 3,000 unsteered simulations. Duration percentiles (10th, median, 90th) were 66/92/128 s Pioneer, 90/118/153 s Excavator, 85/158/217 s Titan. Median Gold was 568, 771 and 1,876 respectively. These are automated estimates.
- Chromium 156 npm run e2e and npm run showroom passed. Includes desktop and emulated touch, storage and WebGL failure handling, old progress, purchases, equipment, paint and reload. Scripted UI activation and emulation need physical input review.
- npm run profile on local Chromium SwiftShader at 640×360 measured 2,575 ms to ready and 97/153 ms frame intervals (median/95th percentile, 30 frames). Software rendering missed the target. Retest on real GPUs, especially low-end mobile, before setting quality defaults.
- Release remains open. Check physical devices, accessibility and compact screens, audio and world art variety, economy with human players, concurrent save conflicts, remaining P0 cases, portal preview and SDK terms, title and licence review, cover and submission. Advanced workshop animations and expansion to ten machines and worlds remain future work. No public submission.

---

# Standalone 0.2.0 · 12 December 2026

The first playable production slice is built in the repository root. Handover baseline c4c3156 is preserved. This is a development checkpoint. Owner visual approval, hardware testing and the release checklist remain open.

## Inspect the build

[Entry](../evidence/entry.png) · [Live dive](../evidence/dive.png) · [Portrait](../evidence/portrait.png) · [Landscape blast](../evidence/landscape.png) · [Garage](../evidence/garage.png) · [Legacy](../evidence/legacy.png)

The new frames show a machined orange silhouette with articulated pods and luminous rotating helix, broken stone bevels, modeled mineral clusters, additive illumination and a HUD based on the supplied composition. Both reference images were inspected. Neither ships in the game. Compared with the artwork, the scene has more regular cell spacing, less surface wear and less atmospheric depth. The reference has a larger fireball and a skeletal fossil. Our fossils are ribbed ammonites. Deeper floors are visually busy. Inspect cluster density and marker clarity on phones next.

## What is playable

- Auto-descent, inertia, banking, direct tip collision, damage, combo, heat, hull, rewards, gas and crystal propagation. The narrow collider models the cutter, with the body riding in front of the wall. Component speed bounds are below 0.2 cell per fixed tick. Secondary blast radius is limited and secondary amethysts do not rebroadcast. Twenty queue entries can be processed per tick. End-of-run rewards include destruction already processed. Outstanding work does not carry into a new run.
- Shield, Overdrive and Magnet stack. Cooldowns use fixed simulation time. Cyan crystals are currency. No separate energy bar in this build. Horizontal drag is relative to the initial contact and takes precedence over keys. Opposite keys cancel. Blur, hide and rotation pause for explicit resume.
- First dive uses seed 177. Subsequent ordinary dives use fresh seeds. 17 playable columns, fixed width, 41 streaming rows of cell objects with a reserved low-resistance route after onboarding. This replaces the proposed 16×16 typed chunks to center the shaft. Portrait follows the drill. Off-lane walls and edge clamps provide the boundary. Unstable terrain crumbles in place. Camera-relative world coordinates, instanced repeated assets and rigid-part material batching. Rendering is independent from the 60 Hz simulation with five-step catch-up limit. Interpolation and more allocation reduction remain open.
- Five depth bands with changes to terrain, synth pitch and palette. Four automatically assigned rig tiers after 0/5/16/34 purchased levels share one mesh assembly. Twelve upgrades with ten purchase steps each, 24 temporary modifiers and 30 named discoveries. Daily UTC mode locks the date and starter stats on launch. No network services. The daily challenge and collection use the garage. No individual mineral silhouette catalogue or selectable rig hangar yet.
- Separate controller, simulation, renderer, audio and React interface. The HUD redraws at about 12 Hz plus explicit interactions. No external store required. CSS handles responsive layout. Web Audio provides a motor, pitched transients, chords and rhythmic backing. The current synth mix and gesture behavior require listening tests. No signoff on music or the full audio inventory.
- Save schema 2 uses deepcore.rush.2, one backup, validation, prior-value conflict detection and session-only fallback with warning. No migration from deepcore.v1. Only one transaction can settle the current run. Interrupted dives bank a compact rewards snapshot at next load. Checkpoints occur every four simulation seconds, on pause, perk selection, pagehide and context loss. Abrupt process termination may lose the last interval. No exact mid-shaft resume. A context loss requires reload. Switching tabs does not unpause automatically. Cross-tab checks cannot serialize two simultaneous writes. Future schema snapshots are protected. If the current file is unreadable and the backup is invalid, the game stays session-only.
- Destruction awards, bonuses and milestone totals are processed before the terminal check. Ordinary repairs cannot restore a zero hull. Emergency perks require a positive surviving hull. Death takes precedence over a perk dialog. Only the standalone target is present. No advertising or platform scripts, monetization, publication or external tracking.

## Evidence and limitations

Linux Cloud environment, Node 24.22.3, npm 11, system Chromium 156.0.8078.79 with Playwright and software WebGL. Commands refer to 0.2.0 in this tree.

| Check | Observed result |
|---|---|
| npm run build | Strict TypeScript and Vite pass. Relative asset URLs. Main JS 849.42 kB, 232.27 kB gzip. Vite warns about a chunk over 500 kB. Standalone ZIP about 404 KiB with font files and notices. |
| npm test and npx vitest run --reporter=verbose | 17 checks across two files. Seed sweep, resource idempotence, progression, cooldowns, seam propagation, collision, validation, controller death, restart and cash-out invariants. Controller test substitutes the renderer. |
| npm run e2e | Pass. Optimized build at port 4173. Space start, key and pointer events, three cooldown indicators, pause, blur, bank, purchase, reload, touch start and activation, viewport resize, interruption settlement, context loss and unsupported WebGL, blocked storage. No captured application errors on primary page. Uses controlled frame delivery and cosmetic RNG. This checks input dispatch and selected state changes, not steering precision or real-time performance. |
| npm run biomes | Five 960×540 isolated renderer fixtures with seed 177. See evidence/fixture-0.png through fixture-4.png. Selected depth and rig, cleared approach, no HUD. 55–58 draw calls and 28,224–57,474 triangles. These are inspection fixtures, not continuous play or marketing captures. |
| npm run profile | Local 640×360 Auto, ANGLE SwiftShader on two CPU quota cores. First measured load to ready 2,902 ms. Median frame interval 194 ms, p95 220 ms. After disabling multisampling on narrow initial viewports, earlier adaptive scaling and culling, 2,697 ms to ready, median 99 ms, p95 147 ms. One run each, 30 samples following five warmup frames. Target missed here. No hardware GPU or production-network claim. |

Early failures fixed include empty initial rig levels, incompatible geometry attributes during merging, touch cooldown refresh, WebGL-only failure injection, excessive chain propagation and a test that stopped at perk choice. A timer-based boot fallback and retry remain available on loading failure. The asset and edge registers distinguish partial coverage from targeted checks. Unverified entries are not release passes.

## Seeded balancing sample

Tests step straight down without steering, choose the first available perk, and do not activate abilities unless indicated. These are simulated seconds, excluding time in dialogs. The opening seed reached 562 m in 75.65 s and earned 633 ore and 17 gems against a first cost of 50. Rapid voluntary cash-out can earn less. The 20-seed sample uses seeds 0–19.

| Purchased steps on every system | Seconds | Depth in m | Ore |
|---|---:|---:|---:|
| 0 | 30–129 | 192–921 | 171–1,288 |
| 5 | 65–183 | 1,048–3,071 | 2,504–12,748 |
| 10 | 101–153 | 2,556–3,868 | 15,699–31,575 |

Six fully upgraded runs with abilities triggered when available at one-second intervals reached 22,255–22,809 m at the 600-second cutoff. This verifies simulated access to Alien Core. It also shows a substantial balance risk with stacked shield duration, recovery and relics. Need human playtesting, improved late-game difficulty and tighter short-run variance. Unlock pacing from fresh accounts has not been validated.

## Asset origins and remaining gates

Original TypeScript procedural geometry, canvas texture generation, GLSL lava, SVG interface artwork, CSS and Web Audio synthesis in src/. No commercial asset packs or reference images included in dist. Three.js, React, React DOM and Scheduler MIT notices and Fontsource Exo 2, Rajdhani, Inter and Barlow Condensed OFL notices are copied to public/licenses and the build. See package-lock.json for versions. Recheck notices and commercial rights before distribution.

Next gates include visual and listening review, moving magma hazards, more distinctive rig and mineral art, better LOD and shader fallback, further pause and recovery fault injection, keyboard focus and zoom audit, real-device browser matrix, sustained memory and performance profiling, and current official SDK and commercial requirements. The register includes conditional advertising scenarios which remain untested. No portal preview, trademark check, submission assets or production release yet.
