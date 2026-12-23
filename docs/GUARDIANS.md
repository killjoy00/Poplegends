# Guardian guide

How the ten Guardians work, plus one on the shelf and one design. The rules and player text are in `public/guardian-moves.mjs`. Difficulty and pacing follow the [balance guide](BALANCE.md).

**The test for every Guardian: does it make you shoot differently from the other nine?** If always taking the biggest match works, it fails.

| World | Guardian | Your move | The question it asks | Shots, good player |
| --- | --- | --- | --- | ---: |
| 1 | Thorn Warden | Cut | What is holding this up? | 19 |
| 1 | Tide Kraken | Plug | Where is a bubble worth more than a match? | 22 |
| 2 | Snow Sentinel | Thaw, then pop | Can I finish what I open? | 26 |
| 2 | Frost Dragon | Switch sides | Which side is open? | 27 |
| 3 | Hoard Toad | Grow, then pop | Do I pop now or wait? | 22 |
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
- **A shot that sets up the move is safe.** Thawing ice, growing the hoard or starting a streak doesn't use up a turn.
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

## World 3: patience and order

### Hoard Toad: Grow, then pop

- **Learn:** the Toad marks 3 bubbles of one color as its hoard. Each match elsewhere adds 2. Pop the hoard at 7.
- **Twist:** a bigger hoard hits harder. Popping at 7 and waiting for 9 or 11 work about equally well, so it is a real choice.
- **Finale:** once the hoard is ready, pop it within four shots or the Toad eats it.
- **Attack:** it eats 2 bubbles from the hoard.

Popping the hoard early does no damage and starts a new one. That is what stops the biggest match from always being right. Powers can't pop the hoard or knock it loose.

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

The Basilisk is built but isn't in any world. The Stag is only a design.

### Nest Basilisk: Hatch

- **Learn:** match beside an egg to hatch it. Don't drop it.
- **Twist:** the eggs hang below the board, where they are easy to drop.
- **Finale:** hatch all three eggs without dropping one. The nest then turns on the Basilisk.
- **Attack:** its eggs move to harder spots.

The question it asks: what is holding this egg up? Dropping an egg does no damage. Powers can't break an egg or knock it loose.

In a trial of 300 fights in World 3, good players won 98%, casual players 70% and players who ignored the eggs 55%. That was no better than the Guardians it might have replaced, so it is on the shelf.

The rules, player text, egg art and tests are in the code. To use it, it still needs:

- a place in `guardians` in `public/engine.mjs`, and a relic
- its Counter challenge in `guards` in `public/techniques.mjs` (the test has one to start from), and hero pairings in `public/mastery.mjs`
- a portrait, moving parts, music and an attack animation

### Eclipse Stag: Time it

- **Learn:** its shield is up for two shots, then down for one. Set up, then strike.
- **Twist:** the pattern changes, but you can see the next few turns.
- **Finale:** a big enough strike keeps the shield down for another shot.
- **Attack:** it hits only while its shield is up.

The question it asks: do I fire my best shot now or keep it? The risk is dull turns while the shield is up, so setting up has to feel useful.

## Other modes

Adventures have the full fights. Other modes shorten them to suit the run:

| Mode | Phases | Health | Board push | Notes |
| --- | --- | ---: | ---: | --- |
| Adventures | 3 | Full | Full | |
| First Adventure | 3 | 70% | 70% | Always the Thorn Warden |
| Hero stories | 3 | 80% | 70% | |
| Daily | 1, then 3 | 60% | 70% | Board 3 is a one-part warm-up. Board 5 is the full fight. Same fight for everyone that day. The Rush modifier brings attacks one shot sooner. |
| Tutorial | 1 | 140% | 70% | The first bubble can always cut the vine |
| Popocalypse | 1 | 70% | Full, then 25% more each wave from wave 9 | Learn, then twist, then finale: one step harder each time all five worlds go by |

