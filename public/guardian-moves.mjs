// Guardian fights where each Guardian asks for a different kind of shot. See docs/GUARDIANS.md.
// Deterministic and turn-based. The engine passes its board helpers in as x.
export const guardianMoves = Object.freeze({
  thorn: {
    verb: "Cut",
    aim: "Cut the vine",
    glyph: "✂",
    attack: "Vines left standing grow longer.",
    phases: [
      "Pop a stem to drop its vine.",
      "Pop the high stem to drop both vines.",
      "Cut both vines within 3 shots.",
    ],
  },
  kraken: {
    verb: "Plug",
    aim: "Plug the spout",
    glyph: "●",
    attack: "Every open spout pushes the board down.",
    phases: [
      "Land a bubble in a spout. Don’t match it.",
      "Plug a spout with its own color for a bigger hit.",
      "Plug all 3 spouts at once.",
    ],
  },
  snow: {
    verb: "Thaw, then pop",
    aim: "Thaw it",
    glyph: "❄",
    attack: "Thawed groups freeze again.",
    phases: [
      "Match beside the ice to thaw it, then pop it.",
      "Thaw one group at a time, then pop it.",
      "Pop a thawed group to thaw the others.",
    ],
  },
  dragon: {
    verb: "Switch sides",
    aim: "Hit the heart",
    glyph: "♥",
    attack: "The frozen side ices over.",
    phases: [
      "Match on the glowing side.",
      "Match on the glowing side. The arrow shows where it goes next.",
      "Follow the gap. It moves after every shot.",
    ],
  },
  forge: {
    verb: "Detonate",
    aim: "Blow up the bomb",
    glyph: "✹",
    attack: "Any bomb left at zero goes off and pushes the board down.",
    phases: [
      "Match beside the bomb to blow it up.",
      "Blow up both bombs back to back.",
      "Wait for a red fuse, then blow it up.",
    ],
  },
  golem: {
    verb: "Follow the order",
    aim: "Break the gear",
    glyph: "⚙",
    attack: "It repairs the last gear you broke.",
    phases: [
      "Match the gears in order: 1, 2, 3.",
      "After gear 1, the order flips.",
      "Finish either set of gears to jam the other.",
    ],
  },
  manta: {
    verb: "Bank",
    aim: "Bank past the wind",
    glyph: "↗",
    attack: "A gust pushes the board and changes the wall.",
    phases: [
      "Bounce off a wall to get behind the wind.",
      "Bounce off the glowing wall.",
      "Bounce off the glowing wall. It changes after every hit.",
    ],
  },
  roc: {
    verb: "Keep a streak",
    aim: "Build the charge",
    glyph: "⚡",
    attack: "It steals one charge.",
    phases: [
      "Make 2 matches in a row. Avoid the sparks.",
      "Make 3 matches in a row. Avoid the sparks.",
      "After 3 in a row, every match strikes.",
    ],
  },
  mirror: {
    verb: "Match exactly",
    aim: "Exact match",
    glyph: "=",
    attack: "It swaps your two bubbles.",
    phases: [
      "Match exactly 3.",
      "Match exactly the number shown.",
      "Each side needs its own exact number.",
    ],
  },
  toad: {
    verb: "Grow the hoard",
    aim: "Grow the hoard",
    glyph: "◉",
    attack: "It eats 2 bubbles from the hoard.",
    phases: [
      "Matches grow the hoard. Pop it at 7.",
      "Pop it at 7 or more. Bigger hits harder.",
      "Pop it at 7, before the Toad eats it.",
    ],
  },
  sorcerer: {
    verb: "Save colors",
    aim: "Open the barrier",
    glyph: "◈",
    attack: "It changes the colors of a few bubbles.",
    phases: [
      "Match the barrier’s color.",
      "Match the barrier’s color. Save a bubble for the next one.",
      "Match both barrier colors, one after the other.",
    ],
  },
});

// Health per phase, damage for a move, and shots between attacks. Tuned with scripts/guardian-study.mjs.
export const moveTuning = {
  thorn: { health: [29, 40, 48], period: 5, push: 32, sink: 3 },
  kraken: { health: [28, 36, 42], period: 5, push: 20, sink: 3 },
  snow: { health: [41, 53, 65], hit: 1.6, period: 5, push: 48, sink: 19 },
  dragon: { health: [69, 84, 95], hit: 1.5, period: 4, push: 52, sink: 19 },
  forge: { health: [76, 90, 64], hit: 2, period: 4, push: 65, sink: 30 },
  golem: { health: [56, 66, 80], period: 4, push: 56, sink: 19 },
  manta: { health: [60, 68, 62], period: 4, push: 52, sink: 8.5 },
  roc: { health: [35, 42, 50], period: 5, push: 54, sink: 13 },
  mirror: { health: [58, 67, 78], period: 4, push: 60, sink: 23 },
  toad: { health: [44, 50, 50], period: 5, push: 52, sink: 28 },
  sorcerer: { health: [70, 80, 92], hit: 1.5, period: 4, push: 60, sink: 24 },
};
const sides = ["left", "right"];
const lanes = ["left", "middle", "right"];
const names = { rose: "Rose", gold: "Gold", mint: "Mint", sky: "Sky", violet: "Violet" };
const band = (c) => Math.min(2, Math.floor(c / 3));
const half = (c) => (c <= 4 ? 0 : 1);
const id = (b) => b.r + ":" + b.c;
const cells = (s) => Object.values(s.board);
const low = (a, b) => b.r - a.r || Math.abs(a.c - 4) - Math.abs(b.c - 4);
const pick = (x, s, list) => list[Math.floor(x.rand(s) * list.length)];
export const moveState = (s) => (s?.boss?.move ? s.boss.move : null);
const free = (s, x, r, c) =>
  x.valid(r, c) && !s.board[r + ":" + c] && x.center(r, c, s.offset).y + x.R < x.DANGER - x.ROW;
const around = (s, x, b) =>
  x
    .neighbors(b.r, b.c)
    .map(([r, c]) => s.board[r + ":" + c])
    .filter(Boolean);
const plain = (b) => !b.move && b.type === "normal";

// Every distinct landing spot a thumb can reach, with the wall it bounces off first.
function reach(s, x) {
  const found = new Map(),
    t = { ...s, armed: null };
  for (let a = -68; a <= 68; a += 2.5) {
    const p = x.trace(t, x.OX + Math.tan((a * Math.PI) / 180) * 100, x.OY - 100);
    if (!p.slot) continue;
    const wall = p.banks ? (p.bankPoints[0].x < x.OX ? 0 : 1) : null,
      k = p.slot.join(":") + "/" + wall;
    if (!found.has(k)) found.set(k, { slot: p.slot, banks: p.banks, wall });
  }
  return [...found.values()];
}
function read(s, x, spot, color) {
  const seen = new Set(),
    queue = [spot.slot];
  while (queue.length)
    for (const [r, c] of x.neighbors(...queue.pop())) {
      const k = r + ":" + c;
      if (!seen.has(k) && x.matching(s.board[k], color)) {
        seen.add(k);
        queue.push([r, c]);
      }
    }
  const size = seen.size + 1;
  return { ...spot, color, cluster: seen, size: size >= 3 ? size : 0 };
}
const readAll = (s, x, colors, spots = reach(s, x)) =>
  [...new Set(colors)].flatMap((color) => spots.map((spot) => read(s, x, spot, color)));
