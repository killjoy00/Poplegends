import { guardianCrest } from "./flourish.mjs";
import { paintGuardianPainting } from "./guardian-paintings.mjs";
const palette = {
  bloomwood: ["#edcf80", "#7acb90", "#182c3b", "Vines awaken"],
  frostpeak: ["#f0ecbb", "#91ddff", "#1a2850", "Icebound peaks"],
  cinderforge: ["#ffdda0", "#f17b4e", "#431e35", "The forge ignites"],
  "storm-isles": ["#f2dfa0", "#9ad5ff", "#262b56", "Across the tempest"],
  "void-citadel": ["#ffe2be", "#c997ff", "#211335", "Beyond the mirror"],
};
const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
export function cinematicFrame(elapsed, duration, reduced = false) {
  const p = clamp(elapsed / Math.max(1, duration));
  return {
    active: !reduced && elapsed >= 0 && elapsed < duration,
    p,
    alpha: Math.min(1, p * 7, (1 - p) * 5),
    slide: Math.pow(1 - p, 3) * 30,
  };
}
function text(c, t, x, y, font, color, max) {
  c.font = font;
  c.fillStyle = color;
  c.fillText(t, x, y, max);
}
function spark(c, x, y, r, ink) {
  c.beginPath();
  c.moveTo(x - r, y);
  c.lineTo(x, y - r * 1.9);
  c.lineTo(x + r, y);
  c.lineTo(x, y + r * 1.9);
  c.closePath();
  c.fillStyle = ink;
  c.fill();
}
export function paintArrival(
  c,
  chapter,
  world,
  title,
  w,
  h,
  now,
  elapsed,
  duration,
  reduced = false
) {
  const q = cinematicFrame(elapsed, duration, reduced);
  if (!q.active) return;
  const [gold, accent, shadow, tag] = palette[world] || palette.bloomwood;
  c.save();
  c.globalAlpha = q.alpha;
  const y = h * 0.67 - q.slide,
    g = c.createLinearGradient(0, y - 53, 0, y + 49);
  g.addColorStop(0, shadow + "00");
  g.addColorStop(0.45, shadow + "eb");
  g.addColorStop(1, shadow + "00");
  c.fillStyle = g;
  c.fillRect(0, y - 53, w, 102);
  c.strokeStyle = accent;
  c.lineWidth = 1.3;
  c.beginPath();
  c.moveTo(30, y - 32);
  c.lineTo(w - 30, y - 32);
  c.moveTo(30, y + 36);
  c.lineTo(w - 30, y + 36);
  c.stroke();
  for (const side of [-1, 1]) spark(c, w / 2 + side * (w / 2 - 30), y - 32, 3, gold);
  c.textAlign = "center";
  text(
    c,
    "STAGE " + chapter.index + " / " + (chapter.stages ?? 5) + " · " + chapter.name.toUpperCase(),
    w / 2,
    y - 17,
    "700 12px system-ui",
    gold,
    w - 55
  );
  text(c, title, w / 2, y + 7, "800 22px Georgia, serif", "#fff3d8", w - 44);
  text(
    c,
    chapter.index === 1 ? tag : chapter.mechanic,
    w / 2,
    y + 26,
    "600 12px system-ui",
    accent,
    w - 40
  );
  c.restore();
}
export function paintGuardianReveal(c, info, w, h, now, reduced = false) {
  const q = cinematicFrame(now - info.at, info.duration, reduced);
  if (!q.active) return;
  const [gold, accent, shadow] = palette[info.world] || palette.bloomwood;
  c.save();
  c.globalAlpha = q.alpha;
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, shadow + "f5");
  g.addColorStop(0.52, "#100f25f0");
  g.addColorStop(1, shadow + "fa");
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  const y = h * 0.39;
  const halo = c.createRadialGradient(w / 2, y, 10, w / 2, y, 145);
  halo.addColorStop(0, accent + "55");
  halo.addColorStop(1, accent + "00");
  c.fillStyle = halo;
  c.fillRect(0, 50, w, h * 0.7);
  c.strokeStyle = accent + "64";
  c.lineWidth = 1.4;
  for (let i = 0; i < 2; i++) {
    c.beginPath();
    c.arc(w / 2, y, 145 + i * 12 + q.p * 6, 0, Math.PI * 2);
    c.stroke();
  }
  for (let i = 0; i < 18; i++) {
    const a = i * 2.399 + q.p * 0.9,
      rad = 77 + (i % 4) * 16;
    spark(
      c,
      w / 2 + Math.cos(a) * rad,
      y + Math.sin(a) * rad * 0.84,
      1.2 + (i % 3),
      i % 2 ? gold : accent
    );
  }
  c.textAlign = "center";
  text(
    c,
    info.move
      ? info.stage === 1
        ? "FINAL GUARDIAN"
        : "PART " + info.stage + " OF " + info.stages
      : info.stage === 2
        ? "THE CORE AWAKENS"
        : "FINAL GUARDIAN",
    w / 2,
    62,
    "700 15px system-ui",
    gold,
    w - 28
  );
  const approach = (1 - Math.min(1, q.p * 3)) ** 2;
  const [dx, dy] = {
    thorn: [0, 105],
    slime: [0, -85],
    kraken: [0, 110],
    snow: [-80, 34],
    dragon: [100, -66],
    forge: [0, -112],
    golem: [0, 96],
    manta: [-144, -26],
    roc: [85, -110],
    mirror: [-65, 0],
    sorcerer: [0, 50],
  }[info.id] || [0, 0];
  paintGuardianPainting(
    c,
    info.id,
    { name: "guardianEntry", progress: Math.min(1, q.p * 3) },
    now,
    {
      x: w / 2 + dx * approach,
      y: y + dy * approach,
      radius: 150,
      phase: info.stage,
      remaining: info.wards || (info.stage === 2 ? 9 : 6),
      total: info.wards || (info.stage === 2 ? 9 : 6),
    }
  );
  guardianCrest(c, info.id, w / 2, y, q.p, info.stage >= 2 ? "core" : "entry");
  c.fillStyle = "#101225da";
  c.beginPath();
  c.roundRect(20, h * 0.66, w - 40, 112, 10);
  c.fill();
  c.strokeStyle = gold;
  c.lineWidth = 1.5;
  c.stroke();
  text(c, info.name, w / 2, h * 0.66 + 30, "800 29px Georgia, serif", "#fff3d6", w - 52);
  text(c, info.objective, w / 2, h * 0.66 + 54, "700 14px system-ui", gold, w - 52);
  if (info.style) text(c, info.style, w / 2, h * 0.66 + 76, "500 13px system-ui", accent, w - 52);
  for (let i = 0; i < info.stages; i++)
    spark(
      c,
      w / 2 + (i - (info.stages - 1) / 2) * 22,
      h * 0.66 + 94,
      5,
      i + 1 <= info.stage ? gold : "#635970"
    );
  c.restore();
}
export function paintVictorySeal(c, world, id, w, h, now, elapsed, reduced = false) {
  const [gold, accent, shadow] = palette[world] || palette.bloomwood,
    p = reduced ? 1 : clamp(elapsed / 1100);
  c.save();
  c.fillStyle = shadow;
  c.fillRect(0, 0, w, h);
  const g = c.createRadialGradient(w * 0.5, h * 0.58, 5, w * 0.5, h * 0.58, w * 0.65);
  g.addColorStop(0, accent + "85");
  g.addColorStop(1, shadow + "00");
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 20; i++) {
    const a = i * 2.399,
      r = 34 + (i % 5) * 27;
    spark(
      c,
      w / 2 + Math.cos(a) * r,
      h * 0.55 + Math.sin(a) * r * 0.34,
      2 + (i % 3),
      i % 2 ? gold : accent
    );
  }
  c.strokeStyle = gold;
  c.lineWidth = 2;
  c.beginPath();
  c.arc(w / 2, h * 0.53, 46, 0, Math.PI * 2);
  c.stroke();
  if (id)
    paintGuardianPainting(
      c,
      id,
      { name: "guardianDefeat", progress: reduced ? 0.75 : Math.min(0.93, p * 0.93) },
      now,
      { x: w / 2, y: h * 0.52, radius: 48, phase: 2, remaining: 0, total: 9, reduced }
    );
  if (id && !reduced) guardianCrest(c, id, w / 2, h * 0.52, p, "defeat");
  c.textAlign = "center";
  text(c, "WORLD CLEARED", w / 2, 20, "800 13px system-ui", gold, w - 24);
  text(c, "The guardian falls", w / 2, h - 9, "700 12px system-ui", "#fff4df", w - 24);
  c.restore();
}
