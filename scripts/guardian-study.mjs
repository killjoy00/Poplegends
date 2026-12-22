// Do Guardians make you shoot differently? Plays each fight from the same start four ways.
// node scripts/guardian-study.mjs [fights] [guardian,guardian] [new|grown] [rank]
import * as E from "../public/engine.mjs";
import * as P from "../public/profile.mjs";
import * as B from "./balance-expedition.mjs";

const fights = Number(process.argv[2]) || 40,
  only = process.argv[3] && process.argv[3] !== "all" ? process.argv[3].split(",") : null,
  account = process.argv[4] || "new",
  rank = Number(process.argv[5]) || 0;
const random = (q) => () => (q = (Math.imul(q, 1664525) + 1013904223) >>> 0) / 4294967296;
const heroes = ["ember", "lumi", "volt", "pip", "moss"];
// error: how many degrees off each shot can be. plays: whether the player goes for the move.
const players = {
  good: { error: 4, plays: true },
  ignore: { error: 4, plays: false },
  casual: { error: 7, plays: true, lapse: 0.4 },
};

function fight(world, id, seed) {
  const hero = heroes[seed % 5],
    grown = account === "grown",
    p = P.normalize({
      introDone: true,
      unlockedWorld: 4,
      upgrades: grown
        ? { fieldkit: 5, resolve: 5, arsenal: 5, focus: 5, ward: 3, countercraft: 3 }
        : { fieldkit: 1, resolve: 1, arsenal: 1 },
      heroXP: grown ? { [hero]: 900 } : {},
    });
  p.records.worlds.forEach((w) => (w.wins = 1));
  const options = P.adventureOptions(p, { hero, world });
  if (rank) options.progression.rank = rank;
  const s = E.start(seed * 7919 + 13, "expedition", hero, 0, world, options);
  s.plannedGuardian = id;
  const r = random(seed + 5);
  for (let i = 0; i < 700 && !(s.boss && s.phase === "play") && s.phase !== "lost"; i++) {
    if (s.phase !== "play") {
      B.advance(E, s, "tactical", r);
      continue;
    }
    const c = B.chooseShot(E, s, "tactical", r) || { x: 180, y: 100 };
    if (c.swap) E.swap(s);
    E.shoot(s, c.x, c.y);
  }
  return s.boss && s.phase === "play" && s.boss.id === id ? s : null;
}
function shots(s) {
  const list = [],
    seen = new Set();
  for (let swap = 0; swap < 2; swap++) {
    const t = swap ? { ...s, current: s.next, next: s.current } : s;
    for (let i = 0; i <= 40; i++) {
      const x = E.OX + Math.tan(-1.18 + (2.36 * i) / 40) * 70,
        y = E.OY - 70,
        path = E.trace(t, x, y);
      if (!path.slot) continue;
      const k = swap + ":" + path.slot.join(":") + ":" + (path.bankPoints?.[0]?.x || 0);
      if (seen.has(k)) continue;
      seen.add(k);
      list.push({
        x,
        y,
        swap,
        size: E.inspectShot(t, path).match,
        move: E.guardianMoveAim(t, path),
        height: path.slot[0],
        banks: path.banks,
      });
    }
  }
  return list;
}
const rows = {};
let world = -1;
for (const pair of E.guardians) {
  world++;
  for (const { id } of pair) {
    if (only && !only.includes(id)) continue;
    const t = (rows[id] = { world: world + 1, fights: 0, turns: 0, possible: 0, accident: 0 });
    for (const name of Object.keys(players)) t[name] = { wins: 0, shots: 0, hits: 0, attacks: 0 };
    for (let seed = 1; seed <= fights * 2 && t.fights < fights; seed++) {
      const base = fight(world, id, seed);
      if (!base) continue;
      t.fights++;
      for (const [name, player] of Object.entries(players)) {
        const s = structuredClone(base),
          r = random(seed * 31 + 7);
        for (let i = 0; i < 150 && s.phase === "play"; i++) {
          const list = shots(s);
          const by = (a, b) => b.size - a.size || a.banks - b.banks || b.height - a.height || a.swap - b.swap;
          const big = [...list].sort(by)[0],
            move = list.filter((v) => v.move).sort(by)[0];
          if (name === "good") {
            t.turns++;
            t.possible += !!move;
          }
          const go = player.plays && move && !(player.lapse && r() < player.lapse);
          const c = go ? move : big || { x: E.OX, y: 100 };
          if (c.swap) E.swap(s);
          const a = B.misaim(E, c, player.error, r);
          const last = E.shoot(s, a.x, a.y);
          if (name === "ignore") t.accident += !!last?.move?.hit;
          t[name].shots++;
          t[name].hits += !!last?.move?.hit;
          t[name].attacks += !!last?.attack;
        }
        t[name].wins += s.phase === "won";
      }
    }
  }
}
const pc = (a, b) => String(Math.round((100 * a) / Math.max(1, b))).padStart(3) + "%";
console.log("World Guardian  fights | wins: good ignore casual | shots: good ignore casual | attacks good/ignore | move possible | hits per shot: good ignore");
for (const [id, t] of Object.entries(rows))
  console.log(
    `${t.world}     ${id.padEnd(9)} ${String(t.fights).padStart(5)}  | ` +
      Object.keys(players)
        .map((n) => pc(t[n].wins, t.fights))
        .join(" ") +
      " | " +
      Object.keys(players)
        .map((n) => (t[n].shots / t.fights).toFixed(1).padStart(5))
        .join(" ") +
      ` | ${(t.good.attacks / t.fights).toFixed(1)}/${(t.ignore.attacks / t.fights).toFixed(1)} | ${pc(t.possible, t.turns)} | ${pc(t.good.hits, t.good.shots)} ${pc(t.ignore.hits, t.ignore.shots)}`
  );
