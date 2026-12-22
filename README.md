# Pop Legends

An original portrait-first bubble-shooter roguelite for iOS and Android. See [the game design](docs/GAME_DESIGN.md) and [writing guidelines](docs/POP-LEGENDS-WRITING-GUIDELINES.md).

## Playable 0.27.0 prototype

- **Grove** first Expedition opening by default on web, Android, and iOS (with an optional guided Bloomwood intro), letting new players take an immediate hero-choosing opening shot into four bubble stages and a guardian encounter.
- Five worlds, ten authored final guardians (one per Expedition, two candidates per world, with Ascension double-guardian scaling), eight heroes, 60 base abilities, 21 evolutions/fusions (including six apex combinations), and eight legendary powers.
- Four sustained bubble-shooting stages per Expedition, each followed by one contextual, explicitly confirmed upgrade, then a multi-phase final guardian. Finite incoming feeds, advancing ceiling, cascade relief, victory/defeat recap, and same-world retry/next-world progression. Other modes retain their own encounter rules.
- Thirty run relics, branching expedition routes, elite crossings, caches, shops and temporary gold.
- Five launchers, 26 hero and launcher training upgrades, ten permanent Forge tracks, hero mastery and a discovery journal.
- Endless Popocalypse cycles worlds and guardians, with escalating pressure and relic drafts.
- UTC-seeded Daily Challenge has standardized starting equipment, hero, world and progression; personal records only.
- Twenty-five original painted WebP illustrations bundled offline, including six heroes, ten guardians, five worlds, key art and mode/equipment artwork. Restyled camp, illustrated world selector, guardian compendium, glass bubble sprites and gold-trimmed rotating launchers, plus cascade effects, aiming preview, music, sound, haptics and reduced-motion settings.
- Version 0.5 presentation: cached high-density arena rendering, animated biome motes and pressure cues, distinct launcher silhouettes and recoil, glass highlights, shot trails, pop rings and falling sparks, animated guardian attack cues, hero medallions, clear/cascade callouts, shaded power and relic icons, illustrated progression controls and motion-aware styling.
- Version 0.6 character refresh: six revised expressive hero portraits and an updated party illustration, shared across the existing hero selection, camp and active-run portrait surfaces. Hero mechanics and saved progression are unchanged.
- Offline play, versioned local save/resume, and idempotent rewards. No server, purchases, tracking or accounts required.

## Development

Node 22+. `npm test` and `npm start` work without dependencies for the pure simulation and local browser. Open http://localhost:3000. Native and browser-test builds require `npm install`.

```sh
npm install
npm test
npx playwright install chromium
npm run test:ui
npm run native:android
npm run native:ios
```

The native build bundles the web assets locally using Capacitor 8.6.3 and the Capacitor Haptics plugin. Provisional app ID: com.rsm.poplegends. Use Node 22, Java 21, Android SDK 36 and Xcode on macOS. The native scripts generate fresh projects; for an existing generated platform, rebuild the bundle and run `npx cap sync PLATFORM`. GitHub Actions tests rules and the browser UI, captures screenshots and builds a debug APK and an unsigned iOS simulator app.

## Boundaries

This is a substantial playable prototype, not a fully device-validated or balanced release. The 60 powers share a tested effect vocabulary and need tuning for meaningful diversity; the 10 guardians are board-based encounters with hanging shields and an exposed core in standard Expeditions; other modes retain their own guardian stages, not full articulated character battles. Launcher equipment is limited to five passive launchers. The daily challenge stores local results; online leaderboards, remote attestation, cross-device saves, store signing, privacy review, accessibility evaluation, physical-device audio/haptics testing and production distribution are outstanding. Painted illustrations are static crops from the original approved visual references; launcher and orb effects are rendered in code. Portraits use lightweight presentation animation; full skeletal character rigs and device visual/audio evaluation remain outstanding. The public docs describe only original game content.

### 0.7 expansion

