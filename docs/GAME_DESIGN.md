# Pop Legends — Game Design Document

**Version:** 0.1 — December 4, 2026  
**Status:** Initial product vision and proposed design baseline  
**Genre:** Bubble shooter / action-puzzle roguelite / progression RPG  
**Working title:** Pop Legends  
**Primary platforms:** iOS and Android  
**Secondary platform candidates:** Steam, web, Roblox

## 1. Product vision

Pop Legends combines the immediately understandable aiming, ricocheting and color-matching of a classic bubble shooter with the build experimentation, escalating power and replayability of a modern roguelite. Players embark on expeditions, clear puzzle encounters, draft abilities, discover powerful combinations, defeat bosses and return with permanent rewards that open new strategies.

**Pitch:** Every run is different, every upgrade changes how you play, and every adventure brings you closer to becoming a legend.

The central experience is an excellent roguelite built around excellent bubble shooting, not a conventional level-based bubble shooter with an RPG menu attached.

### Design pillars

1. **Easy to learn, rewarding to master.** Aim, bounce, match three or more, and drop disconnected clusters. Experienced players discover bank shots, setup shots, efficient clears and chain reactions.
2. **Every run creates a build.** Choose between meaningful, randomized upgrades that interact with each other and with the board.
3. **Spectacular earned power.** Start with an ordinary launcher; grow into a screen-clearing elemental powerhouse through intelligent choices.
4. **Progress that respects the player.** Losses can unlock new possibilities. Permanent progression should broaden strategies rather than turn early play into a grind.
5. **Readable, fair and expressive.** A whimsical, colorful world, satisfying audiovisual feedback, controllable randomness and clearly telegraphed threats.
6. **Short sessions, long-term depth.** A player can enjoy a few boards on a phone, resume a run later, and pursue mastery over many weeks.

### Audience and positioning

- Primary: casual mobile bubble-shooter and puzzle players who want more variety and progression.
- Secondary: roguelite, incremental and action-puzzle fans who enjoy discovery and build optimization.
- Aim for a portrait-first interface with approachable controls, an optional deeper layer of theorycrafting, and no requirement to play competitively.

## 2. Competitive context

The following public storefronts and the initial competitive review inform the design. This is a directional comparison of advertised features, not a hands-on audit, independent revenue forecast or evidence of guaranteed demand.

