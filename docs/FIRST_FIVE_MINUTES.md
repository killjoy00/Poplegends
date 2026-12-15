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