const biggest = (reads) => reads.reduce((a, b) => (b.size > (a?.size || 0) ? b : a), null);
const touches = (s, x, b, keys) =>
  keys.has(id(b)) || x.neighbors(b.r, b.c).some(([r, c]) => keys.has(r + ":" + c));

// The bubbles that stay up once these are gone.
function standing(s, x, gone) {
  return x.component(
    s,
    cells(s)
      .filter((b) => b.r === 0 && !gone.has(id(b)))
      .map(id),
    (b) => !gone.has(id(b))
  );
}
// Turn a hoard bubble back into an ordinary one.
function lay(b) {
  delete b.move;
}
function groupSize(s, x, b) {
  return x.component(s, [id(b)], (v) => v.color === b.color).size;
}
// Small color groups, so the biggest match on the board is never the whole answer.
function layRows(s, x, rows) {
  const palette = x.palette(s);
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < 9 - (r % 2); c++) {
      const b = (s.board[r + ":" + c] = { r, c, color: null, type: "normal" }),
        near = around(s, x, b).filter((n) => n.color);
      const first = near.length && x.rand(s) < 0.62 ? pick(x, s, near).color : pick(x, s, palette);
      const start = palette.indexOf(first);
      for (let i = 0; i < palette.length; i++) {
        b.color = palette[(start + i) % palette.length];
        if (groupSize(s, x, b) <= 4) break;
      }
    }
}
// Take bubbles off the board and let anything they held up fall.
function wash(s, x, keys) {
  const out = s.last?.removed;
  let n = 0;
  const drop = (b, fall) => {
    out?.push({ ...b, offset: s.offset, fall, depth: 2, collapse: fall });
    delete s.board[id(b)];
    n++;
  };
  for (const k of keys) if (s.board[k]) drop(s.board[k], false);
  const held = x.component(
    s,
    cells(s)
      .filter((b) => b.r === 0)
      .map(id),
    () => true
  );
  for (const b of cells(s)) if (!held.has(id(b))) drop(b, true);
  return n;
}
// Paint a small group of one color that a bubble landing at this spot would touch.
function paintGroup(s, x, spot, n, color) {
  const first = x
    .neighbors(...spot.slot)
    .map(([r, c]) => s.board[r + ":" + c])
    .filter((b) => b && plain(b))
    .sort(low)[0];
  if (!first) return [];
  const group = [first],
    seen = new Set([id(first)]);
  for (let i = 0; i < group.length && group.length < n; i++)
    for (const b of around(s, x, group[i]).filter(plain).sort(low)) {
      if (group.length >= n || seen.has(id(b))) continue;
      seen.add(id(b));
      group.push(b);
    }
  for (const b of group) b.color = color;
  // Keep the edges a different color, so the group stays the size it looks.
  const palette = x.palette(s);
  for (const b of group)
    for (const e of around(s, x, b))
      if (!seen.has(id(e)) && plain(e) && e.color === color)
        e.color = palette[(palette.indexOf(color) + 1) % palette.length];
  return group;
}

