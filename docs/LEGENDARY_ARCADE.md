# 0.20 Legendary Arcade

Eight requested design areas, implemented as a single versioned playable iteration. Keep 0.18 and 0.19 saves on their existing rules; rules 4 applies to new standard expeditions. New tutorials use introRules 2; legacy tutorials retain their reward flow.

## Design
1. Cascades: actual disconnected bubbles drive recognition tiers at 5/9/15/25 drops, relief of 1/2/3/3 misses and 8/12/18/24 units of ceiling lift (guardian relief capped). Actual applied relief is recorded; conservative direct-match forecast during aiming. Rare drops play a longer coherent falling-group animation, then fracture into fragments; tiered sound/haptic feedback and hero celebration.
2. Guardian presentation: the ten existing differentiated boss profiles remain. A larger reactive illustrated presence is behind the collision layer; ward segments disappear with actual damage, portrait recoils on hits, core exposes cracks, and imminent attacks pulse. Existing art reused rather than new articulated body assets.
3. Gameplay graphics: refined glass reflections, depth/shadow, animated falling fragments, character cascade/pressure poses, large-attack feedback; reduced-motion and quality controls preserved.
4. World mechanics: intentional secondary hazards, armor/bomb pairings in Cinderforge, renewable gates after each planned feed; the Storm Isles vane alternates predictably and the dotted guide reflects actual deflection. Bloomwood supports, Frostpeak ice/thaw, Cinderforge explosives, Storm Isles wind/charge, Void prism/mirror. No new paid mechanics.
5. Forty authored formation templates (two per world-stage, eight per world), deterministic mirror/color variation and seeded selection. All forty distinct masks tested for anchors and reachability; legacy 15 templates retained.
6. Expeditions: five named chapters, progressive environmental shading and entry cards, world mechanic context, next-stage foreshadowing and journey-map descriptions. Existing art used for the chapter transitions.
7. Simplification: make Expedition dominant, move Popocalypse to Other modes, keep Daily prominent after onboarding, move all modes to an accessible secondary menu before onboarding, suppress empty tutorial build clutter, and move tutorial straight to first expedition without a draft. Audit of economy and progression below.
8. First-time experience: 5 lessons, no interruption for a build draft, scripted bank-shot opportunity that drops 22 bubbles with guided aim. First success naturally leads into Expedition.

## System audit / decisions
- Moonstones: permanent unlocks and upgrades, retain; gold: optional run detours, retain; cosmetic stamps: separate cosmetic economy, retain under existing shop, not on main play surface. Do not migrate balances or silently remove purchased/progress content.
- Heroes, skills, launchers, costumes, companions, relics, spellbook and archetypes: retain in existing dedicated screens; avoid introducing them in the tutorial. Active spell/weapon controls remain available when usable. Do not add new progression systems or currencies.
- Daily, Daily Event, Popocalypse, hero stories and tutorial replay: retain access, make Expedition primary. No forced reset or content removal.
- Remaining deeper simplification: economy, upgrades and paid cosmetic dependencies would need a separate progression/data migration review, not unilateral deletion.
- Human playtime and the adequacy of fully articulated guardian art are separate acceptance checks. Physical-device audiovisual QA is optional supplemental evidence and is not a release gate. This is a first integrated pass, not a claim of hand-drawn new asset production.

## Verification
Use existing CI and 440-run paired/holdout benchmark against 0.19. Full browser journey, world-stage visuals, actual motion-on tutorial bank shot and guardian presence screenshots, plus regression tests for old saves and forecast/relief geometry.

## Follow-up from real browser review
The first accepted browser journey had a largest actual drop of only three bubbles, despite the tutorial's 22-drop moment. That was not adequate for the core creative goal. The next revision gives each fresh expedition exactly two authored bank-accessible hanging formations, with the matching anchor color loaded at stage start and an open approach. The twenty other templates retain varied silhouettes. Full effective masks are unique even after clipping and reflection; all twenty bank pockets are checked for a reachable 15+ drop. No scripted auto-removal; the real collision and connectivity solver determines the cascade. The benchmark records maximum actual drops and mega-cascade frequency. Old rules and tutorial retain exact engine state compatibility across 2,514 shots and 553 transitions in a paired readback.
