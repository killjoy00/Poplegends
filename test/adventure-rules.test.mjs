import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as W from "../public/adventure.mjs";
import * as P from "../public/profile.mjs";
import * as G from "../public/progression.mjs";
import { prepareSave } from "../public/vault.mjs";
function start(world = 0, hero = "ember") {
  const s = E.start(310, "expedition", hero, 0, world, {
    rulesVersion: 2,
    shotRules: 1,
    adventureRules: 1,
    progression: G.options(P.normalize(), hero, world),
  });
  s.wave = 3;
  return s;
}
function route(s, id) {
  s.phase = "route";
  s.routeOffers = [id];
  assert.ok(E.chooseRoute(s, id));
}
const reload = (s) =>
  prepareSave(JSON.parse(JSON.stringify({ profile: P.normalize(), run: s }))).run;
test("Five vault shots restore the board and pay for opened chests once", () => {
  let s = start(1),
    gold = s.gold;
  const board = structuredClone(s.board);
  route(s, "vault");
  assert.equal(E.inspectShot(s, { slot: [2, 0], color: "rose" }).match, 0);
  assert.throws(() => reload({ ...s, puzzle: { ...s.puzzle, earned: 1000 } }));
  for (let i = 0; i < 5; i++) {
    s = reload(s);
    const target = Object.values(s.board).find(
      (b) => b.color === s.current && b.feature !== "lock"
    );
    const { x, y } = E.center(target.r, target.c);
    const path = E.trace(s, x, y),
      read = E.inspectShot(s, path);
    assert.equal(read.match, i < 3 ? 3 : 4);
    assert.equal(E.projectedDrop(s, read, [path]), 0);
    const result = E.shoot(s, x, y);
    assert.equal(result.removed.length, read.cluster.length);
  }
  assert.deepEqual(s.board, board);
  assert.ok(!s.puzzle);
  assert.equal(reload(s).gold, gold + 20);
  assert.ok(!E.chooseRoute(s, "vault"));
});
test("Each hero can exchange two distinct powers once, keeping the starter and one curse", () => {
  for (const h of E.heroes) {
    const s = start(2, h.id);
    Object.assign(s.build, { treasure: 1, focus: 1, [h.ability]: 1 });
    route(s, "shop");
    const offer = E.shopTrades(s).find((x) => x.pair);
    assert.ok(offer.name.includes(W.evolutions[h.id][0]));
    assert.ok(!E.trade(s, "evolve", ["focus"]));
    assert.ok(E.trade(s, "evolve", offer.pair));
    assert.ok(!E.trade(s, "evolve", offer.pair));
    assert.ok(s.build[h.ability]);
    assert.ok(offer.pair.every((id) => !s.build[id]));
    const before = E.limit(s);
    assert.ok(E.trade(s, "claw"));
    assert.equal(E.limit(s), before - 1);
    assert.ok(!E.trade(s, "bell"));
    assert.ok(reload(s).ascended);
  }
});
function field(world) {
  const s = start(world);
  s.board = {};
  s.last = {};
  s.encounterShots = 3;
  s.offset = 0;
  s.mechanisms = [];
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 8; c++)
      s.board[E.key(r, c)] = { r, c, type: "normal", color: c % 2 ? "rose" : "mint" };
  return s;
}
test("Terrain changes support, ice, moving armor, portal paths, rotation and spreading shells", () => {
  const fields = Array.from({ length: 5 }, (_, w) => field(w));
  for (const s of fields) W.terrain(s);
  const [a, b, c, d, e] = fields;
  const find = (s, f) => Object.values(s.board).filter((b) => b.feature === f);
  assert.ok(W.anchored(a, find(a, "anchor")[0]));
  assert.equal(find(b, "wall").length, 3);
  assert.equal(find(b, "switch").length, 1);
  const pos = find(c, "gate")[0].c;
  assert.ok(W.move(c, E.neighbors));
  assert.notEqual(find(c, "gate")[0].c, pos);
  assert.ok(E.trace(d, 54, 406).warped);
  assert.ok(W.move(d, E.neighbors));
  assert.equal(d.motionChanges.length, 6);
  W.move(e, E.neighbors);
  assert.equal(find(e, "blight").length, 2);
});
test("Guardian attacks grow vines, freeze lanes, ignite timed bombs, reverse wind and add temporary illusions", () => {
  for (const id of ["thorn", "snow", "dragon", "forge", "roc", "manta", "mirror", "sorcerer"]) {
    const s = field(1);
    s.boss = { id, stage: 2, attacks: 1, countdown: 2 };
    s.last = { attack: true };
    s.board["1:2"].guardRole = "root";
    const find = (f) => Object.values(s.board).filter((b) => b.feature === f);
    const turn = (last) => {
      s.last = last;
      W.guardianTurn(s, E.neighbors);
    };
    turn({ attack: true });
    if (id === "thorn") {
      const vine = find("vine")[0];
      assert.ok(W.anchored(s, vine));
      assert.ok(!W.anchored(s, vine, new Set(["1:2"])));
    } else if (["snow", "dragon"].includes(id)) assert.equal(find("wall").length, 3);
    else if (id === "forge") {
      assert.equal(find("fuse").length, 2);
      turn({});
      turn({});
      assert.equal(s.offset, 0);
      turn({});
      assert.equal(s.offset, 24);
    } else if (["roc", "manta"].includes(id)) {
      assert.equal(s.boss.wind, id === "roc" ? -1 : 1);
      s.boss.attacks++;
      turn({ attack: true });
      assert.equal(s.boss.wind, id === "roc" ? 1 : -1);
      assert.equal(s.boss.countdown, 1);
      assert.ok(s.offset > 0);
    } else {
      assert.equal(find("illusion").length, 2);
      turn({});
      assert.equal(find("illusion").length, 2);
      turn({});
      assert.equal(find("illusion").length, 0);
    }
    turn({ counter: true });
    assert.equal(s.boss.rage, 0);
  }
});

