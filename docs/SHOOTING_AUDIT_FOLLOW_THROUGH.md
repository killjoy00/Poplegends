# Shooting audit follow-through

Baseline: `1a109c91eb01ff7f9bb574799a34c52bf269a9d4`. Product changes below are independent of the Bloomwood introductory redesign ([#26](https://github.com/killjoy00/Poplegends/issues/26)). No changes to projectile or hex collision geometry, attach semantics, input buffering/guard conditions, rewards, or Expedition rules.

## What changed

- The fixed wide-layout dock keeps its controls inside its own grid. A minimum-width Pause column and safe-area padding preserve reachable targets at and above the 680 CSS-pixel breakpoint. The compact intro makes more room for bubbles by sharing a row between context and pressure, without removing the objective. Only the non-guardian opening on short phones without extra actions is affected.
- Launcher-origin touch drags use screen-space movement normalized to the original approximately 372 CSS-pixel canvas. Direct board taps retain old coordinates. Launcher release still uses the last live aim rather than a thumb relaxing on lift, and cancellation cannot fire.
- The NEXT and armed-ammo displays distinguish ordinary and special ammo without changing their hit zones. Shape cues supplement differences in tone; the accessible Swap label describes loaded and next ammo.
- Reusable regression guards include an independent static geometry oracle, touch release and cancellation, wide-dock hit targets and simulated tablet rotation/insets, and a three-fixture performance smoke test. The latter gates outcomes and coverage, never a wall-clock speed threshold.

## Before/after observations

On the pinned Chromium fixture, a trusted 18 CSS-pixel launcher drag on 320×568 rotated 20.24° before, versus 12.22° at 390×844. Candidate: both 12.23° to the same committed hex. Direct taps stayed at the same target, intentional late release coordinates did not steer the last live launcher aim, and canceled touch did not fire. Local browser emulation is not native screen-to-photon validation.

Baseline side dock at 680 and 768 CSS px: all four targets outside the viewport; the CSS diagnosis is legacy named-area placement creating an implicit row in a nested dock. Verify the corrected control centers against actual browser hit testing, not a screenshot alone.

The prior normal-motion soak was **200 verified shots in one navigation through wave 103**, intentionally stopped at a recorded checkpoint; it did not contain a normal game/termination record. The 320-shot reduced-motion test deliberately records its test end. Neither establishes a native-device leak or benchmark.

## Run the regression checks

```sh
npm test
POP_PHYSICS_FULL=1 node --test test/shooter-physics-oracle.test.mjs
npm run test:ui
node scripts/expedition-ui.mjs
```

The standard UI command includes real Chromium layout checks and three deterministic behavior-only shooting cohorts. For reproducible opt-in CPU/Canvas profiling, see [shot-performance.md](shot-performance.md). Fixed CSS device emulation and simulated insets are not physical-device verification. The baseline competitor footage is retained as design reference, not proof of direct same-device parity.
