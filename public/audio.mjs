import { chainBeat } from "./pacing.mjs";
import { impact } from "./native-haptics.mjs";
import { synthSample, soundPlan } from "./art/score.mjs";
import { arrange, renderInstrument } from "./art/orchestration.mjs";
import { mixProfile as MIX } from "./art/mix-profile.mjs";
let ctx = null,
  timer = null,
  step = 0,
  settings = { sound: true, music: true, haptics: true },
  scene = "camp",
  level = 0,
  target = 0,
  master = null,
  musicBus = null,
  fxBus = null,
  duckBus = null,
  sceneBus = null;
const hz = (n) => 440 * 2 ** ((n - 69) / 12),
  clamp = (n, a, b) => Math.max(a, Math.min(b, n));
function ensure() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = MIX.master;
      musicBus = ctx.createGain();
      fxBus = ctx.createGain();
      musicBus.gain.value = settings.music ? MIX.music : 0;
      fxBus.gain.value = settings.sound ? MIX.effects : 0;
      duckBus = ctx.createGain();
      duckBus.gain.value = 1;
      musicBus.connect(duckBus);
      duckBus.connect(master);
      if (ctx.createDelay) {
        for (const [delay, gain] of [
          [MIX.reflectionDelay, MIX.reflection],
          [MIX.reflectionDelay2, MIX.reflection2],
        ]) {
          const echo = ctx.createDelay(0.25),
            wet = ctx.createGain();
          echo.delayTime.value = delay;
          wet.gain.value = gain;
          duckBus.connect(echo);
          echo.connect(wet);
          wet.connect(master);
        }
      }
      fxBus.connect(master);
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = MIX.limiterThreshold;
      limiter.ratio.value = MIX.limiterRatio;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.16;
      master.connect(limiter);
      limiter.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  } catch {
    return null;
  }
}
const sampleCache = new Map(),
  noteCache = new Map();
let nextBeat = 0,
  playingVoices = 0,
  musicVoices = 0;
