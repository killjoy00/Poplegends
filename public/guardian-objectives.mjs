// Version 4 guardian objectives. No timers, RNG, extra currency or physics changes.
// A ward still counts when popped or detached. Signature shortcuts never make
// ordinary armor cracking or dropping a supported cluster invalid.
const key = (b) => b.r + ":" + b.c;
const band = (b) => Math.min(2, Math.floor(b.c / 3));
const half = (b) => (b.c < 4 ? 0 : 1);
const ordered = (a) => a.slice().sort((x, y) => y.r - x.r || x.c - y.c);
const cells = (s) => Object.values(s.board || {});
const wards = (s) => cells(s).filter((b) => b.goal === "seals");
const armored = (b) => ["seal", "armor", "ice", "chain"].includes(b.type);
const roles = (s, role) => wards(s).filter((b) => b.guardRole === role);
const labels = ["left", "center", "right"];
const sides = ["left", "right"];
const unique = (a) => [...new Set(a)];
const next = (list, current) =>
  list.length ? (list.find((v) => v > current) ?? list[0]) : current;
const textColor = (c) =>
  ({ rose: "Rose", gold: "Gold", mint: "Mint", sky: "Sky", violet: "Violet" })[c] || "Color";
export const guardianAttackDescriptions = Object.freeze({
  thorn: "Surviving roots regrow their own hanging groups.",
  slime: "Coats marked bubbles in armor; the core coats more.",
  snow: "Freezes marked bubbles while thawed jewels have a shot window.",
  dragon: "Freezes the announced lanes; the sweep advances after the attack.",
  forge: "Surviving vents armor their lanes. Heat increases the core attack.",
  golem: "Reinforces marked bubbles; core attacks add layered armor.",
  manta: "Swaps the colors of marked bubbles and pushes the board.",
  roc: "Surviving pylons charge linked lanes and add pressure.",
  mirror: "Recolors marked bubbles and swaps your ammo; the core can grow a bubble.",
  sorcerer: "Recolors marked bubbles while the exposed barrier color changes.",
});
export const guardianObjectives = Object.freeze({
  thorn: {
    title: "Root anchors",
    phases: [
      "Break R roots to stop local regrowth.",
      "Break R roots; surviving roots sprout twice.",
    ],
    glyph: "R",
  },
  slime: {
    title: "Layered armor",
    phases: [
      "Crack shell jewels to expose their group.",
      "Break layered shells; cracked shells expose weak jewels.",
    ],
    glyph: "A",
  },
  snow: {
    title: "Frozen prison",
    phases: [
      "Thaw ice jewels, then pop them within two shots.",
      "Thaw ice jewels, then pop them on the next shot.",
    ],
    glyph: "I",
  },
  dragon: {
    title: "Frost sweep",
    phases: [
      "Watch the marked frost lane; other wards are exposed.",
      "Two lanes freeze in a rotating sweep.",
    ],
    glyph: "F",
  },
  forge: {
    title: "Cooling vents",
    phases: [
      "Pop V vents to expose furnace wards.",
      "Open V vents; high heat armors linked lanes.",
    ],
    glyph: "V",
  },
  golem: {
    title: "Linked gears",
    phases: [
      "Break the lit gear group to open the next group.",
      "The open gear group changes after each shot.",
    ],
    glyph: "G",
  },
  manta: {
    title: "Wind shields",
    phases: [
      "Bank shots pierce wind shields; direct hits crack them.",
      "Bank from the lit wall or double-bank to pierce shields.",
    ],
    glyph: "W",
  },
  roc: {
    title: "Lightning pylons",
    phases: [
      "Break pylons to disable their lightning lanes.",
      "Cut linked pylons before they charge adjacent lanes.",
    ],
    glyph: "P",
  },
  mirror: {
    title: "Mirror images",
    phases: [
      "Match the exposed image; a match flips the image.",
      "The exposed image flips after each shot.",
    ],
    glyph: "M",
  },
  sorcerer: {
    title: "Color barriers",
    phases: [
      "Match the lit barrier color to pierce its wards.",
      "The barrier color changes after every shot.",
    ],
    glyph: "C",
  },
});
export function objectiveActive(s) {
  return (
    s?.duelRules === 4 &&
    s.mode === "expedition" &&
    !s.campaign &&
    s.boss?.chunked &&
    !!guardianObjectives[s.boss.id]
  );
}
export function objectiveState(s) {
  return objectiveActive(s) && s.boss.objective?.phase === s.boss.stage ? s.boss.objective : null;
}
function resetRole(b, role, group) {
  b.guardRole = role;
  b.guardBand = group;
  delete b.guardThawUntil;
  delete b.guardRefrozen;
  delete b.guardSecondThaw;
}
// Convert one existing ward per band to a reachable-looking, low normal node.
// This redistributes the existing objective count, never adds an objective.
function designateNode(s, group, role, type, neighbors) {
  const local = ordered(wards(s).filter((b) => band(b) === group)),
    old = local[0];
  if (!old) return;
  const candidates = ordered(
    cells(s).filter(
      (b) =>
        band(b) === group &&
        !b.goal &&
        !b.tether &&
        b.type === "normal" &&
        neighbors(b.r, b.c).some(([r, c]) => !s.board[r + ":" + c])
    )
  );
  candidates.sort((a, z) => {
    const score = (b) =>
      neighbors(b.r, b.c).filter(([r, c]) => s.board[r + ":" + c]?.color === b.color).length * 5 +
      Math.min(8, b.r);
    return score(z) - score(a) || z.r - a.r || a.c - z.c;
  });
  const node = s.expeditionTactics === 1 && s.boss.stage === 1 ? old : candidates[0] || old;
  if (node !== old) {
    delete old.goal;
    delete old.guardRole;
    delete old.guardBand;
    old.type = "normal";
    node.goal = "seals";
  }
  node.type = type;
  resetRole(node, role, group);
}
export function initGuardianObjectives(s, neighbors) {
  if (!objectiveActive(s)) return null;
  if (objectiveState(s)) return s.boss.objective;
  const id = s.boss.id,
    phase = s.boss.stage,
    initial = wards(s).length;
  const o = (s.boss.objective = { phase, heat: 0, active: 0, opened: [], disabled: 0 });
  for (const b of wards(s))
    resetRole(
      b,
      {
        thorn: "ward",
        slime: "weak",
        snow: "ice",
        dragon: "frost",
        forge: "furnace",
        golem: "gear",
        manta: "wind",
        roc: "ward",
        mirror: "image",
        sorcerer: "barrier",
      }[id],
      id === "mirror" ? half(b) : band(b)
    );
  if (["thorn", "forge", "roc"].includes(id))
    for (let i = 0; i < 3; i++)
      designateNode(
        s,
        i,
        { thorn: "root", forge: "vent", roc: "pylon" }[id],
        id === "roc" && !singleArena(s) ? "charge" : "normal",
        neighbors
      );
  if (id === "slime")
    for (let i = 0; i < 3; i++) {
      const b = ordered(wards(s).filter((b) => band(b) === i))[0];
      if (b) {
        resetRole(b, "shell", i);
        b.type = phase === 2 ? "chain" : "armor";
      }
    }
  if (id === "roc" && singleArena(s)) {
    const first = ordered(roles(s, "pylon"))[0];
    if (first) first.type = "charge";
  }
  if (id === "snow") for (const b of wards(s)) b.type = "ice";
  if (id === "golem") o.active = unique(wards(s).map((b) => b.guardBand)).sort()[0] ?? 0;
  if (id === "mirror") o.active = unique(wards(s).map((b) => b.guardBand)).sort()[0] ?? 0;
  if (id === "sorcerer") {
    o.palette = unique(wards(s).map((b) => b.color)).sort();
    o.active = 0;
  }
  if (s.styleRules === 1 && s.expeditionTactics === 1) o.dynamic = true;
  o.initial = initial;
  return o;
}
const liveNode = (s, role, group) => roles(s, role).some((b) => b.guardBand === group);
export function threatenedBands(s) {
  const o = objectiveState(s);
  return o && s.boss.id === "dragon"
    ? o.phase === 2
      ? [o.active, (o.active + 1) % 3]
      : [o.active]
    : [];
}
export function windWall(s) {
  const o = objectiveState(s);
  return o && s.boss.id === "manta" ? sides[o.active] : null;
}
const firstWall = (p) =>
  p?.bankPoints?.length ? (p.bankPoints[0].x < 180 ? "left" : "right") : null;
