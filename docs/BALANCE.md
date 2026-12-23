# Balance guide

What Pop Legends should feel like, set by the owner in December 2026. Check gameplay changes against it. See the [progression guide](PROGRESSION.md) for full measurements.

## Principles

1. A calm, satisfying bubble shooter comes first. Challenge is not the point, least of all at the start.
2. World 1 is very easy. Worlds 2 to 5 each step up a little.
3. Players choose when to make a run harder. There should be many ways to do it.
4. Guardians are the interesting, challenging end of a run.
5. Powers and upgrades make the game more explosive and easier over time. That is intended. Don't raise difficulty to cancel it out.
6. Ascension is where true difficulty lies.

## Targets on Standard, with no optional risk

| Player | Reaches the Guardian |
| --- | --- |
| Good | Every time |
| Casual | Almost every time |

The owner set these in words. The tests and studies read "almost every time" as at least 95%, and at least 18 of 20 in the World 1 test. Those numbers are working assumptions.

## How the rules follow this

`WORLD_EASE` in `public/engine.mjs` gives ordinary boards extra room:

| World | Extra shots between rows | Extra misses | Times rows can wait for room, per board |
| --- | ---: | ---: | ---: |
| 1 | 3 | 4 | Always |
| 2 | 2 | 3 | 3 |
| 3 | 1 | 3 | 2 |
| 4 | 1 | 2 | 1 |
| 5 | 0 | 2 | 1 |

- Ascension gives up this room. An Elite route, an Overcharged power and Faster Rows keep only the extra misses.
- The World 1 Guardian allows two more misses. Choosing a harder Guardian removes this.
- `moveTuning` in `public/guardian-moves.mjs` sets each Guardian's health, attack timing and push, so each world is a small step. See the [Guardian guide](GUARDIANS.md).
- `fightLength` and `guardianPress` in `public/engine.mjs` shorten and soften the fights in other modes. The Guardian guide lists them.
- An Adventure's power choice takes one card from each of three groups. `coreDraftGroups` in `public/engine.mjs` mixes Frost Ward and Sky Lift with powers that clear bubbles, so they fill about 1 choice in 4 instead of one card every time. Both mostly hold back the rows, which calm boards rarely need.
- The first rank of a clearing power should visibly clear more, because most picks are first ranks. `fightEffects` and `headStart` in `public/engine.mjs` give weaker powers a head start in Adventures. For a player who picks at random, runs clear about 5 bubbles per shot on board 1 and 11 on board 5.
- Saved Adventures keep the rules they started with, except for the mix and strength of powers.

Percent of runs won on newer accounts, 200 runs per world. Good players always reached the Guardian. Casual players did in all of Worlds 1 to 3, 97% of World 4 and 98% of World 5:

| World | 1 | 2 | 3 | 4 | 5 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Good | 100 | 99 | 100 | 100 | 97 |
| Casual, aim off by up to 7° | 99 | 81 | 88 | 79 | 76 |

These can be about 5 points off either way.

## Popocalypse

Popocalypse has no final wave. It keeps getting harder until the player loses.

- `GUARDIAN_RISE` makes Guardians push the board 25% harder with each wave from wave 9, without limit. Guardians end runs. Ordinary boards rarely do.
- `SPREAD` limits how many extra bubbles powers can hit in one shot: 16 on ordinary boards and 12 against a Guardian. A cataclysm adds 24. Without a limit, one shot cleared most boards and wiped away the Guardian's move.
- Every ordinary wave asks the player to clear the board.
- Guardians refill four rows at a time, so there is always something to aim at.

64 simulated runs each. All of them lost to a Guardian:

| Player | Middle run reaches | Shots | 1 run in 10 ends by | 1 run in 10 passes |
| --- | ---: | ---: | ---: | ---: |
| Good | Wave 40 | 137 | Wave 33 | Wave 58 |
| Casual | Wave 33 | 132 | Wave 23 | Wave 40 |

That is about 17 and 15 minutes if a shot takes 5 seconds and a power choice 8. Those times are guesses.

## Optional risks

Every risk pays more Moonstones and must lower the chance of winning, even counting its power, relic or ammo. Bigger rewards should cost more. Ordinary boards stay calm, so most of the cost lands on the Guardian: `attackPush` moves its board further on each attack and `guardianDescent` drops it on each shot that doesn't counter.

Percent of 60 Standard runs won on a newer account, with the same seeds and power choices:

| Choice | Extra Moonstones | Good | Casual |
| --- | ---: | ---: | ---: |
| None | 0% | 98 | 90 |
| Risky Deal | 15% | 82 | 48 |
| Elite Crossing | 15% each | 77 | 60 |
| Overcharge Guardian | 40% | 70 | 57 |
| Overcharge every power | 10% each | 83 | 57 |
| All of these | About 115% | 32 | 5 |
| Armored Boards | 15% | 77 | |
| Faster Rows | 20% | 75 | |
| Chained Top | 20% | 78 | |
| Extra Color | 25% | 82 | |
| Fierce Guardians | 25% | 70 | |
| Twin Guardians | 35% | 73 | |

Players taking these risks still reached the Guardian in at least 57 of 60 runs.

## Ascension

`ASCENT` in `public/engine.mjs` sets how hard Guardians press at each rank. Each rank should be about as hard as the last or harder, with no cliff. Players reach rank 10 only by clearing the ranks below it, so judge the top ranks on accounts that have played a lot.

Wins in 40 runs after 30 Adventures:

| Rank | 0 | 3 | 6 | 9 | 10 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Expert | 40 | 39 | 36 | 18 | 15 |
| Good | 40 | 38 | 35 | 12 | 5 |
| Casual, aim off by up to 10° | 37 | 37 | 20 | 2 | 0 |

Percent of runs won on an account with about 60% of its Forge upgrades:

| Rank | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Expert, 40 runs | 100 | | | 100 | | | 78 | | 70 | 45 | 28 |
| Good, 40 runs | 95 | 98 | 93 | 95 | 83 | 78 | 68 | 45 | 50 | 28 | 15 |

## Known gaps

- **Worlds 2 and 3 are about equal for casual players, and so are Worlds 4 and 5.** The step is between them. World 3 may even be a little easier. A tougher Hoard Toad barely changed that, and beginners won 75% of their World 3 runs against it instead of 81%.
- **Optional modifiers cost good players little on their own.** Most still win 36 to 39 of 40 runs with one.
- **Taking every risk leaves a casual player almost no chance.**
- **Extra Color costs less than its reward suggests.**

## Checking a change

- `node scripts/difficulty-curve.mjs 12 30` follows accounts as they grow. `guardianByRun` shows how often each player reaches the Guardian.
- `node scripts/risk-study.mjs 100 good new` compares every risk and Ascension rank.

These players are simulated and their aim errors are assumptions. Differences of a few wins are noise.
