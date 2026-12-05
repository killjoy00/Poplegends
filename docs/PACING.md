# Pop Legends 0.9 pacing

## Decision

Keep deterministic boards, hero powers, score, economy, daily challenges and saves unchanged. Separate input locks from the duration of presentation animations. The goal is faster and more readable actions, not easier gameplay.

## Timing comparison (milliseconds)

| Event | Previous blocking window | New blocking window |
|---|---:|---:|
| Ordinary match | 560 | 112 |
| Large cascade | 650 | 166 |
| Guardian attack | 760 | 230 |
| Descent without another event | 220 | 180 |
| Normal clear | 560 or 650 | 280 |
| Guardian defeat | 1050 | 520 |

Windows overlap rather than add. Misses without a board shift have no additional lock. New flight duration uses exact trace points with bounded interpolation (95–390 ms). Reduced-motion mode removes timing locks entirely. Decorative tails may continue after the board is ready and are suppressed while aiming.

## Seeded comparison

A deterministic sampled aim policy (x increments 20, four y levels; prefers reachable same-color groups and then shallower placement) played up to ten opening shots on each of 16 seeds, for expedition and Popocalypse. The same 63 shots per mode were evaluated against the 0.8 and 0.9 timing policies. Both modes had a modeled mean flight-plus-lock time of 781 ms previously versus 373 ms now (52% lower). This excludes human aim time, menus, rendering overhead and hardware latency; it is not a device benchmark.

An earlier comparison of three-row versus existing four-row Bloomwood opening boards across 16 seeds with a sampled aim policy allowing swaps found 15 clears in each case, 3.80 versus 3.67 shots among successful clears, and 16 first-shot matches in both. The small gain did not justify removing board depth, so the engine is unchanged.

## Validation

Pacing and actor pose regression tests cover bounds, portal discontinuities, exact final trace positions, reduced motion, legal input buffering, actual cell sequencing, event labels and animation expiry. The mobile browser smoke test covers tutorial choices, rapid consecutive touch shots, and exact-once resolution. Native build and device validation are tracked separately.
