# 0.22.1 — Shooter fundamentals

This release deliberately excludes the hero/guardian progression expansion in PR #8. It targets the six owner-approved fundamentals.

## Reference behavior and acceptance

Reference rules reviewed: [Arkadium's official support](https://support.arkadium.com/en/support/solutions/articles/44002181916-arkadium-s-bubble-shooter-tips-tricks-scoring), [Bubble Shooter Classic](https://www.bubbleshooter.com/index.php/g/bubble-shooter-classic/), [Bubble Shooter FAQ](https://bubble-shooter.org/faq). They describe predictable direct and bank shots, matching three or more, dropping disconnected groups, next-ball preview/swap, and real added rows. A written comparison is not a hands-on competitor playtest or proof of equal subjective feel. Pop Legends intentionally supports the owner's thumb-on-shooter release gesture and retains its expedition feed count, objectives and upgrades; no copied artwork/code.

- **Controls:** captured horizontal thumb motion maps directly to angle; release fires exact final coordinates, even in board-confirm mode. Board taps/drags remain available, swap does not fire, cancellation is explicit. No interpolation in the input path.
- **Physics:** the aim preview and launch use the same deterministic volley; true-distance flight follows engine contact and reflected wall points; the final 8–24 ms seat ends at the ghost hex without spring overshoot. No physical board wobble. The final simulation uses the same immutable shot target. Portals are discontinuities. Geometry and scoring are otherwise unchanged.
- **Speed:** nominal default locks: 32 ms miss, 64 ms match/cascade; 220–260 ms actual board movement. No long cascade animation lock. A single queued release is accepted only when the board is already stable. Transition and guardian reveal gates remain explicit.
- **Board:** fresh legendary expeditions have fixed roof, exactly 9+8 actual incoming cells and one two-row shift; visible roof line, no duplicate preview. Existing saved expeditions keep their feed rule for compatibility. Other modes unchanged. The top row can accept a real shot. Boss pressure remains intentional and is visibly anchored to its moving ceiling.
- **Feel:** stable stationary target bubbles, no fake delayed solid cells, quick pop transients, distinct launch/bank/land/row cues, meaningful impact haptics, falling clusters independent from next shot. Pop and fall effects are bounded; no stage title over playable cells.
- **Testing:** pure reference fixtures include no upgrades, straight placement, three-match with a disconnected group and a surviving anchor, free swap, seeded direct/bank shots and exact visual seat, portal discontinuity, rapid timing, repeated feeds in all worlds, existing saves, and mobile touch/browser fixtures. The browser test uses actual touch events at 390×844 and 320×568. Report actual results, not intended results.

This is a software acceptance contract, not a subjective or physical-device feel sign-off. No balance redesign or new roguelike features in this patch. App Store marketing version stays 1.0; source version 0.22.1. Use the existing TestFlight-only path after exact-source CI is green.