export function windPierces(s, path) {
  const o = objectiveState(s);
  return (
    !!o &&
    s.boss.id === "manta" &&
    !!path &&
    (path.ammo === "pierce" ||
      (path.banks > 0 &&
        ((o.phase === 1 && !singleArena(s)) || path.banks >= 2 || firstWall(path) === windWall(s))))
  );
}
// The same read-only rule is called from shot forecast and real strike. We
// only remove ordinary armor protection, never force an additional hit.
export function objectiveProtection(s, b, path, base) {
  const o = objectiveState(s);
  if (!o || !b?.guardRole) return base;
  if (path?.ammo === "pierce") return false;
  switch (b.guardRole) {
    case "furnace":
      return liveNode(s, "vent", b.guardBand) ? base : false;
    case "weak":
      return o.opened.includes(b.guardBand) || !liveNode(s, "shell", b.guardBand) ? false : base;
    case "wind":
      return windPierces(s, path) ? false : base;
    case "frost":
      return threatenedBands(s).includes(b.guardBand) ? base : false;
    case "gear":
    case "image":
      return b.guardBand === o.active ? false : base;
    case "barrier":
      return b.color === o.palette[o.active] && path?.color === b.color ? false : base;
    default:
      return base;
  }
}
export function objectiveAfterShot(s, result, { power = false } = {}) {
  const o = objectiveState(s);
  if (!o) return null;
  const id = s.boss.id,
    phase = o.phase,
    removed = result.removed || [],
    broken = removed.filter((b) => b.goal === "seals" && b.guardRole);
  const gone = (role) => broken.filter((b) => b.guardRole === role);
  let event = null,
    progress = false;
  if (id === "forge") {
    const n = gone("vent").length;
    if (n) {
      o.heat = Math.max(0, o.heat - 2 * n);
      o.disabled += n;
      event = n + " cooling vent" + (n === 1 ? "" : "s") + " opened";
      progress = true;
    } else if (!power && (phase === 2 || !result.wardDamage)) o.heat = Math.min(3, o.heat + 1);
    if (!roles(s, "vent").length) o.heat = 0;
  }
  if (id === "thorn" || id === "roc") {
    const role = id === "thorn" ? "root" : "pylon",
      n = gone(role).length;
    if (n) {
      o.disabled += n;
      progress = true;
      event =
        n +
        (id === "thorn" ? " root anchor" : " lightning pylon") +
        (n === 1 ? " severed" : "s severed");
    }
  }
  if (id === "slime") {
    for (const group of unique([
      ...gone("shell").map((b) => b.guardBand),
      ...wards(s)
        .filter((b) => b.guardRole === "shell" && b.type !== (phase === 2 ? "chain" : "armor"))
        .map((b) => b.guardBand),
    ])) {
      if (!o.opened.includes(group)) {
        o.opened.push(group);
        progress = true;
        event = "Shell cracked · weak jewels exposed";
      }
    }
  }
  if (id === "snow") {
    for (const b of roles(s, "ice")) {
      if (b.type === "ice") continue;
      if (b.guardRefrozen && !b.guardSecondThaw) {
        b.guardSecondThaw = true;
        progress = true;
        event = "Ice thawed · stays open";
      } else if (!b.guardThawUntil) {
        b.guardThawUntil = s.totalShots + (phase === 2 ? 1 : 2);
        progress = true;
        event = "Ice thawed · finish the match";
      } else if (s.totalShots >= b.guardThawUntil && !b.guardRefrozen) {
        b.type = "ice";
        b.guardRefrozen = true;
        if (!progress) event = "Ice refroze · next thaw stays open";
      }
    }
  }
  if (id === "golem" || id === "mirror") {
    const available = unique(wards(s).map((b) => b.guardBand)).sort();
    const rotate =
      !o.engaged &&
      ((!power && phase === 2) ||
        (id === "golem" && broken.some((b) => b.guardBand === o.active)) ||
        (id === "mirror" && result.matched > 0));
    delete o.engaged;
    if (available.length && (rotate || !available.includes(o.active))) {
      const before = o.active;
      o.active = next(available, o.active);
      if (before !== o.active && !event)
        event = id === "golem" ? "Next gear group exposed" : "Mirror image shifted";
    }
  }
  if (id === "sorcerer") {
    const available = unique(
      wards(s)
        .map((b) => o.palette.indexOf(b.color))
        .filter((i) => i >= 0)
    ).sort((a, b) => a - b);
    if (
      available.length &&
      ((!power && phase === 2) || broken.length || !available.includes(o.active))
    )
      o.active = next(available, o.active);
  }
  if (id === "manta" && (phase === 2 || singleArena(s)) && !power) o.active = 1 - o.active;
  if (event) result.guardianObjective = { id, event, progress };
  return event;
}
export function objectiveAfterCounter(s) {
  const o = objectiveState(s);
  if (!o) return;
  if (s.boss.id === "forge") o.heat = Math.max(0, o.heat - 1);
  if (s.boss.id === "dragon") o.active = (o.active + 1) % 3;
}
// Passing the pre-shot coordinates limits a due attack to its announced surviving targets.
export function objectiveAttack(s, announced = null) {
  const o = objectiveState(s);
  if (!o) return null;
  const id = s.boss.id,
    phase = o.phase;
  const allowed = announced ? new Set(announced.map(key)) : null,
    eligible = (b) => !allowed || allowed.has(key(b));
  const pool = ordered(cells(s).filter((b) => !b.goal && b.type === "normal" && eligible(b)));
  const targetsIn = (groups) => pool.filter((b) => groups.includes(band(b)));
  const spread = (groups, each) => groups.flatMap((group) => targetsIn([group]).slice(0, each));
  switch (id) {
    case "thorn": {
      const targets = roles(s, "root").filter(eligible),
        perRoot = phase === 2 ? 2 : 1;
      return {
        kind: "grow",
        targets,
        count: targets.length * perRoot,
        perRoot,
        label: targets.length
          ? "Root regrowth"
          : roles(s, "root").length
            ? "Root snare · push only"
            : "Roots severed · push only",
      };
    }
    case "forge": {
      const active = unique(roles(s, "vent").map((b) => b.guardBand)),
        hot = o.heat >= 2,
        targets = spread(active, phase === 2 && hot ? 2 : 1);
      return {
        kind: "coat",
        targets,
        type: "armor",
        extraPush: !!active.length,
        label: active.length
          ? (hot ? "Overheat" : "Hammerfall") + " · armor " + targets.length
          : "Vents open · push only",
      };
    }
    case "roc": {
      const active = unique(roles(s, "pylon").map((b) => b.guardBand)),
        groups = phase === 2 ? unique(active.flatMap((i) => [i, (i + 1) % 3])) : active,
        targets = spread(groups, 1);
      return {
        kind: "coat",
        targets,
        type: "charge",
        extraPush: !!active.length,
        label: active.length
          ? "Lightning · charge " + targets.length
          : "Pylons severed · push only",
      };
    }
    case "dragon": {
      const groups = threatenedBands(s),
        targets = spread(groups, 2);
      return {
        kind: "coat",
        targets,
        type: "ice",
        rotate: true,
        label: "Frost " + groups.map((i) => labels[i]).join(" + "),
      };
    }
    case "slime": {
      const targets = pool.slice(0, phase);
      return {
        kind: "coat",
        targets,
        type: "armor",
        label: "Royal plating · armor " + targets.length,
      };
    }
    case "snow": {
      const targets = pool.slice(0, 2 + phase);
      return { kind: "coat", targets, type: "ice", label: "Whiteout · freeze " + targets.length };
    }
    case "golem": {
      const targets = pool.slice(0, 1 + phase);
      return {
        kind: "coat",
        targets,
        type: phase === 2 ? "chain" : "armor",
        label: "Gear lock · reinforce " + targets.length,
      };
    }
    case "manta": {
      const distinct = [];
      for (const b of pool) if (!distinct.some((v) => v.color === b.color)) distinct.push(b);
      const targets = [...distinct, ...pool.filter((b) => !distinct.includes(b))].slice(
        0,
        1 + phase
      );
      return { kind: "swapColors", targets, extraPush: true, label: "Crosswind · swap colors" };
    }
    case "mirror": {
      const targets = pool.slice(0, 1 + phase);
      return {
        kind: "recolor",
        targets,
        swapAmmo: true,
        grow: phase === 2 ? 1 : 0,
        label: "Mirror distortion · swap ammo",
      };
    }
    case "sorcerer": {
      const targets = pool.slice(0, 2 + phase);
      return { kind: "recolor", targets, label: "Void weave · recolor " + targets.length };
    }
    default:
      return null;
  }
}
export function objectiveMarker(s, b) {
  const o = objectiveState(s);
  if (!o || !b.guardRole) return null;
  switch (b.guardRole) {
    case "vent":
      return { glyph: "V", open: true };
    case "root":
      return { glyph: "R", open: true };
    case "pylon":
      return { glyph: "P", open: true };
    case "furnace": {
      const open = !armored(b) || !liveNode(s, "vent", b.guardBand);
      return { glyph: open ? "O" : "F", open };
    }
    case "shell":
      return {
        glyph: b.type === "chain" ? "2" : b.type === "armor" ? "1" : "O",
        open: !["armor", "chain"].includes(b.type),
      };
    case "weak": {
      const open =
        !armored(b) || o.opened.includes(b.guardBand) || !liveNode(s, "shell", b.guardBand);
      return { glyph: open ? "O" : "A", open };
    }
    case "ice":
      return {
        glyph:
          b.type === "ice"
            ? "I"
            : b.guardRefrozen
              ? "O"
              : String(Math.max(0, (b.guardThawUntil || s.totalShots + 1) - s.totalShots)),
        open: b.type !== "ice",
      };
    case "frost": {
      const open = !armored(b) || !threatenedBands(s).includes(b.guardBand);
      return { glyph: open ? "O" : "F", open };
    }
    case "gear": {
      const open = !armored(b) || b.guardBand === o.active;
      return { glyph: open ? "O" : "G", open };
    }
    case "wind":
      return { glyph: armored(b) ? "W" : "O", open: !armored(b) };
    case "image": {
      const open = !armored(b) || b.guardBand === o.active;
      return { glyph: open ? "O" : "M", open };
    }
    case "barrier": {
      const open = !armored(b) || b.color === o.palette[o.active];
      return { glyph: open ? "O" : "C", open };
    }
    default:
      return null;
  }
}
export function objectiveView(s) {
  const o = objectiveState(s);
  if (!o) return null;
  const id = s.boss.id,
    d = guardianObjectives[id],
    remaining = wards(s).length;
  let summary = d.title,
    detail = d.phases[singleArena(s) && id === "manta" ? 1 : o.phase - 1];
  switch (id) {
    case "thorn":
      summary = "Roots " + roles(s, "root").length + " · wards " + remaining;
      break;
    case "slime":
      summary =
        "Shells " +
        roles(s, "shell").filter((b) => ["chain", "armor"].includes(b.type)).length +
        " · wards " +
        remaining;
      break;
    case "snow":
      summary =
        "Frozen " +
        roles(s, "ice").filter((b) => b.type === "ice").length +
        " · jewels " +
        remaining;
      break;
    case "dragon":
      summary =
        "Frost " +
        threatenedBands(s)
          .map((i) => labels[i])
          .join(" + ") +
        " · " +
        remaining +
        " left";
      break;
    case "forge":
      summary =
        "Vents " + roles(s, "vent").length + " · heat " + o.heat + "/3 · " + remaining + " left";
      break;
    case "golem":
      summary = "Open gear: " + labels[o.active] + " · " + remaining + " left";
      break;
    case "manta":
      summary =
        (o.phase === 2 || singleArena(s) ? "Bank " + windWall(s) + " wall" : "Bank to pierce") +
        " · " +
        remaining +
        " left";
      break;
    case "roc":
      summary = "Pylons " + roles(s, "pylon").length + " · " + remaining + " left";
      break;
    case "mirror":
      summary = "Open image: " + sides[o.active] + " · " + remaining + " left";
      break;
    case "sorcerer":
      summary = "Open: " + textColor(o.palette[o.active]) + " · " + remaining + " left";
      break;
  }
  return { title: d.title, summary, detail, remaining };
}

