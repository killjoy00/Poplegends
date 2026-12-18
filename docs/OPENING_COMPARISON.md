# First five minutes in Bloomwood

**Grove is the default opening for new players.** The player's opening match picks a hero, cuts a support, and demonstrates that hero's attack. The first clear gives a choice of power. The next formation adds incoming rows. A real Thorn Warden win opens Frostpeak. A player who stops there has already made progress in the main game.

## Play the alternatives

Run `npm run openings` and open the four printed URLs. Each uses a different localhost port so playing one cannot complete the others. Use a fresh browser profile for a new comparison. Revisits preserve the save on that port. Web and native builds start Grove without a query. Existing adventures resume with their saved rules and returning players enter Camp. The comparison URLs apply only to a fresh profile. For a guided build, set `POP_NATIVE_INTRO_PREVIEW` to `2` or `3`. This removes the Grove marker from the generated bundle and keeps the source unchanged.

| Opening | First shot and power | Road to the Warden | Cost |
| --- | --- | --- | --- |
| v3 | Guided Ember, three powers after board three | Five authored chapters, then a separate invitation to Expedition | Best early drop rate under noisy aim. A second Bloomwood run stands between this victory and the next world. |
| Trail | A generated Expedition, Ember, draft after stage one | Four seeded stages with 1/2/3/4 incoming pairs, shop fork at stage three, preparation | Real variety from shot one. Weak opening cascade and more menu stops. |
| Grove | Either rose stem recruits a hero for the run. First clear gives three powers. | Four stages with 0/1/2/3 pairs, then the standard Warden. Automatic trail and unaided preparation. | Enough space for streaks, repeated banks and a developing build. The hero decision can be accidental. |
| Rush | Same fork and first power as Grove | Two stages with 0/1 pairs, then the same Warden | Faster payoff, fewer chances to try a power. Two fewer drafts, two fewer stage rewards. |

The starter heroes already belong to the player. The first successful match equips Ember on the left or Volt on the right, using the landing hex even on banks. A miss keeps the decision open. Both heroes use their regular abilities and receive ordinary hero progress. Shop and preparation decisions return on later Expeditions. All three candidates use normal physics, one save, the existing reward ledger, an optional Field Kit, and voluntary next-world, replay and Camp actions. No tutorial payout or extra carried power.

## Observations

Measured on 16 seeded routes per policy and power, 384 simulations in all. Rows show medians except the count of drops of at least ten by shot three. Each policy repeats the same opening seed for three different draft choices. These are correlated runs. V3 uses its fixed seed 71. The greedy v3 paths repeat identically for each power.

| Opening | Aim | Early drop / 48 | Shots to power | Shots between power and guardian | Shots to guardian | First win, seconds |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| v3 | Novice | 39 | 15.5 | 14.5 | 31 | 129 |
| Trail | Novice | 0 | 13 | 42 | 56 | 260 |
| Grove | Novice | 33 | 3.5 | 37 | 42 | 198 |
| Rush | Novice | 33 | 3.5 | 10 | 15.5 | 97 |
| v3 | Greedy | 48 | 11 | 9 | 20 | 62 |
| Trail | Greedy | 6 | 7.5 | 25 | 32 | 111 |
| Grove | Greedy | 48 | 2 | 21 | 23 | 82 |
| Rush | Greedy | 48 | 2 | 6 | 8 | 42 |

V3's first win completes the introductory chapter. All the other first wins unlock the next world. All three alternatives unlocked it in 48/48 runs per policy. The v3 novice policy reached the time limit in its subsequent Expedition in 48/48 runs. No losses occurred in this sample. The separate failure test intentionally aims badly.

**Does the power actually change a shot?** Replay each of the first three pre-guardian shots after the draft without the chosen rank and its first-power flag. Count a change in board state or score on at least one shot. Grove novice runs showed a difference for Burst in 15/16, Ricochet in 10/16 and Prism in 15/16. V3 had 16/16, 13/16 and 16/16. A changed score alone may not be perceptible. The wall marker added for Ricochet uses a legal one-bank shot. The simulation does not follow the marker.

**Can a player recover and choose deliberately?** A half-degree aim sweep found 19 distinct first-shot miss slots. After each, both heroes could still be chosen with the loaded color, including after save and resume. Greedy aim breaks ties toward the left and always picked Ember. In a separate 384-run check, starting deliberately on each side produced 11 drops with Ember and 13 with Volt. Grove's median novice first wins were 189 seconds with either hero. Both sides completed every sampled route. This demonstrates feasibility, not a preference for Ember or equal difficulty for players.

## Reproduction and decision

Run these from the repository root. Append `--raw` to see individual trials.

```sh
node --test test/first-expedition.test.mjs
node scripts/compare-openings.mjs 16
node scripts/compare-openings.mjs 16 --hero=ember
node scripts/compare-openings.mjs 16 --hero=volt
node scripts/first-expedition-ui.mjs
```

The clock assumes 3 seconds per novice shot and 1.8 per greedy shot. Menus use two decision periods or one per draft option. The model adds flight, responsive locks, finish-gold holds and guardian entry time. It omits device latency, reading variability and some overlapping animation tails. Free aim uses the existing novice policy with occasional random shots or greedy aim with swaps. Neither follows the guide. V3 accepts the invitation and skips Field Kit. Stop at a world unlock, loss or 300 seconds. The comparison does not measure time spent in Frostpeak.

Grove's main risk is whether a new player understands the hero choice before firing. Give each new player just one unseen opening, rotating which one goes first. Avoid naming either hero or explaining the controls. Record where the first shot lands, whether the player can explain who joined and why, whether they can demonstrate the chosen power on a new board, and whether they choose another run unprompted. Then show an alternate and ask which moment they would keep. If the fork consistently surprises people, try letting the first clear confirm the hero. Prefer Rush if players report repetition before the Warden and can still demonstrate the power. Synthetic runs cannot establish enjoyment or retention.
