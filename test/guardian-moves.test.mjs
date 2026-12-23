import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as P from "../public/profile.mjs";
import { guardianMoves, moveMarks, moveTuning, moveView } from "../public/guardian-moves.mjs";
import { prepareSave } from "../public/vault.mjs";

const ids = E.guardians.flat().map((g) => g.id);
const profile = P.normalize({ introDone: true, unlockedWorld: 4 });
function fight(id, seed = 7, change = () => {}) {
  const world = E.guardians.findIndex((pair) => pair.some((g) => g.id === id)),
    options = P.adventureOptions(profile, { hero: "ember", world });
  change(options);
  const s = E.start(seed, "expedition", "ember", 0, world, options);
  s.plannedGuardian = id;
  s.wave = 4 + Number(world > 0);
  s.phase = "draft";
  s.offers = ["focus"];
  assert.ok(E.choose(s, "focus") && E.prepareFight(s, "reserve"));
  assert.equal(s.boss.id, id);
  // Leave out powers and gates, so each test sees only the Guardian's own rules.
  s.build = {};
  s.mechanisms = [];
  return s;
}
function toPhase(s, phase) {
  while (s.boss.stage < phase) {
    s.goal.done = s.goal.target;
    const shot = shots(s)[0];
    E.shoot(s, shot.x, shot.y);
  }
  assert.equal(s.phase, "play");
  return s;
}
function shots(s) {
  const list = [];
  for (const swap of [false, true]) {
    const t = swap ? { ...s, current: s.next, next: s.current } : s;
    for (let angle = -68; angle <= 68; angle += 2) {
      const x = E.OX + Math.tan((angle * Math.PI) / 180) * 100,
        y = E.OY - 100,
        path = E.trace(t, x, y);
      if (path.slot)
        list.push({
          x,
          y,
          swap,
          path,
          move: E.guardianMoveAim(t, path),
          size: E.inspectShot(t, path).match,
        });
    }
  }
  return list;
}
function fire(s, shot) {
  if (shot.swap) assert.ok(E.swap(s));
  return E.shoot(s, shot.x, shot.y);
}
// Follow the aim ring. Take the smallest match when no shot can do the move.
function follow(s) {
  const list = shots(s).sort((a, b) => a.size - b.size),
    shot = list.find((v) => v.move) || list.find((v) => v.size >= 3) || list[0];
  return { aimed: shot.move, result: fire(s, shot) };
}

test("every Guardian has three phases of its own, with short instructions", () => {
  assert.equal(ids.length, 10);
  assert.deepEqual(Object.keys(guardianMoves).sort(), [...ids].sort());
  assert.deepEqual(Object.keys(moveTuning).sort(), [...ids].sort());
  assert.equal(new Set(Object.values(guardianMoves).map((v) => v.verb)).size, 10);
  for (const id of ids) {
    const s = fight(id);
    for (const phase of [1, 2, 3]) {
      toPhase(s, phase);
      assert.equal(s.boss.stages, 3);
      assert.equal(s.goal.kind, "guard");
      assert.equal(s.goal.done, 0);
      assert.equal(moveView(s).detail, guardianMoves[id].phases[phase - 1]);
      assert.ok(moveView(s).detail.length <= 64, moveView(s).detail);
      assert.ok(Object.keys(s.board).length > 20);
    }
  }
});

test("following the aim ring lands every Guardian's move and beats it", () => {
  for (const id of ids) {
    const s = fight(id, 11);
    let hits = 0,
      turns = 0;
    while (s.phase === "play" && turns++ < 160) {
      // Hold the board up. This test is about the move, not survival.
      s.offset = 0;
      s.shots = 0;
      hits += !!follow(s).result.move.hit;
    }
    assert.equal(s.phase, "won", id);
    assert.ok(hits >= 4, id + " hits " + hits);
    assert.ok(turns >= 12, id + " ended after " + turns);
    assert.equal(s.last.bossDefeated, true);
  }
});

test("a shot that can do the move is never far away", () => {
  for (const id of ids) {
    const s = fight(id, 23);
    let dry = 0;
    for (let turn = 0; turn < 60 && s.phase === "play"; turn++) {
      s.offset = 0;
      s.shots = 0;
      s.goal.done = 0;
      const can = shots(s).some((v) => v.move);
      // Forge Keeper's last phase asks players to wait for the fuse.
      dry = can ? 0 : dry + 1;
      assert.ok(dry <= 4, id + " had no move for " + dry + " shots");
      const list = shots(s).sort((a, b) => b.size - a.size);
      fire(s, list[0]);
    }
  }
});

