# Camp art direction — 0.25
 
Owner screenshot feedback: remove the duplicate hero row, replace the stacked menu, and carry the redesign to Worlds, Heroes, Forge and Journal. This is a visual/navigation pass, not a progression or engine change.
 
- Play: saved-run world and stage progress, upgrade/guardian preview, clear resume/new actions, distinct Daily and Popocalypse tiles, real daily completion status and best score, hero header links to Heroes. All new-run actions retain the existing confirmation before replacement.
- Worlds: featured scenic realm, visible locks, current selection, four stages + guardian, guardian gallery and attack details. New flow palette displayed, not legacy three-color assumption.
- Heroes: existing full-body painted character on a small stage, idle motion and periodic sparkle; roster is compact, mastery progress prominent, signature, quests, story, skills, costumes, companions and launchers organized into collapsible groups. All existing unlock/purchase/equip actions retained.
- Forge: total permanent ranks, readable upgrade rows with rank meter, exact costs, maxed/insufficient-fund states. Daily remains fixed loadout.
- Journal: lifetime counters and recent runs first; collapsible discovery collections and milestones. Saved run details preserved.
- Presentation: original scalable world-specific scenery layered with existing painted assets at smaller dimensions rather than enlarging 360×620 arena paintings. Distinct world palette, weather particles, quiet world-specific camp music using existing instrumental arrangements. Reduced-motion preferences respected. Clean settings and result rows, touch-friendly navigation. No extra currencies or progression systems. Hero motion is subtle sprite motion and effects, not newly drawn frame-by-frame animation.
 
Acceptance: native CI and existing game journeys; new camp browser coverage at 390×844, 320×568 and 820×1180. Screenshots of all five tabs plus guardian and settings. Verify that selecting heroes/worlds and buying upgrades does not modify the saved expedition, accurate resume identity, real daily status, no duplicate hero row, no horizontal overflow, usable touch controls, modal isolation, inventory reachability, and reduced motion. Keep 0.24 engine, launcher-input and flow-director byte-identical. Physical iPhone review and final TestFlight delivery are separate gates.
