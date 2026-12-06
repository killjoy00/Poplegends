# Expedition gameplay validation (0.18)
 
## Reference mechanics
- Puzzle Bobble: match-three geometry, bank shots and descending ceiling (https://www.gamespot.com/reviews/puzzle-bobble-review/1900-6094662/).
- Frozen Bubble: shot-based ceiling, warning and pocket (https://fb.servequake.com/how-to-play/).
- Bubble Shooter Classic: miss allowance, predictable rows, falling disconnected clusters (https://bubble-shooter.org/faq).
- Bubble Witch 3: objective variety and boss damage distinct from ordinary clearing (https://community.king.com/en/bubble-witch-saga/discussion/246620/bubble-witch-3-saga-beginners-guide).
- Angry Birds POP: bank shots, streak special pops, clear animation (https://apps.apple.com/us/app/angry-birds-pop/id937718942).
 
Documented-mechanics comparison; not hands-on timed benchmarks.
 
## Changed rules
Stage feeds 5/6/6/7, interval 7/7/6/6, early clear immediately brings the next feed. Large drops recover one miss; finite stream still ends. Guardian stage 5 has a hanging shield phase and exposed core phase, same encounter, no intervening upgrade. Guardian misses push ceiling instead of joining hanging clusters with new rows. Ordinary shots settle faster; major transitions retain spectacle. Pre-overhaul saved expeditions preserve their original section rules. Rerolls remain accessible.
 
## Validation
Run `node scripts/balance-expedition.mjs 40 /tmp/pop-baseline.mjs` with baseline from d222715067f58ee34d109364e4c4bc364e7ca3e0. Three deterministic policies (novice: 30% non-greedy, no swapping; greedy: maximize match; tactical: estimate disconnected drops and wards), rotating five heroes/worlds, no meta progression. 240 paired baseline/revised runs plus 40 no-draft ablations; ablation removes earned rank after choosing, which can influence downstream RNG. Bots have exact traces, so win rates are not predictions of human success. Actual shot counts, danger fractions, loss locations, stage progress, upgrades and seeds are recorded. Browser tests use intact seeded starts with real touch/mouse actions for victory/defeat; desktop draft/recap reuse actual saved states; separate boss introduction uses a fixture.
 
Initial ten-seed tactical sample mean shots by stage, before: 21.8/19.5/21.3/19.7/3.7; revised: 27.3/26.9/23.1/24.6/9.2. No-draft revised: 27.3/29.4/26.4/32.5/13.5. A larger run and human playtesting remain separate requirements.

## Pressure refinement
The first 280-run CI benchmark found 120/120 revised policy runs won, so finite feed volume alone did not make pressure meaningful. A paired 20-seed pilot tested feed pushes of 22, 30 and 36 units plus 3 per world, with large-cascade lifts. The 30-unit candidate produced 17/20 novice wins and 20/20 tactical wins. Each scheduled feed now advances the ceiling by 30 + 3 × world units; drops of five or more lift it by eight and restore one miss. Each guardian attack also pushes the ceiling. This is a provisional tuning choice; the full 280-run comparison is repeated on the final code. The UI warns before a feed and explains the ceiling change.

## Release-candidate journey
Run 47704211262 at 352d9bec passed all 108 tests, standard browser smoke, extended touch/mouse journey (81-shot victory with four explicit picks; 10-shot defeat; next-world and retry transitions), balance and both native builds. Visual review found action buttons below the fold and an incidental card preview at the first reward despite explicit confirmation preventing accidental commitment. The follow-up scopes scrolling to the reward/recap detail pane, pins action buttons, removes stale stage-three guardian gallery copy, and tests that reward opens unselected and controls remain reachable on mobile, desktop, and 320×568. No physical-device or human playtest claim.

## Final acceptance (December 6, 2026)
[Run 47705723160](https://github.com/killjoy00/Poplegends/actions/runs/47705723160), head `0aa1c171417655b81134ad32f5e9a6e083b03b8d`: 108/108 unit tests, standard and extended Chromium browser suites, 280-run balance benchmark, Android debug build and unsigned iOS simulator build all passed. The 390×844 touch journey completed all five stages in 81 real input shots with four explicit confirmed upgrades, both guardian phases and next-world progression; desktop defeat/retry passed in ten shots. Unselected reward, confirmation gating, and in-viewport/hit-testable action controls passed, including 320×568. Reviewed the actual draft, victory and defeat captures, plus the fixture guardian introduction. Verified the APK archive and matching Git blob hashes for app.mjs, engine.mjs, front-door.css and index.html. PR #1 merged as `eb4e950b2833f0d480b2ca58141da88aabc8ff22`. No signed distribution or human/physical-device test is claimed.
