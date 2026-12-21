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
    } else if (["snow", "dragon"].includes(id)) assert.equal(find("wall").length, 2);
    else if (id === "forge") {
      assert.equal(find("fuse").length, 2);
      turn({});
      turn({});
      assert.equal(s.offset, 0);
      turn({});
      assert.equal(s.offset, 24);
    } else if (["roc", "manta"].includes(id)) {
      assert.equal(s.boss.wind, 1);
      s.boss.attacks++;
      turn({ attack: true });
      assert.equal(s.boss.wind, -1);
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
