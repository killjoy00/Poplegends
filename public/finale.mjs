// Finale is opt-in at run creation. A resumed pre-finale run keeps its rules.
export const TARGET = 12,
  REROLL_PRICE = 10;
export function momentumAfter(level, { matched, banks, dropped }) {
  if (!matched) return Math.max(0, level - 2);
  return Math.min(10, level + 1 + Number(banks > 0) + Number(dropped >= 6));
}

export function resolveMomentum(s, result) {
  const before = s.momentum || 0;
  s.momentum = momentumAfter(before, result);
  const points = result.matched
    ? s.momentum >= 10
      ? 30
      : s.momentum >= 7
        ? 20
        : s.momentum >= 5
          ? 10
          : 0
    : 0;
  result.momentum = { before, level: s.momentum, points };
  s.score += points;
  result.points += points;
}

// Trigger only after all shot effects, detachments and incoming rows resolve.
// Conversion is separate from removals: no secondary triggers or pop rewards.
export function bankFinish(s, result) {
  const standard =
    s.finaleRules === 1 &&
    s.mode === "expedition" &&
    !s.campaign &&
    s.feedRemaining === 0 &&
    s.flowCursor === s.flowReserve?.length;
  const intro =
    s.mode === "intro" && s.introRules === 3 && s.wave === 4 && s.introFeedRemaining === 0;
  if (
    !(standard || intro) ||
    s.boss ||
    s.phase !== "play" ||
    s.goal?.kind !== "clear" ||
    result.rowArrival ||
    !result.removed.length
  )
    return;
  const left = Object.values(s.board);
  if (left.length > TARGET) return;
  const coins = left.filter((b) => !b.launched && b.type !== "stone").map(({ r, c }) => ({ r, c }));
  result.finish = {
    left: left.length,
    coins,
    gold: coins.length,
    perfect: coins.length === TARGET,
  };
  s.gold += coins.length;
  s.board = {};
}
