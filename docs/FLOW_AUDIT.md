# DRILLVERSE route audit · 13 December 2026

The game is a single page with screen states. This audit covers reachable UI paths in the standalone build. Browser tests use fresh isolated Chromium profiles, software WebGL and, except for the performance and boot probes, controlled frame delivery. They do not use the player's save.

| Entry | Branches exercised | Evidence |
|---|---|---|
| Launch | Live selected mine, no save change while resizing, Start control fits desktop, portrait and short landscape | tests/home.mjs and evidence/home-*.png |
| Home | Start button, Space, Settings with focused Space, Daily Dive, shortcuts | tests/browser.mjs and tests/routes.mjs |
| Settings | Back, cancel erase via Escape, confirm erase, reload, no erase in paused game | tests/routes.mjs |
| Worlds | Unaffordable unlock disabled, Endless selection, purchase Shadow Crypt and Frozen Abyss with confirmation | tests/routes.mjs and tests/shop.mjs |
| Journal | Endless opens discoveries, switch to goals, cycle sectors, back | tests/routes.mjs |
| Workshop | Upgrade, reload, unlock Titan, buy and equip coil, paint, mobile view and exit | tests/browser.mjs and tests/shop.mjs |
| Dive | Keyboard, mouse, touch activation, three abilities, pause, blur, resume, pause settings, finish | tests/browser.mjs and tests/routes.mjs |
| Results | Normal retry, Daily retry, Home, Workshop, reward persistence | tests/routes.mjs and tests/browser.mjs |
| Recovery | Reload to Resume and Finish & Collect, second reload without duplicate payout | tests/shop.mjs and tests/routes.mjs |
| Faults | Context loss, WebGL failure, denied storage, quota write failure, corrupt JSON, outdated and newer saves | tests/browser.mjs, tests/core.test.ts and tests/drillverse.test.ts |

## Findings addressed

- Space reached the global start shortcut when a menu button inside the shadow root had focus. Reproduced in Chromium. Keyboard dispatch now checks the composed event path.
- The results screen required a trip through Workshop to return home. Added Home and Escape.
- Daily retries previously started an ordinary run. Retry Daily Dive now starts the current UTC challenge.
- The short landscape layout reserves the right column for buttons. The live title camera now frames the drill on the left. Only a preview is rendered until the player starts.

## Remaining work

Prioritize startup and frame pacing. Profile the title screen and first dive separately on real Android and iOS hardware. Measure time to the first responsive control, 95th percentile frame time, and memory across repeated Workshop and dive transitions. Aim for under five seconds to play under a defined network profile, then 30 FPS on low quality and 60 on capable hardware. Check that reduced motion avoids redundant redraws and cap idle menu work.

Next exercise nested portal frames, SDK failure and delayed initialization, audio interruption, multi-touch cancellation, real orientation changes, and prolonged storage pressure. Some entries in EDGE_CASES.csv belong to future ad and cloud features. Do not treat an untested row as a confirmed defect. Tests here do not establish exhaustive coverage, platform acceptance or release readiness.

## Test record

The browser, showroom, routes, home and boot checks passed during this iteration, alongside 29 standard tests. Boot fault injection blocked the main JavaScript module, then stalled a separate request until the timeout appeared. Retry returned to the live menu. Offline testing covered starting and pausing after load. Recovery was tested back online. The register still has 44 P0 rows marked Not tested, including future platform features.

Local Chromium profile at 640×360 using software graphics. Two runs overlapped other browser activity during startup. Cold navigation measures time until the launch controls are detected. Frame times are milliseconds for a 30-frame gameplay sample. These numbers flag a profiling priority and cannot predict a physical GPU's performance.

~~~text
cold navigation to ready, local ms 15125
{
  renderer: 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)',
  frames: 30,
  p50: 262,
  p95: 1390
}
cold navigation to ready, local ms 26621
{
  renderer: 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)',
  frames: 30,
  p50: 289,
  p95: 712
}
~~~
