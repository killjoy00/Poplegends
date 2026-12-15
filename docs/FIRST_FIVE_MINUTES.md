# First five minutes — introductory Expedition (#26)

Baseline pinned to 1a109c91eb01ff7f9bb574799a34c52bf269a9d4. Main was confirmed at this SHA. The existing v2 browser smoke expects no draft, the real >=15 third-board cascade, 25+ shots, victory and 20 moonstones. Legacy v1 offers fire/storm/frost. These are source-level checks, not new measured results.

## Initial implementation
- Add an opt-in engine rules version 3. Default remains v2 until the baseline recordings and v3 visual/recovery/pacing passes are reviewed. No existing saved rules are migrated.
- Preserve v2 formations, including the authored third-board cascade. Restore one actual draft after the third board: Ember Burst (adjacent strikes), Ricochet Rune (bank matches), Prism Shot (periodic contact-color adaptation). These are provisional choices; the next formations and activation cadence must demonstrate payoff within three shots before acceptance.
- The draft uses the existing choose/advance machinery and serialized build. Existing v1/v2 draft behavior stays unchanged.
- Add a baseline fresh-context Chromium recording study with guided and imperfect synthetic policies. Observe the actual launch marker and true fall flags. Capture JSON and WebM in the existing UI artifact directory; normal motion and audio settings, but Playwright video has no game audio. No fabricated timing or human rates. Missing observed shot results are exposed, not silently counted as zero.
- The candidate is not the final first-five-minutes UI. No release or merge authorized.

## Shared-code boundary
#11 and the existing audit/shooter-comparative-acceptance branch are reference material. No launcher-input, pacing, collision, queued-shot or standard Expedition changes in this initial patch. The new independent shooting audit has not surfaced a new remote issue/branch as of this read; coordinate with it before any shared changes.

## Next implementation gates
1. Inspect baseline videos and report; validate measurement completeness before comparing metrics.
2. Design visual restoration driven by actual shot outcomes, early 10–15 and recoverable 20+ cascades, power-specific opportunities; test all power paths and imperfect decisions. Add versioned gameplay and UI opt-in while preserving legacy resumes.
3. Add intro-specific momentum/Frenzy, guardian climax and one-tap affordable reward/real next-run invitation, then remove entry barriers for fresh installs only.
4. Repeat full creative review and native/standard-mode regression, with honest human/device acceptance gates (85% completion, 70% overall voluntary replay, invitation conversion separate).

No human conversion statistics will be inferred from this automated navigation. Existing 20-moonstone reward and settlement safeguards have not been modified.

## Gameplay redesign checkpoint (December 15)
Baseline CI run 49570082310: all six jobs passed, 261 tests passed; both videos and JSON retrieved. Fresh 390x844 synthetic runs:
- Guided: victory in 29 shots, launch 1.970s, first genuine >=10 drop 14.900s (22 on shot 15), total 28.882s, 78.48% interactive+flight time.
- Imperfect: victory in 38 shots, launch 2.203s, first >=10 drop 26.767s (22 on shot 20), total 51.148s, 87.32% interactive+flight. No missing shot observations; v2 has no power draft. Both next-run navigations worked, but the invitation timing probe was not captured and is not a retention metric. WebM contains video only.
- Reviewed sampled frames from both runs: same painted backdrop through all five boards, little sense of environmental change, later play concentrated on small independent colored columns; guardian occupies HUD rather than the arena.

New v3 rules (still opt-in): authored 12-bubble opening drop on shot 2; denser second board; preserve 22-drop bank on board 3 and recover a missed showcase via ordinary shots. Board 4 now has two explicit 17-bubble rows of finite reserves (two batches), real momentum/Frenzy, and the standard finish-and-bank conversion at <=12 after reserve exhaustion (not counted as detachments). The three selected powers activate through actual strikes or adaptive contact color; prism is charged initially and every third encounter shot. Thorn Warden warns and grows vines if not countered by a real match. Restoration counts actual removed original cells, not fired bubbles or decorative effects. No control/launcher/pacing changes.

Local validation used source assets from the exact-head Android debug APK (engine, finale and application Git blob hashes checked). Six deterministic v3 playthroughs (each power guided and imperfect) all won, 27/32 shots for Ember, 27/34 for Ricochet, 32/43 for Prism; 12-drop on shot 2, >=20 on board 3 including recovery after a deliberately missed first showcase shot, power payoff within three shots, two feeds, Frenzy and counter. New focused Node suite passed 8/8. These are synthetic strategies, not human retention results. A stalled Ricochet cleanup route in the first prototype motivated reuse of the existing finish-and-bank mechanic. Full CI and v3 presentation/recording remain outstanding.

## First playable presentation pass
- QA preview: fresh browser context at `/?introPreview=3` starts directly in Bloomwood, without the two old entry screens. Existing default remains v2 for now, and saved v1/v2 runs are unchanged.
- Restoration paints a cold overgrown backdrop, retracting thorn vines, warm light and flowers based on actual shot outcomes; no new art or collision geometry. Fade the automatic guide, clarify live power and finite feed HUD, and display an articulated Warden in the arena using existing assets. Real power events have distinct cues and callouts, and the established momentum audiovisual system is reused.
- V3 win grants 28 moonstones once, enough for Field Kit's existing permanent rank-one purchase (start standard Expedition with a bomb). Legacy intro still awards 20. The result has a real seeded next Expedition preview using the same run-construction path as the launch button. No automatic launch; Camp remains available.
- Add separate fresh-context CI recordings for all three powers (390x844 guided, 320x568 imperfect, 430x932 guided), verify purchase versus skip, preview-to-run consistency and actual navigation. Keep the original v2 study and fix the invitation timing probe to inspect modal actions.
- Local syntax and engine tests passed. Local Chromium is blocked from navigating by environment administrator policy, including local HTTP, so candidate presentation and UI validation must come from the GitHub CI recordings; do not claim visual review or hands-on acceptance yet.

