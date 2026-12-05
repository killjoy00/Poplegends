# Pop Legends

An original, portrait-first bubble-shooter roguelite for iOS and Android. See [the game design](docs/GAME_DESIGN.md).

## First playable prototype

- A deterministic hex-grid board with wall bounces, match-three clears, disconnected drops, next-bubble preview, swaps, score and descending pressure.
- Five-board Expeditions and endless Popocalypse with randomized three-choice ability drafts.
- Three starter heroes, six rankable abilities, local moonstones and permanent match mastery.
- Local save/resume, personal Popocalypse record, patterned bubbles, and simple original synthesized sound effects.

## Run locally

Node 22+; no dependencies are required for the local browser prototype or simulation tests.

```sh
npm test
npm start
```

Open http://localhost:3000. Drag or tap on the board, then release to shoot. Swap bubbles with the control below the board. Complete a board to select an upgrade.

## Native test builds

The offline web assets are bundled locally using Capacitor 8.6.3. Provisional application ID: com.rsm.poplegends. Node 22, Java 21 and Android SDK 36 for Android; Xcode on macOS for iOS.

```sh
npm install
npm run native:android
npm run native:ios
```

These scripts create fresh native project folders; for existing generated projects run npm run build:mobile and npx cap sync PLATFORM instead. Android and iOS native folders and dist are generated, not committed. The Native test builds workflow runs engine tests and builds a debug APK and unsigned iOS simulator app. Release signing, store metadata, package-ID availability, and physical-device testing remain outstanding. No store publication or purchases are configured.

## Prototype boundaries

This is a gameplay foundation, not the full design. Boss-specific mechanics, special bubble types, branching encounters, hero art/animation, fusions, equipment, daily challenges, verified leaderboards, mature difficulty balancing, accessibility testing and production distribution are outstanding. Current endless mode escalates through board size and descent pressure; it has no dedicated boss encounters yet. Current visuals and sound are provisional. Progress is device-local, not cross-device or tamper-resistant.
