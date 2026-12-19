// Version 1 of the deterministic, finite Expedition flow director.
// No dependence on wall-clock time, player score, or mutable board after generation.
export const FLOW_VERSION = 1;
const key = (r, c) => r + ":" + c;
const ns = (r, c) => {
  const d = r % 2 ? 1 : -1;
  return [
    [r, c - 1],
    [r, c + 1],
    [r - 1, c],
    [r - 1, c + d],
    [r + 1, c],
    [r + 1, c + d],
  ].filter(([a, b]) => a >= 0 && b >= 0 && b < 9 - (a % 2));
};
export function flowSeed(seed, world, stage, salt = 0) {
  let x = (seed ^ Math.imul(world + 1, 0x9e3779b1) ^ Math.imul(stage, 0x85ebca6b) ^ salt) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  return (x ^ (x >>> 16)) >>> 0;
}
function rng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
function pick(items, random) {
  let total = items.reduce((sum, x) => sum + x[1], 0),
    p = random() * total;
  for (const [value, w] of items) {
    p -= w;
    if (p < 0) return value;
  }
  return items.at(-1)[0];
}
const profiles = [
  { name: "Lantern lattice", depth: [7, 7, 6, 7, 6, 7, 6, 7, 7] },
  { name: "Crystal teeth", depth: [8, 7, 6, 7, 8, 7, 6, 7, 8] },
  { name: "Foundry steps", depth: [6, 7, 8, 7, 6, 7, 8, 7, 6] },
  { name: "Windward pockets", depth: [8, 7, 6, 6, 7, 8, 7, 6, 7] },
  { name: "Astral mosaic", depth: [7, 8, 6, 7, 8, 7, 6, 8, 7] },
];
export function flowPlan(world, stage) {
  const i = Math.max(0, Math.min(4, stage - 1));
  return {
    batches: [4, 5, 5, 6, 6][i],
    interval: [5, 5, 4, 4, 4][i],
    lowWater: [28, 29, 30, 30, 30][i],
    name:
      (profiles[world]?.name || profiles[0].name) +
      " · " +
      ["Frontier", "Crossroads", "Deep pockets", "Last bastion", "Inner sanctum"][i],
    colors: world >= 3 ? 5 : 4,
    depth: i >= 2 ? 8 : 7,
  };
}
function group(board, r, c, color, seen) {
  const q = [[r, c]];
  let n = 0;
  while (q.length) {
    const [a, b] = q.pop(),
      k = key(a, b);
    if (seen.has(k) || board[k]?.color !== color) continue;
    seen.add(k);
    n++;
    q.push(...ns(a, b));
  }
  return n;
}
function paint(board, r, c, palette, random) {
  const options = [];
  for (const color of palette) {
    const seen = new Set();
    let size = 0,
      adjacent = 0;
    for (const [a, b] of ns(r, c))
      if (board[key(a, b)]?.color === color) {
        adjacent++;
        size += group(board, a, b, color, seen);
      }
    if (size >= 5) continue;
    const weight = size === 0 ? 1.35 : size === 1 ? 5.4 : size === 2 ? 3.8 : size === 3 ? 1.8 : 0.6;
    options.push([color, weight / (1 + Math.max(0, adjacent - 1) * 0.2)]);
  }
  // Row-major or reverse row-major filling has at most three colored neighbors;
  // four or five colors always leave at least one choice below the group cap.
  if (!options.length) throw Error("No admissible flow color");
  const color = pick(options, random);
  board[key(r, c)] = { r, c, color, type: "normal" };
}

