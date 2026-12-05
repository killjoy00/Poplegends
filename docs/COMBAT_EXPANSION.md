# Pop Legends 0.11 — combat and presentation expansion

This build implements the selected fifteen development upgrades. It uses one current simulation across modes, rather than retaining separate legacy shooting rules. The guided opening retains its small scripted boards. No balance or human playtesting was performed.

## Core combat

- **1, advanced bubble physics:** continuous ray contacts, exact hex placement, spring attachment, local compression and shared-motion falling clusters. Visual movement converges to the authoritative engine coordinates.
- **2, special bubbles:** 13 types: armor, ice, bomb, charge, coin, prism, magnet, stone, chain, shift, captive, treasure, seal. Rainbow prism bubbles match any color, magnets pull nearby matching bubbles into a reaction, stone chips on direct contact or breaks near a match, chains have two protective layers, shifting bubbles change color during formation movement, and goal markers remain visible until cleared.
- **5, chain reactions:** actual unique struck cells carry propagation depth; bomb, lightning, magnetic, rainbow and stone events have separate timed effects. Connected falling components move together.
- **6, board designs:** ten formations, including arches, fortresses, honeycomb, spirals, pendants, tunnels and twin towers.
- **7, dynamic boards:** rotating occupied rows, paired-column shifts, changing colors, growing formations and safe sideways movement of ceiling anchors. A countdown telegraphs changes.
- **8, objectives:** full clear, rescue sprites, recover treasure, and break guardian seals. Target-based goals finish when all targets are removed; treasure adds gold and rescues add points. They do not require every ordinary bubble to be removed.

## Powers and guardians

- **11, legendary powers:** Phoenix Heart, Prismatic Crown, Thunder Kingdom, Hourglass of Eternity, Falling Star, Mirror of Infinity, Spirit Parliament, Supernova. Each has a unique simulation trigger. Available via rare drafts or guardian rewards, with gold-framed cards.
- **17, hero playstyles:** Ember ignites rings, Lumi restores pressure, Volt chains bank matches, Pip can match pairs on banks, Moss generates homing ammunition by dropping clusters, and Nyx strikes exposed lower bubbles on large matches. These talents are separate from earned signature abilities.
- **21, guardian battles:** every normal guardian has three actual stages: original formation and guardian attack, a protected seal formation with world-specific defenses, and a final surge formation. Victory and guardian credit are granted only after the final stage. The tutorial guardian is intentionally a single lesson.

## Presentation

- **24, animated environments:** extra layered foliage/water, frost crystals, forge gears and embers, moving clouds/windmills, and arcane rings.
- **25, character animation:** distinct full-body pose curves for each hero and stage-transition motion for guardians. Existing illustrated sprites are animated programmatically, not newly authored frame-by-frame or skeletal art.
- **26, destruction:** glass/splash particles, hard shards, flame rings, lightning arcs, magnetic pulses, rainbow rings and linked falling bubbles.
- **28, sound:** original layered synthesized effects, filtered noise, elemental sounds, reward and stage chimes; bounded audio and haptics.
- **29, dynamic music:** world themes with additional rhythmic and melodic layers driven by real combo, overdrive, pressure and guardian stage values.
- **30, interface:** objective strip and counters, stage pips, formation warning, combo badge, goal rings, hero talent descriptions, decorated ammo and legendary cards, guardian stage descriptions, and the bubble bestiary.

## Technical verification

Regression tests exercise exact geometry, new types, distinct talents, objectives, guardian stages, unique reaction removal, formation identity, animation timing and current-mode determinism. The existing CI also verifies offline bundling and mobile browser functionality before compiling native builds. These are correctness checks, not balance tuning or human playtesting.

Visual effects use the existing painted assets and new procedural artwork/motion; audio is synthesized rather than professionally recorded. These are implemented development systems, not a claim of final production art or audio.
