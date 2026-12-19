import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as P from "../public/profile.mjs";
import * as G from "../public/progression.mjs";
import { lastBoard, guardianWave } from "../public/first-expedition.mjs";
import { prepareSave } from "../public/vault.mjs";

const launchV2 = (world = 1, extras = {}) =>
  E.start(101, "expedition", "ember", 0, world, {
    rulesVersion: 2,
    progression: G.options(P.normalize({ unlockedWorld: 4 }), "ember", world),
    ...extras,
  });

function clearToDraft(s) {
  s.phase = "play";
  s.flowCursor = s.flowReserve.length;
  s.feedRemaining = 0;
  s.mechanisms = [];
  s.board = {
    "0:3": { r: 0, c: 3, color: "rose", type: "normal" },
    "0:4": { r: 0, c: 4, color: "rose", type: "normal" },
  };
  s.current = "rose";
  E.shoot(s, E.OX, E.OY - 100);
}

test("rulesVersion 2 activates 5-stage Worlds 2-5 pacing while keeping World 1 at 4 stages", () => {
  const w0 = launchV2(0);
  const w1 = launchV2(1);
  assert.equal(lastBoard(w0), 4);
  assert.equal(guardianWave(w0), 5);
  assert.equal(lastBoard(w1), 5);
  assert.equal(guardianWave(w1), 6);

  // Progress through all 5 ordinary stages on World 2 to reach Stage 6 Guardian
  for (let stage = 1; stage <= 5; stage++) {
    assert.equal(w1.wave, stage);
    assert.equal(w1.boss, null);
    clearToDraft(w1);
    assert.equal(w1.phase, "draft");
    assert.ok(E.choose(w1, w1.offers[0]));
    if (stage < 5) {
      assert.equal(w1.phase, "route");
      assert.ok(E.chooseRoute(w1, w1.routeOffers.includes("trail") ? "trail" : w1.routeOffers[0]));
    }
  }
  assert.equal(w1.wave, 6);
  assert.ok(w1.boss);
  assert.equal(w1.phase, "prepare");
  // Save & restore must validate wave-6 prepare state cleanly
  const restored = prepareSave({ profile: P.normalize({ unlockedWorld: 4 }), run: w1 }).run;
  assert.equal(restored.wave, 6);
  assert.equal(restored.phase, "prepare");
});

test("rulesVersion 2 uses curated 30-power drafts and triggers instant 1+1 Pair Synergies", () => {
  const s = launchV2(1);
  s.build = { fire: 1 };
  assert.deepEqual(E.synergyPreview(s, "storm"), ["Firestorm"]);
  assert.deepEqual(E.synergyPreview(s, "fire"), []);
  s.build = { fire: 2 };
  assert.deepEqual(E.synergyPreview(s, "fire"), ["Inferno"]);
  s.build = { fire: 1 };
  clearToDraft(s);
  assert.ok(s.offers.every((id) => G.curatedPowers.includes(id)));
  s.offers = ["storm", "bank", "wild"];
  assert.ok(E.choose(s, "storm"));
  assert.equal(s.build.firestorm, 1);
  assert.ok(s.progression.earned.includes("firestorm"));
});

