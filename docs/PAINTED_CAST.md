# Painted cast completion (development lane)
 
This branch continues PR #5 without changing the 0.22 release candidate, gameplay engine, progression, saves, music or release pipeline.

## Implemented
- Approved painted hero sprites are now reused in progression, introduction, campaign, victory/defeat and journal scenes; missing or failed images fall back to the existing full-body vector rig.
- Guardian rendering now accepts optional transparent segmented atlases. The atlas renderer validates a single-rooted acyclic skeleton, source rectangles, pivots, transforms, draw order and independent motion channels. It responds to existing combat animation state and respects reduced motion. Missing or invalid art retains the original painted guardian renderer.
- Native bundle validation includes the new module and every registered atlas.
- Automated fixture tests exercise nested pivot transforms, attack response, draw order, canvas save/restore, missing or mismatched images, invalid skeletons and hero fallback.

## Art production still required
No new art files are included in this branch. The empty guardian atlas registry intentionally preserves the 0.22 appearance. Do not label the work as completed painted character art until actual assets are registered and visually reviewed.

### Heroes
Create transparent, full-body painted Tansy (raccoon, teal explorer outfit, gold trim, signature prop) and Rook (beetle, slate-blue armor, gold trim, signature prop) preserving the existing silhouettes, personality and costume identifiers from hero-rigs.mjs. Use the six existing approved painted sprites as the style reference. Export tightly cropped transparent WebP, approximately 320 px tall, with visible feet and prop; register each in actor-manifest.mjs with real width, height and SHA-256. Use the same asset for battle and all hero scenes. Do not recolor another hero or crop a group portrait to stand in for either.

### Guardians
Create ten unique transparent painted layer sheets: Thorn Warden, Slime King, Snow Guardian, Frost Dragon, Forge guardian, Golem, Manta, Roc, Mirror guardian, Void Sorcerer (use exact IDs thorn, slime, snow, dragon, forge, golem, manta, roc, mirror, sorcerer). Match their existing painted identities. Separate body, head and appropriate appendages (arms, wings, tail, weapon, or equivalent), including overlapped paint at the joints so rotation never exposes holes. Avoid square portrait backgrounds and rectangular seams.

Register each atlas in public/art/painted-rigs.mjs. Each rig has `url`, integer pixel `width` and `height`, and `parts` with:
- `id`, `parent` (null for one root), `rect:[sx,sy,w,h]` in atlas pixels;
- `px,py` pivot within the cropped image, `scale` from atlas pixels to model units;
- `x,y` joint translation relative to parent, in the centered 240-unit model space;
- `z` independent drawing order and `motion` array of [pose channel, signed multiplier] pairs. Channels: head, arm, wing, tail, breath, strike, hit.

Each atlas needs independent animated parts and art review of idle, attack, hit, exposed core and defeat states. The initial renderer uses the real guardian pose, but the art-specific effects and layering need visual verification with actual atlas assets. Verify that the boss fits below the bubble board and doesn't obscure the trajectory or launcher.

## Completion gates
- New, real art assets for both missing heroes and all ten guardians, no fallback in successful normal loading.
- Gallery contact sheet and actual mobile/desktop screenshot evidence of all heroes and guardians; inspect motion in every combat phase including reduced motion.
- Full Node, browser, Android and iOS checks on the exact head, then merge only after the PR #5 base is green and integrated.
- No TestFlight upload as part of this development lane without a release decision.
