// All targets travel with their bubble when the ceiling feeds. Only a real
// match lights the ring. Splash damage and disconnected drops can lose it.
export const price = 5;
export const payout = 15;
export const deadline = 5;

export function canStake(s) {
  return s.shotRules === 1 && s.phase === "draft" && [1, 3].includes(s.wave) && s.gold >= price;
}

export function setStake(s, on) {
  if (!canStake(s)) return false;
  s.stakeNext = !!on;
  return true;
}

export function placeRing(s, candidates) {
  if (!s.shotRules || s.boss || s.wave < 2) return;
  const target = candidates.find((b) => b?.type === "normal" && !b.goal);
  const paid = !!target && s.stakeNext && s.gold >= price;
  s.stakeNext = false;
  delete s.ring;
  if (!target) return;
  target.ring = true;
  if (paid) s.gold -= price;
  s.ring = { paid: !!paid };
}

export function settleRing(s, hit) {
  if (!s.ring || s.boss) return;
  if (hit) {
    const won = s.ring.paid && s.encounterShots <= deadline;
    const gold = won && s.wave !== 4 ? payout : 0;
    if (won && s.wave === 4) s.last.earnedDelay = s.guardianDelay = 2;
    s.gold += gold;
    s.last.ringGold = gold;
    delete s.ring;
  } else if (!Object.values(s.board).some((b) => b.ring)) {
    s.last.lostRing = true;
    delete s.ring;
  } else if (s.ring.paid && s.encounterShots >= deadline) {
    s.ring.paid = false;
    s.last.expiredRing = true;
  }
}

// Keep all bonus hits in the engine's normal strike queue. This preserves
// ward protection, detachment, scoring, and reaction attribution.
export function fieldTargets(s, origin, available, neighbors, key) {
  const adjacent = new Set(neighbors(origin.r, origin.c).map((p) => key(...p)));
  const near = (b) => adjacent.has(key(b.r, b.c));
  const dist = (b) => (b.r - origin.r) ** 2 + (b.c - origin.c) ** 2;
  const sorted = [...available].sort((a, b) => dist(a) - dist(b));
  switch (s.world) {
    case 0:
      return sorted.filter(near);
    case 1:
      return sorted.filter((b) => ["armor", "chain", "ice"].includes(b.type)).slice(0, 5);
    case 2:
      return sorted.filter((b) => b.r === origin.r);
    case 3:
      return sorted.filter((b) => b.c === origin.c);
    case 4:
      return sorted.filter((b) => b.color === origin.color).slice(0, 6);
  }
  return [];
}

export function riposteTargets(s, origin, available) {
  const dx = (b) => Math.abs(b.c - origin.c);
  const dy = (b) => Math.abs(b.r - origin.r);
  const distance = (b) => dx(b) ** 2 + dy(b) ** 2;
  const close = [...available].sort((a, b) => distance(a) - distance(b));
  const shell = (b) => ["armor", "ice", "chain", "seal"].includes(b.type);
  switch (s.hero) {
    case "ember":
      return close.slice(0, 4);
    case "lumi":
      return close.sort((a, b) => Number(shell(b)) - Number(shell(a))).slice(0, 4);
    case "volt":
      return close.filter((b) => b.color === origin.color).slice(0, 6);
    case "pip":
      return close.filter((b) => b.c === 0 || b.c === 8 - (b.r % 2)).slice(0, 5);
    case "moss":
      return close.sort((a, b) => a.r - b.r).slice(0, 2);
    case "nyx":
      return close.sort((a, b) => b.r - a.r).slice(0, 4);
    case "tansy":
      return close.filter((b, i) => close.findIndex((v) => v.color === b.color) === i);
    case "rook":
      return close.filter((b) => dx(b) <= 1 && b.r < origin.r).slice(0, 5);
  }
  return [];
}

// A missed counter reinforces the guardian's own formation. Use the same
// armor budget as before and leave all objective bubbles intact.
export function reinforce(boss, cells) {
  const order = {
    thorn: (b) => b.r,
    slime: (b) => -b.r,
    snow: (b) => Math.abs(b.c - 4),
    dragon: (b) => -Math.abs(b.c - 4),
    forge: (b) => b.c,
    golem: (b) => -b.c,
    manta: (b) => (boss.attacks % 2 ? b.c : -b.c),
    roc: (b) => Math.abs(b.c - ((boss.attacks * 3) % 9)),
    mirror: (b) => Math.abs(b.c - 4),
    sorcerer: (b) => (b.color === cells[0]?.color ? 0 : 1),
  }[boss.id];
  const choices = cells.filter((b) => !b.guardRole);
  if (order) choices.sort((a, b) => order(a) - order(b));
  const first = choices[0];
  if (boss.id === "mirror" && first) {
    const twin = choices.find(
      (b) => b !== first && b.r === first.r && b.c === 8 - (b.r % 2) - first.c
    );
    if (twin) choices.splice(1, 0, ...choices.splice(choices.indexOf(twin), 1));
  }
  for (const b of choices.slice(0, 1 + (boss.stage || 1))) {
    b.type = ["snow", "dragon"].includes(boss.id) ? "ice" : "armor";
  }
}

const field = [
  "hit nearby bubbles",
  "hit up to 5 shells",
  "hit the whole row",
  "hit the whole column",
  "hit up to 6 of that color",
];
const follow = {
  ember: "hit up to 4 nearby bubbles",
  lumi: "hit up to 4 bubbles, shells first",
  volt: "hit up to 6 of that color",
  pip: "hit up to 5 edge bubbles",
  moss: "hit up to 2 top bubbles",
  nyx: "hit up to 4 low bubbles",
  tansy: "hit 1 bubble of each color",
  rook: "hit up to 5 bubbles above",
};

export function ringPreview(s) {
  return [
    "Hit nearby bubbles",
    "Hit shells",
    "Hit the row",
    "Hit the column",
    "Hit matching colors",
  ][s.world];
}

export function hint(s) {
  if (!s.shotRules || s.phase !== "play") return "";
  if (s.boss)
    return s.boss.riposte === s.totalShots + 1 ? "Match now to " + follow[s.hero] + "." : "";
  if (s.last?.earnedDelay) return "First Guardian attack delayed by 2 shots.";
  if (s.last?.ringGold) return "+" + s.last.ringGold + " gold";
  if (s.last?.expiredRing) return "Bonus expired. You can still match the ring.";
  if (s.last?.lostRing) return "The ring is gone.";
  if (!s.ring) return "";
  if (s.ring.paid) {
    const n = deadline - s.encounterShots;
    return (
      "Match the ring in " +
      n +
      (n === 1 ? " shot" : " shots") +
      (s.wave === 4 ? " to delay the Guardian." : " for " + payout + " gold.")
    );
  }
  return "Match the gold ring to " + field[s.world] + ".";
}

// One partner per hero. The reward uses the existing ammunition inventory.
export const partners = {
  ember: ["moth", "bomb"],
  lumi: ["frostling", "pierce"],
  volt: ["clockling", "split"],
  pip: ["clockling", "homing"],
  moss: ["wisp", "rainbow"],
  nyx: ["orbitling", "homing"],
  tansy: ["wisp", "split"],
  rook: ["moth", "pierce"],
};