Heroes gain signatures, talents and quest rewards through play. Earn Verdant through a hero story and Festival through ten mastery feats. One UTC Daily Challenge alternates standard and modified rules. See the [balance guide](docs/BALANCE.md), [Guardian guide](docs/GUARDIANS.md), [progression guide](docs/PROGRESSION.md) and [menu and reward audit](docs/SIMPLIFICATION.md). Native builds can optionally configure Royal purchases and restoration. Cloud save and backup export are removed for now; saves stay on the device. See docs/NEXT_BUILD.md for implementation boundaries.

### 0.8 animation pass

Six original approved full-body painted sprites replace generic portrait-head puppets. An event-driven animation director handles aiming, recoil, matches, casting, celebrations, defeat, guardian entrances, damage, attacks, and defeat. Ten guardian-specific attack effects, portal/ambient motion, chain-reaction cascades and overdrive celebrations are timed to actual simulation events. The intro has a staged character reveal and the results screen has a full-body celebration. The sprite renderer uses segmented deformation rather than separate hand-animated frames or skeletal bone rigs. The engine, progression, difficulty, probabilities, rewards and existing saves are unchanged. All animation assets work offline; reduced motion suppresses decorative effects. See docs/ANIMATION.md.

### 0.9 gameplay cadence and animation

Responsive interpolated shots follow the same engine path, including discontinuous portal jumps. Shot resolution is decoupled from decorative animation: ordinary matches unlock after 112 ms, cascades after 166 ms, attacks after 230 ms, and descents after 180 ms or a longer applicable event. Aim input can be buffered during the settling window only when the next board is playable. Clear and guardian rewards transition after 280/520 ms respectively. Hero anticipation, recoil, landing, staggered real-cell pops, immediate score feedback and phase-progress labels give the run a more continuous rhythm. The opening cinematic is skipped on completed tutorial replays. Reduced motion avoids timed presentation waits. Engine, board generation, daily seeds, rewards and save format are unchanged. Physical-device feel and frame-rate tuning remain outstanding.

### 0.10 shooter fundamentals

New Expedition and Popocalypse runs use exact contacts and bank shots, reachable-color ammunition, meaningful openings in anchored layouts and limited drought relief. Aim previews show the actual landing slot and matching cluster, the next bubble is tappable to swap, pressure is counted visibly, and collisions have distinct feedback. All modes now use the current shooter simulation; the tutorial retains its three scripted lessons. See [shooter gameplay](docs/SHOOTER_GAMEPLAY.md) for the seeded comparison and boundaries.

### 0.11 combat and audiovisual expansion

Thirteen special-bubble types, ten board formations, four objective classes, eight legendary powers, six innate hero talents and three actual stages for each expedition guardian. Chain reactions carry propagation depth and actual cell identities; dynamic formations move anchored cells, rotate rows and columns, grow and shift colors. Attachments use spring motion and local compression, connected drops fall together, and elemental destruction follows the real reaction events. Each world has additional animated scenery; heroes use revised differentiated full-body pose curves and guardian transitions. Layered synthesized audio and intensity-driven music are connected to live streaks, pressure, stages and overdrive. The HUD, reward choices, ammo cards and journal expose all new mechanics. All current modes share the precision engine; no separate legacy daily engine. The tutorial remains three scripted lessons. See [combat expansion](docs/COMBAT_EXPANSION.md).

### 0.12 studio expansion

Eight hero stories, two additional heroes, eight transformative build archetypes, real spread and delayed echo projectiles, alternative touch controls, independently animated vector character parts, matching camp artwork, five arena frames, 119 named power/relic icon compositions, sixteen original synthesized sound samples, eight original musical loops, an expanded tutorial, a dedicated tablet layout and cached rendering with a battery-saver mode. See [Studio expansion](docs/STUDIO_EXPANSION.md) for all 18 selected upgrades and implementation boundaries.

### 0.13 adventure expansion

Five interactive world mechanisms, five animated companions, eight chargeable active spells with two equip slots, an expedition route map, five illustrated enchanted detours and merchant characters, a 30-run journal and visible build/evolution paths. See [Adventure expansion](docs/ADVENTURE_EXPANSION.md).

