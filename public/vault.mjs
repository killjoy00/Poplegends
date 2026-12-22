import { vaultFields } from "./adventure.mjs";
import { normalize } from "./profile.mjs";
import { migrate, heroes, worlds } from "./engine.mjs";

const main = "pop-save-v3",
  slots = ["pop-recovery-a", "pop-recovery-b"];
const object = (v) => v && typeof v === "object" && !Array.isArray(v);
const phases =
  "play prepare draft board-next intro-next lost won mutation route shop mystery relic".split(" ");
function check(ok) {
  if (!ok) throw Error("Incomplete or invalid save. Current progress was kept.");
}

export function prepareSave(value) {
  check(object(value) && object(value.profile));
  const { profile: p, run: r } = structuredClone(value);
  check(
    Number.isFinite(p.coins) ||
      Array.isArray(p.unlockedHeroes) ||
      Number.isFinite(p.runs) ||
      typeof p.welcomeSeen === "boolean" ||
      typeof p.introDone === "boolean" ||
      Number.isFinite(p.mastery)
  );
  if (p.hero != null) check(heroes.some((h) => h.id === p.hero));
  if (p.world != null) check(Number.isInteger(p.world) && !!worlds[p.world]);
  if (p.coins != null) check(Number.isFinite(p.coins) && p.coins >= 0);
  if (p.history != null) {
    check(Array.isArray(p.history));
    for (const row of p.history) {
      check(object(row) && Number.isFinite(row.score) && (!row.build || object(row.build)));
      if (row.relics) check(Array.isArray(row.relics));
      if (row.expedition) {
        check(
          Array.isArray(row.expedition.completed) &&
            row.expedition.completed.every((item) => Number.isFinite(item?.score))
        );
        check(
          row.expedition.upgrades == null ||
            (Array.isArray(row.expedition.upgrades) && row.expedition.upgrades.every(object))
        );
      }
    }
  }
  for (const key of ["investments", "heroStats", "campaigns", "upgrades", "daily"])
    if (p[key] != null) check(object(p[key]));
  if (r != null) {
    check(object(r) && [1, 2, 3].includes(r.version) && object(r.board) && object(r.build));
    check(
      phases.includes(r.phase) &&
        heroes.some((h) => h.id === r.hero) &&
        Number.isInteger(r.wave) &&
        r.wave > 0
    );
    check(
      Object.values(r.board).every(
        (b) => object(b) && Number.isInteger(b.r) && Number.isInteger(b.c)
      )
    );
    if (r.training != null) {
      const t = r.training;
      const tierOk = (v) => Number.isInteger(v) && v >= 0 && v <= 5;
      check(
        object(t) &&
          tierOk(t.hero) &&
          tierOk(t.launcher) &&
          (t.companion == null || tierOk(t.companion)) &&
          object(t.used)
      );
      check(Array.isArray(t.team) && t.team.every((id) => heroes.some((h) => h.id === id)));
    }
    if (r.version === 3) {
      check(
        Number.isInteger(r.world) &&
          worlds[r.world] &&
          Number.isFinite(r.score) &&
          Number.isFinite(r.rng)
      );
      check(Number.isFinite(r.offset) && Number.isFinite(r.shots) && Number.isFinite(r.totalShots));
      for (const key of ["relics", "offers", "mechanisms", "stageResults", "upgradeHistory"])
        if (r[key] != null) check(Array.isArray(r[key]));
    }
    if (r.progression != null) {
      const x = r.progression;
      check(
        object(x) &&
          r.mode === "expedition" &&
          !r.campaign &&
          r.finaleRules === 1 &&
          r.duelRules === 4
      );
      check(
        Number.isInteger(x.rank) &&
          x.rank >= 0 &&
          x.rank <= 10 &&
          [null, 0, 1, 2].includes(x.path) &&
          [0, 1, 2, 3, 4, 5].includes(x.tier)
      );
      for (const k of ["attuned", "defeats", "earned", "ledger"]) check(Array.isArray(x[k]));
      check(x.ledger.every(object) && x.defeats.every(object) && x.defeats.length <= 2);
      if (x.mastery) {
        const m = x.mastery;
        check(
          object(m) &&
            object(m.counts) &&
            Array.isArray(m.routes) &&
            Array.isArray(m.stages) &&
            Number.isInteger(m.hits) &&
            m.hits >= 0
        );
      }
      if (x.deep) {
        check(object(x.links) && Array.isArray(x.crests) && Array.isArray(x.removed));
        check(Number.isInteger(x.progress) && x.progress >= 0);
        check(x.target === null || typeof x.target === "string");
      }
      if (r.phase === "shop")
        check(Array.isArray(r.shop) && r.shop.every((i) => object(i) && Number.isInteger(i.cost)));
    }
    if (r.phase === "prepare")
      check(r.progression && r.boss && (r.wave === 5 || r.wave === 6) && !r.progression.prep);
    if (r.puzzle != null) {
      const { left, earned, colors, suspended } = r.puzzle;
      check(r.adventureRules === 1 && r.route === "vault" && r.phase === "play" && !r.boss);
      check(Number.isInteger(left) && left > 0 && left <= 5);
      const cells = Object.values(r.board);
      const remaining = new Set(cells.map((b) => b.vault));
      const keys = cells.filter((b) => b.feature === "key").length / 2;
      const opened = 3 - remaining.size;
      check(
        cells.every(
          (b) => [0, 1, 2].includes(b.vault) && ["lock", "chest", "key"].includes(b.feature)
        )
      );
      check(Number.isInteger(keys) && keys <= remaining.size && opened + 3 - keys <= 5 - left);
      check(!r.puzzle.bonus || r.wave === 5);
      check(earned === 10 * opened + (r.puzzle.bonus && keys === 0 ? 8 : 0));
      check(
        Array.isArray(colors) &&
          colors.length === 3 &&
          ["rose", "mint", "gold"].every((c) => colors.includes(c))
      );
      check(
        object(suspended?.board) &&
          Object.values(suspended.board).every(
            (b) => object(b) && Number.isInteger(b.r) && Number.isInteger(b.c)
          )
      );
      check(Object.keys(suspended).every((k) => vaultFields.includes(k)));
    }
    if (r.phase === "draft") check(Array.isArray(r.offers));
  }
  const run = migrate(r);
  if (r)
    check(
      run &&
        worlds[run.world] &&
        ["intro", "daily", "daily-modifier", "expedition", "popocalypse"].includes(run.mode)
    );
  return {
    profile: normalize(p),
    run,
    savedAt: Number.isFinite(value.savedAt) ? value.savedAt : null,
  };
}

