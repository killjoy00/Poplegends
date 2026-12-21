import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as S from "../public/expedition-shots.mjs";
import * as P from "../public/profile.mjs";
import * as G from "../public/progression.mjs";
import * as M from "../public/mastery.mjs";
import { prepareSave } from "../public/vault.mjs";
import { firstOptions } from "../public/first-expedition.mjs";

const start = (world = 0, hero = "ember", opts = {}) =>
  E.start(310, "expedition", hero, 0, world, {
    rulesVersion: 2,
    shotRules: 1,
    progression: G.options(P.normalize(), hero, world),
    ...opts,
  });
function endStage(s) {
  s.phase = "play";
  s.flowCursor = s.flowReserve.length;
  s.feedRemaining = 0;
  s.mechanisms = [];
  s.board = Object.fromEntries(
    [3, 4].map((c) => [E.key(0, c), { r: 0, c, color: "rose", type: "normal" }])
  );
  s.current = "rose";
}
test("optional gold challenge survives a draft save and charges once on the next board", () => {
  for (let world = 0; world < 5; world++) {
    let s = start(world);
    assert.equal(S.setStake(s, true), false);
    endStage(s);
    E.shoot(s, E.OX, 100);
    assert.equal(s.phase, "draft");
    assert.ok(S.setStake(s, true));
    const free = structuredClone(s);
    assert.ok(S.setStake(free, false));
    s = prepareSave({ profile: P.normalize(), run: s }).run;
    for (const run of [s, free]) assert.ok(E.choose(run, run.offers[0]));
    assert.equal(s.gold, free.gold - S.price);
    assert.equal(s.ring.paid, true);
    assert.equal(free.ring.paid, false);
    assert.equal(s.stakeNext, false);
    assert.equal(Object.values(s.board).filter((b) => b.ring).length, 1);
    assert.deepEqual(prepareSave({ profile: P.normalize(), run: s }).run.board, s.board);
  }
});
test("the last shot qualifies, indirect clears lose the prize and late matches keep their effect", () => {
  for (const shot of [S.deadline, S.deadline + 1]) {
    const s = start(2, "ember", { companion: "moth" });
    endStage(s);
    s.wave = 2;
    s.encounterShots = shot - 1;
    S.placeRing(s, Object.values(s.board));
    s.ring.paid = true;
    const hit = E.shoot(s, E.OX, 100);
    assert.equal(hit.ringGold, shot === S.deadline ? S.payout : 0);
    assert.equal(hit.partnerAmmo, "bomb");
    assert.ok(!s.ring);
    const gold = s.gold;
    S.settleRing(s, true);
    assert.equal(s.gold, gold);
  }
  const s = { ring: { paid: true }, gold: 4, last: {}, board: {} };
  S.settleRing(s, false);
  assert.equal(s.last.lostRing, true);
  assert.equal(s.gold, 4);
});
test("each world targets its own formation", () => {
  const origin = { r: 2, c: 3, color: "rose" };
  const cells = [
    [2, 4],
    [0, 3],
    [2, 1],
    [4, 0],
    [6, 1],
  ].map(([r, c], i) => ({
    r,
    c,
    color: i === 4 ? "rose" : "mint",
    type: i === 3 ? "ice" : "normal",
  }));
  for (const [world, expected] of [
    [0, [0]],
    [1, [3]],
    [2, [0, 2]],
    [3, [1]],
    [4, [4]],
  ]) {
    const selected = S.fieldTargets({ world }, origin, cells, E.neighbors, E.key);
    assert.deepEqual(
      selected.map((b) => cells.indexOf(b)),
      expected
    );
  }
});
test("all third specializations persist and activate their aimed technique", () => {
  for (const { id } of E.heroes) {
    const profile = P.normalize();
    profile.progress.paths[id] = 2;
    profile.heroXP[id] = 900;
    const s = start(1, id, { progression: G.options(profile, id, 1) });
    const reload = prepareSave({ profile, run: s });
    assert.equal(reload.profile.progress.paths[id], 2);
    assert.equal(reload.run.progression.path, 2);
    assert.ok(E.abilities.some((a) => a.id === M.pairing(s)[0]));
    assert.ok(s.progression.partner);
    const low = ["3:1", "3:6", "2:7", "2:8", "1:0", "0:2"];
    s.board = Object.fromEntries(
      low.map((k) => {
        const [r, c] = k.split(":").map(Number);
        return [k, { r, c, type: k === "2:7" ? "ice" : "normal", color: "mint" }];
      })
    );
    s.streak = 3;
    M.strike(
      s,
      { matched: ["pip", "lumi"].includes(id) ? 5 : 3, banks: 1, row: 3 },
      {
        low,
        near: low,
        ring: low,
        shell: ["2:7"],
        sides: ["2:8", "1:0"],
        chain: [],
        thaw: [],
        echo: [],
      },
      () => {},
      new Set(),
      1
    );
    assert.equal(s.progression.mastery.counts[G.pathFor(s)[0]], 1, id);
  }
});
test("old rules, opening runs and standard modes do not enable new targets", () => {
  for (const s of [
    start(0, "ember", { shotRules: 0 }),
    E.start(1, "expedition", "ember", 0, 0, firstOptions("grove")),
    E.daily("2026-12-21"),
    E.start(1, "popocalypse", "ember", 0, 1, { rulesVersion: 2, shotRules: 1 }),
  ]) {
    assert.equal(s.shotRules, undefined);
    assert.equal(S.hint(s), "");
  }
});
test("all guardians reinforce ordinary cells only, and each hero has a follow-up", () => {
  for (const { id } of E.guardians.flat()) {
    const cells = Array.from({ length: 8 }, (_, c) => ({
      r: 1,
      c,
      type: "normal",
      color: "mint",
      guardRole: c === 0 ? "root" : null,
    }));
    S.reinforce({ id, stage: 2, attacks: 1 }, cells);
    assert.equal(cells[0].type, "normal");
    assert.equal(cells.filter((b) => b.type !== "normal").length, 3);
  }
  for (const { id } of E.heroes) {
    const s = start(2, id);
    const cells = Object.values(s.board);
    const origin = { ...cells[0], r: 9 };
    assert.ok(S.riposteTargets(s, origin, cells).length, id);
  }
});

