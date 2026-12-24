# Expedition progression

New standard expeditions snapshot the current hero path, mastery tier, preferred blueprint, awakened relics and selected world rank. Old runs, Daily, stories and Popocalypse retain their existing rules. There are four normal stages and a guardian stage.

See the [menu and reward inventory](SIMPLIFICATION.md) for individual effects and consolidation decisions.

## Between stages

- The build guide lists ten disciplines and all 21 recipes. Related ranks activate cumulative bonuses at 2, 3 and 5. Completing an evolution recipe grants its effect immediately, including chained evolutions. Later drafts and shops offer legendaries.
- Choose a route before the next board. Visiting the merchant closes the shop at the next fork. Taking the easy trail closes that trail at the next fork. Other routes include the gold trail, a faster relic board, world encounters and armored elites, a double-gold vault, a free workshop lesson and a sanctuary that restores momentum. Gold buys ranks, ammunition, legendary powers, relics, one recipe lesson per merchant and checkpoint rerolls. Common, rare and legendary relics sell for 6, 10 and 15 gold respectively. Guardian relics stay bound. Unspent gold expires after the run.
- Before a guardian, choose free unaided play for 250 victory points, piercing ammunition, a delayed attack or a full unlocked signature. Each duel permits one choice.
- The journal retains the selected path, ascension, purchases and automatic evolutions. Replaying a setup uses current permanent progression.

## Between runs

- Each distinct world victory recruits a hero until the roster is full. Moonstones pay for training, launchers, Forge upgrades, crafting and costumes. Specialization switches cost nothing.
- Heroes → Mastery & rewards offers two paths per hero. Mastery 2, 4 and 6 each unlock a different technique. See the path card for its triggers and rewards.
- Forge → Guardian Blueprints lets you prefer a crafted recipe for checkpoint two. Complete that guardian’s challenge and win the expedition to unlock awakening. Awakening automatically adds a guardian-specific opening loadout when carrying the corresponding relic. An ascended victory also earns a crest in Worlds.
- Worlds → Ascension opens after a recorded win in that world. Ten cumulative ranks affect armor, feed timing, attacks, drafts, routes, chains, shops, miss limits and guardians. Ranks 9 and 10 require both world guardians during the fifth stage. The whole expedition must succeed to earn permanent guardian records. Standard play remains selectable.

## Specializations and build planning

- Each path favors a discipline in drafts and shops. Elite crossings show a bonus rank from that discipline before commitment. Earn a permanent star on the path by winning on Ascension with three related ranks and making three qualifying shots across at least two stages. Starting ranks and passive rewards never count as qualifying shots.
- Open the build guide from Powers or a checkpoint. Tracking a recipe prioritizes missing ingredients in subsequent offers and lessons. Apex recipes expand through their prerequisite evolutions. Tracking never rerolls the visible draft. A removed or banished ingredient blocks tracking until the next run.
- Each fork has up to three choices. Stages 3 and 5 offer the vault in place of a special route. Detours favor new options, a tracked recipe can attract a workshop, and Treasure and Momentum builds favor the vault and sanctuary. The workshop and sanctuary advance the first feed by one shot.
- One service per merchant visit can double a power’s ranks up to its cap for 16 gold per rank gained or trade all ranks for a new power for 15. Preview up to two replacements before committing. Canceling preserves the offers and the wallet. The traded ability stays out of the pool. Completed evolutions remain. Relic stock has common, rare and legendary slots priced at 22, 35 and 60 before discounts across all Ascension ranks.
- Each guardian offers a unique tactic with opening ammunition and a duel effect for 16 gold, reduced to 8 with its crest. Check challenge progress in the build guide during the duel. Each awakened relic carries a passive effect while held as well as its original gate loadout. Previously unlocked awakenings remain available.
- New expeditions snapshot their mastery rules and path pairing. Runs already in progress retain their previous rule set and original awakening criteria.


## How the systems interact

- Heroes shows the qualifying shot, evolution and guardian relic for each specialization. With the evolution and relic together each qualifying shot grants the indicated ammunition. Awakening adds a miss refund or an attack delay during duels. For example, Ricochet Pip pairs Starfall with Gale Fin.
- Five ranks in any discipline activate its capstone. The build guide lists effects, pending bonuses and nearby milestones. The merchant highlights an affordable purchase toward an evolution, milestone or path combination. The results and journal retain qualifying shot counts and effect highlights.
- The five legendary relics have exclusive effects and are sold by merchants. The altar grants common relics. A cache offers one rare choice alongside common choices. Elite victories and reforging favor rare relics. Reforging excludes guardian relics. If a tier is exhausted eligible common or rare stock fills gaps. Preferred crafted blueprints remain available at checkpoint two.
- A vault grants half its base finish gold rounded down as a preparation discount. An elite victory delays each guardian's opening attack. Sanctuary protects the first miss in each duel. Mystery awards a reroll.
- The trail saves 3 gold per stock item at the next merchant. The workshop carries a free lesson and the cache adds a rare slot. Unused trail, workshop and cache benefits reduce preparation costs by 3, 5 and 4 gold respectively. The same benefit does not stack with itself before use.

