# Browser shooting regression and opt-in profiling

Run after installing Playwright Chromium:

```sh
node scripts/audit-shot-performance.cjs
POP_AUDIT_OUT=/tmp/pop-profile node scripts/audit-shot-performance.cjs --profile
```

The default smoke test uses three deterministic browser fixtures at 390×844: ordinary 4-match with no drops, 5-match with a 22-drop that stays in play, and the same 5-match/22-drop that starts the next tutorial stage. The cascade pair uses the same shot and board except for one separately anchored top-row bubble. This isolates whether the clear triggers a stage transition; it is not intended to represent every world. One warm-up per cohort is excluded from summaries; runs interleave and rotate cohort order.

The smoke test gates phase coverage, trusted ready-phase input, one exact launch/impact/ready sequence, intended landing address, match/drop count, and the expected next stage. A 15-second diagnostic deadline distinguishes a missing observation; there is no latency budget assertion. Fixtures execute the normal runtime through Chromium touch emulation after test-only state setup. No physical touch, audio, haptics, display FPS, or power claim.

Optional profiling adds synchronous render/afterShot timing, actual calls on the main gameplay Canvas context, and V8 CPU samples for each shot. Canvas counts exclude offscreen and other Canvas contexts. These are actual API calls, not pixel work or GPU timing. Render timing covers JavaScript invocation, not display/compositor time. The first render before observed flight is omitted from interval counters. V8 profiles and task metrics can include browser tooling and background tasks. Do not compare unprofiled timings against profiled timings as a regression.

Compare versions serially, on the same stable host with the same Chromium and mode, using separate output directories. POP_SRC selects a repository checkout, POP_AUDIT_REPEATS controls repetitions (in addition to warm-ups), POP_PORT sets the loopback port, and CHROMIUM_EXECUTABLE optionally pins the browser. Inspect rows.json, summary.json and profile files. For small cohorts p95 is often the maximum. The output records commit and tracked-product diff digest when testing an uncommitted worktree. Instrumentation touches the module as served to a private browser only.

Keep behavioral smoke in CI. Keep CPU sampling, throttling, low-cadence stress and hundreds-of-shots soaks opt-in. Repeat a slow path on a stable host before making a wall-clock result a release threshold. Soaks should observe shot and save counts, board keys, quiescent heap, draw cadence, and exact stage/time labeling.
