import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as P from "../public/profile.mjs";
import * as G from "../public/progression.mjs";

const launch = (rank = 0) =>
  E.start(81, "expedition", "ember", 0, 0, {
    routes: true,
    openingRules: 1,
    styleRules: 1,
    flowRules: 1,
    formationRules: 2,
    duelRules: 4,
    finaleRules: 1,
    guardianPlanRules: 1,
    guardianFormationRules: 1,
    guardianPressureRules: 1,
    guardianAmmoRules: 1,
    heroDraftRules: 1,
    progression: { ...G.options(P.normalize(), "ember", 0), rank },
  });

test("six unified power families are the single taxonomy across powers and active spells", () => {
  assert.equal(G.families.length, 6);
  assert.equal(E.archetypes.length, 6);
  assert.equal(E.activePowers.length, 6);
  const seenSpells = new Set();
  for (const f of G.families) {
    assert.ok(f.ids.length > 0, f.id);
    assert.ok(f.bonus && f.capstone && f.spell, f.id);
    assert.ok(!seenSpells.has(f.spell), "duplicate spell " + f.spell);
    seenSpells.add(f.spell);
    assert.ok(E.activePowers.some((p) => p.id === f.spell && p.family === f.id), f.spell);
    for (const id of f.ids) assert.equal(G.familyOf(id)?.id, f.id, id);
  }
  assert.equal(G.familyDepth({ fire: 2, flare: 1, combo: 1 }, "pyro"), 4);
});

test("Ascension 4 adds chained top-row anchors without shrinking draft choices", () => {
  const s0 = launch(0);
  const s4 = launch(4);
  const chains0 = Object.values(s0.board).filter((b) => b.r === 0 && b.type === "chain").length;
  const chains4 = Object.values(s4.board).filter((b) => b.r === 0 && b.type === "chain").length;
  assert.equal(chains0, 0);
  assert.equal(chains4, 2);
  s4.flowCursor = s4.flowReserve.length;
  s4.feedRemaining = 0;
  s4.mechanisms = [];
  s4.board = {
    "0:3": { r: 0, c: 3, color: "rose", type: "normal" },
    "0:4": { r: 0, c: 4, color: "rose", type: "normal" },
  };
  s4.current = "rose";
  E.shoot(s4, E.OX, E.OY - 100);
  assert.equal(s4.phase, "draft");
  assert.equal(s4.offers.length, 3);
});

test("Ascension 7 reinforces guardian shields instead of cutting merchant relic stock", () => {
  function enterGuardian(rank) {
    const s = launch(rank);
    s.wave = 4;
    s.phase = "draft";
    s.offers = ["fire"];
    assert.ok(E.choose(s, "fire"));
    assert.equal(s.phase, "prepare");
    return s;
  }
  const g0 = enterGuardian(0);
  const g7 = enterGuardian(7);
  const armor0 = Object.values(g0.board).filter((b) => !b.goal && b.type === "armor").length;
  const armor7 = Object.values(g7.board).filter((b) => !b.goal && b.type === "armor").length;
  assert.equal(armor7, armor0 + 2);
});

test("Ascension victory reward scales by +8 Moonstones per rank", () => {
  const s0 = launch(0);
  const s5 = launch(5);
  s0.phase = s5.phase = "won";
  s0.score = s5.score = 0;
  s0.bossWins = s5.bossWins = 1;
  assert.equal(E.reward(s5) - E.reward(s0), 40);
});
