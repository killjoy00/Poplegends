// Hero levels unlock the next two techniques in the selected path. Switching is free.
export const paths = {
  ember: [
    ["Blast artist", "Match 5+", "bomb"],
    ["Kindler", "Three straight", "pierce"],
  ],
  lumi: [
    ["Winter ward", "Three straight", "relief"],
    ["Ice cutter", "Crack a shell", "pierce"],
  ],
  volt: [
    ["Conductor", "Match 5+", "split"],
    ["Switchback", "Bank a match", "pierce"],
  ],
  pip: [
    ["Ricochet", "Bank a match", "split"],
    ["Sharpshooter", "Match exactly 3", "gold"],
  ],
  moss: [
    ["Keeper", "Three straight", "homing"],
    ["Canopy", "Drop 4+", "bomb"],
  ],
  nyx: [
    ["Undertow", "Drop 4+", "pierce"],
    ["Eclipse", "Match 5+", "homing"],
  ],
  tansy: [
    ["Prism", "Match exactly 3", "rainbow"],
    ["Catalyst", "Three straight", "split"],
  ],
  rook: [
    ["Echo", "Bank a match", "homing"],
    ["Machinist", "Match exactly 3", "pierce"],
  ],
};
export const levels = [2, 4, 6, 8, 10];
export const payoff = (id) =>
  id === "gold" ? "4 gold" : id === "relief" ? "one miss restored" : "one " + id + " bubble";
export const trials = [
  "Standard expedition",
  "Armor on two exposed bubbles per board",
  "Incoming pairs arrive one shot sooner",
  "Faster attacks. Counter as the core opens.",
  "Chained anchors on the top row of each board",
  "Armored elite crossings replace the easy trail",
  "One chained bubble in each incoming pair",
  "Guardian shields reinforce two extra bubbles with armor",
  "One fewer miss. Guardian boards descend each shot.",
  "Defeat both guardians. Match wards to slow descent.",
  "Armored supports. Descent carries over. Counter to lift.",
];
export function tier(level) {
  return levels.filter((n) => level >= n).length;
}
export function pathFor(s) {
  return paths[s.hero]?.[s.progression?.path];
}
export function pathReward(s, r, ammo) {
  const p = s.progression,
    path = pathFor(s);
  if (!path || !p.tier) return;
  const [, goal, prize] = path;
  const met = {
    "Match 5+": r.matched >= 5,
    "Three straight": r.matched && s.streak % 3 === 0,
    "Crack a shell": r.cracked > 0,
    "Bank a match": r.banks && r.matched,
    "Match exactly 3": r.matched === 3,
    "Drop 4+": r.dropped >= 4,
  };
  if (!met[goal]) return;
  p.triggers++;
  if (p.tier >= 2) {
    s.momentum = Math.min(10, s.momentum + 1);
    r.momentum.level = s.momentum;
  }
  if (p.triggers % (p.tier >= 3 ? 2 : 3)) return;
  if (prize === "gold") s.gold += 4;
  else if (prize === "relief") s.shots = Math.max(0, s.shots - 1);
  else ammo(s, prize);
  // Mastery 8 (Tier 4): Signature Mastery — path payoffs charge hero signature & equipped spells.
  if (p.tier >= 4) {
    s.energy = Math.min(10, (s.energy || 0) + 1);
    for (const id of s.powerSlots || [])
      s.powerCharge[id] = Math.min(6, (s.powerCharge[id] || 0) + 1);
  }
  // Mastery 10 (Tier 5): Grandmaster Path — path payoffs add gold & ceiling lift.
  if (p.tier >= 5) {
    s.gold += 3;
    s.offset = Math.max(0, s.offset - 8);
  }
  r.technique = path[0] + " · " + payoff(prize);
}

