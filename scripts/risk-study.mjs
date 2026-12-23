// Does each optional risk and Ascension rank make a run harder? Same accounts, seeds and power
// choices in every row, with one thing changed. Simulated players, not people.
// Usage: node scripts/risk-study.mjs [runs] [player] [new|grown] [row,row]
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as G from "../public/progression.mjs";
import * as P from "../public/profile.mjs";
import { advance, chooseShot, misaim } from "./balance-expedition.mjs";

const players = { expert: ["tactical", 0], good: ["greedy", 4, 0.9], casual: ["greedy", 7] };
const runs = Number(process.argv[2]) || 40,
  player = process.argv[3] || "good",
  account = process.argv[4] || "new",
  [policy, error, follow] = players[player];
const twists = G.modifiers.map((m) => m.id);
const rows = process.argv[5]?.split(",") || [
  ...["none", "overcharge", "elite", "deal", "guardian", "all"],
  ...twists,
  ...G.trials.map((_, rank) => "rank" + rank).slice(1),
];

function profileFor() {
  const p = P.normalize({
    introDone: true,
    unlockedWorld: 4,
    upgrades: { resolve: 1, fieldkit: 1, arsenal: 1 },
  });
  if (account === "grown")
    for (const u of E.perks) p.upgrades[u.id] = Math.ceil(u.max * 0.6);
  p.records.worlds.forEach((v) => (v.wins = 2));
  return p;
}
function take(s, row) {
  const on = (id) => row === id || row === "all";
  // Every row wants the same power, so a risk isn't credited with a better choice.
  if (s.phase === "draft" && s.offers.length) {
    const want = E.overchargeOffer(s);
    if (on("overcharge") && E.chooseOvercharged(s, want)) return true;
    return E.choose(s, s.offers.includes(want) ? want : s.offers[0]);
  }
  if (s.phase === "route" && on("elite") && s.routeOffers.includes("elite"))
    return E.chooseRoute(s, "elite");
  if (s.phase === "route" && s.routeOffers.includes("shop")) return E.chooseRoute(s, "shop");
  if (s.phase === "shop" && on("deal") && E.canMerchantDare(s)) return E.merchantDare(s, "relic");
  if (s.phase === "prepare") return E.prepareFight(s, on("guardian") ? "overcharge" : "reserve");
  return false;
}
function play(row, i) {
  const world = i % 5,
    hero = ["ember", "lumi", "volt", "pip", "moss"][Math.floor(i / 5) % 5],
    p = profileFor();
  if (twists.includes(row)) p.progress.modifiers = [row];
  let q = (90001 + i * 7919) >>> 0;
  const random = () => (q = (Math.imul(q, 1664525) + 1013904223) >>> 0) / 4294967296;
  const options = P.adventureOptions(p, { hero, world });
  if (row.startsWith("rank")) options.progression.rank = Number(row.slice(4));
  const s = E.start(q, "expedition", hero, p.upgrades.focus || 0, world, options);
  for (let turn = 0; turn < 900 && !["won", "lost"].includes(s.phase); turn++) {
    if (s.phase !== "play") {
      if (!take(s, row)) advance(E, s, policy, random);
      continue;
    }
    if (s.signatureUnlocked && !s.armed && s.energy >= E.signatureCost(s)) E.activate(s);
    const shot = chooseShot(E, s, policy, random, follow) || { x: E.OX, y: 100 };
    if (shot.swap) E.swap(s);
    if (!shot.match && s.ammo.bomb && !s.armed) E.arm(s, "bomb");
    const aim = misaim(E, shot, error, random);
    assert.ok(E.shoot(s, aim.x, aim.y) || E.shoot(s, E.OX, 100));
  }
  assert.ok(["won", "lost"].includes(s.phase), "run did not finish");
  return { won: s.phase === "won", guardian: !!s.boss, bonus: s.fate?.bonusMult || 0, shots: s.totalShots };
}
for (const row of rows) {
  const v = Array.from({ length: runs }, (_, i) => play(row, i)),
    count = (key) => v.filter((r) => r[key]).length;
  const bonus = v.reduce((n, r) => n + r.bonus, 0) / runs + G.modifierMultiplier([row]);
  console.log(
    `${player} ${account} ${row.padEnd(16)} won ${count("won")}/${runs}` +
      ` guardian ${count("guardian")}/${runs}` +
      ` shots ${Math.round(v.reduce((n, r) => n + r.shots, 0) / runs)} bonus +${Math.round(bonus * 100)}%`
  );
}
