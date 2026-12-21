// New runs opt in once. All counters use fired shots, so pausing, aiming and
// saving can never run down a fuse or change a moving target.
const key = (r, c) => r + ":" + c;
const list = (s) => Object.values(s.board);
const plain = (b) => b && !b.goal && !b.guardRole && !b.ring && !b.feature && b.type === "normal";
const byDepth = (a, b) => b.r - a.r || a.c - b.c;
const isShell = (b) => ["ice", "chain", "armor", "seal"].includes(b.type);
export const evolutions = {
  ember: ["Firewheel", "Match 4 or more to hit up to 5 nearby bubbles."],
  lumi: ["Icebreaker", "Match 3 or more to hit up to 3 shells."],
  volt: ["Forked lightning", "Bank a match to hit up to 6 bubbles of that color."],
  pip: ["Side pockets", "Bank a match to hit up to 3 bubbles on each wall."],
  moss: ["Root cutter", "Every third match in a streak hits up to 3 top bubbles."],
  nyx: ["Undercurrent", "Match exactly 3 to hit up to 5 low bubbles."],
  tansy: ["Color wheel", "Match 4 or more to hit 1 bubble of each color."],
  rook: ["Crossfire", "Match exactly 3 to hit up to 6 bubbles in that row and column."],
};
export const curses = {
  claw: ["Obsidian claw", "Each match hits 2 extra bubbles. You get 1 fewer miss."],
  bell: ["Hollow bell", "Earn 3 gold per bank match. Missed counters push the board down farther."],
};
export function bargains(s, abilities, hero) {
  if (!s.adventureRules || !s.progression || s.phase !== "shop" || s.route !== "shop") return [];
  const owned = abilities.filter((a) => s.build[a.id]);
  const available = owned
    .filter(
      (a) =>
        !a.legendary &&
        !a.requires &&
        a.id !== hero.ability &&
        !owned.some((v) => v.requires?.[a.id])
    )
    .sort((a, b) => s.build[a.id] - s.build[b.id]);
  const offers = [];
  if (!s.ascended && available.length >= 2) {
    const pair = available.slice(0, 2);
    const [name, detail] = evolutions[s.hero];
    offers.push({
      id: "evolve",
      pair: pair.map((a) => a.id),
      name: "Trade for " + name,
      detail:
        "Give up " +
        pair.map((a) => a.name + " (Lv. " + s.build[a.id] + ")").join(" and ") +
        ". " +
        detail,
    });
  }
  if (!s.curse)
    for (const [id, [name, detail]] of Object.entries(curses)) offers.push({ id, name, detail });
  return offers;
}
export function evolutionHits(s, origin, match, banks, pool) {
  const dist = (b) => (origin.r - b.r) ** 2 + (origin.c - b.c) ** 2;
  const close = [...pool].sort((a, b) => dist(a) - dist(b));
  const hits = s.curse === "claw" ? close.slice(0, 2) : [];
  if (!s.ascended) return hits;
  const rest = close.filter((b) => !hits.includes(b));
  switch (s.hero) {
    case "ember":
      if (match >= 4) hits.push(...rest.slice(0, 5));
      break;
    case "lumi":
      if (match >= 3) hits.push(...rest.filter(isShell).slice(0, 3));
      break;
    case "volt":
      if (banks) hits.push(...rest.filter((b) => b.color === origin.color).slice(0, 6));
      break;
    case "pip":
      if (banks)
        for (const side of [0, 1])
          hits.push(...rest.filter((b) => b.c === (side ? 8 - (b.r % 2) : 0)).slice(0, 3));
      break;
    case "moss":
      if (s.streak % 3 === 0) hits.push(...rest.sort((a, b) => a.r - b.r).slice(0, 3));
      break;
    case "nyx":
      if (match === 3) hits.push(...rest.sort(byDepth).slice(0, 5));
      break;
    case "tansy":
      if (match >= 4)
        hits.push(...rest.filter((b, i) => rest.findIndex((v) => v.color === b.color) === i));
      break;
    case "rook":
      if (match === 3)
        hits.push(...rest.filter((b) => b.r === origin.r || b.c === origin.c).slice(0, 6));
      break;
  }
  return hits;
}
export function terrain(s) {
  if (!s.adventureRules || s.boss || s.wave < 2) return;
  const front = list(s).filter(plain).sort(byDepth);
  if (!front.length) return;
  // Leave the opening lanes alone. These features occupy real hexes.
  if (s.world === 0) {
    const r = Math.max(...list(s).map((b) => b.r)) + 2;
    if (r <= 10) {
      const c = s.wave % 2 ? 1 : 5;
      for (let i = 0; i < 3; i++)
        s.board[key(r, c + i)] = {
          r,
          c: c + i,
          color: i === 2 ? s.next : s.current,
          type: "normal",
          feature: i ? "fruit" : "anchor",
        };
    }
  } else if (s.world === 1) {
    for (const b of front.slice(0, 3)) {
      b.type = "ice";
      b.feature = "wall";
    }
    const lever = front.slice(3).find((b) => b.color === s.next) || front[3];
    if (lever) lever.feature = "switch";
  } else if (s.world === 2) {
    const block = front.find((b) => b.c >= 2 && b.c <= 6) || front[0];
    block.type = "armor";
    block.feature = "gate";
  } else if (s.world === 3) {
    s.portals = [
      { x: 54, y: 406, to: 1 },
      { x: 300, y: 351, to: 0 },
    ];
  } else {
    const seed = front.find((b) => b.r >= 2) || front[0];
    seed.feature = "blight";
    seed.type = "armor";
  }
}
export function anchored(s, b, excluded) {
  if (b.r === 0 || b.feature === "anchor") return true;
  if (b.feature !== "vine") return false;
  const root = s.board[b.root];
  return root?.guardRole === "root" && !excluded?.has(b.root);
}
export function move(s, neighbors) {
  if (!s.adventureRules || s.boss || s.puzzle) return false;
  const all = list(s);
  s.motionChanges = [];
  if (s.world === 4 && s.encounterShots % 3 === 0) {
    const blight = all.filter((b) => b.feature === "blight" && isShell(b));
    if (blight.length < 5)
      for (const b of blight) {
        const next = neighbors(b.r, b.c)
          .map((p) => s.board[key(...p)])
          .find(plain);
        if (next) {
          next.type = "armor";
          next.feature = "blight";
          break;
        }
      }
  }
  if (s.last.rowArrival) return false;
  function cycle(group) {
    if (group.length < 2) return;
    group.forEach((b, i) => {
      const to = group[(i + 1) % group.length];
      s.board[key(to.r, to.c)] = { ...b, r: to.r, c: to.c };
      s.motionChanges.push({ from: [b.r, b.c], to: [to.r, to.c] });
    });
  }
  if (s.world === 2) {
    const gate = all.find((b) => b.feature === "gate" && b.type === "armor");
    if (gate) {
      const d = gate.dir || 1;
      const next = [d, -d].map((n) => s.board[key(gate.r, gate.c + n)]).find(plain);
      if (next) {
        gate.dir = next.c - gate.c;
        cycle([gate, next]);
      }
    }
  }
  if (s.world === 3 && s.encounterShots % 3 === 0) {
    for (const b of all.sort(byDepth)) {
      const group = neighbors(b.r, b.c)
        .map((p) => s.board[key(...p)])
        .filter(Boolean);
      if (group.length === 6) {
        cycle(
          group.sort((u, v) => Math.atan2(u.r - b.r, u.c - b.c) - Math.atan2(v.r - b.r, v.c - b.c))
        );
        break;
      }
    }
  }
  return s.motionChanges.length > 0;
}
export function guardianTurn(s, neighbors) {
  if (!s.adventureRules || !s.boss) return;
  const boss = s.boss,
    all = list(s).sort(byDepth);
  for (const b of all) {
    if (b.feature === "fuse" && --b.fuse <= 0) {
      s.offset += 12 * b.heat;
      delete b.feature;
      b.type = "armor";
      s.last.erupted = true;
    }
    if (b.feature === "illusion" && --b.life <= 0) {
      delete s.board[key(b.r, b.c)];
      s.last.faded = true;
    }
  }
  if (s.last.faded) {
    // A shot may have attached to an image while it was solid.
    const queue = list(s).filter((b) => anchored(s, b)),
      seen = new Set(queue);
    for (const b of queue)
      for (const pos of neighbors(b.r, b.c)) {
        const n = s.board[key(...pos)];
        if (n && !seen.has(n)) {
          seen.add(n);
          queue.push(n);
        }
      }
    for (const b of list(s)) if (!seen.has(b)) delete s.board[key(b.r, b.c)];
  }
  if (s.last.counter) {
    boss.rage = 0;
    return;
  }
  if (!s.last.attack) return;
  boss.rage = Math.min(3, (boss.rage || 0) + 1);
  if (boss.stage === 2 && boss.rage >= 2) boss.countdown = 1;
  s.offset += (boss.rage - 1) * 14 + (s.curse === "bell" ? 24 : 0);
  guardianHazards(s, neighbors);
}
// Place the second phase's hazards before choosing a reachable counter.
export function guardianHazards(s, neighbors) {
  if (!s.adventureRules || !s.boss) return;
  const boss = s.boss,
    all = list(s).sort(byDepth);
  const free = all.filter((b) => !b.goal && !b.guardRole && !b.feature);
  const add = (base, props, dir = 1) => {
    if (!base) return;
    const pos = neighbors(base.r, base.c)
      .filter(([r, c]) => r <= 9 && r > base.r && !s.board[key(r, c)])
      .sort((a, b) => dir * (b[1] - a[1]))[0];
    if (!pos) return;
    const [r, c] = pos;
    s.board[key(r, c)] = { r, c, type: "normal", color: base.color, ...props };
    return true;
  };
  switch (boss.id) {
    case "slime":
    case "golem":
      if (boss.stage === 2)
        for (const b of free.filter(plain).slice(0, 2))
          b.type = boss.id === "slime" ? "armor" : "chain";
      break;
    case "thorn": {
      const root = all.find((b) => b.guardRole === "root");
      if (root)
        for (const b of free.filter((b) => b.r > root.r).slice(0, 2)) {
          b.feature = "vine";
          b.root = key(root.r, root.c);
        }
      break;
    }
    case "snow":
    case "dragon":
      for (const b of free.slice(0, 2)) {
        b.type = "ice";
        b.feature = "wall";
      }
      break;
    case "forge":
      for (const b of free.slice(0, boss.stage === 2 ? 2 : 1)) {
        b.type = "bomb";
        b.feature = "fuse";
        b.fuse = 3;
        b.heat = Math.min(3, Math.max(1, boss.attacks));
      }
      break;
    case "roc":
    case "manta": {
      const dir = -(boss.wind || -1);
      boss.wind = dir;
      const edge = all.filter((b) => b.r < 9).sort((a, b) => dir * (a.c - b.c));
      let count = 0;
      for (const base of edge) {
        if (add(base, { feature: "gust" }, dir) && ++count === 2) break;
      }
      break;
    }
    case "mirror":
    case "sorcerer":
      for (const b of free.filter((b) => b.r < 9).slice(0, 2)) {
        const other = free.find((x) => x.color !== b.color);
        add(b, { color: other?.color || b.color, feature: "illusion", life: 2 });
      }
      break;
  }
}