// Shots added to the attack countdown since the fuses were last set.
const delayed = (s, m) => s.boss.countdown - (m.shown ?? s.boss.countdown);
// The Toad's hoard is worth popping at this size.
const HOARD = 7;
// A fuse with this many shots left is red.
const RED = 3;
const count = (n, one) => n + " " + one + (n === 1 ? "" : "s");
const rules = {
  // Cut: drop hanging vines by popping the stem that holds them.
  thorn: {
    plant(s, m, x) {
      const twins = m.phase === 2,
        palette = x.palette(s),
        bases = cells(s)
          .filter((b) => plain(b))
          .sort((a, b) => a.r - b.r || Math.abs(a.c - 4) - Math.abs(b.c - 4));
      const start = Math.floor(x.rand(s) * bases.length);
      let tries = 0;
      for (let i = 0; i < bases.length && tries < 8; i++) {
        const base = bases[(start + i) % bases.length];
        for (const [r, c] of x.neighbors(base.r, base.c).filter(([r]) => r > base.r)) {
          const empty = (r, c, except) =>
            free(s, x, r, c) &&
            x
              .neighbors(r, c)
              .every(([a, b]) => except.includes(a + ":" + b) || !s.board[a + ":" + b]);
          const above = x
            .neighbors(r, c)
            .filter(([a]) => a < r)
            .map(([a, b]) => a + ":" + b);
          if (!empty(r, c, above)) continue;
          const holders = above.map((k) => s.board[k]).filter(Boolean);
          if (holders.some((b) => !plain(b))) continue;
          const stem = [r, c],
            leaves = [];
          let tips = [stem];
          for (let n = 0; n < 3; n++) {
            const next = [];
            for (const tip of tips)
              for (const [a, b] of x.neighbors(...tip).filter(([a]) => a > tip[0])) {
                if (next.length >= (twins ? 2 : 1) || next.some(([, z]) => z === b)) continue;
                const known = [stem, ...leaves, ...next].map((v) => v.join(":"));
                if (empty(a, b, known)) next.push([a, b]);
              }
            leaves.push(...next);
            tips = next;
          }
          if (leaves.length < (twins ? 5 : 3)) continue;
          tries++;
          const saved = holders.map((b) => b.color),
            vine = ++m.serial;
          // The stem's color should be a small group, not the match players would take anyway.
          const size = (color) => {
            for (const b of holders) b.color = color;
            return x.component(s, holders.map(id), (b) => b.color === color).size;
          };
          const color = [...palette].sort((a, b) => size(a) - size(b))[0];
          for (const b of holders) b.color = color;
          s.board[stem.join(":")] = { r, c, color, type: "normal", move: "stem", vine };
          leaves.forEach(([a, b], n) => {
            const others = palette.filter((v) => v !== color);
            s.board[a + ":" + b] = {
              r: a,
              c: b,
              color: others[(n + vine) % others.length],
              type: "normal",
              move: "leaf",
              vine,
            };
          });
          if (readAll(s, x, [color]).some((v) => v.size && v.cluster.has(stem.join(":"))))
            return true;
          for (const k of [stem, ...leaves]) delete s.board[k.join(":")];
          holders.forEach((b, n) => (b.color = saved[n]));
          break;
        }
      }
      return false;
    },
    tend(s, m, x) {
      // A vine that lost its stem or most of its leaves is spent.
      for (const v of new Set(
        cells(s)
          .filter((b) => b.vine)
          .map((b) => b.vine)
      )) {
        const vine = cells(s).filter((b) => b.vine === v);
        if (vine.some((b) => b.move === "stem") && vine.length > 2) continue;
        for (const b of vine) {
          delete b.move;
          delete b.vine;
        }
      }
      const standing = cells(s).filter((b) => b.move === "stem").length;
      const wanted = m.phase === 3 ? 2 : 1;
      if (!(m.timer > 0)) for (let i = standing; i < wanted; i++) this.plant(s, m, x);
      m.twin = standing > 1 || m.phase === 3;
    },
    aims: (s, m, v) => v.size > 0 && [...v.cluster].some((k) => s.board[k].move === "stem"),
    after(s, m, shot) {
      const fallen = new Map(),
        stems = new Set(shot.removed.filter((b) => b.move === "stem").map((b) => b.vine));
      for (const b of shot.removed)
        if (b.fall && b.move === "leaf") fallen.set(b.vine, (fallen.get(b.vine) || 0) + 1);
      const cut = [...fallen].filter(([vine, n]) => n >= 2 && stems.has(vine)).length;
      if (m.phase < 3)
        return cut
          ? {
              hit: m.phase === 2 ? 7 : 4 + cut,
              note: m.phase === 2 ? "Both vines cut" : "Vine cut",
            }
          : null;
      const open = m.timer > 0;
      if (open) m.timer--;
      if (cut > 1 || (cut && open)) {
        m.timer = 0;
        return { hit: 10, note: "Both vines cut" };
      }
      if (cut) {
        m.timer = 3;
        return { hit: 3, note: "One more vine" };
      }
      return open && !m.timer ? { note: "The vine grew back" } : null;
    },
    attack(s, m, x) {
      for (const stem of cells(s).filter((b) => b.move === "stem")) {
        const tip = cells(s)
          .filter((b) => b.vine === stem.vine)
          .sort(low)[0];
        const [r, c] =
          x.neighbors(tip.r, tip.c).find(([r, c]) => r > tip.r && free(s, x, r, c)) || [];
        if (r)
          s.board[r + ":" + c] = {
            r,
            c,
            color: pick(x, s, x.palette(s)),
            type: "normal",
            move: "leaf",
            vine: stem.vine,
          };
      }
      return { label: "Vines grow" };
    },
    status: (s, m) => (m.phase === 3 && m.timer > 0 ? count(m.timer, "shot") + " to cut it" : ""),
  },

  // Plug: the one fight where a bubble that matches nothing is the right shot.
  kraken: {
    tend(s, m, x) {
      m.spouts ??= [];
      for (const p of m.spouts)
        if (p.left) {
          if (s.board[id(p)]?.move !== "plug") p.left = 0;
        }
      const spots = reach(s, x),
        slots = new Map(spots.map((v) => [v.slot.join(":"), v])),
        best = biggest(readAll(s, x, [s.current, s.next], spots));
      m.spouts = m.spouts.filter((p) => p.left || slots.has(id(p)));
      const wanted = m.phase === 3 ? 3 : 2;
      const options = [...slots.values()]
        .filter((v) => v.slot.join(":") !== best?.slot.join(":"))
        .map((v) => ({
          r: v.slot[0],
          c: v.slot[1],
          good: [...new Set([s.current, s.next])].filter((c) => !read(s, x, v, c).size),
        }))
        .filter((v) => v.good.length)
        .sort((a, b) => b.good.length - a.good.length || a.r - b.r);
      for (const gap of [4, 3, 2, 1]) {
        for (const v of options) {
          if (m.spouts.length >= wanted) break;
          if (m.spouts.some((p) => Math.abs(p.c - v.c) < gap)) continue;
          m.spouts.push({ r: v.r, c: v.c, color: pick(x, s, v.good), left: 0 });
        }
        if (m.spouts.length >= wanted) break;
      }
    },
    aims: (s, m, v) =>
      !v.size && m.spouts.some((p) => !p.left && p.r === v.slot[0] && p.c === v.slot[1]),
    after(s, m, shot, x) {
      for (const p of m.spouts) if (p.left && --p.left === 0) delete s.board[id(p)]?.move;
      const spout = m.spouts.find((p) => p.r === shot.slot[0] && p.c === shot.slot[1] && !p.left),
        // A power can clear the bubble as it lands. The plug still counts.
        plug =
          spout &&
          (s.board[id(spout)] ||
            (!shot.size && { r: spout.r, c: spout.c, color: shot.color, type: "normal" }));
      if (!plug) return null;
      s.board[id(spout)] = plug;
      // A plug isn't a miss.
      s.shots = shot.misses;
      if (m.phase < 3) {
        const own = m.phase === 2 && plug.color === spout.color;
        m.spouts = m.spouts.filter((p) => p !== spout);
        const near = around(s, x, plug).filter(plain).sort(low).slice(0, 3);
        wash(s, x, [id(plug), ...near.map(id)]);
        return { hit: own ? 8 : 5, note: own ? "Perfect plug" : "Spout plugged" };
      }
      spout.left = 6;
      plug.move = "plug";
      const open = m.spouts.filter((p) => !p.left).length;
      if (open || m.spouts.length < 3) return { hit: 2, note: count(open, "spout") + " to go" };
      const burst = new Set(m.spouts.map(id));
      for (const p of m.spouts)
        for (const b of around(s, x, p).filter(plain).slice(0, 3)) burst.add(id(b));
      m.spouts = [];
      wash(s, x, burst);
      return { hit: 14, note: "The Kraken is flooded" };
    },
    attack: (s, m) => ({
      label: "Water rises",
      push: m.spouts.filter((p) => !p.left).length,
    }),
    status(s, m) {
      const plugged = m.phase === 3 ? m.spouts.filter((p) => p.left).length : 0;
      return plugged ? plugged + "/3 spouts plugged" : "";
    },
  },

  // Thaw, then pop: a two-shot plan.
  snow: {
    tend(s, m, x) {
      m.thaw ??= {};
      const live = new Set(
        cells(s)
          .filter((b) => b.move === "frost")
          .map((b) => b.pack)
      );
      for (const g of live)
        if (cells(s).filter((b) => b.pack === g).length < 2) {
          for (const b of cells(s).filter((b) => b.pack === g)) {
            b.type = "normal";
            delete b.move;
            delete b.pack;
          }
          live.delete(g);
        }
      for (const g of Object.keys(m.thaw)) if (!live.has(Number(g))) delete m.thaw[g];
      const wanted = m.phase === 1 ? 1 : m.phase;
      if (m.phase === 3 && live.size && m.chain) return;
      for (let tries = 0; live.size < wanted && tries < 6; tries++) {
        const spots = reach(s, x),
          best = biggest(readAll(s, x, [s.current, s.next], spots)),
          open = spots.filter((v) => {
            const near = x
              .neighbors(...v.slot)
              .map(([r, c]) => s.board[r + ":" + c])
              .filter(Boolean);
            return near.some(plain) && !near.some((b) => best?.cluster.has(id(b)));
          });
        const spot = pick(x, s, open.length ? open : spots);
        if (!spot) break;
        const group = paintGroup(s, x, spot, 2, pick(x, s, x.palette(s)));
        if (group.length < 2) continue;
        const pack = ++m.serial;
        for (const b of group) {
          b.type = "ice";
          b.move = "frost";
          b.pack = pack;
        }
        live.add(pack);
      }
      m.chain = false;
      m.urgent = Object.keys(m.thaw).length > 0;
    },
    aims(s, m, v, x) {
      if (!v.size) return false;
      const hit = [...v.cluster].map((k) => s.board[k]);
      if (Object.keys(m.thaw).length)
        return hit.filter((b) => b.move === "frost" && m.thaw[b.pack]).length >= 2;
      return hit.some((b) => b.move === "frost" || around(s, x, b).some((n) => n.move === "frost"));
    },
    after(s, m, shot, x) {
      const popped = {},
        hitKeys = shot.matched;
      for (const b of shot.removed)
        if (b.pack && shot.matched.has(id(b))) popped[b.pack] = (popped[b.pack] || 0) + 1;
      const wasOpen = { ...m.thaw };
      let hits = 0,
        thawed = 0,
        froze = 0;
      const freeze = (g, value) => {
        for (const b of cells(s).filter((b) => b.pack === g)) b.type = value;
      };
      for (const g of new Set([
        ...cells(s)
          .filter((b) => b.pack)
          .map((b) => b.pack),
        ...Object.keys(popped).map(Number),
      ])) {
        if (wasOpen[g] && popped[g] >= 2) {
          hits++;
          delete m.thaw[g];
          for (const b of cells(s).filter((b) => b.pack === g)) {
            delete b.move;
            delete b.pack;
          }
          continue;
        }
        const pack = cells(s).filter((b) => b.pack === g);
        if (!wasOpen[g] && pack.some((b) => touches(s, x, b, hitKeys))) {
          m.thaw[g] = m.phase === 1 ? 2 : 1;
          freeze(g, "normal");
          thawed++;
        } else if (wasOpen[g] && --m.thaw[g] <= 0) {
          delete m.thaw[g];
          freeze(g, "ice");
          froze++;
        }
      }
      if (hits && m.phase === 3) {
        for (const b of cells(s).filter((b) => b.pack && !m.thaw[b.pack])) m.thaw[b.pack] = 0;
        for (const g of Object.keys(m.thaw)) {
          m.thaw[g] = 2;
          freeze(Number(g), "normal");
        }
        m.chain = true;
      }
      if (hits) return { hit: 9 * hits, note: "Popped before it refroze" };
      if (thawed) return { progress: true, note: "Thawed. Now pop it" };
      return froze ? { slip: true, note: "It froze again" } : null;
    },
    attack(s, m) {
      m.thaw = {};
      for (const b of cells(s).filter((b) => b.move === "frost")) b.type = "ice";
      return { label: "Deep freeze" };
    },
    status(s, m) {
      const left = Math.min(...Object.values(m.thaw || {}));
      return Number.isFinite(left) ? "Pop it within " + count(left, "shot") : "";
    },
  },

  // Switch sides: strike where the breath isn't.
  dragon: {
    tend(s, m, x) {
      if (m.phase === 1) {
        if (m.heart == null) {
          const best = biggest(readAll(s, x, [s.current, s.next]));
          m.heart = best && band(best.slot[1]) === 0 ? 2 : best && band(best.slot[1]) === 2 ? 0 : 2;
          if (m.heart === m.was && (!best || band(best.slot[1]) === 1)) m.heart = 2 - m.heart;
        }
        m.cold = [2 - m.heart];
        m.next = null;
        return;
      }
      const path = [0, 1, 2, 1];
      m.step ??= Math.floor(x.rand(s) * 4);
      m.heart = path[m.step % 4];
      m.next = path[(m.step + 1) % 4];
      m.cold = m.phase === 2 ? [m.heart === 1 ? 2 - m.next : 2 - m.heart] : [0, 1, 2];
      m.cold = m.cold.filter((v) => v !== m.heart);
    },
    aims: (s, m, v) => v.size > 0 && band(v.slot[1]) === m.heart,
    after(s, m, shot) {
      const hit = shot.size && band(shot.slot[1]) === m.heart;
      if (m.phase === 1) {
        if (hit) {
          m.was = m.heart;
          m.heart = null;
        }
      } else {
        m.hold = (m.hold || 0) + 1;
        if (m.phase === 3 || m.hold >= 2) {
          m.hold = 0;
          m.step++;
        }
      }
      return hit ? { hit: m.phase === 1 ? 4 : 5, note: "Straight to the heart" } : null;
    },
    attack(s, m) {
      for (const lane of m.cold)
        for (const b of cells(s)
          .filter((b) => plain(b) && band(b.c) === lane)
          .sort(low)
          .slice(0, m.phase === 3 ? 2 : 3))
          b.type = "ice";
      if (m.phase === 1) {
        m.was = m.heart;
        m.heart = null;
      }
      return { label: "Frost breath" };
    },
    status: (s, m) =>
      "Match " +
      ["on the left", "in the middle", "on the right"][m.heart ?? 1] +
      (m.next == null ? "" : " · Next: " + lanes[m.next]),
  },

  // Detonate: turn its bombs against it. The soonest fuse is the attack clock.
  forge: {
    clock: true,
    tend(s, m, x) {
      const wanted = m.phase === 1 ? 1 : 2;
      let bombs = cells(s).filter((b) => b.move === "bomb");
      const slack = delayed(s, m);
      for (const b of bombs) b.fuse = Math.max(1, b.fuse + slack);
      if (m.phase > 1 && bombs.length && m.last && s.totalShots - m.last < 2) return;
      const period = m.head == null ? x.period(s) : m.head;
      delete m.head;
      for (let i = bombs.length; i < wanted; i++) {
        const spots = reach(s, x),
          best = biggest(readAll(s, x, [s.current, s.next], spots)),
          all = readAll(s, x, x.palette(s), spots).filter((v) => v.size);
        const near = (b) => all.some((v) => touches(s, x, b, v.cluster));
        const list = cells(s)
          .filter((b) => plain(b) && b.r > 0 && near(b))
          .filter((b) => !bombs.some((a) => Math.abs(a.c - b.c) < 3));
        // Beside a match you can make now, but not the biggest one.
        const away = list.filter((b) => !best || !touches(s, x, b, best.cluster)),
          held = readAll(s, x, [s.current, s.next], spots).filter((v) => v.size),
          ready = away.filter((b) => held.some((v) => touches(s, x, b, v.cluster)));
        const b = pick(x, s, ready.length ? ready : away.length ? away : list);
        if (!b) break;
        b.move = "bomb";
        b.fuse = m.burning?.shift() ?? period + (m.phase === 3 && bombs.length ? 2 : 0);
        bombs = cells(s).filter((b) => b.move === "bomb");
      }
      s.boss.countdown = bombs.length ? Math.max(1, Math.min(...bombs.map((b) => b.fuse))) : period;
      m.shown = s.boss.countdown;
    },
    aims: (s, m, v, x) => {
      if (!v.size) return false;
      const near = cells(s).filter((b) => b.move === "bomb" && touches(s, x, b, v.cluster));
      return m.phase === 3 ? near.some((b) => b.fuse + delayed(s, m) <= RED) : near.length > 0;
    },
    after(s, m, shot, x) {
      // Anything that delayed the attack also lengthened the fuses.
      const slack = delayed(s, m);
      const popped = shot.matched;
      // In the last part a bomb only goes off once its fuse is red.
      const ready = (b) => b.move === "bomb" && (m.phase < 3 || b.fuse + slack <= RED);
      // A bomb beside the match counts even if the match also knocks it loose.
      const placed = [...cells(s), ...shot.removed].filter((b) => b.move === "bomb"),
        touched = popped.size ? placed.filter((b) => touches(s, x, b, popped)) : [],
        blown = touched.filter(ready);
      if (blown.length) {
        const blast = new Set(blown.map(id));
        for (const b of blown)
          for (const n of around(s, x, b)) {
            blast.add(id(n));
            if (m.phase > 1 && m.last === s.totalShots - 1)
              for (const f of around(s, x, n)) if (f.r >= n.r) blast.add(id(f));
          }
        for (const b of cells(s))
          if (ready(b) && blast.has(id(b)) && !blown.includes(b)) blown.push(b);
        wash(s, x, blast);
      }
      const pair =
        m.phase === 2 && (blown.length > 1 || (blown.length && m.last === s.totalShots - 1));
      const hot = m.phase === 3 && blown.length > 0;
      let boom = 0;
      for (const b of cells(s).filter((b) => b.move === "bomb")) {
        b.fuse += slack - 1;
        if (b.fuse > 0) continue;
        boom++;
        delete b.move;
        delete b.fuse;
        b.type = "armor";
      }
      m.boom = boom;
      // A bomb that fell without going off hands its fuse to the next one.
      const kept = new Set([...cells(s), ...blown]);
      m.burning = placed
        .filter((b) => b.move === "bomb" && !kept.has(b))
        .map((b) => Math.max(1, b.fuse + slack - 1))
        .sort((a, b) => a - b);
      if (!blown.length) return touched.length ? { note: "Too early. Wait for red" } : null;
      m.last = s.totalShots;
      return {
        hit: (m.phase === 1 ? 7 : 3) * blown.length + (pair ? 10 : 0) + (hot ? 10 : 0),
        note: pair ? "Double blast" : hot ? "Red-hot blast" : "Bomb blown",
      };
    },
    attack: () => ({ label: "A bomb goes off" }),
    status: (s, m) =>
      m.phase === 2 && m.last === s.totalShots && cells(s).some((b) => b.move === "bomb")
        ? "Now the other one"
        : "",
  },

  // Follow the order: only the lit gear moves.
  golem: {
    lit: (m, b) => b.gear === m.order[b.set][m.at[b.set]],
    place(s, m, x, gear, set) {
      const spots = reach(s, x),
        reads = readAll(s, x, x.palette(s), spots).filter((v) => v.size),
        best = biggest(readAll(s, x, [s.current, s.next], spots)),
        gears = cells(s).filter((b) => b.move === "gear");
      const list = [...new Set(reads.flatMap((v) => [...v.cluster]))]
        .map((k) => s.board[k])
        .filter(plain);
      const far = (gap) => list.filter((b) => gears.every((g) => Math.abs(g.c - b.c) >= gap));
      const spread = [far(3), far(2), far(1), list].find((v) => v.length) || [];
      // Prefer a gear in a small group, away from the match players would take anyway.
      const size = (b) => Math.min(...reads.filter((v) => v.cluster.has(id(b))).map((v) => v.size));
      const away = spread.filter((b) => !best?.cluster.has(id(b)));
      const options = away.length ? away : spread,
        least = Math.min(...options.map(size));
      const b = pick(
        x,
        s,
        options.filter((b) => size(b) === least)
      );
      if (b) Object.assign(b, { move: "gear", gear, set });
      return !!b;
    },
    tend(s, m, x) {
      const sets =
        m.phase === 3
          ? [
              [1, 2],
              [1, 2],
            ]
          : [[1, 2, 3]];
      if (!m.order) {
        m.order = sets;
        m.at = sets.map(() => 0);
        for (const b of cells(s)) if (b.move === "gear") delete b.move;
      }
      const reads = readAll(s, x, x.palette(s)).filter((v) => v.size);
      m.order.forEach((order, set) => {
        for (let i = m.at[set]; i < order.length; i++) {
          const b = cells(s).find((b) => b.move === "gear" && b.gear === order[i] && b.set === set);
          // The lit gear must be somewhere a match can reach.
          if (b && (i > m.at[set] || reads.some((v) => v.cluster.has(id(b))))) continue;
          if (b) delete b.move;
          this.place(s, m, x, order[i], set);
        }
      });
    },
    aims: (s, m, v) =>
      v.size > 0 &&
      [...v.cluster].some((k) => s.board[k].move === "gear" && rules.golem.lit(m, s.board[k])),
    after(s, m, shot) {
      let broke = 0,
        done = -1;
      for (const b of shot.removed)
        if (b.move === "gear" && shot.matched.has(id(b)) && this.lit(m, b)) {
          m.at[b.set]++;
          m.set = b.set;
          broke++;
          if (m.at[b.set] >= m.order[b.set].length) done = b.set;
        }
      if (!broke) return null;
      if (done >= 0) {
        for (const b of cells(s)) if (b.move === "gear") delete b.move;
        m.order = null;
        return {
          hit: m.phase === 3 ? 12 : 9,
          note: m.phase === 3 ? "Gears jammed" : "Gears broken",
        };
      }
      if (m.phase === 2 && m.at[0] === 1) {
        m.order[0] = [1, 3, 2];
        return { hit: 3, note: "The order flipped" };
      }
      return { hit: 3, note: "Gear broken" };
    },
    attack(s, m) {
      const set = m.set ?? 0;
      if (m.order && m.at[set] > 0) m.at[set]--;
      return { label: "Gear repaired" };
    },
    status(s, m) {
      if (!m.order || !m.at.some(Boolean)) return "";
      return m.order
        .map((o, i) => "Match gear " + o[m.at[i]])
        .filter((v, i, a) => a.indexOf(v) === i)
        .join(" or ")
        .replace("or Match gear ", "or ");
    },
  },

  // Bank: only a bounce gets behind the wind.
  manta: {
    tend(s, m, x) {
      if (m.phase === 1) m.wall = null;
      else m.wall ??= Math.floor(x.rand(s) * 2);
    },
    aims: (s, m, v) => v.size > 0 && v.banks > 0 && (m.wall == null || v.wall === m.wall),
    rescue(s, m) {
      if (m.wall != null) m.wall = 1 - m.wall;
    },
    after(s, m, shot) {
      if (!shot.size || !shot.banks || (m.wall != null && shot.wall !== m.wall)) return null;
      if (m.phase === 3) m.wall = 1 - m.wall;
      return { hit: m.phase === 1 ? 5 : 6, note: "Behind the wind" };
    },
    attack(s, m) {
      if (m.wall != null) m.wall = 1 - m.wall;
      return { label: "Gust" };
    },
    status: (s, m) => (m.wall == null ? "" : "Bounce off the " + sides[m.wall] + " wall"),
  },

  // Keep a streak: the biggest group is wired, so the safe match isn't the obvious one.
  roc: {
    tend(s, m, x) {
      m.charge ??= 0;
      for (const b of cells(s)) if (b.move === "wire") delete b.move;
      const reads = readAll(s, x, [s.current, s.next]).filter((v) => v.size),
        best = biggest(reads);
      if (!best) return;
      const wired = x.component(s, [...best.cluster], (b) => b.color === best.color);
      if (reads.some((v) => ![...v.cluster].some((k) => wired.has(k))))
        for (const k of wired) s.board[k].move = "wire";
    },
    aims: (s, m, v) => v.size > 0 && ![...v.cluster].some((k) => s.board[k].move === "wire"),
    after(s, m, shot) {
      const need = m.phase === 1 ? 2 : 3;
      const short = shot.removed.some((b) => b.move === "wire" && shot.matched.has(id(b)));
      if (!shot.size || short) {
        const had = m.charge;
        m.charge = 0;
        return short ? { note: "Shorted out", spoil: true } : had ? { note: "Streak lost" } : null;
      }
      m.charge++;
      if (m.charge < need) return { progress: true, note: m.charge + "/" + need + " charged" };
      if (m.phase < 3) m.charge = 0;
      return {
        hit: m.phase === 1 ? 9 : m.phase === 2 ? 15 : m.charge === need ? 11 : 7,
        note: "Lightning strikes",
      };
    },
    attack(s, m) {
      m.charge = Math.max(0, Math.min(3, m.charge) - 1);
      return { label: "Charge stolen" };
    },
    status: (s, m) =>
      m.charge
        ? Math.min(3, m.charge) + "/" + (m.phase === 1 ? 2 : 3) + " charged. Keep matching"
        : "",
  },

  // Match exactly: a bigger match helps the mirror.
  mirror: {
    tend(s, m, x) {
      const spots = reach(s, x),
        held = readAll(s, x, [s.current, s.next], spots),
        any = readAll(s, x, x.palette(s), spots);
      const choose = (side) => {
        if (m.phase === 1) return 3;
        const here = (list, n) =>
          list.some((v) => v.size === n && (m.phase < 3 || half(v.slot[1]) === side));
        const best = biggest(held)?.size;
        const order = m.was?.[side] === 3 ? [4, 3] : [3, 4];
        const fresh = order.filter((n) => n !== best);
        return (
          [...fresh, ...order].find((n) => here(held, n)) || order.find((n) => here(any, n)) || 3
        );
      };
      if (!m.want) {
        m.want = [choose(0), choose(1)];
        if (m.phase < 3) m.want[1] = m.want[0];
        else if (m.want[0] === m.want[1]) m.want[1] = 7 - m.want[0];
      }
    },
    aims: (s, m, v) => v.size > 0 && v.size === m.want[half(v.slot[1])],
    rescue(s, m, x) {
      const spot = pick(
        x,
        s,
        reach(s, x).filter((v) => v.banks < 2)
      );
      if (spot) paintGroup(s, x, spot, m.want[half(spot.slot[1])] - 1, s.next);
    },
    after(s, m, shot, x) {
      if (!shot.size) return null;
      const want = m.want[half(shot.slot[1])];
      if (shot.size > want) {
        x.grow(s, 2);
        return { note: "Too many. A reflection grew", spoil: true };
      }
      if (shot.size < want) return { note: "One short" };
      m.was = m.want;
      m.want = null;
      return { hit: m.phase === 1 ? 6 : 7, note: "Exactly " + want };
    },
    attack(s) {
      [s.current, s.next] = [s.next, s.current];
      return { label: "Your bubbles swap" };
    },
    status: (s, m) =>
      !m.want
        ? ""
        : m.phase === 3
          ? "Match " + m.want[0] + " on the left, " + m.want[1] + " on the right"
          : "Match exactly " + m.want[0],
  },

  // Hoard: leave the group that looks best until it is big enough.
  toad: {
    hoard: (s) => cells(s).filter((b) => b.move === "coin"),
    // Turn bubbles beside the hoard into hoard bubbles, lowest first.
    grow(s, m, x, n) {
      const palette = x.palette(s);
      for (; n > 0; n--) {
        const list = this.hoard(s);
        if (!list.length || list.length >= 12) break;
        let next = list.flatMap((b) => around(s, x, b).filter(plain)).sort(low)[0];
        if (!next) {
          const gap = list.flatMap((b) => x.neighbors(b.r, b.c)).find(([r, c]) => free(s, x, r, c));
          if (!gap) break;
          next = s.board[gap.join(":")] = { r: gap[0], c: gap[1], type: "normal" };
        }
        next.color = m.color;
        next.move = "coin";
      }
      // Keep the edges a different color, so the hoard stays the size it looks.
      for (const b of this.hoard(s))
        for (const e of around(s, x, b))
          if (plain(e) && e.color === m.color)
            e.color = palette[(palette.indexOf(m.color) + 1) % palette.length];
    },
    place(s, m, x, n) {
      this.hoard(s).forEach(lay);
      const spots = reach(s, x).filter((v) => v.banks < 2),
        spot = spots.length && pick(x, s, spots);
      if (!spot) return;
      const seed = x
        .neighbors(...spot.slot)
        .map(([r, c]) => s.board[r + ":" + c])
        .filter((b) => b && plain(b))
        .sort(low)[0];
      if (!seed) return;
      m.color = seed.color;
      seed.move = "coin";
      this.grow(s, m, x, n - 1);
    },
    tend(s, m, x) {
      const n = this.hoard(s).length;
      if (!n) this.place(s, m, x, 3);
      // Popping early costs a turn, so there should always be a better match.
      m.urgent = true;
      if (m.phase === 3 && n >= HOARD) m.left ??= 4;
    },
    aims(s, m, v, x) {
      const hoard = this.hoard(s);
      if (!v.size || !hoard.length) return false;
      const popped = hoard.some((b) => v.cluster.has(id(b)));
      if (hoard.length >= HOARD) return popped;
      if (popped) return false;
      const held = standing(s, x, v.cluster);
      return hoard.every((b) => held.has(id(b)));
    },
    rescue(s, m, x) {
      this.place(s, m, x, Math.max(3, this.hoard(s).length));
    },
    after(s, m, shot, x) {
      const lost = shot.removed.filter((b) => b.move === "coin").length,
        left = this.hoard(s),
        n = lost + left.length;
      if (lost) {
        const own = shot.matched.size > 0;
        left.forEach(lay);
        m.left = null;
        if (n >= HOARD)
          return {
            hit: m.phase === 1 ? 14 : m.phase === 2 ? 18 + 5 * (n - HOARD) : 24,
            note: "Hoard of " + n,
          };
        return { spoil: own, note: "Too early" };
      }
      const fed = shot.matched.size > 0;
      if (fed) this.grow(s, m, x, 2);
      if (m.left && !--m.left) {
        left.forEach(lay);
        this.hoard(s).forEach(lay);
        m.left = null;
        return { note: "The Toad ate the hoard" };
      }
      return fed && n < HOARD ? { progress: true, note: "The hoard grows" } : null;
    },
    attack(s, m, x) {
      const list = this.hoard(s).sort((a, b) => a.r - b.r);
      // Take from an end that keeps the rest in one piece.
      for (let i = 0; i < 2 && list.length > 3; i++) {
        const at = list.findIndex((b) => {
          const rest = new Set(list.filter((v) => v !== b).map(id));
          return x.component(s, [[...rest][0]], (v) => rest.has(id(v))).size === rest.size;
        });
        lay(list.splice(at, 1)[0]);
      }
      m.left = null;
      const palette = x.palette(s);
      for (const b of list)
        for (const e of around(s, x, b))
          if (plain(e) && e.color === m.color)
            e.color = palette[(palette.indexOf(m.color) + 1) % palette.length];
      return { label: "The hoard shrinks" };
    },
    status(s, m) {
      const n = this.hoard(s).length;
      // Until it is ready, the instruction and the number on the hoard say enough.
      if (n < HOARD) return "";
      return "Pop the hoard" + (m.left ? " · " + count(m.left, "shot") + " left" : "");
    },
  },

  // Save colors: decide which of your two bubbles to spend.
  sorcerer: {
    choose(s, x, not = null) {
      const reads = readAll(s, x, [s.current, s.next]);
      const sized = [...new Set([s.current, s.next])]
        .map((c) => ({ c, n: biggest(reads.filter((v) => v.color === c))?.size || 0 }))
        .filter((v) => v.n && v.c !== not)
        .sort((a, b) => a.n - b.n);
      return sized[0]?.c || null;
    },
    another(s, x, not) {
      const best = {};
      for (const v of readAll(s, x, x.palette(s)))
        if (v.size && v.color !== not) best[v.color] = Math.max(best[v.color] || 0, v.size);
      const least = Math.min(...Object.values(best));
      const list = Object.keys(best).filter((c) => best[c] === least);
      return pick(x, s, list.length ? list : x.palette(s).filter((c) => c !== not));
    },
    tend(s, m, x) {
      m.color ??= this.choose(s, x) || s.current;
      if (m.phase > 1 && !m.next) m.next = this.another(s, x, m.color);
    },
    aims: (s, m, v) => v.size > 0 && v.color === m.color,
    rescue(s, m) {
      m.color = null;
    },
    after(s, m, shot, x) {
      const hit = shot.size && shot.color === m.color;
      if (!hit) {
        if (m.phase === 3 && m.pair) {
          m.pair = false;
          return { note: "The barrier closed", spoil: true };
        }
        return shot.size ? { note: "Blocked by the barrier", spoil: true } : null;
      }
      m.color = m.phase === 1 ? null : m.next;
      m.next = null;
      if (m.phase < 3) return { hit: m.phase === 1 ? 6 : 7, note: "Barrier opened" };
      m.pair = !m.pair;
      return m.pair
        ? { hit: 3, note: "Now " + names[m.color] }
        : { hit: 12, note: "Barrier broken" };
    },
    attack(s, m, x) {
      const palette = x.palette(s);
      for (const b of cells(s).filter(plain).sort(low).slice(0, 3))
        b.color = palette[(palette.indexOf(b.color) + 1) % palette.length];
      m.color = m.next = null;
      m.pair = false;
      return { label: "Colors twist" };
    },
    status: (s, m) =>
      m.color ? "Match " + names[m.color] + (m.next ? " · Next: " + names[m.next] : "") : "",
  },
};