export function describeSave({ profile: p, run, savedAt }) {
  const date = savedAt ? new Date(savedAt).toLocaleString() : "Earlier save";
  return [
    date,
    p.runs + " runs",
    p.coins + " moonstones",
    run ? worlds[run.world].name + " · " + run.hero + " · Stage " + run.wave : "Camp",
  ].join(" · ");
}

export function vault(storage, now = Date.now) {
  let last = "",
    valid = "",
    next = 0,
    unreadable = false;
  function read(key) {
    const raw = storage.getItem(key);
    if (!raw) return null;
    try {
      return { raw, value: prepareSave(JSON.parse(raw)) };
    } catch {
      return null;
    }
  }
  function copies() {
    return slots
      .map((k, i) => ({ ...read(k), i }))
      .filter((x) => x.value)
      .sort((a, b) => (b.value.savedAt || 0) - (a.value.savedAt || 0));
  }
  function load() {
    const backups = copies();
    next = backups.length ? 1 - backups[0].i : 0;
    const current = read(main);
    const damaged = !current && !!storage.getItem(main);
    const chosen = current || backups[0] || read("pop-save-v2");
    unreadable = damaged && !chosen;
    valid = chosen?.raw || "";
    if (current) {
      const original = JSON.parse(current.raw);
      last = JSON.stringify({ profile: original.profile, run: original.run });
    }
    return { value: chosen?.value, damaged };
  }
  function write(value, restore = false) {
    try {
      if (unreadable && !restore)
        return "Couldn’t read your saved game. New progress won’t be saved.";
      const json = JSON.stringify({ profile: value.profile, run: value.run });
      if (!restore && last === json) return "";
      const raw = json.slice(0, -1) + ',"savedAt":' + now() + "}";
      let warning = "";
      if (valid) {
        try {
          storage.setItem(slots[next], valid);
          next = 1 - next;
          if (restore) storage.setItem("pop-before-restore", valid);
        } catch {
          if (restore) return "Restore canceled. Could not preserve the previous save.";
          warning = "Saved. Storage is almost full, so there’s no recovery copy.";
        }
      }
      storage.setItem(main, raw);
      valid = raw;
      last = json;
      unreadable = false;
      return warning;
    } catch (e) {
      return "Progress not saved. Free up storage on this device.";
    }
  }
  function backups() {
    const prior = read("pop-before-restore");
    const snapshots = copies()
      .filter((r) => r.raw !== prior?.raw)
      .map((r) => r.value);
    if (prior) snapshots.unshift({ ...prior.value, beforeRestore: true });
    return snapshots;
  }
  return { load, write, backups };
}
