import { paintGuardianRig } from "./art/guardian-rigs.mjs";
import { paintGuardianPainting, portraitBounds } from "./art/guardian-paintings.mjs";
// Presentation-only animation director and full-body painted sprite renderer.
const TAU = Math.PI * 2,
  clamp = (t, a = 0, b = 1) => Math.max(a, Math.min(b, t)),
  lerp = (a, b, t) => a + (b - a) * t,
  ease = (t) => 1 - Math.pow(1 - clamp(t), 3),
  smooth = (t) => {
    t = clamp(t);
    return t * t * (3 - 2 * t);
  };
export const heroMotion = Object.freeze(
  Object.fromEntries(
    [
      ["ember", "#ffad72", 2.8, 1.15, 0.18, 15, "flame", 102],
      ["lumi", "#b0e7ff", 1.7, 0.75, 0.08, 11, "snow", 103],
      ["volt", "#ffe185", 3.9, 1, 0.14, 18, "lightning", 92],
      ["pip", "#a9eab5", 2.4, 0.8, 0.22, 13, "arrows", 101],
      ["moss", "#c8df91", 1.8, 1.45, 0.11, 8, "leaves", 105],
      ["nyx", "#d3b5ff", 1.3, 0.68, 0.09, 12, "vortex", 98],
      ["tansy", "#72dfd3", 2.1, 0.82, 0.16, 13, "alchemy", 99],
      ["rook", "#f6ca7e", 1.35, 1.65, 0.07, 7, "gears", 94],
    ].map(([id, color, breath, weight, lean, hop, cast, height]) => [
      id,
      { color, breath, weight, lean, hop, cast, height },
    ])
  )
);
export const guardianMotion = Object.freeze(
  Object.fromEntries(
    [
      ["thorn", "vine", "#bde994", "#5b9d6f", 1.1],
      ["slime", "slime", "#e6c8ff", "#9a65c7", 1.5],
      ["kraken", "tide", "#bdf6ff", "#8c66e8", 1.3],
      ["snow", "snow", "#e6faff", "#8dd5ee", 1.4],
      ["dragon", "breath", "#d4f4ff", "#71b8ec", 1],
      ["forge", "hammer", "#ffd18a", "#f17a45", 1.4],
      ["golem", "gears", "#ffe0a5", "#c28b4c", 1.6],
      ["manta", "gust", "#d3f1ff", "#8daee8", 0.7],
      ["roc", "lightning", "#fff0ac", "#bd99ff", 0.8],
      ["mirror", "prism", "#f9deff", "#a8d9ff", 0.8],
      ["sorcerer", "vortex", "#e7b5ff", "#a864d9", 0.85],
    ].map(([id, kind, color, accent, weight]) => [id, { kind, color, accent, weight }])
  )
);
// Distinct anticipation and follow-through profiles: release timing, travel, lift, turn, sway.
export const heroChoreography = Object.freeze({
  ember: [0.2, 0.36, 3, -4, 0.05, 2],
  lumi: [0.28, 0.62, -2, -6, 0.03, -2],
  volt: [0.1, 0.22, 5, -2, 0.09, 4],
  pip: [0.16, 0.48, 5, -4, 0.1, -3],
  moss: [0.32, 0.68, -2, 4, -0.05, 2],
  nyx: [0.36, 0.6, -4, -7, 0.04, 5],
  tansy: [0.24, 0.48, 3, -5, 0.08, -5],
  rook: [0.1, 0.52, -5, 3, -0.08, 1],
});
const costumes = {
  starlight: "#9a88e7",
  sunburst: "#ed9566",
  verdant: "#64bc96",
  royal: "#e8c365",
  festival: "#e999d5",
};
export const durations = Object.freeze({
  entry: 350,
  shoot: 290,
  match: 410,
  cascadeHero: 850,
  tense: 360,
  miss: 210,
  cast: 540,
  celebrate: 700,
  defeat: 340,
  guardianHit: 280,
  guardianCounter: 460,
  guardianAttack: 500,
  guardianDefeat: 700,
  guardianEntry: 410,
  cascade: 530,
  overdrive: 650,
  guardianStage: 620,
  legendary: 700,
});
const event = (name, at, meta = {}) => ({ name, at, duration: durations[name], ...meta });
const current = (v, t) =>
  v && t >= v.at && t - v.at < v.duration
    ? { ...v, progress: clamp((t - v.at) / v.duration) }
    : null;
