// Standard expeditions take a copy at launch. No camp references survive into a run.
// All linear upgrades amplify intentional shooting (matches, banks, drops, streaks, wards)
// rather than blind misses, preserving the 0% random-throw win rate floor.
// Adventure previews and run setup use the same caps. Saved runs keep their snapshot.
export function perkEffects(id, level) {
  const n = Math.max(0, Math.min(5, level || 0));
  switch (id) {
    case "arsenal":
      return { power: Math.min(3, 1 + n), momentum: [0, 0, 0, 1, 2, 4][n] };
    case "spark":
      return { charge: Math.min(3, n), refund: n === 5 ? 2 : Number(n >= 3), splash: n >= 4 };
    case "ward":
      return { opening: Math.min(2, n), core: Math.max(0, n - 2) };
    case "focus":
      return { strength: Math.min(3, n), split: n >= 3, gold: Math.max(0, n - 3) };
    case "fieldkit":
      return { ammo: ["bomb", "rainbow", "split", "pierce", "homing"].slice(0, n), bonus: n >= 3 };
    case "resolve":
      return { lift: n * 6 };
    case "fortune":
      return { gold: 12 + n * 5, elite: n === 5 ? 8 : 0 };
    case "market":
      return { power: n, relic: n * 2, rare: n === 5 };
    case "reroll":
      return { free: n, discount: n >= 3 };
    case "countercraft":
      return { lift: n * 6, pierce: n >= 3, momentum: Math.max(0, n - 3) };
  }
}
export const prices = {
  hero: [45, 90, 140, 200, 275],
  launcher: [40, 80, 125, 175, 240],
  companion: [35, 65, 100, 145, 200],
};

