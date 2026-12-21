import { heroMotion } from "./actors.mjs";
// Event-driven presentation primitives. Never mutate gameplay state.
const TAU = Math.PI * 2,
  clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = (t) => 1 - Math.pow(1 - clamp(t), 3);
const colors = {
  rose: "#ffc3e0",
  gold: "#fff2a4",
  mint: "#a6ffc8",
  sky: "#bdefff",
  violet: "#e0bbff",
};
const themes = {
  bloomwood: ["#b5eeb5", "#66bb9b"],
  frostpeak: ["#def7ff", "#72caff"],
  cinderforge: ["#ffe2a1", "#ef9256"],
  "storm-isles": ["#eff4ff", "#9fbcf8"],
  "void-citadel": ["#efd3ff", "#b881ee"],
};
function line(c, x, y, xx, yy, color, width = 1) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(xx, yy);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
function ring(c, x, y, r, color, width = 1) {
  c.beginPath();
  c.arc(x, y, Math.max(0, r), 0, TAU);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
function ellipse(c, x, y, rx, ry, color, angle = 0) {
  c.beginPath();
  c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), angle, 0, TAU);
  c.fillStyle = color;
  c.fill();
}
function shard(c, x, y, r, a, color) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.beginPath();
  c.moveTo(0, -r);
  c.lineTo(r * 0.65, 0);
  c.lineTo(0, r * 0.8);
  c.lineTo(-r * 0.4, 0);
  c.closePath();
  c.fillStyle = color;
  c.fill();
  c.restore();
}
export function spring(t) {
  t = clamp(t);
  return t === 1 ? 1 : 1 - Math.exp(-6 * t) * Math.cos(t * 9);
}
export function attachment(from, to, t) {
  const k = spring(t);
  return {
    x: from.x + (to.x - from.x) * k,
    y: from.y + (to.y - from.y) * k,
    sx: 1 + 0.12 * Math.sin(Math.PI * clamp(t)),
    sy: 1 - 0.12 * Math.sin(Math.PI * clamp(t)),
  };
}
export function formationPoint(from, to, t) {
  const k = ease(t);
  return {
    x: from.x + (to.x - from.x) * k,
    y: from.y + (to.y - from.y) * k - Math.sin(Math.PI * clamp(t)) * 7,
  };
}
export function wobble(distance, t) {
  return Math.max(0, 1 - distance / 92) * Math.exp(-5 * clamp(t)) * Math.sin(clamp(t) * 12) * 2.3;
}
export function fallGroups(removed, neighbors, key) {
  const map = new Map(removed.filter((b) => b.fall).map((b) => [key(b.r, b.c), b])),
    seen = new Set(),
    groups = new Map();
  for (const [id, b] of map) {
    if (seen.has(id)) continue;
    const q = [b],
      items = [];
    while (q.length) {
      const a = q.pop(),
        k = key(a.r, a.c);
      if (seen.has(k)) continue;
      seen.add(k);
      items.push(a);
      for (const n of neighbors(a.r, a.c)) {
        const v = map.get(key(...n));
        if (v && !seen.has(key(...n))) q.push(v);
      }
    }
    const pivot = items.reduce(
      (a, v) => ({ r: a.r + v.r / items.length, c: a.c + v.c / items.length }),
      { r: 0, c: 0 }
    );
    for (const v of items) groups.set(key(v.r, v.c), { id, pivot, count: items.length });
  }
  return groups;
}
export function paintWorldLife(c, world, now, reduced) {
  const time = reduced ? 0 : now / 1000,
    [light, accent] = themes[world] || themes.bloomwood;
  c.save();
  c.globalAlpha = 0.17;
  if (world === "bloomwood") {
    for (const x of [20, 340]) {
      for (let i = 0; i < 7; i++) {
        const y = 170 + i * 48;
        const sway = Math.sin(time * 0.8 + i + x) * 8;
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + sway, y - 23, x + (x < 180 ? 12 : -12) + sway, y - 37);
        c.strokeStyle = accent;
        c.lineWidth = 1.8;
        c.stroke();
        ellipse(c, x + sway, y - 19, 8, 3, light, sway * 0.05);
      }
      for (let i = 0; i < 9; i++) {
        const y = 90 + ((i * 31 + time * 45) % 370);
        line(c, x + (i % 3) * 2, y, x + (i % 3) * 2, y + 15, light, 1);
      }
    }
  } else if (world === "frostpeak") {
    for (let i = 0; i < 7; i++) {
      const x = (i * 57 + 17) % 360,
        y = 85 + ((i * 51 + time * 14) % 415);
      shard(c, x, y, 4 + Math.sin(time + i), time * 0.3 + i, light);
    }
    for (let i = 0; i < 4; i++) {
      const x = i % 2 ? 335 : 25,
        y = 120 + i * 91;
      ring(c, x, y, 8 + Math.sin(time + i) * 3, accent, 1);
    }
  } else if (world === "cinderforge") {
    for (let i = 0; i < 4; i++) {
      const x = i % 2 ? 340 : 20,
        y = 120 + i * 102,
        r = 12 + (i % 2) * 4;
      c.save();
      c.translate(x, y);
      c.rotate(time * (i % 2 ? 0.36 : -0.32));
      ring(c, 0, 0, r, accent, 2);
      ring(c, 0, 0, r * 0.42, light, 1);
      for (let j = 0; j < 8; j++) {
        c.rotate(TAU / 8);
        c.fillStyle = accent;
        c.fillRect(-2, -r - 4, 4, 6);
      }
      c.restore();
    }
    for (let i = 0; i < 8; i++) {
      const y = 480 - ((i * 45 + time * 28) % 350);
      ellipse(c, 12 + (i % 2) * 330 + Math.sin(time + i) * 4, y, 2, 4, light);
    }
  } else if (world === "storm-isles") {
    for (let i = 0; i < 5; i++) {
      const x = ((i * 91 + time * 11) % 440) - 40,
        y = 140 + i * 65;
      ellipse(c, x, y, 32, 5, light);
      ellipse(c, x + 13, y - 3, 17, 6, accent);
    }
    for (const x of [22, 338]) {
      c.save();
      c.translate(x, 420);
      c.rotate(time * 0.65);
      for (let j = 0; j < 4; j++) {
        c.rotate(TAU / 4);
        line(c, 0, 0, 0, -21, light, 2);
        ellipse(c, 3, -13, 3, 8, accent, -0.4);
      }
      c.restore();
    }
  } else {
    for (let i = 0; i < 4; i++) {
      const x = i % 2 ? 337 : 23,
        y = 150 + i * 100;
      ring(c, x, y, 15 + 3 * Math.sin(time + i), accent, 1.2);
      for (let j = 0; j < 3; j++) {
        const a = time * 0.6 + (j * TAU) / 3;
        shard(c, x + Math.cos(a) * 14, y + Math.sin(a) * 14, 4, a, light);
      }
    }
  }
  c.restore();
}
export function paintGoal(c, b, x, y, r, now, reduced) {
  const t = reduced ? 0 : now / 260;
  // Golden & Prism Anchor Bubbles — unmistakable board craft targets.
  if (b.anchorBonus) {
    const isGold = b.anchorBonus === "gold";
    const ink = isGold ? "#ffd86b" : "#d8a8ff";
    c.save();
    c.globalAlpha = 0.88;
    ring(c, x, y, r + 1.8, ink, 2);
    const pulse = 2.4 + 0.7 * Math.sin(t * 1.4);
    for (let i = 0; i < (isGold ? 4 : 6); i++) {
      const a = (i * TAU) / (isGold ? 4 : 6) + (reduced ? 0 : t * 0.25);
      shard(
        c,
        x + Math.cos(a) * (r + 2.2),
        y + Math.sin(a) * (r + 2.2),
        pulse,
        a,
        isGold ? "#fff2a4" : Object.values(colors)[i % 5]
      );
    }
    c.restore();
  }
  // On-board Guardian puzzle role telegraph rings (roots, gears, pylons, vents, mirror images).
  if (b.guardRole) {
    const roleInk =
      {
        root: "#9ef0a2",
        gear: "#ffd27d",
        pylon: "#9ee8ff",
        vent: "#ff9b6a",
        image: "#e3b3ff",
      }[b.guardRole] || "#f0b9ff";
    c.save();
    c.globalAlpha = 0.82;
    ring(c, x, y, r + 2.4 + (reduced ? 0 : Math.sin(t * 1.8) * 0.8), roleInk, 1.8);
    for (let i = 0; i < 3; i++) {
      const a = (i * TAU) / 3 - Math.PI / 2 + (reduced ? 0 : t * 0.35);
      shard(c, x + Math.cos(a) * (r + 3.4), y + Math.sin(a) * (r + 3.4), 2.5, a, roleInk);
    }
    c.restore();
  }
  if (!b.goal) return;
  const ink = b.goal === "rescue" ? "#d5ffba" : b.goal === "treasure" ? "#ffdc82" : "#f0b9ff";
  c.save();
  c.globalAlpha = 0.8;
  ring(c, x, y, r + 1.4, ink, 1.6);
  const q = 1.8 + 0.5 * Math.sin(t);
  for (let i = 0; i < 4; i++) {
    const a = (i * TAU) / 4;
    shard(c, x + Math.cos(a) * (r + 2), y + Math.sin(a) * (r + 2), q, a, ink);
  }
  c.restore();
}
export function paintReaction(c, event, age) {
  if (age < 0 || age >= 1) return;
  const { x, y, kind } = event,
    t = ease(age),
    a = 1 - age;
  c.save();
  c.globalAlpha = a * 0.8;
  const tint =
    {
      bomb: "#ffad72",
      charge: "#fff0a1",
      prism: "#e4b2ff",
      magnet: "#a9eaff",
      stone: "#d9cdd0",
      crack: "#dbf5ff",
      "gold-anchor": "#ffe074",
      "prism-anchor": "#e8baff",
    }[kind] || "#fff2c9";
  if (kind === "charge") {
    for (let i = 0; i < 4; i++) {
      const z = (i * TAU) / 4 + age,
        dist = 8 + t * 40;
      c.beginPath();
      c.moveTo(x, y);
      for (let j = 1; j <= 4; j++) {
        const d = (dist * j) / 4;
        c.lineTo(x + Math.cos(z) * d + Math.sin(j * 5 + i) * 4, y + Math.sin(z) * d);
      }
      c.strokeStyle = tint;
      c.lineWidth = 1.5;
      c.stroke();
    }
  } else if (kind === "magnet") {
    for (let i = 0; i < 3; i++) ring(c, x, y, 48 - 32 * t - i * 8, tint, 1.5);
  } else if (kind === "prism" || kind === "prism-anchor") {
    const rings = kind === "prism-anchor" ? 6 : 5;
    for (let i = 0; i < rings; i++)
      ring(c, x, y, 8 + t * 38 + i * 4, Object.values(colors)[i % 5], 1.8);
  } else if (kind === "gold-anchor") {
    ring(c, x, y, 10 + t * 42, "#ffe074", 2.8);
    ring(c, x, y, 6 + t * 24, "#fff7c8", 1.5);
    for (let i = 0; i < 10; i++) {
      const z = (i * TAU) / 10 + age * 0.5,
        dist = 8 + t * 34;
      shard(c, x + Math.cos(z) * dist, y + Math.sin(z) * dist, (1 - age) * 6, z, "#ffe074");
    }
  } else {
    ring(c, x, y, 8 + t * (kind === "bomb" ? 45 : 24), tint, kind === "bomb" ? 3 : 1.5);
    for (let i = 0; i < 8; i++) {
      const z = (i * TAU) / 8,
        dist = 5 + t * (20 + (i % 3) * 7);
      shard(c, x + Math.cos(z) * dist, y + Math.sin(z) * dist, (1 - age) * 5, z, tint);
    }
  }
  c.restore();
}
// Visually distinct, tier-escalating Companion board effects (Tiers 1-5 + Masterwork).
export function paintCompanionFx(c, event, age) {
  if (age < 0 || age >= 1) return;
  const t = ease(age),
    a = 1 - age,
    tier = Math.max(1, event.tier || 1),
    boost = 1 + (tier - 1) * 0.16 + (event.masterwork ? 0.28 : 0),
    ox = event.origin?.x ?? 46,
    oy = event.origin?.y ?? 535,
    targets = event.targets?.length ? event.targets : [{ x: 180, y: 260 }];
  c.save();
  c.globalAlpha = a * 0.88;
  for (const pt of targets) {
    if (event.id === "moth") {
      // Wick: warm amber lantern embers + Tier 3-5 solar halo rings
      line(c, ox, oy, pt.x, pt.y, "#ffbf6b", 1.6 * boost);
      ring(c, pt.x, pt.y, 10 + t * 28 * boost, "#ff9b4a", 2.2);
      if (tier >= 3) ring(c, pt.x, pt.y, 6 + t * 44 * boost, "#ffe594", 1.5);
      for (let i = 0; i < 4 + tier; i++) {
        const z = (i * TAU) / (4 + tier) + age * 2;
        shard(
          c,
          pt.x + Math.cos(z) * (8 + t * 24 * boost),
          pt.y + Math.sin(z) * (8 + t * 24 * boost),
          a * 5.2,
          z,
          "#ffd885"
        );
      }
    } else if (event.id === "frostling") {
      // Flurry: crystalline cyan thaw beam + Tier 3-5 6-point snowflake burst
      line(c, ox, oy, pt.x, pt.y, "#9be8ff", 1.5 * boost);
      ring(c, pt.x, pt.y, 8 + t * 26 * boost, "#dff8ff", 2);
      const rays = tier >= 3 ? 6 : 4;
      for (let i = 0; i < rays; i++) {
        const z = (i * TAU) / rays + age * 0.6;
        line(
          c,
          pt.x,
          pt.y,
          pt.x + Math.cos(z) * (14 + t * 22 * boost),
          pt.y + Math.sin(z) * (14 + t * 22 * boost),
          "#b9f2ff",
          1.4
        );
      }
    } else if (event.id === "wisp") {
      // Spriglet: emerald-to-prism floating wisp rings + Tier 3-5 rainbow constellation arcs
      const count = tier >= 3 ? 5 : 3;
      for (let i = 0; i < count; i++) {
        ring(c, pt.x, pt.y, 8 + t * 30 * boost + i * 5, Object.values(colors)[i % 5], 1.7);
      }
    } else if (event.id === "clockling") {
      // Cog: brass clockwork echo rays + interlocking gear rings
      line(c, ox, oy, pt.x, pt.y, "#f0c878", 1.6 * boost);
      ring(c, pt.x, pt.y, 12 + t * 22 * boost, "#f0c878", 2.1);
      if (tier >= 3) ring(c, pt.x + 12, pt.y - 10, 8 + t * 16 * boost, "#ffe7ad", 1.5);
      for (let i = 0; i < 6; i++) {
        const z = (i * TAU) / 6 + age * 3;
        shard(
          c,
          pt.x + Math.cos(z) * (14 + t * 18),
          pt.y + Math.sin(z) * (14 + t * 18),
          a * 4.4,
          z,
          "#f5d38e"
        );
      }
    } else {
      // Dot (orbitling): violet orbital gravity rings + inward vortex waves
      const rings = tier >= 3 ? 4 : 2;
      for (let i = 0; i < rings; i++) {
        ring(c, pt.x, pt.y, Math.max(4, (44 - 28 * t) * boost - i * 7), "#cfa0ff", 1.8);
      }
      line(c, ox, oy, pt.x, pt.y, "#d8b4ff", 1.4 * boost);
    }
  }
  c.restore();
}
// Visually distinct Launcher mastery/masterwork signature FX at the muzzle & targets.
export function paintLauncherFx(c, event, age) {
  if (age < 0 || age >= 1) return;
  const t = ease(age),
    a = 1 - age,
    ox = event.origin?.x ?? 180,
    oy = event.origin?.y ?? 560,
    tint =
      {
        sprig: "#a6ffc8",
        sunforge: "#ffad66",
        icewind: "#bdefff",
        comet: "#fff2a4",
        moonweaver: "#e0bbff",
      }[event.id] || "#fff2c9";
  c.save();
  c.globalAlpha = a * 0.82;
  ring(c, ox, oy, 14 + t * (event.masterwork ? 52 : 34), tint, event.masterwork ? 2.8 : 2);
  if (event.masterwork) ring(c, ox, oy, 8 + t * 26, "#ffffff", 1.4);
  for (const pt of event.targets || []) {
    line(c, ox, oy, pt.x, pt.y, tint, 1.5);
    ring(c, pt.x, pt.y, 6 + t * 22, tint, 1.8);
  }
  c.restore();
}
export function paintImpactRipples(c, event, now) {
  if (!event) return;
  const t = clamp((now - event.at) / 170);
  if (t >= 1) return;
  c.save();
  c.globalAlpha = (1 - t) * 0.4;
  ring(c, event.x, event.y, 7 + t * 32, colors[event.color] || "#ffe8ae", 1.6);
  c.restore();
}

