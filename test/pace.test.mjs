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

test("Ascension and a chosen risk give up the extra time", () => {
  const ranked = (o) => (o.progression.rank = 1),
    oldRanked = (o) => (ranked(o), delete o.paceRules);
  assert.deepEqual(timing(start(0, ranked)), timing(start(0, oldRanked)));
  const s = start(0),
    [rows, misses] = timing(s);
  s.route = "elite";
  assert.deepEqual(timing(s), [rows - 3, misses - 4]);
  s.route = "trail";
  s.fate.activeFastFeed = 1;
  assert.equal(timing(s)[1], misses - 4);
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