export const vaultFields = [
  "board",
  "current",
  "next",
  "offset",
  "portals",
  "mechanisms",
  "ring",
  "motionChanges",
  "last",
  "boardTitle",
  "armed",
  "signatureActive",
];
export function enterVault(s) {
  // Suspend only board fields. A retry or save never replays a reward.
  const suspended = {};
  for (const k of vaultFields) suspended[k] = s[k];
  const colors = ["rose", "mint", "gold"];
  if (s.wave === 5) colors.reverse();
  s.puzzle = { suspended, left: 5, earned: 0, colors };
  Object.assign(s, {
    board: {},
    offset: 0,
    portals: [],
    mechanisms: [],
    motionChanges: [],
    last: null,
    ring: null,
    armed: null,
    signatureActive: false,
    boardTitle: "Treasure vault",
    current: colors[0],
    next: colors[1],
  });
  // Each island has one lock and a matching pair with a key. Clearing a pair
  // unlocks the matching chest. A chest pays only on a subsequent match.
  for (let i = 0; i < 3; i++) {
    const c = i * 3;
    for (const r of [3, 5])
      for (const j of [c, c + 1]) {
        s.board[key(r, j)] = {
          r,
          c: j,
          color: colors[i],
          type: "normal",
          feature: r === 3 ? "lock" : "key",
          vault: i,
        };
      }
    s.board[key(4, c + 1)] = {
      r: 4,
      c: c + 1,
      type: "normal",
      feature: "lock",
      color: colors[i],
      vault: i,
    };
  }
}
export function vaultTarget(s, path, neighbors) {
  return path.slot
    ? neighbors(...path.slot)
        .map((pos) => s.board[key(...pos)])
        .find((b) => b && b.color === path.color && b.feature !== "lock")
    : null;
}
export function vaultShot(s, path, neighbors) {
  const p = s.puzzle,
    removed = [];
  p.left--;
  s.totalShots++;
  s.totalBanks += path.banks;
  const hit = vaultTarget(s, path, neighbors);
  if (hit) {
    for (const b of list(s).filter((b) => b.vault === hit.vault)) {
      if (b.feature === "lock") b.feature = "chest";
      else {
        removed.push({ ...b, offset: 0, fall: false, depth: 0 });
        delete s.board[key(b.r, b.c)];
      }
    }
    if (hit.feature === "chest") p.earned += 10;
  }
  const result = {
    removed,
    matched: removed.length,
    dropped: 0,
    extra: 0,
    points: 0,
    banks: path.banks,
    cracked: 0,
    reactions: [],
    vaultHit: hit?.feature,
  };
  if (p.left === 0 || !list(s).length) {
    Object.assign(s, p.suspended);
    delete s.puzzle;
    s.gold += p.earned;
    result.vaultPaid = p.earned;
  } else {
    const colors = p.colors.filter((color) => list(s).some((b) => b.color === color));
    s.current = colors.includes(s.next) ? s.next : colors[0];
    s.next = colors[(colors.indexOf(s.current) + 1) % colors.length];
  }
  s.last = result;
  return result;
}

