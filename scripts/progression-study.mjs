import * as E from "../public/engine.mjs";
import * as G from "../public/progression.mjs";
import * as P from "../public/profile.mjs";
import assert from "node:assert/strict";

const plans = {
  fresh: [],
  intermediate: [
    ["hero", "tansy"],
    ["perk", "arsenal"],
    ["cap", "reservechamber"],
    ["cap", "expeditioncontracts"],
  ],
  developed: [
    ...E.heroes.filter((h) => h.cost).map((h) => ["hero", h.id]),
    ...["arsenal", "arsenal", "fieldkit", "fieldkit", "resolve", "countercraft"].map((id) => [
      "perk",
      id,
    ]),
    ...P.forgeCapabilities.map((c) => ["cap", c.id]),
  ],
};

function buy(p, [kind, id]) {
  return kind === "hero"
    ? !!p.unlockedHeroes.push(id)
    : kind === "perk"
      ? P.buyPerk(p, id)
      : P.buyCapability(p, id);
}

function profile(tier) {
  const p = P.normalize();
  p.coins = 100000;
  if (tier === "maxed") {
    for (const h of E.heroes) {
      if (!p.unlockedHeroes.includes(h.id)) p.unlockedHeroes.push(h.id);
      p.heroXP[h.id] = 1000;
      p.signatureHeroes.push(h.id);
    }
    for (const l of E.launchers) {
      if (!p.unlockedLaunchers.includes(l.id)) p.unlockedLaunchers.push(l.id);
    }
    p.rescued = 10;
    for (const id of ["lumi", "rook", "nyx"]) p.campaigns[id] = { completed: true, best: 1000 };
    for (const u of E.perks) while (P.buyPerk(p, u.id));
    for (const c of P.forgeCapabilities) P.buyCapability(p, c.id);
    for (const h of E.heroes) while (P.buyInvestment(p, "hero", h.id));
    for (const l of E.launchers) while (P.buyInvestment(p, "launcher", l.id));
    for (const c of E.companions) while (P.buyInvestment(p, "companion", c.id));
    p.coins = 0;
    return p;
  }
  for (const item of plans[tier]) assert.ok(buy(p, item));
  p.coins = 0;
  return p;
}

function select(s, policy) {
  if (policy === "random") {
    const a = -1.15 + ((((s.totalShots * 37 + s.rng) >>> 0) % 230) / 230) * 2.3;
    return { x: E.OX + Math.tan(a) * 70, y: E.OY - 70, swap: false, score: 0, match: 0 };
  }
  let best = null;
  for (const swap of policy === "tactical" ? [false, true] : [false]) {
    const z = swap ? { ...s, current: s.next, next: s.current } : s,
      seen = new Set();
    for (let i = 0; i <= 32; i++) {
      const a = -1.19 + (i * 2.38) / 32,
        x = E.OX + Math.tan(a) * 70,
        y = E.OY - 70,
        t = E.trace(z, x, y);
      if (!t.slot) continue;
      const k = [...t.slot, t.banks, t.points?.[0]?.x ?? 0].join(":");
      if (seen.has(k)) continue;
      seen.add(k);
      const m = E.inspectShot(z, t),
        drop = policy === "tactical" ? E.projectedDrop(z, m, [t]) : 0,
        same = E.neighbors(...t.slot).filter(([r, c]) => z.board[E.key(r, c)]?.color === z.current)
          .length,
        wards = m.cluster.filter((b) => z.board[E.key(b.r, b.c)]?.goal === "seals").length;
      let score =
        policy === "poor"
          ? (i * 17 + s.totalShots * 19 + (s.rng % 31)) % 33
          : (m.match >= 3 ? m.match + drop * 1.1 : 0) +
            same * 0.35 +
            wards * (policy === "tactical" ? 2 : 0) +
            t.slot[0] * 0.02 -
            (swap ? 0.05 : 0) -
            (policy === "novice" ? t.banks * 0.7 : 0);
      if (m.kind === "special" && policy !== "poor") score += 2;
      if (!best || score > best.score) best = { x, y, swap, score, match: m.match };
    }
  }
  return best;
}