// Powers can't do the move for you. Only a match pops these bubbles, and only a lit gear.
export function moveLocked(s, b, matched = true) {
  const m = s.boss?.move;
  if (!m) return false;
  if (!b.move) return !matched && !!m.brace?.includes(id(b));
  return (
    !matched ||
    (b.move === "gear" && !!m.order && !rules.golem.lit(m, b)) ||
    (b.move === "bomb" && m.phase === 3 && b.fuse + delayed(s, m) > RED)
  );
}
// Before powers go off, find what still holds the hoard up once the player's match is gone.
export function braceMove(s, gone, x) {
  const m = moveState(s);
  if (s.boss?.id !== "toad" || !m) return;
  const hold = new Set();
  for (const coin of cells(s).filter((b) => b.move === "coin")) {
    const from = new Map([[id(coin), null]]),
      queue = [coin];
    for (const b of queue) {
      if (b.r === 0 || hold.has(id(b))) {
        for (let k = id(b); k; k = from.get(k)) hold.add(k);
        break;
      }
      for (const n of around(s, x, b))
        if (!gone.has(id(n)) && !from.has(id(n))) {
          from.set(id(n), id(b));
          queue.push(n);
        }
    }
  }
  m.brace = [...hold];
}
export function movePeriod(s, x) {
  return Math.max(3, moveTuning[s.boss.id].period - Number(x.rank >= 3 || s.event === "frenzy"));
}

