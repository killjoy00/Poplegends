# 0.7 combat and progression release

## Design decisions
- Signature powers are locked per hero until a claimed mastery-level-2 quest. The three skill tracks are gated by mastery and cost moonstones. Character quests and cosmetics preserve hero identifiers and local saves.
- Five special ammo types have distinct trace or board effects. Three-part apex evolutions require prerequisites. Existing base abilities remain; expanded differentiation is concentrated in these new mechanics, not a complete rebalance of every legacy ability.
- Popocalypse has six rotating events, generous special ammunition, bounded overdrive, multipliers and multiple picks. Difficulty remains uncalibrated.
- Daily Event is separate from Daily Challenge, with deterministic date-based starting modifiers and distinct personal records.
- Board layouts add shaped lower rows, armor formations, portal teleportation and periodic color rotation. Guardians use three pressure phases, with extra attack effects in phase three.
- In-game actors use lightweight articulated limbs and the approved portrait artwork. Guardian art pulses and is visible in the arena; this is not fully articulated boss animation. The first guided run remains playable; a cinematic introduction is still to be finished. World ambience and music have new procedural layers, not recorded orchestral tracks.

## Cloud and monetization
Encrypted manual backup/export/import and an opt-in remote sync client are included. Start the included Node service with a persistent private SAVE_DIR and an HTTPS reverse proxy. The user retains a randomly generated recovery code; the service receives encrypted snapshots under a high-entropy derived locator. Remote replacement is explicit with revision checks. This minimal service is single-writer and requires deployment, operational limits, rate limiting, backups, privacy review, and real cross-device validation before public launch. Native file import/export needs device QA. No production cloud endpoint is configured.

Cosmetics use gameplay currency and quest rewards. Do not enable real-money purchases until store product IDs, native billing, receipt validation, restore purchases and store disclosures are implemented. Rewarded ads require real SDK, consent, server/provider reward verification and noncompetitive reward rules. No fake purchase or ad reward is granted in this build.
