# 0.18 — Expedition core loop

Pop Legends is a bubble shooter first. Standard expeditions now have four sustained arcade stages, one meaningful upgrade choice after each, and a single distinct guardian finale. Hero campaigns, Daily and Popocalypse remain separate experiences; characters, equipment, permanent progression and optional detours stay available.

## Shooting stages
- Seeded opening layouts with connected color pockets, optional rescue/treasure targets, and 5–6 starting rows.
- A finite supply of 4–5 two-row feeds (68–85 bubbles), in addition to the initial board. New rows enter after six shots or the miss allowance, whichever comes first. A feed restarts the countdown. Finishing the visible board early brings the next feed immediately; no reward until the entire stage is cleared.
- Once the planned supply ends, ordinary miss-driven row pressure remains. The HUD displays the incoming rows, remaining feeds and next-feed countdown.
- Each stage ends only when the board and planned supply are exhausted. No early objective exit or automatic mid-stage menu.
- One three-card decision after each of stages 1–4. Offensive, control and scoring/utility powers are selected from the existing catalog, not giant legendary power spikes. The screen explains rank, concrete effect, next encounter and the current build. Optional elite detours grant their relic directly, without a second mandatory reward screen.

## Guardian
Stage 5 uses one persistent shield battle. Three separated hanging masses have narrow colored supports and six ward cores. Pop the cores or sever supports to drop whole groups; the health bar reflects wards actually destroyed. Existing individual guardian attacks remain; two guardians per world are seeded alternatives. The introduction shows the guardian portrait and objective, and the arena highlights shield connections and supports. No replacement ordinary boards between artificial health stages.

## Recap
Victory or defeat shows points, shots, moonstones, largest cascade, per-stage clear/stop status, and the earned upgrade choices. The player can retry the same world, advance to the next unlocked world on victory, or return to camp. Stage statistics and choices are retained in the adventure journal.

The six-shot feed interval and initial supply are implementation starting points, not human-playtested or balanced targets. No new content systems or manual playtesting are in scope. Correctness checks cover stage order, feed/preview consistency, deterministic variety, ward detachment, and recap persistence.