test("a move cancels the attack and doubles the next shot", () => {
  for (const id of ids) {
    const s = fight(id, 5);
    for (let turn = 0; turn < 30; turn++) {
      s.offset = 60;
      s.goal.target = 999;
      const { result } = follow(s);
      if (!result.move.hit) continue;
      assert.ok(!result.attack, id);
      assert.equal(s.boss.move.stun, true);
      assert.ok(result.counter, id + " counts as stopping an attack");
      const before = s.goal.done,
        next = follow(s).result;
      assert.equal(s.goal.done - before, next.move.damage);
      if (next.move.damage) assert.equal(next.move.doubled, true);
      break;
    }
    assert.ok(s.duelCounters > 0, id);
  }
});

test("only the Guardian's health ends a phase, and an empty board refills", () => {
  const s = fight("sorcerer");
  s.board = {
    "0:4": { r: 0, c: 4, color: "rose", type: "normal" },
    "0:3": { r: 0, c: 3, color: "rose", type: "normal" },
  };
  s.current = "rose";
  s.goal.target = 999;
  const shot = shots(s).find((v) => v.size === 3 && !v.swap);
  fire(s, shot);
  assert.equal(s.boss.stage, 1);
  assert.equal(s.phase, "play");
  assert.ok(Object.keys(s.board).length >= 17);
});

test("saved fights resume exactly where they were", () => {
  for (const id of ids)
    for (const phase of [1, 2, 3]) {
      const s = toPhase(fight(id, 3), phase),
        copy = prepareSave({ profile, run: JSON.parse(JSON.stringify(s)) }).run;
      assert.deepEqual(moveMarks(copy), moveMarks(s));
      const shot = shots(s).find((v) => v.size >= 3);
      fire(s, shot);
      fire(copy, shot);
      assert.deepEqual(copy.board, s.board);
      assert.deepEqual(copy.boss, s.boss);
      assert.equal(copy.rng, s.rng);
    }
});

test("reading and drawing a fight never changes it", () => {
  for (const id of ids) {
    const s = fight(id),
      before = structuredClone(s);
    moveView(s);
    moveMarks(s);
    shots(s);
    assert.deepEqual(s, before, id);
  }
});

test("a plugged spout is not a miss", () => {
  const s = fight("kraken");
  s.shots = 3;
  const shot = shots(s).find((v) => v.move);
  assert.equal(shot.size, 0);
  const result = fire(s, shot);
  assert.equal(result.move.hit, true);
  assert.equal(result.matched, 0);
  assert.ok(s.shots <= 3);
});

test("the Golem protects every gear except the lit one", () => {
  const s = fight("golem");
  const gears = Object.values(s.board).filter((b) => b.move === "gear");
  assert.deepEqual(gears.map((b) => b.gear).sort(), [1, 2, 3]);
  assert.deepEqual(
    moveMarks(s)
      .badges.filter((b) => b.open)
      .map((b) => b.glyph),
    ["1"]
  );
});

test("Forge fuses follow the attack countdown, including a delay bought before the fight", () => {
  const s = fight("forge"),
    fuse = () => Math.min(...moveMarks(s).badges.map((b) => Number(b.glyph)));
  assert.equal(fuse(), s.boss.countdown);
  s.boss.countdown += 2;
  assert.equal(fuse(), s.boss.countdown);
  const calm = fight("forge").boss.countdown;
  assert.ok(fight("forge", 7, (o) => (o.modifiers = ["enragedGuardians"])).boss.countdown < calm);
});

test("in the last part, a Forge bomb only goes off once its fuse is red", () => {
  const s = toPhase(fight("forge"), 3),
    bombs = () => Object.values(s.board).filter((b) => b.move === "bomb");
  for (const [fuse, hit] of [
    [5, false],
    [3, true],
  ]) {
    s.board = {};
    for (let c = 0; c < 9; c++)
      s.board["0:" + c] = {
        r: 0,
        c,
        color: c < 3 ? "mint" : c < 6 ? "sky" : "gold",
        type: "normal",
      };
    s.board["1:4"] = { r: 1, c: 4, color: "rose", type: "normal", move: "bomb", fuse };
    s.current = "sky";
    s.boss.countdown = s.boss.move.shown = fuse;
    s.goal.done = 0;
    assert.equal(moveMarks(s).badges[0].open, hit);
    const shot = shots(s).find((v) => v.size >= 3 && !v.swap);
    const result = fire(s, shot);
    assert.equal(result.move.hit, hit);
    if (!hit) assert.match(result.move.note, /Too early/);
  }
  assert.ok(bombs().length);
});

