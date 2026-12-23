// Original deterministic instrumental arrangements. All notes and preview renders use the same score.
import { soundtrack } from "./score.mjs";
const TAU = Math.PI * 2,
  clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  hz = (n) => 440 * 2 ** ((n - 69) / 12);
const configs = {
  camp: ["harp", "strings", "flute", "cello", "wood", 0.13, 0],
  bloomwood: ["flute", "strings", "harp", "cello", "wood", 0.2, 0],
  frostpeak: ["celeste", "strings", "harp", "cello", "glass", 0.11, 0],
  cinderforge: ["horn", "strings", "pizz", "cello", "drum", 0.26, 0],
  "storm-isles": ["flute", "strings", "pizz", "cello", "drum", 0.28, 0],
  "void-citadel": ["celeste", "choir", "harp", "cello", "glass", 0.12, 0],
  popocalypse: ["horn", "strings", "pizz", "cello", "drum", 0.34, 1],
  boss: ["horn", "choir", "pizz", "cello", "drum", 0.34, 1],
  "guardian-thorn": ["flute", "strings", "harp", "cello", "wood", 0.25, 1],
  "guardian-slime": ["pizz", "strings", "celeste", "cello", "wood", 0.22, 1],
  "guardian-kraken": ["flute", "choir", "harp", "cello", "wood", 0.24, 1],
  "guardian-snow": ["horn", "strings", "celeste", "cello", "glass", 0.23, 1],
  "guardian-dragon": ["horn", "choir", "harp", "cello", "drum", 0.3, 1],
  "guardian-forge": ["horn", "strings", "pizz", "cello", "drum", 0.35, 1],
  "guardian-golem": ["celeste", "strings", "pizz", "cello", "wood", 0.32, 1],
  "guardian-manta": ["flute", "strings", "harp", "cello", "glass", 0.19, 1],
  "guardian-roc": ["horn", "strings", "flute", "cello", "drum", 0.33, 1],
  "guardian-mirror": ["celeste", "choir", "harp", "cello", "glass", 0.23, 1],
  "guardian-sorcerer": ["horn", "choir", "celeste", "cello", "drum", 0.28, 1],
};
// Each guardian uses a bespoke harmonic arc, rather than the same eight-bar progression.
const changes = {
  "guardian-thorn": [
    [0, 3, 7],
    [5, 8, 12],
    [3, 7, 10],
    [7, 10, 14],
    [8, 12, 15],
    [3, 7, 10],
    [5, 8, 12],
    [7, 11, 14],
  ],
  "guardian-slime": [
    [0, 3, 7],
    [7, 10, 14],
    [5, 9, 12],
    [0, 3, 7],
    [3, 7, 10],
    [2, 5, 9],
    [5, 9, 12],
    [7, 11, 14],
  ],
  "guardian-kraken": [
    [0, 3, 7],
    [8, 12, 15],
    [3, 7, 10],
    [10, 14, 17],
    [5, 8, 12],
    [0, 3, 7],
    [2, 5, 9],
    [7, 11, 14],
  ],
  "guardian-snow": [
    [0, 3, 7],
    [8, 12, 15],
    [5, 8, 12],
    [3, 7, 10],
    [0, 3, 7],
    [10, 14, 17],
    [8, 12, 15],
    [7, 10, 14],
  ],
  "guardian-dragon": [
    [0, 3, 7],
    [1, 5, 8],
    [8, 12, 15],
    [7, 10, 14],
    [0, 3, 7],
    [5, 8, 12],
    [1, 5, 8],
    [7, 11, 14],
  ],
  "guardian-forge": [
    [0, 3, 7],
    [10, 13, 17],
    [5, 8, 12],
    [7, 10, 14],
    [0, 3, 7],
    [6, 10, 13],
    [5, 8, 12],
    [7, 11, 14],
  ],
  "guardian-golem": [
    [0, 3, 6],
    [3, 6, 10],
    [6, 10, 13],
    [0, 3, 7],
    [5, 8, 12],
    [3, 6, 10],
    [1, 5, 8],
    [7, 11, 14],
  ],
  "guardian-manta": [
    [0, 4, 7],
    [5, 9, 12],
    [2, 5, 9],
    [7, 11, 14],
    [9, 12, 16],
    [5, 9, 12],
    [2, 5, 9],
    [7, 11, 14],
  ],
  "guardian-roc": [
    [0, 4, 7],
    [7, 11, 14],
    [9, 12, 16],
    [5, 9, 12],
    [2, 5, 9],
    [5, 9, 12],
    [7, 11, 14],
    [0, 4, 7],
  ],
  "guardian-mirror": [
    [0, 3, 7],
    [1, 5, 8],
    [6, 10, 13],
    [8, 12, 15],
    [0, 3, 7],
    [3, 7, 10],
    [1, 5, 8],
    [7, 11, 14],
  ],
  "guardian-sorcerer": [
    [0, 3, 7],
    [6, 10, 13],
    [1, 5, 8],
    [7, 11, 14],
    [0, 3, 7],
    [8, 12, 15],
    [5, 8, 12],
    [7, 11, 14],
  ],
};
export const instrumentIds = Object.freeze([
  "harp",
  "pizz",
  "flute",
  "celeste",
  "strings",
  "cello",
  "horn",
  "choir",
  "wood",
  "glass",
  "drum",
]);
const nearest = (note, chord) => {
  let best = note,
    err = 99;
  for (const v of chord)
    for (let o = -2; o <= 3; o++) {
      const n = v + 12 * o,
        e = Math.abs(n - note);
      if (e < err) {
        err = e;
        best = n;
      }
    }
  return best;
};
export function arrange(scene, step, intensity = 0) {
  const cfg = configs[scene] || configs.camp,
    s = soundtrack[scene] || soundtrack.camp,
    level = clamp(intensity),
    [lead, pad, arp, bass, drum, power, boss] = cfg,
    i = ((step % 64) + 64) % 64,
    bar = Math.floor(i / 8),
    beat = i % 8,
    d = 30 / s.bpm,
    chord = (changes[scene] || s.chords)[bar],
    notes = [];
  const note = (instrument, midi, duration, gain, pan = 0, delay = 0) =>
    notes.push({
      instrument,
      frequency: hz(midi),
      duration: Math.max(0.09, Math.min(3.5, duration)),
      gain: clamp(gain, 0, 0.2),
      pan: clamp(pan, -0.8, 0.8),
      delay,
    });
  const melody = s.melody[bar * 4 + Math.floor(beat / 2)],
    strong = beat === 0 || beat === 4,
    m = strong ? nearest(melody, chord) : melody;
  // Space between phrases makes the tune feel phrased rather than a stream of metronomic beeps.
  if (
    (beat % 2 === 0 && !(beat === 6 && bar % 4 === 3)) ||
    (boss && level > 0.66 && beat === 7 && bar % 2 === 0)
  ) {
    const sustain = lead === "flute" || lead === "horn" ? 1.72 : 2.2;
    note(
      lead,
      s.root + m + (lead === "horn" && s.root < 52 ? 12 : 0),
      d * sustain,
      (0.086 + level * 0.024) * (strong ? 1 : 0.84),
      -0.13,
      0.004
    );
  }
  if (beat === 0 || beat === 4) {
    const root = s.root - 12 + (beat === 0 ? chord[0] : chord[2] - 12);
    note(bass, Math.max(31, root), d * (boss ? 3.2 : 3.75), 0.065 + level * 0.02, 0.04);
  }
  if (beat === 0) {
    for (let k = 0; k < 3; k++)
      note(
        pad,
        s.root + chord[k] + (s.root < 55 ? 12 : 0),
        d * 7.9,
        0.022 + level * 0.012,
        [-0.42, 0, 0.42][k],
        k * 0.012
      );
  }
  const rhythmic = beat === 1 || beat === 3 || beat === 6 || (boss && level > 0.5 && beat === 5);
  if (rhythmic) {
    const k = [0, 2, 1, 2, 0, 1, 2, 1][beat];
    note(arp, s.root + chord[k] + 12, d * 1.65, 0.042 + level * 0.02, 0.3, 0.01);
  }
  if (beat === 2 && bar % 2 === 1)
    note(lead, s.root + nearest(melody - 5, chord), d * 1.9, 0.023 + level * 0.01, 0.42, 0.045);
  if ((boss || level > 0.38) && (beat === 0 || beat === 4 || (beat === 7 && bar % 2 === 1)))
    note(
      drum,
      drum === "glass" ? 72 : drum === "wood" ? 50 : 35,
      d * 0.9,
      (power + level * 0.15) * 0.18,
      beat === 4 ? 0.18 : -0.08
    );
  if ((boss || level > 0.56) && (beat === 3 || beat === 7))
    note("wood", 57, d * 0.45, 0.022 + level * 0.025, -0.2);
  // Answer the melody in the world's own timbre as pressure builds.
  if (scene !== "camp" && level > 0.62 && (beat === 5 || beat === 7)) {
    const k = beat === 5 ? 1 : 2;
    note(
      boss ? "horn" : arp,
      s.root + chord[k] + (boss ? 0 : 12),
      d * 0.86,
      (level - 0.6) * 0.091,
      -0.34,
      0.02
    );
  }
  return { seconds: d, notes };
}
// Original timbres, rendered as short instrument samples instead of oscillator beeps.
// Tables are shared; note envelopes, vibrato, breath, detuned string voices, and modal resonance are synthesized.
const partials = {
    harp: [1, 0.58, 0.34, 0.2, 0.12, 0.07, 0.03],
    pizz: [1, 0.46, 0.28, 0.18, 0.1, 0.05],
    flute: [1, 0.13, 0.16, 0.035, 0.025],
    celeste: [1, 0.12, 0.13, 0.025, 0.01],
    strings: [1, 0.66, 0.39, 0.27, 0.19, 0.12, 0.08, 0.05],
    cello: [1, 0.62, 0.4, 0.23, 0.17, 0.08, 0.06],
    horn: [1, 0.44, 0.31, 0.18, 0.09, 0.045],
    choir: [1, 0.23, 0.4, 0.12, 0.09, 0.03],
  },
  tableSize = 2048,
  tables = {};
