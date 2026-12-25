import * as World from "./adventure.mjs";
import * as Arena from "./adventure-art.mjs";
import * as Shots from "./expedition-shots.mjs";
import { adventure, effectText, shortText } from "./effect-copy.mjs";
import { training, gifts, gifts2, gifts3, prices } from "./investments.mjs";
import {
  firstOptions,
  openings,
  pickingHero,
  heroAt,
  lastBoard,
  adventureBoards,
  bankCue,
} from "./first-expedition.mjs";
import * as M from "./mastery.mjs";
import {
  introChapters,
  introPowerCopy,
  introRestoration,
  introPrismReady,
} from "./intro-expedition.mjs";
import { paintBloomwood, paintIntroPower } from "./art/intro-bloomwood.mjs";
import { paintGuardianPainting } from "./art/guardian-paintings.mjs";
import * as Techniques from "./techniques.mjs";
import * as G from "./progression.mjs";
import { TARGET } from "./finale.mjs";
import { magnitude, shockwave, momentumArc, collectGold } from "./art/finale.mjs";
import {
  guardianCast,
  guardianCrest,
  heroLight,
  biome,
  heroMarks,
  signatureImpact,
} from "./art/flourish.mjs";
import { portraitBounds } from "./art/guardian-paintings.mjs";
import { equipment, availableSetup } from "./records.mjs";
import { vault } from "./vault.mjs";
import { policy } from "./privacy.mjs";
import * as E from "./engine.mjs";
import * as P from "./profile.mjs";
import { heroFeats } from "./duels.mjs";
import { guardianMoves, moveView, moveMarks } from "./guardian-moves.mjs";
import * as A from "./audio.mjs";
import { cloud, store as shop } from "./services.mjs";
import { cloudSync } from "./cloud-save.mjs";
import { paintArrival, paintGuardianReveal, paintVictorySeal } from "./art/cinematics.mjs";
import {
  createDirector,
  paintActor,
  paintPortal,
  paintAtmosphere,
  paintGuardian,
  paintGuardianPresence,
  paintStageVista,
  paintGuardianEffect,
  paintSpectacle,
} from "./actors.mjs";
import { actorURL, setHeroScene } from "./art/actor-manifest.mjs";
import { artPath } from "./art/painted-manifest.mjs";
import { campVista, campTheme, campModeLabel } from "./art/camp-vistas.mjs";
import { preloadArticulatedGuardians } from "./art/painted-rigs.mjs";
import {
  paintOrb,
  paintLauncher,
  paintAim,
  paintBurst,
  paintNextAmmo,
  paintArmedAmmo,
  ammoColorName,
} from "./painted-render.mjs";
import * as V from "./visual-fx.mjs";
import * as T from "./pacing.mjs";
import * as FX from "./combat-fx.mjs";
import { rigPortrait, rigIds, rigParty } from "./art/hero-rigs.mjs";
import * as Studio from "./art/arena-studio.mjs";
import * as Adventure from "./art/adventure.mjs";
import { inputZone, aimGesture, sameTarget, releaseAim } from "./launcher-input.mjs";
const $ = (id) => document.getElementById(id),
  canvas = $("canvas"),
  ctx = canvas.getContext("2d"),
  panel = $("campPanel");

const store = {
  get(k, d) {
    try {
      return JSON.parse(localStorage.getItem(k)) ?? d;
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
      return true;
    } catch {
      return false;
    }
  },
};
const saves = vault({
  getItem: (k) => localStorage.getItem(k),
  setItem: (k, v) => localStorage.setItem(k, v),
});
let saved,
  damage = false,
  saveNotice = "";
try {
  const loaded = saves.load();
  saved = loaded.value;
  damage = loaded.damaged;
} catch {
  saveNotice = "Storage unavailable. Your progress won’t be saved.";
}
function storageNotice(message) {
  saveNotice = message;
  const notice = $("saveNotice") || element("div", undefined, "save-notice");
  notice.id = "saveNotice";
  notice.setAttribute("role", "alert");
  notice.hidden = !message;
  notice.textContent = message;
  if (!notice.isConnected) document.body.append(notice);
}
let profile = saved?.profile || P.normalize(store.get("pop-profile-v1", {})),
  s = saved ? saved.run : E.migrate(store.get("pop-run-v1", null));
const newRunId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(9)), (n) =>
    n.toString(36).padStart(2, "0")
  ).join("");
if (s && !s.runId) s.runId = newRunId();
const campOpenGroups = new Map();
let guardianIndex = 0,
  tab = "play",
  heroSubTab = "overview",
  previewHero = null,
  forgeStation = "arsenal",
  journalSubTab = "history",
  playing = false,
  busy = false,
  pointer = null,
  aim = null,
  flight = null,
  particles = [],
  animation = 0,
  guide = null,
  promptText = "",
  lastDay = "",
  inspecting = false;
const motionQuery = matchMedia("(prefers-reduced-motion: reduce)"),
  day = () => new Date().toISOString().slice(0, 10);
const reduced = () => motionQuery.matches || profile.reduced;
const requestedIntro = new URLSearchParams(location.search).get("introPreview");
const introPreview =
  (["2", "3"].includes(requestedIntro)
    ? requestedIntro
    : document.querySelector('meta[name="pop-intro-preview"]')?.content) === "3";
const isIntroV3 = () => s?.mode === "intro" && s.introRules === 3;
let signatureAt = -Infinity,
  arrivalAt = -Infinity,
  guardianOrigin = null,
  counterFX = null,
  collapse = null;
function resetEffects() {
  document.querySelectorAll(".finish-coin").forEach((n) => n.remove());
  signatureAt = arrivalAt = -Infinity;
  guardianOrigin = counterFX = collapse = null;
}
const director = createDirector();
let idleFrame = 0,
  lastIdle = 0,
  callout = null,
  offsetMotion = null,
  bossPulse = 0,
  shotFlash = 0,
  lastEncounter = "",
  cachedTrace = null,
  lastBossVisual = null,
  settling = false,
  queuedAim = null,
  entryAt = -Infinity,
  landing = null,
  guideCache = null,
  impactEvent = null,
  reactionFX = [],
  companionFX = [],
  launcherFX = [],
  formationFX = null,
  aimFrame = 0,
  pointerStart = null,
  pendingTarget = null,
  chapterSeen = "",
  boardCache = null,
  buildFamilies = [],
  gateFX = [],
  openGates = new Set(),
  pointerOrigin = null,
  launcherHeld = false,
  rowFX = null,
  bossIntro = null,
  bossAttackFX = null,
  aimBaseAngle = 0,
  restingAim = { x: E.OX, y: E.OY - 100 };
function idle() {
  if (idleFrame) return;
  const step = (now) => {
    idleFrame = 0;
    if (!playing) return;
    if (
      !busy &&
      !document.hidden &&
      !reduced() &&
      $("overlay").hidden &&
      now - lastIdle >= 1000 / Studio.renderBudget(profile.quality, !!aim).fps
    ) {
      lastIdle = now;
      render(now);
    }
    idleFrame = requestAnimationFrame(step);
  };
  idleFrame = requestAnimationFrame(step);
}
function stopIdle() {
  if (idleFrame) cancelAnimationFrame(idleFrame);
  idleFrame = 0;
}
function icon(kind) {
  const img = element("img", undefined, "jewel-icon");
  img.src = V.iconURI(kind);
  img.alt = "";
  img.setAttribute("aria-hidden", "true");
  return img;
}
function decorated(b, kind) {
  b.classList.add("with-icon");
  b.prepend(icon(kind));
  return b;
}
function launchDirection(path, fallback) {
  const a = path?.points?.[0],
    b = path?.points?.[1];
  if (!a || !b || b.y >= a.y) return fallback;
  const k = 100 / (a.y - b.y);
  return { x: E.OX + (b.x - a.x) * k, y: E.OY - 100 };
}
function preview(target) {
  const key = [s.wave, s.totalShots, s.current, s.armed, s.offset, target.x, target.y].join(":");
  if (cachedTrace?.key !== key) {
    const volley = E.volleyPaths(s, target.x, target.y),
      path = volley[0];
    const read = E.inspectVolley(s, volley);
    cachedTrace = {
      key,
      path: {
        ...path,
        volley,
        move: E.guardianMoveAim(s, path),
        read: { ...read, drop: E.projectedDrop(s, read, volley) },
      },
    };
  }
  return cachedTrace.path;
}
function visualEvent(data, now = performance.now(), duration = 940) {
  if (!data || reduced()) return;
  callout = { ...data, at: now, duration };
}
function refreshMotion() {
  document.documentElement.classList.toggle("reduced-fx", !!reduced());
  if (playing) render();
}
motionQuery.addEventListener?.("change", refreshMotion);
const assets = new Map();
function image(path) {
  if (!assets.has(path)) {
    const a = new Image();
    a.onload = () => {
      if (playing) render();
    };
    a.src = path.startsWith("actor-") ? actorURL(path.slice(6)) : artPath(path);
    assets.set(path, a);
  }
  return assets.get(path);
}
function save() {
  if (s) P.recordDiscoveries(profile, s);
  storageNotice(saves.write({ profile, run: s }));
  requestSync();
}
// Cloud saves run in the background. Play never waits for them.
let cloudStatus = { state: "syncing" },
  syncTimer = 0,
  syncedAt = 0,
  syncAgain = false,
  booted = false,
  offeredSave = false;
const syncer =
  cloud &&
  cloudSync({
    platform: cloud,
    storage: localStorage,
    read: () => ({ profile, run: s }),
    canAdopt() {
      const ready = !playing && !$("home").hidden && $("overlay").hidden;
      syncAgain ||= !ready;
      return ready;
    },
    adopt(value, changed) {
      const next = P.normalize(value.profile),
        // Nothing on this device could be read, so the cloud copy may replace it.
        message = saves.write({ profile: next, run: value.run }, damage && !saved);
      storageNotice(message);
      if (message && !message.startsWith("Saved.")) return false;
      profile = next;
      s = value.run;
      if (changed) {
        A.configure(profile);
        refreshMotion();
        if (booted) refreshManagement();
      }
      return true;
    },
    waiting: offerSavedGame,
    status(value) {
      cloudStatus = value;
      if ($("cloudState")) $("cloudState").textContent = cloudLabel();
    },
    now: Date.now,
    id: newRunId,
  });
function requestSync(soon = false) {
  if (!syncer || (syncTimer && !soon)) return;
  clearTimeout(syncTimer);
  // Apple and Google both limit how often a game can save.
  const gap = soon ? 0 : Math.max(4000, syncedAt + (playing ? 60000 : 8000) - Date.now());
  syncTimer = setTimeout(() => {
    syncTimer = 0;
    syncedAt = Date.now();
    syncAgain = false;
    syncer.sync();
  }, gap);
}
function offerSavedGame() {
  if (offeredSave || busy || !$("overlay").hidden) return;
  offeredSave = true;
  modal("CLOUD SAVE", "Load your saved game?", "This replaces the run you just started.");
  action(
    "Load saved game",
    () => {
      s = null;
      close();
      home();
      requestSync(true);
    },
    "primary"
  );
  action("Finish this run first", () => {
    close();
    if (playing) showPhase();
  });
}
function status() {
  return s && !["won", "lost"].includes(s.phase);
}
function element(tag, text, cls) {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}
function button(title, desc, fn, cls = "secondary", disabled = false) {
  const b = element("button", undefined, cls);
  b.type = "button";
  b.append(element("strong", title));
  if (desc) b.append(element("small", desc));
  b.disabled = disabled;
  b.onclick = () => {
    A.unlock();
    const coins = profile.coins,
      owner = profile,
      run = s,
      gold = run?.gold,
      top = $("choices").scrollTop,
      camp = panel.scrollTop,
      item = b.closest("[data-purchase]")?.dataset.purchase,
      phase = run?.phase;
    fn();
    const spent = owner === profile && profile.coins < coins;
    if (
      spent ||
      (run && run === s && (run.gold < gold || (item?.startsWith("stock-") && run.gold > gold)))
    ) {
      if (spent) panel.scrollTop = camp;
      if (run === s && phase === s?.phase) $("choices").scrollTop = top;
      const row = item && document.querySelector('[data-purchase="' + CSS.escape(item) + '"]');
      if (row) purchaseGlow(row);
      if ($("overlay").hidden) purchaseGlow(spent ? $("currencyBtn") : $("gold"));
      else if (!row) purchaseGlow($("choices").querySelector("[data-receipt]") || $("modalDesc"));
    }
  };
  return b;
}
function setHeroPortrait(a, id) {
  a.onerror = () => {
    a.onerror = null;
    a.src = rigPortrait(id);
  };
  a.src = artPath(id);
}
function img(path) {
  const a = element("img");
  if (rigIds.includes(path)) setHeroPortrait(a, path);
  else a.src = artPath(path);
  a.alt = "";
  a.decoding = "async";
  return a;
}
const plural = (n, one, many = one + "s") => n.toLocaleString() + " " + (n === 1 ? one : many);
function card(cls = "section-card") {
  const e = element("section", undefined, cls);
  panel.append(e);
  return e;
}
// Keep completed rows in place for this visit so repeated purchases don't move the list.
const boughtHere = new Set();
function chooseTab(name) {
  boughtHere.clear();
  if (name === "heroes") {
    previewHero = null;
    heroSubTab = "overview";
  }
  tab = name;
  home();
  window.scrollTo(0, 0);
}
function campGroup(title, caption, parent = panel, open = false, scope = "") {
  const d = element("details", undefined, "camp-group");
  const key = tab + ":" + title + scope;
  d.open = campOpenGroups.get(key) ?? open;
  d.addEventListener("toggle", () => {
    if (d.isConnected) campOpenGroups.set(key, d.open);
  });
  const q = element("summary");
  q.append(element("span", title), element("small", caption || ""));
  d.append(q);
  const body = element("div", undefined, "camp-group-body");
  d.append(body);
  parent.append(d);
  return body;
}
function campWorld() {
  return E.worlds[profile.world];
}
function campAtmosphere(w) {
  const el = $("home"),
    p = campTheme(w.id);
  el.dataset.world = w.id;
  el.dataset.tab = tab;
  el.style.setProperty("--camp-scene", 'url("' + campVista(w.id) + '")');
  el.style.setProperty("--camp-sky", p[0]);
  el.style.setProperty("--camp-accent", p[2]);
  el.style.setProperty("--camp-mist", p[3]);
  el.style.setProperty("--camp-near", p[5]);
}
function campProgress(active) {
  const total = active?.historyView
    ? active.stages === 3
      ? 3
      : active.stages === 6
        ? 6
        : 5
    : active
      ? lastBoard(active) + 1
      : adventureBoards(profile.world) + 1;
  const exp = active && (active.historyView || E.coreExpedition(active)),
    wave = exp
      ? Math.max(1, Math.min(total, active.phase === "draft" ? active.wave + 1 : active.wave))
      : 1,
    done = exp ? new Set((active.stageResults || []).map((x) => x.stage)) : new Set(),
    track = element("div", undefined, "camp-stage-track");
  const w = active ? E.worldOf(active) : E.worlds[profile.world];
  track.style.backgroundImage =
    'linear-gradient(#14213536,#151c31c9),url("' + campVista(w.id) + '")';
  track.dataset.world = w.id;
  const road = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  road.setAttribute("viewBox", "0 0 300 90");
  road.setAttribute("preserveAspectRatio", "none");
  road.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(road.namespaceURI, "path");
  track.style.gridTemplateColumns = "repeat(" + total + ",minmax(0,1fr))";
  path.setAttribute(
    "d",
    total === 3
      ? "M50 43 C100 43 100 24 150 24 S200 43 250 43"
      : total === 6
        ? "M25 43 C50 43 50 24 75 24 S100 43 125 43 S150 24 175 24 S200 43 225 43 S250 24 275 24"
        : "M30 43 C60 43 60 24 90 24 S120 43 150 43 S180 24 210 24 S240 43 270 43"
  );
  road.append(path);
  track.append(road);
  track.setAttribute(
    "aria-label",
    exp
      ? "Adventure stage " + wave + " of " + total
      : (total - 1 === 5 ? "Five" : "Four") + " bubble stages and one Guardian"
  );
  for (let i = 1; i <= total; i++) {
    const n = element(
      "div",
      undefined,
      "camp-stage " + (done.has(i) ? "done" : i === wave ? "current" : "")
    );
    n.append(
      i === total ? icon("guardian") : element("span", done.has(i) ? "✓" : String(i)),
      element("small", i === total ? "Guardian" : "Stage " + i)
    );
    track.append(n);
  }
  return track;
}
function campPreview(resume = status()) {
  const active = resume && status() ? s : null,
    w = active ? E.worldOf(active) : E.worlds[profile.world],
    h = E.heroes.find((v) => v.id === (active?.hero || profile.hero)),
    intro = active?.mode === "intro" || (!active && !profile.introDone),
    index = E.worlds.indexOf(w);
  modal(
    active ? "CONTINUE" : "READY TO GO",
    intro ? "First adventure" : w.name,
    active
      ? (active.phase === "draft"
          ? "Upgrade ready"
          : active.boss
            ? "Guardian"
            : "Stage " + active.wave) +
          " · " +
          h.name
      : h.name +
          " · " +
          (intro ? "Learn the basics" : adventureBoards(profile.world) + " stages and a Guardian"),
    "world-" + w.id
  );
  if (!intro && (!active || E.coreExpedition(active))) {
    $("choices").append(campProgress(active));
    const gs = element("div", undefined, "camp-preview-guardians");
    for (const g of active?.boss ? [active.boss] : E.guardians[index]) {
      const tile = element("div");
      tile.append(img("boss-" + g.id), element("strong", g.name));
      gs.append(tile);
    }
    $("choices").append(
      element(
        "h3",
        active?.boss
          ? "Guardian"
          : active?.plannedGuardian
            ? "World guardians"
            : "Possible guardians"
      ),
      gs
    );
  }
  if (active?.plannedGuardian && !active.boss && !intro) {
    const upcoming = E.guardianById(active.plannedGuardian);
    if (upcoming) $("choices").append(element("p", "Guardian: " + upcoming.name, "note"));
  }
  if (!intro && !active) {
    const path = G.paths[h.id][profile.progress.paths[h.id]],
      rank = profile.progress.selected[index],
      fav = E.relics.find((a) => a.id === profile.progress.preferred);
    if (path || rank || fav)
      strategyCard(
        [path?.[0], rank ? "Ascension " + rank : "Standard"].filter(Boolean).join(" · "),
        [rank ? G.trials[rank] : "", fav ? "Preferred relic: " + fav.name : ""]
          .filter(Boolean)
          .join(" · ")
      );
  }
  if (!intro) {
    const activeTools = [
      (active?.relicAltar === "ready" ||
        (!active && profile.forgeUnlocks.includes("relicaltar"))) &&
        "Relic Altar",
      (active?.reserveChamber === "ready" ||
        (!active && profile.forgeUnlocks.includes("reservechamber"))) &&
        "Reserve Chamber",
      (active?.secondWind === "ready" ||
        (!active && profile.forgeUnlocks.includes("secondwind"))) &&
        "Second Wind",
    ].filter(Boolean);
    if (activeTools.length)
      $("choices").append(element("p", "Active: " + activeTools.join(" · "), "note"));
  }
  const contract = active
    ? E.contractProgress(active)
    : profile.forgeUnlocks.includes("expeditioncontracts")
      ? E.contractChoices.find((v) => v.id === profile.expeditionContract)
      : null;
  if (!intro && contract)
    $("choices").append(
      element(
        "p",
        contract.name +
          (active ? " (" + contract.value + "/" + contract.goal + ")" : "") +
          " · +" +
          contract.reward +
          " ◈",
        "note"
      )
    );
  action(
    active
      ? "Resume " +
          {
            intro: "tutorial",
            expedition: "Adventure",
            daily: "daily challenge",
            "daily-modifier": "daily challenge",
            popocalypse: "Popocalypse",
          }[active.mode]
      : intro
        ? "Begin guided Adventure"
        : "Play Adventure",
    () => {
      close();
      if (active) enter();
      else begin(intro ? "intro" : "expedition");
    },
    "primary"
  );
  action("Back to camp", close);
}
function settle() {
  if (!s) return;
  const priorWorld = profile.unlockedWorld,
    priorAscension = G.rankOptions(profile, s.world).max;
  const receipt = P.settle(profile, s);
  if (receipt) Object.assign(profile.history[0], { id: s.runId, at: Date.now() });
  if (receipt && s.phase === "won" && E.coreExpedition(s)) {
    if (profile.unlockedWorld > priorWorld)
      s.awards.push(E.worlds[profile.unlockedWorld].name + " unlocked");
    const unlocked = G.rankOptions(profile, s.world).max;
    if (unlocked > priorAscension) s.awards.push("Ascension " + unlocked + " unlocked");
  }
  if (receipt?.amount) A.cue("purse", receipt.amount);
  if (receipt && s.blueprintDiscovered) A.cue("evolve");
}
const glows = new WeakMap();
function purchaseGlow(target) {
  if (!target) return;
  const previous = glows.get(target);
  previous?.animation?.cancel();
  clearTimeout(previous?.timer);
  target.classList.add("purchase-glow");
  const animation = reduced()
    ? null
    : target.animate?.(
        [
          { boxShadow: "inset 0 0 0 2px #ffda8b, inset 0 0 20px #ffca6144" },
          { boxShadow: "inset 0 0 0 1px #ffda8b00, inset 0 0 8px #ffca6100" },
        ],
        { duration: 520, easing: "ease-out", fill: "forwards" }
      );
  const timer = setTimeout(() => {
    animation?.cancel();
    target.classList.remove("purchase-glow");
    glows.delete(target);
  }, 520);
  glows.set(target, { animation, timer });
}
function home() {
  if (playing) requestSync(true);
  $("powerRibbon")?.remove();
  resetEffects();
  if (playing) tab = "play";
  rowFX = null;
  bossIntro = null;
  bossAttackFX = null;
  restingAim = { x: E.OX, y: E.OY - 100 };
  document.documentElement.classList.remove("game-locked", "opening-locked");
  $("opening").hidden = true;
  launcherHeld = false;
  pointerOrigin = null;
  gateFX = [];
  openGates.clear();
  boardCache = null;
  pendingTarget = null;
  pointerStart = null;
  chapterSeen = "";
  impactEvent = null;
  reactionFX = [];
  companionFX = [];
  launcherFX = [];
  formationFX = null;
  playing = false;
  settling = false;
  queuedAim = null;
  landing = null;
  entryAt = -Infinity;
  guideCache = null;
  director.reset();
  lastBossVisual = null;
  stopIdle();
  busy = false;
  pointer = null;
  aim = null;
  flight = null;
  particles = [];
  guide = null;
  callout = null;
  offsetMotion = null;
  bossPulse = 0;
  shotFlash = 0;
  cachedTrace = null;
  lastEncounter = "";
  animation++;
  settle();
  const world = campWorld();
  campAtmosphere(world);
  $("featuredWorld").textContent =
    { play: "Pop Camp", heroes: "Heroes", forge: "Forge", journal: "Journal" }[tab] || "Worlds";
  A.setScene("camp-" + (tab === "play" ? E.worlds[0] : world).id);
  A.setIntensity(0);
  $("game").hidden = true;
  $("overlay").hidden = true;
  $("home").inert = false;
  $("home").hidden = false;
  const balance = profile.coins.toLocaleString();
  $("coins").textContent = balance;
  $("currencyBtn").setAttribute("aria-label", "Open Forge, " + plural(profile.coins, "Moonstone"));
  $("campBanner").hidden = tab !== "play";
  const banner = $("campBanner");
  banner.querySelector(".banner-art").src = artPath("world-" + world.id);
  setHeroScene(banner.querySelector(".camp-world-painting"), profile.hero);
  for (const b of $("tabs").querySelectorAll("button")) {
    b.classList.toggle(
      "active",
      b.dataset.tab === tab || (tab === "guardians" && b.dataset.tab === "worlds")
    );
    b.setAttribute(
      "aria-current",
      b.dataset.tab === tab || (tab === "guardians" && b.dataset.tab === "worlds")
        ? "page"
        : "false"
    );
  }
  panel.replaceChildren();
  if (tab === "play") playPanel();
  else if (tab === "worlds") worldPanel();
  else if (tab === "heroes") heroPanel();
  else if (tab === "guardians") guardianPanel();
  else if (tab === "forge") forgePanel();
  else journalPanel();
  save();
}
function playPanel() {
  const active = status() ? s : null,
    w = active ? E.worldOf(active) : E.worlds[profile.world],
    h = E.heroes.find((v) => v.id === (active?.hero || profile.hero));
  const adventure = $("campAdventure");
  adventure.replaceChildren();
  const loadout = element("div", undefined, "camp-loadout"),
    hero = button(
      "Hero",
      E.heroes.find((v) => v.id === profile.hero).name,
      () => chooseTab("heroes"),
      "camp-loadout-card"
    ),
    world = button(
      "World",
      E.worlds[profile.world].name,
      () => chooseTab("worlds"),
      "camp-loadout-card"
    );
  hero.prepend(img(profile.hero));
  world.prepend(img("world-" + E.worlds[profile.world].id));
  loadout.append(hero, world);
  adventure.append(loadout);
  const actions = element("div", undefined, "camp-primary-stack");
  const play = element("button", undefined, "primary camp-cta" + (active ? " has-saved" : ""));
  play.type = "button";
  play.setAttribute("aria-label", active ? "Continue" : "Launch adventure");
  play.onclick = () => {
    A.unlock();
    if (active && (active.mode === "intro" || active.styleRules === 1)) enter();
    else campPreview(!!active);
  };
  const playCopy = element("span", undefined, "camp-cta-copy");
  playCopy.append(element("strong", active ? "Continue" : "Launch adventure"));
  if (active) {
    const savedLine =
      w.name +
      " · " +
      (pickingHero(active) ? "Pick a hero" : h.name) +
      " · " +
      (active.phase === "draft"
        ? "Upgrade ready"
        : active.boss
          ? "Guardian"
          : "Stage " + active.wave);
    playCopy.append(element("span", savedLine, "camp-saved"));
  } else {
    playCopy.append(
      element(
        "span",
        profile.introDone
          ? w.name + " · " + adventureBoards(profile.world) + " stages and a Guardian"
          : "Start your first run",
        "camp-cta-sub"
      )
    );
  }
  play.append(playCopy);
  actions.append(play);
  if (active) {
    actions.append(button("New adventure", null, () => campPreview(false), "secondary camp-new"));
  }
  adventure.append(actions);
  const other = element("section", undefined, "camp-other-modes");
  other.setAttribute("aria-labelledby", "campModesTitle");
  const title = element("h2", "Other modes");
  title.id = "campModesTitle";
  const row = element("div", undefined, "camp-other-modes-row");
  const popBtn = button(
    "Popocalypse",
    needsFullGame("popocalypse") ? "Full game" : "Endless waves",
    () => begin("popocalypse"),
    "camp-mode-link"
  );
  popBtn.prepend(glyph(30));
  popBtn.setAttribute(
    "aria-label",
    needsFullGame("popocalypse") ? "Popocalypse, full game" : "Popocalypse"
  );
  const dailyBtn = button(
    "Daily Challenge",
    "Today’s board",
    () => begin("daily"),
    "camp-mode-link"
  );
  dailyBtn.prepend(glyph(21));
  dailyBtn.setAttribute("aria-label", "Daily Challenge");
  row.append(popBtn, dailyBtn);
  other.append(title, row);
  adventure.append(other);
}
function showHelp() {
  modal(
    "HELP",
    "How to play",
    "Slide left or right on the shooter and release to fire. Match 3 of a color to pop them, and cut supports to drop big clusters. Tap the board to aim directly, bounce off walls, or tap the next bubble to swap."
  );
  action("Replay guided Adventure", () => {
    close();
    begin("intro");
  });
  if (!profile.introDone)
    action("Play Adventure", () => {
      close();
      begin("expedition");
    });
  action("Close", close);
}
function showOpening() {
  document.documentElement.classList.add("opening-locked");
  window.scrollTo(0, 0);
  $("home").hidden = true;
  $("opening").hidden = false;
}
function leaveOpening(start) {
  profile.welcomeSeen = true;
  save();
  document.documentElement.classList.remove("opening-locked");
  $("opening").hidden = true;
  if (start) begin("intro");
  else home();
}

function worldPanel() {
  const w = E.worlds[profile.world],
    progress = profile.progress,
    record = profile.records.worlds[profile.world],
    heading = element("header", undefined, "forge-heading world-feature-title"),
    honor = G.honor(progress.best[profile.world]);
  heading.style.backgroundImage = 'url("' + artPath("world-" + w.id) + '")';
  heading.append(
    element("h2", w.name),
    element(
      "span",
      record.wins
        ? plural(record.wins, "win") +
            " · Best score " +
            record.score.toLocaleString() +
            " · Largest drop " +
            record.drop
        : "No wins yet",
      "atlas-score"
    )
  );
  if (honor)
    heading.append(
      element(
        "span",
        "✦ " + honor + " · Ascension " + progress.best[profile.world],
        "rank-seal " + honor.toLowerCase()
      )
    );
  const body = element("div", undefined, "ledger");
  body.id = "managementBody";
  body.tabIndex = 0;
  body.dataset.task = "worlds";
  panel.append(heading, body);
  const ws = element("div", undefined, "world-gallery");
  E.worlds.forEach((v, i) => {
    const b = element("button", undefined, "world" + (i === profile.world ? " selected" : ""));
    b.type = "button";
    b.disabled = i > profile.unlockedWorld;
    b.setAttribute("aria-pressed", String(i === profile.world));
    b.append(img("world-" + v.id));
    const label = element("span", v.name);
    const paid = !b.disabled && needsFullGame("expedition", i);
    if (b.disabled || paid) label.append(element("small", paid ? "Full game" : "Locked"));
    b.append(label);
    b.onclick = () => {
      if (paid) {
        showFullGame(refreshManagement);
        return;
      }
      profile.world = i;
      refreshManagement();
    };
    ws.append(b);
  });
  body.append(ws);
  const link = (cell, name, text, open) => {
    const b = element("button", undefined, "forge-link"),
      copy = element("span");
    b.type = "button";
    copy.append(element("strong", name), element("small", text));
    b.append(glyph(cell), copy);
    b.onclick = () => {
      A.unlock();
      open();
    };
    body.append(b);
  };
  if (record.wins) {
    const level = progress.selected[profile.world];
    link(
      23,
      "Difficulty · " + (level ? "Ascension " + level : "Standard"),
      progress.best[profile.world]
        ? "Highest cleared: Ascension " + progress.best[profile.world] + " of 10"
        : "Win again with harder rules, one level at a time",
      () => ascensionPanel(profile.world)
    );
  }
  const activeMods = progress.modifiers || [];
  link(
    22,
    "Challenge Modifiers" + (activeMods.length ? " · " + activeMods.length + " on" : ""),
    activeMods.length
      ? "Earn " +
          Math.round(G.modifierMultiplier(activeMods) * 100) +
          "% more Moonstones on victory in any world"
      : "Make Adventures harder in any world for more Moonstones",
    modifiersModal
  );
  body.append(element("h2", "Guardians"));
  const grid = element("div", undefined, "guardian-grid");
  E.guardians.flat().forEach((g, i) => {
    const b = element("button", undefined, "guardian");
    b.type = "button";
    b.onclick = () => {
      A.unlock();
      guardianPreview(i);
    };
    b.append(img("boss-" + g.id));
    const meta = element("div", undefined, "guardian-meta");
    meta.append(element("strong", g.name));
    const sub = element("div", undefined, "guardian-sub");
    sub.append(element("small", E.worlds[Math.floor(i / 2)].name));
    const wins = profile.records.trophies[g.id];
    if (wins || profile.discoveredGuardianBlueprints.includes(g.id)) {
      const medal = element("span", wins ? "★ " + wins : "★", "atlas-medal");
      medal.setAttribute("aria-label", wins ? plural(wins, "victory", "victories") : "Defeated");
      sub.append(medal);
    }
    meta.append(sub);
    if (progress.marks[g.id]?.crest) meta.append(element("span", "✦ Ascendant", "ascension-crest"));
    b.append(meta);
    grid.append(b);
  });
  body.append(grid);
}
// The three parts of a fight, numbered to match the pips on the Guardian.
const moveSteps = (o, current = 0) =>
  o.phases.map((text, i) => {
    const row = element("p", i + 1 + ". " + text, "note");
    if (i + 1 === current) row.setAttribute("aria-current", "step");
    return row;
  });
