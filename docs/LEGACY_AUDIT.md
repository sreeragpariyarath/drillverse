# Legacy v0.1 source audit
Inspected actual legacy README, HTML and JS; `node --check game.js` passed in packaging environment. No browser rendering, performance or gameplay test executed. Preserve original files unchanged. Existing game is 22 KB JS + 7 KB HTML, direct WebGL2 and Web Audio, no dependencies. It includes instanced procedural meshes, shaders, random seed, generated terrain, automatic descent, inertia, hull/heat, ore/crystals, four upgrades, three cooldown abilities, combo text, debris, gas explosion queue, title/garage/pause/settings, pointer/keyboard input, localStorage deepcore.v1 and basic adaptive resolution. Five biome palette bands, not fully differentiated biome content. No authored GLB, advanced bloom, music, daily challenges, cloud saves, platform SDK or active-run saves. Source behavior is not evidence of runtime correctness.

## Specific risks found by static inspection (reproduce before declaring runtime defect)
- `queue` is module-scoped and newRun() does not clear it; pending chain events can leak into a subsequent run. Clear per-run queues and guard with run ID.
- `destroy()` awards combo bonus whenever combo is a positive multiple of five even for destruction that did not increment it; repeat rewards possible during combo window. Trigger bonus only on threshold crossing.
- The explosion queue truncates to 120 items; this may silently discard gameplay consequences. Budget work across steps, not reward correctness.
- Rendering calls block() and mutates world generation cache; keep render read-only and simulation deterministic. Legacy uses Math.random for seed and particle effects; separate gameplay and visual RNG.
- Cleanup evicts old rows; block() regenerates them if queried. Prove behind-player cells cannot be revisited or persist destruction delta. Cache and prune independent of rendering frame count.
- Movement uses coarse grid hits and advances partially through obstructed terrain; audit collision at high speed and lateral overlap. No formal swept collision.
- No versioned save or backup, cross-tab safety, checkpoint, settlement journal or SDK storage; runs lost on refresh by design. Migration must not silently wipe existing data.
- Context loss displays reload action; no actual restoration. Shader/program setup throws on compilation error; add fallback/recovery.
- HTML viewport disables zoom; revise accessibility. Pointer steering maps innerWidth rather than actual canvas rect; audit if embedded/resized. Touch/pointer cancel and blur handling exist but test.
- React/TypeScript/Three.js production stack not implemented. Existing shader is approximate lighting; no real bloom or textured production assets.
- Local storage errors caught but warning mainly in garage; startup failure silent. Improve explicit recovery.
- Quality decreases on sustained slow frames but no automatic upgrade hysteresis; profile and implement stable adaptive quality.
- Verify initial canvas sizing: frame renders immediately after title; inspect resize invocation in render path or startup. Test first frame and mobile aspect before changing.

Recommendation: new modular production codebase in root, reuse validated rules and visual ideas rather than blindly porting all monolithic JS. Treat legacy as baseline; no regression claim until browser tests executed.

## Runtime follow-up, 12 December 2026

Rechecked the original README, markup, mesh/shader setup, destruction, update, persistence, input and UI paths. Ran `node --check legacy/v0.1/game.js` successfully. Served with `python3 -m http.server 4174 --directory legacy/v0.1` (8000 reserved in Cloud). In headless system Chromium via Playwright, the title showed at 1280×720 with a 1280×720 drawing buffer. Clicked Start Dive, observed increasing depth and ore, saved [baseline](../evidence/legacy.png), pressed P, observed pause and bank action. Reproduction script in tests/legacy.mjs. No initial sizing failure observed at that viewport.

The baseline has a mostly empty upper field, repeated octagonal tiles, flat triangular gem silhouettes, little local glow and small machinery details. Inspected both supplied concept images, which share the same scene. They show a shaft surrounded by bevelled fractured walls, large angled crystal clusters, gold inclusions, a tapered helical cutter, bright turbine plume and compact framed readouts. Neither image is used by the standalone game.

Kept steering, automatic descent, ability timings and bank-on-exit interaction as design references. Rebuilt the engine and art separately. In the original source, the module-level queue survives newRun and the combo payout condition can run without a new increment. These are source findings, not claimed runtime reproductions. See tests/core.test.ts and tests/lifecycle.test.ts for regression checks on the new implementation. The snapshot and its localStorage key remain untouched.
