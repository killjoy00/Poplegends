import test from "node:test";
import assert from "node:assert/strict";
import * as P from "../public/profile.mjs";
import * as E from "../public/engine.mjs";
import * as C from "../public/cloud-save.mjs";

// A device with its own storage and save, sharing one cloud slot with the others.
function world() {
  const cloud = { docs: [], saves: 0, account: undefined };
  let ids = 0,
    clock = 1000;
  function device(profile = {}, { online = true } = {}) {
    const store = new Map();
    const d = {
      online,
      playing: false,
      profile: P.normalize(profile),
      run: null,
      status: null,
      waits: 0,
      store,
    };
    const platform = {
      async account() {
        return { ready: d.online, id: d.account };
      },
      async load() {
        return [...cloud.docs];
      },
      async save(text) {
        if (cloud.before) {
          await cloud.before();
          throw Object.assign(Error("Another device saved"), { code: "changed" });
        }
        cloud.docs = [text];
        cloud.saves++;
      },
    };
    const make = () =>
      C.cloudSync({
        platform,
        storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
        read: () => ({ profile: d.profile, run: d.run }),
        adopt: (v) => {
          d.profile = P.normalize(JSON.parse(JSON.stringify(v.profile)));
          d.run = v.run && JSON.parse(JSON.stringify(v.run));
        },
        canAdopt: () => !d.playing,
        waiting: () => d.waits++,
        status: (s) => (d.status = s),
        now: () => ++clock,
        id: () => "id" + ++ids,
      });
    d.engine = make();
    d.relaunch = () => (d.engine = make());
    d.sync = () => d.engine.sync();
    return d;
  }
  return { cloud, device };
}
const start = (id = "run-a") => {
  const run = E.start(7, "expedition", "ember", 0, 0);
  run.runId = id;
  return run;
};
const settle = async (...ds) => {
  for (let i = 0; i < 3; i++) for (const d of ds) await d.sync();
};

test("a new device gets everything back", async () => {
  const w = world(),
    a = w.device({ coins: 140, runs: 6, wins: 3, unlockedWorld: 2, world: 1, unlockedHeroes: ["ember", "lumi", "volt", "pip"], hero: "pip", companion: null, sound: false });
  a.profile.heroXP.pip = 250;
  a.profile.upgrades.fieldkit = 2;
  a.profile.records.worlds[1].wins = 2;
  a.profile.costumes.pip.push("starlight");
  a.profile.equippedCostumes.pip = "starlight";
  a.profile.progress.badges["pip:1"] = true;
  a.run = start();
  await a.sync();
  assert.equal(a.status.state, "saved");
  const b = w.device();
  await b.sync();
  for (const k of ["coins", "runs", "wins", "unlockedWorld", "world", "unlockedHeroes", "hero", "companion", "sound", "heroXP", "upgrades", "records", "costumes", "equippedCostumes"])
    assert.deepEqual(b.profile[k], a.profile[k], k);
  assert.equal(b.run.runId, "run-a");
  assert.deepEqual(b.run.board, a.run.board);
});

test("play on two devices adds up once, however often they sync", async () => {
  const w = world(),
    a = w.device({ coins: 100, runs: 5 }),
    b = w.device();
  await settle(a, b);
  a.online = b.online = false;
  a.profile.coins += 30;
  a.profile.runs++;
  a.profile.heroXP.ember = 100;
  b.profile.coins -= 60;
  b.profile.forgeUnlocks.push("secondwind");
  b.profile.runs += 2;
  b.profile.heroXP.ember = 50;
  await settle(a, b);
  assert.equal(a.status.state, "off");
  a.online = b.online = true;
  await settle(a, b);
  for (const d of [a, b]) {
    assert.equal(d.profile.coins, 70);
    assert.equal(d.profile.runs, 8);
    assert.equal(d.profile.heroXP.ember, 150);
    assert.deepEqual(d.profile.forgeUnlocks, ["secondwind"]);
  }
  const saves = w.cloud.saves;
  await settle(a, b);
  assert.equal(w.cloud.saves, saves, "no more uploads once both agree");
});

test("a device overwritten in the cloud puts its progress back", async () => {
  const w = world(),
    a = w.device({ coins: 10, runs: 1 }),
    b = w.device();
  await settle(a, b);
  const before = [...w.cloud.docs];
  a.profile.coins += 25;
  await a.sync();
  w.cloud.docs = before; // The last writer wins in iCloud.
  b.profile.coins += 5;
  await b.sync();
  await settle(a, b);
  assert.deepEqual([a.profile.coins, b.profile.coins], [40, 40]);
});

