// Coordinates are in board units. These marks never participate in hit testing.
const TAU = Math.PI * 2;
const motifs = {
  leaf: "M0 10 Q-16 -1 3 -11 Q14 2 0 10 M0 8 L2 -6",
  drop: "M0 -11 C-2 -6 -13 3 -5 8 Q0 12 5 8 C13 3 2 -6 0 -11",
  frost: "M0 -11 V11 M-10 -6 L10 6 M-10 6 L10 -6 M-4 -7 L0 -4 4 -7 M-4 7 L0 4 4 7",
  flame: "M-1 10 Q-12 5 -5 -5 L-4 0 Q1 -4 0 -12 Q16 6 -1 10",
  hammer: "M-9 -9 H9 V-2 H2 V10 H-2 V-2 H-9 Z",
  gear: "M-4 -9 H4 L9 -4 V4 L4 9 H-4 L-9 4 V-4 Z M-3 0 A3 3 0 1 0 3 0 A3 3 0 1 0 -3 0",
  wind: "M-11 -3 H4 C12 -3 10 -11 4 -8 M-8 2 H7 C13 2 10 10 5 7 M-5 6 H0",
  bolt: "M2 -11 L-9 2 H-2 L-4 11 L9 -3 H2 Z",
  gem: "M0 -11 L8 0 0 11 -8 0 Z M0 -11 V11",
  moon: "M4 -10 A10 10 0 1 0 7 8 Q-7 3 4 -10",
  star: "M0 -11 L3 -3 10 0 3 3 0 11 -3 3 -10 0 -3 -3 Z",
};
export const heroMarks = {
  ember: ["flame", "#ff9052", 5],
  lumi: ["frost", "#96eaff", 6],
  volt: ["bolt", "#ffdc6f", 3],
  pip: ["star", "#ffa7dc", 7],
  moss: ["leaf", "#8aed9a", 4],
  nyx: ["moon", "#ba9aff", 3],
  tansy: ["gem", "#ff90b8", 7],
  rook: ["gear", "#efb474", 8],
};
// Mark, light, direction, angular travel and cast curvature.
export const guardianMarks = {
  thorn: ["leaf", "#93e88a", 1, 1.2, -65],
  slime: ["drop", "#9ef0cf", -1, 0.6, 43],
  kraken: ["drop", "#72e6f2", -1, 1.4, 58],
  snow: ["frost", "#9bdafa", 1, 2.5, 0],
  dragon: ["flame", "#92baff", -1, 3, -36],
  forge: ["hammer", "#ffa061", 1, 0.38, 28],
  golem: ["gear", "#ffd58a", -1, 1.58, 0],
  manta: ["wind", "#b2ebfb", 1, 3.8, -85],
  roc: ["bolt", "#fff6a0", -1, 0.9, 12],
  mirror: ["gem", "#ff9ce8", 1, 2.1, 66],
  sorcerer: ["moon", "#c195ff", -1, 4, -50],
};
const paths = new Map();
function mark(c, kind, tint, x, y, r, angle = 0) {
  if (typeof Path2D === "undefined") {
    ring(c, x, y, r, tint);
    return;
  }
  if (!paths.has(kind)) paths.set(kind, new Path2D(motifs[kind]));
  const shape = paths.get(kind);
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(r / 10, r / 10);
  c.strokeStyle = tint;
  c.lineWidth = 1.9;
  c.lineJoin = "round";
  c.lineCap = "round";
  if (kind !== "wind" && kind !== "frost") {
    c.fillStyle = tint + "88";
    c.fill(shape, "evenodd");
  }
  c.stroke(shape);
  c.restore();
}
function ring(c, x, y, r, tint, width = 1) {
  c.strokeStyle = tint;
  c.lineWidth = width;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.stroke();
}
export function guardianCrest(c, id, x, y, p, event) {
  const [kind, tint, dir, spin] = guardianMarks[id] || guardianMarks.thorn;
  const end = event === "defeat",
    crack = event === "core",
    counter = event === "counter";
  const size = counter ? 49 : end ? 72 : 138;
  const wave = Math.sin(Math.PI * p),
    t = 1 - (1 - p) ** 3;
  c.save();
  c.globalAlpha *= Math.min(1, p * 9, (1 - p) * 6);
  if (crack || counter) {
    // Split wards fly out along their own normals, revealing a second inner core.
    for (let i = 0; i < 6; i++) {
      const a = (TAU * i) / 6 + spin / 4;
      c.save();
      c.translate(x, y);
      c.rotate(a);
      c.translate(t * size * 0.46, t * t * 12);
      c.rotate(dir * t * 0.38);
      c.beginPath();
      c.arc(0, 0, size * 0.77, -0.43, 0.43);
      c.lineTo(size * 0.48, 0);
      c.closePath();
      c.strokeStyle = tint;
      c.fillStyle = tint + "38";
      c.fill();
      c.stroke();
      c.restore();
    }
    ring(c, x, y, 12 + size * 0.7 * t, "#fff2bf", 2 * wave + 0.1);
  }
  for (let i = 0; i < 10; i++) {
    const f = i / 10,
      a = f * TAU + dir * spin * (end ? 1 - p : t);
    const r = size * (end ? 1.15 - t : crack || counter ? 0.35 + t : 0.97 + (1 - t) * 0.44);
    const dx = Math.cos(a) * r,
      dy = Math.sin(a) * r;
    const fall = kind === "drop" ? p * p * 38 : kind === "leaf" ? 12 * Math.sin(3 * a + p * 4) : 0;
    mark(
      c,
      kind,
      i % 3 ? tint : "#ffedaf",
      x + dx,
      y + dy + fall,
      3 + (counter ? 3 : 7) * wave,
      a + Math.PI / 2
    );
  }
  if (end) mark(c, kind, tint, x, y, 24 * wave + 1, dir * p);
  c.restore();
}

