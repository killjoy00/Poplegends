import { prices, gifts, gifts2, gifts3 } from "./investments.mjs";
import { masteryText } from "./mastery.mjs";
import { normalizeProgress, awardProgress, modifiers } from "./progression.mjs";
import { readRecords, recordRun } from "./records.mjs";
import {
  guardians,
  perks,
  heroes,
  launchers,
  abilities,
  relics,
  reward,
  heroSkills,
  signatures,
  companions,
  expeditionSummary,
  contractChoices,
  contractProgress,
} from "./engine.mjs";
import { heroFeats } from "./duels.mjs";
export const blank = () => ({
  investments: {},
  coins: 0,
  best: 0,
  bestScore: 0,
  mastery: 0,
  sound: true,
  music: true,
  haptics: true,
  reduced: false,
  unlockedWorld: 0,
  unlockedHeroes: ["ember", "lumi", "volt"],
  unlockedLaunchers: ["sprig"],
  launcher: "sprig",
  hero: "ember",
  world: 0,
  wins: 0,
  bosses: 0,
  runs: 0,
  totalClears: 0,
  heroXP: {},
  upgrades: {},
  forgeUnlocks: [],
  sealedPowers: [],
  expeditionContract: null,
  discoveredGuardianBlueprints: [],
  craftedGuardianRelics: [],
  daily: {},
  discovered: [],
  foundRelics: [],
  introDone: false,
  welcomeSeen: false,
  heroStats: {},
  heroQuestClaims: [],
  signatureHeroes: [],
  costumes: {},
  equippedCostumes: {},
  royalCloaks: false,
  campaigns: {},
  aimOffset: true,
  tapAim: false,
  colorSymbols: false,
  aimSensitivity: 70,
  animationSpeed: 100,
  quality: "high",
  companion: "moth",
  rescued: 0,
  history: [],
});
const finite = (x, d = 0) => (Number.isFinite(x) ? Math.max(0, Math.floor(x)) : d);
export function normalize(old = {}) {
  const p = { ...blank(), ...old };
  p.records = readRecords(p);
  for (const k of [
    "coins",
    "best",
    "bestScore",
    "wins",
    "bosses",
    "runs",
    "totalClears",
    "unlockedWorld",
    "rescued",
  ])
    p[k] = finite(p[k]);
  p.unlockedWorld = Math.min(4, p.unlockedWorld);
  p.forgeUnlocks = Array.isArray(p.forgeUnlocks)
    ? [...new Set(p.forgeUnlocks.filter((x) => typeof x === "string"))]
    : [];
  p.expeditionContract = contractChoices.some((c) => c.id === p.expeditionContract)
    ? p.expeditionContract
    : null;
  p.craftedGuardianRelics = relics
    .filter(
      (a) =>
        a.guardian &&
        Array.isArray(p.craftedGuardianRelics) &&
        p.craftedGuardianRelics.includes(a.id)
    )
    .map((a) => a.id);
  p.discoveredGuardianBlueprints = relics
    .filter(
      (a) =>
        a.guardian &&
        ((Array.isArray(p.discoveredGuardianBlueprints) &&
          p.discoveredGuardianBlueprints.includes(a.guardian)) ||
          p.craftedGuardianRelics.includes(a.id))
    )
    .map((a) => a.guardian);
  for (const k of [
    "upgrades",
    "heroXP",
    "daily",
    "heroStats",
    "costumes",
    "equippedCostumes",
    "campaigns",
  ])
    if (!p[k] || typeof p[k] !== "object" || Array.isArray(p[k])) p[k] = {};
  for (const k of [
    "unlockedHeroes",
    "unlockedLaunchers",
    "discovered",
    "foundRelics",
    "heroQuestClaims",
    "signatureHeroes",
  ])
    if (!Array.isArray(p[k])) p[k] = blank()[k];
  for (const id of ["ember", "lumi", "volt"])
    if (!p.unlockedHeroes.includes(id)) p.unlockedHeroes.push(id);
  if (!p.unlockedLaunchers.includes("sprig")) p.unlockedLaunchers.push("sprig");
  if (!p.unlockedHeroes.includes(p.hero)) p.hero = "ember";
  if (!Array.isArray(p.history)) p.history = [];
  p.history = p.history
    .filter((r) => r && typeof r === "object" && typeof r.mode === "string")
    .slice(0, 30);
  if (p.companion !== null && !companionUnlocked(p, p.companion)) p.companion = "moth";
  if (!p.unlockedLaunchers.includes(p.launcher)) p.launcher = "sprig";
  p.world = Math.min(p.unlockedWorld, finite(p.world));
  p.aimSensitivity = Math.max(
    35,
    Math.min(150, Number.isFinite(p.aimSensitivity) ? p.aimSensitivity : 70)
  );
  p.animationSpeed = Math.max(
    65,
    Math.min(140, Number.isFinite(p.animationSpeed) ? p.animationSpeed : 100)
  );
  p.quality = p.quality === "battery" ? "battery" : "high";
  p.aimOffset = p.aimOffset !== false;
  p.tapAim = p.tapAim === true;
  p.colorSymbols = p.colorSymbols === true;
  for (const u of perks) p.upgrades[u.id] = Math.min(u.max, finite(p.upgrades[u.id]));
  p.upgrades.focus = Math.max(p.upgrades.focus, Math.min(3, finite(p.mastery)));
  p.mastery = p.upgrades.focus;
  for (const h of heroes) {
    p.heroXP[h.id] = finite(p.heroXP[h.id]);
    const stats = p.heroStats[h.id] || {};
    p.heroStats[h.id] = {
      runs: finite(stats.runs),
      clears: finite(stats.clears),
      bosses: finite(stats.bosses),
      banks: finite(stats.banks),
      specials: finite(stats.specials),
      cascade: finite(stats.cascade),
      wins: finite(stats.wins),
      feats: finite(stats.feats),
      counters: finite(stats.counters),
    };
    p.costumes[h.id] = Array.isArray(p.costumes[h.id])
      ? p.costumes[h.id].filter((x) => costumeCatalog.some((v) => v.id === x))
      : ["classic"];
    if (!p.costumes[h.id].includes("classic")) p.costumes[h.id].unshift("classic");
    if (!p.costumes[h.id].includes(p.equippedCostumes[h.id])) p.equippedCostumes[h.id] = "classic";
  }
  p.investments = Object.fromEntries(
    [...heroes, ...launchers, ...companions].map(({ id }) => [
      id,
      Math.min(5, finite(old.investments?.[id])),
    ])
  );
  p.sealedPowers = Array.isArray(old.sealedPowers)
    ? [
        ...new Set(
          old.sealedPowers.filter((id) =>
            abilities.some((a) => a.id === id && !a.requires && !a.legendary)
          )
        ),
      ].slice(0, MAX_SEALS)
    : [];
  normalizeProgress(p, heroes, guardians);
  return p;
}
export const MAX_SEALS = 5;
export function toggleSeal(p, id) {
  if (
    !p.forgeUnlocks?.includes("draftseals") ||
    !abilities.some((a) => a.id === id && !a.requires && !a.legendary)
  )
    return false;
  p.sealedPowers ??= [];
  const i = p.sealedPowers.indexOf(id);
  if (i >= 0) {
    p.sealedPowers.splice(i, 1);
    return true;
  }
  if (p.sealedPowers.length >= MAX_SEALS) return false;
  p.sealedPowers.push(id);
  return true;
}
export function toggleModifier(p, id) {
  if (!modifiers.some((m) => m.id === id)) return false;
  if (!p.progress) normalizeProgress(p, heroes, guardians);
  p.progress.modifiers ??= [];
  const i = p.progress.modifiers.indexOf(id);
  if (i >= 0) p.progress.modifiers.splice(i, 1);
  else p.progress.modifiers.push(id);
  return true;
}
export function investment(p, kind, id) {
  const hero = kind === "hero",
    launcher = kind === "launcher",
    companion = kind === "companion";
  const catalog = hero ? heroes : launcher ? launchers : companion ? companions : [];
  if (!catalog.some((v) => v.id === id)) return null;
  const max = prices[kind].length;
  const level = p.investments[id] || 0,
    cost = prices[kind][level],
    required = hero ? 2 + level * 2 : 0;
  const owned = hero
    ? p.unlockedHeroes.includes(id)
    : launcher
      ? p.unlockedLaunchers.includes(id)
      : companionUnlocked(p, id);
  return {
    level,
    max,
    cost,
    required,
    available: owned && level < max && (!hero || heroLevel(p, id) >= required) && p.coins >= cost,
  };
}
export function buyInvestment(p, kind, id) {
  const item = investment(p, kind, id);
  if (!item?.available) return false;
  p.coins -= item.cost;
  p.investments[id] = item.level + 1;
  return true;
}
export function trainingOptions(p) {
  const uniqueHeroes = [...new Set(p.unlockedHeroes)];
  return {
    levels: p.investments,
    team: uniqueHeroes.filter((id) => heroLevel(p, id) >= 4),
    team2: uniqueHeroes.filter((id) => heroLevel(p, id) >= 6),
    team3: uniqueHeroes.filter((id) => heroLevel(p, id) >= 10),
    masterworkLaunchers: launchers
      .filter((l) => p.unlockedLaunchers.includes(l.id) && (p.investments[l.id] || 0) >= 5)
      .map((l) => l.id),
    masterworkCompanions: companions
      .filter((c) => companionUnlocked(p, c.id) && (p.investments[c.id] || 0) >= 5)
      .map((c) => c.id),
    auraAmplifier: !!p.forgeUnlocks?.includes("auraamplifier"),
  };
}
export function unlock(p, kind, id) {
  const launcher = launchers.find((a) => a.id === id);
  if (
    kind !== "launcher" ||
    !launcher ||
    p.unlockedLaunchers.includes(id) ||
    p.coins < launcher.cost
  )
    return false;
  p.coins -= launcher.cost;
  p.unlockedLaunchers.push(id);
  return true;
}
export function nextRecruit(p) {
  const locked = heroes.filter((h) => !p.unlockedHeroes.includes(h.id));
  return locked.find((h) => h.id === p.recruit) || locked[0];
}
export function selectRecruit(p, id) {
  if (!heroes.some((h) => h.id === id) || p.unlockedHeroes.includes(id)) return false;
  p.recruit = id;
  return true;
}
export const forgeCapabilities = Object.freeze([
  Object.freeze({
    id: "alchemistbench",
    name: "Alchemist’s Bench",
    cost: 75,
    desc: "Exchange two special bubbles of one type for one of another.",
    detail:
      "Once per new normal expedition, open Ammo, then Alchemist’s Bench. Select two identical stored special bubbles and explicitly exchange them for a different type. The exchange is unavailable while a shot is armed or if the destination inventory is full.",
  }),
  Object.freeze({
    id: "relicreforging",
    name: "Relic Reforging",
    cost: 90,
    desc: "At checkpoint three, trade an ordinary relic for a new one without losing your upgrade pick.",
    detail:
      "If you hold an ordinary relic at checkpoint three, a single unowned ordinary replacement is offered. Inspect the before and after effects before confirming the trade. Rerolls do not change the replacement. Crafted guardian relics cannot be sacrificed.",
  }),
  Object.freeze({
    id: "spellwright",
    name: "Spellwright",
    cost: 100,
    desc: "Your first unlocked active spell begins fully charged.",
    detail:
      "The first active spell your build unlocks in a new normal expedition starts fully charged, even if you unlock it at launch. All later spells use normal charging. The spell still must be equipped, and there is no extra charge on resume.",
  }),
  Object.freeze({
    id: "expeditioncontracts",
    name: "Expedition Contracts",
    cost: 80,
    desc: "Equip an optional expedition challenge for bonus moonstones.",
    detail:
      "Choose a contract here for future normal expeditions. Its objective is tracked during the run, but the bonus is paid only when you defeat the guardian and meet the target. There is no penalty for failing or playing without a contract.",
  }),
  Object.freeze({
    id: "relicaltar",
    name: "Relic Altar",
    cost: 95,
    desc: "Choose a relic instead of an upgrade at the first checkpoint.",
    detail:
      "At the first checkpoint of each new normal expedition, one ordinary relic is offered alongside the powers. Inspect it and choose it instead of a power if it suits your build. Rerolls keep the same relic. Guardian blueprints are still offered separately at checkpoint two.",
  }),
  Object.freeze({
    id: "reservechamber",
    name: "Reserve Chamber",
    cost: 80,
    desc: "Bring one Piercing and one Rainbow bubble into the guardian fight.",
    detail:
      "Automatically adds one Piercing and one Rainbow bubble when you enter the final guardian of a new normal expedition. They stay in your ammunition inventory until used. Each ammo type remains capped at nine; no repeat delivery at the core phase.",
  }),
  Object.freeze({
    id: "secondwind",
    name: "Second Wind",
    cost: 90,
    desc: "Survive one fatal ceiling descent per normal expedition, if the board can still be safely lifted.",
    detail:
      "Automatically equipped for new normal expeditions. Activates once on a fatal ceiling descent. Does not rescue a blocked or physically overfilled board, or an exhausted final-clear miss budget.",
  }),
  Object.freeze({
    id: "banishment",
    name: "Banishment",
    cost: 85,
    desc: "Remove one unwanted upgrade from this expedition’s future drafts and replace the current offer.",
    detail:
      "Once per normal expedition. Select an upgrade at a checkpoint, then choose Banish. A legal replacement is offered; the banished power will not return in later drafts or rerolls. The action is unavailable if no replacement exists.",
  }),
  Object.freeze({
    id: "blueprintkeeper",
    name: "Blueprint Keeper",
    cost: 85,
    desc: "Keep one unchosen upgrade for the next checkpoint.",
    detail:
      "Once per normal expedition. Select a power and keep it for the next upgrade draft, then choose a different power now. The kept offer survives rerolls unless its rank or eligibility changes. Not available at the final upgrade checkpoint.",
  }),
  Object.freeze({
    id: "draftseals",
    name: "Draft Seals",
    cost: 110,
    desc: "Seal up to five powers out of future expedition drafts so new unlocks never dilute your favorite builds.",
    detail:
      "Manage sealed powers in Astrolabe Hall anytime between expeditions. Sealed powers never appear in ordinary checkpoint drafts, letting you focus runs around the synergies you enjoy most.",
  }),
  Object.freeze({
    id: "shopexpansion",
    name: "Shop Expansion",
    cost: 95,
    desc: "Merchants stock an extra relic and power offer, and Color Thinning costs 4 less gold.",
    detail:
      "Expands every Wandering Merchant stall with extra build choices and discounts Color Thinning so you can tailor your board palette earlier in each expedition.",
  }),
  Object.freeze({
    id: "synergylens",
    name: "Synergy Lens",
    cost: 90,
    desc: "Weights checkpoint drafts toward 1+1 pair synergies and guarantees a synergy completer when available.",
    detail:
      "Whenever you hold half of a 1+1 pair synergy, Astrolabe Hall biases checkpoint drafts to surface a matching partner sooner.",
  }),
  Object.freeze({
    id: "auraamplifier",
    name: "Squad Aura Amplifier",
    cost: 120,
    desc: "Boosts every active Squad Aura: +50% Aura gold payouts and +1 extra target on Aura strikes.",
    detail:
      "Amplifies all unlocked Squad Aura I, II, and III roster effects across every hero without adding passive auto-wins.",
  }),
]);
export function buyCapability(p, id) {
  const item = forgeCapabilities.find((v) => v.id === id);
  if (!item || !Array.isArray(p.forgeUnlocks) || p.forgeUnlocks.includes(id) || p.coins < item.cost)
    return false;
  p.coins -= item.cost;
  p.forgeUnlocks.push(id);
  return true;
}
export function setExpeditionContract(p, id) {
  if (
    !p.forgeUnlocks?.includes("expeditioncontracts") ||
    (id !== null && !contractChoices.some((c) => c.id === id))
  )
    return false;
  p.expeditionContract = id;
  return true;
}
// Keep the opening purchases affordable while offering a deep 50-rank linear Forge runway.
export function perkPrice(u, owned) {
  const factor = [1, 2, 4, 7, 10][owned];
  return u.cost * (factor ?? owned + 1);
}
export function buyPerk(p, id) {
  const u = perks.find((a) => a.id === id);
  if (!u) return false;
  const n = p.upgrades[id] || 0,
    cost = perkPrice(u, n);
  if (n >= u.max || p.coins < cost) return false;
  p.coins -= cost;
  p.upgrades[id] = n + 1;
  if (id === "focus") p.mastery = n + 1;
  return true;
}
export function craftGuardianRelic(p, id) {
  const a = relics.find((v) => v.id === id && v.guardian);
  if (
    !a ||
    !p.discoveredGuardianBlueprints?.includes(a.guardian) ||
    p.craftedGuardianRelics?.includes(id) ||
    p.coins < a.recipeCost
  )
    return false;
  p.coins -= a.recipeCost;
  (p.craftedGuardianRelics ??= []).push(id);
  return true;
}
export function recordDiscoveries(p, s) {
  if (
    s.mode === "expedition" &&
    !s.campaign &&
    s.duelRules === 4 &&
    s.phase === "won" &&
    s.last?.bossDefeated &&
    s.bossWins > 0 &&
    relics.some((a) => a.guardian && a.guardian === s.boss?.id)
  ) {
    const list = (p.discoveredGuardianBlueprints ??= []);
    if (!list.includes(s.boss.id)) {
      list.push(s.boss.id);
      s.blueprintDiscovered = s.boss.id;
    }
  }
  for (const a of abilities)
    if (a.requires && s.build[a.id] && !p.discovered.includes(a.id)) p.discovered.push(a.id);
  for (const id of s.relics || [])
    if (relics.some((a) => a.id === id) && !p.foundRelics.includes(id)) p.foundRelics.push(id);
}
export function settle(p, s) {
  if (!s || !["won", "lost"].includes(s.phase) || s.settled || s.paid) return null;
  recordDiscoveries(p, s);
  if (s.progression) {
    if (!p.progress) normalizeProgress(p, heroes, guardians);
    awardProgress(p, s);
  }
  const oldLevel = heroLevel(p, s.hero);
  let amount = 0;
  if (s.mode === "intro") {
    if (s.phase === "won" && !p.introDone) {
      p.introDone = true;
      if (s.styleRules === 1 && ["fire", "bank", "wild"].includes(s.introPower))
        p.bloomPower = s.introPower;
      amount = s.introRules === 3 ? 28 : 20;
    }
  } else if (s.mode === "daily" || s.mode === "daily-modifier") {
    const records = p.daily,
      previous = records[s.day] || { score: 0, attempts: 0, won: false };
    records[s.day] = {
      score: Math.max(previous.score, s.score),
      attempts: previous.attempts + 1,
      won: previous.won || s.phase === "won",
    };
    for (const k of Object.keys(records)
      .sort()
      .slice(0, Math.max(0, Object.keys(records).length - 120)))
      delete records[k];
  } else {
    amount = reward(s);
    p.runs++;
    p.totalClears += s.clears;
    p.rescued = (p.rescued || 0) + (s.rescued || 0);
    p.bosses += s.bossWins;
    const xp = s.encounterRules
      ? s.phase === "won"
        ? 100 + 5 * s.progression.rank
        : Math.max(5, (s.stageResults?.length || 0) * 15)
      : Math.max(5, Math.floor(s.score / 100)) + s.bossWins * 10;
    p.heroXP[s.hero] = (p.heroXP[s.hero] || 0) + xp; // Clearing a standard world with a new hero opens both paths immediately,
    // even for low-score builds that win by detaching rather than farming points.
    if (
      s.styleRules === 1 &&
      s.mode === "expedition" &&
      !s.campaign &&
      s.phase === "won" &&
      s.last?.bossDefeated
    ) {
      p.heroXP[s.hero] = Math.max(100, p.heroXP[s.hero]);
      if (s.encounterRules) {
        const q = p.progress;
        if (q.paths[s.hero] == null) q.paths[s.hero] = 0;
        // A first Ascension victory against a guardian earns its blueprint
        // outright. If already crafted, credit the same price once instead.
        for (const { id } of s.progression.defeats) {
          if (!s.progression.rank || !q.marks[id]?.crest || q.marks[id].paid) continue;
          const relic = relics.find((r) => r.guardian === id);
          if (!relic) continue;
          q.marks[id].paid = true;
          if (p.craftedGuardianRelics.includes(relic.id)) amount += relic.recipeCost;
          else {
            p.craftedGuardianRelics.push(relic.id);
            (s.crafted ??= []).push(relic.name);
          }
        }
      }
      if (!p.signatureHeroes.includes(s.hero)) {
        p.signatureHeroes.push(s.hero);
        s.newSignature = signatures.find((a) => a.id === s.hero)?.name;
      }
      // Count distinct cleared worlds. Old saves that missed a recruitment
      // catch up one hero per victory without losing earlier purchases.
      const recruit = nextRecruit(p);
      const worlds =
        p.records.worlds.filter((w) => w.wins).length + Number(!p.records.worlds[s.world].wins);
      if (recruit && p.unlockedHeroes.length < 3 + worlds) {
        delete p.recruit;
        p.unlockedHeroes.push(recruit.id);
        s.recruited = recruit.name;
      }
    }
    const hs = p.heroStats[s.hero];
    if (hs) {
      hs.runs++;
      hs.clears += s.clears;
      hs.bosses += s.bossWins;
      hs.banks += s.totalBanks || 0;
      hs.specials += s.specialShots || 0;
      hs.cascade = Math.max(hs.cascade, s.maxCascade || 0);
      if (s.phase === "won") hs.wins++;
      if (s.heroFeatRules === 1) hs.feats = finite(hs.feats) + finite(s.heroFeats);
      if ([1, 2, 3, 4].includes(s.duelRules))
        hs.counters = finite(hs.counters) + finite(s.duelCounters);
    }
    if (s.mode === "popocalypse") {
      p.best = Math.max(p.best, s.wave - 1);
      p.bestScore = Math.max(p.bestScore, s.score);
    }
    if (s.mode === "expedition" && s.phase === "won") {
      p.wins++;
      if (s.campaign) {
        p.campaigns[s.campaign] = {
          completed: true,
          best: Math.max(p.campaigns[s.campaign]?.best || 0, s.score),
        };
        if (!p.costumes[s.hero].includes("verdant")) p.costumes[s.hero].push("verdant");
      } else p.unlockedWorld = Math.max(p.unlockedWorld, Math.min(4, s.world + 1));
    }
  }
  p.history ??= [];
  p.history.unshift({
    ...recordRun(p, s),
    ...(s.progression
      ? {
          ...(s.progression.mastery
            ? {
                masteryReport: {
                  text: masteryText(s) || "No path selected",
                  counts: { ...s.progression.mastery.counts },
                },
              }
            : {}),
          ascension: s.progression.rank,
          heroPath: s.progression.path,
          ledger: s.progression.ledger.map((x) => ({ ...x })),
        }
      : {}),
    mode: s.campaign ? "hero-story" : s.mode,
    hero: s.hero,
    world: s.world,
    campaign: s.campaign || null,
    companion: s.companion || null,
    won: s.phase === "won",
    score: s.score,
    wave: s.wave,
    clears: s.clears,
    bosses: s.bossWins,
    build: { ...s.build },
    relics: [...(s.relics || [])],
    cataclysm: s.cataclysm
      ? { ...s.cataclysm, mutations: [...s.cataclysm.mutations], offers: [] }
      : null,
    powerCasts: s.powerCasts || 0,
    heroFeats: s.heroFeatRules === 1 ? finite(s.heroFeats) : 0,
    duelCounters: [1, 2, 3, 4].includes(s.duelRules) ? finite(s.duelCounters) : 0,
    rescued: s.rescued || 0,
    routeHistory: (s.routeHistory || []).map((r) => ({ ...r })),
    day: s.day || null,
    ...(s.contractId ? { contract: contractProgress(s) } : {}),
    expedition: s.mode === "expedition" && !s.campaign ? expeditionSummary(s) : null,
  });
  p.history = p.history.slice(0, 30);
  p.coins += amount;
  s.paid = amount;
  s.settled = true;
  const awards = [];
  if (oldLevel < 4 && heroLevel(p, s.hero) >= 4 && gifts[s.hero])
    awards.push("Team bonus · " + gifts[s.hero]);
  if (oldLevel < 6 && heroLevel(p, s.hero) >= 6 && gifts2[s.hero])
    awards.push("Squad Aura II · " + gifts2[s.hero]);
  if (oldLevel < 8 && heroLevel(p, s.hero) >= 8)
    awards.push("Mastery 8 · Path Signature Mastery unlocked");
  if (oldLevel < 10 && heroLevel(p, s.hero) >= 10 && gifts3[s.hero])
    awards.push("Squad Aura III · " + gifts3[s.hero]);
  if (s.progression?.acceleratedAwakening)
    awards.push("Overcharge Guardian · Guardian Awakening accelerated");
  if (s.rulesVersion >= 2 || s.fightRules || s.campaign || s.mode === "popocalypse") {
    // claimQuest owns the grant. Include its value in the receipt once.
    for (const q of heroQuests(p, s.hero))
      if (claimQuest(p, s.hero, q.id)) {
        amount += q.reward;
        s.paid += q.reward;
        if (q.signature && !s.newSignature)
          s.newSignature = signatures.find((v) => v.id === s.hero)?.name;
        if (q.costume)
          awards.push(costumeCatalog.find((v) => v.id === q.costume).name + " costume unlocked");
        if (q.title) awards.push(heroTitle(p, s.hero));
      }
  }
  for (const name of s.crafted || []) awards.push(name + " crafted");
  if (s.recruited) awards.push(s.recruited + " joined");
  if (s.newSignature) awards.push(s.newSignature + " unlocked");
  s.awards = awards;
  return { amount, awards };
}