## Training and team bonuses

Heroes → Mastery & rewards offers two permanent improvements at mastery 2 and 4 for 45 and 90 moonstones. Reaching mastery 4 also grants a free Squad Aura bonus to all heroes once per expedition, including the hero who earned it. Heroes → Equipment offers two improvements for the equipped launcher for 40 and 80 moonstones, including Sprig. The Build guide lists the current expedition’s training and Squad Aura bonuses, including which effects have triggered. Daily, stories and Popocalypse skip these bonuses.

Nine Forge tracks add expedition effects at maximum rank. For example, Market Sense adds rare stock in every merchant shop, while Guardian Ward buys time after a phase change. Salvage has been removed. Standard expeditions award 11 moonstones per completed stage plus up to 30 from score, 15 for victory and 8 per victorious Ascension rank. Contracts require victory. Ricochet Artist counts only bank matches dropping at least three bubbles each. Inventor rewards two evolutions and Trailblazer rewards three distinct route selections after the opening board.

| Permanent investment | Moonstones |
| --- | ---: |
| 38 Forge ranks across 10 tracks | 3,513 |
| Nine Forge capabilities | 780 |
| Four additional launchers | 200 |
| Sixteen hero improvements | 1,080 |
| Ten launcher improvements | 600 |
| Total before optional crafting | 6,173 |
| All ten blueprint shortcuts | 450 |
| Total including shortcuts | 6,623 |

The prior budget including shortcuts was 5,928. The increase of 695 pays for additional training after shifting 985 out of Forge ranks. Ascension can recover the full crafting cost. Cosmetics stay outside the gameplay total.

## Account study

Run `node scripts/account-study.mjs novice` and `node scripts/account-study.mjs greedy`. Each row follows one seeded account through real standard boards, including losses, from a 20-moonstone intro allowance. Policies rotate unlocked heroes and launchers, advance through the worlds and revisit them in order. They prefer the trail, visit merchants, use bombs and signatures and attempt guardian delays. The economy policy equips Ricochet Artist after buying contracts. The collector also buys two ordinary costumes per hero and available guardian blueprints. The stopping condition is all gameplay purchases except optional blueprint shortcuts.

| Spending priority | Novice runs | Greedy runs |
| --- | ---: | ---: |
| Hero training | Over 150 | Over 150 |
| Forge ranks | 135 | 148 |
| Income and contracts | Over 150 | 142 |
| Costumes and crafting | Over 150 | Over 150 |
| Cheapest available | 148 | 148 |

Measured December 22, 2026 on the rules Camp starts. Each account stopped after 150 runs. The greedy accounts won 735 of 738 runs and the novice accounts won 699 of 733. Both aim perfectly, so these results describe the economy and not how hard the game feels.

## Difficulty by skill and account age

Run `node scripts/difficulty-curve.mjs 12 30`. Each simulated account plays the Grove opening and 30 Adventures, buys the cheapest upgrade it can afford, then replays all five worlds at five Ascension ranks. Measured December 23, 2026 on the new Guardian fights, with 8 accounts per player:

Runs won:

| Player | Aim error | Runs 1–5 | Runs 6–10 | Runs 11–20 | Runs 21–30 |
| --- | --- | ---: | ---: | ---: | ---: |
| Expert, plans drops | None | 40/40 | 40/40 | 80/80 | 80/80 |
| Careful, takes the largest match | Up to 4° | 39/40 | 40/40 | 80/80 | 80/80 |
| Casual, takes the largest match | Up to 10° | 29/40 | 32/40 | 65/80 | 74/80 |
| Careless, 30% random shots | Up to 4° | 23/40 | 27/40 | 57/80 | 72/80 |

Runs that reached the Guardian:

| Player | Runs 1–5 | Runs 6–10 | Runs 11–20 | Runs 21–30 |
| --- | ---: | ---: | ---: | ---: |
| Expert | 40/40 | 40/40 | 80/80 | 80/80 |
| Careful | 40/40 | 40/40 | 80/80 | 80/80 |
| Casual | 38/40 | 38/40 | 79/80 | 80/80 |
| Careless | 38/40 | 40/40 | 80/80 | 80/80 |

Runs won after 30 Adventures, by Ascension rank:

| Player | Standard | Ascension 3 | Ascension 6 | Ascension 9 | Ascension 10 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Expert | 40/40 | 39/40 | 36/40 | 18/40 | 15/40 |
| Careful | 40/40 | 38/40 | 35/40 | 12/40 | 5/40 |
| Casual | 37/40 | 37/40 | 20/40 | 2/40 | 0/40 |
| Careless | 35/40 | 28/40 | 16/40 | 1/40 | 0/40 |

In a Guardian fight, each player goes for the Guardian's move on some of the shots that can do it: expert always, careful 90%, casual 65% and careless 50%.

All four players won all 8 Grove openings. These players are simulated. Their aim errors are assumptions, not measurements of people.
