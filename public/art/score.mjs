// Original compositions: eight base scenes plus ten guardian-specific eight-bar motifs.
import { renderEffect } from "./sound-design.mjs";
const guardianThemes = {
  "guardian-thorn": {
    bpm: 114,
    root: 57,
    chords: [
      [0, 3, 7],
      [5, 8, 12],
      [0, 3, 7],
      [7, 10, 14],
      [8, 12, 15],
      [5, 8, 12],
      [1, 5, 8],
      [7, 11, 14],
    ],
    melody: [
      0, 3, 7, 12, 10, 7, 5, 3, 2, 3, 7, 14, 10, 7, 7, 3, 3, 5, 7, 10, 12, 7, 3, 0, 5, 8, 12, 17,
      10, 7, 5, 3,
    ],
  },
  "guardian-slime": {
    bpm: 102,
    root: 60,
    chords: [
      [0, 3, 7],
      [5, 8, 12],
      [0, 3, 7],
      [7, 10, 14],
      [8, 12, 15],
      [5, 8, 12],
      [1, 5, 8],
      [7, 11, 14],
    ],
    melody: [
      0, 7, 3, 10, 5, 9, 7, 3, 2, 7, 3, 12, 5, 9, 9, 3, 3, 7, 9, 5, 10, 3, 7, 0, 5, 12, 8, 15, 5, 9,
      7, 3,
    ],
  },
  "guardian-kraken": {
    bpm: 94,
    root: 57,
    chords: [
      [0, 3, 7],
      [8, 12, 15],
      [3, 7, 10],
      [10, 14, 17],
      [5, 8, 12],
      [0, 3, 7],
      [2, 5, 9],
      [7, 11, 14],
    ],
    melody: [
      0, 7, 12, 10, 8, 12, 15, 12, 7, 3, 7, 10, 14, 10, 7, 5, 8, 5, 12, 8, 7, 3, 0, 3, 5, 9, 14, 9,
      11, 7, 5, 2,
    ],
  },
  "guardian-snow": {
    bpm: 90,
    root: 63,
    chords: [
      [0, 3, 7],
      [5, 8, 12],
      [0, 3, 7],
      [7, 10, 14],
      [8, 12, 15],
      [5, 8, 12],
      [1, 5, 8],
      [7, 11, 14],
    ],
    melody: [
      12, 8, 7, 3, 15, 12, 7, 0, 14, 8, 7, 5, 15, 12, 9, 0, 0, 7, 12, 15, 3, 7, 8, 12, 17, 13, 12,
      8, 15, 12, 7, 0,
    ],
  },
  "guardian-dragon": {
    bpm: 106,
    root: 57,
    chords: [
      [0, 3, 7],
      [5, 8, 12],
      [0, 3, 7],
      [7, 10, 14],
      [8, 12, 15],
      [5, 8, 12],
      [1, 5, 8],
      [7, 11, 14],
    ],
    melody: [
      0, 7, 10, 15, 12, 10, 7, 3, 2, 7, 10, 17, 12, 10, 9, 3, 3, 7, 10, 12, 15, 10, 7, 0, 5, 12, 15,
      20, 12, 10, 7, 3,
    ],
  },
  "guardian-forge": {
    bpm: 126,
    root: 48,
    chords: [
      [0, 3, 7],
      [5, 8, 12],
      [0, 3, 7],
      [7, 10, 14],
      [8, 12, 15],
      [5, 8, 12],
      [1, 5, 8],
      [7, 11, 14],
    ],
    melody: [
      0, 7, 10, 13, 7, 10, 15, 12, 2, 7, 10, 15, 7, 10, 17, 12, 12, 15, 10, 7, 13, 10, 7, 0, 5, 12,
      15, 18, 7, 10, 15, 12,
    ],
  },
  "guardian-golem": {
    bpm: 104,
    root: 50,
    chords: [
      [0, 3, 7],
      [5, 8, 12],
      [0, 3, 7],
      [7, 10, 14],
      [8, 12, 15],
      [5, 8, 12],
      [1, 5, 8],
      [7, 11, 14],
    ],
    melody: [
      0, 3, 6, 7, 10, 7, 6, 3, 2, 3, 6, 9, 10, 7, 8, 3, 3, 6, 7, 10, 7, 6, 3, 0, 5, 8, 11, 12, 10,
      7, 6, 3,
    ],
  },
  "guardian-manta": {
    bpm: 116,
    root: 62,
    chords: [
      [0, 3, 7],
      [5, 8, 12],
      [0, 3, 7],
      [7, 10, 14],
      [8, 12, 15],
      [5, 8, 12],
      [1, 5, 8],
      [7, 11, 14],
    ],
    melody: [
      7, 12, 16, 14, 9, 5, 9, 12, 9, 12, 16, 16, 9, 5, 11, 12, 12, 9, 5, 9, 14, 16, 12, 7, 12, 17,
      21, 19, 9, 5, 9, 12,
    ],
  },
  "guardian-roc": {
    bpm: 132,
    root: 55,
    chords: [
      [0, 3, 7],
      [5, 8, 12],
      [0, 3, 7],
      [7, 10, 14],
      [8, 12, 15],
      [5, 8, 12],
      [1, 5, 8],
      [7, 11, 14],
    ],
    melody: [
      7, 11, 14, 19, 16, 14, 11, 9, 9, 11, 14, 21, 16, 14, 13, 9, 9, 11, 14, 16, 19, 14, 11, 7, 12,
      16, 19, 24, 16, 14, 11, 9,
    ],
  },
  "guardian-mirror": {
    bpm: 94,
    root: 57,
    chords: [
      [0, 3, 7],
      [5, 8, 12],
      [0, 3, 7],
      [7, 10, 14],
      [8, 12, 15],
      [5, 8, 12],
      [1, 5, 8],
      [7, 11, 14],
    ],
    melody: [
      0, 7, 13, 17, 15, 13, 8, 5, 2, 7, 13, 19, 15, 13, 10, 5, 5, 8, 13, 15, 17, 13, 7, 0, 5, 12,
      18, 22, 15, 13, 8, 5,
    ],
  },
  "guardian-sorcerer": {
    bpm: 100,
    root: 45,
    chords: [
      [0, 3, 7],
      [5, 8, 12],
      [0, 3, 7],
      [7, 10, 14],
      [8, 12, 15],
      [5, 8, 12],
      [1, 5, 8],
      [7, 11, 14],
    ],
    melody: [
      0, 7, 10, 13, 15, 10, 8, 5, 2, 7, 10, 15, 15, 10, 10, 5, 5, 8, 10, 15, 13, 10, 7, 0, 5, 12,
      15, 18, 15, 10, 8, 5,
    ],
  },
};
export const soundtrack = Object.freeze({
  ...guardianThemes,
  camp: {
    bpm: 92,
    root: 60,
    chords: [
      [0, 4, 7],
      [5, 9, 12],
      [7, 11, 14],
      [0, 4, 7],
      [9, 12, 16],
      [5, 9, 12],
      [2, 5, 9],
      [7, 11, 14],
    ],
    melody: [
      7, 9, 12, 7, 9, 7, 4, 2, 7, 11, 14, 12, 11, 7, 4, 0, 4, 7, 9, 12, 9, 5, 7, 9, 5, 9, 12, 14,
      11, 7, 4, 2,
    ],
  },
  bloomwood: {
    bpm: 108,
    root: 62,
    chords: [
      [0, 4, 7],
      [7, 11, 14],
      [9, 12, 16],
      [5, 9, 12],
      [0, 4, 7],
      [2, 5, 9],
      [5, 9, 12],
      [7, 11, 14],
    ],
    melody: [
      4, 7, 9, 14, 12, 11, 7, 4, 0, 4, 7, 12, 9, 7, 5, 4, 2, 5, 9, 12, 14, 12, 9, 5, 7, 9, 14, 12,
      11, 9, 7, 2,
    ],
  },
  frostpeak: {
    bpm: 84,
    root: 69,
    chords: [
      [0, 3, 7],
      [8, 12, 15],
      [5, 8, 12],
      [7, 10, 14],
      [0, 3, 7],
      [3, 7, 10],
      [8, 12, 15],
      [7, 10, 14],
    ],
    melody: [
      12, 7, 3, 7, 15, 12, 8, 7, 12, 8, 5, 8, 14, 10, 7, 2, 3, 7, 12, 15, 10, 7, 3, 0, 8, 12, 17,
      15, 14, 10, 7, 2,
    ],
  },
  cinderforge: {
    bpm: 116,
    root: 53,
    chords: [
      [0, 3, 7],
      [5, 8, 12],
      [0, 3, 7],
      [7, 11, 14],
      [8, 12, 15],
      [5, 8, 12],
      [7, 11, 14],
      [0, 3, 7],
    ],
    melody: [
      0, 3, 7, 3, 5, 8, 12, 8, 3, 7, 10, 7, 11, 7, 14, 11, 8, 12, 15, 12, 5, 8, 12, 5, 7, 11, 14,
      17, 12, 7, 3, 0,
    ],
  },
  "storm-isles": {
    bpm: 124,
    root: 62,
    chords: [
      [0, 4, 7],
      [2, 5, 9],
      [5, 9, 12],
      [7, 11, 14],
      [9, 12, 16],
      [5, 9, 12],
      [2, 5, 9],
      [7, 11, 14],
    ],
    melody: [
      7, 12, 14, 16, 9, 14, 17, 14, 12, 9, 5, 9, 11, 14, 19, 16, 16, 14, 12, 9, 12, 17, 16, 12, 9,
      12, 14, 17, 19, 14, 11, 7,
    ],
  },
  "void-citadel": {
    bpm: 88,
    root: 57,
    chords: [
      [0, 3, 7],
      [1, 5, 8],
      [8, 12, 15],
      [7, 11, 14],
      [0, 3, 7],
      [5, 8, 12],
      [1, 5, 8],
      [7, 11, 14],
    ],
    melody: [
      0, 7, 10, 12, 13, 8, 5, 1, 8, 12, 15, 19, 14, 11, 7, 2, 3, 7, 12, 15, 12, 8, 5, 8, 13, 17, 13,
      8, 11, 14, 10, 7,
    ],
  },
  boss: {
    bpm: 132,
    root: 48,
    chords: [
      [0, 3, 7],
      [1, 5, 8],
      [0, 3, 7],
      [6, 10, 13],
      [5, 8, 12],
      [1, 5, 8],
      [7, 11, 14],
      [0, 3, 7],
    ],
    melody: [
      0, 7, 3, 7, 1, 8, 5, 8, 0, 7, 10, 12, 6, 13, 10, 13, 5, 12, 8, 12, 1, 8, 13, 17, 7, 11, 14,
      19, 12, 7, 3, 0,
    ],
  },
  popocalypse: {
    bpm: 138,
    root: 60,
    chords: [
      [0, 4, 7],
      [9, 12, 16],
      [5, 9, 12],
      [7, 11, 14],
      [0, 4, 7],
      [2, 5, 9],
      [5, 9, 12],
      [7, 11, 14],
    ],
    melody: [
      7, 12, 16, 19, 16, 12, 9, 16, 12, 17, 21, 17, 14, 19, 23, 19, 12, 16, 19, 24, 17, 14, 9, 14,
      12, 17, 21, 24, 23, 19, 14, 11,
    ],
  },
});
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
export function phrase(scene, step) {
  const s = soundtrack[scene] || soundtrack.camp,
    i = ((step % 64) + 64) % 64,
    bar = Math.floor(i / 8),
    beat = i % 8,
    theme = s.melody[(bar * 4 + Math.floor(beat / 2)) % s.melody.length],
    chord = s.chords[bar];
  return {
    seconds: 30 / s.bpm,
    lead: hz(s.root + theme + (beat % 2 ? 0 : 0)),
    bass: hz(s.root - 12 + chord[beat < 4 ? 0 : 2]),
    harmony: chord.map((n) => hz(s.root + n)),
    bar,
    beat,
  };
}
// Designed samples rendered once per context, not oscillator spam per pop.
const recipes = {
  launch: [0.16, 420, 145, 0.25, 0.06],
  bank: [0.11, 940, 350, 0.22, 0.035],
  land: [0.095, 180, 83, 0.34, 0.035],
  swap: [0.12, 380, 670, 0.16, 0.015],
  crack: [0.23, 440, 160, 0.18, 0.28],
  pop: [0.15, 760, 215, 0.4, 0.1],
  drop: [0.28, 520, 110, 0.3, 0.065],
  bomb: [0.4, 115, 33, 0.5, 0.32],
  charge: [0.24, 1300, 380, 0.23, 0.17],
  magnet: [0.32, 180, 730, 0.25, 0.06],
  prism: [0.36, 660, 1320, 0.22, 0.035],
  click: [0.08, 500, 320, 0.19, 0.02],
  guardian: [0.45, 110, 48, 0.55, 0.19],
  reward: [0.48, 523, 784, 0.3, 0.02],
  loss: [0.4, 370, 130, 0.28, 0.03],
  win: [0.6, 523, 1046, 0.28, 0.02],
  wood: [0.29, 370, 115, 0.29, 0.12],
  frost: [0.37, 1600, 590, 0.2, 0.1],
  forge: [0.37, 155, 45, 0.4, 0.2],
  wind: [0.34, 550, 190, 0.17, 0.26],
  void: [0.46, 190, 810, 0.22, 0.09],
  shatter: [0.34, 1100, 150, 0.26, 0.24],
  rumble: [0.42, 80, 29, 0.42, 0.18],
  chime: [0.52, 784, 1175, 0.26, 0.025],
};
export const effectNames = Object.freeze(Object.keys(recipes));
export function synthSample(id, sampleRate = 22050) {
  return renderEffect(id, recipes[id] || recipes.click, sampleRate);
}

