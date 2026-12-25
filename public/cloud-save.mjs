// Combines one player's progress from several devices. Each device records only what it
// added or spent, so any two copies can be merged in any order without counting twice.
import { normalize } from "./profile.mjs";
import { prepareSave } from "./vault.mjs";

export const VERSION = 1;
// Raise this when a run saved by a new release can't be played by the previous one.
export const RUN_FORMAT = 1;
const LIMIT = 900_000; // iCloud allows 1 MB in total.
const HISTORY = 30;
const DAYS = 120;

const object = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const whole = (v) => (Number.isSafeInteger(v) ? v : 0);
const own = (o, k) => (Object.hasOwn(o, k) ? o[k] : undefined);

const totals = ["coins", "wins", "bosses", "runs", "totalClears", "rescued"];
const heroTotals = ["runs", "clears", "bosses", "banks", "specials", "wins", "feats", "counters"];
const lists = {
  hero: "unlockedHeroes",
  launcher: "unlockedLaunchers",
  forge: "forgeUnlocks",
  craft: "craftedGuardianRelics",
  blueprint: "discoveredGuardianBlueprints",
  power: "discovered",
  relic: "foundRelics",
  quest: "heroQuestClaims",
  special: "signatureHeroes",
};
const flags = ["introDone", "welcomeSeen", "royalCloaks", "earlyPlayer"];
// Settings and equipment stay as they are on a device that has been played.
const choices = [
  "hero",
  "world",
  "launcher",
  "companion",
  "equippedCostumes",
  "sealedPowers",
  "expeditionContract",
  "bloomPower",
  "recruit",
  "sound",
  "music",
  "haptics",
  "reduced",
  "aimOffset",
  "tapAim",
  "colorSymbols",
  "aimSensitivity",
  "animationSpeed",
  "quality",
];
const progressChoices = ["selected", "paths", "preferred", "modifiers"];

// Visits every number that adds up across devices.
function eachTotal(p, visit) {
  for (const k of totals) visit(k, p, k);
  for (const id in p.heroXP) visit("xp." + id, p.heroXP, id);
  for (const id in p.heroStats) for (const k of heroTotals) visit(id + "." + k, p.heroStats[id], k);
  p.records.worlds.forEach((r, i) => visit("world." + i, r, "wins"));
  for (const id in p.records.heroes) visit("won." + id, p.records.heroes[id], "wins");
  for (const id in p.records.trophies) visit("trophy." + id, p.records.trophies, id);
}
// Visits every number where the best or highest one counts.
function eachBest(p, visit) {
  for (const k of ["unlockedWorld", "best", "bestScore"]) visit(k, p, k);
  for (const id in p.upgrades) visit("forge." + id, p.upgrades, id);
  for (const id in p.investments) visit("train." + id, p.investments, id);
  p.progress.best.forEach((_, i) => visit("ascension." + i, p.progress.best, i));
  for (const id in p.heroStats) visit("cascade." + id, p.heroStats[id], "cascade");
  p.records.worlds.forEach((r, i) => {
    visit("worldScore." + i, r, "score");
    visit("worldDrop." + i, r, "drop");
  });
  for (const id in p.records.heroes) {
    visit("heroScore." + id, p.records.heroes[id], "score");
    visit("heroDrop." + id, p.records.heroes[id], "drop");
  }
}
function countTotals(p) {
  const out = {};
  eachTotal(p, (key, o, k) => {
    if (o[k]) out[key] = o[k];
  });
  return out;
}
function countBest(p) {
  const out = {};
  eachBest(p, (key, o, k) => {
    if (o[k]) out[key] = o[k];
  });
  for (const id in p.campaigns) out["story." + id] = whole(p.campaigns[id]?.best);
  return out;
}
function owned(p) {
  const out = [];
  for (const [kind, k] of Object.entries(lists)) for (const id of p[k]) out.push(kind + ":" + id);
  for (const hero in p.costumes)
    for (const id of p.costumes[hero]) out.push("costume:" + hero + ":" + id);
  for (const id in p.campaigns) if (p.campaigns[id]?.completed) out.push("story:" + id);
  for (const id in p.progress.badges) out.push("badge:" + id);
  for (const id in p.progress.marks)
    for (const k of ["counter", "crest", "paid"])
      if (p.progress.marks[id][k]) out.push(k + ":" + id);
  for (const k of flags) if (p[k]) out.push("flag:" + k);
  return out;
}

export const blankCloud = () => ({
  v: VERSION,
  devices: {},
  best: {},
  owned: [],
  daily: {},
  history: [],
  choices: null,
  run: null,
});

