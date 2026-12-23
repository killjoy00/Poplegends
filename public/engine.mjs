import * as World from "./adventure.mjs";
import * as Shots from "./expedition-shots.mjs";
import * as I from "./investments.mjs";
import {
  openings,
  lanterns,
  pickingHero,
  heroAt,
  lastBoard,
  guardianWave,
  adventureBoards,
} from "./first-expedition.mjs";
import * as M from "./mastery.mjs";
import {
  authoredIntroBoard,
  introReserve,
  introFeedDue,
  introPrismReady,
  introCounterReady,
} from "./intro-expedition.mjs";
import * as T from "./techniques.mjs";
import {
  affinity,
  awakened,
  familyEffects,
  depth,
  families,
  familyDepth,
  curatedPowers,
  modifiers as difficultyModifiers,
  modifierMultiplier,
  familyOf,
} from "./progression.mjs";
import { bankFinish, resolveMomentum, REROLL_PRICE } from "./finale.mjs";
// Deterministic simulation, shared across both mobile targets.
import { guardianIntent, countersIntent, earnedFeat } from "./duels.mjs";
import * as Moves from "./guardian-moves.mjs";
import {
  exchange,
  singleArena,
  layArena,
  inheritBreak,
  linkShieldPairs,
  guardianResponse,
  playGuardian,
  initGuardianObjectives,
  objectiveState,
  objectiveProtection,
  objectiveAfterShot,
  objectiveAfterCounter,
  objectiveAttack,
  objectiveView,
  threatenedBands,
} from "./guardian-objectives.mjs";
import {
  FLOW_VERSION,
  flowSeed,
  flowPlan,
  formationPlan,
  openingBoard,
  reserveRows,
  drawFlowColor,
} from "./flow-director.mjs";
import { perkEffects } from "./investments.mjs";
export { perkEffects };
const E = (function engine() {
  const W = 360,
    H = 620,
    R = 20,
    ROW = Math.sqrt(3) * R,
    OX = 180,
    OY = 568,
    DANGER = 515,
    COLORS = ["rose", "gold", "mint", "sky", "violet"];
  const abilities = [
    { id: "fire", name: "Ember Burst", desc: "Matches strike two adjacent bubbles per level." },
    { id: "storm", name: "Chain Spark", desc: "Matches strike additional same-color bubbles." },
    { id: "frost", name: "Frost Ward", desc: "More misses allowed before new rows.", max: 4 },
    {
      id: "bank",
      name: "Ricochet Rune",
      desc: "Bank-shot matches strike extra bubbles and score more.",
    },
    { id: "treasure", name: "Golden Cascade", desc: "Dropped clusters earn extra points." },
    { id: "focus", name: "Match Mastery", desc: "Successful matches earn extra points." },
    {
      id: "void",
      name: "Void Pulse",
      desc: "Large matches strike nearby bubbles beyond the cluster.",
    },
    {
      id: "combo",
      name: "Combo Bloom",
      desc: "Every third consecutive match strikes additional bubbles.",
    },
    {
      id: "shell",
      name: "Shell Breaker",
      desc: "Strikes break armor and ice immediately.",
      max: 1,
    },
    { id: "anchor", name: "Sky Lift", desc: "Dropping four or more bubbles lifts the board." },
    {
      id: "wild",
      name: "Prism Shot",
      desc: "Every few shots, your ammunition adapts to the contact color.",
      max: 4,
    },
    {
      id: "familiar",
      name: "Familiar",
      desc: "Every third match strikes additional lowest bubbles.",
    },
    {
      id: "inferno",
      name: "Inferno",
      desc: "Ember bursts spread outward through a second ring.",
      max: 1,
      requires: { fire: 3 },
    },
    {
      id: "tempest",
      name: "Tempest",
      desc: "Lightning strikes additional colors.",
      max: 1,
      requires: { storm: 3 },
    },
    {
      id: "firestorm",
      name: "Firestorm",
      desc: "Fire and lightning combine to strike a wide area.",
      max: 1,
      requires: { fire: 2, storm: 2 },
    },
    {
      id: "glacier",
      name: "Glacier",
      desc: "Ice and board control lift the board on large matches.",
      max: 1,
      requires: { frost: 2, anchor: 2 },
    },
    {
      id: "starfall",
      name: "Starfall",
      desc: "Bank-shot combos rain down on the lowest bubbles.",
      max: 1,
      requires: { bank: 2, combo: 2 },
    },
    {
      id: "eclipse",
      name: "Eclipse",
      desc: "Large matches and familiars consume extra clusters.",
      max: 1,
      requires: { void: 2, familiar: 2 },
    },
  ];
  abilities.push(
    ...[
      {
        id: "flare",
        name: "Flare",
        desc: "Large matches strike a second ring.",
        effects: [{ op: "strike", when: "large", n: 2, target: "ring" }],
        max: 3,
      },
      {
        id: "cinder",
        name: "Cinder Trail",
        desc: "Bank-shot matches burn low bubbles.",
        effects: [{ op: "strike", when: "bank", n: 1, target: "low" }],
        max: 3,
      },
      {
        id: "magma",
        name: "Magma Core",
        desc: "Guardian matches strike armored targets.",
        effects: [{ op: "strike", when: "boss", n: 2, target: "armor" }],
        max: 3,
      },
      {
        id: "bonfire",
        name: "Bonfire",
        desc: "Every third match ignites nearby clusters.",
        effects: [{ op: "strike", when: "third", n: 3, target: "adjacent" }],
        max: 3,
      },
      {
        id: "wildfire",
        name: "Wildfire",
        desc: "Six-bubble matches ignite distant bubbles.",
        effects: [{ op: "strike", when: "huge", n: 3, target: "far" }],
        max: 3,
      },
      {
        id: "sunbrand",
        name: "Sunbrand",
        desc: "Gold matches strike high bubbles.",
        effects: [{ op: "strike", when: "gold", n: 2, target: "high" }],
        max: 3,
      },
      {
        id: "blastsmith",
        name: "Blastsmith",
        desc: "Explosive bubbles send extra blasts downward.",
        effects: [{ op: "strike", when: "bomb", n: 2, target: "low" }],
        max: 3,
      },
      {
        id: "emberheart",
        name: "Emberheart",
        desc: "Opening matches strike the contact row.",
        effects: [{ op: "strike", when: "opening", n: 2, target: "row" }],
        max: 3,
      },
      {
        id: "static",
        name: "Static Field",
        desc: "Every second match strikes charge bubbles.",
        effects: [{ op: "strike", when: "second", n: 2, target: "charge" }],
        max: 3,
      },
      {
        id: "forked",
        name: "Forked Bolt",
        desc: "Large matches strike other colors.",
        effects: [{ op: "strike", when: "large", n: 2, target: "other" }],
        max: 3,
      },
      {
        id: "thunderhead",
        name: "Thunderhead",
        desc: "Guardian matches strike the lowest bubbles.",
        effects: [{ op: "strike", when: "boss", n: 2, target: "low" }],
        max: 3,
      },
      {
        id: "voltline",
        name: "Volt Line",
        desc: "Matches strike the contact column.",
        effects: [{ op: "strike", when: "match", n: 1, target: "column" }],
        max: 3,
      },
      {
        id: "chainlink",
        name: "Chain Link",
        desc: "Third consecutive matches strike more of their color.",
        effects: [{ op: "strike", when: "third", n: 2, target: "same" }],
        max: 3,
      },
      {
        id: "stormeye",
        name: "Storm Eye",
        desc: "Match 5 or more to delay the guardian by one shot.",
        effects: [{ op: "delay", when: "large", n: 1 }],
        max: 3,
      },
      {
        id: "lightningrod",
        name: "Lightning Rod",
        desc: "Charged bubbles strike extra matching bubbles.",
        effects: [{ op: "strike", when: "charged", n: 3, target: "same" }],
        max: 3,
      },
      {
        id: "cloudburst",
        name: "Cloudburst",
        desc: "Wall-side matches strike distant bubbles.",
        effects: [{ op: "strike", when: "edge", n: 2, target: "far" }],
        max: 3,
      },
      {
        id: "snowdrift",
        name: "Snowdrift",
        desc: "Large matches lift the board.",
        effects: [{ op: "lift", when: "large", n: 6 }],
        max: 3,
      },
      {
        id: "permafrost",
        name: "Permafrost",
        desc: "First guardian attack is delayed.",
        effects: [{ op: "bossStart", when: "start", n: 1 }],
        max: 3,
      },
      {
        id: "coolhead",
        name: "Cool Head",
        desc: "Missed shots lift the board slightly.",
        effects: [{ op: "lift", when: "miss", n: 3 }],
        max: 3,
      },
      {
        id: "windward",
        name: "Windward",
        desc: "Bank-shot matches lift the board.",
        effects: [{ op: "lift", when: "bank", n: 5 }],
        max: 3,
      },
      {
        id: "deepfreeze",
        name: "Deep Freeze",
        desc: "Every descent is smaller.",
        effects: [{ op: "descent", when: "pressure", n: 3 }],
        max: 3,
      },
      {
        id: "icepick",
        name: "Ice Pick",
        desc: "Strikes bypass ice.",
        effects: [{ op: "pierceIce", when: "match", n: 1 }],
        max: 1,
      },
      {
        id: "glacierstep",
        name: "Glacier Step",
        desc: "Third consecutive matches relieve pressure.",
        effects: [{ op: "relief", when: "third", n: 1 }],
        max: 3,
      },
      {
        id: "lullaby",
        name: "Lullaby",
        desc: "More shots before descent.",
        effects: [{ op: "budget", when: "pressure", n: 1 }],
        max: 2,
      },
      {
        id: "rebound",
        name: "Rebound",
        desc: "Bank-shot matches strike matching colors.",
        effects: [{ op: "strike", when: "bank", n: 2, target: "same" }],
        max: 3,
      },
      {
        id: "corner",
        name: "Corner Cut",
        desc: "Wall-side matches strike neighbors.",
        effects: [{ op: "strike", when: "edge", n: 2, target: "adjacent" }],
        max: 3,
      },
      {
        id: "doublebank",
        name: "Double Bank",
        desc: "Multiple-bounce matches strike low bubbles.",
        effects: [{ op: "strike", when: "multibank", n: 3, target: "low" }],
        max: 3,
      },
      {
        id: "precision",
        name: "Precision",
        desc: "Exact triples earn 2 gold and strike a bubble in the contact column.",
        effects: [
          { op: "strike", when: "exact", n: 1, target: "column" },
          { op: "gold", when: "exact", n: 2 },
        ],
        max: 3,
      },
      {
        id: "crossfire",
        name: "Crossfire",
        desc: "Bank-shot matches strike the contact row.",
        effects: [{ op: "strike", when: "bank", n: 2, target: "row" }],
        max: 3,
      },
      {
        id: "skyline",
        name: "Skyline",
        desc: "High matches strike other anchors.",
        effects: [{ op: "strike", when: "high", n: 2, target: "high" }],
        max: 3,
      },
      {
        id: "ricochetgold",
        name: "Ricochet Gold",
        desc: "Bank-shot matches generate shop gold.",
        effects: [{ op: "gold", when: "bank", n: 3 }],
        max: 3,
      },
      {
        id: "trickster",
        name: "Trickster",
        desc: "Every sixth shot adapts to contact color.",
        effects: [{ op: "adapt", when: "trace", n: 6 }],
        max: 1,
      },
      {
        id: "gravity",
        name: "Gravity Well",
        desc: "Large matches consume low bubbles.",
        effects: [{ op: "strike", when: "large", n: 2, target: "low" }],
        max: 3,
      },
      {
        id: "moonpull",
        name: "Moon Pull",
        desc: "Bank shots lift the board and strike nearby bubbles.",
        effects: [
          { op: "lift", when: "bank", n: 3 },
          { op: "strike", when: "bank", n: 1, target: "near" },
        ],
        max: 3,
      },
      {
        id: "darkmatter",
        name: "Dark Matter",
        desc: "Large matches crush armored shells and drop-4 clusters pull two nearby bubbles.",
        effects: [
          { op: "strike", when: "large", n: 2, target: "armor" },
          { op: "strike", when: "drop", n: 2, target: "near" },
        ],
        max: 3,
      },
      {
        id: "nightwatch",
        name: "Night Watch",
        desc: "Guardian matches consume special bubbles.",
        effects: [{ op: "strike", when: "boss", n: 2, target: "special" }],
        max: 3,
      },
      {
        id: "sprout",
        name: "Sprout",
        desc: "Every second match sends a helper to the lowest row.",
        effects: [{ op: "strike", when: "second", n: 1, target: "low" }],
        max: 3,
      },
      {
        id: "owl",
        name: "Owl Scout",
        desc: "Opening matches strike ceiling bubbles.",
        effects: [{ op: "strike", when: "opening", n: 1, target: "high" }],
        max: 3,
      },
      {
        id: "firefly",
        name: "Firefly",
        desc: "Long streaks strike charged bubbles.",
        effects: [{ op: "strike", when: "streak", n: 2, target: "charge" }],
        max: 3,
      },
      {
        id: "foxfire",
        name: "Foxfire",
        desc: "Rose matches strike another color.",
        effects: [{ op: "strike", when: "rose", n: 2, target: "other" }],
        max: 3,
      },
      {
        id: "bounty",
        name: "Bounty",
        desc: "Stage clears award 5 gold and guardians pay 10 bonus gold.",
        effects: [
          { op: "gold", when: "clear", n: 5 },
          { op: "gold", when: "bossClear", n: 10 },
        ],
        max: 3,
      },
      {
        id: "mint",
        name: "Mint",
        desc: "Successful matches yield extra shop gold.",
        effects: [{ op: "gold", when: "match", n: 1 }],
        max: 3,
      },
      {
        id: "goldleaf",
        name: "Goldleaf",
        desc: "Drop 4+ bubbles to earn 4 gold and lift the board.",
        effects: [
          { op: "gold", when: "drop", n: 4 },
          { op: "lift", when: "drop", n: 4 },
        ],
        max: 3,
      },
      {
        id: "prospect",
        name: "Prospect",
        desc: "Matches strike coin bubbles.",
        effects: [{ op: "strike", when: "match", n: 1, target: "coin" }],
        max: 3,
      },
      {
        id: "jackpot",
        name: "Jackpot",
        desc: "Six-bubble matches award bonus score.",
        effects: [{ op: "score", when: "huge", n: 45 }],
        max: 3,
      },
      {
        id: "patron",
        name: "Patron",
        desc: "Board clears earn extra gold.",
        effects: [{ op: "gold", when: "clear", n: 5 }],
        max: 3,
      },
      {
        id: "hoard",
        name: "Hoard",
        desc: "Board clears score from saved gold.",
        effects: [{ op: "hoard", when: "clear", n: 2 }],
        max: 3,
      },
      {
        id: "victory",
        name: "Victory Song",
        desc: "Guardian defeats award extra score.",
        effects: [{ op: "score", when: "bossClear", n: 150 }],
        max: 3,
      },
    ],
    ...[
      {
        id: "solarflare",
        name: "Solar Flare",
        desc: "Large matches destroy a second ring and distant targets.",
        effects: [
          { op: "strike", when: "large", n: 7, target: "ring" },
          { op: "strike", when: "large", n: 3, target: "far" },
        ],
        max: 1,
        requires: { flare: 2, wildfire: 2 },
      },
      {
        id: "supercell",
        name: "Supercell",
        desc: "Guardian matches strike low bubbles and delay attacks.",
        effects: [
          { op: "strike", when: "boss", n: 6, target: "low" },
          { op: "delay", when: "boss", n: 2 },
        ],
        max: 1,
        requires: { thunderhead: 2, stormeye: 2 },
      },
      {
        id: "wintercrown",
        name: "Winter Crown",
        desc: "Large matches lift the board and reduce descent.",
        effects: [
          { op: "lift", when: "large", n: 24 },
          { op: "descent", when: "pressure", n: 6 },
        ],
        max: 1,
        requires: { snowdrift: 2, deepfreeze: 2 },
      },
      {
        id: "pinballnova",
        name: "Pinball Nova",
        desc: "Bank-shot matches trigger broad crossfire.",
        effects: [
          { op: "strike", when: "bank", n: 5, target: "row" },
          { op: "strike", when: "bank", n: 4, target: "same" },
        ],
        max: 1,
        requires: { rebound: 2, crossfire: 2 },
      },
      {
        id: "blackstar",
        name: "Black Star",
        desc: "Large matches consume protected and low bubbles.",
        effects: [
          { op: "strike", when: "large", n: 5, target: "armor" },
          { op: "strike", when: "large", n: 5, target: "low" },
        ],
        max: 1,
        requires: { gravity: 2, darkmatter: 2 },
      },
      {
        id: "wildgrove",
        name: "Wild Grove",
        desc: "Every second match summons a swarm of strikes.",
        effects: [
          { op: "strike", when: "second", n: 5, target: "low" },
          { op: "strike", when: "opening", n: 3, target: "high" },
        ],
        max: 1,
        requires: { sprout: 2, owl: 2 },
      },
      {
        id: "goldenempire",
        name: "Golden Empire",
        desc: "Board clears yield gold and score from your treasury.",
        effects: [
          { op: "gold", when: "clear", n: 20 },
          { op: "hoard", when: "clear", n: 5 },
        ],
        max: 1,
        requires: { patron: 2, hoard: 2 },
      },
      {
        id: "stormforge",
        name: "Stormforge",
        desc: "Explosive and charged bubbles trigger overlapping strikes.",
        effects: [
          { op: "strike", when: "bomb", n: 6, target: "near" },
          { op: "strike", when: "charged", n: 6, target: "same" },
        ],
        max: 1,
        requires: { blastsmith: 2, lightningrod: 2 },
      },
      {
        id: "moonprism",
        name: "Moon Prism",
        desc: "Every third shot adapts; bank shots lift the board.",
        effects: [
          { op: "adapt", when: "trace", n: 3 },
          { op: "lift", when: "bank", n: 18 },
        ],
        max: 1,
        requires: { moonpull: 2, trickster: 1 },
      },
    ]
  );
  const relics = [
      {
        id: "suncoin",
        name: "Sun Coin",
        desc: "Clears earn 5 gold.",
        effects: [{ op: "gold", when: "clear", n: 5 }],
      },
      {
        id: "emberleaf",
        name: "Ember Leaf",
        desc: "Matches in the first 3 shots hit one neighbor.",
        effects: [{ op: "strike", when: "opening", n: 1, target: "adjacent" }],
      },
      {
        id: "icebell",
        name: "Ice Bell",
        desc: "Adds to your miss allowance. Shares a 2-miss cap with other slowdown bonuses.",
        effects: [{ op: "descent", when: "pressure", n: 4 }],
      },
      {
        id: "stormglass",
        name: "Storm Glass",
        desc: "Large matches strike two matching bubbles.",
        effects: [{ op: "strike", when: "large", n: 2, target: "same" }],
      },
      {
        id: "foxcharm",
        name: "Fox Charm",
        desc: "Every third match in a streak hits up to 2 low bubbles.",
        effects: [{ op: "strike", when: "third", n: 2, target: "low" }],
      },
      {
        id: "moonlens",
        name: "Moonstone Lens",
        desc: "Bank-shot matches earn 2 gold and strike one low bubble.",
        effects: [
          { op: "gold", when: "bank", n: 2 },
          { op: "strike", when: "bank", n: 1, target: "low" },
        ],
      },
      {
        id: "rootring",
        name: "Root Ring",
        desc: "Large matches lift the board.",
        effects: [{ op: "lift", when: "large", n: 8 }],
      },
      {
        id: "wardenkey",
        name: "Warden Key",
        desc: "+12 gold before each Guardian fight.",
        effects: [{ op: "gold", when: "bossClear", n: 12 }],
      },
      {
        id: "tinfeather",
        name: "Tin Feather",
        desc: "Missed shots lift the board slightly.",
        effects: [{ op: "lift", when: "miss", n: 4 }],
      },
      {
        id: "snowseed",
        name: "Snow Seed",
        desc: "One extra miss before new rows.",
        effects: [{ op: "budget", when: "pressure", n: 1 }],
      },
      {
        id: "prismchip",
        name: "Prism Chip",
        desc: "Every eighth shot adapts.",
        effects: [{ op: "adapt", when: "trace", n: 8 }],
      },
      {
        id: "crackbell",
        name: "Crack Bell",
        desc: "Strikes bypass ice.",
        effects: [{ op: "pierceIce", when: "match", n: 1 }],
      },
      {
        id: "brassclaw",
        name: "Brass Claw",
        desc: "Strikes bypass armor.",
        effects: [{ op: "pierceArmor", when: "match", n: 1 }],
      },
      {
        id: "rubycrest",
        name: "Ruby Crest",
        desc: "Rose matches strike a neighbor.",
        effects: [{ op: "strike", when: "rose", n: 1, target: "adjacent" }],
      },
      {
        id: "ambercrest",
        name: "Amber Crest",
        desc: "Gold matches yield 2 gold.",
        effects: [{ op: "gold", when: "gold", n: 2 }],
      },
      {
        id: "owlpin",
        name: "Owl Pin",
        desc: "High matches strike an anchor.",
        effects: [{ op: "strike", when: "high", n: 1, target: "high" }],
      },
      {
        id: "cometstone",
        name: "Comet Stone",
        desc: "Double-bank matches strike four low bubbles.",
        effects: [{ op: "strike", when: "multibank", n: 4, target: "low" }],
      },
      {
        id: "sugarstar",
        name: "Sugar Star",
        desc: "Exact triples strike one high anchor and earn 1 gold.",
        effects: [
          { op: "strike", when: "exact", n: 1, target: "high" },
          { op: "gold", when: "exact", n: 1 },
        ],
      },
      {
        id: "brightbloom",
        name: "Bright Bloom",
        desc: "Every second match in a streak hits a nearby bubble.",
        effects: [{ op: "strike", when: "second", n: 1, target: "near" }],
      },
      {
        id: "thunderseed",
        name: "Thunder Seed",
        desc: "Charged bubbles strike three matching bubbles.",
        effects: [{ op: "strike", when: "charged", n: 3, target: "same" }],
      },
      {
        id: "popcap",
        name: "Pop Cap",
        desc: "Bombs strike two nearby bubbles.",
        effects: [{ op: "strike", when: "bomb", n: 2, target: "near" }],
      },
      {
        id: "ghostlantern",
        name: "Ghost Lantern",
        desc: "Large matches strike distant bubbles.",
        effects: [{ op: "strike", when: "large", n: 2, target: "far" }],
      },
      {
        id: "royalseal",
        name: "Royal Seal",
        desc: "First guardian attack begins one shot later.",
        effects: [{ op: "bossStart", when: "start", n: 1 }],
      },
      {
        id: "hourglass",
        name: "Hourglass",
        desc: "Match 5 or more to delay the guardian by one shot.",
        effects: [{ op: "delay", when: "large", n: 1 }],
      },
      {
        id: "cloudribbon",
        name: "Cloud Ribbon",
        desc: "Four-bubble drops lift the board.",
        effects: [{ op: "lift", when: "drop", n: 10 }],
      },
      {
        id: "giltpurse",
        name: "Gilt Purse",
        desc: "Matches generate one gold.",
        effects: [{ op: "gold", when: "match", n: 1 }],
      },
      {
        id: "starpin",
        name: "Star Pin",
        desc: "Match 6+ to gain a Rainbow bubble and lift the board.",
        effects: [
          { op: "ammo", when: "huge", n: 1, target: "rainbow" },
          { op: "lift", when: "huge", n: 6 },
        ],
      },
      {
        id: "twinmirror",
        name: "Twin Mirror",
        desc: "Wall-side matches strike other colors.",
        effects: [{ op: "strike", when: "edge", n: 2, target: "other" }],
      },
      {
        id: "archivist",
        name: "Archivist",
        desc: "In a Guardian fight, matches also hit the 2 lowest bubbles.",
        effects: [{ op: "strike", when: "boss", n: 2, target: "low" }],
      },
      {
        id: "deepcrown",
        name: "Deep Crown",
        desc: "Clear a stage for 4 gold. Drop 4 or more bubbles to lift the board.",
        effects: [
          { op: "gold", when: "clear", n: 4 },
          { op: "lift", when: "drop", n: 6 },
        ],
      },
      {
        id: "guardian_rootheart",
        guardian: "thorn",
        name: "Rootheart",
        desc: "Drop four or more bubbles in one shot to gain homing ammo.",
        recipeCost: 45,
        effects: [{ op: "ammo", when: "drop", n: 1, target: "homing" }],
      },
      {
        id: "guardian_royalshell",
        guardian: "kraken",
        name: "Tide Pearl",
        desc: "In a Guardian fight, matches also hit the lowest bubble.",
        recipeCost: 45,
        effects: [{ op: "strike", when: "boss", n: 1, target: "low" }],
      },
      {
        id: "guardian_thawstone",
        guardian: "snow",
        name: "Thawstone",
        desc: "Every third consecutive match strikes up to two extra ice bubbles.",
        recipeCost: 45,
        effects: [{ op: "strike", when: "third", n: 2, target: "ice" }],
      },
      {
        id: "guardian_frostwing",
        guardian: "dragon",
        name: "Frostwing",
        desc: "Matches of five or more delay a guardian attack by one shot.",
        recipeCost: 45,
        effects: [{ op: "delay", when: "large", n: 1 }],
      },
      {
        id: "guardian_coolingcore",
        guardian: "forge",
        name: "Cooling Core",
        desc: "Counters lift the board by up to another 23% of a row.",
        recipeCost: 45,
        effects: [],
      },
      {
        id: "guardian_gearrelay",
        guardian: "golem",
        name: "Gear Relay",
        desc: "Every third match in a streak gives available spells 2 charges instead of 1.",
        recipeCost: 45,
        effects: [],
      },
      {
        id: "guardian_galefin",
        guardian: "manta",
        name: "Gale Fin",
        desc: "Banked matches grant one splitting shot.",
        recipeCost: 45,
        effects: [{ op: "ammo", when: "bank", n: 1, target: "split" }],
      },
      {
        id: "guardian_stormpylon",
        guardian: "roc",
        name: "Storm Pylon",
        desc: "Trigger a charged bubble to gain one piercing shot per volley.",
        recipeCost: 45,
        effects: [],
      },
      {
        id: "guardian_mirrorshard",
        guardian: "mirror",
        name: "Mirror Shard",
        desc: "Match exactly three bubbles to gain rainbow ammo.",
        recipeCost: 45,
        effects: [{ op: "ammo", when: "exact", n: 1, target: "rainbow" }],
      },
      {
        id: "guardian_voidprism",
        guardian: "sorcerer",
        name: "Void Prism",
        desc: "Remove bubbles of three or more colors in one shot to gain one bomb.",
        recipeCost: 45,
        effects: [],
      },
    ],
    launchers = [
      { id: "sprig", name: "Sprig Launcher", desc: "Starting launcher.", effects: [], cost: 0 },
      {
        id: "sunforge",
        name: "Sunforge",
        desc: "Matches in the first 3 shots hit a neighbor.",
        effects: [{ op: "strike", when: "opening", n: 1, target: "adjacent" }],
        cost: 35,
      },
      {
        id: "icewind",
        name: "Icewind",
        desc: "An extra shot before descent.",
        effects: [{ op: "budget", when: "pressure", n: 1 }],
        cost: 45,
      },
      {
        id: "comet",
        name: "Comet Cannon",
        desc: "Bank-shot matches strike matching bubbles.",
        effects: [{ op: "strike", when: "bank", n: 1, target: "same" }],
        cost: 55,
      },
      {
        id: "moonweaver",
        name: "Moonweaver",
        desc: "Large matches lift the board.",
        effects: [{ op: "lift", when: "large", n: 6 }],
        cost: 65,
      },
    ],
    perks = [
      {
        id: "fortune",
        name: "Fortune",
        desc: "Start with more gold.",
        cost: 18,
        max: 5,
      },
      {
        id: "resolve",
        name: "Resolve",
        desc: "Lift the board and recover a miss.",
        cost: 22,
        max: 5,
      },
      {
        id: "ward",
        name: "Guardian Ward",
        desc: "Delay guardian attacks.",
        cost: 25,
        max: 5,
      },
      {
        id: "arsenal",
        name: "Arsenal",
        desc: "Start with a stronger power or more momentum.",
        cost: 35,
        max: 5,
      },
      {
        id: "focus",
        name: "Match Mastery",
        desc: "Score more on matches. Triples hit bubbles above them.",
        cost: 20,
        max: 5,
      },
      {
        id: "reroll",
        name: "Foresight",
        desc: "Reroll power choices for free.",
        cost: 25,
        max: 5,
      },
      {
        id: "market",
        name: "Market Sense",
        desc: "Pay less for powers and relics.",
        cost: 20,
        max: 5,
      },
      {
        id: "fieldkit",
        name: "Field Kit",
        desc: "Start runs with special ammo.",
        cost: 28,
        max: 5,
      },
      {
        id: "spark",
        name: "First Spark",
        desc: "Start with part of your special meter filled.",
        cost: 32,
        max: 5,
      },
      {
        id: "countercraft",
        name: "Countercraft",
        desc: "Counter a guardian to lift the board.",
        cost: 36,
        max: 5,
      },
    ],
    guardians = [
      [
        {
          id: "thorn",
          name: "Thorn Warden",
          kind: "vine",
          attack: "Grows two exposed vine bubbles",
        },
        {
          id: "kraken",
          name: "Tide Kraken",
          kind: "gust",
          attack: "Pushes the board down",
        },
      ],
      [
        {
          id: "snow",
          name: "Snow Sentinel",
          kind: "snow",
          attack: "Freezes up to three low bubbles",
        },
        { id: "dragon", name: "Frost Dragon", kind: "ice", attack: "Freezes two exposed bubbles" },
      ],
      [
        {
          id: "forge",
          name: "Forge Keeper",
          kind: "forge",
          attack: "Armors a bubble and advances the board",
        },
        {
          id: "golem",
          name: "Clockwork Golem",
          kind: "armor",
          attack: "Reinforces two bubbles with armor",
        },
      ],
      [
        {
          id: "manta",
          name: "Gale Manta",
          kind: "gust",
          attack: "Advances the board and swaps two colors",
        },
        {
          id: "roc",
          name: "Thunder Roc",
          kind: "charge",
          attack: "Charges a bubble and advances the board",
        },
      ],
      [
        {
          id: "mirror",
          name: "Mirror Beast",
          kind: "shade",
          attack: "Changes ammunition and grows a bubble",
        },
        {
          id: "sorcerer",
          name: "Void Sorcerer",
          kind: "shift",
          attack: "Changes the colors of three bubbles",
        },
      ],
    ],
    // Replaced by the Tide Kraken. Fights saved before the change still need it.
    slimeKing = {
      id: "slime",
      name: "Slime King",
      kind: "armor",
      attack: "Coats a bubble in sticky armor",
    },
    routes = [
      {
        id: "vault",
        name: "Treasure vault",
        desc: "Match keys and chests in 5 shots. Earn 10 gold per chest.",
      },
      {
        id: "treasury",
        name: "Golden Vault",
        desc: "Double clear gold · Rows arrive sooner.",
      },
      {
        id: "workshop",
        name: "Workshop",
        desc: "Upgrade a combo power for free.",
      },
      {
        id: "sanctuary",
        name: "Sanctuary",
        desc: "Full momentum and +1 Rainbow bubble.",
      },
      { id: "trail", name: "Lantern Trail", desc: M.routes.trail },
      {
        id: "elite",
        name: "Elite Crossing",
        desc: "Armored board · Win a relic.",
      },
      { id: "cache", name: "Relic Hollow", desc: "Pick a relic now · Board starts lower." },
      { id: "shop", name: "Wandering Merchant", desc: "Spend gold on relics or powers." },
      {
        id: "mystery",
        name: "Enchanted Detour",
        desc: "Random encounter with a reward.",
      },
    ];
  abilities.push(
    ...[
      {
        id: "legend_phoenix",
        name: "Phoenix Heart",
        desc: "Every third match ignites a second expanding ring of bubbles.",
        max: 1,
        legendary: true,
      },
      {
        id: "legend_prism",
        name: "Prismatic Crown",
        desc: "Every third shot adapts to the struck color; rainbow bubbles ignite their neighbors.",
        max: 1,
        legendary: true,
      },
      {
        id: "legend_thunder",
        name: "Thunder Kingdom",
        desc: "Matching colors arc through the board; charged bubbles strike every matching color.",
        max: 1,
        legendary: true,
      },
      {
        id: "legend_time",
        name: "Hourglass of Eternity",
        desc: "A five-bubble match rewinds descent pressure by two shots.",
        max: 1,
        legendary: true,
      },
      {
        id: "legend_gravity",
        name: "Falling Star",
        desc: "Bank-shot matches strike exposed anchors above the impact.",
        max: 1,
        legendary: true,
      },
      {
        id: "legend_mirror",
        name: "Mirror of Infinity",
        desc: "Bank-shot matches echo on the opposite side of the board.",
        max: 1,
        legendary: true,
      },
      {
        id: "legend_familiar",
        name: "Spirit Parliament",
        desc: "Dropping a cluster of four grants a homing and rainbow shot.",
        max: 1,
        legendary: true,
      },
      {
        id: "legend_nova",
        name: "Streak Flare",
        desc: "Detonate a wide area every fourth consecutive match in standard Adventures, every sixth elsewhere.",
        max: 1,
        legendary: true,
      },
    ]
  );
  const heroes = [
    {
      id: "ember",
      name: "Ember",
      ability: "fire",
      desc: "Every third match in a streak hits up to 5 bubbles around the group.",
      cost: 0,
    },
    {
      id: "lumi",
      name: "Lumi",
      ability: "frost",
      desc: "Every third match in a streak clears one miss. With no misses, it can delay incoming rows or a Guardian attack.",
      cost: 0,
    },
    {
      id: "volt",
      name: "Volt",
      ability: "storm",
      desc: "Bank matches hit up to 2 more bubbles of that color.",
      cost: 0,
    },
    {
      id: "pip",
      name: "Pip",
      ability: "bank",
      desc: "Bank a shot to match a pair.",
      cost: 30,
    },
    {
      id: "moss",
      name: "Moss",
      ability: "familiar",
      desc: "Drop 3 or more bubbles to get a homing shot.",
      cost: 45,
    },
    {
      id: "nyx",
      name: "Nyx",
      ability: "void",
      desc: "Match 5 or more to hit up to 3 low bubbles.",
      cost: 60,
    },
    {
      id: "tansy",
      name: "Tansy",
      ability: "wild",
      desc: "Every third shot fires an extra bubble.",
      cost: 40,
    },
    {
      id: "rook",
      name: "Rook",
      ability: "precision",
      desc: "Bank shots fire an extra bubble.",
      cost: 55,
    },
  ];
  const worlds = [
    {
      id: "bloomwood",
      name: "Bloomwood",
      boss: "Tide Kraken",
      attack: "Pushes the board down",
      kind: "gust",
      colors: 3,
    },
    {
      id: "frostpeak",
      name: "Frostpeak",
      boss: "Frost Dragon",
      attack: "Freezes two bubbles",
      kind: "ice",
      colors: 4,
    },
    {
      id: "cinderforge",
      name: "Cinderforge",
      boss: "Clockwork Golem",
      attack: "Reinforces two bubbles with armor",
      kind: "armor",
      colors: 4,
    },
    {
      id: "storm-isles",
      name: "Storm Isles",
      boss: "Thunder Roc",
      attack: "Charges a bubble and advances the board",
      kind: "charge",
      colors: 5,
    },
    {
      id: "void-citadel",
      name: "Void Citadel",
      boss: "Void Sorcerer",
      attack: "Changes the colors of three bubbles",
      kind: "shift",
      colors: 5,
    },
  ];
  const specials = {
    armor: "Armor absorbs one hit",
    ice: "Ice absorbs one hit",
    bomb: "Blast clears nearby bubbles",
    charge: "Lightning strikes matching colors",
    coin: "Gold bonus on removal",
    prism: "Wild rainbow bubble joins any color group",
    magnet: "Pulls nearby matching bubbles into a chain",
    stone: "Chip it with a direct hit or break it with a nearby match",
    chain: "Two layers of chains protect the bubble",
    shift: "Changes color when the formation shifts",
    captive: "Rescue a trapped sprite by clearing or dropping it",
    treasure: "Recover treasure by clearing or dropping it",
    seal: "Break the guardian's protective seal",
  };
  const objectives = {
    clear: { name: "Clear the board", desc: "Remove every bubble." },
    rescue: { name: "Rescue the sprites", desc: "Clear or drop the captive bubbles." },
    treasure: { name: "Recover the treasure", desc: "Clear or drop the treasure bubbles." },
    guard: { name: "Beat the Guardian", desc: "Do the move it asks for to hit it hardest." },
    seals: { name: "Break the seals", desc: "Crack and clear the guardian's seal bubbles." },
  };
  const formations = [
    "classic",
    "arch",
    "pinwheel",
    "portal",
    "fortress",
    "honeycomb",
    "spiral",
    "pendant",
    "tunnels",
    "twin-towers",
  ];
  const heroCampaigns = [
    {
      id: "ember",
      title: "The Lantern Keeper",
      world: 0,
      power: "fire",
      chapter: "Flame seedlings",
      story: "Restore the forest lanterns and bring warmth back to Bloomwood.",
      chapters: [
        {
          name: "Flame seedlings",
          goal: "clear",
          desc: "The old lanterns are cold. Kindle their lost flames with fire chains.",
        },
        {
          name: "The amber lantern",
          goal: "treasure",
          desc: "Find the amber lantern beneath the thorn arches.",
        },
        {
          name: "The living oak",
          goal: "clear",
          desc: "The Thorn Warden holds the final spark. Break its defenses and return the light.",
        },
      ],
    },
    {
      id: "lumi",
      title: "A Promise in Snow",
      world: 1,
      power: "frost",
      chapter: "Crystal sanctuary",
      story: "Recover the lost snow bells of Frostpeak.",
      chapters: [
        {
          name: "Crystal sanctuary",
          goal: "clear",
          desc: "A snowstorm has trapped the bells in frozen shells. Find a way through the ice.",
        },
        {
          name: "The silent bells",
          goal: "treasure",
          desc: "Recover the bells from beneath the snowdrifts.",
        },
        {
          name: "The snow sentinel",
          goal: "clear",
          desc: "Wake the Snow Sentinel and restore the valley's song.",
        },
      ],
    },
    {
      id: "volt",
      title: "The Missing Thunder",
      world: 3,
      power: "storm",
      chapter: "Storm battery",
      story: "Bring the scattered storm sparks home.",
      chapters: [
        {
          name: "Storm battery",
          goal: "clear",
          desc: "The island's battery has shattered. Reconnect the sparks with lightning.",
        },
        {
          name: "The sky conductor",
          goal: "treasure",
          desc: "Recover the conductor crystals drifting in the wind.",
        },
        {
          name: "The wind's heart",
          goal: "clear",
          desc: "Carry the charge through the Gale Manta's shifting defenses.",
        },
      ],
    },
    {
      id: "pip",
      title: "The impossible angle",
      world: 0,
      power: "bank",
      chapter: "Trickshot trail",
      story: "Find the path through the crooked lantern arches.",
      chapters: [
        {
          name: "Trickshot trail",
          goal: "clear",
          desc: "A crooked trail hides an old trickshot route. Find the openings along its sides.",
        },
        {
          name: "The crooked vault",
          goal: "treasure",
          desc: "Bank shots reach the keys hidden behind the arches.",
        },
        {
          name: "The last ricochet",
          goal: "clear",
          desc: "Put the trickshot route to work against the Thorn Warden.",
        },
      ],
    },
    {
      id: "moss",
      title: "Little Lost Lights",
      world: 0,
      power: "familiar",
      chapter: "Sprite rescue",
      story: "Guide the woodland sprites to their sanctuary.",
      chapters: [
        {
          name: "Sprite rescue",
          goal: "rescue",
          desc: "The little sprites have tangled themselves in a hanging cluster. Rescue them.",
        },
        {
          name: "The woodland nursery",
          goal: "rescue",
          desc: "Find two more sprites before their sanctuary closes.",
        },
        {
          name: "A safe home",
          goal: "clear",
          desc: "Convince the Thorn Warden to open the path home.",
        },
      ],
    },
    {
      id: "nyx",
      title: "The Unwritten Sky",
      world: 4,
      power: "void",
      chapter: "Moon fragments",
      story: "Recover the pieces of a stolen constellation.",
      chapters: [
        {
          name: "Moon fragments",
          goal: "clear",
          desc: "The sky has lost its constellations. Unravel the dark matter holding them.",
        },
        {
          name: "The mirror stars",
          goal: "treasure",
          desc: "Recover the moon fragments reflected through the portal.",
        },
        {
          name: "The unfinished constellation",
          goal: "clear",
          desc: "Beat the Mirror Beast to restore the missing sky.",
        },
      ],
    },
    {
      id: "tansy",
      title: "The Color Thief",
      world: 2,
      power: "wild",
      chapter: "Prism laboratory",
      story: "Restore the colors stolen from the alchemist's workshop.",
      chapters: [
        {
          name: "Prism laboratory",
          goal: "clear",
          desc: "The laboratory is full of mixed-color experiments. Combine catalyst and prism bubbles.",
        },
        {
          name: "The missing pigments",
          goal: "treasure",
          desc: "Recover the pigments hidden in the spinning racks.",
        },
        {
          name: "The color furnace",
          goal: "clear",
          desc: "Restore the furnace's colors through the Forge Keeper's defenses.",
        },
      ],
    },
    {
      id: "rook",
      title: "A Gear Out of Time",
      world: 2,
      power: "precision",
      chapter: "Clockwork foundry",
      story: "Restart the machinery before the forge falls silent.",
      chapters: [
        {
          name: "Clockwork foundry",
          goal: "clear",
          desc: "The gearworks are jammed with chained bubbles. Free the mechanism with precision volleys.",
        },
        {
          name: "The missing cogs",
          goal: "treasure",
          desc: "Recover the lost cogs from the shifting columns.",
        },
        {
          name: "The clockmaker's trial",
          goal: "clear",
          desc: "Restart the forge by defeating the Forge Keeper.",
        },
      ],
    },
  ];
  const archetypes = families.map((f) => ({
    id: f.id,
    name: f.name,
    spell: f.spell,
    powers: [...f.ids],
    desc: f.desc,
  }));
  function archetypeRank(s, id) {
    return familyDepth(s.build, id);
  }
  const companions = [
    {
      id: "moth",
      name: "Wick",
      title: "Lantern moth",
      desc: "Every third match in a streak turns a normal bubble into a bomb.",
      unlock: "Available from the camp.",
    },
    {
      id: "frostling",
      name: "Flurry",
      title: "Snow sprite",
      desc: "Bank matches thaw an ice or armor bubble.",
      unlock: "Complete Lumi's hero story.",
    },
    {
      id: "wisp",
      name: "Spriglet",
      title: "Woodland wisp",
      desc: "Drop 3 or more bubbles for a rainbow shot.",
      unlock: "Rescue six sprites during adventures.",
    },
    {
      id: "clockling",
      name: "Cog",
      title: "Clockwork beetle",
      desc: "Every third shot launches a delayed echo bubble.",
      unlock: "Complete Rook's hero story.",
    },
    {
      id: "orbitling",
      name: "Dot",
      title: "Moon tadpole",
      desc: "Match 5 or more to hit one extra bubble.",
      unlock: "Complete Nyx's hero story.",
    },
  ];
  const activePowers = [
    {
      id: "nova",
      name: "Flare Burst",
      family: "pyro",
      ammo: "bomb",
      charge: 3,
      desc: "Arm a bomb shot.",
    },
    {
      id: "arc",
      name: "Arc Lance",
      family: "volt",
      ammo: "pierce",
      charge: 3,
      desc: "Arm a piercing lightning bolt.",
    },
    {
      id: "ricochet",
      name: "Mirror Salvo",
      family: "ricochet",
      ammo: "split",
      charge: 3,
      desc: "Arm a split shot.",
    },
    {
      id: "rewind",
      name: "Moon Lift",
      family: "gravity",
      charge: 3,
      desc: "Remove ice or armor from up to 3 bubbles and slow incoming rows. In Guardian fights, lift the board and delay the attack by 2 shots.",
    },
    {
      id: "catalyst",
      name: "Catalyst",
      family: "prism",
      ammo: "rainbow",
      charge: 3,
      desc: "Arm a color-adapting rainbow bubble.",
    },
    {
      id: "gilded",
      name: "Gilded Rain",
      family: "fortune",
      ammo: "homing",
      charge: 3,
      desc: "Get 6 gold and arm a homing shot.",
    },
  ];
  const mechanisms = [
    {
      id: "lantern",
      name: "Kindling lantern",
      world: 0,
      desc: "Hit the lantern to burst 2 nearby bubbles.",
      color: "#f6ca87",
    },
    {
      id: "thaw",
      name: "Thawing bell",
      world: 1,
      desc: "Hit the bell to melt up to 3 shells.",
      color: "#c7ecfa",
    },
    {
      id: "forge",
      name: "Furnace gate",
      world: 2,
      desc: "Hit the gate to turn your shot into a bomb.",
      color: "#ffad7a",
    },
    {
      id: "wind",
      name: "Wind vane",
      world: 3,
      desc: "Hit the vane to bend the shot. Follow the dotted line.",
      color: "#b8d6ff",
    },
    {
      id: "mirror",
      name: "Prismatic lens",
      world: 4,
      desc: "Hit the lens to match the color you land against.",
      color: "#e2c1ff",
    },
  ];
  const mysteries = [
    {
      id: "lanternGrove",
      name: "The lantern grove",
      desc: "A tiny keeper offers a spark from the oldest lantern.",
      merchant: "Aster",
      options: [
        { id: "gift", name: "Accept the spark", desc: "Get 2 bomb shots.", ammo: "bomb", n: 2 },
        { id: "trade", name: "Follow the fireflies", desc: "Discover a relic.", relic: true },
      ],
    },
    {
      id: "snowBell",
      name: "The singing snow bell",
      desc: "A bell rings beneath the snow. Its keeper waits for your choice.",
      merchant: "Nettle",
      options: [
        { id: "gift", name: "Ring the bell", desc: "Get 2 rainbow shots.", ammo: "rainbow", n: 2 },
        { id: "trade", name: "Look beneath the drift", desc: "Discover a relic.", relic: true },
      ],
    },
    {
      id: "forgeSmith",
      name: "The sleeping forge",
      desc: "A small smith offers to charge your launcher.",
      merchant: "Brass",
      options: [
        {
          id: "gift",
          name: "Charge the launcher",
          desc: "Get 2 split shots.",
          ammo: "split",
          n: 2,
        },
        { id: "trade", name: "Open the smith's chest", desc: "Discover a relic.", relic: true },
      ],
    },
    {
      id: "skySail",
      name: "The drifting skyboat",
      desc: "A sailor catches a strange current beside the trail.",
      merchant: "Kite",
      options: [
        {
          id: "gift",
          name: "Catch the current",
          desc: "Get 2 piercing shots.",
          ammo: "pierce",
          n: 2,
        },
        { id: "trade", name: "Explore the cargo", desc: "Discover a relic.", relic: true },
      ],
    },
    {
      id: "moonDoor",
      name: "The moonlit doorway",
      desc: "A quiet archivist opens two impossible doors.",
      merchant: "Quill",
      options: [
        {
          id: "gift",
          name: "Enter the familiar's door",
          desc: "Get 2 homing shots.",
          ammo: "homing",
          n: 2,
        },
        { id: "trade", name: "Enter the treasure door", desc: "Discover a relic.", relic: true },
      ],
    },
  ];
  function availablePowers(s) {
    return standardMode(s.mode) ? [] : activePowers.filter((a) => archetypeRank(s, a.family) >= 3);
  }
  function refreshPowers(s) {
    s.powerSlots = Array.isArray(s.powerSlots)
      ? s.powerSlots.filter((id) => availablePowers(s).some((a) => a.id === id)).slice(0, 2)
      : [];
    s.powerCharge = s.powerCharge || {};
    for (const a of availablePowers(s)) {
      if (!Number.isFinite(s.powerCharge[a.id])) s.powerCharge[a.id] = 0;
      if (s.powerSlots.length < 2 && !s.powerSlots.includes(a.id)) s.powerSlots.push(a.id);
    }
    if (
      s.spellwright === "ready" &&
      s.mode === "expedition" &&
      !s.campaign &&
      s.powerSlots.length
    ) {
      const a = activePowers.find((a) => a.id === s.powerSlots[0]);
      s.powerCharge[a.id] = a.charge;
      s.spellwright = "charged";
      s.spellwrightPower = a.id;
    }
  }
  function equipPower(s, index, id) {
    if (
      s.phase !== "play" ||
      !Number.isInteger(index) ||
      index < 0 ||
      index > 1 ||
      index >= availablePowers(s).length ||
      !availablePowers(s).some((a) => a.id === id)
    )
      return false;
    refreshPowers(s);
    if (s.powerSlots.includes(id)) {
      const other = s.powerSlots.indexOf(id);
      [s.powerSlots[index], s.powerSlots[other]] = [s.powerSlots[other], s.powerSlots[index]];
    } else s.powerSlots[index] = id;
    s.powerSlots = s.powerSlots.filter(Boolean);
    return true;
  }
  function castPower(s, id) {
    if (s.puzzle) return false;
    const a = availablePowers(s).find((a) => a.id === id);
    if (
      s.phase !== "play" ||
      !a ||
      !s.powerSlots?.includes(id) ||
      (s.powerCharge?.[id] || 0) < a.charge ||
      s.armed
    )
      return false;
    s.powerCharge[id] = I.gift(s, "rook") ? 1 : 0;
    s.powerCasts = (s.powerCasts || 0) + 1;
    if (id === "gilded") s.gold += 6;
    if (a.ammo) s.armed = a.ammo;
    else if (id === "rewind") {
      for (const b of cells(s)
        .filter((b) => b.type === "ice" || b.type === "armor")
        .sort((a, b) => b.r - a.r)
        .slice(0, 3))
        b.type = "normal";
      flowLift(s, 35);
      if (s.boss) s.boss.countdown += 2;
    }
    if (objectiveState(s) && id === "glacial") {
      const event = { removed: [], wardDamage: 0 };
      objectiveAfterShot(s, event, { power: true });
      if (event.guardianObjective?.progress) s.boss.pressure = 0;
    }
    if (
      (s.duelRules === 4 && s.boss?.chunked) ||
      (s.duelRules === 3 && s.boss?.chunked && ["forge", "manta"].includes(s.boss.id))
    )
      prepareDuelWarning(s);
    return true;
  }
  function currentMystery(s) {
    return World.detour(s, mysteries[worlds.indexOf(worldOf(s))] || mysteries[0]);
  }
  function chooseMystery(s, id) {
    if (s.phase !== "mystery") return false;
    const choice = currentMystery(s).options.find((a) => a.id === id);
    if (!choice) return false;
    s.phase = "play";
    s.routeHistory ??= [];
    const record = s.routeHistory.find((a) => a.wave === s.wave);
    if (record) record.choice = choice.name;
    if (choice.gold) s.gold += choice.gold;
    if (choice.ward) s.detourDelay = (s.detourDelay || 0) + choice.ward;
    if (choice.delay) s.feedAt = Math.max(1, s.feedAt + choice.delay);
    if (choice.ammo) addAmmo(s, choice.ammo, choice.n);
    if (choice.relic) offerRelic(s, "play");
    return true;
  }
  function recordRoute(s, id) {
    if (!s.routes && !s.campaign) return;
    s.routeHistory ??= [];
    const old = s.routeHistory.find((v) => v.wave === s.wave);
    if (old) old.id = id;
    else s.routeHistory.push({ wave: s.wave, id });
  }
  function setupMechanisms(s, feed = 0) {
    s.mechanisms = [];
    if (
      standardMode(s.mode) ||
      s.wave < 2 ||
      (!legendExpedition(s) && !s.routes && !s.campaign && s.mode !== "popocalypse")
    )
      return;
    const a = mechanisms[worlds.indexOf(worldOf(s))] || mechanisms[0],
      side =
        legendExpedition(s) && !s.boss && s.supportSide
          ? s.supportSide * (feed % 2 ? -1 : 1)
          : (s.wave + (s.boss?.stage || 0) + (legendExpedition(s) ? feed : 0)) % 2
            ? 1
            : -1;
    const y = 432;
    const x = 180 + side * 72;
    s.mechanisms = [{ id: a.id, x, y, r: 18, used: false, side }];
  }
  function mechanismOpen(s, m) {
    return (
      !m.used &&
      !cells(s).some((b) => {
        const p = center(b.r, b.c, s.offset);
        return distance2(p.x, p.y, m.x, m.y) < (R + m.r + 4) ** 2;
      })
    );
  }
  function mechanismEffect(s, id, r, c) {
    const near = cells(s)
        .filter((b) => !b.goal)
        .sort(
          (a, b) =>
            Math.hypot(a.r - r, a.c - c) - Math.hypot(b.r - r, b.c - c) || a.r - b.r || a.c - b.c
        ),
      affected = [];
    if (id === "lantern") {
      for (const b of near.filter((b) => b.type === "normal").slice(0, 2)) {
        b.type = "bomb";
        affected.push({ r: b.r, c: b.c, color: b.color, kind: "ignite" });
      }
    }
    if (id === "thaw") {
      for (const b of near
        .filter((b) => b.type === "ice" || b.type === "armor" || b.type === "chain")
        .slice(0, 3)) {
        b.type = "normal";
        affected.push({ r: b.r, c: b.c, color: b.color, kind: "thaw" });
      }
    }
    if (id === "forge" || id === "mirror" || id === "wind") affected.push({ r, c, kind: id });
    return affected;
  }
  function predictedMechanisms(s, paths) {
    if (!paths.some((t) => t.mechanismHits?.some((h) => h.id === "lantern" || h.id === "thaw")))
      return s;
    const shadow = {
        ...s,
        board: Object.fromEntries(Object.entries(s.board).map(([k, b]) => [k, { ...b }])),
      },
      seen = new Set();
    for (const t of paths) {
      if (!t.slot) continue;
      for (const hit of t.mechanismHits || []) {
        if (seen.has(hit.id)) continue;
        seen.add(hit.id);
        mechanismEffect(shadow, hit.id, ...t.slot);
      }
    }
    return shadow;
  }
  const calamities = [
    {
      id: "meteor",
      name: "Meteor Shower",
      desc: "Every third shot launches a fan of meteor bubbles.",
      ammo: "bomb",
      tint: "#ffab83",
    },
    {
      id: "avalanche",
      name: "Avalanche",
      desc: "Every matched shell shatters into its neighbors.",
      ammo: "pierce",
      tint: "#b9edff",
    },
    {
      id: "singularity",
      name: "Singularity",
      desc: "Large matches pull distant bubbles into a gravity chain.",
      ammo: "homing",
      tint: "#d4a5ff",
    },
    {
      id: "swarm",
      name: "Familiar Frenzy",
      desc: "Every shot sends an additional familiar bubble.",
      ammo: "split",
      tint: "#c9ed9e",
    },
    {
      id: "storm",
      name: "Lightning Apocalypse",
      desc: "Charged bubbles strike all matching colors.",
      ammo: "pierce",
      tint: "#ffe6a0",
    },
    {
      id: "mirror",
      name: "Mirror Universe",
      desc: "Bank shots launch a mirrored barrage.",
      ammo: "rainbow",
      tint: "#e9baff",
    },
  ];
  const mutations = [
    {
      id: "meteorheart",
      name: "Meteor Heart",
      desc: "Every third shot becomes a five-bubble meteor fan.",
    },
    {
      id: "stormcrown",
      name: "Storm Crown",
      desc: "Every charge reaction strikes all matching colors.",
    },
    {
      id: "gravitymouth",
      name: "Gravity Maw",
      desc: "Large matches devour additional distant targets.",
    },
    { id: "prismengine", name: "Prism Engine", desc: "Every shot adapts to its contact color." },
    { id: "phoenixarmy", name: "Phoenix Army", desc: "Bombs ignite a second ring of bubbles." },
    {
      id: "swarmking",
      name: "Familiar Kingdom",
      desc: "Every shot launches two delayed echo bubbles.",
    },
    {
      id: "shatterstar",
      name: "Shatter Star",
      desc: "Protection cracks propagate to neighboring shells.",
    },
    {
      id: "timefracture",
      name: "Time Fracture",
      desc: "Overdrive eruptions rewind the descent and guardian clock.",
    },
  ];
  const apocalypse = (s) => s.mode === "popocalypse" && !!s.cataclysm;
  function hasMutation(s, id) {
    return apocalypse(s) && s.cataclysm.mutations.includes(id);
  }
  function currentCalamity(s) {
    return calamities.find((c) => c.id === s.cataclysm?.calamity) || null;
  }
  function chooseMutation(s, id) {
    if (
      !apocalypse(s) ||
      s.phase !== "mutation" ||
      !s.cataclysm.offers.includes(id) ||
      s.cataclysm.mutations.includes(id)
    )
      return false;
    s.cataclysm.mutations.push(id);
    s.cataclysm.offers = [];
    advance(s);
    return true;
  }
  function mutationReward(s) {
    const pool = mutations.filter((m) => !hasMutation(s, m.id));
    if (!pool.length) {
      draft(s);
      return;
    }
    s.cataclysm.offers = [];
    while (pool.length && s.cataclysm.offers.length < 3)
      s.cataclysm.offers.push(pool.splice(Math.floor(rand(s) * pool.length), 1)[0].id);
    s.phase = "mutation";
  }
  function apocalypseSetup(s) {
    if (!apocalypse(s)) return;
    const c = s.cataclysm;
    c.calamity = calamities[(s.wave - 1) % calamities.length].id;
    c.eruptionReady = c.energy >= 12;
    const disaster = currentCalamity(s);
    addAmmo(s, disaster.ammo, 3);
    for (const b of cells(s)) {
      if (b.goal || b.r === 0) continue;
      const n = (b.r * 7 + b.c * 3 + s.wave) % 9;
      if (n < 3)
        b.type = {
          meteor: "bomb",
          avalanche: "ice",
          singularity: "magnet",
          swarm: "prism",
          storm: "charge",
          mirror: "shift",
        }[c.calamity];
    }
    if (s.boss) {
      s.boss.name = "Cataclysm " + s.boss.name;
      s.boss.attack = "Reality rupture";
    }
  }
  const heroInnate = (s) => (s.mode !== "intro" && !pickingHero(s) ? s.hero : null);
  const matching = (b, color) =>
    !!b && b.type !== "stone" && (b.color === color || b.type === "prism");
  const threshold = (s, path) =>
    path.ammo === "rainbow" || (heroInnate(s) === "pip" && path.banks > 0) ? 2 : 3;
  const protection = (s, b, mods, path = null) => {
    if (b.feature === "lock") return true;
    if (b.type === "stone") return false;
    const base =
      b.type === "chain" || b.type === "seal"
        ? !rank(s, "shell") && !mods.some((e) => e.op === "pierceArmor")
        : (b.type === "armor" || b.type === "ice") &&
          !rank(s, "shell") &&
          !mods.some((e) => e.op === (b.type === "ice" ? "pierceIce" : "pierceArmor"));
    return objectiveProtection(s, b, path, base);
  };
  const signatures = [
      {
        id: "ember",
        name: "Foxfire Nova",
        desc: "Hit up to 6 neighbors and 14 bubbles in the outer ring.",
        ammo: "bomb",
      },
      {
        id: "lumi",
        name: "Winter's Mercy",
        desc: "Arm a rainbow shot and slow incoming rows. In Guardian fights, lift the board and delay the attack by 3 shots.",
        ammo: "rainbow",
      },
      {
        id: "volt",
        name: "Thunder Parade",
        desc: "Fire a piercing shot that hits up to 18 bubbles across 3 columns.",
        ammo: "pierce",
      },
      {
        id: "pip",
        name: "Trickshot Carnival",
        desc: "Fire up to 3 shots and hit up to 12 bubbles around the landing row.",
        ammo: "split",
      },
      {
        id: "moss",
        name: "Wildwood Helpers",
        desc: "Fire a homing shot that hits up to 8 more of its color. Get a spare homing shot and clear up to 3 misses.",
        ammo: "homing",
      },
      {
        id: "nyx",
        name: "Midnight Spiral",
        desc: "Fire a rainbow shot that hits up to 10 distant bubbles on a match.",
        ammo: "rainbow",
      },
      {
        id: "tansy",
        name: "Bottled Rainbow",
        desc: "Fire up to 3 rainbow shots.",
        ammo: "rainbow",
      },
      {
        id: "rook",
        name: "Clockwork Salvo",
        desc: "Fire up to 3 shots and hit up to 12 bubbles around the landing row.",
        ammo: "split",
      },
    ],
    ammoTypes = [
      { id: "rainbow", name: "Rainbow", desc: "Takes the color it hits. A pair makes a match." },
      {
        id: "pierce",
        name: "Piercing",
        desc: "Hit up to 10 bubbles in the same column, even without a match.",
      },
      {
        id: "bomb",
        name: "Bomb",
        desc: "Hit up to 6 neighbors and 8 bubbles in the outer ring.",
      },
      {
        id: "split",
        name: "Split",
        desc: "Fire up to 3 shots and hit up to 6 bubbles around the landing row.",
      },
      {
        id: "homing",
        name: "Homing",
        desc: "Aim toward a matching bubble and hit up to 3 more of its color.",
      },
    ],
    dailyModifiers = [
      { id: "cascade", name: "Cascade Carnival", desc: "Start with Chain Spark and Ember Burst." },
      {
        id: "bank",
        name: "Bank Holiday",
        desc: "Start with level 3 Ricochet Rune. Bank matches give you a split shot.",
      },
      { id: "frost", name: "Frost Festival", desc: "Frost Ward and frozen bubbles." },
      { id: "prism", name: "Prism Party", desc: "Prism Shot and special ammo." },
      {
        id: "rush",
        name: "Guardian Gauntlet",
        desc: "Start with Shell Breaker. Guardians attack sooner.",
      },
      { id: "gold", name: "Golden Hour", desc: "Golden Cascade and more coins." },
      { id: "orbit", name: "Orbit Circus", desc: "Portal boards and rotating rows." },
    ],
    chaosEvents = [
      {
        id: "fireworks",
        name: "Fireworks Factory",
        desc: "Bombs, charges and cascading explosions.",
      },
      { id: "prism", name: "Prism Riot", desc: "Every second shot is a rainbow." },
      { id: "orbit", name: "Cosmic Pinball", desc: "Portal ricochets and shifting rows." },
      { id: "gold", name: "Gold Rush", desc: "Coins and multiplied score." },
      { id: "frenzy", name: "Guardian Frenzy", desc: "Enraged guardians; additional power picks." },
      {
        id: "splinter",
        name: "Splinter Storm",
        desc: "Split shots and explosive reactions.",
      },
    ];
  abilities.push(
    ...[
      {
        id: "supernova",
        name: "Supernova",
        requires: { inferno: 1, firestorm: 1, flare: 2 },
        max: 1,
        apex: true,
        desc: "Apex: match effects strike 12 additional ring targets.",
        effects: [{ op: "strike", when: "match", n: 12, target: "ring" }],
      },
      {
        id: "absolutezero",
        name: "Absolute Zero",
        requires: { glacier: 1, snowdrift: 2, stormeye: 2 },
        max: 1,
        apex: true,
        desc: "Apex: every match lifts the board.",
        effects: [{ op: "lift", when: "match", n: 24 }],
      },
      {
        id: "thundergod",
        name: "Thunder God",
        requires: { tempest: 1, chainlink: 2, lightningrod: 2 },
        max: 1,
        apex: true,
        desc: "Apex: match effects strike 8 additional same targets.",
        effects: [{ op: "strike", when: "match", n: 8, target: "same" }],
      },
      {
        id: "cosmiccircus",
        name: "Cosmic Circus",
        requires: { starfall: 1, doublebank: 2, moonpull: 2 },
        max: 1,
        apex: true,
        desc: "Apex: bank effects strike 12 additional low targets.",
        effects: [{ op: "strike", when: "bank", n: 12, target: "low" }],
      },
      {
        id: "endlessnight",
        name: "Endless Night",
        requires: { eclipse: 1, gravity: 2, nightwatch: 2 },
        max: 1,
        apex: true,
        desc: "Apex: large effects strike 14 additional far targets.",
        effects: [{ op: "strike", when: "large", n: 14, target: "far" }],
      },
      {
        id: "treasureplanet",
        name: "Treasure Planet",
        requires: { goldenempire: 1, jackpot: 2, bounty: 2 },
        max: 1,
        apex: true,
        desc: "Apex: earn 12 gold on every match.",
        effects: [{ op: "gold", when: "match", n: 12 }],
      },
    ]
  );
  for (const [id, desc, effects] of [
    [
      "lightningrod",
      "Charged bubbles extend their chain; large matches stock piercing ammo.",
      [
        { op: "strike", when: "charged", n: 3, target: "same" },
        { op: "ammo", when: "large", n: 1, target: "pierce" },
      ],
    ],
    [
      "coolhead",
      "Misses lift the board and fill your special meter.",
      [
        { op: "lift", when: "miss", n: 3 },
        { op: "chargeEnergy", when: "miss", n: 1 },
      ],
    ],
    [
      "ricochetgold",
      "Bank matches give you gold and split shots.",
      [
        { op: "gold", when: "bank", n: 3 },
        { op: "ammo", when: "bank", n: 1, target: "split" },
      ],
    ],
    [
      "sprout",
      "Every second match calls a helper; every third match stocks homing ammo.",
      [
        { op: "strike", when: "second", n: 1, target: "low" },
        { op: "ammo", when: "third", n: 1, target: "homing" },
      ],
    ],
    [
      "sunbrand",
      "Gold matches turn nearby low bubbles into bombs.",
      [{ op: "transmute", when: "gold", n: 1, target: "bomb" }],
    ],
    [
      "static",
      "Every second match strikes charged bubbles and creates new charges.",
      [
        { op: "strike", when: "second", n: 2, target: "charge" },
        { op: "transmute", when: "second", n: 1, target: "charge" },
      ],
    ],
    [
      "owl",
      "Opening matches strike high bubbles; exact matches charge special power.",
      [
        { op: "strike", when: "opening", n: 1, target: "high" },
        { op: "chargeEnergy", when: "exact", n: 1 },
      ],
    ],
    [
      "bounty",
      "Beating a Guardian gives you bomb shots and gold.",
      [
        { op: "gold", when: "bossClear", n: 10 },
        { op: "ammo", when: "bossClear", n: 1, target: "bomb" },
      ],
    ],
    [
      "nightwatch",
      "Guardian matches consume special bubbles; large matches stock rainbow ammo.",
      [
        { op: "strike", when: "boss", n: 2, target: "special" },
        { op: "ammo", when: "large", n: 1, target: "rainbow" },
      ],
    ],
    [
      "goldleaf",
      "Dropping four bubbles earns gold and creates coin bubbles.",
      [
        { op: "gold", when: "drop", n: 3 },
        { op: "transmute", when: "drop", n: 2, target: "coin" },
      ],
    ],
  ]) {
    const a = abilities.find((x) => x.id === id);
    a.desc = desc;
    a.effects = effects;
  }
  const heroSkills = [
    {
      id: "power",
      name: "Special meter",
      desc: "Charge the special power one match sooner.",
      level: 2,
      cost: 18,
      max: 3,
    },
    {
      id: "supply",
      name: "Packed pouch",
      desc: "Start with extra special ammo.",
      level: 2,
      cost: 20,
      max: 3,
    },
    {
      id: "tempo",
      name: "Quick hands",
      desc: "Every third match in a streak clears one miss and slows the board.",
      level: 3,
      cost: 25,
      max: 2,
    },
  ];
  function dailyModifier(day) {
    return dailyModifiers[dailySeed(day) % dailyModifiers.length];
  }
  const guardianById = (id) =>
    id === slimeKing.id ? slimeKing : guardians.flat().find((g) => g.id === id);
  // Adventures saved before the new Guardian moves keep the Slime King in World 1.
  function roster(s, world) {
    return world === 0 && s.mode === "expedition" && !s.moveRules && !s.campaign
      ? [guardians[0][0], slimeKing]
      : guardians[world];
  }
  function rand(s) {
    s.rng = (Math.imul(s.rng, 1664525) + 1013904223) >>> 0;
    return s.rng / 4294967296;
  }
  const key = (r, c) => r + ":" + c;
  const valid = (r, c) =>
    Number.isInteger(r) && Number.isInteger(c) && r >= 0 && r < 18 && c >= 0 && c < 9 - (r % 2);
  const center = (r, c, offset = 0) => ({
    x: R + c * 2 * R + (r % 2) * R,
    y: 32 + r * ROW + offset,
  });
  function neighbors(r, c) {
    const d = r % 2 ? 1 : -1;
    return [
      [r, c - 1],
      [r, c + 1],
      [r - 1, c],
      [r - 1, c + d],
      [r + 1, c],
      [r + 1, c + d],
    ].filter(([a, b]) => valid(a, b));
  }
  function cells(s) {
    return Object.values(s.board);
  }
  const moveHelpers = {
    R,
    ROW,
    OX,
    OY,
    DANGER,
    rand,
    valid,
    center,
    neighbors,
    matching: (b, color) => matching(b, color),
    component: (...args) => component(...args),
    trace: (...args) => tracePrecise(...args),
    grow: (...args) => grow(...args),
  };
  function rank(s, k) {
    return s.build[k] || 0;
  }
  function perk(s, k) {
    return s.perks?.[k] || 0;
  }
  // Use trajectory and timing instead of unconditional board-wide clears.
  const expeditionEffects = {
    supercell: [
      { op: "strike", when: "boss", target: "low", n: 3 },
      { op: "delay", when: "third", n: 1 },
    ],
    solarflare: [
      { op: "strike", when: "large", target: "ring", n: 4 },
      { op: "strike", when: "bomb", target: "far", n: 4 },
    ],
    pinballnova: [
      { op: "strike", when: "bank", target: "row", n: 3 },
      { op: "strike", when: "multibank", target: "same", n: 5 },
    ],
    blackstar: [
      { op: "strike", when: "large", target: "armor", n: 4 },
      { op: "strike", when: "large", target: "high", n: 2 },
    ],
    wildgrove: [
      { op: "strike", when: "third", target: "high", n: 3 },
      { op: "strike", when: "opening", target: "low", n: 1 },
    ],
    treasureplanet: [
      { op: "gold", when: "match", n: 12 },
      { op: "ammo", when: "boss", target: "rainbow", n: 1 },
    ],
    supernova: [
      { op: "strike", when: "large", target: "ring", n: 12 },
      { op: "strike", when: "bomb", target: "near", n: 6 },
    ],
  };
  function effectsFor(s, item, level = 1) {
    const effects = (s.encounterRules && expeditionEffects[item.id]) || item.effects || [];
    return effects.map((e) => ({ ...e, n: e.op === "adapt" ? e.n : e.n * level }));
  }
  function wildInterval(level) {
    return Math.max(2, 6 - level);
  }
  function modifiers(s) {
    const out = [];
    for (const a of abilities) {
      if ((a.id === "bounty" && s.streamRules === 1) || (a.id === "flare" && s.styleRules === 1))
        continue;
      const r = rank(s, a.id);
      if (r) out.push(...effectsFor(s, a, r));
    }
    for (const id of s.relics || []) {
      if (id === "wardenkey" && s.streamRules === 1) continue;
      const a = relics.find((a) => a.id === id);
      if (a) out.push(...a.effects);
    }
    const l = launchers.find((a) => a.id === s.launcher);
    if (l) out.push(...l.effects);
    return out;
  }
  function totalMod(s, op) {
    return modifiers(s)
      .filter((e) => e.op === op)
      .reduce((n, e) => n + e.n, 0);
  }
  function active(e, c) {
    if (c.event === "bomb" || c.event === "charged") return e.when === c.event;
    if (c.event === "clear" || c.event === "bossClear")
      return e.when === "clear" || e.when === c.event;
    if (["bomb", "charged", "clear", "bossClear"].includes(e.when)) return false;
    const match = c.size >= 3 || c.bankedPair === true;
    switch (e.when) {
      case "match":
        return match;
      case "large":
        return c.size >= 5;
      case "huge":
        return c.size >= 6;
      case "exact":
        return c.size === 3;
      case "bank":
        return match && c.banks > 0;
      case "multibank":
        return match && c.banks > 1;
      case "boss":
        return match && c.boss;
      case "third":
        return match && c.streak % 3 === 0;
      case "second":
        return match && c.streak % 2 === 0;
      case "streak":
        return match && c.streak >= 3;
      case "opening":
        return match && c.shot <= 3;
      case "edge":
        return match && (c.c <= 1 || c.c >= 7);
      case "high":
        return match && c.r <= 1;
      case "gold":
      case "rose":
        return match && c.color === e.when;
      case "miss":
        return !match;
      case "drop":
        return c.dropped >= 4;
      case "bomb":
        return c.event === "bomb";
      case "charged":
        return c.event === "charged";
      case "clear":
        return c.event === "clear" || c.event === "bossClear";
      case "bossClear":
        return c.event === "bossClear";
      default:
        return false;
    }
  }
  function applyValue(s, e, c) {
    const n = e.n;
    switch (e.op) {
      case "ammo":
        addAmmo(s, e.target || "rainbow", n);
        break;
      case "chargeEnergy":
        if (s.signatureUnlocked) s.energy = Math.min(signatureCost(s), s.energy + n);
        break;
      case "transmute": {
        const a = cells(s)
          .filter((b) => b.type === "normal")
          .sort((a, b) => b.r - a.r || a.c - b.c);
        for (const b of a.slice(0, n)) b.type = e.target || "bomb";
        break;
      }
      case "lift":
        flowLift(s, n);
        break;
      case "gold":
        s.gold += n;
        break;
      case "score":
        c.points += n;
        break;
      case "hoard":
        c.points += Math.min(2000, s.gold * n);
        break;
      case "delay":
        if (s.boss) s.boss.countdown = Math.min(12, s.boss.countdown + n);
        break;
      case "relief":
        s.shots = Math.max(0, s.shots - n);
        break;
    }
  }
  function context(s, path, r, c, v, size) {
    return {
      size,
      banks: path.banks,
      boss: !!s.boss,
      streak: s.streak,
      shot: s.encounterShots,
      r,
      c,
      color: v,
      dropped: 0,
      points: 0,
      event: "",
    };
  }
  function selection(s, e, c, cluster, around) {
    const all = cells(s),
      dist = (b) => Math.hypot(b.r - c.r, b.c - c.c);
    const sorted = (fn) => [...all].sort(fn).map((b) => key(b.r, b.c));
    switch (e.target) {
      case "adjacent":
        return around;
      case "ring":
        return adjacentKeys(s, around);
      case "same":
        return sorted((a, b) => dist(a) - dist(b)).filter((k) => s.board[k].color === c.color);
      case "other":
        return sorted((a, b) => dist(a) - dist(b)).filter((k) => s.board[k].color !== c.color);
      case "low":
        return sorted((a, b) => b.r - a.r || a.c - b.c);
      case "high":
        return sorted((a, b) => a.r - b.r || a.c - b.c);
      case "near":
        return sorted((a, b) => dist(a) - dist(b));
      case "far":
        return sorted((a, b) => dist(b) - dist(a));
      case "row":
        return sorted(
          (a, b) => Math.abs(a.r - c.r) - Math.abs(b.r - c.r) || dist(a) - dist(b)
        ).filter((k) => s.board[k].r === c.r);
      case "column":
        return sorted((a, b) => dist(a) - dist(b)).filter((k) => s.board[k].c === c.c);
      case "armor":
        return sorted((a, b) => dist(a) - dist(b)).filter((k) =>
          ["armor", "ice"].includes(s.board[k].type)
        );
      case "shell":
        return sorted((a, b) => dist(a) - dist(b)).filter((k) =>
          ["armor", "chain", "seal"].includes(s.board[k].type)
        );
      case "ice":
        return sorted((a, b) => dist(a) - dist(b)).filter((k) => s.board[k].type === "ice");
      case "special":
        return sorted((a, b) => dist(a) - dist(b)).filter((k) => s.board[k].type !== "normal");
      case "coin":
      case "charge":
        return sorted((a, b) => dist(a) - dist(b)).filter((k) => s.board[k].type === e.target);
      default:
        return [];
    }
  }
  function dailySeed(day) {
    let n = 2166136261;
    for (const ch of "pop-legends-v3:" + day) {
      n ^= ch.charCodeAt(0);
      n = Math.imul(n, 16777619);
    }
    return n >>> 0;
  }
  function daily(day, modified = Math.floor(Date.parse(day + "T00:00:00Z") / 86400000) % 2 === 1) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw Error("Invalid day");
    const seed = dailySeed(day),
      s = start(
        seed,
        modified ? "daily-modifier" : "daily",
        heroes[seed % 3].id,
        0,
        seed % worlds.length,
        { modifier: modified ? dailyModifier(day).id : null, moveRules: 1 }
      );
    s.day = day;
    return s;
  }
  const introLessons = [
    {
      name: "The first spark",
      hint: "Slide left or right on your launcher, then release. Match three of a color.",
    },
    {
      name: "Around the corner",
      hint: "Angle your launcher toward a side wall. Watch the dotted path bounce.",
    },
    {
      name: "Let them fall",
      hint: "Clear the anchors above hanging bubbles to drop whole clusters.",
    },
    { name: "A little alchemy", hint: "Prisms match any color. Pop a bomb to start a chain." },
    {
      name: "The Thorn Warden",
      hint: Moves.guardianMoves.thorn.phases[0],
    },
  ];
  function introFill(s) {
    s.board = {};
    const add = (r, c, color, type = "normal") => (s.board[key(r, c)] = { r, c, color, type });
    const row = (r, cs, v, type = "normal") => cs.forEach((c) => add(r, c, v, type));
    // Independent clusters let players shoot repeatedly rather than clear a one-shot demonstration.
    if (s.wave === 1) {
      row(0, [0, 1, 2], "rose");
      row(0, [3, 4, 5], "gold");
      row(0, [6, 7, 8], "mint");
      row(1, [0, 1], "rose");
      row(1, [3, 4], "gold");
      row(1, [6, 7], "mint");
    }
    if (s.wave === 2) {
      row(0, [0, 1, 2], "sky");
      row(1, [0, 1], "sky");
      row(0, [4, 5], "gold");
      row(1, [4], "gold");
      row(0, [7, 8], "rose");
      row(1, [7], "rose");
    }
    if (s.wave === 3) {
      row(0, [0, 1], "rose");
      row(1, [0], "rose");
      row(2, [0, 1], "violet");
      row(3, [0], "violet");
      row(0, [4, 5], "gold");
      row(1, [4], "gold");
      row(2, [4, 5], "sky");
      row(3, [4], "sky");
      row(0, [7, 8], "mint");
      row(1, [7], "mint");
    }
    if (s.wave === 4) {
      row(0, [0, 1, 2], "rose");
      add(1, 0, "gold", "prism");
      add(1, 1, "rose", "bomb");
      row(0, [4, 5], "gold");
      row(1, [4], "gold");
      row(0, [7, 8], "mint");
      row(1, [7], "mint");
    }
    if (s.wave === 5) {
      row(0, [0, 1], "rose");
      row(1, [0], "rose", "armor");
      row(0, [4, 5], "gold");
      row(1, [4], "gold");
      row(0, [7, 8], "mint");
      row(1, [7], "mint");
    }
    if (s.wave <= 5 && !([2, 3].includes(s.introRules) && s.wave === 3)) {
      const colors = ["rose", "gold", "mint", "sky", "violet"];
      for (let lane = 0; lane < 3; lane++) {
        const c = [0, 3, 6][lane],
          r = s.wave === 3 && lane < 2 ? 4 : 2,
          base = s.board[key(r - 1, c)]?.color || s.board[key(0, c)]?.color || "rose",
          v = colors[(colors.indexOf(base) + 2 + lane) % colors.length];
        row(r, [c, c + 1], v);
        row(r + 1, [c], v);
        const v2 = colors[(colors.indexOf(v) + 1) % colors.length];
        if (s.wave !== 3 || lane === 2) {
          row(r + 2, [c, c + 1], v2);
          row(r + 3, [c], v2);
        }
      }
    }
    if ([2, 3].includes(s.introRules) && s.wave === 3) {
      s.board = {};
      row(0, [0, 1], "rose");
      row(1, [0, 1], "rose");
      row(2, [0, 1], "gold");
      row(3, [0, 1, 2], "gold");
      row(4, [0, 1, 2, 3], "mint");
      row(5, [0, 1, 2, 3], "sky");
      row(6, [0, 1, 2, 3, 4], "violet");
      row(7, [0, 1, 2, 3], "mint");
    }
    if (s.introRules === 3) {
      const board = authoredIntroBoard(s.wave);
      if (board) {
        s.board = {};
        for (const b of board) s.board[key(b.r, b.c)] = b;
      }
      if (s.styleRules === 1 && s.wave === 1) {
        // Two hanging fruit clusters share a broad gold stem. The outer rose
        // groups remain independent, giving the queued shot a clear purpose.
        s.board = {};
        row(0, [0, 1, 7, 8], "rose");
        row(1, [0, 7], "rose");
        row(0, [4], "gold");
        row(1, [3, 4], "gold");
        row(2, [3, 4, 5], "gold");
        row(3, [3, 4], "gold");
        row(4, [4], "gold");
        for (const side of [0, 1]) {
          const color = side ? "sky" : "mint";
          row(3, side ? [5, 6] : [1, 2], color);
          row(4, side ? [6, 7] : [1, 2], color);
          row(5, side ? [6, 7] : [0, 1], color);
        }
      }
      if (s.styleRules === 1 && s.wave === 5) {
        // Three fruiting vines. A color match at the root snips the stem,
        // just as it will in the full Thorn fight. The first bomb can open
        // a side channel or cut through the center.
        s.board = {};
        for (const [c, hue, fruit] of [
          [0, "rose", "sky"],
          [3, "gold", "mint"],
          [6, "mint", "violet"],
        ]) {
          row(0, [c, c + 1], hue);
          add(1, c, hue);
          row(2, [c, c + 1], hue);
          row(3, [c, c + 1], fruit);
          row(4, [c, c + 1], fruit);
          row(5, [c, c + 1], hue);
          for (const b of [s.board[key(5, c)], s.board[key(5, c + 1)]]) b.vine = c;
        }
      }
      s.momentum ??= 0;
      s.introRestored ??= 0;
      s.introFeedRemaining = s.wave === 4 ? 2 : 0;
      s.introFeedAt = 4;
    }
    s.offset = 0;
    s.shots = 0;
    s.streak = 0;
    s.encounterShots = 0;
    s.last = null;
    s.phase = "play";
    s.offers = [];
    s.boss = null;
    s.route = null;
    s.routeOffers = [];
    s.dryShots = 0;
    s.armed = null;
    if (s.wave === 5 && s.moveRules) {
      s.boss = { ...guardians[0][0], attacks: 0, stage: 1 };
      guardianMoveBoard(s);
    }
    const surf = shotSurface(s);
    s.current = drawSurfaceColor(s, surf, null, true);
    s.next = drawSurfaceColor(s, surf, s.current, true);
    if ([2, 3].includes(s.introRules) && s.wave === 3) s.current = s.next = "rose";
    if (s.introRules === 3 && s.wave === 1) {
      s.current = "gold";
      s.next = "rose";
    }
    if (s.boss) {
      Moves.prepareMove(s, moveTools(s));
      // The first bubble can always cut the first vine.
      const stem = cells(s).find((b) => b.move === "stem");
      if (stem) s.current = stem.color;
    } else if (s.wave === 5) {
      s.armed = "bomb";
      s.boss = {
        id: "thorn",
        name: "Thorn Warden",
        kind: "vine",
        attack: "Grows two exposed vine bubbles",
        countdown: s.introRules === 3 ? 3 : 12,
        attacks: 0,
        initial: cells(s).length,
        phase: 1,
      };
    }
  }
  function continueIntro(s) {
    if (s.mode !== "intro" || s.phase !== "intro-next" || s.wave >= 5) return false;
    advance(s);
    return true;
  }
  function guide(s) {
    if (s.mode !== "intro" || s.phase !== "play") return null;
    if (s.styleRules === 1 && s.wave === 1 && !s.encounterShots && s.current === "gold") {
      const shot = trace(s, OX, OY - 100),
        read = inspectShot(s, shot);
      if (read.match >= 3)
        return {
          x: OX,
          y: OY - 100,
          n: read.match,
          banks: 0,
          drop: projectedDrop(s, read, [shot]),
        };
    }
    const options = [];
    for (let y = 75; y <= 498; y += 35)
      for (let x = 4; x <= 356; x += 11) {
        const t = trace(s, x, y);
        if (!t.slot) continue;
        const read = inspectShot(s, t);
        if (read.match >= 3 || (s.armed && read.kind === "special")) {
          let drop = 0;
          if (
            (([2, 3].includes(s.introRules) && s.wave === 3) ||
              (s.introRules === 3 && s.wave === 1)) &&
            read.match >= 3
          ) {
            const gone = new Set(read.cluster.map((b) => key(b.r, b.c))),
              reach = component(
                s,
                cells(s)
                  .filter((b) => b.r === 0 && !gone.has(key(b.r, b.c)))
                  .map((b) => key(b.r, b.c)),
                (b) => !gone.has(key(b.r, b.c))
              );
            drop = cells(s).length - gone.size - reach.size;
          }
          options.push({
            x,
            y,
            n: read.match,
            banks: t.banks,
            drop,
            adapted: t.color !== s.current,
            move: !!s.boss?.move && guardianMoveAim(s, t),
          });
        }
      }
    if (!options.length) return null;
    const prefer = s.wave === 2 && s.encounterShots === 0;
    const v3 = s.introRules === 3;
    options.sort(
      (a, b) =>
        Number(b.move) - Number(a.move) ||
        (v3 && s.wave === 1 ? b.drop - a.drop : 0) ||
        (v3 && s.wave >= 4 && s.build.wild ? Number(b.adapted) - Number(a.adapted) : 0) ||
        (prefer || (v3 && s.wave >= 4 && s.build.bank)
          ? Number(b.banks > 0) - Number(a.banks > 0)
          : Number(a.banks > 0) - Number(b.banks > 0)) ||
        ([2, 3].includes(s.introRules) && s.wave === 3 ? b.drop - a.drop : 0) ||
        b.n - a.n ||
        a.banks - b.banks
    );
    const { adapted, move, ...aim } = options[0];
    return aim;
  }

  function worldOf(s) {
    return (
      worlds[s.mode === "popocalypse" ? Math.floor((s.wave - 1) / 5) % worlds.length : s.world] ||
      worlds[0]
    );
  }
  function coreExpedition(s) {
    return (
      s.mode === "expedition" &&
      !s.campaign &&
      ([2, 3, 4].includes(s.expeditionRules) || Number.isFinite(s.feedRemaining))
    );
  }
  function arcadeExpedition(s) {
    return coreExpedition(s) && [3, 4].includes(s.expeditionRules);
  }
  function legendExpedition(s) {
    return coreExpedition(s) && s.expeditionRules === 4;
  }
  // New legendary expeditions use the real top row as a fixed ceiling. Existing
  // saved runs and older rules keep their original pressure behavior.
  function fixedFeed(s) {
    return legendExpedition(s) && s.feedRules === 1 && !s.boss;
  }
  function flowExpedition(s) {
    return fixedFeed(s) && s.flowRules === FLOW_VERSION;
  }
  function hasMod(s, id) {
    return !!s.modifiers?.includes(id);
  }
  function activePalette(s) {
    let base;
    if (
      s.encounterRules &&
      !s.progression.rank &&
      flowExpedition(s) &&
      s.world >= 3 &&
      s.wave === 1
    )
      base = COLORS.slice(0, 4);
    else
      base = COLORS.slice(
        0,
        flowExpedition(s) ? flowPlan(s.world, s.wave).colors : worldOf(s).colors
      );
    if (hasMod(s, "prismaticSurge") && base.length < COLORS.length)
      base = COLORS.slice(0, base.length + 1);
    if (s.thinnedColors?.length && base.length > 3) {
      const kept = base.filter((c) => !s.thinnedColors.includes(c));
      if (kept.length >= 3) return kept;
    }
    return base;
  }
  function flowLift(s, n) {
    if (!flowExpedition(s)) {
      s.offset = Math.max(0, s.offset - n);
      return;
    }
    if (!n) return;
    if (s.fightRules && s.boss && s.progression.rank >= 8) {
      const credit = Math.min(n, Math.max(0, ROW - (s.boss.lift || 0)));
      s.boss.lift = (s.boss.lift || 0) + credit;
      s.offset = Math.max(0, s.offset - credit);
      return;
    }
    const charge = (s.flowRelief || 0) + n;
    if (expeditionSupply(s)) {
      const extra = Math.min(2 - (s.flowDelay || 0), Math.floor(charge / 8));
      s.flowRelief = charge % 8;
      if (extra > 0) {
        s.flowDelay = (s.flowDelay || 0) + extra;
        s.feedAt += extra;
      }
    } else {
      s.shots = Math.max(0, s.shots - Math.floor(charge / 16));
      s.flowRelief = charge % 16;
    }
  }
  // Only select among existing formations and legal colors. Do not change a visible bubble.
  function practiceBank(s) {
    return !!s.opening && s.wave === 2 && s.firstPower === "bank";
  }
  function specialtyOpening(s) {
    return (
      s.openingRules === 1 &&
      s.wave === 1 &&
      (!s.progression?.rank || (s.styleRules === 1 && s.progression?.path != null)) &&
      (s.styleRules === 1 || ["nyx", "moss"].includes(s.hero))
    );
  }
  function flowBoard(s, palette, idx) {
    delete s.tailRescue;
    const seed = s.formationSeed >>> 0,
      plan = flowPlan(idx, s.wave);
    s.layout = "classic";
    s.portals = [];
    s.supportColor = null;
    s.supportSide = 0;
    const shape = s.formationRules === 2 ? formationPlan(idx, s.wave) : null;
    s.boardTitle = shape?.name || plan.name;
    s.stageIdentity = shape?.identity || "Mixed color pockets · sustain the stream";
    const fruit = pickingHero(s) && s.wave === 1;
    const opening = specialtyOpening(s) || practiceBank(s);
    let best = fruit ? lanterns() : null,
      score = -Infinity;
    if (fruit) {
      s.boardTitle = "Twin lanterns";
      s.stageIdentity = "Cut the stems to drop the fruit";
    }
    // Select among deterministic candidates using actual reachable slots, not a decorative mask alone.
    for (let attempt = 0; !fruit && attempt < 10; attempt++) {
      s.board = openingBoard(seed, idx, s.wave, palette, attempt, s.formationRules);
      const keep = component(
        s,
        cells(s)
          .filter((b) => b.r === 0)
          .map((b) => key(b.r, b.c)),
        () => true
      );
      for (const k of Object.keys(s.board)) if (!keep.has(k)) delete s.board[k];
      const opportunities = opening ? new Set() : null;
      const surface = shotSurface(s, opportunities),
        matching = Object.values(surface.matches).filter((n) => n > 0).length;
      const suited = opportunities?.size > 0 && matching >= 3;
      const quality =
        (suited ? 20 : 0) +
        Math.min(4, matching) * 10 +
        Math.min(
          10,
          Object.values(surface.matches).reduce((n, v) => n + v, 0)
        ) *
          0.1;
      if (quality > score) {
        score = quality;
        best = s.board;
      }
      if (matching >= 3 && (!opening || suited)) break;
    }
    s.board = best;
    const hazard = ["magnet", "ice", "armor", "charge", "prism"][idx],
      normal = cells(s).filter((b) => b.r >= 2 && b.r <= 4);
    let seedHaz = flowSeed(seed, idx, s.wave, 0x1c01);
    // Keep stage 1 plain; later hazards are sparse and anchored above the frontier.
    for (let i = 0; i < s.wave - 1 && normal.length; i++) {
      seedHaz = (Math.imul(seedHaz, 1664525) + 1013904223) >>> 0;
      const b = normal.splice(seedHaz % normal.length, 1)[0];
      b.type = hazard;
    }
    if (s.wave === 2 || s.wave === 4) {
      const goal = s.wave === 2 ? "rescue" : "treasure",
        type = goal === "rescue" ? "captive" : "treasure",
        targets = cells(s).filter((b) => b.r >= 2 && b.type === "normal");
      for (let i = 0; i < 3 && targets.length; i++) {
        seedHaz = (Math.imul(seedHaz, 1664525) + 1013904223) >>> 0;
        const b = targets.splice(seedHaz % targets.length, 1)[0];
        b.type = type;
        b.goal = goal;
      }
    }
    if (s.progression?.rank >= 1)
      for (const b of cells(s)
        .filter((b) => b.type === "normal")
        .sort((a, b) => b.r - a.r)
        .slice(0, 2))
        b.type = "armor";
    const extraArmor =
      (hasMod(s, "armoredVanguard") ? (s.paceRules ? 5 : 2) : 0) +
      (hasMod(s, "prismaticSurge") && s.world >= 3 ? 2 : 0) +
      (s.fate?.nextArmor || 0);
    if (extraArmor > 0)
      for (const b of cells(s)
        .filter((b) => b.type === "normal")
        .sort((a, b) => b.r - a.r)
        .slice(0, extraArmor))
        b.type = "armor";
    if (s.progression?.rank >= 4 || hasMod(s, "chainedCrown"))
      for (const b of cells(s)
        .filter((b) => b.r === 0 && b.type === "normal")
        .sort((a, b) => a.c - b.c)
        .slice(0, s.paceRules && hasMod(s, "chainedCrown") ? 5 : 2))
        b.type = "chain";
    // Embed high-value Golden & Prism Anchor Bubbles in upper rows to reward clever bank/anchor cuts.
    if (s.rulesVersion >= 2 && !s.opening) {
      const anchors = cells(s)
        .filter((b) => b.r <= 2 && b.type === "normal" && !b.goal)
        .sort((a, b) => a.r - b.r || a.c - b.c);
      if (anchors.length >= 2) {
        anchors[0].anchorBonus = "gold";
        anchors[anchors.length - 1].anchorBonus = "prism";
      } else if (anchors.length === 1) {
        anchors[0].anchorBonus = "gold";
      }
    }
    if (s.fate) {
      s.fate.activeFastFeed = s.fate.nextFastFeed || 0;
      s.fate.nextArmor = 0;
      s.fate.nextFastFeed = 0;
    }
    s.flowReserve = reserveRows(seed, idx, s.wave, palette, s.board);
    // Bloomwood already taught incoming pairs. Reach the first real draft
    // quickly, then add a pair per stage until the usual reserve is reached.
    if (s.opening) s.flowReserve = s.flowReserve.slice(0, openings[s.opening].pairs[s.wave - 1]);
    else if (s.fightRules && s.firstPower) s.flowReserve = s.flowReserve.slice(0, s.wave + 1);
    if (s.progression?.rank >= 6)
      for (const pair of s.flowReserve) {
        const b = pair.find((v) => v.type === "normal") || pair[0];
        b.type = "chain";
      }
    s.flowCursor = 0;
    s.flowDelay = 0;
    if (s.paceRules) s.rowHolds = 0;
    s.flowRelief = 0;
    s.flowAmmoSeed = flowSeed(seed, idx, s.wave, 0x0a66);
    s.flowRecent = [];
    s.flowInitial = cells(s).length;
    s.flowBudget = s.flowInitial + s.flowReserve.reduce((n, p) => n + p.length, 0);
    s.flowInjected = 0;
    s.flowPlaced = 0;
  }
  function flowDue(s) {
    if (!flowExpedition(s) || !expeditionSupply(s)) return null;
    const n = cells(s).length,
      low = flowPlan(s.world, s.wave).lowWater;
    if (!n) return "empty";
    if (s.shots >= limit(s)) return "misses";
    if (s.encounterShots >= s.feedAt) return "scheduled";
    if (
      n <= low &&
      cells(s).every((b) => valid(b.r + 2, b.c) && center(b.r + 2, b.c, s.offset).y + R < DANGER)
    )
      return "low-water";
    return null;
  }
  function flowAmmo(s, surface, opportunities) {
    const palette = activePalette(s),
      available = new Set(cells(s).map((b) => b.color));
    if (cells(s).some((b) => b.type === "prism")) for (const c of palette) available.add(c);
    const oldNext = s.next;
    if (available.has(oldNext)) s.current = oldNext;
    else {
      s.current = drawFlowColor(s, surface, palette, null, true);
      s.last.ammoRefresh = { from: oldNext, to: s.current, reason: "eliminated" };
    }
    // A visible next bubble is never silently replaced simply because it is buried.
    // After dry shots, favor a useful alternate, not a specific high-value shot.
    const finishing = !expeditionSupply(s),
      matchable = Object.values(surface.matches).some((n) => n > 0);
    // In the finite tail, paired ammunition makes a reachable singleton a fair
    // two-shot setup. It never alters the already committed current bubble.
    const urgent =
      s.styleRules === 1 && !s.progression?.rank && !s.boss && surface.lowMatches?.length;
    const offer =
      urgent && !surface.lowMatches.includes(s.current)
        ? surface.lowMatches
        : opportunities?.size && !opportunities.has(s.current)
          ? [...opportunities]
          : palette;
    // Five-color boards benefit from a viable swap before the first miss.
    const rescue =
      s.styleRules === 1 && !s.progression?.rank && !s.boss && (s.dryShots > 0 || s.world >= 3);
    const pair = (finishing || rescue) && !matchable && surface.counts[s.current] > 0;
    s.next = pair
      ? drawFlowColor(
          s,
          { counts: { [s.current]: surface.counts[s.current] }, matches: {} },
          palette
        )
      : drawFlowColor(
          s,
          surface,
          offer,
          s.current,
          finishing ||
            rescue ||
            ((s.dryShots >= 1 || (s.streamRules === 1 && !s.progression?.rank)) &&
              !surface.matches[s.current]) ||
            !surface.counts[s.current]
        );
  }
  // Four distinct stage silhouettes per world; patterns have intentional lanes and hanging pockets.
  const arcadePatterns = [
    {
      name: "Lantern terraces",
      rows: ["001122334", "00112233", "223344001", "22334400", "44.011.23", "44.0112."],
    },
    {
      name: "Thorn arches",
      rows: ["001122334", "00112233", "223344001", "22.44.00", "44.011.23", "440..122"],
    },
    {
      name: "Hanging ribbons",
      rows: ["001122334", "01122334", "223344001", "23344001", "440.11.23", "44..11.."],
    },
    {
      name: "Twin groves",
      rows: ["0011.2233", "0011.223", "2233.4400", "22334400", "4400.1122", "4400.112"],
    },
    {
      name: "Crystal stairs",
      rows: ["001122334", "00112233", "223344001", "22334400", ".4001122.", "44.0112."],
    },
    {
      name: "Glacier vault",
      rows: ["001122334", "00112233", "223344001", "2233.400", "440011223", "44.011.2"],
    },
    {
      name: "Frozen fingers",
      rows: ["001122334", "00112233", "22.44.001", "22334400", "440.11.23", "44..11.."],
    },
    {
      name: "Foundry rails",
      rows: ["001122334", "00112233", "223344001", "22.34.00", "440011223", "440..122"],
    },
    {
      name: "Gear chambers",
      rows: ["001122334", "00112233", "223344001", "22.3.400", "4400.1122", "44.01.22"],
    },
    {
      name: "Furnace chute",
      rows: ["001122334", "00112233", "223344001", "22334400", "44.01.223", "44.0112."],
    },
    {
      name: "Wind channels",
      rows: ["001122334", "01122334", "223.44.01", "23344001", "440011223", "4.011.23"],
    },
    {
      name: "Sky bridges",
      rows: ["001122334", "00112233", "223344001", "22..4400", "440011223", "44.011.2"],
    },
    {
      name: "Star lattice",
      rows: ["001122334", "00112233", "223344001", "22.34.00", "440011223", "4.011.23"],
    },
    {
      name: "Mirror wings",
      rows: ["0011.2233", "00112233", "223344001", "2233.400", "4400.1122", "440..122"],
    },
    {
      name: "Astral vault",
      rows: ["001122334", "00112233", "223344001", "22334400", "44.011.23", "44.011.2"],
    },
  ];
  const arcadeWorlds = [
    {
      name: "Bloomwood",
      patterns: [0, 1, 2, 3],
      hazard: "magnet",
      identity: "Connected groves · cut hanging vines",
      feed: "Vine pairs",
    },
    {
      name: "Frostpeak",
      patterns: [4, 5, 6, 1],
      hazard: "ice",
      identity: "Frozen pockets · crack ice",
      feed: "Ice veins",
    },
    {
      name: "Cinderforge",
      patterns: [7, 8, 9, 5],
      hazard: "armor",
      identity: "Armored rails · open the sides",
      feed: "Forge bands",
    },
    {
      name: "Storm Isles",
      patterns: [10, 11, 2, 6],
      hazard: "charge",
      identity: "Wind channels · trigger lightning",
      feed: "Storm streaks",
    },
    {
      name: "Void Citadel",
      patterns: [12, 13, 14, 8],
      hazard: "prism",
      identity: "Mirror wings · exploit wild colors",
      feed: "Prism pockets",
    },
  ];
  const legendPatterns = [
    {
      name: "Lantern causeway",
      rows: [
        "00....112",
        "00....11",
        "11....223",
        "111.....",
        "2222.....",
        "3333....",
        "44444....",
        "2222....",
      ],
      world: 0,
      stage: 1,
      style: "support",
      support: true,
    },
    {
      name: "Vine pendants",
      rows: ["001...233", "001..233", "223...440", "223..440", "0011.2233", "011..233"],
      world: 0,
      stage: 1,
      style: "precision",
    },
    {
      name: "Hanging orchard",
      rows: ["00.112.33", "00.11233", "22.334.00", "22334400", "44..11.22", "44..11.."],
      world: 0,
      stage: 2,
      style: "bank",
    },
    {
      name: "Split canopy",
      rows: [
        "00.....12",
        "00....11",
        "11....223",
        "111....3",
        "2222.....",
        "3333....",
        "44444....",
        "2222....",
      ],
      world: 0,
      stage: 2,
      style: "cascade",
      support: true,
    },
    {
      name: "Root bridges",
      rows: [
        "00....112",
        "00....11",
        "11.....23",
        "111.....",
        "22222....",
        "3333....",
        "4444.....",
        "2222....",
      ],
      world: 0,
      stage: 3,
      style: "support",
      support: true,
    },
    {
      name: "Three crowns",
      rows: ["00.11.223", "00.11.22", "223.4.001", "22334400", "440.11.22", "44..11.."],
      world: 0,
      stage: 3,
      style: "bank",
    },
    {
      name: "Grove cathedral",
      rows: ["001122334", "00112233", "22..44.00", "22334400", "4400.1122", "44..1122"],
      world: 0,
      stage: 4,
      style: "precision",
    },
    {
      name: "Last living arch",
      rows: [
        "00....112",
        "00...111",
        "11....223",
        "111.....",
        "2222.....",
        "3333....",
        "44444....",
        "22222...",
      ],
      world: 0,
      stage: 4,
      style: "cascade",
      support: true,
    },
    {
      name: "Glacial staircase",
      rows: [
        "00.....12",
        "00....11",
        "11....223",
        "111.....",
        "2222.....",
        "3333....",
        "44444....",
        "2222....",
      ],
      world: 1,
      stage: 1,
      style: "support",
      support: true,
    },
    {
      name: "Ice fissures",
      rows: ["0011.2233", "0011.223", "22.344.00", "22.34400", "44.00..22", "44.01.22"],
      world: 1,
      stage: 1,
      style: "precision",
    },
    {
      name: "Snowflake",
      rows: ["..11223..", ".011223.", "001122334", "01122334", ".2334401.", "..3344.."],
      world: 1,
      stage: 2,
      style: "bank",
    },
    {
      name: "Frozen columns",
      rows: [
        "00....112",
        "00....11",
        "11....223",
        "111.....",
        "2222.....",
        "33333...",
        "44444....",
        "2222....",
      ],
      world: 1,
      stage: 2,
      style: "cascade",
      support: true,
    },
    {
      name: "Crystal terraces",
      rows: [
        "00....112",
        "00....11",
        "11....223",
        "111.....",
        "2222.....",
        "3333....",
        "444444...",
        "2222....",
      ],
      world: 1,
      stage: 3,
      style: "support",
      support: true,
    },
    {
      name: "Ice crown",
      rows: ["001122334", "00.11.33", "223344001", "223..400", "44.011.22", "44..112."],
      world: 1,
      stage: 3,
      style: "bank",
    },
    {
      name: "Frozen cathedral",
      rows: ["001122334", "00112233", "22.334.00", "22334400", "44..11.22", "44.0112."],
      world: 1,
      stage: 4,
      style: "precision",
    },
    {
      name: "Avalanche lip",
      rows: [
        "00....112",
        "00....11",
        "11....223",
        "111.....",
        "2222.....",
        "3333....",
        "44444....",
        "222.2...",
      ],
      world: 1,
      stage: 4,
      style: "cascade",
      support: true,
    },
    {
      name: "Foundry twin rails",
      rows: [
        "00....112",
        "00....11",
        "11.....23",
        "111.....",
        "2222.....",
        "3333....",
        "44444....",
        "2222....",
      ],
      world: 2,
      stage: 1,
      style: "support",
      support: true,
    },
    {
      name: "Anvil ledges",
      rows: ["001122334", "00112233", "223344001", "22..4400", "44.001.22", "44..11.."],
      world: 2,
      stage: 1,
      style: "precision",
    },
    {
      name: "Crucible",
      rows: ["..11223..", ".011223.", "001122334", "00112233", "223344001", "223..400"],
      world: 2,
      stage: 2,
      style: "bank",
    },
    {
      name: "Cinder pockets",
      rows: [
        "00....112",
        "00....11",
        "11....223",
        "111.....",
        "2222.....",
        "3333....",
        "4444.....",
        "22222...",
      ],
      world: 2,
      stage: 2,
      style: "cascade",
      support: true,
    },
    {
      name: "Gear teeth",
      rows: [
        "00....112",
        "00....11",
        "11....223",
        "111.....",
        "22222....",
        "3333....",
        "44444....",
        "2222....",
      ],
      world: 2,
      stage: 3,
      style: "support",
      support: true,
    },
    {
      name: "Molten cascade",
      rows: ["001122334", "00112233", "22..44001", "22334400", "440011223", "4.011.23"],
      world: 2,
      stage: 3,
      style: "bank",
    },
    {
      name: "Furnace columns",
      rows: ["00.11.223", "00.11.22", "223344001", "22.33.44", "440011223", "44.00.11"],
      world: 2,
      stage: 4,
      style: "precision",
    },
    {
      name: "Iron citadel",
      rows: [
        "00....112",
        "00....11",
        "11....223",
        "111.....",
        "2222.....",
        "33333...",
        "4444.....",
        "2222....",
      ],
      world: 2,
      stage: 4,
      style: "cascade",
      support: true,
    },
    {
      name: "Cloud islands",
      rows: [
        "00....112",
        "00....11",
        "11....223",
        "111.....",
        "2222.....",
        "3333....",
        "44444....",
        "22.22...",
      ],
      world: 3,
      stage: 1,
      style: "support",
      support: true,
    },
    {
      name: "Gale corridor",
      rows: ["0011.2233", "0011.223", "2233.4400", "223..440", "4400.1122", "440..122"],
      world: 3,
      stage: 1,
      style: "precision",
    },
    {
      name: "Skyway",
      rows: ["001122334", "01122334", "22.44.001", "23344001", "44.011.22", "44..112."],
      world: 3,
      stage: 2,
      style: "bank",
    },
    {
      name: "Storm spiral",
      rows: [
        "00....112",
        "00....11",
        "11....223",
        "111.....",
        "2222.....",
        "3333....",
        "44444....",
        "22222...",
      ],
      world: 3,
      stage: 2,
      style: "cascade",
      support: true,
    },
    {
      name: "Lightning bridge",
      rows: [
        "00....112",
        "00....11",
        "11....223",
        "111.....",
        "2222.....",
        "3333....",
        "4444.....",
        "2222....",
      ],
      world: 3,
      stage: 3,
      style: "support",
      support: true,
    },
    {
      name: "Sundered sky",
      rows: ["00.112.33", "00.11233", "223344001", "22.34400", "440..1122", "44.0112."],
      world: 3,
      stage: 3,
      style: "bank",
    },
    {
      name: "Tempest funnels",
      rows: ["001122334", "00.11.33", "223344001", "22334400", "44..11.22", "44..11.."],
      world: 3,
      stage: 4,
      style: "precision",
    },
    {
      name: "Eye of the storm",
      rows: [
        "00....112",
        "00....11",
        "11....223",
        "111.....",
        "22222....",
        "3333....",
        "44444....",
        "22222...",
      ],
      world: 3,
      stage: 4,
      style: "cascade",
      support: true,
    },
    {
      name: "Mirror gates",
      rows: [
        "00....112",
        "00....11",
        "11....223",
        "111.....",
        "2222.....",
        "33333...",
        "44444....",
        "22222...",
      ],
      world: 4,
      stage: 1,
      style: "support",
      support: true,
    },
    {
      name: "Prism fan",
      rows: ["..11223..", ".011223.", "001122334", "01122334", "223344001", "22.34400"],
      world: 4,
      stage: 1,
      style: "precision",
    },
    {
      name: "Star fingers",
      rows: ["00.11.223", "00.11.22", "223344001", "22.33.44", "44.00.112", "44.00.11"],
      world: 4,
      stage: 2,
      style: "bank",
    },
    {
      name: "Astral stairs",
      rows: [
        "00.....12",
        "00....11",
        "11....223",
        "111.....",
        "22222....",
        "3333....",
        "44444....",
        "2222....",
      ],
      world: 4,
      stage: 2,
      style: "cascade",
      support: true,
    },
    {
      name: "Eclipse ring",
      rows: [
        "00....112",
        "00....11",
        "11....223",
        "111.....",
        "2222.....",
        "3333....",
        "444444...",
        "22222...",
      ],
      world: 4,
      stage: 3,
      style: "support",
      support: true,
    },
    {
      name: "Rift wings",
      rows: ["001...233", "001..233", "223...440", "22334400", "440011223", "44..1122"],
      world: 4,
      stage: 3,
      style: "bank",
    },
    {
      name: "Void lattice",
      rows: ["00.112.33", "00.11233", "223344001", "22.34400", "440011223", "4.011.23"],
      world: 4,
      stage: 4,
      style: "precision",
    },
    {
      name: "Celestial citadel",
      rows: [
        "00....112",
        "00....11",
        "11....223",
        "111.....",
        "2222.....",
        "33333...",
        "444444...",
        "2222....",
      ],
      world: 4,
      stage: 4,
      style: "cascade",
      support: true,
    },
  ];
  const worldLessons = [
    ["Cut supports", "Hanging groups fall when you clear the bubbles holding them up."],
    [
      "Break frozen layers",
      "Break the ice or drop whole frozen groups. The Thawing bell returns whenever new rows arrive.",
    ],
    [
      "Ignite the forge",
      "Armor guards pockets of bombs. The Furnace gate returns whenever new rows arrive.",
    ],
    [
      "Ride the wind",
      "The Wind vane switches sides whenever new rows arrive. Follow the bent aim line.",
    ],
    [
      "Bend the colors",
      "Prism bubbles match any color. The Prismatic lens returns whenever new rows arrive.",
    ],
  ];
  const journeyChapters = ["Arrival", "Discovery", "Complication", "Escalation", "Showdown"];
  function legendPattern(s, wave) {
    const stage = Math.max(1, Math.min(4, wave)),
      world = s.world || 0,
      variant = ((s.formationSeed >>> 0) + Math.floor((stage - 1) / 2) + world) & 1;
    return legendPatterns[world * 8 + (stage - 1) * 2 + variant];
  }
  function journeyChapter(s, wave = s.wave) {
    const name = journeyChapters[Math.min(4, Math.max(0, wave - 1))];
    const [mechanic, lesson] = worldLessons[s.world || 0];
    return { name, mechanic, lesson };
  }
  function cascadeReward(dropped) {
    const n = Math.max(0, Number(dropped) || 0);
    return {
      tier: n >= 25 ? 4 : n >= 15 ? 3 : n >= 9 ? 2 : n >= 5 ? 1 : 0,
      misses: n >= 15 ? 3 : n >= 9 ? 2 : n >= 5 ? 1 : 0,
      lift: n >= 25 ? 24 : n >= 15 ? 18 : n >= 9 ? 12 : n >= 5 ? 8 : 0,
      title:
        n >= 25
          ? "LEGENDARY COLLAPSE"
          : n >= 15
            ? "MEGA CASCADE"
            : n >= 9
              ? "HUGE DROP"
              : n >= 5
                ? "CASCADE"
                : "",
    };
  }
  function arcadePlan(s, wave = s.wave) {
    if (flowExpedition(s) && wave < 5) {
      const p = flowPlan(s.world, wave);
      return {
        name: p.name,
        support: false,
        identity: "Mixed pockets · finite incoming stream",
        feed: "Paired rows",
        hazard: arcadeWorlds[s.world].hazard,
        supply: openings[s.opening]?.pairs[wave - 1] ?? p.batches,
        interval: feedInterval(s, wave),
        push: 0,
      };
    }
    const w = arcadeWorlds[s.world] || arcadeWorlds[0],
      i = Math.max(0, Math.min(3, wave - 1));
    return {
      name: legendExpedition(s) ? legendPattern(s, wave).name : arcadePatterns[w.patterns[i]].name,
      support: legendExpedition(s) && !!legendPattern(s, wave).support,
      identity: legendExpedition(s) ? worldLessons[s.world || 0][1] : w.identity,
      feed: w.feed,
      hazard: w.hazard,
      supply: [5, 6, 6, 7][i],
      interval: arcadeExpedition(s) ? [8, 7, 6, 5][i] : i < 2 ? 7 : 6,
      push: arcadeExpedition(s) ? [22, 27, 32, 36][i] + s.world * 2 : 30 + s.world * 3,
    };
  }
  // Extra room on ordinary boards. World 1 is calm and each later world gives a little
  // less. Ascension gives it up. A risk that speeds up rows keeps only the extra misses.
  // rows: extra shots between rows. misses: extra misses. holds: how many times per board
  // new rows wait because there is no room for them.
  const WORLD_EASE = [
    { rows: 3, misses: 4, holds: 99 },
    { rows: 2, misses: 3, holds: 3 },
    { rows: 1, misses: 3, holds: 2 },
    { rows: 1, misses: 2, holds: 1 },
    { rows: 0, misses: 2, holds: 1 },
  ];
  function ease(s, kind) {
    return s.paceRules &&
      !s.boss &&
      !s.progression?.rank &&
      (kind === "misses" ||
        (s.route !== "elite" && !s.fate?.activeFastFeed && !hasMod(s, "relentlessTide")))
      ? WORLD_EASE[s.world][kind]
      : 0;
  }
  // Standard tuning per Guardian, so each world is a small step up from the last.
  // push: pixels added to each phase-one and phase-two attack. drift: pixels added to every
  // other shot that lets the board creep down.
  const STANDARD_GUARD = {
    dragon: { push: [-8, -20], drift: -5 },
    forge: { push: [-22, -40], drift: -3 },
    golem: { push: [-13, -35], drift: -9 },
    manta: { push: [0, -45], drift: 0 },
  };
  function standardGuard(s) {
    return (
      (s.paceRules && !s.boss?.move && !s.progression?.rank && STANDARD_GUARD[s.boss?.id]) || null
    );
  }
  // How hard Guardians press the board at each Ascension rank. push: extra pixels per attack.
  // descent: rows the board drops on each shot that doesn't counter.
  const ASCENT = [
    { push: 0, descent: 0 },
    { push: 0, descent: 0 },
    { push: 0, descent: 0 },
    { push: 14, descent: 0 },
    { push: 20, descent: 0.2 },
    { push: 28, descent: 0.35 },
    { push: 32, descent: 0.55 },
    { push: 36, descent: 0.85 },
    { push: 36, descent: 1.3 },
    { push: 36, descent: 2 },
    { push: 36, descent: 3 },
  ];
  const RISK = { guardian: 14, deal: 30, pick: 8, elite: 30, modifier: 16 };
  const overcharges = (s) => s.fate?.taken.filter((id) => id.startsWith("overcharge:")).length || 0;
  const elites = (s) => s.fate?.taken.filter((id) => id.startsWith("elite:")).length || 0;
  // Extra pixels per Guardian attack. Every risk the player takes on adds some.
  function attackPush(s) {
    if (!s.paceRules) return 0;
    return (
      ASCENT[s.progression?.rank || 0].push +
      (standardGuard(s)?.push[(s.boss.stage || 1) - 1] || 0) +
      RISK.pick * overcharges(s) +
      // From rank 5 the Elite route isn't a choice, so it adds nothing.
      (s.progression?.rank >= 5 ? 0 : RISK.elite * elites(s)) +
      RISK.deal * Number(!!s.fate?.bossEnraged) +
      RISK.guardian * (Number(!!s.fate?.bossOvercharged) + Number(hasMod(s, "enragedGuardians"))) +
      RISK.modifier * (s.modifiers?.length || 0)
    );
  }
  // Rows a Guardian board drops on each shot that doesn't counter.
  function guardianDescent(s) {
    if (!s.paceRules) return 0;
    return (
      ASCENT[s.progression?.rank || 0].descent +
      0.4 * Number(!!s.fate?.bossEnraged) +
      0.5 * Number(!!s.fate?.bossOvercharged) +
      0.08 * overcharges(s) +
      (s.progression?.rank >= 5 ? 0 : 0.4 * Math.min(2, elites(s))) +
      0.4 * (s.modifiers?.length || 0)
    );
  }
  // World 1 teaches the duel, so its Guardian is gentler unless the player asked for more.
  function gentleGuardian(s) {
    return !!(
      s.paceRules &&
      s.boss &&
      s.world === 0 &&
      !s.progression?.rank &&
      !s.fate?.bossEnraged &&
      !s.fate?.bossOvercharged &&
      !hasMod(s, "enragedGuardians")
    );
  }
  function holdRows(s, reason) {
    if (reason === "empty" || (s.rowHolds || 0) >= ease(s, "holds")) return false;
    // Leave one free row after the new pair lands, so the next miss is not the last.
    if (
      cells(s).every(
        (b) => valid(b.r + 2, b.c) && center(b.r + 2, b.c, s.offset).y + R + ROW < DANGER
      )
    )
      return false;
    // A short board brings rows early. With no room, they keep to the countdown instead.
    if (reason === "low-water") return true;
    s.rowHolds = (s.rowHolds || 0) + 1;
    s.shots = 0;
    s.feedAt = s.encounterShots + feedInterval(s);
    s.flowDelay = 0;
    s.last.rowsHeld = true;
    return true;
  }
  function feedInterval(s, wave = s.wave) {
    if (!flowExpedition(s)) return arcadePlan(s).interval;
    const base =
      flowPlan(s.world, wave).interval -
      Number(s.progression?.rank >= 2) -
      Number(hasMod(s, "relentlessTide")) * (s.paceRules ? 2 : 1) -
      (s.fate?.activeFastFeed || 0);
    if (s.streamRules !== 1) return Math.max(2, base);
    // Standard stages allow one more shot per scheduled pair. Early clears still feed immediately.
    // The last two worlds add colors and denser formations. Preserve
    // their puzzles while allowing another setup shot between row pairs.
    return Math.max(
      2,
      base +
        Number(!s.progression?.rank) +
        Number(s.styleRules === 1 && !s.progression?.rank && s.world >= 3) +
        ease(s, "rows") +
        rank(s, "lullaby")
    );
  }
  // A finite stream gives each stage a beginning, sustained middle and clean finish.
  function expeditionSupply(s) {
    return coreExpedition(s) && !s.boss ? Math.max(0, s.feedRemaining || 0) : 0;
  }
  function expeditionBoard(s, palette, idx) {
    s.layout = "classic";
    s.portals = [];
    s.board = {};
    const titles = ["Woodland descent", "Hanging pockets", "Crystal cascade", "Last approach"],
      rows = legendExpedition(s) && legendPattern(s, s.wave).support ? 8 : s.wave === 1 ? 5 : 6;
    s.boardTitle = titles[Math.min(3, s.wave - 1)];
    if (arcadeExpedition(s)) {
      const w = arcadeWorlds[idx],
        pattern = legendExpedition(s)
          ? legendPattern(s, s.wave)
          : arcadePatterns[w.patterns[s.wave - 1]],
        mirror = rand(s) < 0.5,
        shift = Math.floor(rand(s) * palette.length),
        accent = Math.floor(rand(s) * palette.length);
      s.boardTitle = pattern.name;
      if (legendExpedition(s)) {
        s.supportColor = pattern.support ? palette[shift] : null;
        s.supportSide = pattern.support ? (mirror ? 1 : -1) : 0;
      }
      s.stageIdentity = legendExpedition(s) ? worldLessons[idx][1] : w.identity;
      for (let r = 0; r < rows; r++)
        for (let col = 0; col < 9 - (r % 2); col++) {
          const width = 9 - (r % 2),
            c = mirror ? width - 1 - col : col,
            ch = pattern.rows[r]?.[col];
          if (!ch || ch === ".") continue;
          const v =
            palette[
              (Number(ch) +
                shift +
                (r >= 2 && rand(s) < (legendExpedition(s) ? 0.08 : 0.14) && !pattern.support
                  ? accent
                  : 0)) %
                palette.length
            ];
          s.board[key(r, c)] = { r, c, color: v, type: "normal" };
        }
      const candidates = cells(s).filter((b) => b.r >= 2 && b.r < rows);
      for (let n = 0; n < Math.min(4, s.wave + Number(idx > 0)); n++)
        if (candidates.length) {
          const b = candidates.splice(Math.floor(rand(s) * candidates.length), 1)[0];
          b.type = w.hazard;
        }
      if (legendExpedition(s) && s.wave >= 2) {
        // Purposeful secondary targets rather than another random hazard layer.
        const normal = cells(s)
          .filter((b) => b.r >= 2 && b.type === "normal")
          .sort((a, b) => b.r - a.r || Math.abs(a.c - 4) - Math.abs(b.c - 4));
        const type = ["magnet", "ice", "bomb", "charge", "prism"][idx];
        for (const b of normal.slice(0, s.wave >= 3 ? 2 : 1)) b.type = type;
      }
    } else
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < 9 - (r % 2); c++) {
          if (r >= 3 && rand(s) < (r === rows - 1 ? 0.16 : 0.08)) continue;
          const adjacent = neighbors(r, c)
            .map(([a, b]) => s.board[key(a, b)])
            .filter(Boolean);
          const color =
            adjacent.length && rand(s) < 0.48
              ? adjacent[Math.floor(rand(s) * adjacent.length)].color
              : palette[Math.floor(rand(s) * palette.length)];
          const hazard =
            idx === 1
              ? "ice"
              : idx === 2
                ? "armor"
                : idx === 3
                  ? "charge"
                  : idx === 4
                    ? "prism"
                    : "normal";
          const roll = rand(s),
            type =
              r > 1 && s.wave > 1 && roll < 0.055
                ? "coin"
                : r > 1 && idx > 0 && roll < 0.11
                  ? hazard
                  : "normal";
          s.board[key(r, c)] = { r, c, color, type };
        }
    const attached = component(
      s,
      cells(s)
        .filter((b) => b.r === 0)
        .map((b) => key(b.r, b.c)),
      () => true
    );
    for (const k of Object.keys(s.board)) if (!attached.has(k)) delete s.board[k];
    // Optional collectibles reward high shots, but never end a stage early.
    if (s.wave === 2 || s.wave === 4) {
      const kind = s.wave === 2 ? "rescue" : "treasure",
        type = kind === "rescue" ? "captive" : "treasure";
      const candidates = cells(s).filter((b) => b.r >= 2 && b.type === "normal");
      for (let n = 0; n < 3 && candidates.length; n++) {
        const b = candidates.splice(Math.floor(rand(s) * candidates.length), 1)[0];
        b.type = type;
        b.goal = kind;
      }
    }
  }
  function setupGuardianObjectives(s) {
    return initGuardianObjectives(s, neighbors);
  }
  // Every mode uses the same Guardian fights. Only their length and first attack differ.
  function guardianMoveBoard(s) {
    beginMove(s);
    const { opening } = perkEffects("ward", perk(s, "ward"));
    s.boss.countdown = Math.max(
      1,
      s.boss.countdown +
        opening +
        totalMod(s, "bossStart") -
        Number(hasMod(s, "enragedGuardians")) -
        Number(!!s.fate?.bossEnraged) -
        Number(s.modifier === "rush")
    );
    s.boss.move.head = s.boss.countdown;
  }
  function expeditionGuardianBoard(s, palette, idx) {
    s.layout = "classic";
    s.portals = [];
    s.board = {};
    s.boardTitle = "Hanging guardian shields";
    // Three separate masses supported by narrow colored tethers.
    const phaseTypes = ["normal", "ice", "armor", "charge", "prism"],
      plan = arcadeExpedition(s) ? arcadeGuardians[s.boss.id] : null;
    if (s.encounterRules === 1) layArena(s, palette);
    else
      for (let chunk = 0; chunk < 3; chunk++) {
        const c0 = chunk * 3,
          tether = palette[(chunk + Math.floor(rand(s) * palette.length)) % palette.length];
        const bodyColor = palette[(palette.indexOf(tether) + 1) % palette.length];
        const depth = plan ? plan.depths[chunk] : 7;
        for (let r = 0; r < depth; r++)
          for (let dc = 0; dc < 2; dc++) {
            let c = c0 + dc;
            if (s.styleRules === 1 && s.expeditionTactics === 1) {
              // Stagger the two sides on the hex grid so both wings reflect exactly.
              if (s.boss.id === "mirror" && chunk === 2) c = 8 - (r % 2) - dc;
              if (s.boss.id === "thorn" && r === 1 && dc === 1) continue;
              if (s.boss.id === "manta" && chunk !== 1 && r < 3 && dc === 0) continue;
              if (s.boss.id === "forge" && r === 2 && dc === 0) continue;
            }
            if (!valid(r, c)) continue;
            const ward = (r === depth - 2 && dc === 0) || (r === depth - 1 && dc === 1);
            const dual = s.guardianFormationRules === 1 && s.boss.id === "golem";
            const color =
              r < 3
                ? dual && dc === 1
                  ? bodyColor
                  : tether
                : r === 3 || r === 4
                  ? bodyColor
                  : palette[(chunk + r + dc) % palette.length];
            s.board[key(r, c)] = {
              r,
              c,
              color,
              type: ward ? "seal" : r === 4 && dc === 1 ? phaseTypes[idx] : "normal",
              chunk: chunk + 1,
              ...(r < 3 ? { tether: true } : {}),
              ...(ward ? { goal: "seals" } : {}),
            };
          }
      }
    if (s.progression?.rank >= 7 && s.progression.rank < 10) {
      for (const b of cells(s)
        .filter((b) => !b.goal && b.type === "normal")
        .sort((a, b) => b.r - a.r || a.c - b.c)
        .slice(0, 2))
        b.type = "armor";
    }
    if (s.fightRules && s.encounterRules && s.progression.rank === 9) s.offset = ROW * 1.5;
    if (s.fightRules && s.encounterRules && s.progression.rank === 10) {
      s.offset = ROW * 2.5;
      // Armor the exposed supports, leaving all special nodes intact.
      for (const lane of [0, 1, 2]) {
        const edge = cells(s)
          .filter((b) => Math.floor(b.c / 3) === lane && !b.goal && b.type === "normal")
          .sort((a, b) => b.r - a.r)[0];
        if (edge) edge.type = "armor";
      }
    }
    s.boss.chunked = true;
    s.boss.stages = singleArena(s) ? 1 : 2;
    if (plan) {
      s.boss.arcade = true;
      const wardDelay =
        s.rulesVersion >= 2 ? perkEffects("ward", perk(s, "ward")).opening : perk(s, "ward");
      // Guardians already attack every 2 shots, so a sooner first attack has to be allowed at 1.
      s.boss.countdown = Math.max(
        s.paceRules ? 1 : 2,
        duelPeriod(s) +
          wardDelay +
          totalMod(s, "bossStart") -
          Number(hasMod(s, "enragedGuardians")) -
          Number(!!s.fate?.bossEnraged) -
          Number(!!s.paceRules && s.progression?.rank >= 3)
      );
      s.boss.style = plan.style;
    }
    s.boss.attack = guardianAttackLabel(s.boss);
    s.goal = { kind: "seals", target: cells(s).filter((b) => b.goal === "seals").length, done: 0 };
    setupGuardianObjectives(s);
    fortifyGuardianV2(s);
    linkShieldPairs(s, neighbors);
    if (!s.encounterRules && objectiveState(s)?.dynamic && s.boss.id === "mirror") {
      for (const b of cells(s).filter((b) => b.c < 2)) {
        const twin = s.board[key(b.r, 8 - (b.r % 2) - b.c)];
        if (twin) twin.color = b.color;
      }
    }
  }
  function fortifyGuardianV2(s) {
    if (!(s.rulesVersion >= 2) || s.mode !== "expedition" || s.campaign || !s.boss?.chunked) return;
    const stage = s.boss.stage || 1;
    // Fortify the full ceiling row and key row-1 connectors so bosses can't be dropped in 1-2 shots.
    const anchorType = stage === 2 || s.world >= 1 ? "chain" : "armor";
    for (const b of cells(s).filter((v) => v.r === 0 && !v.goal && v.type === "normal"))
      b.type = anchorType;
    const row1 = cells(s)
      .filter((v) => v.r === 1 && !v.goal && v.type === "normal")
      .sort((a, b) => a.c - b.c);
    for (let i = 0; i < row1.length; i += 2) row1[i].type = "armor";
    // Add frontline guard shells below wards so the boss board demands real shield-breaking.
    const gentle = gentleGuardian(s);
    const frontCount =
      (gentle ? 2 : 4 + (stage === 2 ? 2 : 0) + s.world) +
      (s.paceRules && hasMod(s, "armoredVanguard") ? 5 : 0);
    const front = cells(s)
      .filter((b) => b.r >= 2 && !b.goal && b.type === "normal")
      .sort((a, b) => b.r - a.r || Math.abs(a.c - 4) - Math.abs(b.c - 4));
    const frontType = s.world === 1 ? "ice" : "armor";
    for (const b of front.slice(0, frontCount)) b.type = frontType;
    // Add +2 extra armored wards on Phase 2 cores so Phase 2 is a real climax.
    if (stage === 2 && !gentle) {
      const extraCandidates = cells(s)
        .filter((b) => !b.goal && b.r >= 1 && b.r <= 3)
        .sort((a, b) => a.r - b.r || Math.abs(a.c - 4) - Math.abs(b.c - 4));
      for (const b of extraCandidates.slice(0, 2 + Number(s.world >= 3))) {
        b.goal = "seals";
        b.type = "chain";
      }
      s.goal.target = cells(s).filter((b) => b.goal === "seals").length;
    }
    // Ensure guardian wards keep intact protective shells (chain on Phase 2 / Worlds 3-5).
    for (const b of cells(s).filter((v) => v.goal === "seals")) {
      if (b.type === "normal" && !["root", "vent", "pylon"].includes(b.guardRole)) b.type = "seal";
      if ((stage === 2 || s.world >= 2) && b.type === "seal") b.type = "chain";
    }
    // Bring the guardian closer at the start of the fight, scaling smoothly from World 1 to World 5.
    if (gentle) return;
    const minOffset = ROW * (stage === 2 ? 0.65 + s.world * 0.3 : 0.35 + s.world * 0.25);
    s.offset = Math.max(s.offset, minOffset);
  }
  // Guard profiles differentiate attack cadence, pressure and core silhouettes without adding mechanics outside the shooter.
  const arcadeGuardians = {
    thorn: {
      style: "Vine regrowth",
      depths: [7, 8, 7],
      period: [5, 3],
      push: [12, 19],
      core: [
        "001122334",
        "00112233",
        "223344001",
        "22.34400",
        "44.011.23",
        "44.011.2",
        "..11.22..",
      ],
    },
    slime: {
      style: "Sticky armor",
      depths: [6, 8, 6],
      period: [5, 3],
      push: [15, 21],
      core: [
        ".0011223.",
        "01122334",
        "001122334",
        "22334400",
        "440011223",
        ".400112.",
        "..2233...",
      ],
    },
    snow: {
      style: "Ice prison",
      depths: [8, 6, 8],
      period: [5, 3],
      push: [12, 19],
      core: [
        "001122334",
        "00112233",
        "223344001",
        "2233.400",
        "4400.1122",
        "44.01.22",
        "..22.33..",
      ],
    },
    dragon: {
      style: "Frost breath",
      depths: [7, 8, 7],
      period: [5, 3],
      push: [14, 20],
      core: [
        "001122334",
        "00112233",
        "223344001",
        "22.44.00",
        "440011223",
        "44.011.2",
        "...22....",
      ],
    },
    forge: {
      style: "Furnace pressure",
      depths: [7, 6, 7],
      period: [5, 4],
      push: [15, 20],
      core: [
        "001122334",
        "00112233",
        "223344001",
        "22334400",
        ".4001122.",
        "44.0112.",
        "..22.33..",
      ],
    },
    golem: {
      style: "Reinforced plating",
      depths: [8, 7, 8],
      period: [6, 4],
      push: [10, 17],
      core: [
        "001122334",
        "00112233",
        "223344001",
        "22334400",
        "440011223",
        "44001122",
        "11.223.44",
      ],
    },
    manta: {
      style: "Gale displacement",
      depths: [6, 8, 7],
      period: [5, 3],
      push: [17, 22],
      core: [
        "0011.2233",
        "00112233",
        "223344001",
        "22..4400",
        "440011223",
        "44.011.2",
        "..11.22..",
      ],
    },
    roc: {
      style: "Thunder surge",
      depths: [7, 8, 6],
      period: [5, 3],
      push: [16, 21],
      core: [
        "001122334",
        "01122334",
        "223344001",
        "23344001",
        "440.11.23",
        "44.011.2",
        "..11.22..",
      ],
    },
    mirror: {
      style: "Mirror distortion",
      depths: [8, 6, 8],
      period: [5, 3],
      push: [11, 18],
      core: [
        "0011.2233",
        "00112233",
        "223344001",
        "2233.400",
        "4400.1122",
        "440..122",
        "..22.33..",
      ],
    },
    sorcerer: {
      style: "Color transmutation",
      depths: [7, 8, 7],
      period: [5, 3],
      push: [13, 20],
      core: [
        "001122334",
        "00112233",
        "223344001",
        "22.34.00",
        "440011223",
        "4.011.23",
        "..11.22..",
      ],
    },
  };
  // A fresh board for the next phase. The old one falls away.
  function nextMovePhase(s) {
    for (const b of cells(s))
      s.last.removed.push({ ...b, offset: s.offset, fall: true, depth: 2, collapse: true });
    s.boss.stage++;
    s.dryShots = 0;
    beginMove(s);
    s.boss.move.head = ++s.boss.countdown;
    const surface = shotSurface(s);
    s.current = drawSurfaceColor(s, surface, null, true);
    s.next = drawSurfaceColor(s, surface, s.current, true);
    Moves.prepareMove(s, moveTools(s));
  }
  function exposeGuardianCore(s) {
    const boss = s.boss,
      palette = COLORS.slice(0, worldOf(s).colors),
      idx = worlds.indexOf(worldOf(s));
    // Once the hanging shield is spent, its remnants collapse and reveal a second target.
    for (const b of cells(s))
      s.last.removed.push({ ...b, offset: s.offset, fall: true, depth: 2, collapse: true });
    delete boss.aimed;
    delete boss.lift;
    s.board = {};
    boss.stage = 2;
    boss.phase = 2;
    if (s.duelRules === 4) delete boss.objective;
    boss.countdown = boss.arcade ? duelPeriod(s) : 4;
    boss.warningTargets = null;
    if (s.duelRules >= 3) delete boss.warningRule;
    if (s.duelRules >= 2) boss.pressure = 0;
    s.offset = Math.max(0, s.offset - (boss.arcade ? ROW / 2 : ROW));
    s.shots = 0;
    s.dryShots = 0;
    s.motionChanges = [];
    s.layout = "classic";
    s.portals = [];
    if (s.encounterRules === 1) layArena(s, palette);
    else {
      const rows = boss.arcade
        ? s.guardianFormationRules === 1 && boss.id === "golem"
          ? ["012012012", "12012012", ...arcadeGuardians.golem.core.slice(2)]
          : arcadeGuardians[boss.id].core
        : [".0011223.", " .112233.".trim(), "001122334", ".223344.", "..33445..", "...44..."];
      for (let r = 0; r < rows.length; r++)
        for (let c = 0; c < rows[r].length && c < 9 - (r % 2); c++) {
          const ch = rows[r][c];
          if (ch === ".") continue;
          const ward =
            !boss.arcade &&
            ((r === 0 && [1, 4, 7].includes(c)) || (r === 2 && [1, 4, 7].includes(c)));
          s.board[key(r, c)] = {
            r,
            c,
            color: palette[(Number(ch) + idx) % palette.length],
            type: ward
              ? "seal"
              : r === 3 && c % 3 === 0
                ? ["normal", "ice", "armor", "charge", "prism"][idx]
                : "normal",
            ...(ward ? { goal: "seals" } : {}),
          };
        }
      if (boss.arcade) {
        const anchored = component(
          s,
          cells(s)
            .filter((b) => b.r === 0)
            .map((b) => key(b.r, b.c)),
          () => true
        );
        for (const k of Object.keys(s.board)) if (!anchored.has(k)) delete s.board[k];
        // Three wards in each third of the core, at separated depths, always anchored.
        for (let i = 0; i < 3; i++) {
          const band = cells(s)
            .filter((b) => Math.min(2, Math.floor(b.c / 3)) === i)
            .sort((a, b) => a.r - b.r || a.c - b.c);
          for (const b of [
            band[Math.floor(band.length * 0.12)],
            band[Math.floor(band.length * 0.42)],
            band[Math.floor(band.length * 0.78)],
          ])
            if (b) {
              b.goal = "seals";
              b.type = "seal";
            }
        }
      }
    }
    boss.initial = cells(s).length;
    s.goal = { kind: "seals", target: cells(s).filter((b) => b.goal === "seals").length, done: 0 };
    boss.attack = guardianAttackLabel(boss);
    s.last.coreExposed = true;
    World.guardianHazards(s, neighbors);
    setupGuardianObjectives(s);
    fortifyGuardianV2(s);
    if (s.rulesVersion >= 2 && boss.chunked) {
      boss.countdown = 1;
      boss.regen = 0;
    }
    if (s.encounterRules === 1) {
      inheritBreak(s, boss.opening, neighbors);
      if (s.fightRules && s.progression.rank >= 8) {
        const bottom = Math.max(...cells(s).map((b) => center(b.r, b.c, 0).y + R));
        s.offset = Math.min(s.offset, Math.max(0, DANGER - bottom - ROW));
      }
      // Open the Ascension core with an immediate, counterable threat. The
      // warning below is selected after the inherited weakness and ammo.
      if (s.progression.rank >= 3) boss.countdown = 1;
      if (!(s.rulesVersion >= 2) && !s.progression.rank && boss.opening && s.world === 2) {
        // Give the player room to use the vent or gear they exposed.
        boss.countdown++;
        s.offset = Math.max(0, s.offset - ROW);
      }
    }
    const surface = shotSurface(s);
    s.current = drawSurfaceColor(s, surface, null, true);
    s.next = drawSurfaceColor(s, surface, s.current, true);
    shieldColors(s, surface);
    if (s.duelRules === 4) prepareDuelWarning(s);
  }
  function expeditionProgress(s) {
    if (!coreExpedition(s)) return null;
    const supply = expeditionSupply(s),
      remaining = cells(s).length + 17 * supply;
    if (flowExpedition(s)) {
      const reserveCells = s.flowReserve.slice(s.flowCursor).reduce((n, p) => n + p.length, 0),
        budget = s.flowBudget;
      return {
        supply,
        rows: supply * 2,
        remaining: cells(s).length + reserveCells,
        interval: feedInterval(s) + (s.flowDelay || 0),
        shotsUntilFeed: supply ? Math.max(0, s.feedAt - s.encounterShots) : null,
        progress: Math.max(
          0,
          Math.min(1, 1 - (cells(s).length + reserveCells) / Math.max(1, budget))
        ),
        flow: true,
      };
    }
    return {
      supply,
      remaining,
      interval: feedInterval(s),
      shotsUntilFeed: supply ? Math.max(0, (s.feedAt || feedInterval(s)) - s.encounterShots) : null,
      progress: s.boss
        ? 1 - guardianStatus(s).health
        : Math.max(
            0,
            Math.min(
              1,
              1 - remaining / Math.max(1, (s.sectionInitial || cells(s).length) + 17 * supply)
            )
          ),
    };
  }
  function expeditionSummary(s) {
    const completed = (s.stageResults || []).map((v) => ({ ...v })),
      start = s.stageStart || { score: 0, shots: 0, clears: 0 };
    const current = {
      stage: s.opening && s.boss ? lastBoard(s) + 1 : s.wave,
      name: s.boss?.name || s.boardTitle || "Bubble stage",
      score: Math.max(0, s.score - start.score),
      shots: Math.max(0, s.totalShots - start.shots),
      bubbles: Math.max(0, s.clears - start.clears),
      largest: s.stageBest || 0,
      rows: s.rowArrivals || 0,
      complete: false,
    };
    return {
      completed,
      current: completed.some((v) => v.stage === current.stage) ? null : current,
      upgrades: (s.upgradeHistory || []).map((v) => ({ ...v })),
      stages: s.campaign ? 3 : lastBoard(s) + 1,
    };
  }
  function recordExpeditionStage(s) {
    if (!coreExpedition(s)) return;
    const summary = expeditionSummary(s);
    if (summary.current) {
      s.stageResults ??= [];
      s.stageResults.push({
        ...summary.current,
        complete: true,
        ...(s.last?.finish
          ? {
              finishGold: s.last.finish.gold,
              extraGold: (s.last.interest || 0) + (s.last.vaultGold || 0),
            }
          : {}),
      });
    }
  }
  function color(s) {
    return drawSurfaceColor(s, shotSurface(s));
  }
  // A two-row feed keeps existing hexes aligned and preserves every attached cell.
  function previewRows(s) {
    if (s.boss?.chunked) return [];
    if (s.mode === "intro" && s.introRules === 3 && s.wave === 4)
      return introReserve(s.introFeedRemaining);
    if (flowExpedition(s)) return (s.flowReserve?.[s.flowCursor] || []).map((b) => ({ ...b }));
    const live = expeditionSupply(s)
      ? COLORS.slice(0, worldOf(s).colors)
      : [...new Set(cells(s).map((b) => b.color))].sort(
          (a, b) => COLORS.indexOf(a) - COLORS.indexOf(b)
        );
    if (!live.length) return [];
    let seed = (s.rowSeed ?? s.rng) >>> 0;
    const next = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const row = [],
      plan = arcadeExpedition(s) && expeditionSupply(s) ? arcadePlan(s) : null,
      patternSeed = plan ? Math.floor(next() * live.length) : 0;
    for (let r = 0; r < 2; r++)
      for (let c = 0; c < 9 - (r % 2); c++) {
        const left = row.at(-1),
          above = r ? row.find((b) => b.r === 0 && b.c === c) : null;
        const base =
          c > 0 && next() < 0.48
            ? left.color
            : above && next() < 0.3
              ? above.color
              : live[Math.floor(next() * live.length)];
        let color = base,
          type = "normal";
        if (plan) {
          const lanes = [
            Math.floor(c / 2) + r,
            Math.floor((c + r) / 2),
            Math.floor(c / 3) + r * 2,
            Math.floor((c + r * 2) / 2),
            Math.floor(Math.abs(c - 4) / 2) + r,
          ][s.world];
          if (next() < 0.6) color = live[(lanes + patternSeed) % live.length];
          if (s.wave >= 2 && r === 1 && c === (s.rowSeed >>> 0) % 8) type = plan.hazard;
          if (
            legendExpedition(s) &&
            s.world === 2 &&
            s.wave >= 2 &&
            r === 1 &&
            c === ((s.rowSeed >>> 0) + 4) % 8
          )
            type = "bomb";
        }
        row.push({ r, c, color, type });
      }
    return row;
  }
  function insertRows(s, incoming) {
    if (!incoming.length) return null;
    const old = cells(s),
      board = {};
    let overflow = false;
    for (const b of old) {
      const r = b.r + 2;
      if (!valid(r, b.c)) {
        overflow = true;
        continue;
      }
      board[key(r, b.c)] = { ...b, r };
    }
    for (const b of incoming) board[key(b.r, b.c)] = { ...b };
    s.board = board;
    let ceilingAdvance = 0;
    if (expeditionSupply(s)) {
      s.feedRemaining--;
      if (flowExpedition(s)) {
        s.flowCursor++;
        s.flowInjected += incoming.length;
        s.flowDelay = 0;
        s.flowRelief = 0;
      }
      s.feedAt = s.encounterShots + feedInterval(s);
      ceilingAdvance = fixedFeed(s) ? 0 : arcadePlan(s).push;
      s.offset += ceilingAdvance;
      if (legendExpedition(s)) setupMechanisms(s, (s.rowArrivals || 0) + 1);
    }
    s.rowSeed = (Math.imul((s.rowSeed ?? s.rng) >>> 0, 1664525) + 1013904223) >>> 0;
    s.rowArrivals = (s.rowArrivals || 0) + 1;
    s.sectionInitial = (s.sectionInitial || old.length) + incoming.length;
    if (s.boss && s.goal?.kind === "clear")
      s.boss.initial = (s.boss.initial || old.length) + incoming.length;
    return { rows: 2, count: incoming.length, cells: incoming, overflow, ceilingAdvance };
  }
  function guardianStatus(s) {
    if (!s.boss) return null;
    const stages = s.boss.stages || 1,
      stage = s.boss.stage || 1,
      goal = s.goal;
    const fraction =
      s.phase === "won" || s.last?.bossDefeated
        ? 0
        : ["seals", "guard"].includes(goal?.kind) && goal.target
          ? Math.max(0, 1 - goal.done / goal.target)
          : Math.min(1, cells(s).length / Math.max(1, s.boss.initial || s.sectionInitial || 1));
    return {
      stage,
      stages,
      fraction,
      health:
        s.phase === "won" || s.last?.bossDefeated
          ? 0
          : Math.max(0, Math.min(1, (stages - stage + fraction) / stages)),
      objective: s.boss.move
        ? Moves.moveView(s).detail
        : s.boss.chunked
          ? stage === 2
            ? "Break the exposed core"
            : "Break the shields"
          : goal?.kind === "seals"
            ? "Break the jewels"
            : "Clear the bubbles",
      remaining: ["seals", "guard"].includes(goal?.kind)
        ? Math.max(0, goal.target - goal.done)
        : cells(s).length,
    };
  }
  function limit(s) {
    // Frost protects misses. Lullaby slows scheduled rows and retains its
    // miss protection when the supply runs out or there is no timed stream.
    const timed = s.streamRules === 1 && flowExpedition(s) && expeditionSupply(s);
    const budget = totalMod(s, "budget") - (timed ? rank(s, "lullaby") : 0);
    // Standard five-color boards share the same allowance. The final
    // world already adds tighter pockets, while duels keep their own limits.
    const minimum =
      s.styleRules === 1 && flowExpedition(s) && !s.progression?.rank && !s.boss ? 5 : 3;
    const base =
      s.mode === "popocalypse"
        ? Math.max(2, 6 - Math.floor((s.wave - 1) / 5))
        : Math.max(minimum, 6 - Math.floor(s.world / 2));
    // Resolve and Hero Tempo reward intentional streaks/drops (never blind misses).
    const descentBonus = Math.min(2, Math.ceil(totalMod(s, "descent") / 8));
    return (
      base -
      Number(s.curse === "claw" || s.curse === "crownthorn") -
      Number(s.progression?.rank >= 8) +
      Math.min(4, rank(s, "frost")) +
      Math.min(4, budget) +
      descentBonus +
      ease(s, "misses") +
      2 * Number(gentleGuardian(s)) +
      (s.mode === "intro" ? 8 : 0)
    );
  }
  function bossPeriod(s) {
    return Math.max(3, 5 - Math.floor(s.wave / 15));
  }
  function standardMode(mode) {
    return ["daily", "daily-modifier", "intro"].includes(mode);
  }
  function addAmmo(s, id, n = 1) {
    if (ammoTypes.some((a) => a.id === id)) s.ammo[id] = Math.min(9, (s.ammo[id] || 0) + n);
  }
  function canTransmuteAmmo(s, from, to) {
    return (
      coreExpedition(s) &&
      !s.campaign &&
      s.alchemistBench === "ready" &&
      s.phase === "play" &&
      !s.armed &&
      from !== to &&
      ammoTypes.some((a) => a.id === from) &&
      ammoTypes.some((a) => a.id === to) &&
      (s.ammo?.[from] || 0) >= 2 &&
      (s.ammo?.[to] || 0) < 9
    );
  }
  function transmuteAmmo(s, from, to) {
    if (s.puzzle) return false;
    if (!canTransmuteAmmo(s, from, to)) return false;
    s.ammo[from] -= 2;
    addAmmo(s, to);
    s.alchemistBench = "used";
    return true;
  }
  function arm(s, id) {
    if (s.puzzle) return false;
    if (s.phase !== "play" || s.armed || !s.ammo?.[id] || !ammoTypes.some((a) => a.id === id))
      return false;
    s.ammo[id]--;
    s.armed = id;
    if (objectiveState(s)) prepareDuelWarning(s);
    return true;
  }
  function signatureCost(s) {
    return Math.max(3, 6 - (s.heroSkills?.power || 0));
  }
  function activate(s) {
    if (s.puzzle) return false;
    if (
      s.phase !== "play" ||
      !s.signatureUnlocked ||
      s.armed ||
      s.energy < signatureCost(s) ||
      standardMode(s.mode)
    )
      return false;
    const a = signatures.find((v) => v.id === s.hero);
    if (!a) return false;
    s.energy = s.training && !s.signaturesUsed ? perkEffects("spark", perk(s, "spark")).refund : 0;
    s.armed = a.ammo;
    s.signatureActive = true;
    s.signaturesUsed++;
    if (s.hero === "lumi") {
      flowLift(s, 45);
      if (s.boss) s.boss.countdown += 3;
    }
    if (s.hero === "moss") {
      addAmmo(s, "homing");
      s.shots = Math.max(0, s.shots - 3);
    }
    if (objectiveState(s)) prepareDuelWarning(s);
    return true;
  }
  function initAdvanced(s, opts = {}) {
    const standard = standardMode(s.mode);
    s.ammo = {};
    s.armed = null;
    s.energy = 0;
    s.signaturesUsed = 0;
    s.signatureActive = false;
    s.signatureUnlocked = !standard && opts.signatureUnlocked === true;
    s.heroSkills = {};
    for (const k of heroSkills)
      s.heroSkills[k.id] = standard
        ? 0
        : Math.max(0, Math.min(k.max, Math.floor(opts.heroSkills?.[k.id]) || 0));
    s.costume = !standard && typeof opts.costume === "string" ? opts.costume : "classic";
    s.modifier = s.mode === "daily-modifier" ? (opts.modifier ?? null) : null;
    s.event = null;
    s.layout = "classic";
    s.portals = [];
    s.draftRemaining = 0;
    s.chaosLevel = 0;
    s.overdrive = 0;
    s.specialShots = 0;
    s.totalBanks = 0;
    s.maxCascade = 0;
    if (s.heroSkills.supply)
      for (let i = 0; i < s.heroSkills.supply; i++) addAmmo(s, ammoTypes[i].id);
    if (s.modifier === "cascade") {
      s.build.fire = 2;
      s.build.storm = 2;
    }
    if (s.modifier === "bank") s.build.bank = 3;
    if (s.modifier === "frost") s.build.frost = 3;
    if (s.modifier === "prism") {
      s.build.wild = 3;
      for (const a of ammoTypes) addAmmo(s, a.id, 2);
    }
    if (s.modifier === "rush") s.build.shell = 1;
    if (s.modifier === "gold") s.build.treasure = 3;
  }
  function changeLayout(s, idx) {
    if (s.mode === "intro") return;
    s.event =
      s.mode === "popocalypse" && s.wave >= 2
        ? chaosEvents[(s.wave - 2) % chaosEvents.length].id
        : null;
    s.chaosLevel = s.mode === "popocalypse" ? Math.min(12, Math.floor((s.wave - 1) / 2)) : 0;
    const active = s.wave >= 2 || s.modifier === "orbit";
    s.layout = active
      ? s.event === "orbit" || s.modifier === "orbit"
        ? "portal"
        : formations[(s.wave + idx) % formations.length]
      : "classic";
    s.portals =
      s.layout === "portal"
        ? [
            { x: 65, y: 410, to: 1 },
            { x: 295, y: 340, to: 0 },
          ]
        : [];
    if (s.event) {
      addAmmo(
        s,
        {
          fireworks: "bomb",
          prism: "rainbow",
          orbit: "pierce",
          gold: "homing",
          frenzy: "bomb",
          splinter: "split",
        }[s.event],
        2 + Math.min(3, s.chaosLevel)
      );
      s.overdrive = Math.min(8, s.chaosLevel);
    }
  }
  function rotateBoard(s) {
    s.motionChanges = [];
    if (s.encounterShots % (s.mode === "expedition" ? 7 : 4) !== 0) return false;
    const rows = [...new Set(cells(s).map((b) => b.r))].sort((a, b) => b - a);
    const cycle = (list, dir) => {
      if (list.length < 2) return;
      const old = list.map((b) => ({ ...b }));
      list.forEach((b, i) => {
        const from = old[(i + dir + old.length) % old.length];
        s.board[key(b.r, b.c)] = { ...from, r: b.r, c: b.c };
        s.motionChanges.push({ from: [from.r, from.c], to: [b.r, b.c] });
      });
    };
    const rowList = (r) =>
      cells(s)
        .filter((b) => b.r === r)
        .sort((a, b) => a.c - b.c);
    if (["pinwheel", "portal", "spiral", "honeycomb"].includes(s.layout)) {
      cycle(rowList(rows[0]), 1);
      if (s.layout === "spiral" && rows.length > 2) cycle(rowList(rows[1]), -1);
      if (s.layout === "honeycomb" && rows.length > 1) cycle(rowList(0), -1);
    }
    if (s.layout === "tunnels") {
      const c = 1 + (Math.floor(s.encounterShots / 4) % 5);
      for (const r of rows) {
        const pair = [s.board[key(r, c)], s.board[key(r, c + 1)]].filter(Boolean);
        if (pair.length === 2) cycle(pair, 1);
      }
    }
    let changed = s.motionChanges.length > 0;
    const palette = COLORS.slice(0, worldOf(s).colors);
    for (const b of cells(s))
      if (b.type === "shift") {
        b.color = palette[(palette.indexOf(b.color) + 1) % palette.length];
        changed = true;
      }
    if (s.layout === "pendant" || s.layout === "twin-towers") {
      const count = cells(s).length;
      grow(s, 1);
      changed = changed || cells(s).length !== count;
      // A ceiling anchor can step sideways into a gap only when every surviving cell remains anchored.
      for (const anchor of rowList(0)) {
        let moved = false;
        for (const dc of s.encounterShots % 8 === 0 ? [1, -1] : [-1, 1]) {
          const c = anchor.c + dc,
            to = key(0, c);
          if (!valid(0, c) || s.board[to]) continue;
          const from = key(0, anchor.c);
          delete s.board[from];
          s.board[to] = { ...anchor, c };
          const connected = component(
            s,
            cells(s)
              .filter((b) => b.r === 0)
              .map((b) => key(b.r, b.c)),
            () => true
          );
          if (connected.size === cells(s).length) {
            s.motionChanges.push({ from: [0, anchor.c], to: [0, c] });
            moved = true;
            changed = true;
            break;
          }
          delete s.board[to];
          s.board[from] = anchor;
        }
        if (moved) break;
      }
    }
    return changed;
  }
  function configureGoal(s, kind, count) {
    s.goal = { kind, target: 0, done: 0 };
    if (kind === "clear") return;
    const type = { rescue: "captive", treasure: "treasure", seals: "seal" }[kind],
      pool = cells(s)
        .filter((b) => b.r > 0)
        .sort((a, b) =>
          s.mode === "expedition" ? a.r - b.r || a.c - b.c : b.r - a.r || a.c - b.c
        );
    const chosen = [];
    while (chosen.length < count && pool.length) {
      let i = chosen.length % 2 === 0 ? 0 : Math.floor(pool.length / 2);
      if (kind === "seals" && chosen.length) {
        let best = -Infinity;
        for (let j = 0; j < pool.length; j++) {
          const b = pool[j],
            d = Math.min(...chosen.map((a) => Math.hypot((a.r - b.r) * 1.25, a.c - b.c)));
          if (d > best) {
            best = d;
            i = j;
          }
        }
      }
      const b = pool.splice(i, 1)[0];
      b.type = type;
      b.goal = kind;
      chosen.push(b);
    }
    s.goal.target = chosen.length;
    if (!chosen.length) s.goal.kind = "clear";
  }
  function goalProgress(s, removed) {
    if (!s.goal) return;
    for (const b of removed) {
      if (b.goal === "rescue") s.rescued = (s.rescued || 0) + 1;
      if (b.goal === s.goal.kind) s.goal.done = Math.min(s.goal.target, s.goal.done + 1);
    }
  }
  function goalComplete(s) {
    return (
      // A Guardian refills an empty board. Only its health ends a phase.
      (!cells(s).length && s.goal?.kind !== "guard") ||
      !!(s.goal && s.goal.kind !== "clear" && s.goal.target > 0 && s.goal.done >= s.goal.target)
    );
  }
  function stageGuardian(s) {
    const boss = s.boss;
    boss.stage++;
    boss.phase = boss.stage;
    boss.countdown = Math.max(2, 5 - boss.stage);
    boss.attacks = 0;
    s.board = {};
    s.offset = s.mode === "expedition" ? 0 : Math.max(0, s.offset - 45);
    s.shots = 0;
    s.encounterShots = 0;
    s.dryShots = 0;
    s.motionChanges = [];
    const palette = COLORS.slice(0, worldOf(s).colors),
      rows = boss.stage === 2 ? 3 : 2;
    const worldIndex = worlds.indexOf(worldOf(s)),
      phaseTypes = ["chain", "ice", "armor", "shift", "prism"];
    s.layout =
      boss.stage === 2
        ? ["fortress", "honeycomb", "fortress", "pinwheel", "tunnels"][worldIndex]
        : "twin-towers";
    s.portals = [];
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < 9 - (r % 2); c++) {
        if (r === 0 && boss.stage === 3 && c >= 3 && c <= 5) continue;
        if (r > 0 && boss.stage === 3 && c >= 2 && c <= 5) continue;
        if (r === rows - 1 && boss.stage === 2 && c % 3 === 1) continue;
        const v = palette[(Math.floor(c / 3) + boss.stage - 2 + worldIndex) % palette.length];
        s.board[key(r, c)] = {
          r,
          c,
          color: v,
          type:
            r === 0
              ? "normal"
              : boss.stage === 2
                ? c % 2
                  ? phaseTypes[worldIndex]
                  : "normal"
                : c % 2
                  ? "charge"
                  : "bomb",
        };
      }
    if (s.mode === "expedition") authoredBoard(s, palette, worldIndex, 0, boss.stage);
    const fixed = component(
      s,
      cells(s)
        .filter((b) => b.r === 0)
        .map((b) => key(b.r, b.c)),
      () => true
    );
    for (const k of Object.keys(s.board)) if (!fixed.has(k)) delete s.board[k];
    boss.initial = cells(s).length;
    s.sectionInitial = boss.initial;
    s.rowSeed = s.rng;
    s.rowArrivals = 0;
    boss.attack = guardianAttackLabel(boss);
    configureGoal(
      s,
      boss.stage === 2 ? "seals" : "clear",
      boss.stage === 2 ? (s.mode === "expedition" ? 6 : 3) : 0
    );
    setupMechanisms(s);
    const surface = shotSurface(s);
    s.current = drawSurfaceColor(s, surface);
    s.next = drawSurfaceColor(s, surface, s.current);
  }
  const boardPatterns = [
    {
      name: "Terraces",
      rows: [
        "001122334",
        "00112233",
        "223344001",
        "22334400",
        "440011223",
        "44001122",
        "..2233...",
      ],
    },
    {
      name: "Lantern arches",
      rows: [
        "001122334",
        "00112233",
        "22.44.001",
        "223..400",
        "440.11.23",
        "44.01122",
        "..00.11..",
      ],
    },
    {
      name: "Cascading ribbons",
      rows: [
        "001122334",
        "01122334",
        "223344001",
        "23344001",
        "440011223",
        "40011223",
        ".110022..",
      ],
    },
    {
      name: "Twin chambers",
      rows: [
        "0011.2233",
        "0011.223",
        "2233.4400",
        "2233.440",
        "4400.1122",
        "4400.112",
        "..22.33..",
      ],
    },
    {
      name: "Crystal steps",
      rows: [
        "001122334",
        "00112233",
        "223344001",
        "22334400",
        ".4001122.",
        "44.0112.",
        "..22.33..",
        "...11...",
      ],
    },
    {
      name: "Vault",
      rows: [
        "001122334",
        "00112233",
        "223344001",
        "22334400",
        "440011223",
        "44001122",
        "11.223.44",
        ".11..33.",
      ],
    },
    {
      name: "Hanging gardens",
      rows: [
        "001122334",
        "00112233",
        "223.44.01",
        "22334400",
        "4.00112.3",
        "44001122",
        "..22.33..",
        "..0..1..",
      ],
    },
    {
      name: "Grand staircase",
      rows: [
        "001122334",
        "00112233",
        "223344001",
        "22334400",
        "440011223",
        "44001122",
        "110022334",
        "11..2233",
      ],
    },
  ];
  function authoredBoard(s, palette, idx, variant, stage = 0) {
    const pattern =
        boardPatterns[(idx * 3 + (s.wave - 1) * 2 + variant + stage * 3) % boardPatterns.length],
      shift = (idx + s.wave + variant + stage) % palette.length;
    let rows = pattern.rows;
    if (stage === 2) rows = rows.slice(0, 6);
    if (stage === 3) rows = rows.slice(0, 5);
    s.boardTitle = pattern.name;
    s.board = {};
    if (variant === 0 && !stage) {
      s.layout = "classic";
      s.portals = [];
    }
    for (let r = 0; r < rows.length; r++)
      for (let c = 0; c < 9 - (r % 2); c++) {
        const ch = rows[r][c];
        if (ch === undefined || ch === ".") continue;
        const n = Number(ch),
          color = palette[(n + shift) % palette.length];
        let type = "normal";
        if (r > 0 && idx > 0 && (r * 11 + c * 7 + s.wave + variant) % 19 === 0)
          type = idx === 1 ? "ice" : idx === 2 ? "armor" : idx === 3 ? "charge" : "prism";
        if (stage === 2 && r > 1 && (r * 3 + c) % 11 === 0) type = idx === 1 ? "ice" : "chain";
        if (stage === 3 && r > 1 && (r * 3 + c) % 13 === 0) type = "charge";
        s.board[key(r, c)] = { r, c, color, type };
      }
    const anchored = component(
      s,
      cells(s)
        .filter((b) => b.r === 0)
        .map((b) => key(b.r, b.c)),
      () => true
    );
    for (const k of Object.keys(s.board)) if (!anchored.has(k)) delete s.board[k];
  }
  function sectionCount(s) {
    return s.mode === "expedition" && !coreExpedition(s) && !s.boss && s.wave < (s.campaign ? 3 : 5)
      ? 2
      : 1;
  }
  function canOpenRoute(s) {
    return (
      s.mode === "expedition" &&
      s.routes &&
      s.phase === "play" &&
      s.encounterShots === 0 &&
      (s.section || 1) === 1 &&
      !s.boss &&
      s.routeOffers.length > 0
    );
  }
  function openRoute(s) {
    if (!canOpenRoute(s)) return false;
    s.phase = "route";
    return true;
  }
  function continueBoard(s) {
    if (s.phase !== "board-next") return false;
    if ((s.section || 1) < sectionCount(s)) {
      const route = s.route;
      s.section = (s.section || 1) + 1;
      fill(s);
      s.route = route;
    } else advance(s);
    return true;
  }
  function chooseCheckpointRelic(s, id) {
    if (
      s.phase !== "draft" ||
      !s.checkpointRelics?.includes(id) ||
      s.relics.includes(id) ||
      !relicAllowed(s, id)
    )
      return false;
    if (s.progression) s.progression.earned = [];
    if (s.forgeDraft?.reserved && s.wave >= s.forgeDraft.reserved.until)
      s.forgeDraft.reserved = null;
    if (coreExpedition(s)) {
      s.upgradeHistory ??= [];
      s.upgradeHistory.push({ stage: s.wave, id, relic: true });
    }
    s.relics.push(id);
    s.checkpointRelics = [];
    s.offers = [];
    s.draftRemaining = 0;
    advance(s);
    return true;
  }
  function fill(s) {
    s.mechanisms = [];
    if (s.mode === "intro") {
      s.goal = { kind: "clear", target: 0, done: 0 };
      introFill(s);
      s.sectionInitial = cells(s).length;
      s.rowSeed = s.rng;
      s.rowArrivals = 0;
      s.motionChanges = [];
      return;
    }
    s.board = {};
    s.offset = 0;
    s.shots = 0;
    s.streak = 0;
    s.encounterShots = 0;
    s.last = null;
    s.phase = "play";
    s.offers = [];
    s.route = null;
    s.routeOffers = [];
    s.draftRemaining = 0;
    s.checkpointRelics = [];
    const world = worldOf(s),
      boss = s.campaign
        ? s.wave === 3
        : coreExpedition(s)
          ? s.wave === guardianWave(s)
          : s.wave % 5 === 0 || s.wave % 5 === 3,
      idx = worlds.indexOf(world),
      rows = Math.min(
        10,
        (s.mode === "popocalypse" ? 6 : 4) +
          Math.floor((s.wave - 1) / 3) +
          Math.floor(idx / 2) +
          (boss ? 1 : 0)
      ),
      palette = COLORS.slice(0, world.colors);
    changeLayout(s, idx);
    if (s.campaign) {
      const layouts = {
        ember: ["arch", "pendant", "fortress"],
        lumi: ["honeycomb", "arch", "fortress"],
        volt: ["pinwheel", "portal", "spiral"],
        pip: ["arch", "tunnels", "twin-towers"],
        moss: ["pendant", "honeycomb", "arch"],
        nyx: ["spiral", "portal", "twin-towers"],
        tansy: ["honeycomb", "pinwheel", "portal"],
        rook: ["fortress", "tunnels", "twin-towers"],
      };
      s.layout = layouts[s.campaign][s.wave - 1] || s.layout;
      s.portals =
        s.layout === "portal"
          ? [
              { x: 65, y: 410, to: 1 },
              { x: 295, y: 340, to: 0 },
            ]
          : [];
    }
    const drawnGuardian = boss
        ? roster(s, idx)[coreExpedition(s) ? Math.floor(rand(s) * 2) : s.wave % 5 === 3 ? 0 : 1]
        : null,
      plannedGuardian = boss && s.plannedGuardian ? guardianById(s.plannedGuardian) : null;
    s.boss = boss
      ? {
          ...(plannedGuardian || drawnGuardian),
          countdown: bossPeriod(s) + perk(s, "ward") + totalMod(s, "bossStart"),
          attacks: 0,
          initial: 0,
          phase: 1,
          stage: 1,
          stages: 3,
        }
      : null;
    if (s.boss) s.boss.attack = guardianAttackLabel(s.boss);
    if (s.boss && !s.moveRules && s.modifier === "rush")
      s.boss.countdown = Math.max(2, s.boss.countdown - 2);
    if (s.boss && s.moveRules) guardianMoveBoard(s);
    else if (coreExpedition(s)) {
      if (s.boss) expeditionGuardianBoard(s, palette, idx);
      else if (flowExpedition(s)) flowBoard(s, activePalette(s), idx);
      else expeditionBoard(s, palette, idx);
    } else if (s.mode === "expedition") authoredBoard(s, palette, idx, (s.section || 1) - 1);
    else
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < 9 - (r % 2); c++) {
          if (layoutGap(s.layout, r, c, rows, idx)) continue;
          if (
            r === rows - 1 &&
            (rand(s) < 0.18 ||
              (s.layout === "arch" && c >= 3 && c <= 5) ||
              (s.layout === "fortress" && c % 3 === 1))
          )
            continue;
          const adj = neighbors(r, c)
            .map(([a, b]) => s.board[key(a, b)])
            .filter(Boolean);
          const v =
            adj.length && rand(s) < 0.57
              ? adj[Math.floor(rand(s) * adj.length)].color
              : palette[Math.floor(rand(s) * palette.length)];
          let type = "normal";
          const roll = rand(s);
          if (s.wave > 1 || idx > 0) {
            if (roll < 0.04) type = "bomb";
            else if (roll < 0.075) type = "coin";
            else if (roll < 0.105) type = "charge";
            else if (roll < 0.135) type = "prism";
            else if (roll < 0.16) type = "magnet";
            else if (s.wave >= 3 && roll < 0.18) type = "chain";
            else if (s.wave >= 4 && roll < 0.2) type = "stone";
            else if (s.wave >= 3 && roll < 0.23) type = "shift";
            else if (roll < (boss ? 0.32 : 0.26)) type = world.kind === "ice" ? "ice" : "armor";
          }
          if (r > 0 && s.layout === "fortress" && c % 3 === 0 && r % 2 === 0) type = "armor";
          if (s.event === "fireworks" && roll < 0.46) type = roll < 0.24 ? "bomb" : "charge";
          if (s.event === "gold" || s.modifier === "gold") {
            if (roll < 0.32) type = "coin";
          }
          if (s.modifier === "frost" && roll < 0.28) type = "ice";
          s.board[key(r, c)] = { r, c, color: v, type };
        }
    {
      const anchored = component(
        s,
        cells(s)
          .filter((b) => b.r === 0)
          .map((b) => key(b.r, b.c)),
        () => true
      );
      for (const k of Object.keys(s.board)) if (!anchored.has(k)) delete s.board[k];
    }
    if (boss && !coreExpedition(s) && !s.moveRules) {
      const b = cells(s).at(-1);
      if (b) b.type = world.kind === "ice" ? "ice" : "armor";
    }
    if (s.boss) s.boss.initial = cells(s).length;
    const story = heroCampaigns.find((v) => v.id === s.campaign);
    if (story && !s.boss) {
      const pool = cells(s).filter((b) => b.r > 0 && !b.goal);
      for (const b of pool.slice(0, 4))
        b.type = {
          ember: "bomb",
          lumi: "ice",
          volt: "charge",
          pip: "normal",
          moss: "normal",
          nyx: "magnet",
          tansy: "prism",
          rook: "chain",
        }[story.id];
    }
    if (coreExpedition(s)) {
      if (!s.boss) s.goal = { kind: "clear", target: 0, done: 0 };
      s.feedRemaining = s.boss
        ? 0
        : flowExpedition(s)
          ? s.flowReserve.length
          : arcadePlan(s).supply;
      s.feedAt = feedInterval(s);
      s.stageStart = { score: s.score, shots: s.totalShots, clears: s.clears };
      s.stageBest = 0;
      s.stageResults ??= [];
      s.upgradeHistory ??= [];
    } else if (!s.boss?.move)
      configureGoal(
        s,
        s.mode === "expedition" && (s.section || 1) < sectionCount(s)
          ? "clear"
          : s.boss && s.mode !== "intro"
            ? "seals"
            : story
              ? story.chapters[s.wave - 1]?.goal || "clear"
              : s.wave === 1
                ? "clear"
                : s.wave % 5 === 2
                  ? "rescue"
                  : s.wave % 5 === 4
                    ? "treasure"
                    : "clear",
        s.boss
          ? Math.min(8, Math.max(4, Math.floor(cells(s).length / 7)))
          : s.mode === "expedition"
            ? 6
            : story
              ? 2
              : s.wave % 5 === 2
                ? 3
                : 4
      );
    s.motionChanges = [];
    s.dryShots = 0;
    s.sectionInitial = cells(s).length;
    s.rowSeed = s.rng;
    s.rowArrivals = 0;
    apocalypseSetup(s);
    setupMechanisms(s);
    const openingColors = specialtyOpening(s) || practiceBank(s) ? new Set() : null;
    const surface = shotSurface(s, openingColors);
    if (flowExpedition(s)) {
      s.current = drawFlowColor(
        s,
        surface,
        openingColors?.size ? [...openingColors] : activePalette(s),
        null,
        true
      );
      s.next = drawFlowColor(s, surface, activePalette(s), s.current, true);
    } else {
      s.current = drawSurfaceColor(s, surface);
      if (legendExpedition(s) && !s.boss && s.supportColor && surface.counts[s.supportColor])
        s.current = s.supportColor;
      s.next = drawSurfaceColor(s, surface, s.current);
      shieldColors(s, surface);
    }
    if (s.opening && s.wave === 2 && s.firstPower === "wild") {
      // Contrast the first charged bubble with the most accessible groups.
      // Pick from existing board colors before the launcher becomes visible.
      const palette = activePalette(s).filter(
        (c) => c !== s.next && cells(s).some((b) => b.color === c)
      );
      if (palette.length)
        s.current = palette.sort(
          (a, b) => (surface.matches[a] || 0) - (surface.matches[b] || 0)
        )[0];
    }
    if (pickingHero(s)) {
      s.current = "rose";
      s.next = "gold";
    }
    if (s.styleRules === 1 && s.wave === 1 && s.hero === "lumi" && s.progression?.path === 1) {
      // Put the ice on an actual opening match. Leave ranked armor intact.
      let target = null,
        size = 0;
      for (let i = -16; i <= 16; i++) {
        const path = trace(s, OX + Math.tan(i * 0.07375) * 70, OY - 70),
          read = inspectShot(s, path);
        if (read.match <= size) continue;
        const edge = read.cluster
          .map((b) => s.board[key(b.r, b.c)])
          .find((b) => b.type === "normal");
        if (edge) {
          target = edge;
          size = read.match;
        }
      }
      if (target) target.type = "ice";
    }
    if (s.boss?.move) Moves.prepareMove(s, moveTools(s));
    if (s.duelRules === 4 && s.boss?.chunked) prepareDuelWarning(s);
    if (s.shotRules && s.boss) {
      delete s.ring;
      if (s.guardianDelay === 2 || s.detourDelay) {
        s.boss.countdown += (s.guardianDelay || 0) + (s.detourDelay || 0);
        delete s.detourDelay;
        delete s.guardianDelay;
        prepareDuelWarning(s);
      }
    }
    if (s.shotRules && s.wave >= 2 && !s.boss) {
      // Sample actual landing slots in alternating directions.
      const exposed = [],
        groups = [];
      for (let i = 0; i <= 32; i++) {
        const angle = (i - 16) * 0.07 * (s.wave % 2 ? 1 : -1);
        const path = trace(s, OX + Math.tan(angle) * 100, OY - 100);
        if (!path.slot) continue;
        for (const [r, c] of neighbors(...path.slot)) {
          const b = s.board[key(r, c)];
          if (!b || b.type !== "normal") continue;
          exposed.push(b);
          if (neighbors(r, c).some((p) => s.board[key(...p)]?.color === b.color)) groups.push(b);
        }
      }
      // Paid rings sit just behind a removable group. Skip colors that
      // already connect to the edge, so a single opening match isn't enough.
      const covered = [];
      if (s.stakeNext) {
        const edge = new Set(exposed.map((b) => key(b.r, b.c)));
        for (const front of new Set(groups)) {
          for (const pos of neighbors(front.r, front.c)) {
            const j = key(...pos),
              b = s.board[j];
            if (!b || b.type !== "normal" || b.goal || b.r >= front.r || edge.has(j)) continue;
            const pocket = component(s, [j], (v) => matching(v, b.color));
            if (pocket.size >= 2 && ![...pocket].some((k) => edge.has(k))) covered.push(b);
          }
        }
      }
      Shots.placeRing(s, [
        ...covered,
        ...groups.filter((b) => b.color !== s.current && b.color !== s.next),
        ...groups,
        ...exposed,
      ]);
      if (s.world === 1 && s.ring) {
        // Frostpeak: protect two supports on opposite sides of the board.
        for (const side of [-1, 1]) {
          const support = cells(s).find(
            (b) => !b.ring && !b.goal && b.type === "normal" && (b.c - 4) * side > 0 && b.r === 1
          );
          if (support) support.type = "ice";
        }
      }
    }
    World.terrain(s);
  }
  function resolveRuleSet(mode, opts = {}) {
    if (opts?.rulesVersion >= 2) {
      return {
        routes: true,
        styleRules: 1,
        openingRules: 1,
        flowRules: FLOW_VERSION,
        finaleRules: 1,
        formationRules: 2,
        duelRules: 4,
        guardianPressureRules: 1,
        guardianAmmoRules: 1,
        heroDraftRules: 1,
        guardianFormationRules: 1,
        guardianPlanRules: 1,
        ...opts,
      };
    }
    return opts;
  }
  function start(seed, mode = "expedition", hero = "ember", mastery = 0, world = 0, opts = {}) {
    if (!["expedition", "popocalypse", "daily", "daily-modifier", "intro"].includes(mode))
      throw Error("Unknown mode");
    opts = resolveRuleSet(mode, opts);
    const h = heroes.find((x) => x.id === hero) || heroes[0],
      w = Math.max(0, Math.min(4, Math.floor(world) || 0));
    const s = {
      version: 3,
      rulesVersion: opts?.rulesVersion >= 2 ? opts.rulesVersion : 1,
      rng: Number(seed) >>> 0,
      mode,
      hero: h.id,
      world: w,
      wave: 1,
      score: 0,
      shots: 0,
      totalShots: 0,
      clears: 0,
      streak: 0,
      bestCombo: 0,
      bossWins: 0,
      build: { [h.ability]: 1 },
      phase: "play",
      offers: [],
      mastery: Math.max(0, Math.min(5, Math.floor(mastery) || 0)),
      last: null,
    };
    const standard = standardMode(mode);
    s.perks = {};
    for (const p of perks)
      s.perks[p.id] = standard
        ? 0
        : Math.max(0, Math.min(p.max, Math.floor(opts.perks?.[p.id]) || 0));
    s.launcher =
      !standard && launchers.some((a) => a.id === opts.launcher) ? opts.launcher : "sprig";
    s.routes = !standard && mode === "expedition" && opts.routes === true && !opts.campaign;
    s.relics = [];
    s.gold = standard ? 0 : perkEffects("fortune", perk(s, "fortune")).gold;
    s.rerolls = perkEffects("reroll", perk(s, "reroll")).free;
    s.shop = [];
    s.relicOffers = [];
    s.totalMatches = 0;
    s.routeOffers = [];
    s.route = null;
    s.build[h.ability] =
      standard && mode === "intro" ? 0 : perkEffects("arsenal", perk(s, "arsenal")).power;
    if (!standard && (s.mastery || perk(s, "focus")))
      s.build.focus = perkEffects("focus", Math.max(s.mastery, perk(s, "focus"))).strength;
    if (mode === "intro") s.build = {};
    initAdvanced(s, opts);
    if (!standard) {
      for (const id of perkEffects("fieldkit", perk(s, "fieldkit")).ammo) addAmmo(s, id);
      if (s.signatureUnlocked)
        s.energy = Math.min(signatureCost(s), perkEffects("spark", perk(s, "spark")).charge);
    }
    s.companion =
      !standard && companions.some((c) => c.id === opts.companion) ? opts.companion : null;
    s.rescued = 0;
    s.powerSlots = [];
    s.powerCharge = {};
    s.powerCasts = 0;
    s.routeHistory = [];
    s.mechanisms = [];
    s.cataclysm =
      mode === "popocalypse"
        ? {
            energy: 0,
            eruptions: 0,
            mutations: [],
            offers: [],
            calamity: null,
            largestVolley: 0,
            chainRecord: 0,
            eruptionReady: false,
          }
        : null;
    s.shooterRules = 5;
    refreshPowers(s);
    s.campaign = mode === "expedition" && opts.campaign === true ? h.id : null;
    if (opts.moveRules === 1) s.moveRules = 1;
    if (
      mode === "expedition" &&
      !s.campaign &&
      ![2, 3].includes(opts.expeditionRules) &&
      Array.isArray(opts.blueprintRelics)
    ) {
      const crafted = relics
        .filter((a) => a.guardian && opts.blueprintRelics.includes(a.id))
        .map((a) => a.id);
      if (crafted.length) s.blueprintRelics = crafted;
    }
    if (mode === "expedition" && !s.campaign && Array.isArray(opts.forgeUnlocks)) {
      if (opts.forgeUnlocks.includes("secondwind")) s.secondWind = "ready";
      if (![2, 3].includes(opts.expeditionRules)) {
        const banish = opts.forgeUnlocks.includes("banishment"),
          keep = opts.forgeUnlocks.includes("blueprintkeeper");
        if (banish || keep)
          s.forgeDraft = {
            banishLeft: Number(banish),
            keepLeft: Number(keep),
            banished: [],
            reserved: null,
          };
        if (opts.forgeUnlocks.includes("relicaltar")) s.relicAltar = "ready";
        if (opts.forgeUnlocks.includes("reservechamber")) s.reserveChamber = "ready";
        if (opts.forgeUnlocks.includes("alchemistbench")) s.alchemistBench = "ready";
        if (opts.forgeUnlocks.includes("relicreforging"))
          s.relicReforging = { offer: null, used: false };
        if (opts.forgeUnlocks.includes("spellwright")) s.spellwright = "ready";
        if (opts.forgeUnlocks.includes("shopexpansion")) s.shopExpansion = true;
        if (opts.forgeUnlocks.includes("synergylens")) s.synergyLens = true;
        if (
          opts.forgeUnlocks.includes("expeditioncontracts") &&
          opts.duelRules === 4 &&
          contractChoices.some((c) => c.id === opts.contractId)
        )
          s.contractId = opts.contractId;
      }
    }
    s.section = 1;
    s.checkpointRelics = [];
    if (mode === "expedition" && !s.campaign) {
      s.expeditionRules = [2, 3].includes(opts.expeditionRules) ? opts.expeditionRules : 4;
      if (legendExpedition(s)) {
        s.formationSeed = Number(seed) >>> 0;
        if (opts.feedRules !== 0) {
          s.feedRules = 1;
          if (opts.flowRules === FLOW_VERSION) {
            s.flowRules = FLOW_VERSION;
            if (opts.finaleRules === 1) {
              s.finaleRules = 1;
              s.momentum = perkEffects("arsenal", perk(s, "arsenal")).momentum;
            }
            if (opts.formationRules === 2) s.formationRules = 2;
          }
        }
      }
    }
    if (mode === "intro" && opts.introRules !== 1) s.introRules = opts.introRules === 3 ? 3 : 2;
    if ((opts.duelRules === true || [2, 3, 4].includes(opts.duelRules)) && !standard) {
      s.heroFeatRules = 1;
      s.heroFeats = 0;
      if (legendExpedition(s)) {
        s.duelRules = opts.duelRules === true ? 1 : opts.duelRules;
        s.duelCounters = 0;
      }
    }
    if (
      s.duelRules === 4 &&
      mode === "expedition" &&
      !s.campaign &&
      opts.guardianPressureRules === 1
    )
      s.guardianPressureRules = 1;
    if (s.duelRules === 4 && mode === "expedition" && !s.campaign && opts.guardianAmmoRules === 1)
      s.guardianAmmoRules = 1;
    if (
      s.expeditionRules === 4 &&
      mode === "expedition" &&
      !s.campaign &&
      opts.heroDraftRules === 1
    )
      s.heroDraftRules = 1;
    if (
      s.duelRules === 4 &&
      mode === "expedition" &&
      !s.campaign &&
      opts.guardianFormationRules === 1
    )
      s.guardianFormationRules = 1;
    if (s.duelRules === 4 && mode === "expedition" && !s.campaign && opts.guardianPlanRules === 1)
      s.plannedGuardian =
        guardians[w][Math.imul((Number(seed) >>> 0) ^ 0x9e3779b9, 0x85ebca6b) >>> 31].id;
    if (s.plannedGuardian && s.guardianFormationRules === 1 && opts.expeditionTactics !== 0)
      s.expeditionTactics = 1;
    if (s.expeditionTactics && opts.shotRules === 1 && !opts.opening) s.shotRules = 1;
    if (s.shotRules && opts.adventureRules === 1) {
      s.adventureRules = 1;
      s.adventureSeed = Number(seed) >>> 0;
      if (opts.paceRules === 1) s.paceRules = 1;
    }
    if (s.plannedGuardian === "kraken" && !s.moveRules) s.plannedGuardian = slimeKing.id;
    initProgress(s, opts.progression);
    if (s.expeditionTactics === 1 && flowExpedition(s) && opts.streamRules !== 0) s.streamRules = 1;
    if (s.streamRules === 1 && opts.openingRules === 1) s.openingRules = 1;
    if (opts.styleRules === 1 && (s.openingRules === 1 || s.introRules === 3)) {
      s.styleRules = 1;
      if (s.openingRules === 1 && s.progression?.mastery) {
        s.encounterRules = 1;
        s.fightRules = 1;
      }
      const p = s.progression;
      if (
        s.fightRules &&
        !p.rank &&
        !p.tier &&
        s.world === 0 &&
        s.hero === "ember" &&
        !opts.firstPower &&
        Object.hasOwn(openings, opts.opening)
      ) {
        s.opening = opts.opening;
        s.plannedGuardian = "thorn";
        if (pickingHero(s)) delete s.build.fire;
      }
      if (s.fightRules && !p.rank && opts.journey === 2) s.secondTrip = true;
      if (p?.mastery && p.path != null) {
        if (s.hero === "moss" && p.path === 1) p.mastery.canopy = true;
        if (s.hero === "nyx" && p.path === 0) p.mastery.undertow = true;
      }
      if (
        s.openingRules === 1 &&
        !s.progression?.rank &&
        ["bank", "wild", "fire"].includes(opts.firstPower)
      ) {
        s.build[opts.firstPower] = Math.min(5, (s.build[opts.firstPower] || 0) + 1);
        s.firstPower = opts.firstPower;
        // Keep the tutorial power and its upgrades, but retire the guided route
        // and small shop after the second win.
        if (s.adventureRules && opts.journey >= 3) s.fullRoutes = true;
        if (s.fightRules && s.world === 0 && !s.fullRoutes) s.plannedGuardian = roster(s, 0)[1].id;
      }
    }
    if (s.encounterRules) {
      if (s.rulesVersion >= 2 && perk(s, "ward") >= 3)
        s.coreDelay = perkEffects("ward", perk(s, "ward")).core;
      s.training = I.snapshot(opts.training || {}, s.hero, s.launcher, s.companion);
      if (s.launcher === "sprig" && s.training.launcher) addAmmo(s, "rainbow");
      if (s.training.masterworkLaunchers?.includes("sprig")) addAmmo(s, "rainbow");
      if (s.rulesVersion >= 2 && !s.opening && !s.campaign && s.world >= 1)
        s.stageCount = adventureBoards(s.world);
      const rawMods = opts.modifiers || opts.progression?.modifiers || [];
      if (Array.isArray(rawMods) && rawMods.length) {
        s.modifiers = [
          ...new Set(rawMods.filter((id) => difficultyModifiers.some((m) => m.id === id))),
        ];
      }
      if (
        Array.isArray(opts.sealedPowers) &&
        Array.isArray(opts.forgeUnlocks) &&
        opts.forgeUnlocks.includes("draftseals")
      ) {
        s.sealedPowers = [
          ...new Set(
            opts.sealedPowers.filter((id) =>
              abilities.some((a) => a.id === id && !a.requires && !a.legendary)
            )
          ),
        ].slice(0, 5);
      }
      s.fate = {
        nextArmor: 0,
        nextFastFeed: 0,
        activeFastFeed: 0,
        bossEnraged: false,
        bossOvercharged: false,
        bonusMult: 0,
        taken: [],
      };
      s.thinnedColors = [];
    }
    if (s.spellwright === "ready") refreshPowers(s);
    fill(s);
    recordRoute(s, s.boss ? "guardian" : "trail");
    return s;
  }
  function migrate(s) {
    if (
      s?.opening != null &&
      (!Object.hasOwn(openings, s.opening) ||
        s.mode !== "expedition" ||
        s.world !== 0 ||
        s.campaign ||
        !s.fightRules)
    )
      return null;
    if (!s || ![1, 2, 3].includes(s.version) || !s.board || !s.build) return null;
    if (s.version === 1) {
      s.world = 0;
      s.boss = null;
      s.bossWins = 0;
      s.encounterShots = 0;
      for (const b of cells(s)) b.type = "normal";
    }
    if (s.version < 3) {
      s.version = 3;
      s.perks = {};
      s.launcher = "sprig";
      s.routes = false;
      s.relics = [];
      s.gold = 0;
      s.rerolls = 0;
      s.shop = [];
      s.relicOffers = [];
      s.totalMatches = 0;
      s.routeOffers = [];
      s.route = null;
      if (s.boss) {
        s.boss.initial = cells(s).length;
        s.boss.phase = 1;
      }
    }
    if (!s.ammo) initAdvanced(s);
    s.section ??= 1;
    s.checkpointRelics ??= [];
    if (s.shooterRules !== 5) {
      s.shots = 0;
      s.shooterRules = 5;
    }
    s.rowSeed ??= s.rng;
    s.rowArrivals ??= 0;
    if (flowExpedition(s)) {
      if (
        !Array.isArray(s.flowReserve) ||
        !Number.isInteger(s.flowCursor) ||
        s.flowCursor < 0 ||
        s.flowCursor > s.flowReserve.length ||
        s.feedRemaining !== s.flowReserve.length - s.flowCursor ||
        !Number.isFinite(s.flowBudget) ||
        !Number.isFinite(s.flowAmmoSeed) ||
        !s.flowReserve.every((p) => Array.isArray(p) && p.length === 17)
      )
        return null;
      s.flowRelief ??= 0;
    }
    return s;
  }
  function direction(x, y) {
    const dx = x - OX,
      dy = Math.min(-70, y - OY),
      len = Math.hypot(dx, dy);
    return { dx: dx / len, dy: dy / len };
  }
  // Continuous ray contacts; discrete points are only for drawing. All modes share these rules.
  function layoutGap(layout, r, c, rows, idx) {
    if (r < 2) return false;
    const depth = rows - 1 - r,
      mid = (8 - (r % 2)) / 2;
    if (layout === "honeycomb") return (r + c) % 4 === 2 && depth < 3;
    if (layout === "spiral") return depth < 3 && (c + r * 2 + idx) % 7 < 2;
    if (layout === "pendant") return depth <= 1 && (c < 2 || c > 6);
    if (layout === "tunnels") return depth <= 2 && (c === 2 || c === 5);
    if (layout === "twin-towers") return depth < 3 && Math.abs(c - mid) < 1.6;
    if (layout === "arch") return depth <= 1 && Math.abs(c - mid) < (depth === 0 ? 2.1 : 1.2);
    if (layout === "fortress") return depth <= 1 && (c + (r % 2)) % 4 === 2;
    if (layout === "pinwheel")
      return depth <= 1 && ((c + r + idx) % 7 === 0 || (depth === 0 && (c + r + idx) % 7 === 1));
    if (layout === "portal") return depth <= 1 && (c === 1 + (idx % 2) || c === 6 - (idx % 2));
    return false;
  }
  const distance2 = (x, y, xx, yy) => (x - xx) ** 2 + (y - yy) ** 2;
  function rayCircle(px, py, dx, dy, x, y, r) {
    const ax = x - px,
      ay = y - py,
      along = ax * dx + ay * dy,
      disc = r * r - (ax * ax + ay * ay - along * along);
    if (disc < -1e-7 || along < 0) return Infinity;
    const hit = along - Math.sqrt(Math.max(0, disc));
    return hit >= -1e-6 ? Math.max(0, hit) : Infinity;
  }
  function tracePrecise(s, x, y, geometryOnly = false) {
    if (!geometryOnly && s.armed === "homing") {
      const candidates = cells(s).filter(
        (b) =>
          b.color === s.current &&
          neighbors(b.r, b.c).some(([r, c]) => r > b.r && !s.board[key(r, c)])
      );
      if (candidates.length) {
        const b = candidates.sort(
            (a, b) =>
              b.r - a.r || Math.abs(center(a.r, a.c).x - x) - Math.abs(center(b.r, b.c).x - x)
          )[0],
          t = center(b.r, b.c, s.offset);
        x = t.x;
        y = t.y;
      }
    }
    const v = direction(x, y);
    let px = OX,
      py = OY,
      dx = v.dx,
      dy = v.dy,
      banks = 0,
      warped = false,
      contact = null,
      ceiling = false;
    const points = [{ x: px, y: py }],
      bankPoints = [],
      mechanismHits = [],
      used = new Set(),
      all = cells(s).map((b) => ({ ...b, ...center(b.r, b.c, s.offset) }));
    const openMechanisms = (s.mechanisms || []).filter((m) => mechanismOpen(s, m));
    const portals = (s.portals || []).filter(
      (t) =>
        s.portals[t.to] &&
        !all.some((b) => distance2(b.x, b.y, t.x, t.y) < (R + 14) ** 2) &&
        !all.some(
          (b) => distance2(b.x, b.y, s.portals[t.to].x, s.portals[t.to].y - 16) < (R * 2) ** 2
        )
    );
    for (let segment = 0; segment < 24; segment++) {
      const wall = dx > 1e-9 ? (W - R - px) / dx : dx < -1e-9 ? (R - px) / dx : Infinity,
        roof = Math.max(0, (32 + s.offset - py) / dy);
      let len = roof,
        event = "ceiling",
        hit = null;
      if (wall >= 0 && wall < len) {
        len = wall;
        event = "wall";
      }
      for (const b of all) {
        const d = rayCircle(px, py, dx, dy, b.x, b.y, R * 2);
        if (
          d <= len + 1e-7 &&
          (event !== "bubble" || d < len - 1e-7 || b.r < hit.r || (b.r === hit.r && b.c < hit.c))
        ) {
          len = d;
          event = "bubble";
          hit = b;
        }
      }
      if (!warped)
        for (const portal of portals) {
          const d = rayCircle(px, py, dx, dy, portal.x, portal.y, 13);
          if (d < len - 1e-6) {
            len = d;
            event = "portal";
            hit = portal;
          }
        }
      for (const m of openMechanisms) {
        if (used.has(m.id)) continue;
        const d = rayCircle(px, py, dx, dy, m.x, m.y, m.r + R - 5);
        if (d < len - 1e-6) {
          len = d;
          event = "mechanism";
          hit = m;
        }
      }
      if (!Number.isFinite(len)) break;
      if (!geometryOnly)
        for (let d = 2.5; d < len - 1e-6; d += 2.5) points.push({ x: px + dx * d, y: py + dy * d });
      px = Math.max(R, Math.min(W - R, px + dx * len));
      py += dy * len;
      if (!geometryOnly) points.push({ x: px, y: py });
      if (event === "bubble") {
        contact = hit;
        break;
      }
      if (event === "ceiling") {
        ceiling = true;
        break;
      }
      if (event === "wall") {
        banks++;
        bankPoints.push({ x: px, y: py, index: points.length - 1 });
        dx = -dx;
        continue;
      }
      if (event === "mechanism") {
        used.add(hit.id);
        mechanismHits.push({ id: hit.id, x: px, y: py, index: points.length - 1 });
        if (hit.id === "wind") {
          const a = Math.atan2(dx, -dy) + hit.side * 0.24,
            angle = Math.max(-1.19, Math.min(1.19, a));
          dx = Math.sin(angle);
          dy = -Math.cos(angle);
        }
        px += dx * 0.001;
        py += dy * 0.001;
        continue;
      }
      if (event === "portal") {
        const to = s.portals[hit.to];
        px = to.x;
        py = to.y - 16;
        warped = true;
        if (!geometryOnly) points.push({ x: px, y: py });
        continue;
      }
    }
    const candidates = new Map(),
      add = (r, c) => {
        if (valid(r, c) && !s.board[key(r, c)]) candidates.set(key(r, c), [r, c]);
      };
    if (contact) {
      const touching = all.filter((b) => distance2(b.x, b.y, px, py) <= (2 * R + 0.02) ** 2);
      for (const b of touching.length ? touching : [contact])
        for (const [r, c] of neighbors(b.r, b.c)) add(r, c);
    } else if (ceiling) for (let c = 0; c < 9; c++) add(0, c);
    const open = [...candidates.values()]
      .map((slot) => {
        const p = center(...slot, s.offset);
        return { slot, d: distance2(p.x, p.y, px, py) };
      })
      .filter((v) => v.d <= (R * 2.2) ** 2)
      .sort((a, b) => a.d - b.d || a.slot[0] - b.slot[0] || a.slot[1] - b.slot[1]);
    if (geometryOnly) return { slot: open[0]?.slot || null };
    const afterBank =
      s.styleRules === 1 && rank(s, "trickster") > 0 && s.last?.banks > 0 && s.last?.matched > 0;
    const wild =
      !s.puzzle &&
      (!!afterBank ||
        hasMutation(s, "prismengine") ||
        (rank(s, "legend_prism") > 0 && (s.totalShots + 1) % 3 === 0) ||
        (s.mode === "intro" && s.introRules === 3
          ? introPrismReady(s)
          : s.firstPower === "wild"
            ? s.encounterShots % 3 === 0 ||
              s.encounterShots < rank(s, "wild") ||
              (rank(s, "wild") >= 4 && s.encounterShots % 2 === 0)
            : rank(s, "wild") > 0 && (s.totalShots + 1) % wildInterval(rank(s, "wild")) === 0) ||
        modifiers(s).some((e) => e.op === "adapt" && (s.totalShots + 1) % Math.max(2, e.n) === 0));
    const mechanismAmmo = used.has("forge") && !s.armed ? "bomb" : null;
    return {
      points,
      banks,
      bankPoints,
      mechanismHits,
      mechanismAmmo,
      slot: open[0]?.slot || null,
      color:
        (wild || s.armed === "rainbow" || used.has("mirror")) && contact
          ? contact.color
          : s.current,
      wild,
      warped,
      ammo: s.armed || mechanismAmmo || null,
      contact: contact ? { r: contact.r, c: contact.c } : null,
    };
  }
  function trace(s, x, y) {
    return tracePrecise(s, x, y);
  }
  function volleyPaths(s, x, y) {
    const primary = trace(s, x, y);
    if (s.puzzle || !primary.slot) return [primary];
    const plans = [primary],
      seen = new Set([key(...primary.slot)]);
    const serial = s.totalShots + 1,
      spread = s.armed === "split" || (s.signatureActive && s.hero === "tansy"),
      primaryMatch = inspectShot(s, primary).match > 0,
      bank =
        primary.banks &&
        (heroInnate(s) === "rook" || (archetypeRank(s, "ricochet") >= 3 && primaryMatch)),
      engine =
        serial % 3 === 0 &&
        ((archetypeRank(s, "ricochet") >= 4 && primaryMatch) || heroInnate(s) === "tansy"),
      helper = (s.streak + 1) % 3 === 0 && archetypeRank(s, "gravity") >= 3 && primaryMatch;
    const pet = serial % 3 === 0 && s.companion === "clockling";
    const calamity = currentCalamity(s)?.id,
      mega =
        apocalypse(s) &&
        (((calamity === "meteor" || hasMutation(s, "meteorheart")) && serial % 3 === 0) ||
          (calamity === "mirror" && primary.banks)),
      swarm = apocalypse(s) && (calamity === "swarm" || hasMutation(s, "swarmking"));
    const count = mega ? 4 : swarm ? 2 : spread ? 2 : bank || engine || helper || pet ? 1 : 0;
    const dir = direction(x, y),
      angle = Math.atan2(dir.dx, -dir.dy);
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const offsets = [0.16, 0.28, 0.42, 0.58, 0.72, 0.86].map((d) => d + Math.floor(i / 2) * 0.1);
      // At the left limit all six offsets can clamp to the primary trajectory.
      // Keep every existing valid echo. Only try the other side if all six miss.
      if (s.expeditionTactics === 1 && count === 1 && (bank || engine))
        offsets.push(...offsets.map((d) => -d));
      for (const delta of offsets) {
        const a = Math.max(-1.18, Math.min(1.18, angle + side * delta));
        const clone = {
          ...s,
          armed: helper ? "homing" : s.armed === "rainbow" ? "rainbow" : null,
          current: heroInnate(s) === "tansy" || engine ? s.next : s.current,
        };
        const t = trace(clone, OX + Math.tan(a) * 90, OY - 90);
        if (t.slot && !seen.has(key(...t.slot))) {
          seen.add(key(...t.slot));
          plans.push({
            ...t,
            echo: true,
            delay: mega
              ? i * 35
              : swarm
                ? 65 + i * 45
                : spread
                  ? 0
                  : helper
                    ? 90
                    : engine || pet
                      ? 55
                      : 35,
            source: mega
              ? "meteor"
              : swarm
                ? "swarm"
                : helper
                  ? "familiar"
                  : bank
                    ? "ricochet"
                    : engine
                      ? "turret"
                      : pet
                        ? "companion"
                        : "split",
          });
          break;
        }
      }
    }
    return plans;
  }
  // Each matched cell records the actual projectiles that made its match. A bank, color or piercing privilege cannot leak from an unrelated echo. Legacy rules retain primary-shot behavior.
  function matchSources(s, plans) {
    const sources = new Map();
    for (const t of plans) {
      const group = component(s, [key(...t.slot)], (b) => matching(b, t.color));
      if (group.size >= threshold(s, t))
        for (const id of group) {
          if (!sources.has(id)) sources.set(id, []);
          sources.get(id).push(t);
        }
    }
    return sources;
  }
  function volleyProtection(s, b, mods, primary, paths) {
    return objectiveState(s) && paths?.length
      ? paths.every((t) => protection(s, b, mods, t))
      : protection(s, b, mods, primary);
  }
  function inspectVolley(s, plans) {
    const valid = plans.filter((t) => t.slot);
    if (!valid.length) return inspectShot(s, plans[0]);
    if (valid.length === 1) return inspectShot(s, valid[0]);
    const predicted = predictedMechanisms(s, valid),
      shadow = { ...predicted, board: { ...predicted.board } };
    for (const t of valid) {
      const [r, c] = t.slot;
      shadow.board[key(r, c)] = { r, c, color: t.color, type: "normal" };
    }
    const sources = matchSources(shadow, valid),
      set = new Set(sources.keys());
    const cluster = [...set].filter((k) => predicted.board[k]).map((k) => predicted.board[k]);
    return {
      kind: plans.some((t) => t.ammo) ? "special" : set.size ? "match" : "setup",
      match: set.size,
      cluster: cluster.map((b) => ({ r: b.r, c: b.c })),
      protected: cluster.filter((b) =>
        volleyProtection(predicted, b, modifiers(s), valid[0], sources.get(key(b.r, b.c)))
      ).length,
      banks: valid.reduce((n, t) => n + t.banks, 0),
      projectiles: valid.length,
    };
  }
  function inspectShot(s, path) {
    if (!path?.slot)
      return { kind: "blocked", cluster: [], protected: 0, match: 0, banks: path?.banks || 0 };
    if (s.puzzle) {
      const hit = World.vaultTarget(s, path, neighbors);
      const cluster = hit
        ? cells(s)
            .filter((b) => b.vault === hit.vault && b.feature === hit.feature)
            .map(({ r, c }) => ({ r, c }))
        : [];
      return {
        kind: hit ? "match" : "blocked",
        cluster,
        protected: 0,
        match: hit ? cluster.length + 1 : 0,
        banks: path.banks || 0,
      };
    }
    s = predictedMechanisms(s, [path]);
    const [r, c] = path.slot,
      seen = new Set(),
      queue = neighbors(r, c).filter(([a, b]) => matching(s.board[key(a, b)], path.color));
    while (queue.length) {
      const [a, b] = queue.pop(),
        k = key(a, b),
        v = s.board[k];
      if (seen.has(k) || !matching(v, path.color)) continue;
      seen.add(k);
      for (const n of neighbors(a, b)) queue.push(n);
    }
    const cluster = [...seen].map((k) => s.board[k]),
      need = threshold(s, path),
      match = cluster.length + 1 >= need;
    const mods = modifiers(s),
      protectedCount = cluster.filter((v) => protection(s, v, mods, path)).length;
    const special =
      (!!path.ammo && path.ammo !== "rainbow") ||
      path.mechanismHits?.some((h) => h.id === "lantern");
    return {
      kind: special
        ? "special"
        : match
          ? "match"
          : path.contact && s.board[key(path.contact.r, path.contact.c)]?.type === "stone"
            ? "chip"
            : "setup",
      cluster: match ? cluster.map((b) => ({ r: b.r, c: b.c })) : [],
      protected: match ? protectedCount : 0,
      match: match ? cluster.length + 1 : 0,
      banks: path.banks || 0,
    };
  }
  // Moss can use his two Familiar strikes to cut a nearby hanging group.
  // Restrict the search to adjoining supports around the player's match.
  function hangingSupports(s, live, around, impact) {
    const near = [...live].filter(
      (j) =>
        around.includes(j) &&
        s.board[j].type === "normal" &&
        !s.board[j].goal &&
        s.board[j].r >= impact - 2
    );
    const roots = [...live].filter((j) => World.anchored(s, s.board[j]));
    let best = [],
      drop = 0;
    for (const first of near) {
      for (const second of adjacentKeys(s, [first])) {
        const b = s.board[second];
        if (!live.has(second) || b.type !== "normal" || b.goal || b.r < impact - 2) continue;
        const kept = component(s, roots, (v) => {
          const k = key(v.r, v.c);
          return k !== first && k !== second && live.has(k);
        });
        const falling = live.size - kept.size - 2;
        if (falling > drop) {
          best = [first, second];
          drop = falling;
        }
      }
    }
    return best;
  }
  // Conservative direct-match forecast: never counts extra power strikes or special shots.
  function projectedDrop(s, read, paths = []) {
    if (s.puzzle) return 0;
    if (
      !(legendExpedition(s) || [2, 3].includes(s.introRules)) ||
      read?.kind !== "match" ||
      paths.some((p) => p.ammo || p.mechanismHits?.length) ||
      paths.length > 1
    )
      return 0;
    const mods = modifiers(s),
      gone = new Set(
        (read.cluster || [])
          .map((b) => key(b.r, b.c))
          .filter((k) => s.board[k] && !protection(s, s.board[k], mods, paths[0]))
      );
    if (!gone.size) return 0;
    const kept = component(
      s,
      cells(s)
        .filter((b) => World.anchored(s, b, gone) && !gone.has(key(b.r, b.c)))
        .map((b) => key(b.r, b.c)),
      (b) => !gone.has(key(b.r, b.c))
    );
    return Math.max(0, cells(s).length - gone.size - kept.size);
  }
  function shotSurface(s, opportunities = null) {
    const slots = new Map();
    function take(x, y) {
      const p = tracePrecise(s, x, y, true);
      if (p.slot) slots.set(key(...p.slot), p.slot);
    }
    for (let i = 0; i <= 32; i++) {
      const a = -1.19 + (i * 2.38) / 32;
      take(OX + Math.tan(a) * 70, OY - 70);
    }
    // Prefer lanes a thumb can reasonably hit. Do not count a pixel gap as an opening.
    const lanes = new Set(),
      banks = new Set();
    if (opportunities)
      for (let degrees = -68; degrees <= 68; degrees += 4) {
        const t = trace(s, OX + Math.tan((degrees * Math.PI) / 180) * 100, OY - 100);
        if (t.slot) {
          lanes.add(key(...t.slot));
          if (t.banks) banks.add(key(...t.slot));
        }
      }
    const exposed = new Map();
    for (const b of cells(s))
      for (const n of neighbors(b.r, b.c)) {
        const k = key(...n);
        if (!s.board[k]) exposed.set(k, n);
      }
    for (const [r, c] of exposed.values()) {
      const p = center(r, c, s.offset);
      if (p.y < OY - 70) take(p.x, p.y);
    }
    const counts = {},
      matches = {},
      lowMatches = new Set();
    for (const [r, c] of slots.values()) {
      const by = new Map();
      for (const [a, b] of neighbors(r, c)) {
        const v = s.board[key(a, b)];
        if (v && v.type !== "stone") {
          const colors = v.type === "prism" ? activePalette(s) : [v.color];
          for (const color of colors) {
            if (!by.has(color)) by.set(color, []);
            by.get(color).push(key(a, b));
          }
        }
      }
      for (const [color, starts] of by) {
        counts[color] = (counts[color] || 0) + 1;
        const group = component(s, starts, (b) => matching(b, color));
        if (group.size >= 2) matches[color] = (matches[color] || 0) + 1;
        if (
          s.styleRules === 1 &&
          group.size >= 2 &&
          center(r, c, s.offset).y + R >= DANGER - ROW * 3
        )
          lowMatches.add(color);
        if (opportunities && lanes.has(key(r, c)) && group.size >= 2 && !opportunities.has(color)) {
          const style = s.styleRules === 1,
            alt = s.progression?.path === 1;
          const bank = banks.has(key(r, c));
          if (practiceBank(s)) {
            if (bank) opportunities.add(color);
            continue;
          }
          if (style) {
            if (["pip", "rook"].includes(s.hero) && (alt ? group.size === 2 : bank))
              opportunities.add(color);
            if (s.hero === "volt" && (s.progression?.path === 0 ? group.size >= 4 : bank))
              opportunities.add(color);
            if (s.hero === "ember" && group.size >= (alt ? 2 : 4)) opportunities.add(color);
            if (s.hero === "tansy" && (alt || group.size === 2)) opportunities.add(color);
            if (s.hero === "lumi" && group.size >= 2) opportunities.add(color);
          }
          if (s.hero === "nyx" && (!style || s.progression?.path !== 0) && group.size >= 4)
            opportunities.add(color);
          if (s.hero === "moss" || (style && s.hero === "nyx" && s.progression?.path === 0)) {
            const anchored = component(
              s,
              cells(s)
                .filter((b) => b.r === 0)
                .map((b) => key(b.r, b.c)),
              (b) => !group.has(key(b.r, b.c))
            );
            if (cells(s).length - group.size - anchored.size >= 3) opportunities.add(color);
          }
        }
      }
    }
    return {
      counts,
      matches,
      slots: slots.size,
      ...(s.styleRules === 1 ? { lowMatches: [...lowMatches] } : {}),
    };
  }
  // Offer two different ways into the shield when the board supports it.
  // Use the real launcher, including bank-only routes and the active hero.
  function shieldColors(s, surface) {
    if (!objectiveState(s)?.dynamic) return;
    const choices = [];
    for (const color of Object.keys(surface.matches)) {
      const t = { ...s, current: color };
      let best = 0;
      for (let a = -68; a <= 68; a += 4) {
        const p = trace(t, OX + Math.tan((a * Math.PI) / 180) * 100, OY - 100);
        const read = inspectShot(t, p);
        if (!read.match) continue;
        for (const cell of read.cluster) {
          const b = s.board[key(cell.r, cell.c)];
          if (!b?.guardRole) continue;
          const signature =
            ["shell", "pylon", "vent", "root"].includes(b.guardRole) ||
            (b.guardRole === "wind" && p.banks) ||
            (["gear", "image"].includes(b.guardRole) && b.guardBand === s.boss.objective.active);
          best = Math.max(best, signature ? 2 : 1);
        }
        if (best === 2) break;
      }
      if (best) choices.push({ color, best });
    }
    choices.sort(
      (a, b) => b.best - a.best || Number(b.color === s.current) - Number(a.color === s.current)
    );
    if (choices.length) s.current = choices[0].color;
    if (choices.length > 1) s.next = choices[1].color;
  }
  function drawSurfaceColor(s, surface, avoid = null, preferMatch = false) {
    const reachable = Object.entries(surface.counts),
      matching = reachable.filter(([c]) => surface.matches[c] > 0),
      entries = preferMatch && matching.length ? matching : reachable;
    if (!entries.length) {
      const all = [...new Set(cells(s).map((b) => b.color))];
      return all.length ? all[Math.floor(rand(s) * all.length)] : COLORS[0];
    }
    const weighted = entries.map(([c, n]) => [
      c,
      (n + 2 * (surface.matches[c] || 0)) * (c === avoid && entries.length > 1 ? 0.42 : 1),
    ]);
    let n = rand(s) * weighted.reduce((a, b) => a + b[1], 0);
    for (const [c, w] of weighted) {
      n -= w;
      if (n < 0) return c;
    }
    return weighted.at(-1)[0];
  }
  function component(s, starts, predicate) {
    const seen = new Set(),
      q = [...starts];
    while (q.length) {
      const k = q.pop();
      if (seen.has(k) || !s.board[k] || !predicate(s.board[k])) continue;
      seen.add(k);
      const b = s.board[k];
      for (const [r, c] of neighbors(b.r, b.c)) q.push(key(r, c));
    }
    return seen;
  }
  function initProgress(s, o) {
    if (!o || !s.finaleRules || !s.routes || s.duelRules !== 4) return;
    const tier = Number.isInteger(o.tier) ? Math.min(5, Math.max(0, o.tier)) : 0;
    s.progression = {
      rank: Number.isInteger(o.rank) ? Math.min(10, Math.max(0, o.rank)) : 0,
      path: tier && [0, 1, 2].includes(o.path) ? o.path : null,
      tier,
      triggers: 0,
      alchemy: 0,
      defeats: [],
      preferred: s.blueprintRelics?.includes(o.preferred) ? o.preferred : null,
      attuned: relics
        .filter(
          (a) => a.guardian && s.blueprintRelics?.includes(a.id) && o.attuned?.includes(a.guardian)
        )
        .map((a) => a.id),
      earned: [],
      ledger: [],
      countersAtStart: 0,
    };
    if (o.deep) {
      const p = s.progression;
      Object.assign(p, {
        deep: true,
        crests: o.crests || [],
        progress: 0,
        removed: [],
        target: null,
        discount: 0,
        links: Object.fromEntries(
          relics.filter((a) => p.attuned.includes(a.id)).map((a) => [a.guardian, a.id])
        ),
      });
    }
    if (o.deep && o.masteryRules === 1) {
      const p = s.progression;
      p.mastery = M.fresh();
      if (s.expeditionTactics === 1 && s.heroDraftRules === 1 && affinity(s.hero, p.path))
        p.pathDraft = 1;
      p.partner = relics.find((a) => a.guardian && a.guardian === M.pairing(s)?.[1])?.id || null;
    }
    evolve(s);
  }
  function evolve(s) {
    if (!s.progression) return;
    // Dependencies can themselves be evolutions. Iterate until the build stops changing.
    const earned = [];
    for (let changed = true; changed;) {
      changed = false;
      for (const a of abilities)
        if (a.requires && !rank(s, a.id) && eligible(s, a)) {
          s.build[a.id] = 1;
          earned.push(a.id);
          changed = true;
        }
    }
    s.progression.earned = earned;
    if (earned.includes(s.progression.target)) s.progression.target = null;
    for (const id of earned) s.progression.ledger.push({ wave: s.wave, id, kind: "evolution" });
    refreshPowers(s);
  }
  function reqRank(s, a, k, v) {
    if (s?.rulesVersion >= 2 && a?.requires && !a.apex && Object.keys(a.requires).length >= 2) {
      return 1;
    }
    return v;
  }
  function recipeRequirements(s, a) {
    return Object.entries(a.requires).map(([id, n]) => [id, reqRank(s, a, id, n)]);
  }
  function synergyPreview(s, id) {
    const next = { ...s.build, [id]: rank(s, id) + 1 };
    return abilities
      .filter(
        (a) =>
          a.requires?.[id] &&
          !rank(s, a.id) &&
          Object.entries(a.requires).every(([k, n]) => (next[k] || 0) >= reqRank(s, a, k, n))
      )
      .map((a) => a.name);
  }
  function buildHint(s, id) {
    const next = { ...s.build, [id]: rank(s, id) + 1 };
    for (const a of abilities)
      if (a.requires?.[id] && !rank(s, a.id)) {
        const missing = Object.entries(a.requires).filter(
          ([k, n]) => (next[k] || 0) < reqRank(s, a, k, n)
        );
        if (!missing.length) return "✦ Unlocks " + a.name;
      }
    if (s.progression?.target && recipeNeeds(s, s.progression.target).includes(id))
      return "★ Tracked: " + (abilities.find((v) => v.id === s.progression.target)?.name || "");
    const f = familyOf(id);
    if (s.progression?.deep && f) {
      const i = T.thresholds.findIndex((k) => k > depth(s.build, f));
      if (i >= 0 && T.tracks[f.name]?.[i]) {
        const after = depth(next, f),
          need = T.thresholds[i];
        return after >= need
          ? "✦ " + f.name + " bonus: " + T.describe(T.tracks[f.name][i])
          : f.name + " " + after + "/" + need;
      }
    } else if (f && depth(s.build, f) < 3) {
      const after = depth(next, f);
      return after >= 3 ? "✦ " + f.name + " bonus: " + f.bonus : f.name + " " + after + "/3";
    }
    return "";
  }
  function styleGroups(s) {
    const groups = [[], [], []];
    const original = baseGroups(s);
    for (const a of abilities) {
      if (a.requires || (a.legendary && s.wave < 3)) continue;
      const idx = original.findIndex((g) => g.includes(a.id));
      const i =
        idx >= 0
          ? idx
          : a.legendary
            ? 2
            : /snow|ice|frost|deep|night|owl|stormeye/.test(a.id)
              ? 1
              : /gold|mint|hoard|patron|bounty|trick|corner|bank|prospect|victory/.test(a.id)
                ? 2
                : 0;
      groups[i].push(a.id);
    }
    return groups;
  }
  function linkedOffer(s, pool) {
    const pick = (list) => list[Math.floor(rand(s) * list.length)];
    if (s.progression?.target) {
      const tracked = recipeNeeds(s, s.progression.target).filter((id) => pool.includes(id));
      if (tracked.length) return pick(tracked);
    }
    const d = s.progression?.deep && affinity(s.hero, s.progression.path);
    const related = d && pool.filter((id) => d.ids.includes(id));
    const links = abilities.filter(
      (a) => a.requires && !s.build[a.id] && Object.keys(a.requires).some((k) => rank(s, k) > 0)
    );
    const missing = pool.filter((id) =>
      links.some((a) => a.requires[id] && reqRank(s, a, id, a.requires[id]) > rank(s, id))
    );
    const ready = missing.filter((id) =>
      links.some(
        (a) =>
          a.requires[id] &&
          Object.entries(a.requires).every(
            ([k, v]) => rank(s, k) + Number(k === id) >= reqRank(s, a, k, v)
          )
      )
    );
    const rare = pool.filter((id) => abilities.find((a) => a.id === id).legendary);
    if (ready.length) return pick(ready);
    if (s.styleRules === 1 && s.progression?.mastery) {
      // Prefer the next ingredient of the equipped path once the build has
      // started. Tracked recipes and immediate evolutions retain priority.
      const recipe = M.pairing(s)?.[0];
      if (recipe && !rank(s, recipe) && s.wave >= 2) {
        const ingredients = recipeNeeds(s, recipe);
        const progress = ingredients.filter((id) => pool.includes(id) && coreDraftEligible(s, id));
        if (
          progress.length &&
          ingredients.every(
            (id) => !s.progression.removed.includes(id) && !s.forgeDraft?.banished.includes(id)
          )
        )
          return pick(progress);
      }
    }
    if (related?.length && depth(s.build, d) < 5 && rand(s) < 0.55) return pick(related);
    if (rare.length && (s.wave === 4 || rand(s) < 0.35)) return pick(rare);
    if (missing.length && rand(s) < 0.65) return pick(missing);
    return pick(pool);
  }
  // Flatten chained recipes for the draft, including Apex prerequisites.
  function recipeNeeds(s, id) {
    const need = new Set();
    function visit(k, n) {
      if (rank(s, k) >= n) return;
      const a = abilities.find((v) => v.id === k);
      if (a?.requires)
        for (const [sub, count] of Object.entries(a.requires))
          visit(sub, reqRank(s, a, sub, count));
      else if (a) need.add(k);
    }
    visit(id, 1);
    return [...need];
  }
  function trackRecipe(s, id) {
    const p = s.progression;
    if (!p?.deep || !["play", "draft"].includes(s.phase)) return false;
    if (id !== null && (!abilities.some((a) => a.requires && a.id === id) || rank(s, id)))
      return false;
    if (
      id &&
      recipeNeeds(s, id).some((k) => p.removed.includes(k) || s.forgeDraft?.banished.includes(k))
    )
      return false;
    p.target = id;
    return true;
  }
  function serviceOptions(s) {
    if (!s.progression?.deep || s.phase !== "shop" || s.route !== "shop") return [];
    return abilities.filter(
      (a) => rank(s, a.id) && !a.requires && !s.progression.removed.includes(a.id)
    );
  }
  function duplicatePrice(s, id) {
    const n = rank(s, id),
      max = abilities.find((a) => a.id === id)?.max || 5;
    return 16 * Math.min(n, max - n);
  }
  // A stable pair per visit. Opening or cancelling the picker never advances board RNG.
  function trades(s) {
    if (!s.progression || s.phase !== "shop") return [];
    const pool = abilities
      .filter(
        (v) =>
          !v.requires &&
          !v.legendary &&
          !rank(s, v.id) &&
          coreDraftEligible(s, v.id) &&
          s.forgeDraft?.reserved?.id !== v.id
      )
      .map((v) => v.id);
    const preview = { ...s },
      out = [];
    while (pool.length && out.length < 2) {
      const id = linkedOffer(preview, pool);
      out.push(id);
      pool.splice(pool.indexOf(id), 1);
    }
    return out;
  }
  function service(s, id, kind, choice) {
    const p = s.progression,
      a = serviceOptions(s).find((v) => v.id === id);
    if (!a || !["duplicate", "remove"].includes(kind) || p.serviced === s.wave) return false;
    const cost = kind === "duplicate" ? duplicatePrice(s, id) : 15;
    if (s.gold < cost) return false;
    if (kind === "duplicate") {
      if (!eligible(s, a)) return false;
      s.build[id] = Math.min(a.max || 5, 2 * rank(s, id));
    } else {
      const pool = trades(s);
      if (!pool.includes(choice)) return false;
      if (p.target && recipeNeeds({ ...s, build: { ...s.build, [id]: 0 } }, p.target).includes(id))
        p.target = null;
      delete s.build[id];
      p.removed.push(id);
      if (s.forgeDraft?.reserved?.id === id) s.forgeDraft.reserved = null;
      s.build[choice] = 1;
      p.replacement = choice;
    }
    s.gold -= cost;
    p.serviced = s.wave;
    p.ledger.push({ kind, id, cost, wave: s.wave, choice });
    for (const item of s.shop)
      if (item.kind === "ability" && item.id === id && (kind === "remove" || !eligible(s, a)))
        item.sold = true;
    evolve(s);
    refreshPowers(s);
    return true;
  }
  function crossroads(s) {
    const p = s.progression,
      hard = p.rank >= 5;
    const pool = ["mystery", "cache", "treasury", "sanctuary"];
    if (!hard) pool.push("elite");
    const canTrain = studyOptions({ ...s, phase: "shop" }).length;
    if (canTrain) pool.push("workshop");
    const routes = [hard ? "elite" : "trail"];
    if (p.mastery) {
      const last = p.mastery.routes.at(-1);
      if (last !== "shop") routes.push("shop");
      if (last === "trail" && !hard) routes.shift();
      if (last === "shop" && s.wave === 4 && pool.includes("workshop"))
        pool.splice(pool.indexOf("workshop"), 1);
    } else routes.push("shop");
    const focus =
      p.target && canTrain
        ? "workshop"
        : familyDepth(s.build, "fortune") >= 2
          ? "treasury"
          : familyDepth(s.build, "pyro") >= 3
            ? "sanctuary"
            : null;
    if (focus && pool.includes(focus) && p.lastFork !== focus)
      routes.push(pool.splice(pool.indexOf(focus), 1)[0]);
    // Always retain a safe route on Standard, even after taking the trail.
    if (s.encounterRules && !hard && !routes.includes("trail")) routes.unshift("trail");
    if (s.firstPower && !s.fullRoutes)
      return s.wave === 3 ? ["trail", "shop"] : ["trail", "sanctuary"];
    if (s.secondTrip && !p.target)
      return ["trail", s.wave === 2 ? "cache" : s.wave === 3 ? "shop" : "elite"];
    while (routes.length < (s.encounterRules ? 3 : 4)) {
      const fresh = pool.filter((id) => !p.previous?.includes(id));
      const choices = fresh.length ? fresh : pool;
      const id = choices[Math.floor(rand(s) * choices.length)];
      routes.push(id);
      pool.splice(pool.indexOf(id), 1);
    }
    p.lastFork = p.mastery ? routes.find((id) => !["shop", "trail"].includes(id)) : routes[2];
    p.previous = p.mastery ? routes.slice() : routes.slice(2);
    return routes;
  }
  function stockRelics(s, shift) {
    const pool = relics.filter((r) => relicAllowed(s, r.id) && !s.relics.includes(r.id));
    const offers = [];
    for (const [tier, price] of [
      ["Common", 22],
      ["Rare", 35],
      ["Legendary", 60],
    ]) {
      const choices = pool.filter((r) => T.relicTier(r.id) === tier);
      if (choices.length)
        offers.push({
          kind: "relic",
          tier,
          cost: price - 2 * shift,
          id: choices[Math.floor(rand(s) * choices.length)].id,
        });
    }
    if ((s.training && perkEffects("market", shift).rare) || s.shopExpansion) {
      const extra = pool.filter(
        (a) => T.relicTier(a.id) === "Rare" && !offers.some((o) => o.id === a.id)
      );
      if (extra.length)
        offers.push({
          kind: "relic",
          tier: "Rare",
          id: extra[Math.floor(rand(s) * extra.length)].id,
          cost: 35 - 2 * shift,
        });
    }
    return offers;
  }
  function studyOptions(s) {
    if (!s.progression || s.phase !== "shop" || s.progression.studied === s.wave) return [];
    const recipes = abilities.filter(
      (a) => a.requires && !rank(s, a.id) && Object.keys(a.requires).some((k) => rank(s, k) > 0)
    );
    return [
      ...new Set([
        ...recipeNeeds(s, s.progression.target),
        ...recipes.flatMap((a) =>
          Object.keys(a.requires).filter((k) => reqRank(s, a, k, a.requires[k]) > rank(s, k))
        ),
      ]),
    ].filter((k) => {
      const a = abilities.find((v) => v.id === k);
      return a && !a.requires && coreDraftEligible(s, k) && s.forgeDraft?.reserved?.id !== k;
    });
  }
  function study(s, id) {
    const cost = s.route === "workshop" ? 0 : 20;
    if (s.gold < cost || !studyOptions(s).includes(id)) return false;
    s.gold -= cost;
    s.progression.studied = s.wave;
    s.build[id] = rank(s, id) + 1;
    s.progression.ledger.push({ wave: s.wave, kind: "study", id, cost });
    for (const item of s.shop)
      if (
        item.kind === "ability" &&
        item.id === id &&
        !eligible(
          s,
          abilities.find((a) => a.id === id)
        )
      )
        item.sold = true;
    evolve(s);
    return true;
  }
  function armory(s) {
    const p = s.progression;
    const shift = perkEffects("market", perk(s, "market")).power;
    const goods = p.deep
      ? stockRelics(s, shift)
      : randomRelics(s, 3).map((id) => ({
          kind: "relic",
          id,
          cost: Math.max(8, 22 - shift * 2),
        }));
    const pool = abilities.filter(
      (a) =>
        !a.requires &&
        !a.legendary &&
        coreDraftEligible(s, a.id) &&
        s.forgeDraft?.reserved?.id !== a.id
    );
    for (const a of pool.filter((a) => rank(s, a.id)))
      goods.push({ kind: "ability", id: a.id, cost: 18 - shift });
    const newIds = pool.filter((a) => !rank(s, a.id)).map((a) => a.id);
    const powerSlots = s.shopExpansion ? 4 : 3;
    for (let i = 0; i < powerSlots && newIds.length; i++) {
      const id = linkedOffer(s, newIds);
      newIds.splice(newIds.indexOf(id), 1);
      goods.push({ kind: "ability", id, cost: 16 - shift });
    }
    const legend = abilities.filter(
      (a) =>
        a.legendary &&
        !p.removed?.includes(a.id) &&
        eligible(s, a) &&
        !s.forgeDraft?.banished.includes(a.id) &&
        s.forgeDraft?.reserved?.id !== a.id
    );
    if (legend.length && s.wave >= 3)
      goods.push({
        kind: "ability",
        id: legend[Math.floor(rand(s) * legend.length)].id,
        cost: 60 - shift * 2,
      });
    for (const id of ["rainbow", "pierce", "bomb"]) goods.push({ kind: "ammo", id, cost: 8 });
    for (const id of s.relics)
      if (!relics.find((a) => a.id === id)?.guardian)
        goods.push({
          kind: "sell",
          id,
          cost: -({ Rare: 10, Legendary: 15 }[T.relicTier(id)] || 6),
        });
    const discount = p.discount || 0;
    if (discount) {
      for (const item of goods) if (item.cost > 0) item.cost = Math.max(1, item.cost - discount);
      p.discount = 0;
    }
    p.replacement = null;
    if (s.firstPower && !s.fullRoutes) {
      const upgrade = goods.find((t) => t.kind === "ability" && rank(s, t.id));
      const relic = goods.find((t) => t.kind === "relic");
      const ammo = goods.find((t) => t.kind === "ammo" && t.id === "bomb");
      s.shop = [upgrade, relic, ammo].filter(Boolean);
    } else s.shop = goods;
  }
  function thinPrice(s) {
    return Math.max(4, 18 - perk(s, "market") * 2 - (s.shopExpansion ? 4 : 0));
  }
  function canThinColor(s) {
    return (
      s.phase === "shop" &&
      coreExpedition(s) &&
      !(s.thinnedColors?.length > 0) &&
      activePalette(s).length >= 4
    );
  }
  function thinColor(s, color, free = false) {
    if (!canThinColor(s)) return false;
    const palette = activePalette(s);
    if (!palette.includes(color)) return false;
    const cost = free ? 0 : thinPrice(s);
    if (s.gold < cost) return false;
    s.gold -= cost;
    s.thinnedColors = [color];
    s.progression?.ledger?.push({ wave: s.wave, kind: "thin", id: color, cost });
    return true;
  }
  function canMerchantDare(s) {
    return (
      s.phase === "shop" &&
      !!s.fate &&
      !s.fate.taken.includes("dare") &&
      (canThinColor(s) || rewardPool(s, "shop").length > 0)
    );
  }
  function merchantDare(s, kind = "relic", color = null) {
    if (!canMerchantDare(s)) return false;
    if (kind === "thin") {
      if (!thinColor(s, color || activePalette(s).at(-1), true)) return false;
    } else {
      const id = rewardRelics(s, 1, "shop")[0];
      if (!id) return false;
      s.relics.push(id);
      s.progression?.ledger?.push({ wave: s.wave, kind: "dare-relic", id, cost: 0 });
    }
    s.fate.bossEnraged = true;
    s.fate.bonusMult = Math.round((s.fate.bonusMult + 0.15) * 100) / 100;
    s.fate.taken.push("dare");
    return true;
  }
  function prepareFight(s, id) {
    if (!s.progression || !s.boss || s.phase !== "prepare" || s.progression.prep) return false;
    const cost = M.price(s, id);
    if (!Number.isInteger(cost) || cost > s.gold || (id === "charge" && !s.signatureUnlocked))
      return false;
    if (id === "pierce") {
      if ((s.ammo.pierce || 0) >= 9) return false;
      addAmmo(s, "pierce", 2);
    }
    if (id === "charge") {
      if (s.energy >= signatureCost(s)) return false;
      s.energy = signatureCost(s);
    }
    if (id === "tactic") addAmmo(s, T.guards[s.boss.id][5]);
    if (id === "ward") {
      s.boss.countdown += 2;
      prepareDuelWarning(s);
    }
    if (id === "overcharge") {
      s.fate ??= {
        nextArmor: 0,
        nextFastFeed: 0,
        activeFastFeed: 0,
        bossEnraged: false,
        bossOvercharged: false,
        bonusMult: 0,
        taken: [],
      };
      s.fate.bossOvercharged = true;
      s.fate.bonusMult = Math.round((s.fate.bonusMult + 0.4) * 100) / 100;
      s.fate.taken.push("overcharge-boss");
      s.boss.countdown = Math.max(s.paceRules ? 1 : 2, s.boss.countdown - 1);
      for (const b of cells(s)
        .filter((b) => !b.goal && b.type === "normal")
        .sort((a, b) => b.r - a.r || a.c - b.c)
        .slice(0, 2))
        b.type = "armor";
      prepareDuelWarning(s);
    }
    s.gold -= cost;
    s.progression.prep = id;
    s.phase = "play";
    return true;
  }
  function nextGuardian(s) {
    const p = s.progression;
    if (!p || !s.boss) return false;
    p.defeats.push({
      id: s.boss.id,
      ...(p.deep ? { awakened: p.progress >= T.guards[s.boss.id][1] } : {}),
      counters: (s.duelCounters || 0) - p.countersAtStart,
    });
    if ((p.rank < 9 && !hasMod(s, "twinGuardians")) || p.defeats.length !== 1) return false;
    p.countersAtStart = s.duelCounters || 0;
    const result = s.last,
      start = s.stageStart,
      best = s.stageBest;
    s.plannedGuardian = roster(s, s.world).find((g) => g.id !== s.boss.id).id;
    // At the summit, keeping the first board high buys room for the
    // second fight. Never carry enough descent to start in danger.
    const pressure = s.encounterRules && p.rank === 10 ? Math.min(2 * ROW, s.offset) : 0;
    fill(s);
    s.stageStart = start;
    s.stageBest = best;
    s.last = result;
    if (pressure || (s.fightRules && p.rank === 10)) {
      const bottom = Math.max(...cells(s).map((b) => center(b.r, b.c, 0).y + R));
      s.offset = Math.max(0, Math.min(pressure, DANGER - bottom - ROW));
      // The second guardian joins a fight already in progress. Ward still
      // protects the first opening. Preparation can delay the second.
      if (s.fightRules) s.boss.countdown = 1;
      prepareDuelWarning(s);
    }
    result.nextGuardian = s.boss.name;
    result.stageCleared = 2;
    p.prep = null;
    p.progress = 0;
    if (p.mastery) M.gate(s);
    s.phase = "prepare";
    return true;
  }
  function eligible(s, a) {
    return (
      rank(s, a.id) < (a.max || 5) &&
      Object.entries(a.requires || {}).every(([k, v]) => rank(s, k) >= reqRank(s, a, k, v))
    );
  }
  function advance(s) {
    // Keep the engine's guardian index, and record only stages actually played.
    s.wave = s.opening && s.wave === lastBoard(s) ? 5 : s.wave + 1;
    s.section = 1;
    const atGuardian = s.wave === guardianWave(s);
    // Pay once on entry, before preparation. The second guardian and resumed
    // fights do not advance the wave, so neither can pay the bounty again.
    if (s.streamRules === 1 && atGuardian && s.relics.includes("wardenkey")) s.gold += 12;
    if (s.streamRules === 1 && atGuardian && rank(s, "bounty")) {
      for (const effect of abilities.find((a) => a.id === "bounty").effects)
        applyValue(s, { ...effect, n: effect.n * rank(s, "bounty") }, {});
    }
    if (coreExpedition(s) && !s.campaign && atGuardian && s.reserveChamber === "ready") {
      addAmmo(s, "pierce");
      addAmmo(s, "rainbow");
      s.reserveChamber = "delivered";
    }
    fill(s);
    refreshPowers(s);
    recordRoute(s, s.boss ? "guardian" : "trail");
    if (s.routes && !s.boss && s.wave > 1) {
      s.routeOffers = ["trail"];
      const pool = ["elite", "cache", "shop"];
      while (s.routeOffers.length < 3)
        s.routeOffers.push(pool.splice(Math.floor(rand(s) * pool.length), 1)[0]);
      s.routeOffers.push("mystery");
      if (s.progression) {
        const hard = s.progression.rank >= 5;
        s.routeOffers = [
          hard ? "elite" : "trail",
          "shop",
          s.wave === 2 ? "cache" : s.wave === 3 ? "mystery" : hard ? "cache" : "elite",
        ];
        if (s.wave === 2) s.routeOffers.push("treasury");
        if (s.wave === 3 && studyOptions({ ...s, phase: "shop" }).length)
          s.routeOffers.push("workshop");
        if (s.wave === 4) s.routeOffers.push("sanctuary");
        if (s.progression.deep) {
          s.routeOffers = crossroads(s);
          const d = affinity(s.hero, s.progression.path);
          const pool = d?.ids.filter(
            (id) => coreDraftEligible(s, id) && s.forgeDraft?.reserved?.id !== id
          );
          s.progression.prize =
            pool?.length && s.routeOffers.includes("elite")
              ? pool[Math.floor(rand(s) * pool.length)]
              : null;
        }
        if (s.adventureRules && [3, 5].includes(s.wave)) s.routeOffers.push("vault");
        if (s.adventureRules && s.wave === 3 && !s.routeOffers.includes("shop"))
          s.routeOffers.push("shop");
        s.phase = "route";
        if (s.opening) {
          s.routeOffers = ["trail", "shop"];
          if (!openings[s.opening].shop || s.wave !== 3) chooseRoute(s, "trail");
        } else if (
          s.firstPower &&
          !s.fullRoutes &&
          (s.wave === 2 || (s.fightRules && s.wave === 4)) &&
          s.routeOffers.includes("trail")
        )
          chooseRoute(s, "trail");
      }
    }
    if (s.progression && s.boss) {
      if (s.progression.mastery) M.gate(s);
      for (const id of s.relics)
        if (s.progression.attuned.includes(id)) {
          const [ammo, count, delay] = awakened[relics.find((r) => r.id === id).guardian];
          addAmmo(s, ammo, count);
          s.boss.countdown += delay;
        }
      s.phase = "prepare";
      if (s.opening && !openings[s.opening].shop) prepareFight(s, "reserve");
    }
  }
  function relicAllowed(s, id) {
    const a = relics.find((v) => v.id === id);
    return (
      !!a &&
      (!a.guardian || (s.mode === "expedition" && !s.campaign && s.blueprintRelics?.includes(id)))
    );
  }
  function canReforgeRelic(s, id) {
    const r = s.relicReforging;
    return (
      coreExpedition(s) &&
      !s.campaign &&
      s.phase === "draft" &&
      s.wave === 3 &&
      !!r?.offer &&
      !r.used &&
      id !== r.offer &&
      s.relics.includes(id) &&
      !s.relics.includes(r.offer) &&
      relics.some((a) => a.id === id && !a.guardian) &&
      relics.some((a) => a.id === r.offer && !a.guardian)
    );
  }
  function reforgeRelic(s, id) {
    if (!canReforgeRelic(s, id)) return false;
    const r = s.relicReforging;
    s.relics[s.relics.indexOf(id)] = r.offer;
    r.from = id;
    r.used = true;
    return true;
  }
  function rewardPool(s, source) {
    return relics.filter(
      (a) =>
        relicAllowed(s, a.id) &&
        !s.relics.includes(a.id) &&
        T.relicTier(a.id) !== "Legendary" &&
        (!a.guardian || source !== "forge")
    );
  }
  function rewardRelics(s, count, source) {
    const pool = rewardPool(s, source);
    const result = [];
    while (pool.length && result.length < count) {
      const tier =
        source === "elite" || source === "forge" || (source === "cache" && !result.length)
          ? "Rare"
          : "Common";
      const preferred = pool.filter((a) => T.relicTier(a.id) === tier);
      const list = preferred.length ? preferred : pool;
      const pick = list[Math.floor(rand(s) * list.length)];
      result.push(pick.id);
      pool.splice(pool.indexOf(pick), 1);
    }
    return result;
  }
  function randomRelics(s, count = 3) {
    if (s.progression?.mastery) return rewardRelics(s, count, s.route);
    const pool = relics
        .filter((a) => relicAllowed(s, a.id) && !s.relics.includes(a.id))
        .map((a) => a.id),
      out = [];
    while (pool.length && out.length < count)
      out.push(pool.splice(Math.floor(rand(s) * pool.length), 1)[0]);
    return out;
  }
  function offerRelic(s, after) {
    s.relicOffers = randomRelics(s);
    s.afterRelic = after;
    if (s.relicOffers.length) s.phase = "relic";
    else if (after === "draft") {
      if (apocalypse(s) && s.wave % 3 === 0) mutationReward(s);
      else draft(s);
    } else s.phase = "play";
  }
  function chooseRelic(s, id) {
    if (
      s.phase !== "relic" ||
      !s.relicOffers.includes(id) ||
      s.relics.includes(id) ||
      !relicAllowed(s, id)
    )
      return false;
    s.relics.push(id);
    s.relicOffers = [];
    if (s.afterRelic === "draft") {
      if (apocalypse(s) && s.wave % 3 === 0) mutationReward(s);
      else draft(s);
    } else s.phase = "play";
    return true;
  }
  function chooseRoute(s, id) {
    if (s.phase !== "route" || !s.routeOffers.includes(id)) return false;
    s.route = id;
    s.routeOffers = [];
    s.phase = "play";
    recordRoute(s, id);
    if (s.progression?.mastery) M.visit(s, id);
    if (id === "mystery") {
      s.phase = "mystery";
      return true;
    }
    if (id === "vault") World.enterVault(s);
    if (id === "trail") s.gold += 8;
    if (id === "treasury") s.feedAt = Math.max(1, s.feedAt - 1);
    if (id === "sanctuary") {
      if (s.progression?.deep) s.feedAt = Math.max(1, s.feedAt - 1);
      s.momentum = 10;
      addAmmo(s, "rainbow");
    }
    if (id === "workshop") {
      if (s.progression?.deep) s.feedAt = Math.max(1, s.feedAt - 1);
      s.phase = "shop";
      s.shop = [];
      return true;
    }
    if (id === "elite" || id === "cache") {
      if (flowExpedition(s)) s.feedAt = Math.max(1, s.feedAt - (id === "elite" ? 2 : 1));
      else
        s.offset += Math.min(
          id === "elite" ? 26 : 18,
          Math.max(
            0,
            DANGER - 40 - Math.max(...cells(s).map((b) => center(b.r, b.c, s.offset).y + R))
          )
        );
      const low = cells(s)
        .sort((a, b) => b.r - a.r)
        .filter((b) => b.type === "normal");
      if (id === "elite" && s.adventureRules) World.armElite(s);
      else if (id === "elite") for (const b of low.slice(0, 4)) b.type = "armor";
      else offerRelic(s, "play");
    }
    if (id === "shop") {
      s.phase = "shop";
      if (s.progression) {
        armory(s);
        return true;
      }
      s.shop = randomRelics(s, 3).map((id) => ({
        kind: "relic",
        id,
        cost: Math.max(8, 22 - perk(s, "market") * 2),
        sold: false,
      }));
      const pool = abilities.filter((a) => !a.requires && eligible(s, a));
      if (pool.length)
        s.shop.push({
          kind: "ability",
          id: pool[Math.floor(rand(s) * pool.length)].id,
          cost: Math.max(6, 16 - perk(s, "market") * 2),
          sold: false,
        });
    }
    return true;
  }
  function buy(s, index) {
    if (s.phase !== "shop" || !Number.isInteger(index)) return false;
    const item = s.shop[index];
    if (!item || item.sold || s.gold < item.cost) return false;
    if (item.kind === "ammo" && s.progression) {
      if (!ammoTypes.some((a) => a.id === item.id) || (s.ammo[item.id] || 0) >= 9) return false;
      addAmmo(s, item.id);
    } else if (item.kind === "sell" && s.progression) {
      if (!s.relics.includes(item.id) || !relics.some((a) => a.id === item.id && !a.guardian))
        return false;
      s.relics.splice(s.relics.indexOf(item.id), 1);
    } else if (item.kind === "relic") {
      if (s.relics.includes(item.id) || !relicAllowed(s, item.id)) return false;
      s.relics.push(item.id);
    } else {
      const a = abilities.find((a) => a.id === item.id);
      if (!a || s.progression?.removed?.includes(item.id) || !eligible(s, a)) return false;
      s.build[item.id] = rank(s, item.id) + 1;
      evolve(s);
      refreshPowers(s);
    }
    if (s.progression)
      s.progression.ledger.push({ wave: s.wave, id: item.id, kind: item.kind, cost: item.cost });
    s.gold -= item.cost;
    item.sold = true;
    return true;
  }
  function shopTrades(s) {
    return World.bargains(
      s,
      abilities,
      heroes.find((h) => h.id === s.hero)
    );
  }
  function trade(s, id, expected = []) {
    const offer = shopTrades(s).find((item) => item.id === id);
    if (!offer) return false;
    if (offer.pair) {
      if (
        !Array.isArray(expected) ||
        !offer.pairs.some(
          (p) => p.ids[0] === expected[0] && p.ids[1] === expected[1] && expected.length === 2
        )
      )
        return false;
      for (const power of expected) delete s.build[power];
      s.ascended = true;
      evolve(s);
    } else s.curse = id;
    s.progression.ledger.push({ wave: s.wave, kind: "trade", id });
    return true;
  }
  function leaveShop(s) {
    if (s.phase !== "shop") return false;
    s.phase = "play";
    return true;
  }
  function coreDraftGroups(s) {
    const groups = s.progression ? styleGroups(s) : baseGroups(s);
    if (s.rulesVersion >= 2) {
      return groups.map((g) => {
        const filtered = g.filter((id) => curatedPowers.includes(id));
        return filtered.length ? filtered : g;
      });
    }
    return groups;
  }
  function baseGroups(s) {
    return [
      ["fire", "storm", "combo", "void", "familiar", "gravity"],
      ["frost", "anchor", "shell", "glacierstep", "windward", "coolhead", "lullaby"],
      [
        "bank",
        "cinder",
        "chainlink",
        "rebound",
        "precision",
        "jackpot",
        ...(s.routes && s.wave < lastBoard(s) ? ["goldleaf"] : []),
        ...(s.heroDraftRules === 1 ? ["wild", "sunbrand", "mint"] : []),
      ],
    ];
  }
  function coreDraftEligible(s, id) {
    const a = abilities.find((v) => v.id === id),
      tool = s.forgeDraft;
    return (
      !!a &&
      !s.progression?.removed?.includes(id) &&
      !(s.sealedPowers?.includes(id) && !rank(s, id)) &&
      eligible(s, a) &&
      !tool?.banished.includes(id) &&
      !(tool?.reserved?.id === id && tool.reserved.from === s.wave)
    );
  }
  function activeDraftTools(s) {
    return !!s.forgeDraft && coreExpedition(s) && !s.campaign && s.phase === "draft";
  }
  function draftReplacements(s, id) {
    const groups = coreDraftGroups(s),
      group = groups.find((g) => g.includes(id)) || [],
      allowed = (k) => k !== id && !s.offers.includes(k) && coreDraftEligible(s, k);
    const same = group.filter(allowed);
    return same.length ? same : groups.flat().filter(allowed);
  }
  function canBanishUpgrade(s, id) {
    return (
      activeDraftTools(s) &&
      s.forgeDraft.banishLeft > 0 &&
      s.offers.includes(id) &&
      s.forgeDraft.reserved?.id !== id &&
      draftReplacements(s, id).length > 0
    );
  }
  function banishUpgrade(s, id) {
    if (!canBanishUpgrade(s, id)) return false;
    const pool = draftReplacements(s, id),
      replacement = pool[Math.floor(rand(s) * pool.length)],
      tool = s.forgeDraft;
    tool.banishLeft--;
    tool.banished.push(id);
    if (s.progression?.target && recipeNeeds(s, s.progression.target).includes(id))
      s.progression.target = null;
    s.offers[s.offers.indexOf(id)] = replacement;
    tool.notice = {
      wave: s.wave,
      text: (abilities.find((a) => a.id === id)?.name || id) + " banished for this Adventure.",
    };
    return true;
  }
  function canKeepUpgrade(s, id) {
    return (
      activeDraftTools(s) &&
      s.forgeDraft.keepLeft > 0 &&
      s.wave < 4 &&
      s.offers.includes(id) &&
      coreDraftEligible(s, id) &&
      s.offers.some((k) => k !== id && coreDraftEligible(s, k))
    );
  }
  function keepUpgrade(s, id) {
    if (!canKeepUpgrade(s, id)) return false;
    const tool = s.forgeDraft;
    tool.keepLeft--;
    tool.reserved = { id, rank: rank(s, id), from: s.wave, until: s.wave + 1 };
    return true;
  }
  // A starter can occupy the only slot in the path's group twice in a row.
  // Preserve the starter, reserved blueprints and explicit tracking. Use a
  // different slot for the chosen path only at the opening or a deadline.
  function supportPath(s, groups, reserved) {
    const p = s.progression;
    if (p?.pathDraft !== 1 || p.target) return;
    const d = affinity(s.hero, p.path);
    if (!d || s.offers.some((id) => d.ids.includes(id))) return;
    const need = 3 - depth(s.build, d),
      left = guardianWave(s) - s.wave;
    if (need <= 0 || need > left || (s.wave !== 1 && need < left)) return;
    const pool = groups.flat().filter((id) => d.ids.includes(id) && coreDraftEligible(s, id));
    if (!pool.length) return;
    const starter = heroes.find((h) => h.id === s.hero).ability;
    const slots = s.offers
      .map((id, i) => ({ id, i }))
      .filter(({ id }) => id !== reserved && !(s.wave <= 2 && id === starter));
    if (!slots.length) return;
    // Prefer to leave an evolution finisher or legendary on the table.
    const finishes = (id) =>
      abilities.some(
        (a) =>
          a.requires?.[id] &&
          !rank(s, a.id) &&
          Object.entries(a.requires).every(
            ([k, n]) => rank(s, k) + Number(k === id) >= reqRank(s, a, k, n)
          )
      );
    const normal = slots.filter(
      ({ id }) => !finishes(id) && !abilities.find((a) => a.id === id).legendary
    );
    const choices = normal.length ? normal : slots;
    const seed = flowSeed(s.rng, s.world, s.wave, 0x50415448);
    const chosen = pool[seed % pool.length];
    const group = groups.find((g) => g.includes(chosen));
    const slot =
      choices.find(({ id }) => group.includes(id)) || choices[(seed >>> 16) % choices.length];
    s.offers[slot.i] = chosen;
  }
  function draft(s) {
    if (coreExpedition(s)) {
      if (s.wave === 1 && s.relicAltar === "ready") {
        s.relicAltar = "offered";
        const pool = relics.filter(
          (a) =>
            !a.guardian &&
            !s.relics.includes(a.id) &&
            (!s.progression?.mastery || T.relicTier(a.id) === "Common")
        );
        if (pool.length) s.checkpointRelics = [pool[Math.floor(rand(s) * pool.length)].id];
      }
      if (s.wave === 2 && s.blueprintRelics?.length && !s.blueprintOffered) {
        s.blueprintOffered = true;
        const pool = s.blueprintRelics.filter(
          (id) => relicAllowed(s, id) && !s.relics.includes(id)
        );
        if (pool.length)
          s.checkpointRelics = [
            pool.includes(s.progression?.preferred)
              ? s.progression.preferred
              : pool[Math.floor(rand(s) * pool.length)],
          ];
      }
      if (
        s.wave === 3 &&
        s.relicReforging &&
        !s.relicReforging.used &&
        !s.relicReforging.offer &&
        s.relics.some((id) => relics.some((a) => a.id === id && !a.guardian))
      ) {
        const pool = relics.filter((a) => !a.guardian && !s.relics.includes(a.id));
        if (pool.length)
          s.relicReforging.offer = s.progression?.mastery
            ? rewardRelics(s, 1, "forge")[0]
            : pool[Math.floor(rand(s) * pool.length)].id;
      }
      const groups = coreDraftGroups(s),
        tool = s.forgeDraft;
      let reservation = tool?.reserved;
      if (
        reservation &&
        s.wave >= reservation.until &&
        (!coreDraftEligible(s, reservation.id) ||
          rank(s, reservation.id) !== reservation.rank ||
          !groups.some((g) => g.includes(reservation.id)) ||
          s.wave > reservation.until)
      ) {
        tool.notice = { wave: s.wave, text: "Kept blueprint is no longer eligible." };
        tool.reserved = null;
        reservation = null;
      }
      s.offers = [];
      for (const group of groups) {
        const pool = group.filter((id) => coreDraftEligible(s, id));
        if (!pool.length) continue;
        const starter = heroes.find((h) => h.id === s.hero)?.ability,
          school = archetypes.find((a) => a.powers.includes(starter)),
          early =
            s.heroDraftRules === 1 &&
            s.wave <= 2 &&
            school &&
            archetypeRank(s, school.id) < 3 &&
            pool.includes(starter);
        if (reservation?.until === s.wave && pool.includes(reservation.id))
          s.offers.push(reservation.id);
        else if (early) s.offers.push(starter);
        else
          s.offers.push(
            s.progression ? linkedOffer(s, pool) : pool[Math.floor(rand(s) * pool.length)]
          );
      }
      if (s.progression?.target) {
        const k = recipeNeeds(s, s.progression.target).find((k) => coreDraftEligible(s, k));
        const i = s.offers.findIndex((id) => id !== reservation?.id);
        if (k && i >= 0 && !s.offers.includes(k)) s.offers[i] = k;
      }
      supportPath(s, groups, reservation?.id);
      if (s.encounterRules && !reservation) {
        // A specialization has a four-draft route to its evolution. Preserve a
        // separate choice for a different build and honor explicit tracking.
        const goal = s.progression.target || M.pairing(s)?.[0];
        if (goal && !rank(s, goal)) {
          const needs = recipeNeeds(s, goal);
          if (
            needs.length &&
            needs.every((k) => coreDraftEligible(s, k)) &&
            !needs.some((k) => s.offers.includes(k))
          ) {
            const d = affinity(s.hero, s.progression.path);
            const slot = s.offers.findIndex((k) => !d?.ids.includes(k));
            if (s.offers.length) s.offers[slot >= 0 ? slot : s.offers.length - 1] = needs[0];
          }
        }
        if (s.firstPower && s.wave === 1 && !s.progression.target && !s.forgeDraft) {
          const first = [s.firstPower, "fire", "bank", "frost", "storm"].filter(
            (k, i, a) => a.indexOf(k) === i && coreDraftEligible(s, k)
          );
          s.offers = first.slice(0, 2);
        } else if (
          s.firstPower &&
          s.fightRules &&
          !s.progression.target &&
          !s.forgeDraft &&
          s.offers.length > 2
        ) {
          // Offer the carry-over power or a recipe ingredient alongside a
          // different option. Never trade away an explicitly tracked recipe.
          const wants = abilities
            .filter((a) => a.requires?.[s.firstPower] && !rank(s, a.id))
            .flatMap((a) => recipeNeeds(s, a.id));
          const lead = s.offers.find((id) => wants.includes(id)) || s.offers[0];
          const other =
            s.offers.find((id) => id !== lead && !wants.includes(id)) ||
            s.offers.find((id) => id !== lead);
          s.offers = [lead, other].filter(Boolean);
        }
      }
      if (
        s.synergyLens &&
        s.offers.length &&
        !s.offers.some((id) => synergyPreview(s, id).length > 0)
      ) {
        const partner = curatedPowers.find(
          (id) =>
            coreDraftEligible(s, id) && !s.offers.includes(id) && synergyPreview(s, id).length > 0
        );
        const slot = s.offers.findIndex((id) => id !== reservation?.id);
        if (partner && slot >= 0) s.offers[slot] = partner;
      }
      if (s.opening) {
        const pool = s.wave === 1 ? ["fire", "bank", "wild"] : s.offers;
        s.offers = pool.filter((id) => coreDraftEligible(s, id)).slice(0, s.wave === 1 ? 3 : 2);
      }
      if (s.offers.length || s.checkpointRelics?.length) {
        s.phase = "draft";
        s.draftRemaining = 1;
      } else advance(s);
      return;
    }
    if (s.mode === "popocalypse") s.draftRemaining = 1;
    if (s.mode === "intro") {
      s.offers = s.introRules === 3 ? ["fire", "bank", "wild"] : ["fire", "storm", "frost"];
      s.phase = "draft";
      return;
    }
    const pool = abilities.filter((a) => !a.legendary && eligible(s, a)).map((a) => a.id);
    s.offers = [];
    const evo = pool.filter((k) => abilities.find((a) => a.id === k).requires);
    const rare = abilities.filter((a) => a.legendary && eligible(s, a));
    if (rare.length && (s.last?.bossDefeated || (s.wave >= 3 && rand(s) < 0.12))) {
      s.offers.push(rare[Math.floor(rand(s) * rare.length)].id);
    }
    if (evo.length) {
      const k = evo[Math.floor(rand(s) * evo.length)];
      s.offers.push(k);
      pool.splice(pool.indexOf(k), 1);
    }
    while (pool.length && s.offers.length < (s.mode === "popocalypse" && s.wave >= 2 ? 5 : 3))
      s.offers.push(pool.splice(Math.floor(rand(s) * pool.length), 1)[0]);
    if (s.offers.length || s.checkpointRelics?.length) s.phase = "draft";
    else {
      s.draftRemaining = 0;
      advance(s);
    }
  }
  function choose(s, id) {
    if (s.phase !== "draft" || !s.offers.includes(id)) return false;
    const a = abilities.find((a) => a.id === id);
    if (!a || !eligible(s, a) || (s.forgeDraft && coreExpedition(s) && !coreDraftEligible(s, id)))
      return false;
    if (s.forgeDraft?.reserved && s.wave >= s.forgeDraft.reserved.until)
      s.forgeDraft.reserved = null;
    s.build[id] = rank(s, id) + 1;
    if (s.opening && s.wave === 1) s.firstPower = id;
    if (s.mode === "intro" && s.introRules === 3) s.introPower = id;
    evolve(s);
    if (coreExpedition(s)) {
      s.upgradeHistory ??= [];
      s.upgradeHistory.push({ stage: s.wave, id, rank: s.build[id] });
    }
    s.checkpointRelics = [];
    refreshPowers(s);
    if (s.mode === "popocalypse" && s.draftRemaining > 1) {
      s.draftRemaining--;
      draft(s);
    } else {
      s.draftRemaining = 0;
      advance(s);
    }
    return true;
  }
  function overchargeOffer(s) {
    if (s.phase !== "draft" || !s.offers?.length) return null;
    const inOffers = s.offers.find((id) => synergyPreview(s, id).length > 0);
    if (inOffers) return inOffers;
    const pool =
      s.rulesVersion >= 2
        ? curatedPowers
        : abilities.filter((a) => !a.requires && !a.legendary).map((a) => a.id);
    const guaranteed = pool.find(
      (id) => coreDraftEligible(s, id) && synergyPreview(s, id).length > 0
    );
    return guaranteed || s.offers[0];
  }
  function overchargeAmmo(id) {
    const fam = familyOf(id)?.id;
    return (
      { pyro: "bomb", volt: "pierce", ricochet: "split", gravity: "homing", prism: "rainbow" }[
        fam
      ] || "bomb"
    );
  }
  function chooseOvercharged(s, id) {
    if (s.phase !== "draft" || !s.fate) return false;
    const targetId = id || overchargeOffer(s);
    if (!targetId) return false;
    if (!s.offers.includes(targetId)) {
      if (targetId !== overchargeOffer(s)) return false;
      s.offers.push(targetId);
    }
    s.fate.nextArmor = (s.fate.nextArmor || 0) + 2;
    s.fate.nextFastFeed = 1;
    s.fate.bonusMult = Math.round((s.fate.bonusMult + 0.1) * 100) / 100;
    s.fate.taken.push("overcharge:" + s.wave);
    addAmmo(s, overchargeAmmo(targetId));
    return choose(s, targetId);
  }
  function rerollPrice(s) {
    return s.training &&
      perkEffects("reroll", perk(s, "reroll")).discount &&
      !s.training.used.discount
      ? 5
      : REROLL_PRICE;
  }
  function goldChoices(s) {
    if (
      s.phase !== "draft" ||
      s.finaleRules !== 1 ||
      !flowExpedition(s) ||
      s.rerolls ||
      s.gold < rerollPrice(s) ||
      s.paidReroll === s.wave
    )
      return [];
    return s.offers
      .map((id, i) => ({
        i,
        pool:
          coreDraftGroups(s)
            .find((g) => g.includes(id))
            ?.filter((k) => !s.offers.includes(k) && coreDraftEligible(s, k)) || [],
      }))
      .filter(({ i, pool }) => pool.length && s.offers[i] !== s.forgeDraft?.reserved?.id);
  }
  function canSpendGold(s) {
    return goldChoices(s).length > 0;
  }
  function spendGold(s) {
    const changes = goldChoices(s);
    if (!changes.length) return false;
    for (const { i, pool } of changes) s.offers[i] = pool[Math.floor(rand(s) * pool.length)];
    s.paidReroll = s.wave;
    s.gold -= rerollPrice(s);
    if (s.training) s.training.used.discount = true;
    return true;
  }
  function reroll(s) {
    if (s.phase !== "draft" || s.mode === "intro" || s.rerolls <= 0) return false;
    s.rerolls--;
    draft(s);
    return true;
  }
  function swap(s) {
    if (s.phase !== "play") return false;
    [s.current, s.next] = [s.next, s.current];
    return true;
  }
  function adjacentKeys(s, list) {
    const out = new Set();
    for (const k of list) {
      const b = s.board[k];
      if (b)
        for (const [a, c] of neighbors(b.r, b.c)) {
          const j = key(a, c);
          if (s.board[j]) out.add(j);
        }
    }
    return [...out];
  }
  function grow(s, n) {
    const choices = [];
    for (const b of cells(s))
      for (const [r, c] of neighbors(b.r, b.c))
        if (r > b.r && !s.board[key(r, c)] && center(r, c, s.offset).y + R < DANGER) {
          if (
            s.boss?.arcade &&
            s.boss.stage === 1 &&
            (!b.chunk || c < (b.chunk - 1) * 3 || c > (b.chunk - 1) * 3 + 1)
          )
            continue;
          choices.push([r, c, b.color, b.chunk]);
        }
    let added = 0;
    while (choices.length && added < n) {
      const [r, c, v, chunk] = choices.splice(Math.floor(rand(s) * choices.length), 1)[0];
      if (s.board[key(r, c)]) continue;
      s.board[key(r, c)] = {
        r,
        c,
        color: v,
        type: "normal",
        ...(s.boss?.arcade && s.boss.stage === 1 && chunk ? { chunk } : {}),
      };
      added++;
    }
  }
  // Everything a Guardian's move needs from the board. See guardian-moves.mjs.
  function moveTools(s) {
    return {
      ...moveHelpers,
      palette: activePalette,
      rank: s.progression?.rank || 0,
      press: guardianPress(s),
      period: (s) => Moves.movePeriod(s, { rank: s.progression?.rank || 0 }),
    };
  }
  // Whether this shot would make progress on the Guardian's move.
  const guardianMoveAim = (s, path) => Moves.moveAim(s, path, moveTools(s));
  // Modes with more than one Guardian split the length between them. A first fight is short.
  function fightLength(s) {
    // The tutorial has one phase, so it needs a few more cuts to teach the move.
    if (s.mode === "intro") return 1.4;
    if (standardMode(s.mode) || s.progression?.rank >= 9) return 0.6;
    if (s.opening || s.mode === "popocalypse") return 0.7;
    return s.campaign ? 0.8 : 1;
  }
  // Daily, stories and a first fight have fewer upgrades to lean on, so the board drops less.
  function guardianPress(s) {
    return standardMode(s.mode) || s.campaign || s.opening ? 0.7 : 1;
  }
  function beginMove(s) {
    const rank = s.progression?.rank || 0;
    Moves.beginMove(s, {
      ...moveTools(s),
      health: fightLength(s),
      only:
        s.mode === "popocalypse"
          ? Math.min(3, Math.ceil(s.wave / (5 * worlds.length)))
          : Number(s.mode === "intro"),
      armor: (hasMod(s, "armoredVanguard") ? 5 : 0) + (rank >= 7 ? 3 : 0),
      start: rank >= 9 ? ROW * (rank - 8) : 0,
    });
  }
  function guardianAttackLabel(boss) {
    const stage = boss.stage || 1,
      n = stage - 1;
    const label =
      {
        thorn: "Grow " + (2 + n) + " vine bubbles",
        slime: "Coat " + (1 + n) + " bubbles in armor",
        kraken: "Push the board down",
        snow: "Freeze " + (3 + n) + " bubbles",
        dragon: "Freeze " + (2 + n) + " bubbles" + (n ? " and grow ice" : ""),
        forge: "Armor " + (1 + n) + " and push board",
        golem: "Reinforce " + (2 + n) + " bubbles",
        manta: "Swap colors and push board",
        roc: "Charge " + (1 + n) + " and push board",
        mirror: "Recolor bubbles and swap ammo",
        sorcerer: "Recolor " + (3 + n) + " bubbles",
      }[boss.id] || boss.attack;
    return boss.chunked && !label.includes("push") ? label + " + push" : label;
  }
  function guardianPressureLimit(s) {
    if (s.progression?.rank === 10) return 2;
    return s.guardianPressureRules === 1 && objectiveState(s)?.phase === 2 ? 2 : 3;
  }
  function duelPeriod(s) {
    if (s.rulesVersion >= 2 && s.boss?.chunked)
      return (
        (s.adventureRules && s.boss.stage === 2 && (s.boss.rage || 0) >= 2 ? 1 : 2) +
        Number(gentleGuardian(s))
      );
    const gears = s.encounterRules && !s.progression.rank ? [5, 4] : [4, 3];
    const base = (
      s.guardianFormationRules === 1 && s.boss.id === "golem"
        ? gears
        : arcadeGuardians[s.boss.id].period
    )[s.boss.stage - 1];
    return s.duelRules >= 2 ? Math.max(2, base - 1 - Number(s.progression?.rank >= 3)) : base;
  }
  function prepareDuelWarning(s) {
    if (!(s.duelRules >= 2) || !s.boss?.chunked || s.boss.move) return;
    const b = s.boss;
    if (b.countdown !== 1) {
      b.warningTargets = null;
      if (s.duelRules >= 3) delete b.warningRule;
      return;
    }
    const specialist = s.duelRules >= 3 && ["forge", "manta"].includes(b.id);
    // Rules 4 prioritize actual threatened cells, and never promise an unavailable counter.
    if (s.duelRules === 4 && !specialist) {
      const targets = [],
        mods = modifiers(s),
        attack = new Set((objectiveAttack(s)?.targets || []).map((b) => key(b.r, b.c)));
      let matchable = false;
      const priority = (b) => (attack.has(key(b.r, b.c)) ? 100 : 0) + b.r;
      for (const color of [...new Set([s.current, s.next])]) {
        const shadow = { ...s, current: color };
        let best = null;
        for (let i = 0; i <= 48; i++) {
          const theta = -1.19 + (2.38 * i) / 48,
            path = tracePrecise(shadow, OX + Math.tan(theta) * 100, OY - 100),
            read = inspectShot(shadow, path);
          if (!read.match) continue;
          matchable = true;
          const eligible = read.cluster
            .map((v) => s.board[key(v.r, v.c)])
            .filter((b) => b && !b.goal && b.type === "normal" && !protection(s, b, mods, path))
            .sort((a, b) => priority(b) - priority(a) || a.c - b.c);
          if (eligible.length && (!best || priority(eligible[0]) > priority(best)))
            best = eligible[0];
        }
        if (best && !targets.some((v) => v.r === best.r && v.c === best.c))
          targets.push({ r: best.r, c: best.c });
      }
      b.warningTargets = targets.length
        ? [targets[(b.attacks + b.stage + s.world) % targets.length]]
        : [];
      b.warningRule = targets.length ? "marked" : matchable ? "clear" : "legal";
      return;
    }
    // Rules 2 and non-specialist rules 3 keep the original warning selection.
    if (!specialist) {
      const targets = [],
        mods = modifiers(s),
        lanes = threatenedBands(s),
        prefer = (b) => (lanes.includes(Math.min(2, Math.floor(b.c / 3))) ? 100 + b.r : b.r);
      for (const color of [...new Set([s.current, s.next])]) {
        const shadow = { ...s, current: color, armed: null, signatureActive: false };
        let best = null;
        for (let i = 0; i <= 48; i++) {
          const theta = -1.19 + (2.38 * i) / 48,
            p = tracePrecise(shadow, OX + Math.tan(theta) * 100, OY - 100),
            read = inspectShot(shadow, p);
          if (read.kind !== "match") continue;
          const eligible = read.cluster
            .map((v) => s.board[key(v.r, v.c)])
            .filter((b) => b && !b.goal && b.type === "normal" && !protection(s, b, mods))
            .sort((a, b) => prefer(b) - prefer(a) || a.c - b.c);
          if (eligible.length && (!best || prefer(eligible[0]) > prefer(best))) best = eligible[0];
        }
        if (best && !targets.some((v) => v.r === best.r && v.c === best.c))
          targets.push({ r: best.r, c: best.c });
      }
      b.warningTargets = targets.length
        ? [targets[(b.attacks + b.stage + s.world) % targets.length]]
        : [];
      return;
    }
    // Use the actual trajectory and match preview; either visible ammo can work.
    // Forge prefers a direct vent next to a ward. Core Manta prefers two bounces.
    // With no signature path, choose a marked match, ordinary match or legal setup.
    const mods = modifiers(s),
      candidates = [];
    let matchable = false;
    for (const color of [...new Set([s.current, s.next])]) {
      const shadow =
        s.duelRules === 4
          ? { ...s, current: color }
          : { ...s, current: color, armed: null, signatureActive: false };
      for (let i = 0; i <= 48; i++) {
        const theta = -1.19 + (2.38 * i) / 48,
          path = tracePrecise(shadow, OX + Math.tan(theta) * 100, OY - 100),
          read = inspectShot(shadow, path);
        if (s.duelRules === 4 ? !read.match : read.kind !== "match") continue;
        if (
          read.cluster.some((v) => {
            const cell = s.board[key(v.r, v.c)];
            return cell && !protection(s, cell, mods, path);
          })
        )
          matchable = true;
        for (const v of read.cluster) {
          const cell = s.board[key(v.r, v.c)];
          const objectiveTarget =
            s.duelRules === 4 &&
            (cell?.guardRole === "vent" || (cell?.guardRole === "wind" && path.banks > 0));
          if (
            !cell ||
            (cell.goal && !objectiveTarget) ||
            (cell.type !== "normal" && !objectiveTarget) ||
            protection(s, cell, mods, path)
          )
            continue;
          const nearWard = neighbors(v.r, v.c).some(
            ([r, c]) => s.board[key(r, c)]?.goal === "seals"
          );
          const priority =
            b.id === "forge"
              ? path.banks === 0
                ? cell.guardRole === "vent"
                  ? 7
                  : nearWard
                    ? 4
                    : 3
                : 1
              : path.banks >= 2 && b.stage === 2
                ? objectiveTarget
                  ? 7
                  : 4
                : path.banks >= 1
                  ? objectiveTarget
                    ? 6
                    : 3
                  : 1;
          const rule =
            priority === 1
              ? "marked"
              : b.id === "forge"
                ? "marked-direct"
                : path.banks >= 2 && b.stage === 2
                  ? "marked-double-bank"
                  : "marked-bank";
          candidates.push({ r: v.r, c: v.c, priority, rule });
        }
      }
    }
    candidates.sort((a, z) => z.priority - a.priority || z.r - a.r || a.c - z.c);
    const best = candidates[0];
    b.warningTargets = best ? [{ r: best.r, c: best.c }] : [];
    b.warningRule = best ? best.rule : matchable ? "clear" : "legal";
  }
  function guardianTargets(s) {
    if (!s.boss) return [];
    const intent = guardianIntent(s);
    if (intent) return intent.targets;
    if (s.boss.arcade && Array.isArray(s.boss.warningTargets))
      return s.boss.warningTargets.filter((v) => !!s.board[key(v.r, v.c)]);
    const b = s.boss,
      n = (b.stage || 1) - 1,
      counts = {
        thorn: 0,
        slime: 1 + n,
        snow: 3 + n,
        dragon: 2 + n,
        forge: 1 + n,
        golem: 2 + n,
        manta: 2 + n,
        roc: 1 + n,
        mirror: 2 + n,
        sorcerer: 3 + n,
      };
    const count = counts[b.id] || 0;
    const pool = cells(s)
        .filter((v) => !v.goal && v.type === "normal")
        .sort((a, z) => z.r - a.r || a.c - z.c),
      out = [];
    while (pool.length && out.length < count) {
      const index = out.length % 2 ? pool.length - 1 : 0;
      out.push(pool.splice(index, 1)[0]);
    }
    return out.map((v) => ({ r: v.r, c: v.c }));
  }
  function growMarked(s, targets, n, type = "normal") {
    const candidates = [];
    for (const b of targets)
      for (const [r, c] of neighbors(b.r, b.c)) {
        if (r <= b.r || s.board[key(r, c)] || center(r, c, s.offset).y + R >= DANGER) continue;
        if (s.boss.stage === 1 && (!b.chunk || c < (b.chunk - 1) * 3 || c > (b.chunk - 1) * 3 + 1))
          continue;
        candidates.push({ r, c, color: b.color, type, ...(b.chunk ? { chunk: b.chunk } : {}) });
      }
    for (const v of candidates) {
      if (s.board[key(v.r, v.c)]) continue;
      s.board[key(v.r, v.c)] = v;
      if (--n <= 0) break;
    }
  }
  function bossAttack(s, intent = null, announced = null) {
    if (!s.boss) return "";
    s.boss.phase =
      s.boss.stage ||
      Math.min(
        3,
        cells(s).length <= Math.max(2, (s.boss.initial || 40) * 0.24)
          ? 3
          : cells(s).length <= (s.boss.initial || 40) * 0.6
            ? 2
            : 1
      );
    s.boss.countdown--;
    if (s.boss.countdown > 0) {
      if (s.boss.arcade && s.boss.countdown === 1) s.boss.warningTargets = guardianTargets(s);
      return "";
    }
    s.boss.countdown = s.boss.arcade
      ? duelPeriod(s)
      : Math.max(2, bossPeriod(s) - (s.boss.phase - 1) - (s.event === "frenzy" ? 1 : 0));
    s.boss.attacks++;
    const id = s.boss.id,
      n = (s.boss.stage || 1) - 1;
    if (
      s.mode !== "intro" &&
      [
        "thorn",
        "slime",
        "kraken",
        "snow",
        "dragon",
        "forge",
        "golem",
        "manta",
        "roc",
        "mirror",
        "sorcerer",
      ].includes(id)
    ) {
      const targets = (intent?.attackTargets || intent?.targets || guardianTargets(s))
        .map((v) => s.board[key(v.r, v.c)])
        .filter(Boolean);
      if (s.boss.arcade) s.boss.warningTargets = null;
      const palette = COLORS.slice(0, worldOf(s).colors);
      const objective = objectiveAttack(s, announced);
      if (objective) {
        if (objective.kind === "grow") {
          for (const root of objective.targets) growMarked(s, [root], objective.perRoot);
        } else if (objective.kind === "coat")
          for (const b of objective.targets) b.type = objective.type;
        else if (objective.kind === "swapColors" && objective.targets.length > 1) {
          const colors = objective.targets.map((b) => b.color);
          objective.targets.forEach((b, i) => (b.color = colors[(i + 1) % colors.length]));
        } else if (objective.kind === "recolor")
          for (const b of objective.targets)
            b.color = palette[(palette.indexOf(b.color) + 1) % palette.length];
        if (objective.swapAmmo) [s.current, s.next] = [s.next, s.current];
        if (objective.grow) growMarked(s, objective.targets, objective.grow);
        if (objective.extraPush) s.offset += 10 + n * 5;
        if (objective.rotate) s.boss.objective.active = (s.boss.objective.active + 1) % 3;
        return objective.label;
      }
      if (id === "kraken") s.offset += 14 + n * 6;
      else if (id === "thorn") {
        if (intent) growMarked(s, targets, 2 + n);
        else grow(s, 2 + n);
      } else if (id === "slime" || id === "forge" || id === "golem") {
        for (const b of targets) b.type = id === "golem" && n ? "chain" : "armor";
        if (id === "forge") s.offset += 10 + n * 5;
      } else if (id === "snow" || id === "dragon") {
        for (const b of targets) b.type = "ice";
        if (id === "dragon" && n) {
          if (intent) growMarked(s, targets, n, "ice");
          else grow(s, n);
        }
      } else if (id === "roc") {
        for (const b of targets) b.type = "charge";
        s.offset += 10 + n * 5;
      } else if (id === "manta") {
        if (targets.length > 1) {
          const v = targets.map((b) => b.color);
          targets.forEach((b, i) => (b.color = v[(i + 1) % v.length]));
        }
        s.offset += 10 + n * 5;
      } else {
        for (const b of targets) b.color = palette[(palette.indexOf(b.color) + 1) % palette.length];
        if (id === "mirror") {
          [s.current, s.next] = [s.next, s.current];
          if (n) {
            if (intent) growMarked(s, targets, n);
            else grow(s, n);
          }
        }
      }
      return (s.boss.attack = guardianAttackLabel(s.boss));
    }
    const candidates = cells(s)
        .filter((b) => !b.goal && (!b.type || b.type === "normal"))
        .sort((a, b) => b.r - a.r || a.c - b.c),
      kind = s.boss.kind;
    if (s.boss.stage === 2) {
      const idx = worlds.indexOf(worldOf(s)),
        type = ["chain", "ice", "armor", "shift", "prism"][idx];
      for (const b of candidates.slice(0, 2)) b.type = type;
      if (idx === 0) grow(s, 1);
      return s.boss.attack;
    }
    if (s.boss.stage === 3) {
      const idx = worlds.indexOf(worldOf(s));
      grow(s, 2);
      s.offset += 10;
      for (const b of candidates.slice(0, idx === 4 ? 2 : 1))
        b.type = ["magnet", "ice", "bomb", "charge", "prism"][idx];
      return s.boss.attack;
    }
    if (kind === "vine") grow(s, 2);
    else if (kind === "shade") {
      const avail = [...new Set(cells(s).map((b) => b.color))].filter((v) => v !== s.current);
      if (avail.length) s.current = avail[0];
      s.next = s.current;
      grow(s, 1);
    } else if (kind === "gust") {
      s.offset += 12;
      if (candidates.length > 1) {
        const a = candidates[0],
          b = candidates.find((t) => t.color !== a.color);
        if (b) [a.color, b.color] = [b.color, a.color];
      }
    } else {
      const count =
        kind === "shift" || kind === "snow"
          ? 3
          : kind === "ice" || (kind === "armor" && worldOf(s).id === "cinderforge")
            ? 2
            : 1;
      for (let i = 0; i < count && candidates.length; i++) {
        const b = candidates.splice(Math.floor(rand(s) * Math.min(8, candidates.length)), 1)[0];
        if (kind === "shift") {
          const p = COLORS.slice(0, worldOf(s).colors);
          b.color = p[(p.indexOf(b.color) + 1) % p.length];
        } else b.type = kind === "snow" ? "ice" : kind === "forge" ? "armor" : kind;
      }
      if (kind === "charge" || kind === "forge") s.offset += 12;
    }
    if (s.boss.phase === 3) {
      if (kind === "vine" || kind === "shade") grow(s, 2);
      else if (kind === "gust" || kind === "forge" || kind === "charge") s.offset += 8;
      else if (candidates.length)
        candidates[0].type = kind === "ice" || kind === "snow" ? "ice" : "armor";
    }
    return s.boss.attack;
  }
  function shoot(s, x, y) {
    if (s.phase !== "play" || !Number.isFinite(x) || !Number.isFinite(y)) return null;
    if (s.puzzle) return World.vaultShot(s, trace(s, x, y), neighbors);
    if (s.adventureRules) s.motionChanges = [];
    const introWarning = !s.boss?.move && introCounterReady(s),
      introV3 = s.mode === "intro" && s.introRules === 3,
      originalAmmo = s.current;
    const duel = guardianIntent(s),
      missesBefore = s.shots,
      offsetBefore = s.offset,
      announced =
        s.boss?.countdown === 1
          ? (objectiveAttack(s)?.targets.map(({ r, c }) => ({ r, c })) ?? null)
          : null;
    const incoming = previewRows(s),
      volley = volleyPaths(s, x, y),
      path = volley[0],
      special = s.armed || path.mechanismAmmo,
      sig = s.signatureActive;
    s.armed = null;
    s.signatureActive = false;
    s.totalShots++;
    s.encounterShots++;
    s.totalBanks += volley.reduce((n, t) => n + t.banks, 0);
    if (special) s.specialShots++;
    if (!path.slot) {
      s.phase = "lost";
      s.last = { matched: 0, dropped: 0, points: 0, banks: path.banks, removed: [], cracked: 0 };
      return s.last;
    }
    if (pickingHero(s) && inspectShot(s, path).kind === "match") {
      s.hero = heroAt(path.slot);
      s.heroShot = s.totalShots;
      if (s.startingSetup) s.startingSetup.hero = s.hero;
      s.build[heroes.find((h) => h.id === s.hero).ability] = 1;
      refreshPowers(s);
    }
    const [r, c] = path.slot,
      k = key(r, c),
      v = path.color,
      mechanismHits = [],
      cat = apocalypse(s) ? s.cataclysm : null,
      calamity = currentCalamity(s)?.id,
      eruption = !!cat?.eruptionReady;
    if (cat) {
      cat.largestVolley = Math.max(cat.largestVolley, volley.length);
      if (eruption) {
        cat.energy = 0;
        cat.eruptionReady = false;
        cat.eruptions++;
      }
    }
    for (const t of volley)
      for (const hit of t.mechanismHits || []) {
        const m = s.mechanisms?.find((a) => a.id === hit.id && !a.used);
        if (!m) continue;
        m.used = true;
        mechanismHits.push({
          ...hit,
          x: m.x,
          y: m.y,
          targets: mechanismEffect(s, hit.id, ...t.slot),
        });
      }
    const companionFx = [],
      launcherFx = [];
    const petShot = volley.find((t) => t.source === "companion");
    let companionAction = petShot ? "Cog launches an echo" : null;
    if (petShot) {
      const petTier = s.training?.companion || 0;
      companionFx.push({
        id: "clockling",
        tier: petTier,
        kind: petTier >= 3 ? "echo" : "gear",
        targets: petShot.slot ? [{ r: petShot.slot[0], c: petShot.slot[1] }] : [],
      });
    }
    s.board[k] = { r, c, color: v, type: "normal" };
    for (const t of volley.slice(1)) {
      const [a, b] = t.slot;
      s.board[key(a, b)] = { r: a, c: b, color: t.color, type: "normal" };
    }
    if (s.finaleRules === 1 || introV3)
      for (const t of volley) s.board[key(...t.slot)].launched = true;
    const sources = matchSources(s, volley),
      cluster = new Set(sources.keys()),
      routeSpecific = !!objectiveState(s),
      guardianRouteHits = [];
    const ring =
      s.ring && !s.boss && [...sources.keys()].map((j) => s.board[j]).find((b) => b?.ring);
    const riposte = s.boss?.riposte === s.totalShots;
    const bonusHits = [];
    const primaryGroup = component(s, [k], (b) => matching(b, v));
    if (!cluster.size) for (const j of primaryGroup) cluster.add(j);
    const mods = modifiers(s),
      cxt = context(s, path, r, c, v, cluster.size),
      need = threshold(s, path);
    let matched = 0,
      dropped = 0,
      extra = 0,
      points = 0,
      cracked = 0,
      bonus = 0,
      cascadeRelief = null,
      introPowerHit = 0;
    const removed = [],
      gone = new Set(),
      struck = new Set(),
      queue = [],
      depths = new Map(),
      reactionEvents = [];
    let depth = 0;
    // Armor can prevent removal without changing the group shown while aiming.
    // Use distinct matched cells for skill checks. Keep the removed count for scoring.
    const matchSize = s.expeditionTactics === 1 ? sources.size : 0;
    if (
      cluster.size >= need ||
      volley.some(
        (t) => component(s, [key(...t.slot)], (b) => matching(b, t.color)).size >= threshold(s, t)
      ) ||
      (special && special !== "rainbow") ||
      volley.some((t) => t.mechanismAmmo) ||
      eruption ||
      (cat && volley.length >= 4) ||
      mechanismHits.some((h) => h.id === "lantern" && h.targets.length)
    ) {
      if (
        s.expeditionTactics === 1 &&
        s.hero === "pip" &&
        path.banks &&
        cluster.size === 2 &&
        sources.has(k)
      )
        cxt.bankedPair = true;

      s.streak++;
      s.totalMatches++;
      for (const a of availablePowers(s)) {
        s.powerCharge ??= {};
        s.powerCharge[a.id] = Math.min(
          a.charge,
          (s.powerCharge[a.id] || 0) +
            1 +
            Number(s.relics.includes("guardian_gearrelay") && s.streak % 3 === 0)
        );
      }
      if (s.signatureUnlocked) s.energy = Math.min(signatureCost(s), s.energy + 1);
      cxt.streak = s.streak;
      s.bestCombo = Math.max(s.bestCombo, s.streak);
      function strike(j, via = null) {
        const b = s.board[j];
        if (!b || gone.has(j) || struck.has(j)) return;
        struck.add(j);
        if (s.boss?.move && Moves.moveLocked(s, b, depth === 0 && sources.has(j))) return;
        const matchedPaths = depth === 0 ? sources.get(j) : null,
          actual = routeSpecific ? via || null : path;
        if (
          s.encounterRules === 1 &&
          routeSpecific &&
          s.boss.stage === 1 &&
          b.guardRole &&
          matchedPaths?.length &&
          !s.boss.opening
        ) {
          const p = matchedPaths[0];
          s.boss.opening = {
            lane: Math.floor(b.c / 3),
            color: b.color,
            bank: p.banks > 0,
            left: p.banks ? p.bankPoints[0].x < OX : b.c < 4,
          };
        }
        if (
          s.fightRules &&
          s.progression.rank >= 9 &&
          routeSpecific &&
          b.guardRole &&
          matchedPaths?.length
        )
          s.boss.aimed = true;
        // Guardian wards resist stray indirect splashes once (cracking their shell first).
        // Direct matches, piercing/bomb hits, and detaching supports still break them cleanly.
        const glancing =
          s.boss?.chunked &&
          !matchedPaths?.length &&
          ["chain", "seal", "ice", "armor"].includes(b.type) &&
          ((s.rulesVersion >= 2 && b.goal === "seals" && !["pierce", "bomb"].includes(special)) ||
            (s.fightRules &&
              routeSpecific &&
              s.progression.rank === 10 &&
              b.guardRole &&
              objectiveProtection(s, b, null, true)));
        if (glancing || volleyProtection(s, b, mods, actual, matchedPaths)) {
          b.type = b.type === "chain" ? "armor" : "normal";
          cracked++;
          reactionEvents.push({ kind: "crack", r: b.r, c: b.c, depth });
          if (cat && (calamity === "avalanche" || hasMutation(s, "shatterstar")))
            for (const k of adjacentKeys(s, [j])) {
              const n = s.board[k];
              if (n && ["ice", "armor", "chain"].includes(n.type) && !struck.has(k)) strike(k);
            }
          return;
        }
        // Piercing an intact shell should still count toward Ice Cutter.
        if (
          s.encounterRules &&
          s.hero === "lumi" &&
          s.progression.path === 1 &&
          matchedPaths?.length &&
          ["armor", "ice", "chain", "seal"].includes(b.type)
        )
          cxt.cut = true;
        gone.add(j);
        depths.set(j, depth);
        queue.push(j);
        if (routeSpecific && matchedPaths?.length)
          guardianRouteHits.push({
            r: b.r,
            c: b.c,
            banks: [
              ...new Set(
                matchedPaths.filter((t) => !protection(s, b, mods, t)).map((t) => t.banks)
              ),
            ],
          });
      }
      function target(list, n, via = null) {
        for (const j of list.filter((j) => !struck.has(j)).slice(0, n)) strike(j, via);
      }
      if (
        cluster.size >= need ||
        volley.some(
          (t) => component(s, [key(...t.slot)], (b) => matching(b, t.color)).size >= threshold(s, t)
        )
      )
        for (const j of cluster) strike(j);
      else
        for (const t of volley)
          if ((special && special !== "rainbow") || t.mechanismAmmo) strike(key(...t.slot));
      if (eruption) {
        for (const t of volley) strike(key(...t.slot));
      }
      matched = gone.size;
      depth = 1;
      if (s.adventureRules && sources.size) {
        if ([...sources.keys()].some((j) => s.board[j]?.feature === "switch")) {
          for (const b of cells(s).filter(
            (b) => b.feature === "wall" || (s.boss?.id === "golem" && b.feature === "gate")
          ))
            strike(key(b.r, b.c));
        }
        if (s.curse === "bell" && path.banks) s.gold += 3;
        if (s.curse === "claw" || s.curse === "emberglass" || s.ascended) {
          for (const b of World.evolutionHits(
            s,
            { r, c, color: v },
            matchSize,
            path.banks,
            cells(s).filter((b) => !struck.has(key(b.r, b.c)))
          )) {
            bonusHits.push({ r: b.r, c: b.c });
            strike(key(b.r, b.c));
          }
        }
      }
      if (ring || (riposte && sources.has(k))) {
        const pool = cells(s).filter((b) => !struck.has(key(b.r, b.c)));
        const targets = ring
          ? Shots.fieldTargets(s, ring, pool, neighbors, key)
          : Shots.riposteTargets(s, { r, c, color: v }, pool);
        for (const b of targets) {
          bonusHits.push({ r: b.r, c: b.c });
          strike(key(b.r, b.c));
        }
      }
      if (riposte && sources.has(k))
        for (const b of World.follow(
          s,
          { r, c, color: v },
          matchSize,
          path.banks,
          cells(s).filter((b) => !struck.has(key(b.r, b.c))),
          ROW
        )) {
          bonusHits.push({ r: b.r, c: b.c });
          strike(key(b.r, b.c));
        }
      for (const h of mechanismHits.filter((h) => h.id === "lantern"))
        for (const b of h.targets) strike(key(b.r, b.c));
      if (introV3 && s.wave === 5 && s.styleRules === 1) {
        for (const j of sources.keys()) {
          const stem = s.board[j]?.vine;
          if (stem != null) target([key(0, stem), key(0, stem + 1)], 2);
        }
      }
      if (routeSpecific && s.styleRules === 1) {
        const o = objectiveState(s),
          before = o.dynamic && cells(s).map((b) => [b, b.type, b.color]),
          active = o.active,
          n = struck.size;
        for (const j of playGuardian(
          s,
          sources,
          struck,
          gone,
          neighbors,
          reactionEvents.filter((e) => e.kind === "crack")
        ))
          strike(j);
        for (const j of exchange(s, sources, struck, gone, neighbors)) strike(j);
        if (
          before &&
          (n !== struck.size ||
            active !== o.active ||
            before.some(([b, type, color]) => b.type !== type || b.color !== color))
        )
          cxt.response = s.boss.id;
      }
      const around = adjacentKeys(s, cluster);
      if (eruption) {
        const targets = cells(s)
          .sort((a, b) => Math.hypot(a.r - r, a.c - c) - Math.hypot(b.r - r, b.c - c))
          .map((b) => key(b.r, b.c));
        target(targets, 24 + Math.min(24, s.wave));
        s.offset = Math.max(0, s.offset - (hasMutation(s, "timefracture") ? 80 : 35));
        if (s.boss && hasMutation(s, "timefracture")) s.boss.countdown += 4;
        addAmmo(s, "split", 2);
        reactionEvents.push({ kind: "bomb", r, c, depth: 1 });
      }
      if (cat && volley.length >= 4) {
        for (const t of volley) {
          const j = key(...t.slot);
          strike(j);
          target(adjacentKeys(s, [j]), 4);
        }
      }
      if (
        cat &&
        (calamity === "singularity" || hasMutation(s, "gravitymouth")) &&
        cluster.size >= 4
      )
        target(
          cells(s)
            .sort((a, b) => b.r - a.r)
            .map((b) => key(b.r, b.c)),
          10
        );
      target(
        around.filter((j) => s.board[j]?.type === "stone"),
        around.length
      );
      const beforeFire = struck.size;
      target(
        around,
        s.fightRules && matchSize < 5 && s.streak % 3 && !s.firstPower
          ? Math.min(2, rank(s, "fire") * 2)
          : s.encounterRules && rank(s, "fire")
            ? rank(s, "fire") + 1
            : rank(s, "fire") * 2
      );
      if (introV3 && s.introPower === "fire") introPowerHit += struck.size - beforeFire;
      if (special === "bomb") {
        target(around, 6);
        target(adjacentKeys(s, around), sig ? 14 : 8);
      }
      for (const t of volley.slice(1).filter((t) => t.mechanismAmmo === "bomb")) {
        const j = key(...t.slot),
          ring = adjacentKeys(s, [j]);
        strike(j);
        target(ring, 6);
        target(adjacentKeys(s, ring), 8);
      }
      if (special === "pierce")
        target(
          cells(s)
            .filter((b) => b.c === c || (sig && Math.abs(b.c - c) <= 1))
            .map((b) => key(b.r, b.c)),
          sig ? 18 : 10,
          path
        );
      if (special === "split")
        target(
          cells(s)
            .filter((b) => Math.abs(b.r - r) <= 1)
            .sort((a, b) => Math.abs(a.c - c) - Math.abs(b.c - c))
            .map((b) => key(b.r, b.c)),
          sig ? 12 : 6
        );
      if (special === "homing")
        target(
          cells(s)
            .filter((b) => b.color === v)
            .map((b) => key(b.r, b.c)),
          sig ? 8 : 3
        );
      if (sig && s.hero === "nyx")
        target(
          cells(s)
            .sort((a, b) => Math.hypot(b.r - r, b.c - c) - Math.hypot(a.r - r, a.c - c))
            .map((b) => key(b.r, b.c)),
          10
        );
      const same = cells(s)
        .filter((b) => b.color === v)
        .sort((a, b) => Math.hypot(a.r - r, a.c - c) - Math.hypot(b.r - r, b.c - c))
        .map((b) => key(b.r, b.c)); // A long arc needs a large group or a bank, giving Conductor and
      // Switchback different routes to the same lightning chain.
      target(
        same,
        s.fightRules && !path.banks && matchSize < 5
          ? Math.min(1, rank(s, "storm"))
          : rank(s, "storm")
      );
      const low = cells(s)
        .sort((a, b) => b.r - a.r || a.c - b.c)
        .map((b) => key(b.r, b.c));
      if (s.openingRules === 1 && matchSize === 3 && rank(s, "focus"))
        target(
          around.filter((j) => s.board[j].r < r).sort((a, b) => s.board[a].r - s.board[b].r),
          rank(s, "focus")
        );
      if (s.progression?.deep && matched) {
        const pools = {
          near: around,
          ring: adjacentKeys(s, around),
          same,
          low,
          chain: same.slice().sort((a, b) => s.board[a].r - s.board[b].r),
          echo: low.filter((j) => s.board[j].c === 8 - (s.board[j].r % 2) - c),
          shell: low.filter((j) => ["armor", "seal", "chain", "ice"].includes(s.board[j].type)),
          thaw: low.filter((j) => s.board[j].type === "ice"),
          void: low.slice().reverse(),
          sides: low.filter((j) => s.board[j].c === 0 || s.board[j].c === 8 - (s.board[j].r % 2)),
        };
        const event = {
          matched:
            s.styleRules === 1 && s.expeditionTactics === 1 ? matchSize : matchSize || matched,
          banks: path.banks,
          special,
          cracked: cracked || Number(!!cxt.cut),
          row: r,
        };
        if (s.progression.mastery) M.strike(s, event, pools, target, struck, c);
        T.volley(s, event, pools, target, struck);
        if (s.training)
          I.strikes(
            s,
            { ...pools, struck, cracked: event.cracked },
            target,
            event.matched,
            path.banks,
            path.wild,
            special,
            {
              companionFx,
              launcherFx,
            }
          );
      }
      if (path.banks) {
        const beforeBank = struck.size;
        target(around, rank(s, "bank"));
        if (introV3 && s.introPower === "bank") introPowerHit += struck.size - beforeBank;
      }
      if (cluster.size >= 5)
        target(adjacentKeys(s, around), rank(s, "void") * 2 + rank(s, "eclipse") * 4);
      if (s.streak % 3 === 0) {
        const bloom = rank(s, "combo"),
          familiar = rank(s, "familiar") * 2;
        if (s.expeditionTactics === 1 && (bloom || familiar)) {
          // The third shot steers Bloom toward the low edge of its lane.
          // Familiar still clears the lowest remaining bubbles across the board.
          const lane = low.filter((j) => Math.floor(s.board[j].c / 3) === Math.floor(c / 3));
          target(
            [...lane, ...low.filter((j) => Math.floor(s.board[j].c / 3) !== Math.floor(c / 3))],
            bloom
          );
          if (familiar) {
            // A Familiar should never spend a hit on a bubble already falling.
            const anchored = component(
              s,
              low.filter((j) => World.anchored(s, s.board[j], gone)),
              (b) => !gone.has(key(b.r, b.c))
            );
            const live = low.filter((j) => anchored.has(j) && !struck.has(j));
            const cut =
              heroInnate(s) === "moss" && familiar >= 2 && anchored.size === live.length
                ? hangingSupports(s, new Set(live), around, r)
                : [];
            target(cut, cut.length);
            target(live, familiar - cut.length);
          }
        } else target(low, bloom + familiar);
      }
      if (s.styleRules === 1 && matchSize >= 5 && rank(s, "flare")) {
        // Climb the two diagonals above the impact on the staggered board.
        const rays = [[], []],
          origin = 2 * c + (r % 2);
        for (let row = r - 1; row >= 0; row--)
          for (const i of [0, 1]) {
            const j = key(row, (origin + (i ? 1 : -1) * (r - row) - (row % 2)) / 2);
            if (s.board[j]) rays[i].push(j);
          }
        for (const ray of rays) target(ray, rank(s, "flare"));
      }
      if (s.fightRules && s.hero === "tansy" && [0, 1].includes(s.progression.path) && path.wild) {
        // Prism links rainbow pockets, Catalyst detonates planted charges.
        if (s.progression.path === 0)
          target(
            low.filter((k) => s.board[k].type === "prism"),
            2
          );
        else {
          const charge = low.find((k) => s.board[k].type === "charge" && !struck.has(k));
          if (charge) strike(charge);
          else target(same.slice().reverse(), 2);
        }
      }
      if (s.fightRules) {
        // An enabler should work without waiting for a second lucky draft.
        const seedType = (kind, count) => {
          const stock = low.filter(
            (j) => !struck.has(j) && !s.board[j].goal && s.board[j].type === "normal"
          );
          for (const j of stock.slice(0, count)) s.board[j].type = kind;
        };
        if (rank(s, "blastsmith") && matchSize === 3 && !cells(s).some((b) => b.type === "bomb"))
          seedType("bomb", 1);
        if (rank(s, "firefly") && s.streak === 2 && !cells(s).some((b) => b.type === "charge"))
          seedType("charge", rank(s, "firefly"));
        if (s.boss && rank(s, "magma"))
          target(
            low.filter((j) => ["chain", "seal"].includes(s.board[j].type)),
            rank(s, "magma")
          );
        if (
          rank(s, "darkmatter") &&
          matchSize >= 5 &&
          !low.some((j) => !struck.has(j) && ["armor", "ice"].includes(s.board[j].type))
        )
          target(
            low
              .slice()
              .reverse()
              .filter((j) => s.board[j].c === c),
            rank(s, "darkmatter")
          );
        if (rank(s, "glacierstep") && s.streak % 3 === 0 && s.shots === 0)
          flowLift(s, rank(s, "glacierstep") * 8);
        // Turn score and shop income into usable effects after the last shop.
        if (s.boss && matchSize === 3 && rank(s, "precision"))
          target(
            low.filter((j) => s.board[j].goal),
            rank(s, "precision")
          );
        if (s.boss && rank(s, "mint") && s.streak % 3 === 0) addAmmo(s, "rainbow");
        if (s.boss && rank(s, "patron") && !s.boss.patron) {
          s.boss.patron = true;
          addAmmo(s, "pierce", rank(s, "patron"));
        }
        if (rank(s, "icepick") && matchSize === 3)
          target(
            low.filter((j) => s.board[j].type === "ice" || s.board[j].type === "armor"),
            1
          );
        if (rank(s, "wintercrown") && (cracked || cxt.cut)) {
          // A fracture travels out from the cut column to adjacent ones.
          target(
            low.filter((j) => Math.abs(s.board[j].c - c) === 1),
            5
          );
        }
        if (rank(s, "moonprism") && matchSize === 3) {
          const twin = low.find(
            (j) =>
              !struck.has(j) &&
              !s.board[j].goal &&
              s.board[j].type === "normal" &&
              s.board[j].c === 8 - (s.board[j].r % 2) - c
          );
          if (twin) s.board[twin].type = "prism";
        }
      }
      if (
        s.encounterRules &&
        rank(s, "glacier") &&
        (matchSize >= 5 || (s.fightRules && matchSize === 3))
      ) {
        const shelf = low.find((j) => !struck.has(j) && s.board[j].r < r);
        if (shelf)
          target(
            low.filter((j) => s.board[j].r === s.board[shelf].r),
            4
          );
      }
      if (rank(s, "inferno")) {
        if (!s.encounterRules) target(adjacentKeys(s, around), 6);
        else if (matchSize >= 5 || s.streak % 3 === 0) target(adjacentKeys(s, around), 6);
      }
      if (rank(s, "tempest")) {
        if (!s.encounterRules) target(low, 4);
        else if (
          s.rulesVersion >= 2
            ? (path.banks && s.streak >= 2) || matchSize >= 5
            : path.banks || matchSize >= 5
        ) {
          for (const color of new Set(cells(s).map((b) => b.color)))
            if (color !== v)
              target(
                low.filter((j) => s.board[j].color === color),
                1
              );
        }
      }
      if (rank(s, "firestorm")) {
        if (!s.encounterRules) target(adjacentKeys(s, [...gone]), 7);
        else if (s.rulesVersion >= 2 ? s.streak >= 3 || matchSize >= 5 : s.streak % 2 === 0)
          target(adjacentKeys(s, [...gone]), 7);
      }
      if (rank(s, "starfall") && path.banks) {
        if (s.fightRules && path.banks >= 2) target(low.slice().reverse(), 4);
        target(low, s.encounterRules && path.banks === 1 ? 3 : 5);
      }
      for (const e of mods)
        if (e.op === "strike" && active(e, cxt)) target(selection(s, e, cxt, cluster, around), e.n);
      if (heroInnate(s) === "ember" && s.streak % 3 === 0) target(adjacentKeys(s, around), 5);
      if (heroInnate(s) === "volt" && path.banks) target(same, 2);
      if (heroInnate(s) === "nyx" && cluster.size >= 5) target(low, 3);
      if (rank(s, "legend_phoenix") && s.streak % 3 === 0) target(adjacentKeys(s, around), 18);
      if (rank(s, "legend_thunder")) target(same, cluster.size + 3);
      if (rank(s, "legend_gravity") && path.banks)
        target(
          cells(s)
            .filter((b) => b.r <= r && Math.abs(b.c - c) <= 1)
            .map((b) => key(b.r, b.c)),
          8
        );
      if (rank(s, "legend_mirror") && path.banks)
        target(
          cells(s)
            .filter((b) => Math.abs(b.c - (8 - (b.r % 2) - c)) <= 1 && Math.abs(b.r - r) <= 2)
            .map((b) => key(b.r, b.c)),
          9
        );
      if (sig && perkEffects("spark", perk(s, "spark")).splash) target(adjacentKeys(s, around), 6);
      const intentional = s.streak >= 2 || cluster.size >= 4 || path.banks > 0;
      if (archetypeRank(s, "pyro") >= 3 && intentional)
        for (const j of around) {
          const b = s.board[j];
          if (b && !struck.has(j) && b.type === "normal") b.type = "bomb";
        }
      if (archetypeRank(s, "volt") >= 3 && intentional)
        for (const j of around) {
          const b = s.board[j];
          if (b && !struck.has(j) && b.type === "normal" && b.color === v) {
            b.type = "charge";
            strike(j);
          }
        }
      if (archetypeRank(s, "prism") >= 3)
        for (const j of around.slice(0, 3)) {
          const b = s.board[j];
          if (b && !struck.has(j) && b.type === "normal") b.type = "prism";
        }
      if (archetypeRank(s, "gravity") >= 3) {
        for (const j of around) {
          const b = s.board[j];
          if (b && !struck.has(j) && b.type === "ice") {
            b.type = "normal";
            strike(j);
          }
        }
        if (cluster.size >= 5)
          target(
            low.filter((j) => !cluster.has(j)),
            4
          );
      }
      if (archetypeRank(s, "fortune") >= 3 && s.streak % 3 === 0)
        for (const j of around.slice(0, 2)) {
          const b = s.board[j];
          if (b && !struck.has(j) && b.type === "normal" && !b.goal) b.type = "coin";
        }
      const petTier = s.training?.companion || 0;
      if (s.companion === "moth" && s.streak % 3 === 0) {
        const b = low
          .map((j) => s.board[j])
          .find((b) => b && !b.goal && b.type === "normal" && !struck.has(key(b.r, b.c)));
        if (b) {
          b.type = "bomb";
          companionAction = "Wick lights a bubble";
          companionFx.push({
            id: "moth",
            tier: petTier,
            kind: petTier >= 3 ? "solar" : "lantern",
            targets: [{ r: b.r, c: b.c }],
          });
        }
      }
      if (s.companion === "frostling" && path.banks) {
        const b = low
          .map((j) => s.board[j])
          .find(
            (b) => b && !b.goal && ["armor", "ice"].includes(b.type) && !struck.has(key(b.r, b.c))
          );
        if (b) {
          b.type = "normal";
          companionAction = "Flurry thaws a shell";
          companionFx.push({
            id: "frostling",
            tier: petTier,
            kind: "frost",
            targets: [{ r: b.r, c: b.c }],
          });
        }
      }
      if (s.companion === "orbitling" && cluster.size >= 5) {
        const list = low.filter((j) => !struck.has(j));
        if (list.length) {
          const hitB = s.board[list[0]];
          target(list, 1);
          companionAction = "Dot pulls a bubble";
          if (hitB)
            companionFx.push({
              id: "orbitling",
              tier: petTier,
              kind: petTier >= 3 ? "vortex" : "orbit",
              targets: [{ r: hitB.r, c: hitB.c }],
            });
        }
      }
      if (rank(s, "legend_nova") && s.streak % (s.encounterRules ? 4 : 6) === 0)
        target(
          cells(s)
            .sort((a, b) => Math.hypot(a.r - r, a.c - c) - Math.hypot(b.r - r, b.c - c))
            .map((b) => key(b.r, b.c)),
          24
        );
      // One extra adjacent normal bubble per hot match, never during precision cleanup or a duel.
      if (
        s.momentum === 10 &&
        matched &&
        ((s.finaleRules === 1 && flowExpedition(s) && expeditionSupply(s)) ||
          (introV3 && s.wave === 4 && s.introFeedRemaining > 0))
      ) {
        const hot = around.find(
          (j) => !struck.has(j) && s.board[j]?.type === "normal" && !s.board[j].goal
        );
        if (hot) {
          strike(hot);
          reactionEvents.push({ kind: "frenzy", r: s.board[hot].r, c: s.board[hot].c, depth: 1 });
        }
      }
      if (routeSpecific && s.expeditionTactics === 1 && !s.styleRules)
        for (const j of guardianResponse(s, sources, struck, gone)) strike(j);
      // A board cell is struck at most once per shot; each queued reaction has an explicit propagation depth.
      // Resolve drop strikes once, after reactions disconnect bubbles but before
      // removing them. Only attached targets can be hit. Their reactions join
      // this queue and cannot trigger a second payout.
      let dropStrike = mods.some((e) => e.op === "strike" && e.when === "drop");
      for (let i = 0; i < queue.length || dropStrike; i++) {
        if (i === queue.length) {
          dropStrike = false;
          const live = cells(s).filter((b) => !gone.has(key(b.r, b.c)));
          const held = component(
            s,
            live.filter((b) => World.anchored(s, b, gone)).map((b) => key(b.r, b.c)),
            (b) => !gone.has(key(b.r, b.c))
          );
          const preview = { ...cxt, dropped: live.length - held.size };
          for (const e of mods)
            if (e.op === "strike" && e.when === "drop" && active(e, preview))
              target(
                selection(s, e, preview, cluster, around).filter((k) => held.has(k)),
                e.n
              );
          if (i === queue.length) break;
        }
        const j = queue[i],
          b = s.board[j];
        depth = (depths.get(j) || 0) + 1;
        if (["bomb", "charge", "magnet", "prism", "stone"].includes(b.type))
          reactionEvents.push({ kind: b.type, r: b.r, c: b.c, depth });
        if (b.type === "bomb") {
          target(adjacentKeys(s, [j]), 6);
          if (hasMutation(s, "phoenixarmy")) target(adjacentKeys(s, adjacentKeys(s, [j])), 12);
        }
        if (s.event === "fireworks" || (s.overdrive >= 5 && b.type === "charge"))
          target(adjacentKeys(s, adjacentKeys(s, [j])), Math.min(8, 2 + s.chaosLevel));
        if (b.type === "charge")
          target(
            cells(s)
              .filter((t) => t.color === b.color)
              .map((t) => key(t.r, t.c)),
            rank(s, "legend_thunder") || calamity === "storm" || hasMutation(s, "stormcrown")
              ? cells(s).length
              : 3
          );
        if (b.type === "magnet")
          target(
            cells(s)
              .filter((t) => t.color === b.color && Math.hypot(t.r - b.r, t.c - b.c) <= 3)
              .sort((a, z) => Math.hypot(a.r - b.r, a.c - b.c) - Math.hypot(z.r - b.r, z.c - b.c))
              .map((t) => key(t.r, t.c)),
            6
          );
        if (b.type === "prism") {
          if (rank(s, "legend_prism")) target(adjacentKeys(s, [j]), 6);
          else if (s.encounterRules && s.hero === "tansy" && s.progression.path === 0)
            target(adjacentKeys(s, [j]), 3);
        }
        if (b.type === "coin" || b.goal === "treasure") {
          bonus += 35;
          s.gold += b.goal === "treasure" ? 5 : 2;
        }
        if (b.goal === "rescue") bonus += 25;
        if (b.type === "bomb" || b.type === "charge") {
          const ec = {
            ...cxt,
            event: b.type === "bomb" ? "bomb" : "charged",
            r: b.r,
            c: b.c,
            color: b.color,
          };
          for (const e of mods)
            if (e.op === "strike" && active(e, ec))
              target(selection(s, e, ec, [j], adjacentKeys(s, [j])), e.n);
        }
      }
      extra = gone.size - matched;
      for (const j of gone) {
        removed.push({ ...s.board[j], offset: s.offset, fall: false, depth: depths.get(j) || 0 });
        delete s.board[j];
      }
      const anchored = component(
        s,
        cells(s)
          .filter((b) => World.anchored(s, b, gone))
          .map((b) => key(b.r, b.c)),
        () => true
      );
      for (const j of Object.keys(s.board))
        if (!anchored.has(j)) {
          removed.push({
            ...s.board[j],
            offset: s.offset,
            fall: true,
            depth: Math.max(1, ...depths.values()) + 1,
          });
          if (s.board[j].type === "coin" || s.board[j].goal === "treasure") {
            bonus += 35;
            s.gold += s.board[j].goal === "treasure" ? 5 : 2;
          }
          if (s.board[j].goal === "rescue") bonus += 25;
          delete s.board[j];
          dropped++;
        }
      if (heroInnate(s) === "lumi" && s.streak % 3 === 0) {
        // With no misses to recover, spend the same beat on the next arrival.
        // Never cancel or postpone a telegraphed attack.
        if (s.shots > 0) s.shots--;
        else if (s.expeditionTactics === 1 && flowExpedition(s) && expeditionSupply(s))
          flowLift(s, 8);
        else if (
          s.expeditionTactics === 1 &&
          s.boss?.countdown > 1 &&
          [...sources.keys()].some((j) => s.board[j]?.guardRole)
        )
          s.boss.countdown++;
      }
      if (heroInnate(s) === "moss" && dropped >= 3) addAmmo(s, "homing");
      if (s.companion === "wisp" && dropped >= 3) {
        addAmmo(s, "rainbow");
        companionAction = "Spriglet finds rainbow ammo";
        companionFx.push({
          id: "wisp",
          tier: s.training?.companion || 0,
          kind: "prism",
          targets: [],
        });
      }
      if (rank(s, "legend_time") && cluster.size >= 5) s.shots = Math.max(0, s.shots - 2);
      if (rank(s, "legend_familiar") && dropped >= 4) {
        addAmmo(s, "homing");
        addAmmo(s, "rainbow");
      }
      if (dropped >= 4) flowLift(s, rank(s, "anchor") * 8);
      if (coreExpedition(s) && dropped >= 5) {
        const reward = legendExpedition(s) ? cascadeReward(dropped) : { misses: 1, lift: 8 },
          beforeMiss = s.shots,
          beforeOffset = s.offset;
        s.shots = Math.max(0, s.shots - reward.misses);
        if (!s.boss) flowLift(s, reward.lift);
        else if (legendExpedition(s) && reward.tier >= 3)
          s.offset = Math.max(0, s.offset - Math.min(8, reward.lift));
        cascadeRelief = {
          missesRecovered: beforeMiss - s.shots,
          ceilingLift: beforeOffset - s.offset,
        };
      }
      if (s.openingRules === 1) {
        if (dropped >= 3 && rank(s, "treasure"))
          s.gold += Math.floor(dropped / 3) * rank(s, "treasure");
        if (matchSize >= 6 && rank(s, "jackpot"))
          applyValue(s, { op: "transmute", target: "coin", n: rank(s, "jackpot") }, cxt);
      }
      if (
        s.styleRules === 1 &&
        rank(s, "prospect") &&
        v === "gold" &&
        !cells(s).some((b) => b.type === "coin")
      )
        applyValue(s, { op: "transmute", target: "coin", n: 1 }, cxt);
      if (s.encounterRules) {
        // Coin builds can convert precise matches into ammo, including in
        // the last duel when there is no merchant left to spend gold at.
        if (matchSize === 3 && rank(s, "mint") && rank(s, "precision")) addAmmo(s, "pierce");
        if (rank(s, "victory") && s.boss && removed.some((b) => b.goal === "seals"))
          s.shots = Math.max(0, s.shots - rank(s, "victory"));
        if (rank(s, "icepick") && rank(s, "shell") && cracked === 0 && matchSize === 3)
          flowLift(s, 8);
        if (rank(s, "wintercrown") && (cracked || cxt.cut)) flowLift(s, 16);
        if (rank(s, "blackstar") && dropped >= 4) addAmmo(s, "bomb");
        if (rank(s, "goldenempire") && dropped >= 4) addAmmo(s, "rainbow");
      }
      if (rank(s, "glacier") && cluster.size >= 5) flowLift(s, 18);
      points =
        (matched + extra) * 10 +
        dropped * (20 + rank(s, "treasure") * 5) +
        s.streak * 5 +
        matched * rank(s, "focus") * 3 +
        (path.banks ? rank(s, "bank") * 25 : 0) +
        bonus +
        cracked * 3;
      cxt.dropped = dropped;
      cxt.points = points;
      s.gold += Math.floor((matched + extra + dropped) / 6);
      for (const e of mods) if (e.op !== "strike" && active(e, cxt)) applyValue(s, e, cxt);
      points = cxt.points;
      const total = matched + extra + dropped;
      s.maxCascade = Math.max(s.maxCascade, total);
      if (cat) {
        cat.chainRecord = Math.max(cat.chainRecord, total);
        cat.energy = Math.min(12, cat.energy + Math.max(1, Math.floor(total / 3)));
        cat.eruptionReady = cat.energy >= 12;
      }
      if (s.mode === "popocalypse" && s.wave >= 2) {
        s.overdrive = Math.min(12, s.overdrive + Math.floor(total / 5));
        points = Math.floor(
          points * (1 + s.chaosLevel * 0.2 + s.overdrive * 0.12 + (s.event === "gold" ? 0.75 : 0))
        );
        if (total >= 5) addAmmo(s, ammoTypes[(s.totalShots + s.wave) % ammoTypes.length].id);
        if (s.overdrive >= 10) {
          addAmmo(s, "bomb", 2);
          s.offset = Math.max(0, s.offset - 20);
          s.overdrive = 3;
        }
      } else if (
        !standardMode(s.mode) &&
        total >= 7 &&
        !(s.guardianAmmoRules === 1 && objectiveState(s) && special)
      )
        addAmmo(s, ammoTypes[(s.totalShots + s.wave) % ammoTypes.length].id);
      if (s.modifier === "bank" && path.banks) addAmmo(s, "split");
      s.score += points;
      s.clears += total;
    } else {
      s.streak = 0;
      const hit = path.contact && s.board[key(path.contact.r, path.contact.c)];
      if (hit?.type === "stone") {
        hit.type = "normal";
        cracked++;
        points = 3;
        s.score += 3;
        reactionEvents.push({ kind: "crack", r: hit.r, c: hit.c, depth: 0 });
      }
      if (!cracked && !mechanismHits.some((h) => h.id === "thaw" && h.targets.length)) s.shots++;
      for (const e of mods) if (e.op !== "strike" && active(e, cxt)) applyValue(s, e, cxt);
    }
    if (s.relics.includes("guardian_stormpylon") && reactionEvents.some((v) => v.kind === "charge"))
      addAmmo(s, "pierce");
    if (s.relics.includes("guardian_voidprism") && new Set(removed.map((b) => b.color)).size >= 3)
      addAmmo(s, "bomb");
    const anchorBonuses = [];
    for (const b of removed) {
      if (b.anchorBonus === "gold") {
        s.gold += 6;
        anchorBonuses.push({ kind: "gold", r: b.r, c: b.c });
        reactionEvents.push({ kind: "gold-anchor", r: b.r, c: b.c, depth: 1 });
      } else if (b.anchorBonus === "prism") {
        addAmmo(s, "rainbow");
        anchorBonuses.push({ kind: "prism", r: b.r, c: b.c });
        reactionEvents.push({ kind: "prism-anchor", r: b.r, c: b.c, depth: 1 });
      }
    }
    const wardDamage = s.boss ? removed.filter((b) => b.goal === "seals").length : 0;
    goalProgress(s, removed);
    s.last = {
      wardDamage,
      matched,
      ...((matchSize || (s.styleRules === 1 && s.expeditionTactics === 1)) && matchSize !== matched
        ? { matchSize }
        : {}),
      dropped,
      extra,
      points,
      banks: path.banks,
      cracked,
      removed,
      attack: "",
      special,
      signature: sig,
      reactions: reactionEvents,
      chainDepth: Math.max(0, ...depths.values()),
      eruption,
      mechanismHits,
      companionAction,
      ...(companionFx.length ? { companionFx } : {}),
      ...(launcherFx.length ? { launcherFx } : {}),
      ...(anchorBonuses.length ? { anchorBonuses } : {}),
      projectiles: volley.map((t) => ({
        slot: t.slot,
        color: t.color,
        banks: t.banks,
        source: t.source || "launcher",
      })),
      ...(routeSpecific ? { guardianRouteHits } : {}),
      ...(cxt.response ? { guardianMove: cxt.response } : {}),
      ...(cxt.cut ? { cut: true } : {}),
    };
    if (ring || riposte || bonusHits.length) s.last.bonusHits = bonusHits;
    if (s.curse === "crownthorn" && dropped >= 4) s.gold += 6;
    if (s.adventureRules && !matched && !special && primaryGroup.size === 2) s.last.nearMiss = true;
    if (ring) {
      const [pet, ammo] = Shots.partners[s.hero];
      if (pet === s.companion && (s.ammo[ammo] || 0) < 9) {
        addAmmo(s, ammo);
        s.last.partnerAmmo = ammo;
      }
      delete ring.ring;
    }
    Shots.settleRing(s, ring);
    objectiveAfterShot(s, s.last);
    if (s.boss?.move)
      Moves.resolveMove(
        s,
        {
          slot: path.slot,
          color: v,
          banks: path.banks,
          wall: path.banks ? (path.bankPoints[0].x < OX ? 0 : 1) : null,
          size: sources.has(k) ? primaryGroup.size : 0,
          misses: missesBefore,
          matched: new Set(sources.keys()),
          cracks: reactionEvents.filter((e) => e.kind === "crack"),
        },
        moveTools(s)
      );
    if (
      s.heroFeatRules === 1 &&
      earnedFeat(s.hero, s.last, { streak: s.streak, misses: missesBefore })
    ) {
      s.heroFeats = (s.heroFeats || 0) + 1;
      s.last.heroFeat = s.hero;
      if (s.signatureUnlocked && !sig) s.energy = Math.min(signatureCost(s), s.energy + 1);
    }
    if (legendExpedition(s) || [2, 3].includes(s.introRules)) {
      const cascade = cascadeReward(dropped);
      s.bestDrop = Math.max(s.bestDrop || 0, dropped);
      if (cascade.tier)
        s.last.cascade = {
          ...cascade,
          dropped,
          ...(cascadeRelief || { missesRecovered: 0, ceilingLift: 0 }),
        };
    }
    if (s.opening)
      s.introRestored = (s.introRestored || 0) + removed.filter((b) => !b.launched).length;
    if (introV3) {
      resolveMomentum(s, s.last);
      s.introRestored = (s.introRestored || 0) + removed.filter((b) => !b.launched).length;
      if (s.introPower === "wild" && path.wild && path.color !== originalAmmo && matched > 0)
        introPowerHit = 1;
      if (introPowerHit) s.last.introPower = { id: s.introPower, hits: introPowerHit };
      if (introFeedDue(s)) {
        s.shots = 0;
        s.last.rowArrival = { ...insertRows(s, incoming), reason: "intro-feed" };
        s.introFeedRemaining--;
        s.introFeedAt = s.encounterShots + 4;
      }
      if (s.wave === 4) bankFinish(s, s.last);
    }
    if (s.progression?.mastery && s.shots > missesBefore) M.protect(s, s.last);
    if (
      s.training &&
      s.shots > missesBefore &&
      (I.gift(s, "lumi") ||
        (s.launcher === "icewind" && s.training.launcher && I.once(s, "iceGuard")))
    ) {
      s.shots = missesBefore;
      s.last.missProtected = true;
    }
    if (path.banks && sources.has(k) && dropped >= 3) s.bankDrops = (s.bankDrops || 0) + 1;
    if (matched && s.heroSkills?.tempo && s.streak > 0 && s.streak % 3 === 0) {
      s.shots = Math.max(0, s.shots - 1);
      flowLift(s, s.heroSkills.tempo * 4);
    }
    if (s.training) I.afterShot(s, matchSize || matched, path.wild, addAmmo, flowLift);
    if (coreExpedition(s)) {
      s.stageBest = Math.max(s.stageBest || 0, removed.length);
      if (flowExpedition(s)) {
        s.flowPlaced += volley.length; // Give a threatened board a chance to cut a low branch. The visible
        // feed clock gains a shot, with the same two-shot cap as control effects.
        if (
          s.styleRules === 1 &&
          !s.progression?.rank &&
          !s.boss &&
          s.route !== "elite" &&
          expeditionSupply(s) &&
          s.encounterShots >= s.feedAt &&
          s.flowDelay < 2 &&
          cells(s).some((b) => center(b.r + 2, b.c, s.offset).y + R >= DANGER - ROW)
        ) {
          flowLift(s, 8);
        }
        if (
          s.encounterRules &&
          !s.progression.rank &&
          s.world >= 3 &&
          s.route !== "elite" &&
          expeditionSupply(s) &&
          !matched &&
          !cracked &&
          s.shots === 2 &&
          s.flowDelay < 2
        )
          flowLift(s, 8);
        const reason = flowDue(s);
        if (reason && !holdRows(s, reason)) {
          s.shots = 0;
          s.last.rowArrival = { ...insertRows(s, incoming), reason };
        }
      } else if (!cells(s).length && expeditionSupply(s)) {
        s.shots = 0;
        s.last.rowArrival = insertRows(s, incoming);
      }
    }
    if (s.finaleRules === 1 && coreExpedition(s)) {
      resolveMomentum(s, s.last);
      if (flowExpedition(s)) bankFinish(s, s.last);
      if (s.progression) {
        if (s.progression.deep) T.reward(s, s.last, addAmmo);
        else familyEffects(s, s.last, addAmmo);
        if (s.progression.mastery) M.resolve(s, s.last, addAmmo);
        if (s.last.finish && s.route === "treasury") {
          s.gold += s.last.finish.gold;
          s.last.vaultGold = s.last.finish.gold;
        }
      }
    }
    // The canopy opens when its last root falls. The dragon takes
    // flight when a flank collapses. Golem sheds its broken outer gears.
    if (
      s.encounterRules &&
      s.fightRules &&
      s.boss?.stage === 1 &&
      s.boss.stages === 2 &&
      wardDamage
    ) {
      const guards = cells(s).filter((b) => b.guardRole);
      if (
        (s.boss.id === "thorn" && !guards.some((b) => b.guardRole === "root")) ||
        (s.boss.id === "dragon" &&
          guards.length <= 3 &&
          new Set(guards.map((b) => b.guardBand)).size <= 2) ||
        (s.boss.id === "golem" && new Set(guards.map((b) => b.guardBand)).size <= 1)
      )
        s.goal.done = s.goal.target;
    }
    if (goalComplete(s)) {
      if (s.boss?.stages && s.boss.stage < s.boss.stages) {
        s.score += 75 * s.boss.stage;
        s.gold += 3;
        s.last.stageCleared = s.boss.stage;
        const result = s.last;
        if (s.boss.move) nextMovePhase(s);
        else if (s.boss.chunked) exposeGuardianCore(s);
        else stageGuardian(s);
        const delay = s.coreDelay ?? (s.training && perk(s, "ward") === 5 ? 2 : 0);
        if (delay) {
          s.boss.countdown += delay;
          prepareDuelWarning(s);
        }
        s.last = result;
        return result;
      }
      if (s.boss) {
        s.bossWins++;
        s.score += 250;
        if (s.progression?.prep === "reserve") s.score += 250;
        if (nextGuardian(s)) return s.last;
        s.last.bossDefeated = true;
      }
      s.score += 100 * s.wave;
      s.gold += 8 + (s.boss ? 10 : 0);
      const clearCtx = { ...cxt, points: 0, event: s.boss ? "bossClear" : "clear" };
      for (const e of mods)
        if (e.op !== "strike" && active(e, clearCtx)) applyValue(s, e, clearCtx);
      s.score += clearCtx.points;
      recordExpeditionStage(s);
      const result = s.last;
      if (s.mode === "intro" && s.wave < 5) {
        if (s.wave === 3 && s.introRules !== 2) draft(s);
        else s.phase = "intro-next";
        return result;
      }
      if (s.mode === "expedition" && (s.section || 1) < sectionCount(s)) {
        s.last.sectionCleared = s.section || 1;
        s.phase = "board-next";
        return result;
      }
      if (coreExpedition(s) && s.wave < guardianWave(s)) {
        if (s.route === "elite") {
          if (s.training && perkEffects("fortune", perk(s, "fortune")).elite && I.once(s, "purse"))
            s.gold += perkEffects("fortune", perk(s, "fortune")).elite;
          if (s.rulesVersion >= 2 && s.fate) {
            s.fate.bonusMult = Math.round((s.fate.bonusMult + 0.15) * 100) / 100;
            s.fate.taken.push("elite:" + s.wave);
          }
          const prize = s.progression?.prize;
          if (prize && coreDraftEligible(s, prize)) {
            s.build[prize] = rank(s, prize) + 1;
            s.last.prize = prize;
            evolve(s);
            s.progression.ledger.push({ kind: "elite", id: prize, wave: s.wave });
          }
          const id = randomRelics(s, 1)[0];
          if (id) {
            s.relics.push(id);
            s.last.eliteRelic = id;
          }
        }
        draft(s);
        return result;
      }
      if (s.mode === "expedition" && s.wave < (s.campaign ? 3 : guardianWave(s))) {
        if (s.boss || s.wave === 2 || s.wave === 4) {
          s.checkpointRelics = s.boss || s.route === "elite" ? randomRelics(s, 2) : [];
          draft(s);
        } else s.phase = "board-next";
        return result;
      }
      if (s.mode === "popocalypse") {
        if (s.wave % 3 === 0) mutationReward(s);
        else {
          if (s.boss) s.checkpointRelics = randomRelics(s, 2);
          draft(s);
        }
        return result;
      }
      if (
        ((s.mode === "expedition" || s.mode === "daily" || s.mode === "daily-modifier") &&
          s.wave >= (s.campaign ? 3 : guardianWave(s))) ||
        (s.mode === "intro" && s.wave >= 5)
      )
        s.phase = "won";
      else if (
        ((s.routes || s.mode === "daily" || s.mode === "daily-modifier") &&
          (s.boss || s.route === "elite")) ||
        (s.mode === "popocalypse" && (s.boss || (s.wave >= 4 && s.wave % 2 === 0)))
      )
        offerRelic(s, "draft");
      else if (apocalypse(s) && s.wave % 3 === 0) mutationReward(s);
      else draft(s);
      return result;
    }
    if (flowExpedition(s) && !expeditionSupply(s) && (matched || cracked || extra || dropped))
      s.shots = Math.max(0, s.shots - 1);
    if (
      s.encounterRules &&
      !s.progression.rank &&
      flowExpedition(s) &&
      !expeditionSupply(s) &&
      cells(s).length <= 6 &&
      s.shots >= limit(s) + 2 &&
      !s.tailRescue
    ) {
      s.tailRescue = true;
      s.shots -= 2;
      const next = cells(s).sort((a, b) => b.r - a.r)[0];
      if (next && !next.goal && next.type === "normal") next.type = "prism";
    }
    if (flowExpedition(s) && !expeditionSupply(s) && s.shots >= limit(s) + 2) {
      s.phase = "lost";
      s.last.pressureLoss = true;
      return s.last;
    }
    if (
      !flowExpedition(s) &&
      !s.last.rowArrival &&
      (s.shots >= limit(s) ||
        (expeditionSupply(s) && s.encounterShots >= (s.feedAt || feedInterval(s))))
    ) {
      s.shots = 0;
      if (s.boss?.chunked || (introV3 && s.wave === 4 && !incoming.length)) {
        s.offset += ROW - (s.styleRules === 1 ? 3 * rank(s, "deepfreeze") : 0);
        s.last.ceilingDrop = true;
      } else {
        s.last.rowArrival = insertRows(s, incoming);
        if (introV3 && s.wave === 4 && s.last.rowArrival) {
          s.introFeedRemaining--;
          s.introFeedAt = s.encounterShots + 4;
        }
      }
    }
    s.motionChanges = [];
    s.last.formationShift = s.adventureRules
      ? World.move(s, neighbors)
      : !coreExpedition(s) && !s.boss?.move && !s.last.rowArrival && rotateBoard(s);
    if (s.mode === "popocalypse" && s.wave >= 2 && s.totalShots % 2 === 0)
      addAmmo(
        s,
        s.event === "prism" ? "rainbow" : ammoTypes[(s.totalShots + s.wave) % ammoTypes.length].id
      );
    if (
      s.boss?.move
        ? s.last.move.hit
        : s.boss && duel?.due && s.boss.countdown <= 1 && countersIntent(duel, s.last, s.streak)
    ) {
      s.boss.countdown = s.boss.move
        ? Moves.movePeriod(s, moveTools(s))
        : s.rulesVersion >= 2
          ? Math.max(2, duelPeriod(s))
          : duelPeriod(s) + 1;
      if (perk(s, "countercraft") || s.relics.includes("guardian_coolingcore"))
        s.offset = Math.max(
          0,
          s.offset -
            perkEffects("countercraft", perk(s, "countercraft")).lift -
            (s.relics.includes("guardian_coolingcore") ? 8 : 0)
        );
      s.boss.warningTargets = null;
      if (s.duelRules >= 3) delete s.boss.warningRule;
      if (
        s.training &&
        perkEffects("countercraft", perk(s, "countercraft")).pierce &&
        !s.duelCounters
      )
        addAmmo(s, "pierce");
      if (perk(s, "countercraft") >= 4)
        s.momentum = Math.min(
          10,
          (s.momentum || 0) + perkEffects("countercraft", perk(s, "countercraft")).momentum
        );
      s.duelCounters = (s.duelCounters || 0) + 1;
      s.last.counter = duel
        ? { id: duel.id, name: duel.name, rule: duel.rule }
        : { id: s.boss.id, name: s.last.move.note, rule: "move" };
      if (s.boss.move) {
        s.offset = Math.max(0, s.offset - ROW / 2);
        if (s.encounterRules && rank(s, "victory"))
          s.shots = Math.max(0, s.shots - rank(s, "victory"));
      }
      if (s.shotRules) s.boss.riposte = s.totalShots + 1;
      objectiveAfterCounter(s);
      if (s.progression?.mastery) M.interrupt(s);
      if (s.progression?.deep) T.reward(s, s.last, addAmmo, true);
    }
    if (introWarning && matched > 0) {
      s.boss.countdown = 4;
      s.last.counter = { id: "thorn-intro", name: "Vine surge", rule: "match" };
    }
    const beforeAttack =
      s.boss && s.boss.countdown <= 1
        ? new Map(cells(s).map((b) => [key(b.r, b.c), b.color + ":" + b.type]))
        : null;
    if (s.boss?.move) {
      const attack = Moves.moveAttack(s, moveTools(s));
      if (attack) {
        s.last.attack = attack.label;
        s.offset += Math.max(
          0,
          attack.push +
            attackPush(s) -
            perk(s, "resolve") +
            (["bell", "emberglass"].includes(s.curse) ? 24 : 0)
        );
      }
    } else s.last.attack = bossAttack(s, duel?.due ? duel : null, announced);
    if (s.last.attack && s.boss?.chunked && !s.boss.move) {
      // Manta already adds a row of depth with the gust. Don't charge the same space twice.
      const v2Bonus =
        s.adventureRules && s.boss.id === "manta" ? 0 : s.rulesVersion >= 2 ? 20 + s.world * 4 : 0;
      s.offset += attackPush(s);
      s.offset += s.boss.arcade
        ? arcadeGuardians[s.boss.id].push[s.boss.stage - 1] +
          s.world +
          v2Bonus -
          (s.encounterRules ? perk(s, "resolve") : 0) +
          (s.duelRules >= 2 ? 12 + 6 * (s.boss.stage - 1) : 0)
        : 12 + s.world * 2 + v2Bonus;
      if (s.rulesVersion >= 2) {
        const fortify = cells(s)
          .filter((b) => !b.goal && b.type === "normal")
          .sort((a, b) => b.r - a.r || a.c - b.c);
        if (s.shotRules) Shots.reinforce(s.boss, fortify);
        else for (const b of fortify.slice(0, 1 + (s.boss.stage || 1))) b.type = "armor";
        // Uncountered boss attacks regenerate up to 2 lost wards per phase so ignoring warnings hurts.
        if (s.goal?.kind === "seals" && s.goal.done > 0 && (s.boss.regen || 0) < 2) {
          const regenCell = cells(s)
            .filter((b) => !b.feature && !b.goal && b.r >= 1 && b.r <= 4)
            .sort((a, b) => a.r - b.r || Math.abs(a.c - 4) - Math.abs(b.c - 4))[0];
          if (regenCell) {
            regenCell.goal = "seals";
            regenCell.type = "seal";
            s.goal.target++;
            s.boss.regen = (s.boss.regen || 0) + 1;
          }
        }
      }
    }
    if (s.duelRules >= 2 && s.boss?.chunked && !s.boss.move) {
      const b = s.boss;
      const refined = s.guardianPressureRules === 1 && !!objectiveState(s),
        wardCracked =
          refined &&
          s.last.reactions.some(
            (v) => v.kind === "crack" && s.board[key(v.r, v.c)]?.goal === "seals"
          );
      b.pressure =
        wardDamage ||
        s.last.guardianObjective?.progress ||
        wardCracked ||
        ((!refined || s.shotRules) && s.last.counter)
          ? 0
          : (b.pressure || 0) + 1;
      if (b.pressure >= guardianPressureLimit(s)) {
        b.pressure = 0;
        s.offset += s.rulesVersion >= 2 ? (b.stage === 2 ? 42 : 32) : b.stage === 2 ? 30 : 22;
        s.last.guardianSurge = true;
      } else if (s.rulesVersion >= 2 && !s.last.counter && !s.last.attack && wardDamage < 2) {
        s.offset += (b.stage === 2 ? 11 : 7) + s.world * 4 + (standardGuard(s)?.drift || 0);
      }
    }
    if (!s.boss?.move) World.guardianTurn(s, neighbors);
    if (s.last.attack && beforeAttack)
      s.last.attackCells = cells(s)
        .filter((b) => beforeAttack.get(key(b.r, b.c)) !== b.color + ":" + b.type)
        .map((b) => ({ r: b.r, c: b.c, type: b.type, color: b.color }));
    // At the summit every shot costs space. Countering buys back a row.
    // Use the same descent, danger line and rescue rules as ordinary attacks.
    const descent = guardianDescent(s);
    if (
      s.encounterRules &&
      s.fightRules &&
      s.boss &&
      (s.paceRules ? descent : s.progression.rank >= 8)
    ) {
      const summit = s.progression.rank === 10;
      const step =
        ROW *
        (s.paceRules
          ? descent * (s.boss.aimed ? 0.6 : 1)
          : summit
            ? s.boss.aimed
              ? 2.5
              : 3.5
            : s.progression.rank === 9
              ? s.boss.aimed
                ? 2
                : 3
              : 0.5);
      delete s.boss.aimed;
      delete s.boss.lift;
      s.offset = Math.max(
        0,
        s.offset + (s.last.counter ? (s.progression.rank >= 8 ? -ROW : 0) : step)
      );
    }
    if (
      s.last.rowArrival?.overflow ||
      cells(s).some((b) => center(b.r, b.c, s.offset).y + R >= DANGER)
    ) {
      // A genuine descent, not a full board, blocked shot or exhausted miss budget.
      // Persist consumption before returning the result. Never recreate it on resume.
      const extent = Math.max(0, ...cells(s).map((b) => center(b.r, b.c, 0).y + R));
      if (
        s.mode === "expedition" &&
        !s.campaign &&
        s.secondWind === "ready" &&
        !s.last.rowArrival?.overflow &&
        s.offset > offsetBefore &&
        extent + offsetBefore < DANGER
      ) {
        const from = s.offset;
        s.offset = Math.max(0, Math.min(s.offset, DANGER - extent - ROW));
        s.secondWind = "spent";
        s.last.secondWind = { from, to: s.offset, lift: from - s.offset };
        s.shots = 0;
      } else {
        s.phase = "lost";
        return s.last;
      }
    }
    const available = new Set(cells(s).map((b) => b.color));
    if (cells(s).some((b) => b.type === "prism"))
      for (const c of COLORS.slice(0, worldOf(s).colors)) available.add(c);
    s.dryShots = matched || cracked ? 0 : (s.dryShots || 0) + 1;
    const opportunities = specialtyOpening(s) && s.totalShots === 1 ? new Set() : null;
    const surface = shotSurface(s, opportunities);
    if (flowExpedition(s)) {
      flowAmmo(s, surface, opportunities);
    } else if (s.mode === "intro") {
      s.current = surface.matches[s.next] > 0 ? s.next : drawSurfaceColor(s, surface, null, true);
      s.next = drawSurfaceColor(s, surface, s.current, true);
    } else {
      s.current =
        surface.counts[s.next] || (available.has(s.next) && !Object.keys(surface.counts).length)
          ? s.next
          : drawSurfaceColor(s, surface, null, true);
      s.next = drawSurfaceColor(
        s,
        surface,
        s.current,
        s.dryShots >= 2 && !surface.matches[s.current]
      );
    }
    if (s.boss?.move) Moves.prepareMove(s, moveTools(s));
    prepareDuelWarning(s);
    return s.last;
  }
  const contractChoices = Object.freeze(
    [
      {
        id: "guardian",
        name: "Guardian Hunter",
        desc: "Win after interrupting at least two guardian attacks.",
        stat: "duelCounters",
        goal: 2,
        reward: 30,
      },
      {
        id: "bank",
        name: "Ricochet Artist",
        desc: "Win with six bank matches that each drop at least three bubbles.",
        stat: "bankDrops",
        goal: 6,
        reward: 18,
      },
      {
        id: "cascade",
        name: "Cascade Artist",
        desc: "Win with a single drop of at least fifteen bubbles.",
        stat: "bestDrop",
        goal: 15,
        reward: 18,
      },
      {
        id: "evolve",
        name: "Inventor",
        desc: "Win with two completed evolutions.",
        goal: 2,
        reward: 22,
      },
      {
        id: "routes",
        name: "Trailblazer",
        desc: "Win after taking three different routes beyond the starting trail.",
        goal: 3,
        reward: 15,
      },
    ].map(Object.freeze)
  );
  function contractProgress(s) {
    if (!s?.contractId || !coreExpedition(s) || s.campaign || s.duelRules !== 4) return null;
    const c = contractChoices.find((v) => v.id === s.contractId);
    if (!c) return null;
    const count =
      c.id === "evolve"
        ? abilities.filter((a) => a.requires && rank(s, a.id)).length
        : c.id === "routes"
          ? new Set(
              (s.routeHistory || [])
                .filter((r) => r.wave > 1 && r.id !== "guardian")
                .map((r) => r.id)
            ).size
          : s[c.stat];
    const value = Math.max(0, Math.min(c.goal, Number.isFinite(count) ? Math.floor(count) : 0));
    return { ...c, value, earned: value >= c.goal && s.phase === "won" && s.bossWins > 0 };
  }
  function reward(s) {
    const contract = contractProgress(s);
    // A completed stage has a floor even on a low-scoring loss. No payout
    // for restarting, and no change to score-based wins or ranked rewards.
    if (s.encounterRules) {
      const win = s.phase === "won",
        rank = s.progression.rank;
      const clears = win ? lastBoard(s) + 1 : Math.min(lastBoard(s), s.stageResults?.length || 0);
      // Pay for clearing stages first. A support cut yielding fewer points
      // shouldn't cost a build most of its progression.
      const score = Math.min(30, Math.floor(s.score / 360));
      const base = Math.max(1, 11 * clears + score + (win ? 15 + rank * 8 : 0));
      const mult = win ? 1 + modifierMultiplier(s.modifiers) + (s.fate?.bonusMult || 0) : 1;
      return Math.round(base * mult) + (contract?.earned ? contract.reward : 0);
    }
    const floor =
      s.styleRules === 1 && s.mode === "expedition" && !s.progression?.rank && s.phase === "lost"
        ? Math.min(4, s.stageResults?.length || 0) * 8
        : 0;
    return (
      Math.max(
        1,
        floor,
        Math.floor(s.score / 180) + (s.wave - 1) * 3 + (s.phase === "won" ? 15 : 0) + s.bossWins * 5
      ) + (contract?.earned ? contract.reward : 0)
    );
  }
  return {
    W,
    H,
    R,
    ROW,
    OX,
    OY,
    DANGER,
    duplicatePrice,
    trades,
    rerollPrice,
    serviceOptions,
    service,
    trackRecipe,
    recipeRequirements,
    recipeNeeds,
    studyOptions,
    study,
    prepareFight,
    buildHint,
    synergyPreview,
    overchargeAmmo,
    overchargeOffer,
    chooseOvercharged,
    canThinColor,
    thinPrice,
    thinColor,
    rewardPool,
    canMerchantDare,
    merchantDare,
    activePalette,
    canSpendGold,
    spendGold,
    COLORS,
    abilities,
    heroes,
    heroCampaigns,
    archetypes,
    archetypeRank,
    introLessons,
    continueIntro,
    previewRows,
    guardianStatus,
    guardianPressureLimit,
    guardianTargets,
    prepareDuelWarning,
    setupGuardianObjectives,
    coreExpedition,
    arcadeExpedition,
    legendExpedition,
    fixedFeed,
    effectsFor,
    wildInterval,
    flowExpedition,
    legendPatterns,
    journeyChapter,
    cascadeReward,
    projectedDrop,
    arcadePlan,
    expeditionProgress,
    expeditionSummary,
    sectionCount,
    continueBoard,
    canOpenRoute,
    openRoute,
    chooseCheckpointRelic,
    boardPatterns,
    companions,
    activePowers,
    availablePowers,
    equipPower,
    castPower,
    mechanisms,
    mechanismOpen,
    mysteries,
    currentMystery,
    chooseMystery,
    worlds,
    specials,
    objectives,
    formations,
    relics,
    launchers,
    perks,
    guardians,
    guardianById,
    guardianMoveAim,
    routes,
    key,
    center,
    neighbors,
    start,
    migrate,
    worldOf,
    trace,
    volleyPaths,
    inspectVolley,
    inspectShot,
    shotSurface,
    shoot,
    swap,
    choose,
    limit,
    reward,
    eligible,
    chooseRoute,
    chooseRelic,
    buy,
    shopTrades,
    trade,
    leaveShop,
    reroll,
    canBanishUpgrade,
    banishUpgrade,
    canKeepUpgrade,
    keepUpgrade,
    canTransmuteAmmo,
    transmuteAmmo,
    canReforgeRelic,
    reforgeRelic,
    contractChoices,
    contractProgress,
    daily,
    dailySeed,
    guide,
    signatures,
    signatureCost,
    activate,
    ammoTypes,
    arm,
    heroSkills,
    dailyModifiers,
    dailyModifier,
    chaosEvents,
    calamities,
    mutations,
    currentCalamity,
    chooseMutation,
  };
})();
export const {
  W,
  H,
  R,
  ROW,
  OX,
  OY,
  DANGER,
  duplicatePrice,
  trades,
  rerollPrice,
  serviceOptions,
  service,
  trackRecipe,
  recipeRequirements,
  recipeNeeds,
  studyOptions,
  study,
  prepareFight,
  buildHint,
  synergyPreview,
  overchargeAmmo,
  overchargeOffer,
  chooseOvercharged,
  canThinColor,
  thinPrice,
  thinColor,
  rewardPool,
  canMerchantDare,
  merchantDare,
  activePalette,
  canSpendGold,
  spendGold,
  COLORS,
  abilities,
  heroes,
  heroCampaigns,
  archetypes,
  archetypeRank,
  introLessons,
  continueIntro,
  previewRows,
  guardianStatus,
  guardianPressureLimit,
  guardianTargets,
  prepareDuelWarning,
  setupGuardianObjectives,
  coreExpedition,
  arcadeExpedition,
  legendExpedition,
  fixedFeed,
  effectsFor,
  wildInterval,
  flowExpedition,
  legendPatterns,
  journeyChapter,
  cascadeReward,
  projectedDrop,
  arcadePlan,
  expeditionProgress,
  expeditionSummary,
  sectionCount,
  continueBoard,
  canOpenRoute,
  openRoute,
  chooseCheckpointRelic,
  boardPatterns,
  companions,
  activePowers,
  availablePowers,
  equipPower,
  castPower,
  mechanisms,
  mechanismOpen,
  mysteries,
  currentMystery,
  chooseMystery,
  worlds,
  specials,
  objectives,
  formations,
  relics,
  launchers,
  perks,
  guardians,
  guardianById,
  guardianMoveAim,
  routes,
  key,
  center,
  neighbors,
  start,
  migrate,
  worldOf,
  trace,
  volleyPaths,
  inspectVolley,
  inspectShot,
  shotSurface,
  shoot,
  swap,
  choose,
  limit,
  reward,
  eligible,
  chooseRoute,
  chooseRelic,
  buy,
  shopTrades,
  trade,
  leaveShop,
  reroll,
  canBanishUpgrade,
  banishUpgrade,
  canKeepUpgrade,
  keepUpgrade,
  canTransmuteAmmo,
  transmuteAmmo,
  canReforgeRelic,
  reforgeRelic,
  contractChoices,
  contractProgress,
  daily,
  dailySeed,
  guide,
  signatures,
  signatureCost,
  activate,
  ammoTypes,
  arm,
  heroSkills,
  dailyModifiers,
  dailyModifier,
  chaosEvents,
  calamities,
  mutations,
  currentCalamity,
  chooseMutation,
} = E;