// Keep the next bubble useful: at least one of the two held bubbles can make progress.
export function prepareMove(s, x) {
  const m = moveState(s);
  if (!m || s.phase === "won" || s.phase === "lost") return;
  const rule = rules[s.boss.id];
  refill(s, x);
  for (let i = 0; i < 4; i++) {
    rule.tend(s, m, x);
    const spots = reach(s, x),
      can = (color) => spots.some((v) => rule.aims(s, m, read(s, x, v, color), x));
    if (can(s.current) || can(s.next)) {
      m.dry = 0;
      return;
    }
    // Leave one turn to set up before stepping in with the right color.
    if (i === 0 && (m.dry = (m.dry || 0) + 1) < 2 && s.boss.countdown > 1 && !m.urgent) return;
    const good = x.palette(s).filter(can);
    if (good.length) {
      s.next = good.includes(m.color) ? m.color : pick(x, s, good);
      // Targets that depend on the held bubbles may move, so check them again.
      if (!["roc", "sorcerer"].includes(s.boss.id)) return;
      continue;
    }
    rule.rescue?.(s, m, x);
  }
}
function refill(s, x) {
  const list = cells(s);
  if (list.length >= 20) return;
  const deep = Math.max(0, ...list.map((b) => b.r));
  if (list.length > 6 && x.center(deep + 2, 0, s.offset).y + x.R > x.DANGER - 2 * x.ROW) return;
  const board = s.board,
    rows = x.refill || 2;
  s.board = {};
  layRows(s, x, rows);
  for (const b of Object.values(board)) {
    if (!x.valid(b.r + rows, b.c)) continue;
    b.r += rows;
    s.board[id(b)] = b;
  }
  for (const p of s.boss.move.spouts || []) p.r += rows;
  // New rows must never push the last few bubbles past the danger line.
  const low = Math.max(...cells(s).map((b) => x.center(b.r, b.c, 0).y));
  s.offset = Math.max(0, Math.min(s.offset, x.DANGER - x.R - low - 2 * x.ROW));
  if (s.last) s.last.moveRows = true;
}
export function beginMove(s, x) {
  const boss = s.boss,
    // Popocalypse plays one phase per fight, and a later one on each lap.
    phase = x.only || boss.stage || 1;
  boss.stages = x.only ? 1 : 3;
  boss.phase = phase;
  boss.move = { phase, serial: boss.move?.serial || 0, landed: 0 };
  s.board = {};
  s.layout = "classic";
  s.portals = [];
  s.motionChanges = [];
  s.offset = x.start || 0;
  s.shots = 0;
  layRows(s, x, boss.id === "thorn" ? 5 : 6);
  if (x.armor)
    for (const b of cells(s)
      .filter((b) => b.r > 0)
      .sort(low)
      .slice(0, x.armor))
      b.type = "armor";
  s.goal = {
    kind: "guard",
    target: Math.max(4, Math.round(moveTuning[boss.id].health[phase - 1] * (x.health || 1))),
    done: 0,
  };
  boss.initial = cells(s).length;
  boss.countdown = movePeriod(s, x);
  boss.attack = guardianMoves[boss.id].attack;
}
const chip = (n) => (n ? 1 + Number(n >= 10) + Number(n >= 20) : 0);

