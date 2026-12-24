import { ROW, effectsFor, reach, wildInterval, flowExpedition } from "./engine.mjs";
import { legendary } from "./mastery.mjs";

// Camp has no live run. Never borrow the rules from a suspended game.
export const adventure = {
  mode: "expedition",
  rulesVersion: 2,
  expeditionRules: 4,
  feedRules: 1,
  flowRules: 1,
  streamRules: 1,
  openingRules: 1,
  encounterRules: 1,
  fightRules: 1,
  styleRules: 1,
  signatureUnlocked: true,
  progression: { mastery: true },
};

const triggers = {
  match: "Match",
  large: "Match 5 or more",
  huge: "Match 6 or more",
  exact: "Match exactly 3",
  bank: "Bank a match",
  multibank: "Bounce twice or more before matching",
  boss: "Match during a Guardian fight",
  third: "Every third match in a streak",
  second: "Every second match in a streak",
  streak: "From the third match in a streak",
  opening: "Match in your first 3 shots",
  edge: "Match within two columns of a wall",
  high: "Match in the top two rows",
  gold: "Match gold bubbles",
  rose: "Match rose bubbles",
  miss: "Miss",
  drop: "Drop 4 or more",
  bomb: "Trigger a bomb",
  charged: "Trigger lightning",
  clear: "Clear a board",
  bossClear: "Beat a Guardian",
  start: "Start a Guardian fight",
};
const targets = {
  adjacent: "next to the match",
  ring: "in the outer ring",
  same: "of the same color",
  other: "of other colors",
  low: "low on the board",
  high: "high on the board",
  near: "nearby",
  far: "far away",
  row: "in the same row",
  column: "in the same column",
  armor: "with armor or ice",
  shell: "with armor, chains or seals",
  ice: "covered in ice",
  special: "with special effects",
  coin: "with coins",
  charge: "charged with lightning",
};
const ammo = {
  split: "split",
  pierce: "piercing",
  rainbow: "rainbow",
  homing: "homing",
  bomb: "bomb",
};
function control(s) {
  return flowExpedition(s)
    ? "slow incoming rows or clear misses after the last pair"
    : "lift the board";
}
function benefit({ op, n, target }, s) {
  const bubbles = n === 1 ? "bubble" : "bubbles";
  switch (op) {
    case "strike":
      return "hit " + (n === 1 ? "1" : "up to " + n) + " " + bubbles + " " + targets[target];
    case "ammo":
      return "get " + n + " " + ammo[target] + (n === 1 ? " shot" : " shots");
    case "gold":
      return "earn " + n + " gold";
    case "score":
      return "score " + n + " extra points";
    case "hoard":
      return "score " + n + " points per gold you hold, up to 2,000 points";
    case "transmute":
      return (
        "turn " +
        (n === 1 ? "one" : "up to " + n) +
        " low " +
        bubbles +
        " into " +
        (target === "charge" ? "lightning" : n === 1 ? "a " + target : target + "s")
      );
    case "chargeEnergy":
      return "add " + n + " to your Special meter";
    case "delay":
    case "bossStart":
      return (
        "delay the Guardian’s " +
        (op === "bossStart" ? "first" : "next") +
        " attack by " +
        n +
        (n === 1 ? " shot" : " shots")
      );
    case "lift":
      return control(s);
    case "relief":
      return "clear " + (n === 1 ? "one" : "up to " + n) + (n === 1 ? " miss" : " misses");
  }
}
function describe(e, s, actions) {
  switch (e.op) {
    case "adapt":
      return (
        "Every " + { 3: "third", 6: "sixth", 8: "eighth" }[e.n] + " shot takes the color it hits."
      );
    case "pierceIce":
      return "Hits bypass ordinary ice.";
    case "pierceArmor":
      return "Hits bypass ordinary armor, chains and seals.";
    case "budget":
      return (
        "Allow " +
        e.n +
        (e.n === 1 ? " extra miss" : " extra misses") +
        " before a new row. These bonuses add up to 4 misses."
      );
    case "descent":
      return "Slowdown bonuses together allow up to 2 extra misses.";
    case "bossStart":
      return "Delay the Guardian’s first attack by " + e.n + (e.n === 1 ? " shot." : " shots.");
  }
  const action = actions.join(" and ");
  if (e.when === "match") return "Matches " + action + ".";
  if (e.when === "miss") return "Misses " + action + ".";
  if (["third", "second", "streak"].includes(e.when)) return triggers[e.when] + ", " + action + ".";
  return triggers[e.when] + " to " + action + ".";
}