export function paintRing(c, x, y, r) {
  c.save();
  ring(c, x, y, r - 3, "#231334", 8);
  ring(c, x, y, r - 3, "#ffbe24", 4);
  ring(c, x, y, r - 4, "#fff7cc", 2);
  for (const sign of [-1, 1]) {
    const yy = y + sign * (r - 3);
    shard(c, x, yy, 7, 0, "#241332");
    shard(c, x, yy, 5, 0, "#ffdf62");
  }
  c.restore();
}

export function paintLinks(c, event, t) {
  if (t < 0 || t >= 1) return;
  const tint = heroMotion[event.hero]?.color || "#ffda78";
  c.save();
  c.globalAlpha = 0.85 * (1 - t * t);
  for (const p of event.hits) {
    const k = ease(t * 2.5);
    const x = event.x + (p.x - event.x) * k,
      y = event.y + (p.y - event.y) * k;
    const tail = clamp((t - 0.14) * 2);
    line(c, event.x + (p.x - event.x) * tail, event.y + (p.y - event.y) * tail, x, y, tint, 2.4);
    if (k === 1) ring(c, x, y, 4 + 16 * t, "#fff6d1", 2);
  }
  c.restore();
}

export function paintWake(c, flight, id, now) {
  const trail = flight.trail;
  if (!trail?.length) return;
  const spec = heroMotion[id];
  c.save();
  for (let i = 1; i < trail.length; i++) {
    const p = trail[i],
      q = trail[i - 1],
      dx = p.x - q.x,
      dy = p.y - q.y;
    const d = Math.hypot(dx, dy);
    if (d < 1 || d > 60) continue;
    const f = i / trail.length;
    c.globalAlpha = f * 0.92;
    const phase = now * 0.009 + f * 6;
    const w = spec.cast === "lightning" ? (i % 2 ? 9 : -9) : Math.sin(phase) * 10;
    const x = p.x - (dy / d) * w,
      y = p.y + (dx / d) * w;
    if (["snow", "gears", "alchemy"].includes(spec.cast)) ring(c, x, y, 2 + 3 * f, spec.color, 1.5);
    else if (spec.cast === "lightning" || spec.cast === "arrows")
      line(c, q.x, q.y, x, y, spec.color, 2.3);
    else shard(c, x, y, 2 + 4 * f, phase, spec.color);
  }
  c.restore();
}