| Reference | What to study | Pop Legends opportunity |
| --- | --- | --- |
| [Orb Tower](https://store.steampowered.com/app/3496500/Orb_Tower/) | Direct bubble-shooter roguelike; items, magic schools, bosses | Deeper build evolution, a persistent RPG layer and mobile polish |
| [RogueBubbles](https://gg-vibes-games.itch.io/roguebubbles) | Wave-based runs, perks, characters and competitive modes | A stronger solo adventure and character progression identity |
| [Bubblebound](https://play.google.com/store/apps/details?id=com.offhoursapps.bubblebound) | Bubble shooting with a roguelite mode and permanent blessings | Make roguelite progression the core game rather than an optional diversion |
| [Rogue's Cog](https://store.steampowered.com/app/4670000/) | Falling boards, upgrade paths, combos | More distinctive heroes and build combinations |
| [Hubble Marble](https://store.steampowered.com/app/4825310/) | Emerging marble/bubble roguelite with customizable ammunition and synergies | Accessible mobile execution and encounter diversity |
| [Bubble Busters PvP](https://play.google.com/store/apps/details?id=com.pixelpie.bubblemasters) | Character upgrades and competition in bubble shooting | Rich PvE progression without requiring multiplayer |
| Panda Pop / Bubble Witch / Bubble Pop | Excellent accessibility, onboarding and broad casual appeal | Replace repetitive level-and-booster progression with meaningful runs |
| [Peglin](https://store.steampowered.com/app/1296610/Peglin/) | A familiar aiming mechanic as the foundation of a full roguelite | Relics, encounter variety, shop choices and build identities |
| Archero / Archero 2 | Simple controls, three-choice upgrades, persistent chapter progression | Translate the upgrade cadence to a tactical bubble board |
| Ballionaire | Emergent interactions and spectacular scoring combinations | Make clever combinations feel wonderfully overpowered |
| Roundguard | Whimsical action-puzzle dungeon crawling | Characterful enemies and approachable RPG presentation |

The market hypothesis is that the combination of familiar bubble shooting, rich in-run builds and permanent progression is underserved relative to the traditional bubble-shooter category. Validate this through prototype playtests, retention and store discovery experiments rather than assuming that conventional bubble-shooter demand transfers directly.

## 3. Core gameplay

### Board and controls

- Portrait playfield with a staggered hexagonal bubble grid, a launcher at the bottom, walls that support predictable bank shots, and a clear view of the next ammunition.
- Touch and drag to aim; release to fire. Show an aiming guide, including the first reflection where appropriate. Include a simple tap-to-aim option if testing supports it.
- A bubble joins the nearest valid grid position when it contacts the existing cluster or ceiling.
- Three or more connected bubbles of the same color pop. Any bubbles disconnected from their supporting anchors fall and contribute to score and rewards.
- Resolve shot movement, attachment, matching, triggered effects and falling clusters deterministically before accepting the next shot.
- Players can swap current and next ammunition where permitted. Abilities may modify ammunition, guides, bank shots, matches or the rules themselves.
- Special bubbles should use distinct symbols and silhouettes, not color alone.

### Pressure and failure

Standard campaign encounters use a readable pressure system: rows advance after a specified number of shots or encounter events, with an explicit indicator of the next advance. Some encounters use limited ammunition, countdowns or authored boss patterns. Avoid imposing a real-time clock on all standard play; the aiming puzzle should remain approachable.

A run ends when the board crosses the danger line, the hero's health is depleted in a combat encounter, or an encounter-specific failure condition is reached. Each encounter should communicate its actual failure condition before play. Do not stack unrelated failure systems without a clear gameplay reason.

### Fairness

Ammunition should be selected from colors that remain relevant to the board, with seeded, bounded randomness and protection against excessive unusable streaks. Allow deliberate setup shots, not guaranteed instant matches. Board generation should enforce legal placement, reachable targets and valid encounter configurations. Show imminent row advances and enemy attacks clearly. Test that failure feels attributable to decisions rather than opaque random punishment.

### Scoring and feedback

Reward matches, dropped bubbles, chain reactions, bank shots, consecutive successful shots, efficient clears and boss objectives. Use a simple visible combo meter and increasingly celebratory effects while keeping the board legible. Cap or bound recursive triggers and multiplier growth to keep simulations and scoring stable.

## 4. Game modes

| Mode | Purpose | Initial direction |
| --- | --- | --- |
| **Expeditions** | Primary roguelite campaign | 8–15 minute runs through randomized encounters and bosses, unlocking new worlds |
| **Popocalypse** | Signature endless survival and high-score mode | Escalating waves, increasingly absurd builds, endless progression until defeat |
| **Daily Challenge** | Shared replayable challenge | Identical seed, rules and standardized loadout for all players, daily leaderboard |
| **Practice** | Low-pressure learning and accessibility | Optional later mode for mechanics, bank shots and testing unlocked interactions |

### Expeditions

Choose a hero and available equipment, then enter a world with a sequence of puzzle boards, enemy encounters, reward rooms and boss encounters. Start with a simple sequence; expand to branching routes with shops, treasure rooms, elite encounters and meaningful risk/reward decisions once the base gameplay is proven.

- Draft an ability from three choices at progression milestones, initially between boards or waves so drafting does not interrupt aiming.
- Clear a world to unlock the next world and higher difficulty options.
- Save between encounters and support interrupted-session recovery.
- On defeat or victory, summarize the run, its build, discovered evolutions, rewards and personal bests. Make restarting quick.

### Popocalypse — signature endless mode

**Fantasy:** The bubbles never stop coming, the threats keep escalating, and your build grows from a modest launcher into a spectacular engine of destruction.

Popocalypse is a distinct game mode, not simply a campaign level with more rows.

- Begin with a fresh run build and an eligible chosen hero. Clear successive waves on an evolving board.
- Every wave introduces more pressure through tighter shot budgets, faster row advances, special bubbles, enemy modifiers, or tougher layouts. Escalate in readable steps rather than relying on hidden randomness.
- Offer three-choice upgrades at frequent wave milestones; add relics, elite encounters and evolution opportunities at longer milestones.
- Introduce periodic bosses (initial proposal: every five waves) whose mechanics modify the board. Between bosses, rotate challenge modifiers to prevent a single solved pattern.
- Let power scale dramatically: overlapping explosions, lightning storms, frozen-board shatters, bank-shot multipliers and other visually spectacular cascades.
- Continue until failure with no predetermined final wave. Show current wave, danger, combo and score; optionally show upcoming difficulty modifiers.
- Use short transition screens and save/resume support. Early runs should offer useful progression within a few minutes; exceptional runs may last much longer.
- End with waves survived, final score, build summary, highest combo, boss defeats, personal record and earned rewards. Reward milestone achievements and grant cosmetics/titles for mastery.
- Keep local personal records, and later support online seasonal and daily-seeded leaderboards. Standardize starting conditions in ranked challenges; separate unrestricted hero/equipment runs if necessary.
- Prevent leaderboard exploits with versioned seeds, reproducible scoring, bounded trigger chains, run identifiers and server-side verification appropriate to the stakes.
- Avoid monetized continues in ranked runs. If optional continues are ever added, clearly mark the run unranked.

**Proposed escalation:** Waves 1–5 establish the build; waves 6–15 introduce elites and meaningful counters; waves 16+ introduce layered modifiers and higher power ceilings. Tune the curve from observed play and ensure strong play remains meaningful. Popocalypse should become a distinctive marketing hook and a recurring reason to return.

## 5. Run progression and build design

### Ability system

Abilities have an identity, trigger, effect, targeting rule, rank, tags, compatibility rules, description, visual/audio treatment and balance parameters. Three-choice offers should favor relevant upgrades without eliminating surprising pivots. Preserve meaningful alternatives; do not force an archetype prematurely.

| Archetype | Gameplay | Example evolution |
| --- | --- | --- |
| Pyromancer | Matched bubbles explode into adjacent clusters | Inferno: explosions trigger secondary blasts |
| Frost Mage | Freeze clusters, then shatter them through matches | Absolute Zero: shattering spreads frost |
| Storm Caller | Lightning jumps among targets or matching colors | Thunderstorm: chained lightning gains additional branches |
| Alchemist | Convert colors and create wild or catalytic ammunition | Transmutation: large clears convert neighboring bubbles |
| Trickshot | Rewards bank shots, angles and precision | Ricochet Master: qualifying bank shots trigger extra projectiles |
| Summoner | Companions assist with targeted shots or board effects | Familiar Legion: matching summons more assistance |
| Void Mage | Pull or consume nearby clusters | Singularity: consuming a large cluster expands the effect |
| Combo Master | Consecutive successful shots build escalating rewards | Unbroken: long streaks trigger a screen-wide effect |
| Engineer | Deploy extra cannons or timed automatic assistance | Overclock: coordinated extra shots interact with the current build |
| Treasure Hunter | Generate run currency for shops and upgrades | Golden Cascade: dropped clusters generate additional purchasing power |

The initial prototype does not need every archetype. Fire, frost, lightning and trickshot offer a useful cross-section of board interactions and should be the first design tests.

### Ranks, evolutions and fusion

- Abilities can gain ranks, changing behavior at meaningful milestones rather than only adding percentages.
- Advanced evolutions require a clearly described prerequisite, such as a rank threshold or compatible support ability.
- Fusions combine complementary effects into a new behavior. Example: frost + lightning creates a conductive frozen cluster that shatters when struck.
- Show discoverable recipes in a collection journal after a player's first discovery; offer contextual hints in drafts.
- Curate offer eligibility, duplicate handling, replacement at capacity and prerequisite visibility. Ensure every permitted choice has a defined result.
- Balance powerful combinations with opportunity cost, timing, board geometry and enemy counters, not merely by increasing enemy health.

### Relics, shops and route choice

Relics change global run rules (e.g., extra next-bubble visibility, increased reward for drops, or a limited free swap). Run currency funds shop purchases and rerolls. Elite encounters offer larger rewards for harder board conditions. All temporary currency, abilities and relics reset when the run ends.

## 6. Heroes, equipment and permanent progression

Players unlock distinctive heroes with a starting ability, a passive identity and a signature skill. All heroes must support the core bubble-shooter fundamentals. Illustrative roster:

| Hero | Identity |
| --- | --- |
| Ember | Fire and explosive cluster clears |
| Lumi | Frost and board control |
| Volt | Lightning chains |
| Pip | Precision and ricochets |
| Moss | Companions and supportive effects |
| Nyx | Void effects and unusual color interactions |

Names and roster are provisional. Heroes should be visually distinctive, have a clear gameplay purpose, and support several viable builds rather than one predetermined upgrade path.

Persistent progression may include:

- Account and hero XP, hero mastery objectives and cosmetic rewards.
- A permanent upgrade tree with bounded power improvements and strategy-expanding unlocks.
- Launcher/equipment slots that alter starting conditions or offer utility tradeoffs.
- World unlocks, ability/relic discovery and a collection journal.
- Difficulty tiers with explicit modifiers and improved milestone rewards.

Use a simple permanent currency initially. Avoid multiple overlapping currencies, excessive rarity layers, mandatory energy gates and progression walls. Players should be able to enjoy complete runs without paying. Separate ranked challenges from unrestricted progression to maintain fair comparisons.

## 7. Encounters, worlds and bosses

Board objectives should include clear-all, rescue trapped targets, reach marked anchors, remove armored clusters, survive waves and defeat a boss by completing board actions. Generate variation within recognizable board families so the player can learn tactics.

Initial illustrative campaign:

| World | Identity | Example mechanic |
| --- | --- | --- |
| Bloomwood | Warm woodland, playful creatures | Basic matches, drops and vines |
| Frostpeak | Icy mountains and caverns | Frozen bubbles and shatter interactions |
| Cinderforge | Volcanic workshops | Explosive and armored bubbles |
| Storm Isles | Floating islands and charged clouds | Conductive bubbles and bank-shot layouts |
| Void Citadel | Magical cosmic fortress | Color shifts, portals and unusual anchors |

Bosses should actively change the bubble board, not just add an enemy health bar. Each has telegraphed phases, readable counters and a distinctive silhouette.

- **Slime King:** Regenerates barriers and creates sticky bubbles.
- **Frost Dragon:** Freezes sections; players break protective ice through appropriate matches.
- **Clockwork Golem:** Rotates board sections at announced intervals and deploys armored bubbles.
- **Void Sorcerer:** Telegraphs color conversions and ammunition disruptions.

Additional bosses and worlds can be designed after board and combat mechanics are validated. Avoid effects that make aiming unreliable without warning.

## 8. Art, audio and UX

**Direction:** Whimsical fantasy with colorful hand-crafted-feeling shapes, expressive creature heroes, tactile bubbles and strong silhouettes. Use warm, polished environments, charming enemies and distinctive elemental palettes. Avoid generic jewel-puzzle presentation or cluttered RPG menus.

- Board readability is always more important than particles, backgrounds or decoration.
- Give launchers, bubbles, enemies and heroes cohesive scale, material and animation.
- Communicate aiming, collision, match, fall, combo, danger, upgrade and boss phases with distinct feedback.
- Include crisp pops, soft launch sounds, cascading musical notes and expressive elemental effects. Use layered music that responds to escalation, especially in Popocalypse.
- Keep hub navigation simple: prominent Play/Expedition and Popocalypse entry points, heroes, upgrades and collection; daily challenge should be visible without crowding the main screen.
- First-run onboarding should be playable: teach aim, match and falling clusters, then introduce one upgrade choice and a dramatic chain. Do not begin with a long menu tutorial.
- Include colorblind-friendly patterns, adjustable effects, reduced motion, separate music/SFX/haptic controls, text scaling, left-handed comfort and safe-area support.

## 9. Platform and technical direction

Build mobile-first for iOS and Android. Keep the game simulation separate from rendering, input, platform services and UI so it can support web or Steam evaluation without rewriting the rules. Roblox is a possible later adaptation, not a requirement for the first native prototype.

No engine, framework, backend, store identifiers, or deployment technology is mandated by this initial document. Review existing reusable project infrastructure before choosing an implementation stack.

### Architecture principles

- Deterministic seeded random streams and a testable grid/shot simulation.
- Data-driven bubble types, hero definitions, abilities, effects, relics, encounters, bosses and difficulty curves.
- Explicit effect resolution order: shot collision and attachment, matches, triggered effects, falls, damage/score/reward, then pressure and next-shot preparation. Define and test deviations.
- Bounded trigger recursion, loop prevention and reproducible replay inputs.
- Versioned local saves and migrations; atomic checkpointing; offline play for core modes.
- Optional online services for cloud saves, daily seeds, leaderboards and telemetry. Do not require an account to begin solo play.
- Profile real devices for shot responsiveness, stable frame times during cascades, memory, thermal behavior, battery and app resume.
- Respect platform purchase rules, privacy and consent requirements; validate current requirements before release.

## 10. Business model

Proposed mobile free-to-play, with a player-friendly economy and optional ads. Proposed Steam premium edition if there is sufficient interest. Pricing is exploratory and must be tested.

| Product | Initial hypothesis |
| --- | --- |
| Rewarded ads | Optional, transparent bonus rewards; never required to progress |
| Ad removal | $4.99 if forced ads are introduced; prefer no intrusive ads |
| Starter pack | $2.99 |
| Additional hero | $2.99–$4.99, with earnable alternatives |
| Cosmetics | $1.99–$4.99 |
| Expansion worlds | $4.99, only if justified by substantial content |
| Season pass | Later, $4.99 hypothesis |
| Steam premium edition | $7.99–$12.99 hypothesis |

Never interrupt aiming or boss resolution with ads. Avoid pay-to-win ranked modes, monetized difficulty manipulation, mandatory energy timers and punitive progression. Keep essential mechanics available without purchase. Defer monetization implementation until the prototype establishes a compelling loop.

## 11. Content targets and development phases

The following are proposed initial full-content targets, not mandatory first-build requirements.

| System | Target |
| --- | --- |
| Heroes | 6 |
| Worlds | 5 |
| Bosses | 10 |
| Modular board templates | 100 |
| Bubble types | 12 |
| Draftable abilities | 60 |
| Evolutions/fusions | 15 |
| Permanent upgrades | 40 |
| Relics | 30 |
| Equipment types | 5 |
| Difficulty tiers | 5 |
| Core modes | Expeditions, Popocalypse, Daily Challenge |
| Offline play | Yes |
| Online leaderboards | After reliable local gameplay and scoring |

### Phase 1 — Playable core

Implement the portrait board, accurate aiming/bounces, matching, falling clusters, ammunition, pressure, scoring and restart. Create 10–15 varied board templates and a small set of special bubbles. Test placement, collision, edge cases, controlled randomness and mobile input. Establish the visual and sound direction through actual playable encounters.

### Phase 2 — Roguelite vertical slice

Create a complete expedition with a small set of heroes, approximately 20 abilities across several interacting archetypes, an upgrade draft, a basic boss, run results, and a simple permanent reward/unlock. Include at least a few meaningful evolutions. Add a playable Popocalypse prototype using the same simulation and ability system. Test the complete first-session experience before increasing content counts.

### Phase 3 — Progression and content depth

Expand heroes, enemies, worlds, relics, shops, encounter variation, equipment and progression. Tune ability eligibility and fusions. Improve Popocalypse scaling, bosses and score feedback. Add reliable run saves, accessibility and the collection journal.

### Phase 4 — Replay and launch preparation

Add standardized daily challenges, personal records and verified online leaderboards as appropriate. Complete native store distribution infrastructure, consent/privacy work, economy testing, device performance, store artwork and trailers, and a structured playtest/soft-launch plan. Evaluate Steam/web/Roblox only against demonstrated gameplay and platform fit.

### Deferred scope

Real-time multiplayer, clans, elaborate narrative campaigns, complex rarity economies, live seasonal events and a separate Roblox port. Do not let these delay excellent solo gameplay.

## 12. Acceptance tests and success measures

### Prototype acceptance

- Every shot resolves consistently; bank shots and attachment match the aiming guide within defined tolerances.
- Match-three, disconnected drops, special bubbles and effect chains behave correctly across deterministic test cases.
- Procedural encounters obey board validity rules; ammunition does not systematically create unwinnable states.
- The player can complete or lose an expedition, choose upgrades, discover at least one meaningful synergy, retain rewards and start another run.
- Popocalypse escalates indefinitely in principle, offers upgrades, cycles through bosses and ends cleanly on defeat with a score and build summary.
- A saved run restores board, RNG state, build, score and encounter progression correctly.
- Visual and audio cues remain legible on representative phones during large cascades.
- Core modes function offline and do not need an account.

### Product validation

Track first-run completion, tutorial abandonment, voluntary second-run rate, session duration, day-1/day-7/day-30 retention, hero/build diversity, ability pick rates, fusion discovery, failure reasons, campaign clear rates, Popocalypse waves survived and mode return rates. Segment by experience level and device when appropriate, use privacy-conscious instrumentation, and avoid declaring success from downloads alone.

Qualitative playtest questions: Did you understand why you lost? Did upgrades change how you aimed? Did you discover a combination you wanted to try again? Did the game feel better as your build grew? Did you want another expedition or another Popocalypse attempt?

Set numerical business and retention gates after establishing a prototype baseline and collecting representative player data.

## 13. Open decisions

The selected title **Pop Legends** and inclusion of **Popocalypse** are established product decisions. The following remain proposals for review and playtesting:

- Exact engine, shared infrastructure, save/backend design and platform rollout.
- Portrait UI specifics; standard pressure rules; hero-health interaction; run encounter count and branching complexity.
- Hero/world names, number of launch assets, evolution recipes and exact balance.
- Popocalypse timing, boss cadence, wave curve and ranked starting conditions.
- Long-term currency economy, equipment implementation and monetization.
- Availability of the title, trademarks, store names and domains. Perform checks before public branding commitments.

## 14. North star

A player opens Pop Legends knowing immediately how to shoot a bubble, discovers a surprising build within minutes, clears a spectacular chain, loses or defeats a boss for an understandable reason, earns a meaningful reward, and eagerly starts another run to try a different combination.

Popocalypse should deliver the same promise in its purest form: keep surviving, keep evolving, and see just how ridiculous the build can become.