// Versioned silhouette grammar: each realm has four authored frontiers and
// modest internal pockets. Color growth and the finite feed stay in v1.
const silhouettes = [
  [
    [
      "Lantern arches",
      "Three archways beneath the canopy",
      [7, 7, 6, 5, 6, 7, 7, 6, 7],
      [
        [4, 2],
        [4, 5],
      ],
    ],
    [
      "Twin groves",
      "Two leafy lobes with an open center",
      [7, 7, 7, 6, 5, 6, 7, 7, 7],
      [
        [3, 3],
        [3, 4],
        [4, 6],
      ],
    ],
    [
      "Root bridges",
      "Hanging bridges and root pockets",
      [8, 7, 6, 8, 7, 8, 6, 7, 8],
      [
        [4, 1],
        [4, 4],
        [4, 7],
      ],
    ],
    [
      "Canopy crown",
      "A broad crown with three hanging tips",
      [7, 8, 7, 6, 8, 6, 7, 8, 7],
      [
        [3, 2],
        [4, 4],
        [3, 6],
      ],
    ],
  ],
  [
    [
      "Crystal teeth",
      "Staggered icicle peaks",
      [7, 5, 7, 6, 7, 5, 7, 6, 7],
      [
        [3, 1],
        [4, 5],
      ],
    ],
    [
      "Icefall",
      "Descending crystal steps",
      [7, 7, 6, 6, 5, 6, 7, 7, 7],
      [
        [3, 2],
        [4, 6],
        [3, 7],
      ],
    ],
    [
      "Frozen cathedral",
      "Tall outer spires and a central pillar",
      [8, 8, 6, 6, 8, 6, 6, 8, 8],
      [
        [4, 2],
        [4, 5],
        [3, 4],
      ],
    ],
    [
      "Glacial fissure",
      "Uneven flanks around a deep rift",
      [8, 7, 8, 6, 5, 6, 8, 7, 8],
      [
        [3, 1],
        [4, 3],
        [3, 7],
      ],
    ],
  ],
  [
    [
      "Foundry staircase",
      "Stepped furnace chambers",
      [5, 6, 7, 7, 6, 5, 6, 7, 7],
      [
        [3, 2],
        [4, 6],
      ],
    ],
    [
      "Furnace jaws",
      "Alternating raised and recessed supports",
      [7, 6, 5, 7, 7, 7, 5, 6, 7],
      [
        [3, 1],
        [3, 5],
        [4, 7],
      ],
    ],
    [
      "Anvil galleries",
      "Offset mechanical chambers",
      [8, 8, 7, 6, 8, 7, 6, 7, 8],
      [
        [4, 1],
        [4, 4],
        [3, 6],
      ],
    ],
    [
      "Molten rampart",
      "A heavy wall with asymmetric steps",
      [8, 7, 6, 7, 8, 8, 7, 6, 5],
      [
        [3, 2],
        [3, 5],
        [4, 7],
      ],
    ],
  ],
  [
    [
      "Windward shelves",
      "Asymmetric ledges from the windward wall",
      [7, 7, 6, 5, 5, 6, 7, 7, 6],
      [
        [3, 1],
        [4, 6],
      ],
    ],
    [
      "Cloud bridge",
      "A shallow middle flanked by heavy shelves",
      [7, 6, 6, 5, 6, 7, 7, 7, 7],
      [
        [3, 2],
        [4, 5],
        [3, 7],
      ],
    ],
    [
      "Storm sails",
      "Three tilted sails along the ceiling",
      [8, 7, 5, 7, 8, 7, 6, 8, 7],
      [
        [4, 1],
        [3, 4],
        [4, 6],
      ],
    ],
    [
      "Thunderhead",
      "A high asymmetric wavefront",
      [6, 7, 8, 8, 7, 6, 7, 8, 8],
      [
        [3, 1],
        [4, 4],
        [4, 7],
      ],
    ],
  ],
  [
    [
      "Astral crescent",
      "A crescent-shaped lower edge",
      [7, 6, 5, 5, 6, 7, 7, 7, 6],
      [
        [3, 2],
        [4, 5],
      ],
    ],
    [
      "Star mosaic",
      "Offset small apertures and hanging clusters",
      [7, 5, 7, 6, 7, 6, 7, 7, 6],
      [
        [3, 1],
        [4, 3],
        [3, 6],
      ],
    ],
    [
      "Eclipse gate",
      "Deep edges framing a broken arch",
      [8, 8, 7, 5, 6, 5, 7, 8, 8],
      [
        [3, 2],
        [4, 4],
        [3, 6],
      ],
    ],
    [
      "Citadel lattice",
      "A dense crown with diagonal windows",
      [8, 7, 8, 7, 6, 8, 7, 8, 6],
      [
        [4, 1],
        [3, 3],
        [4, 6],
      ],
    ],
  ],
];
export function formationPlan(world, stage) {
  const [name, identity, depth, pockets] =
    silhouettes[world]?.[Math.max(0, Math.min(3, stage - 1))] || silhouettes[0][0];
  return { name, identity, depth: depth.slice(), pockets: pockets.map((p) => p.slice()) };
}
function shapedOpening(seed, world, stage, palette, attempt) {
  const plan = flowPlan(world, stage),
    shape = formationPlan(world, stage),
    random = rng(flowSeed(seed, world, stage, 0x7e1a0000 + attempt));
  const mirror = random() < 0.5,
    depth = shape.depth.map((d) => Math.min(plan.depth, d)),
    notch = new Set(shape.pockets.map(([r, c]) => key(r, c)));
  // One small seed-specific notch or extension, never a wholesale rotation of
  // the realm's authored silhouette. Keep the two roof rows completely intact.
  const tip = Math.floor(random() * 9);
  depth[tip] = Math.max(5, Math.min(plan.depth, depth[tip] + (random() < 0.5 ? -1 : 1)));
  const board = {};
  for (let r = 0; r < plan.depth; r++)
    for (let c = 0; c < 9 - (r % 2); c++) {
      const col = mirror ? 8 - (r % 2) - c : c;
      if (r >= depth[col] || notch.has(key(r, col))) continue;
      // Each new cell must touch an already connected cell, so internal pockets
      // can never produce an initially floating piece.
      if (r > 0 && !ns(r, c).some(([a, b]) => board[key(a, b)])) continue;
      paint(board, r, c, palette, random);
    }
  return board;
}