export function readCloud(text) {
  const doc = JSON.parse(text);
  if (!object(doc) || !Number.isInteger(doc.v) || doc.v < 1) throw Error("Unreadable cloud save");
  if (doc.v > VERSION) throw Object.assign(Error("Newer cloud save"), { newer: true });
  for (const k of ["devices", "best", "daily"])
    if (!object(doc[k])) throw Error("Unreadable cloud save");
  for (const k of ["owned", "history"])
    if (!Array.isArray(doc[k])) throw Error("Unreadable cloud save");
  for (const d of Object.values(doc.devices))
    if (!object(d) || !Number.isSafeInteger(d.n) || !object(d.c))
      throw Error("Unreadable cloud save");
  if (doc.choices !== null && !(object(doc.choices) && object(doc.choices.data)))
    doc.choices = null;
  if (doc.run !== null && !(object(doc.run) && typeof doc.run.id === "string")) doc.run = null;
  return doc;
}

const later = (a, b) => {
  if (!a || !b) return a || b;
  if (whole(a.at) !== whole(b.at)) return whole(a.at) > whole(b.at) ? a : b;
  return JSON.stringify(a) >= JSON.stringify(b) ? a : b;
};
function mergeHistory(a, b) {
  const rows = new Map();
  for (const r of [...a, ...b]) {
    if (!object(r)) continue;
    const text = JSON.stringify(r),
      key = r.id || JSON.stringify({ ...r, at: 0 }),
      had = rows.get(key);
    if (!had || text > had.text) rows.set(key, { r, text });
  }
  return [...rows.values()]
    .sort((x, y) => whole(y.r.at) - whole(x.r.at) || (x.text < y.text ? 1 : -1))
    .slice(0, HISTORY)
    .map((x) => x.r);
}
export function mergeCloud(a, b) {
  const devices = { ...a.devices };
  for (const [id, d] of Object.entries(b.devices)) {
    const had = own(devices, id);
    if (!had || d.n > had.n || (d.n === had.n && JSON.stringify(d) > JSON.stringify(had)))
      devices[id] = d;
  }
  const best = { ...a.best };
  for (const [k, v] of Object.entries(b.best)) best[k] = Math.max(whole(own(best, k)), whole(v));
  const daily = { ...a.daily };
  for (const [day, r] of Object.entries(b.daily)) {
    const had = own(daily, day);
    daily[day] = {
      score: Math.max(whole(had?.score), whole(r?.score)),
      attempts: Math.max(whole(had?.attempts), whole(r?.attempts)),
      won: had?.won === true || r?.won === true,
    };
  }
  const days = Object.keys(daily).sort().slice(-DAYS);
  return {
    v: VERSION,
    devices: sorted(devices),
    best: sorted(best),
    owned: [...new Set([...a.owned, ...b.owned])].sort(),
    daily: Object.fromEntries(days.map((d) => [d, daily[d]])),
    history: mergeHistory(a.history, b.history),
    choices: later(a.choices, b.choices),
    run: later(a.run, b.run),
  };
}
const sorted = (o) =>
  Object.fromEntries(
    Object.keys(o)
      .sort()
      .map((k) => [k, o[k]])
  );

function hash(text) {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = (Math.imul(h, 33) ^ text.charCodeAt(i)) >>> 0;
  return text.length + "." + h.toString(36);
}
const finished = (run) => !run || ["won", "lost"].includes(run.phase);
export const untouched = (p) => !p.runs && !p.wins && !p.coins && !p.history.length;
export const cloudRuns = (doc) =>
  Object.values(doc.devices).reduce((n, d) => n + Math.max(0, whole(d.c.runs)), 0);

export const blankState = (id) => ({
  id,
  doc: blankCloud(),
  seen: {}, // Totals in the local save when this device last recorded them.
  sent: null, // This device's entry as last uploaded.
  token: null, // Matches the local save these totals belong to.
  choices: "",
  run: "",
  runId: null,
  runAt: 0,
});

// A recovered or half-written save doesn't match these totals. Its progress was recorded before,
// so the combined save wins instead of counting the difference as new play.
function behind(state, p) {
  const current = countTotals(p);
  return (
    (p.cloudToken ?? null) !== state.token ||
    ["runs", "totalClears", "wins"].some((k) => whole(current[k]) < whole(state.seen[k]))
  );
}