export function createDirector() {
  let hero = null,
    guardian = null,
    spectacle = null;
  return {
    reset() {
      hero = guardian = spectacle = null;
    },
    enter(t, m) {
      hero = event("entry", t);
      guardian = m.bossId ? event("guardianEntry", t, { id: m.bossId }) : null;
      spectacle = null;
    },
    shoot(t, m) {
      hero = event("shoot", t, m);
    },
    cast(t, m) {
      hero = event("cast", t, m);
      spectacle = event("cast", t, m);
    },
    result(t, r, m) {
      const count = (r?.matched || 0) + (r?.extra || 0) + (r?.dropped || 0),
        bossId = m.bossId;
      hero = event(
        m.won || m.stageWon || r?.bossDefeated || r?.stageCleared
          ? "celebrate"
          : m.lost
            ? "defeat"
            : r?.cascade?.tier >= 3
              ? "cascadeHero"
              : r?.signature
                ? "cast"
                : count >= 2
                  ? "match"
                  : "miss",
        t,
        { count, feat: r?.heroFeat || null }
      );
      if (bossId) {
        if (r?.bossDefeated) guardian = event("guardianDefeat", t, { id: bossId });
        else if (r?.stageCleared || r?.coreExposed)
          guardian = event("guardianStage", t, { id: bossId });
        else if (r?.counter) guardian = event("guardianCounter", t, { id: bossId });
        else if (r?.attack) guardian = event("guardianAttack", t, { id: bossId });
        else if (count || r?.cracked) guardian = event("guardianHit", t, { id: bossId });
      }
      spectacle = r?.stageCleared
        ? event("guardianStage", t, { count })
        : m.overdrive
          ? event("overdrive", t, { count })
          : r?.signature
            ? event("cast", t, { hero: m.hero, count })
            : count >= 8 || m.stageWon || r?.bossDefeated
              ? event("cascade", t, { count })
              : null;
      return Math.max(
        m.won || m.lost || r?.bossDefeated ? durations.celebrate : 0,
        r?.attack ? durations.guardianAttack : 0,
        m.overdrive ? durations.overdrive : 0,
        count >= 8 ? durations.cascade : 0
      );
    },
    frame(t, { aiming = false, armed = false, reduced = false, tense = false } = {}) {
      if (reduced) return { hero: { name: "idle", progress: 0 }, guardian: null, spectacle: null };
      const h = current(hero, t) || {
        name: aiming ? "aim" : armed ? "ready" : tense ? "tense" : "idle",
        progress: 0,
      };
      if (aiming && !["celebrate", "defeat"].includes(h.name)) {
        h.name = "aim";
        h.progress = 0;
      }
      return { hero: h, guardian: current(guardian, t), spectacle: current(spectacle, t) };
    },
  };
}
export function heroPose(id, state, now, reduced = false, aimX = 180) {
  const spec = heroMotion[id] || heroMotion.ember,
    t = reduced ? 0 : now / 1000,
    p = reduced ? 0 : clamp(state?.progress || 0),
    name = reduced ? "idle" : state?.name || "idle",
    breath = reduced ? 0 : Math.sin(t * spec.breath),
    arc = Math.sin(Math.PI * p),
    aim = clamp((aimX - 180) / 180, -1, 1);
  let x = 0,
    y = breath * 1.2,
    sx = 1 + breath * 0.014,
    sy = 1 - breath * 0.016,
    lean = breath * 0.025,
    bend = breath * 0.8;
  if (name === "entry") {
    x = -18 * (1 - ease(p));
    y -= 5 * arc;
    sy *= 0.96 + 0.04 * ease(p);
  }
  if (name === "aim") {
    lean += 0.07 + aim * 0.065;
    x += 2 + aim * 1.4;
    sy *= 0.965;
    bend += 2.5 + aim * 3;
  }
  if (name === "ready") {
    y -= 2;
    lean -= 0.04;
    sy *= 1.03;
  }
  if (name === "shoot") {
    const k = p < 0.1 ? ease(p / 0.1) : Math.pow(1 - clamp((p - 0.1) / 0.9), 2),
      recover = Math.sin(Math.PI * clamp((p - 0.16) / 0.84)) * 0.35;
    x -= 8 * k * spec.weight - 2 * recover;
    y += 3 * k - 2 * recover;
    lean -= spec.lean * k * 1.35;
    sx += 0.045 * k - 0.018 * recover;
    sy -= 0.065 * k - 0.035 * recover;
    bend -= 4.5 * k - 1.8 * recover;
  }
  if (name === "match") {
    const takeoff = clamp((p - 0.08) / 0.72),
      hop = Math.sin(Math.PI * takeoff),
      squash =
        p < 0.15
          ? Math.sin((Math.PI * p) / 0.15)
          : Math.sin(Math.PI * clamp((p - 0.77) / 0.23)) * 0.55;
    y -= spec.hop * 0.72 * hop;
    y += 2 * squash;
    lean += spec.lean * 0.72 * hop;
    sy += 0.055 * hop - 0.07 * squash;
    sx -= 0.03 * hop - 0.045 * squash;
    bend += 2.6 * hop;
  }
  if (name === "miss") {
    const settle = Math.sin(Math.PI * p);
    y += 2 * settle;
    lean -= 0.045 * settle;
    sy -= 0.035 * settle;
    bend -= 1.3 * settle;
  }
  if (name === "cast") {
    y -= spec.hop * arc;
    lean += spec.lean * Math.sin(TAU * p);
    sy += 0.12 * arc;
    sx -= 0.055 * arc;
    bend += 7 * arc;
  }
  if (name === "celebrate") {
    const j = Math.sin(Math.PI * p),
      bounce = Math.sin(Math.PI * clamp((p - 0.68) / 0.32)) * 0.35;
    y -= spec.hop * (j + bounce);
    lean += spec.lean * 0.7 * Math.sin(TAU * p);
    sy += 0.07 * j - 0.03 * bounce;
    sx -= 0.04 * j;
    bend += 3.5 * j;
  }
  if (name === "cascadeHero") {
    const jump = Math.sin(Math.PI * p);
    y -= spec.hop * 1.4 * jump;
    lean += 0.12 * Math.sin(TAU * p);
    sy += 0.12 * jump;
    sx -= 0.05 * jump;
    bend += 6 * jump;
  }
  if (name === "tense") {
    y += 2;
    sy *= 0.96;
    lean -= 0.06;
  }
  if (name === "defeat") {
    y += 4 * ease(p);
    lean -= 0.12 * ease(p);
    sy -= 0.11 * ease(p);
    sx += 0.04 * ease(p);
  }
  if (!reduced) {
    const attack = name === "shoot" ? Math.sin(Math.PI * clamp(p / 0.55)) : 0,
      jump = ["match", "celebrate", "cast"].includes(name) ? Math.sin(Math.PI * p) : 0;
    switch (id) {
      case "ember":
        bend += 3 * attack;
        lean -= 0.045 * attack;
        break;
      case "lumi":
        y -= 3 * jump;
        sy += 0.035 * jump;
        lean += 0.025 * jump;
        break;
      case "volt":
        x += 3 * Math.sin(TAU * p) * jump;
        bend += 3 * jump;
        break;
      case "pip":
        lean += aim * 0.08 * (name === "aim" ? 1 : attack);
        x += 4 * aim * jump;
        break;
      case "moss":
        y += 2 * attack;
        sx += 0.04 * attack;
        sy -= 0.04 * attack;
        break;
      case "nyx":
        lean += 0.055 * Math.sin(TAU * p) * jump;
        bend += 5 * Math.sin(TAU * p) * jump;
        break;
      case "tansy":
        bend -= 4 * Math.sin(TAU * p) * jump;
        lean += 0.045 * jump;
        break;
      case "rook":
        x -= 3 * attack;
        y += 3 * attack;
        sy -= 0.05 * attack;
        break;
    }
  }
  if (!reduced && name === "idle") {
    const beat = Math.max(0, Math.cos(t * spec.breath * 0.65)) ** 6;
    if (id === "ember") lean += beat * 0.067;
    if (id === "lumi") y -= beat * 2.6;
    if (id === "volt") bend += beat * 2.5 * Math.sin(t * 18);
    if (id === "pip") {
      lean -= beat * 0.09;
      x -= beat * 2;
    }
    if (id === "moss") {
      sy -= beat * 0.045;
      sx += beat * 0.03;
    }
    if (id === "nyx") {
      y -= 3 + breath * 3;
      x += Math.cos(t) * 2;
    }
    if (id === "tansy") bend += Math.sin(t * 2) * 2;
    if (id === "rook") y += beat * 2;
  }
  let twist = 0;
  if (!reduced) {
    const [prep, release, travel, lift, turn, sway] =
      heroChoreography[id] || heroChoreography.ember;
    if (name === "shoot") {
      const wind = Math.sin(Math.PI * clamp(p / prep)),
        follow = Math.sin(Math.PI * clamp((p - prep) / (1 - prep)));
      x -= travel * 0.45 * wind;
      x += travel * follow;
      y += 2 * wind + lift * 0.35 * follow;
      lean -= turn * wind;
      lean += turn * follow;
      twist = sway * follow;
    } else if (["match", "cast", "celebrate", "cascadeHero"].includes(name)) {
      const beat = Math.sin(Math.PI * clamp((p - release * 0.25) / (1 - release * 0.25)));
      y += lift * beat;
      lean += turn * Math.sin(TAU * p);
      twist = sway * beat;
      sx += 0.025 * beat;
      sy -= 0.025 * beat;
    } else if (name === "entry") {
      twist = sway * arc;
    } else if (name === "aim") {
      twist = sway * aim * 0.25;
    }
  }
  if (name === "celebrate" && !reduced) {
    const [spin, sweep, lift] = {
      ember: [0.19, 5, 3],
      lumi: [-0.08, -3, 6],
      volt: [-0.2, 7, 5],
      pip: [0.26, -6, 2],
      moss: [0.05, 0, 1],
      nyx: [-0.17, -6, 7],
      tansy: [0.14, 3, 6],
      rook: [-0.12, 3, 1],
    }[id] || [0, 0, 0];
    lean += spin * arc;
    x += sweep * arc;
    y -= lift * arc;
  }
  return { x, y, sx, sy, lean, bend, twist, name, p };
}
function ellipse(c, x, y, rx, ry, col) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.fillStyle = col;
  c.fill();
}
function ring(c, x, y, r, col, width = 1) {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.strokeStyle = col;
  c.lineWidth = width;
  c.stroke();
}
function star(c, x, y, r, col) {
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8 - Math.PI / 2,
      d = i % 2 ? r * 0.3 : r;
    if (!i) c.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    else c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  c.closePath();
  c.fillStyle = col;
  c.fill();
}
function line(c, x, y, xx, yy, col, w = 2) {
  c.strokeStyle = col;
  c.lineWidth = w;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(xx, yy);
  c.stroke();
}
const ready = (a) => !!(a?.complete && a.naturalWidth > 0 && a.naturalHeight > 0),
  cache = new WeakMap();