// Single canonical 6-family taxonomy — replaces both the old 10 disciplines and 8 archetypes.
export const families = Object.freeze([
  Object.freeze({
    id: "pyro",
    name: "Pyro",
    spell: "nova",
    desc: "Blasts, chain ignitions, and streak flares.",
    bonus: "Match 6+ earns a bomb; misses cost only 1 momentum.",
    capstone:
      "Bomb matches detonate up to three more bombs, and full momentum protects your next miss.",
    ids: Object.freeze([
      "fire",
      "flare",
      "magma",
      "wildfire",
      "bonfire",
      "combo",
      "emberheart",
      "cinder",
      "blastsmith",
      "inferno",
      "firestorm",
      "solarflare",
      "legend_phoenix",
      "legend_nova",
    ]),
  }),
  Object.freeze({
    id: "volt",
    name: "Volt",
    spell: "arc",
    desc: "Same-color lightning arcs, charged chains, and ward breakers.",
    bonus: "Breaking wards or armored shells charges a piercing shot.",
    capstone: "Banked matches strike up to three objective wards or armored targets.",
    ids: Object.freeze([
      "storm",
      "static",
      "chainlink",
      "lightningrod",
      "thunderhead",
      "forked",
      "voltline",
      "stormeye",
      "cloudburst",
      "icepick",
      "tempest",
      "thundergod",
      "legend_thunder",
    ]),
  }),
  Object.freeze({
    id: "ricochet",
    name: "Ricochet",
    spell: "ricochet",
    desc: "Bank-shot echoes, wall bounces, and exact-triple strikes.",
    bonus: "Bank matches add +1 momentum; exact triples earn 2 gold.",
    capstone: "Double banks sweep the opposite column; exact triples cut the anchor above.",
    ids: Object.freeze([
      "bank",
      "doublebank",
      "rebound",
      "corner",
      "precision",
      "skyline",
      "crossfire",
      "ricochetgold",
      "starfall",
      "pinballnova",
      "cosmiccircus",
      "stormforge",
      "legend_mirror",
    ]),
  }),
  Object.freeze({
    id: "gravity",
    name: "Gravity",
    spell: "rewind",
    desc: "Anchor cuts, heavy cluster drops, frost control, and familiars.",
    bonus:
      "Drop 6+ restores a miss; match 5+ delays the next feed; every 4th streak earns homing ammo.",
    capstone:
      "Drop 6+ primes the next match to sever four high anchors; every 3rd streak strips four shells.",
    ids: Object.freeze([
      "frost",
      "anchor",
      "windward",
      "coolhead",
      "snowdrift",
      "permafrost",
      "deepfreeze",
      "glacierstep",
      "lullaby",
      "gravity",
      "void",
      "darkmatter",
      "familiar",
      "sprout",
      "owl",
      "firefly",
      "glacier",
      "wintercrown",
      "absolutezero",
      "eclipse",
      "wildgrove",
      "blackstar",
      "endlessnight",
      "legend_gravity",
      "legend_time",
      "legend_familiar",
    ]),
  }),
  Object.freeze({
    id: "prism",
    name: "Prism",
    spell: "catalyst",
    desc: "Adapting wild shots, color shifts, and prism reactions.",
    bonus: "Every third special match refunds a rainbow bubble.",
    capstone: "Rainbow matches turn up to three nearby shells into prisms.",
    ids: Object.freeze([
      "wild",
      "sunbrand",
      "mint",
      "trickster",
      "moonpull",
      "moonprism",
      "legend_prism",
    ]),
  }),
  Object.freeze({
    id: "fortune",
    name: "Fortune",
    spell: "gilded",
    desc: "Gold cascades, coin showers, and merchant wealth.",
    bonus: "Earn 10% interest on stage clear, up to 8 gold.",
    capstone: "With 40+ gold, banked matches turn up to three neighboring bubbles into coins.",
    ids: Object.freeze(["treasure", "goldleaf", "jackpot", "patron", "hoard", "bounty"]),
  }),
]);

