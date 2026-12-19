// Decorative only. Paint behind the collision layer; no input or timing changes.
import { introRestoration, introPrismReady } from "../intro-expedition.mjs";
const TAU = Math.PI * 2;
export function paintBloomwood(c, s, w, danger, now, reduced) {
  const p = introRestoration(s),
    time = reduced ? 0 : now / 1000;
  c.save();
  c.beginPath();
  c.rect(5, 7, w - 10, danger - 13);
  c.clip();
  // Cold, overgrown opening gives way to the warmth of the existing painting.
  c.fillStyle = `rgba(14,12,42,${0.38 * (1 - p)})`;
  c.fillRect(0, 0, w, danger);
  const g = c.createRadialGradient(
    w * 0.52,
    danger * 0.49,
    16,
    w * 0.52,
    danger * 0.49,
    danger * 0.68
  );
  g.addColorStop(0, `rgba(255,213,126,${0.24 * p})`);
  g.addColorStop(0.54, `rgba(239,184,89,${0.1 * p})`);
  g.addColorStop(1, "rgba(255,199,98,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, w, danger);
  // Side vines retract as real original bubbles are removed. Revealed buds light in sequence.
  for (const side of [-1, 1]) {
    const x = side < 0 ? 6 : w - 6,
      reach = (1 - p) * danger * 0.75;
    c.strokeStyle = "#292039";
    c.lineWidth = 5 * (1 - p) + 1.5;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(x, 0);
    for (let i = 1; i <= 10; i++) {
      const y = (reach * i) / 10,
        xx = x - side * (6 + Math.sin(i * 1.2) * 7) * (1 - p);
      c.lineTo(xx, y);
    }
    c.stroke();
    for (let i = 0; i < 8; i++) {
      const y = 50 + i * 55,
        xx = x - side * (9 + Math.sin(i * 1.6) * 6),
        lit = Math.max(0, Math.min(1, p * 8 - i + 0.5));
      c.save();
      c.translate(xx, y);
      c.rotate(side * 0.4);
      c.globalAlpha = 0.85;
      if (lit < 1) {
        c.fillStyle = "#44324b";
        c.beginPath();
        c.ellipse(0, 0, 6, 2.6, side * 0.8, 0, TAU);
        c.fill();
      }
      if (lit > 0) {
        c.globalAlpha = lit * 0.86;
        for (let j = 0; j < 5; j++) {
          const a = (j * TAU) / 5;
          c.fillStyle = "#ffd9a1";
          c.beginPath();
          c.ellipse(Math.cos(a) * 4, Math.sin(a) * 4, 3.2, 1.9, a, 0, TAU);
          c.fill();
        }
        c.fillStyle = "#ffd05a";
        c.beginPath();
        c.arc(0, 0, 2.2, 0, TAU);
        c.fill();
      }
      c.restore();
    }
  }
  for (let i = 0; i < Math.floor(p * 12); i++) {
    const x = 22 + ((i * 89) % (w - 44)) + Math.sin(time * 0.65 + i) * 4,
      y = 45 + ((i * 131) % (danger - 80)) + Math.cos(time * 0.7 + i) * 4;
    c.globalAlpha = 0.22 + 0.25 * (reduced ? 0.6 : Math.sin(time + i) * 0.5 + 0.5);
    c.fillStyle = "#ffeab0";
    c.beginPath();
    c.arc(x, y, 1.4 + (i % 3) * 0.5, 0, TAU);
    c.fill();
  }
  c.restore();
}
export function paintIntroPower(c, s, x, y, now, reduced) {
  if (!s.introPower) return;
  const charged = s.introPower !== "wild" || introPrismReady(s),
    ink = { fire: "#ffb65b", bank: "#79e0ef", wild: "#e0a7ff" }[s.introPower];
  c.save();
  c.globalAlpha = charged ? 0.85 : 0.25;
  c.strokeStyle = ink;
  c.lineWidth = 2.3;
  c.beginPath();
  c.arc(x, y, 26, -Math.PI * 0.82, -Math.PI * 0.18);
  c.stroke();
  if (charged) {
    c.fillStyle = ink;
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI * (0.72 - i * 0.22),
        r = 29 + (reduced ? 0 : Math.sin(now / 200 + i) * 1.8);
      c.beginPath();
      c.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, 2.2, 0, TAU);
      c.fill();
    }
  }
  c.restore();
}