export const training = {
  ember: [
    "Every third match strikes one more neighbor.",
    "Every third match also reaches two bubbles in the next ring.",
    "Match 5 or more during a streak to hit an extra outer bubble.",
    "Once per board, match 6 or more for a bomb.",
    "Every fifth match in a streak hits 2 high supports.",
  ],
  lumi: [
    "Make 4 straight matches to slow the board.",
    "A streak of six also earns a piercing bubble.",
    "Break a shell during a streak to hit a neighbor.",
    "First streak of five per board earns 4 gold.",
    "Every third match in a streak removes ice or armor from a regular bubble.",
  ],
  volt: [
    "Bank matches strike one more bubble of the same color.",
    "Match 5 or more to hit a high bubble of the same color.",
    "Bank matches earn 1 momentum.",
    "Once per board, bank a match of 4 or more for a split shot.",
    "Match 6 or more during a streak to hit 2 more of that color.",
  ],
  pip: [
    "The first bank match on each board earns 3 gold.",
    "Once per board, drop 3 or more with a bank match for a split shot.",
    "Double-bank matches strike one high support.",
    "First exact triple per board earns 3 gold.",
    "Once per board, drop 5 or more with a bank match for a homing shot.",
  ],
  moss: [
    "Once per board, drop 4 or more for a homing shot.",
    "Homing shots also strike a high support.",
    "Once per board, drop 5 or more for 3 gold.",
    "Once per board, drop 6 or more for a rainbow shot.",
    "Every third match in a streak hits 2 low bubbles if the previous shot dropped 3 or more.",
  ],
  nyx: [
    "Match 5 or more to hit 2 outer bubbles.",
    "Once per board, drop 5 or more for a bomb.",
    "Match 6 or more during a streak to cut a high anchor.",
    "Once per board, match 5 or more for 4 gold.",
    "Match right after a drop of 6 or more to hit 2 outer bubbles.",
  ],
  tansy: [
    "First exact triple per board earns a rainbow bubble.",
    "Prism matches also strike two neighbors.",
    "Exact triples earn 1 momentum.",
    "First prism match per board earns 4 gold.",
    "Once per board, match 5 or more for a rainbow shot.",
  ],
  rook: [
    "Every fourth match strikes the lowest bubble.",
    "Every fourth match also hits a bubble across the board.",
    "Triples during a streak hit a nearby bubble.",
    "Your first double-bank match per board gives you a piercing shot.",
    "Every third match in a streak hits a high support.",
  ],
  sprig: [
    "Start with a rainbow bubble.",
    "First exact triple per board earns a piercing bubble.",
    "Exact triples earn 2 bonus gold once per board.",
    "Once per board, drop 4 or more for 1 momentum.",
    "Start each Adventure with another rainbow shot.",
  ],
  sunforge: [
    "Match in your first 3 shots to hit a neighbor once per board.",
    "Your first match in the opening 3 shots hits 2 outer bubbles.",
    "Once per board, match 4 or more in your first 3 shots for 3 gold.",
    "Once per board, match 5 or more during a streak to hit a neighbor.",
    "Once per Adventure, match 5 or more for a bomb.",
  ],
  icewind: [
    "Protect the first miss each Adventure.",
    "Your first streak of 4 per board slows the board.",
    "Streak of five grants 1 momentum.",
    "First shell break per board earns 3 gold.",
    "Once per Adventure, make 5 straight matches to clear a miss.",
  ],
  comet: [
    "Bank matches strike one more neighbor.",
    "First double-bank match per board earns a bomb.",
    "Bank matches earn 2 gold once per board.",
    "Once per board, drop 4 or more with a bank match for a split shot.",
    "Your first double-bank match each Adventure hits 2 high bubbles.",
  ],
  moonweaver: [
    "Once per board, drop 4 or more to slow the board.",
    "Once per board, match 6 or more for a split shot.",
    "Drops of five or more earn 3 gold once per board.",
    "Once per board, drop 7 or more for a homing shot.",
    "Once per Adventure, drop 6 or more to slow the board.",
  ],
  moth: [
    "Every third match in a streak hits a neighbor.",
    "First bomb reaction per board earns 3 gold.",
    "Match 5 or more during a streak to hit an extra neighbor.",
    "Once per board, drop 5 or more for a bomb.",
    "Once per Adventure, match 6 or more for a bomb.",
  ],
  frostling: [
    "Bank matches during a streak hit a neighbor.",
    "First shell break per board grants 1 momentum.",
    "Bank matches earn 2 gold once per board.",
    "Once per board, bank a match of 4 or more for a piercing shot.",
    "Once per Adventure, bank a match to thaw an ice or armor bubble.",
  ],
  wisp: [
    "Once per board, drop 4 or more for 2 gold.",
    "Prism matches during a streak hit a neighbor.",
    "Once per board, drop 5 or more for 1 momentum.",
    "Your first prism match per board gives you a split shot.",
    "Once per Adventure, drop 5 or more for a rainbow shot.",
  ],
  clockling: [
    "Every third match in a streak hits a low bubble.",
    "Once per board, earn 2 gold on a multiple of 4 matches across the Adventure.",
    "Bank matches during a streak hit one reflected bubble.",
    "Your first streak of 4 per board gives you a homing shot.",
    "Once per Adventure, make 5 straight matches to hit 2 low bubbles.",
  ],
  orbitling: [
    "Match 5 or more during a streak to hit an outer bubble.",
    "Once per board, match 5 or more for 3 gold.",
    "Match right after a drop of 5 or more to cut a high anchor.",
    "Once per board, drop 6 or more for a piercing shot.",
    "Once per Adventure, match 6 or more to hit 2 outer bubbles.",
  ],
};

// Squad Aura I (Mastery 4)
export const gifts = {
  ember: "Your first explosive shot hits an extra outer bubble.",
  lumi: "Ignore your first miss.",
  volt: "First bank match gives 1 momentum.",
  pip: "First bank match gives 3 gold.",
  moss: "First drop of 5 or more gives Homing ammo.",
  nyx: "Your first drop of 4 or more slows the board.",
  tansy: "First prism match gives Rainbow ammo.",
  rook: "Your first spell gets 1 charge back.",
};

// Squad Aura II (Mastery 6)
export const gifts2 = {
  ember: "First match of 6 or more gives 4 gold.",
  lumi: "Earn 4 gold the first time you make 5 straight matches.",
  volt: "First bank match of 4 or more gives Piercing ammo.",
  pip: "First double-bank match gives Split ammo.",
  moss: "First drop of 6 or more gives 5 gold.",
  nyx: "First match of 5 or more cuts a top anchor.",
  tansy: "First exact triple gives 1 momentum.",
  rook: "Hit 2 low bubbles the first time you make 4 straight matches.",
};

