# QA and release gates
No long pre-development research schedule; execute tests during implementation. No actual browser QA was performed in handover packaging. Record command, environment, revision, result and screenshot/log path for each check.

## Automated tests
Unit: economy cost/caps, atomic purchase, health/heat/clamps, damage/repair precedence, ability cooldown and stacking, combo cap, save validation/migrations, daily UTC seed, idempotent settlement. Property tests: thousands of seeded chunks, viable paths, deterministic generation, no NaN, bounded currency, valid terrain. Integration: collision at high speed, chain crosses chunk, simultaneous impacts, fatal damage + milestone, refresh recovery, revive callbacks, pause reason arbitration. Browser: first-run onboarding, keyboard/pointer/touch, ability controls, upgrade purchase, restart, reload, storage errors, resize, focus/background, mute/autoplay, SDK stub failures, WebGL loss. Visual regression: fixed seed, fixed frame, desktop and portrait/landscape mobile; inspect screenshots, not only pixel metrics. Performance: repeat runs, large chains, low quality, memory/draw calls, frame time and startup payload. Fault injection: missing assets, invalid shader, malformed save, stale callback, ad timeout, storage quota.

## Invariants
Currency never negative/nonfinite; block destroyed once; run settled once; failed purchase changes nothing; paused simulation never advances; cooldowns bounded; quality has no effect on seeded gameplay; generated terrain has viable routes; ad failure never prevents cash-out; no callbacks from prior run can alter current run.

## Physical test matrix
Desktop Chrome/Edge, Firefox, Safari macOS; Android Chrome including lower-end device, iPhone Safari; portal iframe and mobile app/preview where available. Test 360x640, 390x844, 640x360, 768x1024, 1280x720, 1920x1080, ultrawide; DPR 1–3, browser zoom, safe areas, orientation changes. Browser emulation not equivalent to GPU/device validation. Owner may need to test physical devices.

## P0 release checklist
- Production build and typecheck pass; no console errors during complete runs.
- Actual detailed 3D models, crystals, readable premium UI, impact/chain effects and audio; owner approves visual quality against reference.
- First play one tap or less after load, tutorial obvious, first upgrade attainable without ads.
- Complete run, cash-out, upgrade, restart; 3 abilities; intended biomes accessible; economy not deadlocked.
- Keyboard/mouse/touch, focus, pause, resize, rotation and accessibility settings work.
- Save survives reload, malformed and blocked storage handled, no duplicate rewards/purchases, checkpoint recovery defined.
- No unresolved critical failures in EDGE_CASES.csv; platform preview verified; SDK error/ads tested in appropriate launch mode.
- Repeated runs bounded memory, no runaway particles or audio voices; context recovery/compatibility message.
- Measure compressed initial payload (<5MB target), total <10MB target, time-to-play (<5s on defined test connection), FPS 60 capable / 30 low targets. Report hardware/network and percentiles, not just an average. Verify current portal hard limits separately.
- Original/approved asset provenance and font/audio licenses; title checked; no secrets/external ads; screenshots match real gameplay.
- Separate portal builds using correct SDK, relative URLs, English description, controls, cover/icon/screenshots and content rating guidance.

## Minimal immediate smoke test
Serve build, play a complete run, steer keyboard and pointer, use 3 abilities, purchase, restart, pause/cash-out, refresh, test touch, resize/orient, hide/return tab, mute, trigger simulated ad errors, run portal preview, check console. This does not replace physical-device or platform review. No release readiness claim until evidence exists.