### 0.14 Popocalypse

Rotating calamities, up to five-projectile meteor barrages, permanent run mutations and charged Cataclysm eruptions. Initial iOS store metadata is maintained in [docs/app-store/en-US.json](docs/app-store/en-US.json). [Support](SUPPORT.md) · [Privacy](PRIVACY.md).

### 0.16 — Shooter first

Eight authored board patterns, 48–66 bubbles per section, two sections per ordinary expedition level, deeper objectives and larger guardian stages. Automatic board transitions, checkpoint-only upgrades, a combined guardian reward choice and optional detours. Thirty guided introductory shots in the deterministic completion path, adjustable aiming sensitivity and animation speed, and the approved giant-bubble app icon. See [Shooter-first pass](docs/SHOOTER_FIRST.md).

### 0.17 arcade gameplay pass

See [arcade gameplay changes](docs/ARCADE_GAMEPLAY.md) for real incoming rows, miss-based pressure, guardian ward objectives, contact effects, persistent aim and simplified game UI.

### 0.18 — sustained arcade Expeditions

Four continuous bubble stages, one upgrade after each, and a two-phase guardian finale. See [core loop](docs/CORE_LOOP.md) and [gameplay validation](docs/GAMEPLAY_VALIDATION.md). Release-candidate [run 47705723160](https://github.com/killjoy00/Poplegends/actions/runs/47705723160) passed 108 tests, both browser suites, the balance benchmark, Android debug and unsigned iOS simulator builds. Not a signed store release or human playtest.

### 0.19 — Arcade quality

See [Arcade Quality Update](docs/ARCADE_QUALITY.md) for world-specific formations, staged pressure, guardian variation, coherent cascades and input/presentation refinements.

### 0.20 — Legendary Arcade

Forty authored world-stage templates, escalating drop rewards and cinematic cascading clusters, a prominent reactive guardian, chapter-by-chapter expedition, simplified camp, and a new cascade-first guided experience. See [Legendary Arcade](docs/LEGENDARY_ARCADE.md).

### 0.21 — Cinematic Guardians
Ten original articulated Canvas guardian designs, identity-specific adaptive musical themes, new encounter and core reveals, and a victory seal. Original painted portraits remain in the camp and codex. Game rules and saved progression are unchanged.

### 0.22 — Living Paintings and Orchestral Score
Painted guardian presentation with state-driven depth animation and material-specific magical effects. Eighteen independently arranged musical scenes use eleven original instrumental timbres; redesigned sound effects, music/SFX separation and musical ducking on major events. The previous geometric rigs are loading fallbacks. No changes to game rules.

### 0.22.1 — Shooter fundamentals

Direct thumb release, exact trajectory and seating, faster shot cadence, fixed-roof new Expedition feeds, and nonblocking physical feedback. See [shooter fundamentals](docs/SHOOTER_FUNDAMENTALS.md).

### 0.27 — Guardian arenas, Grove opening, and linear progression expansion

Authored guardian encounters with targeted ward breaks, distinct board responses, non-choice-cutting Ascension scaling (`+8` Moonstones/rank), and announced guardian anticipation across checkpoints. New players start in the **Grove** first Expedition on web, Android, and iOS; Worlds 2–5 run **5 uninterrupted shooting stages + Puzzle Guardian** with a curated 30-power pool, **1+1 instant Pair Synergies**, optional **Tempt Fate** difficulty choices inside drafts/merchants/guardian gates, and **Merchant Color Thinning**. Meta-progression expands linearly across **5-tier Hero, Launcher, and Companion training**, **Squad Aura I & II**, **5 Grand Forge Camp Stations** with **Draft Seals**, and **Pre-Run Difficulty Modifiers**, guarded by an automated **0% Random-Throw Win Rate** CI test. See [0.27 refinement](docs/REFINEMENT-027.md), [opening comparison](docs/OPENING_COMPARISON.md), [progression](docs/PROGRESSION.md), and [simplification](docs/SIMPLIFICATION.md).
