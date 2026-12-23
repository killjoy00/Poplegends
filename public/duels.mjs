// Hero feats: one small skill per hero, earned by playing.
const count = (r, k) => (Number.isFinite(r?.[k]) ? Math.max(0, r[k]) : 0);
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