export const costumeCatalog = [
  { id: "classic", name: "Original", desc: "The classic adventurer", cost: 0, tint: "#d7b773" },
  {
    id: "starlight",
    name: "Starlight",
    desc: "Midnight violet cape and silver trim",
    cost: 35,
    tint: "#b3a3fc",
  },
  {
    id: "sunburst",
    name: "Sunburst",
    desc: "Coral cape and sun-gold trim",
    cost: 55,
    tint: "#ffac74",
  },
  {
    id: "verdant",
    name: "Verdant",
    desc: "Emerald cloak and woodland trim",
    cost: 0,
    tint: "#91d7ab",
    quest: true,
  },
  {
    id: "royal",
    name: "Royal",
    desc: "Gold embroidered ceremonial cloak",
    cost: 0,
    tint: "#eac36c",
    premium: true,
  },
  {
    id: "festival",
    name: "Festival",
    desc: "Rose and lavender festival cloak",
    cost: 0,
    tint: "#e99bd4",
    quest: true,
  },
];
const questTargets = {
  ember: ["clears", 180, "Clear 180 bubbles"],
  lumi: ["bosses", 3, "Defeat 3 guardians"],
  volt: ["cascade", 15, "Create a 15-bubble cascade"],
  pip: ["banks", 25, "Bank 25 shots"],
  moss: ["wins", 2, "Win 2 expeditions"],
  nyx: ["specials", 12, "Fire 12 special shots"],
  tansy: ["specials", 12, "Fire 12 special shots"],
  rook: ["banks", 25, "Bank 25 shots"],
};
export function heroLevel(p, id) {
  return 1 + Math.floor((p.heroXP[id] || 0) / 100);
}
export function heroQuests(p, id) {
  const [stat, target, desc] = questTargets[id] || questTargets.ember,
    hs = p.heroStats[id] || {};
  return [
    {
      id: id + ":initiate",
      name: "Apprentice of the Art",
      desc: "Reach mastery level 2",
      value: heroLevel(p, id),
      target: 2,
      reward: 20,
      signature: true,
    },
    {
      id: id + ":legend",
      name: "A Legend in the Making",
      desc,
      value: hs[stat] || 0,
      target,
      reward: 35,
    },
    {
      id: id + ":specialist",
      name: heroFeats[id]?.name || "Specialist",
      desc: "Perform your mastery feat 10 times",
      value: finite(hs.feats),
      target: 10,
      reward: 25,
      costume: "festival",
    },
    {
      id: id + ":virtuoso",
      name: heroFeats[id]?.title || "Virtuoso",
      desc: "Perform your mastery feat 50 times",
      value: finite(hs.feats),
      target: 50,
      reward: 50,
      title: true,
    },
  ].map((q) => ({ ...q, claimed: p.heroQuestClaims.includes(q.id) }));
}
export function heroTitle(p, id) {
  return p.heroQuestClaims.includes(id + ":virtuoso") ? heroFeats[id]?.title || "" : "";
}
export function claimQuest(p, id, qid) {
  if (!p.unlockedHeroes.includes(id)) return false;
  const q = heroQuests(p, id).find((v) => v.id === qid);
  if (!q || q.claimed || q.value < q.target) return false;
  p.heroQuestClaims.push(q.id);
  p.coins += q.reward;
  if (q.signature && !p.signatureHeroes.includes(id)) p.signatureHeroes.push(id);
  if (q.costume && !p.costumes[id].includes(q.costume)) p.costumes[id].push(q.costume);
  return true;
}
// Mastery alone determines these effects. Training purchases are separate.
export function talents(p, id) {
  const level = heroLevel(p, id);
  return Object.fromEntries(
    heroSkills.map((k) => [
      k.id,
      Math.max(0, Math.min(k.max, 1 + Math.floor((level - k.level) / 2))),
    ])
  );
}
export function equipCostume(p, id, k) {
  const a = costumeCatalog.find((v) => v.id === k);
  if (!a || !p.unlockedHeroes.includes(id) || (a.premium && !p.royalCloaks)) return false;
  const owned = p.costumes[id];
  if (!owned.includes(k)) {
    if (a.premium) {
      if (!p.royalCloaks) return false;
    } else {
      if (a.quest || p.coins < a.cost) return false;
      p.coins -= a.cost;
    }
    owned.push(k);
  }
  p.equippedCostumes[id] = k;
  return true;
}

export function companionUnlocked(p, id) {
  if (id === "moth") return true;
  if (id === "frostling") return !!p.campaigns?.lumi?.completed;
  if (id === "clockling") return !!p.campaigns?.rook?.completed;
  if (id === "orbitling") return !!p.campaigns?.nyx?.completed;
  if (id === "wisp") return (p.rescued || 0) >= 6;
  return false;
}
export function equipCompanion(p, id) {
  if (id !== null && (!companions.some((c) => c.id === id) || !companionUnlocked(p, id)))
    return false;
  p.companion = id;
  return true;
}

// Hero stories count toward lifetime wins, but never skip the early routes.
export function nextExpedition(p) {
  return 1 + p.records.worlds.reduce((n, w) => n + w.wins, 0);
}
