import { heroes, guardians, worlds, launchers, contractChoices, companions } from "./engine.mjs";

export function equipment(run) {
  return {
    hero: run.hero,
    world: run.world,
    launcher: run.launcher,
    companion: run.companion ?? null,
    costume: run.costume || "classic",
    contractId: run.contractId || null,
  };
}

// Recreate choices, never copy old perks, inventory, rewards, seed or campaign flags.
export function availableSetup(profile, row, unlocked) {
  const e = row.setup;
  if (
    !e ||
    row.mode !== "expedition" ||
    row.campaign ||
    !row.won ||
    e.world !== row.world ||
    e.hero !== row.hero
  )
    return false;
  return (
    Number.isInteger(e.world) &&
    !!worlds[e.world] &&
    e.world <= profile.unlockedWorld &&
    heroes.some((h) => h.id === e.hero) &&
    profile.unlockedHeroes.includes(e.hero) &&
    launchers.some((l) => l.id === e.launcher) &&
    profile.unlockedLaunchers.includes(e.launcher) &&
    profile.costumes[e.hero]?.includes(e.costume) &&
    (e.companion === null ||
      (companions.some((c) => c.id === e.companion) && unlocked(profile, e.companion))) &&
    (e.contractId === null ||
      (profile.forgeUnlocks.includes("expeditioncontracts") &&
        contractChoices.some((c) => c.id === e.contractId)))
  );
}

const count = (n) => (Number.isSafeInteger(n) && n > 0 ? n : 0);
export function readRecords(p) {
  const data = p.records || {};
  const record = (src) => ({
    wins: count(src?.wins),
    score: count(src?.score),
    drop: count(src?.drop),
  });
  const records = {
    worlds: worlds.map((_, i) => record(data.worlds?.[i])),
    heroes: Object.fromEntries(heroes.map((h) => [h.id, record(data.heroes?.[h.id])])),
    trophies: Object.fromEntries(
      guardians.flat().map((g) => [
        g.id,
        // The Tide Kraken keeps the wins players earned against the Slime King.
        count(data.trophies?.[g.id]) + (g.id === "kraken" ? count(data.trophies?.slime) : 0),
      ])
    ),
  };
  // Older profiles only retain their last 30 outcomes. Import them once without
  // guessing guardian identities, spending currency or applying settlement.
  if (!p.records && Array.isArray(p.history)) {
    for (const row of p.history.slice(0, 30)) {
      if (
        row?.mode !== "expedition" ||
        row.campaign ||
        !Number.isInteger(row.world) ||
        !worlds[row.world] ||
        !heroes.some((h) => h.id === row.hero)
      )
        continue;
      for (const item of [records.worlds[row.world], records.heroes[row.hero]]) {
        if (row.won === true) item.wins++;
        item.score = Math.max(item.score, count(row.score));
        item.drop = Math.max(item.drop, count(row.drop));
      }
    }
  }
  return records;
}

export function recordRun(p, s) {
  if (
    s.mode !== "expedition" ||
    s.campaign ||
    !heroes.some((h) => h.id === s.hero) ||
    !worlds[s.world]
  )
    return {};
  const records = (p.records = readRecords(p)),
    hero = records.heroes[s.hero],
    world = records.worlds[s.world];
  const won = s.phase === "won",
    score = count(s.score),
    drop = count(s.bestDrop);
  const personal = { score: score > hero.score, drop: drop > hero.drop };
  for (const item of [world, hero]) {
    if (won) item.wins++;
    item.score = Math.max(item.score, score);
    item.drop = Math.max(item.drop, drop);
  }
  const current = (id) => (id === "slime" ? "kraken" : id);
  const guardian = guardians[s.world].find((g) => g.id === current(s.boss?.id));
  if (won && guardian && s.last?.bossDefeated) {
    const defeated = s.progression?.defeats?.map((d) => current(d.id)) || [guardian.id];
    for (const id of new Set(defeated))
      if (guardians[s.world].some((g) => g.id === id)) records.trophies[id]++;
  }
  return { personal, drop, guardian: guardian?.id, setup: s.startingSetup || equipment(s) };
}