function sample(id, rate = 1, vol = 0.55, delay = 0, bus = fxBus) {
  if (!ctx || ctx.state !== "running" || playingVoices >= 20) return;
  let buffer = sampleCache.get(id);
  if (!buffer) {
    const data = synthSample(id);
    buffer = ctx.createBuffer(1, data.length, 22050);
    buffer.getChannelData(0).set(data);
    sampleCache.set(id, buffer);
  }
  const s = ctx.createBufferSource(),
    g = ctx.createGain();
  s.buffer = buffer;
  s.playbackRate.value = rate;
  g.gain.value = vol;
  s.connect(g);
  g.connect(bus);
  playingVoices++;
  s.onended = () => {
    playingVoices = Math.max(0, playingVoices - 1);
    s.disconnect();
    g.disconnect();
  };
  s.start(ctx.currentTime + delay);
}
export function intensityFor({ streak = 0, overdrive = 0, stage = 0, pressure = 0 } = {}) {
  return clamp(
    streak * 0.09 +
      overdrive * 0.035 +
      (stage > 0 ? 0.15 + stage * 0.09 : 0) +
      clamp(pressure, 0, 1) * 0.16,
    0,
    1
  );
}
export function setIntensity(data) {
  target = typeof data === "number" ? clamp(data, 0, 1) : intensityFor(data);
}
function currentSceneBus() {
  if (!sceneBus) {
    sceneBus = ctx.createGain();
    sceneBus.gain.value = 1;
    sceneBus.connect(musicBus);
  }
  return sceneBus;
}
export function setScene(next) {
  if (scene === next) return;
  const entering = next.startsWith("guardian-") && !scene.startsWith("guardian-");
  scene = next;
  step = 0;
  nextBeat = 0;
  if (sceneBus && ctx) {
    const old = sceneBus;
    old.gain.setTargetAtTime(0, ctx.currentTime, 0.07);
    setTimeout(() => {
      try {
        old.disconnect();
      } catch {}
    }, 400);
    sceneBus = null;
  }
  if (entering && ctx && settings.music && ctx.state === "running") {
    const bus = currentSceneBus(),
      at = ctx.currentTime;
    bus.gain.setValueAtTime(0.12, at);
    bus.gain.linearRampToValueAtTime(1, at + 0.65);
    sample("rumble", 0.78, 0.16, 0, musicBus);
    sample("guardian", 1.1, 0.1, 0.16, musicBus);
  }
  if (next === "camp" || next.startsWith("camp-")) {
    target = 0;
    level = 0;
  }
}
function instrument(n, when) {
  if (musicVoices >= 36) return;
  const dur = Math.round(n.duration * 40) / 40,
    key = n.instrument + ":" + Math.round(n.frequency * 10) + ":" + dur;
  let b = noteCache.get(key);
  if (!b) {
    const data = renderInstrument(n.instrument, n.frequency, dur);
    b = ctx.createBuffer(1, data.length, 22050);
    b.getChannelData(0).set(data);
    noteCache.set(key, b);
    if (noteCache.size > 96) noteCache.delete(noteCache.keys().next().value);
  }
  const src = ctx.createBufferSource(),
    g = ctx.createGain(),
    bus = currentSceneBus();
  src.buffer = b;
  g.gain.value = n.gain;
  src.connect(g);
  let pan = null;
  if (ctx.createStereoPanner) {
    pan = ctx.createStereoPanner();
    pan.pan.value = n.pan;
    g.connect(pan);
    pan.connect(bus);
  } else g.connect(bus);
  musicVoices++;
  src.onended = () => {
    musicVoices = Math.max(0, musicVoices - 1);
    src.disconnect();
    g.disconnect();
    pan?.disconnect();
  };
  src.start(when + n.delay);
}
function pulse() {
  if (!ctx || ctx.state !== "running" || document.hidden || !settings.music) {
    nextBeat = 0;
    return;
  }
  if (!nextBeat || nextBeat < ctx.currentTime - 0.3) nextBeat = ctx.currentTime + 0.05;
  while (nextBeat < ctx.currentTime + 0.15) {
    level += (target - level) * 0.1;
    const camp = scene.startsWith("camp-"),
      q = arrange(camp ? scene.slice(5) : scene, step++, level);
    for (const n of q.notes)
      instrument(
        camp ? { ...n, gain: n.gain * 0.58, duration: n.duration * 1.15 } : n,
        Math.max(ctx.currentTime + 0.005, nextBeat)
      );
    nextBeat += q.seconds * (camp ? 1.25 : 1);
  }
}
function duck(power) {
  if (!duckBus || !ctx || !settings.music) return;
  const now = ctx.currentTime,
    g = duckBus.gain;
  g.cancelScheduledValues?.(now);
  g.setTargetAtTime(power >= 25 ? 0.48 : 0.68, now, 0.025);
  g.setTargetAtTime(1, now + 0.25, 0.18);
}
export function configure(p) {
  settings = { ...settings, ...p };
  if (ctx && musicBus && fxBus) {
    musicBus.gain.setTargetAtTime(settings.music ? MIX.music : 0, ctx.currentTime, 0.02);
    fxBus.gain.setTargetAtTime(settings.sound ? MIX.effects : 0, ctx.currentTime, 0.02);
  }
  if (settings.music && ctx && !timer) {
    timer = setInterval(pulse, 55);
    nextBeat = 0;
  }
  if (!settings.music && timer) {
    clearInterval(timer);
    timer = null;
    nextBeat = 0;
  }
}
export function unlock() {
  if (!settings.sound && !settings.music) return;
  ensure();
  configure(settings);
}
export function cue(event, power = 1, meta = {}) {
  power = Math.max(1, Math.min(40, Number(power) || 1));
  if (settings.sound && ensure()) {
    if ((event === "drop" && power >= 15) || event === "reveal" || event === "win") duck(power);
    const names = {
      launch: "launch",
      bank: "bank",
      land: "land",
      swap: "swap",
      crack: "crack",
      pop: "pop",
      drop: "drop",
      bomb: "bomb",
      special: "bomb",
      charge: "charge",
      magnet: "magnet",
      prism: "prism",
      boss: "guardian",
      row: "guardian",
      gate: "prism",
      ward: "crack",
      stage: "reward",
      goal: "reward",
      legend: "win",
      draft: "reward",
      reward: "reward",
      win: "win",
      loss: "loss",
    };
    const id = names[event] || "click";
    const plan = soundPlan(event, power, meta);
    if (plan) {
      for (const x of plan) sample(x.id, x.rate, x.volume, x.delay);
    } else if (event === "pop") {
      const n = Math.min(6, Math.max(2, Math.ceil(power / 2)));
      for (let i = 0; i < n; i++) sample(id, 1 + i * 0.045, 0.21, i * 0.024);
    } else if (event === "win") {
      sample("win", 1, 0.38);
      sample("chime", 1.1, 0.16, 0.22);
      sample("reward", 1.2, 0.18, 0.4);
    } else sample(id, 1, ["boss", "bomb", "win", "legend"].includes(event) ? 0.48 : 0.36);
  }
  if (
    settings.haptics &&
    [
      "launch",
      "land",
      "pop",
      "crack",
      "boss",
      "win",
      "draft",
      "stage",
      "goal",
      "legend",
      "row",
      "gate",
      "ward",
      "drop",
      "counter",
    ].includes(event)
  )
    void impact(
      ["boss", "win", "legend", "stage", "row"].includes(event) ||
        (["pop", "drop"].includes(event) && power >= 15)
        ? "HEAVY"
        : event === "counter" || ((event === "pop" || event === "drop") && power >= 3)
          ? "MEDIUM"
          : "LIGHT"
    );
}
export function chain(events = []) {
  if (!settings.sound) return;
  const kinds = new Set();
  for (const e of events.slice(0, 18)) {
    if (!["bomb", "charge", "magnet", "prism"].includes(e.kind) || kinds.has(e.kind)) continue;
    kinds.add(e.kind);
    const delay = chainBeat(e.depth);
    if (delay)
      setTimeout(() => {
        if (!document.hidden && settings.sound) cue(e.kind);
      }, delay);
    else cue(e.kind);
  }
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) ctx?.suspend().catch(() => {});
  else if (ctx && (settings.music || settings.sound)) ctx.resume().catch(() => {});
});

export function flourish(result) {
  if (!settings.sound || !ensure()) return;
  const size = result.removed.length,
    m = result.momentum;
  if (size >= 15) {
    sample("bomb", size >= 40 ? 0.58 : 0.78, 0.22);
    // One accelerating phrase per clear. Reserve the finish cadence for gold.
    if (!result.finish?.gold) {
      const notes = size >= 40 ? [0, 4, 7, 12, 16] : size >= 25 ? [0, 4, 7, 12] : [0, 7];
      notes.forEach((n, i) =>
        sample("chime", 0.82 * 2 ** (n / 12), 0.085 + i * 0.012, 0.06 + 0.092 * i - 0.008 * i * i)
      );
    }
  }
  if (m?.level === 10 && m.before < 10) sample("prism", 1.12, 0.22, 0.08);
  if (result.finish?.gold) {
    const notes = [0, 4, 7, 12, 16, 19];
    for (let i = 0; i < Math.min(result.finish.gold, 6); i++)
      sample("chime", 2 ** (notes[i] / 12), 0.125, 0.22 + i * 0.075);
    if (result.finish.perfect) sample("reward", 1.25, 0.2, 0.69);
  }
}
