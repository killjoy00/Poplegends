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