// Give the opening shield a playable pair in each lane. Keep the core layouts,
// support colors, objective count, attack cadence and RNG sequence intact.
export function linkShieldPairs(s, neighbors) {
  const o = objectiveState(s);
  if (!o || o.phase !== 1 || s.expeditionTactics !== 1) return;
  for (let i = 0; i < 3; i++) {
    const group = ordered(wards(s).filter((b) => band(b) === i));
    const node =
      group.find((b) => ["root", "vent", "pylon", "shell"].includes(b.guardRole)) || group[0];
    if (!node) continue;
    const near = neighbors(node.r, node.c)
      .map(([r, c]) => s.board[r + ":" + c])
      .filter((b) => b && !b.tether && band(b) === i);
    if (near.some((b) => b.color === node.color)) continue;
    const mate = ordered(near.filter((b) => !b.goal && b.type === "normal"))[0];
    if (mate) mate.color = node.color;
  }
}

// Only a matched projectile can start a response. Splash damage and dropped
// wards never trigger another response. Resolve through the ordinary strike
// queue so protection, detachment, points and special bubbles stay consistent.
export function guardianResponse(s, sources, struck, gone) {
  const o = objectiveState(s);
  if (!o || s.expeditionTactics !== 1) return [];
  const pool = ordered(cells(s).filter((b) => !struck.has(key(b))));
  const candidates = pool.filter((b) => b.goal === "seals");
  const loose = pool.filter((b) => !b.goal && b.type === "normal");
  for (const [k, paths] of sources) {
    const b = s.board[k];
    if (!b?.guardRole) continue;
    const group = b.guardBand,
      local = (t) => band(t) === band(b);
    const sameLane = (t) => t.guardBand === group;
    let hit;
    switch (s.boss.id) {
      case "thorn":
        if (b.guardRole === "root" && gone.has(k)) {
          // Prune one cross-section of the column, leaving a clean drop.
          const support = loose.filter((t) => local(t) && t.tether);
          if (support.length) return support.filter((t) => t.r === support[0].r).map(key);
          hit = loose.find((t) => local(t) && t.r < b.r);
        }
        break;
      case "slime":
        if (b.guardRole === "shell")
          hit = candidates.find((t) => sameLane(t) && t.guardRole === "weak" && armored(t));
        break;
      case "snow":
        if (gone.has(k))
          hit =
            candidates.find((t) => t.type === "ice" && local(t)) ||
            candidates.find((t) => t.type === "ice" && t.color === b.color);
        break;
      case "dragon":
        if (!threatenedBands(s).includes(group) && gone.has(k))
          hit = candidates.find((t) => threatenedBands(s).includes(t.guardBand) && armored(t));
        break;
      case "forge":
        if (b.guardRole === "vent" && gone.has(k) && paths.some((p) => !p.banks))
          hit = candidates.find((t) => sameLane(t) && t.guardRole === "furnace");
        break;
      case "golem":
        if (group === o.active && gone.has(k)) {
          const gears = unique(candidates.map((t) => t.guardBand)).sort();
          hit = candidates.find(
            (t) => t.guardBand === next(gears, group) && t.guardBand !== group && armored(t)
          );
        }
        break;
      case "manta":
        if (paths.some((p) => p.banks && windPierces(s, p)) && gone.has(k))
          hit = candidates.find((t) => sameLane(t) && armored(t));
        break;
      case "roc":
        if (b.guardRole === "pylon" && gone.has(k)) {
          // Ground a charged lane first, otherwise arc across the same row.
          hit =
            pool.find((t) => t.type === "charge" && !t.goal && !local(t)) ||
            loose.find((t) => !local(t) && t.r === b.r) ||
            loose.find((t) => !local(t) && t.color === b.color);
        }
        break;
      case "mirror":
        if (group === o.active && gone.has(k)) {
          const opposite = s.board[b.r + ":" + (8 - (b.r % 2) - b.c)];
          if (opposite && !struck.has(key(opposite)) && half(opposite) !== group) hit = opposite;
        }
        break;
      case "sorcerer":
        if (b.color === o.palette[o.active] && gone.has(k))
          hit = loose
            .slice()
            .reverse()
            .find((t) => !local(t) && t.color === b.color);
        break;
    }
    if (s.styleRules === 1) {
      // The opening move can create a shortcut even in a fast fight. Keep
      // the second hit local to the puzzle and never recurse through splash.
      switch (s.boss.id) {
        case "thorn":
          if (b.guardRole === "root" && gone.has(k))
            hit ??= loose.find((t) => local(t) && t.r < b.r);
          break;
        case "slime":
          if (b.guardRole === "shell")
            hit ??= candidates.find((t) => sameLane(t) && t.guardRole === "weak");
          break;
        case "snow":
          if (!gone.has(k) && b.type === "normal")
            hit = candidates.find((t) => t.type === "ice" && t.color === b.color);
          break;
        case "dragon":
          if (!threatenedBands(s).includes(group) && gone.has(k))
            hit ??= loose.find((t) => threatenedBands(s).includes(band(t)) && t.tether);
          break;
        case "forge":
          if (b.guardRole === "vent" && gone.has(k) && paths.some((p) => !p.banks))
            hit ??= loose.find((t) => local(t) && t.tether);
          break;
        case "golem":
          if (group === o.active && gone.has(k))
            hit ??= candidates.find((t) => t.guardBand !== group);
          break;
        case "manta":
          if (paths.some((p) => p.banks && windPierces(s, p)) && gone.has(k))
            hit ??= loose.find((t) => local(t) && t.tether);
          break;
        case "roc":
          if (b.guardRole === "pylon" && gone.has(k))
            hit ??= loose.find((t) => !local(t) && t.tether);
          break;
        case "mirror":
          if (group === o.active && gone.has(k))
            hit ??= candidates.find((t) => t.guardBand !== group && t.r === b.r);
          break;
        case "sorcerer":
          if (b.color === o.palette[o.active] && gone.has(k))
            hit ??= candidates.find((t) => t.color === b.color);
          break;
      }
    }
    if (hit) return [key(hit)];
  }
  return [];
}

