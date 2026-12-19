// Snapshot combat and route rules per expedition so older saves keep their effects.
import { affinity, depth, disciplines, pathFor } from "./progression.mjs";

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
  ember: ["Match 5+ to blast the outer ring", "Every third match plants a bomb"],
  lumi: [
    "Every third match sweeps low bubbles and leaves a prism",
    "Triples cut up the column. Break a shell for a deeper cut",
  ],
  volt: ["Match 5+ to strike high bubbles of that color", "Bank to hit the far wall"],
  pip: ["Bank to cut a high support", "First match and triples cut down the column"],
  moss: [
    "Every third match plants a magnet",
    "Cut high supports on your first match and after dropping 4+",
  ],
  nyx: [
    "Pull the lowest color on your first match and after dropping 4+",
    "Match 5+ to blast upward",
  ],
  tansy: [
    "Triples plant prisms. Wild shots burst them",
    "Every third match plants lightning. Wild shots discharge it",
  ],
  rook: ["Bank to hit the reflected column", "First match and triples sweep along the row"],
};
export const goals = {
  ember: [
    ["Match six or more", (r) => r.matched >= 6],
    ["Detonate a board bomb", (r) => r.reactions?.some((b) => b.kind === "bomb")],
  ],
  lumi: [
    ["Make three straight matches", streak],
    ["Crack ice or armor", (r) => r.cracked > 0 || !!r.cut],
  ],
  volt: [
    ["Match five or more", (r) => r.matched >= 5],
    ["Bank a match of four or more", (r) => r.banks && r.matched >= 4],
  ],
  pip: [
    ["Bank a match", (r) => r.banks > 0 && r.matched >= 2],
    ["Match exactly three", triple],
  ],
  moss: [
    ["Make three straight matches", streak],
    ["Drop four or more", drop],
  ],
  nyx: [
    ["Drop four or more", drop],
    ["Match six or more", (r) => r.matched >= 6],
  ],
  tansy: [
    ["Match exactly three", triple],
    ["Make three straight matches", streak],
  ],
  rook: [
    ["Bank a match", bank],
    ["Match exactly three", triple],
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
  ],
  lumi: [
    ["glacier", "snow", "rainbow"],
    ["wintercrown", "slime", "pierce"],
  ],
  volt: [
    ["tempest", "roc", "split"],
    ["starfall", "manta", "homing"],
  ],
  pip: [
    ["starfall", "manta", "split"],
    ["moonprism", "mirror", "pierce"],
  ],
  moss: [
    ["wildgrove", "thorn", "homing"],
    ["blackstar", "thorn", "bomb"],
  ],
  nyx: [
    ["eclipse", "sorcerer", "pierce"],
    ["blackstar", "forge", "bomb"],
  ],
  tansy: [
    ["moonprism", "mirror", "rainbow"],
    ["firestorm", "dragon", "split"],
  ],
  rook: [
    ["pinballnova", "golem", "homing"],
    ["glacier", "slime", "pierce"],
  ],
};
export const pairing = (s) => pairings[s.hero]?.[s.progression?.path];
export const capstones = {
  Demolition: "Bomb matches detonate up to three more bombs anywhere on the board.",
  Trickshot: "Double banks also sweep the opposite column.",
  Precision: "Exact triples strike the anchor above your shot, even behind other colors.",
  Momentum: "A match at full momentum protects your next miss and restores full momentum.",
  Cascade: "Drop six to prime the next match to sever four high anchors.",
  Alchemy: "Rainbow matches turn up to three nearby shells into prisms.",
  Summoner: "Every fourth consecutive match sends a second strike at three low targets.",
  Control: "Every third straight match strips up to four exposed shells or delays the guardian.",
  Treasure:
    "With at least 60 gold, a banked match turns up to three neighboring bubbles into coins.",
  "Guardian hunter":
    "Banked matches strike up to three objective wards, or armored targets outside duels.",
};
export const legendary = {
  prismchip: "A rainbow match turns the next match into a second-ring blast.",
  hourglass: "Your first miss on each board is refunded and delays pressure by two shots.",
  cometstone: "A banked match sweeps the far wall. Double banks sweep both walls.",
  giltpurse:
    "Earning 10+ finish gold grants a free choice of a missing recipe rank at the next merchant.",
  brassclaw: "A piercing match strikes every shell in its column and both adjacent columns.",
};
export const awakenings = {
  thorn: "Drops of four or more cut the next match’s highest anchor.",
  slime: "Cracking a shell primes a burst that hits three more shells on your next match.",
  snow: "Consecutive triples thaw up to four icy targets.",
  dragon: "Double banks sweep up to four frozen or armored targets.",
  forge: "Interrupting a guardian charges a second-ring blast on the next match.",
  golem: "Every third consecutive match targets the exposed gear group or two armored targets.",
  manta: "Double banks strike the opposite wall from the top down.",
  roc: "Special matches hit up to three charged bubbles or pylons.",
  mirror: "A triple stores a mirrored column strike for the next match.",
  sorcerer: "Clearing three colors primes a prism conversion on the next match.",
};
export const routes = {
  trail: "Carry a 3 gold stock discount into the next shop.",
  shop: "The merchant skips the next crossing. Save gold for the guardian.",
  treasury: "Carry half your base finish gold, rounded down, as a guardian preparation discount.",
  workshop: "Keep a free lesson for the next shop.",
  sanctuary: "Start each guardian with a protected miss.",
  cache: "The next merchant stocks an extra rare relic.",
  mystery: "Gain a free upgrade reroll for this expedition.",
  elite: "Win a rare relic and delay each guardian’s opening attack by one shot.",
};
export function visit(s, id) {
  const m = s.progression.mastery;
  m.routes.push(id);
  if (id === "mystery") s.rerolls++;
  if (id === "workshop") m.lesson = true;
  if (id === "cache") m.rare = true;
  if (id === "trail") m.coupon = 3;
}
export function gate(s) {
  const m = s.progression.mastery;
  if (m.coupon) {
    m.discount = (m.discount || 0) + m.coupon;
    m.coupon = 0;
  }
  if (m.rare) {
    m.discount = (m.discount || 0) + 4;
    m.rare = false;
  }
  if (m.lesson) {
    m.discount = (m.discount || 0) + 5;
    m.lesson = false;
  }
  m.guard = m.routes.includes("sanctuary");
  s.boss.countdown += m.routes.filter((id) => id === "elite").length;
}
export function tally(m, name) {
  m.counts[name] = (m.counts[name] || 0) + 1;
}
const active = (s, name) =>
  depth(
    s.build,
    disciplines.find((d) => d.name === name)
  ) >= 5;
