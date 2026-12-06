# Arcade gameplay — 0.17

The former pressure mechanic only displaced the existing board. It now feeds two genuine staggered rows (17 bubbles) into every mode. The two-row step preserves hex parity, x positions, cell connections and marked objectives. The miss counter advances for unsuccessful shots, not matches or effective shell removal. Incoming colors are drawn from the living board, and their deterministic preview is the exact payload inserted when the allowance runs out. Normal pressure does not add an extra offset. A row arrival animates before input unlocks.

Launcher aim persists between shots, supports a lateral thumb drag, and uses the existing adjustable sensitivity and motion settings. Direct board taps and optional confirmation remain available. The arena is calmer and color-coded spheres have redrawn special cores and optional distinct color symbols.

Guardians have persistent portrait/health/attack HUDs, full entrance and phase announcements outside the introductory lesson, real ward objectives in the first two stages, and a final board clear. Their health follows objective completion across stages. Ten individual attack behaviors escalate with stage; warning rings show currently eligible targets, and attack effects show the actual changed cells. Destroyed wards animate toward the health HUD. The tutorial retains its shorter introduction.

World orbs use projectile contact geometry, consistent glass-and-metal art, one-use effects, impact feedback and links to the affected cells. Fire ignites and detonates bubbles even without a match, frost removes shells, forge makes an explosive shot, wind changes direction and mirror adapts the shot color. Visual feedback uses actual engine results.

Home and welcome no longer contain the app icon, which is retained as the native icon and web favicon. The home uses world artwork and a simpler title; menus have consistent sans-serif text, less decorative framing and more concise labels.

Rules version 5 changes the pressure mechanic consistently in all modes, including the seeded Daily Challenge. This is a correctness and gameplay pass, not a balance-tuning exercise. Artwork and effects are runtime-rendered; physical-device feel and human visual evaluation remain unverified.

Regression coverage includes exact preview/insertion equality, preserved objectives and adjacency, no new row on a successful match, fire orb contact, guardian ward damage and distinct attack behavior, and lateral aiming. The browser integration additionally exercises the new row insertion and guardian health on a phone-size viewport.