// Record what this device has added since last time.
export function capture(state, { profile: p, run }, now) {
  const next = structuredClone(state),
    doc = next.doc,
    current = countTotals(p),
    entry = (doc.devices[next.id] ??= { n: 0, c: {} });
  const older = behind(state, p);
  if (!older) {
    let changed = false;
    for (const k of new Set([...Object.keys(current), ...Object.keys(next.seen)])) {
      const added = whole(current[k]) - whole(next.seen[k]);
      if (!added) continue;
      entry.c[k] = whole(entry.c[k]) + added;
      changed = true;
    }
    if (changed) entry.n++;
    next.seen = current;
  }
  const facts = {
    ...blankCloud(),
    best: countBest(p),
    owned: owned(p),
    daily: p.daily,
    // Runs from before cloud saves have no time. Keep their order behind newer ones.
    history: p.history.map((r, i) => (Number.isFinite(r.at) ? r : { ...r, at: HISTORY - i })),
  };
  next.doc = mergeCloud(doc, facts);
  const picked = {
    ...Object.fromEntries(choices.map((k) => [k, p[k] ?? null])),
    progress: Object.fromEntries(progressChoices.map((k) => [k, p.progress[k]])),
  };
  const text = JSON.stringify(picked);
  if (!older && text !== next.choices && !untouched(p)) {
    next.choices = text;
    next.doc.choices = { at: now, data: picked };
  }
  const live = finished(run) ? null : run,
    mark = live ? hash(JSON.stringify(live)) : "";
  if (!older && mark !== next.run) {
    next.doc.run = {
      id: live ? live.runId || "run" : next.runId || "run",
      at: now,
      format: RUN_FORMAT,
      data: live,
    };
    next.run = mark;
    next.runId = live ? live.runId || "run" : null;
    next.runAt = now;
  }
  return next;
}

// Add a copy from the cloud.
export function receive(state, remote, newId) {
  const next = structuredClone(state),
    mine = next.doc.devices[next.id],
    theirs = own(remote.devices, next.id);
  // Another copy of this device has been playing, for example after restoring a phone from a
  // backup. Keep its progress and record anything unsent under a new name.
  if (theirs && mine && theirs.n >= mine.n && JSON.stringify(theirs) !== JSON.stringify(mine)) {
    const unsent = {};
    for (const k of Object.keys(mine.c)) {
      const n = whole(mine.c[k]) - whole(next.sent?.c?.[k]);
      if (n) unsent[k] = n;
    }
    next.doc.devices[next.id] = theirs;
    next.id = newId;
    next.sent = null;
    next.doc.devices[newId] = { n: Object.keys(unsent).length ? 1 : 0, c: unsent };
  }
  next.doc = mergeCloud(next.doc, remote);
  return next;
}

// Build the local save from everything recorded so far.
export function restore(state, { profile, run }, token) {
  const next = structuredClone(state),
    { doc } = next,
    older = behind(state, profile),
    fresh = untouched(profile);
  let p = structuredClone(profile);
  if (fresh && doc.choices) {
    const { progress, ...rest } = doc.choices.data;
    for (const k of choices)
      if (rest[k] != null || (k === "companion" && rest[k] === null)) p[k] = rest[k];
    if (object(progress)) p.progress = { ...p.progress, ...progress };
    next.choices = "";
  } else if (object(doc.choices?.data.progress?.paths))
    p.progress.paths = { ...doc.choices.data.progress.paths, ...p.progress.paths };

  const sum = {};
  for (const d of Object.values(doc.devices))
    for (const k in d.c) sum[k] = whole(sum[k]) + whole(d.c[k]);
  // Two devices can spend the same Moonstones while offline. Forgive the difference, or the
  // next ones earned would disappear.
  if (whole(sum.coins) < 0) {
    const entry = (doc.devices[next.id] ??= { n: 0, c: {} });
    entry.c.coins = whole(entry.c.coins) - sum.coins;
    entry.n++;
    sum.coins = 0;
  }
  for (const item of doc.owned) {
    const [kind, id, extra] = String(item).split(":");
    const add = (o, k, v) => {
      if (Array.isArray(o[k]) && !o[k].includes(v)) o[k].push(v);
    };
    if (kind === "costume") add(p.costumes, id, extra);
    else if (Object.hasOwn(lists, kind)) add(p, lists[kind], item.slice(kind.length + 1));
    else if (kind === "story")
      p.campaigns[id] = {
        ...p.campaigns[id],
        completed: true,
        best: whole(doc.best["story." + id]),
      };
    else if (kind === "badge") p.progress.badges[item.slice(6)] = true;
    else if (["counter", "crest", "paid"].includes(kind)) {
      if (p.progress.marks[id]) p.progress.marks[id][kind] = true;
    } else if (kind === "flag" && flags.includes(id)) p[id] = true;
  }
  eachBest(p, (key, o, k) => (o[k] = Math.max(whole(o[k]), whole(own(doc.best, key)))));
  eachTotal(p, (key, o, k) => (o[k] = Math.max(0, whole(own(sum, key)))));
  p.daily = structuredClone(doc.daily);
  p.history = structuredClone(doc.history);
  p = normalize(p);
  p.cloudToken = next.token = token;
  next.seen = countTotals(p);

  const done = new Set(doc.history.map((r) => r.id).filter(Boolean)),
    saved = doc.run;
  let kept = run;
  if (run && !finished(run) && done.has(run.runId)) kept = null;
  else if (saved && (older || whole(saved.at) > next.runAt) && (!run || run.runId === saved.id)) {
    if (!saved.data) kept = null;
    else if (saved.format === RUN_FORMAT && !done.has(saved.id)) {
      try {
        kept = prepareSave({ profile: p, run: saved.data }).run;
      } catch {
        // This copy can't be played here. Leave the local run alone.
      }
    }
  }
  if (kept !== run) {
    next.run = kept ? hash(JSON.stringify(kept)) : "";
    next.runId = kept?.runId || null;
    next.runAt = whole(saved?.at);
  }
  return { state: next, profile: p, run: kept };
}