function guardianPreview(i) {
  const g = E.guardians.flat()[i],
    w = E.worlds[Math.floor(i / 2)],
    o = guardianMoves[g.id];
  modal("GUARDIAN", g.name, w.name, "boss-" + g.id);
  $("choices").append(
    element("h3", o.verb),
    ...moveSteps(o),
    element("h3", "Attack"),
    element("p", o.attack, "note")
  );
  const r = E.relics.find((v) => v.guardian === g.id);
  if (r)
    $("choices").append(
      element("h3", "Guardian blueprint"),
      element(
        "p",
        r.name +
          " · " +
          (profile.craftedGuardianRelics.includes(r.id)
            ? "Crafted"
            : profile.discoveredGuardianBlueprints.includes(g.id)
              ? "Discovered"
              : "Defeat to discover") +
          ". " +
          effectText(r),
        "note"
      )
    );
  action("Close", close, "primary");
}
function modifiersModal() {
  const active = profile.progress.modifiers || [],
    bonus = Math.round(G.modifierMultiplier(active) * 100);
  askChoice(
    "",
    "Challenge Modifiers",
    active.length
      ? "Win to earn " + bonus + "% more Moonstones."
      : "Make Adventures harder to earn more Moonstones."
  );
  setTopClose("Done", close);
  for (const m of G.modifiers) {
    const on = active.includes(m.id);
    const card = optionCard({
      name: m.name,
      tag: "+" + Math.round(m.mult * 100) + "%",
      text: m.desc,
      cls: "toggle-option" + (on ? " selected" : ""),
      pick: () => {
        if (P.toggleModifier(profile, m.id)) {
          save();
          home();
          modifiersModal();
        }
      },
    });
    card.setAttribute("aria-pressed", String(on));
  }
  $("choices").append(element("p", "Each one also makes Guardian boards drop faster.", "note"));
}
function guardianHelp() {
  const v = moveView(s);
  if (!playing || !v || busy || flight || !$("overlay").hidden || s.phase !== "play") return;
  const b = s.boss,
    o = guardianMoves[b.id];
  modal("GUARDIAN", b.name, v.title);
  $("overlay").classList.add("guardian-help");
  $("choices").append(
    ...(b.stages > 1 ? moveSteps(o, b.stage) : [element("p", v.detail, "note")]),
    element("h3", "Next attack"),
    element("p", o.attack, "note"),
    element(
      "p",
      "The board drops in " +
        plural(b.countdown, "shot") +
        ". " +
        v.title +
        " to stop it and double your next hit.",
      "note"
    ),
    element("p", "Other matches still do a little damage.", "note")
  );
  action("Return to game", close, "primary");
}
function guardianPanel() {
  tab = "worlds";
  worldPanel();
}
// Zero-based cells in the six-column illustration sheet.
function glyph(cell) {
  const art = element("span", undefined, "camp-glyph");
  art.setAttribute("aria-hidden", "true");
  art.style.backgroundPosition = (cell % 6) * 20 + "% " + Math.floor(cell / 6) * 20 + "%";
  return art;
}
function managementTabs(label, options, selected, change, locked = false) {
  const nav = element("div", undefined, "management-tabs");
  nav.setAttribute("role", "tablist");
  nav.setAttribute("aria-label", label);
  const body = element("div", undefined, "ledger");
  body.id = "managementBody";
  body.tabIndex = 0;
  body.setAttribute("role", "tabpanel");
  for (const [id, name, art, color] of options) {
    const b = element("button", name);
    b.type = "button";
    b.disabled = locked && id !== "overview";
    b.id = "manage-" + id;
    b.setAttribute("role", "tab");
    b.setAttribute("aria-controls", body.id);
    b.setAttribute("aria-selected", String(id === selected));
    b.tabIndex = id === selected ? 0 : -1;
    if (art !== undefined) {
      b.prepend(glyph(art));
      b.style.setProperty("--station-color", color);
    }
    if (id === selected) body.setAttribute("aria-labelledby", b.id);
    b.onclick = () => {
      A.unlock();
      change(id);
      home();
      $(b.id)?.focus({ preventScroll: true });
    };
    nav.append(b);
  }
  nav.onkeydown = (e) => {
    const n = options.length,
      i = options.findIndex(([id]) => id === selected);
    const target = {
      ArrowLeft: i - 1,
      ArrowRight: i + 1,
      Home: 0,
      End: n - 1,
    }[e.key];
    if (target === undefined) return;
    e.preventDefault();
    nav.children[(target + n) % n].click();
  };
  panel.append(nav, body);
  return body;
}
function refreshManagement() {
  const scroll = $("managementBody")?.scrollTop || 0;
  const ownedOpen = panel.querySelector(".owned")?.open;
  const key = document.activeElement.id;
  const item = document.activeElement.closest("[data-upgrade]")?.dataset.upgrade;
  home();
  const owned = panel.querySelector(".owned");
  if (owned && ownedOpen !== undefined) owned.open = ownedOpen;
  if ($("managementBody")) $("managementBody").scrollTop = scroll;
  if (key && $(key) && !$(key).disabled) $(key).focus({ preventScroll: true });
  else if (item)
    panel.querySelector('[data-upgrade="' + item + '"]')?.focus({ preventScroll: true });
}
function line(parent, title, desc) {
  const row = element("div", undefined, "ledger-line");
  row.append(element("strong", title), element("p", desc));
  parent.append(row);
  return row;
}
function heroPanel() {
  const h =
    E.heroes.find((v) => v.id === previewHero) || E.heroes.find((v) => v.id === profile.hero);
  const id = h.id,
    owned = profile.unlockedHeroes.includes(id),
    level = P.heroLevel(profile, id);
  const overview = heroSubTab === "overview";
  const body = managementTabs(
    "Heroes",
    [
      ["overview", "Overview"],
      ["training", "Training"],
      ["loadout", "Loadout"],
      ["story", "Story"],
    ],
    heroSubTab,
    (v) => {
      heroSubTab = v;
    },
    !owned
  );
  body.dataset.task = heroSubTab;
  const header = element("div", undefined, "hero-portrait" + (overview ? "" : " compact"));
  const portrait = id === "ember" ? element("div", undefined, "scene-ember") : img(id);
  if (id !== "ember") {
    const world =
      { lumi: "frostpeak", volt: "storm-isles", nyx: "void-citadel", rook: "cinderforge" }[id] ||
      "bloomwood";
    header.style.backgroundImage = 'url("' + artPath("world-" + world) + '")';
  }
  portrait.classList.add("hero-stage-actor");
  const info = element("div", undefined, "hero-feature-info");
  info.append(element("h2", h.name), element("span", owned ? "Level " + level : "Locked"));
  if (owned) {
    if (profile.hero === id) info.append(element("strong", "Equipped"));
    else
      info.append(
        button(
          "Equip " + h.name,
          null,
          () => {
            profile.hero = id;
            refreshManagement();
          },
          "primary"
        )
      );
  } else {
    const next = P.nextRecruit(profile)?.id === id;
    info.append(
      button(
        next ? "Next recruit" : "Recruit next",
        null,
        () => {
          if (P.selectRecruit(profile, id)) refreshManagement();
        },
        "primary",
        next
      )
    );
  }
  header.append(portrait, info);
  panel.prepend(header);
  heroRoster(id);
  if (!overview) {
    if (heroSubTab === "training") heroTraining(body, h, level);
    if (heroSubTab === "loadout") heroLoadout(body, h);
    if (heroSubTab === "story") heroStory(body, h);
    return;
  }
  if (!owned) {
    // Keep returning players who missed an earlier recruitment on the correct requirement.
    const catchUp =
      profile.unlockedHeroes.length < 3 + profile.records.worlds.filter((w) => w.wins).length;
    body.append(
      element(
        "p",
        catchUp
          ? "Win an Adventure to meet your next recruit."
          : "Win an Adventure in a new world to meet your next recruit."
      )
    );
  }
  const power = E.abilities.find((a) => a.id === h.ability),
    sig = E.signatures.find((v) => v.id === id);
  body.append(element("p", h.desc, "play-style"));
  function ability(label, name, text, art) {
    const row = element("div", undefined, "ability-row");
    const copy = element("div");
    copy.append(element("strong", label), element("h3", name), element("p", text));
    row.append(art, copy);
    body.append(row);
    return copy;
  }
  ability(
    "Power",
    power.name,
    effectText(power, adventure, E.perkEffects("arsenal", profile.upgrades.arsenal).power),
    id === "ember" ? glyph(15) : icon(V.iconFor(power))
  );
  const ready = profile.signatureHeroes.includes(id);
  const special = ability(
    "Special",
    sig.name,
    sig.desc,
    glyph({ ember: 16, lumi: 4, volt: 14, pip: 17, moss: 8, nyx: 30, tansy: 33, rook: 21 }[id])
  );
  if (!ready)
    special.append(
      element(
        "small",
        level >= 2
          ? "Finish a run with " + h.name + " to unlock this Special."
          : "Reach Level 2 or win an Adventure with " + h.name + "."
      )
    );
  if (!owned) {
    line(body, heroFeats[id].name, heroFeats[id].desc);
    body.append(button("Preview costumes", null, () => costumeGallery(id)));
  }
}
// Stays put above the menu while the hero text above it scrolls.
function heroRoster(id) {
  const grid = element("div", undefined, "portrait-grid");
  grid.setAttribute("role", "group");
  grid.setAttribute("aria-label", "Hero roster");
  for (const hero of E.heroes) {
    const unlocked = profile.unlockedHeroes.includes(hero.id);
    const b = button(
      hero.name,
      null,
      () => {
        previewHero = hero.id;
        // Only Overview is open for a hero you haven't recruited.
        if (!unlocked) heroSubTab = "overview";
        home();
        $("pick-" + hero.id).focus({ preventScroll: true });
      },
      "portrait-pick" + (unlocked ? "" : " locked")
    );
    b.id = "pick-" + hero.id;
    b.setAttribute("aria-pressed", String(hero.id === id));
    b.setAttribute(
      "aria-label",
      hero.name +
        ", " +
        (unlocked
          ? "Level " +
            P.heroLevel(profile, hero.id) +
            (hero.id === profile.hero ? ", equipped" : "")
          : P.nextRecruit(profile)?.id === hero.id
            ? "next recruit"
            : "locked")
    );
    b.prepend(img(hero.id));
    grid.append(b);
  }
  panel.append(grid);
}
function heroTraining(body, h, level) {
  const id = h.id,
    feat = heroFeats[id];
  line(
    body,
    "Level " + level,
    ((profile.heroXP[id] || 0) % 100) + " of 100 XP to Level " + (level + 1)
  ).append(element("strong", feat.name), element("p", feat.desc));
  if (profile.signatureHeroes.includes(id))
    body.append(element("p", "Matches and mastery feats fill the Special meter."));
  investmentPanel("hero", id, body);
  heroPaths(body, id);
  const grants = campGroup("Mastery bonuses", "", body);
  const talents = P.talents(profile, id);
  for (const skill of E.heroSkills) {
    const n = talents[skill.id];
    const effect = (rank) =>
      ({
        power:
          "Your Special meter holds " +
          E.signatureCost({ heroSkills: { power: rank } }) +
          " charges.",
        supply: rank
          ? "Start with " +
            E.ammoTypes
              .slice(0, rank)
              .map((a) => a.name)
              .join(", ") +
            " ammo."
          : "No extra ammo.",
        tempo: rank
          ? "Every third match in a streak clears one miss. " +
            (rank === 1
              ? "Do this twice to delay incoming rows by a shot."
              : "Each time also delays incoming rows by a shot.")
          : "No extra lift.",
      })[skill.id];
    const row = line(grants, skill.name, effect(n));
    if (n < skill.max)
      row.append(element("p", "Level " + (skill.level + 2 * n) + " · " + effect(n + 1)));
  }
}
function heroStory(body, h) {
  const id = h.id,
    story = E.heroCampaigns.find((v) => v.id === id),
    record = profile.campaigns[id],
    stats = profile.heroStats[id];
  const reward = { lumi: " and Flurry", rook: " and Cog", nyx: " and Dot" }[id] || "";
  const row = line(body, story.title, story.story);
  row.append(
    element(
      "p",
      record?.completed
        ? "Completed. Best score " + (record.best || 0).toLocaleString() + "."
        : "Finish all " + story.chapters.length + " chapters for the Verdant costume" + reward + "."
    ),
    button(
      (record?.completed ? "Replay " : "Start ") + story.title,
      needsFullGame("expedition", story.world) ? "Full game" : null,
      () =>
        begin("expedition", true, {
          hero: id,
          world: story.world,
          companion: profile.companion,
          contractId: profile.expeditionContract,
        }),
      "primary"
    )
  );
  body.append(element("h3", "Hero quests"));
  for (const q of P.heroQuests(profile, id)) {
    const reward =
      q.reward +
      " Moonstones" +
      (q.costume
        ? " and the Festival costume"
        : q.title
          ? " and the " + heroFeats[id].title + " title"
          : q.signature && !profile.signatureHeroes.includes(id)
            ? " and the Special power"
            : "");
    line(
      body,
      q.desc,
      (q.claimed ? "Earned" : Math.min(q.target, q.value) + " of " + q.target) + " · " + reward
    );
  }
  const records = campGroup(h.name + "’s stats", P.heroTitle(profile, id), body);
  for (const [label, k] of [
    ["Wins", "wins"],
    ["Mastery feats", "feats"],
    ["Guardian counters", "counters"],
    ["Guardians defeated", "bosses"],
    ["Bubbles cleared", "clears"],
    ["Wall bounces", "banks"],
    ["Shots with special ammo", "specials"],
    ["Largest cascade", "cascade"],
  ])
    records.append(element("p", label + " · " + (stats[k] || 0).toLocaleString()));
}
function heroLoadout(body, h) {
  const look = P.costumeCatalog.find((c) => c.id === profile.equippedCostumes[h.id]);
  const launcher = E.launchers.find((l) => l.id === profile.launcher);
  const pet = E.companions.find((p) => p.id === profile.companion);

  const launchers = campGroup("Launcher", launcher.name, body);
  launchers.previousElementSibling.prepend(icon("launcher"));
  investmentPanel("launcher", launcher.id, launchers);
  for (const l of E.launchers) {
    const owned = profile.unlockedLaunchers.includes(l.id),
      active = l.id === launcher.id;
    const b = button(
      active
        ? l.name + " equipped"
        : owned
          ? "Equip " + l.name
          : "Buy " + l.name + " for " + l.cost + " Moonstones",
      effectText(l),
      () => {
        if (!owned && !P.unlock(profile, "launcher", l.id)) return;
        profile.launcher = l.id;
        refreshManagement();
      },
      "choice" + (active ? " selected" : ""),
      active || (!owned && profile.coins < l.cost)
    );
    b.dataset.purchase = b.id = "launcher-" + l.id;
    launchers.append(b);
  }
  const pets = campGroup("Companion", pet?.name || "Traveling alone", body);
  if (pet) {
    const portrait = element("img");
    portrait.src = Adventure.companionArt(pet.id);
    portrait.alt = "";
    pets.previousElementSibling.prepend(portrait);
    investmentPanel("companion", pet.id, pets);
  } else pets.previousElementSibling.prepend(icon("hero"));
  companionPanel(pets, refreshManagement, h);
  const outfit = button("Costume", look.name, () => costumeGallery(h.id), "costume-link");
  outfit.prepend(img(h.id));
  body.append(outfit);
  const active = E.heroes.filter(
    (v) => profile.unlockedHeroes.includes(v.id) && P.heroLevel(profile, v.id) >= 4
  );
  const auras = campGroup("Squad auras", active.length + " active", body);
  auras.previousElementSibling.prepend(icon("prism"));
  if (profile.forgeUnlocks.includes("auraamplifier"))
    auras.append(
      element(
        "p",
        "Aura Amplifier adds 50% to the gold shown here, rounded up. Auras that hit bubbles hit one more."
      )
    );
  for (const hero of [h, ...E.heroes.filter((v) => v.id !== h.id)]) {
    const lv = profile.unlockedHeroes.includes(hero.id) ? P.heroLevel(profile, hero.id) : 0;
    const row = element("div", undefined, "ledger-line");
    row.append(img(hero.id), element("strong", hero.name + (lv >= 4 ? " · Active" : "")));
    for (const [level, gift] of [
      [4, gifts],
      [6, gifts2],
      [10, gifts3],
    ]) {
      row.append(element("p", (lv >= level ? "" : "Level " + level + " · ") + gift[hero.id]));
      if (lv < level) break;
    }
    auras.append(row);
  }
}
function investmentPanel(kind, id, parent) {
  const item = P.investment(profile, kind, id);
  const { level, max, required, cost } = item;
  const section = element("section", undefined, "ledger-line");
  section.dataset.purchase = "train-" + id;
  section.append(element("h3", "Training level " + level + " of " + max));
  const effect = (i) =>
    training[id][i] + (i === 4 && kind !== "hero" ? " Works even when unequipped." : "");
  if (level) section.append(element("p", "Learned · " + effect(level - 1)));
  if (level < max) {
    const locked = kind === "hero" && P.heroLevel(profile, id) < required;
    section.append(element("p", "Next · " + effect(level)));
    const b = button(
      "Train for " + cost + " Moonstones",
      locked ? "Requires Level " + required : null,
      () => {
        if (P.buyInvestment(profile, kind, id)) {
          A.cue("evolve");
          refreshManagement();
        }
      },
      "primary",
      !item.available
    );
    b.id = "train-" + id;
    section.append(b);
  }
  if (level > 1 || level + 1 < max) {
    const more = campGroup("All training levels", "", section, false, kind);
    training[id].forEach((desc, i) =>
      line(
        more,
        i +
          1 +
          ". " +
          (i < level
            ? "Learned"
            : (kind === "hero" ? "Level " + (2 + 2 * i) + " · " : "") +
              prices[kind][i] +
              " Moonstones"),
        effect(i)
      )
    );
  }
  parent.append(section);
}
function showcase(id, costume, world, caption, victory = false) {
  const stage = element("figure", undefined, "hero-showcase"),
    surface = element("canvas");
  stage.style.backgroundImage =
    'linear-gradient(90deg,#12203120,#121728bc),url("' + campVista(world) + '")';
  stage.style.setProperty("--ink", heroMarks[id][1]);
  surface.width = 248;
  surface.height = 268;
  surface.setAttribute("aria-hidden", "true");
  stage.append(surface, element("figcaption", caption));
  const c = surface.getContext("2d"),
    actor = actorURL(id) ? image("actor-" + id) : null,
    portrait = image(id);
  let frame = 0,
    at = null;
  function repaint() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function draw(now) {
    frame = 0;
    if (!stage.isConnected || $("overlay").hidden || !stage.closest("#choices")) return;
    const loaded = actor?.complete && actor.naturalWidth > 0,
      still = reduced();
    if (loaded && at === null) at = now;
    const t = still || at === null ? 0 : Math.min(1, (now - at) / 850);
    c.clearRect(0, 0, 248, 268);
    c.save();
    c.scale(2, 2);
    c.translate(62, 124);
    c.scale(1.25, 1.25);
    paintActor(
      c,
      actor,
      portrait,
      id,
      0,
      0,
      now,
      still,
      { name: victory ? "celebrate" : "cast", progress: t },
      180,
      costume
    );
    c.restore();
    if (loaded && !still && t < 1) repaint();
  }
  repaint();
  for (const art of [actor, portrait])
    if (art && !art.complete) art.addEventListener("load", repaint, { once: true });
  return stage;
}

function costumeGallery(id) {
  const h = E.heroes.find((v) => v.id === id),
    story = E.heroCampaigns.find((v) => v.id === id);
  modal("WARDROBE", h.name, "");
  const gallery = element("div", undefined, "looks"),
    frame = element("div");
  frame.dataset.purchase = "costume-" + id;
  function previewLook(costume) {
    frame.replaceChildren(
      showcase(id, costume.id, E.worlds[story.world].id, costume.name + ". " + costume.desc)
    );
    if (profile.unlockedHeroes.includes(id)) {
      const owned = profile.costumes[id].includes(costume.id),
        equipped = profile.equippedCostumes[id] === costume.id;
      const cost = costume.cost,
        price = cost + " Moonstones";
      const source =
        costume.id === "festival" ? "Perform 10 mastery feats" : "Complete this hero’s story";
      frame.append(
        button(
          equipped
            ? "Equipped"
            : owned
              ? "Equip"
              : costume.quest
                ? source
                : "Buy and equip for " + price,
          null,
          () => {
            if (P.equipCostume(profile, id, costume.id)) {
              A.cue("evolve");
              save();
              refreshManagement();
              costumeGallery(id);
            }
          },
          "choice",
          equipped || (!owned && (costume.quest || profile.coins < cost))
        )
      );
    }
    for (const b of gallery.children)
      b.setAttribute("aria-pressed", String(b.dataset.look === costume.id));
  }
  for (const look of P.costumeCatalog) {
    if (look.premium && !profile.royalCloaks) continue;
    const item = button(look.name, null, () => previewLook(look));
    item.dataset.look = look.id;
    item.style.setProperty("--ink", look.tint);
    gallery.append(item);
  }
  $("choices").append(frame, gallery);
  previewLook(
    P.costumeCatalog.find((a) => a.id === profile.equippedCostumes[id]) || P.costumeCatalog[0]
  );
  action("Back to hero", close);
}

function storyFinish() {
  const story = E.heroCampaigns.find((v) => v.id === s.campaign);
  if (!story) return;
  const card = showcase(
    s.hero,
    "verdant",
    E.worlds[story.world].id,
    story.title + " · Verdant costume unlocked",
    true
  );
  card.classList.add("story-complete");
  $("choices").prepend(card);
}

