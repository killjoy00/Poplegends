# Cloud saves and the full game

Neither feature uses a server of ours. Browser builds have neither, so nothing is locked or uploaded there.

## Cloud saves

| | iPhone and iPad | Android |
| --- | --- | --- |
| Service | iCloud key-value store | Google Play Games saved games |
| Sign-in | The device's Apple Account | Google Play Games, usually automatic |
| Limit used | 900 KB of Apple's 1 MB | 900 KB of Google's 3 MB |

Progress doesn't move between Apple and Android.

`public/cloud-save.mjs` combines saves. The rules, tested in `test/cloud-save.test.mjs`:

- Each device records only what it added or spent, such as Moonstones, runs and hero XP. The totals are summed, so play on two devices adds up and syncing again changes nothing.
- Unlocks are combined. For levels, best scores and records, the higher one counts.
- If two offline devices spend the same Moonstones, both purchases stay and the balance stops at 0.
- A played device keeps its own hero, equipment and settings. A new device copies them.
- The newest copy of the same run continues. A different run in progress is never replaced, and a finished run can't be finished again.
- Nothing changes during a run. New progress is added back at Camp.
- A damaged save, or one from a newer version, is left alone.
- Two Google Play Games accounts never mix.

Raise `RUN_FORMAT` when the previous release can't play a run saved by the new one.

One limit: Apple's key-value store does not expose an account ID, so if a device changes Apple Accounts, progress on that device joins the new account's save rather than being separated per account like Google Play Games. External quota-violation notifications are surfaced as a save error.

## The full game

Bloomwood, Frostpeak and the Daily Challenge are free. Cinderforge, Storm Isles, Void Citadel, Popocalypse and hero stories in those worlds need the full game. Players still open each world by winning the one before it.

Players who already had the game keep everything:

- A save made before this feature existed is marked `earlyPlayer`, and the mark travels with cloud saves.
- On iPhone and iPad, Apple also reports the first build a player downloaded. `lastFreeBuild` in `scripts/native-services.mjs` is the last build that counts as early. Raise it if another free build reaches the App Store first.
- Google has no such record. On Android, someone who deletes the game before updating and has no cloud save has to buy it.

The store decides who owns the purchase. The game keeps the last answer so it works offline.

## Before release

1. Apple Developer: turn on iCloud with key-value storage for `com.rsm.poplegends`.
2. App Store Connect: create the non-consumable `com.rsm.poplegends.fullgame`, then submit it with the build.
3. Play Console: create a Play Games Services project, link the app's signing key, turn on Saved Games and publish it. The project ID, 241806753806, is in `native/android/src/main/res/values/services.xml`.
4. Play Console: upload a build that uses Google Play billing, then create and activate the one-time product `com.rsm.poplegends.fullgame`. Google refuses to create it before that.
5. Update the store descriptions, review notes, privacy answers and Data safety form to match the build.

Native code is in `native/`. The build adds the iCloud entitlement in `scripts/lock-ios.mjs`.
