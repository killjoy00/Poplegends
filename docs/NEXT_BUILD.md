# 0.7 combat and progression release

## Design decisions
- Signature powers are locked per hero until a claimed mastery-level-2 quest. The three skill tracks are gated by mastery and cost moonstones. Character quests and cosmetics preserve hero identifiers and local saves.
- Five special ammo types have distinct trace or board effects. Three-part apex evolutions require prerequisites. Existing base abilities remain; expanded differentiation is concentrated in these new mechanics, not a complete rebalance of every legacy ability.
- Popocalypse has six rotating events, generous special ammunition, bounded overdrive, multipliers and multiple picks. Difficulty remains uncalibrated.
- Daily Event is separate from Daily Challenge, with deterministic date-based starting modifiers and distinct personal records.
- Board layouts add shaped lower rows, armor formations, portal teleportation and periodic color rotation. Guardians use three pressure phases, with extra attack effects in phase three.
- In-game actors use lightweight articulated limbs and the approved portrait artwork. Guardian art pulses and is visible in the arena; this is not fully articulated boss animation. The first guided run now opens with a skippable three-scene illustrated story, followed by the original guided play. Full animated cinematics are future work. World ambience and music have new procedural layers, not recorded orchestral tracks.

## Cloud and monetization
Encrypted manual backup/export/import and an opt-in remote sync client are included. Start the included Node service with a persistent private SAVE_DIR and an HTTPS reverse proxy. The user retains a randomly generated recovery code; the service receives encrypted snapshots under a high-entropy derived locator. Remote replacement is explicit with revision checks. This minimal service is single-writer and requires deployment, operational limits, rate limiting, backups, privacy review, and real cross-device validation before public launch. Native file import/export needs device QA. No production cloud endpoint is configured.

Cosmetics use moonstones, story completion and feats. Configured native builds can also offer Royal Cloaks via RevenueCat. Install the optional SDK with `npm install --no-save --package-lock=false @revenuecat/purchases-capacitor@15.1.0`, configure public keys and product IDs in `scripts/commerce-config.mjs` and use `POP_NATIVE_COMMERCE=1` when bundling. Verify entitlements, store disclosures, purchases and restoration on physical devices before release. The default build has no storefront or rewarded advertising.

## Follow-up 0.8

Animation-only scope: no changes to simulation, hero unlocks, difficulty, rewards or balance. Replaced the generic puppet with six painted sprites and added event-driven hero and guardian motion, cinematic introduction staging, and actual cascade/overdrive effects. Cloud and commerce status unchanged.