export function cloudSync({ platform, storage, read, adopt, canAdopt, waiting, status, now, id }) {
  const key = "pop-cloud-v1";
  let state, active, again;
  try {
    const stored = JSON.parse(storage.getItem(key));
    state = { ...blankState(stored.id), ...stored, doc: readCloud(JSON.stringify(stored.doc)) };
    if (typeof state.id !== "string") throw Error("Missing device");
  } catch {
    state = blankState(id());
  }
  const keep = () => storage.setItem(key, JSON.stringify(state));

  async function once(tries = 0) {
    const account = await platform.account();
    if (!account.ready) return status({ state: account.signIn ? "sign-in" : "off" });
    // Google Play Games can switch accounts. Never mix two players' progress.
    if (account.id) {
      if (state.account && state.account !== account.id) return status({ state: "other-account" });
      state.account = account.id;
    }
    status({ state: "syncing" });
    const texts = await platform.load(),
      copies = texts.map(readCloud);
    let local = read();
    // This save has synced before but its record is gone. Don't count it a second time.
    const lost = !state.token && local.profile.cloudToken && copies.length;
    if (!state.token && local.profile.cloudToken && !copies.length)
      state.token = local.profile.cloudToken;
    // Someone setting up a new device has nothing to add yet. Keep their saved run in the cloud
    // until they choose, instead of replacing it with the first run here.
    const newcomer =
      !state.token && untouched(local.profile) && copies.some((c) => cloudRuns(c) > 0);
    if (newcomer && !canAdopt()) {
      waiting?.();
      return status({ state: "saved" });
    }
    if (!lost && !newcomer) state = capture(state, local, now());
    for (const copy of copies) state = receive(state, copy, id());
    keep();
    if (canAdopt()) {
      const result = restore(state, local, id());
      const changed =
        JSON.stringify({ ...result.profile, cloudToken: 0 }) !==
          JSON.stringify({ ...local.profile, cloudToken: 0 }) || result.run !== local.run;
      if (changed || !state.token) {
        // Save the game first. If this stops halfway, the tokens differ and nothing is recounted.
        if (adopt({ profile: result.profile, run: result.run }, changed) === false)
          return status({ state: "error" });
        state = result.state;
      } else state = { ...result.state, token: state.token };
      keep();
    }
    const text = JSON.stringify(state.doc);
    if (new TextEncoder().encode(text).length > LIMIT) throw Error("Cloud save is too large");
    if (texts.length !== 1 || texts[0] !== text) {
      try {
        await platform.save(text);
      } catch (e) {
        // Another device saved in between. Read that copy, then save both.
        if (e?.code === "changed" && tries < 4) return once(tries + 1);
        throw e;
      }
    }
    state.sent = structuredClone(state.doc.devices[state.id] || null);
    keep();
    status({ state: "saved", at: now() });
  }
  async function sync() {
    if (active) {
      again = true;
      return active;
    }
    active = (async () => {
      do {
        again = false;
        try {
          await once();
        } catch (e) {
          status({ state: e?.newer ? "newer" : "error" });
        }
      } while (again);
    })();
    try {
      await active;
    } finally {
      active = null;
    }
  }
  // Repair a recovered save from the copy kept on this device, before anything new is played.
  function repair() {
    const local = read();
    if (!state.token || !behind(state, local.profile)) return;
    const result = restore(state, local, id());
    if (adopt({ profile: result.profile, run: result.run }, true) === false) return;
    state = result.state;
    keep();
  }
  // Put this account's progress away on the device and take out the other account's.
  async function switchAccount() {
    const account = await platform.account();
    if (!account.ready || !account.id || account.id === state.account) return false;
    const box = "pop-account-" + state.account,
      other = "pop-account-" + account.id,
      stored = JSON.parse(storage.getItem(other) || "null"),
      nextState = stored?.state || { ...blankState(id()), account: account.id };
    const current = read(),
      { earlyPlayer, fullGame } = current.profile;
    const save = stored?.save || { profile: normalize({ earlyPlayer }), run: null };
    save.profile.fullGame = fullGame;
    if (adopt(save, true) === false) return false;
    storage.setItem(box, JSON.stringify({ state, save: current }));
    state = nextState;
    keep();
    return true;
  }
  return { sync, switchAccount, repair };
}
