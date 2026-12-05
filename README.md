# Pop Legends

An original portrait-first bubble-shooter roguelite for iOS and Android. See [the game design](docs/GAME_DESIGN.md).

## Playable 0.3 prototype

- Three-encounter guided tutorial with real shots, drafts, falling clusters and bank-shot guidance.
- Five worlds, ten board-based guardians (at encounters three and five), six heroes, 60 base abilities and 15 evolutions/fusions.
- Thirty run relics, branching expedition routes, elite crossings, caches, shops and temporary gold.
- Five unlockable launchers, nine permanent upgrade tracks, hero mastery, a discovery journal and eight milestones.
- Endless Popocalypse cycles worlds and guardians, with escalating pressure and relic drafts.
- UTC-seeded Daily Challenge has standardized starting equipment, hero, world and progression; personal records only.
- Original vector hero/guardian illustrations and five illustrated environments, cascade animation, aiming preview, synthesized musical soundtrack, sound cues, native haptics and reduced-motion settings.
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

This is a substantial playable prototype, not final production art or a balanced release. The 60 powers share a tested effect vocabulary and need tuning for meaningful diversity; the 10 guardians are board-based encounters with two phases, not full animated character battles. Launcher equipment is limited to five passive launchers. The daily challenge stores local results; online leaderboards, remote attestation, cross-device saves, store signing, privacy review, accessibility evaluation, physical-device audio/haptics testing and production distribution are outstanding. Original visual/audio assets are procedural/vector and need device playtesting. The public docs describe only original game content.