## Candidate browser recording review and audit integration (December 15)
Source: exact pre-integration candidate 9a66e662, CI run 49575197282, artifact 16897172677. 267/267 Node tests; rules/browser, flow, formations, balance and iOS passed. Android native preparation passed but dependency resolution failed (missing Maven artifacts); no Android candidate build pass claimed.

| Policy | Viewport | Shots | First launch | First genuine >=10 drop | Draft shown* | Result | Active share |
|---|---|---:|---:|---:|---:|---:|---:|
| v2 guided | 390x844 | 29 | 1.756s | 14.384s | — | 28.116s | 78.60% |
| v2 imperfect | 390x844 | 38 | 2.090s | 26.316s | — | 50.431s | 87.51% |
| v3 Ember guided | 390x844 | 27 | 0.903s | 2.168s | 12.716s | 27.332s | 75.85% |
| v3 Ricochet imperfect | 320x568 | 34 | 1.154s | 2.818s | 18.399s | 46.665s | 85.11% |
| v3 Prism guided | 430x932 | 32 | 1.274s | 2.934s | 17.533s | 44.248s | 84.29% |

All five won and launched the advertised next Expedition; zero missing shot observations or page errors. Both guided v3 paths purchased Field Kit; Ricochet skipped. All v3 paths had 12 genuinely detached bubbles on shot 2; maxima 22, 23, 22. Matched guided phone comparison supports a substantial earlier cascade; imperfect and Prism comparisons confound viewport/policy. Guided v3 active share is below 80%. Synthetic speed is not a natural five-minute human session and does not establish human conversion.
*Previous draft/invitation probes only checked DOM visibility and did not guarantee actionable geometry. Reviewed the opening/draft/result/next-run screenshots for all three v3 paths. Draft frames caught the delayed entrance fade; compact result placed the CTA below the visible fold. New scoped v3 modal layout reuses pinned action footer, removes power-card entrance delay, compacts artwork on short phones, and strengthens browser measurement to require on-screen unoccluded buttons. New screenshots/timing and combined-head native checks remain pending.

Merged the exact #28 audit head 4567ecf3 into the feature branch only (integration commit 4e13e8c), preserving the v3 guide and power aura while adding CSS-pixel thumb aiming, next/armed ammo presentation, responsive dock geometry and all audit suites. Main and #28 are unchanged. No release or default-version change.

## December 15 QA follow-through
- Combined presentation head `adbb7d1`: [CI 49588617112](https://github.com/killjoy00/Poplegends/actions/runs/49588617112) passed 277/277 Node tests and all six jobs, including native Android/iOS. Recovery head `aa767e1` passed all three v3 recordings and 277 Node tests but the recovery test hit two accessible buttons sharing the label "Save and return to camp". First two genuine reload checkpoints passed; scoped the selector to the open pause dialog at `8cb06eb`. The test is not bypassed.
- Exact recovery-head UI artifact 16904004001: reviewed opening, three power cards, victory and next-run screenshots at 320x568, 390x844 and 430x932, plus sampled guided recording. All three powers and both victory buttons fit without automated scrolling. All routes won (27/34/32 shots), no missing shot observations or page errors, next Expedition verified. On matched 390x844 guided policy, first shot 1.736s -> 0.891s; first >=10 drop 14.300s -> 2.168s. The v3 active shares were 76.41%, 85.55%, and 84.68%; guided below 80%. These are synthetic input timings, not human completion or replay statistics. No idle-delay padding or threshold changes. Compact HUD now prioritizes the restoration percentage ahead of the chapter label.
- Combined presentation audio artifact 16904297028: Bloomwood, Thorn Warden, gameplay effects and battle mix contain non-silent stereo audio and no clipped samples. This is offline waveform verification, not a subjective mix review or native playback/haptics check. Gameplay recordings remain silent.
- Native preview: ordinary web/native builds retain v2. Explicit `POP_NATIVE_INTRO_PREVIEW=3` changes only the generated native HTML marker, not the checked-in default. On the existing Native test builds workflow, manually select this feature branch and check the `intro_preview` input to build distinctly named Android debug and iOS simulator QA artifacts. The Android debug APK can be installed on a compatible test device (back up saves; do not replace a signed production app). The unsigned iOS artifact is simulator-only; a properly signed device build from Xcode is required for physical iOS. Do not upload either to stores or enable the flag in a release workflow. CI tests the actual generated normal and opt-in web bundles, checks v2 resume preservation and fresh v3 without query, then restores the default build.
- Human/device closeout: recruit fresh starters on physical Android/iOS, use normal motion and sound, record timestamps/shot counts and optional comments; no guidance beyond what the app presents. Track first launch <15s, genuine >=10 drop <45s, all three choices actionable <2min, natural duration around five minutes and active time >80% (same observation definitions). Record started, won, reached invitation, voluntarily launched next Expedition, and quit/lost counts; completion = wins/all starters, voluntary replay = next launches/all starters, conversion = next launches/invitation reached. Acceptance thresholds remain >=85% completion and >=70% overall voluntary replay. Separately exercise save/reload, loss/retry, Camp return, upgrade and sound/haptics on physical phones. No fabricated participants or conversion data.
