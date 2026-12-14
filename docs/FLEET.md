# Machine design rules

Shape and motion identify each vehicle before paint. Compare the factory, shared paint and silhouette renders with `node tests/fleet.mjs`. Check `node tests/specialists.mjs` against the standalone build and `node tests/specialist-dive.mjs` for the mines.

| Machine | Visual language | Motion |
|---|---|---|
| Pioneer | Compact cylindrical pressure housing, industrial side pistons, upward chevrons | One continuous spiral cutter and alternating pods |
| Phantom Reaper | Pointed reliquary, faceted slit eye, swept paired scythes, gaps between vanes | Vanes open under boost, three twisted flutes revolve around a narrow lance |
| Frostbreaker | Broad polar cab, split windshield, lamps, horizontal grille, armored track packs | Alternating suspension, twin exhausts, opposing stepped mills with staggered teeth |

Shared interfaces are body paint, reactor, shield and trail colors, equipment sockets, drill-tip origin and upgrade tiers. Keep rotating geometry separate from the static material batches. Treat the silhouettes as cosmetic. Collision, steering and native abilities remain in the simulation. Verify outline readability with lighting, equipment and full-speed play on phones before release.
