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

- Ascension, an Elite route and an Overcharged power give up this room.
- The World 1 Guardian has less armor, attacks one shot later and allows two more misses. Choosing a harder Guardian removes this.
- The World 4 manta's second phase pushes the board less on Standard. It was beating players who matched on nearly every shot.
- Saved Adventures keep the rules they started with.

## Known gaps

- **Optional risks don't make a run harder.** Their rewards outweigh their costs.
- **Ascension is flat, then a cliff.** Ranks 1 to 8 play about the same. Rank 9 is close to unwinnable for players without a developed account.
- **World 3 Guardians are the hardest on Standard.** Worlds 4 and 5 should be harder.

## Checking a change

Run `node scripts/difficulty-curve.mjs 12 30`. `guardianByRun` shows how often each player reaches the Guardian. These players are simulated and their aim errors are assumptions.
