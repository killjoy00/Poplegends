import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import * as E from "../public/engine.mjs";
import * as P from "../public/profile.mjs";
import * as G from "../public/progression.mjs";

const read = (path) => readFile(new URL("../" + path, import.meta.url), "utf8");

test("a Camp run starts with the current rules and the player's progress", () => {
  const p = P.normalize({
    introDone: true,
    unlockedWorld: 4,
    unlockedHeroes: ["ember", "lumi"],
    signatureHeroes: ["lumi"],
    upgrades: { fieldkit: 2 },
  });
  const options = P.adventureOptions(p, { hero: "lumi", world: 3 });
  assert.deepEqual(options.progression, G.options(p, "lumi", 3));
  assert.deepEqual(options.heroSkills, P.talents(p, "lumi"));
  assert.equal(options.signatureUnlocked, true);
  assert.equal(options.perks, p.upgrades);
  assert.equal(options.launcher, p.launcher);
  const s = E.start(7, "expedition", "lumi", p.upgrades.focus, 3, options);
  assert.deepEqual([s.rulesVersion, s.shotRules, s.adventureRules, s.stageCount], [2, 1, 1, 5]);
});

test("a chosen setup overrides equipment, including an empty slot", () => {
  const p = P.normalize({ introDone: true });
  p.expeditionContract = "bank";
  assert.equal(P.adventureOptions(p).contractId, "bank");
  assert.equal(P.adventureOptions(p).companion, p.companion);
  const options = P.adventureOptions(p, { contractId: null, companion: null });
  assert.equal(options.contractId, null);
  assert.equal(options.companion, null);
});

// Separate copies of these settings let the studies measure a game nobody plays.
test("the app and the balance studies take run settings from one place", async () => {
  const app = await read("public/app.mjs");
  assert.match(app, /P\.adventureOptions\(profile/);
  assert.doesNotMatch(app, /adventureRules:|shotRules:/);
  for (const name of [
    "balance-expedition",
    "progression-study",
    "account-study",
    "guardian-ammo-study",
    "difficulty-curve",
  ])
    assert.match(await read(`scripts/${name}.mjs`), /P\.adventureOptions\(/, name);
});
