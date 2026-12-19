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
  if (!b.goal) return;
  const t = reduced ? 0 : now / 260,
    ink = b.goal === "rescue" ? "#d5ffba" : b.goal === "treasure" ? "#ffdc82" : "#f0b9ff";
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
  } else if (kind === "prism") {
    for (let i = 0; i < 5; i++) ring(c, x, y, 8 + t * 32 + i * 4, Object.values(colors)[i], 1.5);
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
export function paintImpactRipples(c, event, now) {
  if (!event) return;
  const t = clamp((now - event.at) / 170);
  if (t >= 1) return;
  c.save();
  c.globalAlpha = (1 - t) * 0.4;
  ring(c, event.x, event.y, 7 + t * 32, colors[event.color] || "#ffe8ae", 1.6);
  c.restore();
}
