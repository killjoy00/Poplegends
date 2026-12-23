import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as P from "../public/profile.mjs";
import { firstOptions } from "../public/first-expedition.mjs";
import { guardianMoves, moveView } from "../public/guardian-moves.mjs";
import { advance, chooseShot } from "../scripts/balance-expedition.mjs";

const profile = P.normalize({ introDone: true, unlockedWorld: 4 });
const colors = ["rose", "gold", "mint", "sky", "violet"];
const reload = (s) => E.migrate(JSON.parse(JSON.stringify(s)));
const random = (seed) => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const story = (hero, seed = 5) => {
  const world = E.heroCampaigns.find((v) => v.id === hero).world;
  return E.start(
    seed,
    "expedition",
    hero,
    0,
    world,
    P.adventureOptions(profile, { hero, world, campaign: true })
  );
};
const starts = {
  Daily: () => E.daily("2026-01-01"),
  "Daily with a modifier": () => E.daily("2026-01-02"),
  Story: () => story("rook"),
  Popocalypse: () =>
    E.start(
      5,
      "popocalypse",
      "ember",
      0,
      0,
      P.adventureOptions(profile, { hero: "ember", world: 0 })
    ),
  "First Adventure": () => E.start(5, "expedition", "ember", 0, 0, firstOptions("grove")),
  Tutorial: () =>
    E.start(71, "intro", "ember", 0, 0, P.adventureOptions(profile, { introRules: 2 })),
  "Tutorial preview": () =>
    E.start(71, "intro", "ember", 0, 0, P.adventureOptions(profile, { introRules: 3 })),
};
function step(s, rnd) {
  if (s.phase === "intro-next") return E.continueIntro(s);
  if (s.phase === "mutation") return E.chooseMutation(s, s.cataclysm.offers[0]);
  if (s.mode === "intro" && s.phase === "draft") return E.choose(s, s.offers[0]);
  if (s.phase !== "play") return advance(E, s, "tactical", rnd);
  const shot = (s.mode === "intro" && E.guide(s)) || chooseShot(E, s, "tactical", rnd);
  if (shot.swap) E.swap(s);
  return E.shoot(s, shot.x, shot.y);
}
function toGuardian(s) {
  const rnd = random(9);
  for (let i = 0; i < 400 && !(s.boss && s.phase === "play"); i++) {
    assert.notEqual(s.phase, "lost");
    step(s, rnd);
  }
  assert.ok(s.boss?.move, s.mode + " kept an old fight");
  return s;
}

for (const [name, start] of Object.entries(starts))
  test(name + " uses the new Guardian fight, saves it and can finish it", () => {
    const s = toGuardian(start());
    const rules = guardianMoves[s.boss.id];
    assert.equal(moveView(s).detail, rules.phases[0]);
    assert.equal(s.goal.kind, "guard");
    // The first Daily Guardian is a warm-up.
    const short = ["popocalypse", "intro", "daily", "daily-modifier"].includes(s.mode);
    assert.equal(s.boss.stages, short ? 1 : 3);
    assert.deepEqual(reload(s).boss, s.boss);
    const wins = s.bossWins,
      rnd = random(3);
    let hits = 0;
    for (let i = 0; i < 160 && s.bossWins === wins && s.phase !== "lost"; i++) {
      step(s, rnd);
      hits += Number(!!s.last?.move?.hit);
    }
    assert.equal(s.bossWins, wins + 1, name + " Guardian was not beaten");
    assert.ok(hits > 0, name + " was won without the Guardian's move");
  });

test("the same Daily gives every player the same Guardian fight", () => {
  for (const day of ["2026-01-01", "2026-01-02"]) {
    const a = toGuardian(E.daily(day)),
      b = toGuardian(E.daily(day));
    assert.deepEqual(a, b);
  }
});

test("a Daily warms up with one part, then ends on a full fight", () => {
  for (const day of ["2026-01-01", "2026-01-02"]) {
    const s = toGuardian(E.daily(day)),
      rnd = random(4);
    assert.deepEqual([s.wave, s.boss.stages], [3, 1]);
    for (let i = 0; i < 200 && !(s.boss && s.wave === 5 && s.phase === "play"); i++) {
      assert.notEqual(s.phase, "lost");
      step(s, rnd);
    }
    assert.deepEqual([s.wave, s.boss.stages], [5, 3]);
  }
});

test("a Popocalypse run always ends, but not before the early Guardians", () => {
  for (const seed of [11, 12, 13]) {
    const s = E.start(
        seed,
        "popocalypse",
        "ember",
        0,
        0,
        P.adventureOptions(profile, { hero: "ember", world: 0 })
      ),
      rnd = random(seed);
    let shots = 0;
    for (let i = 0; i < 3000 && s.phase !== "lost" && shots < 600; i++) {
      shots += Number(s.phase === "play");
      step(s, rnd);
    }
    assert.equal(s.phase, "lost", "seed " + seed + " was still going at wave " + s.wave);
    assert.ok(s.wave > 5, "seed " + seed + " ended at wave " + s.wave);
  }
});

test("Popocalypse powers leave bubbles to aim at", () => {
  // Fire at a full board with explosive powers far past anything a normal run reaches.
  for (const [boss, ready, most] of [
    [false, false, 16],
    [false, true, 40],
    [true, false, 12],
    [true, true, 36],
  ]) {
    const s = boss ? toGuardian(starts.Popocalypse()) : starts.Popocalypse();
    s.build = { fire: 9, chain: 9, voltage: 9 };
    s.cataclysm.energy = 0;
    s.cataclysm.eruptionReady = ready;
    s.board = {};
    // Color pairs: only the bubble added to one of them makes a match, and nothing is left hanging.
    for (let r = 0; r < 7; r++)
      for (let c = 0; c < 9 - (r % 2); c++)
        s.board[r + ":" + c] = { r, c, color: colors[(r + (c >> 1)) % 5], type: "normal" };
    const before = Object.keys(s.board).length,
      match = chooseShot(E, s, "greedy", random(2), 0),
      last = (match.swap && E.swap(s), E.shoot(s, match.x, match.y));
    assert.ok(last.matched >= 3);
    assert.ok(last.extra <= most, last.extra + " of " + before);
    if (ready) assert.ok(last.extra >= 24, "a cataclysm should still feel huge");
  }
});

test("Popocalypse Guardians have one phase and get harder each time around", () => {
  for (const [lap, phase] of [
    [0, 1],
    [1, 2],
    [2, 3],
    [5, 3],
  ]) {
    const s = starts.Popocalypse();
    s.wave = 5 * E.worlds.length * lap + 2;
    s.board = {};
    s.phase = "draft";
    s.offers = ["focus"];
    assert.ok(E.choose(s, "focus"));
    assert.equal(s.boss.move.phase, phase);
    assert.equal(s.boss.stages, 1);
    assert.equal(moveView(s).detail, guardianMoves[s.boss.id].phases[phase - 1]);
  }
});

test("the tutorial's first shot can cut the vine", () => {
  for (const introRules of [2, 3])
    for (let seed = 71; seed < 77; seed++) {
      const s = toGuardian(
        E.start(seed, "intro", "ember", 0, 0, P.adventureOptions(profile, { introRules }))
      );
      const aim = E.guide(s);
      assert.ok(E.guardianMoveAim(s, E.trace(s, aim.x, aim.y)), "seed " + seed);
      assert.equal(E.shoot(s, aim.x, aim.y).move.hit, true);
    }
});
