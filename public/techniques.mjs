// One vocabulary for the player guide and the rules. Strikes join the original
// volley before reaction chains. Drop/finish rewards run after detachment.
import { families, familyDepth, pathFor } from "./progression.mjs";

export const schools = {
  ember: [
    ["large near 2", "six bomb", "bomb ring 6", "burn gold 3", "six ignite 3"],
    ["third ignite 2", "burn gold 3", "fire split 2", "large ring 3", "bomb ring 6"],
    ["bank momentum", "burn gold 3", "bomb ring 6", "hotBank ring 5", "double split"],
  ],
  lumi: [
    ["third recover", "crack momentum 2", "hot delay", "large thaw 3", "full rainbow"],
    ["crack pierce", "bank shell 2", "pierce thaw 6", "third gold 3", "hot delay"],
    ["large thaw 3", "crack momentum 2", "rainbow same 3", "large ring 2", "full rainbow"],
  ],
  volt: [
    ["large same 2", "charge split", "six chain 4", "charge gold 3", "six split"],
    ["bank pierce", "bank same 2", "double chain 5", "bank gold 3", "double sides 5"],
    ["exact momentum", "charge gold 3", "split sides 4", "third split", "charge split"],
  ],
  pip: [
    ["bank momentum", "double echo 3", "hotBank ring 5", "bank gold 3", "double split"],
    ["exact gold 2", "smallDrop homing", "finish discount 4", "exact momentum", "exact rainbow"],
    ["large low 2", "drop gold 3", "bigDrop momentum 3", "homing echo 2", "bigDrop rainbow"],
  ],
  moss: [
    ["third homing", "homing low 3", "fourth seed 3", "drop gold 3", "bigDrop rainbow"],
    ["drop bomb", "bigDrop momentum 3", "fall harvest", "drop homing", "bigDrop avalanche"],
    ["exact momentum", "drop gold 2", "fourth seed 3", "exact gold 3", "exact rainbow"],
  ],
  nyx: [
    ["large low 2", "drop pierce", "pierce low 5", "bigDrop gold 3", "fall harvest"],
    ["six homing", "large ring 2", "six void 5", "large momentum", "six bomb"],
    ["bank momentum", "bank shell 2", "hotBank ring 5", "double chain 5", "bank pierce"],
  ],
  tansy: [
    ["exact rainbow", "rainbow same 3", "colors delay 2", "special gold 3", "rainbow prism 3"],
    ["third split", "split sides 4", "special prism 2", "colors momentum", "thirdSpecial rainbow"],
    ["bank gold 3", "exact momentum", "bank same 2", "third split", "double sides 5"],
  ],
  rook: [
    ["bank homing", "homing echo 2", "third echo 4", "bank gold 3", "double echo 5"],
    ["exact pierce", "exact delay", "pierce shell 5", "exact gold 3", "third shell 4"],
    ["third gold 3", "crack momentum 2", "bomb ring 6", "third ignite 2", "six bomb"],
  ],
};
export const thresholds = [2, 3, 5];
export const tracks = {
  Pyro: ["burn momentum 2", "six bomb", "bomb ignite 4"],
  Volt: ["crack gold", "ward pierce", "ward delay 2"],
  Ricochet: ["bank gold", "bank momentum", "double sides 6"],
  Gravity: ["drop gold 2", "bigDrop recover", "bigDrop avalanche"],
  Prism: ["special momentum", "thirdSpecial rainbow", "rainbow prism 4"],
  Fortune: ["finish bounty", "finish interest", "rich gold 4"],
};
// Guardian challenge, passive while equipped, one-duel preparation, opening ammo.
export const guards = {
  thorn: ["drop", 2, "drop seedReward", "Root cutter", "root bomb", "bomb"],
  slime: ["crack", 4, "crack gold 2", "Shell drill", "crack pierce", "pierce"],
  kraken: ["counter", 4, "counter gold 2", "Diving bell", "counter pierce", "pierce"],
  snow: ["third", 2, "third thaw 3", "Quick thaw", "large thaw 4", "rainbow"],
  dragon: ["large", 3, "bank thaw 2", "Warm currents", "bank delay", "split"],
  forge: ["counter", 1, "counter cool", "Vent shield", "vent quench", "homing"],
  golem: ["ward", 3, "third shell 3", "Gear breaker", "gear pierce", "pierce"],
  manta: ["bank", 4, "bank echo 2", "Tailwind", "bank sides 3", "split"],
  roc: ["special", 3, "special chain 2", "Ground wire", "pylon cool", "homing"],
  mirror: ["exact", 3, "exact echo 2", "True sight", "image rainbow", "rainbow"],
  sorcerer: ["colors", 2, "colors rainbow", "Dispel", "rainbow shell 4", "rainbow"],
};
export const tacticCost = (s) => (s.progression.crests.includes(s.boss.id) ? 8 : 16);
const roles = {
  root: "Cut a vine",
  vent: "Blow up a Guardian bomb",
  gear: "Break a gear",
  pylon: "Call down lightning",
  image: "Crack the mirror",
};
const goals = {
  ...roles,
  large: "Match 5 or more",
  six: "Match 6 or more",
  bomb: "Match with a bomb",
  pierce: "Match with piercing ammo",
  homing: "Match with homing ammo",
  rainbow: "Match with rainbow ammo",
  split: "Match with split ammo",
  third: "Every third match in a streak",
  fourth: "Every fourth match in a streak",
  crack: "Crack a shell",
  burn: "Trigger a board bomb",
  fire: "Trigger at least 2 bombs in one shot",
  charge: "Trigger lightning",
  hot: "Match with at least 7 momentum",
  full: "Match at full momentum",
  hotBank: "Bank a match with at least 7 momentum",
  bank: "Bank a match",
  double: "Bank a match twice",
  exact: "Match exactly 3",
  drop: "Drop 4 or more",
  bigDrop: "Drop 6 or more",
  fall: "Drop 8 or more",
  smallDrop: "Drop 1 to 3 bubbles",
  finish: "Clear a board",
  special: "Match with special ammo",
  thirdSpecial: "Every third match with special ammo",
  colors: "Clear at least 3 colors in one shot",
  miss: "Miss a shot",
  rich: "Match with at least 60 gold",
  ward: "Damage a shield",
  counter: "Counter a Guardian attack",
};
const ammoLabels = {
  bomb: "Bomb",
  pierce: "Piercing",
  homing: "Homing",
  rainbow: "Rainbow",
  split: "Split",
};
function plural(n, singular, many = singular + "s") {
  return n === 1 ? singular : many;
}
function describeEffect(op, n) {
  switch (op) {
    case "near":
      return "hit " + n + " nearby " + plural(n, "bubble");
    case "ring":
      return "blast " + n + " outer " + plural(n, "bubble");
    case "same":
      return "hit " + n + " matching " + plural(n, "bubble");
    case "low":
      return "hit " + n + " low " + plural(n, "bubble");
    case "ignite":
      return "plant " + n + " " + plural(n, "bomb");
    case "seed":
      return "plant " + n + " " + plural(n, "coin");
    case "chain":
      return "zap " + n + " high matching " + plural(n, "bubble");
    case "echo":
      return "hit " + n + " across the board";
    case "shell":
      return "hit " + n + " " + plural(n, "shell or shield", "shells or shields");
    case "thaw":
      return "hit " + n + " icy " + plural(n, "bubble");
    case "void":
      return "cut " + n + " high " + plural(n, "anchor");
    case "sides":
      return "hit " + n + " wall " + plural(n, "bubble");
    case "prism":
      return "plant " + n + " " + plural(n, "prism");
    case "recover":
      return "clear " + n + " " + plural(n, "miss", "misses");
    case "delay":
      return "delay incoming rows or the Guardian by up to " + n + (n === 1 ? " shot" : " shots");
    case "momentum":
      return "gain " + n + " momentum";
    case "gold":
      return "earn " + n + " gold";
    case "discount":
      return "save " + n + " gold at the next shop";
    case "harvest":
      return "earn 1 gold per dropped bubble, up to 12 gold";
    case "cushion":
      return "lose only 1 momentum";
    case "avalanche":
      return "get a bomb and delay incoming rows or the Guardian by one shot";
    case "feed":
      return "delay incoming rows";
    case "freeze":
      return "delay incoming rows 2 shots";
    case "bounty":
      return "earn 1 extra gold for every 3 gold from leftover bubbles";
    case "interest":
      return "earn 1 gold per 10 you hold, up to 8 gold";
    case "quench":
      return "clear heat and delay the Guardian by 2 shots";
    case "cool":
      return "lift the board and reset the Guardian’s surge";
    case "seedReward":
      return "get a rainbow shot and clear a miss";
    default:
      return "get " + n + " " + (ammoLabels[op] || op) + (n === 1 ? " shot" : " shots");
  }
}
export function describe(rule) {
  const [g, op, raw = 1] = rule.split(" ");
  const n = Number(raw || 1);
  const goal = goals[g] || g,
    effect = describeEffect(op, n);
  return goal + (goal.startsWith("Every") ? ", " : " to ") + effect;
}
export function challenge(id) {
  const [g, n] = guards[id];
  const goal =
    { third: "Make 3 matches in a row", bank: "Bank a match", special: "Match with special ammo" }[
      g
    ] || goals[g];
  return goal + (n === 1 ? " once" : " " + n + " times") + " during the Guardian fight, then win.";
}
export function rules(s) {
  const p = s.progression,
    list = [],
    path = pathFor(s);
  if (path) for (const rule of schools[s.hero][p.path].slice(0, p.tier)) list.push([path[0], rule]);
  for (const f of families) {
    const n = familyDepth(s.build, f);
    thresholds.forEach((k, i) => {
      if (n >= k && tracks[f.name]?.[i]) list.push([f.name, tracks[f.name][i]]);
    });
  }
  for (const [id, relic] of Object.entries(p.links)) {
    if (s.relics.includes(relic)) list.push(["Awakened", guards[id][2]]);
  }
  if (s.boss && p.prep === "tactic") list.push(guards[s.boss.id].slice(3, 5));
  return list;
}
function events(s, r) {
  const m = r.matchSize ?? r.matched,
    p = s.progression,
    heat = r.momentum?.before ?? s.momentum;
  const bombs = r.reactions?.filter((v) => v.kind === "bomb").length || 0;
  const broken = {};
  for (const b of r.removed || []) if (roles[b.guardRole]) broken[b.guardRole] = true;
  const role = { thorn: "root", forge: "vent", golem: "gear", roc: "pylon", mirror: "image" }[
    s.boss?.id
  ];
  if (r.move?.hit && role) broken[role] = true;
  return {
    ...broken,
    large: m >= 5,
    six: m >= 6,
    third: m && s.streak % 3 === 0,
    fourth: m && s.streak % 4 === 0,
    crack: r.cracked || r.cut,
    burn: bombs,
    fire: bombs >= 2,
    charge: r.reactions?.some((v) => v.kind === "charge"),
    hot: m && heat >= 7,
    full: m && heat === 10,
    hotBank: m && r.banks && heat >= 7,
    bank: m && r.banks,
    double: m && r.banks >= 2,
    exact: m === 3,
    drop: r.dropped >= 4,
    bigDrop: r.dropped >= 6,
    fall: r.dropped >= 8,
    smallDrop: r.dropped > 0 && r.dropped <= 3,
    finish: r.finish,
    special: m && r.special,
    thirdSpecial: m && r.special && p.alchemy % 3 === 0,
    colors: new Set(r.removed?.map((b) => b.color)).size >= 3,
    miss: !m,
    rich: m && s.gold >= 60,
    ward: r.wardDamage,
    counter: r.counter,
    ...(m && r.special ? { [r.special]: true } : {}),
  };
}
export function volley(s, r, pools, target, used) {
  const hit = events(s, r);
  for (const [name, rule] of rules(s)) {
    const [g, op, count] = rule.split(" "),
      n = Number(count || 1);
    if (!hit[g]) continue;
    if (pools[op]) {
      if (!pools[op].some((k) => !used.has(k))) continue;
      target(pools[op], n);
    } else if (["seed", "ignite", "prism"].includes(op)) {
      const candidates = pools.near
        .filter((k) => !used.has(k) && s.board[k]?.type === "normal" && !s.board[k].goal)
        .slice(0, n);
      if (!candidates.length) continue;
      for (const j of candidates)
        s.board[j].type = { seed: "coin", ignite: "bomb", prism: "prism" }[op];
    } else continue;
    if (!s.progression.strike) s.progression.strike = name;
  }
}
function delay(s, n, feedOnly = false) {
  if (s.boss && !feedOnly) s.boss.countdown += n;
  else if (s.feedRemaining) {
    const extra = Math.max(0, Math.min(n, 2 - s.flowDelay));
    s.feedAt += extra;
    s.flowDelay += extra;
  }
}
export function reward(s, r, ammo, counter = false) {
  const p = s.progression;
  if (!counter && r.matched && r.special) p.alchemy++;
  const hit = events(s, r),
    path = pathFor(s)?.[0];
  if (s.boss) {
    const [goal] = guards[s.boss.id];
    if (counter === (goal === "counter") && hit[goal]) p.progress++;
  }
  let technique = counter ? null : p.strike;
  for (const [name, rule] of rules(s)) {
    const [g, op, count] = rule.split(" "),
      n = Number(count || 1);
    if (counter !== (g === "counter") || !hit[g]) continue;
    switch (op) {
      case "gold":
        s.gold += n;
        break;
      case "momentum":
        s.momentum = Math.min(10, s.momentum + n);
        break;
      case "recover":
        s.shots = Math.max(0, s.shots - n);
        break;
      case "discount":
        p.discount = n;
        break;
      case "harvest":
        s.gold += Math.min(12, r.dropped);
        break;
      case "cushion":
        s.momentum = Math.max(0, r.momentum.before - 1);
        break;
      case "avalanche":
        ammo(s, "bomb");
        delay(s, 1);
        break;
      case "feed":
      case "freeze":
        delay(s, op === "freeze" ? 2 : 1, true);
        break;
      case "delay":
        delay(s, n);
        break;
      case "bounty":
        s.gold += Math.floor(r.finish.gold / 3);
        break;
      case "interest":
        r.interest = Math.min(8, Math.floor(s.gold / 10));
        s.gold += r.interest;
        break;
      case "quench":
        if (s.boss?.objective) s.boss.objective.heat = 0;
        delay(s, 2);
        break;
      case "cool":
        s.offset = Math.max(0, s.offset - 12);
        if (s.boss) s.boss.pressure = 0;
        break;
      case "seedReward":
        ammo(s, "rainbow");
        s.shots = Math.max(0, s.shots - 1);
        break;
      case "homing":
      case "pierce":
      case "bomb":
      case "rainbow":
      case "split":
        ammo(s, op, n);
        break;
      default:
        continue;
    }
    if (!technique || name === path) technique = name;
  }
  if (technique) {
    if (technique === path && !counter) p.triggers++;
    r.technique = technique;
  }
  p.strike = null;
  r.momentum.level = s.momentum;
}

export function rarity(a) {
  if (a.legendary) return "Legendary";
  if (a.requires) return a.apex ? "Apex" : "Evolution";
  return a.effects ? "Advanced" : "Basic";
}
export const relicTier = (id) =>
  ["prismchip", "hourglass", "cometstone", "giltpurse", "brassclaw"].includes(id)
    ? "Legendary"
    : ["crackbell", "owlpin", "twinmirror", "ghostlantern", "royalseal", "brightbloom"].includes(
          id
        ) || id.startsWith("guardian_")
      ? "Rare"
      : "Common";