// Resolve one deliberate match before hero splash. Only the projectile's own
// group can start a move. Returning keys keeps damage in the usual strike queue.
export function playGuardian(s, sources, struck, gone, neighbors, cracks) {
  const o = objectiveState(s);
  if (!o || !o.dynamic) return guardianResponse(s, sources, struck, gone);
  const group = ordered([...sources.keys()].map((k) => s.board[k]).filter((b) => b && !b.launched));
  if (!group.length) return [];
  const rest = ordered(cells(s).filter((b) => !struck.has(key(b))));
  const adjacent = (b) =>
    neighbors(b.r, b.c)
      .map(([r, c]) => s.board[r + ":" + c])
      .filter((t) => t && !struck.has(key(t)));
  const linked = (role) => group.find((b) => b.guardRole === role && gone.has(key(b)));
  const touched = (b) => group.some((t) => band(t) === band(b));
  const loose = (b) => !b.goal && b.type === "normal";
  const pair = (b) => {
    if (!b) return;
    const choices = adjacent(b).filter(loose);
    if (choices.length && !choices.some((t) => t.color === b.color)) choices[0].color = b.color;
  };
  switch (s.boss.id) {
    case "thorn": {
      const root = linked("root");
      if (!root) break;
      // Cut the narrowest surviving stem. At the core, cut above the root.
      const stem = rest.filter(
        (b) => band(b) === band(root) && b.r < root.r && (o.phase === 1 ? b.tether : loose(b))
      );
      const row = stem.find((b) => b.r === 1 && b.tether) ?? stem[0];
      return stem.filter((b) => b.r === row?.r).map(key);
    }
    case "slime": {
      // Split a shell to pool its color around the soft center. A second
      // match can scoop it up, even if the first hit only dented the shell.
      const shell = group.find((b) => b.guardRole === "shell");
      if (!shell) break;
      const center =
        rest.find((b) => b.guardRole === "weak" && band(b) === band(shell)) ?? s.board[key(shell)];
      if (center && !gone.has(key(center))) {
        for (const b of adjacent(center).filter(loose).slice(0, 2)) b.color = center.color;
        if (armored(center) && center !== shell) center.type = "normal";
      }
      break;
    }
    case "snow": {
      // A crack travels through matching ice. Finishing a thawed jewel
      // instead breaks the ice around it, regardless of color.
      const ice = group.find((b) => b.guardRole === "ice" || cracks.some((c) => key(c) === key(b)));
      if (!ice) break;
      const targets = gone.has(key(ice))
        ? group.flatMap(adjacent)
        : rest.filter((b) => b.color === ice.color);
      return unique(targets.filter((b) => b.type === "ice").map(key)).slice(0, 3);
    }
    case "dragon": {
      // Flank the breath to thaw the threatened side and draw the sweep
      // toward the shot. On a warning turn the announced attack owns rotation.
      const flank = group.find((b) => !threatenedBands(s).includes(band(b)));
      if (!flank || s.boss.countdown <= 1) break;
      const frozen = rest.filter((b) => threatenedBands(s).includes(band(b)) && armored(b));
      o.active = band(flank);
      for (const b of frozen.slice(0, o.phase)) b.type = "normal";
      break;
    }
    case "forge": {
      const vent = linked("vent");
      if (!vent) break;
      // A straight shot exhausts up the chimney. A bank vents sideways.
      const bank = sources.get(key(vent)).some((p) => p.banks);
      return rest
        .filter((b) => (bank ? b.r === vent.r : b.c === vent.c && b.r < vent.r))
        .slice(0, 3)
        .map(key);
    }
    case "golem": {
      const gear = group.find((b) => b.guardBand === o.active && gone.has(key(b)));
      if (!gear) {
        const closed = group.find((b) => b.guardRole === "gear");
        if (s.encounterRules && closed) {
          o.active = closed.guardBand;
          pair(rest.find((b) => b.guardRole === "gear" && b.guardBand === o.active));
          o.engaged = true;
        }
        break;
      }
      const teeth = rest.filter((b) => b.guardRole === "gear" && b.guardBand !== o.active);
      const lane = next(unique(teeth.map((b) => b.guardBand)).sort(), o.active);
      const tooth = teeth.find((b) => b.guardBand === lane);
      if (tooth) {
        pair(tooth);
        tooth.type = "normal";
      }
      break;
    }
    case "manta": {
      // The wall the projectile came from determines the direction of the gust.
      const path = [...sources.values()].flat().find((p) => p.banks && windPierces(s, p));
      if (!path) {
        // A head-on match builds a pocket for a return bank on the open side.
        const wing = rest.find((b) => b.guardRole === "wind" && half(b) === o.active);
        pair(wing);
        break;
      }
      const fromLeft = firstWall(path) === "left";
      const row = group.find((b) => rest.some((t) => t.r === b.r));
      return rest
        .filter((b) => b.r === row?.r)
        .sort((a, b) => (fromLeft ? a.c - b.c : b.c - a.c))
        .slice(0, 2)
        .map(key);
    }
    case "roc": {
      const pylon = linked("pylon") || group.find((b) => b.type === "charge" && gone.has(key(b)));
      if (!pylon || singleArena(s)) break;
      // Ground the nearest charged conductor on another island. Leave a
      // live charge on a survivor for the next shot instead of auto-clearing it.
      const remote = rest.filter((b) => band(b) !== band(pylon));
      const conductor = remote.find((b) => b.type === "charge" && !b.goal);
      const relay = remote.find((b) => loose(b) && (!conductor || band(b) !== band(conductor)));
      if (relay) {
        relay.type = "charge";
        pair(relay);
      }
      return conductor ? [key(conductor)] : [];
    }
    case "mirror": {
      // Reflect the actual matched silhouette, including odd-row offsets.
      const center = group.find((b) => Math.abs(b.c - (8 - (b.r % 2)) / 2) <= 0.5);
      if (center) {
        const wings = rest.filter((b) => b.r === center.r && Math.abs(b.c - 4) >= 2);
        if (wings.length >= 2) return [key(wings[0]), key(wings.at(-1))];
      }
      return group
        .filter((b) => half(b) === o.active)
        .map((b) => b.r + ":" + (8 - (b.r % 2) - b.c))
        .filter((k) => s.board[k] && !struck.has(k))
        .slice(0, 4);
    }
    case "sorcerer": {
      const hue = o.palette[o.active];
      if (group.some((b) => b.color === hue)) {
        return rest
          .filter((b) => b.guardRole === "barrier" && b.color === hue && !touched(b))
          .slice(0, 2)
          .map(key);
      }
      // Off-color matches transmute the exposed edge into the barrier color.
      for (const b of [...new Set(group.flatMap(adjacent))].filter(loose).slice(0, 2))
        b.color = hue;
      break;
    }
  }
  return [];
}