import { clearAge, chainBeat } from "../public/pacing.mjs";
import { articulatedPose } from "../public/art/painted-rigs.mjs";
test("Every vault layout has a five-shot solution after each save", () => {
  const shapes = new Set();
  for (let world = 0; world < 5; world++)
    for (const wave of world ? [3, 5] : [3]) {
      let s = start(world);
      s.wave = wave;
      const gold = s.gold;
      route(s, "vault");
      shapes.add(Object.keys(s.board).sort().join());
      for (let n = 0; n < 5; n++) {
        s = reload(s);
        const candidates = Object.values(s.board).filter(
          (b) => b.color === s.current && b.feature !== "lock"
        );
        const target = candidates
          .map((b) => E.center(b.r, b.c))
          .find((p) => E.inspectShot(s, E.trace(s, p.x, p.y)).match);
        assert.ok(target, "world " + world + " wave " + wave + " shot " + n);
        E.shoot(s, target.x, target.y);
      }
      assert.equal(s.gold - gold, wave === 5 ? 28 : 20);
      assert.ok(!s.puzzle);
    }
  assert.equal(shapes.size, 5);
});
test("Detours keep their terms after reload and the same reward cannot be claimed twice", () => {
  for (const [seed, id] of [
    [1, "rush"],
    [2, "ward"],
  ]) {
    let s = start();
    s.adventureSeed = seed;
    route(s, "mystery");
    const m = E.currentMystery(s),
      gold = s.gold,
      feed = s.feedAt;
    s = reload(s);
    assert.deepEqual(m, E.currentMystery(s));
    assert.ok(E.chooseMystery(s, id));
    assert.ok(!E.chooseMystery(s, id));
    if (id === "rush") {
      assert.equal(s.gold, gold + 18);
      assert.equal(s.feedAt, Math.max(1, feed - 2));
    } else assert.equal(s.detourDelay, 1);
  }
});
test("All three elite formations protect different cells", () => {
  const layouts = new Set();
  for (let i = 0; i < 3; i++) {
    const s = field(0);
    s.adventureSeed = i;
    const kind = W.elite(s);
    route(s, "elite");
    layouts.add(kind.type);
    assert.equal(Object.values(s.board).filter((b) => b.type === kind.type).length, 4);
  }
  assert.equal(layouts.size, 3);
});
test("A selected trade removes only the confirmed powers. Duplicate and stale pairs fail", () => {
  const s = start();
  Object.assign(s.build, { treasure: 1, focus: 2, bank: 1 });
  route(s, "shop");
  const offer = E.shopTrades(s).find((x) => x.pair);
  assert.ok(offer.pairs.length >= 3);
  assert.ok(!E.trade(s, "evolve", ["focus", "focus"]));
  const pair = offer.pairs.find((p) => p.ids.includes("treasure") && p.ids.includes("focus"));
  assert.ok(E.trade(s, "evolve", pair.ids));
  assert.equal(s.build.bank, 1);
  assert.ok(!s.build.focus && !s.build.treasure);
  assert.ok(!E.trade(s, "evolve", pair.ids));
});
test("All 24 path follow-ups have a working effect and require an unlocked specialization", () => {
  for (const h of E.heroes) {
    const s = field(1);
    s.hero = h.id;
    s.boss = { countdown: 2 };
    assert.equal(new Set(W.followUps[h.id]).size, 3);
    const pool = Object.values(s.board);
    pool[0].type = "armor";
    for (let i = 0; i < 3; i++) {
      const rule = W.followUps[h.id][i];
      s.progression.path = i;
      s.progression.tier = 0;
      s.offset = 40;
      s.boss.countdown = 2;
      const play = () =>
        W.follow(s, { r: 2, c: 4, color: "rose" }, rule === "pair" ? 3 : 4, 1, [...pool], 36);
      assert.deepEqual(play(), []);
      assert.equal(s.offset, 40);
      assert.equal(s.boss.countdown, 2);
      s.progression.tier = 1;
      const hits = play();
      assert.ok(W.followRule(h.id, i));
      assert.ok(hits.length || s.offset === 22 || s.boss.countdown === 3);
    }
  }
});
test("Large clears slow at the midpoint without reversing or delaying control", () => {
  const times = Array.from({ length: 101 }, (_, i) => clearAge(i / 100, true));
  assert.equal(times[0], 0);
  assert.equal(times[100], 1);
  assert.ok(times.every((x, i) => i === 0 || x > times[i - 1]));
  assert.ok(times[51] - times[50] < 0.003);
  assert.equal(clearAge(0.75, false), 0.75);
  assert.ok(chainBeat(2) - chainBeat(1) < chainBeat(1));
});
test("Phase two has a distinct pose for every Guardian", () => {
  for (const id of [
    "thorn",
    "slime",
    "snow",
    "dragon",
    "golem",
    "forge",
    "manta",
    "roc",
    "mirror",
    "sorcerer",
  ]) {
    const pose = (phase) => articulatedPose(id, { name: "idle" }, 1000, { phase });
    const joints = ({ arm, wing, head, tail }) => [arm, wing, head, tail];
    assert.notDeepEqual(joints(pose(1)), joints(pose(2)));
  }
});