const holds = (s, id) => s.relics.includes(id);
const awake = (s, id) => holds(s, s.progression.links[id]);
export function masteryText(s) {
  const p = s.progression,
    m = p?.mastery;
  if (!m || !pathFor(s)) return "";
  const d = affinity(s.hero, p.path);
  return (
    goals[s.hero][p.path][0] +
    " · " +
    m.hits +
    " shots (need 3) · " +
    m.stages.length +
    " stages (need 2) · " +
    depth(s.build, d) +
    " " +
    d.name +
    " ranks (need 3)"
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
  if (m.fall && active(s, "Cascade")) {
    hit("Cascade", high, 4);
    m.fall = false;
  }
  if (m.anchor) {
    hit("Root Heart", high, 1);
    m.anchor = false;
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
  if (active(s, "Demolition") && r.special === "bomb")
    hit(
      "Demolition",
      low.filter((k) => b(k).type === "bomb"),
      3
    );
  if (active(s, "Trickshot") && double) hit("Trickshot", echo, 18);
  if (active(s, "Precision") && triple(r))
    hit(
      "Precision",
      high.filter((k) => b(k).c === col),
      1
    );
  if (active(s, "Alchemy") && r.special === "rainbow")
    paint(
      "Alchemy",
      near.filter((k) => shell.includes(k)),
      "prism",
      3
    );
  if (active(s, "Summoner") && s.streak % 4 === 0) hit("Summoner", low, 3);
  if (active(s, "Control") && third) {
    if (s.boss) {
      s.boss.countdown++;
      tally(m, "Control");
    } else paint("Control", shell, "normal", 4);
  }
  if (active(s, "Treasure") && banked && s.gold >= 60)
    paint(
      "Treasure",
      near.filter((k) => b(k)?.type === "normal"),
      "coin",
      3
    );
  if (active(s, "Guardian hunter") && banked)
    hit("Guardian hunter", s.boss ? low.filter((k) => b(k).goal === "seals") : shell, 3);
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
      (k) => b(k).guardRole === "gear" && b(k).guardBand === s.boss?.objective?.active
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
      low.filter((k) => b(k).type === "charge" || b(k).guardRole === "pylon"),
      3
    );
}
// Refund before a miss can force a new row.
export function protect(s, r) {
  const m = s.progression.mastery;
  if (r.matched) return;
  const clock = holds(s, "hourglass") && m.clock !== s.wave + ":" + s.boss?.id;
  if (!clock && !m.guard && !(m.shield && active(s, "Momentum"))) return;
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
    r.protectedBy = "Momentum";
  }
  tally(m, r.protectedBy);
}
export function resolve(s, r, ammo) {
  const p = s.progression,
    m = p.mastery;
  if (r.protectedBy === "Momentum") s.momentum = r.momentum.level = 10;
  if (r.protectedBy) r.technique = r.protectedBy + " · Miss protected";
  if (r.matched && s.momentum === 10 && active(s, "Momentum")) m.shield = true;
  if (s.styleRules === 1 && drop(r)) {
    if (s.hero === "moss" && p.path === 1) m.canopy = true;
    if (s.hero === "nyx" && p.path === 0) m.undertow = true;
  }
  if (drop(r) && awake(s, "thorn")) m.anchor = true;
  if (r.cracked && awake(s, "slime")) m.shell = true;
  const match = r.matchSize != null ? { ...r, matched: r.matchSize } : r;
  if (triple(match) && awake(s, "mirror")) m.mirror = true;
  if (awake(s, "sorcerer") && new Set(r.removed.map((b) => b.color)).size >= 3) m.prism = true;
  if (r.special === "rainbow" && r.matched && holds(s, "prismchip")) m.echo = true;
  if (r.dropped >= 6 && active(s, "Cascade")) m.fall = true;
  if (r.finish && s.route === "treasury")
    m.discount = (m.discount || 0) + Math.floor(r.finish.gold / 2);
  if (r.finish?.gold >= 10 && holds(s, "giltpurse")) m.lesson = true;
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
  const base = {
    ...(p.deep ? { tactic: p.crests.includes(s.boss.id) ? 8 : 16 } : {}),
    reserve: 0,
    overcharge: 0,
    pierce: 12,
    ward: 18,
    charge: 20,
  }[id];
  return Math.max(0, base - (p.mastery?.discount || 0));
}
