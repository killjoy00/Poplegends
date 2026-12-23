// How often players of different skill win as their account grows, on the rules the app starts.
// Each account plays the Grove opening, then full runs, spending Moonstones as it goes.
// Then it replays every world at several Ascension ranks. Simulated players, not people.
// Usage: node scripts/difficulty-curve.mjs [accounts] [runs] [player]
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as P from "../public/profile.mjs";
import { firstOptions } from "../public/first-expedition.mjs";
import { advance, chooseShot, misaim } from "./balance-expedition.mjs";

const players = {
  expert: { policy: "tactical", error: 0 },
  careful: { policy: "greedy", error: 4, follow: 0.9 },
  casual: { policy: "greedy", error: 10 },
  careless: { policy: "novice", error: 4 }, // Also picks about 30% of shots at random.
};
const accounts = Number(process.argv[2]) || 4,
  runs = Number(process.argv[3]) || 15,
  only = process.argv[4],
  ranks = [0, 3, 6, 9, 10];

function spend(p) {
  for (;;) {
    const items = [];
    for (const u of E.perks)
      if (p.upgrades[u.id] < u.max)
        items.push([P.perkPrice(u, p.upgrades[u.id]), () => P.buyPerk(p, u.id)]);
    for (const c of P.forgeCapabilities)
      if (!p.forgeUnlocks.includes(c.id)) items.push([c.cost, () => P.buyCapability(p, c.id)]);
    for (const kind of ["hero", "launcher"])
      for (const id of kind === "hero" ? p.unlockedHeroes : p.unlockedLaunchers) {
        const v = P.investment(p, kind, id);
        if (v.available) items.push([v.cost, () => P.buyInvestment(p, kind, id)]);
      }
    const pick = items.filter((v) => v[0] <= p.coins).sort((a, b) => a[0] - b[0])[0];
    if (!pick) return;
    assert.ok(pick[1]());
  }
}
function play(s, { policy, error, follow }, random) {
  for (let turn = 0; turn < 700 && !["won", "lost"].includes(s.phase); turn++) {
    if (s.phase !== "play") {
      advance(E, s, policy, random);
      continue;
    }
    if (s.signatureUnlocked && !s.armed && s.energy >= E.signatureCost(s)) E.activate(s);
    const shot = chooseShot(E, s, policy, random, follow) || { x: E.OX, y: 100 };
    if (shot.swap) E.swap(s);
    if (!shot.match && s.ammo.bomb && !s.armed) E.arm(s, "bomb");
    const aim = misaim(E, shot, error, random);
    assert.ok(E.shoot(s, aim.x, aim.y) || E.shoot(s, E.OX, 100));
  }
  assert.ok(["won", "lost"].includes(s.phase), "run did not finish");
  return { won: s.phase === "won", guardian: !!s.boss, stage: s.wave, shots: s.totalShots };
}
for (const [name, player] of Object.entries(players)) {
  if (only && only !== name) continue;
  const rows = [];
  for (let a = 0; a < accounts; a++) {
    let q = (77003 * (a + 1)) >>> 0;
    const random = () =>
      (q = (Math.imul(q, 1664525) + 1013904223) >>> 0) / 4294967296;
    const seed = () => Math.floor(random() * 4294967296);
    const p = P.normalize({ introDone: true });
    for (let run = 0; run <= runs; run++) {
      if (run) spend(p);
      const hero = run ? p.unlockedHeroes[run % p.unlockedHeroes.length] : "ember",
        world = p.unlockedWorld < 4 ? p.unlockedWorld : run % 5;
      const s = run
        ? E.start(seed(), "expedition", hero, p.upgrades.focus, world, P.adventureOptions(p, { hero, world }))
        : E.start(seed(), "expedition", "ember", 0, 0, firstOptions("grove"));
      rows.push({ run, world, rank: 0, ...play(s, player, random) });
      P.settle(p, s);
    }
    for (const rank of ranks)
      for (let world = 0; world < 5; world++) {
        const hero = p.unlockedHeroes[(world + a) % p.unlockedHeroes.length],
          options = P.adventureOptions(p, { hero, world });
        options.progression.rank = rank;
        const s = E.start(seed(), "expedition", hero, p.upgrades.focus, world, options);
        rows.push({ ascension: true, world, rank, ...play(s, player, random) });
      }
  }
  const rate = (v, key = "won") => `${v.filter((r) => r[key]).length}/${v.length}`,
    climb = rows.filter((r) => !r.ascension),
    lost = climb.filter((r) => !r.won);
  const spans = [[0, 0], [1, 5], [6, 10], [11, 20], [21, 40]].filter((v) => v[0] <= runs);
  console.log(
    JSON.stringify({
      player: name,
      ...player,
      accounts,
      byRun: Object.fromEntries(
        spans.map(([from, to]) => [
          from ? `${from}-${Math.min(to, runs)}` : "opening",
          rate(climb.filter((r) => r.run >= from && r.run <= to)),
        ])
      ),
      guardianByRun: Object.fromEntries(
        spans
          .filter(([from]) => from)
          .map(([from, to]) => [
            `${from}-${Math.min(to, runs)}`,
            rate(
              climb.filter((r) => r.run >= from && r.run <= to),
              "guardian"
            ),
          ])
      ),
      byWorld: [0, 1, 2, 3, 4].map((w) => rate(climb.filter((r) => r.run && r.world === w))),
      lossesAtGuardian: `${lost.filter((r) => r.guardian).length}/${lost.length}`,
      byAscension: Object.fromEntries(
        ranks.map((rank) => [rank, rate(rows.filter((r) => r.ascension && r.rank === rank))])
      ),
    })
  );
}
