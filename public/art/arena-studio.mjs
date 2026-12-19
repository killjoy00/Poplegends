// Original architectural arena overlays, cached off the hot render path.
const designs = {
  bloomwood: {
    stone: "#48786a",
    trim: "#c6d8a3",
    ink: "#183d3d",
    mark: "M2 9Q18 6 16 26Q4 26 2 42M2 63Q19 43 18 74Q4 77 2 92",
    floor: "M24 607Q65 553 110 601Q180 555 250 601Q295 553 336 607",
  },
  frostpeak: {
    stone: "#476e92",
    trim: "#c4e2ed",
    ink: "#1e3a5e",
    mark: "M2 8L16 24 5 37 17 56 4 72 17 88 2 103",
    floor: "M22 610L66 557 100 595 133 571 180 612 227 571 260 595 294 557 338 610",
  },
  cinderforge: {
    stone: "#88564b",
    trim: "#eac082",
    ink: "#472c3c",
    mark: "M4 12H15V40H4V61H15V90H4M8 15V35M8 66V85",
    floor: "M14 613H346L308 579H52ZM128 609V581H232V609",
  },
  "storm-isles": {
    stone: "#576d94",
    trim: "#d7c8a8",
    ink: "#293b61",
    mark: "M3 9Q23 21 8 35Q-4 48 11 61Q25 75 3 92",
    floor: "M12 608Q90 564 180 598Q270 564 348 608M60 612Q180 578 300 612",
  },
  "void-citadel": {
    stone: "#6b4c91",
    trim: "#e4bdec",
    ink: "#392750",
    mark: "M7 7L17 25 7 43 -3 25ZM7 51L17 69 7 87 -3 69Z",
    floor: "M20 613L80 574 180 608 280 574 340 613M101 613L180 565 259 613",
  },
};
const layers = new Map(),
  TAU = Math.PI * 2;
export const arenaIDs = Object.freeze(Object.keys(designs));
function build(world) {
  const d = designs[world] || designs.bloomwood,
    el = document.createElement("canvas");
  el.width = 720;
  el.height = 1240;
  const c = el.getContext("2d");
  c.scale(2, 2);
  // Narrow, bespoke side supports preserve the actual collision width.
  for (const side of [0, 1]) {
    c.save();
    if (side) {
      c.translate(360, 0);
      c.scale(-1, 1);
    }
    const g = c.createLinearGradient(0, 0, 16, 0);
    g.addColorStop(0, d.ink);
    g.addColorStop(0.55, d.stone);
    g.addColorStop(1, d.trim);
    c.fillStyle = g;
    c.fillRect(0, 0, 8, 492);
    c.strokeStyle = d.trim;
    c.lineWidth = 1.2;
    for (let y = 5; y < 470; y += 96) {
      c.save();
      c.translate(0, y);
      c.stroke(new Path2D(d.mark));
      c.restore();
    }
    for (let y = 20; y < 490; y += 72) {
      c.beginPath();
      c.moveTo(7, y - 5);
      c.lineTo(13, y);
      c.lineTo(7, y + 5);
      c.closePath();
      c.fillStyle = d.trim;
      c.fill();
    }
    c.restore();
  }
  c.save();
  c.globalAlpha = 0.62;
  c.fillStyle = d.ink;
  c.strokeStyle = d.trim;
  c.lineWidth = 1.6;
  const p = new Path2D(d.floor);
  c.fill(p);
  c.stroke(p);
  c.beginPath();
  c.ellipse(180, 602, 82, 16, 0, 0, TAU);
  c.stroke();
  c.beginPath();
  c.ellipse(180, 602, 65, 12, 0, 0, TAU);
  c.stroke();
  c.restore();
  return el;
}
export function paintArenaTrim(c, world) {
  if (!layers.has(world)) layers.set(world, build(world));
  c.drawImage(layers.get(world), 0, 0, 360, 620);
}
const identities = {
  fire: { ink: "#ffc28b", glyph: "flame" },
  frost: { ink: "#c3f3ff", glyph: "crystal" },
  storm: { ink: "#f8ea97", glyph: "bolt" },
  alchemy: { ink: "#c9f1bf", glyph: "prism" },
  summoner: { ink: "#cbeea5", glyph: "leaf" },
  trickshot: { ink: "#ffe2a4", glyph: "arrow" },
  engineer: { ink: "#b9eced", glyph: "gear" },
  gravity: { ink: "#dbb6ff", glyph: "orbit" },
};
export function elementalRing(c, id, x, y, t) {
  const d = identities[id];
  if (!d || t < 0 || t >= 1) return;
  c.save();
  c.translate(x, y);
  c.globalAlpha = (1 - t) * 0.7;
  c.strokeStyle = d.ink;
  c.fillStyle = d.ink;
  c.lineWidth = 1.6;
  c.beginPath();
  c.arc(0, 0, 8 + t * 32, 0, TAU);
  c.stroke();
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6 + t * (id === "gravity" ? -2 : 1);
    c.save();
    c.rotate(a);
    c.translate(0, 12 + t * 27);
    c.beginPath();
    if (id === "storm" || id === "trickshot") {
      c.moveTo(-3, -5);
      c.lineTo(3, 0);
      c.lineTo(-2, 5);
    } else if (id === "frost" || id === "alchemy") {
      c.moveTo(0, -6);
      c.lineTo(4, 0);
      c.lineTo(0, 6);
      c.lineTo(-4, 0);
      c.closePath();
    } else if (id === "engineer") {
      c.rect(-3, -3, 6, 6);
    } else {
      c.ellipse(0, 0, 3, 6, 0, 0, TAU);
    }
    c.stroke();
    c.restore();
  }
  c.restore();
}
export function aimPoint(p, { offset = false, drag = false, tap = false } = {}) {
  return { x: p.x, y: p.y - (offset && drag && !tap ? 32 : 0) };
}
export function cancelPoint(p, w = 360, oy = 565) {
  return (
    !Number.isFinite(p.x) ||
    !Number.isFinite(p.y) ||
    p.x < 0 ||
    p.x > w ||
    p.y < 0 ||
    p.y >= oy - 40
  );
}
export function renderBudget(quality, active) {
  return {
    fps: quality === "battery" ? (active ? 40 : 20) : active ? 60 : 30,
    particles: quality === "battery" ? 36 : 72,
    dpr: quality === "battery" ? 1 : 2,
  };
}
