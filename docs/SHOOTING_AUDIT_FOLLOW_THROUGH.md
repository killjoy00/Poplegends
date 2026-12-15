# Shooting audit follow-through

Baseline: `1a109c91eb01ff7f9bb574799a34c52bf269a9d4`. Product changes below are independent of the Bloomwood introductory redesign ([#26](https://github.com/killjoy00/Poplegends/issues/26)). No changes to projectile or hex collision geometry, attach semantics, input buffering/guard conditions, rewards, or Expedition rules.

## What changed

- The fixed wide-layout dock keeps its controls inside its own grid. A minimum-width Pause column and safe-area padding preserve reachable targets at and above the 680 CSS-pixel breakpoint. The compact intro makes more room for bubbles by sharing a row between context and pressure, without removing the objective. Only the non-guardian opening on short phones without extra actions is affected.
- Launcher-origin touch drags use screen-space movement normalized to the original approximately 372 CSS-pixel canvas. Direct board taps retain old coordinates. Launcher release still uses the last live aim rather than a thumb relaxing on lift, and cancellation cannot fire.
- The NEXT and armed-ammo displays distinguish ordinary and special ammo without changing their hit zones. Shape cues supplement differences in tone; the accessible Swap label describes loaded and next ammo.
- Reusable regression guards include an independent static geometry oracle, touch release and cancellation, wide-dock hit targets and simulated tablet rotation/insets, and a three-fixture performance smoke test. The latter gates outcomes and coverage, never a wall-clock speed threshold.

## Before/after observations

On the pinned Chromium fixture, a trusted 18 CSS-pixel launcher drag on 320×568 rotated 20.24° before, versus 12.22° at 390×844. Candidate: both 12.23° to the same committed hex. Direct taps stayed at the same target, intentional late release coordinates did not steer the last live launcher aim, and canceled touch did not fire. Local browser emulation is not native screen-to-photon validation.

Baseline side dock at 680 and 768 CSS px: all four targets outside the viewport; the CSS diagnosis is legacy named-area placement creating an implicit row in a nested dock. The corrected control centers passed hit testing through the 679/680 breakpoint and at 768×1024, 820×1180, and 1024×768. The 768 layout also passed trusted Swap, Powers and Pause taps and a 1024×768 simulated-rotation/inset check. Compact-width canvas rose 224.7 → 232.3 CSS px at 320×568 and 269.4 → 282.2 at 375×667 without stretching the board. The separately isolated ammunition treatment increased the smallest preview from 18.7 to 25.0 CSS px before the additional canvas-width gain. Its sampled rose/violet and mint/sky center contrasts rose from 1.03 to 2.13 and 1.20 to 3.05 respectively. These swatches and viewport checks are not a human color-vision test.

The prior normal-motion soak was **200 verified shots in one navigation through wave 103**, intentionally stopped at a recorded checkpoint; it did not contain a normal game/termination record. The 320-shot reduced-motion test deliberately records its test end. Neither establishes a native-device leak or benchmark.

## Run the regression checks

```sh
npm test
POP_PHYSICS_FULL=1 node --test test/shooter-physics-oracle.test.mjs
npm run test:ui
node scripts/expedition-ui.mjs
```

The standard UI command includes real Chromium layout checks and three deterministic behavior-only shooting cohorts. For reproducible opt-in CPU/Canvas profiling, see [shot-performance.md](shot-performance.md). Fixed CSS device emulation and simulated insets are not physical-device verification. The baseline competitor footage is retained as design reference, not proof of direct same-device parity.

## Balance and performance follow-up measurements

Across forty matched rank-zero Expedition starts (eight per world) the intermediate decision ladder won 8/40 with direct shots, 25/40 with a one-bank option, 31/40 with banks and swaps, 31/40 after adding conditional recovery, and 38/40 with a broader/lower-noise deliberate policy. First-stage clears were 21, 36, 38, 38 and 40 of 40. Granting banks alone produced 16 paired first-stage gains versus one reversal; the strongest policy also reached danger less often (99/3,482 turns versus 370/4,163 with conditional recovery). These are simulated curves, not human cohorts or a request to increase difficulty globally.

The separate introduction redesign should teach an actual bank on the live board. Existing seed-71 intro stage two has direct and bank matches; stage three affords a genuine 22-drop one-bank play before misses. After an extreme right miss, the sampled matching recovery can require two bounces from the other wall; after further misses an ordinary match may be the best recovery. Keep arrow/cue logic tied to the current board and ammo. Do not require the original cascade or alter the outcome of a shot. Test two misses and save/resume, and allow the player to progress via a useful non-showcase route.

A matched profiling fixture split ordinary match, a real 22-bubble drop that stays in play, and the same 22-bubble drop that transitions the intro board. Before/after main-canvas flight drawImage calls per render were 16 → 16 in each cohort; median fillText calls increased 1 → 2 on the profiled candidate. Ordinary, cascade and stage-transition profiles sampled arena/launcher drawing, the guide scan, board copying and transition sync separately. The stage case includes an intentional lock and cannot be attributed solely to paint. Shared cloud CPU timing was variable, so there is no device speedup/regression claim. Reproduce the controlled behavioral cohort on every change, and profile serially on a stable machine if setting animation budgets.
