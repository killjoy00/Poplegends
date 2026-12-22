import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as P from "../public/profile.mjs";
import { advance, chooseShot, misaim } from "../scripts/balance-expedition.mjs";

const profile = P.normalize({ introDone: true, unlockedWorld: 4 });
const start = (world, change = () => {}, seed = 7) => {
  const options = P.adventureOptions(profile, { hero: "ember", world });
  change(options);
  return E.start(seed, "expedition", "ember", 0, world, options);
};
const timing = (s) => [E.expeditionProgress(s).interval, E.limit(s)];

test("Standard boards give the most time in World 1 and a little less in each later world", () => {
  const old = (o) => delete o.paceRules,
    gain = [0, 1, 2, 3, 4].map((w) => {
      const [rows, misses] = timing(start(w)),
        [oldRows, oldMisses] = timing(start(w, old));
      return rows - oldRows + misses - oldMisses;
    });
  assert.deepEqual(gain, [7, 5, 4, 3, 2]);
});

test("Ascension gives up the extra time, and a chosen risk gives up the extra row time", () => {
  const ranked = (o) => (o.progression.rank = 1),
    oldRanked = (o) => (ranked(o), delete o.paceRules);
  assert.deepEqual(timing(start(0, ranked)), timing(start(0, oldRanked)));
  const s = start(0),
    [rows, misses] = timing(s);
  s.route = "elite";
  assert.deepEqual(timing(s), [rows - 3, misses]);
  s.route = "trail";
  s.fate.activeFastFeed = 1;
  assert.deepEqual(timing(s), [rows - 4, misses]);
});

test("a save from before the change keeps its own timing", () => {
  const s = start(0, (o) => delete o.paceRules);
  assert.equal(s.paceRules, undefined);
  assert.deepEqual(timing(E.migrate(structuredClone(s))), timing(s));
});

// Plays ordinary boards with a wide aim error. Calls `watch` after every shot.
function shaky(seed, change, watch) {
  let q = seed >>> 0;
  const random = () => (q = (Math.imul(q, 1664525) + 1013904223) >>> 0) / 4294967296;
  const s = start(0, change, q);
  for (let turn = 0; turn < 500 && !s.boss && s.phase !== "lost"; turn++) {
    if (s.phase !== "play") {
      advance(E, s, "greedy", random);
      continue;
    }
    const shot = chooseShot(E, s, "greedy", random) || { x: E.OX, y: 100 };
    if (shot.swap) E.swap(s);
    const aim = misaim(E, shot, 10, random),
      before = { feed: s.feedRemaining, wave: s.wave, due: s.feedAt };
    if (!E.shoot(s, aim.x, aim.y)) E.shoot(s, E.OX, 100);
    watch(s, before);
  }
  return s;
}
const seeds = Array.from({ length: 20 }, (_, i) => 55001 + i * 7919);

test("rows wait in World 1 when there is no room, and players nearly always reach the Guardian", () => {
  let reached = 0,
    held = 0;
  for (const seed of seeds) {
    const s = shaky(
      seed,
      () => {},
      (s, before) => {
        if (!s.last.rowsHeld || s.wave !== before.wave || s.phase !== "play") return;
        held++;
        const missed = !s.last.matched && !s.last.cracked;
        assert.ok(s.encounterShots >= before.due || missed, "rows were due");
        assert.equal(s.feedRemaining, before.feed, "no rows entered");
        assert.equal(s.last.rowArrival, undefined);
        assert.ok(s.feedAt > s.encounterShots, "the countdown starts again");
        assert.equal(s.shots, 0);
      }
    );
    reached += !!s.boss;
  }
  assert.ok(held > 0, "the runs should include a wait");
  assert.ok(reached >= 18, `reached ${reached} of 20`);
});

test("rows never wait at Ascension", () => {
  for (const seed of seeds.slice(0, 8))
    shaky(
      seed,
      (o) => (o.progression.rank = 1),
      (s) => assert.ok(!s.last.rowsHeld)
    );
});

// Fights the same Guardian with one option changed and reports how far the board drops.
function fight(change = () => {}, world = 2) {
  const s = start(world, change);
  while (s.phase !== "prepare") {
    if (s.phase === "play") {
      const shot = chooseShot(E, s, "tactical", () => 0.5);
      if (shot.swap) E.swap(s);
      E.shoot(s, shot.x, shot.y);
    } else advance(E, s, "tactical", () => 0.5);
    assert.notEqual(s.phase, "lost");
  }
  return s;
}
// One shot into the wall side that neither matches nor counters.
function drop(s, risk = () => {}) {
  s = structuredClone(s);
  risk(s);
  s.phase = "play";
  s.offset = 0;
  s.boss.countdown = 2;
  // Search the fan of aims for one that attaches without a match.
  const wide = Array.from({ length: 33 }, (_, i) => [20 + i * 10, 300])
    .concat(Array.from({ length: 33 }, (_, i) => [20 + i * 10, 150]))
    .find(([x, y]) => {
      const trial = structuredClone(s);
      const r = E.shoot(trial, x, y);
      return r && !r.matched && !r.counter && !r.attack && trial.phase === "play";
    });
  assert.ok(wide, "no missing shot found");
  E.shoot(s, ...wide);
  return s.offset;
}

test("a Risky Deal and an Elite route make the Guardian board drop faster", () => {
  const s = fight(),
    base = drop(s);
  assert.ok(drop(s, (v) => (v.fate.bossEnraged = true)) > base + 5);
  assert.ok(drop(s, (v) => v.fate.taken.push("elite:2")) > base + 5);
  assert.ok(drop(s, (v) => (v.modifiers = ["chainedCrown"])) > base + 5);
});

test("Fierce Guardians and a Risky Deal bring the first attack forward", () => {
  const calm = fight().boss.countdown;
  assert.ok(fight((o) => (o.modifiers = ["enragedGuardians"])).boss.countdown < calm);
});

test("each Ascension rank from 4 drops the Guardian board at least as fast as the last", () => {
  const s = fight(),
    drops = [0, 4, 5, 6, 7, 8, 9, 10].map((rank) => drop(s, (v) => (v.progression.rank = rank)));
  for (let i = 1; i < drops.length; i++) assert.ok(drops[i] > drops[i - 1] - 0.01, drops.join(" "));
  // Rank 9 used to drop six times as far as rank 8.
  const step = (rank) => drops[rank - 3] - drops[0];
  assert.ok(step(9) < 2 * step(8), drops.join(" "));
});

test("an Adventure saved before the change keeps its Guardian rules", () => {
  const s = fight((o) => delete o.paceRules);
  assert.equal(
    drop(s, (v) => (v.fate.bossEnraged = true)),
    drop(s)
  );
});

// Simulated win rates are too slow and noisy to check here. scripts/difficulty-curve.mjs has them.
test("World 3 Guardians in saved Adventures push less on Standard", () => {
  const push = (change = () => {}) => {
    const s = structuredClone(fight(change));
    s.phase = "play";
    s.boss.stage = 2;
    s.boss.countdown = 1;
    s.offset = 0;
    for (let x = 20; x <= 340; x += 10)
      for (const y of [300, 150]) {
        const trial = structuredClone(s),
          r = E.shoot(trial, x, y);
        if (r?.attack && !r.counter && !r.matched && trial.phase === "play") return trial.offset;
      }
    assert.fail("no shot let the attack land");
  };
  const old = (o) => delete o.moveRules,
    now = push(old);
  assert.ok(now > 0, "an attack still costs space");
  assert.ok(push((o) => delete o.paceRules && old(o)) > now + 20);
});