export function effectText(item, s = adventure, level = 1) {
  const id = item.id,
    n = Math.max(1, level);
  const hit = (count, what) => "hit up to " + count + " " + what;
  const streak = "Every third match in a streak";
  const slow = control(s);
  const fight = s.fightRules,
    encounter = s.encounterRules;
  const effects = effectsFor(s, item, n);
  const groups = new Map();
  for (const e of effects) {
    if (e.op === "chargeEnergy" && s.signatureUnlocked === false) continue;
    const key = e.when;
    if (!groups.has(key)) groups.set(key, { effect: e, actions: [] });
    const action = benefit(e, s);
    if (action) groups.get(key).actions.push(action);
  }
  const base = Array.from(groups.values(), ({ effect, actions }) => describe(effect, s, actions))
    .filter(Boolean)
    .join(" ");
  switch (id) {
    case "fire":
      return fight && !s.firstPower && n > 1
        ? "Matches hit 2 neighbors. Matches of 5 or more and every third match in a streak hit up to " +
            (n + 1) +
            " instead."
        : "Matches " + hit(encounter ? n + 1 : n * 2, "neighbors.");
    case "storm":
      return fight && n > 1
        ? "Matches hit one extra bubble of that color. Bank a match or match 5 or more to hit up to " +
            n +
            " instead."
        : "Matches hit " + n + " more of that color.";
    case "bank":
      return (
        "Bank a match to hit " +
        (fight ? "up to " : "") +
        reach(s, "bank", n) +
        (reach(s, "bank", n) === 1 ? " neighbor" : " neighbors") +
        " and earn " +
        25 * n +
        " extra points."
      );
    case "void":
      return "Match 5 or more to " + hit(2 * n, "nearby bubbles.");
    case "combo":
    case "familiar": {
      const count = reach(s, id, n);
      return (
        streak + " hits " + (count === 1 ? "one low bubble." : "up to " + count + " low bubbles.")
      );
    }
    case "frost":
      return "Allow " + n + (n === 1 ? " extra miss" : " extra misses") + " before a new row.";
    case "shell":
      return "Hits bypass ordinary armor, ice, chains and seals.";
    case "anchor":
      return "Drop 4 or more to " + slow + ".";
    case "wild":
      if (s.firstPower === "wild")
        return (
          "Shots 1, 4, 7 and every third shot after that take the color they hit." +
          (n > 1 ? " The first " + n + " shots also adapt." : "") +
          (n >= 4 ? " So does every odd shot." : "") +
          (fight ? " Matching with one hits up to " + reach(s, "wild", n) + " neighbors." : "")
        );
      if (s.mode === "intro" && s.introRules === 3)
        return "The first shot and every third shot after it take the color they hit.";
      return (
        "Every " +
        { 2: "second", 3: "third", 4: "fourth", 5: "fifth" }[wildInterval(n)] +
        " shot takes the color it hits." +
        (fight ? " Matching with it hits up to " + reach(s, "wild", n) + " neighbors." : "")
      );
    case "treasure":
      return (
        "Each dropped bubble earns " +
        5 * n +
        " extra points." +
        (s.openingRules ? " Earn " + n + " gold for every 3 dropped in one shot." : "")
      );
    case "focus":
      return (
        "Each matched bubble earns " +
        3 * n +
        " extra points." +
        (s.openingRules
          ? " Exact triples hit " + n + (n === 1 ? " bubble" : " bubbles") + " above the match."
          : "")
      );
    case "inferno":
      return encounter
        ? "Matches of 5 or more and every third match in a streak hit up to 6 outer bubbles."
        : "Matches hit up to 6 outer bubbles.";
    case "tempest":
      return !encounter
        ? "Matches hit up to 4 low bubbles."
        : (s.rulesVersion >= 2
            ? "Match 5 or more, or bank a match right after another match"
            : "Bank a match or match 5 or more") + " to hit one bubble of each other color.";
    case "firestorm":
      return !encounter
        ? "Matches hit up to 7 nearby bubbles."
        : s.rulesVersion >= 2
          ? "Matches of 5 or more hit up to 7 nearby bubbles. So does every match from the third in a streak."
          : "Every second match in a streak hits up to 7 nearby bubbles.";
    case "glacier":
      return (
        (encounter
          ? (fight ? "Exact triples and matches of 5 or more" : "Matches of 5 or more") +
            " hit up to 4 bubbles in a row above the match. "
          : "") +
        "Match 5 or more to " +
        slow +
        "."
      );
    case "starfall":
      return !encounter
        ? "Bank a match to hit up to 5 low bubbles."
        : "Bank a match to hit up to 3 low bubbles. Double banks hit up to 5 low bubbles" +
            (fight ? " and 4 high ones." : ".");
    case "eclipse":
      return "Match 5 or more to hit up to 4 nearby bubbles.";
    case "legend_phoenix":
      return streak + " hits up to 18 outer bubbles.";
    case "legend_prism":
      return "Every third shot takes the color it hits. Prisms hit up to 6 neighbors.";
    case "legend_thunder":
      return "Matches hit up to 3 more bubbles than you matched, all of that color. Lightning hits every bubble of its color.";
    case "legend_time":
      return "Match 5 or more to clear up to 2 misses.";
    case "legend_gravity":
      return "Bank a match to hit up to 8 bubbles at or above the impact.";
    case "legend_mirror":
      return "Bank a match to hit up to 9 bubbles on the opposite side.";
    case "legend_familiar":
      return "Drop 4 or more to get a homing shot and a rainbow shot.";
    case "legend_nova":
      return (
        "Every " +
        (encounter ? "fourth" : "sixth") +
        " match in a streak hits up to 24 nearby bubbles."
      );
    case "icebell":
      return "Allow one extra miss before a new row. Other slowdown bonuses can raise the total to 2.";
    case "bounty":
    case "wardenkey":
      if (s.streamRules)
        return (
          "Enter the Guardian stage to " + effects.map((e) => benefit(e, s)).join(" and ") + "."
        );
      break;
    case "lullaby":
      if (s.streamRules)
        return (
          "Get " +
          n +
          (n === 1 ? " extra shot" : " extra shots") +
          " between row pairs. After the last pair, allow " +
          n +
          (n === 1 ? " extra miss." : " extra misses.")
        );
      break;
    case "flare":
      if (s.styleRules)
        return (
          "Match 5 or more to hit " +
          (fight ? "up to " : "") +
          reach(s, "flare", n) +
          (reach(s, "flare", n) === 1 ? " bubble" : " bubbles") +
          " up each diagonal."
        );
      break;
    case "prospect":
      if (s.styleRules) return base + " Match gold bubbles to create a coin if none remain.";
      break;
    case "trickster":
      if (s.styleRules) return base + " So does the shot after a bank match.";
      break;
    case "deepfreeze":
      if (s.styleRules)
        return (
          "Guardian descents move the board down about " +
          Math.round((1 - (3 * n) / ROW) * 100) +
          "% of a row. Slowdown bonuses also allow up to 2 extra misses in total."
        );
      break;
    case "jackpot":
      if (s.openingRules)
        return (
          base +
          " That match also creates " +
          (n === 1 ? "one" : "up to " + n) +
          (n === 1 ? " coin." : " coins.")
        );
      break;
    case "precision":
      return (
        "Exact triples earn " +
        2 * n +
        " gold and hit " +
        (fight ? "up to " : "") +
        effects[0].n +
        (effects[0].n === 1 ? " bubble" : " bubbles") +
        " in the same column." +
        (fight
          ? " They also hit " +
            (n === 1 ? "one" : "up to " + n) +
            (n === 1 ? " Guardian target." : " Guardian targets.")
          : "") +
        (encounter && s.build?.mint ? " With Mint, they also give you a piercing shot." : "")
      );
    case "doublebank":
      if (fight)
        return (
          "Bank a match to hit " +
          "up to " +
          effects[0].n +
          " low bubbles. Bounce twice or more to hit up to " +
          2 * n +
          " more."
        );
      break;
    case "darkmatter":
      return (
        "Match 5 or more to hit up to " +
        2 * n +
        " bubbles with armor or ice." +
        (fight
          ? " If none are left, hit up to " +
            reach(s, "darkmatter", n) +
            " in the same column instead."
          : "") +
        " Drop 4 or more to hit up to " +
        2 * n +
        " nearby bubbles."
      );
    case "glacierstep":
      if (fight)
        return (
          base +
          (flowExpedition(s)
            ? " With no misses, slow incoming rows instead."
            : " With no misses, lift the board instead.")
        );
      break;
    case "blastsmith":
      if (fight) return base + " Exact triples plant a bomb if none remain.";
      break;
    case "lightningrod":
      if (fight) return base + " Exact triples plant lightning if none remain.";
      break;
    case "firefly":
      if (fight)
        return (
          "Your second match in a streak plants " +
          n +
          (n === 1 ? " charge" : " charges") +
          " if none remain. " +
          base
        );
      break;
    case "magma":
      if (fight)
        return (
          base +
          " Also hit " +
          (n === 1 ? "one bubble" : "up to " + n + " bubbles") +
          " with chains or seals."
        );
      break;
    case "icepick":
      if (fight)
        return (
          base +
          " Exact triples hit ice or armor." +
          (s.build?.shell ? " With no shells cracked, triples also " + slow + "." : "")
        );
      break;
    case "mint":
      if (fight)
        return (
          base +
          " " +
          streak +
          " against a Guardian gives you a rainbow shot." +
          (s.build?.precision
            ? " With Precision, exact triples also give you a piercing shot."
            : "")
        );
      break;
    case "patron":
      if (fight)
        return (
          base +
          " Your first match against a Guardian gives you " +
          n +
          (n === 1 ? " piercing shot." : " piercing shots.")
        );
      break;
    case "moonprism":
      if (fight) return base + " Exact triples can plant a prism opposite the shot.";
      break;
    case "victory":
      if (encounter)
        return (
          base +
          " Do a Guardian’s move to clear " +
          (n === 1 ? "one" : "up to " + n) +
          (n === 1 ? " miss." : " misses.")
        );
      break;
    case "blackstar":
      if (encounter) return base + " Drop 4 or more to get a bomb.";
      break;
    case "goldenempire":
      if (encounter) return base + " Drop 4 or more to get a rainbow shot.";
      break;
    case "wintercrown":
      if (encounter)
        return (
          "Crack a shell or match at least 5 to " +
          slow +
          "." +
          (fight ? " Cracks also hit up to 5 bubbles in adjacent columns." : "") +
          " Slowdown bonuses together allow up to 2 extra misses."
        );
      break;
  }
  return [base || item.desc, s.progression?.mastery && legendary[id]].filter(Boolean).join(" ");
}

