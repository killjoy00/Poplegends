# Pop Legends writing guidelines

Write like someone who plays Pop Legends helping a friend line up a shot. During play, the player’s eyes belong on the board. Give them the few words they need to act.

These guidelines cover web, iOS and Android, including tutorials, help, accessible names, errors, results, store listings and announcements. Adapted from [Pack One’s writing guidelines](https://github.com/killjoy00/mtg-ev-analyzer/blob/87d6f2724efc8b8bcfa824a452d6b68d8b629108/docs/PACK-ONE-WRITING-GUIDELINES.md).

## Voice

- Start with what the player can do or what just happened. Use short sentences, familiar words and natural contractions.
- Let names like Frostpeak and Thorn Warden carry the fantasy. Explain their rules plainly. Skip introductions, sales pitches, forced banter and praise for routine actions.
- Use plain headings such as “Heroes” and “Choose an upgrade”. Ask a question only when the player has a real choice.
- Keep wording that works. Delete instructions that repeat a visible button, a number or an obvious result. If a mark on the board answers the question, use the mark.
- Keep internal terms out of the game. Say “next shot” for a one-shot opportunity, “rows arrive sooner” for a faster feed, and “saved game” for a save snapshot. Avoid vague phrases like “unleash your potential” or “enhanced rewards”.

## Words that affect a shot

| Word | Meaning |
| --- | --- |
| Match | Connect enough bubbles of one color. Specify the number when it matters. |
| Hit | An effect reaches a target. Armor can absorb a hit. |
| Crack | Damage a shell. The bubble can stay on the board. |
| Pop | Remove a bubble directly. |
| Drop | Disconnect bubbles from their support. A drop alone does not count as a match. |
| Clear | Use this when the rule accepts any qualifying removal. State a board’s actual win condition, including how many bubbles can remain. |
| Bank shot | A shot that bounces off a wall. Show the bounce before using “bank” as shorthand. |
| Counter | Stop a Guardian attack. Name the move that stops it and when to make it. |
| Gold | Money to spend during this Adventure. |
| Moonstones | Currency for lasting upgrades in Camp. |

Use the name on the relevant screen. The main run is an Adventure in player-facing text. Keep Daily Challenge, Popocalypse and hero stories distinct. Use the same names in help and accessible labels. Use “stage” for a board and “level” for hero or power growth when introducing new labels.

## Where the words go

| Situation | Example | What matters |
| --- | --- | --- |
| Tutorial | “Bounce a shot off the wall.” | Teach one action where the player can try it. |
| Upgrade | “Match exactly 3 to hit the lowest bubble on each side.” | Give the trigger and the effect. Keep “exactly”, “at least” and “up to” when they change the rule. |
| Optional challenge | “Spend 5 gold. Match the gold ring in 5 shots to earn 15 gold.” | State the cost, condition, deadline and gross reward before the player commits. |
| Aim preview | “Hit the row” | Show what this shot will affect. Avoid promising a clear through armor. |
| Final chance | “Match the ring in 1 shot for 15 gold.” | Count shots remaining, including this one. |
| Expired challenge | “Bonus expired. You can still match the ring.” | Distinguish a lost bonus from a lost target. |
| Guardian | “Drop 3 bubbles to stop the attack.” | Use the current Guardian’s actual counter. Preserve the timing cue. |
| Camp | “Equip Wick” | Name the action and the item. Distinguish a preview, purchase and equipment change. |
| Results | “You dropped 12 bubbles.” | Use the actual count. Skip a sentence if the result already shows it. |

Put the immediate action on the board. Put longer rules in the existing help or Powers screen. Avoid extra dialogs, badges and headings. Use the shortest wording that preserves the player’s choice.

## Choice screens

A new player should know what to do within a few seconds. This covers every upgrade, route, relic, shop, boost and difficulty screen.

1. **Ask one question.** The title is the question. Show three answers, or four at most. Split longer lists into tabs or a second screen. Only a list of what the player already has, such as their powers or colors, and a set of on/off switches can run longer.
2. **Only answers look like cards.** If it can’t be tapped, it is plain text with no box.
3. **Give each answer a name and one short line.** Use a tag for a price, a level or a catch, such as “15 gold” or “Harder”. `shortText` writes the line from the real rule. The full rule sits behind “More info”.
4. **Show what differs.** If every answer shares a detail, say it once or leave it out.
5. **Hide what can’t be picked.** Name the next unlock in one line instead of listing locked levels. A shop can show an item the player can’t afford yet.
6. **Keep side systems one tap away.** Risks and tools go under “Extras”. The build guide, map and stats belong in Powers. Never put them between the answers.
7. **Use gold for one main button.** Pause, Back, Reroll and More info stay quiet.

Build these screens with `askChoice` and `optionCard` in `public/app.mjs`. The rules draw on Nielsen Norman Group’s advice to [show a few important options first](https://www.nngroup.com/articles/progressive-disclosure/) and [state the difference between options](https://www.nngroup.com/articles/explicit-differences/).

## Accuracy and recovery

- Check costs, limits, targets and timing against the game rules. Use the actual number and unit, with singular and plural forms. Show grouped scores, readable dates and a time zone when a reset depends on it. Missing data is different from zero.
- Keep a preview, an earned reward and a delivered reward distinct. A local best is a personal record. It says nothing about a global rank.
- Say what failed and give an available next step. “Couldn’t save. Try again.” works only if retry is possible. Confirm a save or restore only after it succeeds. Preserve an existing game when describing a failed import.
- Keep necessary privacy, purchase, accessibility and recovery details. A symbol or color alone cannot carry an essential instruction. Give controls useful accessible names without repeating the visible label twice.

## Release notes and longer writing

Lead with a change players can try. Explain what prompted it and what it changes in a real game. Use “I” only for the owner’s actual views or experience. Don’t invent playtest reactions. Separate simulated runs from human playtests and browser checks from hardware tests. Verify versions and availability before saying a feature is live.

## Before merging

1. Read every changed string in its screen. Remove any line that adds no useful information.
2. Check related descriptions, previews, results, errors, empty states and accessible names. Keep equivalent web and mobile wording together.
3. Try the smallest supported layout and a tablet. Check wrapping, long names, the last shot, zero, capped rewards and resumed games where relevant. Keep the board and controls usable.
4. Update the source and the matching tests. Preserve behavior checks. If a screen disagrees with the rules, verify the rule before changing the words.