test("Tempt Fate choices (Overcharge Pick, Merchant's Dare, Overcharge Guardian) add real hazards and multiply Moonstones", () => {
  const base = launchV2(0);
  base.phase = "won";
  base.score = 0;
  base.bossWins = 1;
  const baseReward = E.reward(base);

  const s = launchV2(0);
  clearToDraft(s);
  const pick = s.offers[0];
  const ammoBefore = Object.values(s.ammo).reduce((a, b) => a + b, 0);
  assert.ok(E.chooseOvercharged(s, pick));
  assert.equal(Object.values(s.ammo).reduce((a, b) => a + b, 0), ammoBefore + 1);
  assert.equal(s.fate.bonusMult, 0.1);
  assert.ok(E.chooseRoute(s, "trail"));
  // Next stage must have received the 2 extra armored bubbles and cleared the pending flag
  assert.equal(s.fate.nextArmor, 0);
  assert.equal(s.fate.activeFastFeed, 1);
  assert.ok(Object.values(s.board).filter((b) => b.type === "armor").length >= 2);

  // Merchant's Dare + Color Thinning
  clearToDraft(s);
  assert.ok(E.choose(s, s.offers[0]));
  s.routeOffers = ["shop"];
  assert.ok(E.chooseRoute(s, "shop"));
  assert.ok(E.canThinColor(s));
  const paletteBefore = E.activePalette(s);
  assert.ok(E.thinColor(s, paletteBefore[0]));
  assert.equal(E.activePalette(s).length, paletteBefore.length - 1);
  assert.ok(!E.canThinColor(s));
  const relicsBefore = s.relics.length;
  assert.ok(E.canMerchantDare(s));
  assert.ok(E.merchantDare(s, "relic"));
  assert.equal(s.relics.length, relicsBefore + 1);
  assert.equal(s.fate.bossEnraged, true);
  assert.equal(s.fate.bonusMult, 0.25);

  // Overcharge Guardian at Stage 5
  s.wave = 4;
  clearToDraft(s);
  assert.ok(E.choose(s, s.offers[0]));
  assert.equal(s.phase, "prepare");
  const armorBefore = Object.values(s.board).filter((b) => !b.goal && b.type === "armor").length;
  const cdBefore = s.boss.countdown;
  assert.ok(E.prepareFight(s, "overcharge"));
  assert.equal(s.phase, "play");
  assert.equal(s.boss.countdown, Math.max(2, cdBefore - 1));
  assert.equal(
    Object.values(s.board).filter((b) => !b.goal && b.type === "armor").length,
    armorBefore + 2
  );
  assert.equal(s.fate.bonusMult, 0.65);

  s.phase = "won";
  s.score = 0;
  s.bossWins = 1;
  assert.equal(E.reward(s), Math.round(baseReward * 1.65));
});

test("Five Camp Stations cover all perks and capabilities; Draft Seals exclude powers from drafts", () => {
  assert.equal(G.stations.length, 5);
  const stationPerks = G.stations.flatMap((st) => st.perks);
  const stationCaps = G.stations.flatMap((st) => st.capabilities);
  assert.equal(new Set(stationPerks).size, E.perks.length);
  assert.equal(new Set(stationCaps).size, P.forgeCapabilities.length);

  const p = P.normalize({ coins: 200 });
  assert.equal(P.toggleSeal(p, "bank"), false);
  assert.ok(P.buyCapability(p, "draftseals"));
  for (const id of ["bank", "flare", "bonfire", "wildfire", "combo"]) assert.ok(P.toggleSeal(p, id));
  assert.equal(P.toggleSeal(p, "storm"), false); // Cap of 5
  assert.equal(p.sealedPowers.length, 5);

  const s = launchV2(1, {
    forgeUnlocks: p.forgeUnlocks,
    sealedPowers: p.sealedPowers,
  });
  clearToDraft(s);
  for (const id of p.sealedPowers) assert.ok(!s.offers.includes(id), "sealed power offered: " + id);
});

test("Pre-Run Difficulty Modifiers apply board/guardian twists and multiply victory Moonstones", () => {
  const p = P.normalize({ unlockedWorld: 4 });
  assert.ok(P.toggleModifier(p, "armoredVanguard"));
  assert.ok(P.toggleModifier(p, "chainedCrown"));
  assert.ok(P.toggleModifier(p, "twinGuardians"));
  assert.equal(G.modifierMultiplier(p.progress.modifiers), 0.7);

  const s = launchV2(0, {
    progression: G.options(p, "ember", 0),
    modifiers: p.progress.modifiers,
  });
  assert.ok(Object.values(s.board).filter((b) => b.type === "armor").length >= 2);
  assert.equal(Object.values(s.board).filter((b) => b.r === 0 && b.type === "chain").length, 2);

  // Verify Twin Guardians triggers second guardian even at Ascension 0
  s.wave = 4;
  clearToDraft(s);
  assert.ok(E.choose(s, s.offers[0]));
  assert.ok(E.prepareFight(s, "reserve"));
  const firstBoss = s.boss.id;
  s.board = {
    "0:3": { r: 0, c: 3, color: "rose", type: "normal" },
    "0:4": { r: 0, c: 4, color: "rose", type: "normal" },
  };
  s.current = "rose";
  s.boss.stage = 2;
  s.mechanisms = [];
  s.goal = { kind: "clear", target: 0, done: 0 };
  E.shoot(s, E.OX, E.OY - 100);
  assert.equal(s.phase, "prepare");
  assert.notEqual(s.boss.id, firstBoss);

  const base = launchV2(0);
  base.phase = s.phase = "won";
  base.score = s.score = 0;
  base.bossWins = s.bossWins = 1;
  assert.equal(E.reward(s), Math.round(E.reward(base) * 1.7));
});
