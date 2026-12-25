# Release status and current build notes

Pop Legends has moved past the 0.7/0.8 prototype notes that used to live here. Current technical guides:

- **Gameplay, Guardians and balance:** [GAME_DESIGN.md](GAME_DESIGN.md), [GUARDIANS.md](GUARDIANS.md), [BALANCE.md](BALANCE.md) and [PROGRESSION.md](PROGRESSION.md).
- **UI copy and choice screens:** [POP-LEGENDS-WRITING-GUIDELINES.md](POP-LEGENDS-WRITING-GUIDELINES.md) and [SIMPLIFICATION.md](SIMPLIFICATION.md).
- **Cloud saves and full game purchase:** [CLOUD_AND_FULL_GAME.md](CLOUD_AND_FULL_GAME.md).

## Current store line (1.1 iOS / 1.0 Android)

- **Five worlds, ten distinct Guardians, eight heroes, Daily Challenge and endless Popocalypse.**
- **Free to start, no ads:** Bloomwood, Frostpeak and the Daily Challenge stay free; Cinderforge, Storm Isles, Void Citadel, Popocalypse and hero stories in Worlds 3–5 unlock with a one-time purchase (`com.rsm.poplegends.fullgame`). Early players keep everything.
- **Serverless cloud saves:** iCloud key-value storage on iPhone/iPad and Google Play Games Saved Games on Android, merged client-side by `public/cloud-save.mjs`.
- **Automated native verification:** CI runs simulation and Playwright/WebKit checks, Android JVM unit tests (`FullGameTest`, `CloudSavesTest`), and iOS Simulator StoreKit 2 / KVS tests (`PopNativePluginTests`).