Ranks 9 and 10 of Ascension also use 60% health, because the board leaves less room there.

Simulated wins, 48 runs each:

| Mode | Good | Casual |
| --- | ---: | ---: |
| First Adventure | 48 of 48 | 47 of 48 |
| Hero stories | 48 of 48 | 45 of 48 |
| Daily, 200 runs | 200 of 200 | 184 of 200 |

- The tutorial's fight takes about 6 to 11 shots when following its guide. The old one took 6 or 7.
- A Daily takes about 37 shots for a good player and 53 for a casual one. Before the warm-up fight it took about 53 and 68 in the same simulation.
- Popocalypse has no final wave. Its Guardians keep getting harder until one ends the run. See the [balance guide](BALANCE.md).

## Replaced Guardians

The Tide Kraken replaced the Slime King in World 1. Containing slime came down to shooting the marked spot. Its relic, Royal Shell, became Tide Pearl.

The Hoard Toad replaced the Forge Keeper in World 3. Always taking the biggest match still beat the Forge Keeper about 7 times in 10, because it often blew up a bomb by accident. The Toad gives the Cooling Core relic.

Neither Guardian is in the game any more. A saved fight against one can't be resumed.

## Targets and results

These are simulated players, not people. Simulations can show that Guardians play differently. They can't show that they are fun. Each number comes from 60 fights on a new account, so differences of 10 points or so are noise. The Hoard Toad has 300 fights.

- **Good:** goes for the move whenever it can and aims up to 4° off.
- **Ignores it:** aims as well, but always takes the biggest match.
- **Casual:** misses the chance to do the move 40% of the time and aims up to 7° off.

| Guardian | Good wins | Ignoring it wins | Casual wins | Move available each turn | Move by accident |
| --- | ---: | ---: | ---: | ---: | ---: |
| Thorn Warden | 100% | 98% | 97% | 62% | 44% |
| Tide Kraken | 100% | 88% | 100% | 95% | 5% |
| Snow Sentinel | 97% | 52% | 77% | 93% | 10% |
| Frost Dragon | 100% | 47% | 88% | 79% | 25% |
| Hoard Toad | 100% | 33% | 90% | 99% | 6% |
| Clockwork Golem | 100% | 45% | 83% | 76% | 24% |
| Gale Manta | 100% | 0% | 97% | 92% | 5% |
| Thunder Roc | 100% | 22% | 75% | 95% | 7% |
| Mirror Beast | 100% | 10% | 77% | 77% | 23% |
| Void Sorcerer | 100% | 73% | 73% | 70% | 39% |

| Target | Result |
| --- | --- |
| A good player wins at least 90% of fights | All ten |
| From World 2, ignoring the Guardian wins no more than 50% | Dragon, Toad, Golem, Manta, Roc and Mirror Beast. Snow Sentinel is within noise of it. Sorcerer misses it. |
| The biggest match does the move by accident less than 25% of the time | Kraken, Snow Sentinel, Toad, Golem, Manta, Roc and Mirror Beast. Dragon is close. Thorn Warden and Sorcerer miss it. |

Before these ten designs, fights took about 10 shots. Ignoring the Guardian won 90% of them and playing to its mechanic won 93%.

`node scripts/guardian-study.mjs 60` repeats these fights. `scripts/guardian-fight-ui.mjs` plays each one, and one fight in every other mode, with real touches on two phone sizes.

## Known gaps

- **The Void Sorcerer can still be beaten without trying to**, 6 to 7 times in 10. The biggest match often does its move anyway, so making it tougher hurts casual players just as much.
- **Good players almost never see the Hoard Toad attack.** Growing the hoard holds off the attack, so the fight is gentle for them.
- **The Frost Dragon is the least certain idea.** It could still feel like "shoot the marked spot".
- **Casual fights are long.** Thunder Roc and Mirror Beast take a casual player close to 50 shots.
