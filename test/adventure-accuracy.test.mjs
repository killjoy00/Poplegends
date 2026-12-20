import assert from "node:assert/strict";
import test from "node:test";
import * as E from "../public/engine.mjs";
import * as P from "../public/profile.mjs";
import * as G from "../public/progression.mjs";
import * as I from "../public/investments.mjs";
import * as T from "../public/techniques.mjs";

function adventure(perks = {}, extra = {}) {
  const p = P.normalize({ upgrades: perks });
  return E.start(81, "expedition", "ember", p.upgrades.focus, 0, {
    rulesVersion: 2,
    perks: p.upgrades,
    signatureUnlocked: true,
    progression: G.options(p, "ember", 0),
    ...extra,
  });
}
test("21 recipes: each displayed ingredient is necessary and sufficient under each ruleset", () => {
  const recipes = E.abilities.filter((a) => a.requires);
  assert.equal(recipes.length, 21);
  for (const rulesVersion of [1, 2]) {
    let changes = 0;
    for (const a of recipes) {
      const s = { rulesVersion, build: {} };
      const req = E.recipeRequirements(s, a);
      assert.deepEqual(
        req.map(([k]) => k),
        Object.keys(a.requires)
      );
      if (req.some(([k, n]) => n !== a.requires[k])) changes++;
      s.build = Object.fromEntries(req);
      assert.equal(E.eligible(s, a), true, a.id);
      for (const [key, n] of req) {
        s.build[key] = n - 1;
        assert.equal(E.eligible(s, a), false, a.id + " needs " + key);
        s.build[key] = n;
      }
    }
    assert.equal(changes, rulesVersion === 2 ? 13 : 0);
  }
});
test("all 50 Forge purchases survive reload and each changes a benefit", () => {
  assert.equal(E.perks.length, 10);
  for (const u of E.perks) {
    let p = P.normalize();
    for (let level = 1; level <= 5; level++) {
      const price = u.cost * [1, 2, 4, 7, 10][level - 1];
      p.coins = price - 1;
      assert.equal(P.buyPerk(p, u.id), false);
      p.coins++;
      assert.ok(P.buyPerk(p, u.id));
      assert.equal(p.coins, 0);
      p = P.normalize(JSON.parse(JSON.stringify(p)));
      assert.equal(p.upgrades[u.id], level);
      assert.notDeepEqual(E.perkEffects(u.id, level), E.perkEffects(u.id, level - 1), u.id + level);
    }
    p.coins = 9999;
    assert.equal(P.buyPerk(p, u.id), false);
  }
});
test("all levels together respect caps, starting supplies, first use and shop discounts", () => {
  for (let n = 0; n <= 5; n++) {
    const perks = Object.fromEntries(E.perks.map((u) => [u.id, n]));
    const s = adventure(perks, { heroSkills: { power: 3 } });
    assert.equal(s.build.fire, Math.min(3, n + 1));
    assert.equal(s.momentum, [0, 0, 0, 1, 2, 4][n]);
    assert.equal(s.energy, Math.min(n, 3));
    assert.equal(s.build.focus || 0, Math.min(n, 3));
    assert.equal(s.gold, 12 + 5 * n);
    assert.equal(s.rerolls, n);
    assert.equal(s.coreDelay || 0, Math.max(0, n - 2));
    assert.deepEqual(
      Object.keys(s.ammo),
      ["bomb", "rainbow", "split", "pierce", "homing"].slice(0, n)
    );
    assert.equal(adventure(perks, { signatureUnlocked: false }).energy, 0);
    assert.equal(E.rerollPrice(s), n >= 3 ? 5 : 10);
    s.energy = E.signatureCost(s);
    assert.ok(E.activate(s));
    assert.equal(s.energy, [0, 0, 0, 1, 1, 2][n]);
    s.armed = null;
    s.energy = E.signatureCost(s);
    assert.ok(E.activate(s));
    assert.equal(s.energy, 0);
    s.phase = "route";
    s.routeOffers = ["shop"];
    assert.ok(E.chooseRoute(s, "shop"));
    assert.equal(s.shop.find((v) => v.kind === "relic").cost, 22 - 2 * n);
    assert.ok(s.shop.some((v) => v.kind === "ability" && v.cost === 16 - n));
    assert.equal(s.shop.filter((v) => v.kind === "relic").length, n === 5 ? 4 : 3);
    const t = adventure(perks);
    t.shots = 2;
    t.streak = 5;
    t.last = { banks: 0, dropped: 5 };
    t.encounterShots = 2;
    let lift = 0;
    const drops = [];
    for (let i = 0; i < 2; i++)
      I.afterShot(
        t,
        5,
        false,
        (_, k) => drops.push(k),
        (_, v) => (lift += v)
      );
    assert.equal(lift, n * 6);
    assert.equal(t.shots, n ? 1 : 2);
    assert.deepEqual(drops, n >= 3 ? ["bomb", "split"] : []);
  }
});
test("all families and paths use the levels listed in the guide", () => {
  for (const f of G.families)
    for (let n = 0; n <= 6; n++) {
      const s = adventure();
      s.build = { [f.ids[0]]: n };
      assert.deepEqual(
        T.rules(s)
          .filter(([name]) => name === f.name)
          .map(([, rule]) => rule),
        T.tracks[f.name].slice(0, [2, 3, 5].filter((x) => x <= n).length)
      );
    }
  for (const hero of E.heroes)
    for (const path of [0, 1])
      for (let tier = 0; tier <= 5; tier++) {
        const s = adventure();
        s.hero = hero.id;
        s.build = {};
        Object.assign(s.progression, { path, tier });
        assert.deepEqual(
          T.rules(s).map(([, r]) => r),
          T.schools[s.hero][path].slice(0, tier)
        );
      }
});
test("Lumi and Flurry masterworks thaw ordinary shells and leave objectives intact", () => {
  for (const lumi of [true, false]) {
    const s = adventure();
    s.hero = lumi ? "lumi" : "ember";
    s.training.hero = 5;
    s.training.masterworkCompanions = lumi ? [] : ["frostling"];
    s.board = {
      a: { type: "ice", goal: "seals" },
      b: { type: "armor", guardRole: "ward" },
      c: { type: "ice" },
      d: { type: "armor" },
    };
    const hit = () =>
      I.strikes(
        s,
        { near: [], ring: [], same: [], low: Object.keys(s.board), echo: [] },
        () => {},
        3,
        lumi ? 0 : 1,
        false,
        null
      );
    s.streak = 3;
    hit();
    assert.equal(s.board.c.type, "normal");
    assert.equal(s.board.a.type, "ice");
    assert.equal(s.board.b.type, "armor");
    s.streak = 4;
    hit();
    assert.equal(s.board.d.type, "armor");
  }
});