test("spending the same Moonstones twice never eats later rewards", async () => {
  const w = world(),
    a = w.device({ coins: 100, runs: 5 }),
    b = w.device();
  await settle(a, b);
  a.profile.coins -= 80;
  b.profile.coins -= 80;
  await settle(a, b);
  assert.equal(a.profile.coins, 0);
  a.profile.coins += 50;
  await settle(a, b);
  assert.equal(a.profile.coins, 50);
  assert.equal(b.profile.coins, 50);
});

test("a device keeps its own hero and settings once it has been played", async () => {
  const w = world(),
    a = w.device({ runs: 2, coins: 5, hero: "volt", music: false }),
    b = w.device({ runs: 1, coins: 5, hero: "lumi", music: true });
  await settle(a, b);
  assert.deepEqual([a.profile.hero, a.profile.music], ["volt", false]);
  assert.deepEqual([b.profile.hero, b.profile.music], ["lumi", true]);
  assert.equal(b.profile.runs, 3);
});

test("a run moves between devices and is paid once", async () => {
  const w = world(),
    a = w.device({ runs: 1, coins: 5 }),
    b = w.device();
  a.run = start();
  await settle(a, b);
  assert.equal(b.run.runId, "run-a");
  b.run.score = 900;
  await settle(b, a);
  assert.equal(a.run.score, 900, "the newer copy continues");
  b.run.phase = "lost";
  P.settle(b.profile, b.run);
  Object.assign(b.profile.history[0], { id: "run-a", at: 5000 });
  b.run = null;
  await settle(b, a);
  assert.equal(a.run, null, "a finished run can't be finished again");
  assert.equal(a.profile.runs, 2);
  assert.equal(a.profile.history.filter((r) => r.id === "run-a").length, 1);
});

test("a different run in progress is never replaced", async () => {
  const w = world(),
    a = w.device({ runs: 1 }),
    b = w.device({ runs: 1 });
  a.run = start("one");
  b.run = start("two");
  await settle(a, b);
  assert.deepEqual([a.run.runId, b.run.runId], ["one", "two"]);
});

test("nothing changes under a player during a run", async () => {
  const w = world(),
    a = w.device({ runs: 4, coins: 60 }),
    b = w.device();
  await a.sync();
  b.playing = true;
  b.run = start("fresh");
  await b.sync();
  assert.equal(b.profile.coins, 0);
  assert.equal(b.waits, 1, "a new player is told that a save was found");
  b.profile.coins += 7;
  b.profile.runs++;
  await b.sync();
  b.playing = false;
  await settle(b, a);
  assert.deepEqual([a.profile.coins, b.profile.coins, a.profile.runs], [67, 67, 5]);
});

test("stopping between the two writes counts nothing twice", async () => {
  const w = world(),
    a = w.device({ runs: 4, coins: 60 }),
    b = w.device({ runs: 1, coins: 10 });
  await a.sync();
  const before = b.store.get("pop-cloud-v1");
  await b.sync();
  assert.equal(b.profile.coins, 70);
  // The combined game was written, but the record of it was not.
  const state = JSON.parse(b.store.get("pop-cloud-v1"));
  b.store.set("pop-cloud-v1", JSON.stringify({ ...state, token: null, seen: { coins: 10, runs: 1 } }));
  assert.equal(before, undefined);
  b.relaunch();
  await settle(b, a);
  assert.deepEqual([a.profile.coins, b.profile.coins, b.profile.runs], [70, 70, 5]);
});

test("losing the sync record or recovering an older save counts nothing twice", async () => {
  const w = world(),
    a = w.device({ runs: 4, coins: 60 });
  await a.sync();
  a.store.clear();
  a.relaunch();
  await a.sync();
  assert.equal(a.profile.coins, 60);
  const older = structuredClone(a.profile);
  a.profile.coins += 40;
  a.profile.runs++;
  await a.sync();
  a.profile = older;
  await a.sync();
  assert.deepEqual([a.profile.coins, a.profile.runs], [100, 5]);
});

test("a recovered save is repaired offline before new play is counted", async () => {
  const w = world(),
    a = w.device({ runs: 4, coins: 60 });
  await a.sync();
  const older = structuredClone(a.profile);
  a.profile.coins += 40;
  a.profile.runs++;
  a.run = start("later");
  await a.sync();
  a.online = false;
  a.profile = older;
  a.run = null;
  a.relaunch();
  a.engine.repair();
  assert.deepEqual([a.profile.coins, a.profile.runs, a.run.runId], [100, 5, "later"]);
  a.profile.coins += 5;
  a.profile.runs++;
  await a.sync();
  a.online = true;
  await a.sync();
  assert.deepEqual([a.profile.coins, a.profile.runs], [105, 6]);
});

