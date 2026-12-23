// Deterministic shot-based guardian counterplay and hero mastery; no timers or RNG.
const definitions = {
  thorn: {
    name: "Vine regrowth",
    phases: [
      ["Root snare", "drop", 3, "Drop 3 bubbles"],
      ["Briar bloom", "drop", 5, "Drop 5 bubbles"],
    ],
    order: "low",
    count: 2,
  },
  slime: {
    name: "Royal coating",
    phases: [
      ["Sticky shell", "crack", 1, "Crack a shell"],
      ["Royal plating", "crack", 2, "Crack 2 shells"],
    ],
    order: "spread",
    count: 1,
  },
  snow: {
    name: "Ice prison",
    phases: [
      ["Snow lock", "special", 1, "Clear with special ammo"],
      ["Whiteout", "special", 1, "Clear with special ammo"],
    ],
    order: "low",
    count: 3,
  },
  dragon: {
    name: "Frost breath",
    phases: [
      ["Frost breath", "match", 4, "Match 4 bubbles"],
      ["Glacial roar", "match", 5, "Match 5 bubbles"],
    ],
    order: "center",
    count: 2,
  },
  forge: {
    name: "Furnace pressure",
    phases: [
      ["Hammerfall", "direct", 3, "Make a direct match"],
      ["Molten hammer", "direct", 4, "Direct-match 4 bubbles"],
    ],
    order: "center",
    count: 1,
  },
  golem: {
    name: "Reinforced plating",
    phases: [
      ["Gear lock", "ward", 1, "Break a ward"],
      ["Clockwork prison", "ward", 1, "Break a ward"],
    ],
    order: "high",
    count: 2,
  },
  manta: {
    name: "Gale displacement",
    phases: [
      ["Crosswind", "bank", 1, "Bank a successful shot"],
      ["Eye of the storm", "bank", 2, "Double-bank a successful shot"],
    ],
    order: "edges",
    count: 2,
  },
  roc: {
    name: "Thunder surge",
    phases: [
      ["Storm charge", "streak", 2, "Reach a 2-match streak"],
      ["Thunderclap", "streak", 3, "Reach a 3-match streak"],
    ],
    order: "spread",
    count: 1,
  },
  mirror: {
    name: "Mirror distortion",
    phases: [
      ["Reflective veil", "exact", 3, "Match exactly 3 bubbles"],
      ["Shattered reflection", "exact", 3, "Match exactly 3 bubbles"],
    ],
    order: "mirror",
    count: 2,
  },
  sorcerer: {
    name: "Color transmutation",
    phases: [
      ["Void weave", "colors", 2, "Remove 2 colors"],
      ["Rift collapse", "colors", 3, "Remove 3 colors"],
    ],
    order: "high",
    count: 3,
  },
};
export const duelDefinitions = Object.freeze(
  Object.fromEntries(
    Object.entries(definitions).map(([id, d]) => [
      id,
      Object.freeze({ ...d, phases: Object.freeze(d.phases.map((p) => Object.freeze(p))) }),
    ])
  )
);
const key = (b) => b.r + ":" + b.c;
const pos = (b) => ({ r: b.r, c: b.c });
export function guardianIntent(s) {
  const b = s?.boss,
    d = duelDefinitions[b?.id];
  if (
    ![1, 2, 3, 4].includes(s?.duelRules) ||
    s.mode !== "expedition" ||
    s.campaign ||
    !b?.chunked ||
    b.move ||
    !d
  )
    return null;
  const phase = b.stage === 2 ? 1 : 0,
    [name, rule, threshold, counter] = d.phases[phase];
  const pool = Object.values(s.board || {})
    .filter((v) => !v.goal && v.type === "normal")
    .sort((a, z) => {
      const tie = a.r - z.r || a.c - z.c,
        center = Math.abs(a.c - 4) - Math.abs(z.c - 4);
      switch (d.order) {
        case "center":
          return center || z.r - a.r || tie;
        case "edges":
          return -center || z.r - a.r || tie;
        case "high":
          return a.r - z.r || center || tie;
        case "mirror":
          return (b.attacks % 2 ? a.c - z.c : z.c - a.c) || z.r - a.r || tie;
        default:
          return z.r - a.r || tie;
      }
    });
  const targets = [];
  while (pool.length && targets.length < d.count + phase) {
    targets.push(
      pos(pool.splice(d.order === "spread" && targets.length % 2 ? pool.length - 1 : 0, 1)[0])
    );
  }
  if (s.duelRules >= 2) {
    const marked = (b.warningTargets || []).filter((v) => s.board[key(v)]),
      specialist = s.duelRules >= 3 && ["forge", "manta"].includes(b.id);
    if (b.countdown <= 1 && marked.length) {
      const signature =
        specialist && ["marked-direct", "marked-bank", "marked-double-bank"].includes(b.warningRule)
          ? b.warningRule
          : "marked";
      const role = s.board[key(marked[0])]?.guardRole,
        subject =
          s.duelRules === 4
            ? role === "vent"
              ? "vent"
              : role === "wind"
                ? "shield"
                : "bubble"
            : b.id === "forge"
              ? "vent"
              : "shield";
      const label = {
        marked: "Clear a marked bubble",
        "marked-direct": "Direct-match the marked " + subject,
        "marked-bank": "Bank to clear the marked " + subject,
        "marked-double-bank": "Double-bank to clear the marked " + subject,
      }[signature];
      return {
        id: b.id,
        stage: b.stage,
        name,
        rule: signature,
        threshold: signature === "marked-double-bank" ? 2 : 1,
        counter: label,
        due: true,
        targets: marked,
        attackTargets: targets,
        ...(s.duelRules === 4 ? { routeSpecific: true } : {}),
      };
    }
    if ((specialist || s.duelRules === 4) && b.countdown <= 1 && b.warningRule === "legal")
      return {
        id: b.id,
        stage: b.stage,
        name,
        rule: "legal",
        threshold: 1,
        counter: "Land a shot",
        due: true,
        targets: [],
        attackTargets: targets,
      };
    return {
      id: b.id,
      stage: b.stage,
      name,
      rule: "clear",
      threshold: 1,
      counter: "Clear bubbles",
      due: b.countdown <= 1,
      targets,
    };
  }
  return {
    id: b.id,
    stage: b.stage,
    name,
    rule,
    threshold,
    counter,
    due: b.countdown <= 1,
    targets,
  };
}
const count = (r, k) => (Number.isFinite(r?.[k]) ? Math.max(0, r[k]) : 0);
export function countersIntent(intent, r, streak = 0) {
  if (!intent?.due || !r) return false;
  const n = intent.threshold,
    m = count(r, "matched"),
    removed = r.removed || [],
    cleared = m + count(r, "extra") + count(r, "dropped") > 0;
  switch (intent.rule) {
    case "marked":
      return removed.some((v) => intent.targets.some((p) => p.r === v.r && p.c === v.c));
    case "marked-direct":
      return intent.routeSpecific
        ? (r.guardianRouteHits || []).some(
            (v) => intent.targets.some((p) => p.r === v.r && p.c === v.c) && v.banks.includes(0)
          )
        : m > 0 &&
            !r.banks &&
            removed.some((v) => intent.targets.some((p) => p.r === v.r && p.c === v.c));
    case "marked-bank":
    case "marked-double-bank":
      return intent.routeSpecific
        ? (r.guardianRouteHits || []).some(
            (v) =>
              intent.targets.some((p) => p.r === v.r && p.c === v.c) && v.banks.some((b) => b >= n)
          )
        : cleared &&
            count(r, "banks") >= n &&
            removed.some((v) => intent.targets.some((p) => p.r === v.r && p.c === v.c));
    case "legal":
      return !!r.projectiles?.[0]?.slot;
    case "clear":
      return cleared;
    case "drop":
      return count(r, "dropped") >= n;
    case "crack":
      return count(r, "cracked") >= n;
    case "special":
      return !!r.special && cleared;
    case "match":
      return m >= n;
    case "direct":
      return m >= n && !r.banks;
    case "ward":
      return count(r, "wardDamage") >= n;
    case "bank":
      return cleared && count(r, "banks") >= n;
    case "streak":
      return m > 0 && streak >= n;
    case "exact":
      return m === n;
    case "colors":
      return new Set(removed.map((b) => b.color).filter(Boolean)).size >= n;
    default:
      return false;
  }
}
export const heroFeats = Object.freeze({
  ember: {
    name: "Phoenix Rhythm",
    desc: "Make 3 matches in a row. Every third match counts.",
    title: "Flame Virtuoso",
  },
  lumi: {
    name: "Winter Rescue",
    desc: "Make a match with at least one miss on the meter.",
    title: "Winter Sentinel",
  },
  volt: { name: "Arc Conduit", desc: "Clear bubbles on a bank shot.", title: "Thunder Virtuoso" },
  pip: {
    name: "Perfect Trickshot",
    desc: "Make a bank shot with a two-bubble match.",
    title: "Ricochet Artist",
  },
  moss: {
    name: "Wildwood Rescue",
    desc: "Drop a cluster of at least 3 bubbles.",
    title: "Grove Guardian",
  },
  nyx: { name: "Gravity Master", desc: "Match at least 5 bubbles at once.", title: "Gravity Sage" },
  tansy: {
    name: "Catalyst Reaction",
    desc: "Clear bubbles with an extra shot from your launcher or Special.",
    title: "Prism Alchemist",
  },
  rook: {
    name: "Precision Salvo",
    desc: "Clear bubbles with a bank shot that fires an echo.",
    title: "Clockwork Master",
  },
});
export function earnedFeat(id, r, { streak = 0, misses = 0 } = {}) {
  const m = r?.matchSize ?? count(r, "matched"),
    clear = m + count(r, "extra") + count(r, "dropped") > 0,
    echo = (r?.projectiles || []).slice(1);
  if (!clear) return false;
  switch (id) {
    case "ember":
      return m > 0 && streak > 0 && streak % 3 === 0;
    case "lumi":
      return m > 0 && misses > 0;
    case "volt":
      return count(r, "banks") > 0;
    case "pip":
      return count(r, "banks") > 0 && m === 2;
    case "moss":
      return count(r, "dropped") >= 3;
    case "nyx":
      return m >= 5;
    case "tansy":
      return echo.some((p) => p.source === "turret" || r.signature);
    case "rook":
      return count(r, "banks") > 0 && echo.some((p) => p.source === "ricochet");
    default:
      return false;
  }
}