// Score the shot. A move hits hard, cancels the attack and doubles the next shot's damage.
export function resolveMove(s, shot, x) {
  const m = moveState(s),
    r = s.last,
    out = rules[s.boss.id].after(s, m, { ...shot, removed: [...r.removed] }, x) || {};
  const doubled = !!m.stun;
  let damage = out.spoil ? 0 : chip(r.matched + r.extra + r.dropped);
  damage =
    (damage + Math.round((out.hit || 0) * (moveTuning[s.boss.id].hit || 1))) * (doubled ? 2 : 1);
  m.stun = !!out.hit;
  s.goal.done = Math.min(s.goal.target, s.goal.done + damage);
  r.move = {
    hit: !!out.hit,
    // Setting up the move holds off the attack for a turn.
    ...(out.progress ? { ready: true } : {}),
    // Opening the ice and not finishing costs the turn it saved.
    ...(out.slip ? { slip: true } : {}),
    damage,
    doubled: doubled && damage > 0,
    ...(out.note ? { note: out.note } : {}),
  };
  if (out.hit) r.wardDamage = 1;
}
// Returns how far to push the board, or null when no attack lands this turn.
export function moveAttack(s, x) {
  const m = moveState(s),
    rule = rules[s.boss.id];
  const press = x.press || 1;
  if (s.last.move.slip) {
    s.boss.countdown--;
    s.offset += moveTuning[s.boss.id].sink * press;
  }
  const due = rule.clock
    ? m.boom > 0
    : !s.last.move.hit && !s.last.move.ready && --s.boss.countdown <= 0;
  // The board creeps down on every shot that isn't the move.
  if (!s.last.move.hit && !s.last.move.ready) s.offset += moveTuning[s.boss.id].sink * press;
  if (!due) return null;
  const { label, push = 1 } = rule.attack(s, m, x);
  s.boss.attacks++;
  s.boss.countdown = movePeriod(s, x);
  // Each attack that lands in a phase hits harder than the last.
  const anger = 1 + 0.4 * Math.min(4, m.landed++);
  return {
    label,
    push: moveTuning[s.boss.id].push * press * push * anger * (rule.clock ? m.boom : 1),
  };
}
export function moveView(s) {
  const m = moveState(s);
  if (!m) return null;
  const d = guardianMoves[s.boss.id];
  return {
    title: d.verb,
    detail: d.phases[m.phase - 1],
    aim: Object.keys(m.thaw || {}).length
      ? "Pop the ice"
      : m.color && s.boss.id === "toad" && rules.toad.hoard(s).length >= HOARD
        ? "Pop the hoard"
        : d.aim,
    status: rules[s.boss.id].status(s, m) || "",
    stun: !!m.stun,
  };
}
// Would this shot make progress? Used by the aim preview and the balance study.
export function moveAim(s, path, x) {
  const m = moveState(s);
  if (!m || !path?.slot) return false;
  return !!rules[s.boss.id].aims(s, m, moveRead(s, path, x), x);
}
// The match the player's own bubble makes, without help from extra bubbles.
export function moveRead(s, path, x) {
  const wall = path.banks ? (path.bankPoints[0].x < x.OX ? 0 : 1) : null;
  return read(s, x, { slot: path.slot, banks: path.banks, wall }, path.color);
}
export const openSpout = (s, slot) =>
  !!slot && !!s.boss?.move?.spouts?.some((p) => !p.left && p.r === slot[0] && p.c === slot[1]);