test("a new device leaves the saved run alone until the player chooses", async () => {
  const w = world(),
    a = w.device({ runs: 4, coins: 60 }),
    b = w.device();
  a.run = start("saved");
  await a.sync();
  b.playing = true;
  b.run = start("first");
  await b.sync();
  assert.equal(JSON.parse(w.cloud.docs[0]).run.id, "saved");
  b.run = null;
  b.playing = false;
  await b.sync();
  assert.equal(b.run.runId, "saved");
});

test("a save made by another device in between is read before writing", async () => {
  const w = world(),
    a = w.device({ runs: 1, coins: 10 }),
    b = w.device({ runs: 1, coins: 7 });
  await a.sync();
  w.cloud.before = async () => {
    w.cloud.before = null;
    await a.sync();
  };
  a.profile.coins += 5;
  await b.sync();
  await a.sync();
  assert.deepEqual([a.profile.coins, b.profile.coins], [22, 22]);
});

test("early players keep the full game on a new device", async () => {
  const w = world(),
    a = w.device({ runs: 4 }),
    b = w.device();
  assert.equal(a.profile.earlyPlayer, true, "played before there was anything to buy");
  assert.equal(b.profile.earlyPlayer, false);
  await settle(a, b);
  assert.equal(b.profile.earlyPlayer, true);
  a.profile.fullGame = true;
  await settle(a, b);
  assert.equal(b.profile.fullGame, false, "a purchase belongs to the store account");
});

test("a phone restored from a backup becomes its own device", async () => {
  const w = world(),
    old = w.device({ runs: 4, coins: 60 });
  await old.sync();
  const copy = w.device();
  copy.profile = structuredClone(old.profile);
  copy.store.set("pop-cloud-v1", old.store.get("pop-cloud-v1"));
  copy.relaunch();
  old.profile.coins += 10;
  old.profile.runs++;
  copy.profile.coins += 3;
  copy.profile.runs++;
  await settle(old, copy);
  for (const d of [old, copy]) assert.deepEqual([d.profile.coins, d.profile.runs], [73, 6]);
});

test("merging is the same in any order and any number of times", async () => {
  const docs = [];
  for (const n of [1, 2, 3]) {
    const p = P.normalize({ coins: n * 10, runs: n, best: n, daily: { ["2026-01-0" + n]: { score: n, attempts: 1 } } });
    p.history = [{ mode: "expedition", hero: "ember", score: n, id: "r" + n, at: n }];
    docs.push(C.capture(C.blankState("d" + n), { profile: p, run: null }, n).doc);
  }
  const [a, b, c] = docs,
    text = (d) => JSON.stringify(d);
  const all = text(C.mergeCloud(C.mergeCloud(a, b), c));
  assert.equal(text(C.mergeCloud(a, C.mergeCloud(b, c))), all);
  assert.equal(text(C.mergeCloud(c, C.mergeCloud(b, a))), all);
  assert.equal(text(C.mergeCloud(JSON.parse(all), a)), all);
});

test("runs from before cloud saves keep their order and never repeat", async () => {
  const w = world(),
    a = w.device({ runs: 3 }),
    b = w.device();
  a.profile.history = ["third", "second", "first"].map((hero) => ({ mode: "expedition", hero, score: 1 }));
  a.playing = true;
  await a.sync();
  a.profile.history.unshift({ mode: "expedition", hero: "new", score: 1, id: "n", at: 9999 });
  await a.sync();
  a.playing = false;
  await settle(a, b);
  for (const d of [a, b])
    assert.deepEqual(d.profile.history.map((r) => r.hero), ["new", "third", "second", "first"]);
});

test("damaged or newer cloud saves are left alone", async () => {
  for (const [text, state] of [["{nope", "error"], ['{"v":1}', "error"], ['{"v":99}', "newer"]]) {
    const w = world(),
      a = w.device({ runs: 4, coins: 60 });
    w.cloud.docs = [text];
    await a.sync();
    assert.equal(a.status.state, state);
    assert.equal(a.profile.coins, 60);
    assert.deepEqual(w.cloud.docs, [text]);
  }
});