const plain = (text) =>
  text
    .replace(/slow incoming rows or clear misses after the last pair/g, "slow the rows")
    .replace(/between row pairs/g, "before new rows")
    .replace(/ and earn \d+ extra points/g, "")
    .replace(/(bubbles?) (low|high) on the board/g, "$2 $1")
    .replace(/^Exact triples (?!and\b)(?:can )?/, "Match exactly 3 to ");
const sentences = (text) => text.match(/[^.!?]+[.!?]+/g)?.map((v) => v.trim()) || [text];
const lastNumber = (text) => text.match(/(\d+)(?!.*\d)/)?.[1];
// These open with a clause the player already has, so the new part needs its own words.
const upgraded = {
  fire: (n) => "Big matches and streaks hit up to " + n + " neighbors.",
  storm: (n) => "Bank shots and big matches hit up to " + n + " more of that color.",
  deepfreeze: () => "The Guardian pushes the board down less.",
};

// One line for a choice card. Keep the first effect, or the part a new level changes.
// The full rule always comes from effectText, so the numbers match.
export function shortText(item, s = adventure, level = 1) {
  const text = shortLine(item, s, level);
  // The same line at the level below would hide what this level adds.
  return level > 1 && !item.legendary && !item.requires && text === shortLine(item, s, level - 1)
    ? text.replace(/slow the rows/, "slow the rows more").replace(/down less/, "down even less")
    : text;
}
function shortLine(item, s, level) {
  const full = effectText(item, s, level),
    all = sentences(full);
  const special = upgraded[item.id];
  if (special && (/ instead\.$/.test(full) || item.id === "deepfreeze"))
    return special(lastNumber(full));
  if (all.length === 1) return plain(full);
  const before = level > 1 ? sentences(effectText(item, s, level - 1)) : [];
  // Points never change what a shot does. A line that leans on another can't stand alone.
  const useful = all.filter(
    (v, i) => !i || !/^(That|They|It|So|These|Also|If|With|Slowdown|Cracks)\b/.test(v)
  );
  const picks = useful.filter((v) => !/extra points|score \d+/.test(v));
  const from = picks.length ? picks : useful;
  return plain(from.find((v) => level > 1 && !before.includes(v)) || from[0]);
}