// Rows follow the staggered grid. Capitals are objectives, digits are their
// matching colors (A=0 ... E=4). A gap is a playable channel, never a wall.
export const arenas = {
  // Three independent stems unfold into a forked canopy.
  thorn: [
    [
      "00.11.22.",
      "0..1..2.",
      "00.11.22.",
      "11.22.00",
      "B1.C2.A0.",
      "1B.22.0A",
      "...C2....",
      "...2C...",
    ],
    ["00..11.22", "0..11..2", "11.2C2.00", "B1.22.0A", "1B..1..A0", "...1B...", "...B1...."],
  ],
  // A single mass splits into two separate lobes.
  slime: [
    ["..00111..", ".001122.", "001122200", "11B22C00", "1B22C00A1", ".22C00A.", "..2C0A..."],
    ["00.....22", "001..122", "0A11.12C2", "11B..B22", "1B22.2C00", ".2C..0A.", ".22..00.."],
  ],
  // Shatter the long icicles before splitting the frozen arch.
  snow: [
    [
      "001122330",
      "11223300",
      "B1.22.3D3",
      "11.2C.33",
      "22.33.00.",
      "2C.3D.0A",
      "...00....",
      "...0A...",
    ],
    ["001122330", "0A1122D3", "11.22..33", "1B....33", "22.....0A", "2C....00", "22....11."],
  ],
  // The open side of the sweep passes from a diagonal ridge to twin wings.
  dragon: [
    [
      "00.......",
      "011.....",
      "11B22....",
      "1B2C33..",
      "..22D300.",
      "...33A00",
      ".....0A11",
      "......1B",
    ],
    ["00..11.22", "00.11.22", "1B11222C2", "11.C2.33", "2C..3..D3", "...3D...", "...00...."],
  ],
  // Three chimneys feed a long horizontal grate.
  forge: [
    ["00..11.22", "00..1.22", "11..22.33", "11.22.33", "B122C233D", "1B22C33D", ".22C33D.."],
    ["..0011...", "..0112..", ".112233..", "1B2C3D00", "11223300A", "2C33D0A1", "...00...."],
  ],
  // Two interlocking gears then a narrow spindle and a wide base.
  golem: [
    [".01..23..", "011.233.", "0A12.3D00", "11B22300", ".223D00A.", "..2C300.", "...33...."],
    [
      "..01.23..",
      "..1123..",
      "...B2C...",
      "...23...",
      "..22D30..",
      ".2C330A.",
      "11B2200A1",
      "11.22.00",
    ],
  ],
  // Banks enter through the empty flanks, then through the hollow center.
  manta: [
    ["...001...", "..0011..", ".112233..", "11B2C33D", "B1.22.3D3", "...44...", "...4E...."],
    ["001...233", "011..223", "11B..2C33", "1B....3D", "22....44E", "2C....44"],
  ],
  // A staggered ladder becomes a lightning bolt.
  roc: [
    ["00.11.22.", "00.11.22", "A0.22.3D3", "11.2C.33", "1B.33....", "22.3D...", "2C......."],
    [
      "...001122",
      "..0011C2",
      ".11B22...",
      "1B2233..",
      "..2C3344.",
      "...3D4E4",
      "....00...",
      "...0A...",
    ],
  ],
  // Symmetric panels then a single hourglass with a shared neck.
  mirror: [
    [
      "00.111.00",
      "00.11.00",
      "11.222.11",
      "11.22.11",
      "2C.3D3.C2",
      "22.33.22",
      "3D.....D3",
      "33....33",
    ],
    ["001121100", "0A1221A0", ".11B2B11.", "..2332..", "...3D3...", "..3443..", ".44E0E44."],
  ],
  // Interleaved bands unravel into a color spiral.
  sorcerer: [
    [
      "001122334",
      ".1122334",
      "..2C33E44",
      ".223344.",
      "1B33D44..",
      "113344..",
      "..4E00A..",
      "...00A..",
    ],
    [
      "001122334",
      "0A....34",
      "11.2233E4",
      "1B.2C.44",
      "22.33.00A",
      "2C....00",
      ".334411B.",
      ".33D441.",
    ],
  ],
};