export function familyOf(id) {
  return families.find((f) => f.id === id || f.name === id || f.ids.includes(id)) || null;
}

export function familyDepth(build, familyId) {
  const f = typeof familyId === "string" ? familyOf(familyId) : familyId;
  return f ? f.ids.reduce((n, id) => n + (build?.[id] || 0), 0) : 0;
}

export const depth = (build, f) => familyDepth(build, f);

// Curated 30-power loud pool for Expeditions (5 per family, all hero starters + marquee 1+1 pair synergies).
export const curatedPowers = Object.freeze([
  // Pyro
  "fire",
  "flare",
  "bonfire",
  "wildfire",
  "combo",
  // Volt
  "storm",
  "static",
  "chainlink",
  "lightningrod",
  "thunderhead",
  // Ricochet
  "bank",
  "rebound",
  "crossfire",
  "doublebank",
  "precision",
  // Gravity
  "frost",
  "anchor",
  "void",
  "gravity",
  "familiar",
  // Prism
  "wild",
  "sunbrand",
  "trickster",
  "mint",
  "moonpull",
  // Fortune & support
  "treasure",
  "goldleaf",
  "bounty",
  "darkmatter",
  "blastsmith",
]);

// Pre-run modular difficulty modifiers ("World Twists") that stack with Ascension and multiply Moonstones.
export const modifiers = Object.freeze([
  Object.freeze({
    id: "armoredVanguard",
    name: "Armored Vanguard",
    mult: 0.15,
    desc: "Two extra armored bubbles on every ordinary board.",
  }),
  Object.freeze({
    id: "relentlessTide",
    name: "Relentless Tide",
    mult: 0.2,
    desc: "Incoming row feeds arrive one shot sooner.",
  }),
  Object.freeze({
    id: "chainedCrown",
    name: "Chained Crown",
    mult: 0.2,
    desc: "Two top-row anchors start chained on each board.",
  }),
  Object.freeze({
    id: "enragedGuardians",
    name: "Enraged Guardians",
    mult: 0.25,
    desc: "Guardians attack one shot sooner.",
  }),
  Object.freeze({
    id: "twinGuardians",
    name: "Twin Guardians",
    mult: 0.35,
    desc: "Face both world guardians back-to-back in the finale.",
  }),
  Object.freeze({
    id: "prismaticSurge",
    name: "Prismatic Surge",
    mult: 0.25,
    desc: "Adds an extra color to Worlds 1–3, or extra armor on Worlds 4–5.",
  }),
]);

export function modifierMultiplier(active = []) {
  if (!Array.isArray(active)) return 0;
  let total = 0;
  for (const id of new Set(active)) {
    const m = modifiers.find((v) => v.id === id);
    if (m) total += m.mult;
  }
  return Math.round(total * 100) / 100;
}

// Five thematic Camp Stations organizing the Grand Forge cleanly (50 linear perk ranks + 13 capabilities).
export const stations = Object.freeze([
  Object.freeze({
    id: "arsenal",
    name: "Arsenal Station",
    desc: "Starting power, special ammo, and signature energy.",
    perks: ["arsenal", "fieldkit", "spark"],
    capabilities: ["spellwright", "reservechamber"],
  }),
  Object.freeze({
    id: "alchemist",
    name: "Alchemist Lab",
    desc: "Ammo transmutation, relics, and draft control.",
    perks: [],
    capabilities: [
      "alchemistbench",
      "relicaltar",
      "relicreforging",
      "blueprintkeeper",
      "banishment",
    ],
  }),
  Object.freeze({
    id: "treasury",
    name: "Treasury Guild",
    desc: "Gold flow, merchant stock, shop expansion, and contracts.",
    perks: ["fortune", "market"],
    capabilities: ["shopexpansion", "expeditioncontracts"],
  }),
  Object.freeze({
    id: "astrolabe",
    name: "Astrolabe Hall",
    desc: "Ceiling control, match mastery, synergy lens, rerolls, and pool seals.",
    perks: ["resolve", "focus", "reroll"],
    capabilities: ["synergylens", "secondwind", "draftseals"],
  }),
  Object.freeze({
    id: "sanctum",
    name: "Guardian Sanctum",
    desc: "Duel defense, counter bursts, squad aura amplifier, and guardian blueprints.",
    perks: ["ward", "countercraft"],
    capabilities: ["auraamplifier"],
  }),
]);