// What to draw for the current move: badges on bubbles, landing spots and zones.
export function moveMarks(s) {
  const m = moveState(s);
  if (!m) return null;
  const badges = [],
    // One number for the whole hoard, on its lowest bubble.
    hoard = cells(s)
      .filter((b) => b.move === "coin")
      .sort(low);
  for (const b of cells(s)) {
    const mark =
      b.move === "stem"
        ? ["✂", true]
        : b.move === "frost"
          ? m.thaw?.[b.pack]
            ? [String(m.thaw[b.pack]), true]
            : ["❄", false]
          : b.move === "bomb"
            ? [String(b.fuse + delayed(s, m)), b.fuse + delayed(s, m) <= RED]
            : b.move === "gear"
              ? [String(b.gear), !!m.order && rules.golem.lit(m, b)]
              : b.move === "wire"
                ? ["⚡", false]
                : b.move === "coin"
                  ? [b === hoard[0] ? String(hoard.length) : "", hoard.length >= HOARD]
                  : null;
    if (mark) badges.push({ r: b.r, c: b.c, glyph: mark[0], open: mark[1], kind: b.move });
  }
  const zone = (from, to, tone, glyph = "") => ({ from, to, tone, glyph });
  const zones =
    s.boss.id === "dragon" && m.heart != null
      ? [0, 1, 2]
          .filter((v) => v === m.heart || m.cold.includes(v))
          .map((v) =>
            v === m.heart
              ? zone(
                  v / 3,
                  (v + 1) / 3,
                  "open",
                  m.next == null || m.next === v ? "♥" : m.next > v ? "♥ →" : "← ♥"
                )
              : zone(v / 3, (v + 1) / 3, "cold", "❄")
          )
      : s.boss.id === "mirror" && m.want
        ? m.phase === 3
          ? [zone(0, 0.5, "half", "=" + m.want[0]), zone(0.5, 1, "half", "=" + m.want[1])]
          : [zone(0, 1, "plain", "=" + m.want[0])]
        : [];
  return {
    badges,
    zones,
    spouts: (m.spouts || []).map((p) => ({ ...p })),
    walls: s.boss.id === "manta" ? (m.wall == null ? [0, 1] : [m.wall]) : [],
    vines: cells(s).filter((b) => b.vine),
    colors: s.boss.id === "sorcerer" ? [m.color, m.next].filter(Boolean) : [],
  };
}