export function layArena(s, palette) {
  const { id, stage } = s.boss,
    rows = singleArena(s) ? continuous[id] : arenas[id][stage - 1];
  const shift = (s.world + (s.formationSeed >>> 8)) % palette.length;
  s.board = {};
  for (const [r, row] of rows.entries())
    for (const [c, ch] of [...row].entries()) {
      if (ch === ".") continue;
      const ward = ch >= "A",
        n = ward ? ch.charCodeAt(0) - 65 : Number(ch);
      // Keep horizontal pockets but stagger vertical joins on the broad boards.
      const step = { slime: 1, dragon: 2, forge: 1, golem: 1, manta: 2, roc: 2 }[id] || 0;
      const b = {
        r,
        c,
        color: palette[(n + shift + step * r) % palette.length],
        type: ward ? "seal" : "normal",
      };
      if (ward) b.goal = "seals";
      if (stage === 1) b.chunk = band(b) + 1;
      if (id === "thorn" && stage === 1 && r < 3) b.tether = true;
      if (id === "roc" && !singleArena(s) && !ward && r === 2) b.type = "charge";
      if (id === "mirror" && !ward && r === 2 && c === 4) b.type = "prism";
      s.board[key(b)] = b;
    }
}

// A direct break, unlike a dropped ward, leaves a weakness in the next board.
// Resolve it before drawing the new ammo so no visible shot is replaced.
export function inheritBreak(s, opening, neighbors) {
  const o = objectiveState(s);
  if (!opening || !o) return;
  const { lane, color, left, bank } = opening;
  const targets = ordered(wards(s)),
    local = targets.filter((b) => band(b) === lane);
  const node = local[0] || targets[0];
  const around = (b) =>
    neighbors(b.r, b.c)
      .map(([r, c]) => s.board[r + ":" + c])
      .filter((t) => t && !t.goal && t.type === "normal");
  switch (s.boss.id) {
    case "thorn":
      for (const b of local.filter((b) => b.guardRole === "root")) b.type = "magnet";
      break;
    case "slime":
      o.opened.push(lane);
      for (const b of local) b.type = "normal";
      break;
    case "snow":
      for (const b of targets.filter((b) => b.color === color)) {
        b.type = "normal";
        b.guardSecondThaw = true;
        b.guardRefrozen = true;
      }
      break;
    case "dragon":
      o.active = (lane + 1) % 3;
      break;
    case "forge":
      for (const b of local.filter((b) => b.guardRole === "vent"))
        b.type = bank ? "charge" : "bomb";
      break;
    case "golem":
      o.active = node.guardBand;
      for (const b of around(node)) b.color = node.color;
      break;
    case "manta":
      o.active = left ? 0 : 1;
      break;
    case "roc":
      for (const b of targets.filter((t) => t.guardRole === "pylon")) b.color = color;
      break;
    case "mirror":
      o.active = left ? 1 : 0;
      break;
    case "sorcerer":
      o.active = Math.max(0, o.palette.indexOf(color));
      for (const b of around(node)) b.type = "prism";
      break;
  }
}

