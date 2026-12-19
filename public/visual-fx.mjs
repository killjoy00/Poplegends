import { catalogIcon } from "./art/catalog-icons.mjs";
// Pop Legends presentation helpers. These functions never mutate the game simulation.
const TAU = Math.PI * 2,
  clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const themes = Object.freeze({
  bloomwood: {
    light: "#bdebad",
    accent: "#83d59e",
    dark: "#123a3a",
    motes: "leaves",
    glyph: "leaf",
  },
  frostpeak: {
    light: "#d4f5ff",
    accent: "#69d9ff",
    dark: "#1a3657",
    motes: "snow",
    glyph: "frost",
  },
  cinderforge: {
    light: "#ffe4ac",
    accent: "#ff9659",
    dark: "#542a33",
    motes: "embers",
    glyph: "fire",
  },
  "storm-isles": {
    light: "#e3f4ff",
    accent: "#a7baff",
    dark: "#303c69",
    motes: "wind",
    glyph: "storm",
  },
  "void-citadel": {
    light: "#efd3ff",
    accent: "#d28aff",
    dark: "#351b58",
    motes: "stars",
    glyph: "void",
  },
});
export const orbTints = {
  rose: "#ff79b4",
  gold: "#ffe17e",
  mint: "#8cf2b1",
  sky: "#86dcff",
  violet: "#d8a3ff",
};
export function renderScale(dpr = 1) {
  return Math.max(1, Math.min(2, Number.isFinite(dpr) ? dpr : 1));
}
export function fitBoard(canvas, ctx, w, h, dpr = 1) {
  const k = renderScale(dpr),
    aw = Math.round(w * k),
    ah = Math.round(h * k);
  if (canvas.width !== aw || canvas.height !== ah) {
    canvas.width = aw;
    canvas.height = ah;
  }
  ctx.setTransform(aw / w, 0, 0, ah / h, 0, 0);
  return k;
}
export function smooth(t) {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}
export function displayedOffset(previous, current, elapsed, duration = 210) {
  return previous + (current - previous) * smooth(duration > 0 ? elapsed / duration : 1);
}
export function feedback(result, streak = 0) {
  if (!result) return null;
  const matched = result.matched || 0,
    dropped = result.dropped || 0,
    extra = result.extra || 0,
    cracked = result.cracked || 0,
    total = matched + dropped + extra;
  if (result.bossDefeated)
    return {
      title: "GUARDIAN DEFEATED",
      subtitle: total ? total + " bubbles cleared" : "Victory",
      kind: "victory",
    };
  if (result.attack) return { title: "GUARDIAN ATTACK", subtitle: result.attack, kind: "danger" };
  if (total >= 12)
    return {
      title: "Big cascade",
      subtitle: "+" + (result.points || 0) + " points · " + total + " bubbles",
      kind: "epic",
    };
  if (dropped >= 4)
    return {
      title: "" + dropped + " dropped",
      subtitle: "+" + (result.points || 0) + " points · " + dropped + " dropped",
      kind: "gold",
    };
  if (streak >= 3 && matched)
    return {
      title: "COMBO ×" + streak,
      subtitle: "+" + (result.points || 0) + " points",
      kind: "gold",
    };
  if (matched >= 3)
    return {
      title: "+" + (result.points || 0),
      subtitle: result.banks ? "Bank-shot match" : (result.matchSize ?? matched) + " matched",
      kind: "normal",
    };
  if (cracked)
    return {
      title: "ARMOR BROKEN",
      subtitle: cracked + " protective layers cracked",
      kind: "normal",
    };
  return null;
}
function circle(c, x, y, r, fill, stroke, width = 1) {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke();
  }
}
function star(c, x, y, r, fill) {
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2,
      d = i % 2 ? r * 0.28 : r;
    if (i === 0) c.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    else c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}