export function openingBoard(seed, world, stage, palette, attempt = 0, formationRules = 1) {
  if (formationRules === 2) return shapedOpening(seed, world, stage, palette, attempt);
  const plan = flowPlan(world, stage),
    random = rng(flowSeed(seed, world, stage, 0x1a2b3c4d + attempt)),
    base = profiles[world]?.depth || profiles[0].depth,
    mirror = random() < 0.5,
    rotation = Math.floor(random() * 9),
    depth = Array.from({ length: 9 }, (_, c) =>
      Math.min(
        plan.depth,
        Math.max(
          5,
          base[((mirror ? 8 - c : c) + rotation) % 9] +
            (stage >= 3 ? 1 : 0) -
            (random() < 0.18 ? 1 : 0) -
            (stage === 2 && Math.abs(c - 3) <= 1 ? 1 : 0) -
            (stage === 4 && [1, 4, 7].includes(c) ? 1 : 0)
        )
      )
    );
  const board = {};
  for (let r = 0; r < plan.depth; r++)
    for (let c = 0; c < 9 - (r % 2); c++) {
      if (r >= depth[c]) continue;
      if (r >= 5 && r < depth[c] - 1 && c > 0 && c < 8 - (r % 2) && random() < 0.12) continue;
      paint(board, r, c, palette, random);
    }
  // Dense upper layers provide redundant anchors; discard any isolated tip
  // created by a notch rather than starting with a floating bubble.
  const attached = new Set(),
    q = Object.values(board).filter((b) => b.r === 0);
  while (q.length) {
    const b = q.pop(),
      k = key(b.r, b.c);
    if (attached.has(k)) continue;
    attached.add(k);
    for (const [r, c] of ns(b.r, b.c)) {
      const next = board[key(r, c)];
      if (next && !attached.has(key(r, c))) q.push(next);
    }
  }
  for (const k of Object.keys(board)) if (!attached.has(k)) delete board[k];
  return board;
}
export function reserveRows(seed, world, stage, palette, opening) {
  const plan = flowPlan(world, stage),
    random = rng(flowSeed(seed, world, stage, 0x42d0f91a));
  let virtual = structuredClone(opening),
    reserve = [];
  for (let i = 0; i < plan.batches; i++) {
    const shifted = {};
    for (const b of Object.values(virtual)) shifted[key(b.r + 2, b.c)] = { ...b, r: b.r + 2 };
    virtual = shifted;
    // The rows are authored against the already-committed seam, in bottom-up order.
    for (let r = 1; r >= 0; r--)
      for (let c = 0; c < 9 - (r % 2); c++) paint(virtual, r, c, palette, random);
    const pair = Object.values(virtual)
      .filter((b) => b.r < 2)
      .sort((a, b) => a.r - b.r || a.c - b.c)
      .map((b) => ({ ...b }));
    if (stage >= 2 && i % 2 === 1) {
      const col = Math.floor(random() * 8),
        b = pair.find((b) => b.r === 1 && b.c === col);
      if (b) b.type = ["magnet", "ice", "armor", "charge", "prism"][world];
    }
    reserve.push(pair);
  }
  return reserve;
}
export function drawFlowColor(s, surface, palette, avoid = null, preferMatch = false) {
  let entries = palette.filter((c) => surface.counts[c] > 0);
  if (preferMatch && entries.some((c) => surface.matches[c] > 0))
    entries = entries.filter((c) => surface.matches[c] > 0);
  if (preferMatch && entries.some((c) => c !== avoid)) entries = entries.filter((c) => c !== avoid);
  if (!entries.length)
    entries = palette.filter((c) => Object.values(s.board).some((b) => b.color === c));
  if (!entries.length) entries = palette.slice();
  const recent = s.flowRecent || [],
    last = recent.at(-1);
  s.flowAmmoSeed = (Math.imul(s.flowAmmoSeed >>> 0, 1664525) + 1013904223) >>> 0;
  const color = pick(
    entries.map((c) => [
      c,
      (surface.matches[c] > 0 ? 2.2 : 1) *
        (entries.length > 1 && c === avoid ? 0.38 : 1) *
        (entries.length > 1 && last === c ? 0.62 : 1) *
        (recent.filter((v) => v === c).length >= 2 && entries.length > 1 ? 0.55 : 1),
    ]),
    () => s.flowAmmoSeed / 4294967296
  );
  s.flowRecent = [...recent.slice(-3), color];
  return color;
}
export function flowGroupStats(board) {
  const seen = new Set(),
    groups = [];
  for (const b of Object.values(board)) {
    const n = group(board, b.r, b.c, b.color, seen);
    if (n) groups.push(n);
  }
  return {
    count: Object.keys(board).length,
    groups,
    largest: Math.max(0, ...groups),
    smallShare:
      groups.filter((n) => n >= 2 && n <= 4).reduce((a, b) => a + b, 0) /
      Math.max(1, Object.keys(board).length),
  };
}