export function stationTier(profile, station, perksCatalog = []) {
  const perkTotal = station.perks.reduce(
    (n, id) => n + (perksCatalog.find((u) => u.id === id)?.max || 5),
    0
  );
  const perkDone = station.perks.reduce((n, id) => n + (profile?.upgrades?.[id] || 0), 0);
  const capTotal = station.capabilities.length * 2;
  const capDone =
    station.capabilities.filter((id) => profile?.forgeUnlocks?.includes(id)).length * 2;
  const total = Math.max(1, perkTotal + capTotal);
  const done = perkDone + capDone;
  const tier = done === 0 ? 0 : Math.min(5, Math.max(1, Math.round((done / total) * 5)));
  return { tier, maxTier: 5, done, total };
}

export function familyEffects(s, r, ammo) {
  const p = s.progression;
  for (const f of families) {
    if (familyDepth(s.build, f) < 3) continue;
    switch (f.id) {
      case "pyro":
        if (r.matched >= 6) ammo(s, "bomb");
        if (!r.matched) s.momentum = Math.max(0, r.momentum.before - 1);
        break;
      case "volt":
        if (r.wardDamage || r.cracked) ammo(s, "pierce");
        break;
      case "ricochet":
        if (r.banks && r.matched) s.momentum = Math.min(10, s.momentum + 1);
        if (r.matched === 3) s.gold += 2;
        break;
      case "gravity":
        if (r.dropped >= 6) s.shots = Math.max(0, s.shots - 1);
        if (r.matched >= 5 && s.feedRemaining && s.flowDelay < 2) {
          s.feedAt++;
          s.flowDelay++;
        }
        if (r.matched && s.streak % 4 === 0) ammo(s, "homing");
        break;
      case "prism":
        if (r.matched && r.special && ++p.alchemy % 3 === 0) ammo(s, "rainbow");
        break;
      case "fortune":
        if (r.finish) {
          r.interest = Math.min(8, Math.floor(s.gold / 10));
          s.gold += r.interest;
        }
        break;
    }
  }
  pathReward(s, r, ammo);
  r.momentum.level = s.momentum;
}

export const disciplineEffects = familyEffects;

