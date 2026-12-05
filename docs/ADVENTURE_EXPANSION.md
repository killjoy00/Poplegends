# Pop Legends 0.13 — adventure expansion

The 0.13 milestone builds on the successful 0.12 native pipeline. It adds mechanics and content, not balance tuning or real-world playtesting.

## World mechanisms

Expedition, hero-story and Popocalypse boards from encounter two can contain a biome-specific magical object. Its active zone is part of the real ray trace and the aim guide. Each object is consumed once per board/stage; an object covered by the bubble formation is disabled. The five objects are:
- Bloomwood: kindling lantern converts nearby ordinary bubbles into bombs.
- Frostpeak: thawing bell strips nearby ice or armor, reflected in the predicted protection count.
- Cinderforge: furnace gate adds an explosive projectile effect.
- Storm Isles: wind vane redirects the trajectory; aiming previews the resulting bend.
- Void Citadel: prismatic lens adapts a shot's color to its contact.

The real shot result records activation and the renderer uses those events for a dedicated effect. Daily and introductory runs retain their existing rules.

## Companion sanctuary

Five originally drawn and animated companions can be equipped in camp. They act in the simulation: Wick kindles an exposed bubble, Flurry thaws protection after a bank match, Spriglet finds rainbow ammo when clusters fall, Cog fires a delayed secondary projectile, and Dot pulls an exposed bubble into large matches. Wick is initially available. Further companions are unlocked through rescued sprites and completed hero stories. Companions do not participate in daily or introductory runs.

## Active spellbook

The eight established build archetypes each unlock a corresponding active spell. Equipped spells charge through successful matches and can be activated in two separate slots. Four projectile types and other magical actions are available, including explosive, piercing, rainbow, homing and splitting shots, thawing and board lift. Casting does not spend stored ammo; ordinary ammunition and signatures remain available. The HUD and spellbook display actual charge and equip state.

## Adventures

The five-encounter expedition now has a live route map, recorded choices, and an illustrated crossroads. The original three route choices remain; an enchanted detour is added as the fourth option at crossroads. Each of the five worlds has a named merchant/keeper, a world-specific scene, and a choice between themed ammunition and a relic. The route journal records the selected option. Merchants have newly drawn portraits.

## Journal

The 30 most recent completed runs retain their result, hero, companion, final build, relics, route choices, spell casts and rescued sprites. The journal includes build archetype paths and the current-run inspection panel displays the actual prerequisites for potential evolutions.

New vector assets, canvas effects, interface components and adaptive layouts are integrated in the offline bundle. Companion artwork and merchant portraits use the existing stylized vector direction. New automated correctness and browser integration checks cover actual mechanics and controls; no balance adjustments or human playtesting are included.