export const guardianSound = Object.freeze({
  thorn: "wood",
  slime: "wood",
  kraken: "wind",
  snow: "frost",
  dragon: "frost",
  forge: "forge",
  golem: "forge",
  manta: "wind",
  roc: "charge",
  mirror: "prism",
  sorcerer: "void",
});
export const worldSound = Object.freeze({
  bloomwood: "wood",
  frostpeak: "frost",
  cinderforge: "forge",
  "storm-isles": "wind",
  "void-citadel": "void",
});
const guardianTone = Object.freeze({
  thorn: 0.91,
  slime: 1.18,
  kraken: 0.86,
  snow: 1.13,
  dragon: 0.77,
  forge: 0.78,
  golem: 1.16,
  manta: 1.07,
  roc: 0.93,
  mirror: 1.21,
  sorcerer: 0.81,
});
export function soundPlan(
  event,
  power = 1,
  { guardian, world, stage = 1, depth = 0, streak = 0 } = {}
) {
  const n = Math.max(1, Math.min(40, Number(power) || 1)),
    theme = guardianSound[guardian] || worldSound[world] || "guardian",
    tone = guardianTone[guardian] || 1,
    a = (id, rate, volume, delay = 0) => ({ id, rate, volume, delay });
  if (event === "evolve")
    return [
      a("prism", 0.82, 0.18),
      a("chime", 1, 0.19, 0.08),
      a("reward", 1.25, 0.17, 0.18),
      a("chime", 1.5, 0.13, 0.33),
    ];
  if (event === "purse")
    return [1, 1.25, 1.5, 2]
      .slice(0, n > 20 ? 4 : 2)
      .map((r, i) => a("click", r, 0.14, 0.12 + i * 0.058));
  if (event === "launch") return [a("launch", 1.25, 0.32), a("click", 1.1, 0.09)];
  if (event === "land") return [a("land", 1.25, 0.28)];
  if (event === "bank") return [a("bank", 1.28, 0.22)];
  if (event === "pop") {
    const count = Math.min(5, Math.max(2, Math.ceil(n / 2)));
    const rise = Math.min(5, Math.max(0, depth)) * 0.035 + Math.min(6, Math.max(0, streak)) * 0.014;
    const voices = Array.from({ length: count }, (_, i) =>
      a("pop", 1.06 + i * 0.07 + rise, 0.24 - i * 0.018, i * 0.016)
    );
    if (depth >= 2) voices.push(a("chime", 1 + rise, 0.12, 0.08), a("pop", 0.74, 0.11, 0.11));
    return voices;
  }
  if (event === "row") return [a("wind", 1.6, 0.16), a("land", 0.82, 0.17, 0.085)];
  if (event === "reveal")
    return [
      a(theme, 0.85 * tone, 0.34),
      a("rumble", 1, 0.17, 0.07),
      a(stage === 2 ? "shatter" : "chime", stage === 2 ? 1 : 0.9, 0.21, 0.24),
    ];
  if (event === "arrival") return [a(theme, 1.18, 0.14), a("chime", 1, 0.12, 0.11)];
  if (event === "boss")
    return [a(theme, 0.88 * tone * (stage === 2 ? 0.92 : 1), 0.4), a("guardian", 0.84, 0.17, 0.05)];
  if (event === "ward")
    return guardian
      ? [a("crack", 1, 0.29), a(theme, 1.35 * tone, 0.14, 0.035), a("shatter", 1.1, 0.12, 0.07)]
      : [a("crack", 1, 0.32), a("shatter", 1.1, 0.13, 0.03)];
  if (event === "counter")
    return [
      a(theme, 1.4 * tone, 0.22),
      a("chime", 1.18, 0.26, 0.07),
      a("reward", 1.13, 0.15, 0.16),
    ];
  if (event === "win" && guardian)
    return [
      a(theme, 0.68 * tone, 0.22),
      a("win", 1, 0.38, 0.08),
      a("chime", 1.1, 0.16, 0.3),
      a("reward", 1.2, 0.18, 0.47),
    ];
  if (event === "drop") {
    const out = Array.from({ length: Math.min(5, n) }, (_, i) =>
      a("drop", 1 - i * 0.075, 0.15, i * 0.045)
    );
    if (n >= 8) out.push(a("chime", 1.1, 0.18, 0.2));
    if (n >= 15) {
      out.push(
        a("rumble", 0.9, 0.16, 0.16),
        a("shatter", 0.85, 0.17, 0.3),
        a("pop", 1.26, 0.13, 0.4),
        a("chime", 1.25, 0.22, 0.51)
      );
    }
    if (n >= 25) out.push(a("win", 1.1, 0.21, 0.66));
    return out;
  }
  return null;
}
