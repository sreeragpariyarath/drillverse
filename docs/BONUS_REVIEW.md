# DRILLVERSE bonus and economy review · 14 December 2026

## Pause and sound

The pause screen lists the latest pickup first. Active includes emergency effects still ready to trigger. Instant repair and spent emergency effects stay visible as Used and do not count toward the total. The recovered dive uses the saved powers and emergency flags. The 24-item stress fixture includes choices a player would rarely see together.

The 13 sound families in preview order are repair, ice, speed, power, magnet, shield, Gold, gems, rare minerals, rock, blast, chain and combo. Audio is synthesized locally at 24 kHz. One mono buffer per family costs 998,400 bytes of raw samples for all 13, excluding Web Audio overhead. Ordinary effects leave one voice available for pickups. The automated test checks sample bounds, distinct waveforms and tail silence. Perceived loudness on phone speakers needs listening tests.

## Difficulty and rewards

Run `npm run balance`. Each machine used 1,000 seeds split across three worlds with no steering or ability input. Results are the 10th percentile, median and 90th percentile. Each column is sorted separately.

| Machine | Seconds | Metres | Gold |
|---|---|---|---|
| Pioneer | 65 / 91 / 125 | 432 / 620 / 863 | 481 / 767 / 1,146 |
| Excavator | 89 / 117 / 149 | 538 / 713 / 924 | 691 / 992 / 1,399 |
| Titan | 86 / 158 / 221 | 388 / 700 / 1,025 | 1,064 / 2,163 / 3,490 |

The starter median sits inside the 60–180 second goal. Titan has high earnings and survival but its median depth is slightly below Excavator. Investigate hard-rock time and hazard exposure by world before changing the machine.

First Pioneer purchases range from 50 to 138 Gold. The first rank across all twelve costs 1,128 Gold, so even the 10th percentile can buy any single first rank. A median run can buy the cheapest nine for 738. Prices rise by 1.45 per rank, with 25% and 50% surcharges on Excavator and Titan. Gems enter at purchase four and cores at seven. First-rank affordability is generous. Later currency bottlenecks need sessions that actually buy upgrades.

## Unlock pacing

Run `VITE_BALANCE=1 npx vitest run tests/progression.test.ts --reporter=verbose`. Five simulated one-hour sessions per strategy spend only on unlocks, in the order below, with no steering or menu time. The ability strategy attempts all abilities and Super Drill every second.

| Unlock | Gold | Idle minutes | Ability minutes |
|---|---:|---:|---:|
| Excavator | 5,000 | 9–10 | 2 |
| Shadow Crypt | 7,500 | 23–24 | 4–5 |
| Titan | 20,000 | 59–60 | 8–12 |
| Frozen Abyss | 20,000 | Unreached | 11–16 |

Keep existing prices for now. Measure ability use and upgrade spending in real play first. A blanket price increase would disproportionately slow players who rarely use abilities. Test earlier ability coaching if players miss these controls.

## Renderer stress and device follow-up

Run `node tests/render-budget.mjs`. Chromium ran 60 accelerated dives rotating three machines and three worlds with WebP requests blocked. Across 6,869 simulated seconds, each world retained 41 rows. Sampled opening frames stabilized at 65 geometries and 19 textures with 58–62 draw calls. The stress test advances particles only on sampled frames and hit the 480-particle cap without exceeding it. This checks bounds under load, not typical particle counts. The fallback check runs while choices are visible. Graphics quality changes also preserved identical simulation snapshots.

This is sparse rendering, not 114 minutes of continuous GPU load. It cannot establish sustained FPS, total JS heap stability, battery drain or phone temperature. Next run a 30-minute continuous session on physical Android and iOS devices, compare frame times at minutes 1, 15 and 30, and check thermal warnings, battery change and memory after restarts.