export function rankOptions(profile, world) {
  const wins = profile.records?.worlds?.[world]?.wins || 0;
  const best = profile.progress?.best?.[world] || 0;
  return { best, max: wins ? Math.min(10, best + 1) : 0 };
}
export function normalizeProgress(p, heroes, guardians) {
  const old = p.progress || {},
    q = (p.progress = {
      badges: {},
      paths: {},
      best: [],
      selected: [],
      marks: {},
      preferred: null,
      attuned: [],
      modifiers: [],
    });
  if (Array.isArray(old.modifiers)) {
    q.modifiers = [...new Set(old.modifiers.filter((id) => modifiers.some((m) => m.id === id)))];
  }
  for (const h of heroes) if ([0, 1].includes(old.paths?.[h.id])) q.paths[h.id] = old.paths[h.id];
  for (const h of heroes)
    for (const i of [0, 1]) {
      const key = badgeKey(h.id, i);
      if (old.badges?.[key] === true) q.badges[key] = true;
    }
  const clamp = (n) => (Number.isInteger(n) ? Math.min(10, Math.max(0, n)) : 0);
  for (const [i, gs] of guardians.entries()) {
    q.best[i] = clamp(old.best?.[i]);
    q.selected[i] = Math.min(rankOptions(p, i).max, clamp(old.selected?.[i]));
    for (const g of gs) {
      const m = old.marks?.[g.id];
      q.marks[g.id] = { counter: m?.counter === true, crest: m?.crest === true };
      if (m?.counter === true) q.attuned.push(g.id);
      if (m?.paid === true) q.marks[g.id].paid = true;
    }
  }
  if (p.craftedGuardianRelics.includes(old.preferred)) q.preferred = old.preferred;
  return q;
}
export function options(p, hero, world) {
  const q = p.progress || {};
  return {
    masteryRules: 1,
    deep: true,
    crests: Object.keys(q.marks || {}).filter((id) => q.marks[id].crest),
    path: q.paths?.[hero],
    tier: tier(1 + Math.floor((p.heroXP[hero] || 0) / 100)),
    preferred: q.preferred,
    attuned: q.attuned || [],
    modifiers: Array.isArray(q.modifiers) ? [...q.modifiers] : [],
    rank: Math.min(q.selected?.[world] || 0, rankOptions(p, world).max),
  };
}
export function awardProgress(p, s) {
  const x = s.progression;
  if (!x || s.phase !== "won" || !s.last?.bossDefeated || s.mode !== "expedition" || s.campaign)
    return;
  const q = p.progress;
  const f = affinity(s.hero, x.path);
  if (
    x.deep &&
    x.rank &&
    f &&
    familyDepth(s.build, f) >= 3 &&
    (x.mastery ? x.mastery.hits >= 3 && x.mastery.stages.length >= 2 : x.triggers > 0)
  ) {
    q.badges[badgeKey(s.hero, x.path)] = true;
    x.badge = true;
  }
  q.best[s.world] = Math.max(q.best[s.world], x.rank);
  const overchargedBoss = !!s.fate?.taken?.includes("overcharge-boss");
  for (const { id, counters, awakened } of x.defeats) {
    if (!q.marks[id]) continue;
    if (!p.discoveredGuardianBlueprints.includes(id)) p.discoveredGuardianBlueprints.push(id);
    if (overchargedBoss || (awakened ?? counters >= 2)) {
      q.marks[id].counter = true;
      if (!q.attuned.includes(id)) q.attuned.push(id);
      if (overchargedBoss) x.acceleratedAwakening = true;
    }
    if (x.rank >= 1) q.marks[id].crest = true;
  }
}

// Awakened blueprints keep their usual effect and add a loadout at the guardian gate.
export const awakened = {
  thorn: ["homing", 2, 0],
  slime: ["bomb", 1, 1],
  snow: ["rainbow", 1, 1],
  dragon: ["rainbow", 2, 0],
  forge: ["pierce", 1, 1],
  golem: ["bomb", 2, 0],
  manta: ["split", 2, 0],
  roc: ["pierce", 2, 0],
  mirror: ["split", 1, 1],
  sorcerer: ["homing", 1, 1],
};
export function awakeningText(id) {
  const [ammo, count, delay] = awakened[id];
  return (
    "Guardian gate · " +
    count +
    " " +
    ammo +
    (delay ? " and one extra shot before the first attack" : "") +
    "."
  );
}
export const honor = (n) =>
  n === 10 ? "Crown" : n >= 6 ? "Platinum" : n >= 3 ? "Gold" : n >= 1 ? "Silver" : "";

// Hero paths point to canonical 6-family ranks, never grant free ranks.
export const affinities = {
  ember: ["pyro", "volt"],
  lumi: ["gravity", "volt"],
  volt: ["volt", "ricochet"],
  pip: ["ricochet", "ricochet"],
  moss: ["gravity", "prism"],
  nyx: ["gravity", "pyro"],
  tansy: ["prism", "pyro"],
  rook: ["ricochet", "volt"],
};
export const affinity = (h, i) => familyOf(affinities[h]?.[i]);
export const badgeKey = (h, i) => h + "-" + i;
