# Pop Legends 0.10 — core shooter pass

## Gameplay
- New Expedition and Popocalypse runs use continuous ray/circle collision, exact wall reflections, near-contact hex attachment and single-use portals. Previously started runs and Daily/Daily Event retain the original simulation. Intro remains unchanged.
- Ammunition is sampled from the reachable surface, weighted by actual reachable same-color groups. Existing visible next ammo stays loaded if its color remains on the board. A second draw is biased toward a different reachable color; after two setup-only shots, a reachable matching color is preferred when neither loaded color can currently make a match. This is not an automatic clear.
- Arch, fortress, pinwheel and portal layouts now introduce openings in their lower rows. All generated cells remain connected to the ceiling.
- Nonmutating aiming preview shows the actual landing hex, base match group, protected bubbles, bank contacts and special-shot status. The next-bubble chamber is tappable to swap; releasing off-board cancels aim. Invalid landing attempts do not waste a shot when another legal landing exists.
- Launcher direction follows the resolved trajectory. A short settling animation moves newly placed bubbles from their contact point into the actual hex. Pressure pips, imminent-descent warning, armed-ammo marks and differentiated wall/landing/cascade sounds improve readability and feel.
- The actual score change is displayed, including clear bonuses. Pressure, abilities, hero progression, economy and score formulas are otherwise unchanged.

## Seeded comparison
A deterministic aim policy sampled 78 possible aim points for each of the two loaded colors and chose the largest base match, preferring shallower placement and fewer banks. It played seeds 1–10 in worlds 1, 3 and 5, up to 38 shot/choice actions or through encounter three. It picked the first offered draft/relic. Each ruleset was tested with the same policy. Runs are not identical after the rule change; these are sample results, not human playtest findings.

| Metric | Legacy | New |
|---|---:|---:|
| Shots | 844 | 811 |
| Turns with neither loaded color on sampled reachable surface | 9 | 0 |
| Turns with a sampled reachable match but neither loaded color can make one | 49 | 7 |
| Match/crack shots | 427 | 415 |
| Clears | 52 | 50 |

Separate geometry sampling checked 2,040 aims across five worlds and eight seeds: no invalid placements, out-of-bounds paths or inaccurate contact distances. 716 paths reflected at walls. Six shooter-specific regression tests cover geometry, preview, ammo, layouts, portals and compatibility. Native UI/device feel is assessed separately.

## Build fix
0.9's native workflow stopped on a browser test timeout because the fixture written to storage before reload could be overwritten by the old page's save-on-hide handler. The regression now injects the fixture on new-page initialization and also exercises tapping next ammo. The native jobs depend on the browser checks.