test("another Google Play Games account never mixes with this one", async () => {
  const w = world(),
    a = w.device({ runs: 4, coins: 60 });
  a.account = "one";
  await a.sync();
  const first = w.cloud.docs;
  w.cloud.docs = [];
  a.account = "two";
  await a.sync();
  assert.equal(a.status.state, "other-account");
  assert.deepEqual(w.cloud.docs, []);
  assert.equal(await a.engine.switchAccount(), true);
  await a.sync();
  assert.deepEqual([a.profile.coins, a.profile.runs], [0, 0]);
  a.profile.coins = 9;
  a.profile.runs = 1;
  await a.sync();
  w.cloud.docs = first;
  a.account = "one";
  await a.engine.switchAccount();
  await a.sync();
  assert.deepEqual([a.profile.coins, a.profile.runs], [60, 4]);
});

test("random play, lost uploads and restarts always add up", async () => {
  for (let seed = 1; seed <= 40; seed++) {
    let r = seed * 7919;
    const roll = (n) => (r = (Math.imul(r, 1103515245) + 12345) >>> 0) % n;
    const w = world(),
      ds = [w.device(), w.device(), w.device()];
    let runs = 0,
      coins = 0;
    for (let step = 0; step < 60; step++) {
      const d = ds[roll(3)];
      const kind = roll(10);
      if (kind < 5) {
        const n = roll(30);
        d.profile.runs++;
        d.profile.coins += n;
        runs++;
        coins += n;
      } else if (kind === 5) {
        const old = [...w.cloud.docs];
        await d.sync();
        w.cloud.docs = old;
      } else if (kind === 6) d.relaunch();
      else if (kind === 7) d.playing = !d.playing;
      else await d.sync();
    }
    for (const d of ds) d.playing = false;
    await settle(...ds);
    for (const d of ds) assert.deepEqual([d.profile.runs, d.profile.coins], [runs, coins], "seed " + seed);
  }
});

test("switchAccount leaves state and storage intact if adopt fails", async () => {
  const w = world(),
    a = w.device({ runs: 4, coins: 60 });
  a.account = "one";
  await a.sync();
  const beforeStore = new Map(a.store);
  let failAdopt = true;
  const engine = C.cloudSync({
    platform: {
      account: async () => ({ ready: true, id: a.account }),
      load: async () => [...w.cloud.docs],
      save: async (text) => {
        w.cloud.docs = [text];
      },
    },
    storage: { getItem: (k) => a.store.get(k) ?? null, setItem: (k, v) => a.store.set(k, v) },
    read: () => ({ profile: a.profile, run: a.run }),
    adopt: (v) => {
      if (failAdopt) return false;
      a.profile = P.normalize(JSON.parse(JSON.stringify(v.profile)));
      a.run = v.run && JSON.parse(JSON.stringify(v.run));
      return true;
    },
    canAdopt: () => true,
    status: (s) => (a.status = s),
    now: () => 5000,
    id: () => "rollback-id",
  });
  a.account = "two";
  assert.equal(await engine.switchAccount(), false);
  assert.equal(a.store.get("pop-account-one"), undefined, "previous account not shelved on failure");
  assert.equal(a.store.get("pop-cloud-v1"), beforeStore.get("pop-cloud-v1"));
  // Returning to account one still syncs normally because in-memory state was not mutated.
  a.account = "one";
  failAdopt = false;
  await engine.sync();
  assert.equal(a.status.state, "saved");
  assert.equal(a.profile.coins, 60);
});

test("quest claims with colons round-trip cleanly through cloud sync", async () => {
  const w = world(),
    a = w.device({ runs: 2, coins: 10 }),
    b = w.device();
  a.profile.heroQuestClaims = ["ember:match:1", "lumi:drop:2:extra", "solo"];
  await settle(a, b);
  assert.deepEqual(
    [...b.profile.heroQuestClaims].sort(),
    ["ember:match:1", "lumi:drop:2:extra", "solo"].sort()
  );
});

test("UTF-8 byte length enforces the cloud size limit", async () => {
  const w = world(),
    a = w.device({ runs: 1, coins: 10 });
  // 350,000 3-byte UTF-8 characters: length < 900,000 UTF-16 code units, but > 1,050,000 UTF-8 bytes.
  a.profile.history = [{ mode: "expedition", hero: "ember", score: 1, id: "big", at: 1, note: "★".repeat(350_000) }];
  await a.sync();
  assert.equal(a.status.state, "error");
  assert.equal(w.cloud.docs.length, 0);
});

