# Guardian guide

This is the approved design for all ten Guardians. None of it is built yet. The current rules are in `public/duels.mjs` and `public/guardian-objectives.mjs`.

**The test for every Guardian: does it make you shoot differently from the other nine?** If always taking the biggest match works, it fails. Difficulty and pacing still follow the [balance guide](BALANCE.md).

| World | Guardian | Your move | The question it asks | Target shots |
| --- | --- | --- | --- | ---: |
| 1 | Thorn Warden | Cut | What is holding this up? | 20 |
| 1 | Slime King | Contain | Where will it spread next? | 22 |
| 2 | Snow Sentinel | Thaw, then pop | Can I finish what I open? | 24 |
| 2 | Frost Dragon | Switch sides | Which side is open? | 26 |
| 3 | Forge Keeper | Detonate | Which bomb, and when? | 28 |
| 3 | Clockwork Golem | Follow the order | What comes next? | 28 |
| 4 | Gale Manta | Bank | Which wall? | 30 |
| 4 | Thunder Roc | Keep a streak | Is this shot safe? | 32 |
| 5 | Mirror Beast | Match exactly | Is this match too big? | 34 |
| 5 | Void Sorcerer | Save colors | Which bubble do I use first? | 36 |

## Shared rules

- **Three phases.** Learn the move, add a twist, then a finale. Today there are two.
- **A fresh board each phase**, with room to play. Fights last longer because there is more to do. Bubbles don't take more hits.
- **Three or more shots to answer each attack.** Today only the attack shot itself can counter.
- **Success feels big.** The move cancels the attack, stuns the Guardian and opens its shield for double damage.
- **Ordinary matches still do some damage**, so nobody gets stuck.
- **One instruction on screen at a time.**
- **Saved fights keep their old rules.** Put the new rules behind a new flag.

## World 1: relaxed

### Thorn Warden: Cut

- **Learn:** pop a stem to drop the vines hanging from it.
- **Twist:** two vines share a stem higher up.
- **Finale:** the vines regrow unless you cut both within three shots.
- **Attack:** surviving stems grow longer.

### Slime King: Contain

- **Learn:** slime creeps into a marked bubble. Pop its edge to shrink it.
- **Twist:** it splits into two blobs, so you choose which to hold back.
- **Finale:** the blobs try to join. Keep them apart.
- **Attack:** the slime spreads faster for one turn.

## World 2: plan two shots

### Snow Sentinel: Thaw, then pop

- **Learn:** one shot thaws a frozen group. The next pops it before it refreezes.
- **Twist:** two groups are frozen, but opening both at once is risky.
- **Finale:** popping a thawed group thaws its neighbors, so you can chain them.
- **Attack:** open groups refreeze.

### Frost Dragon: Switch sides

- **Learn:** it breathes on one side and leaves its heart open on the other.
- **Twist:** the breath sweeps across, and you can see where it goes next.
- **Finale:** two sides freeze, leaving one gap that moves.
- **Attack:** the side it is facing ices over.

## World 3: use its machinery

### Forge Keeper: Detonate

- **Learn:** pop bubbles touching a bomb to blast its armor.
- **Twist:** two bombs do far more damage if they go off together.
- **Finale:** the fuses have different lengths, so timing matters.
- **Attack:** any bomb you leave goes off and pushes the board down.

### Clockwork Golem: Follow the order

- **Learn:** break gears 1, 2 and 3 in order.
- **Twist:** the order reverses halfway.
- **Finale:** two sets of gears run at once. Finishing one jams the other.
- **Attack:** it repairs the last gear you broke.

## World 4: aim and nerve

### Gale Manta: Bank

- **Learn:** wind blocks straight shots. Bounce off either wall to get behind it.
- **Twist:** only the lit wall works.
- **Finale:** the lit wall changes after every hit.
- **Attack:** a gust pushes the board and moves the shield.

### Thunder Roc: Keep a streak

- **Learn:** two matches in a row call lightning down on the Roc.
- **Twist:** it takes three.
- **Finale:** every match after the third strikes again, until you miss.
- **Attack:** it steals one charge, not the whole streak.

## World 5: go against your habits

### Mirror Beast: Match exactly

- **Learn:** match exactly 3 to crack the mirror. Bigger matches add a reflection.
- **Twist:** the number changes between 3 and 4.
- **Finale:** two mirrors show different numbers.
- **Attack:** it swaps your two bubbles.

### Void Sorcerer: Save colors

- **Learn:** the barrier opens to one color, always one you are holding.
- **Twist:** you see the next color too, so plan which bubble to save.
- **Finale:** two colors in a row break the barrier completely.
- **Attack:** it recolors a few bubbles near the barrier.

## Remove

- The shared "clear a marked bubble" counter.
- Extra surges that come from missing a counter.
- Any hazard that doesn't feed that Guardian's move.

## Targets

These are proposed and can change once the first Guardians are built.

- The move is possible within its window at least 95% of the time.
- Always taking the biggest match triggers it by accident less than 25% of the time.
- From World 2 on, a good player wins at least 90% of fights using the move and no more than 50% ignoring it. World 1 stays forgiving.
- Casual players win about as often as they do now.

## Where the current Guardians stand

These are simulated players, not people. Simulations can show that Guardians play differently. They can't show that they are fun.

| Guardian | Shots per fight | Attacks stopped by accident |
| --- | ---: | ---: |
| Thorn Warden | 4.5 | 67% |
| Slime King | 10.6 | 53% |
| Snow Sentinel | 10.3 | 61% |
| Frost Dragon | 12.6 | 59% |
| Forge Keeper | 8.5 | 17% |
| Clockwork Golem | 13.3 | 62% |
| Gale Manta | 11.6 | 38% |
| Thunder Roc | 10.3 | 49% |
| Mirror Beast | 8.0 | 57% |
| Void Sorcerer | 9.8 | 60% |

Shots come from 20 fights each and accidental counters from 30. The player aims up to 4° off. For accidental counters, it always takes the biggest match. Ordinary boards take 15 to 20 shots. Across all ten Guardians, taking the biggest match and ignoring the Guardian won 90% of fights. Playing to its mechanic won 93%.

## Risks

- **Boards must be built around the move.** On today's boards, a match of 4 against the Frost Dragon was possible on 19% of shots, or 45% within three shots. A match of exactly 3 against the Mirror Beast was possible on 70%, or 95% within three.
- **Runs get longer**, by roughly 15 to 25%. This is an estimate from the target shots.
- **The Slime King and Frost Dragon are the least certain.** They could still feel like "shoot the marked spot".
- **The Golem could feel fussy** if the right gear is often blocked.

## Build order

Start with the Mirror Beast and Thunder Roc. One punishes big matches and the other punishes misses, so they show quickly whether this approach works.
