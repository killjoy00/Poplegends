// Adventure art: hand-drawn little creatures, enchanted objects and merchant portraits.
const TAU = Math.PI * 2,
  clamp = (x) => Math.max(0, Math.min(1, x)),
  ink = "#362c40";
const pets = {
  moth: {
    color: "#eabf79",
    shade: "#a46c65",
    body: "M-6 -12Q0 -19 6 -12L7 7Q0 17 -7 7Z",
    left: "M-4 -7Q-32 -29 -35 -4Q-37 14 -11 13L-4 3Z",
    right: "M4 -7Q32 -29 35 -4Q37 14 11 13L4 3Z",
    detail: "M-8 -6L-25 -8 -16 7M8 -6L25 -8 16 7M-3 -11L-10 -24M3 -11L10 -24",
  },
  frostling: {
    color: "#c1e6ef",
    shade: "#789ecb",
    body: "M0 -27L15 -8Q24 13 0 21Q-24 13 -15 -8Z",
    left: "M-8 -1L-25 -15 -22 4 -32 12 -9 10Z",
    right: "M8 -1L25 -15 22 4 32 12 9 10Z",
    detail: "M0 -25V-14M-15 11L-7 16M15 11L7 16",
  },
  wisp: {
    color: "#c5df90",
    shade: "#6fa684",
    body: "M0 -24Q-16 -13 -16 2Q-17 17 -5 21Q10 27 19 8Q9 13 10 -3Q11 -12 0 -24Z",
    left: "M-9 -7Q-34 -19 -27 2L-12 5Z",
    right: "M9 -7Q29 -25 31 -7L13 6Z",
    detail: "M-10 12Q0 19 10 10M-23 -9L-13 -3M24 -13L13 -4",
  },
  clockling: {
    color: "#d7b879",
    shade: "#718b9a",
    body: "M-13 -13L0 -23 13 -13 16 6 6 19 -6 19 -16 6Z",
    left: "M-9 -7L-26 -16 -31 -5 -17 5 -26 15 -14 14Z",
    right: "M9 -7L26 -16 31 -5 17 5 26 15 14 14Z",
    detail: "M0 -20V15M-12 -13L-25 -22M12 -13L25 -22M-7 6H7",
  },
  orbitling: {
    color: "#d9b8f4",
    shade: "#8b78c3",
    body: "M-17 -8Q-15 -22 0 -22Q17 -22 20 -7Q24 11 9 17Q-13 24 -20 7Z",
    left: "M-12 5Q-32 10 -28 25Q-14 25 -5 13Z",
    right: "M10 -10Q28 -16 30 -3Q26 10 14 8Z",
    detail: "M-13 -9Q0 -2 16 -10M-5 15L-15 20",
  },
};
const objects = {
  lantern: {
    color: "#f6ca87",
    path: "M-7 -15H7L12 -6 10 14H-10L-12 -6ZM-6 -20H6V-15H-6Z",
    mark: "M0 -7Q8 2 0 8Q-8 4 0 -7Z",
  },
  thaw: {
    color: "#c7ecfa",
    path: "M0 -17Q10 -17 10 -4L15 8H-15L-10 -4Q-10 -17 0 -17ZM-5 12H5L0 18Z",
    mark: "M-6 1H6M0 -5V7",
  },
  forge: { color: "#ffad7a", path: "M-15 -15H15V15H-15ZM-8 -9V9H8V-9Z", mark: "M-5 7L0 -8 5 7Z" },
  wind: {
    color: "#b8d6ff",
    path: "M-15 0Q0 -18 15 -10L7 -2 17 6Q0 16 -15 0Z",
    mark: "M-8 1H8M3 -4L9 1 3 6",
  },
  mirror: { color: "#e2c1ff", path: "M0 -18L16 0 0 18 -16 0Z", mark: "M0 -12L9 0 0 12 -9 0Z" },
};
const pathCache = new Map();
function shape(c, d, fill, stroke = ink, width = 1.6) {
  let p = pathCache.get(d);
  if (!p) {
    p = new Path2D(d);
    pathCache.set(d, p);
  }
  if (fill) {
    c.fillStyle = fill;
    c.fill(p);
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineJoin = "round";
    c.lineCap = "round";
    c.lineWidth = width;
    c.stroke(p);
  }
}
function oval(c, x, y, rx, ry, fill) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.fillStyle = fill;
  c.fill();
}
function ring(c, r, color, width = 1.4) {
  c.beginPath();
  c.arc(0, 0, r, 0, TAU);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
const xml = (d, fill, stroke = ink, width = 1.7) =>
  '<path d="' +
  d +
  '" fill="' +
  fill +
  '" stroke="' +
  stroke +
  '" stroke-width="' +
  width +
  '" stroke-linejoin="round" stroke-linecap="round"/>';
const uri = (svg) => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
const images = new Map();
export function companionArt(id) {
  if (images.has(id)) return images.get(id);
  const p = pets[id];
  if (!p) return "";
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="-48 -48 96 96"><rect x="-47" y="-47" width="94" height="94" rx="19" fill="#39364c"/><circle r="39" fill="' +
    p.shade +
    '" opacity=".42"/>' +
    xml(p.left, p.shade) +
    xml(p.right, p.shade) +
    xml(p.body, p.color) +
    xml(p.detail, "none", p.color, 2) +
    '<g fill="' +
    ink +
    '"><circle cx="-5" cy="-5" r="2.7"/><circle cx="5" cy="-5" r="2.7"/><path d="M-3 1Q0 6 3 1" fill="none" stroke="' +
    ink +
    '" stroke-width="1.5"/></g></svg>';
  const a = uri(svg);
  images.set(id, a);
  return a;
}
export function paintCompanion(c, id, x, y, now, actionAge = Infinity, reduced = false) {
  const p = pets[id];
  if (!p) return;
  const t = reduced ? 0 : now / 520,
    active = !reduced && actionAge >= 0 && actionAge < 650,
    k = active ? Math.sin(Math.PI * clamp(actionAge / 650)) : 0;
  oval(c, x, y + 14, 18, 4, "#19122c70");
  c.save();
  c.translate(x + Math.sin(t * 0.65) * 2, y + Math.sin(t) * 2 - k * 18);
  c.scale(0.65 + 0.09 * k, 0.65 + 0.09 * k);
  if (active) {
    c.globalAlpha = 0.55;
    ring(c, 30 + k * 12, p.color, 2);
    c.globalAlpha = 1;
  }
  for (const side of [-1, 1]) {
    c.save();
    c.rotate(side * (reduced ? 0 : Math.sin(t * 2) * 0.14 + k * 0.3));
    shape(c, side < 0 ? p.left : p.right, p.shade);
    c.restore();
  }
  shape(c, p.body, p.color);
  shape(c, p.detail, null, p.color, 2);
  oval(c, -5, -5, 2.8, 2.8, ink);
  oval(c, 5, -5, 2.8, 2.8, ink);
  shape(c, "M-3 1Q0 6 3 1", null, ink, 1.6);
  c.restore();
}
// World objects share the same glass-and-metal visual language as the bubbles.
const gateLabels = {
  lantern: "Fire burst",
  thaw: "Shells melted",
  forge: "Bomb shot",
  wind: "Wind boost",
  mirror: "Color changed",
};
export function paintMechanism(c, m, open, now, highlight = false, reduced = false) {
  const o = objects[m.id];
  if (!o || m.used) return;
  const t = reduced ? 0 : now / 550;
  c.save();
  c.translate(m.x, m.y);
  c.globalAlpha = open ? 1 : 0.36;
  oval(c, 0, 4, 20, 20, "#14172d85");
  const g = c.createRadialGradient(-7, -9, 1, 0, 0, 20);
  g.addColorStop(0, "#f9fbef");
  g.addColorStop(0.25, o.color);
  g.addColorStop(0.65, o.color + "a0");
  g.addColorStop(1, "#223249");
  oval(c, 0, 0, 19, 19, g);
  ring(c, 18.6, o.color, 2);
  ring(c, 16.1, "#20334e88", 1);
  c.save();
  c.scale(0.7, 0.7);
  if (m.id === "wind") c.scale(m.side || 1, 1);
  shape(c, o.path, "#324158", "#eef4e6", 2.0);
  shape(c, o.mark, o.color, "#fff7df", 1.7);
  c.restore();
  c.save();
  c.rotate(-0.57);
  oval(c, 0, -12, 7, 2.6, "#fffdf2d9");
  c.restore();
  if (open && highlight) {
    c.globalAlpha = 0.8;
    ring(c, 23 + (reduced ? 0 : Math.sin(t) * 1.3), o.color, 2);
  }
  c.restore();
}
export function paintGateBurst(c, h, age, label = false) {
  const o = objects[h.id];
  if (!o || age < 0 || age >= 1) return;
  const fade = 1 - age;
  c.save();
  c.translate(h.x, h.y);
  c.globalAlpha = fade;
  if (age < 0.3) {
    oval(c, 0, 0, 20 * (1 + age), 20 * (1 + age), "#fff7df");
  }
  ring(c, 15 + age * 48, o.color, 3 * fade + 0.8);
  ring(c, 10 + age * 25, "#fff9df", 1.7);
  for (let i = 0; i < 9; i++) {
    const a = (i * TAU) / 9 + age * 0.5,
      r = 12 + age * 46;
    c.save();
    c.translate(Math.cos(a) * r, Math.sin(a) * r);
    c.rotate(a);
    shape(c, "M-4 0L1 -3 7 0 1 3Z", o.color, null);
    c.restore();
  }
  if (label) {
    c.globalAlpha = Math.min(1, fade * 2);
    c.font = "700 12px system-ui";
    c.textAlign = "center";
    c.lineWidth = 3;
    c.strokeStyle = "#151a31";
    c.strokeText(gateLabels[h.id], 0, -27 - age * 10);
    c.fillStyle = "#fff4de";
    c.fillText(gateLabels[h.id], 0, -27 - age * 10);
  }
  c.restore();
}
export function paintGateLinks(c, h, age, center, offset) {
  const o = objects[h.id];
  if (!o || age < 0 || age >= 1) return;
  c.save();
  c.globalAlpha = Math.sin(Math.PI * age) * 0.9;
  c.lineCap = "round";
  for (const b of h.targets || []) {
    const p = center(b.r, b.c, offset);
    c.beginPath();
    c.moveTo(h.x, h.y);
    c.quadraticCurveTo((h.x + p.x) / 2 + 14, (h.y + p.y) / 2, p.x, p.y);
    c.strokeStyle = o.color;
    c.lineWidth = 3;
    c.stroke();
    c.beginPath();
    c.arc(p.x, p.y, 17 + age * 9, 0, TAU);
    c.strokeStyle = "#fff2cf";
    c.lineWidth = 2;
    c.stroke();
  }
  c.restore();
}
const merchants = [
  ["Aster", "#b8d298", "#5a7f6d", "M-28 -19Q-46 -31 -28 -42L-11 -27 11 -27 28 -42Q46 -31 28 -19Z"],
  ["Nettle", "#e5e0ef", "#7f96b9", "M-20 -22Q-34 -67 -17 -60L-4 -29 5 -29Q11 -67 25 -60L22 -22Z"],
  ["Brass", "#d4ab77", "#926b5d", "M-24 -21L-28 -42 -18 -44 -8 -28 8 -28 18 -44 28 -42 24 -21Z"],
  ["Kite", "#cad9de", "#6f84a5", "M-29 -17L-20 -40 -4 -26 4 -26 20 -40 29 -17Z"],
  ["Quill", "#d2b9e9", "#8672ae", "M-27 -17L-25 -45 -6 -27 6 -27 25 -45 27 -17Z"],
];
export function merchantArt(world) {
  const m = merchants[world] || merchants[0],
    key = "merchant" + world;
  if (images.has(key)) return images.get(key);
  const [name, color, coat, ears] = m;
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="136" viewBox="-110 -60 220 125"><rect x="-110" y="-60" width="220" height="125" rx="12" fill="#302b40"/><circle cy="-5" r="53" fill="' +
    coat +
    '" opacity=".55"/>' +
    xml("M-36 13Q0 0 36 13L47 62H-47Z", coat) +
    xml(ears, coat) +
    xml("M-34 -20Q0 -42 34 -20L28 8Q0 28 -28 8Z", color) +
    xml("M-31 -29Q-14 -47 9 -41L34 -26Z", coat) +
    xml("M-17 19L0 32 17 19 8 46H-8Z", "#e4c489") +
    '<g fill="' +
    ink +
    '"><circle cx="-12" cy="-10" r="3.8"/><circle cx="12" cy="-10" r="3.8"/><circle cy="0" r="3"/><path d="M-5 7Q0 11 5 7" fill="none" stroke="' +
    ink +
    '" stroke-width="1.8"/></g>' +
    xml("M-92 38L-79 14 -66 38 -79 53Z", "#e9cb8a") +
    xml("M66 38L79 14 92 38 79 53Z", "#e9cb8a") +
    '<text x="0" y="57" font-family="Georgia,serif" font-size="12" text-anchor="middle" fill="#fff1d3">' +
    name +
    "</text></svg>";
  const a = uri(svg);
  images.set(key, a);
  return a;
}
export const merchantNames = merchants.map((m) => m[0]);
export const routeSymbols = {
  treasury: "✧",
  workshop: "⚒",
  sanctuary: "☼",
  trail: "✦",
  elite: "◆",
  cache: "◈",
  shop: "¤",
  mystery: "?",
  crossroads: "◇",
  guardian: "⬡",
};
export function journeyMap(history, wave, end = 5) {
  return Array.from({ length: end }, (_, i) => {
    const n = i + 1,
      r = history?.find((v) => v.wave === n);
    return {
      wave: n,
      id: r?.id || (n === end ? "guardian" : n === 1 ? "trail" : "crossroads"),
      choice: r?.choice || "",
      state: n < wave ? "complete" : n === wave ? "current" : "future",
    };
  });
}
