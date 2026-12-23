// Only new profiles can enter these comparisons. The run owns its rules after launch.
export const openings = {
  trail: { pairs: [1, 2, 3, 4], heroShot: false, shop: true },
  grove: { pairs: [0, 1, 2, 3], heroShot: true, shop: false },
  rush: { pairs: [0, 1], heroShot: true, shop: false },
};

export function firstOptions(opening) {
  if (!Object.hasOwn(openings, opening)) throw Error("Unknown opening");
  return {
    opening,
    routes: true,
    styleRules: 1,
    openingRules: 1,
    flowRules: 1,
    finaleRules: 1,
    formationRules: 2,
    duelRules: 4,
    guardianPressureRules: 1,
    guardianAmmoRules: 1,
    heroDraftRules: 1,
    guardianFormationRules: 1,
    guardianPlanRules: 1,
    moveRules: 1,
    progression: { masteryRules: 1, deep: true, rank: 0, tier: 0 },
  };
}

export const adventureBoards = (world) => (world >= 1 ? 5 : 4);
export const lastBoard = (s) => s?.stageCount ?? openings[s?.opening]?.pairs.length ?? 4;
export const guardianWave = (s) => (s?.opening ? 5 : lastBoard(s) + 1);
export const pickingHero = (s) => openings[s.opening]?.heroShot && !s.heroShot;

// The landing hex decides, including on banks. Use the same rule in the aim preview.
export function heroAt([row, col]) {
  return col + (row % 2) / 2 < 4 ? "ember" : "volt";
}

// Both hanging fruit have a rose stem accessible from the central gap.
// One color is enough to reach either stem, even without swapping.
export function lanterns() {
  const colors = { R: "rose", G: "gold", M: "mint", S: "sky" };
  const rows = [
    "SS.....SS",
    "RR....RR",
    "RRR...RRR",
    "MRR..RRM",
    "MM.....MM",
    "SS....SS",
    "GS.....SG",
    "GG....GG",
    "MM.....MM",
    "SS....SS",
  ];
  const board = {};
  rows.forEach((line, r) =>
    [...line].forEach((v, c) => {
      if (colors[v]) board[r + ":" + c] = { r, c, color: colors[v], type: "normal" };
    })
  );
  return board;
}

// A wall glint is advice only. The player still has to aim and fire.
// Recompute on board/ammo changes, never during animation frames.
export function bankCue(s, engine) {
  if (
    !s.opening ||
    s.wave !== 2 ||
    s.firstPower !== "bank" ||
    s.phase !== "play" ||
    s.encounterShots ||
    s.armed
  )
    return null;
  let best = null,
    score = 0;
  for (let d = -68; d <= 68; d += 2) {
    const t = engine.trace(s, engine.OX + Math.tan((d * Math.PI) / 180) * 100, engine.OY - 100);
    if (t.banks !== 1 || !t.slot) continue;
    const read = engine.inspectShot(s, t);
    if (read.kind === "match" && read.match > score) {
      best = t.bankPoints[0];
      score = read.match;
    }
  }
  return best;
}
