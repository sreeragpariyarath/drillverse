# Implementation backlog (dependency order, not a calendar)
RC1 launch priority — CrazyGames Preview, phone smoke test, title and asset rights review before submission.
Playtest the new prices from a fresh save, check touch dodges at depth and compare time to first specialist on physical devices.
Confirm late bonus icons on a physical phone under slow loading.
Check Basalt King dodge timing with first-time mobile players.
Check hunter relief texture sharpness and lane readability on physical phones.
Playtest deep attack timing on both phone orientations and check late-game upgrade affordability with real players.
Check embedded menu artwork on iPhone with a cold cache after switching browser tabs.
Screen-half steering replaced the arrow buttons. Confirm tap, hold and quick swipe feel on iOS and Android hardware.
Dedicated chassis integrated. Check attachment clearances and motion at phone size on physical devices.
Specialists integrated. Recheck progression timing and run the new machines on a physical phone.
Player reports phone pickup effects working. Verify new category sound mix, pause scrolling and sustained thermal performance on devices. See BONUS_REVIEW.md.
Portrait and landscape touch pass implemented. Check physical iOS Safari and Android Chrome safe areas, browser bar resizing and simultaneous taps.
Verify the branded loader and new crystal fracture on physical phones in both orientations.
First-dive coaching and depth rewards integrated. Next test on real hardware and observe first-time players. See DIVE_PASS.md.
Active instance uploads and lazy tile construction implemented. Next measure first-frame cost and sustained memory usage on physical hardware.
Title render cap implemented. Next measure cold startup and active dive GPU work on hardware.
Next · Profile live home and first playable dive on phones. See [route audit](FLOW_AUDIT.md).
Workshop tabs stable at six browser sizes. Check the new shaft artwork and sound mix on physical devices.
0.8.0 · Concept B integrated. Next verify touch targets on physical phones, world lighting, pickup visibility at high speed, browser frame times and platform recovery. See PROGRESS.md.
UI revision · Compact equipment rack, mission grid, illustrated upgrade groups and sector selection implemented. Remaining checks include physical touch steering, frame pacing and detailed world art review.
13 December 2026 · DRILLVERSE 0.7.0. See [progress and test evidence](PROGRESS.md). Release gates remain open.

|ID|Priority|Milestone|Exit evidence|Status|
|---|---|---|---|---|
|M0|P0|Audit legacy, inspect reference, initialize repo and toolchain|Audit notes, baseline screenshot or blocker, reproducible build/test scripts|Verified · baseline c4c3156 and evidence/legacy.png|
|M1|P0|Strict TS engine/state/input/config/seeded world|Unit tests, build, deterministic generation|Foundation implemented · 24 tests pass|
|M2|P0|Production 3D visual slice: drill, rocks, crystals, emissive glow, HUD|Actual screenshot compared to art reference; owner quality review|Rendered · evidence/dive.png · owner review open|
|M3|P0|Playable run: collisions, destruction, ore, combos, abilities, death/cash-out, garage|End-to-end run + tests for reward atomicity|Implemented · browser cash-out and controller death tests|
|M4|P0|Professional game feel: animation, debris, explosion, sound, controls|Visual/audio review, reduced effects mode, bounded performance|Partial · listening and performance review open|
|M5|P0|Versioned saves, settings, pause lifecycle, recovery|Storage/focus/context failure tests|Partial · same-origin migration and resume tested, concurrent writes open|
|M6|P1|3 launch worlds, Endless, 3 independent machines, 12 upgrades, perk pool, 30 minerals, daily challenge|Seeded balance report and progression tests|Partial · data and playable content, tuning and art pending|
|M7|P0|Complete screens, short intro, responsive mobile UI and accessibility|Desktop/mobile screenshots and input QA|Partial · 3 viewport captures, full matrix pending|
|M8|P0|Optimization, edge-case register, browser/device tests|Frame-time/payload report and no open P0|Open · software frame target missed, see EDGE_CASES.csv|
|M9|P0|CrazyGames Basic Launch adapter/build and submission assets|Current official requirements checked; preview tests|Separate build and mocked lifecycle tested, portal preview pending|
|M10|Conditional|Full Launch monetization/cloud data; other portal builds|SDK behavior tests and approvals, separate packages|Deferred · requires approval|

P0: premium render, satisfying controls/destruction, sound, HUD, persistence, core upgrades, mobile, compatibility. P1: breadth of content including 3 worlds/3 machines, discoveries/daily challenges (do not market unimplemented content). P2: extra cinematics/cosmetics. Excluded: multiplayer, accounts, online rankings, marketplace, crafting trees, backend, handmade level campaigns.
