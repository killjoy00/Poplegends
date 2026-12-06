# 0.16 — Bubble shooter first

Feedback-led development pass: the core aim, shot and clear experience takes priority over roguelike decisions.

## Controls and presentation
- Settings offers aim sensitivity (35–150%, default 70%) and animation speed (65–140%, default 100%). Direct taps remain exact. Launcher-origin drags use reduced angular gain and time-based tracking; release fires the displayed aim. The previous optional tap-confirm control remains available.
- Default presentation timings are longer: shot flights 145–760 ms, landing 155 ms, ceiling descent 390 ms, a standard match settling window 380 ms, major cascades 680 ms, section clears 1050 ms and guardian clears 1350 ms. Animation speed scales these timings. Reduced motion still completes immediately.
- Staggered entry, longer fall and pop animations, delayed reaction events, slower formation movement and a delayed reveal of guardian stages improve continuity. The playfield viewport remains fixed.

## Board design
- Eight authored patterns use layered clusters, ribbons, arches, split chambers and protected pockets, with five world palettes and world-specific obstacles.
- Ordinary expedition levels and hero-story levels have two distinct sections. The regular first sections have 48–66 bubbles in the tested generated layouts; later objective sections place six rescue/treasure targets higher in the board. Section one is a full-board clear, so objectives cannot replace the whole encounter with a three-shot shortcut.
- Completing the first section transitions directly to the second; finishing the first expedition level proceeds automatically. Checkpoints after levels two, three and four offer a single mandatory selection. Guardian rewards can include either a power or a relic on the same screen. Detours, shops and mysteries remain accessible through Build > Expedition map, only when the player chooses them.
- Guardian stages contain more substantial authored formations. Rotating expedition formations change every seven shots rather than four.
- The first adventure remains five lessons, with 30 guided shots in the deterministic correctness path and just one power choice after lesson three. It still introduces banks, cascades, prism/bomb reactions and special ammunition.
- Popocalypse starts with six procedural rows rather than four, retains its calamities, and grants one mandatory reward per wave; mutations replace rather than precede the draft. Daily challenge board/reward generation is otherwise preserved so that the existing mode retains its rules.

## Icon
The owner-approved large magical bubble / forest / small caped hero illustration is embedded in the offline app icon asset. Its 1024px WebP payload is hash-checked in the iOS icon render script and rendered as a full-bleed opaque PNG. Only corner preparation and resizing/compression were applied for native packaging.

Correctness checks cover the real shot engine, section transitions, reward cadence, connected board geometry and adjustable presentation. These are deterministic automated checks, not human playtesting or measured difficulty claims.