function table(id) {
  if (tables[id]) return tables[id];
  const a = partials[id] || partials.harp,
    t = new Float32Array(tableSize);
  const norm = a.reduce((s, v) => s + Math.abs(v), 0);
  for (let i = 0; i < tableSize; i++) {
    let v = 0;
    for (let j = 0; j < a.length; j++) v += a[j] * Math.sin((TAU * i * (j + 1)) / tableSize);
    t[i] = v / norm;
  }
  return (tables[id] = t);
}
function lookup(a, p) {
  const x = (((p % 1) + 1) % 1) * tableSize,
    i = Math.floor(x),
    f = x - i;
  return a[i] * (1 - f) + a[(i + 1) % tableSize] * f;
}
export function renderInstrument(id, frequency, duration, sampleRate = 22050) {
  const f = clamp(frequency, 28, 2400),
    dur = clamp(duration, 0.09, 3.5),
    n = Math.ceil(dur * sampleRate),
    out = new Float32Array(n),
    wave = table(id),
    pluck = ["harp", "pizz", "celeste"].includes(id),
    perc = ["wood", "glass", "drum"].includes(id),
    bow = ["strings", "cello", "choir"].includes(id);
  const attack = perc
      ? 0.003
      : pluck
        ? 0.008
        : id === "horn"
          ? 0.065
          : id === "flute"
            ? 0.05
            : 0.11,
    release = perc
      ? Math.min(0.12, dur * 0.5)
      : pluck
        ? Math.min(0.16, dur * 0.35)
        : Math.min(0.2, dur * 0.32);
  let phase = 0,
    phase2 = 0,
    seed = 1234567,
    lp = 0,
    prev = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate,
      u = t / dur,
      env = Math.min(1, t / attack) * Math.min(1, (dur - t) / release);
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const noise = seed / 2147483648 - 1;
    lp = lp * 0.88 + noise * 0.12;
    const high = noise - lp;
    const vib =
      pluck || perc
        ? 0
        : (1 - Math.exp(-t * 5)) *
          Math.sin(TAU * (id === "flute" ? 5.6 : 4.8) * t) *
          (id === "choir" ? 0.003 : 0.005);
    phase += (f * (1 + vib)) / sampleRate;
    phase2 += (f * (1.0038 - vib * 0.3)) / sampleRate;
    let value;
    if (perc) {
      const e = Math.exp(-t * (id === "drum" ? 12 : 20));
      value =
        id === "drum"
          ? 0.78 *
              Math.sin(TAU * (f * 0.82 * t + (35 * (1 - Math.exp(-t * 45))) / 45)) *
              Math.exp(-t * 9) +
            0.18 * lp * e
          : id === "glass"
            ? (0.47 * Math.sin(TAU * f * 2.01 * t) +
                0.26 * Math.sin(TAU * f * 3.17 * t) +
                0.14 * Math.sin(TAU * f * 4.22 * t)) *
                Math.exp(-t * 7) +
              high * 0.05 * e
            : (0.52 * Math.sin(TAU * f * 1.17 * t) + 0.26 * Math.sin(TAU * f * 2.61 * t)) *
                Math.exp(-t * 19) +
              0.24 * high * e;
    } else if (pluck) {
      const decay = Math.exp(-t * (id === "pizz" ? 6.1 : id === "celeste" ? 2.5 : 3.4)),
        bright = Math.exp(-t * 11);
      value =
        (lookup(wave, phase) * (0.5 + 0.5 * bright) +
          Math.sin(TAU * phase) * (0.48 - 0.2 * bright) +
          0.13 * Math.sin(TAU * phase * 2.003) * bright) *
          decay +
        (id === "celeste"
          ? 0.13 * Math.sin(TAU * phase * 3.98) * Math.exp(-t * 4)
          : high * 0.025 * bright);
    } else {
      value =
        lookup(wave, phase) * 0.74 +
        (bow ? lookup(wave, phase2) * 0.21 : Math.sin(TAU * phase2) * 0.16) +
        (id === "flute" ? high * 0.032 : bow ? lp * 0.022 : high * 0.013);
      value *= 0.92 + 0.08 * Math.sin(TAU * 3.6 * t + 0.4);
    }
    // A gentle DC blocker, no abrupt sample edge or clipped peak.
    const y = value * env * 0.72;
    out[i] = clamp(y - prev * 0.035, -0.92, 0.92);
    prev = y;
  }
  out[0] = out[n - 1] = 0;
  return out;
}