function strategyCard(title, text, parent = $("choices")) {
  const el = element("div", undefined, "path-info");
  el.append(element("strong", title), element("small", text));
  parent.append(el);
  return el;
}
const powerName = (id) => E.abilities.find((a) => a.id === id)?.name || id;
const partnerFor = (id) => E.relics.find((a) => a.guardian === id);
const ammoNamesShort = {
  bomb: "Bomb",
  pierce: "Piercing",
  homing: "Homing",
  rainbow: "Rainbow",
  split: "Split",
};
function comboText(hero, i) {
  const [evolution, guardian, ammo] = M.pairings[hero][i];
  return (
    "With " +
    powerName(evolution) +
    " and " +
    partnerFor(guardian).name +
    ", " +
    M.goals[hero][i][0].toLowerCase() +
    " to get 1 " +
    ammoNamesShort[ammo] +
    " shot."
  );
}
function relicText(a) {
  const p = s?.progression;
  const awake = p?.attuned?.includes(a.id);
  return [
    effectText(a, s),
    awake && G.awakeningText(a.guardian),
    awake && p.deep && Techniques.describe(Techniques.guards[a.guardian][2]) + ".",
    awake && p.mastery && M.awakenings[a.guardian],
    a.id === p?.partner && p.path != null && comboText(s.hero, p.path),
    awake &&
      a.id === p.partner &&
      "This combo also clears a miss or delays the Guardian by one shot.",
  ]
    .filter(Boolean)
    .join(" ");
}
function pathProgress() {
  const p = s.progression,
    m = p.mastery;
  if (G.pathFor(s)) {
    const [id, g] = M.pairing(s);
    strategyCard(G.pathFor(s)[0] + (p.rank ? " · Ascension star" : ""), M.masteryText(s));
    strategyCard(
      (s.build[id] ? "✓ " : "") +
        powerName(id) +
        " + " +
        (s.relics.includes(p.partner) ? "✓ " : "") +
        partnerFor(g).name,
      M.goals[s.hero][p.path][0] + " to get 1 " + ammoNamesShort[M.pairing(s)[2]] + " shot."
    );
  }
  const primed = [
    m.shield && "Momentum shield",
    m.guard && "Guardian miss shield",
    m.fall && "Anchor cut",
    m.anchor && "Root Heart",
    m.echo && "Echo blast",
    m.tide && "Tide Pearl",
    m.mirror && "Mirror Shard",
    m.prism && "Void Prism",
  ].filter(Boolean);
  if (primed.length) strategyCard("Active effects", primed.join(" · "));
}
function rankTip(id) {
  const f = G.familyOf(id),
    n = f && G.familyDepth(s.build, f);
  const sparks = E.synergyPreview(s, id);
  if (sparks.length) return "✦ Unlocks " + sparks.join(" + ");
  if (f && n === 4) return "✦ " + f.name + " family bonus: " + M.capstones[f.id];
  if (f && n === 2 && Techniques.tracks[f.name]?.[1])
    return "✦ " + f.name + " bonus: " + Techniques.describe(Techniques.tracks[f.name][1]);
  if (s.progression.target && E.recipeNeeds(s, s.progression.target).includes(id))
    return "★ Needed for " + powerName(s.progression.target);
  return "";
}
function routeText(r) {
  const p = s.progression,
    id = r.id;
  if (s.adventureRules && id === "vault" && s.wave === 5)
    return "5 shots. Earn 10 gold per chest and 8 more for all 3 keys.";
  if (s.adventureRules && id === "elite")
    r = { ...r, desc: World.elite(s).desc + " Rows arrive sooner. Win a relic." };
  if (!p?.mastery) {
    let text = r.desc;
    if (id === "elite" && p?.prize) text += " +1 " + powerName(p.prize) + ".";
    return text;
  }
  let text =
    id === "shop" && s.wave === lastBoard(s)
      ? "Last shop before the Guardian."
      : s.adventureRules && id === "elite"
        ? r.desc +
          (!s.paceRules
            ? " Delay the first Guardian attack by 1 shot."
            : p.rank >= 5
              ? ""
              : " The Guardian’s board drops faster.")
        : M.routes[id] || r.desc;
  if (id === "elite") {
    if (p.prize) text += " Gain a level of " + powerName(p.prize) + " if available.";
    if (s.rulesVersion >= 2 && s.fate) text += " Earn 15% more Moonstones on victory.";
  }
  return text;
}
const routeShort = {
  trail: () => "A normal stage. Earn 8 gold.",
  shop: () =>
    (s.wave === lastBoard(s) ? "Last shop before the Guardian. " : "") +
    (s.gold ? "Spend your " + s.gold + " gold" : "You have no gold") +
    (s.progression.discount ? ", and items cost " + s.progression.discount + " less" : "") +
    ".",
  treasury: () => "Double the gold from leftover bubbles.",
  workshop: () => "Upgrade a combo power for free.",
  sanctuary: () => "Get a rainbow shot. Your first Guardian miss won’t count.",
  cache: () => "Pick a relic.",
  mystery: () => "A surprise choice and a free reroll.",
  elite: () =>
    "Win a relic" + (s.rulesVersion >= 2 && s.fate ? " and 15% more Moonstones" : "") + ".",
  vault: () => "A 5-shot bonus round for gold.",
};
const routeIcons = {
  vault: "catalog:vault",
  elite: "shield",
  cache: "relic",
  mystery: "prism",
  treasury: "gold",
};
const routeCost = {
  elite: "Harder",
  treasury: "Faster rows",
  workshop: "Faster rows",
  sanctuary: "Faster rows",
  cache: "Faster rows",
};
function highlights(m, parent) {
  const items = Object.entries(m.counts)
    .sort((a, b) => b[1] - a[1])
    .map(([label, n]) => label + " ×" + n);
  if (items.length) strategyCard("Build highlights", items.join(" · "), parent);
}
function techniqueText(rule) {
  return Techniques.describe(rule);
}
function heroPaths(parent, h) {
  const level = P.heroLevel(profile, h),
    q = profile.progress;
  const section = element("section", undefined, "section-card hero-paths-card");
  const headRow = element("div", undefined, "hero-card-header");
  headRow.append(element("h3", "Specialization"));
  if (level < 2) headRow.append(element("small", "Requires Level 2"));
  section.append(headRow);
  const list = element("div", undefined, "training-list");
  for (const [i, [name]] of G.paths[h].entries()) {
    const picked = q.paths[h] === i;
    const d = G.affinity(h, i);
    const current = M.moves[h][i];
    const b = button(
      (q.badges[G.badgeKey(h, i)] ? "Badge earned · " : "") +
        (picked ? "Equipped " : level >= 2 ? "Choose " : "") +
        name +
        " (" +
        d.name +
        ")",
      current,
      () => {
        q.paths[h] = i;
        save();
        refreshManagement();
      },
      "choice mastery-choice" + (picked ? " selected" : ""),
      level < 2 || picked
    );
    b.id = "specialize-" + i;
    b.dataset.family = d.id;
    list.append(b);
  }
  section.append(list);
  const details = campGroup("Level perks", "", section);
  for (const [i, [name]] of G.paths[h].entries()) {
    const path = element("section", undefined, "level-perks");
    path.append(element("h3", name));
    Techniques.schools[h][i].forEach((rule, k) => {
      const row = element("p");
      row.append(element("strong", "Level " + G.levels[k]), element("span", techniqueText(rule)));
      path.append(row);
    });
    path.append(
      element("p", comboText(h, i)),
      element("p", "After a counter, use your next shot. " + World.followRule(h, i))
    );
    details.append(path);
  }
  parent.append(section);
}
function ascensionPanel(world) {
  const q = profile.progress,
    { max } = G.rankOptions(profile, world),
    label = (n) => (n ? "Ascension " + n : "Standard");
  askChoice(E.worlds[world].name, "Difficulty");
  setTopClose("Done", close);
  const row = element("div", undefined, "stepper"),
    current = element("strong"),
    rules = element("ul", undefined, "level-rules"),
    reward = element("p", undefined, "note"),
    next = element("p", undefined, "note");
  current.setAttribute("aria-live", "polite");
  const step = (symbol, name, by) => {
    const b = element("button", symbol, "step");
    b.type = "button";
    b.setAttribute("aria-label", name);
    b.onclick = () => {
      A.unlock();
      q.selected[world] += by;
      save();
      home();
      ascensionPanel(world);
      $("choices")
        .querySelector('[aria-label="' + name + '"]:enabled')
        ?.focus();
    };
    return b;
  };
  const easier = step("−", "Easier", -1),
    harder = step("+", "Harder", 1);
  const n = q.selected[world];
  current.textContent = label(n);
  easier.disabled = n <= 0;
  harder.disabled = n >= max;
  rules.replaceChildren(
    ...G.trials
      .slice(1, n + 1)
      .reverse()
      .map((text) => element("li", text))
  );
  reward.textContent = n ? "Win to earn " + n * 8 + " more Moonstones." : "The normal rules.";
  next.textContent =
    n === max && max < 10 ? "Win at " + label(n) + " to unlock " + label(n + 1) + "." : "";
  row.append(easier, current, harder);
  $("choices").append(row, rules, reward, next);
}
let guideTab = "combos";
let guideShowAll = false;
function buildGuide(back, reset = true) {
  if (reset) {
    guideTab = "combos";
    guideShowAll = false;
  }
  const p = s.progression,
    name = (id) => E.abilities.find((a) => a.id === id)?.name || id;
  modal("BUILD GUIDE", "Combos & bonuses", "");
  setTopClose("Back", back);
  const parent = $("choices");
  const tabs = element("div", undefined, "segmented-tabs guide-tabs");
  const tabDefs = [
    ["combos", "Combos"],
    ["families", "Families"],
    ["build", "My Build"],
  ];
  for (const [id, label] of tabDefs) {
    const b = element("button", label, "seg-tab" + (guideTab === id ? " active" : ""));
    b.type = "button";
    b.setAttribute("aria-pressed", String(guideTab === id));
    b.onclick = () => {
      guideTab = id;
      buildGuide(back, false);
    };
    tabs.append(b);
  }
  parent.append(tabs);

  if (guideTab === "combos") {
    parent.append(
      element(
        "p",
        p.deep
          ? "Tap a combo to find its powers more often."
          : "Reach the levels shown to unlock a combo.",
        "note guide-intro"
      )
    );
    const entries = E.abilities.filter((v) => v.requires);
    const order = (a) =>
      a.id === p.target
        ? -100
        : p.mastery && a.id === M.pairing(s)?.[0] && !s.build[a.id]
          ? -50
          : s.build[a.id]
            ? -20
            : E.recipeNeeds(s, a.id).length;
    const ordered = entries.sort((a, b) => order(a) - order(b));
    const visible = guideShowAll ? ordered : ordered.slice(0, 6);
    for (const a of visible) {
      const owned = !!s.build[a.id],
        active = p.target === a.id,
        fam = G.familyOf(a.id),
        blocked =
          p.deep &&
          E.recipeNeeds(s, a.id).some(
            (id) => p.removed.includes(id) || s.forgeDraft?.banished.includes(id)
          );
      const card = element(
        "button",
        undefined,
        "choice choice-rich guide-combo-card recipe " +
          Techniques.rarity(a).toLowerCase() +
          (owned || active ? " selected" : "")
      );
      card.type = "button";
      if (fam) card.dataset.family = fam.id;
      card.disabled = !p.deep || owned || (blocked && !active);
      const head = element("div", undefined, "choice-head");
      head.append(
        element("strong", a.name),
        element(
          "span",
          owned
            ? "UNLOCKED"
            : active
              ? "TRACKING"
              : blocked
                ? "UNAVAILABLE"
                : p.deep
                  ? "TRACK"
                  : "COMBO",
          "choice-pill" + (owned || active ? " active" : "")
        )
      );
      const reqs = element("div", undefined, "guide-reqs");
      for (const [reqId, need] of E.recipeRequirements(s, a)) {
        const have = s.build[reqId] || 0;
        reqs.append(
          element(
            "span",
            name(reqId) + " " + Math.min(have, need) + "/" + need,
            "guide-req" + (have >= need ? " met" : "")
          )
        );
      }
      card.append(head, reqs, element("small", upgradeText(a)));
      if (p.deep)
        card.onclick = () => {
          if (E.trackRecipe(s, active ? null : a.id)) {
            save();
            buildGuide(back, false);
          }
        };
      parent.append(card);
    }
    if (ordered.length > 6) {
      parent.append(
        button(
          guideShowAll ? "Show fewer combos" : "Show all " + ordered.length + " combos",
          null,
          () => {
            guideShowAll = !guideShowAll;
            buildGuide(back, false);
          },
          "secondary"
        )
      );
    }
  } else if (guideTab === "families") {
    parent.append(
      element(
        "p",
        p.deep
          ? "Stack powers from the same color family to unlock bonuses at 2, 3, and 5 levels."
          : "Collect 3 levels in the same color family to unlock its bonus.",
        "note guide-intro"
      )
    );
    const sorted = [...G.families].sort(
      (a, b) => G.familyDepth(s.build, b) - G.familyDepth(s.build, a)
    );
    for (const f of sorted) {
      const n = G.familyDepth(s.build, f);
      const card = element("div", undefined, "guide-family-card" + (n > 0 ? " has-ranks" : ""));
      card.dataset.family = f.id;
      const head = element("div", undefined, "choice-head");
      head.append(
        element("strong", f.name),
        element(
          "span",
          n + (n === 1 ? " level" : " levels"),
          "choice-pill" + (n >= 2 ? " active" : "")
        )
      );
      card.append(head);
      if (p.deep) {
        const tiers = element("div", undefined, "guide-tiers");
        Techniques.tracks[f.name].forEach((rule, i) => {
          const req = Techniques.thresholds[i],
            met = n >= req;
          const row = element("div", undefined, "guide-tier" + (met ? " met" : ""));
          row.append(
            element("span", (met ? "✓ " : "") + req, "guide-tier-rank"),
            element(
              "small",
              [Techniques.describe(rule), i === 2 && p.mastery && M.capstones[f.id]]
                .filter(Boolean)
                .join(". ")
            )
          );
          tiers.append(row);
        });
        card.append(tiers);
      } else {
        card.append(element("small", (n >= 3 ? "✓ " : "") + f.bonus));
      }
      parent.append(card);
    }
  } else {
    const heroPath = G.pathFor(s);
    if (heroPath) {
      const perks = Techniques.schools[s.hero][p.path].slice(0, p.tier).map(Techniques.describe);
      strategyCard(
        heroPath[0] + " · " + G.affinity(s.hero, p.path).name,
        [p.mastery && M.moves[s.hero][p.path], ...perks].filter(Boolean).join("\n")
      );
    }
    const ownedPowers = Object.entries(s.build).filter(([, n]) => n > 0);
    if (ownedPowers.length) {
      const box = element("div", undefined, "guide-build-section");
      box.append(element("h3", "Current powers"));
      for (const [id, n] of ownedPowers) {
        const a = E.abilities.find((x) => x.id === id);
        if (!a) continue;
        const fam = G.familyOf(id);
        const row = element("div", undefined, "guide-power-row");
        if (fam) row.dataset.family = fam.id;
        row.append(
          element("strong", a.name + (a.requires ? "" : " · Level " + n)),
          element("small", effectText(a, s, n))
        );
        box.append(row);
      }
      parent.append(box);
    } else {
      parent.append(element("p", "No powers picked yet this run.", "note"));
    }
    if (s.relics.length) {
      const box = element("div", undefined, "guide-build-section");
      box.append(element("h3", "Relics"));
      for (const id of s.relics) {
        const r = E.relics.find((x) => x.id === id);
        if (!r) continue;
        const row = element("div", undefined, "guide-power-row");
        row.append(element("strong", r.name), element("small", relicText(r)));
        box.append(row);
      }
      parent.append(box);
    }
    if (s.boss && p.deep) {
      strategyCard(
        "Guardian challenge",
        Techniques.challenge(s.boss.id) +
          " (" +
          p.progress +
          "/" +
          Techniques.guards[s.boss.id][1] +
          ")"
      );
    }
  }
}
const sentence = (text) => (/[.!?]$/.test(text) ? text : text + ".");
let prepBoost = { wave: 0, id: null };
function guardianBoosts() {
  const p = s.progression,
    b = s.boss,
    boosts = [];
  const boost = (id, name, text) => boosts.push({ id, name, text, cost: M.price(s, id) });
  if (p.deep) {
    const [, , , title, rule, ammo] = Techniques.guards[b.id];
    boost(
      "tactic",
      title,
      ((s.ammo[ammo] || 0) < 9 ? "Get 1 " + ammoNamesShort[ammo].toLowerCase() + " shot. " : "") +
        sentence(Techniques.describe(rule))
    );
  }
  if (!s.firstPower && !s.secondTrip) {
    if ((s.ammo.pierce || 0) < 9)
      boost(
        "pierce",
        "Piercing shots",
        s.ammo.pierce === 8 ? "Get 1. You can carry 9." : "Get 2 piercing shots."
      );
    boost("ward", "Delay attack", "The Guardian’s first attack comes 2 shots later.");
    if (s.signatureUnlocked && s.energy < E.signatureCost(s))
      boost("charge", "Full Special meter", "Start the fight with your Special ready.");
    if (s.fate && !s.fate.bossOvercharged)
      boost(
        "overcharge",
        "Overcharge Guardian",
        "Fight a stronger Guardian. Win to awaken its relic and earn 40% more Moonstones."
      );
  }
  return boosts;
}
function showBoosts() {
  askChoice(s.gold + " gold", "Choose a boost", "", battlePrep);
  for (const v of guardianBoosts()) {
    const card = optionCard({
      name: v.name,
      tag: v.cost ? v.cost + " gold" : "Harder",
      text: v.text,
      cls: "prep-boost",
      disabled: v.cost > s.gold,
      pick: () => {
        prepBoost = { wave: s.wave, id: prepBoost.id === v.id ? null : v.id };
        battlePrep();
      },
    });
    card.setAttribute("aria-pressed", String(prepBoost.wave === s.wave && prepBoost.id === v.id));
  }
  $("choices").append(element("p", "Win without one for 250 extra points.", "note"));
}
function battlePrep() {
  const p = s.progression,
    b = s.boss,
    boosts = guardianBoosts(),
    // One boost at most. Nothing is spent until the fight starts.
    picked =
      prepBoost.wave === s.wave && boosts.find((v) => v.id === prepBoost.id && v.cost <= s.gold);
  askChoice(p.defeats.length ? "Second Guardian" : "Guardian", b.name);
  $("modalArt").src = artPath("boss-" + b.id);
  $("modalArt").hidden = false;
  $("overlay").classList.add("guardian-prep");
  if (!s.firstPower) {
    const tip = element("p", undefined, "guardian-tip");
    tip.append(element("small", "How to beat it"), sentence(moveView(s).detail));
    $("choices").append(tip);
  }
  if (p.rank >= 9 && !p.defeats.length && !s.firstPower && !s.secondTrip)
    $("choices").append(
      element("p", "A second Guardian follows. Unspent gold carries over.", "note")
    );
  $("choices").append(
    button(
      "Start fight",
      picked && (picked.cost ? picked.name + " for " + picked.cost + " gold" : picked.name),
      () => {
        if (E.prepareFight(s, picked?.id || "reserve")) {
          lastEncounter = "";
          selectAction();
        }
      },
      "primary prep-start"
    )
  );
  if (boosts.length)
    $("choices").append(
      button(picked ? "Change boost" : "Add a boost", null, showBoosts, "secondary prep-open")
    );
}
let shopVisit = { wave: 0, tab: "ability" };
function useShop(ok) {
  if (!ok) return;
  save();
  sync();
  A.cue("click");
  showPhase();
}
function showWorkshop() {
  askChoice("Workshop", "Choose a free upgrade");
  const options = E.studyOptions(s),
    all = options.length <= 4 || shopVisit.all === s.wave;
  for (const id of all ? options : options.slice(0, 3))
    upgradeCard(id, () => {
      if (E.study(s, id)) {
        A.cue("draft");
        E.leaveShop(s);
        selectAction();
        revealUpgrade(id);
      }
    });
  if (!all)
    quietAction("Show " + (options.length - 3) + " more", () => {
      shopVisit.all = s.wave;
      showPhase();
    });
  infoToggle();
  const leave = () => {
    if (E.leaveShop(s)) selectAction();
  };
  if (options.length) quietAction("Skip", leave);
  else action("Continue adventure", leave, "primary");
}
function showMerchant() {
  askChoice(s.gold + " gold", Adventure.merchantNames[s.world] + "’s shop");
  $("choices").append(merchantPicture(s.world));
  if (shopVisit.wave !== s.wave) shopVisit = { wave: s.wave, tab: "ability" };
  const services = shopServices(),
    stock = s.shop.filter((v) => v.kind !== "sell"),
    // Four things or fewer fit in one list.
    tabs =
      stock.length + services.length > 4
        ? [
            ["ability", "Powers"],
            ["relic", "Relics"],
            ["ammo", "Shots"],
          ].filter(([kind]) => stock.some((v) => v.kind === kind))
        : [];
  if (tabs.length && (services.length || canDeal())) tabs.push(["more", "More"]);
  if (tabs.length) {
    if (!tabs.some(([id]) => id === shopVisit.tab)) shopVisit.tab = tabs[0][0];
    choiceTabs(tabs, shopVisit.tab, (id) => {
      shopVisit.tab = id;
      showMerchant();
    });
  }
  for (const [i, item] of s.shop.entries())
    if (item.kind !== "sell" && (!tabs.length || item.kind === shopVisit.tab)) stockCard(item, i);
  if (!tabs.length || shopVisit.tab === "more") {
    services.forEach(optionCard);
    if (canDeal()) quietAction("Risky deals", showDeals);
  }
  if (
    (!tabs.length || shopVisit.tab === "relic") &&
    s.shop.some((v) => v.kind === "sell" && !v.sold)
  )
    quietAction("Sell a relic", showSales);
  infoToggle();
  action(
    "Continue adventure",
    () => {
      if (E.leaveShop(s)) selectAction();
    },
    "primary"
  );
}
function stockCard(item, i) {
  const power = item.kind === "ability",
    v = (power ? E.abilities : item.kind === "ammo" ? E.ammoTypes : E.relics).find(
      (a) => a.id === item.id
    );
  if (!v) return;
  const rank = s.build[v.id] || 0,
    hint = power && !item.sold ? pickNote(v.id) : { hint: "", note: "" },
    level = item.sold ? Math.max(1, rank) : rank + 1,
    tier = v.legendary ? "Legendary" : item.tier && item.tier !== "Common" ? item.tier : "";
  const card = optionCard({
    name: v.name,
    tag: item.sold ? "Sold" : item.cost + " gold",
    text: item.kind === "ammo" ? v.desc : shortText(v, s, power ? level : 1),
    full:
      item.kind === "ammo"
        ? ""
        : power
          ? effectText(v, s, level) + (hint.hint && hint.hint !== hint.note ? "\n" + hint.hint : "")
          : relicText(v),
    note: [power && !v.legendary && level > 1 && "Level " + level, tier, hint.note]
      .filter(Boolean)
      .join(" · "),
    art: V.iconFor(v),
    cls: tier === "Legendary" ? "legendary" : "",
    disabled: item.sold || item.cost > s.gold || (item.kind === "ammo" && s.ammo[item.id] >= 9),
    pick: () => useShop(E.buy(s, i)),
  });
  card.dataset.purchase = "stock-" + i;
}
// Each service opens its own short list. Hide the ones this run can't use.
function shopServices() {
  const p = s.progression,
    list = [],
    add = (name, text, tag, pick) => list.push({ name, text, tag, pick });
  if (!p) return list;
  const open = (title, fill) => () => {
    askChoice(s.gold + " gold", title, "", showMerchant);
    fill();
    infoToggle();
  };
  const settled = p.deep && !s.firstPower && !s.secondTrip;
  if (settled && p.serviced !== s.wave && s.gold >= 15) {
    const owned = E.serviceOptions(s),
      grow = owned.filter((a) => s.build[a.id] < (a.max || 5));
    if (grow.length)
      add(
        "Upgrade a power",
        "Add levels to one you have.",
        "",
        open("Upgrade a power", () => {
          for (const a of grow) {
            const cost = E.duplicatePrice(s, a.id),
              level = Math.min(s.build[a.id] * 2, a.max || 5);
            optionCard({
              name: a.name,
              note: "Level " + level,
              tag: cost + " gold",
              text: shortText(a, s, level),
              full: effectText(a, s, level),
              art: V.iconFor(a),
              disabled: s.gold < cost,
              pick: () => useShop(E.service(s, a.id, "duplicate")),
            });
          }
        })
      );
    const offers = E.trades(s);
    if (owned.length && offers.length)
      add("Swap a power", "Trade one for something new.", "15 gold", () =>
        swapPower(owned, offers)
      );
  }
  // A paid lesson duplicates stock until that cheaper rank is purchased.
  const lessons = E.studyOptions(s).filter(
    (id) => !s.shop.some((v) => v.kind === "ability" && !v.sold && v.id === id && v.cost <= 20)
  );
  if (!s.firstPower && !s.secondTrip && s.gold >= 20 && lessons.length)
    add(
      "Work toward a combo",
      "Buy a level of a power that a combo needs.",
      "20 gold",
      open("Choose a power", () => {
        for (const id of lessons) upgradeCard(id, () => useShop(E.study(s, id)));
      })
    );
  if (E.canThinColor(s)) {
    const cost = E.thinPrice(s);
    add(
      "Remove a color",
      "No more of that color this Adventure.",
      cost + " gold",
      open("Remove a color", () => {
        for (const color of E.activePalette(s))
          optionCard({
            name: "Remove " + ammoColorName(color),
            tag: cost + " gold",
            disabled: s.gold < cost,
            pick: () => {
              if (E.thinColor(s, color)) {
                A.cue("evolve");
                useShop(true);
              }
            },
          });
      })
    );
  }
  return list;
}
function canDeal() {
  return !s.firstPower && !s.secondTrip && !!(E.shopTrades(s).length || E.canMerchantDare(s));
}
function showSales() {
  askChoice(s.gold + " gold", "Sell a relic", "", showMerchant);
  for (const [i, item] of s.shop.entries()) {
    const r = item.kind === "sell" && !item.sold && E.relics.find((v) => v.id === item.id);
    if (r)
      optionCard({
        name: r.name,
        tag: "+" + -item.cost + " gold",
        text: shortText(r, s),
        full: relicText(r),
        art: V.iconFor(r),
        pick: () => useShop(E.buy(s, i)),
      }).dataset.purchase = "stock-" + i;
  }
  infoToggle();
}
function swapPower(owned, offers) {
  askChoice("", "Give up a power", "", showMerchant);
  for (const a of owned) {
    const build = { ...s.build };
    delete build[a.id];
    const target = s.progression.target,
      broken = target && E.recipeNeeds({ ...s, build }, target).includes(a.id);
    optionCard({
      name: a.name,
      text: shortText(a, s, s.build[a.id]),
      full: effectText(a, s, s.build[a.id]),
      note: "Level " + s.build[a.id] + (broken ? " · Stops tracking " + powerName(target) : ""),
      art: V.iconFor(a),
      pick: () => {
        askChoice("Replace " + a.name, "Choose a new power", "", () => swapPower(owned, offers));
        for (const id of offers) {
          const power = E.abilities.find((v) => v.id === id);
          optionCard({
            name: power.name,
            tag: "15 gold",
            text: shortText(power, { ...s, build }),
            full: effectText(power, { ...s, build }),
            art: V.iconFor(power),
            pick: () => useShop(E.service(s, a.id, "remove", id)),
          });
        }
        infoToggle();
      },
    });
  }
  infoToggle();
}
function showDeals() {
  askChoice("", "Risky deals", "Each one is free but has a catch.", showMerchant);
  for (const offer of E.shopTrades(s)) {
    const card = optionCard({
      name: offer.name,
      text: offer.pair ? "Give up 2 powers. " + offer.effect : offer.detail,
      art: "catalog:" + offer.id,
      pick: () => (offer.pair ? showEvolution(offer) : confirmDeal(offer)),
    });
    card.dataset.deal = offer.id;
  }
  if (E.canMerchantDare(s)) {
    const cost =
      "The Guardian attacks sooner" +
      (s.paceRules ? " and its board drops faster" : "") +
      ". Win to earn 15% more Moonstones.";
    const take = (kind, color) => {
      if (E.merchantDare(s, kind, color)) {
        A.cue("evolve");
        useShop(true);
      }
    };
    if (E.rewardPool(s, "shop").length)
      optionCard({ name: "Free random relic", text: cost, pick: () => take("relic") });
    else {
      const color = E.activePalette(s).at(-1);
      optionCard({
        name: "Remove " + ammoColorName(color) + " for free",
        text: cost,
        pick: () => take("thin", color),
      });
    }
  }
}
function confirmDeal(offer) {
  askChoice("Risky deal", offer.name, offer.detail, showDeals);
  action("Take " + offer.name, () => takeDeal(offer), "primary");
}
function takeDeal(offer) {
  if (!E.trade(s, offer.id, offer.pair)) return;
  A.cue(offer.pair ? "evolve" : "draft");
  selectAction();
  if (offer.pair) showRibbon("Evolution", World.evolutions[s.hero][0], icon("catalog:evolve"));
}
function showEvolution(offer) {
  askChoice("Risky deal", offer.name, offer.effect, showDeals);
  const pick = element("select", undefined, "trade-pair");
  pick.setAttribute("aria-label", "Powers to give up");
  for (const pair of offer.pairs) pick.append(element("option", pair.label));
  pick.onchange = () => (offer.pair = offer.pairs[pick.selectedIndex].ids);
  $("choices").append(element("p", "Powers to give up", "note"), pick);
  action("Confirm trade", () => takeDeal(offer), "primary");
}
function companionPanel(parent = panel, refresh = home, hero = null) {
  const shelter = element("section", undefined, "section-card companion-shelter");
  parent.append(shelter);
  shelter.append(element("p", profile.rescued + " sprites rescued", "note"));
  const list = element("div", undefined, "companion-grid");
  for (const pet of E.companions) {
    const owned = P.companionUnlocked(profile, pet.id),
      selected = profile.companion === pet.id,
      pair = Shots.partners[hero?.id],
      bonus =
        pair?.[0] === pet.id
          ? " With " +
            hero.name +
            ", match the gold ring for a " +
            ammoNamesShort[pair[1]] +
            " shot."
          : "",
      b = button(
        pet.name + ", " + pet.title,
        owned ? pet.desc + bonus + (selected ? " · Equipped" : "") : pet.unlock,
        () => {
          if (P.equipCompanion(profile, pet.id)) refresh();
        },
        "companion-card" + (selected ? " selected" : ""),
        !owned
      );
    const pic = element("img");
    pic.src = Adventure.companionArt(pet.id);
    pic.alt = "";
    b.prepend(pic);
    list.append(b);
  }
  shelter.append(
    list,
    button(
      "Travel alone",
      null,
      () => {
        P.equipCompanion(profile, null);
        refresh();
      },
      "secondary",
      profile.companion === null
    )
  );
}
let sealTab = G.families[0].id;
function draftSealsModal() {
  const sealed = profile.sealedPowers || [];
  askChoice(
    sealed.length + " of " + P.MAX_SEALS + " sealed",
    "Draft Seals",
    "New Adventures won’t offer the powers you seal."
  );
  setTopClose("Done", close);
  choiceTabs(
    G.families.map((f) => [f.id, f.name]),
    sealTab,
    (id) => {
      sealTab = id;
      draftSealsModal();
    }
  );
  for (const f of G.families.filter((f) => f.id === sealTab)) {
    for (const id of f.ids) {
      const a = E.abilities.find((v) => v.id === id);
      if (!a || a.requires || a.legendary) continue;
      const on = sealed.includes(id);
      optionCard({
        name: a.name,
        text: shortText(a),
        full: effectText(a),
        cls: "toggle-option" + (on ? " selected" : ""),
        disabled: !on && sealed.length >= P.MAX_SEALS,
        pick: () => {
          if (P.toggleSeal(profile, id)) {
            save();
            refreshManagement();
            draftSealsModal();
          }
        },
      }).setAttribute("aria-pressed", String(on));
    }
  }
  infoToggle();
}
const stationLooks = {
  arsenal: ["Arsenal", 0, "#ffcf61"],
  alchemist: ["Lab", 1, "#adffae"],
  treasury: ["Treasury", 2, "#ffdc8d"],
  astrolabe: ["Astrolabe", 3, "#dbb5ff"],
  sanctum: ["Sanctum", 4, "#87deff"],
};
const forgeArt = {
  arsenal: 12,
  fieldkit: 13,
  spark: 14,
  spellwright: 24,
  reservechamber: 25,
  alchemistbench: 26,
  relicaltar: 27,
  relicreforging: 28,
  blueprintkeeper: 5,
  banishment: 30,
  fortune: 18,
  market: 19,
  shopexpansion: 2,
  expeditioncontracts: 34,
  resolve: 20,
  focus: 21,
  reroll: 22,
  synergylens: 32,
  secondwind: 35,
  draftseals: 31,
  ward: 4,
  countercraft: 23,
  auraamplifier: 3,
};
function forgeComparison(copy, id, rank, complete) {
  const current = E.perkEffects(id, rank);
  const next = complete ? current : E.perkEffects(id, rank + 1);
  const show = (text, highlight = false) => {
    const line = element("p", undefined, highlight ? "next-effect" : "");
    for (const [i, part] of text.split(" → ").entries()) {
      if (i) {
        const arrow = element("span", " → ");
        arrow.setAttribute("aria-hidden", "true");
        line.append(arrow, element("span", " to ", "sr-only"));
      }
      line.append(part);
    }
    copy.append(line);
  };
  const pair = (format) => {
    const from = format(current),
      to = format(next);
    return from === to ? from : from + " → " + to;
  };
  const bonus = (key, text) => {
    if (next[key]) show((current[key] ? "" : "Next: ") + text, !current[key]);
  };
  switch (id) {
    case "arsenal":
      show("Starting Power");
      show(pair((e) => "Level " + e.power));
      if (next.momentum) show("Starting momentum: " + pair((e) => e.momentum));
      break;
    case "spark": {
      const cap = E.signatureCost({ heroSkills: P.talents(profile, profile.hero) });
      show("Special meter");
      show(pair((e) => Math.min(cap, e.charge) + " of " + cap));
      if (next.refund) show("Charge restored after the first use: " + pair((e) => e.refund));
      bonus("splash", "Special matches hit up to 6 more bubbles.");
      break;
    }
    case "fieldkit": {
      const ammo = (key) =>
        "1 " +
        ({ bomb: "Bomb", split: "Split" }[key] || E.ammoTypes.find((a) => a.id === key).name);
      if (rank) show("Start with " + current.ammo.map(ammo).join(", "));
      if (!complete) show((rank ? "Add " : "Start with ") + ammo(next.ammo.at(-1)), true);
      bonus("bonus", "Match 5 or more in the first 3 shots for an extra bomb once per board.");
      break;
    }
    case "fortune":
      show("Start with " + pair((e) => e.gold + " gold"));
      if (next.elite) bonus("elite", "Earn " + next.elite + " more gold for your first elite win.");
      break;
    case "reroll":
      show("Free rerolls: " + pair((e) => e.free));
      bonus("discount", "The first paid reroll costs 5 gold.");
      break;
    case "ward":
      show(
        "Delay the first attack by " +
          pair((e) => e.opening + (e.opening === 1 ? " shot" : " shots"))
      );
      if (next.core)
        show(
          "First attack in parts 2 and 3: " +
            pair((e) => e.core + (e.core === 1 ? " shot" : " shots"))
        );
      break;
    case "market":
      show("Regular Powers: save " + pair((e) => e.power) + " gold");
      show("Relics and legendary Powers: save " + pair((e) => e.relic) + " gold");
      bonus(
        "rare",
        "Shops offer an extra rare relic when available. Shop Expansion shares this extra slot."
      );
      break;
    case "resolve":
      show("Once per board, make 4 straight matches or drop 5 or more to clear one miss.");
      if (rank) show(reliefText(current.lift));
      if (!complete) show((rank ? "Next: " : "") + reliefText(next.lift), true);
      break;
    case "focus":
      show("Extra points per matched bubble: " + pair((e) => 3 * e.strength));
      show("Bubbles hit above a triple: up to " + pair((e) => e.strength));
      bonus("split", "Get Split ammo on the first streak of 5 each board.");
      if (next.gold) show("Gold per triple: " + pair((e) => e.gold));
      break;
    case "countercraft":
      show(
        "Counters lift the board by up to " +
          pair((e) => Math.round((e.lift / E.ROW) * 100) + "%") +
          " of a row."
      );
      bonus("pierce", "The first counter gives you Piercing ammo.");
      if (next.momentum) show("Momentum per counter: " + pair((e) => e.momentum));
      break;
  }
}
function forgePanel() {
  const station = G.stations.find((v) => v.id === forgeStation);
  const body = managementTabs(
    "Forge",
    G.stations.map((v) => [v.id, ...stationLooks[v.id]]),
    forgeStation,
    (v) => {
      boughtHere.clear();
      forgeStation = v;
    }
  );
  const tier = G.stationTier(profile, station, E.perks);
  const header = element("div", undefined, "forge-heading");
  header.dataset.station = station.id;
  header.style.setProperty("--ink", stationLooks[station.id][2]);
  header.append(
    element("h2", stationLooks[station.id][0]),
    element("span", "Tier " + tier.tier + " of " + tier.maxTier)
  );
  panel.prepend(header);
  const owned = element("details", undefined, "owned");
  const tools = [];
  for (const id of [...station.perks, ...station.capabilities]) {
    const perk = E.perks.find((v) => v.id === id),
      item = perk || P.forgeCapabilities.find((v) => v.id === id);
    const rank = profile.upgrades[id] || 0;
    const complete = perk ? rank >= perk.max : profile.forgeUnlocks.includes(id);
    const row = element("section", undefined, "forge-row" + (complete ? " finished" : ""));
    row.dataset.upgrade = id;
    row.dataset.purchase = "forge-" + id;
    row.tabIndex = -1;
    row.setAttribute("aria-label", item.name);
    const copy = element("div", undefined, "forge-copy");
    copy.append(element("h3", item.name));
    const detail = element("div", undefined, "forge-detail");
    row.append(glyph(forgeArt[id]), copy);
    if (perk) {
      copy.append(element("span", complete ? "Max level" : "Level " + rank));
      forgeComparison(detail, id, rank, complete);
      if (id === "spark" && !profile.signatureHeroes.includes(profile.hero))
        detail.append(element("small", "Applies once your hero unlocks their Special power."));
    } else {
      if (complete) copy.append(element("span", "Unlocked"));
      detail.append(
        element(
          "p",
          id === "draftseals"
            ? "Keep up to " +
                P.MAX_SEALS +
                " Powers out of regular upgrade choices on new Adventures."
            : item.detail
        )
      );
    }
    if (!complete) {
      const cost = perk ? P.perkPrice(item, rank) : item.cost;
      const label = perk ? "Buy Level " + (rank + 1) : "Unlock";
      const buy = button(
        perk ? "Buy" : "Unlock",
        null,
        () => {
          if (perk ? P.buyPerk(profile, id) : P.buyCapability(profile, id)) {
            boughtHere.add(id);
            A.cue("evolve");
            refreshManagement();
          }
        },
        "buy",
        profile.coins < cost
      );
      buy.id = "buy-" + id;
      buy.setAttribute("aria-label", item.name + ", " + label + " for " + cost + " Moonstones");
      const price = element("span", String(cost));
      price.prepend(glyph(11));
      buy.append(price);
      row.append(buy);
    } else if (id === "draftseals")
      tools.push(button("Manage Draft Seals", null, draftSealsModal, "forge-link"));
    else if (id === "expeditioncontracts")
      tools.push(
        button(
          "Choose contract",
          E.contractChoices.find((c) => c.id === profile.expeditionContract)?.name || "No contract",
          contractSettings,
          "forge-link"
        )
      );
    row.append(detail);
    (complete && !boughtHere.has(id) ? owned : body).append(row);
  }
  if (owned.childElementCount) {
    owned.prepend(element("summary", "Owned (" + owned.childElementCount + ")", "forge-link"));
    body.append(owned);
  }
  const blueprints = button(
    "Guardian blueprints",
    null,
    guardianBlueprintLibrary,
    "blueprint-link forge-link"
  );
  blueprints.setAttribute("aria-label", "Guardian Blueprints");
  blueprints.prepend(glyph(5));
  body.append(...tools, blueprints);
}
function guardianBlueprintLibrary() {
  const all = E.relics.filter((v) => v.guardian),
    found = all.filter(
      (r) =>
        profile.craftedGuardianRelics.includes(r.id) ||
        profile.discoveredGuardianBlueprints.includes(r.guardian)
    ),
    left = all.length - found.length;
  askChoice("Forge", "Guardian Blueprints");
  setTopClose("Done", close);
  for (const r of found) {
    const crafted = profile.craftedGuardianRelics.includes(r.id);
    optionCard({
      name: r.name,
      tag: crafted ? "Crafted" : r.recipeCost + " Moonstones",
      text: shortText(r),
      full: effectText(r),
      art: V.iconFor(r),
      cls: crafted ? "selected" : "",
      pick: () => guardianBlueprintDetail(r.id),
    });
  }
  if (left)
    $("choices").append(
      element(
        "p",
        found.length
          ? "Defeat other Guardians to find " + left + " more."
          : "Defeat a Guardian to find its blueprint.",
        "note"
      )
    );
  infoToggle();
}
function guardianBlueprintDetail(id) {
  const r = E.relics.find((v) => v.id === id && v.guardian);
  if (!r) return;
  const g = E.guardians.flat().find((v) => v.id === r.guardian),
    crafted = profile.craftedGuardianRelics.includes(id),
    found = profile.discoveredGuardianBlueprints.includes(r.guardian),
    q = profile.progress,
    m = q.marks[g.id];
  askChoice(g.name, r.name, effectText(r), guardianBlueprintLibrary);
  const status = element(
    "p",
    crafted
      ? "Crafted. It can appear as a relic choice after Stage 2."
      : "Once crafted, it can appear as a relic choice after Stage 2.",
    "note"
  );
  status.dataset.receipt = "";
  $("choices").append(status);
  strategyCard(
    m.counter ? "Awakened" : "Awakened effect",
    techniqueText(Techniques.guards[g.id][2]) +
      ". " +
      M.awakenings[g.id] +
      (m.counter ? "" : " " + Techniques.challenge(g.id))
  );
  if (crafted) {
    const selected = q.preferred === id;
    optionCard({
      name: "Always offer this relic",
      text: "You’ll see it after Stage 2 unless you already have it.",
      cls: "toggle-option" + (selected ? " selected" : ""),
      pick: () => {
        q.preferred = selected ? null : id;
        save();
        guardianBlueprintDetail(id);
      },
    }).setAttribute("aria-pressed", String(selected));
  } else
    action(
      "Craft for " + r.recipeCost + " Moonstones",
      () => {
        if (P.craftGuardianRelic(profile, id)) {
          A.cue("evolve");
          save();
          refreshManagement();
          guardianBlueprintDetail(id);
        }
      },
      "primary",
      !found || profile.coins < r.recipeCost
    );
}
function reliefText(amount) {
  const delay = amount / 8;
  return (
    (delay < 1
      ? "Build " + Math.round(delay * 100) + "% of a one-shot delay for incoming rows."
      : delay < 2
        ? "Delay incoming rows by one shot and build halfway to another."
        : "Delay incoming rows by up to 2 shots.") +
    " In Guardian fights, lift the board by up to " +
    Math.round((amount / E.ROW) * 100) +
    "% of a row."
  );
}
function contractSettings() {
  modal(
    "FORGE",
    "Contracts",
    "Complete the goal and defeat the Guardian to earn bonus Moonstones."
  );
  const c = $("choices");
  for (const spec of E.contractChoices)
    c.append(
      button(
        (profile.expeditionContract === spec.id ? "Equipped: " : "Equip ") + spec.name,
        spec.desc + " Earn " + spec.reward + " Moonstones.",
        () => {
          if (P.setExpeditionContract(profile, spec.id)) {
            save();
            refreshManagement();
            contractSettings();
          }
        },
        "choice" + (profile.expeditionContract === spec.id ? " selected" : ""),
        profile.expeditionContract === spec.id
      )
    );
  c.append(
    button(
      "No contract",
      "No bonus objective",
      () => {
        if (P.setExpeditionContract(profile, null)) {
          save();
          refreshManagement();
          contractSettings();
        }
      },
      "secondary",
      profile.expeditionContract === null
    )
  );
  action("Done", close);
}
function journalPanel() {
  const heading = element("header", undefined, "forge-heading journal-heading");
  heading.append(img("nyx"));
  const stats = element("div", undefined, "camp-journal-stats");
  for (const [k, v] of [
    [profile.runs === 1 ? "Run" : "Runs", profile.runs],
    [profile.bosses === 1 ? "Guardian beaten" : "Guardians beaten", profile.bosses],
    [profile.totalClears === 1 ? "Bubble cleared" : "Bubbles cleared", profile.totalClears],
  ]) {
    const d = element("div");
    d.append(element("strong", v.toLocaleString()), element("small", k));
    stats.append(d);
  }
  heading.append(stats);
  panel.append(heading);
  const body = managementTabs(
    "Journal",
    [
      ["history", "History", 34, "#f3cf8a"],
      ["powers", "Powers", 15, "#ff9f6e"],
      ["relics", "Relics", 11, "#8fd3ff"],
      ["bubbles", "Bubbles", 12, "#d6a8ff"],
    ],
    journalSubTab,
    (id) => (journalSubTab = id)
  );
  body.dataset.task = "journal";
  const card = (cls) => {
    const e = element("section", undefined, cls);
    body.append(e);
    return e;
  };
  if (journalSubTab === "history") {
    const recent = card("journal-card");
    const rHead = element("div", undefined, "hero-card-header");
    rHead.append(
      element("strong", "Recent runs"),
      element("span", profile.history.length + " saved", "hero-muted-line")
    );
    recent.append(rHead);
    if (!profile.history.length) {
      recent.append(element("p", "Your finished runs appear here.", "note"));
    } else {
      const list = element("div", undefined, "forge-list");
      for (const [i, r] of profile.history.entries()) {
        const h = E.heroes.find((a) => a.id === r.hero),
          w = E.worlds[r.world];
        const b = button(
          (r.won ? "Victory" : "Run ended") + " · " + (h?.name || r.hero),
          (r.campaign ? "Hero story" : campModeLabel(r.mode)) +
            " · " +
            (w?.name || "") +
            " · " +
            r.score.toLocaleString() +
            " pts",
          () => showHistory(i),
          "item run-history"
        );
        if (h) b.prepend(img(h.id));
        b.dataset.result = r.won ? "victory" : "ended";
        list.append(b);
      }
      recent.append(list);
    }

    if (E.heroes.some((h) => profile.heroStats[h.id].runs)) {
      const legends = card("journal-card");
      const lHead = element("div", undefined, "hero-card-header");
      lHead.append(
        element("strong", "Hero records"),
        element("span", "Career bests", "hero-muted-line")
      );
      legends.append(lHead);
      const lList = element("div", undefined, "aura-list");
      for (const h of E.heroes) {
        const r = profile.records.heroes[h.id],
          career = profile.heroStats[h.id];
        if (!career.runs) continue;
        const row = element("div", undefined, "legend-row");
        row.append(
          img(h.id),
          element(
            "strong",
            h.name + " · " + plural(career.wins, "win") + " in " + plural(career.runs, "run")
          ),
          element(
            "small",
            "Best score " +
              r.score.toLocaleString() +
              " · Largest drop " +
              r.drop +
              " · " +
              plural(career.feats, "feat") +
              " · " +
              plural(career.counters, "counter")
          )
        );
        lList.append(row);
      }
      legends.append(lList);
    }
  } else if (journalSubTab === "powers") {
    const famCard = card("journal-card");
    const fHead = element("div", undefined, "hero-card-header");
    fHead.append(
      element("strong", "Power families"),
      element("span", "6 families", "hero-muted-line")
    );
    famCard.append(fHead);
    const paths = element("div", undefined, "journal-grid");
    for (const f of G.families) {
      const e = element("div", undefined, "entry family-entry");
      e.dataset.family = f.id;
      e.append(
        element("b", f.name),
        element("small", f.desc),
        element(
          "small",
          f.ids
            .map((id) => E.abilities.find((v) => v.id === id)?.name)
            .filter(Boolean)
            .slice(0, 6)
            .join(" · "),
          "hero-muted-line"
        )
      );
      paths.append(e);
    }
    famCard.append(paths);

    const evoCard = card("journal-card");
    const evos = E.abilities.filter((a) => a.requires);
    const eHead = element("div", undefined, "hero-card-header");
    eHead.append(
      element("strong", "Evolutions"),
      element("span", profile.discovered.length + " / " + evos.length, "hero-muted-line")
    );
    evoCard.append(eHead);
    const eg = element("div", undefined, "journal-grid");
    for (const a of evos) {
      const known = profile.discovered.includes(a.id);
      const e = element("div", undefined, "entry" + (!known ? " unknown" : ""));
      e.append(
        icon(V.iconFor(a)),
        element("b", a.name),
        element(
          "small",
          E.recipeRequirements({ rulesVersion: 2 }, a)
            .map(([id, n]) => E.abilities.find((x) => x.id === id).name + " " + n)
            .join(" + ")
        )
      );
      if (known) e.append(element("small", effectText(a)));
      eg.append(e);
    }
    evoCard.append(eg);

    const legCard = card("journal-card");
    const lHead = element("div", undefined, "hero-card-header");
    lHead.append(element("strong", "Legendary powers"), element("span", "Rare", "hero-muted-line"));
    legCard.append(lHead);
    const lg = element("div", undefined, "journal-grid");
    for (const a of E.abilities.filter((v) => v.legendary)) {
      const e = element("div", undefined, "entry legendary");
      e.append(icon(V.iconFor(a)), element("b", a.name), element("small", effectText(a)));
      lg.append(e);
    }
    legCard.append(lg);
  } else if (journalSubTab === "relics") {
    const relCard = card("journal-card");
    const rHead = element("div", undefined, "hero-card-header");
    rHead.append(
      element("strong", "Relic collection"),
      element("span", profile.foundRelics.length + " / " + E.relics.length, "hero-muted-line")
    );
    const rBar = element("div", undefined, "progress");
    const rFill = element("i");
    rFill.style.width =
      Math.round((profile.foundRelics.length / Math.max(1, E.relics.length)) * 100) + "%";
    rBar.append(rFill);
    relCard.append(rHead, rBar);
    const rg = element("div", undefined, "journal-grid");
    for (const a of E.relics) {
      const known = profile.foundRelics.includes(a.id),
        e = element("div", undefined, "entry" + (!known ? " unknown" : ""));
      e.append(
        icon(known ? V.iconFor(a) : "relic"),
        element("b", known ? a.name : "Undiscovered"),
        element("small", known ? effectText(a) : "Find in an Adventure")
      );
      rg.append(e);
    }
    relCard.append(rg);
  } else {
    const bubCard = card("journal-card");
    const bHead = element("div", undefined, "hero-card-header");
    bHead.append(
      element("strong", "Special bubbles"),
      element("span", Object.keys(E.specials).length + " types", "hero-muted-line")
    );
    bubCard.append(bHead);
    const bg = element("div", undefined, "journal-grid");
    for (const [id, desc] of Object.entries(E.specials)) {
      const e = element("div", undefined, "entry bubble-entry");
      const c = element("canvas", undefined, "bubble-sample");
      c.width = c.height = 64;
      paintOrb(c.getContext("2d"), 32, 32, "mint", 25, 1, id);
      e.append(c, element("b", id[0].toUpperCase() + id.slice(1)), element("small", desc));
      bg.append(e);
    }
    bubCard.append(bg);
  }
}
// Fresh-profile comparison. Never infer a saved run's rules from a URL.
function firstExpedition(opening) {
  s = E.start(Date.now() >>> 0, "expedition", "ember", 0, 0, firstOptions(opening));
  s.runId = newRunId();
  s.startingSetup = equipment(s);
  profile.welcomeSeen = true;
  profile.introDone = true;
  save();
  enter();
}
function createAdventure(
  mode,
  campaign = false,
  setup = null,
  seedOverride = null,
  introRulesOverride = null
) {
  const hero = setup?.hero || profile.hero;
  const story = campaign ? E.heroCampaigns.find((v) => v.id === hero) : null;
  const run =
    mode === "daily" || mode === "daily-modifier"
      ? E.daily(day())
      : E.start(
          seedOverride ?? (mode === "intro" ? 71 : Date.now() >>> 0),
          mode,
          hero,
          profile.upgrades.focus,
          story ? story.world : (setup?.world ?? profile.world),
          P.adventureOptions(profile, {
            // A saved setup without a contract or companion had none equipped.
            ...(setup && {
              ...setup,
              contractId: setup.contractId ?? null,
              companion: setup.companion ?? null,
            }),
            hero,
            campaign: !!story,
            introRules: introRulesOverride ?? (introPreview ? 3 : 2),
          })
        );
  run.runId = newRunId();
  if (mode === "expedition" && !campaign) run.startingSetup = equipment(run);
  return run;
}
function begin(
  mode,
  campaign = false,
  setup = null,
  seedOverride = null,
  introRulesOverride = null
) {
  const place = campaign
    ? E.heroCampaigns.find((v) => v.id === (setup?.hero || profile.hero)).world
    : (setup?.world ?? profile.world);
  if (needsFullGame(mode, place)) {
    showFullGame(() => begin(mode, campaign, setup, seedOverride, introRulesOverride));
    return;
  }
  if (status() && !confirm("Replace your saved run?")) return;
  settle();
  A.unlock();
  s = createAdventure(mode, campaign, setup, seedOverride, introRulesOverride);
  if (s.firstPower) delete profile.bloomPower;
  if (isIntroV3()) profile.welcomeSeen = true;
  promptText = "";
  save();
  enter();
  if (mode === "intro" && s.wave === 1 && !profile.introDone && !isIntroV3()) storyIntro();
}
function storyIntro() {
  modal(
    "THE FIRST SPARK",
    "One shot can change everything",
    "Aim, match three, bounce off the walls, and cut a hanging formation loose. Then face the Thorn Warden.",
    "world-bloomwood"
  );
  $("overlay").classList.add("story-scene", "opening-story");
  const actor = element("img", undefined, "chapter-actor");
  setHeroScene(actor, s.hero);
  actor.alt = "";
  $("choices").append(actor);
  function end() {
    profile.welcomeSeen = true;
    save();
    close();
    lastEncounter = "";
    sync();
    render();
  }
  action("Start your adventure", end, "primary");
  action("Skip story", end);
}