test("A tutorial power still works after two wins without forcing the trail or a small shop", () => {
  for (const journey of [1, 3]) {
    const s = E.start(41, "expedition", "ember", 0, 0, {
      rulesVersion: 2,
      shotRules: 1,
      adventureRules: 1,
      journey,
      firstPower: "bank",
      progression: G.options(P.normalize(), "ember", 0),
    });
    assert.equal(s.firstPower, "bank");
    assert.ok(s.build.bank);
    s.flowCursor = s.flowReserve.length;
    s.feedRemaining = 0;
    s.mechanisms = [];
    s.board = Object.fromEntries(
      [3, 4].map((c) => [E.key(0, c), { r: 0, c, color: "rose", type: "normal" }])
    );
    s.current = "rose";
    E.shoot(s, 180, 100);
    assert.ok(E.choose(s, s.offers[0]));
    if (journey === 1) assert.equal(s.phase, "play");
    else {
      assert.equal(s.phase, "route");
      assert.ok(s.routeOffers.includes("shop"));
      assert.ok(E.chooseRoute(s, "shop"));
      assert.ok(s.shop.length > 3);
      assert.ok(reload(s).fullRoutes);
    }
  }
});

test("Late Guardian pressure follows a missed counter and clears on a counter", () => {
  const s = field(3);
  s.goal = { kind: "seals", done: 5, target: 10 };
  s.boss = { id: "manta", attacks: 1, stage: 2, countdown: 2 };
  s.last = { attack: true };
  s.offset = 60;
  W.guardianTurn(s, E.neighbors);
  assert.equal(s.boss.countdown, 1);
  assert.equal(s.boss.rage, 1);
  s.last = { counter: true };
  W.guardianTurn(s, E.neighbors);
  assert.equal(s.boss.rage, 0);
  assert.equal(s.offset, 42);
});