function run(p, seed, hero, world, policy, refined, contract = null, candidate = false) {
  const h = E.heroes.find((h) => h.id === hero),
    school = E.archetypes.find((a) => a.powers.includes(h.ability)),
    s = E.start(seed, "expedition", hero, p.upgrades.focus, world, {
      rulesVersion: 2,
      guardianFormationRules: candidate ? 1 : 0,
      guardianPlanRules: candidate ? 1 : 0,
      heroDraftRules: refined ? 1 : 0,
      progression: G.options(p, hero, world),
      training: P.trainingOptions(p),
      perks: p.upgrades,
      forgeUnlocks: p.forgeUnlocks,
      blueprintRelics: p.craftedGuardianRelics,
      contractId: contract,
      signatureUnlocked: p.signatureHeroes.includes(hero),
      heroSkills: P.talents(p, hero),
      companion: p.companion,
    });
  let turns = 0,
    unlockStage = E.archetypeRank(s, school.id) >= 3 ? 1 : null;
  while (!["won", "lost"].includes(s.phase) && turns++ < 650) {
    if (s.phase === "draft") {
      const id =
        s.offers.find((id) => school.powers.includes(id) && E.archetypeRank(s, school.id) < 3) ||
        ["fire", "storm", "familiar", "void", "shell", "frost", "gravity"].find((id) =>
          s.offers.includes(id)
        ) ||
        s.offers[0];
      if (id) assert.ok(E.choose(s, id));
      else if (s.checkpointRelics?.length)
        assert.ok(E.chooseCheckpointRelic(s, s.checkpointRelics[0]));
      else throw Error("empty draft");
      if (unlockStage === null && E.archetypeRank(s, school.id) >= 3) unlockStage = s.wave;
      continue;
    }
    if (s.phase === "play") {
      if (policy === "tactical") {
        if (s.signatureUnlocked && !s.armed && s.energy >= E.signatureCost(s)) E.activate(s);
        if (!s.armed) {
          const spell = E.availablePowers(s).find(
            (a) => s.powerSlots.includes(a.id) && s.powerCharge[a.id] >= a.charge && (a.ammo || s.boss)
          );
          if (spell) E.castPower(s, spell.id);
        }
      }
      let shot = select(s, policy);
      if (policy === "tactical" && shot && !shot.match && !s.armed && s.ammo?.bomb) {
        E.arm(s, "bomb");
        shot = select(s, policy);
      }
      if (shot?.swap) E.swap(s);
      assert.ok(E.shoot(s, shot?.x ?? E.OX, shot?.y ?? 100));
      continue;
    }
    if (s.phase === "route") {
      assert.ok(E.chooseRoute(s, s.routeOffers.includes("trail") ? "trail" : s.routeOffers[0]));
      continue;
    }
    if (s.phase === "relic") {
      assert.ok(E.chooseRelic(s, s.relicOffers[0]));
      continue;
    }
    if (s.phase === "shop") {
      E.leaveShop(s);
      continue;
    }
    if (s.phase === "prepare") {
      assert.ok(E.prepareFight(s, "reserve"));
      continue;
    }
    if (s.phase === "board-next") {
      assert.ok(E.continueBoard(s));
      continue;
    }
    if (s.phase === "mystery") {
      assert.ok(E.chooseMystery(s, E.currentMystery(s).options[0].id));
      continue;
    }
    throw Error("unexpected phase " + s.phase);
  }
  assert.ok(["won", "lost"].includes(s.phase), "uncapped run");
  const earned = E.reward(s),
    before = p.coins,
    progress = E.contractProgress(s);
  const settled = P.settle(p, s);
  assert.ok(settled);
  assert.equal(p.coins - before, settled.amount);
  assert.ok(settled.amount >= earned);
  assert.equal(P.settle(p, s), null);
  assert.equal(
    P.settle(P.normalize(JSON.parse(JSON.stringify(p))), E.migrate(JSON.parse(JSON.stringify(s)))),
    null
  );
  return {
    seed,
    hero,
    world,
    policy,
    refined,
    contract,
    candidate,
    plannedGuardian: s.plannedGuardian || null,
    phase: s.phase,
    shots: s.totalShots,
    stage: s.wave,
    earned,
    contractEarned: !!progress?.earned,
    spellUnlockStage: unlockStage,
    casts: s.powerCasts,
    signatures: s.signaturesUsed || 0,
    guardian: s.boss?.id || null,
    clears: s.clears,
    cascade: s.bestDrop || 0,
    banks: s.totalBanks || 0,
    counters: s.duelCounters || 0,
    build: s.build,
  };
}

// Anti-Random-Throw 0% Win Rate Benchmark across Fresh, Intermediate, Developed, and 100%-Maxed linear accounts.
const randomThrowGate = [];
for (const tier of ["fresh", "intermediate", "developed", "maxed"]) {
  let wins = 0;
  for (let i = 0; i < 10; i++) {
    const p = profile(tier);
    const hero = E.heroes[i % 3].id;
    const r = run(p, (51001 + i * 7919) >>> 0, hero, i % 5, "random", true, null, true);
    if (r.phase === "won") wins++;
  }
  assert.equal(wins, 0, `Random-throw policy must win 0 runs on ${tier} profile`);
  randomThrowGate.push({ tier, trials: 10, wins });
}

const rows = [];
for (const tier of Object.keys(plans))
  for (const [i, h] of E.heroes.entries()) {
    const seed = (67001 + i * 7919) >>> 0;
    for (const refined of [false, true]) {
      const p = profile(tier);
      if (!p.unlockedHeroes.includes(h.id)) p.unlockedHeroes.push(h.id);
      const r = run(
        p,
        seed,
        h.id,
        i % 5,
        "tactical",
        refined,
        tier === "fresh" ? null : E.contractChoices[i % 3].id
      );
      rows.push({ tier, ...r });
    }
  }
const candidateRows = [];
for (const tier of Object.keys(plans))
  for (const [i, h] of E.heroes.entries()) {
    const p = profile(tier);
    if (!p.unlockedHeroes.includes(h.id)) p.unlockedHeroes.push(h.id);
    const r = run(
      p,
      (67001 + i * 7919) >>> 0,
      h.id,
      i % 5,
      "tactical",
      true,
      tier === "fresh" ? null : E.contractChoices[i % 3].id,
      true
    );
    if (r.guardian) assert.equal(r.guardian, r.plannedGuardian);
    candidateRows.push({ tier, ...r });
  }
console.log(JSON.stringify({ randomThrowGate, rows, candidateRows }, null, 2));