// These fights resolve on the original board. A hole stays open, so the
// player can line up the next shot before the current bubbles finish falling.
const continuous = {
  snow: [
    "001122330",
    "0A1122D3",
    "11.2C2.33",
    "1B.22.33",
    "22.33.00.",
    "2C.3D.0A",
    "...00....",
    "...0A...",
  ],
  forge: [
    "00..11.22",
    "0A..1.2C",
    "11..22.33",
    "11.2C.33",
    "B122C233D",
    "1B22C33D",
    ".22C33D..",
    "..22B3..",
  ],
  manta: [
    "001...233",
    "011..223",
    "11B..2C33",
    "1B....3D",
    "22.....44",
    "2C....44",
    "33D...4E4",
    ".33..44.",
  ],
  roc: [
    "00.11.22.",
    "0A.11.2C",
    "11.22.33.",
    "1B.2C.33",
    "22.33.4E4",
    "2C.3D.44",
    "33.44....",
    "3D......",
  ],
  mirror: [
    "00.111.00",
    "0A.11.A0",
    "11.222.11",
    "1B.22.B1",
    "2C.3D3.C2",
    "22.33.22",
    "3D.....D3",
    "33....33",
  ],
};
export function continuousFight(id) {
  return !!continuous[id];
}
export function singleArena(s) {
  return !!(s.encounterRules && s.fightRules && !(s.rulesVersion >= 2) && continuous[s.boss?.id]);
}