function enter() {
  if (!s) return;
  resetEffects();
  rowFX = null;
  bossIntro = null;
  bossAttackFX = null;
  restingAim = { x: E.OX, y: E.OY - 100 };
  document.documentElement.classList.remove("opening-locked");
  document.documentElement.classList.add("game-locked");
  $("opening").hidden = true;
  launcherHeld = false;
  pointerOrigin = null;
  window.scrollTo(0, 0);
  gateFX = [];
  pendingTarget = null;
  chapterSeen = "";
  impactEvent = null;
  reactionFX = [];
  companionFX = [];
  launcherFX = [];
  formationFX = null;
  settling = false;
  queuedAim = null;
  landing = null;
  entryAt = -Infinity;
  guideCache = null;
  director.reset();
  lastBossVisual = null;
  A.unlock();
  playing = true;
  busy = false;
  particles = [];
  callout = null;
  offsetMotion = null;
  cachedTrace = null;
  lastEncounter = "";
  bossPulse = 0;
  shotFlash = 0;
  promptText = "";
  $("home").hidden = true;
  $("game").hidden = false;
  $("game").dataset.shotState = "ready";
  V.fitBoard(
    canvas,
    ctx,
    E.W,
    E.H,
    Math.min(window.devicePixelRatio || 1, Studio.renderBudget(profile.quality, true).dpr)
  );
  sync();
  render();
  showPhase();
  idle();
}
const atlasWorlds = new Set();
let ricochetCue = null,
  stemSlots = [];
const ammoNames = new Map(E.ammoTypes.map((a) => [a.id, a.name]));
function sync() {
  if (!s) return;
  cachedTrace = null;
  boardCache = null;
  openGates = new Set((s.mechanisms || []).filter((m) => E.mechanismOpen(s, m)).map((m) => m.id));
  buildFamilies = E.archetypes.filter((a) => E.archetypeRank(s, a.id) >= 3).map((a) => a.id);
  const w = E.worldOf(s);
  if (!atlasWorlds.has(w.id)) {
    atlasWorlds.add(w.id);
    const ids = (E.guardians[E.worlds.indexOf(w)] || []).map((g) => g.id);
    preloadArticulatedGuardians(ids).then((ok) => {
      if (!ok) atlasWorlds.delete(w.id);
      if (ok && playing) render();
    });
  }
  const game = $("game");
  game.dataset.world = w.id;
  game.dataset.mode = s.mode;
  const arcade = E.arcadeExpedition(s),
    legend = E.legendExpedition(s),
    near = Math.max(
      0,
      ...Object.values(s.board).map((b) => (E.center(b.r, b.c, s.offset).y + E.R) / E.DANGER)
    );
  game.dataset.danger =
    E.limit(s) + (E.flowExpedition(s) && !s.feedRemaining ? 2 : 0) - s.shots <= 1 ||
    E.expeditionProgress(s)?.shotsUntilFeed === 1 ||
    (arcade && near >= 0.8)
      ? "true"
      : "false";
  game.dataset.arcade = String(arcade);
  game.dataset.legend = String(legend);
  game.dataset.chapter = legend ? E.journeyChapter(s).name : "";
  game.dataset.tutorial = String(s.mode === "intro" && [2, 3].includes(s.introRules));
  game.dataset.introVersion = isIntroV3() ? "3" : "";
  const encounterKey =
    s.mode + ":" + w.id + ":" + s.wave + ":" + (s.section || 1) + ":" + (s.boss?.stage || 1);
  if (lastEncounter !== encounterKey && s.phase === "play") {
    lastEncounter = encounterKey;
    entryAt = performance.now();
    arrivalAt = legend && !s.boss && !pickingHero(s) && !reduced() ? entryAt : -Infinity;
    if (!s.last?.stageCleared)
      director.enter(entryAt, { bossId: s.boss?.id, world: w.id, wave: s.wave });
    if (s.boss && s.mode !== "intro" && !reduced()) {
      bossIntro = {
        at: entryAt + (s.last?.stageCleared ? 400 : 0),
        duration: 1320 * T.motionScale(profile.animationSpeed),
        world: w.id,
        name: s.boss.name,
        id: s.boss.id || E.guardians[E.worlds.indexOf(w)][1].id,
        stage: s.boss.stage || 1,
        stages: s.boss.stages || 1,
        objective: moveView(s).title,
        style: moveView(s).detail,
      };
    }
    if (s.boss && (s.mode !== "intro" || isIntroV3()))
      A.cue("reveal", 1, { guardian: s.boss.id, world: w.id, stage: s.boss.stage });
    else if (legend) A.cue("arrival", 1, { world: w.id });
    if (!legend)
      visualEvent(
        {
          title: s.boss ? s.boss.name.toUpperCase() : w.name.toUpperCase(),
          subtitle: s.boss
            ? s.boss.stages > 1
              ? "Guardian stage " + (s.boss.stage || 1) + "/" + s.boss.stages
              : "Guardian"
            : legend
              ? s.boardTitle
              : arcade
                ? "Stage " + s.wave + " · " + s.boardTitle
                : s.mode === "popocalypse"
                  ? "Wave " + s.wave
                  : s.mode === "expedition"
                    ? "Stage " +
                      s.wave +
                      (E.sectionCount(s) > 1
                        ? " · Section " + (s.section || 1) + "/" + E.sectionCount(s)
                        : "")
                    : "Board " + s.wave,
          kind: s.boss ? "epic" : "normal",
        },
        performance.now(),
        720
      );
  }
  $("mode").textContent = s.campaign
    ? "HERO STORY"
    : {
        expedition: "ADVENTURE",
        popocalypse: "POPOCALYPSE",
        daily: "DAILY",
        "daily-modifier": "DAILY",
        intro: "FIRST ADVENTURE",
      }[s.mode];
  $("wave").textContent =
    s.boss && s.mode === "expedition"
      ? "Guardian"
      : (s.mode === "popocalypse" ? "Wave " : s.mode === "expedition" ? "Stage " : "Board ") +
        s.wave +
        (E.sectionCount(s) > 1 ? " · " + (s.section || 1) + "/" + E.sectionCount(s) : "");
  $("score").parentElement.hidden = $("gold").parentElement.hidden = !s.totalMatches && !s.clears;
  $("score").textContent = s.score.toLocaleString();
  $("gold").textContent = s.gold;
  $("encounter").textContent =
    w.name +
    (s.event
      ? " · " + E.chaosEvents.find((v) => v.id === s.event)?.name
      : s.modifier
        ? " · " + E.dailyModifiers.find((v) => v.id === s.modifier)?.name
        : "") +
    (s.layout && s.layout !== "classic" ? " · " + s.layout : "") +
    (s.route ? " · " + E.routes.find((x) => x.id === s.route)?.name : "") +
    (s.boss ? " · Guardian" : "");
  $("boss").hidden = !s.boss;
  $("game").classList.toggle("has-boss", !!s.boss);
  if (s.boss) {
    const id = s.boss.id || E.guardians[E.worlds.indexOf(w)][1].id;
    lastBossVisual = { ...s.boss, id };
    const path = artPath("boss-" + id);
    if ($("bossArt").getAttribute("src") !== path) $("bossArt").src = path;
    $("boss").dataset.phase = String(s.boss.phase || 1);
    $("boss").dataset.imminent = String(s.boss.countdown <= 1);
    $("boss").dataset.stunned = String(!!s.boss.move.stun);
    const status = E.guardianStatus(s),
      move = moveView(s);
    $("bossName").textContent =
      s.boss.name + (status.stages > 1 ? " · " + status.stage + "/" + status.stages : "");
    $("bossObjective").textContent = move.status || move.detail;
    $("bossObjective").title = move.detail;
    const hud = $("boss");
    hud.setAttribute("role", "button");
    hud.setAttribute("aria-haspopup", "dialog");
    hud.setAttribute("aria-label", s.boss.name + " · Guardian tactics and current objective");
    hud.tabIndex = 0;
    const stages = $("bossStages");
    stages.replaceChildren();
    for (let i = 1; i <= (s.boss.stages || 1); i++)
      stages.append(
        element(
          "i",
          undefined,
          i < (s.boss.stage || 1) ? "complete" : i === (s.boss.stage || 1) ? "active" : ""
        )
      );
    $("bossAttack").textContent =
      s.boss.countdown === 1 ? "Attack next shot" : "Attack in " + plural(s.boss.countdown, "shot");
    $("bossBar").style.width = 100 * status.health + "%";
    $("bossBar").parentElement.setAttribute(
      "aria-label",
      "Guardian health " + Math.round(100 * status.health) + " percent"
    );
  }
  const expedition = E.expeditionProgress(s),
    goal = s.goal || { kind: "clear", target: 0, done: 0 },
    goalDef = E.objectives[goal.kind] || E.objectives.clear;
  $("goalName").textContent = goalDef.name;
  $("goalCount").textContent =
    goal.kind === "clear" ? Object.keys(s.board).length + " left" : goal.done + "/" + goal.target;
  $("goalMeter").style.width =
    (goal.kind === "clear"
      ? Math.max(
          0,
          Math.min(
            100,
            100 *
              (1 -
                Object.keys(s.board).length /
                  Math.max(1, s.sectionInitial || Object.keys(s.board).length))
          )
        )
      : goal.target
        ? (100 * goal.done) / goal.target
        : 0) + "%";
  $("goalStrip").dataset.kind = goal.kind;
  if (expedition) {
    if (s.boss) {
      $("goalName").textContent = moveView(s).title;
      $("goalCount").textContent = goal.target - goal.done + " health left";
    } else {
      $("goalName").textContent =
        s.finaleRules === 1 ? "Leave " + TARGET + " or fewer" : "Clear the board";
      $("goalCount").textContent =
        Object.keys(s.board).length +
        " left" +
        (expedition.flow
          ? expedition.rows
            ? " · " + plural(expedition.rows, "row") + " to come"
            : ""
          : expedition.supply
            ? " · More rows to come"
            : "");
    }
    $("goalMeter").style.width = 100 * expedition.progress + "%";
  }
  if (s.boss && !expedition) {
    $("goalName").textContent = moveView(s).title;
    $("goalCount").textContent = goal.target - goal.done + " health left";
  }
  const shifting =
    !E.coreExpedition(s) &&
    !s.boss &&
    (["pinwheel", "portal", "spiral", "honeycomb", "tunnels", "pendant", "twin-towers"].includes(
      s.layout
    ) ||
      Object.values(s.board).some((b) => b.type === "shift"));
  $("formationWarning").hidden = !shifting;
  $("formationWarning").textContent = shifting
    ? "Shift in " +
      ((s.mode === "expedition" ? 7 : 4) - (s.encounterShots % (s.mode === "expedition" ? 7 : 4)))
    : "";
  $("comboBadge").textContent = s.streak > 1 ? "×" + s.streak + " combo" : "";
  $("comboBadge").hidden = s.streak <= 1;
  const finalFlow = expedition?.flow && !expedition.supply,
    missBudget = E.limit(s) + (finalFlow ? 2 : 0),
    remaining = Math.max(0, missBudget - s.shots),
    missesLeft = plural(remaining, "miss", "misses") + " left";
  $("pressureText").textContent = finalFlow
    ? "No more rows · " + missesLeft
    : expedition?.flow
      ? "Rows in " + plural(expedition.shotsUntilFeed, "shot") + " · " + missesLeft
      : s.boss
        ? remaining === 1
          ? "Next miss lowers the board"
          : "Board drops in " + remaining + " misses"
        : expedition?.supply
          ? "Rows in " + plural(expedition.shotsUntilFeed, "shot") + " · " + missesLeft
          : s.mode === "intro"
            ? remaining === 1
              ? "Rows on next miss"
              : remaining + " misses left"
            : remaining === 1
              ? "Next miss: new rows"
              : remaining + " misses left";
  $("pressureBar").style.width =
    Math.min(
      100,
      Math.max(
        s.shots / missBudget,
        expedition?.supply ? 1 - expedition.shotsUntilFeed / expedition.interval : 0,
        arcade ? near : 0
      ) * 100
    ) + "%";
  const pips = $("pressurePips");
  pips.replaceChildren();
  for (let i = 0; i < missBudget; i++)
    pips.append(element("i", undefined, i < s.shots ? "spent" : ""));
  const incoming = $("incomingRows");
  incoming.replaceChildren();
  for (const r of [0, 1]) {
    const line = element("div", undefined, "incoming-line");
    for (const b of E.previewRows(s).filter((b) => b.r === r)) {
      const dot = element("i");
      dot.dataset.color = b.color;
      if (b.type && b.type !== "normal") dot.dataset.special = b.type;
      line.append(dot);
    }
    incoming.append(line);
  }
  incoming.hidden = !!s.boss || E.fixedFeed(s);
  incoming.dataset.imminent = String(remaining === 1 || expedition?.shotsUntilFeed === 1);
  incoming.title = finalFlow
    ? "No more incoming rows. Matches recover misses."
    : expedition?.flow
      ? expedition.rows + " incoming rows left"
      : s.boss
        ? "Ceiling pressure"
        : "Next 2 rows";
  const armedName = ammoNames.get(s.armed);
  canvas.setAttribute(
    "aria-label",
    "Bubble board. Current: " +
      ammoColorName(s.current) +
      ". Next: " +
      ammoColorName(s.next) +
      (armedName ? ". Armed: " + armedName : "") +
      ". Tap the next bubble to swap."
  );
  const can = s.phase === "play" && !busy && !s.armed;
  $("signature").hidden = !s.signatureUnlocked;
  $("signature").disabled = !can || s.energy < E.signatureCost(s);
  $("signature").textContent =
    E.signatures.find((v) => v.id === s.hero)?.name + " " + s.energy + "/" + E.signatureCost(s);
  $("signature").title =
    s.heroFeatRules === 1
      ? heroFeats[s.hero].desc + " Gain 1 extra charge unless you used your Special."
      : "";
  const stocked = Object.values(s.ammo || {}).some((v) => v > 0);
  $("ammo").hidden = !stocked && !armedName;
  $("ammo").disabled = !can || !stocked;
  $("ammo").textContent = armedName
    ? "Armed: " + armedName
    : "Ammo " + Object.values(s.ammo || {}).reduce((t, v) => t + v, 0);
  $("chaosMeter").hidden = s.mode !== "popocalypse";
  $("chaosMeter").textContent = s.cataclysm
    ? E.currentCalamity(s).name.toUpperCase() +
      " · " +
      (s.cataclysm.eruptionReady ? "CATACLYSM READY!" : "CATACLYSM " + s.cataclysm.energy + "/12") +
      " · " +
      plural(s.cataclysm.mutations.length, "mutation")
    : "CHAOS " + s.chaosLevel + " · OVERDRIVE " + s.overdrive + "/12";
  $("chaosMeter").classList.toggle("eruption-ready", !!s.cataclysm?.eruptionReady);
  if (s.cataclysm) $("chaosMeter").title = E.currentCalamity(s).desc;
  $("inspect").disabled = busy;
  $("gameSettings").disabled = busy;
  syncAdventure(can);
  const build = $("build");
  build.replaceChildren();
  const archetypeList = $("archetypeList");
  archetypeList.replaceChildren();
  if (E.coreExpedition(s)) {
    for (const f of G.families) {
      const n = G.familyDepth(s.build, f);
      if (n) {
        const badge = element(
          "span",
          f.name + " " + n,
          n >= (s.progression?.deep ? Techniques.thresholds[0] : 3) ? "active" : ""
        );
        badge.dataset.family = f.id;
        badge.title = f.desc;
        archetypeList.append(badge);
      }
    }
  } else {
    for (const a of E.archetypes) {
      const n = E.archetypeRank(s, a.id);
      if (n) {
        const badge = element("span", a.name + " " + n + "/3", n >= 3 ? "active" : "");
        badge.dataset.family = G.familyOf(a.id)?.id || a.id;
        badge.title = a.desc;
        archetypeList.append(badge);
      }
    }
  }
  for (const [id, n] of Object.entries(s.build)) {
    const a = E.abilities.find((x) => x.id === id);
    if (a && n) {
      const chip = element(
        "span",
        a.name + (a.requires ? "" : " " + n),
        a.legendary ? "legendary" : a.requires ? "evolved" : ""
      );
      chip.dataset.power = id;
      const fam = G.familyOf(id);
      if (fam) chip.dataset.family = fam.id;
      build.append(chip);
    }
  }
  if (
    s.phase === "play" &&
    s.mode === "intro" &&
    !busy &&
    (!isIntroV3() ||
      (s.wave === 1 && s.encounterShots < 2) ||
      (s.wave === 2 && s.encounterShots === 0) ||
      (s.wave <= 3 && s.shots >= 2))
  ) {
    const key = [s.wave, s.totalShots, s.current, s.armed, s.offset].join(":");
    if (guideCache?.key !== key) guideCache = { key, value: E.guide(s) };
    guide = guideCache.value;
  } else guide = null;
  // A Guardian's header already gives its instruction.
  const intro = s.boss ? "" : E.introLessons[s.wave - 1]?.hint || "Use your new powers.";
  $("hint").textContent =
    s.mode === "intro" && s.phase === "play"
      ? s.encounterShots === 0
        ? intro
        : promptText || intro
      : promptText ||
        (legend && s.encounterShots === 0 && !s.boss && s.supportColor
          ? "Bounce a shot off the open wall."
          : "");
  $("aimStatus").textContent = profile.tapAim
    ? pendingTarget
      ? "Aim set. Confirm to fire."
      : "Slide on the shooter or tap to aim"
    : "Slide on the shooter to aim, release to fire";
  $("fireAim").hidden = !profile.tapAim;
  $("fireAim").disabled = !pendingTarget || busy;
  $("cancelAim").hidden = !pendingTarget && !launcherHeld;
  const calamity = s.cataclysm ? E.currentCalamity(s) : null,
    gate = (s.mechanisms || []).find((m) => !m.used && openGates.has(m.id));
  $("contextLine").textContent = s.boss
    ? s.boss.name +
      " · " +
      (s.boss.stages > 1 ? "Stage " + s.boss.stage + "/" + s.boss.stages + " · " : "") +
      s.boss.attack +
      " in " +
      s.boss.countdown +
      " shots"
    : calamity
      ? calamity.name +
        " · " +
        (s.cataclysm.eruptionReady ? "CATACLYSM READY" : s.cataclysm.energy + "/12 charge")
      : arcade
        ? s.boardTitle +
          " · " +
          (gate ? E.mechanisms.find((m) => m.id === gate.id).name : E.arcadePlan(s).feed)
        : gate
          ? E.mechanisms.find((m) => m.id === gate.id).name + " · Aim through it"
          : s.mode === "intro"
            ? "Board " + s.wave + " of 5"
            : s.boardTitle
              ? s.boardTitle + " · " + (s.section || 1) + "/" + E.sectionCount(s)
              : [w.name, E.routes.find((x) => x.id === s.route)?.name].filter(Boolean).join(" · ");
  if (legend && !s.boss) {
    $("contextLine").textContent = s.boardTitle;
    $("contextLine").title = E.journeyChapter(s).lesson;
  } else $("contextLine").title = arcade && !s.boss ? E.arcadePlan(s).identity : "";
  const lesson = moveView(s);
  if (lesson) $("contextLine").textContent = $("contextLine").title = lesson.detail;
  if (s.secondWind === "ready" && s.boss) $("pressureText").textContent += " · Second Wind ready";
  A.setScene(
    s.boss ? "guardian-" + (s.boss.id || "thorn") : s.mode === "popocalypse" ? "popocalypse" : w.id
  );
  if (s.finaleRules === 1 && finalFlow) {
    $("hint").textContent = promptText;
  }
  if (isIntroV3()) {
    const chapter = introChapters[s.wave - 1],
      power = introPowerCopy[s.introPower];
    $("mode").textContent = "FIRST ADVENTURE";
    $("contextLine").textContent =
      Math.round(introRestoration(s) * 100) + "% restored · " + chapter.name;
    $("contextLine").title = chapter.name;
    $("hint").textContent =
      s.phase !== "play" ? "" : s.encounterShots === 0 && !s.boss ? chapter.hint : promptText;
    if (s.wave === 4) {
      $("goalName").textContent = s.introFeedRemaining
        ? "Clear the incoming bubbles"
        : "Leave 12 or fewer";
      $("goalCount").textContent =
        Object.keys(s.board).length + " bubbles · " + s.introFeedRemaining * 2 + " rows left";
      $("pressureText").textContent = s.introFeedRemaining
        ? "Next rows in " + Math.max(1, s.introFeedAt - s.encounterShots) + " shots"
        : "No more rows";
      $("incomingRows").hidden = s.introFeedRemaining === 0;
    }
    if (power) {
      $("build").replaceChildren();
      $("inspect").textContent = power.name;
      $("inspect").title = power.detail;
      $("inspect").dataset.charged = String(s.introPower === "wild" && introPrismReady(s));
    } else {
      $("inspect").textContent = "Powers";
      delete $("inspect").dataset.charged;
    }
  } else {
    $("inspect").textContent = "Powers";
    delete $("inspect").dataset.charged;
  }
  ricochetCue = bankCue(s, E);
  stemSlots =
    pickingHero(s) && !s.totalShots && s.current === "rose"
      ? [140, 220].map((x) => E.trace(s, x, 168).slot).filter(Boolean)
      : [];
  if (s.opening && s.phase === "play") {
    $("wave").textContent = s.boss ? "Guardian" : "Stage " + s.wave;
    if (!s.boss) {
      const picking = pickingHero(s);
      $("contextLine").textContent = picking
        ? "Match left for Ember or right for Volt"
        : E.heroes.find((h) => h.id === s.hero).name + " · " + s.boardTitle;
      $("contextLine").title = $("contextLine").textContent;
      if (picking) {
        $("pressureText").textContent = E.limit(s) + 2 - s.shots + " misses left";
        $("hint").textContent = s.totalShots
          ? "Match 3 on either side. Swap for another color."
          : "Slide the shooter and release to match 3.";
      } else if (s.heroShot === s.totalShots) {
        $("hint").textContent =
          (s.hero === "ember" ? "Ember ignites neighbors" : "Volt chains matching colors") +
          (s.last?.dropped ? " · " + s.last.dropped + " dropped" : "");
      } else if (s.encounterShots === 0) {
        $("hint").textContent =
          s.wave === 1
            ? "Slide the shooter and release to match 3."
            : s.wave === 2
              ? {
                  fire: "Match to ignite nearby bubbles.",
                  bank: ricochetCue
                    ? "Bounce off the glowing wall mark."
                    : "Bounce off a wall to trigger Ricochet.",
                  wild: "Prism ready · Aim at any matching pair.",
                }[s.firstPower]
              : "Keep matching to charge Frenzy.";
      }
      if (!s.feedRemaining) {
        $("goalName").textContent = "Leave 12 bubbles or fewer.";
        $("goalCount").textContent = Object.keys(s.board).length + " left";
      }
    }
  }
  const ringHint = World.tip(s) || Shots.hint(s);
  if (s.last?.partnerAmmo && !s.last.earnedDelay && s.phase === "play")
    $("hint").textContent =
      (s.last.ringGold ? "+" + s.last.ringGold + " gold · " : "") +
      E.companions.find((p) => p.id === s.companion).name +
      " found a " +
      ammoNamesShort[s.last.partnerAmmo] +
      " shot.";
  else if (ringHint && !s.last?.secondWind) $("hint").textContent = ringHint;
  if (s.puzzle) {
    $("spellSlots").hidden = true;
    $("goalName").textContent = "Treasure vault";
    $("goalCount").textContent = s.puzzle.earned + " gold";
    $("pressureText").textContent =
      s.puzzle.left + (s.puzzle.left === 1 ? " shot left" : " shots left");
    $("pressureBar").style.width = 100 - s.puzzle.left * 20 + "%";
    $("incomingRows").hidden = true;
    $("contextLine").textContent = "Match a key, then its chest";
    $("hint").textContent = s.puzzle.bonus
      ? "10 gold per chest. All 3 keys earn 8 more."
      : "Each chest holds 10 gold.";
    $("ammo").disabled = true;
    $("signature").disabled = true;
    for (const b of $("spellSlots").querySelectorAll("button")) b.disabled = true;
  }
  A.setIntensity({
    streak: s.momentum ?? s.streak,
    overdrive: s.overdrive,
    stage: s.boss?.stage || 0,
    pressure: Math.max(
      s.shots / Math.max(1, E.limit(s)),
      Math.max(
        0,
        ...Object.values(s.board).map((b) => (E.center(b.r, b.c, s.offset).y + E.R) / E.DANGER)
      ) * 0.9
    ),
  });
}
function bubble(x, y, color, r = E.R - 1, alpha = 1, type = "normal") {
  paintOrb(ctx, x, y, color, r, alpha, type, profile.colorSymbols);
}
function staticBoard(offset) {
  if (boardCache && boardCache.offset === offset) return boardCache.canvas;
  const el = document.createElement("canvas"),
    scale = Studio.renderBudget(profile.quality, true).dpr;
  el.width = E.W * scale;
  el.height = E.H * scale;
  const c = el.getContext("2d");
  c.scale(scale, scale);
  for (const b of Object.values(s.board)) {
    const q = E.center(b.r, b.c, offset);
    paintOrb(c, q.x, q.y, b.color, E.R - 1, 1, b.type || "normal", profile.colorSymbols);
  }
  boardCache = { canvas: el, offset };
  return el;
}
function paintCataclysm(now, motionOff) {
  if (!s.cataclysm) return;
  const d = E.currentCalamity(s),
    t = motionOff ? 0 : now / 1000,
    ink = d?.tint || "#e5b8ff";
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const x = ((i * 71 + t * 48) % 420) - 30,
      y = 70 + ((i * 91 + t * 85) % 440);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 12, y - 24);
    ctx.stroke();
  }
  if (s.cataclysm.eruptionReady) {
    ctx.globalAlpha = 0.65;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, E.W - 8, E.H - 8);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(E.OX, E.OY, 27 + i * 8 + (motionOff ? 0 : Math.sin(t * 4 + i) * 3), 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}