test("Guardian Ward delays both attacks at their actual phase transitions and preserves old timings", () => {
  for (const ward of [0, 1, 2, 3, 4, 5]) {
    const start = adventure({ ward });
    start.wave = 4;
    start.phase = "draft";
    start.offers = ["shell"];
    assert.ok(E.choose(start, "shell"));
    assert.equal(start.boss.countdown, [2, 3, 4, 4, 4, 4][ward]);
    for (const legacy of [false, true]) {
      const saved = structuredClone(start);
      if (legacy) delete saved.coreDelay;
      const s = E.migrate(JSON.parse(JSON.stringify(saved)));
      assert.equal(s.coreDelay, saved.coreDelay);
      s.phase = "play";
      s.board = {
        "0:3": { r: 0, c: 3, color: "rose", type: "seal", goal: "seals" },
        "0:4": { r: 0, c: 4, color: "rose", type: "normal" },
        "0:5": { r: 0, c: 5, color: "rose", type: "seal", goal: "seals" },
      };
      s.goal = { kind: "seals", target: 2, done: 0 };
      s.current = s.next = "rose";
      s.build = { shell: 1 };
      s.mechanisms = [];
      s.offset = 0;
      s.shots = 0;
      s.streak = 0;
      s.boss.countdown = 4;
      s.boss.warningTargets = null;
      delete s.boss.objective;
      E.setupGuardianObjectives(s);
      assert.ok(E.shoot(s, 180, 90).coreExposed);
      assert.equal(s.boss.countdown, legacy ? (ward === 5 ? 3 : 1) : [1, 1, 1, 2, 3, 4][ward]);
    }
  }
});
