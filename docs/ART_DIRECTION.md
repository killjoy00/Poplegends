# Pop Legends painted art direction

Version 0.4 replaces the flat placeholder look with the approved original painted fantasy artwork. This is the playable interface and renderer, not a screenshot overlay.

- Six hero portraits, ten guardian portraits, five world environments, key artwork, party artwork, Popocalypse feature art and launcher detail (25 optimized WebP files).
- Camp and menus use a jewel-tone purple, cream and warm gold visual language, real profile data and existing actions. Worlds and guardians have separate interactive browsing views.
- Actual gameplay uses the world's artwork beneath a contrast veil, high-contrast colored/symbol-marked glass orbs, a brass launcher with its selected elemental tint, a gold danger line and spark effects. Keep exact gameplay grid, collision and aiming coordinates.
- All assets are bundled locally; no network dependency. The manifest is shared by the UI, renderer and asset tests. Original vector files remain for compatibility but are not used by the main illustrated screens.
- Artwork is static; animation rigs, final color/accessibility review and on-device QA are future steps. Guardian selection is informational and links to available world expeditions, not a new boss-fight mode.

## Version 0.5 — motion, materials and interface polish

The 25 approved painted illustrations remain the art foundation. The live gameplay renderer adds cached two-times-density arena composites, subdued atmospheric particles specific to each biome, architectural framing, glass highlights and protective bubble facets, unique launcher silhouettes with recoil and light, shot trails, impact rings, cascade callouts, animated descent, hero portrait medallions, and guardian phase/attack feedback. The real camp, world cards, hero cards, guardian gallery, upgrade choices, relics, shops, forge and journal use a shared hand-authored family of shaded jewel icons. All counters and actions remain linked to the simulation or player profile. Decorative animations are capped and respect system and in-game reduced motion. Artwork remains raster illustration plus code-rendered effects, not full character rigs. Visual quality and performance require physical-device review.

## Version 0.6 — expressive hero refresh

Replace all six shared hero portraits and the camp party illustration with crops from the approved revised character sheet. Faces use restrained, varied smiles, a wink and thoughtful expressions rather than uniform open-mouth shouting. Preserve the hero identifiers and associated game rules, costs and saves. Crop the artwork before the concept sheet's descriptive panels; in-game labels and ability descriptions remain authoritative game data. The portraits are 256×256 WebP; the party image is 1200×540 WebP. Use a 20:9 banner to retain the full lineup. The camp's muted background uses Bloomwood rather than the earlier character key art. The original key art and other feature art remain archived in the existing asset bundle; the six live portrait paths are replaced in place. Verify exact asset bytes, browser decoding and responsive layout. No third-party IP is referenced.

## Version 0.8 — full-body painted motion

Use isolated sprites extracted from the approved expressive hero sheet. The renderer bends the painted silhouette across contiguous horizontal strips with character-specific timing, retaining costumes, heads, and accessories rather than substituting generic limbs. A presentation-only event director drives aiming, firing, casts, reactions, end-of-run staging, and ten distinct guardian effect families. Keep the active bubble grid readable and the lower action stage clear. These are animated 2D cutouts, not manually drawn pose sheets or independent limb rigs.