export function guardianCast(c, id, origin, targets, t) {
  const [kind, tint, dir, , bend] = guardianMarks[id] || guardianMarks.thorn;
  const { x, y } = origin;
  c.save();
  c.lineCap = "round";
  for (const [i, q] of targets.slice(0, 10).entries()) {
    const p = Math.min(1, Math.max(0, (t - i * 0.02) * 1.45));
    const at = (u) => [
      x + (q.x - x) * u + 4 * bend * u * (1 - u),
      y + (q.y - y) * u - 65 * u * (1 - u),
    ];
    c.globalAlpha = 0.86 * Math.sin(Math.PI * t);
    c.strokeStyle = tint;
    c.lineWidth = kind === "bolt" ? 3 : 1.6;
    c.beginPath();
    for (let k = 0; k <= 9; k++) {
      const [a, b] = at(Math.max(0, p - (9 - k) * 0.05));
      c.lineTo(a + (kind === "bolt" && k % 2 && k < 9 ? 8 : 0), b);
    }
    c.stroke();
    mark(c, kind, tint, ...at(p), 7, dir * p * 4);
    if (p > 0.85) ring(c, q.x, q.y, 18 + (p - 0.85) * 46, tint, 2);
  }
  if (!targets.length) ring(c, x, y, 10 + 110 * t, tint, 3 * (1 - t));
  c.restore();
}

export function heroLight(c, id, x, y, flight, now, signature, pulse) {
  const [kind, tint, n] = heroMarks[id] || heroMarks.ember;
  c.save();
  if (flight) {
    const trail = flight.trail || [];
    for (let i = 0; i < trail.length; i += 3) {
      const q = trail[i],
        v = (i + 1) / trail.length;
      c.globalAlpha = v * 0.85;
      mark(
        c,
        kind,
        id === "tansy" ? ["#ffe490", tint, "#86eaff"][(i / 3) % 3] : tint,
        q.x,
        q.y,
        (signature ? 10 : 6) * v,
        now / 130 + i
      );
    }
  } else {
    c.globalAlpha = 0.78;
    for (const sign of [-1, 1])
      mark(c, kind, tint, x + sign * 31, y + 4 * Math.sin(now / 320), 5, sign * 0.4);
  }
  if (pulse >= 0 && pulse < 1) {
    const wave = Math.sin(Math.PI * pulse);
    c.globalAlpha = wave;
    for (let i = 0; i < n; i++) {
      const a = (i * TAU) / n + pulse * (id === "nyx" ? -5 : 2),
        r = 28 + 70 * pulse;
      mark(c, kind, tint, x + Math.cos(a) * r, y + Math.sin(a) * r - 48 * pulse, 4 + 7 * wave, a);
    }
  }
  c.restore();
}

