# Dive polish and economy check · 13 December 2026

## Changes to try

On a fresh profile, drag or steer away from the centre to see the steering hint change. For the first 24 seconds, look for the gold outline around the ability being explained. Activating it changes the prompt. Health and heat warnings take priority, and the nearest pickup shows its direction and name. Steering remains active throughout. The daily mode skips the introductory lessons.

Normal dives now give 100 Gold at 250, 500, 750 and 1,000 metres. A run can earn at most 400 Gold this way. The results screen includes the amount in the total and identifies it separately. Existing checkpoints retain what they actually earned. The base reward for every fifth combo stops increasing after 30. Daily Dive scoring and Gold formulas remain unchanged.

Violet breaks emit expanding coloured rings. Ore fragments inherit their deposit colour, and hard surfaces throw cooler chips. Particle retirement uses swap-and-pop within the existing cap. Auto-collect now honours the same 36 metre spacing as manual pickups.

## Session experiment

Run `VITE_BALANCE=1 npx vitest run tests/progression.test.ts --reporter verbose`. For each policy the test simulates five seeded sequences until the last run crosses one hour. The bot goes straight down, buys no upgrades or attachments, spends only after a run, and saves in this order — Excavator, Shadow Crypt, Titan, Frozen Abyss. The active bot attempts all abilities and Super Drill every second. Times are rounded minutes of simulation, excluding menus.

| Policy | Unlock | Previous | Revised |
|---|---|---|---|
| No abilities | Excavator | 12–14 | 9–10 |
| No abilities | Shadow Crypt | 30–32 | 23–24 |
| Frequent abilities | Excavator | 4 | 4 |
| Frequent abilities | Shadow Crypt | 6–7 | 6–7 |
| Frequent abilities | Titan | 9–12 | 9–12 |
| Frequent abilities | Frozen Abyss | 10–21 | 10–21 |

The early milestones reduced waiting in the passive case. Active play still progresses much faster. Test the value of attachments and upgrade spending with players before changing unlock prices. These simulations do not predict retention.

## Stress method

`npm run test:render` uses a single Chromium WebGL renderer, blocks optional WebP downloads, and cycles all three starter rigs and worlds across 60 simulated dives. Each dive samples two frames, then advances the fixed-step simulation to the end without drawing the remaining frames. The test checks geometry and texture counts, instance uploads, terrain window size and completion. It also compares snapshots against a simulation without rendering while a gas explosion resolves through quality changes. This does not measure total process memory or a full hour of real-time rendering.

## Outstanding checks

Measure frame times, peak heap, GPU memory and battery use during sustained real-time dives on physical devices. Test small phone pickup readability at maximum speed and compare first-session player behaviour against the simulated economy. Portal and cloud integration testing remains separate.