export function tip(s) {
  if (!s.adventureRules || s.phase !== "play") return "";
  if (s.puzzle) return "";
  if (s.last?.vaultPaid != null) return "Treasure vault · " + s.last.vaultPaid + " gold";
  if (s.last?.erupted) return "A bomb pushed the board down.";
  const cells = list(s);
  if (s.boss) {
    if (s.boss.riposte === s.totalShots + 1) return "";
    if (cells.some((b) => b.feature === "fuse")) return "Pop the bombs before they explode.";
    if (cells.some((b) => b.feature === "illusion"))
      return "Dotted bubbles disappear after 2 shots.";
    if (cells.some((b) => b.feature === "vine" && s.board[b.root]))
      return "Pop the root to release the vines.";
    if (s.boss.wind)
      return s.boss.wind > 0 ? "Next gust comes from the right." : "Next gust comes from the left.";
    if (s.boss.rage && s.boss.countdown === 1) return "Counter now to stop the extra push.";
    return "";
  }
  if (s.ring?.paid || s.last?.ringGold || s.last?.expiredRing || s.last?.earnedDelay) return "";
  if (
    s.encounterShots < 2 &&
    (s.world === 3 ||
      cells.some((b) => b.feature === ["anchor", "switch", "gate", null, "blight"][s.world]))
  )
    return [
      "Pop the anchor to drop the island.",
      "Match the switch to break the ice.",
      "Crack the moving shield to stop it.",
      "A group turns every 3 shots.",
      "Crack the purple shells before they spread.",
    ][s.world];
  return "";
}