export function biome(c, world, time, width, height) {
  const kind = {
    bloomwood: "leaf",
    frostpeak: "frost",
    cinderforge: "flame",
    "storm-isles": "wind",
    "void-citadel": "moon",
  }[world];
  if (!kind) return;
  c.save();
  for (let i = 0; i < 7; i++) {
    const t = (time / (5500 + i * 460) + i * 0.3819) % 1;
    const y = height * (kind === "flame" ? 1 - t : t),
      x = 10 + Math.sin(t * 8 + i) * 7;
    c.globalAlpha = 0.44 * Math.sin(t * Math.PI);
    mark(
      c,
      kind,
      kind === "flame" ? "#ffad62" : "#fff2ce",
      i % 2 ? x : width - x,
      y,
      3 + (i % 4),
      t * 6
    );
  }
  c.restore();
}

// A signature impact is centered on the resolved contact, including bank shots.
export function signatureImpact(c, id, x, y, t) {
  if (t < 0 || t >= 1) return;
  const [kind, tint, n] = heroMarks[id] || heroMarks.ember;
  const k = 1 - (1 - t) ** 3,
    spread = 18 + 54 * k;
  c.save();
  c.translate(x, y);
  c.globalAlpha = 0.85 * Math.sin(Math.PI * t);
  for (let i = 0; i < n; i++) {
    const f = i / n,
      a = f * TAU;
    let u = spread * Math.cos(a),
      v = spread * Math.sin(a),
      turn = a;
    switch (id) {
      case "ember":
        u *= 0.82;
        v = v * 0.6 - 50 * t;
        turn = 0.33 * Math.sin(a + t * 8);
        break;
      case "lumi":
        ring(c, u, v, 2 + 12 * t, tint);
        break;
      case "volt": {
        const dx = (i - 1) * 46;
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(dx * 0.3, -20 * k);
        c.lineTo(dx * 0.7 - 12, -28 * k);
        c.lineTo(dx, -83 * k);
        c.strokeStyle = tint;
        c.lineWidth = 3 * (1 - t);
        c.stroke();
        u = dx;
        v = -83 * k;
        turn = 0;
        break;
      }
      case "pip":
        u = (2 * f - 1) * 84 * t;
        v = -94 * t + 130 * t * t - 40 * Math.sin(a) * t;
        turn = t * 8;
        break;
      case "moss":
        u = spread * Math.sin(a + t);
        v = -spread * (0.67 + 0.3 * Math.cos(a + t));
        turn = a * t;
        break;
      case "nyx":
        u = Math.cos(a + 5 * t) * (78 - 61 * t);
        v = Math.sin(a + 5 * t) * (78 - 61 * t);
        turn = a + 5 * t;
        break;
      case "tansy":
        u = spread * Math.cos(Math.PI * f);
        v = -spread * Math.sin(Math.PI * f);
        break;
      case "rook":
        u = Math.cos(a + k) * 44;
        v = Math.sin(a + k) * 44;
        turn = -k * 3;
        if (i === 0) ring(c, 0, 0, 44, tint, 2);
        break;
    }
    mark(
      c,
      kind,
      id === "tansy"
        ? ["#ff9a97", "#ffbb7b", "#ffdf7f", "#9ae39b", "#82eeee", "#a5adff", "#edacff"][i]
        : tint,
      u,
      v,
      9 - 3 * t,
      turn
    );
  }
  c.restore();
}
