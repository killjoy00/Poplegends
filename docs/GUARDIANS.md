# Guardian guide

How the ten Guardians work, and two designs for later. The rules and player text are in `public/guardian-moves.mjs`. Difficulty and pacing follow the [balance guide](BALANCE.md).

**The test for every Guardian: does it make you shoot differently from the other nine?** If always taking the biggest match works, it fails.

| World | Guardian | Your move | The question it asks | Shots, good player |
| --- | --- | --- | --- | ---: |
| 1 | Thorn Warden | Cut | What is holding this up? | 19 |
| 1 | Tide Kraken | Plug | Where is a bubble worth more than a match? | 22 |
| 2 | Snow Sentinel | Thaw, then pop | Can I finish what I open? | 26 |
| 2 | Frost Dragon | Switch sides | Which side is open? | 27 |
| 3 | Forge Keeper | Detonate | Which bomb, and when? | 29 |
| 3 | Clockwork Golem | Follow the order | What comes next? | 27 |
| 4 | Gale Manta | Bank | Which wall? | 21 |
| 4 | Thunder Roc | Keep a streak | Is this shot safe? | 28 |
| 5 | Mirror Beast | Match exactly | Is this match too big? | 31 |
| 5 | Void Sorcerer | Save colors | Which bubble do I use first? | 33 |

## Shared rules