function dressed(art, costume) {
  const tint = costumes[costume];
  if (!tint || typeof document === "undefined") return art;
  let map = cache.get(art);
  if (!map) {
    map = new Map();
    cache.set(art, map);
  }
  if (map.has(costume)) return map.get(costume);
  const el = document.createElement("canvas");
  el.width = art.naturalWidth;
  el.height = art.naturalHeight;
  const c = el.getContext("2d");
  c.drawImage(art, 0, 0);
  c.globalCompositeOperation = "source-atop";
  const g = c.createLinearGradient(0, el.height * 0.4, 0, el.height * 0.85);
  g.addColorStop(0, tint + "00");
  g.addColorStop(0.4, tint + "55");
  g.addColorStop(1, tint + "18");
  c.fillStyle = g;
  c.fillRect(0, 0, el.width, el.height);
  map.set(costume, el);
  return el;
}
// Eyes in normalized sprite coordinates. The eyelids follow the same
// per-strip bend as the source painting and never cover the silhouette.
const eyes = {
  ember: [
    [0.612, 0.235],
    [0.72, 0.204],
  ],
  lumi: [
    [0.622, 0.27],
    [0.75, 0.24],
  ],
  volt: [
    [0.5, 0.237],
    [0.657, 0.212],
  ],
  pip: [
    [0.49, 0.217],
    [0.645, 0.248],
  ],
  rook: [
    [0.483, 0.278],
    [0.61, 0.274],
  ],
  moss: [
    [0.413, 0.273],
    [0.54, 0.227],
  ],
  nyx: [
    [0.524, 0.177],
    [0.7, 0.239],
  ],
  tansy: [
    [0.596, 0.288],
    [0.723, 0.267],
  ],
};
function expression(c, id, w, h, p, now) {
  const happy = ["celebrate", "cascadeHero", "match"].includes(p.name);
  const tense = ["tense", "miss", "defeat"].includes(p.name);
  const blink = p.name === "idle" && now % 4100 > 3960;
  if (!blink && !happy && !tense) return;
  c.save();
  c.lineCap = "round";
  for (const [i, [x, y]] of (eyes[id] || []).entries()) {
    const v = (Math.floor(y * 12) + 0.5) / 12;
    const bend = p.bend * (1 - v) ** 1.45 + p.twist * Math.sin(Math.PI * v) * (1 - v);
    const xx = (x - 0.5) * w + bend,
      yy = (y - 1) * h;
    if (tense) {
      line(c, xx - 2.4, yy - 3 + (i ? 1 : -1), xx + 2.4, yy - 3 + (i ? -1 : 1), "#321727", 1.6);
    } else if (blink || (p.p > 0.15 && p.p < 0.85)) {
      c.beginPath();
      c.moveTo(xx - 2.4, yy);
      c.quadraticCurveTo(xx, yy - (happy ? 3.4 : 0), xx + 2.4, yy);
      c.lineWidth = 3.8;
      c.strokeStyle = "#ffdbab";
      c.stroke();
      c.lineWidth = 1.45;
      c.strokeStyle = "#30101c";
      c.stroke();
    }
  }
  c.restore();
}
export function paintActor(
  c,
  art,
  portrait,
  id,
  x,
  y,
  now,
  reduced,
  state,
  aimX = 180,
  costume = "classic"
) {
  const spec = heroMotion[id] || heroMotion.ember,
    p = heroPose(id, state, now, reduced, aimX),
    h = Math.min(91, spec.height),
    w = ready(art) ? (h * art.naturalWidth) / art.naturalHeight : h * 0.66;
  c.save();
  ellipse(
    c,
    x,
    y - 2,
    Math.max(9, w * 0.34) * (1 - Math.min(0.35, Math.max(0, -p.y) * 0.016)),
    4,
    "#130a2588"
  );
  if (p.name === "cast" || p.name === "ready") {
    c.save();
    c.globalAlpha = 0.5 * (p.name === "cast" ? Math.sin(Math.PI * p.p) : 0.35);
    ring(c, x, y - 7, 25, spec.color, 2);
    ring(c, x, y - 7, 31, "#ffe8b3", 1);
    c.restore();
  }
  if (state?.ascended) {
    c.save();
    c.translate(x + p.x, y + p.y - h * 0.44);
    const t = reduced ? 0 : now * 0.001;
    const ink = spec.color;
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      const pulse = Math.sin(t * 2 + side) * 3;
      const sheen = c.createLinearGradient(0, 12, 28, -40);
      sheen.addColorStop(0, "#421e4a");
      sheen.addColorStop(0.6, ink + "b0");
      sheen.addColorStop(1, "#fff4be");
      if (id === "rook") {
        gear(c, 28, 3, 15, t * 0.6, ink);
        gear(c, 22, -21, 9, -t, "#fff1ae");
      } else if (id === "nyx") {
        c.rotate(0.22 + Math.sin(t) * 0.12);
        c.beginPath();
        c.arc(0, 0, 42, -1.34, 1.34);
        c.quadraticCurveTo(56, 0, 10, -41);
        c.fillStyle = ink;
        c.fill();
        star(c, 44, pulse * 4, 5, "#fff1db");
      } else if (id === "tansy") {
        for (let j = 0; j < 4; j++) {
          const xx = 33 + Math.cos(t + j) * 6,
            yy = 22 - j * 16 + Math.sin(t * 2 + j) * 4;
          ring(c, xx, yy, 5 + (j % 2) * 3, ["#f1e4a7", ink, "#ffbddd", ink][j], 2);
          ellipse(c, xx - 2, yy - 2, 1.4, 1.4, "#fff");
        }
      } else if (id === "volt") {
        for (let j = 0; j < 3; j++) {
          const xx = 38 + j * 3,
            yy = -42 + j * 26 + pulse;
          line(c, 18, yy + 24, xx, yy, ink, 4);
          line(c, xx, yy, xx - 2, yy + 11, "#fff4b8", 3);
          line(c, xx - 2, yy + 11, xx + 8, yy - 5, ink, 2);
        }
      } else {
        for (let j = 0; j < 4; j++) {
          c.save();
          c.rotate(0.12 + j * 0.36 + pulse * 0.012);
          const reach = 43 - j * 4;
          c.beginPath();
          c.moveTo(6, 8);
          if (id === "lumi") {
            c.lineTo(15, -28);
            c.lineTo(30, -reach);
            c.lineTo(29, -15);
          } else if (id === "pip") {
            c.lineTo(28, -reach);
            c.lineTo(34, -reach + 16);
            c.lineTo(27, -reach + 14);
          } else if (id === "moss") {
            c.bezierCurveTo(9, -23, 18, -29, 29, -reach);
            c.quadraticCurveTo(39, -10, 6, 8);
          } else {
            c.bezierCurveTo(14, -16, 35, -15, 23, -reach + pulse);
            c.bezierCurveTo(42, -26, 32, -2, 6, 8);
          }
          c.closePath();
          c.fillStyle = sheen;
          c.fill();
          c.strokeStyle = "#fff0c8";
          c.lineWidth = 1.2;
          c.stroke();
          if (id === "moss") line(c, 9, 6, 28, -reach + 3, "#66854d", 1.3);
          c.restore();
        }
      }
      c.restore();
    }
    c.restore();
  }
  c.translate(x + p.x, y + p.y);
  c.rotate(p.lean);
  c.scale(p.sx, p.sy);
  if (ready(art)) {
    const source = dressed(art, costume),
      aw = art.naturalWidth,
      ah = art.naturalHeight;
    for (let i = 0; i < 12; i++) {
      const sy = Math.floor((ah * i) / 12),
        ey = Math.floor((ah * (i + 1)) / 12),
        v = (i + 0.5) / 12,
        dx = p.bend * Math.pow(1 - v, 1.45) + p.twist * Math.sin(Math.PI * v) * (1 - v);
      c.drawImage(
        source,
        0,
        sy,
        aw,
        ey - sy,
        -w / 2 + dx,
        -h + (h * sy) / ah,
        w,
        (h * (ey - sy)) / ah + 0.35
      );
    }
    if (!reduced) expression(c, id, w, h, p, now);
  } else if (ready(portrait)) {
    c.drawImage(portrait, -24, -52, 48, 48);
  } else {
    ellipse(c, 0, -25, 21, 23, spec.color);
    star(c, 0, -25, 12, "#ffe7ad");
  }
  c.restore();
  if (!reduced && ["match", "celebrate", "cascadeHero", "cast"].includes(p.name)) {
    c.save();
    const a = Math.sin(Math.PI * p.p),
      emphasis = state?.feat || p.name === "cast",
      n = emphasis ? 8 : 4;
    c.globalAlpha = a * (emphasis ? 0.92 : 0.58);
    for (let i = 0; i < n; i++) {
      const z = (i * TAU) / n + (id === "nyx" ? p.p * 2 : 0),
        r = 19 + p.p * (emphasis ? 22 : 12),
        xx = x + Math.cos(z) * r,
        yy = y - 55 + Math.sin(z) * r * 0.75,
        rr = 1.6 + a * 2;
      switch (spec.cast) {
        case "flame":
          ellipse(c, xx, yy, rr * 0.7, rr * 1.6, spec.color);
          break;
        case "snow":
          star(c, xx, yy, rr, spec.color);
          break;
        case "lightning":
          line(c, xx - rr, yy + rr, xx + rr, yy - rr, spec.color, 1.5);
          break;
        case "arrows":
          line(c, xx - rr, yy, xx + rr, yy - rr, spec.color, 1.4);
          break;
        case "leaves":
          ellipse(c, xx, yy, rr * 1.5, rr * 0.7, spec.color);
          break;
        case "vortex":
          ring(c, xx, yy, rr + 1, spec.color, 1);
          break;
        case "alchemy":
          ring(c, xx, yy, rr, ["#f6d68b", "#92e4d5", "#dfa8ff"][i % 3], 1.4);
          break;
        case "gears":
          ring(c, xx, yy, rr, spec.color, 1.2);
          for (let j = 0; j < 4; j++)
            line(
              c,
              xx + Math.cos((j * TAU) / 4) * rr,
              yy + Math.sin((j * TAU) / 4) * rr,
              xx + Math.cos((j * TAU) / 4) * (rr + 1.5),
              yy + Math.sin((j * TAU) / 4) * (rr + 1.5),
              spec.color,
              1
            );
          break;
        default:
          star(c, xx, yy, rr, spec.color);
      }
    }
    c.restore();
  }
}
export function paintPortal(c, p, now, reduced) {
  const t = reduced ? 0 : now / 650;
  c.save();
  c.translate(p.x, p.y);
  c.rotate(t);
  ellipse(c, 0, 0, 15, 15, "#42316bab");
  for (let i = 0; i < 3; i++) {
    c.beginPath();
    c.arc(0, 0, 14 - i * 4, i * 0.8, i * 0.8 + 4.5);
    c.strokeStyle = ["#dcb5ff", "#ffdda2", "#a3defa"][i];
    c.lineWidth = 2;
    c.stroke();
  }
  c.restore();
}
export function guardianPose(id, state, now, reduced = false, imminent = false) {
  const s = guardianMotion[id] || guardianMotion.thorn,
    t = reduced ? 0 : now / 1000,
    p = reduced ? 0 : clamp(state?.progress || 0),
    name = reduced ? "idle" : state?.name || "idle",
    a = Math.sin(Math.PI * p);
  let x = 0,
    y = reduced ? 0 : Math.sin((t * 2) / s.weight) * 2,
    scale = 1,
    angle = reduced ? 0 : Math.sin(t * 1.4) * 0.025,
    alpha = 1;
  if (name === "guardianEntry") {
    x = 30 * (1 - ease(p));
    scale = 0.8 + 0.2 * ease(p);
    alpha = ease(p);
  }
  if (name === "guardianAttack") {
    const pre = Math.sin(Math.PI * clamp(p / 0.25)),
      hit = Math.sin(Math.PI * clamp((p - 0.15) / 0.56));
    x = -6 * pre + 12 * hit;
    y -= 7 * hit;
    scale = 1 - 0.045 * pre + 0.14 * hit;
    angle = 0.06 * pre - 0.08 * hit;
  }
  if (name === "guardianHit") {
    x = Math.sin(p * TAU * 3) * (1 - p) * 7;
    scale = 1 - 0.07 * a;
  }
  if (name === "guardianStage") {
    scale = 1 + 0.2 * a;
    angle = Math.sin(TAU * p) * 0.08;
    y -= 10 * a;
    alpha = 0.75 + 0.25 * Math.abs(Math.cos(TAU * p));
  }
  if (name === "guardianDefeat") {
    x = Math.sin(p * TAU * 2) * (1 - p) * 9;
    y += 18 * ease(p);
    scale = 1 + 0.1 * a - 0.35 * ease(p);
    alpha = 1 - smooth((p - 0.35) / 0.65);
  }
  if (imminent && !reduced && name === "idle") scale += 0.035 * (1 + Math.sin(t * 4));
  return { x, y, scale, angle, alpha, name, p };
}
// A large, reactive guardian presence stays behind the actual collision layer.
export function paintGuardianPresence(
  c,
  art,
  boss,
  status,
  state,
  now,
  reduced,
  bottom,
  danger,
  aiming = false
) {
  if (!boss || !status) return;
  const bounds = portraitBounds(bottom, danger);
  if (!bounds) return;
  const total = status.total || (status.stage === 1 ? 6 : 9);
  c.save();
  c.beginPath();
  c.rect(0, bottom, 360, Math.max(0, danger - bottom - 13));
  c.clip();
  paintGuardianPainting(c, boss.id, state, now, {
    ...bounds,
    art,
    phase: status.stage,
    remaining: status.remaining,
    total,
    reduced,
    imminent: boss.countdown <= 1,
    aiming,
  });
  c.restore();
  const spec = guardianMotion[boss.id] || guardianMotion.thorn;
  c.save();
  c.globalAlpha = aiming ? 0.55 : 0.92;
  for (let i = 0; i < total; i++) {
    const x = 180 + (i - (total - 1) / 2) * Math.min(14, 300 / total);
    ellipse(c, x, bounds.pipY, 4.3, 4.3, i < status.remaining ? spec.color : "#292138");
    if (i < status.remaining) ring(c, x, bounds.pipY, 5.2, spec.accent, 1);
  }
  c.restore();
}
export function paintStageVista(c, chapter, w, h, now, elapsed, reduced = false) {
  if (!chapter) return;
  const phase = chapter.index || 1,
    k = Math.max(0, Math.min(1, (phase - 1) / 4));
  c.save();
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, `rgba(20,15,45,${0.07 + k * 0.13})`);
  g.addColorStop(0.65, "#101a3000");
  g.addColorStop(1, `rgba(21,11,35,${0.1 + k * 0.22})`);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  if (!reduced && elapsed >= 0 && elapsed < 1150) {
    const t = elapsed / 1150,
      a = Math.min(1, t * 8, (1 - t) * 4);
    c.globalAlpha = a;
    const y = h * 0.66;
    const grd = c.createLinearGradient(0, y - 38, 0, y + 38);
    grd.addColorStop(0, "#15132a00");
    grd.addColorStop(0.5, "#15132ae8");
    grd.addColorStop(1, "#15132a00");
    c.fillStyle = grd;
    c.fillRect(0, y - 38, w, 76);
    c.textAlign = "center";
    c.fillStyle = "#ffdf9a";
    c.font = "700 12px system-ui";
    c.fillText("STAGE " + phase + " · " + chapter.name.toUpperCase(), w / 2, y - 8, w - 24);
    c.fillStyle = "#fff6df";
    c.font = "600 12px system-ui";
    c.fillText(chapter.mechanic, w / 2, y + 10, w - 24);
  }
  c.restore();
}
export function paintGuardian(c, art, boss, state, now, reduced) {
  if (!boss || !ready(art)) return;
  const spec = guardianMotion[boss.id] || guardianMotion.thorn,
    p = guardianPose(boss.id, state, now, reduced, boss.countdown <= 1);
  c.save();
  c.translate(309 + p.x, 478 + p.y);
  c.rotate(p.angle);
  c.scale(p.scale, p.scale);
  c.globalAlpha = p.alpha * 0.73;
  ellipse(c, 0, 0, 32, 32, "#1e183ecb");
  ring(c, 0, 0, 33, boss.phase === 3 ? "#ffaed8" : spec.color, 1.5);
  c.save();
  c.beginPath();
  c.arc(0, 0, 30, 0, TAU);
  c.clip();
  const k = Math.max(60 / art.naturalWidth, 60 / art.naturalHeight);
  c.drawImage(
    art,
    (-art.naturalWidth * k) / 2,
    (-art.naturalHeight * k) / 2,
    art.naturalWidth * k,
    art.naturalHeight * k
  );
  c.restore();
  if (boss.countdown <= 1 || p.name === "guardianAttack") {
    c.globalAlpha = 0.6 * p.alpha;
    ring(c, 0, 0, 35, spec.accent, 2);
  }
  c.restore();
}
function bolt(c, x, y, xx, yy, col, seed) {
  c.beginPath();
  c.moveTo(x, y);
  for (let j = 1; j < 7; j++) {
    const t = j / 7;
    c.lineTo(lerp(x, xx, t) + Math.sin(j * 31 + seed) * 14, lerp(y, yy, t));
  }
  c.lineTo(xx, yy);
  c.strokeStyle = col;
  c.lineWidth = 2.5;
  c.stroke();
}
function gear(c, x, y, r, rot, col) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  ring(c, 0, 0, r, col, 3);
  ring(c, 0, 0, r * 0.37, col, 2);
  for (let i = 0; i < 8; i++) {
    c.rotate(TAU / 8);
    c.fillStyle = col;
    c.fillRect(-2, -r - 3, 4, 6);
  }
  c.restore();
}
export function paintGuardianEffect(c, state, boss, now, reduced) {
  if (reduced || !state) return;
  const spec = guardianMotion[state.id || boss?.id] || guardianMotion.thorn,
    p = state.progress,
    a = Math.sin(Math.PI * p);
  c.save();
  if (state.name === "guardianStage") {
    c.globalAlpha = 0.8 * (1 - p);
    for (let i = 0; i < 3; i++) ring(c, 309, 478, 30 + ease(p) * 65 + i * 9, spec.color, 2);
    c.restore();
    return;
  }
  if (state.name === "guardianEntry") {
    c.globalAlpha = 0.55 * (1 - p);
    ring(c, 309, 478, 34 + 17 * p, spec.color, 2);
    c.restore();
    return;
  }
  if (state.name === "guardianHit") {
    c.globalAlpha = a * 0.85;
    for (let i = 0; i < 5; i++)
      star(
        c,
        309 + Math.cos((i * TAU) / 5) * 34,
        478 + Math.sin((i * TAU) / 5) * 34,
        3 + a * 3,
        spec.color
      );
    c.restore();
    return;
  }
  if (state.name === "guardianDefeat") {
    c.globalAlpha = (1 - p) * 0.85;
    ring(c, 309, 478, 32 + p * 92, spec.color, 3);
    for (let i = 0; i < 16; i++) {
      const z = (i * TAU) / 16,
        r = 22 + p * (40 + (i % 4) * 18);
      star(
        c,
        309 + Math.cos(z) * r,
        478 + Math.sin(z) * r,
        Math.max(1, 5 * (1 - p)),
        i % 2 ? spec.accent : spec.color
      );
    }
    c.restore();
    return;
  }
  if (state.name !== "guardianAttack") {
    c.restore();
    return;
  }
  c.globalAlpha = a * 0.6;
  const ox = 309,
    oy = 472;
  switch (spec.kind) {
    case "vine":
      for (let i = 0; i < 5; i++) {
        c.beginPath();
        c.moveTo(8 + i * 7, 500);
        c.bezierCurveTo(22 + i * 9, 440, 12 + i * 18, 330, 20 + i * 21, 500 - 340 * ease(p));
        c.strokeStyle = i % 2 ? spec.color : spec.accent;
        c.lineWidth = 3 + (i % 2);
        c.stroke();
        ellipse(c, 20 + i * 21, 500 - 340 * ease(p), 5, 2, spec.color);
      }
      break;
    case "slime":
      for (let i = 0; i < 12; i++) {
        const t = clamp(p * 1.4 - i * 0.035);
        ellipse(
          c,
          ox + ((i % 5) - 2) * 32 * t,
          oy - 310 * t + 120 * t * t,
          7 + (i % 3),
          5 + (i % 3),
          i % 2 ? spec.accent : spec.color
        );
      }
      break;
    case "tide":
      for (let i = 0; i < 4; i++) {
        const y = 500 - ease(clamp(p * 1.3 - i * 0.08)) * (250 - i * 34);
        c.beginPath();
        for (let x = 0; x <= 360; x += 20)
          c[x ? "lineTo" : "moveTo"](x, y + Math.sin(x / 38 + p * 9 + i) * 9);
        c.strokeStyle = i % 2 ? spec.accent : spec.color;
        c.lineWidth = 5 - i;
        c.stroke();
      }
      break;
    case "snow":
    case "breath":
      for (let i = 0; i < 17; i++) {
        const t = clamp(p * 1.35 - i * 0.026),
          x = lerp(ox, 30 + ((i * 57) % 300), t),
          y = lerp(oy, 70 + ((i * 31) % 230), t);
        star(c, x, y, 3 + (i % 3), spec.color);
        if (spec.kind === "breath") line(c, x, y, x + 13, y + 20, spec.accent, 1.7);
      }
      break;
    case "hammer":
      for (let i = 0; i < 4; i++)
        ring(c, 180, 170, 20 + ease(p) * (28 + i * 37), i % 2 ? spec.accent : spec.color, 3);
      for (let i = 0; i < 9; i++)
        star(c, 30 + ((i * 37) % 300), 190 + Math.sin(i * 3) * 65, 3 + 4 * a, spec.color);
      break;
    case "gears":
      for (let i = 0; i < 6; i++)
        gear(
          c,
          50 + (i % 3) * 127,
          105 + Math.floor(i / 3) * 125,
          12 + 4 * a,
          (i % 2 ? -1 : 1) * p * TAU,
          spec.color
        );
      break;
    case "gust":
      for (let i = 0; i < 5; i++) {
        c.beginPath();
        c.ellipse(
          180,
          320 - i * 50,
          28 + 125 * ease(p),
          11 + 9 * a,
          -0.22,
          Math.PI * 0.1,
          Math.PI * 1.8
        );
        c.strokeStyle = spec.color;
        c.lineWidth = 2;
        c.stroke();
      }
      break;
    case "lightning":
      for (let i = 0; i < 4; i++)
        bolt(c, ox, oy, 45 + i * 85, 80 + i * 32, spec.color, i + Math.floor(p * 12));
      break;
    case "prism":
      for (let i = 0; i < 8; i++) {
        const x = 40 + ((i * 79) % 285),
          y = 95 + ((i * 47) % 220);
        line(c, ox, oy, x, y, i % 2 ? spec.accent : spec.color, 1.4);
        star(c, x, y, 6 * a + 1, spec.color);
      }
      break;
    case "vortex":
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        for (let j = 0; j < 36; j++) {
          const z = j * 0.28 + p * TAU + i * 1.55,
            r = 3 + j * 3.6 * a,
            x = 180 + Math.cos(z) * r,
            y = 215 + Math.sin(z) * r;
          if (!j) c.moveTo(x, y);
          else c.lineTo(x, y);
        }
        c.strokeStyle = i % 2 ? spec.color : spec.accent;
        c.lineWidth = 2;
        c.stroke();
      }
      break;
  }
  c.restore();
}
export function paintSpectacle(c, state, now, reduced, w = 360) {
  if (reduced || !state) return;
  const p = state.progress,
    a = Math.sin(Math.PI * p),
    cast = state.name === "cast",
    over = state.name === "overdrive" || state.name === "guardianStage",
    spec = heroMotion[state.hero] || heroMotion.ember,
    col = cast ? spec.color : over ? "#f2b2ff" : "#ffe3a1";
  c.save();
  c.globalAlpha = a * 0.7;
  if (cast) {
    const x = 54,
      y = 556;
    for (let i = 0; i < 8; i++) {
      const t = clamp(p * 1.3 - i * 0.04),
        xx = lerp(x, 180 + ((i % 3) - 1) * 22, t),
        yy = lerp(y, 530 - (i % 2) * 14, t) - Math.sin(t * Math.PI) * 36,
        r = 4 + (i % 3);
      if (spec.cast === "lightning") bolt(c, x, y, xx, yy, col, i);
      else if (spec.cast === "snow") star(c, xx, yy, r, col);
      else if (spec.cast === "arrows") line(c, xx - 12, yy + 9, xx + 5, yy - 4, col, 2);
      else if (spec.cast === "leaves") ellipse(c, xx, yy, 6, 3, col);
      else if (spec.cast === "vortex") ring(c, xx, yy, r + 2, col, 1.5);
      else if (spec.cast === "alchemy")
        ring(c, xx, yy, r, ["#72dfd3", "#ffe185", "#d3b5ff"][i % 3], 1.7);
      else if (spec.cast === "gears") {
        ring(c, xx, yy, r, col, 2);
        star(c, xx, yy, r * 0.6, col);
      } else ellipse(c, xx, yy, r, r * 1.7, col);
    }
    ring(c, 180, 568, 13 + 45 * ease(p), col, 2);
  } else {
    const n = Math.min(30, 12 + Math.floor((state.count || 0) / 2));
    for (let i = 0; i < n; i++) {
      const z = i * 2.399963,
        r = 25 + ease(p) * (70 + (i % 6) * 23),
        x = 180 + Math.cos(z) * r,
        y = 265 + Math.sin(z) * r * 0.73;
      if (x > 6 && x < w - 6 && y > 8 && y < 505) {
        if (i % 3 === 0) ring(c, x, y, 3 + p * 6, col, 1);
        else star(c, x, y, 1.5 + a * ((i % 4) + 2), i % 2 ? col : "#fff9db");
      }
    }
    if (over) for (let i = 0; i < 3; i++) ring(c, 180, 568, 28 + ease(p) * 70 + i * 9, col, 2);
  }
  c.restore();
}
export function paintAtmosphere(c, world, now, reduced) {
  const t = reduced ? 0 : now / 1000;
  c.save();
  c.globalAlpha = 0.17;
  if (world === "bloomwood") {
    for (let i = 0; i < 5; i++)
      for (const side of [0, 1]) {
        const y = 370 + i * 27 + Math.sin(t * 0.8 + i) * 13,
          x = side ? 350 - 9 * Math.sin(t + i) : 9 + 9 * Math.sin(t + i);
        c.save();
        c.translate(x, y);
        c.rotate(t * 0.24 + i);
        ellipse(c, 0, 0, 5, 2, "#b8e69a");
        c.restore();
      }
  } else if (world === "frostpeak") {
    for (let i = 0; i < 12; i++)
      star(
        c,
        (i * 79 + 15) % 360,
        365 + ((((i * 43 + t * 11) % 140) + 140) % 140),
        1.7 + (i % 3) * 0.5,
        "#e8faff"
      );
  } else if (world === "cinderforge") {
    for (let i = 0; i < 10; i++)
      ellipse(
        c,
        ((i * 79 + 15) % 360) + Math.sin(t + i) * 8,
        505 - ((((i * 31 + t * 16) % 150) + 150) % 150),
        1.5,
        3,
        "#ffca82"
      );
  } else if (world === "storm-isles") {
    for (let i = 0; i < 4; i++) {
      const x = ((i * 131 + t * 12 + 360) % 420) - 30,
        y = 389 + i * 35;
      ellipse(c, x, y, 31, 6, "#dcecff");
      ellipse(c, x - 8, y - 3, 17, 7, "#f3f6ff");
    }
  } else
    for (let i = 0; i < 9; i++)
      star(
        c,
        180 + Math.cos((i * TAU) / 9 + t * 0.15) * (135 + (i % 2) * 18),
        462 + Math.sin((i * TAU) / 9 + t * 0.15) * 43,
        2 + (i % 3),
        "#efcaff"
      );
  c.restore();
}