// React to how the shot was played, including a match away from a ward.
// Changes use existing bubble properties, with no additional meters.
export function exchange(s, sources, struck, gone, neighbors) {
  const o = objectiveState(s);
  if (!s.encounterRules || !s.fightRules || !o) return [];
  const hits = ordered([...sources.keys()].map((k) => s.board[k]).filter((b) => b && !b.launched));
  if (!hits.length) return [];
  const hit = hits.find((b) => b.guardRole) || hits[0],
    lane = band(hit);
  const live = ordered(cells(s).filter((b) => !struck.has(key(b))));
  const nodes = live.filter((b) => b.guardRole);
  const near = (b) =>
    neighbors(b.r, b.c)
      .map((rc) => s.board[rc.join(":")])
      .filter((t) => t && !struck.has(key(t)));
  const swap = (b, type) => {
    if (b) b.type = type;
  };
  const normal = live.filter((b) => !b.goal && b.type === "normal");
  switch (s.boss.id) {
    case "thorn": {
      // Let a side branch grow across an uncut stem. Severing its root
      // cuts that lane immediately, even if the other two still stand.
      const root = nodes.find((b) => b.guardRole === "root" && band(b) !== lane);
      if (root)
        for (const t of near(root)
          .filter((t) => !t.goal && t.type === "normal")
          .slice(0, 2))
          t.color = root.color;
      if (o.phase === 2 && hits.some((b) => b.guardRole === "root"))
        return normal.filter((b) => b.r <= 2 && band(b) === lane).map(key);
      break;
    }
    case "slime": {
      // A shell splits off a lobe. A match in that lobe squeezes a pair
      // of its color onto the other side of the gap.
      if (o.phase === 2) {
        const bud = nodes.find((b) => half(b) !== half(hit));
        if (bud) {
          bud.color = hit.color;
          for (const b of near(bud)
            .filter((t) => !t.goal)
            .slice(0, 1))
            b.color = hit.color;
        }
      } else if (!hits.some((b) => b.guardRole === "shell")) {
        const b = nodes.find((t) => t.guardRole === "shell" && band(t) === lane);
        if (b) b.color = hit.color;
      }
      break;
    }
    case "snow": {
      // A detached icicle or a thawed jewel breaks the arch above it.
      const thaw = hits.find((b) => b.guardRole === "ice" && gone.has(key(b)));
      if (thaw) return live.filter((b) => band(b) === band(thaw) && b.r < thaw.r).map(key);
      swap(
        nodes.find((b) => b.type === "ice" && b.color === hit.color),
        "normal"
      );
      break;
    }
    case "dragon": {
      // The tail freezes behind the sweep. A hit on the wing breaks
      // the ice in the opposite wing.
      if (o.phase === 2 && hits.some((b) => b.guardRole && gone.has(key(b))))
        return live.filter((b) => half(b) !== half(hit) && b.type === "ice").map(key);
      swap(
        normal.find((b) => band(b) === o.active),
        "ice"
      );
      break;
    }
    case "forge": {
      // Each vent primes the next chimney. A cold shot between vents
      // builds heat that can be discharged across the grate with a bank.
      const vents = nodes.filter((b) => b.guardRole === "vent");
      if (hits.some((b) => b.guardRole === "vent" && gone.has(key(b)))) {
        swap(vents[0], "bomb");
        return live.filter((b) => band(b) === lane && b.r < hit.r && b.r <= 2).map(key);
      }
      swap(
        normal.find((b) => band(b) === lane),
        "charge"
      );
      break;
    }
    case "golem": {
      // A meshing tooth drags the next pair into alignment.
      const rim = normal.filter((b) => band(b) === o.active);
      if (rim.length > 1) {
        const last = rim.at(-1).color;
        for (let i = rim.length - 1; i; i--) rim[i].color = rim[i - 1].color;
        rim[0].color = last;
      }
      break;
    }
    case "manta": {
      const bank = [...sources.values()].flat().find((p) => p.banks);
      if (!bank) {
        swap(
          normal.find((b) => half(b) === o.active),
          "prism"
        );
        break;
      }
      const side = firstWall(bank) === "left" ? 0 : 1;
      // Ride the current across the gap and set up the return bank.
      if (side === o.active || bank.banks >= 2) {
        const wing = nodes.find((b) => half(b) !== side);
        if (wing) {
          wing.color = hit.color;
          wing.type = "normal";
        }
        return live
          .filter((b) => half(b) !== side && b.color === hit.color)
          .slice(0, 2)
          .map(key);
      }
      break;
    }
    case "roc": {
      // Live circuits jump between islands. Directly grounding a pylon
      // sends the bolt up its own supports instead of into the next lane.
      const pole = hits.find((b) => b.guardRole === "pylon" && gone.has(key(b)));
      const next = nodes.find((b) => b.guardRole === "pylon" && band(b) !== lane);
      if (next) {
        for (const b of nodes.filter((t) => t.guardRole === "pylon")) b.type = "normal";
        next.type = "charge";
        const mate = near(next).find((b) => !b.goal);
        if (mate) mate.color = next.color;
      }
      if (pole)
        return live
          .filter((b) => band(b) === band(pole) && b.r < pole.r)
          .slice(0, 1)
          .map(key);
      break;
    }
    case "mirror": {
      // The central prism shatters both panels along a reflected row.
      if (hits.some((b) => b.type === "prism"))
        return nodes.filter((b) => b.r === nodes[0]?.r).map(key);
      for (const b of hits) {
        const twin = s.board[b.r + ":" + (8 - (b.r % 2) - b.c)];
        if (twin && !struck.has(key(twin)) && half(b) !== o.active) swap(twin, "prism");
      }
      break;
    }
    case "sorcerer": {
      // Dissolve the current color into wild bubbles before the next spell.
      const hue = o.palette[o.active];
      if (hits.some((b) => b.color === hue))
        for (const b of normal.filter((b) => b.color === hue).slice(0, 2)) b.type = "prism";
      else
        swap(
          normal.find((b) => b.color === hue),
          "charge"
        );
    }
  }
  return [];
}
