# Pop Legends 0.12 — studio production expansion

Development milestone covering roadmap selections 1, 2, 5, 9, 30, 35, 36, 37, 39, 40, 41, 42, 43, 44, 45, 61, 63, and 64.

## Shooting and builds
- **1 — Shooting feel:** stronger launcher recoil and compression, a visible aiming charge, existing spring attachments and linked falling clusters, real projectile paths and impact rings.
- **2 — Touch controls:** optional finger-offset drag aiming, tap-and-confirm mode, dedicated fire/cancel controls, off-board cancellation and coalesced pointer rendering.
- **5 — Multiple projectiles:** splitting ammunition launches up to three real bubbles. Catalyst, familiar, ricochet and turret effects can launch delayed secondary projectiles. Distinct valid cells are attached and matched in one shot resolution; previews use the actual volley paths. This implementation covers spread and delayed echoes, not arbitrary orbiting projectiles.
- **9 — Archetypes:** Pyromancer ignites adjacent bubbles, Frost Mage freezes then shatters, Storm Caller conducts charge, Alchemist transmutes prisms, Summoner sends a homing echo, Trickshot adds bank-shot echoes, Engineer deploys a recurring turret shot, Void Mage pulls additional low targets. Acquired power ranks activate the behaviors; active archetypes are visible in the HUD and build inspection.

## Characters and stories
- **30 — Hero stories:** eight three-chapter adventures with named chapter scenes, distinct opening boards, target objectives and guardian finales. Each hero has independent completion records and a completion costume; story wins do not unlock the regular world progression.
- **35 — Roster:** Tansy the catalyst alchemist and Rook the precision engineer join the six existing heroes, with distinct talents, signatures, quests and stories.
- **36 — Art refinement:** original handcrafted vector model sheets for all eight characters; matching portraits, full-body previews and camp banner. Existing painted landscape/guardian art remains in use.
- **37 — Animation:** separate drawn limbs, tails, costumes and props, driven by authored action clips for idle, aiming, ready, entry, firing, matching, casting, celebration, misses and defeat. These are lightweight 2D rigs, not externally produced frame-by-frame animation.

## Presentation
- **39 — Arena artwork:** five original architectural arena overlays with biome-specific side supports, decorative floor geometry and launch zones.
- **40 — Ability art:** 119 named icon compositions for 89 powers/evolutions and 30 relics. They combine hand-authored symbols and individually selected details in a common frame, not 119 separately painted illustrations.
- **41 — Elemental identities:** distinct fire, frost, storm, alchemy, summoning, trickshot, engineering and gravity effects. Active families emit their own glyphs and colors.
- **42 — Transitions:** hero-story chapter arrivals, expanded opening sequence, staggered reward reveals and existing guardian/victory animation director. Reduced-motion mode suppresses nonessential motion.
- **43 — Sound library:** sixteen original PCM sample recipes, rendered and cached locally; separate launch, bank, land, crack, pop, drop, elemental, guardian and reward sounds with bounded concurrent voices.
- **44 — Soundtrack:** eight original eight-bar looping compositions for camp, each world, guardians and Popocalypse, with melody, harmony, bass and intensity-driven layers. Music and effects use synthesis, not professional studio recordings.
- **45 — Interface:** coordinated character artwork, new typography and panel treatments, distinct illustrated reward cards, archetype progress, chapter cards and shot controls.

## Onboarding and device support
- **61 — First adventure:** five playable lessons teach direct matches, falling clusters, banks, prism/chain effects and special ammunition, ending in a guardian encounter.
- **63 — Tablet:** expanded camp galleries and a two-column game layout with the board beside the HUD and controls.
- **64 — Performance:** cached stable-board rendering, cached vector paths and arena layers, coalesced pointer frames, bounded particles and audio voices, and optional battery-saver resolution/effect/refresh budgets. No measured real-device performance claims.

All game changes apply to the current engine. This milestone does not include balance tuning, human playtesting or historical save preservation. Automated tests are for software correctness and build integration only.
