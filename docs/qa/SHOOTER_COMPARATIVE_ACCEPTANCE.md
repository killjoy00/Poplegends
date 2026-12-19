# Comparative shooter acceptance — 0.22.1

## Evidence and scope
Release candidate: `90d29bc154e171e7bc6e99535a2f4575581b7a63`. Baseline: `e030bd74e7fdfe945b7ca3478f0ae615cc27916c`. The four release CI jobs passed at the exact candidate and post-merge tree. PR #8 is intentionally excluded.

Three external reference games:
- [King, Bubble Witch 3 beginner's guide](https://community.king.com/en/bubble-witch-saga/discussion/246620/bubble-witch-3-saga-beginners-guide): thumb left/right near shooter, release, extended aim line, swap, connected same-color groups of at least three and falling unanchored bubbles.
- [Arkadium official support](https://support.arkadium.com/en/support/solutions/articles/44002181916-arkadium-s-bubble-shooter-tips-tricks-scoring): direct/reflected lanes, current and next bubbles, setup shots, matching three and severing support clusters.
- [Bubble Shooter Classic](https://www.bubbleshooter.net/bubble-shooter-classic/): a miss counter eventually adds a real top row and advances existing bubbles. Pop Legends has two-row batches and its expedition cadence in addition to misses, intentional differences rather than parity defects.
- [Taito, Puzzle Bobble Everybubble!](https://taito.co.jp/en/PBEverybubble/gamemodes): historical genre reference, simple match-three objective and continuous incoming bubbles in survival mode.

These are written references, **not measured competitor sessions**. The available local environment cannot resolve the external game domains, and local Chromium navigation is blocked by its administrator policy. No claim about competitor timings or physical-device feel.

## Independent video inspection
Reviewed the actual 23.32-second, 390x844, 25-fps UI smoke recording from the 0.22.1 release artifact 16119334779 (run 47956646704), sampled each second. Verified launch, changing trajectories, clearing and cascade, five tutorial stages, and a real new-row arrival. The 390x844 feed still shows a darkly shaded but richly patterned background; colorful bubbles are distinct. The two-row feed begins beneath the visible roof. The single-line tutorial hint still says to drag upward, even though the updated controls do not require that. This is a copy/teaching inconsistency, not an engine constraint. The art is not the focus; recommend testing a calmer background, larger shooter zone if needed, and keeping the aim line/next color visually dominant after the first device test. Do not expand roguelike systems or introduce a new mechanic in this audit.

## Measured acceptance
`shooter-comparison.mjs` runs the two exact source trees without altering either. Identical plain-bubble fixtures (miss, match, 15-bubble cascade, feed), two mobile viewports, three repeats per version/scenario/viewport. Actual Chromium touch events and passive observation of real shot state transitions. Controls separately verify stationary release, rapid lateral/downward drag (even with board confirmation), exact shot cell and cancellation. Predeclared browser median targets: release-to-flight <=100 ms, settle <=200 ms for stable board and <=420 ms for feed, faster end-to-end than 0.22, cascade settle <=35% of old. Report raw samples, medians, screenshots and failures; not a hardware or competitor latency benchmark. Do not change thresholds after seeing results just to pass.

## Physical-device acceptance remains open
Use the exact TestFlight build for a fresh expedition. Compare on the same phone with Bubble Witch 3 and a classic browser shooter: 10 stationary/short thumb shots, 10 quick reversing drags, 10 direct/bank shots, a large cascade, and multiple incoming rows. Observe any missed/extra shot, guide mismatch, perceived launch delay, bounce before flight, waiting after impact, readability, haptics and audio. Record OS/device, build, and observations. A real player must confirm subjective feel. No claim of physical verification until this evidence exists.
