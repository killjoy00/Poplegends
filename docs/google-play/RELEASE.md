# Google Play — first Android release

The first internal-testing candidate is Pop Legends 0.27.0, package `com.rsm.poplegends`, provisional version code 1. The reviewed game tree is unchanged by this documentation. The signed bundle and listing preview are built in the shared publisher: [EZTrivia PR #237](https://github.com/killjoy00/EZTrivia/pull/237). The workflow verifies game source, package identity, target SDK, disabled commerce and compiled assets, then signs on main only.

## First internal draft upload

1. Open Pop Legends in [Play Console](https://play.google.com/console/).
2. The shared publisher first signs and archives the AAB, then checks app access and empty Play binary/track history and attempts an API upload to the internal draft track. The same route succeeded for Star/Run code 1 and Ministry's first beta. If Play actually refuses initial API access, use the signed artifact in Testing > Internal testing > Create release as the fallback; verify package/version and signing acceptance.
3. After the draft is verified, configure testers and complete any required console declarations before starting testing. Verify the tester opt-in and exact installable version. A physical Android install may supplement QA but does not gate release.
4. Grant the existing portfolio service account app-specific permissions to manage testing releases. Do not post credentials in issues. The [Publishing API](https://developers.google.com/android-publisher/edits) may require initial console setup, but the portfolio's successful automated first-release precedent justifies testing access rather than assuming a manual upload is required.
5. Record the exact track, version code and lifecycle state. Before public production, complete applicable Google Play requirements and release validation, and obtain explicit authorization. Track unperformed physical-device QA as unverified, not as a release blocker.

## Listing review

Use the generated listing JSON, 512x512 icon and 1024x500 feature graphic as candidates. Check art crop, description, category, actual Android screenshots and the support/privacy URLs before publishing. The listing is free, Puzzle, no ads or purchases in this build. Configure target audience based on intended audience and actual content, not just art style; complete IARC honestly, including fantasy combat. No account required for ordinary gameplay. Legal declarations must reflect the final signed app.

## Data Safety review (not a submitted declaration)

- The ordinary offline game stores progress, preferences, achievements, history and scores locally. No account or enabled ad, analytics, tracking, billing or developer cloud endpoint in the pinned candidate.
- Optional encrypted backup export/import and user-configured save transfer exist. Review Google Play's user-directed transfer and end-to-end encryption exceptions before selecting collected/shared answers; do not claim no collection solely because the game is offline-first.
- A user-configured server receives the encrypted backup, recovery-code-derived identifier, revision and ordinary network connection metadata. No default developer server. Recovery code and endpoint settings are stored on the device.
- The compiled release check rejects unexpected permissions or native libraries. Independently verify any SDK or dependency changes before declaring Data Safety.
- Review the public [privacy policy](../../PRIVACY.md), including retention, deletion and support contact, before submitting.
- Complete the Console's app access, ads, target audience, content rating, Data Safety, and any applicable declarations. Confirm existing developer-account verification and production testing eligibility.

No data safety form, content rating, store review or production rollout is implied by a signed bundle or a workflow success.
