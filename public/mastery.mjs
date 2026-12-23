// Snapshot combat and route rules per expedition so older saves keep their effects.
import { moveLocked } from "./guardian-moves.mjs";
import { affinity, familyDepth, familyOf, pathFor } from "./progression.mjs";

export const fresh = () => ({
  hits: 0,
  stages: [],
  counts: {},
  routes: [],
  echo: false,
  fall: false,
  shield: false,
  guard: false,
});
export const moves = {
  ember: [
    "Match 5 or more to hit 2 bubbles in the outer ring",
    "Every third match in a streak plants a bomb",
    "Bank a match to plant a bomb on the opposite side",
  ],
  lumi: [
    "Every third match in a streak hits up to 4 low bubbles and plants a prism",
    "Exact triples hit 2 bubbles in the same column. Crack a shell to hit up to 4 instead",
    "Match 5 or more to turn up to 2 low bubbles into prisms",
  ],
  volt: [
    "Match 5 or more to hit 2 high bubbles of that color",
    "Bank a match to hit a bubble on the far wall",
    "Match exactly 3 to hit the lowest bubble on each side",
  ],
  pip: [
    "Bank a match to hit a high bubble",
    "Your first match and exact triples hit up to 4 in the same column",
    "Match 5 or more to hit up to 2 high bubbles on the opposite side",
  ],
  moss: [
    "Every third match in a streak plants a magnet",
    "Hit 2 high bubbles on your first match and on the next match after dropping 4 or more",
    "Match exactly 3 to turn up to 2 low bubbles into coins",
  ],
  nyx: [
    "Hit up to 5 bubbles of the lowest bubble’s color on your first match and after dropping 4 or more",
    "Match 5 or more to hit 2 outer bubbles above the match",
    "Bank a match to hit up to 3 bubbles in the opposite column",
  ],
  tansy: [
    "Your first match and exact triples plant up to 2 prisms. Wild matches hit up to 2 prisms",
    "Every third match in a streak plants lightning. Wild matches hit a charge or 2 bubbles of the same color",
    "Bank a match to turn up to 3 edge bubbles into coins",
  ],
  rook: [
    "Bank a match to hit 2 bubbles in the opposite column",
    "Your first match and exact triples hit up to 9 bubbles in the same row or the row above",
    "Every third match in a streak hits up to 3 shells",
  ],
};
export const goals = {
  ember: [
    ["Match 6 or more", (r) => r.matched >= 6],
    ["Detonate a board bomb", (r) => r.reactions?.some((b) => b.kind === "bomb")],
    ["Bank a match", bank],
  ],
  lumi: [
    ["Match at least 3 on every third match in a streak", streak],
    ["Crack a shell", (r) => r.cracked > 0 || !!r.cut],
    ["Match 5 or more", (r) => r.matched >= 5],
  ],
  volt: [
    ["Match 5 or more", (r) => r.matched >= 5],
    ["Match 4 or more on a bank shot", (r) => r.banks && r.matched >= 4],
    ["Match exactly 3", triple],
  ],
  pip: [
    ["Bank a match", (r) => r.banks > 0 && r.matched >= 2],
    ["Match exactly 3", triple],
    ["Match 5 or more", (r) => r.matched >= 5],
  ],
  moss: [
    ["Match at least 3 on every third match in a streak", streak],
    ["Drop 4 or more", drop],
    ["Match exactly 3", triple],
  ],
  nyx: [
    ["Drop 4 or more", drop],
    ["Match 6 or more", (r) => r.matched >= 6],
    ["Bank a match", bank],
  ],
  tansy: [
    ["Match exactly 3", triple],
    ["Match at least 3 on every third match in a streak", streak],
    ["Bank a match", bank],
  ],
  rook: [
    ["Bank a match", bank],
    ["Match exactly 3", triple],
    ["Match at least 3 on every third match in a streak", streak],
  ],
};
function streak(r, s) {
  return r.matched >= 3 && s.streak > 0 && s.streak % 3 === 0;
}
function triple(r) {
  return r.matched === 3;
}
function drop(r) {
  return r.dropped >= 4;
}
function bank(r) {
  return r.banks > 0 && r.matched >= 3;
}

