// Individually shaped original effects: liquid transients, glass resonances, percussion and musical cues.
const TAU = 2 * Math.PI,
  clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export function renderEffect(id, recipe, sampleRate = 22050) {
  const [duration, start, end, body, noiseAmount] = recipe,
    n = Math.ceil(duration * sampleRate),
    data = new Float32Array(n);
  let seed = 19271,
    phase = 0,
    low = 0;
  const bell = (t, f, decay = 8) => Math.sin(TAU * f * t) * Math.exp(-Math.max(0, t) * decay);
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate,
      u = t / duration,
      fade =
        Math.min(1, t / 0.003) * Math.min(1, (duration - t) / Math.min(0.045, duration * 0.35));
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const noise = seed / 2147483648 - 1;
    low = low * 0.83 + noise * 0.17;
    const high = noise - low;
    const f = start * Math.pow(end / start, u);
    phase += (TAU * f) / sampleRate;
    let v = 0;
    if (id === "pop") {
      const snap = Math.exp(-t * 95),
        liquid = Math.exp(-t * 24);
      v =
        0.58 * Math.sin(phase) * liquid +
        0.16 * Math.sin(phase * 1.52) * liquid +
        0.16 * high * snap;
    } else if (id === "drop" || id === "land") {
      v =
        0.58 * Math.sin(phase) * Math.exp(-t * (id === "land" ? 40 : 14)) +
        0.16 * low * Math.exp(-t * 13) +
        0.075 * high * Math.exp(-t * 42);
    } else if (id === "launch" || id === "swap" || id === "click") {
      v =
        0.35 * Math.sin(phase) * Math.exp(-t * 15) +
        0.12 * Math.sin(phase * 2.05) * Math.exp(-t * 25) +
        high * 0.12 * Math.sin(Math.PI * u) ** 2;
    } else if (["crack", "shatter", "frost", "bank", "glass"].includes(id)) {
      const a = id === "bank" ? 890 : id === "frost" ? 1350 : 1050;
      v =
        0.22 * bell(t, a, 11) +
        0.16 * bell(t, a * 1.414, 16) +
        0.12 * bell(t, a * 2.12, 18) +
        high * (id === "shatter" ? 0.31 : id === "crack" ? 0.25 : 0.08) * Math.exp(-t * 17);
    } else if (["bomb", "rumble", "guardian", "forge", "wood"].includes(id)) {
      v =
        0.48 * Math.sin(phase) * Math.exp(-t * 7) +
        0.18 * bell(t, start * 2.13, 14) +
        0.12 * low * Math.exp(-t * 6) +
        high * (id === "forge" ? 0.12 : 0.07) * Math.exp(-t * 19);
      if (id === "forge") v += 0.1 * bell(t, 370, 8) + 0.07 * bell(t, 584, 13);
    } else if (["charge", "magnet", "wind"].includes(id)) {
      v =
        0.25 * Math.sin(phase + 0.6 * Math.sin(TAU * 19 * t)) * Math.sin(Math.PI * u) +
        0.2 * high * Math.sin(Math.PI * u) ** 1.5 +
        0.12 * low * Math.exp(-t * 7);
    } else if (["reward", "win", "loss", "chime", "prism", "void"].includes(id)) {
      const tones =
        id === "loss"
          ? [1, 0.84, 0.667]
          : id === "void"
            ? [1, 1.189, 1.414]
            : id === "prism"
              ? [1, 1.498, 2]
              : [1, 1.26, 1.498, 2];
      const base =
        id === "loss" ? 392 : id === "void" ? 220 : id === "win" ? 523 : id === "prism" ? 659 : 587;
      for (let j = 0; j < tones.length; j++) {
        const dt = t - j * duration * 0.115;
        if (dt < 0) continue;
        const a = Math.min(1, dt / 0.009);
        v +=
          a *
          (0.21 * bell(dt, base * tones[j], 5.7) +
            0.075 * bell(dt, base * tones[j] * 2.01, 13) +
            0.03 * bell(dt, base * tones[j] * 3.99, 19));
      }
    } else v = body * Math.sin(phase) * Math.exp(-t * 10) + noiseAmount * high * Math.exp(-t * 13);
    data[i] = clamp(v * fade, -0.94, 0.94);
  }
  data[0] = data[n - 1] = 0;
  return data;
}
