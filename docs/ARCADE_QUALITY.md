# Pop Legends 0.19 — Arcade Quality Update

Scope: shooter feel, formation variety, pressure progression, guardian fights, presentation and mechanical world identity. Upgrade selection rules, progression, tutorial, Daily, Popocalypse, hero stories, and distribution are outside the feature scope. Existing 0.18 active Expeditions retain rules 2; new Expeditions use rules 3.

## Gameplay
- Fifteen authored shape families across twenty world/stage combinations, seeded mirror and color variations, connected pockets, gaps, bridges and side approaches.
- Bloomwood: vine pairs and magnet bubbles. Frostpeak: ice veins and frozen pockets. Cinderforge: banded rails and armor. Storm Isles: lightning charges and wind channels. Void Citadel: mirrored prism pockets. A stage-appropriate world hazard appears in the initial board and one hazard is previewed in each planned feed from stage 2.
- Planned feed counts remain 5/6/6/7, at intervals 8/7/6/5 instead of 7/7/6/6. Ceiling push progresses 22/27/32/36 plus two units per world index. Existing miss allowance and large-drop recovery retained.
- Guardians retain two phases. Each identity has a distinct shield-depth profile, core silhouette, cadence, pressure and attack style. Six hanging wards and nine core wards. Highlighted attack targets persist until attack, and destroyed targets are not replaced. Growth cannot cross a guardian shield's footprint.
- Shot motion uses a 120–620 ms clamp rather than 145–760 ms, with faster small-match settling (185 ms vs 270 ms) and 65 ms misses before longer applicable animations. Adaptive drag smoothing, preview during stable buffered settling, coherent rotating falling groups, corrected pop spark position, distinct guardian attack animation, stage-clear celebration, and improved world/pressure HUD. Reduced motion and battery-saver remain supported.

## Pilot measurements
Matched 25 seeds per policy on 0.18 vs initial 0.19: novice 20/25 vs 19/25 wins; tactical 25/25 in both. Mean total shots 156.4 vs 173.9 novice and 108.6 vs 133.3 tactical. Stage-four danger exposure increased; human play time is not inferred. Independent 25-seed pilot comparing six vs nine core wards found identical wins in both policies and modestly longer core encounters with nine wards. Full CI runs a new paired baseline/revised benchmark and independent holdout, with per-run world, hero, guardian and shot telemetry.

## Acceptance
New tests assert 20 world/stage combinations, all ten guardian identities, exact preview, anchor geometry, legacy cadence, target cancellation, flight timing and falling-cluster geometry. Existing full browser victory/defeat is retained. Additional browser checks cover motion-enabled touch drag and five world-layout screenshots. Physical-device frame pacing, sound/haptics feel, and human fun/difficulty are not established by simulations.