function paintBossIntro(now) {
  if (!bossIntro || reduced() || now < bossIntro.at || now >= bossIntro.at + bossIntro.duration)
    return;
  paintGuardianReveal(ctx, bossIntro, E.W, E.H, now, false);
  if (!busy) {
    ctx.save();
    ctx.fillStyle = "#fff1cc";
    ctx.font = "600 13px system-ui";
    ctx.textAlign = "center";
    ctx.fillText("Tap to skip", E.W / 2, E.H - 37);
    ctx.restore();
  }
}
// A speckled egg in place of the bubble, so it never looks like a color to match.
function egg({ x, y }) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#26304a";
  ctx.beginPath();
  ctx.arc(0, 0, E.R - 0.5, 0, Math.PI * 2);
  ctx.fill();
  const shell = ctx.createLinearGradient(-8, -14, 9, 15);
  shell.addColorStop(0, "#fffdf0");
  shell.addColorStop(1, "#cdbb8c");
  ctx.fillStyle = shell;
  ctx.strokeStyle = "#5a4a24";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.bezierCurveTo(9, -16, 13, -2, 13, 4);
  ctx.bezierCurveTo(13, 12, 7, 16, 0, 16);
  ctx.bezierCurveTo(-7, 16, -13, 12, -13, 4);
  ctx.bezierCurveTo(-13, -2, -9, -16, 0, -16);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#6f8f4e";
  for (const [a, b, r] of [
    [-5, -4, 2.2],
    [4, -8, 1.6],
    [6, 3, 2.4],
    [-3, 8, 1.8],
    [-8, 4, 1.3],
  ]) {
    ctx.beginPath();
    ctx.arc(a, b, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
function paintGuardianMove(offset, rowShift, marks) {
  const total = marks.badges.length + marks.spouts.length + marks.zones.length + marks.walls.length;
  if (canvas.dataset.guardianMarkers !== String(total))
    canvas.dataset.guardianMarkers = String(total);
  const at = (b) => {
    const q = E.center(b.r, b.c, offset);
    return { x: q.x, y: q.y - rowShift };
  };
  ctx.save();
  ctx.font = "bold 12px system-ui";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  // Vines hang together, so dropping the stem reads as one move.
  ctx.lineCap = "round";
  ctx.strokeStyle = "#8fd16f";
  ctx.lineWidth = 3;
  for (const b of marks.vines)
    for (const [r, c] of E.neighbors(b.r, b.c)) {
      const next = s.board[E.key(r, c)];
      if (r <= b.r || next?.vine !== b.vine) continue;
      const p = at(b),
        q = at(next);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.quadraticCurveTo((p.x + q.x) / 2 + 7, (p.y + q.y) / 2, q.x, q.y);
      ctx.stroke();
    }
  for (const b of marks.badges) {
    if (b.kind === "egg") {
      egg(at(b));
      continue;
    }
    const q = at(b),
      [fill, line, ink] = b.open
        ? ["#ffe07a", "#4a3208", "#2c1d03"]
        : ["#192133", "#c7d3ea", "#f1f5ff"];
    ctx.strokeStyle = b.open ? fill : b.kind === "wire" ? "#ffb08a" : "#c7d3ea";
    ctx.lineWidth = b.open ? 3 : 1.6;
    ctx.setLineDash(b.open ? [] : [3, 4]);
    ctx.beginPath();
    ctx.arc(q.x, q.y, E.R - 0.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    if (!b.glyph) continue;
    ctx.fillStyle = fill;
    ctx.strokeStyle = line;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(q.x + 10, q.y - 10, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.fillText(b.glyph, q.x + 10, q.y - 9.5);
  }
  for (const p of marks.spouts) {
    if (p.left) continue;
    const q = at(p),
      swirl = reduced() ? 0 : performance.now() / 700;
    ctx.fillStyle = "#0d2f52cc";
    ctx.beginPath();
    ctx.arc(q.x, q.y, E.R - 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#8ff0ff";
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(q.x, q.y, E.R - 4, swirl + i * 2.09, swirl + i * 2.09 + 1.3);
      ctx.stroke();
    }
    // Only the second phase rewards the spout's own color.
    if (s.boss.stage === 2) bubble(q.x, q.y, p.color, 9);
    else {
      ctx.beginPath();
      ctx.arc(q.x, q.y, 5, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}
// Lanes, halves and lit walls sit behind the bubbles.
function paintGuardianZones(marks) {
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const z of marks.zones) {
    const x = z.from * E.W,
      w = (z.to - z.from) * E.W;
    if (z.tone !== "plain") {
      const fill = ctx.createLinearGradient(0, 0, 0, E.DANGER);
      const tint = { open: "255, 214, 110", cold: "120, 200, 255", half: "214, 190, 255" }[z.tone];
      fill.addColorStop(0, `rgba(${tint}, ${z.tone === "open" ? 0.12 : 0.04})`);
      fill.addColorStop(1, `rgba(${tint}, ${z.tone === "open" ? 0.4 : 0.16})`);
      ctx.fillStyle = fill;
      ctx.fillRect(x + 1, 0, w - 2, E.DANGER);
    }
    ctx.font = "800 " + (z.tone === "cold" ? 17 : 22) + "px system-ui";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#172033";
    ctx.strokeText(z.glyph, x + w / 2, E.DANGER - 20);
    ctx.fillStyle = z.tone === "cold" ? "#cfeaff" : "#ffe9a8";
    ctx.fillText(z.glyph, x + w / 2, E.DANGER - 20);
  }
  for (const wall of marks.walls) {
    const x = wall ? E.W : 0,
      glow = ctx.createLinearGradient(x, 0, x + (wall ? -26 : 26), 0);
    glow.addColorStop(0, "rgba(255, 226, 130, 0.95)");
    glow.addColorStop(0.18, "rgba(255, 226, 130, 0.45)");
    glow.addColorStop(1, "rgba(255, 226, 130, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(wall ? E.W - 26 : 0, 0, 26, E.DANGER);
  }
  ctx.restore();
}
function paintGuardianObjectives(offset, rowShift) {
  const move = moveMarks(s);
  if (move) return paintGuardianMove(offset, rowShift, move);
  delete canvas.dataset.guardianMarkers;
}
function paintBossAttack(now) {
  if (reduced() || aim || flight) return;
  const scale = T.motionScale(profile.animationSpeed);
  const origin = guardianOrigin || { x: 309, y: 478 };
  if (bossAttackFX) {
    const t = (now - bossAttackFX.at) / (670 * scale);
    if (t >= 0 && t < 1)
      guardianCast(
        ctx,
        bossAttackFX.id,
        origin,
        bossAttackFX.cells.map((b) => E.center(b.r, b.c, s.offset)),
        t
      );
  }
  if (counterFX) {
    const t = (now - counterFX.at) / (460 * scale);
    if (t >= 0 && t < 1) guardianCrest(ctx, counterFX.id, origin.x, origin.y, t, "counter");
  }
  if (collapse) {
    const t = (now - collapse.at) / (510 * scale);
    if (t >= 0 && t < 1) {
      ctx.save();
      ctx.globalAlpha = 0.7 * (1 - t);
      ctx.strokeStyle = "#ffd88b";
      for (const q of collapse.points) {
        ctx.beginPath();
        ctx.moveTo(q.x, q.y + 290 * t * t);
        ctx.lineTo(q.x, q.y + 290 * t * t + 26 * t);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}
function render(now = performance.now()) {
  let aimLabel = "";
  if (!s || !playing) return;
  particles = particles.filter((p) => now - p.t < p.duration);
  const w = E.worldOf(s),
    art = image("world-" + w.id),
    motionOff = reduced(),
    arcade = E.arcadeExpedition(s),
    progress = E.expeditionProgress(s),
    near = Math.max(
      0,
      ...Object.values(s.board).map((b) => (E.center(b.r, b.c, s.offset).y + E.R) / E.DANGER)
    ),
    pressure = Math.max(
      s.shots / Math.max(1, E.limit(s)),
      arcade ? near : 0,
      arcade && progress?.supply ? 1 - progress.shotsUntilFeed / progress.interval : 0
    );
  const motion = director.frame(now, {
    aiming: !!aim,
    armed: !!s.armed,
    reduced: motionOff,
    tense: E.legendExpedition(s) && near >= 0.82,
  });
  V.paintArena(ctx, art, w.id, E.W, E.H, E.DANGER, now, pressure, motionOff);
  if (isIntroV3() || s.opening) paintBloomwood(ctx, s, E.W, E.DANGER, now, motionOff);
  if (E.legendExpedition(s) && !s.boss)
    paintStageVista(
      ctx,
      { ...E.journeyChapter(s), index: s.wave },
      E.W,
      E.H,
      now,
      Infinity,
      motionOff
    );
  if ((arcade || (!aim && !flight)) && profile.quality === "high") {
    FX.paintWorldLife(ctx, w.id, now, motionOff);
    if (arcade) paintAtmosphere(ctx, w.id, now, motionOff);
    if (!motionOff && !aim && !flight) biome(ctx, w.id, now, E.W, E.DANGER);
  }
  if (s.adventureRules && profile.quality === "high")
    Arena.depth(ctx, s.world, motionOff ? 0 : now, pressure);
  paintCataclysm(now, motionOff);
  const planned =
    (aim || pendingTarget) && !flight && !busy && s.phase === "play"
      ? preview(aim || pendingTarget).volley.flatMap((v) => v.mechanismHits || [])
      : [];
  for (const m of s.mechanisms || [])
    if (!flight?.gates?.has(m.id))
      Adventure.paintMechanism(
        ctx,
        m,
        openGates.has(m.id),
        now,
        planned.some((h) => h.id === m.id),
        motionOff
      );
  for (const portal of s.portals || []) paintPortal(ctx, portal, now, motionOff);
  const visibleBoss =
    motion.guardian?.name === "guardianDefeat"
      ? lastBossVisual
      : s.boss
        ? { ...s.boss, id: s.boss.id || E.guardians[E.worlds.indexOf(w)][1].id }
        : null;
  const offset =
    offsetMotion && !motionOff
      ? V.displayedOffset(offsetMotion.from, s.offset, now - offsetMotion.at, offsetMotion.duration)
      : s.offset;
  if (bossPulse && !motionOff) V.paintBossPulse(ctx, E.W, E.H, (now - bossPulse) / 450, w.id);
  const motionScale = T.motionScale(profile.animationSpeed),
    formationDuration = 220 * motionScale,
    impactDuration = 280 * motionScale,
    rowAge = rowFX ? Math.max(0, Math.min(1, (now - rowFX.at) / rowFX.duration)) : 1,
    rowShift = motionOff ? 0 : rowFX ? (1 - (1 - Math.pow(1 - rowAge, 3))) * rowFX.rows * E.ROW : 0;
  const staticCells =
    motionOff ||
    (rowShift === 0 &&
      (!offsetMotion || now - offsetMotion.at >= offsetMotion.duration) &&
      now - entryAt >= T.timing.entry * motionScale &&
      (!landing || now - landing.at >= T.timing.landing * motionScale) &&
      (!impactEvent || now - impactEvent.at >= impactDuration) &&
      (!formationFX || now - formationFX.at >= formationDuration));
  guardianOrigin = null;
  if (E.legendExpedition(s) && visibleBoss) {
    const low = Math.max(
      0,
      ...Object.values(s.board).map((b) => E.center(b.r, b.c, offset).y + E.R)
    );
    guardianOrigin = portraitBounds(low, E.DANGER);
    paintGuardianPresence(
      ctx,
      image("boss-" + visibleBoss.id),
      visibleBoss,
      E.guardianStatus(s),
      motion.guardian,
      now,
      motionOff,
      low,
      E.DANGER,
      !!(aim || pendingTarget || flight)
    );
  }
  if (isIntroV3() && visibleBoss) {
    const low = Math.max(
        0,
        ...Object.values(s.board).map((b) => E.center(b.r, b.c, offset).y + E.R)
      ),
      bounds = portraitBounds(low, E.DANGER);
    if (bounds) {
      const health = E.guardianStatus(s);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, low, E.W, Math.max(0, E.DANGER - low - 8));
      ctx.clip();
      paintGuardianPainting(ctx, "thorn", motion.guardian, now, {
        ...bounds,
        art: image("boss-thorn"),
        phase: visibleBoss.phase || 1,
        remaining: health.remaining,
        total: visibleBoss.initial,
        reduced: motionOff,
        imminent: visibleBoss.countdown === 1,
        aiming: !!(aim || flight),
      });
      ctx.restore();
    }
  }
  if (arcade && !E.legendExpedition(s) && visibleBoss && motion.guardian?.name === "guardianAttack")
    paintGuardianEffect(ctx, motion.guardian, visibleBoss, now, motionOff);
  const roof = E.center(0, 0, offset).y - E.R;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, roof, E.W, Math.max(0, E.H - roof));
  ctx.clip();
  if (s.boss) paintGuardianZones(moveMarks(s));
  if (staticCells) {
    ctx.drawImage(staticBoard(offset), 0, 0, E.W, E.H);
    for (const b of Object.values(s.board)) {
      if (b.feature) {
        const q = E.center(b.r, b.c, offset);
        Arena.marker(ctx, b, q.x, q.y);
      }
      if (b.goal || b.anchorBonus) {
        const q = E.center(b.r, b.c, offset);
        FX.paintGoal(ctx, b, q.x, q.y, E.R - 1, now, motionOff);
      }
    }
  } else
    for (const b of Object.values(s.board)) {
      let p = E.center(b.r, b.c, offset);
      p.y -= rowShift;
      let r = E.R - 1,
        sx = 1,
        sy = 1;
      if (!motionOff && formationFX && now - formationFX.at < formationDuration) {
        const f = formationFX.map.get(E.key(b.r, b.c));
        if (f)
          p = FX.formationPoint(
            E.center(...f, offset),
            p,
            (now - formationFX.at) / formationDuration
          );
      }
      if (!motionOff && !aim && !flight && impactEvent && !rowShift) {
        const age = (now - impactEvent.at) / impactDuration;
        const d = Math.hypot(p.x - impactEvent.x, p.y - impactEvent.y);
        if (age >= 0 && age < 1 && d < 96) {
          const wave = FX.wobble(d, Math.max(0, age - d / 560));
          sx += wave * 0.115;
          if (d > 0) {
            const bounce = wave * 3.2;
            p.x += ((p.x - impactEvent.x) * bounce) / d;
            p.y += ((p.y - impactEvent.y) * bounce) / d;
          }
          sy = 1 / sx;
        }
      }
      if (sx !== 1 || sy !== 1) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.scale(sx, sy);
        bubble(0, 0, b.color, r, 1, b.type || "normal");
        ctx.restore();
      } else bubble(p.x, p.y, b.color, r, 1, b.type || "normal");
      FX.paintGoal(ctx, b, p.x, p.y, r, now, motionOff);
      if (b.feature) Arena.marker(ctx, b, p.x, p.y);
    }
  ctx.restore();
  if (s.ring && !s.boss) {
    const marked = Object.values(s.board).find((b) => b.ring);
    if (marked) {
      const p = E.center(marked.r, marked.c, offset);
      const from = formationFX?.map.get(E.key(marked.r, marked.c));
      const q =
        !motionOff && from && now - formationFX.at < formationDuration
          ? FX.formationPoint(
              E.center(...from, offset),
              p,
              (now - formationFX.at) / formationDuration
            )
          : p;
      FX.paintRing(ctx, q.x, q.y - rowShift, E.R);
    }
  }
  // The ceiling is a visible, physical anchor, not two decorative rows.
  ctx.save();
  ctx.fillStyle = "#19182ee8";
  ctx.fillRect(0, 0, E.W, roof);
  ctx.strokeStyle = "#d7b478";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, roof);
  ctx.lineTo(E.W, roof);
  ctx.stroke();
  ctx.restore();
  // Removed cells are never painted as solid stale targets. Effects sit behind the guide.
  if (!motionOff && impactEvent && !flight && !aim)
    shockwave(ctx, impactEvent, (now - impactEvent.at) / motionScale);
  if (!motionOff)
    for (const p of particles) {
      const elapsed = (now - p.t) / p.duration;
      // Brief hang before large clusters break apart, without delaying input.
      const age = T.clearAge(elapsed, p.massive || p.cascadeTier >= 3);
      if (age < 0 || age >= 1) continue;
      ctx.save();
      if (aim || flight) ctx.globalAlpha = 0.5;
      if (age < 0.2 && !p.fall && !aim && !flight) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.scale(1 + age, 1 - age * 1.5);
        bubble(0, 0, p.color, 16, 1 - age * 5);
        ctx.restore();
      }
      V.paintImpact(ctx, p, age);
      paintBurst(ctx, p, age);
      ctx.restore();
    }
  paintGuardianObjectives(offset, rowShift);
  if (!motionOff && !aim && !flight && impactEvent) {
    const age = (now - impactEvent.at) / motionScale;
    if (impactEvent.stage) Arena.shatter(ctx, age / 650, s.hero);
    if (impactEvent.near && age < 310) {
      ctx.save();
      ctx.globalAlpha = 1 - age / 310;
      ctx.strokeStyle = "#ffbd79";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(impactEvent.x, impactEvent.y, 20 + age / 30, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
  // Keep portraits below the danger line and outside the aim and swap zones.
  if (pickingHero(s)) {
    for (const [id, x, label, move] of [
      ["ember", 44, "Ember", "Blast"],
      ["volt", 317, "Volt", "Chain"],
    ]) {
      const portrait = image(id);
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, 562, 23, 0, Math.PI * 2);
      ctx.fillStyle = "#14152e";
      ctx.fill();
      ctx.strokeStyle = id === "ember" ? "#ffb579" : "#8beaff";
      ctx.lineWidth = 3;
      ctx.stroke();
      if (portrait.naturalWidth) {
        ctx.save();
        ctx.clip();
        const size = Math.min(portrait.naturalWidth, portrait.naturalHeight);
        ctx.drawImage(
          portrait,
          (portrait.naturalWidth - size) / 2,
          0,
          size,
          size,
          x - 23,
          539,
          46,
          46
        );
        ctx.restore();
      }
      ctx.font = "bold 14px system-ui";
      ctx.textAlign = "center";
      ctx.fillStyle = "#fff7df";
      ctx.fillText(label, x, 600);
      ctx.fillStyle = ctx.strokeStyle;
      ctx.fillText(move, x, 615);
      ctx.restore();
    }
  }
  // Two equal opportunities, never a preselected hero. Clear both previews
  // as soon as the player aims, swaps away from rose, or changes the board.
  if (ricochetCue && !flight) {
    ctx.save();
    ctx.strokeStyle = "#88f3ff";
    ctx.lineWidth = 4;
    ctx.shadowBlur = 10;
    ctx.shadowColor = "#5becff";
    ctx.beginPath();
    ctx.arc(ricochetCue.x, ricochetCue.y, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  const fork = stemSlots.length && !aim && !queuedAim && !pendingTarget && !flight;
  if (fork) {
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#fff0b7";
    for (const slot of stemSlots) {
      const q = E.center(...slot, s.offset);
      ctx.beginPath();
      ctx.arc(q.x, q.y, 18, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
  const target = aim || queuedAim || pendingTarget || guide || restingAim;
  let launcherTarget = flight?.target || target;
  const bufferedPreview =
    settling &&
    !rowFX &&
    !offsetMotion &&
    !formationFX &&
    !s.last?.stageCleared &&
    !!(aim || queuedAim);
  if (!fork && target && !flight && (!busy || bufferedPreview) && s.phase === "play") {
    const t = preview(target),
      read = t.read;
    canvas.dataset.aimCell = t.slot ? t.slot.join(":") : "blocked";
    launcherTarget = launchDirection(t, target);
    ctx.save();
    ctx.globalAlpha = aim || queuedAim || pendingTarget || guide ? 1 : 0.55;
    paintAim(ctx, t.points, !!guide && !aim, read.kind, t.bankPoints);
    ctx.restore();
    for (const v of t.volley.slice(1)) {
      paintAim(ctx, v.points, false, "special", v.bankPoints);
      const q = E.center(...v.slot, s.offset);
      bubble(q.x, q.y, v.color, 19, 0.52);
    }
    if (t.slot) {
      for (const cell of aim || queuedAim || pendingTarget || guide ? read.cluster : []) {
        const q = E.center(cell.r, cell.c, s.offset);
        ctx.save();
        ctx.strokeStyle = "#fff2b7";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(q.x, q.y, E.R - 1.2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      const q = E.center(...t.slot, s.offset);
      bubble(q.x, q.y, t.color, 19, 0.68);
      ctx.save();
      if (t.move) {
        // This shot does the Guardian's move.
        ctx.strokeStyle = "#ffe07a";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(q.x, q.y, 24, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle =
        read.kind === "match" ? "#fff2a5" : read.kind === "special" ? "#e5c0ff" : "#e5eff5";
      ctx.lineWidth = 2;
      ctx.setLineDash(read.kind === "setup" ? [4, 4] : []);
      ctx.beginPath();
      ctx.arc(q.x, q.y, 19.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (guide && !aim) {
      ctx.strokeStyle = "#ffe6a5";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(guide.x, guide.y, 13, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (aim || queuedAim || pendingTarget) {
      const lightsRing = s.ring && read.cluster.some((b) => s.board[E.key(b.r, b.c)]?.ring);
      const desc = s.puzzle
        ? read.match === 3
          ? "Unlock chest"
          : read.match === 4
            ? "10 gold"
            : "No match"
        : lightsRing
          ? Shots.ringPreview(s)
          : t.move
            ? moveView(s).aim + (read.match >= 3 ? " · " + read.match + " match" : "")
            : pickingHero(s) && read.kind === "match"
              ? heroAt(t.slot) === "ember"
                ? "Ember · Blast nearby bubbles"
                : "Volt · Chain through one color"
              : planned.length
                ? E.mechanisms.find((m) => m.id === planned[0].id)?.name
                : read.match >= 3 ||
                    (s.expeditionTactics === 1 && s.hero === "pip" && read.match === 2 && t.banks)
                  ? read.match +
                    " match" +
                    (read.drop >= 5
                      ? " · " + read.drop + " drop"
                      : read.banks
                        ? " · bank shot"
                        : "")
                  : read.kind === "special"
                    ? ammoNames.get(s.armed) || "Special shot"
                    : read.kind === "blocked"
                      ? "No space"
                      : "";
      if (desc) aimLabel = desc;
    }
  }
  if (!motionOff && !aim && !flight) {
    FX.paintImpactRipples(ctx, impactEvent, now);
    if (impactEvent?.hits?.length && !aim && !flight)
      FX.paintLinks(ctx, impactEvent, (now - impactEvent.at) / (320 * motionScale));
    if (impactEvent?.signature)
      signatureImpact(
        ctx,
        s.hero,
        impactEvent.x,
        impactEvent.y,
        (now - impactEvent.at) / (550 * motionScale)
      );
    reactionFX = reactionFX.filter((e) => now - e.at < 490 * motionScale);
    for (const e of reactionFX) FX.paintReaction(ctx, e, (now - e.at) / (490 * motionScale));
    companionFX = companionFX.filter((e) => now - e.at < 560 * motionScale);
    for (const e of companionFX) FX.paintCompanionFx(ctx, e, (now - e.at) / (560 * motionScale));
    launcherFX = launcherFX.filter((e) => now - e.at < 460 * motionScale);
    for (const e of launcherFX) FX.paintLauncherFx(ctx, e, (now - e.at) / (460 * motionScale));
    if (impactEvent) {
      for (const id of buildFamilies.slice(0, 3))
        Studio.elementalRing(ctx, id, impactEvent.x, impactEvent.y, (now - impactEvent.at) / 300);
    }
  }
  const actor = actorURL(s.hero) ? image("actor-" + s.hero) : null;
  if (!pickingHero(s))
    paintActor(
      ctx,
      actor,
      image(s.hero),
      s.hero,
      54,
      E.H - 3,
      now,
      motionOff,
      {
        ...motion.hero,
        ascended: !!s.ascended || (s.signatureUnlocked && s.energy >= E.signatureCost(s)),
      },
      target?.x || 180,
      s.costume
    );
  if (arcade && visibleBoss && !E.legendExpedition(s)) {
    ctx.save();
    ctx.translate(0, 88);
    paintGuardian(
      ctx,
      image("boss-" + visibleBoss.id),
      visibleBoss,
      motion.guardian,
      now,
      motionOff
    );
    if (motion.guardian?.name !== "guardianAttack")
      paintGuardianEffect(ctx, motion.guardian, visibleBoss, now, motionOff);
    ctx.restore();
  }
  momentumArc(ctx, E.OX, E.OY, s.momentum, motionOff ? 0 : now);
  if (isIntroV3()) paintIntroPower(ctx, s, E.OX, E.OY, now, motionOff);
  if (launcherHeld && !flight) {
    ctx.save();
    ctx.strokeStyle = "#ffe8a7";
    ctx.lineWidth = 3;
    ctx.shadowColor = "#ffdb8a";
    ctx.shadowBlur = 9;
    ctx.beginPath();
    ctx.arc(E.OX, E.OY, 43, Math.PI, 2 * Math.PI);
    ctx.stroke();
    ctx.restore();
  }
  if (!motionOff && !pickingHero(s))
    heroLight(
      ctx,
      s.hero,
      E.OX,
      E.OY,
      flight,
      now,
      s.signatureActive,
      (now - signatureAt) / (610 * motionScale)
    );
  paintLauncher(ctx, E.OX, E.OY, s.launcher, launcherTarget, {
    now: motionOff ? 0 : now,
    kick: motionOff || !flight ? 0 : Math.max(0, 1 - (now - shotFlash) / (120 * motionScale)),
    reduced: motionOff,
    aiming: !!(aim || queuedAim || pendingTarget),
  });
  if (!flight) {
    bubble(E.OX, E.OY, s.current, 19);
    paintArmedAmmo(ctx, E.OX, E.OY, s.armed, ammoNames.get(s.armed));
  } else {
    V.paintShotTrail(ctx, flight, motionOff);
    if (!motionOff && (s.ascended || s.signatureActive || flight.legend || s.armed))
      Arena.launch(ctx, flight, s.hero, now, flight.legend);
    if (!motionOff && (s.signatureActive || s.boss?.riposte === s.totalShots + 1))
      FX.paintWake(ctx, flight, s.hero, now);
    bubble(flight.x, flight.y, flight.color, 19);
    for (const echo of flight.echoes || []) {
      if (echo.waiting) continue;
      V.paintShotTrail(ctx, echo, motionOff);
      bubble(echo.x, echo.y, echo.color, 17, 0.94);
    }
  }
  paintNextAmmo(ctx, E.OX + 67, E.OY, s.next, profile.colorSymbols);
  if (aimLabel) {
    // Drawn over the launcher and lined up with the right edge, so it stays readable at any angle.
    ctx.save();
    ctx.textAlign = "right";
    ctx.font = "600 13px system-ui";
    ctx.lineJoin = "round";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#172033";
    ctx.strokeText(aimLabel, E.W - 12, E.DANGER + 20, E.W - 24);
    ctx.fillStyle = "#fff5de";
    ctx.fillText(aimLabel, E.W - 12, E.DANGER + 20, E.W - 24);
    ctx.restore();
  }
  if (!motionOff) {
    gateFX = gateFX.filter((h) => now - h.at < 720 * motionScale);
    for (const h of gateFX) {
      const age = (now - h.at) / (720 * motionScale);
      Adventure.paintGateBurst(ctx, h, age, true);
      Adventure.paintGateLinks(ctx, h, age, E.center, h.offset ?? s.offset);
    }
    paintBossAttack(now);
  }
  if (!aim && !flight && !motionOff) {
    if (!s.boss || arcade) paintSpectacle(ctx, motion.spectacle, now, motionOff, E.W);
  }
  if (callout && !aim && !flight && !motionOff)
    V.paintCallout(ctx, callout, (now - callout.at) / callout.duration, E.W, E.DANGER + 16);
  if (!s.puzzle && !motionOff && !aim && !flight && now - arrivalAt < 740 * motionScale)
    paintArrival(
      ctx,
      { ...E.journeyChapter(s), index: s.wave, stages: lastBoard(s) + 1 },
      w.id,
      s.boardTitle || w.name,
      E.W,
      E.H,
      now,
      now - arrivalAt,
      740 * motionScale
    );
  paintBossIntro(now);
}

// A shot can reveal a modal during pointerup in reduced-motion mode. Require a fresh press on a modal button before a pointer-generated click; keyboard and assistive activation still work.
let modalPress = null;
$("overlay").addEventListener(
  "pointerdown",
  (e) => {
    modalPress = e.target.closest("button");
  },
  true
);
$("overlay").addEventListener(
  "pointercancel",
  () => {
    modalPress = null;
  },
  true
);
$("overlay").addEventListener(
  "click",
  (e) => {
    const target = e.target.closest("button");
    if (!target) return;
    const pressed = modalPress;
    modalPress = null;
    if (
      (e.detail > 0 || e.pointerType || e.sourceCapabilities?.firesTouchEvents) &&
      pressed !== target
    ) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  },
  true
);
function setTopClose(label, fn, ariaLabel, look = "") {
  const btn = $("modalClose");
  if (!btn) return;
  btn.className = "modal-close " + look;
  btn.textContent = label;
  if (ariaLabel) btn.setAttribute("aria-label", ariaLabel);
  else btn.removeAttribute("aria-label");
  btn.onclick = () => {
    A.unlock();
    fn();
  };
  btn.hidden = false;
}
function modal(tag, title, desc, art) {
  modalPress = null;
  queuedAim = null;
  pointer = null;
  pointerOrigin = null;
  launcherHeld = false;
  aim = null;
  pendingTarget = null;
  $("overlay").classList.remove(
    "motion-result",
    "story-scene",
    "expedition-dialog",
    "expedition-result",
    "expedition-victory",
    "camp-settings",
    "guardian-help",
    "guardian-prep",
    "choice-screen",
    "more-info",
    "intro-draft",
    "intro-victory",
    "intro-loss"
  );
  if ($("modalClose")) $("modalClose").hidden = true;
  $("storyCast").hidden = true;
  $("storyCast").replaceChildren();
  $("overlay").hidden = false;
  if (!playing) $("home").inert = true;
  $("modalTag").textContent = tag === title.toUpperCase() ? "" : tag;
  $("modalTitle").textContent = title;
  $("modalDesc").textContent = desc;
  $("choices").replaceChildren();
  $("modalActions").replaceChildren();
  $("modalArt").hidden = !art;
  if (art) $("modalArt").src = artPath(art);
}
function close() {
  $("overlay").hidden = true;
  $("home").inert = false;
  if ($("modalClose")) $("modalClose").hidden = true;
  $("overlay").classList.remove(
    "story-scene",
    "motion-result",
    "opening-story",
    "expedition-dialog",
    "expedition-result",
    "expedition-victory",
    "camp-settings",
    "guardian-help",
    "guardian-prep",
    "choice-screen",
    "more-info",
    "intro-draft",
    "intro-victory",
    "intro-loss"
  );
  $("storyCast").hidden = true;
  $("storyCast").replaceChildren();
  if (syncAgain && !playing) requestSync(true);
}
// Choice screens ask one question with a few short answers. Only answers look like cards.
// Full rules sit behind More info, and everything else sits behind one quiet button.
let moreInfo = false;
function askChoice(tag, title, desc = "", back = null) {
  modal(tag, title, desc);
  $("overlay").classList.add("choice-screen");
  $("overlay").classList.toggle("more-info", moreInfo);
  if (back) setTopClose("Back", back, null, "back");
  else pauseAction();
}
function optionCard({ name, tag, text, full = "", note, art, pick, cls = "", disabled = false }) {
  const b = button(name, null, pick, "choice option " + cls, disabled),
    head = element("span", undefined, "option-head");
  head.append(b.querySelector("strong"));
  if (tag) head.append(element("span", tag, "choice-pill"));
  b.append(head);
  if (text) b.append(element("small", text, full && full !== text ? "option-short" : ""));
  if (full && full !== text) b.append(element("small", full, "option-full"));
  if (note) b.append(element("small", note, "option-note"));
  if (art) decorated(b, art);
  $("choices").append(b);
  return b;
}
function choiceTabs(tabs, active, pick) {
  const row = element("div", undefined, "segmented-tabs guide-tabs");
  for (const [id, label] of tabs) {
    const b = element("button", label, "seg-tab" + (active === id ? " active" : ""));
    b.type = "button";
    b.setAttribute("aria-pressed", String(active === id));
    b.onclick = () => pick(id);
    row.append(b);
  }
  $("choices").append(row);
}
function quietAction(label, fn) {
  action(label, fn, "quiet");
}
function infoToggle() {
  if (!$("choices").querySelector(".option-full")) return;
  const b = button(
    moreInfo ? "Less info" : "More info",
    null,
    () => {
      moreInfo = !moreInfo;
      $("overlay").classList.toggle("more-info", moreInfo);
      b.querySelector("strong").textContent = moreInfo ? "Less info" : "More info";
    },
    "quiet info-toggle"
  );
  $("modalActions").append(b);
}
function action(label, fn, cls = "secondary", disabled = false) {
  $("modalActions").append(button(label, null, fn, cls, disabled));
}
function pauseAction() {
  setTopClose("⚙", showSettings, "Pause", "quiet");
}
function revealUpgrade(id) {
  const power = E.abilities.find((a) => a.id === id);
  if (s.progression?.earned.length) {
    const names = s.progression.earned.map((k) => E.abilities.find((a) => a.id === k)?.name);
    A.cue("evolve");
    showRibbon(
      s.progression.earned.some((k) => E.abilities.find((a) => a.id === k)?.apex)
        ? "Apex"
        : "Evolution",
      names.join(" + "),
      icon(V.iconFor(power))
    );
    return;
  }
  if (!power?.requires && !power?.legendary) return;
  A.cue(power.legendary ? "legend" : "evolve");
  showRibbon(power.legendary ? "Legendary power" : "Evolution", power.name, icon(V.iconFor(power)));
}
function showRibbon(label, title, symbol) {
  $("powerRibbon")?.remove();
  const card = element("aside", undefined, "power-ribbon");
  card.id = "powerRibbon";
  if (!reduced() && (label === "Legendary power" || label === "Apex" || label === "Evolution"))
    card.classList.add("power-reveal");
  card.setAttribute("role", "status");
  card.append(symbol, element("small", label), element("strong", title));
  $("game").append(card);
  setTimeout(() => card.remove(), 1550);
}
function selectAction() {
  save();
  close();
  gateFX = [];
  pendingTarget = null;
  particles = [];
  landing = null;
  promptText = "";
  sync();
  render();
  showPhase();
}
function upgradeText(a, run = s) {
  return effectText(a, run, (run.build?.[a.id] || 0) + 1);
}
function summaryMetrics(values) {
  const box = element("div", undefined, "expedition-metrics");
  for (const [label, value] of values) {
    const item = element("div");
    item.append(element("strong", String(value)), element("small", label));
    box.append(item);
  }
  return box;
}
function describeUpgrade(step) {
  const collection = step.relic ? E.relics : E.abilities;
  const item = collection.find((a) => a.id === step.id);
  return (
    "Stage " +
    step.stage +
    " · " +
    (item?.name || step.id) +
    (step.relic ? " · Relic" : step.rank ? " · Level " + step.rank : "")
  );
}
function stageRecap(summary) {
  const box = element("div", undefined, "expedition-recap");
  for (let n = 1; n <= summary.stages; n++) {
    const row =
        summary.completed.find((v) => v.stage === n) ||
        (summary.current?.stage === n ? summary.current : null),
      line = element(
        "div",
        undefined,
        "expedition-recap-row " + (row?.complete ? "complete" : row ? "stopped" : "locked")
      );
    const name = element(
      "strong",
      n + ". " + (row?.name || (n === summary.stages ? "Guardian" : "Stage"))
    );
    const info = element(
      "small",
      row
        ? (row.complete ? "Cleared" : "Run ended") +
            " · " +
            row.shots +
            " shots · " +
            row.bubbles +
            " bubbles · " +
            row.score.toLocaleString() +
            " pts"
        : "Not reached"
    );
    line.append(name, info);
    box.append(line);
  }
  return box;
}
function showRelicReforge() {
  const next = E.relics.find((a) => a.id === s.relicReforging?.offer);
  if (!next || !s.relics.some((id) => E.canReforgeRelic(s, id))) return;
  askChoice(
    "Swap a relic",
    "Give one up for " + next.name,
    next.name + ": " + relicText(next),
    showExtras
  );
  relicCards(
    s.relics.filter((id) => E.canReforgeRelic(s, id)),
    (id) => {
      if (E.reforgeRelic(s, id)) {
        save();
        showPhase();
      }
    },
    "Replace "
  );
  infoToggle();
}
function relicCards(ids, pick, prefix = "") {
  for (const id of ids) {
    const r = E.relics.find((x) => x.id === id);
    if (!r) continue;
    const card = optionCard({
      name: prefix + r.name,
      text: shortText(r, s),
      full: relicText(r),
      art: V.iconFor(r),
      cls: "relic-choice",
      pick: () => pick(id),
    });
    card.dataset.upgrade = id;
  }
}
// Name what the pick finishes. Progress toward a bonus stays in More info.
function pickNote(id) {
  const hint = (s.progression?.mastery && rankTip(id)) || E.buildHint(s, id),
    bonus = hint.match(/^✦ (\w+)(?: family)? bonus: /);
  return { hint, note: bonus ? "✦ Adds a " + bonus[1] + " bonus" : /^[✦★]/.test(hint) ? hint : "" };
}
function upgradeCard(id, pick, extra = {}) {
  const a = E.abilities.find((v) => v.id === id),
    rank = s.build[id] || 0,
    run = s.opening ? { ...s, firstPower: s.firstPower || id } : s,
    { hint, note } = s.opening ? { hint: "", note: "" } : pickNote(id),
    detail = upgradeText(a, run);
  const card = optionCard({
    name: a.name,
    tag: a.legendary ? "Legendary" : a.requires ? "Combo" : rank ? "Level " + (rank + 1) : "",
    text: shortText(a, run, rank + 1),
    full: detail + (hint && hint !== note ? "\n" + hint : ""),
    note,
    art: V.iconFor(a),
    cls: a.legendary ? "legendary" : a.requires ? "evolved" : "",
    pick: () => pick(id),
    ...extra,
  });
  card.dataset.upgrade = id;
  const fam = G.familyOf(id);
  if (fam) card.dataset.family = fam.id;
  return card;
}
function pickUpgrade(id) {
  if (s.phase !== "draft" || !E.choose(s, id)) return;
  A.cue(E.abilities.find((a) => a.id === id)?.legendary ? "legend" : "draft");
  selectAction();
  revealUpgrade(id);
}
function draftNews() {
  const prize = E.abilities.find((a) => a.id === s.last?.prize)?.name,
    relic = E.relics.find((r) => r.id === s.last?.eliteRelic)?.name,
    won = [relic, prize && "a level of " + prize].filter(Boolean);
  if (won.length) return "You won " + won.join(" and ") + ".";
  return s.forgeDraft?.notice?.wave === s.wave ? s.forgeDraft.notice.text : "";
}
function draftExtras() {
  if (s.firstPower || s.secondTrip || s.opening) return [];
  const extras = [],
    add = (name, text, tag, open) => extras.push({ name, text, tag, pick: open });
  const risk = s.fate && E.overchargeOffer(s);
  if (risk) {
    const power = E.abilities.find((a) => a.id === risk),
      ammo = E.overchargeAmmo(risk);
    add(
      "Overcharge " + power.name,
      "Get " +
        power.name +
        ((s.ammo[ammo] || 0) < 9 ? " and 1 " + ammoNamesShort[ammo].toLowerCase() + " shot" : "") +
        ". " +
        [
          s.wave + 1 < E.expeditionSummary(s).stages &&
            "The next stage adds armor and faster rows.",
          s.paceRules && "The Guardian’s board drops faster.",
          "Win to earn 10% more Moonstones.",
        ]
          .filter(Boolean)
          .join(" "),
      "Harder",
      () => {
        if (E.chooseOvercharged(s, risk)) {
          A.cue("evolve");
          selectAction();
          revealUpgrade(risk);
        }
      }
    );
  }
  if (s.offers.some((id) => E.canBanishUpgrade(s, id)))
    add("Banish an upgrade", "Replace one card. It won’t come back this Adventure.", "", () =>
      pickOffer("Banish an upgrade", (id) => E.canBanishUpgrade(s, id), E.banishUpgrade)
    );
  if (s.wave < 4 && s.offers.some((id) => E.canKeepUpgrade(s, id)))
    add("Keep one for later", "See it again after the next stage.", "", () =>
      pickOffer("Keep one for later", (id) => E.canKeepUpgrade(s, id), E.keepUpgrade)
    );
  if (s.relics.some((id) => E.canReforgeRelic(s, id)))
    add("Swap a relic", "Trade an ordinary relic for a new one.", "", showRelicReforge);
  return extras;
}
function pickOffer(title, allowed, use) {
  askChoice("", title, "", showExtras);
  for (const id of s.offers.filter(allowed))
    upgradeCard(id, () => {
      if (use(s, id)) {
        save();
        showPhase();
      }
    });
  infoToggle();
}
function goldRingCard() {
  const ring = element("label", undefined, "choice ring-challenge"),
    toggle = element("input"),
    copy = element("span", undefined, "ring-copy"),
    mark = element("span", undefined, "ring-mark");
  mark.setAttribute("aria-hidden", "true");
  toggle.type = "checkbox";
  toggle.checked = !!s.stakeNext;
  toggle.onchange = () => {
    if (Shots.setStake(s, toggle.checked)) save();
    toggle.checked = !!s.stakeNext;
  };
  copy.append(
    element("strong", "Gold ring · " + Shots.price + " gold"),
    element(
      "small",
      "Match the gold ring in " +
        Shots.deadline +
        " shots to " +
        (s.wave === 3
          ? "delay the Guardian’s first attack by 2 shots."
          : "earn " + Shots.payout + " gold.")
    )
  );
  ring.append(mark, copy, toggle);
  $("choices").append(ring);
}
function showExtras() {
  askChoice("Optional", "Extras", "", showPhase);
  if (Shots.canStake(s)) goldRingCard();
  for (const extra of draftExtras()) optionCard(extra);
}
function showDraftRelics() {
  askChoice("Instead of an upgrade", "Choose a relic", "", showPhase);
  relicCards(s.checkpointRelics, (id) => {
    if (E.chooseCheckpointRelic(s, id)) {
      A.cue("draft");
      selectAction();
    }
  });
  infoToggle();
}
function showDraft() {
  const expedition = E.coreExpedition(s),
    stages = expedition && !s.opening ? E.expeditionSummary(s).stages : 0;
  askChoice(
    (s.last?.bossDefeated ? "Guardian defeated" : "Stage " + s.wave + " cleared") +
      (s.draftRemaining > 1 ? " · " + s.draftRemaining + " picks left" : ""),
    s.opening && s.wave === 1
      ? "Choose a power"
      : s.wave + 1 === stages
        ? "Final upgrade"
        : "Choose an upgrade",
    draftNews()
  );
  for (const id of s.offers) {
    const kept = s.forgeDraft?.reserved;
    upgradeCard(
      id,
      pickUpgrade,
      kept?.from === s.wave && kept.id === id
        ? { disabled: true, note: "Kept for the next stage" }
        : {}
    );
  }
  if (s.checkpointRelics?.length) quietAction("Take a relic instead", showDraftRelics);
  if (s.rerolls)
    quietAction("Reroll · " + s.rerolls + " left", () => {
      if (E.reroll(s)) {
        save();
        showPhase();
      }
    });
  else if (!s.firstPower && E.canSpendGold(s))
    quietAction("Reroll · " + E.rerollPrice(s) + " gold", () => {
      if (E.spendGold(s)) {
        save();
        showPhase();
      }
    });
  if (draftExtras().length || (Shots.canStake(s) && !s.firstPower && !s.secondTrip && !s.opening))
    quietAction("Extras", showExtras);
  infoToggle();
}
function earnings() {
  const n = s.paid || 0;
  return n.toLocaleString() + (n === 1 ? " Moonstone earned" : " Moonstones earned");
}
function showCoreResult() {
  settle();
  save();
  const won = s.phase === "won",
    summary = E.expeditionSummary(s),
    world = s.world;
  modal(E.worldOf(s).name, won ? "Victory" : "Defeat", earnings());
  $("overlay").classList.add("motion-result", "expedition-dialog", "expedition-result");
  $("overlay").classList.toggle("expedition-victory", won && E.arcadeExpedition(s));
  if (won && E.legendExpedition(s)) {
    $("modalArt").hidden = true;
    const seal = element("canvas", undefined, "victory-seal");
    seal.width = 440;
    seal.height = 126;
    seal.setAttribute("aria-label", "World cleared, guardian defeated");
    $("choices").append(seal);
    const at = performance.now(),
      champion = s.hero,
      costume = s.costume,
      c = seal.getContext("2d"),
      id = s.boss?.id,
      w = E.worldOf(s).id;
    const draw = (now) => {
      if (!seal.isConnected) return;
      paintVictorySeal(c, w, id, 440, 126, now, now - at, reduced());
      const progress = Math.min(1, (now - at) / 1100);
      if (!reduced()) Arena.shatter(c, progress, champion, true);
      paintActor(
        c,
        image("actor-" + champion),
        image(champion),
        champion,
        78,
        113,
        now,
        reduced(),
        { name: "celebrate", progress, ascended: true },
        180,
        costume
      );
      if (!reduced() && now - at < 1100) requestAnimationFrame(draw);
    };
    draw(at);
  }
  const details = element("details", undefined, "run-details");
  details.append(element("summary", "Run details"));
  const p = s.progression;
  strategyCard("Stages cleared", summary.completed.length + " of " + summary.stages, details);
  if (p) {
    const families = G.families.filter(
      (f) => G.familyDepth(s.build, f) >= (p.deep ? Techniques.thresholds[0] : 3)
    );
    if (families.length)
      strategyCard("Family bonuses", families.map((f) => f.name).join(", "), details);
    if (G.pathFor(s) && p.mastery) strategyCard(G.pathFor(s)[0], M.masteryText(s), details);
    strategyCard(
      "Hero level " + P.heroLevel(profile, s.hero),
      p.rank ? "Ascension " + p.rank : "Standard",
      details
    );
    if (p.badge) strategyCard("Specialization mastered", G.pathFor(s)?.[0] || "", details);
    if (won)
      for (const d of p.defeats) {
        const name = E.guardians[s.world].find((g) => g.id === d.id)?.name;
        if (d.awakened ?? d.counters >= 2) $("choices").append(element("p", name + " awakened"));
        if (p.rank) $("choices").append(element("p", name + " crest"));
      }
  }
  details.append(
    summaryMetrics([
      ["Total score", s.score.toLocaleString()],
      ["Shots", s.totalShots],

      [
        E.legendExpedition(s) ? "Largest drop" : "Largest cascade",
        Math.max(0, E.legendExpedition(s) ? s.bestDrop || 0 : s.maxCascade || 0),
      ],
    ])
  );
  if (won && s.opening) {
    fieldKitOffer(showCoreResult);
  }
  details.append(stageRecap(summary));
  if (summary.upgrades.length) {
    const build = campGroup("Upgrades", String(summary.upgrades.length), details);
    build.append(element("small", summary.upgrades.map(describeUpgrade).join(" · ")));
    if (s.progression?.mastery) highlights(s.progression.mastery, build);
  }
  const contract = E.contractProgress(s);
  if (contract)
    details.append(
      element(
        "p",
        contract.name +
          " · " +
          contract.value +
          "/" +
          contract.goal +
          " · " +
          (contract.earned ? "Fulfilled: +" + contract.reward + " Moonstones" : "Not fulfilled"),
        "note"
      )
    );
  if (s.blueprintDiscovered) {
    const r = E.relics.find((v) => v.guardian === s.blueprintDiscovered);
    if (r && !profile.craftedGuardianRelics.includes(r.id)) {
      const tile = element("div", undefined, "legend-row blueprint-find");
      tile.append(
        icon(V.iconFor(r)),
        element("strong", r.name + " blueprint"),
        element("small", "Craft in the Forge")
      );
      $("choices").append(tile);
      strategyCard(r.name, relicText(r), details);
    }
  }
  const unlocks = [];
  for (const award of s.awards || []) {
    if (s.fightRules && s.recruited && award === s.recruited + " joined") {
      const recruit = E.heroes.find((h) => h.name === s.recruited);
      if (recruit) {
        const equip = button(
          award,
          profile.hero === recruit.id ? "Equipped" : "Equip " + recruit.name,
          () => {
            profile.hero = recruit.id;
            save();
            equip.disabled = true;
            equip.querySelector("small").textContent = "Equipped";
          },
          "choice",
          profile.hero === recruit.id
        );
        $("choices").append(equip);
        continue;
      }
    }
    if (award.endsWith(" unlocked")) unlocks.push(award.slice(0, -9));
    else $("choices").append(element("p", award));
  }
  if (unlocks.length)
    $("choices").append(element("p", "Unlocked " + new Intl.ListFormat("en").format(unlocks)));
  $("choices").append(details);
  $("choices").scrollTop = 0;
  const next = world + 1,
    again = () => {
      profile.world = world;
      if (!won && s.opening) {
        firstExpedition(s.opening);
        return;
      }
      s = null;
      begin("expedition");
    };
  if (won && next < E.worlds.length && profile.unlockedWorld >= next)
    action(
      "Next world · " + E.worlds[next].name,
      () => {
        if (needsFullGame("expedition", next)) {
          showFullGame(showCoreResult, showCoreResult);
          return;
        }
        profile.world = next;
        s = null;
        begin("expedition");
      },
      "primary"
    );
  action(
    won ? "Play this world again" : "Try again",
    again,
    won && next < E.worlds.length ? "secondary" : "primary"
  );
  action("Return to camp", () => {
    s = null;
    tab = "play";
    home();
  });
  A.cue(won ? "win" : "loss", 1, { guardian: s.boss?.id, stage: s.boss?.stage });
}
function showIntroDraft() {
  modal(
    "BLOOMWOOD AWAKENS",
    "Choose your first power",
    profile.introDone ? "Lasts through Bloomwood." : "Keep it for your first Adventure.",
    "world-bloomwood"
  );
  $("overlay").classList.add("expedition-dialog", "intro-draft");
  for (const id of s.offers) {
    const a = E.abilities.find((v) => v.id === id),
      copy = introPowerCopy[id];
    const b = decorated(
      button(
        copy.name,
        copy.detail,
        () => {
          if (E.choose(s, id)) {
            A.cue("draft");
            selectAction();
          }
        },
        "choice intro-power"
      ),
      V.iconFor(a)
    );
    b.dataset.power = id;
    $("choices").append(b);
  }
  pauseAction();
}
function fieldKitOffer(refresh) {
  const kit = E.perks.find((v) => v.id === "fieldkit");
  if (!(profile.upgrades.fieldkit || 0) && profile.coins >= kit.cost) {
    $("choices").append(
      button(
        "Unlock Field Kit for " + kit.cost + " Moonstones",
        "Start each Adventure with a bomb.",
        () => {
          if (!(profile.upgrades.fieldkit || 0) && P.buyPerk(profile, "fieldkit")) {
            save();
            A.cue("reward");
            refresh();
          }
        },
        "choice intro-reward"
      )
    );
  }
}
function introDetails() {
  const details = element("details", undefined, "run-details");
  details.append(
    element("summary", "Run details"),
    summaryMetrics([
      ["Boards cleared", s.phase === "won" ? s.wave : Math.max(0, s.wave - 1)],
      ["Largest drop", s.bestDrop || 0],
      ["Best streak", s.bestCombo],
    ])
  );
  $("choices").append(details);
}
function showIntroVictory() {
  const alreadyShown = !$("overlay").hidden && $("overlay").classList.contains("intro-victory");
  settle();
  s.introNextSeed ??= (s.rng ^ 0x8f02b513) >>> 0;
  save();
  const seed = s.introNextSeed,
    next = createAdventure("expedition", false, null, seed),
    power = introPowerCopy[next.firstPower],
    world = E.worldOf(next),
    nextInfo = E.expeditionProgress(next);
  modal("VICTORY", "Bloomwood restored", earnings(), "world-bloomwood");
  $("overlay").classList.add("motion-result", "expedition-dialog", "intro-victory");
  const actor = element("img", undefined, "result-actor winner");
  setHeroScene(actor, s.hero);
  actor.alt = "";
  $("choices").append(actor);
  introDetails();
  fieldKitOffer(showIntroVictory);
  const previewCard = element("div", undefined, "entry intro-invitation");
  previewCard.append(
    element("strong", "Next: " + world.name + " · " + next.boardTitle),
    element(
      "small",
      next.firstPower && power ? power.name + " carries over." : nextInfo.rows + " incoming rows."
    )
  );
  $("choices").append(previewCard);
  action(
    "Play your first Adventure",
    () => {
      s = null;
      begin("expedition", false, null, seed);
    },
    "primary"
  );
  action("Return to camp", () => {
    s = null;
    tab = "play";
    home();
  });
  if (!alreadyShown) A.cue("win", 1, { guardian: s.boss?.id, stage: s.boss?.stage });
}
function showIntroLoss() {
  settle();
  save();
  modal("Bloomwood", "Defeat", earnings(), "world-bloomwood");
  $("overlay").classList.add("motion-result", "expedition-dialog", "intro-loss");
  const actor = element("img", undefined, "result-actor loser");
  setHeroScene(actor, s.hero);
  actor.alt = "";
  $("choices").append(actor);
  introDetails();
  action(
    "Try again",
    () => {
      s = null;
      begin("intro", false, null, null, 3);
    },
    "primary"
  );
  action("Return to camp", () => {
    s = null;
    tab = "play";
    home();
  });
  A.cue("loss", 1, { guardian: s.boss?.id, stage: s.boss?.stage });
}
function showPhase() {
  if (!s) return;
  if (isIntroV3() && s.phase === "draft") {
    showIntroDraft();
    return;
  }
  if (isIntroV3() && s.phase === "won") {
    showIntroVictory();
    return;
  }
  if (isIntroV3() && s.phase === "lost") {
    showIntroLoss();
    return;
  }
  if (s.phase === "prepare") {
    battlePrep();
    return;
  }
  if (s.phase === "board-next") {
    if (E.continueBoard(s)) {
      save();
      lastEncounter = "";
      guideCache = null;
      promptText = "";
      sync();
      render();
    }
    close();
    if (s.campaign) showChapter();
    return;
  }
  if (s.phase === "intro-next") {
    if (E.continueIntro(s)) {
      save();
      lastEncounter = "";
      sync();
      render();
    }
    close();
    return;
  }
  if (s.phase === "play") {
    close();
    if (s.campaign) showChapter();
    return;
  }
  if (s.phase === "draft") {
    showDraft();
    return;
  }
  if (s.phase === "mutation") {
    askChoice("Lasts all run", "Choose a mutation");
    for (const id of s.cataclysm.offers) {
      const m = E.mutations.find((x) => x.id === id);
      optionCard({
        name: m.name,
        text: m.desc,
        art: "prism",
        pick: () => {
          if (E.chooseMutation(s, id)) {
            A.cue("legend");
            selectAction();
          }
        },
      });
    }
    return;
  }
  if (s.phase === "route") {
    askChoice("Stage " + s.wave + " of " + (lastBoard(s) + 1), "Choose your route");
    for (const id of s.routeOffers) {
      const r = E.routes.find((x) => x.id === id),
        full = s.progression ? routeText(r) : r.desc;
      optionCard({
        name: r.name,
        tag: routeCost[id],
        text: s.progression?.mastery ? routeShort[id]() : full,
        full,
        art: routeIcons[id] || V.iconFor(r),
        cls: "route-" + id,
        pick: () => {
          if (E.chooseRoute(s, id)) selectAction();
        },
      });
    }
    infoToggle();
    return;
  }
  if (s.phase === "mystery") {
    const m = E.currentMystery(s);
    askChoice("Mystery", m.name, m.desc);
    for (const a of m.options)
      optionCard({
        name: a.name,
        text: a.desc,
        art: a.relic ? "relic" : null,
        pick: () => {
          if (E.chooseMystery(s, a.id)) {
            A.cue("draft");
            selectAction();
          }
        },
      });
    return;
  }
  if (s.phase === "relic") {
    askChoice("Relics last all Adventure", "Choose a relic");
    relicCards(s.relicOffers, (id) => {
      if (E.chooseRelic(s, id)) {
        A.cue("draft");
        selectAction();
      }
    });
    infoToggle();
    return;
  }
  if (s.phase === "shop") {
    if (s.route === "workshop") showWorkshop();
    else showMerchant();
    return;
  }
  if ((s.phase === "won" || s.phase === "lost") && E.coreExpedition(s)) {
    showCoreResult();
    return;
  }
  if (s.phase === "won" || s.phase === "lost") {
    settle();
    save();
    const won = s.phase === "won",
      daily = s.mode === "daily" || s.mode === "daily-modifier",
      intro = s.mode === "intro";
    modal(
      won ? "VICTORY" : "RUN ENDED",
      won ? (intro ? "Your legend begins!" : "Guardian defeated!") : "Defeat",
      s.score.toLocaleString() +
        " points · " +
        plural(won ? s.wave : s.wave - 1, "stage") +
        " cleared · " +
        plural(s.bossWins, "Guardian") +
        (daily
          ? " · Daily best " + profile.daily[s.day]?.score
          : " · +" + (s.paid || 0) + " Moonstones"),
      won && s.boss?.id ? "boss-" + s.boss.id : null
    );
    $("overlay").classList.add("motion-result");
    const celebrant = element("img", undefined, "result-actor" + (won ? " winner" : " loser"));
    setHeroScene(celebrant, s.hero);
    celebrant.alt = "";
    $("choices").append(celebrant);
    $("choices").append(
      element("p", "Best combo " + s.bestCombo + " · Bubbles cleared " + s.clears)
    );
    if (s.cataclysm)
      $("choices").append(
        element(
          "p",
          s.cataclysm.eruptions +
            " cataclysms · " +
            s.cataclysm.chainRecord +
            " largest cascade · " +
            s.cataclysm.largestVolley +
            " largest volley"
        )
      );
    if (s.rescued || s.powerCasts)
      $("choices").append(
        element("p", (s.rescued || 0) + " rescued · " + (s.powerCasts || 0) + " spells cast")
      );
    if (s.routes) $("choices").append(makeJourneyMap(s.routeHistory, s.wave, lastBoard(s) + 1));
    for (const a of s.awards || []) $("choices").append(element("p", "✦ " + a));
    if (won && s.campaign) storyFinish();
    if (won && s.mode === "expedition" && !s.campaign && s.world < 4)
      $("choices").append(element("p", "World unlocked: " + E.worlds[s.world + 1].name));
    if (intro && won && s.introRules === 2)
      action(
        "Play your first Adventure",
        () => {
          s = null;
          begin("expedition");
        },
        "primary"
      );
    action(
      "Return to camp",
      () => {
        s = null;
        tab = "play";
        home();
      },
      intro && won && s.introRules === 2 ? "secondary" : "primary"
    );
    action("Play again", () => {
      const mode = s.mode,
        campaign = !!s.campaign,
        introRules = mode === "intro" && !won ? s.introRules : null;
      s = null;
      begin(mode, campaign, null, null, introRules);
    });
    A.cue(won ? "win" : "loss", 1, { guardian: s.boss?.id, stage: s.boss?.stage });
  }
}
const ammoIcons = {
  rainbow: "prism",
  pierce: "storm",
  bomb: "fire",
  split: "bank",
  homing: "route",
};
function showAlchemistBench(from = null) {
  if (busy || s.phase !== "play" || s.armed || s.alchemistBench !== "ready") return;
  const name = (id) => E.ammoTypes.find((a) => a.id === id).name;
  askChoice(
    "Alchemist’s Bench · 1 use",
    from ? "Choose what you get" : "Trade 2 shots for another",
    from ? "Costs 2 " + name(from) + " shots." : "",
    from ? () => showAlchemistBench() : showAmmo
  );
  for (const a of E.ammoTypes)
    if (from && E.canTransmuteAmmo(s, from, a.id))
      optionCard({
        name: a.name,
        text: a.desc,
        art: ammoIcons[a.id],
        pick: () => {
          if (E.transmuteAmmo(s, from, a.id)) {
            save();
            sync();
            showAmmo();
          }
        },
      });
    else if (!from && E.ammoTypes.some((b) => E.canTransmuteAmmo(s, a.id, b.id)))
      optionCard({
        name: "Use 2 " + a.name,
        tag: "You have " + s.ammo[a.id],
        art: ammoIcons[a.id],
        pick: () => showAlchemistBench(a.id),
      });
}
function showAmmo() {
  if (busy || s.phase !== "play" || s.armed) return;
  const held = E.ammoTypes.filter((a) => s.ammo[a.id]);
  askChoice("", "Special shots", held.length ? "" : "You don’t have any yet.", close);
  for (const a of held)
    optionCard({
      name: a.name,
      tag: "×" + s.ammo[a.id],
      text: a.desc,
      art: ammoIcons[a.id],
      pick: () => {
        if (E.arm(s, a.id)) {
          save();
          close();
          sync();
          render();
        }
      },
    });
  if (
    s.alchemistBench === "ready" &&
    E.ammoTypes.some((a) => E.ammoTypes.some((b) => E.canTransmuteAmmo(s, a.id, b.id)))
  )
    quietAction("Alchemist’s Bench", () => showAlchemistBench());
}
function showChapter() {
  const key = s.campaign + ":" + s.wave;
  if (chapterSeen === key || s.chapterShown === key) return;
  chapterSeen = key;
  s.chapterShown = key;
  save();
  const story = E.heroCampaigns.find((v) => v.id === s.campaign),
    chapter = story.chapters[s.wave - 1];
  modal("HERO STORY · " + s.wave + "/3", chapter.name, chapter.desc, "world-" + E.worldOf(s).id);
  $("overlay").classList.add("story-scene");
  const actor = element("img", undefined, "chapter-actor");
  setHeroScene(actor, s.hero);
  actor.alt = "";
  $("choices").append(actor);
  action(
    "Begin chapter",
    () => {
      close();
      sync();
      render();
    },
    "primary"
  );
}
function showSettings() {
  if (busy) return;
  modal("", playing ? "Paused" : "Settings", saveNotice || "");
  $("overlay").classList.add("camp-settings");
  if (playing) {
    setTopClose(
      "×",
      () => {
        close();
        showPhase();
      },
      "Resume game"
    );
  } else {
    setTopClose("Done", close);
  }
  const addRange = (key, title, min, max, step, tip) => {
    const card = element("div", undefined, "setting-range");
    const labelWrap = element("div", undefined, "range-label-wrap");
    const label = element("label", title);
    label.htmlFor = "setting-" + key;
    const tipBtn = element("button", "?", "setting-tip-btn");
    tipBtn.type = "button";
    tipBtn.setAttribute("aria-label", "More info");
    tipBtn.setAttribute("aria-expanded", "false");
    labelWrap.append(label, tipBtn);
    const value = element("strong", profile[key] + "%");
    const row = element("div", undefined, "range-heading");
    row.append(labelWrap, value);
    const input = element("input");
    input.type = "range";
    input.id = "setting-" + key;
    input.min = min;
    input.max = max;
    input.step = step;
    input.value = profile[key];
    input.addEventListener("input", () => {
      profile[key] = Number(input.value);
      value.textContent = profile[key] + "%";
      save();
    });
    const tipBox = element("small", tip, "setting-tip");
    tipBox.hidden = true;
    tipBtn.onclick = () => {
      tipBox.hidden = !tipBox.hidden;
      tipBtn.setAttribute("aria-expanded", String(!tipBox.hidden));
    };
    card.append(row, tipBox, input);
    $("choices").append(card);
  };
  const addToggle = (k, title) => {
    const b = element("button", undefined, "toggle");
    b.type = "button";
    b.append(element("strong", title), element("span", profile[k] ? "On" : "Off"));
    b.setAttribute("aria-pressed", String(!!profile[k]));
    b.onclick = () => {
      profile[k] = !profile[k];
      boardCache = null;
      A.configure(profile);
      refreshMotion();
      save();
      showSettings();
    };
    $("choices").append(b);
  };
  if (playing) {
    $("choices").append(
      button(
        "Return to game",
        null,
        () => {
          close();
          showPhase();
        },
        "primary pause-return"
      ),
      button("Save and return to camp", null, home, "secondary")
    );
    const runPills = [];
    if (s?.secondWind)
      runPills.push("Second Wind: " + (s.secondWind === "ready" ? "Ready" : "Used"));
    if (s?.reserveChamber)
      runPills.push("Reserve: " + (s.reserveChamber === "ready" ? "At guardian" : "Delivered"));
    const contract = E.contractProgress(s);
    if (contract)
      runPills.push(
        contract.name +
          " · " +
          contract.value +
          "/" +
          contract.goal +
          " · +" +
          contract.reward +
          " ◈"
      );
    if (runPills.length) {
      const strip = element("div", undefined, "pause-status-pills");
      for (const t of runPills) strip.append(element("span", t));
      $("choices").append(strip);
    }
  }
  $("choices").append(element("h3", "Controls", "settings-heading"));
  addRange(
    "aimSensitivity",
    "Aim sensitivity",
    35,
    150,
    5,
    "Lower for finer aim adjustments when sliding on the shooter."
  );
  addToggle("aimOffset", "Finger-offset aiming");
  addToggle("tapAim", "Tap to aim, confirm to fire");

  $("choices").append(element("h3", "Display & motion", "settings-heading"));
  addRange(
    "animationSpeed",
    "Animation speed",
    65,
    140,
    5,
    "Controls shot travel, pop bursts, and board shift speed."
  );
  addToggle("reduced", "Reduced motion");
  addToggle("colorSymbols", "Larger color symbols");
  const q = element("button", undefined, "toggle");
  q.type = "button";
  q.append(
    element("strong", "Graphics quality"),
    element("span", profile.quality === "battery" ? "Battery" : "High")
  );
  q.onclick = () => {
    profile.quality = profile.quality === "battery" ? "high" : "battery";
    boardCache = null;
    if (playing) {
      V.fitBoard(
        canvas,
        ctx,
        E.W,
        E.H,
        Math.min(window.devicePixelRatio || 1, Studio.renderBudget(profile.quality, true).dpr)
      );
      render();
    }
    save();
    showSettings();
  };
  $("choices").append(q);

  $("choices").append(element("h3", "Audio & haptics", "settings-heading"));
  addToggle("music", "Music");
  addToggle("sound", "Sound effects");
  addToggle("haptics", "Haptics");

  if (!playing) {
    $("choices").append(element("h3", "Help & info", "settings-heading"));
    const helpBtn = element("button", undefined, "toggle settings-link");
    helpBtn.type = "button";
    helpBtn.append(element("strong", "How to play"), element("span", "›"));
    helpBtn.setAttribute("aria-label", "How to play");
    helpBtn.onclick = () => {
      A.unlock();
      showHelp();
    };
    const privBtn = element("button", undefined, "toggle settings-link");
    privBtn.type = "button";
    privBtn.append(element("strong", "Privacy policy"), element("span", "›"));
    privBtn.setAttribute("aria-label", "Privacy policy");
    privBtn.onclick = () => {
      A.unlock();
      showPrivacy();
    };
    $("choices").append(helpBtn, privBtn);
    const link = (name, value, open, id) => {
      const b = element("button", undefined, "toggle settings-link");
      b.type = "button";
      const state = element("span", value);
      if (id) state.id = id;
      b.append(element("strong", name), state);
      b.onclick = () => {
        A.unlock();
        open();
      };
      $("choices").append(b);
    };
    if (cloud) link("Cloud save", cloudLabel(), showCloud, "cloudState");
    if (shop && ownsFullGame()) {
      const row = element("div", undefined, "toggle settings-owned");
      row.append(element("strong", "Full game"), element("span", "Unlocked"));
      $("choices").append(row);
    } else if (shop) link("Full game", "›", () => showFullGame(showSettings, showSettings));
  }
}
const cloudLabel = () =>
  ({
    "sign-in": "Sign in",
    "other-account": "Paused",
    newer: "Update needed",
    error: "Not saved",
    off: "Off",
  })[cloudStatus.state] || "On";
function showCloud() {
  const device = cloud.name === "iCloud" ? "iPhone and iPad" : "Android devices",
    text = {
      "sign-in": "Sign in to Google Play Games to save your progress and play on another device.",
      "other-account":
        "This progress belongs to a different Google Play Games account. Switch to load yours. This progress stays on this device for the other account.",
      newer: "Your cloud save is from a newer version. Update Pop Legends to use it.",
      error: "Couldn’t save to " + cloud.name + ". Your progress is still on this device.",
      off: cloud.name + " isn’t available. Your progress is still on this device.",
    }[cloudStatus.state];
  modal(
    "SETTINGS",
    "Cloud save",
    text ||
      (cloud.name === "iCloud"
        ? "Sign in to iCloud on each " +
          device.replace(" and ", " or ") +
          " to play with the same progress."
        : "Your progress is shared between your " + device + ".")
  );
  const run = (work) => async () => {
    for (const b of $("modalActions").querySelectorAll("button")) b.disabled = true;
    try {
      await work();
    } catch {
      cloudStatus = { state: "error" };
    }
    if ($("modalTitle").textContent === "Cloud save" && !$("overlay").hidden) showCloud();
  };
  if (cloudStatus.state === "sign-in")
    action(
      "Sign in",
      run(async () => {
        if (await cloud.signIn()) await syncer.sync();
      }),
      "primary"
    );
  else if (cloudStatus.state === "other-account")
    action(
      "Switch account",
      run(async () => {
        if (await syncer.switchAccount()) {
          await refreshOwnership();
          await syncer.sync();
        }
      }),
      "primary"
    );
  else if (["error", "off"].includes(cloudStatus.state))
    action("Try again", run(syncer.sync), "primary");
  action("Back", showSettings);
}
const ownsFullGame = () => profile.fullGame || profile.earlyPlayer;
// Worlds 1 and 2 and the Daily Challenge are free. Builds without a store lock nothing.
function needsFullGame(mode, world = 0) {
  return (
    !!shop && !ownsFullGame() && (mode === "popocalypse" || (mode === "expedition" && world > 1))
  );
}
async function refreshOwnership() {
  if (!shop) return;
  try {
    const { owned, early } = await shop.owned(),
      had = ownsFullGame();
    if (profile.fullGame === owned && (!early || profile.earlyPlayer)) return;
    profile.fullGame = owned;
    profile.earlyPlayer ||= early;
    save();
    if (had !== ownsFullGame() && !playing && !$("home").hidden && $("overlay").hidden) home();
  } catch {
    // Offline. Keep the last answer from the store.
  }
}
async function showFullGame(done, back = null) {
  const leave = back || (() => (playing ? home() : close()));
  if (ownsFullGame()) {
    if (!back) close();
    done();
    return;
  }
  modal(
    "FULL GAME",
    "Unlock the full game?",
    "Play Cinderforge, Storm Isles, Void Citadel and Popocalypse. One purchase, no ads.",
    "world-cinderforge"
  );
  const msg = element("p", "", "note");
  msg.setAttribute("role", "status");
  $("choices").append(msg);
  const here = () => msg.isConnected && !$("overlay").hidden,
    finish = () => {
      profile.fullGame = true;
      save();
      if (!here()) return;
      A.cue("purse");
      if (!back) close();
      done();
    };
  const run = (work) => async () => {
    for (const b of $("modalActions").querySelectorAll("button")) b.disabled = true;
    msg.textContent = "";
    try {
      await work();
    } catch (e) {
      if (e?.code === "unavailable")
        msg.textContent = "Couldn’t reach " + shop.name + ". Try again.";
      else if (e?.code !== "canceled") msg.textContent = "That didn’t go through. Try again.";
    }
    if (here()) for (const b of $("modalActions").querySelectorAll("button")) b.disabled = false;
  };
  const buy = async () => {
      const state = await shop.purchase();
      if (state === "owned") finish();
      else if (state === "pending")
        msg.textContent = "Waiting for approval. The full game unlocks when it goes through.";
    },
    restore = async () => {
      if (await shop.restore()) finish();
      else msg.textContent = "No purchase found for this account.";
    };
  action("Unlock", run(buy), "primary");
  action("Restore purchase", run(restore), "quiet");
  action("Not now", leave, "quiet");
  try {
    const price = await shop.price();
    if (here()) $("modalActions").querySelector("strong").textContent = "Unlock for " + price;
  } catch {
    if (here() && !msg.textContent)
      msg.textContent = "Couldn’t reach " + shop.name + ". Try again.";
  }
}
function showPrivacy() {
  const [title, date, ...sections] = policy.split("\n\n");
  modal("POP LEGENDS", title.slice(2), date);
  $("overlay").classList.add("guardian-help");
  const body = element("article");
  body.style.cssText = "text-align:left;line-height:1.5;overflow-wrap:anywhere";
  body.tabIndex = 0;
  for (const section of sections) {
    const heading = section.startsWith("## ");
    const text = heading
      ? section.slice(3)
      : section.replace(/\[([^\]]+)\]\((https:[^)]+)\)/g, "$1 ($2)");
    body.append(element(heading ? "h3" : "p", text));
  }
  $("choices").append(body);
  $("choices").scrollTop = 0;
  action("Back to settings", showSettings);
  body.focus({ preventScroll: true });
}
function showBuild() {
  if (busy) return;
  modal(
    "POWERS",
    "Powers & relics",
    E.launchers.find((x) => x.id === s.launcher)?.name || "Sprig Launcher"
  );
  $("choices").append(
    button(
      "Return to game",
      null,
      () => {
        close();
        showPhase();
      },
      "primary pause-return"
    )
  );
  if (s.adventureRules && s.progression?.tier && G.pathFor(s))
    strategyCard(
      G.pathFor(s)[0] + " · After a counter",
      "On your next shot, " + World.followRule(s.hero, s.progression.path).toLowerCase()
    );
  if (s.ascended) strategyCard(...World.evolutions[s.hero]);
  if (s.curse) strategyCard(...World.curses[s.curse]);
  for (const a of E.archetypes) {
    const n = E.archetypeRank(s, a.id);
    if (n) {
      const e = element("div", undefined, "entry");
      e.append(
        element("b", a.name + " · " + (n >= 3 ? "Active" : n + "/3")),
        element("small", a.desc)
      );
      $("choices").append(e);
    }
  }
  const powerCard = (art, name, rank, text, family) => {
    const e = element("div", undefined, "entry power-card");
    if (family) e.dataset.family = family;
    e.append(icon(art), element("b", name));
    if (rank) e.append(element("span", rank, "choice-pill"));
    e.append(element("small", text));
    $("choices").append(e);
  };
  const powers = Object.entries(s.build)
      .map(([id, n]) => [E.abilities.find((x) => x.id === id), n])
      .filter(([a, n]) => a && n),
    relics = s.relics.map((id) => E.relics.find((x) => x.id === id)).filter(Boolean);
  if (powers.length) $("choices").append(element("h3", "Powers"));
  for (const [a, n] of powers)
    powerCard(
      V.iconFor(a),
      a.name,
      a.legendary ? "Legendary" : a.requires ? "Combo" : "Level " + n,
      effectText(a, s, n),
      G.familyOf(a.id)?.id
    );
  if (relics.length) $("choices").append(element("h3", "Relics"));
  for (const a of relics) powerCard(V.iconFor(a), a.name, "", relicText(a));
  if (!powers.length && !relics.length)
    $("choices").append(element("p", "Powers and relics you collect appear here.", "note"));
  if (s.cataclysm) {
    $("choices").append(element("h3", "Reality mutations"));
    for (const id of s.cataclysm.mutations) {
      const m = E.mutations.find((a) => a.id === id);
      powerCard("prism", m.name, "", m.desc);
    }
    $("choices").append(
      element(
        "p",
        plural(s.cataclysm.eruptions, "eruption") +
          " · Largest volley " +
          s.cataclysm.largestVolley +
          " · Largest cascade " +
          s.cataclysm.chainRecord
      )
    );
  }
  if (s.routes) action("Adventure map", showJourney);
  if (s.progression) action("Build guide", () => buildGuide(showBuild));
  const gate = (s.mechanisms || []).find((m) => !m.used);
  if (gate) {
    const m = E.mechanisms.find((m) => m.id === gate.id);
    strategyCard(m.name, m.desc);
  }
  if (s.cataclysm) $("choices").append(element("p", E.currentCalamity(s).desc, "note"));
  const evolutions = E.abilities
    .filter(
      (a) => a.requires && !s.build[a.id] && Object.keys(a.requires).some((id) => s.build[id])
    )
    .slice(0, 8);
  if (!s.progression && evolutions.length) {
    $("choices").append(element("h3", "Next evolutions"));
    for (const a of evolutions) {
      const e = element("div", undefined, "entry evolution-path");
      e.append(
        icon(V.iconFor(a)),
        element("b", a.name),
        element(
          "small",
          E.recipeRequirements(s, a)
            .map(
              ([id, n]) =>
                E.abilities.find((v) => v.id === id).name +
                " " +
                Math.min(n, s.build[id] || 0) +
                "/" +
                n
            )
            .join(" · ")
        )
      );
      $("choices").append(e);
    }
  }
}
function merchantPicture(world) {
  const img = element("img", undefined, "merchant-picture");
  img.src = Adventure.merchantArt(world);
  img.alt = "";
  return img;
}
function makeJourneyMap(history, wave, end) {
  const map = element("div", undefined, "journey-map");
  for (const n of Adventure.journeyMap(history, wave, end)) {
    const node = element("div", undefined, "journey-node " + n.state);
    const name =
      n.id === "guardian"
        ? "Guardian"
        : n.id === "crossroads"
          ? "Stage " + n.wave
          : E.routes.find((r) => r.id === n.id)?.name || "Trail";
    node.append(
      element("span", Adventure.routeSymbols[n.id] || "✦", "journey-gem"),
      element("small", Adventure.routeLabels[n.id] || name)
    );
    node.title = n.choice || name;
    map.append(node);
  }
  return map;
}
function showJourney() {
  if (busy || !s?.routes) return;
  modal(
    "ADVENTURE MAP",
    E.worldOf(s).name,
    "Your route through the world. Detours are optional.",
    "world-" + E.worldOf(s).id
  );
  if (E.canOpenRoute(s))
    action(
      "Choose optional detour",
      () => {
        if (E.openRoute(s)) {
          save();
          showPhase();
        }
      },
      "primary"
    );
  $("choices").append(makeJourneyMap(s.routeHistory, s.wave, lastBoard(s) + 1));
  if (E.legendExpedition(s)) {
    const { mechanic, lesson } = E.journeyChapter(s);
    strategyCard(mechanic, lesson);
  }
  for (const r of s.routeHistory || [])
    if (r.choice) $("choices").append(element("p", "Stage " + r.wave + ": " + r.choice, "note"));
  action("Return to board", () => {
    close();
    showPhase();
  });
}
function syncAdventure(can) {
  const info = $("journeyStrip");
  info.hidden = !s.routes || !!s.opening;
  info.replaceChildren();
  if (!info.hidden) {
    info.append(makeJourneyMap(s.routeHistory, s.wave, lastBoard(s) + 1));
    info.append(button("Map", null, showJourney, "map-button", busy));
  }
  const gate = $("mechanismInfo"),
    m = (s.mechanisms || []).find((a) => !a.used);
  gate.hidden = !m;
  if (m) {
    const spec = E.mechanisms.find((a) => a.id === m.id);
    gate.textContent =
      spec.name + " · " + (openGates.has(m.id) ? spec.desc : "Blocked by the board");
  }
  const slot = $("spellSlots");
  slot.replaceChildren();
  const available = E.availablePowers(s);
  slot.hidden = !available.length;
  if (available.length) {
    for (const id of s.powerSlots || []) {
      const a = available.find((v) => v.id === id);
      if (!a) continue;
      const charge = s.powerCharge?.[id] || 0,
        b = decorated(
          button(
            a.name,
            charge + "/" + a.charge,
            () => castSpell(id),
            "spell-button",
            !can || charge < a.charge
          ),
          V.iconFor(
            E.abilities.find((p) => p.id === E.archetypes.find((f) => f.id === a.family).powers[0])
          )
        );
      slot.append(b);
    }
    if (available.length > 2)
      slot.append(button("Spellbook", null, showSpellbook, "spell-book", busy));
  }
}
function castSpell(id) {
  if (busy || !E.castPower(s, id)) return;
  pendingTarget = null;
  aim = null;
  director.cast(performance.now(), { hero: s.hero });
  A.cue("draft");
  const a = E.activePowers.find((x) => x.id === id);
  promptText = a.name + " activated.";
  save();
  sync();
  render();
  visualEvent({ title: a.name.toUpperCase(), subtitle: a.desc, kind: "epic" });
}
function showSpellbook() {
  if (busy || !s) return;
  modal(
    "SPELLBOOK",
    "Equip two active spells",
    "Match bubbles to charge spells. Casting doesn't use ammo."
  );
  if (s.spellwright === "charged")
    $("choices").append(
      element(
        "p",
        "Spellwright charged " +
          E.activePowers.find((a) => a.id === s.spellwrightPower)?.name +
          " at unlock.",
        "note"
      )
    );
  for (const a of E.availablePowers(s)) {
    const box = element("div", undefined, "entry spell-card");
    box.append(
      element("b", a.name),
      element("small", a.desc),
      element("small", "Charge " + (s.powerCharge?.[a.id] || 0) + "/" + a.charge)
    );
    const controls = element("div", undefined, "spell-equip");
    for (let i = 0; i < 2; i++)
      controls.append(
        button(
          "Slot " + (i + 1) + (s.powerSlots?.[i] === a.id ? " · Equipped" : ""),
          null,
          () => {
            if (E.equipPower(s, i, a.id)) {
              save();
              sync();
              showSpellbook();
            }
          },
          "compact",
          s.powerSlots?.[i] === a.id || i >= E.availablePowers(s).length
        )
      );
    box.append(controls);
    $("choices").append(box);
  }
  action("Return to board", () => {
    close();
    showPhase();
  });
}
function showHistory(index) {
  const r = profile.history[index];
  if (!r) return;
  const h = E.heroes.find((a) => a.id === r.hero);
  modal(
    "ADVENTURE JOURNAL",
    (r.won ? "Victory" : "Run ended") + " · " + (h?.name || r.hero),
    r.score.toLocaleString() +
      " points · " +
      r.clears +
      " cleared · " +
      plural(r.bosses, "Guardian")
  );
  if (h) {
    const pic = element("img", undefined, "chapter-actor");
    setHeroScene(pic, h.id);
    pic.alt = h.name;
    $("choices").append(pic);
  }
  if (r.ascension !== undefined) {
    if (r.masteryReport) {
      strategyCard("Path progress", r.masteryReport.text);
      highlights(r.masteryReport);
    }
    const log = (r.ledger || [])
      .filter((x) => x && x.id)
      .map((x) =>
        x.kind === "trade"
          ? x.id === "evolve"
            ? World.evolutions[r.hero]?.[0]
            : World.curses[x.id]?.[0]
          : [E.abilities, E.relics, E.ammoTypes].flat().find((a) => a.id === x.id)?.name || x.id
      );
    strategyCard(
      [G.paths[r.hero]?.[r.heroPath]?.[0], r.ascension ? "Ascension " + r.ascension : "Standard"]
        .filter(Boolean)
        .join(" · "),
      log.join(", ") || "No upgrades logged"
    );
  }
  if (r.personal?.score || r.personal?.drop)
    $("choices").append(
      element(
        "strong",
        [
          r.personal.score ? "Hero score record" : "",
          r.personal.drop ? "Record drop · " + r.drop : "",
        ]
          .filter(Boolean)
          .join(" / "),
        "atlas-score"
      )
    );
  $("choices").append(
    element(
      "p",
      plural(r.heroFeats || 0, "feat") + " · " + plural(r.duelCounters || 0, "Guardian counter"),
      "note"
    )
  );
  if (r.companion) {
    const pet = E.companions.find((a) => a.id === r.companion);
    if (pet) $("choices").append(element("p", "Companion: " + pet.name));
  }
  if (r.cataclysm)
    $("choices").append(
      element(
        "p",
        r.cataclysm.eruptions +
          " eruptions · " +
          r.cataclysm.chainRecord +
          " largest cascade · " +
          r.cataclysm.mutations.map((id) => E.mutations.find((m) => m.id === id)?.name).join(", ")
      )
    );
  if (r.contract)
    $("choices").append(
      element(
        "p",
        r.contract.name +
          " · " +
          r.contract.value +
          "/" +
          r.contract.goal +
          " · " +
          (r.contract.earned ? "+" + r.contract.reward + " Moonstones" : "Not fulfilled"),
        "note"
      )
    );
  if (r.expedition) {
    if (E.worlds[r.world])
      $("choices").append(
        campProgress({
          mode: "expedition",
          wave: r.wave,
          stages: r.expedition.stages,
          stageResults: r.expedition.completed,
          world: r.world,
          phase: r.won ? "won" : "lost",
          historyView: true,
        })
      );
    $("choices").append(stageRecap(r.expedition));
    if (r.expedition.upgrades?.length) {
      $("choices").append(element("h3", "Upgrade order"));
      for (const step of r.expedition.upgrades) {
        $("choices").append(element("p", describeUpgrade(step), "note"));
      }
    }
  } else if (r.mode === "expedition")
    $("choices").append(makeJourneyMap(r.routeHistory, r.wave, 5));
  $("choices").append(
    element("p", r.powerCasts + " spells cast · " + r.rescued + " sprites rescued", "note")
  );
  for (const [id, n] of Object.entries(r.build || {})) {
    const a = E.abilities.find((v) => v.id === id);
    if (a && n) {
      const entry = element("div", undefined, "entry");
      entry.append(
        icon(V.iconFor(a)),
        element("b", a.name + " " + n),
        element(
          "small",
          effectText(a, r.mode === "expedition" ? { ...adventure, build: r.build } : r, n)
        )
      );
      $("choices").append(entry);
    }
  }
  for (const id of r.relics || []) {
    const a = E.relics.find((v) => v.id === id);
    if (a) {
      const entry = element("div", undefined, "entry");
      entry.append(
        icon(V.iconFor(a)),
        element("b", a.name),
        element("small", effectText(a, r.mode === "expedition" ? adventure : r))
      );
      $("choices").append(entry);
    }
  }
  if (availableSetup(profile, r, P.companionUnlocked)) {
    const e = r.setup;
    const names = [
      E.worlds[e.world].name,
      h.name,
      E.launchers.find((l) => l.id === e.launcher).name,
      E.companions.find((c) => c.id === e.companion)?.name,
      P.costumeCatalog.find((c) => c.id === e.costume)?.name,
      E.contractChoices.find((c) => c.id === e.contractId)?.name,
    ];
    $("choices").append(
      element(
        "p",
        names.filter(Boolean).join(" · ") + " · New boards with current talents and perks.",
        "note"
      )
    );
    action("Start with this equipment", () => begin("expedition", false, e), "primary");
  }
  action("Close journal", close);
}
function pos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: ((e.clientX - r.left) * E.W) / r.width, y: ((e.clientY - r.top) * E.H) / r.height };
}
function animateRemoval(result, impact, now) {
  const max = Studio.renderBudget(profile.quality, true).particles,
    previous = particles.filter((p) => now - p.t < p.duration),
    fresh = reduced()
      ? []
      : T.popPlan(result?.removed, impact, E.center, now, max, profile.animationSpeed);
  particles = fresh;
  if (!fresh.length) {
    particles = reduced() ? [] : previous.slice(-max);
    return;
  }
  const groups = FX.fallGroups(result.removed, E.neighbors, E.key),
    pivots = new Map();
  if (E.arcadeExpedition(s) || [2, 3].includes(s.introRules))
    for (const b of result.removed) {
      if (!b.fall) continue;
      const g = groups.get(E.key(b.r, b.c));
      if (!g) continue;
      const xy = E.center(b.r, b.c, b.offset),
        q = pivots.get(g.id) || { x: 0, y: 0, count: 0, depth: 0 };
      q.x += xy.x;
      q.y += xy.y;
      q.count++;
      q.depth = Math.max(q.depth, b.depth || 0);
      pivots.set(g.id, q);
    }
  for (const p of particles) {
    p.symbols = profile.colorSymbols;
    const g = groups.get(E.key(p.rCell, p.c));
    if (g) {
      p.vx = (g.pivot.c - 4) * 10;
      p.vy = 148;
      p.r = 18;
      p.t = now + (Math.min(220, p.depth * 62) + 55) * T.motionScale(profile.animationSpeed);
      p.duration = 650 * T.motionScale(profile.animationSpeed);
      const q = pivots.get(g.id);
      if (q && q.count > 1) {
        p.groupPivot = { x: q.x / q.count, y: q.y / q.count };
        p.groupSpin = Math.max(-0.32, Math.min(0.32, (p.groupPivot.x - E.OX) / 450));
        p.vx = (p.groupPivot.x - E.OX) * 0.12;
        p.vy = 118;
        p.t = now + (Math.min(145, q.depth * 42) + 45) * T.motionScale(profile.animationSpeed);
        p.duration =
          (result.cascade?.tier === 4 ? 1250 : result.cascade?.tier === 3 ? 1010 : 680) *
          T.motionScale(profile.animationSpeed);
        p.fracture = !!result.cascade;
        p.cascadeTier = result.cascade?.tier || 0;
      }
    }
  }
  for (const p of fresh) {
    p.massive = result.removed.length >= 25;
    if (!p.fall) {
      const tier = magnitude(result.removed.length),
        scale = T.motionScale(profile.animationSpeed);
      p.t = now + Math.min((40 + tier * 24 + T.chainBeat(p.depth)) * scale, Math.max(0, p.t - now));
      p.duration = (205 + tier * 28 + (p.massive ? 130 : 0)) * scale;
    } else {
      p.t =
        now +
        Math.min(
          (80 + T.chainBeat(p.depth)) * T.motionScale(profile.animationSpeed),
          Math.max(0, p.t - now) +
            (p.groupPivot ? Math.round(Math.abs(p.groupPivot.x - E.OX) / 12) : 0)
        );
      p.duration = Math.min(
        p.duration,
        (620 + 45 * magnitude(result.removed.length) + (p.massive ? 260 : 0)) *
          T.motionScale(profile.animationSpeed)
      );
    }
  }
  particles = [...previous, ...fresh].slice(-max);
}
function afterShot(result, previous, shot) {
  if (s.heroShot === s.totalShots) profile.hero = s.hero;
  const now = performance.now(),
    motionOff = reduced();
  canvas.dataset.impactAt = String(now);
  gateFX = (result?.mechanismHits || []).map((h) => ({ ...h, at: now, offset: previous.offset }));
  rowFX = result?.rowArrival
    ? {
        at: now,
        rows: result.rowArrival.rows,
        duration: 260 * T.motionScale(profile.animationSpeed),
      }
    : null;
  counterFX = result?.counter ? { at: now, id: previous.boss?.id } : null;
  collapse =
    result?.dropped >= 8
      ? {
          at: now,
          points: result.removed
            .filter((b) => b.fall)
            .slice(0, 20)
            .map((b) => E.center(b.r, b.c, previous.offset)),
        }
      : null;
  bossAttackFX = result?.attack
    ? { at: now, id: previous.boss?.id, cells: result.attackCells || [] }
    : null;
  settling = true;
  const overdrive = s.mode === "popocalypse" && previous.overdrive >= 8 && s.overdrive === 3;
  const schedule = T.resultTiming(result, {
    phase: s.phase,
    offsetChanged: previous.wave === s.wave && previous.offset !== s.offset,
    overdrive,
    reduced: motionOff,
    speed: profile.animationSpeed,
    shooterFirst: E.coreExpedition(s),
    arcade: E.arcadeExpedition(s),
    responsive: true,
  });
  const impact = shot.landing || shot.points.at(-1);
  animateRemoval(result, impact, now);
  impactEvent = impact
    ? {
        ...impact,
        tier: magnitude(result?.removed?.length || 0),
        near: result?.nearMiss,
        stage: result?.stageCleared,
        hits: result?.bonusHits?.map((b) => E.center(b.r, b.c, previous.offset)),
        hero: previous.boss ? s.hero : null,
        signature: !!result?.signature,
        color: shot.color,
        at: now,
      }
    : null;
  reactionFX = (result?.reactions || []).slice(0, 40).map((e) => ({
    ...e,
    ...E.center(e.r, e.c, previous.offset),
    at: now + T.chainBeat(e.depth) * T.motionScale(profile.animationSpeed),
  }));
  companionFX = (result?.companionFx || []).slice(0, 8).map((e, i) => ({
    ...e,
    origin: { x: 46, y: 535 },
    targets: (e.targets || []).map((t) => E.center(t.r, t.c, previous.offset)),
    at: now + i * 70 * T.motionScale(profile.animationSpeed),
  }));
  launcherFX = (result?.launcherFx || []).slice(0, 6).map((e, i) => ({
    ...e,
    origin: { x: E.OX, y: E.OY },
    targets: (e.targets || []).map((t) => E.center(t.r, t.c, previous.offset)),
    at: now + i * 60 * T.motionScale(profile.animationSpeed),
  }));
  formationFX = s.motionChanges?.length
    ? { at: now, map: new Map(s.motionChanges.map((m) => [E.key(...m.to), m.from])) }
    : null;
  landing = null;
  director.result(now, result, {
    hero: s.hero,
    bossId: previous.boss?.id,
    won: s.phase === "won",
    stageWon: E.arcadeExpedition(s) && s.phase === "draft",
    lost: s.phase === "lost",
    overdrive,
  });
  if (previous.boss) lastBossVisual = previous.boss;
  if (schedule.descent)
    offsetMotion = { from: previous.offset, at: now, duration: schedule.descent };
  else offsetMotion = null;
  const delta = Math.max(0, s.score - previous.score);
  const feedback = result?.finish
    ? {
        title: result.finish.perfect ? "PERFECT FINISH" : "STAGE CLEARED",
        subtitle: result.finish.gold ? "+" + result.finish.gold + " Adventure gold" : "Full clear",
        kind: "gold",
      }
    : result?.move?.hit && !result.stageCleared && !result.bossDefeated
      ? {
          title: result.move.note.toUpperCase(),
          subtitle: result.move.damage + " damage · Next hit doubled",
          kind: "epic",
        }
      : result?.move?.note && !result.attack && !result.secondWind && !result.stageCleared
        ? { title: result.move.note, subtitle: "", kind: "gold" }
        : result?.counter
          ? {
              title: "ATTACK INTERRUPTED",
              subtitle: result.counter.name + " countered",
              kind: "epic",
            }
          : result?.cascade
            ? {
                title: result.cascade.title,
                subtitle:
                  result.cascade.dropped +
                  " bubbles dropped" +
                  (result.cascade.ceilingLift || result.cascade.missesRecovered
                    ? " · pressure relieved"
                    : ""),
                kind: result.cascade.tier >= 3 ? "epic" : "gold",
              }
            : E.arcadeExpedition(s) && s.phase === "draft"
              ? {
                  title: "STAGE CLEARED",
                  subtitle: "+" + delta.toLocaleString() + " points",
                  kind: "epic",
                }
              : result?.secondWind
                ? {
                    title: "SECOND WIND",
                    subtitle: "Ceiling lifted · Used this Adventure",
                    kind: "gold",
                  }
                : result?.ceilingDrop
                  ? {
                      title: "Ceiling drops",
                      subtitle: "Make a match to recover",
                      kind: "danger",
                    }
                  : result?.rowArrival
                    ? {
                        title: "New rows",
                        subtitle:
                          result.rowArrival.count +
                          " bubbles added" +
                          (result.rowArrival.ceilingAdvance ? " · ceiling advances" : ""),
                        kind: "danger",
                      }
                    : result?.sectionCleared
                      ? { title: "SECTION CLEARED", subtitle: "Next board", kind: "gold" }
                      : result?.eruption
                        ? {
                            title: "CATACLYSM!!!",
                            subtitle: "+" + delta.toLocaleString() + " · REALITY SHATTERED",
                            kind: "epic",
                          }
                        : result?.projectiles?.length > 1 &&
                            !result?.stageCleared &&
                            !result?.bossDefeated
                          ? {
                              title: result.projectiles.length + "-BUBBLE VOLLEY",
                              subtitle: "+" + delta + " points",
                              kind: "epic",
                            }
                          : result?.stageCleared
                            ? {
                                title: "STAGE " + result.stageCleared + " BROKEN",
                                subtitle: "Next phase",
                                kind: "epic",
                              }
                            : result?.chainDepth >= 3
                              ? {
                                  title: "CHAIN REACTION ×" + result.chainDepth,
                                  subtitle: "+" + delta + " points",
                                  kind: "epic",
                                }
                              : result?.signature
                                ? {
                                    title: "SPECIAL POWER",
                                    subtitle: "+" + delta + " points",
                                    kind: "epic",
                                  }
                                : result?.special
                                  ? {
                                      title:
                                        E.ammoTypes
                                          .find((v) => v.id === result.special)
                                          ?.name.toUpperCase() + " SHOT",
                                      subtitle: "+" + delta + " points",
                                      kind: "gold",
                                    }
                                  : V.feedback({ ...result, points: delta }, s.streak);
  if (
    result.momentum?.level === 10 &&
    result.momentum.before < 10 &&
    !result.finish &&
    !result.counter &&
    !result.bossDefeated &&
    !result.stageCleared &&
    !result.attack
  ) {
    visualEvent({ title: "FRENZY", subtitle: "+30 per match", kind: "epic" }, now, 680);
  } else
    visualEvent(
      feedback,
      now,
      result?.cascade?.tier >= 3
        ? Math.max(1100, schedule.lock)
        : Math.min(820, Math.max(420, schedule.visual + 100))
    );
  promptText =
    result?.matched || result?.cracked
      ? "+" +
        delta +
        " · " +
        (result.matchSize ?? result.matched) +
        " matched" +
        (result.dropped ? " · " + result.dropped + " dropped" : "") +
        (result.cracked ? " · " + result.cracked + " cracked" : "")
      : "No match";
  if (result?.matched || result?.extra)
    A.cue("pop", result.matched + result.extra + (E.arcadeExpedition(s) ? 0 : result.dropped), {
      depth: result.chainDepth || 0,
      streak: s.momentum ?? s.streak,
    });
  else if (result?.cracked) A.cue("crack");
  else A.cue("land");
  if (result?.dropped)
    A.cue("drop", result.dropped, { world: E.worldOf(s).id, guardian: previous.boss?.id });
  A.chain(result?.reactions);
  if (result?.stageCleared || (E.arcadeExpedition(s) && s.phase === "draft")) A.cue("stage");
  else if (s.goal?.kind !== "clear" && s.goal?.done === s.goal?.target) A.cue("goal");
  if (result?.special) A.cue("special", result.matched || 1);
  if (result?.eruption) {
    A.cue("legend");
    A.cue("bomb");
    bossPulse = now;
    promptText = "CATACLYSM ERUPTION · " + promptText;
  }
  if (result?.mechanismHits?.length) {
    const h = result.mechanismHits[0];
    promptText =
      {
        lantern: "Fire orb · " + h.targets.length + " ignited",
        thaw: "Frost orb · " + h.targets.length + " shells melted",
        forge: "Bomb shot",
        wind: "Wind deflected the shot",
        mirror: "Color matched",
      }[h.id] || promptText;
  }
  if (result?.wardDamage) {
    A.cue("ward", result.wardDamage, { guardian: previous.boss?.id });
    const hud = $("boss");
    hud.classList.remove("ward-hit");
    void hud.offsetWidth;
    hud.classList.add("ward-hit");
    setTimeout(() => hud.classList.remove("ward-hit"), 500);
  }
  if (result?.rowArrival) {
    A.cue("row");
    promptText = E.flowExpedition(s)
      ? (result.rowArrival.reason === "low-water" ? "Next rows arrive early" : "New rows") +
        " · " +
        s.feedRemaining * 2 +
        " rows left"
      : result.rowArrival.count +
        " new bubbles" +
        (result.rowArrival.ceilingAdvance ? " · ceiling advances" : "");
  }
  if (result?.ceilingDrop) {
    A.cue("row");
    promptText = "Ceiling dropped · Aim for a cascade";
  }
  if (result?.companionAction) {
    promptText = result.companionAction + " · " + promptText;
    A.cue("goal");
  }
  if (!s.adventureRules && result?.formationShift && !result?.attack && !result?.stageCleared)
    promptText = "Formation shifted · " + promptText;
  if (result?.attack) {
    promptText = result.attack + "!";
    bossPulse = now;
    A.cue("boss", 1, {
      guardian: previous.boss?.id,
      world: E.worldOf(s).id,
      stage: previous.boss?.stage,
    });
    const boss = $("boss");
    boss.classList.remove("attack");
    void boss.offsetWidth;
    boss.classList.add("attack");
    setTimeout(() => boss.classList.remove("attack"), 500);
  }
  if (result?.cascade)
    promptText =
      result.cascade.title +
      " · " +
      result.cascade.dropped +
      " dropped" +
      (result.cascade.missesRecovered
        ? " · " + result.cascade.missesRecovered + " misses recovered"
        : "") +
      (result.cascade.ceilingLift ? " · ceiling lifted" : "");
  if (result?.ammoRefresh) promptText += " · Next color refreshed";
  if (result?.pressureLoss) promptText = "Out of misses in the final clear";
  if (result?.nearMiss && !result.attack && !result.rowArrival)
    promptText = "One more makes a match.";
  if (result?.rowsHeld && !result.nearMiss) promptText = "Rows are waiting. Make some room.";
  if (result?.ringGold || result?.earnedDelay || result?.vaultPaid) A.cue("reward");
  if (result?.heroFeat) promptText = heroFeats[result.heroFeat].name + " · " + promptText;
  if (result?.move?.note) promptText = result.move.note + " · " + promptText;
  if (result?.counter) A.cue("counter", 1, { guardian: previous.boss?.id });
  if (result?.technique) promptText = result.technique + " · " + promptText;
  if (result?.secondWind) {
    promptText = "Second Wind! Ceiling lifted · Used this Adventure";
    A.cue("goal");
  }
  settle();
  save();
  sync();
  if (
    !reduced() &&
    (result?.extra ||
      result?.technique ||
      result?.companionAction ||
      result?.heroFeat ||
      result?.counter ||
      result?.reactions?.length)
  ) {
    const activeFamilies = new Set();
    if (result.banks && result.matched) activeFamilies.add("ricochet");
    if (result.dropped >= 4) activeFamilies.add("gravity");
    if (result.reactions?.some((r) => r.kind === "bomb")) activeFamilies.add("pyro");
    if (result.reactions?.some((r) => r.kind === "charge")) activeFamilies.add("volt");
    if (result.special === "rainbow" || result.reactions?.some((r) => r.kind === "prism"))
      activeFamilies.add("prism");
    if (result.finish?.gold || result.vaultGold) activeFamilies.add("fortune");
    const heroFam = G.familyOf(E.heroes.find((h) => h.id === s.hero)?.ability);
    if (heroFam && (result.technique || result.heroFeat || result.extra))
      activeFamilies.add(heroFam.id);
    const chips = [
      ...$("archetypeList").querySelectorAll("span"),
      ...$("build").querySelectorAll("span"),
    ].filter((el) => !activeFamilies.size || activeFamilies.has(el.dataset.family));
    chips.slice(0, 6).forEach((el, idx) => {
      el.classList.remove("hud-ping");
      void el.offsetWidth;
      el.style.setProperty("--ping-delay", idx * 55 + "ms");
      el.classList.add("hud-ping");
    });
  }
  if (isIntroV3() && result.introPower) {
    const spec = introPowerCopy[result.introPower.id];
    A.cue(
      { fire: "bomb", bank: "bank", wild: "prism" }[result.introPower.id],
      result.introPower.hits
    );
    if (
      !result.cascade &&
      !result.counter &&
      !result.finish &&
      !result.bossDefeated &&
      s.phase === "play"
    ) {
      visualEvent(
        {
          title: spec.name.toUpperCase(),
          subtitle:
            result.introPower.id === "wild"
              ? "Contact color adapted"
              : result.introPower.hits + " extra hits",
          kind: "gold",
        },
        now,
        700
      );
    }
  }
  A.flourish(result);
  if (result.finish?.gold && !motionOff) {
    const scale = T.motionScale(profile.animationSpeed);
    collectGold(
      canvas,
      $("gold"),
      result.finish.coins.map((b) => E.center(b.r, b.c, previous.offset)),
      scale
    );
    schedule.lock = Math.max(schedule.lock, 920 * scale);
  }
  if (result?.stageCleared && !motionOff)
    entryAt = now + 600 * T.motionScale(profile.animationSpeed);
  if (!motionOff) {
    const removalEnd = Math.max(0, ...particles.map((p) => p.t + p.duration - now));
    if (s.phase !== "play" || result?.stageCleared)
      schedule.lock = Math.max(
        schedule.lock,
        Math.min(removalEnd, 900 * T.motionScale(profile.animationSpeed))
      );
  }
  const id = ++animation;
  $("game").dataset.shotState = "settling";
  function finish() {
    if (!playing || id !== animation) return;
    offsetMotion = null;
    rowFX = null;
    formationFX = null;
    busy = false;
    settling = false;
    $("game").dataset.shotState = "ready";
    canvas.dataset.readyAt = String(performance.now());
    const next = queuedAim;
    queuedAim = null;
    sync();
    if (s.phase !== "play") {
      particles = [];
      landing = null;
      aim = null;
      pointer = null;
      launcherHeld = false;
      pointerOrigin = null;
      render();
      if ((E.coreExpedition(s) || [2, 3].includes(s.introRules)) && motionOff) {
        requestAnimationFrame(() => {
          if (playing && id === animation && s.phase !== "play") showPhase();
        });
      } else showPhase();
      return;
    }
    render();
    if (next && $("overlay").hidden) fire(next);
  }
  function tick(t) {
    if (!playing || id !== animation) return;
    render(t);
    if (t - now < schedule.lock && !reduced()) {
      requestAnimationFrame(tick);
      return;
    }
    finish();
  }
  if (!schedule.lock) finish();
  else requestAnimationFrame(tick);
}
function fire(target) {
  if (
    flight ||
    busy ||
    s.phase !== "play" ||
    !$("overlay").hidden ||
    (bossIntro && !reduced() && performance.now() < bossIntro.at + bossIntro.duration)
  )
    return;
  restingAim = target;
  const volley = preview(target).volley,
    t = volley[0];
  canvas.dataset.shotCell = t.slot ? t.slot.join(":") : "blocked";
  if (!t.slot && E.shotSurface(s).slots) {
    aim = null;
    pendingTarget = null;
    launcherHeld = false;
    $("cancelAim").hidden = true;
    promptText = "No room. Try another angle.";
    $("hint").textContent = promptText;
    A.cue("click");
    render();
    return;
  }
  const previous = {
      score: s.score,
      offset: s.offset,
      wave: s.wave,
      overdrive: s.overdrive,
      boss: s.boss
        ? { ...s.boss, id: s.boss.id || E.guardians[E.worlds.indexOf(E.worldOf(s))][1].id }
        : null,
    },
    plan = T.makeFlight(
      t,
      t.slot ? E.center(...t.slot, s.offset) : null,
      reduced(),
      profile.animationSpeed * (E.coreExpedition(s) && !E.arcadeExpedition(s) ? 1.1 : 1),
      { arcade: E.arcadeExpedition(s), responsive: true }
    );
  const echoPlans = volley.slice(1).map((v) => ({
    ...T.makeFlight(
      v,
      E.center(...v.slot, s.offset),
      reduced(),
      profile.animationSpeed * (E.coreExpedition(s) && !E.arcadeExpedition(s) ? 1.1 : 1),
      { arcade: E.arcadeExpedition(s), responsive: true }
    ),
    delay: v.delay || 0,
  }));
  flight = {
    legend: !s.puzzle && Object.keys(s.build).find((id) => id.startsWith("legend_") && s.build[id]),
    x: E.OX,
    y: E.OY,
    color: t.mechanismHits?.some((h) => h.id === "mirror") ? s.current : t.color,
    target: launchDirection(t, target),
    trail: [],
    echoes: [],
    gates: new Set(),
  };
  pendingTarget = null;
  launcherHeld = false;
  $("cancelAim").hidden = true;
  busy = true;
  settling = false;
  queuedAim = null;
  aim = null;
  guide = null;
  callout = null;
  reactionFX = [];
  companionFX = [];
  launcherFX = [];
  impactEvent = null;
  formationFX = null;
  entryAt = -Infinity;
  landing = null;
  shotFlash = performance.now();
  director.shoot(shotFlash, { hero: s.hero, aimX: target.x });
  A.cue("launch");
  if (flight.legend || s.ascended) A.cue("prism", 1);
  $("game").dataset.shotState = "flight";
  canvas.dataset.releaseAt = String(shotFlash);
  $("fireAim").disabled = true;
  $("ammo").disabled = true;
  $("signature").disabled = true;
  $("inspect").disabled = true;
  $("gameSettings").disabled = true;
  for (const b of $("spellSlots").querySelectorAll("button")) b.disabled = true;
  for (const b of $("journeyStrip").querySelectorAll("button")) b.disabled = true;
  const id = ++animation,
    t0 = shotFlash;
  let banksPlayed = 0;
  const bankPoints = t.bankPoints || [];
  function tick(now) {
    if (!flight || !playing || id !== animation) return;
    const sample = T.sampleFlight(plan, reduced() ? Infinity : now - t0);
    Object.assign(flight, sample);
    for (const hit of t.mechanismHits || []) {
      if (sample.index >= hit.index && !flight.gates.has(hit.id)) {
        flight.gates.add(hit.id);
        const m = s.mechanisms.find((v) => v.id === hit.id);
        gateFX.push({ ...hit, x: m?.x ?? hit.x, y: m?.y ?? hit.y, at: now });
        if (hit.id === "mirror") flight.color = t.color;
        A.cue(
          hit.id === "forge"
            ? "bomb"
            : hit.id === "wind"
              ? "bank"
              : hit.id === "thaw"
                ? "crack"
                : "gate"
        );
      }
    }
    flight.echoes = echoPlans.map((ep) => ({
      ...T.sampleFlight(ep, reduced() ? Infinity : Math.max(0, now - t0 - ep.delay)),
      color: ep.color,
      waiting: !reduced() && now - t0 < ep.delay,
    }));
    if (!reduced())
      while (banksPlayed < bankPoints.length && sample.index >= bankPoints[banksPlayed].index) {
        A.cue("bank");
        banksPlayed++;
      }
    render(now);
    if (!sample.done || flight.echoes.some((v) => !v.done)) {
      requestAnimationFrame(tick);
      return;
    }
    flight = null;
    afterShot(E.shoot(s, target.x, target.y), previous, { ...plan, slot: t.slot });
  }
  tick(t0);
}
function swapAmmo() {
  if (!busy && playing && s.phase === "play" && $("overlay").hidden && E.swap(s)) {
    pendingTarget = null;
    aim = null;
    A.cue("swap");
    save();
    sync();
    render();
  }
}
function requestAimRender() {
  if (aimFrame) return;
  aimFrame = requestAnimationFrame((now) => {
    aimFrame = 0;
    if (playing) render(now);
  });
}
function allowAim() {
  return (
    playing &&
    s?.phase === "play" &&
    (!bossIntro || reduced() || performance.now() >= bossIntro.at + bossIntro.duration) &&
    $("overlay").hidden &&
    (!busy ||
      (!rowFX &&
        !offsetMotion &&
        !formationFX &&
        !s.last?.stageCleared &&
        T.canBuffer({
          playing,
          phase: s.phase,
          settling,
          busy,
          overlayOpen: !$("overlay").hidden,
        })))
  );
}
const origin = { x: E.OX, y: E.OY };
let pointerStartCssX = 0;
function gesture(end, clientX) {
  return aimGesture(pointerStart, end, {
    origin,
    offset: profile.aimOffset,
    confirm: profile.tapAim,
    sensitivity: profile.aimSensitivity,
    baseAngle: aimBaseAngle,
    precision: true,
    launcherCssDx: clientX - pointerStartCssX,
  });
}
canvas.addEventListener("pointerdown", (e) => {
  if (e.isPrimary && playing && $("overlay").hidden) {
    arrivalAt = -Infinity;
    if (bossIntro && !busy && !reduced() && performance.now() < bossIntro.at + bossIntro.duration) {
      e.preventDefault();
      bossIntro = null;
      render();
      return;
    }
  }
  if (!allowAim() || pointer !== null || queuedAim || !e.isPrimary) return;
  const p = pos(e),
    zone = inputZone(p, origin);
  if (zone === "swap") {
    e.preventDefault();
    swapAmmo();
    return;
  }
  if (zone === "outside") return;
  e.preventDefault();
  pointer = e.pointerId;
  pointerStart = p;
  pointerStartCssX = e.clientX;
  pointerOrigin = zone;
  launcherHeld = zone === "launcher";
  canvas.setPointerCapture(e.pointerId);
  A.unlock();
  const initial = pendingTarget || restingAim;
  aimBaseAngle = Math.atan2(initial.x - E.OX, Math.max(70, E.OY - initial.y));
  aim = gesture(p, e.clientX);
  entryAt = -Infinity;
  $("cancelAim").hidden = false;
  requestAimRender();
});
canvas.addEventListener("pointermove", (e) => {
  if (pointer !== e.pointerId) return;
  e.preventDefault();
  aim = gesture(pos(e), e.clientX);
  requestAimRender();
});
canvas.addEventListener("pointerup", (e) => {
  if (pointer !== e.pointerId) return;
  e.preventDefault();
  const fromLauncher = pointerOrigin === "launcher",
    p = releaseAim(
      aim,
      gesture(pos(e), e.clientX),
      fromLauncher,
      (4 * 360) / canvas.getBoundingClientRect().width
    );
  pointer = null;
  pointerStart = null;
  pointerOrigin = null;
  launcherHeld = false;
  if (!p || !allowAim()) {
    aim = null;
    pendingTarget = null;
    sync();
    render();
    return;
  }
  if (profile.tapAim && !fromLauncher && !busy) {
    if (sameTarget(p, pendingTarget)) {
      fire(p);
      return;
    }
    pendingTarget = p;
    aim = null;
    sync();
    render();
    return;
  }
  if (busy) {
    queuedAim = p;
    aim = null;
  } else fire(p);
});
function cancelAim() {
  pointer = null;
  pointerStart = null;
  pointerOrigin = null;
  launcherHeld = false;
  aim = null;
  pendingTarget = null;
  if (playing) {
    sync();
    render();
  }
}
canvas.addEventListener("pointercancel", cancelAim);
canvas.addEventListener("lostpointercapture", () => {
  if (pointer !== null) cancelAim();
});
$("fireAim").onclick = () => {
  if (pendingTarget && !busy) fire(pendingTarget);
};
$("cancelAim").onclick = cancelAim;
document.addEventListener("keydown", (e) => {
  if (playing && e.key === "Escape") cancelAim();
});
for (const event of ["gesturestart", "gesturechange", "gestureend"])
  document.addEventListener(
    event,
    (e) => {
      if (playing) e.preventDefault();
    },
    { passive: false }
  );
document.addEventListener(
  "touchmove",
  (e) => {
    if (playing && e.touches.length > 1) e.preventDefault();
  },
  { passive: false }
);
$("startAdventure").onclick = () => leaveOpening(true);
$("enterCamp").onclick = () => leaveOpening(false);

$("tabs").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-tab]");
  if (b) {
    A.unlock();
    chooseTab(b.dataset.tab);
  }
});
$("back").onclick = () => {
  if (!busy) home();
};
$("boss").onclick = guardianHelp;
$("boss").onkeydown = (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    guardianHelp();
  }
};
$("currencyBtn").onclick = () => chooseTab("forge");
$("settings").onclick = showSettings;
$("gameSettings").onclick = showSettings;
$("inspect").onclick = showBuild;
$("ammo").onclick = showAmmo;
$("signature").onclick = () => {
  if (!busy && E.activate(s)) {
    signatureAt = performance.now();
    director.cast(performance.now(), { hero: s.hero });
    A.cue("draft");
    save();
    sync();
    render();
    visualEvent({
      title: E.signatures.find((v) => v.id === s.hero).name.toUpperCase(),
      subtitle: "Special shot armed",
      kind: "epic",
    });
  }
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) save();
  else refreshOwnership();
  requestSync(true);
  if (!document.hidden && !playing && lastDay !== day()) {
    lastDay = day();
    home();
  }
});
A.configure(profile);
refreshMotion();
for (const b of $("tabs").querySelectorAll("button[data-tab]")) {
  const old = b.querySelector("span");
  if (old)
    old.replaceWith(
      icon(
        {
          play: "play",
          worlds: "route",
          heroes: "hero",
          guardians: "guardian",
          forge: "forge",
          journal: "book",
        }[b.dataset.tab]
      )
    );
}
window.addEventListener("resize", () => {
  if (playing) {
    if (pointer !== null) cancelAim();
    V.fitBoard(
      canvas,
      ctx,
      E.W,
      E.H,
      Math.min(window.devicePixelRatio || 1, Studio.renderBudget(profile.quality, true).dpr)
    );
    render();
  }
});
syncer?.repair();
booted = true;
home();
if (!profile.welcomeSeen && !profile.introDone && !status()) {
  if (introPreview && !s && !profile.runs) {
    // Only fresh installs use the packaged first Expedition. Explicit legacy
    // previews still run the guided version for QA and rollback.
    const requested = new URLSearchParams(location.search).get("opening");
    const packaged = document.querySelector('meta[name="pop-first-expedition"]')?.content;
    const opening = Object.hasOwn(openings, requested) ? requested : packaged;
    if (requestedIntro !== "3" && Object.hasOwn(openings, opening)) firstExpedition(opening);
    else begin("intro");
  } else showOpening();
}

cloud?.onChange((info) => {
  if (info?.reason === "quota") {
    cloudStatus = { state: "error" };
    if ($("cloudState")) $("cloudState").textContent = cloudLabel();
    return;
  }
  requestSync(true);
});
shop?.onChange(refreshOwnership);
refreshOwnership();
requestSync(true);
if (damage && saved) storageNotice(saveNotice || "Recovered an earlier save.");