// Squad Aura III (Mastery 10)
export const gifts3 = {
  ember: "Once per board, match 6 or more during a streak to hit 2 outer bubbles.",
  lumi: "Once per board, make 5 straight matches to slow the board.",
  volt: "First double-bank match arcs to 3 matching bubbles.",
  pip: "First double-bank match per board gives 4 gold.",
  moss: "First drop of 5 or more per board gives Rainbow ammo.",
  nyx: "Once per Adventure, match right after a drop of 6 or more to hit 2 high anchors.",
  tansy: "First match of 5 or more gives 2 momentum.",
  rook: "Once per board, make 4 straight matches to hit a low bubble.",
};

export function snapshot(opts, hero, launcher, companion = null) {
  const {
    levels = {},
    team = [],
    team2 = [],
    team3 = [],
    masterworkLaunchers = [],
    masterworkCompanions = [],
    auraAmplifier = false,
  } = opts;
  const level = (id) => {
    const n = Number(levels[id]);
    return Number.isInteger(n) && n >= 1 && n <= 5 ? n : 0;
  };
  return {
    hero: level(hero),
    launcher: level(launcher),
    companion: companion ? level(companion) : 0,
    team: Object.keys(gifts).filter((id) => team.includes(id)),
    team2: Object.keys(gifts2).filter((id) => team2.includes(id)),
    team3: Object.keys(gifts3).filter((id) => team3.includes(id)),
    masterworkLaunchers: Array.isArray(masterworkLaunchers) ? [...masterworkLaunchers] : [],
    masterworkCompanions: Array.isArray(masterworkCompanions) ? [...masterworkCompanions] : [],
    auraAmplifier: !!auraAmplifier,
    used: {},
  };
}

export function once(s, id, board = false) {
  const used = s.training.used,
    key = board ? id + "." + s.wave + "." + s.section + "." + (s.boss?.id || "") : id;
  if (used[key]) return false;
  used[key] = true;
  return true;
}

export function gift(s, id) {
  return s.training?.team.includes(id) && once(s, id);
}

export function gift2(s, id) {
  return s.training?.team2?.includes(id) && once(s, "aura2:" + id);
}

export function gift3(s, id, board = false) {
  return s.training?.team3?.includes(id) && once(s, "aura3:" + id, board);
}

function mwLauncher(s, id) {
  return s.training?.masterworkLaunchers?.includes(id) && once(s, "mwl:" + id);
}

function mwCompanion(s, id) {
  return s.training?.masterworkCompanions?.includes(id) && once(s, "mwc:" + id);
}

let activeFxSink = null;
function pushFx(s, field, fx) {
  const dest = activeFxSink || s.last;
  if (!dest) return;
  (dest[field] ??= []).push(fx);
}

export function strikes(
  s,
  { near, ring, same, low, echo, struck, cracked },
  target,
  size,
  bank,
  prism,
  special,
  fxSink = null
) {
  const prevSink = activeFxSink;
  activeFxSink = fxSink;
  try {
    return runStrikes(
      s,
      { near, ring, same, low, echo, struck, cracked },
      target,
      size,
      bank,
      prism,
      special
    );
  } finally {
    activeFxSink = prevSink;
  }
}

