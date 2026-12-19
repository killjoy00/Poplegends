// Standard expeditions take a copy at launch. No camp references survive into a run.
// All linear upgrades amplify intentional shooting (matches, banks, drops, streaks, wards)
// rather than blind misses, preserving the 0% random-throw win rate floor.
export const prices = {
  hero: [45, 90, 140, 200, 275],
  launcher: [40, 80, 125, 175, 240],
  companion: [35, 65, 100, 145, 200],
};

export const training = {
  ember: [
    "Every third match strikes one more neighbor.",
    "That burst also reaches two bubbles in the next ring.",
    "Matches of five or more ignite one extra bubble in the outer ring.",
    "First match of six per board stocks an explosive bubble.",
    "Masterwork: Every fifth match blasts two high supports.",
  ],
  lumi: [
    "A streak of four earns pressure relief.",
    "A streak of six also earns a piercing bubble.",
    "Cracking ice or armor strikes one adjacent bubble.",
    "First streak of five per board earns 4 gold.",
    "Masterwork: Every third streak match thaws an exposed shell.",
  ],
  volt: [
    "Bank matches strike one more bubble of the same color.",
    "Groups of five arc to a high support of the same color.",
    "Bank matches earn +1 momentum.",
    "First bank match of four per board stocks a splitting bubble.",
    "Masterwork: Groups of six arc to two additional same-color bubbles.",
  ],
  pip: [
    "The first bank match on each board earns 3 gold.",
    "The first bank drop of three per board earns a split bubble.",
    "Double-bank matches strike one high support.",
    "First exact triple per board earns 3 gold.",
    "Masterwork: Banked drops of five stock a homing bubble.",
  ],
  moss: [
    "The first drop of four per board earns homing ammo.",
    "Homing shots also strike a high support.",
    "Drops of five or more earn 3 gold.",
    "First drop of six per board stocks a rainbow bubble.",
    "Masterwork: Every third drop strikes two low bubbles.",
  ],
  nyx: [
    "Groups of five pull two more bubbles from the outer ring.",
    "The first drop of five per board earns a bomb.",
    "Matches of six or more cut one high anchor.",
    "First five-bubble match per board earns 4 gold.",
    "Masterwork: Drops of six pull two more distant bubbles.",
  ],
  tansy: [
    "First exact triple per board earns a rainbow bubble.",
    "Prism matches also strike two neighbors.",
    "Exact triples earn +1 momentum.",
    "First prism match per board earns 4 gold.",
    "Masterwork: Matches of five stock a rainbow bubble once per board.",
  ],
  rook: [
    "Every fourth match strikes the lowest bubble.",
    "That echo also hits a bubble across the board.",
    "Exact triples strike one bubble in the contact row.",
    "First double-bank per board stocks a piercing bubble.",
    "Masterwork: Every third match echoes onto a high support.",
  ],
  sprig: [
    "Start with a rainbow bubble.",
    "First exact triple per board earns a piercing bubble.",
    "Exact triples earn 2 bonus gold once per board.",
    "First drop of four per board earns +1 momentum.",
    "Masterwork: Start every expedition with +1 extra rainbow bubble (account-wide).",
  ],
  sunforge: [
    "First matching shot in the opening three strikes an extra neighbor.",
    "That flare also reaches two bubbles in the next ring.",
    "Opening matches of four or more earn 3 gold.",
    "First match of five per board plants a nearby burst strike.",
    "Masterwork: First five-bubble match each expedition stocks a bomb (account-wide).",
  ],
  icewind: [
    "Protect the first miss each expedition.",
    "First streak of four per board earns pressure relief.",
    "Streak of five grants +1 momentum.",
    "First shell break per board earns 3 gold.",
    "Masterwork: First streak of five each expedition restores a miss (account-wide).",
  ],
  comet: [
    "Bank matches strike one more neighbor.",
    "First double-bank match per board earns a bomb.",
    "Bank matches earn 2 gold once per board.",
    "First bank drop of four per board stocks a split bubble.",
    "Masterwork: First double-bank each expedition strikes two high supports (account-wide).",
  ],
  moonweaver: [
    "First drop of four per board earns pressure relief.",
    "First group of six per board earns a split bubble.",
    "Drops of five or more earn 3 gold once per board.",
    "First drop of seven per board stocks a homing bubble.",
    "Masterwork: First drop of six each expedition lifts the board 14 units (account-wide).",
  ],
  moth: [
    "Wick's third-match spark also strikes one neighbor.",
    "First bomb reaction per board earns 3 gold.",
    "Matches of five strike one extra neighbor.",
    "First drop of five per board stocks a bomb.",
    "Masterwork: First match of six each expedition stocks a bomb (account-wide).",
  ],
  frostling: [
    "Flurry's bank thaw also strikes one adjacent bubble.",
    "First shell break per board grants +1 momentum.",
    "Bank matches earn 2 gold once per board.",
    "First bank match of four per board stocks a piercing bubble.",
    "Masterwork: First bank match each expedition thaws an extra shell (account-wide).",
  ],
  wisp: [
    "Spriglet's drops of four also earn 2 gold once per board.",
    "Prism matches strike one extra neighbor.",
    "First drop of five per board grants +1 momentum.",
    "First prism match per board stocks a split bubble.",
    "Masterwork: First drop of five each expedition stocks a rainbow bubble (account-wide).",
  ],
  clockling: [
    "Cog's echo strikes also hit one low bubble.",
    "Every fourth match earns 2 gold once per board.",
    "Bank matches strike one reflected bubble.",
    "First streak of four per board stocks a homing bubble.",
    "Masterwork: First streak of five each expedition strikes two low targets (account-wide).",
  ],
  orbitling: [
    "Dot's large-match pull reaches one extra outer-ring bubble.",
    "First group of five per board earns 3 gold.",
    "Drops of five cut one high anchor.",
    "First drop of six per board stocks a piercing bubble.",
    "Masterwork: First group of six each expedition pulls two outer-ring targets (account-wide).",
  ],
};