test("a stage four challenge delays only the first Guardian attack, even across a save", () => {
  const s = start();
  endStage(s);
  s.wave = 4;
  s.ring = { paid: true };
  s.board["0:3"].ring = true;
  const result = E.shoot(s, E.OX, 100);
  assert.equal(result.earnedDelay, 2);
  assert.equal(result.ringGold, 0);
  const saved = prepareSave({ profile: P.normalize(), run: s }).run;
  const control = structuredClone(saved);
  delete control.guardianDelay;
  for (const run of [saved, control]) assert.ok(E.choose(run, run.offers[0]));
  assert.equal(saved.boss.countdown, control.boss.countdown + 2);
  assert.equal(saved.guardianDelay, undefined);
});

test("both Lantern Trail descriptions show the actual gold award", () => {
  const s = start();
  s.phase = "route";
  s.routeOffers = ["trail"];
  const before = s.gold;
  assert.ok(E.chooseRoute(s, "trail"));
  const award = s.gold - before;
  assert.equal(award, 8);
  for (const text of [M.routes.trail, E.routes.find((r) => r.id === "trail").desc])
    assert.ok(text.includes(award + " gold"));
});

test("ring hints distinguish the last shot, an expired bonus, and each reward", () => {
  for (const wave of [2, 4]) {
    const s = {
      shotRules: 1,
      phase: "play",
      wave,
      ring: { paid: true },
      encounterShots: 4,
      board: { a: { ring: true } },
      last: {},
      gold: 0,
    };
    const suffix = wave === 2 ? "for 15 gold." : "to delay the Guardian.";
    assert.equal(S.hint(s), "Match the ring in 1 shot " + suffix);
    const win = structuredClone(s);
    win.encounterShots++;
    S.settleRing(win, true);
    assert.equal(
      S.hint(win),
      wave === 2 ? "+15 gold" : "First Guardian attack delayed by 2 shots."
    );
    s.encounterShots++;
    S.settleRing(s, false);
    assert.equal(S.hint(s), "Bonus expired. You can still match the ring.");
    s.last = {};
    s.board = {};
    S.settleRing(s, false);
    assert.equal(S.hint(s), "The ring is gone.");
  }
});