function runStrikes(
  s,
  { near, ring, same, low, echo, struck, cracked },
  target,
  size,
  bank,
  prism,
  special
) {
  const { hero: h, launcher: l, companion: c = 0 } = s.training;
  const amp = s.training?.auraAmplifier ? 1 : 0;
  const high = low.slice().reverse();
  // Thaw ordinary shells only. A guardian objective must still be earned.
  const thaw = () => {
    const key = low.find(
      (k) =>
        !struck?.has(k) &&
        !s.board[k]?.goal &&
        !s.board[k]?.guardRole &&
        ["ice", "armor"].includes(s.board[k]?.type)
    );
    if (key === undefined) return false;
    s.board[key].type = "normal";
    return true;
  };
  if (s.hero === "lumi" && h >= 5 && s.streak > 0 && s.streak % 3 === 0) thaw();
  if (
    bank &&
    s.training.masterworkCompanions?.includes("frostling") &&
    !s.training.used["mwc:frostling"] &&
    thaw()
  )
    mwCompanion(s, "frostling");
  const sample = (pool, n) =>
    pool
      .slice(0, n)
      .map((k) => s.board[k])
      .filter(Boolean)
      .map((b) => ({ r: b.r, c: b.c }));
  if (h) {
    switch (s.hero) {
      case "ember":
        if (s.totalMatches % 3 === 0) {
          target(near, 1);
          if (h >= 2) target(ring, 2);
        }
        if (h >= 3 && size >= 5 && s.streak >= 2) target(ring, 1);
        if (h >= 5 && s.streak > 0 && s.streak % 5 === 0) target(high, 2);
        break;
      case "lumi":
        if (h >= 3 && cracked && s.streak >= 2) target(near, 1);
        break;
      case "volt":
        if (bank) target(same, 1);
        if (h >= 2 && size >= 5)
          target(
            same.slice().sort((a, b) => s.board[a].r - s.board[b].r),
            1
          );
        if (h >= 5 && size >= 6 && s.streak >= 2) target(same, 2);
        break;
      case "pip":
        if (h >= 3 && bank >= 2) target(high, 1);
        break;
      case "moss":
        if (h >= 2 && special === "homing") target(high, 1);
        if (h >= 5 && s.last?.dropped >= 3 && s.streak > 0 && s.streak % 3 === 0) target(low, 2);
        break;
      case "nyx":
        if (size >= 5) target(ring, 2);
        if (h >= 3 && size >= 6 && s.streak >= 2) target(high, 1);
        if (h >= 5 && s.last?.dropped >= 6) target(ring, 2);
        break;
      case "tansy":
        if (h >= 2 && prism) target(near, 2);
        break;
      case "rook":
        if (s.totalMatches % 4 === 0) {
          target(low, 1);
          if (h >= 2) target(echo, 1);
        }
        if (h >= 3 && size === 3 && s.streak >= 2) target(near, 1);
        if (h >= 5 && s.streak > 0 && s.streak % 3 === 0) target(high, 1);
        break;
    }
  }
  if (l && s.launcher === "comet" && bank) {
    target(near, 1);
    pushFx(s, "launcherFx", {
      id: "comet",
      tier: l,
      kind: "ricochet",
      targets: sample(near, 1),
    });
  }
  if (l && s.launcher === "sunforge" && s.encounterShots <= 3 && once(s, "flare", true)) {
    target(near, 1);
    if (l >= 2) target(ring, 2);
    pushFx(s, "launcherFx", {
      id: "sunforge",
      tier: l,
      kind: "flare",
      targets: sample(l >= 2 ? ring : near, l >= 2 ? 2 : 1),
    });
  }
  if (
    l >= 4 &&
    s.launcher === "sunforge" &&
    size >= 5 &&
    s.streak >= 2 &&
    once(s, "sunflare5", true)
  ) {
    target(near, 1);
    pushFx(s, "launcherFx", {
      id: "sunforge",
      tier: l,
      kind: "flare",
      targets: sample(near, 1),
    });
  }
  if (c && s.companion) {
    switch (s.companion) {
      case "moth":
        if (s.streak > 0 && s.streak % 3 === 0) {
          target(near, 1);
          pushFx(s, "companionFx", {
            id: "moth",
            tier: c,
            kind: "lantern",
            targets: sample(near, 1),
          });
        }
        if (c >= 3 && size >= 5 && s.streak >= 2) {
          target(near, 1);
          pushFx(s, "companionFx", {
            id: "moth",
            tier: c,
            kind: "solar",
            targets: sample(near, 2),
          });
        }
        break;
      case "frostling":
        if (bank && s.streak >= 2) {
          target(near, 1);
          pushFx(s, "companionFx", {
            id: "frostling",
            tier: c,
            kind: "frost",
            targets: sample(near, 2),
          });
        }
        break;
      case "wisp":
        if (c >= 2 && prism && s.streak >= 2) {
          target(near, 1);
          pushFx(s, "companionFx", {
            id: "wisp",
            tier: c,
            kind: "prism",
            targets: sample(near, 2),
          });
        }
        break;
      case "clockling":
        if (s.streak > 0 && s.streak % 3 === 0) {
          target(low, 1);
          pushFx(s, "companionFx", {
            id: "clockling",
            tier: c,
            kind: "gear",
            targets: sample(low, 1),
          });
        }
        if (c >= 3 && bank && s.streak >= 2) {
          target(echo, 1);
          pushFx(s, "companionFx", {
            id: "clockling",
            tier: c,
            kind: "echo",
            targets: sample(echo, 2),
          });
        }
        break;
      case "orbitling":
        if (size >= 5 && s.streak >= 2) {
          target(ring, 1);
          pushFx(s, "companionFx", {
            id: "orbitling",
            tier: c,
            kind: "orbit",
            targets: sample(ring, 2),
          });
        }
        if (c >= 3 && s.last?.dropped >= 5) {
          target(high, 1);
          pushFx(s, "companionFx", {
            id: "orbitling",
            tier: c,
            kind: "vortex",
            targets: sample(high, 2),
          });
        }
        break;
    }
  }
  if (special === "bomb" && gift(s, "ember")) target(ring, 1 + amp);
  if (size >= 5 && gift2(s, "nyx")) target(high, 1 + amp);
  if (s.streak === 4 && gift2(s, "rook")) target(low, 2 + amp);
  // Squad Aura III (Mastery 10) strikes
  if (size >= 6 && s.streak >= 2 && gift3(s, "ember", true)) target(ring, 2 + amp);
  if (bank >= 2 && gift3(s, "volt")) target(same, 3 + amp);
  if (s.last?.dropped >= 6 && gift3(s, "nyx")) target(high, 2 + amp);
  if (s.streak === 4 && gift3(s, "rook", true)) target(low, 1 + amp);
  // Masterwork account-wide strikes
  if (bank >= 2 && mwLauncher(s, "comet")) {
    target(high, 2);
    pushFx(s, "launcherFx", {
      id: "comet",
      tier: 5,
      masterwork: true,
      kind: "ricochet",
      targets: sample(high, 2),
    });
  }
  if (s.streak === 5 && mwCompanion(s, "clockling")) {
    target(low, 2);
    pushFx(s, "companionFx", {
      id: "clockling",
      tier: 5,
      masterwork: true,
      kind: "echo",
      targets: sample(low, 2),
    });
  }
  if (size >= 6 && mwCompanion(s, "orbitling")) {
    target(ring, 2);
    pushFx(s, "companionFx", {
      id: "orbitling",
      tier: 5,
      masterwork: true,
      kind: "vortex",
      targets: sample(ring, 2),
    });
  }
}

