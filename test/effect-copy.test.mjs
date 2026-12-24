import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as I from "../public/investments.mjs";
import * as T from "../public/techniques.mjs";
import { adventure, effectText, shortText } from "../public/effect-copy.mjs";

const item = (id) => [...E.abilities, ...E.relics].find((a) => a.id === id);
test("every level has readable copy across standard, Guardian, Grove and older rules", () => {
  const before = structuredClone(E.abilities);
  for (const s of [
    adventure,
    { ...adventure, boss: {} },
    { ...adventure, firstPower: "wild", rulesVersion: 1 },
    { mode: "daily", signatureUnlocked: false },
  ]) {
    for (const a of [...E.abilities, ...E.relics, ...E.launchers]) {
      for (let level = 1; level <= (a.max || 1); level++) {
        const copy = effectText(a, s, level);
        assert.ok(copy.length > 8, a.id);
        assert.doesNotMatch(
          copy,
          /undefined|null|NaN|Apex:|\d\+|\b(?:rank|boss|signature|ability|expedition)\b/i,
          a.id
        );
      }
    }
  }
  assert.deepEqual(E.abilities, before);
  for (const rules of [
    ...Object.values(T.schools).flat(),
    ...Object.values(T.tracks),
    ...Object.values(T.guards).map((a) => [a[2], a[4]]),
  ])
    for (const rule of rules) assert.doesNotMatch(T.describe(rule), /undefined|\d\+|\+\d| & /);
  for (const levels of Object.values(I.training)) {
    assert.equal(levels.length, 5);
    for (const text of levels)
      assert.doesNotMatch(text, /Masterwork|That (echo|burst|flare)|\d\+|\+\d|\d-streak/);
  }
});
test("current and legacy effects use the corresponding modifiers and levels", () => {
  assert.match(effectText(item("supercell")), /3 bubbles low/);
  assert.match(effectText(item("supercell"), {}), /6 bubbles low/);
  assert.match(effectText(item("wardenkey")), /Enter the Guardian stage to earn 12 gold/);
  assert.match(effectText(item("wardenkey"), {}), /Beat a Guardian to earn 12 gold/);
  assert.match(effectText(item("firestorm")), /from the third/);
  assert.match(effectText(item("firestorm"), { ...adventure, rulesVersion: 1 }), /second match/);
  assert.doesNotMatch(effectText(item("owl"), { ...adventure, signatureUnlocked: false }), /meter/);
  assert.match(
    effectText(item("precision"), { ...adventure, build: { mint: 1 } }, 3),
    /6 gold.*6 bubbles.*piercing/
  );
  assert.match(effectText(item("goldleaf"), adventure, 3), /9 gold and turn up to 6/);
  for (let n = 1; n <= 4; n++)
    assert.match(
      effectText(item("wild"), adventure, n),
      new RegExp(["", "fifth", "fourth", "third", "second"][n])
    );
});
test("Dark Matter acts once at four falling bubbles without stealing drops or skipping chain reactions", () => {
  for (const fall of [3, 4, 5])
    for (const level of [0, 1, 2, 3])
      for (const charge of [false, true]) {
        const s = E.start(1, "daily", "volt", 0, 0);
        s.build = { darkmatter: level };
        s.board = {};
        s.mechanisms = [];
        s.current = s.next = "rose";
        s.offset = 0;
        function put(r, c, color, type = "normal") {
          s.board[r + ":" + c] = { r, c, color, type };
        }
        for (let c = 0; c < 9; c++)
          if (c !== 2)
            put(
              0,
              c,
              c === 3 || c === 4 ? "rose" : "mint",
              charge && c === 1 ? "charge" : "normal"
            );
        for (let i = 0; i < fall; i++) put(i + 1, 2, "sky");
        const result = E.shoot(s, 180, 60);
        assert.equal(result.matched, 3);
        assert.equal(result.dropped, fall);
        assert.equal(
          result.extra,
          level && fall >= 4 ? Math.min(6, level * 2 + (charge ? 3 : 0)) : 0
        );
        assert.equal(
          result.reactions.filter((r) => r.kind === "charge").length,
          Number(charge && fall >= 4 && level > 0)
        );
        if (level)
          assert.match(
            effectText(item("darkmatter"), adventure, level),
            new RegExp("Drop 4 or more to hit up to " + 2 * level)
          );
      }
});

test("checking a merchant deal does not roll a reward, and a depleted pool can't take the deal", () => {
  const s = E.start(18, "expedition", "ember", 0, 0, {
    rulesVersion: 2,
    progression: { deep: true, masteryRules: 1 },
  });
  s.phase = "shop";
  s.route = "shop";
  s.thinnedColors = ["mint"];
  const state = structuredClone(s);
  assert.ok(E.canMerchantDare(s));
  assert.ok(E.rewardPool(s, "shop").length);
  assert.deepEqual(s, state);
  s.relics = E.relics.map((r) => r.id);
  assert.equal(E.canMerchantDare(s), false);
  assert.equal(E.merchantDare(s, "relic"), false);
  assert.equal(s.fate.bossEnraged, false);
});

test("choice cards get one short line whose numbers come from the full rule", () => {
  for (const a of [...E.abilities, ...E.relics]) {
    const top = a.requires || a.legendary || E.relics.includes(a) ? 1 : Math.min(a.max || 5, 5);
    for (let level = 1; level <= top; level++) {
      const short = shortText(a, adventure, level),
        full = effectText(a, adventure, level).replace(/triples?/g, "3"),
        label = a.id + " level " + level + ": " + short;
      assert.ok(short && short.split(" ").length <= 26, label);
      assert.match(short, /^[A-Z].*\.$/, label);
      assert.doesNotMatch(short, /undefined|NaN|\. [A-Z]/, label);
      for (const n of short.match(/\d+/g) || [])
        assert.ok(new RegExp("\\b" + n + "\\b").test(full), label + " is not in " + full);
    }
  }
  const text = (id, level) => shortText(item(id), adventure, level);
  assert.equal(text("anchor", 1), "Drop 4 or more to slow the rows.");
  assert.equal(text("anchor", 2), "Drop 4 or more to slow the rows more.");
  assert.notEqual(text("deepfreeze", 1), text("deepfreeze", 2));
});
