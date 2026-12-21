import * as E from "../public/engine.mjs";
import * as G from "../public/progression.mjs";
import * as P from "../public/profile.mjs";
import { chooseShot, chooseUpgrade } from "./balance-expedition.mjs";
import { prepareSave } from "../public/vault.mjs";
import assert from "node:assert/strict";

for (let i = 0; i < Number(process.argv[2] || 20); i++) {
  const profile = P.normalize(),
    hero = E.heroes[i % 8].id,
    world = i % 5;
  for (const rules of [0, 1]) {
    let s = E.start(321 + i, "expedition", hero, 0, world, {
      rulesVersion: 2,
      shotRules: 1,
      adventureRules: rules,
      progression: G.options(profile, hero, world),
    });
    let turns = 0,
      attacks = 0,
      bossShots = 0,
      bombs = 0;
    while (!["won", "lost"].includes(s.phase) && turns++ < 450) {
      if (s.phase === "draft") {
        assert.ok(
          E.choose(
            s,
            chooseUpgrade(s, "tactical", () => 0)
          )
        );
        continue;
      }
      if (s.phase === "route") {
        const choice = s.routeOffers.includes("trail")
          ? "trail"
          : s.routeOffers.includes("shop")
            ? "shop"
            : s.routeOffers[0];
        assert.ok(E.chooseRoute(s, choice));
        continue;
      }
      if (s.phase === "shop") {
        assert.ok(E.leaveShop(s));
        continue;
      }
      if (s.phase === "relic") {
        assert.ok(E.chooseRelic(s, s.relicOffers[0]));
        continue;
      }
      if (s.phase === "mystery") {
        assert.ok(E.chooseMystery(s, E.currentMystery(s).options[0].id));
        continue;
      }
      if (s.phase === "prepare") {
        assert.ok(E.prepareFight(s, "reserve"));
        continue;
      }
      assert.equal(s.phase, "play");
      if (s.encounterShots === 0) s = prepareSave({ profile, run: s }).run;
      const p = chooseShot(E, s, "tactical", () => 0);
      if (p?.swap) E.swap(s);
      if (!p?.match && s.ammo?.bomb) E.arm(s, "bomb");
      if (s.boss) bossShots++;
      const result = E.shoot(s, p?.x ?? 180, p?.y ?? 100);
      if (result.attack) attacks++;
      if (result.erupted) bombs++;
      for (const [k, b] of Object.entries(s.board)) assert.equal(k, E.key(b.r, b.c));
    }
    assert.ok(turns < 450);
    console.log(
      JSON.stringify({
        world,
        hero,
        rules,
        boss: s.boss?.id || "-",
        result: s.phase,
        attacks,
        bossShots,
        bombs,
        shots: s.totalShots,
      })
    );
  }
}