export function afterShot(s, size, prism, ammo, lift) {
  const { hero: h, launcher: l, companion: c = 0 } = s.training,
    { banks, dropped } = s.last;
  const auraGold = (n) => (s.training?.auraAmplifier ? Math.ceil(n * 1.5) : n);
  const board = (id) => once(s, id, true);
  const relief = () => lift(s, 16);
  const give = (id) => ammo(s, id);
  if (dropped >= 5 && gift(s, "moss")) give("homing");
  if (dropped >= 4 && gift(s, "nyx")) relief();
  // Clean skill-gated Resolve Forge perk (Ranks 1-5): streak of 4+ or drop of 5+ lifts board +6/rank & restores a miss once/board.
  const resolveRank = s.perks?.resolve || 0;
  if (resolveRank > 0 && (s.streak >= 4 || dropped >= 5) && board("resolve")) {
    lift(s, perkEffects("resolve", resolveRank).lift);
    s.shots = Math.max(0, s.shots - 1);
  }
  if (!size) return;
  if (banks && gift(s, "pip")) s.gold += auraGold(3);
  if (banks && gift(s, "volt")) s.momentum = Math.min(10, (s.momentum || 0) + 1);
  if (prism && gift(s, "tansy")) give("rainbow");
  // Squad Aura II (Mastery 6)
  if (size >= 6 && gift2(s, "ember")) s.gold += auraGold(4);
  if (s.streak === 5 && gift2(s, "lumi")) s.gold += auraGold(4);
  if (banks && size >= 4 && gift2(s, "volt")) give("pierce");
  if (banks >= 2 && gift2(s, "pip")) give("split");
  if (dropped >= 6 && gift2(s, "moss")) s.gold += auraGold(5);
  if (size === 3 && gift2(s, "tansy")) s.momentum = Math.min(10, (s.momentum || 0) + 1);
  // Squad Aura III (Mastery 10)
  if (s.streak === 5 && gift3(s, "lumi", true)) lift(s, 12);
  if (banks >= 2 && gift3(s, "pip", true)) s.gold += auraGold(4);
  if (dropped >= 5 && gift3(s, "moss", true)) give("rainbow");
  if (size >= 5 && gift3(s, "tansy")) s.momentum = Math.min(10, (s.momentum || 0) + 2);
  // Masterwork account-wide bonuses
  if (size >= 5 && mwLauncher(s, "sunforge")) {
    give("bomb");
    pushFx(s, "launcherFx", {
      id: "sunforge",
      tier: 5,
      masterwork: true,
      kind: "flare",
      targets: [],
    });
  }
  if (s.streak === 5 && mwLauncher(s, "icewind")) {
    s.shots = Math.max(0, s.shots - 1);
    pushFx(s, "launcherFx", {
      id: "icewind",
      tier: 5,
      masterwork: true,
      kind: "frost",
      targets: [],
    });
  }
  if (dropped >= 6 && mwLauncher(s, "moonweaver")) {
    lift(s, 14);
    pushFx(s, "launcherFx", {
      id: "moonweaver",
      tier: 5,
      masterwork: true,
      kind: "lift",
      targets: [],
    });
  }
  if (size >= 6 && mwCompanion(s, "moth")) {
    give("bomb");
    pushFx(s, "companionFx", { id: "moth", tier: 5, masterwork: true, kind: "solar", targets: [] });
  }
  if (dropped >= 5 && mwCompanion(s, "wisp")) {
    give("rainbow");
    pushFx(s, "companionFx", { id: "wisp", tier: 5, masterwork: true, kind: "prism", targets: [] });
  }
  if (
    perkEffects("fieldkit", s.perks.fieldkit).bonus &&
    s.encounterShots <= 3 &&
    size >= 5 &&
    board("opening")
  )
    give("bomb");
  if (perkEffects("focus", s.perks.focus).split && s.streak === 5 && board("focus")) give("split");
  if (size === 3) s.gold += perkEffects("focus", s.perks.focus).gold;
  if (h)
    switch (s.hero) {
      case "ember":
        if (h >= 4 && size >= 6 && board("ember6")) give("bomb");
        break;
      case "lumi":
        if (s.streak === 4) relief();
        if (h >= 2 && s.streak === 6) give("pierce");
        if (h >= 4 && s.streak === 5 && board("lumi5")) s.gold += 4;
        break;
      case "volt":
        if (h >= 3 && banks) s.momentum = Math.min(10, (s.momentum || 0) + 1);
        if (h >= 4 && banks && size >= 4 && board("volt4")) give("split");
        break;
      case "pip":
        if (banks && board("bank")) s.gold += 3;
        if (h >= 2 && banks && dropped >= 3 && board("bankDrop")) give("split");
        if (h >= 4 && size === 3 && board("pip3")) s.gold += 3;
        if (h >= 5 && banks && dropped >= 5 && board("pip5")) give("homing");
        break;
      case "moss":
        if (dropped >= 4 && board("hunt")) give("homing");
        if (h >= 3 && dropped >= 5 && board("moss5")) s.gold += 3;
        if (h >= 4 && dropped >= 6 && board("moss6")) give("rainbow");
        break;
      case "nyx":
        if (h >= 2 && dropped >= 5 && board("pull")) give("bomb");
        if (h >= 4 && size >= 5 && board("nyx5")) s.gold += 4;
        break;
      case "tansy":
        if (size === 3 && board("prism")) give("rainbow");
        if (h >= 3 && size === 3) s.momentum = Math.min(10, (s.momentum || 0) + 1);
        if (h >= 4 && prism && board("tansy4")) s.gold += 4;
        if (h >= 5 && size >= 5 && board("tansy5")) give("rainbow");
        break;
      case "rook":
        if (h >= 4 && banks >= 2 && board("rook4")) give("pierce");
        break;
    }
  if (l >= 2)
    switch (s.launcher) {
      case "sprig":
        if (size === 3 && board("triple")) {
          give("pierce");
          pushFx(s, "launcherFx", { id: "sprig", tier: l, kind: "prism", targets: [] });
        }
        if (l >= 3 && size === 3 && board("sprig3")) s.gold += 2;
        if (l >= 4 && dropped >= 4 && board("sprig4"))
          s.momentum = Math.min(10, (s.momentum || 0) + 1);
        break;
      case "sunforge":
        if (l >= 3 && s.encounterShots <= 3 && size >= 4 && board("sun3")) s.gold += 3;
        break;
      case "icewind":
        if (s.streak === 4 && board("ice")) {
          relief();
          pushFx(s, "launcherFx", { id: "icewind", tier: l, kind: "frost", targets: [] });
        }
        if (l >= 3 && s.streak === 5) s.momentum = Math.min(10, (s.momentum || 0) + 1);
        if (l >= 4 && s.last?.cracked && board("ice4")) s.gold += 3;
        break;
      case "comet":
        if (banks >= 2 && board("double")) {
          give("bomb");
          pushFx(s, "launcherFx", { id: "comet", tier: l, kind: "ricochet", targets: [] });
        }
        if (l >= 3 && banks && board("comet3")) s.gold += 2;
        if (l >= 4 && banks && dropped >= 4 && board("comet4")) give("split");
        break;
      case "moonweaver":
        if (size >= 6 && board("moon")) {
          give("split");
          pushFx(s, "launcherFx", { id: "moonweaver", tier: l, kind: "lift", targets: [] });
        }
        if (l >= 3 && dropped >= 5 && board("moon3")) s.gold += 3;
        if (l >= 4 && dropped >= 7 && board("moon4")) give("homing");
        break;
    }
  if (l && s.launcher === "moonweaver" && dropped >= 4 && board("tide")) {
    relief();
    pushFx(s, "launcherFx", { id: "moonweaver", tier: l, kind: "lift", targets: [] });
  }
  if (c && s.companion)
    switch (s.companion) {
      case "moth":
        if (c >= 2 && s.last?.reactions?.some((r) => r.kind === "bomb") && board("moth2")) {
          s.gold += 3;
          pushFx(s, "companionFx", { id: "moth", tier: c, kind: "lantern", targets: [] });
        }
        if (c >= 4 && dropped >= 5 && board("moth4")) {
          give("bomb");
          pushFx(s, "companionFx", { id: "moth", tier: c, kind: "solar", targets: [] });
        }
        break;
      case "frostling":
        if (c >= 2 && s.last?.cracked && board("flurry2")) {
          s.momentum = Math.min(10, (s.momentum || 0) + 1);
          pushFx(s, "companionFx", { id: "frostling", tier: c, kind: "frost", targets: [] });
        }
        if (c >= 3 && banks && board("flurry3")) s.gold += 2;
        if (c >= 4 && banks && size >= 4 && board("flurry4")) {
          give("pierce");
          pushFx(s, "companionFx", { id: "frostling", tier: c, kind: "frost", targets: [] });
        }
        break;
      case "wisp":
        if (dropped >= 4 && board("wisp1")) {
          s.gold += 2;
          pushFx(s, "companionFx", { id: "wisp", tier: c, kind: "prism", targets: [] });
        }
        if (c >= 3 && dropped >= 5 && board("wisp3"))
          s.momentum = Math.min(10, (s.momentum || 0) + 1);
        if (c >= 4 && prism && board("wisp4")) {
          give("split");
          pushFx(s, "companionFx", { id: "wisp", tier: c, kind: "prism", targets: [] });
        }
        break;
      case "clockling":
        if (c >= 2 && s.totalMatches % 4 === 0 && board("cog2")) {
          s.gold += 2;
          pushFx(s, "companionFx", { id: "clockling", tier: c, kind: "gear", targets: [] });
        }
        if (c >= 4 && s.streak === 4 && board("cog4")) {
          give("homing");
          pushFx(s, "companionFx", { id: "clockling", tier: c, kind: "echo", targets: [] });
        }
        break;
      case "orbitling":
        if (c >= 2 && size >= 5 && board("dot2")) {
          s.gold += 3;
          pushFx(s, "companionFx", { id: "orbitling", tier: c, kind: "orbit", targets: [] });
        }
        if (c >= 4 && dropped >= 6 && board("dot4")) {
          give("pierce");
          pushFx(s, "companionFx", { id: "orbitling", tier: c, kind: "vortex", targets: [] });
        }
        break;
    }
}