// One suggested recipe and one guardian blueprint for each path. Crafted relics
// work immediately. Awakening adds its own independent effect.
export const pairings = {
  ember: [
    ["inferno", "forge", "bomb"],
    ["solarflare", "roc", "split"],
    ["pinballnova", "golem", "bomb"],
  ],
  lumi: [
    ["glacier", "snow", "rainbow"],
    ["wintercrown", "kraken", "pierce"],
    ["moonprism", "mirror", "rainbow"],
  ],
  volt: [
    ["tempest", "roc", "split"],
    ["starfall", "manta", "homing"],
    ["firestorm", "dragon", "split"],
  ],
  pip: [
    ["starfall", "manta", "split"],
    ["moonprism", "mirror", "pierce"],
    ["wildgrove", "thorn", "homing"],
  ],
  moss: [
    ["wildgrove", "thorn", "homing"],
    ["blackstar", "thorn", "bomb"],
    ["solarflare", "roc", "split"],
  ],
  nyx: [
    ["eclipse", "sorcerer", "pierce"],
    ["blackstar", "forge", "bomb"],
    ["starfall", "manta", "pierce"],
  ],
  tansy: [
    ["moonprism", "mirror", "rainbow"],
    ["firestorm", "dragon", "split"],
    ["solarflare", "roc", "split"],
  ],
  rook: [
    ["pinballnova", "golem", "homing"],
    ["glacier", "kraken", "pierce"],
    ["inferno", "forge", "bomb"],
  ],
};
export const pairing = (s) => pairings[s.hero]?.[s.progression?.path];
export const capstones = {
  pyro: "Bomb shots hit up to 3 bombs on the board. End a match at full momentum to protect your next miss.",
  volt: "Bank matches hit up to 3 shells, or 3 low bubbles in a Guardian fight.",
  ricochet:
    "Double-bank matches hit the opposite column. Exact triples hit a high bubble in the same column.",
  gravity:
    "Drop 6 or more to hit 4 high bubbles on your next match. Every third match in a streak removes up to 4 ordinary shells or delays a Guardian attack by one shot. Every fourth hits 3 low bubbles.",
  prism: "Rainbow matches turn up to 3 nearby shells into prisms.",
  fortune: "With at least 40 gold, bank matches turn up to 3 nearby bubbles into coins.",
};
export const legendary = {
  prismchip: "Rainbow matches charge your next match with an outer blast.",
  hourglass:
    "Your first miss each stage doesn’t count. It delays incoming rows by up to 2 shots or a Guardian attack by 2 shots.",
  cometstone:
    "Bank matches hit up to 6 bubbles on the opposite wall. Double banks can hit both walls.",
  giltpurse: "Earn at least 10 gold from leftover bubbles to get 6 gold and a free reroll.",
  brassclaw: "Piercing matches hit up to 27 shells in the same and adjacent columns.",
};
export const awakenings = {
  thorn: "Drop 4 or more to cut a high anchor on your next match.",
  kraken: "Land a bubble without matching to hit 3 low bubbles on your next match.",
  snow: "Match exactly 3 twice in a row to hit up to 4 icy bubbles.",
  dragon: "Double-bank matches hit up to 4 shells.",
  forge: "Guardian counters charge your next match with an outer blast.",
  golem: "Every third match in a streak hits up to 2 exposed gears or shells.",
  manta: "Double-bank matches hit up to 4 bubbles on the opposite wall.",
  roc: "Match with special ammo to hit up to 3 charged bubbles, or 3 low bubbles in a Guardian fight.",
  mirror: "Match exactly 3 to hit up to 4 bubbles in the opposite column on your next match.",
  sorcerer:
    "Clear at least 3 colors in one shot to turn up to 3 neighbors into prisms on your next match.",
};
// Route rewards apply cleanly and immediately — no hidden cross-stage carry-forward coupons.
export const routes = {
  trail: "Standard board. Earn 8 gold.",
  shop: "Spend gold on powers, relics, ammo, or color removal.",
  treasury: "Double the gold from leftover bubbles. Rows arrive sooner.",
  workshop: "Upgrade a combo ingredient for free. Rows arrive one shot sooner.",
  sanctuary:
    "Get full momentum, a rainbow shot and protection from your first Guardian miss. Rows arrive one shot sooner.",
  cache: "Pick a relic. Rows arrive one shot sooner.",
  mystery: "Get a mystery encounter and a free reroll.",
  elite:
    "Face armor and earlier rows for a relic. The Guardian’s first attack comes one shot later.",
};
export function visit(s, id) {
  const m = s.progression.mastery;
  m.routes.push(id);
  if (id === "mystery") s.rerolls++;
}
export function gate(s) {
  const m = s.progression.mastery;
  m.guard = m.routes.includes("sanctuary");
  // An Elite route is a risk, so it no longer buys time against the Guardian.
  if (!s.paceRules) s.boss.countdown += m.routes.filter((id) => id === "elite").length;
}
export function tally(m, name) {
  m.counts[name] = (m.counts[name] || 0) + 1;
}
const active = (s, id) => familyDepth(s.build, familyOf(id)) >= 5;
const holds = (s, id) => s.relics.includes(id);
const awake = (s, id) => holds(s, s.progression.links[id]);
export function masteryText(s) {
  const p = s.progression,
    m = p?.mastery;
  if (!m || !pathFor(s)) return "";
  const f = affinity(s.hero, p.path);
  return (
    goals[s.hero][p.path][0] +
    ": " +
    Math.min(m.hits, 3) +
    "/3 shots · " +
    Math.min(m.stages.length, 2) +
    "/2 stages · " +
    Math.min(familyDepth(s.build, f), 3) +
    "/3 " +
    f.name
  );
}
// Use the engine's strike queue for every hit so armor, wards, detachment,
// scoring and the survivor conversion are resolved exactly once.
export function strike(s, r, pools, target, used, col) {
  const m = s.progression.mastery,
    b = (k) => s.board[k],
    live = (k) => b(k) && !used.has(k);
  const { low, ring, echo, shell, near, thaw, sides } = pools,
    high = low.slice().reverse();
  const hit = (label, keys, n) => {
    const list = keys.filter(live).slice(0, n);
    if (!list.length) return;
    target(list, list.length);
    tally(m, label);
  };
  const paint = (label, keys, type, n) => {
    const list = keys.filter((k) => live(k) && !b(k).goal).slice(0, n);
    for (const k of list) b(k).type = type;
    if (list.length) tally(m, label);
  };
  const banked = r.banks > 0,
    double = r.banks >= 2,
    third = s.streak % 3 === 0;
  // A path changes the shape of a shot even before its ammo reward is due.
  // All follow-ups use the shared strike queue, so shells and wards still count once.
  if (s.styleRules === 1 && r.matched >= 2 && pathFor(s)) {
    const label = pathFor(s)[0],
      clean = (keys) => keys.filter((k) => live(k) && !b(k).goal && b(k).type === "normal");
    const precise = !m.opened || triple(r);
    m.opened = true;
    switch (s.hero + "-" + s.progression.path) {
      case "ember-2":
        if (banked)
          paint(
            label,
            clean(low).filter((k) => (col < 4 ? b(k).c > 4 : b(k).c < 4)),
            "bomb",
            1
          );
        break;
      case "lumi-2":
        if (r.matched >= 5) paint(label, clean(low), "prism", 2);
        break;
      case "volt-2":
        if (triple(r)) {
          const sides = [
            low.find((k) => live(k) && b(k).c < 4),
            low.find((k) => live(k) && b(k).c > 4),
          ];
          hit(label, sides.filter(Boolean), 2);
        }
        break;
      case "pip-2":
        if (r.matched >= 5)
          hit(
            label,
            high.filter((k) => (col < 4 ? b(k).c > 4 : b(k).c < 4)),
            2
          );
        break;
      case "moss-2":
        if (triple(r)) paint(label, clean(low), "coin", 2);
        break;
      case "nyx-2":
        if (banked)
          hit(
            label,
            low.filter((k) => b(k).c === 8 - (b(k).r % 2) - col),
            3
          );
        break;
      case "tansy-2":
        if (banked) paint(label, clean(sides), "coin", 3);
        break;
      case "rook-2":
        if (third) hit(label, shell, 3);
        break;
      case "ember-0":
        if (r.matched >= 5) hit(label, ring, 2);
        break;
      case "ember-1":
        if (third) paint(label, clean(ring), "bomb", 1);
        break;
      case "lumi-0":
        if (third) {
          // Clear across the low edge, leaving a matching bridge for the next shot.
          if (s.encounterRules) {
            const targets = low.filter(live).slice(0, 4);
            if (targets.length) target(targets, targets.length);
            const bridge = clean(low)[0];
            if (bridge) b(bridge).type = "prism";
            if (targets.length || bridge) tally(m, label);
          } else paint(label, clean(low), "prism", 1);
        }
        break;
      case "lumi-1":
        if (s.fightRules && !r.cracked && triple(r)) {
          // Precision provides a line on boards with no exposed armor.
          hit(
            label,
            high.filter((k) => b(k).c === col),
            2
          );
        }
        if (r.cracked) {
          const spine = high.filter((k) => b(k).c === col);
          if (s.encounterRules) hit(label, [...new Set(spine.concat(shell, near))], 4);
          else hit(label, shell.concat(spine, near), 1);
        }
        break;
      case "volt-0":
        if (r.matched >= 5) hit(label, pools.chain, 2);
        break;
      case "volt-1":
        if (banked)
          hit(
            label,
            sides.filter((k) => (col < 4 ? b(k).c > 4 : b(k).c < 4)),
            1
          );
        break;
      case "pip-0":
        if (banked)
          hit(
            label,
            high.filter((k) => Math.abs(b(k).c - col) <= 1),
            1
          );
        break;
      case "pip-1":
        if (precise)
          hit(
            label,
            high.filter((k) => b(k).c === col),
            s.encounterRules ? 4 : 1
          );
        break;
      case "moss-0":
        if (third) {
          const seeds = clean(near);
          if (s.fightRules && s.build.wildgrove) {
            const root = seeds[0];
            if (root)
              for (const k of clean(low)
                .filter((k) => Math.abs(b(k).c - b(root).c) <= 1)
                .slice(0, 4))
                b(k).color = b(root).color;
          }
          paint(label, seeds, "magnet", 1);
        }
        break;
      case "moss-1":
        if (m.canopy) {
          hit(
            label,
            high.filter((k) => Math.abs(b(k).c - col) <= 1),
            2
          );
          m.canopy = false;
        }
        break;
      case "nyx-0":
        if (m.undertow) {
          // Pull an entire low pocket into reach after a drop.
          const tail = low.find(live);
          if (s.fightRules && tail)
            hit(
              label,
              low.filter((k) => b(k).color === b(tail).color),
              5
            );
          else hit(label, low, 3);
          m.undertow = false;
        }
        break;
      case "nyx-1":
        if (r.matched >= 5)
          hit(
            label,
            ring.filter((k) => b(k).r < r.row),
            2
          );
        break;
      case "tansy-0":
        if (precise)
          paint(label, clean([...new Set(near.concat(ring))]), "prism", s.encounterRules ? 2 : 1);
        break;
      case "tansy-1":
        if (third) paint(label, clean(low), "charge", 1);
        break;
      case "rook-0":
        if (banked) hit(label, echo, 2);
        break;
      case "rook-1":
        if (precise) {
          const row = [r.row, r.row - 1].find((i) => low.some((k) => live(k) && b(k).r === i));
          hit(
            label,
            low.filter((k) => b(k).r === row),
            s.encounterRules ? 9 : 2
          );
        }
        break;
    }
  }
  if (m.echo) {
    hit("Echo blast", ring, 6);
    m.echo = false;
  }
  if (m.fall && active(s, "gravity")) {
    hit("Gravity", high, 4);
    m.fall = false;
  }
  if (m.anchor) {
    hit("Root Heart", high, 1);
    m.anchor = false;
  }
  if (m.tide) {
    hit("Tide Pearl", low, 3);
    m.tide = false;
  }
  if (m.shell) {
    hit("Royal Shell", shell, 3);
    m.shell = false;
  }
  if (m.mirror) {
    hit("Mirror Shard", echo, 4);
    m.mirror = false;
  }
  if (m.prism) {
    paint(
      "Void Prism",
      near.filter((k) => b(k)?.type === "normal"),
      "prism",
      3
    );
    m.prism = false;
  }
  if (active(s, "pyro") && r.special === "bomb")
    hit(
      "Pyro",
      low.filter((k) => b(k).type === "bomb"),
      3
    );
  if (active(s, "ricochet") && double) hit("Ricochet", echo, 18);
  if (active(s, "ricochet") && triple(r))
    hit(
      "Ricochet",
      high.filter((k) => b(k).c === col),
      1
    );
  if (active(s, "prism") && r.special === "rainbow")
    paint(
      "Prism",
      near.filter((k) => shell.includes(k)),
      "prism",
      3
    );
  if (active(s, "gravity") && s.streak % 4 === 0) hit("Gravity", low, 3);
  if (active(s, "gravity") && third) {
    if (s.boss) {
      s.boss.countdown++;
      tally(m, "Gravity");
    } else paint("Gravity", shell, "normal", 4);
  }
  if (active(s, "fortune") && banked && s.gold >= 40)
    paint(
      "Fortune",
      near.filter((k) => b(k)?.type === "normal"),
      "coin",
      3
    );
  if (active(s, "volt") && banked)
    hit("Volt", s.boss?.move ? low : s.boss ? low.filter((k) => b(k).goal === "seals") : shell, 3);
  if (holds(s, "cometstone") && banked)
    hit(
      "Comet Stone",
      sides.filter((k) => double || (col < 4 ? b(k).c > 0 : b(k).c === 0)),
      6
    );
  if (holds(s, "brassclaw") && r.special === "pierce")
    hit(
      "Brass Claw",
      shell.filter((k) => Math.abs(b(k).c - col) <= 1),
      27
    );
  if (awake(s, "snow") && m.triple && triple(r)) hit("Thaw Stone", thaw, 4);
  if (awake(s, "dragon") && double) hit("Frost Wing", shell, 4);
  if (awake(s, "golem") && third) {
    const gears = low.filter(
      (k) =>
        (b(k).guardRole === "gear" && b(k).guardBand === s.boss?.objective?.active) ||
        (b(k).move === "gear" && !moveLocked(s, b(k)))
    );
    hit("Gear Relay", gears.length ? gears : shell, 2);
  }
  if (awake(s, "manta") && double)
    hit(
      "Gale Fin",
      high.filter((k) => (col < 4 ? b(k).c === 8 - (b(k).r % 2) : b(k).c === 0)),
      4
    );
  if (awake(s, "roc") && r.special)
    hit(
      "Storm Pylon",
      low.filter((k) => b(k).type === "charge" || b(k).guardRole === "pylon" || s.boss?.move),
      3
    );
}
// Refund before a miss can force a new row.
export function protect(s, r) {
  const m = s.progression.mastery;
  if (r.matched) return;
  const clock = holds(s, "hourglass") && m.clock !== s.wave + ":" + s.boss?.id;
  if (!clock && !m.guard && !(m.shield && active(s, "pyro"))) return;
  s.shots = Math.max(0, s.shots - 1);
  if (clock) {
    m.clock = s.wave + ":" + s.boss?.id;
    if (s.boss) s.boss.countdown += 2;
    else if (s.feedRemaining) {
      const n = Math.max(0, 2 - s.flowDelay);
      s.feedAt += n;
      s.flowDelay += n;
    }
    r.protectedBy = "Hourglass";
  } else if (m.guard) {
    m.guard = false;
    r.protectedBy = "Sanctuary";
  } else {
    m.shield = false;
    r.protectedBy = "Pyro";
  }
  tally(m, r.protectedBy);
}
export function resolve(s, r, ammo) {
  const p = s.progression,
    m = p.mastery;
  if (r.protectedBy === "Pyro") s.momentum = r.momentum.level = 10;
  if (r.protectedBy) r.technique = r.protectedBy + " · Miss protected";
  if (r.matched && s.momentum === 10 && active(s, "pyro")) m.shield = true;
  if ((s.rulesVersion >= 2 || s.styleRules === 1) && drop(r)) {
    if (s.hero === "moss" && p.path === 1) m.canopy = true;
    if (s.hero === "nyx" && p.path === 0) m.undertow = true;
  }
  if (drop(r) && awake(s, "thorn")) m.anchor = true;
  if (r.cracked && awake(s, "slime")) m.shell = true;
  if (!r.matched && !r.special && awake(s, "kraken")) m.tide = true;
  const match = r.matchSize != null ? { ...r, matched: r.matchSize } : r;
  if (triple(match) && awake(s, "mirror")) m.mirror = true;
  if (awake(s, "sorcerer") && new Set(r.removed.map((b) => b.color)).size >= 3) m.prism = true;
  if (r.special === "rainbow" && r.matched && holds(s, "prismchip")) m.echo = true;
  if (r.dropped >= 6 && active(s, "gravity")) m.fall = true;
  if (r.finish?.gold >= 10 && holds(s, "giltpurse")) {
    s.gold += 6;
    s.rerolls++;
    tally(m, "Gilt Purse");
  }
  m.triple = triple(match);
  if (!pathFor(s) || !goals[s.hero][p.path][1](match, s)) return;
  m.hits++;
  if (!m.stages.includes(s.wave)) m.stages.push(s.wave);
  const [evolution, guardian, shot] = pairing(s);
  if (!s.build[evolution] || !holds(s, p.partner)) return;
  ammo(s, shot);
  tally(m, "Path combo");
  if (awake(s, guardian)) {
    if (s.boss) s.boss.countdown++;
    else s.shots = Math.max(0, s.shots - 1);
  }
  r.technique = pathFor(s)[0] + " · " + shot + " combo";
}
export function interrupt(s) {
  if (awake(s, "forge")) s.progression.mastery.echo = true;
}
export function price(s, id) {
  const p = s.progression;
  return {
    ...(p.deep ? { tactic: p.crests.includes(s.boss.id) ? 8 : 16 } : {}),
    reserve: 0,
    overcharge: 0,
    pierce: 12,
    ward: 18,
    charge: 20,
  }[id];
}