test("a Forge bomb that falls hands its fuse to the next bomb", () => {
  const s = fight("forge");
  s.board = {};
  for (let c = 0; c < 9; c++)
    s.board["0:" + c] = { r: 0, c, color: c < 3 ? "sky" : "gold", type: "normal" };
  // The bomb hangs from one bubble two rows below the match, so it falls without going off.
  const hang = (r, c, more) =>
    (s.board[r + ":" + c] = { r, c, color: "mint", type: "normal", ...more });
  hang(1, 0);
  hang(2, 0);
  hang(3, 0, { color: "rose", move: "bomb", fuse: 3 });
  s.current = "sky";
  s.boss.countdown = s.boss.move.shown = 3;
  const shot = shots(s).find((v) => v.size >= 3 && !v.swap && !v.move),
    result = fire(s, shot);
  assert.equal(result.move.hit, false);
  assert.ok(result.removed.some((b) => b.move === "bomb"));
  assert.equal(s.boss.countdown, 2);
});

test("a wild bubble can still plug a Kraken spout", () => {
  const s = fight("kraken"),
    spout = s.boss.move.spouts.find((p) =>
      shots(s).some((v) => v.path.slot.join() === [p.r, p.c].join())
    );
  const shot = shots(s).find((v) => !v.swap && v.path.slot.join() === [spout.r, spout.c].join());
  s.armed = "rainbow";
  assert.equal(E.trace(s, shot.x, shot.y).color, s.current);
  assert.equal(E.shoot(s, shot.x, shot.y).move.hit, true);
});

test("the Mirror Beast grows when a match is too big", () => {
  const s = fight("mirror"),
    [r, c] = [0, 4];
  s.board = {};
  for (const [a, b] of [
    [r, c],
    [r, c + 1],
    [r, c + 2],
    [r, c - 1],
  ])
    s.board[a + ":" + b] = { r: a, c: b, color: "rose", type: "normal" };
  for (const b of [0, 1, 7, 8]) s.board["0:" + b] = { r: 0, c: b, color: "mint", type: "normal" };
  s.current = "rose";
  const shot = shots(s).find((v) => v.size > 3 && !v.swap);
  assert.equal(shot.move, false);
  const result = fire(s, shot);
  assert.equal(result.move.hit, false);
  assert.equal(result.move.damage, 0);
  assert.match(result.move.note, /Too many/);
});

test("a refill never pushes the last few bubbles past the danger line", () => {
  for (const id of ids) {
    const s = fight(id),
      base = E.center(4, 0, 0).y + E.R;
    s.current = "violet";
    s.boss.countdown = 9;
    // A short strand hangs just above the line. The refill adds two rows on top of it.
    s.board = {};
    for (let r = 0; r <= 4; r++)
      s.board[r + ":0"] = { r, c: 0, color: r % 2 ? "gold" : "mint", type: "normal" };
    s.offset = E.DANGER - base - E.ROW * 1.4;
    fire(s, { x: E.W - 10, y: 120 });
    assert.equal(s.phase, "play", id);
    assert.equal(s.last.moveRows, true, id);
    const low = Math.max(
      ...Object.values(s.board).map((b) => E.center(b.r, b.c, s.offset).y + E.R)
    );
    assert.ok(low <= E.DANGER - E.ROW, id + " " + low);
  }
});

// The Toad is on trial, so it has no world of its own yet.
function pond(run) {
  const pair = E.guardians[2],
    at = pair.findIndex((g) => g.id === "forge"),
    old = pair[at];
  pair[at] = { ...old, id: "toad", name: "Hoard Toad" };
  try {
    run();
  } finally {
    pair[at] = old;
  }
}
const hoard = (s) => Object.values(s.board).filter((b) => b.move === "coin").length;

test("following the aim ring grows and pops the Toad's hoard, even with strong powers", () => {
  pond(() => {
    for (const build of [{}, { chain: 3, bomb: 3, bank: 3 }])
      for (const seed of [11, 23, 41]) {
        const s = fight("toad", seed);
        s.build = { ...build };
        let turns = 0;
        while (s.phase === "play" && turns++ < 160) {
          s.offset = 0;
          s.shots = 0;
          const before = hoard(s),
            stage = s.boss.stage,
            { aimed, result } = follow(s);
          if (!aimed) continue;
          if (before >= 7) assert.ok(result.move.hit, "seed " + seed);
          else {
            assert.equal(result.move.note, "The hoard grows");
            // A new part starts a new hoard.
            if (!result.attack && s.phase === "play" && s.boss.stage === stage)
              assert.ok(hoard(s) > before, "seed " + seed);
          }
        }
        assert.equal(s.phase, "won");
      }
  });
});

test("popping the Toad's hoard early does no damage", () => {
  pond(() => {
    let early = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const s = fight("toad", seed);
      assert.equal(hoard(s), 3);
      for (const shot of shots(s).filter((v) => v.size >= 3 && !v.move)) {
        const t = structuredClone(s),
          result = fire(t, shot);
        early++;
        assert.equal(result.move.hit, false);
        assert.equal(result.move.note, "Too early");
        assert.equal(t.goal.done, 0);
        assert.equal(hoard(t), 3);
      }
    }
    assert.ok(early > 0);
  });
});