// Squad Aura I (Mastery 4) — stacks linearly across all expeditions for every hero.
export const gifts = {
  ember: "First bomb strikes another bubble in the outer ring.",
  lumi: "Protect one miss.",
  volt: "First bank match adds one momentum.",
  pip: "First bank match earns 3 gold.",
  moss: "First drop of five earns homing ammo.",
  nyx: "First drop of four earns pressure relief.",
  tansy: "First prism match earns a rainbow bubble.",
  rook: "First spell refunds one charge.",
};

// Squad Aura II (Mastery 6) — deeper intentional-play roster aura.
export const gifts2 = {
  ember: "First match of six earns 4 gold.",
  lumi: "First streak of five earns 4 gold.",
  volt: "First bank match of four earns a piercing bubble.",
  pip: "First double-bank earns a split bubble.",
  moss: "First drop of six earns 5 gold.",
  nyx: "First match of five cuts one high support.",
  tansy: "First exact triple earns +1 momentum.",
  rook: "First streak of four strikes two low bubbles.",
};

// Squad Aura III (Mastery 10) — grandmaster intentional-play roster aura.
export const gifts3 = {
  ember: "First match of six per board ignites two outer-ring bubbles.",
  lumi: "First streak of five per board lifts the board 12 units.",
  volt: "First double-bank arcs to three same-color bubbles.",
  pip: "First double-bank per board earns 4 gold.",
  moss: "First drop of five per board stocks a rainbow bubble.",
  nyx: "First drop of six cuts two high anchors.",
  tansy: "First five-bubble match grants +2 momentum.",
  rook: "First streak of four per board strikes a low anchor.",
};

export const milestones = {
  fortune: "First elite victory earns 8 extra gold.",
  resolve:
    "Streak of 4+ or drop of 5+ lifts the board (+6/rank) and restores a miss once per board.",
  fieldkit: "First group of five in the opening three shots of each board earns a bomb.",
  ward: "Gain two more shots at each guardian transformation.",
  focus: "First streak of five per board earns a split bubble.",
  reroll: "First paid reroll costs 5 gold.",
  market: "One extra rare relic offer in every merchant shop.",
  spark: "First signature refunds one charge.",
  countercraft: "First counter earns a piercing bubble.",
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
  { near, ring, same, low, echo },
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
    return runStrikes(s, { near, ring, same, low, echo }, target, size, bank, prism, special);
  } finally {
    activeFxSink = prevSink;
  }
}

function runStrikes(s, { near, ring, same, low, echo }, target, size, bank, prism, special) {
  const { hero: h, launcher: l, companion: c = 0 } = s.training;
  const amp = s.training?.auraAmplifier ? 1 : 0;
  const high = low.slice().reverse();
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
        if (h >= 3 && s.last?.cracked && s.streak >= 2) target(near, 1);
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
    lift(s, resolveRank * 6);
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
  if (s.perks.fieldkit >= 3 && s.encounterShots <= 3 && size >= 5 && board("opening")) give("bomb");
  if (s.perks.focus >= 3 && s.streak === 5 && board("focus")) give("split");
  if (s.perks.focus >= 4 && size === 3) s.gold += s.perks.focus >= 5 ? 2 : 1;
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