- **Three phases.** Learn the move, add a twist, then a finale.
- **A fresh board each phase**, made of small groups so the move is usually available. Two rows arrive when the board runs low. An empty board never ends a phase.
- **The Guardian has health.** The move takes a big piece. Other matches take 1 to 3.
- **The move restarts the attack countdown, lifts the board half a row and doubles your next hit.**
- **Other shots let the board creep down.** Each attack that lands in a phase pushes harder than the last.
- **A shot that sets up the move is safe.** Thawing ice or starting a streak doesn't use up a turn.
- **Only your own match does the move.** Powers still damage the Guardian and clear space, but they can't do the move for you.
- **Your next bubble helps.** If neither bubble can do the move for a couple of turns, the next one changes to a useful color.
- **The aim line turns gold and names the move** when a shot will do it. Only one instruction shows at a time.
- **Every mode uses these fights.** See [Other modes](#other-modes) for how long they last.

## World 1: relaxed

### Thorn Warden: Cut

- **Learn:** pop a stem to drop its vine.
- **Twist:** two vines hang from one high stem. Pop it to drop both.
- **Finale:** cut both vines within three shots, or the first grows back.
- **Attack:** vines left standing grow longer.

### Tide Kraken: Plug

- **Learn:** water spouts open in the board. Land a bubble in one to plug it.
- **Twist:** plugging a spout with its own color hits harder.
- **Finale:** plug all three spouts at once.
- **Attack:** every open spout pushes the board down.

This is the only fight where a bubble that matches nothing is the right shot. A plug doesn't count as a miss.

## World 2: plan two shots

### Snow Sentinel: Thaw, then pop

- **Learn:** match beside the ice to thaw it, then pop it before it freezes again.
- **Twist:** two groups are frozen, and there is less time to pop each one.
- **Finale:** popping a thawed group thaws the others, so you can chain them.
- **Attack:** thawed groups freeze again.

### Frost Dragon: Switch sides

- **Learn:** it breathes on one side. Match on the other.
- **Twist:** the breath moves, and an arrow shows where it goes next.
- **Finale:** only one gap is open, and it moves after every shot.
- **Attack:** the frozen side ices over.

## World 3: use its machinery

### Forge Keeper: Detonate

- **Learn:** match beside the bomb to blow it up.
- **Twist:** blow up two bombs back to back for more damage.
- **Finale:** wait for a red fuse, then blow it up.
- **Attack:** any bomb left at zero goes off and pushes the board down.

### Clockwork Golem: Follow the order

- **Learn:** match the gears in order: 1, 2, 3.
- **Twist:** after gear 1, the order flips.
- **Finale:** two sets of gears run at once. Finishing either one jams the other.
- **Attack:** it repairs the last gear you broke.

Only the lit gear can be popped, so a stray match can't break the order.

## World 4: aim and nerve

### Gale Manta: Bank

- **Learn:** bounce off a wall to get behind the wind.
- **Twist:** only the glowing wall works.
- **Finale:** the glowing wall changes after every hit.
- **Attack:** a gust pushes the board and changes the wall.

### Thunder Roc: Keep a streak

- **Learn:** two matches in a row call down lightning.
- **Twist:** it takes three.
- **Finale:** after three in a row, every match strikes until you miss.
- **Attack:** it steals one charge, not the whole streak.

The biggest group in reach has sparks on it. Matching it ends the streak, so the safe shot isn't the obvious one.

## World 5: go against your habits

### Mirror Beast: Match exactly

- **Learn:** match exactly 3. A bigger match adds bubbles and does no damage.
- **Twist:** the number changes between 3 and 4.
- **Finale:** each side of the board needs its own number.
- **Attack:** it swaps your two bubbles.

### Void Sorcerer: Save colors

- **Learn:** match the barrier's color. Any other color does no damage.
- **Twist:** you see the next color too, so plan which bubble to save.
- **Finale:** match both barrier colors, one after the other.
- **Attack:** it changes the colors of a few bubbles.

## Later Guardians

These two are designs. Neither is built.

### Nest Basilisk: Spare

- **Learn:** eggs sit among the bubbles. Clear around them without popping or dropping one.
- **Twist:** some eggs hang from bubbles you would like to pop.
- **Finale:** free a whole nest and the hatchlings turn on the Basilisk.
- **Attack:** it moves an egg into your best group.

The question it asks: what must I not hit? No other Guardian punishes a drop. The risk is powers. Explosions and lightning would break eggs the player meant to spare, so eggs need to be safe from powers.

### Eclipse Stag: Time it

- **Learn:** its shield is up for two shots, then down for one. Set up, then strike.
- **Twist:** the pattern changes, but you can see the next few turns.
- **Finale:** a big enough strike keeps the shield down for another shot.
- **Attack:** it hits only while its shield is up.

The question it asks: do I fire my best shot now or keep it? The risk is dull turns while the shield is up, so setting up has to feel useful. It also comes close to the Forge Keeper's finale, which asks players to wait for a fuse.

## Other modes

Adventures have the full fights. Other modes shorten them to suit the run:

| Mode | Phases | Health | Board push | Notes |
| --- | --- | ---: | ---: | --- |
| Adventures | 3 | Full | Full | |
| First Adventure | 3 | 70% | 70% | Always the Thorn Warden |
| Hero stories | 3 | 80% | 70% | |
| Daily | 3 | 60% | 70% | Same fight for everyone that day. The Rush modifier brings attacks one shot sooner. |
| Tutorial | 1 | 140% | 70% | The first bubble can always cut the vine |
| Popocalypse | 1 | 70% | Full | Learn, then twist, then finale: one step harder each time all five worlds go by |

Ranks 9 and 10 of Ascension also use 60% health, because the board leaves less room there.

Simulated wins, 48 runs each:

| Mode | Good | Casual |
| --- | ---: | ---: |
| First Adventure | 48 of 48 | 47 of 48 |
| Hero stories | 48 of 48 | 45 of 48 |
| Daily | 48 of 48 | 45 of 48 |

- The tutorial's fight takes about 6 to 11 shots when following its guide. The old one took 6 or 7.
- A Daily takes about 58 shots for a good player and 72 for a casual one, up from about 35 to 42.
- Popocalypse Guardians took 2 to 14 shots.
- **Popocalypse runs don't end.** None of 40 test runs lost in 1,200 shots. Good players passed wave 308 and casual ones wave 268. Boards stop growing at about 80 bubbles, while powers and the number of misses keep growing.

## Slime King

The Tide Kraken replaced the Slime King in World 1. Containing slime came down to shooting the marked spot. Players keep their wins, crest and blueprint, which now belong to the Kraken. Its relic, Royal Shell, became Tide Pearl. The Slime King and the older fights are gone from the game.

## Targets and results

These are simulated players, not people. Simulations can show that Guardians play differently. They can't show that they are fun. Each number comes from 40 fights on a new account, so differences of 10 points or so are noise.

- **Good:** goes for the move whenever it can and aims up to 4° off.
- **Ignores it:** aims as well, but always takes the biggest match.
- **Casual:** misses the chance to do the move 40% of the time and aims up to 7° off.

| Guardian | Good wins | Ignoring it wins | Casual wins | Move available each turn | Move by accident |
| --- | ---: | ---: | ---: | ---: | ---: |
| Thorn Warden | 100% | 98% | 93% | 65% | 42% |
| Tide Kraken | 100% | 88% | 100% | 96% | 5% |
| Snow Sentinel | 100% | 78% | 90% | 93% | 10% |
| Frost Dragon | 100% | 75% | 85% | 79% | 25% |
| Forge Keeper | 95% | 85% | 88% | 45% | 27% |
| Clockwork Golem | 100% | 55% | 88% | 76% | 26% |
| Gale Manta | 100% | 0% | 80% | 92% | 6% |
| Thunder Roc | 100% | 33% | 90% | 95% | 6% |
| Mirror Beast | 100% | 18% | 90% | 77% | 21% |
| Void Sorcerer | 98% | 53% | 68% | 68% | 39% |

| Target | Result |
| --- | --- |
| A good player wins at least 90% of fights | All ten |
| From World 2, ignoring the Guardian wins no more than 50% | Manta, Roc and Mirror Beast. Golem and Sorcerer are close. Forge Keeper, Snow Sentinel and Dragon miss it. |
| The biggest match does the move by accident less than 25% of the time | Kraken, Snow Sentinel, Manta, Roc and Mirror Beast. Dragon, Forge Keeper and Golem are close. Thorn Warden and Sorcerer miss it. |

Before this change, fights took about 10 shots. Ignoring the Guardian won 90% of them and playing to its mechanic won 93%.

`node scripts/guardian-study.mjs 40` repeats these fights. `scripts/guardian-fight-ui.mjs` plays each one, and one fight in every other mode, with real touches on two phone sizes.

## Known gaps

- **Forge Keeper, Snow Sentinel and Frost Dragon can still be beaten without trying to.** The first two reward matching nearby, which players do anyway.
- **Casual players find the Void Sorcerer the hardest**, winning 68% of fights.
- **The Frost Dragon is the least certain idea.** It could still feel like "shoot the marked spot".
- **Casual fights are long.** Thunder Roc and Mirror Beast take a casual player close to 50 shots.
