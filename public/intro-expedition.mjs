// Version 3 only. Authored hex formations and finite reserves; no changes to
// collision, launcher controls, legacy tutorial rules or standard Expeditions.
const C = { R: "rose", G: "gold", M: "mint", S: "sky", V: "violet" };
export const introPowers = ["fire", "bank", "wild"];
export const introChapters = [
  { name: "Wake the lanterns", hint: "Slide left or right. Release to match three." },
  { name: "The tangled glade", hint: "Bounce off a wall to reach around a group." },
  { name: "The suspended grove", hint: "Pop the bubbles holding up the group." },
  { name: "The living canopy", hint: "Keep matching to build Frenzy." },
  { name: "Thorn Warden", hint: "Pop a stem to drop its vine." },
];
export const introPowerCopy = {
  fire: { name: "Ember Burst", detail: "Every match ignites two nearby bubbles." },
  bank: {
    name: "Ricochet Rune",
    detail: "Bank-shot matches strike one extra bubble and earn bonus points.",
  },
  wild: {
    name: "Prism Shot",
    detail: "Starts charged. Every third shot adapts to the color it touches.",
  },
};
// Dots are empty hexes. All formations are attached to the roof, never scenery.
// Wave 3 uses the previously validated v2 hanging cluster.
const boards = {
  1: ["RR....GGG", "RR....GG", "GG....MM.", "MMM...MM", "SSS...VV.", "VVVV...."],
  2: ["SS.GGR.RR", "SS.GGRRR", "MM.VV.MM.", "MMSVV.MM", "GGS..SSG.", "GG....GG"],
  4: ["RRGGMMSSV", "RRGMMSSV", "MMSSVVRRG", "MSVVGRRG", "GGRR.SSMM", "GGR..SMM"],
  5: ["RRGGMMSSV", "RRGGMMSS", "VV.SS.GG.", "VV.SS.GG", "MM.VV.RR."],
};
const reserves = [
  ["GGRRMMSSV", "GGMRMSSV"],
  ["SSVVRRGGM", "SSVRRGGM"],
];
function decode(rows) {
  return rows.flatMap((line, r) =>
    [...line].flatMap((v, c) => (C[v] ? [{ r, c, color: C[v], type: "normal" }] : []))
  );
}
export function authoredIntroBoard(wave) {
  const b = boards[wave];
  return b ? decode(b) : null;
}
export function introReserve(remaining) {
  return remaining > 0 ? decode(reserves[reserves.length - remaining] || []) : [];
}
export function introFeedDue(s) {
  return (
    s.mode === "intro" &&
    s.introRules === 3 &&
    s.wave === 4 &&
    s.introFeedRemaining > 0 &&
    (s.encounterShots >= s.introFeedAt || Object.keys(s.board).length <= 8)
  );
}
export function introPrismReady(s) {
  return (
    s.mode === "intro" &&
    s.introRules === 3 &&
    s.build?.wild > 0 &&
    (s.encounterShots || 0) % 3 === 0
  );
}
export function introRestoration(s) {
  return s.phase === "won"
    ? 1
    : Math.min(0.82, Math.max(0, (s.introRestored || 0) / 175)) +
        (s.boss?.move
          ? (0.18 * s.goal.done) / s.goal.target
          : s.boss
            ? Math.max(0, 1 - Object.keys(s.board).length / Math.max(1, s.boss.initial || 1)) * 0.18
            : 0);
}
export function introCounterReady(s) {
  return (
    s.mode === "intro" && s.introRules === 3 && s.boss?.id === "thorn" && s.boss.countdown === 1
  );
}