function gem(c, x, y, r, color) {
  c.beginPath();
  c.moveTo(x, y - r);
  c.lineTo(x + r * 0.75, y);
  c.lineTo(x, y + r);
  c.lineTo(x - r * 0.75, y);
  c.closePath();
  c.fillStyle = color;
  c.fill();
  c.strokeStyle = "#ffe4a0";
  c.lineWidth = 1.2;
  c.stroke();
  c.beginPath();
  c.moveTo(x, y - r + 1);
  c.lineTo(x, y + 1);
  c.lineTo(x - r * 0.65, y);
  c.closePath();
  c.fillStyle = "#ffffff80";
  c.fill();
}
const arenaCache = new WeakMap();
let fallbackArena = null;
function arenaCanvas(art, world, w, h, danger) {
  const ready = !!(art?.complete && art.naturalWidth),
    key = world + ":" + w + ":" + h + ":" + danger + ":" + ready;
  let cache = art && typeof art === "object" ? arenaCache.get(art) : fallbackArena;
  if (cache?.key === key) return cache.el;
  const el = document.createElement("canvas");
  el.width = w * 2;
  el.height = h * 2;
  const c = el.getContext("2d");
  c.scale(2, 2);
  const t = themes[world] || themes.bloomwood;
  c.fillStyle = t.dark;
  c.fillRect(0, 0, w, h);
  if (ready) {
    const k = Math.max(w / art.naturalWidth, h / art.naturalHeight),
      aw = art.naturalWidth * k,
      ah = art.naturalHeight * k;
    c.drawImage(art, (w - aw) / 2, (h - ah) / 2, aw, ah);
  }
  // Keep the illustration visible at the edges and in empty board space, but never obscure a shot.
  const veil = c.createLinearGradient(0, 0, 0, h);
  veil.addColorStop(0, "#100a24a8");
  veil.addColorStop(0.24, "#160e309c");
  veil.addColorStop(0.62, "#140e2985");
  veil.addColorStop(0.84, "#18112d7d");
  veil.addColorStop(1, "#140d27e8");
  c.fillStyle = veil;
  c.fillRect(0, 0, w, h);
  const vignette = c.createRadialGradient(
    w / 2,
    h * 0.48,
    Math.max(20, w * 0.15),
    w / 2,
    h * 0.48,
    h * 0.64
  );
  vignette.addColorStop(0, "#110d2100");
  vignette.addColorStop(1, "#100a246b");
  c.fillStyle = vignette;
  c.fillRect(0, 0, w, h);
  // Architectural floor and filigree sit outside the matching grid.
  const floor = c.createLinearGradient(0, danger - 8, 0, h);
  floor.addColorStop(0, "#2b184316");
  floor.addColorStop(0.34, "#271a47b0");
  floor.addColorStop(1, "#140e29");
  c.fillStyle = floor;
  c.fillRect(0, danger - 8, w, h - danger + 8);
  c.save();
  c.globalAlpha = 0.3;
  for (let row = 0; row < 3; row++) {
    const y = danger + 24 + row * 30;
    c.strokeStyle = "#c3a17a";
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(0, y);
    c.lineTo(w, y);
    c.stroke();
    for (let col = -1; col <= 6; col++) {
      const x = col * 64 + (row % 2) * 32;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + 4, y + 30);
      c.stroke();
    }
  }
  c.restore();
  for (const side of [0, 1]) {
    const x = side ? w - 3 : 3;
    const m = c.createLinearGradient(x - 4, 0, x + 4, 0);
    m.addColorStop(0, "#5c2b22");
    m.addColorStop(0.25, "#bc743b");
    m.addColorStop(0.52, "#fff0b9");
    m.addColorStop(0.7, "#e4b562");
    m.addColorStop(1, "#814320");
    c.fillStyle = m;
    c.fillRect(x - 2.5, 0, 5, danger + 5);
    for (const y of [8, danger - 4]) gem(c, x, y, 5, t.accent);
  }
  c.strokeStyle = "#f3d18f9c";
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(0, 4);
  c.lineTo(w, 4);
  c.stroke();
  const halo = c.createRadialGradient(w / 2, h - 41, 4, w / 2, h - 41, 98);
  halo.addColorStop(0, t.accent + "59");
  halo.addColorStop(1, t.accent + "00");
  c.fillStyle = halo;
  c.fillRect(0, h - 130, w, 130);
  cache = { key, el };
  if (art && typeof art === "object") arenaCache.set(art, cache);
  else fallbackArena = cache;
  return el;
}
export function paintArena(c, art, world, w, h, danger, now = 0, pressure = 0, reduced = false) {
  const t = themes[world] || themes.bloomwood;
  c.drawImage(arenaCanvas(art, world, w, h, danger), 0, 0, w, h);
  // Decorative motes are few, inexpensive and behind all bubbles.
  const time = reduced ? 0 : now / 1000;
  for (let i = 0; i < 19; i++) {
    const base = (i * 101 + 19) % w,
      x = 12 + ((((base + Math.sin(time * 0.43 + i) * 12) % (w - 24)) + (w - 24)) % (w - 24)),
      y =
        20 +
        ((((i * 73 + time * (t.motes === "embers" ? -10 : 5) + h * 20) % (h - 45)) + (h - 45)) %
          (h - 45)),
      r = 1.1 + (i % 3) * 0.4;
    c.save();
    c.globalAlpha = 0.18 + (i % 4) * 0.055;
    if (t.motes === "stars" || i % 5 === 0) star(c, x, y, r * 1.8, t.light);
    else if (t.motes === "leaves") {
      c.translate(x, y);
      c.rotate(i + time * 0.22);
      c.beginPath();
      c.ellipse(0, 0, r * 1.9, r * 0.8, 0, 0, TAU);
      c.fillStyle = t.light;
      c.fill();
    } else if (t.motes === "wind") {
      c.strokeStyle = t.light;
      c.lineWidth = 1.1;
      c.beginPath();
      c.moveTo(x - 4, y);
      c.quadraticCurveTo(x, y - 2, x + 5, y);
      c.stroke();
    } else circle(c, x, y, r, t.light);
    c.restore();
  }
  // Warning intensity is driven by actual proximity to the next descent.
  const hot = pressure >= 0.8,
    glow = hot ? (reduced ? 0.75 : 0.72 + Math.sin(time * 4) * 0.15) : 0.46;
  c.save();
  c.globalAlpha = glow;
  const line = c.createLinearGradient(0, danger - 15, 0, danger + 12);
  line.addColorStop(0, "#ff9b4600");
  line.addColorStop(0.55, hot ? "#ff6947" : "#ffd27b");
  line.addColorStop(1, "#ff9b4600");
  c.fillStyle = line;
  c.fillRect(5, danger - 4, w - 10, 8);
  c.restore();
  c.save();
  c.setLineDash([7, 6]);
  c.strokeStyle = hot ? "#ffb093" : "#ffdda0";
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(5, danger);
  c.lineTo(w - 5, danger);
  c.stroke();
  c.restore();
  for (const x of [8, w - 8]) gem(c, x, danger, 5, hot ? "#f47663" : "#f8c879");
}
export function paintShotTrail(c, flight, reduced = false) {
  if (reduced || !flight?.trail?.length) return;
  const tint = orbTints[flight.color] || orbTints.gold;
  for (let i = 0; i < flight.trail.length; i++) {
    const p = flight.trail[i],
      a = (i + 1) / flight.trail.length;
    c.save();
    c.globalAlpha = a * 0.32;
    circle(c, p.x, p.y, 2 + a * 7, tint);
    c.restore();
    if (i % 3 === 0) {
      c.save();
      c.globalAlpha = a * 0.65;
      star(c, p.x, p.y, 2 + a * 2, "#fff7d0");
      c.restore();
    }
  }
}
export function paintHeroMedallion(c, art, id, x, y, now, reduced = false, react = false) {
  const bob = reduced ? 0 : Math.sin(now / 620) * 1.2 + (react ? Math.sin(now / 55) * 1.1 : 0);
  c.save();
  c.translate(x, y + bob);
  circle(c, 0, 0, 24, "#271746", "#c88e49", 2);
  circle(c, 0, 0, 22, null, "#ffe6ab", 1.3);
  c.save();
  c.beginPath();
  c.arc(0, 0, 20, 0, TAU);
  c.clip();
  if (art?.complete && art.naturalWidth) {
    const k = Math.max(40 / art.naturalWidth, 40 / art.naturalHeight);
    c.drawImage(
      art,
      (-art.naturalWidth * k) / 2,
      (-art.naturalHeight * k) / 2,
      art.naturalWidth * k,
      art.naturalHeight * k
    );
  } else {
    circle(c, 0, 0, 20, "#604080");
    star(c, 0, 0, 12, "#ffd581");
  }
  c.restore();
  gem(c, 0, 23, 4.4, react ? "#ffdc7e" : "#b78fff");
  c.restore();
}
export function paintImpact(c, p, age) {
  if (age < 0 || age >= 1) return;
  const tint = orbTints[p.color] || orbTints.gold,
    fade = (1 - age) * (1 - age),
    x = p.x,
    y = p.y;
  c.save();
  c.globalAlpha = fade * 0.82;
  if (!p.fall) {
    circle(c, x, y, 9 + age * 31, null, tint, 1.5 + (1 - age) * 2);
    circle(c, x, y, 3 + age * 17, null, "#fff8df", 1.25);
    for (let i = 0; i < 6; i++) {
      const a = ((i + (p.cCell || 0) * 0.13) * TAU) / 6,
        d = 9 + age * (26 + (i % 3) * 5);
      star(
        c,
        x + Math.cos(a) * d,
        y + Math.sin(a) * d,
        Math.max(0.7, 3.9 * (1 - age)),
        i % 2 ? tint : "#fff1b8"
      );
    }
  } else if (!p.groupPivot) {
    for (let i = 0; i < 3; i++) {
      star(c, x + (i - 1) * 6, y + age * 48 - i * 9, 2.3 * (1 - age), "#ffe9b5");
    }
  }
  c.restore();
}
export function paintCallout(c, data, age, w, y) {
  if (!data || age < 0 || age > 1) return;
  const alpha = clamp((1 - age) * 3, 0, 1),
    lift = 9 * smooth(age);
  c.save();
  c.translate(w / 2, y - lift);
  c.globalAlpha = alpha;
  const danger = data.kind === "danger",
    epic = data.kind === "epic" || data.kind === "victory",
    tint = danger ? "#ffd7bb" : epic ? "#ffe49a" : "#fff1cd";
  const width = Math.min(w - 20, Math.max(132, data.title.length * 9 + 34));
  c.fillStyle = danger ? "#64263bdf" : "#251745e8";
  c.beginPath();
  c.roundRect(-width / 2, -20, width, 43, 12);
  c.fill();
  c.strokeStyle = danger ? "#ff947c" : "#e7ba64";
  c.lineWidth = 1.2;
  c.stroke();
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = "900 " + (data.title.length > 21 ? 12 : epic ? 15 : 14) + "px system-ui";
  c.fillStyle = tint;
  c.fillText(data.title, 0, -7, width - 18);
  c.font = "600 10px system-ui";
  c.fillStyle = "#fff6de";
  c.fillText(data.subtitle || "", 0, 9, width - 12);
  if (epic) {
    star(c, -width / 2 + 8, -20, 5, "#fff0b0");
    star(c, width / 2 - 8, 22, 5, "#fff0b0");
  }
  c.restore();
}
export function paintBossPulse(c, w, h, age, world) {
  if (age < 0 || age >= 1) return;
  const tint = (themes[world] || themes["void-citadel"]).accent;
  c.save();
  c.globalAlpha = (1 - age) * 0.28;
  for (const x of [0, w]) {
    const g = c.createLinearGradient(x, 0, x === 0 ? 45 : w - 45, 0);
    g.addColorStop(0, tint);
    g.addColorStop(1, tint + "00");
    c.fillStyle = g;
    c.fillRect(x === 0 ? 0 : w - 45, 0, 45, h);
  }
  c.restore();
}
// Hand-authored, shaded jewel icons for genuine interactive UI elements.
const motifs = {
  fire: [
    "#fa7e55",
    "#9c3042",
    "M32 6C42 19 24 22 37 32C43 25 44 20 47 17C58 42 43 55 31 55C14 55 8 43 15 31C20 41 20 25 32 6Z",
  ],
  frost: [
    "#99eaff",
    "#366aa8",
    "M29 7H35V22L46 14L50 19L37 30L50 40L46 45L35 37V54H29V37L17 45L13 40L27 30L13 19L17 14L29 22Z",
  ],
  storm: ["#ffe080", "#8d60c9", "M36 6L15 34H30L25 57L51 26H35L43 6Z"],
  leaf: [
    "#bcf0a0",
    "#397f66",
    "M51 9C29 7 12 17 11 34C10 49 26 56 40 45C54 34 49 20 51 9ZM18 51L43 20L47 23L22 55Z",
  ],
  void: [
    "#dfb5ff",
    "#663caa",
    "M33 7C45 7 55 17 55 29C55 43 44 54 31 54C18 54 9 45 9 33C9 23 17 15 27 15C37 15 43 22 43 30C43 37 38 42 32 42C25 42 22 38 22 33C22 29 26 26 30 28C26 20 17 26 17 34C17 43 25 48 32 48C43 48 49 38 49 29C49 20 42 13 33 13Z",
  ],
  bank: ["#9edcff", "#3379aa", "M10 48L22 48L22 39L42 20L42 30H50V7H27V15H38L14 36L14 40H10Z"],
  gold: [
    "#ffdf7d",
    "#ad6727",
    "M32 8C46 8 55 18 55 32S46 56 32 56S9 46 9 32S18 8 32 8ZM32 16L36 27L49 27L39 35L42 47L32 40L22 47L25 35L15 27L28 27Z",
  ],
  shield: [
    "#c7def5",
    "#6379ae",
    "M32 8L53 17V34C53 47 38 55 32 58C26 55 11 47 11 34V17ZM32 18L21 22V34C21 42 29 47 32 49C35 47 43 42 43 34V22Z",
  ],
  prism: ["#f7c6ff", "#a25ee4", "M32 5L55 29L32 59L9 29ZM32 15L21 29L32 46L43 29Z"],
  star: ["#fff0ac", "#9c6c35", "M32 5L39 24L59 32L39 40L32 59L25 40L5 32L25 24Z"],
  relic: [
    "#eacbff",
    "#7852b4",
    "M17 9H47L54 18L49 49L32 57L15 49L10 18ZM24 19L19 32L32 45L45 32L40 19Z",
  ],
  shop: ["#ffe5a0", "#9d5b39", "M8 24L14 10H50L56 24V53H8ZM14 30V47H25V30ZM33 30V39H49V30Z"],
  route: [
    "#c7ecb9",
    "#438b8d",
    "M32 7L56 32L32 57L8 32ZM32 15L17 32L32 49L47 32ZM33 21L42 32L29 43L25 30Z",
  ],
  hero: [
    "#ffd1a6",
    "#ba6751",
    "M32 20C21 20 18 32 18 38C18 48 25 55 32 55C39 55 46 48 46 38C46 32 43 20 32 20ZM13 11C8 10 6 16 8 21C10 28 16 29 19 25C22 20 18 12 13 11ZM27 7C23 7 21 14 23 20C25 24 31 23 32 17C33 12 31 7 27 7ZM47 11C42 12 39 20 43 25C46 29 52 26 54 21C56 16 52 10 47 11Z",
  ],
  guardian: [
    "#cde4ff",
    "#6f59b4",
    "M10 10L22 25L32 10L42 25L54 10L52 36L43 51L32 56L21 51L12 36ZM18 32L26 41L28 33ZM46 32L36 33L38 41Z",
  ],
  forge: [
    "#ffda8b",
    "#b27049",
    "M7 28H56L51 38H40L38 48H49V55H15V48H26L24 38H14ZM34 7L53 15L48 24L29 16L18 31L11 26L26 6Z",
  ],
  book: [
    "#dcc2ff",
    "#8356bd",
    "M6 14Q20 8 32 19Q44 8 58 14V51Q43 45 32 55Q21 45 6 51ZM11 20V43Q20 40 29 45V24Q20 17 11 20ZM35 24V45Q44 40 53 43V20Q44 17 35 24Z",
  ],
  daily: [
    "#ffe0a2",
    "#ad6d45",
    "M9 14H17V7H23V14H41V7H47V14H55V56H9ZM15 23V49H49V23ZM20 33L26 41L43 27L47 32L26 48L15 37Z",
  ],
  play: ["#d1ffa5", "#4e9c59", "M19 9L52 32L19 55Z"],
  launcher: [
    "#ffdf96",
    "#ad693c",
    "M14 40L40 16L52 25L29 48L43 48V55H12V48H19ZM35 14L42 6L57 18L50 26Z",
  ],
};
export function iconFor(item) {
  const id = item?.id || "";
  if (catalogIcon(id)) return "catalog:" + id;
  if (item?.legendary)
    return (
      {
        legend_phoenix: "fire",
        legend_prism: "prism",
        legend_thunder: "storm",
        legend_time: "frost",
        legend_gravity: "void",
        legend_mirror: "bank",
        legend_familiar: "leaf",
        legend_nova: "star",
      }[id] || "star"
    );
  if (item?.requires) return "prism";
  if (/fire|ember|flare|magma|bonfire|cinder|sunbrand|blastsmith|sunforge/.test(id)) return "fire";
  if (/frost|snow|freeze|ice|glacier|coolhead|lullaby|ward/.test(id)) return "frost";
  if (/storm|lightning|thunder|volt|static|forked|charge|chain/.test(id)) return "storm";
  if (/bank|ricochet|corner|crossfire|rebound|precision|trickster|comet/.test(id)) return "bank";
  if (/gold|coin|fortune|treasure|hoard|bounty|patron|mint|market|salvage|jackpot/.test(id))
    return "gold";
  if (/void|moon|gravity|dark|eclipse|night|mirror/.test(id)) return "void";
  if (/armor|shell|resolve|brass|crack|shield/.test(id)) return "shield";
  if (/familiar|sprout|owl|fox|leaf|bloom|moss|anchor|root|wildgrove/.test(id)) return "leaf";
  if (id === "shop") return "shop";
  if (["elite", "cache", "trail"].includes(id)) return "route";
  const ops = (item?.effects || []).map((e) => e.op);
  if (ops.includes("adapt")) return "prism";
  if (ops.includes("gold") || ops.includes("hoard")) return "gold";
  if (ops.includes("lift") || ops.includes("budget")) return "frost";
  if (ops.includes("strike")) return "storm";
  return "star";
}
const iconCache = new Map();
export function iconURI(kind = "star") {
  if (kind.startsWith("catalog:")) return catalogIcon(kind.slice(8)) || iconURI("star");
  if (iconCache.has(kind)) return iconCache.get(kind);
  const [light, dark, path] = motifs[kind] || motifs.star;
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><defs><linearGradient id="r" x2=".7" y2="1"><stop stop-color="#ffebb2"/><stop offset=".28" stop-color="#eab25c"/><stop offset=".65" stop-color="#96602e"/><stop offset="1" stop-color="#ffe3a0"/></linearGradient><radialGradient id="b" cx=".3" cy=".22" r=".85"><stop stop-color="' +
    dark +
    '"/><stop offset="1" stop-color="#201331"/></radialGradient><linearGradient id="g" x2=".4" y2="1"><stop stop-color="#fff9df"/><stop offset=".36" stop-color="' +
    light +
    '"/><stop offset="1" stop-color="' +
    dark +
    '"/></linearGradient></defs><rect x="3" y="4" width="74" height="74" rx="17" fill="#10091e"/><rect x="3" y="2" width="74" height="74" rx="17" fill="url(#r)"/><rect x="7" y="6" width="66" height="66" rx="13" fill="url(#b)" stroke="#fff0c1" stroke-opacity=".6"/><g transform="translate(8 6)"><path d="' +
    path +
    '" fill-rule="evenodd" fill="#100a22" transform="translate(0 2)" opacity=".65"/><path d="' +
    path +
    '" fill-rule="evenodd" fill="url(#g)" stroke="' +
    light +
    '" stroke-width="1.1" stroke-linejoin="round"/></g><path d="M11 20Q13 10 25 10" fill="none" stroke="#fff1c0" stroke-width="2.5" stroke-linecap="round" opacity=".8"/><path d="M65 9L67 15 73 17 67 19 65 25 63 19 57 17 63 15Z" fill="#fff2c0"/></svg>';
  const url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  iconCache.set(kind, url);
  return url;
}
