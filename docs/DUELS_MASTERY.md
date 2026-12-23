# 0.26: Guardian duels and hero mastery

Owner-approved priorities 2, 4 and 5. The five-stage bubble-shooter loop, the existing hero unlocks, four upgrade choices, existing save structure and daily seeds stay intact. Newly started nonstandard runs opt into hero feats; newly started legendary expeditions additionally opt into guardian duels. Existing saved runs and Daily/intro keep their exact existing mechanics.

## Guardian counterplay

Ordinary Adventures now use the fights in the [Guardian guide](GUARDIANS.md). These counters remain for older saves and other modes.

Every attack now announces an intent and a distinct skill-based way to stop it on the attack shot. Highlighted targets are selected deterministically from live, unprotected ordinary bubbles. An interrupted attack does not apply the attack's effects or advance its attack count, and resets the existing phase-specific period. Other shot pressure still applies. Ward/core structure is unchanged. The original guardian effects and pressure push remain on attacks that resolve.

| Guardian | Shield counter | Exposed core counter |
| --- | --- | --- |
| Thorn | Drop 3 | Drop 5 |
| Slime | Crack 1 shell | Crack 2 shells |
| Snow | Clear with special ammo | Clear with special ammo |
| Dragon | Match 4 | Match 5 |
| Forge | Direct match 3 | Direct match 4 |
| Golem | Break a ward | Break a ward |
| Manta | Bank a successful shot | Double bank a successful shot |
| Roc | Reach 2-match streak | Reach 3-match streak |
| Mirror | Exact 3 match | Exact 3 match |
| Sorcerer | Remove 2 colors | Remove 3 colors |

The attack names change on core exposure. Thorn/mirror regrowth and frost dragon ice growth use the marked surviving cells rather than a random different anchor. Counter result and hero feat indicators are driven by real shot outcomes.

## Hero mastery

Phoenix Rhythm (Ember), Winter Rescue (Lumi), Arc Conduit (Volt), Perfect Trickshot (Pip), Wildwood Rescue (Moss), Gravity Master (Nyx), Catalyst Reaction (Tansy), Precision Salvo (Rook) reward different genuine shot outcomes. Each earns one bonus signature charge if unlocked (not on the signature shot itself), with lifetime counters recorded exactly once at settlement. Two new feat quests at 10 and 50 completions grant existing in-game moonstones; the second grants a hero-specific earned title. Original quests, skill purchases, signatures and costume unlocks stay intact.

## Art and animation

All eight heroes now have named pose and effect profiles (including separate Tansy alchemy and Rook engineering motifs), individual anticipation/recovery movement, and mastery-specific particles. All ten segmented guardians have separately tuned joint motion and an interrupted-attack stagger. The actual existing painted character assets are retained; these are bespoke procedural animation clips, not newly painted multi-angle frames. Reduced motion continues to bypass movement.

## Release and verification

Automated tests cover the new rules, live shot interruption, save isolation, idempotent mastery accounting and motion. Browser and native builds required before merge. No balancing pass, human playtesting, or signed upload is implied by simulator/debug builds. The 0.25 Adventure Camp and 0.25.1 compact-shooter releases are independent. This integration preserves the finite flow director, fast launcher cadence, camp tabs and existing save opt-ins. New work remains draft until all current regression, device-size and native CI checks pass.

## Formation and cascade pass
Twenty named silhouettes (five realms × four stages) with different frontiers and internal pockets, deterministic mirroring and small seed variations. Only newly started flow expeditions opt into formationRules=2; v1 saved runs retain their generator for all future stages. The same color-group cap, finite reserve, ammunition and physical collision rules apply. Both flow versions run the existing paired policy acceptance. Cascade presentation adds a short ring/glint at pops, slightly separated cluster fall timings and a colored fracture burst; no new input lock or timing changes. CI and physical device review are required before claiming improvement.

## Final integration
The 0.26 release includes the previously green #15 compact-screen layout. The integrated phone test retains the new formation and duel flags and checks both powered and unpowered layouts. The formation-v2 benchmark now runs all 40 full journeys with duel rules and signature eligibility enabled and records actual counters and feats. The old flow benchmark remains unchanged in its gameplay settings. TestFlight only after exact integrated source CI and archive readback.

## 0.27 objective rules (draft)

Rules 4 applies only to new ordinary expeditions. Every guardian retains the existing shield/core ward budget and pressure, but has a distinct board objective: roots, layered shell groups, timed thaw, frost lanes, cooling vents, rotating gears, directional wind shields, charge pylons, shifting images, or color barriers. Old rules 1–3 and standardized modes are preserved. The counter warning is separate from board progress. A qualifying projectile must actually match and remove a specialist's marked target; an unrelated companion bank or a dropped target does not satisfy a trajectory-specific counter. All ten attack plans announce their board targets before the shot and do not select replacement cells afterward. Generic cascade strikes do not inherit an unrelated bank/color privilege; explicit piercing ammo retains its column effect. Ordinary cracking and detaching supported groups remain valid ways to clear wards. Immediate thaw powers update objective state without advancing shot-based rotations or heat. This is mechanical acceptance, not a claim about human difficulty or a released build.

The final rule-4 warning pass prioritizes real attack targets where a matching path exists, preserves specialist routes, and falls back to a legal placement only when the current/next ammunition cannot produce a match. Arming ammo and activating a signature refresh the warning using that actual loadout. The functional action-surface test enumerates the existing warning-search angles on one generated shield and core per guardian; it checks executable interruption and records separate counter-only, ward-only and combined paths, not player win rates.
