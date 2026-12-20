import { training, gifts, gifts2, gifts3, prices } from "./investments.mjs";
import {
  firstOptions,
  openings,
  pickingHero,
  heroAt,
  lastBoard,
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
import { vault, prepareSave, describeSave } from "./vault.mjs";
import { policy } from "./privacy.mjs";
import * as E from "./engine.mjs";
import * as P from "./profile.mjs";
import { guardianIntent, heroFeats, duelDefinitions } from "./duels.mjs";
import {
  continuousFight,
  guardianObjectives,
  guardianAttackDescriptions,
  objectiveView,
  objectiveMarker,
  objectiveAttack,
} from "./guardian-objectives.mjs";
import * as A from "./audio.mjs";
import * as C from "./cloud-save.mjs";
import * as Shop from "./commerce.mjs";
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
  saveNotice = "Storage unavailable. Export your progress before closing.";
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
const campOpenGroups = new Map();
let guardianIndex = 0,
  tab = "play",
  heroSubTab = "overview",
  forgeStation = "all",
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
  bossWardFX = null,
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
      path: { ...path, volley, read: { ...read, drop: E.projectedDrop(s, read, volley) } },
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
      run = s,
      gold = run?.gold,
      top = $("choices").scrollTop,
      camp = panel.scrollTop,
      phase = run?.phase;
    fn();
    if (profile.coins < coins || (run && run === s && run.gold < gold)) {
      if (profile.coins < coins) panel.scrollTop = camp;
      if (run === s && phase === s?.phase) $("choices").scrollTop = top;
      purchaseGlow(
        !$("overlay").hidden
          ? $("modalDesc").textContent
            ? $("modalDesc")
            : $("modalTitle")
          : playing
            ? $("gold")
            : $("currencyBtn")
      );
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
function card(cls = "section-card") {
  const e = element("section", undefined, cls);
  panel.append(e);
  return e;
}
function head(text, parent = panel) {
  const h = element("h2", text, "ornate-heading");
  parent.append(h);
}
function chooseTab(name) {
  tab = name;
  home();
  window.scrollTo(0, 0);
}
function campHeading(title, sub) {
  const wrap = element("div", undefined, "camp-page-heading");
  wrap.append(element("h1", title), element("p", sub, "note"));
  panel.append(wrap);
}
function campGroup(title, caption, parent = panel, open = false) {
  const d = element("details", undefined, "camp-group");
  const key = tab + ":" + title;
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
  return tab === "play" ? E.worlds[0] : E.worlds[profile.world];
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
      : profile.world >= 1
        ? 6
        : 5;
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
      : (total - 1 === 5 ? "Five" : "Four") + " bubble stages and one guardian"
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
      : h.name + " · " + (intro ? "Learn the basics" : "4 stages and a guardian"),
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
    const upcoming = E.guardians[index].find((g) => g.id === active.plannedGuardian);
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
  if (receipt && s.phase === "won" && E.coreExpedition(s)) {
    if (profile.unlockedWorld > priorWorld)
      s.awards.push(E.worlds[profile.unlockedWorld].name + " unlocked");
    const unlocked = G.rankOptions(profile, s.world).max;
    if (unlocked > priorAscension) s.awards.push("Ascension " + unlocked + " unlocked");
  }
  if (receipt?.amount) A.cue("purse", receipt.amount);
  if (receipt && s.blueprintDiscovered) A.cue("evolve");
}
function purchaseGlow(target) {
  if (!target) return;
  target.classList.add("purchase-glow");
  setTimeout(() => target.classList.remove("purchase-glow"), 460);
}
function home() {
  const spent = Number($("coins").textContent) > profile.coins;
  const scroll = $("campPanel").scrollTop;

  $("powerRibbon")?.remove();
  resetEffects();
  if (playing) tab = "play";
  rowFX = null;
  bossIntro = null;
  bossAttackFX = null;
  bossWardFX = null;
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
  A.setScene("camp-" + world.id);
  A.setIntensity(0);
  $("game").hidden = true;
  $("overlay").hidden = true;
  $("home").inert = false;
  $("home").hidden = false;
  $("coins").textContent = profile.coins;
  const hero = E.heroes.find((h) => h.id === profile.hero);
  setHeroPortrait($("playerArt"), hero.id);
  $("playerName").textContent = hero.name;
  $("playerMastery").textContent =
    "Mastery " + (1 + Math.floor((profile.heroXP[hero.id] || 0) / 100));
  $("campBanner").hidden = tab !== "play";
  const banner = $("campBanner");
  banner.querySelector(".banner-art").src = campVista(world.id);
  setHeroScene(banner.querySelector(".camp-world-painting"), profile.hero);
  $("featuredWorld").textContent = "Pop Camp";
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
  $("featuredWorld").textContent = "Pop Camp";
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
  play.append(icon("play"));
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
        profile.introDone ? w.name + " · 4 stages + Guardian" : "Start your first run",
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
  const popBtn = decorated(
    button("Popocalypse", "Endless waves", () => begin("popocalypse"), "camp-mode-link mode-pop"),
    "guardian"
  );
  popBtn.setAttribute("aria-label", "Popocalypse");
  const dailyBtn = decorated(
    button("Daily Challenge", "Today’s board", () => begin("daily"), "camp-mode-link mode-daily"),
    "daily"
  );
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
  campHeading("Worlds", "Choose a world.");
  const w = E.worlds[profile.world],
    detail = card("section-card world-detail camp-world-feature"),
    hero = element("div", undefined, "world-feature-vista");
  hero.style.backgroundImage = 'url("' + campVista(w.id) + '")';
  hero.append(img("world-" + w.id));
  const title = element("div", undefined, "world-feature-title");
  title.append(element("span", "SELECTED WORLD", "camp-eyebrow"), element("h2", w.name));
  hero.append(title);
  detail.append(hero);
  const ws = element("div", undefined, "worlds world-gallery");
  E.worlds.forEach((v, i) => {
    const b = element("button", undefined, "world" + (i === profile.world ? " selected" : ""));
    b.disabled = i > profile.unlockedWorld;
    b.setAttribute("aria-pressed", String(i === profile.world));
    b.append(img("world-" + v.id));
    const crest = icon(V.themes[v.id].glyph);
    crest.classList.add("world-crest");
    b.append(crest);
    const label = element("span", v.name);
    label.append(
      element("small", b.disabled ? "Locked" : i === profile.world ? "Selected" : "Select")
    );
    b.append(label);
    b.onclick = () => {
      profile.world = i;
      home();
    };
    ws.append(b);
  });
  panel.append(ws);
  const record = profile.records.worlds[profile.world];
  detail.append(
    element(
      "p",
      record.wins +
        " Adventure wins · Best " +
        record.score.toLocaleString() +
        " · Largest drop " +
        record.drop,
      "atlas-score"
    )
  );
  const progress = profile.progress;
  const honor = G.honor(progress.best[profile.world]);
  if (honor)
    title.append(
      element(
        "span",
        "✦ " + honor + " · " + progress.best[profile.world],
        "rank-seal " + honor.toLowerCase()
      )
    );
  if (record.wins)
    detail.append(
      button(
        "Ascension · " + progress.selected[profile.world],
        "Highest clear " + progress.best[profile.world] + " / 10 · Change level",
        () => ascensionPanel(profile.world)
      )
    );
  const activeMods = progress.modifiers || [];
  const modMult = Math.round(G.modifierMultiplier(activeMods) * 100);
  detail.append(
    button(
      "Challenge Modifiers" + (activeMods.length ? " · " + activeMods.length + " on" : ""),
      activeMods.length
        ? "+" + modMult + "% moonstones on victory"
        : "Add board twists for bonus moonstones",
      modifiersModal
    )
  );
  head("Guardians");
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
      medal.setAttribute("aria-label", wins ? wins + " victories" : "Defeated");
      sub.append(medal);
    }
    meta.append(sub);
    if (progress.marks[g.id]?.crest) meta.append(element("span", "✦ Ascendant", "ascension-crest"));
    b.append(meta);
    grid.append(b);
  });
  panel.append(grid);
}
function guardianPreview(i) {
  const g = E.guardians.flat()[i],
    w = E.worlds[Math.floor(i / 2)],
    o = guardianObjectives[g.id];
  modal("GUARDIAN", g.name, w.name, "boss-" + g.id);
  $("choices").append(
    element("h3", "Attack"),
    element("p", guardianAttackDescriptions[g.id], "note"),
    element("h3", "How to win"),
    element("p", o.title + " · " + o.phases[g.id === "manta" ? 1 : 0], "note"),
    ...(continuousFight(g.id)
      ? []
      : [element("h3", "Exposed core"), element("p", o.phases[1], "note")])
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
          r.desc,
        "note"
      )
    );
  action("Close", close, "primary");
}
function modifiersModal() {
  const activeMods = profile.progress.modifiers || [];
  const modMult = Math.round(G.modifierMultiplier(activeMods) * 100);
  modal(
    "CHALLENGE",
    "Modifiers",
    activeMods.length
      ? "+" + modMult + "% bonus moonstones on victory"
      : "Turn on optional twists for bonus moonstones."
  );
  setTopClose("Done", close);
  for (const m of G.modifiers) {
    const on = activeMods.includes(m.id);
    const b = element(
      "button",
      undefined,
      "choice choice-rich modifier-card" + (on ? " selected" : "")
    );
    b.type = "button";
    b.setAttribute("aria-pressed", String(on));
    const headRow = element("div", undefined, "choice-head");
    headRow.append(
      element("strong", m.name),
      element(
        "span",
        (on ? "ON · " : "") + "+" + Math.round(m.mult * 100) + "% ◈",
        "choice-pill" + (on ? " active" : "")
      )
    );
    b.append(headRow, element("small", m.desc));
    b.onclick = () => {
      A.unlock();
      if (P.toggleModifier(profile, m.id)) {
        save();
        home();
        modifiersModal();
      }
    };
    $("choices").append(b);
  }
  action("Done", close, "primary");
}
function guardianHelp() {
  const v = objectiveView(s);
  if (!playing || !v || busy || flight || !$("overlay").hidden || s.phase !== "play") return;
  const b = s.boss,
    intent = guardianIntent(s),
    attack = objectiveAttack(s);
  modal(
    "GUARDIAN",
    b.name,
    b.stages === 1 ? v.title : b.stage === 2 ? "Core exposed" : "Hanging shields"
  );
  $("overlay").classList.add("guardian-help");
  $("choices").append(
    element("h3", v.title),
    element("p", v.detail, "note"),
    element("p", v.summary, "note"),
    element("h3", "Next attack"),
    element("p", attack?.label || guardianAttackDescriptions[b.id], "note"),
    element(
      "p",
      intent?.due ? intent.counter + " to interrupt." : "Attack in " + b.countdown + " shots.",
      "note"
    ),
    element(
      "p",
      "Gold rings mark counters. Dashed rings mark attack targets. O means an exposed jewel. Cracking armor or dropping a supported group also works.",
      "note"
    )
  );
  if (s.guardianFormationRules === 1 && b.id === "golem")
    $("choices").append(
      element(
        "p",
        b.stage === 1
          ? "Split-color supports: cut each color column, or work the open gear."
          : "The staggered core has several ceiling supports. Follow the open gear as it rotates.",
        "note"
      )
    );
  if (s.guardianPressureRules === 1)
    $("choices").append(
      element(
        "p",
        "Pressure: " +
          (b.pressure || 0) +
          "/" +
          E.guardianPressureLimit(s) +
          ". Crack or break a ward or advance its objective to reset pressure. Counters stop the announced attack, but do not by themselves stop a surge.",
        "note"
      )
    );
  action("Return to game", close, "primary");
}
function guardianPanel() {
  tab = "worlds";
  worldPanel();
}
function heroPanel() {
  campHeading("Heroes", profile.unlockedHeroes.length + " / " + E.heroes.length + " unlocked");
  const h = E.heroes.find((v) => v.id === profile.hero),
    xp = profile.heroXP[h.id] || 0,
    level = P.heroLevel(profile, h.id),
    sig = E.signatures.find((v) => v.id === h.id),
    feat = heroFeats[h.id],
    hs = profile.heroStats[h.id] || { wins: 0, feats: 0, counters: 0 },
    story = E.heroCampaigns.find((v) => v.id === h.id),
    sigReady = profile.signatureHeroes.includes(h.id),
    feature = card("section-card hero-feature");
  const stage = element("div", undefined, "hero-stage"),
    sprite = element("img", undefined, "hero-stage-actor");
  setHeroPortrait(sprite, h.id);
  sprite.alt = "";
  const spark = element("span", "✦", "hero-magic-spark");
  spark.setAttribute("aria-hidden", "true");
  stage.append(sprite, spark);
  feature.append(stage);
  const info = element("div", undefined, "hero-feature-info");
  const topRow = element("div", undefined, "hero-feature-head");
  const titleWrap = element("div");
  titleWrap.append(
    element(
      "span",
      "Lv " + level + " · " + (P.heroTitle(profile, h.id) || feat.name),
      "camp-eyebrow"
    ),
    element("h2", h.name)
  );
  const lookBtn = element("button", "Costumes", "hero-look-btn");
  lookBtn.type = "button";
  lookBtn.onclick = () => {
    A.unlock();
    costumeGallery(h.id);
  };
  topRow.append(titleWrap, lookBtn);
  info.append(topRow, element("p", h.desc, "note"));
  const bar = element("div", undefined, "progress"),
    fill = element("i");
  fill.style.width = (xp % 100) + "%";
  bar.append(fill);
  const xpRow = element("div", undefined, "hero-xp-row");
  xpRow.append(
    element("small", (xp % 100) + " / 100 XP"),
    element(
      "span",
      sigReady ? "✦ Special ready" : "Special at Mastery 2",
      "hero-status-chip" + (sigReady ? " ready" : "")
    )
  );
  info.append(bar, xpRow);
  feature.append(info);

  const grid = element("div", undefined, "cards camp-hero-roster");
  for (const hero of E.heroes) {
    const owned = profile.unlockedHeroes.includes(hero.id),
      lv = P.heroLevel(profile, hero.id);
    const b = button(
      hero.name,
      owned
        ? profile.hero === hero.id
          ? "Equipped"
          : "Lv " + lv
        : P.nextRecruit(profile)?.id === hero.id
          ? "Next"
          : "Locked",
      () => heroPreview(hero.id),
      "hero" + (profile.hero === hero.id ? " selected" : "") + (!owned ? " locked" : "")
    );
    b.setAttribute("aria-pressed", String(profile.hero === hero.id));
    b.prepend(img(hero.id));
    const crest = icon(V.iconFor(E.abilities.find((a) => a.id === hero.ability)));
    crest.classList.add("hero-crest");
    b.append(crest);
    grid.append(b);
  }
  panel.append(grid);

  const activeAuras = E.heroes.filter(
    (hero) => profile.unlockedHeroes.includes(hero.id) && P.heroLevel(profile, hero.id) >= 4
  ).length;
  const subtabs = element("div", undefined, "camp-subtabs");
  subtabs.setAttribute("role", "tablist");
  for (const [id, label] of [
    ["overview", "Overview"],
    ["training", "Training"],
    ["loadout", "Loadout"],
    ["auras", "Auras" + (activeAuras ? " (" + activeAuras + ")" : "")],
  ]) {
    const b = element("button", label, "subtab" + (heroSubTab === id ? " active" : ""));
    b.type = "button";
    b.setAttribute("role", "tab");
    b.setAttribute("aria-selected", String(heroSubTab === id));
    b.onclick = () => {
      A.unlock();
      heroSubTab = id;
      home();
    };
    subtabs.append(b);
  }
  panel.append(subtabs);

  const body = element("div", undefined, "hero-inspector-body");
  panel.append(body);

  if (heroSubTab === "overview") {
    // 1. Signature Power + Mastery Feat card
    const kit = element("section", undefined, "section-card hero-kit-card");
    const sigRow = element("div", undefined, "hero-ability-row");
    sigRow.append(icon(V.iconFor(E.abilities.find((a) => a.id === h.ability))));
    const sigCopy = element("div", undefined, "hero-ability-copy");
    const sigHead = element("div", undefined, "hero-ability-head");
    sigHead.append(
      element("strong", sig.name),
      element("span", sigReady ? "Unlocked" : "Lv 2", "choice-pill" + (sigReady ? " active" : ""))
    );
    sigCopy.append(
      element("span", "SPECIAL POWER", "hero-mini-label"),
      sigHead,
      element("small", sig.desc),
      element(
        "small",
        sigReady ? "Charges from matches and hero feats." : "Unlocks at mastery level 2.",
        "hero-muted-line"
      )
    );
    sigRow.append(sigCopy);
    kit.append(sigRow);

    const featRow = element("div", undefined, "hero-ability-row feat-row");
    featRow.append(icon("star"));
    const featCopy = element("div", undefined, "hero-ability-copy");
    featCopy.append(
      element("span", "MASTERY FEAT", "hero-mini-label"),
      element("strong", feat.name),
      element("small", feat.desc)
    );
    featRow.append(featCopy);
    kit.append(featRow);

    const statsStrip = element("div", undefined, "hero-mini-stats");
    for (const [k, v] of [
      ["Wins", hs.wins || 0],
      ["Feats", hs.feats || 0],
      ["Counters", hs.counters || 0],
    ]) {
      const cell = element("div");
      cell.append(element("strong", String(v)), element("small", k));
      statsStrip.append(cell);
    }
    kit.append(statsStrip);
    body.append(kit);

    // 2. Active Loadout Quick Summary (jumps straight to Loadout tab)
    const launcher = E.launchers.find((l) => l.id === profile.launcher) || E.launchers[0];
    const comp = profile.companion ? E.companions.find((c) => c.id === profile.companion) : null;
    const loadoutStrip = element("div", undefined, "hero-loadout-strip");
    const lCard = button(
      launcher.name,
      "Launcher · Level " + (profile.investments[launcher.id] || 0) + "/5",
      () => {
        heroSubTab = "loadout";
        home();
      },
      "camp-loadout-card"
    );
    lCard.prepend(icon(launcher.id === "sprig" ? "launcher" : V.iconFor(launcher)));
    const cCard = button(
      comp ? comp.name : "No companion",
      comp ? comp.title + " · Level " + (profile.investments[comp.id] || 0) + "/5" : "Tap to equip",
      () => {
        heroSubTab = "loadout";
        home();
      },
      "camp-loadout-card"
    );
    if (comp) {
      const pic = element("img");
      pic.src = Adventure.companionArt(comp.id);
      pic.alt = "";
      cCard.prepend(pic);
    } else cCard.prepend(icon("star"));
    loadoutStrip.append(lCard, cCard);
    body.append(loadoutStrip);

    // 3. Hero Story card
    const storyCard = element("section", undefined, "section-card hero-story-card");
    storyCard.append(
      element("span", "HERO STORY", "hero-mini-label"),
      element("p", story.story, "note"),
      decorated(
        button(
          story.title,
          profile.campaigns[h.id]?.completed
            ? "Completed · Replay 3 chapters"
            : "3 chapters · Exclusive costume",
          () => begin("expedition", true),
          "story-button"
        ),
        "book"
      )
    );
    body.append(storyCard);

    // 4. Hero Quests card
    const tasks = P.heroQuests(profile, h.id);
    const qCard = element("section", undefined, "section-card hero-quests-card");
    const qHead = element("div", undefined, "hero-card-header");
    qHead.append(
      element("strong", "Hero quests"),
      element("span", tasks.filter((q) => q.claimed).length + " / " + tasks.length, "choice-pill")
    );
    qCard.append(qHead);
    for (const q of tasks) {
      const row = element("div", undefined, "hero-quest-row" + (q.claimed ? " done" : ""));
      const qTop = element("div", undefined, "hero-quest-top");
      qTop.append(
        element("span", q.desc),
        element(
          "strong",
          q.claimed
            ? "✓ Earned"
            : q.reward + " ◈" + (q.costume ? " + Look" : q.title ? " + Title" : "")
        )
      );
      const barWrap = element("div", undefined, "progress");
      const qFill = element("i");
      qFill.style.width =
        Math.min(100, Math.round((Math.min(q.target, q.value) / Math.max(1, q.target)) * 100)) +
        "%";
      barWrap.append(qFill);
      row.append(qTop, barWrap, element("small", Math.min(q.target, q.value) + " / " + q.target));
      qCard.append(row);
    }
    body.append(qCard);
  } else if (heroSubTab === "training") {
    investmentPanel("hero", profile.hero, body, home);
    heroPaths(body, home);
  } else if (heroSubTab === "loadout") {
    investmentPanel("launcher", profile.launcher, body, home);
    if (profile.companion) investmentPanel("companion", profile.companion, body, home);
    const launchers = element("section", undefined, "section-card hero-sub-card");
    const lHead = element("div", undefined, "hero-card-header");
    lHead.append(
      element("strong", "Launchers"),
      element("span", "Choose your launcher.", "hero-muted-line")
    );
    launchers.append(lHead);
    const lList = element("div", undefined, "forge-list");
    for (const l of E.launchers) {
      const owned = profile.unlockedLaunchers.includes(l.id);
      lList.append(
        decorated(
          button(
            l.name + (profile.launcher === l.id ? " · Equipped" : ""),
            l.desc + (owned ? "" : " · " + l.cost + " ◈"),
            () => {
              if (!owned) {
                if (!P.unlock(profile, "launcher", l.id)) return;
                A.cue("evolve");
              }
              profile.launcher = l.id;
              save();
              home();
            },
            "item" + (profile.launcher === l.id ? " selected" : ""),
            !owned && profile.coins < l.cost
          ),
          l.id === "sprig" ? "launcher" : V.iconFor(l)
        )
      );
    }
    launchers.append(lList);
    body.append(launchers);
    companionPanel(body, () => {
      save();
      home();
    });
  } else {
    const auraCard = element("section", undefined, "section-card hero-auras-card");
    const aHead = element("div", undefined, "hero-card-header");
    aHead.append(
      element("strong", "Squad Auras"),
      element(
        "span",
        activeAuras + " / " + E.heroes.length + " active",
        "choice-pill" + (activeAuras ? " active" : "")
      )
    );
    auraCard.append(
      aHead,
      element("p", "Every hero at Mastery 4+ boosts all of your runs.", "note")
    );
    const aGrid = element("div", undefined, "aura-list");
    for (const hero of E.heroes) {
      const owned = profile.unlockedHeroes.includes(hero.id),
        lv = P.heroLevel(profile, hero.id),
        ready = owned && lv >= 4,
        ready2 = owned && lv >= 6,
        ready3 = owned && lv >= 10;
      const row = element("div", undefined, "aura-row" + (ready ? " active" : " locked"));
      row.append(img(hero.id));
      const copy = element("div", undefined, "aura-copy");
      const rHead = element("div", undefined, "hero-ability-head");
      const tierTag = ready3
        ? "Tier III"
        : ready2
          ? "Tier II"
          : ready
            ? "Tier I"
            : owned
              ? "Unlocks Lv 4"
              : "Locked";
      rHead.append(
        element("strong", hero.name),
        element("span", tierTag, "choice-pill" + (ready ? " active" : ""))
      );
      const activeLines = ready
        ? [gifts[hero.id], ready2 && gifts2[hero.id], ready3 && gifts3[hero.id]]
            .filter(Boolean)
            .join(" ")
        : gifts[hero.id];
      copy.append(rHead, element("small", activeLines));
      row.append(copy);
      aGrid.append(row);
    }
    auraCard.append(aGrid);
    body.append(auraCard);
  }
}
function squadAurasModal() {
  heroSubTab = "auras";
  chooseTab("heroes");
}
function investmentPanel(kind, id, parent, onRefresh = null) {
  const isHero = kind === "hero",
    isLauncher = kind === "launcher",
    item = P.investment(profile, kind, id);
  if (!item) return;
  const catalog = isHero ? E.heroes : isLauncher ? E.launchers : E.companions;
  const name = catalog.find((v) => v.id === id).name;
  const section = element("section", undefined, "section-card hero-training-card");
  const headRow = element("div", undefined, "hero-card-header");
  headRow.append(
    element("strong", name + " training"),
    element("span", item.level + " / " + item.max, "choice-pill" + (item.level ? " active" : ""))
  );
  const meter = element("div", undefined, "station-tier-meter training-meter");
  for (let i = 0; i < item.max; i++)
    meter.append(element("i", undefined, i < item.level ? "filled" : ""));
  section.append(headRow, meter);
  const list = element("div", undefined, "training-list");
  training[id].forEach((desc, i) => {
    const owned = i < item.level,
      price = prices[kind][i],
      locked = isHero && P.heroLevel(profile, id) < 2 + i * 2;
    const label = owned
      ? "Learned"
      : (locked ? "Mastery " + (2 + i * 2) + " · " : "") + price + " ◈";
    const b = button(
      name + " " + (i + 1) + " · " + label,
      desc,
      () => {
        if (!P.buyInvestment(profile, kind, id)) return;
        A.cue("evolve");
        save();
        if (onRefresh) onRefresh();
        else {
          home();
          if (isHero) heroManagement();
          else heroEquipment();
        }
      },
      "choice training-step" +
        (owned ? " learned" : item.level === i && item.available ? " next" : ""),
      item.level !== i || !item.available
    );
    list.append(b);
  });
  section.append(list);
  if (isHero) {
    const lv = P.heroLevel(profile, id);
    const nextTier =
      lv >= 10
        ? "All Squad Auras unlocked."
        : lv >= 6
          ? "Next aura (Lv 10): " + gifts3[id]
          : lv >= 4
            ? "Next aura (Lv 6): " + gifts2[id]
            : "Squad Aura unlocks at Lv 4: " + gifts[id];
    section.append(element("p", nextTier, "note training-aura-note"));
  }
  parent.append(section);
}
function heroEquipment() {
  heroSubTab = "loadout";
  chooseTab("heroes");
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
  function previewLook(costume) {
    frame.replaceChildren(
      showcase(id, costume.id, E.worlds[story.world].id, costume.name + " · " + costume.desc)
    );
    if (profile.unlockedHeroes.includes(id)) {
      const owned = profile.costumes[id].includes(costume.id),
        equipped = profile.equippedCostumes[id] === costume.id;
      const cost = costume.cost,
        price = cost + " ◈";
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
                : "Unlock & equip · " + price,
          null,
          () => {
            if (P.equipCostume(profile, id, costume.id)) {
              A.cue("evolve");
              save();
              home();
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
  action("Back to hero", () => heroPreview(id));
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

function heroPreview(id) {
  const h = E.heroes.find((v) => v.id === id),
    sig = E.signatures.find((v) => v.id === id),
    feat = heroFeats[id],
    owned = profile.unlockedHeroes.includes(id);
  modal(owned ? "HERO" : "LOCKED HERO", h.name, h.desc, id);
  const career = profile.heroStats[id],
    story = E.heroCampaigns.find((x) => x.id === id);
  const title = P.heroTitle(profile, id) || feat.name;
  $("modalArt").hidden = true;
  $("choices").append(
    showcase(
      id,
      profile.equippedCostumes[id],
      E.worlds[story.world].id,
      title + " · " + career.feats + " feats · " + career.counters + " counters",
      !!career.wins
    ),
    button("Preview costumes", null, () => costumeGallery(id)),
    element("h3", "Special · " + sig.name),
    element("p", sig.desc, "note"),
    element("h3", "Mastery · " + feat.name),
    element("p", feat.desc, "note")
  );
  if (owned) {
    $("choices").append(
      element(
        "p",
        "Mastery " +
          P.heroLevel(profile, id) +
          " · " +
          (profile.signatureHeroes.includes(id)
            ? "Special unlocked"
            : "Unlock special at mastery 2"),
        "note"
      )
    );
    if (profile.hero !== id)
      action(
        "Equip " + h.name,
        () => {
          profile.hero = id;
          close();
          home();
        },
        "primary"
      );
  } else {
    const selected = P.nextRecruit(profile)?.id === id;
    action(
      selected ? "Joins after the next new world" : "Recruit next · " + h.name,
      () => {
        if (P.selectRecruit(profile, id)) {
          save();
          close();
          home();
        }
      },
      "primary",
      selected
    );
  }
  action("Close", close);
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
    powerName(evolution) +
    " + " +
    partnerFor(guardian).name +
    ": +1 " +
    (ammoNamesShort[ammo] || ammo) +
    " on hero triggers"
  );
}
function relicText(a, showTier = true) {
  if (!s?.progression?.mastery) return a.desc;
  const p = s.progression;
  return [
    a.desc,
    M.legendary[a.id],
    p.attuned.includes(a.id) ? "Awakened: " + M.awakenings[a.guardian] : "",
    a.id === p.partner ? "Hero combo: " + comboText(s.hero, p.path) : "",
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
      "Grants +1 " + (ammoNamesShort[M.pairing(s)[2]] || M.pairing(s)[2]) + " on hero triggers."
    );
  }
  const primed = [
    m.shield && "Momentum shield",
    m.guard && "Guardian miss shield",
    m.fall && "Anchor cut",
    m.anchor && "Root Heart",
    m.echo && "Echo blast",
    m.shell && "Royal Shell",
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
  if (!p?.mastery) {
    let text = r.desc;
    if (id === "elite" && p?.prize) text += " +1 " + powerName(p.prize) + ".";
    return text;
  }
  let text =
    id === "shop" && s.wave === 4 ? "Last shop before the guardian." : M.routes[id] || r.desc;
  if (id === "elite" && p.prize) text += " +1 " + powerName(p.prize) + ".";
  if (s.wave === 4 && ["trail", "workshop", "cache"].includes(id))
    text += " " + { trail: 3, workshop: 5, cache: 4 }[id] + "g off guardian prep.";
  return text;
}
function highlights(m, parent) {
  const items = Object.entries(m.counts)
    .sort((a, b) => b[1] - a[1])
    .map(([label, n]) => label + " ×" + n);
  if (items.length) strategyCard("Build highlights", items.join(" · "), parent);
}
function heroPaths(parent, onRefresh = null) {
  const h = profile.hero,
    level = P.heroLevel(profile, h),
    q = profile.progress;
  const section = element("section", undefined, "section-card hero-paths-card");
  const headRow = element("div", undefined, "hero-card-header");
  headRow.append(
    element("strong", "Specialization"),
    element(
      "span",
      G.paths[h][q.paths[h]]?.[0] || (level < 2 ? "Unlocks at Lv 2" : "Choose a path"),
      "choice-pill" + (q.paths[h] !== undefined ? " active" : "")
    )
  );
  section.append(headRow);
  const list = element("div", undefined, "training-list");
  for (const [i, [name]] of G.paths[h].entries()) {
    const picked = q.paths[h] === i;
    const d = G.affinity(h, i);
    const current = M.moves[h][i];
    const b = button(
      (q.badges[G.badgeKey(h, i)] ? "★ " : "") +
        name +
        " · " +
        d.name +
        (picked ? " · Equipped" : ""),
      current,
      () => {
        q.paths[h] = i;
        save();
        if (onRefresh) onRefresh();
        else heroManagement();
      },
      "choice mastery-choice" + (picked ? " selected" : ""),
      level < 2 || picked
    );
    b.dataset.family = d.id;
    list.append(b);
  }
  section.append(list);
  const details = campGroup("Level perks", "Unlocked at Lv 2, 4, 6, 8, and 10", section);
  for (const [i, [name]] of G.paths[h].entries()) {
    strategyCard(
      name,
      Techniques.schools[h][i]
        .map((rule, k) => "Lv " + G.levels[k] + ": " + Techniques.describe(rule))
        .join("\n") +
        "\nCombo: " +
        comboText(h, i),
      details
    );
  }
  parent.append(section);
}
function ascensionPanel(world) {
  const w = E.worlds[world],
    q = profile.progress,
    { best, max } = G.rankOptions(profile, world);
  modal(
    "ASCENSION",
    w.name,
    "Best clear: " + best + "/10 · Higher levels stack all earlier rules.",
    "world-" + w.id
  );
  setTopClose("Done", close);
  strategyCard(
    "Guardian crests",
    "Win at Ascension 1+ to earn a guardian crest and cut that guardian's prep tactic cost in half."
  );
  G.trials.forEach((text, n) => {
    const b = button(
      (n ? "Level " + n : "Standard") +
        (n === q.selected[world] ? " · Selected" : n > max ? " · Locked" : ""),
      text,
      () => {
        q.selected[world] = n;
        save();
        close();
        home();
      },
      "choice",
      n > max || n === q.selected[world]
    );
    $("choices").append(b);
  });
  action("Back to worlds", close);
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
          element("strong", a.name + (a.requires ? "" : " · Lv " + n)),
          element("small", upgradeText(a))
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
        row.append(element("strong", r.name), element("small", relicText(r, false)));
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
function battlePrep() {
  const p = s.progression,
    b = s.boss;
  modal("GUARDIAN PREP", b.name, s.gold + " gold", "boss-" + b.id);
  if (!s.firstPower)
    strategyCard(
      p.defeats.length ? "Second guardian" : "How to beat " + b.name,
      objectiveView(s)?.detail || guardianObjectives[b.id].phases[0]
    );
  const choose = (id, name, text, off = false) =>
    $("choices").append(
      button(
        name,
        text,
        () => {
          if (E.prepareFight(s, id)) {
            lastEncounter = "";
            selectAction();
          }
        },
        "choice",
        off
      )
    );
  if (p.deep) {
    const [, , effect, title, rule, ammo] = Techniques.guards[b.id],
      cost = M.price(s, "tactic");
    if (p.rank && !profile.progress.marks[b.id].counter)
      strategyCard(
        "Awakening challenge",
        Techniques.challenge(b.id) + " · " + Techniques.describe(effect)
      );
    choose(
      "tactic",
      title + " · " + cost + "g",
      "+1 " + (ammoNamesShort[ammo] || ammo) + " · " + Techniques.describe(rule),
      s.gold < cost
    );
  }
  if (p.mastery) {
    const m = p.mastery;
    const list = [
      m.guard && "First miss blocked",
      m.routes.includes("elite") && "Guardian attack delayed",
    ].filter(Boolean);
    if (list.length) strategyCard("Active bonuses", list.join(" · "));
  }
  choose("reserve", "Start fight", "Jump straight into the battle.");
  if (s.fate && !s.firstPower && !s.secondTrip && !s.fate.bossOvercharged) {
    choose(
      "overcharge",
      "Overcharge Guardian · +40% ◈",
      "Tougher guardian for +40% ◈ and instant Awakening."
    );
  }
  if (s.firstPower || s.secondTrip) {
    pauseAction();
    return;
  }
  choose(
    "pierce",
    "2 Piercing · " + M.price(s, "pierce") + "g",
    "Add 2 Piercing bubbles.",
    s.gold < M.price(s, "pierce") || (s.ammo.pierce || 0) >= 9
  );
  choose(
    "ward",
    "Delay attack · " + M.price(s, "ward") + "g",
    "Guardian attacks 2 shots later.",
    s.gold < M.price(s, "ward")
  );
  if (s.signatureUnlocked)
    choose(
      "charge",
      "Charge special · " + M.price(s, "charge") + "g",
      "Start the fight with your special ready.",
      s.gold < M.price(s, "charge") || s.energy >= E.signatureCost(s)
    );
  if (p.rank >= 9 && !p.defeats.length)
    strategyCard("Twin Guardians", "Fight both guardians back-to-back. Unspent gold carries over.");
  pauseAction();
}
function merchantStock() {
  const stock = $("choices"),
    p = s.progression,
    free = s.route === "workshop" || p.mastery?.lesson === true;
  // A paid lesson duplicates stock until that cheaper rank is purchased.
  const recipes = E.studyOptions(s).filter(
    (id) =>
      free || !s.shop.some((v) => v.kind === "ability" && !v.sold && v.id === id && v.cost <= 20)
  );
  if (s.progression.earned.length)
    strategyCard(
      "Combo unlocked",
      s.progression.earned.map((id) => E.abilities.find((a) => a.id === id)?.name).join(" + ")
    );
  const buy = (i) => {
    if (E.buy(s, i)) {
      save();
      sync();
      A.cue("click");
      showPhase();
    }
  };
  for (const [i, item] of s.shop.entries()) {
    const v = (
      item.kind === "ability" ? E.abilities : item.kind === "ammo" ? E.ammoTypes : E.relics
    ).find((a) => a.id === item.id);
    if (!v) continue;
    const title =
      (item.kind === "sell"
        ? "Sell "
        : v.legendary
          ? "Legendary · "
          : item.tier === "Rare" || item.tier === "Legendary"
            ? item.tier + " · "
            : "") + v.name;
    const price = item.sold ? "Sold" : (item.cost < 0 ? "+" + -item.cost : item.cost) + "g";
    const detail =
      item.kind === "ability"
        ? [upgradeText(v), E.buildHint(s, v.id)].filter(Boolean).join(" · ")
        : item.kind === "sell"
          ? "Sell this relic."
          : item.kind === "relic"
            ? relicText(v, false)
            : v.desc;
    stock.append(
      button(
        title + " · " + price,
        detail,
        () => buy(i),
        "choice",
        item.sold || item.cost > s.gold || (item.kind === "ammo" && s.ammo[item.id] >= 9)
      )
    );
  }
  if (s.route !== "workshop" && p.deep && !s.firstPower && !s.secondTrip && s.gold >= 15) {
    if (p.serviced === s.wave)
      strategyCard(
        "Done",
        p.replacement
          ? "Swapped to " + E.abilities.find((a) => a.id === p.replacement)?.name
          : "Power doubled"
      );
    else {
      const section = campGroup("Power upgrades", "Double or swap a power", stock);
      const apply = (id, kind, choice) => {
        if (E.service(s, id, kind, choice)) {
          save();
          sync();
          showPhase();
        }
      };
      for (const a of E.serviceOptions(s)) {
        const n = s.build[a.id],
          next = Math.min(n * 2, a.max || 5);
        const cost = E.duplicatePrice(s, a.id);
        if (next > n)
          section.append(
            button(
              "Double " + a.name + " · " + cost + "g",
              "Lv " + n + " → " + next,
              () => apply(a.id, "duplicate"),
              "choice",
              s.gold < cost
            )
          );
        const offers = E.trades(s);
        if (offers.length)
          section.append(
            button(
              "Swap " + a.name + " · 15g",
              "Trade all " + n + " levels for another power.",
              () => {
                const build = { ...s.build };
                delete build[a.id];
                const preview = { ...s, build };
                const broken = p.target && E.recipeNeeds(preview, p.target).includes(a.id);
                modal(
                  "MERCHANT",
                  "Swap " + a.name,
                  "Trade all " + n + " levels." + (broken ? " Clears tracked combo." : "")
                );
                for (const id of offers) {
                  const power = E.abilities.find((v) => v.id === id);
                  $("choices").append(
                    button(
                      power.name + " · 15g",
                      [power.desc, E.buildHint(preview, id)].filter(Boolean).join(" · "),
                      () => apply(a.id, "remove", id),
                      "choice"
                    )
                  );
                }
                action("Cancel", showPhase);
              },
              "choice",
              s.gold < 15
            )
          );
      }
    }
  }
  if (recipes.length && (free || (!s.firstPower && !s.secondTrip && s.gold >= 20))) {
    const list = campGroup("Train a combo power", free ? "Pick 1 free level" : "20g", stock, free);
    for (const id of recipes) {
      const a = E.abilities.find((a) => a.id === id);
      list.append(
        button(
          a.name + (free ? " · Free" : " · 20g"),
          E.buildHint(s, id) || upgradeText(a),
          () => {
            if (E.study(s, id)) {
              A.cue("draft");
              if (s.route === "workshop") {
                E.leaveShop(s);
                selectAction();
                revealUpgrade(id);
              } else {
                save();
                sync();
                showPhase();
              }
            }
          },
          "choice",
          !free && s.gold < 20
        )
      );
    }
  }
  if (E.canThinColor(s) && s.route === "shop") {
    const cost = E.thinPrice(s);
    const thinGroup = campGroup(
      "Remove a color",
      cost + "g · Fewer colors on future boards",
      stock,
      false
    );
    for (const color of E.activePalette(s)) {
      thinGroup.append(
        button(
          "Remove " + ammoColorName(color) + " · " + cost + "g",
          "No more " + ammoColorName(color) + " bubbles this run.",
          () => {
            if (E.thinColor(s, color)) {
              A.cue("evolve");
              save();
              sync();
              showPhase();
            }
          },
          "choice",
          s.gold < cost
        )
      );
    }
  }
  if (E.canMerchantDare(s) && s.route === "shop") {
    const dare = campGroup("Risky Deal", "+15% ◈ · Guardian attacks faster", stock, false);
    dare.append(
      button(
        "Free Rare Relic · +15% ◈",
        "Take a relic now. The guardian attacks 1 shot sooner.",
        () => {
          if (E.merchantDare(s, "relic")) {
            A.cue("evolve");
            save();
            sync();
            showPhase();
          }
        },
        "choice"
      )
    );
    if (E.canThinColor(s)) {
      const col = E.activePalette(s).at(-1);
      dare.append(
        button(
          "Remove " + ammoColorName(col) + " free · +15% ◈",
          "Cut " + ammoColorName(col) + " free. The guardian attacks 1 shot sooner.",
          () => {
            if (E.merchantDare(s, "thin", col)) {
              A.cue("evolve");
              save();
              sync();
              showPhase();
            }
          },
          "choice"
        )
      );
    }
  }
  action(
    "Continue adventure",
    () => {
      if (E.leaveShop(s)) selectAction();
    },
    "primary"
  );
  pauseAction();
}
function pathSummary(x) {
  if (x.progression?.target) {
    const t = E.abilities.find((a) => a.id === x.progression.target)?.name;
    if (t) return "Tracking " + t;
  }
  const active = G.families
    .filter((f) => G.familyDepth(x.build, f) >= (x.progression.deep ? 2 : 3))
    .map((f) => f.name + " " + G.familyDepth(x.build, f));
  return active.length ? active.join(" · ") : "Combos & family bonuses";
}
function routeSummary() {
  const x = s.progression;
  if (x.earned.length)
    strategyCard(
      "Combo unlocked",
      x.earned.map((id) => E.abilities.find((a) => a.id === id)?.name).join(" + ")
    );
  if (x.discount)
    strategyCard("Shop discount", "Items cost " + x.discount + "g less at next shop.");
}
function heroManagement() {
  modal(
    "HERO",
    "Mastery & rewards",
    E.heroes.find((v) => v.id === profile.hero).name,
    profile.hero
  );
  investmentPanel("hero", profile.hero, $("choices"));
  heroPaths($("choices"));
  heroProgression($("choices"));
  action("Close", close);
}
function heroProgression(parent = panel) {
  const id = profile.hero,
    h = E.heroes.find((v) => v.id === id),
    sig = E.signatures.find((v) => v.id === id),
    c = campGroup("Special power", sig.name, parent, true);
  c.append(
    element("p", sig.desc, "note"),
    element(
      "p",
      profile.signatureHeroes.includes(id)
        ? "Unlocked · Charge with successful matches and mastery feats."
        : "Unlocks at mastery level 2.",
      "note"
    )
  );
  const feat = heroFeats[id],
    hs = profile.heroStats[id];
  const mastery = campGroup("Mastery feat", feat.name, parent, false);
  mastery.append(
    element("p", feat.desc, "talent-note"),
    element(
      "p",
      (hs?.feats || 0) +
        " feats · " +
        (hs?.counters || 0) +
        " guardian counters" +
        (P.heroTitle(profile, id) ? " · " + P.heroTitle(profile, id) : ""),
      "note"
    )
  );
  const story = E.heroCampaigns.find((v) => v.id === id);
  const storyBody = campGroup("Hero story", story.title, parent);
  storyBody.append(
    element("p", story.story, "note"),
    decorated(
      button(
        story.title,
        profile.campaigns[id]?.completed
          ? "Completed · Replay adventure"
          : "Three chapters · Exclusive costume",
        () => begin("expedition", true),
        "story-button"
      ),
      "book"
    )
  );
  const tasks = P.heroQuests(profile, id);
  const quests = campGroup(
    "Hero quests",
    tasks.filter((q) => q.claimed).length + " / " + tasks.length,
    parent
  );
  for (const q of tasks)
    quests.append(
      element(
        "p",
        q.desc +
          " · " +
          (q.claimed
            ? "Earned"
            : Math.min(q.target, q.value) +
              "/" +
              q.target +
              " · " +
              q.reward +
              " ◈" +
              (q.costume ? " + Festival costume" : q.title ? " + title" : "")),
        "note"
      )
    );
  const talents = P.talents(profile, id);
  for (const sk of E.heroSkills)
    if (talents[sk.id])
      mastery.append(element("p", sk.name + " " + talents[sk.id] + " · " + sk.desc, "note"));
  parent.append(button("Costumes", null, () => costumeGallery(id)));
}
function companionPanel(parent = panel, refresh = home) {
  const shelter = element("section", undefined, "section-card companion-shelter");
  parent.append(shelter);
  shelter.append(
    element(
      "p",
      profile.rescued + " sprites rescued · Choose one companion for adventures and Popocalypse.",
      "note"
    )
  );
  const list = element("div", undefined, "companion-grid");
  for (const pet of E.companions) {
    const owned = P.companionUnlocked(profile, pet.id),
      selected = profile.companion === pet.id,
      b = button(
        pet.name + " · " + pet.title,
        owned ? pet.desc + (selected ? " · Equipped" : "") : pet.unlock,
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
function draftSealsModal() {
  const sealed = profile.sealedPowers || [];
  modal(
    "ASTROLABE HALL",
    "Draft Seals (" + sealed.length + " / " + P.MAX_SEALS + ")",
    "Sealed powers stay out of ordinary checkpoint drafts on new Adventures."
  );
  for (const f of G.families) {
    const group = campGroup(f.name, f.desc, $("choices"), true);
    for (const id of f.ids) {
      const a = E.abilities.find((v) => v.id === id);
      if (!a || a.requires || a.legendary) continue;
      const on = sealed.includes(id);
      group.append(
        button(
          a.name + (on ? " · Sealed" : ""),
          a.desc,
          () => {
            if (P.toggleSeal(profile, id)) {
              save();
              home();
              draftSealsModal();
            }
          },
          "choice" + (on ? " selected" : ""),
          !on && sealed.length >= P.MAX_SEALS
        )
      );
    }
  }
  action("Done", close, "primary");
}
function forgePanel() {
  const total = E.perks.reduce((n, u) => n + (profile.upgrades[u.id] || 0), 0),
    max = E.perks.reduce((n, u) => n + u.max, 0);
  campHeading(
    "Forge",
    total +
      " / " +
      max +
      " upgrades · " +
      profile.forgeUnlocks.length +
      " / " +
      P.forgeCapabilities.length +
      " unlocks"
  );
  const summary = card("section-card forge-summary-card");
  const sumHead = element("div", undefined, "hero-card-header");
  sumHead.append(
    element("strong", "Camp upgrades"),
    element(
      "span",
      Math.round((total / Math.max(1, max)) * 100) + "% complete",
      "choice-pill active"
    )
  );
  const sumBar = element("div", undefined, "progress");
  const sumFill = element("i");
  sumFill.style.width = Math.round((total / Math.max(1, max)) * 100) + "%";
  sumBar.append(sumFill);
  summary.append(sumHead, sumBar);

  const pills = element("div", undefined, "forge-filter-pills");
  pills.setAttribute("role", "tablist");
  const shortNames = {
    arsenal: "Arsenal",
    alchemist: "Alchemist",
    treasury: "Treasury",
    astrolabe: "Astrolabe",
    sanctum: "Sanctum",
  };
  for (const [id, label] of [
    ["all", "All"],
    ...G.stations.map((st) => [st.id, shortNames[st.id] || st.name]),
  ]) {
    const b = element("button", label, "forge-pill" + (forgeStation === id ? " active" : ""));
    b.type = "button";
    b.setAttribute("role", "tab");
    b.setAttribute("aria-selected", String(forgeStation === id));
    b.onclick = () => {
      A.unlock();
      forgeStation = id;
      home();
    };
    pills.append(b);
  }
  panel.append(pills);

  const visibleStations =
    forgeStation === "all" ? G.stations : G.stations.filter((st) => st.id === forgeStation);
  for (const station of visibleStations) {
    const st = G.stationTier(profile, station, E.perks);
    const box = card("section-card forge-station-card");
    box.dataset.station = station.id;
    const header = element("div", undefined, "forge-station-head");
    const hLeft = element("div");
    hLeft.append(element("h3", station.name), element("small", station.desc));
    const hRight = element("div", undefined, "forge-tier-col");
    hRight.append(
      element("span", "Tier " + st.tier + "/5", "choice-pill" + (st.tier ? " active" : ""))
    );
    const tMeter = element("div", undefined, "station-tier-meter");
    for (let i = 0; i < 5; i++) tMeter.append(element("i", undefined, i < st.tier ? "filled" : ""));
    hRight.append(tMeter);
    header.append(hLeft, hRight);
    box.append(header);

    const list = element("div", undefined, "forge-list");
    for (const id of station.perks) {
      const u = E.perks.find((v) => v.id === id);
      if (!u) continue;
      const rank = profile.upgrades[u.id] || 0,
        cost = P.perkPrice(u, rank),
        maxed = rank === u.max,
        canAfford = !maxed && profile.coins >= cost;
      const b = decorated(
        button(
          u.name,
          u.desc,
          () => forgeDetail(u.id),
          "item upgrade-item" + (canAfford ? " affordable" : "") + (maxed ? " maxed" : "")
        ),
        V.iconFor(u)
      );
      const meter = element("div", undefined, "rank-meter");
      for (let i = 0; i < u.max; i++)
        meter.append(element("i", undefined, i < rank ? "filled" : ""));
      const footer = element("div", undefined, "forge-item-footer");
      footer.append(
        element("span", "Lv " + rank + "/" + u.max),
        meter,
        element(
          "strong",
          maxed ? "MAX" : cost + " ◈",
          "forge-cost" + (maxed ? " maxed" : canAfford ? " ready" : "")
        )
      );
      b.append(footer);
      list.append(b);
    }
    for (const id of station.capabilities) {
      const u = P.forgeCapabilities.find((v) => v.id === id);
      if (!u) continue;
      const owned = profile.forgeUnlocks.includes(u.id),
        canAfford = !owned && profile.coins >= u.cost;
      const b = decorated(
        button(
          u.name,
          u.desc,
          () => forgeCapabilityDetail(u.id),
          "item forge-unlock-item" + (owned ? " owned" : canAfford ? " affordable" : "")
        ),
        "forge"
      );
      b.append(
        element(
          "span",
          owned ? "✓ Owned" : u.cost + " ◈",
          "choice-pill forge-unlock-pill" + (owned ? " owned" : canAfford ? " active" : "")
        )
      );
      list.append(b);
    }
    if (station.id === "astrolabe" && profile.forgeUnlocks.includes("draftseals")) {
      const b = decorated(
        button(
          "Manage Draft Seals",
          (profile.sealedPowers?.length || 0) + " / " + P.MAX_SEALS + " powers hidden",
          draftSealsModal,
          "item forge-unlock-item"
        ),
        "forge"
      );
      b.append(element("span", "Edit ›", "choice-pill active"));
      list.append(b);
    }
    if (station.id === "sanctum") {
      const b = decorated(
        button(
          "Guardian Blueprints",
          profile.craftedGuardianRelics.length + " / 10 crafted",
          guardianBlueprintLibrary,
          "item forge-unlock-item"
        ),
        "guardian"
      );
      b.append(element("span", "View ›", "choice-pill active"));
      list.append(b);
    }
    box.append(list);
  }
}
function guardianBlueprintLibrary() {
  modal("FORGE", "Guardian Blueprints", "Craft relics discovered from defeated guardians.");
  setTopClose("Done", close);
  for (const r of E.relics.filter((v) => v.guardian)) {
    const g = E.guardians.flat().find((v) => v.id === r.guardian),
      crafted = profile.craftedGuardianRelics.includes(r.id),
      found = profile.discoveredGuardianBlueprints.includes(r.guardian);
    const b = decorated(
      button(
        r.name,
        crafted
          ? "Crafted · " + g.name
          : found
            ? r.recipeCost + " ◈ · " + g.name
            : "Defeat " + g.name + " to unlock",
        () => guardianBlueprintDetail(r.id),
        "choice choice-rich" + (crafted ? " selected" : "")
      ),
      V.iconFor(r)
    );
    $("choices").append(b);
  }
  action("Back to Forge", close, "primary");
}
function guardianBlueprintDetail(id) {
  const r = E.relics.find((v) => v.id === id && v.guardian);
  if (!r) return;
  const g = E.guardians.flat().find((v) => v.id === r.guardian),
    crafted = profile.craftedGuardianRelics.includes(id),
    found = profile.discoveredGuardianBlueprints.includes(r.guardian);
  modal("BLUEPRINT", r.name, r.desc, "boss-" + r.guardian);
  $("choices").append(
    element(
      "p",
      crafted
        ? "Crafted permanently."
        : found
          ? "Blueprint discovered."
          : "Defeat " + g.name + " to discover this blueprint.",
      "note"
    ),
    element("p", "Can appear as a relic choice after Stage 2.", "note")
  );
  const q = profile.progress,
    m = q.marks[g.id];
  strategyCard(
    m.crest ? "✦ Ascendant crest" : "Guardian crest",
    m.crest ? "Earned on an Ascension victory." : "Beat this guardian on Ascension 1+."
  );
  strategyCard(
    "Awakened effect",
    Techniques.describe(Techniques.guards[g.id][2]) +
      " · " +
      M.awakenings[g.id] +
      " · " +
      Techniques.challenge(g.id)
  );
  if (crafted) {
    const selected = q.preferred === id;
    $("choices").append(
      button(
        selected ? "Remove preference" : "Prefer at Stage 2",
        selected ? "Preferred relic." : "Guarantee this relic offer unless already owned.",
        () => {
          q.preferred = selected ? null : id;
          save();
          guardianBlueprintDetail(id);
        },
        "choice" + (selected ? " selected" : "")
      )
    );
    if (m.counter) strategyCard("Awakened", G.awakeningText(g.id));
  }
  if (!crafted)
    action(
      "Craft · " + r.recipeCost + " ◈",
      () => {
        if (P.craftGuardianRelic(profile, id)) {
          A.cue("evolve");
          save();
          home();
          guardianBlueprintDetail(id);
        }
      },
      "primary",
      !found || profile.coins < r.recipeCost
    );
  action("All blueprints", guardianBlueprintLibrary, crafted ? "primary" : "secondary");
  action("Close", close);
}
function forgeEffect(id, n) {
  const e = E.perkEffects(id, n);
  if (!n && !["arsenal", "fortune", "spark"].includes(id)) return "None";
  switch (id) {
    case "arsenal":
      return (
        "Starting power level " + e.power + (e.momentum ? " and " + e.momentum + " momentum" : "")
      );
    case "spark": {
      const cap = E.signatureCost({ heroSkills: P.talents(profile, profile.hero) });
      return (
        (!profile.signatureHeroes.includes(profile.hero)
          ? "Unlock your special at Mastery 2. "
          : "") +
        "Start with " +
        Math.min(cap, e.charge) +
        " of " +
        cap +
        " on the special meter." +
        (e.refund ? " Get " + e.refund + " back after the first use." : "") +
        (e.splash ? " Special matches hit up to 6 more bubbles." : "")
      );
    }
    case "fieldkit":
      return (
        e.ammo
          .map(
            (id) =>
              "+1 " +
              ({ bomb: "Bomb", split: "Split" }[id] || E.ammoTypes.find((a) => a.id === id).name)
          )
          .join(", ") +
        (e.bonus ? ". Match 5 or more in the first 3 shots for an extra bomb once per board." : "")
      );
    case "ward":
      return (
        "Delay the first attack by " +
        e.opening +
        (e.opening === 1 ? " shot." : " shots.") +
        (e.core
          ? " Delay the first attack in phase 2 by " +
            e.core +
            (e.core === 1 ? " shot." : " shots.")
          : "")
      );
    case "resolve":
      return (
        "Once per board, make 4 straight matches or drop at least 5 bubbles to lift the board " +
        e.lift +
        " pixels and recover one miss."
      );
    case "focus":
      return (
        "Earn " +
        3 * e.strength +
        " extra points per matched bubble. Triples hit up to " +
        e.strength +
        (e.strength === 1 ? " bubble above the match." : " bubbles above the match.") +
        (e.split ? " Get Split ammo on the first streak of 5 each board." : "") +
        (e.gold ? " Triples earn " + e.gold + " gold." : "")
      );
    case "fortune":
      return (
        "Start with " +
        e.gold +
        " gold." +
        (e.elite ? " Earn " + e.elite + " more for your first elite win." : "")
      );
    case "reroll":
      return (
        e.free +
        " free reroll" +
        (e.free === 1 ? "" : "s") +
        (e.discount ? ". The first paid reroll costs 5 gold." : "")
      );
    case "market":
      return (
        "Save " +
        e.power +
        " gold on regular powers and " +
        e.relic +
        " on relics and legendary powers." +
        (e.rare
          ? " Shops offer an extra rare relic when available. Doesn’t stack with the shop expansion."
          : "")
      );
    case "countercraft":
      return (
        "Counters lift the board " +
        e.lift +
        " pixels." +
        (e.pierce ? " The first gives you Piercing ammo." : "") +
        (e.momentum ? " Each adds " + e.momentum + " momentum." : "")
      );
  }
}
function forgeDetail(id) {
  const u = E.perks.find((v) => v.id === id);
  if (!u) return;
  const rank = profile.upgrades[id] || 0,
    next = Math.min(u.max, rank + 1),
    cost = P.perkPrice(u, rank),
    maxed = rank >= u.max;
  modal("FORGE", u.name, u.desc);
  const c = $("choices");
  const meter = element("div", undefined, "station-tier-meter detail-meter");
  for (let i = 0; i < u.max; i++) meter.append(element("i", undefined, i < rank ? "filled" : ""));
  c.append(meter);
  strategyCard("Current · Lv " + rank + "/" + u.max, forgeEffect(id, rank));
  if (!maxed) strategyCard("Next · Lv " + next, forgeEffect(id, next));

  if (!maxed)
    action(
      "Buy level " + next + " · " + cost + " ◈",
      () => {
        if (P.buyPerk(profile, id)) {
          A.cue("evolve");
          close();
          home();
        }
      },
      "primary",
      profile.coins < cost
    );
  action("Close", close);
}
function forgeCapabilityDetail(id) {
  const u = P.forgeCapabilities.find((v) => v.id === id);
  if (!u) return;
  const owned = profile.forgeUnlocks.includes(id);
  modal("FORGE", u.name, u.desc);
  const c = $("choices");
  strategyCard(owned ? "Unlocked" : "Permanent unlock · " + u.cost + " ◈", u.detail);
  if (owned && id === "expeditioncontracts") {
    for (const spec of E.contractChoices)
      c.append(
        button(
          (profile.expeditionContract === spec.id ? "Equipped: " : "Equip ") + spec.name,
          spec.desc + " +" + spec.reward + " ◈",
          () => {
            if (P.setExpeditionContract(profile, spec.id)) {
              save();
              forgeCapabilityDetail(id);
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
            forgeCapabilityDetail(id);
          }
        },
        "secondary",
        profile.expeditionContract === null
      )
    );
  }
  if (!owned)
    action(
      "Unlock · " + u.cost + " ◈",
      () => {
        if (P.buyCapability(profile, id)) {
          A.cue("evolve");
          close();
          home();
        }
      },
      "primary",
      profile.coins < u.cost
    );
  action("Close", close);
}
function journalPanel() {
  campHeading("Journal", "Career stats, powers, and discoveries");
  const stats = element("div", undefined, "stats camp-journal-stats");
  for (const [k, v] of [
    ["Runs", profile.runs],
    ["Guardians", profile.bosses],
    ["Bubbles", profile.totalClears],
  ]) {
    const d = element("div");
    d.append(element("strong", v.toLocaleString()), element("small", k));
    stats.append(d);
  }
  panel.append(stats);

  const subtabs = element("div", undefined, "camp-subtabs");
  subtabs.setAttribute("role", "tablist");
  for (const [id, label] of [
    ["history", "History"],
    ["powers", "Powers"],
    ["relics", "Relics"],
    ["bubbles", "Bubbles"],
  ]) {
    const b = element("button", label, "subtab" + (journalSubTab === id ? " active" : ""));
    b.type = "button";
    b.setAttribute("role", "tab");
    b.setAttribute("aria-selected", String(journalSubTab === id));
    b.onclick = () => {
      A.unlock();
      journalSubTab = id;
      home();
    };
    subtabs.append(b);
  }
  panel.append(subtabs);

  if (journalSubTab === "history") {
    const recent = card("section-card journal-card");
    const rHead = element("div", undefined, "hero-card-header");
    rHead.append(
      element("strong", "Recent runs"),
      element("span", profile.history.length + " saved", "choice-pill")
    );
    recent.append(rHead);
    if (!profile.history.length) {
      recent.append(element("p", "Finished adventures will appear here.", "note"));
    } else {
      const list = element("div", undefined, "forge-list");
      for (const [i, r] of profile.history.entries()) {
        const h = E.heroes.find((a) => a.id === r.hero),
          w = E.worlds[r.world];
        const b = button(
          (r.won ? "Victory" : "Run ended") + " · " + (h?.name || r.hero),
          (r.campaign ? "Hero story" : r.mode?.startsWith("daily") ? "Daily Challenge" : r.mode) +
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

    const legends = card("section-card journal-card");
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
      if (!profile.unlockedHeroes.includes(h.id) && !career.runs) continue;
      const row = element("div", undefined, "legend-row");
      row.append(
        img(h.id),
        element("strong", h.name + " · " + career.wins + " wins / " + career.runs + " runs"),
        element(
          "small",
          career.feats +
            " feats · " +
            career.counters +
            " counters · Best " +
            r.score.toLocaleString() +
            " · Drop " +
            r.drop
        )
      );
      lList.append(row);
    }
    legends.append(lList);
  } else if (journalSubTab === "powers") {
    const famCard = card("section-card journal-card");
    const fHead = element("div", undefined, "hero-card-header");
    fHead.append(element("strong", "Power families"), element("span", "6 families", "choice-pill"));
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

    const evoCard = card("section-card journal-card");
    const evos = E.abilities.filter((a) => a.requires);
    const eHead = element("div", undefined, "hero-card-header");
    eHead.append(
      element("strong", "Evolutions"),
      element("span", profile.discovered.length + " / " + evos.length, "choice-pill active")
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
      if (known)
        e.append(
          element("small", upgradeText(a, { rulesVersion: 2, encounterRules: 1, fightRules: 1 }))
        );
      eg.append(e);
    }
    evoCard.append(eg);

    const legCard = card("section-card journal-card");
    const lHead = element("div", undefined, "hero-card-header");
    lHead.append(
      element("strong", "Legendary powers"),
      element("span", "Rare", "choice-pill active")
    );
    legCard.append(lHead);
    const lg = element("div", undefined, "journal-grid");
    for (const a of E.abilities.filter((v) => v.legendary)) {
      const e = element("div", undefined, "entry legendary");
      e.append(icon(V.iconFor(a)), element("b", a.name), element("small", a.desc));
      lg.append(e);
    }
    legCard.append(lg);
  } else if (journalSubTab === "relics") {
    const relCard = card("section-card journal-card");
    const rHead = element("div", undefined, "hero-card-header");
    rHead.append(
      element("strong", "Relic collection"),
      element("span", profile.foundRelics.length + " / " + E.relics.length, "choice-pill active")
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
        element("small", known ? a.desc : "Find during an adventure")
      );
      rg.append(e);
    }
    relCard.append(rg);
  } else {
    const bubCard = card("section-card journal-card");
    const bHead = element("div", undefined, "hero-card-header");
    bHead.append(
      element("strong", "Special bubbles"),
      element("span", Object.keys(E.specials).length + " types", "choice-pill")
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
  const story = campaign ? E.heroCampaigns.find((v) => v.id === profile.hero) : null;
  const run =
    mode === "daily" || mode === "daily-modifier"
      ? E.daily(day())
      : E.start(
          seedOverride ?? (mode === "intro" ? 71 : Date.now() >>> 0),
          mode,
          hero,
          profile.upgrades.focus,
          story ? story.world : (setup?.world ?? profile.world),
          {
            rulesVersion: 2,
            campaign: !!story,
            introRules: introRulesOverride ?? (introPreview ? 3 : 2),
            firstPower: profile.bloomPower,
            journey: P.nextExpedition(profile),
            progression: G.options(profile, hero, setup?.world ?? profile.world),
            modifiers: profile.progress?.modifiers || [],
            sealedPowers: profile.sealedPowers || [],
            training: P.trainingOptions(profile),
            perks: profile.upgrades,
            forgeUnlocks: profile.forgeUnlocks,
            blueprintRelics: profile.craftedGuardianRelics,
            contractId: setup ? setup.contractId : profile.expeditionContract,
            launcher: setup?.launcher || profile.launcher,
            signatureUnlocked: profile.signatureHeroes.includes(hero),
            heroSkills: P.talents(profile, hero),
            costume: setup?.costume || profile.equippedCostumes[hero],
            companion: setup ? setup.companion : profile.companion,
          }
        );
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
  bossWardFX = null;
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
        chunked: !!s.boss.chunked,
        id: s.boss.id || E.guardians[E.worlds.indexOf(w)][1].id,
        stage: s.boss.stage || 1,
        stages: s.boss.stages || 1,
        objective: E.guardianStatus(s).objective,
        style:
          objectiveView(s)?.detail ||
          (s.duelRules >= 2
            ? (s.boss.stage === 2 ? "Break core jewels" : "Break shield jewels") +
              ". " +
              (s.duelRules === 3 && s.boss.id === "forge"
                ? "Direct-match marked vents to stop attacks."
                : s.duelRules === 3 && s.boss.id === "manta"
                  ? "Bank shots through marked wind shields."
                  : "Clear marked bubbles to stop attacks.")
            : s.boss.style),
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
            ? "Guardian stage " + (s.boss.stage || 1) + "/" + (s.boss.stages || 1)
            : legend
              ? E.journeyChapter(s).name.toUpperCase() + " · " + s.boardTitle
              : arcade
                ? "Stage " + s.wave + " · " + s.boardTitle
                : s.mode === "popocalypse"
                  ? "Wave " + s.wave
                  : s.mode === "expedition"
                    ? "Level " +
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
    (s.mode === "popocalypse" ? "Wave " : s.mode === "expedition" ? "Level " : "Board ") +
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
    const status = E.guardianStatus(s);
    $("bossName").textContent =
      s.boss.name +
      (s.boss.chunked
        ? " · " +
          (status.stage === 2 ? "Core" : "Shields") +
          " " +
          status.stage +
          "/" +
          status.stages
        : " · " + status.stage + "/" + status.stages);
    $("bossObjective").textContent =
      objectiveView(s)?.summary ||
      (s.duelRules >= 2
        ? "Break " +
          status.remaining +
          " " +
          (status.stage === 2 ? "core" : "shield") +
          " jewel" +
          (status.remaining === 1 ? "" : "s")
        : status.objective + " (" + status.remaining + " left)");
    $("bossObjective").title = objectiveView(s)?.detail || status.objective;
    const help = !!objectiveView(s),
      hud = $("boss");
    if (help) {
      hud.setAttribute("role", "button");
      hud.setAttribute("aria-haspopup", "dialog");
      hud.setAttribute("aria-label", s.boss.name + " · Guardian tactics and current objective");
      hud.tabIndex = 0;
    } else {
      hud.removeAttribute("role");
      hud.removeAttribute("aria-haspopup");
      hud.removeAttribute("aria-label");
      hud.removeAttribute("tabindex");
    }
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
    const intent = guardianIntent(s);
    $("bossAttack").textContent =
      s.duelRules >= 2 && intent
        ? intent.due
          ? s.duelRules === 4
            ? "Counter: " +
              intent.counter
                .replace("the marked", "marked")
                .replace("to clear", "")
                .replace(/ +/g, " ")
            : intent.counter + " to stop attack!"
          : "Attack in " +
            s.boss.countdown +
            " · " +
            (s.boss.pressure || 0) +
            "/" +
            E.guardianPressureLimit(s) +
            " surge"
        : intent
          ? (intent.due ? "Counter now: " : "In " + s.boss.countdown + ": ") + intent.counter
          : (s.boss.countdown === 1
              ? "Attack next shot: "
              : "Attack in " + s.boss.countdown + ": ") + s.boss.attack;
    $("bossAttack").title = intent
      ? intent.name + " · " + (objectiveAttack(s)?.label || s.boss.attack) + " · " + intent.counter
      : "";
    $("boss").dataset.counter = String(!!intent?.due);
    $("boss").dataset.duel = String(s.duelRules || 0);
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
    $("goalName").textContent = s.boss
      ? objectiveView(s)?.title || (s.boss.stage === 2 ? "Break the core" : "Break the shields")
      : "Clear board";
    $("goalCount").textContent = s.boss
      ? goal.target - goal.done + " wards"
      : Object.keys(s.board).length +
        " left · " +
        (expedition.flow ? expedition.rows + " rows" : expedition.supply + " feeds");
    $("goalMeter").style.width = 100 * expedition.progress + "%";
  }
  const shifting =
    !E.coreExpedition(s) &&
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
    remaining = Math.max(0, missBudget - s.shots);
  $("pressureText").textContent = finalFlow
    ? "Final clear · " + remaining + " misses"
    : expedition?.flow
      ? "Rows in " + expedition.shotsUntilFeed + " · " + remaining + " misses"
      : s.boss?.chunked
        ? remaining === 1
          ? "Next miss drops roof"
          : remaining + " misses to drop"
        : expedition?.supply
          ? "Rows in " + expedition.shotsUntilFeed + " · " + remaining + " misses"
          : s.mode === "intro"
            ? remaining === 1
              ? "Rows on next miss"
              : remaining + " misses left"
            : remaining === 1
              ? "Next miss: new rows"
              : remaining + " misses left";
  if (s.guardianPressureRules === 1 && s.boss?.chunked) {
    const left = E.guardianPressureLimit(s) - (s.boss.pressure || 0);
    $("pressureText").textContent =
      left === 1
        ? "Surge next · " + remaining + " misses"
        : "Surge in " + left + " · " + remaining + " misses";
  }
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
  incoming.hidden = !!s.boss?.chunked || E.fixedFeed(s);
  incoming.dataset.imminent = String(remaining === 1 || expedition?.shotsUntilFeed === 1);
  incoming.title = finalFlow
    ? "No more incoming rows. Matches recover misses."
    : expedition?.flow
      ? expedition.rows + " incoming rows left"
      : s.boss?.chunked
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
    s.heroFeatRules === 1 ? heroFeats[s.hero].desc + " Fill your special meter faster." : "";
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
      s.cataclysm.mutations.length +
      " mutations"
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
  const intro = E.introLessons[s.wave - 1]?.hint || "Use your new powers.";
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
      (s.boss.stages ? "Stage " + s.boss.stage + "/" + s.boss.stages + " · " : "") +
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
              : w.name +
                " · " +
                (s.route
                  ? E.routes.find((x) => x.id === s.route)?.name || "Adventure"
                  : "Adventure");
  if (legend && !s.boss) {
    const chapter = E.journeyChapter(s);
    $("contextLine").textContent =
      chapter.name +
      " · " +
      s.boardTitle +
      (gate ? " · " + E.mechanisms.find((m) => m.id === gate.id).name : "");
    $("contextLine").title = chapter.lesson;
  } else $("contextLine").title = arcade && !s.boss ? E.arcadePlan(s).identity : "";
  if (objectiveView(s)) {
    $("contextLine").textContent = objectiveView(s).detail;
    $("contextLine").title = objectiveView(s).detail;
  }
  if (s.secondWind === "ready" && s.boss?.chunked)
    $("pressureText").textContent +=
      s.guardianPressureRules === 1 ? " · Second Wind" : " · Second Wind ready";
  A.setScene(
    s.boss ? "guardian-" + (s.boss.id || "thorn") : s.mode === "popocalypse" ? "popocalypse" : w.id
  );
  if (s.finaleRules === 1 && finalFlow) {
    $("goalName").textContent = "Leave " + TARGET + " bubbles or fewer.";
    $("goalCount").textContent = Object.keys(s.board).length + " left";
    $("pressureText").textContent =
      "Final clear · " + remaining + (remaining === 1 ? " miss" : " misses");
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
      s.phase !== "play" ? "" : s.encounterShots === 0 ? chapter.hint : promptText;
    if (s.wave === 4) {
      $("goalName").textContent = s.introFeedRemaining
        ? "Clear the incoming bubbles"
        : "Leave 12 bubbles or fewer.";
      $("goalCount").textContent =
        Object.keys(s.board).length + " bubbles · " + s.introFeedRemaining * 2 + " rows left";
      $("pressureText").textContent = s.introFeedRemaining
        ? "Next rows in " + Math.max(1, s.introFeedAt - s.encounterShots) + " shots"
        : "Final clear";
      $("incomingRows").hidden = s.introFeedRemaining === 0;
    }
    if (s.boss) {
      $("bossAttack").textContent =
        s.boss.countdown === 1
          ? "MATCH NOW · Stop vine surge"
          : "Vine surge in " + s.boss.countdown + " shots";
      $("bossObjective").textContent = "Clear the vines · " + Object.keys(s.board).length + " left";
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
function paintWardDamage(now) {
  if (!bossWardFX || reduced()) return;
  const t = (now - bossWardFX.at) / (700 * T.motionScale(profile.animationSpeed));
  if (t < 0 || t >= 1) return;
  ctx.save();
  ctx.lineCap = "round";
  for (const q of bossWardFX.cells) {
    const x = q.x + (E.W / 2 - q.x) * t,
      y = q.y * (1 - t);
    ctx.globalAlpha = (1 - t) * 0.8;
    ctx.strokeStyle = "#ffe1a0";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(q.x, q.y);
    ctx.quadraticCurveTo(x, y + 28, x, y);
    ctx.stroke();
    ctx.globalAlpha = 1 - t * 0.6;
    ctx.fillStyle = "#fff6da";
    ctx.beginPath();
    ctx.arc(x, y, 4 + 4 * (1 - t), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
function paintGuardianObjectives(offset, rowShift) {
  if (!objectiveView(s)) {
    delete canvas.dataset.guardianMarkers;
    return;
  }
  const marks = Object.values(s.board)
    .map((b) => ({ b, marker: objectiveMarker(s, b) }))
    .filter((v) => v.marker);
  if (canvas.dataset.guardianMarkers !== String(marks.length))
    canvas.dataset.guardianMarkers = String(marks.length);
  ctx.save();
  if (s.boss.countdown === 1 && !busy && !flight) {
    const attack = objectiveAttack(s);
    ctx.strokeStyle = "#fbbd8c";
    ctx.lineWidth = 1.6;
    ctx.setLineDash([3, 4]);
    for (const b of attack?.targets || []) {
      const q = E.center(b.r, b.c, offset);
      ctx.beginPath();
      ctx.arc(q.x, q.y - rowShift, E.R + 1, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }
  ctx.font = "bold 12px system-ui";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const { b, marker } of marks) {
    const q = E.center(b.r, b.c, offset),
      x = q.x + 10,
      y = q.y - rowShift - 10;
    ctx.fillStyle = "#192133";
    ctx.strokeStyle = marker.open ? "#baf3e5" : "#f4d18d";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = marker.open ? "#e2fff3" : "#fff1cd";
    ctx.fillText(marker.glyph, x, y + 0.5);
  }
  ctx.restore();
}
function paintGuardianWarning(now) {
  if (!s.boss || s.boss.countdown !== 1 || busy || flight || s.phase !== "play") return;
  const marked = guardianIntent(s)?.rule?.startsWith("marked");
  if (s.duelRules >= 2 && !marked) return;
  ctx.save();
  ctx.strokeStyle = marked ? "#fff282" : "#ffb97c";
  ctx.globalAlpha = reduced() ? 0.95 : 0.85 + 0.15 * Math.sin(now / 140);
  ctx.lineWidth = marked ? 4 : 2;
  ctx.setLineDash(marked ? [] : [4, 4]);
  for (const b of E.guardianTargets(s)) {
    const q = E.center(b.r, b.c, s.offset);
    ctx.beginPath();
    ctx.arc(q.x, q.y, 20, 0, Math.PI * 2);
    ctx.stroke();
    if (marked) {
      ctx.fillStyle = "#fff282";
      ctx.beginPath();
      ctx.moveTo(q.x - 6, q.y + 24);
      ctx.lineTo(q.x + 6, q.y + 24);
      ctx.lineTo(q.x, q.y + 17);
      ctx.fill();
    }
  }
  ctx.restore();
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
function paintHangingShields(offset, rowShift, now, motionOff) {
  if (!s.boss?.chunked) return;
  ctx.save();
  ctx.lineCap = "round";
  const colors = ["#f6d785", "#9fe4d9", "#c6b6ff"];
  for (const b of Object.values(s.board)) {
    if (!b.chunk) continue;
    const p = E.center(b.r, b.c, offset);
    p.y -= rowShift;
    ctx.strokeStyle = colors[b.chunk - 1];
    ctx.globalAlpha = 0.52;
    ctx.lineWidth = b.tether ? 8 : 5;
    for (const [r, c] of E.neighbors(b.r, b.c)) {
      const next = s.board[E.key(r, c)];
      if (!next || next.chunk !== b.chunk || r < b.r || (r === b.r && c <= b.c)) continue;
      const q = E.center(r, c, offset);
      q.y -= rowShift;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(q.x, q.y);
      ctx.stroke();
    }
    if (b.goal === "seals" || b.tether) {
      ctx.globalAlpha = b.goal === "seals" ? 0.78 : 0.55;
      ctx.lineWidth = b.goal === "seals" ? 2.8 : 1.8;
      ctx.beginPath();
      ctx.arc(
        p.x,
        p.y,
        E.R + 2 + (b.goal === "seals" && !motionOff ? Math.sin(now / 220) : 0),
        0,
        Math.PI * 2
      );
      ctx.stroke();
    }
  }
  ctx.restore();
}
function render(now = performance.now()) {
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
  paintHangingShields(offset, rowShift, now, motionOff);
  if (staticCells) {
    ctx.drawImage(staticBoard(offset), 0, 0, E.W, E.H);
    for (const b of Object.values(s.board)) {
      if (b.goal || b.anchorBonus || b.guardRole) {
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
      if (sx !== 1 || sy !== 1) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.scale(sx, sy);
        bubble(0, 0, b.color, r, 1, b.type || "normal");
        ctx.restore();
      } else bubble(p.x, p.y, b.color, r, 1, b.type || "normal");
      FX.paintGoal(ctx, b, p.x, p.y, r, now, motionOff);
    }
  ctx.restore();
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
      const age = (now - p.t) / p.duration;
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
      const desc =
        pickingHero(s) && read.kind === "match"
          ? heroAt(t.slot) === "ember"
            ? "Ember · Blast nearby bubbles"
            : "Volt · Chain through one color"
          : planned.length
            ? E.mechanisms.find((m) => m.id === planned[0].id)?.name
            : read.match >= 3 ||
                (s.expeditionTactics === 1 && s.hero === "pip" && read.match === 2 && t.banks)
              ? read.match +
                " match" +
                (read.drop >= 5 ? " · " + read.drop + " drop" : read.banks ? " · bank shot" : "")
              : read.kind === "special"
                ? ammoNames.get(s.armed) || "Special shot"
                : read.kind === "blocked"
                  ? "No space"
                  : "";
      if (desc) {
        ctx.save();
        ctx.textAlign = "center";
        ctx.font = "600 12px system-ui";
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#172033";
        ctx.strokeText(desc, E.OX, E.DANGER + 20);
        ctx.fillStyle = "#fff5de";
        ctx.fillText(desc, E.OX, E.DANGER + 20);
        ctx.restore();
      }
    }
  }
  if (!motionOff && !aim && !flight) {
    FX.paintImpactRipples(ctx, impactEvent, now);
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
      motion.hero,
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
    bubble(flight.x, flight.y, flight.color, 19);
    for (const echo of flight.echoes || []) {
      if (echo.waiting) continue;
      V.paintShotTrail(ctx, echo, motionOff);
      bubble(echo.x, echo.y, echo.color, 17, 0.94);
    }
  }
  paintNextAmmo(ctx, E.OX + 67, E.OY, s.next, profile.colorSymbols);
  if (!motionOff) {
    gateFX = gateFX.filter((h) => now - h.at < 720 * motionScale);
    for (const h of gateFX) {
      const age = (now - h.at) / (720 * motionScale);
      Adventure.paintGateBurst(ctx, h, age, true);
      Adventure.paintGateLinks(ctx, h, age, E.center, h.offset ?? s.offset);
    }
    paintBossAttack(now);
    paintWardDamage(now);
  }
  paintGuardianWarning(now);
  if (!aim && !flight && !motionOff) {
    if (!s.boss || arcade) paintSpectacle(ctx, motion.spectacle, now, motionOff, E.W);
  }
  if (callout && !aim && !flight && !motionOff)
    V.paintCallout(ctx, callout, (now - callout.at) / callout.duration, E.W, E.DANGER + 16);
  if (!motionOff && !aim && !flight && now - arrivalAt < 740 * motionScale)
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
function setTopClose(label, fn, ariaLabel) {
  const btn = $("modalClose");
  if (!btn) return;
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
    "expedition-draft",
    "expedition-result",
    "expedition-victory",
    "camp-settings",
    "guardian-help",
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
  const step = $("phaseStep");
  const showStep =
    playing &&
    s &&
    ["draft", "relic", "route", "shop", "mystery", "mutation", "won", "lost"].includes(s.phase) &&
    [
      "GUARDIAN DEFEATED",
      "BOARD CLEARED",
      "LEVEL CLEARED",
      "OBJECTIVE COMPLETE",
      "CROSSROADS",
      "RELIC DISCOVERED",
      "WANDERING MERCHANT",
      "ENCHANTED DETOUR",
      "VICTORY",
      "RUN ENDED",
    ].includes(tag);
  step.hidden = !showStep;
  step.textContent = showStep ? T.phaseLabel(s) : "";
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
    "expedition-draft",
    "expedition-result",
    "expedition-victory",
    "camp-settings",
    "guardian-help",
    "intro-draft",
    "intro-victory",
    "intro-loss"
  );
  $("storyCast").hidden = true;
  $("storyCast").replaceChildren();
}
function action(label, fn, cls = "secondary", disabled = false) {
  $("modalActions").append(button(label, null, fn, cls, disabled));
}
function pauseAction() {
  action("Save and return to camp", home);
}
function revealUpgrade(id) {
  const power = E.abilities.find((a) => a.id === id);
  if (s.progression?.earned.length) {
    const names = s.progression.earned.map((k) => E.abilities.find((a) => a.id === k)?.name);
    A.cue("evolve");
    showRibbon(
      s.progression.earned.some((k) => E.abilities.find((a) => a.id === k)?.desc.startsWith("Apex"))
        ? "Apex"
        : "Evolution",
      names.join(" + "),
      icon(V.iconFor(power))
    );
    return;
  }
  if (!power?.requires && !power?.legendary) return;
  A.cue("evolve");
  showRibbon(power.legendary ? "Legendary power" : "Evolution", power.name, icon(V.iconFor(power)));
}
function showRibbon(label, title, symbol) {
  $("powerRibbon")?.remove();
  const card = element("aside", undefined, "power-ribbon");
  card.id = "powerRibbon";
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
const coreUpgradeContext = {
  fire: "Matches hit two neighboring bubbles per level.",
  storm: "Matches hit one more bubble of that color per level.",
  bank: "Bank matches hit a neighbor and earn 25 points per level.",
  combo: "Every third straight match hits a low bubble per level.",
  void: "Match 5+ to hit two nearby bubbles per level.",
  familiar: "Every third straight match hits two low bubbles per level.",
  cinder: "Bank matches hit one low bubble per level.",
  chainlink: "Every third straight match hits two more of that color per level.",
  gravity: "Match 5+ to hit two low bubbles per level.",
  frost: "One extra miss per level, up to 4.",
  shell: "Strikes bypass armor, ice, chains and seals.",
  glacierstep: "Every third straight match removes one miss per level.",
  lullaby: "One extra miss per level.",
  treasure: "Each dropped bubble earns 5 extra points per level.",
  focus: "Each matched bubble earns 3 extra points per level.",
  precision: "Match exactly three for 18 points and 1 gold per level.",
  rebound: "Bank matches hit two more of that color per level.",
  goldleaf: "Drop 4+ to earn 3 gold and create two coins per level.",
  jackpot: "Match 6+ for 45 extra points per level.",
};
function upgradeText(a, run = s) {
  return powerDescription(a, run);
}
function powerDescription(a, s) {
  if (s.encounterRules) {
    const details = {
      absolutezero: "Each match lifts the board.",
      thundergod: "Matches hit up to 8 more bubbles of that color.",
      cosmiccircus: "Bank matches hit up to 12 low bubbles.",
      endlessnight: "Match 5 or more to hit up to 14 distant bubbles.",
      firefly: "A second match seeds lightning. Longer streaks strike charges.",
      blastsmith: "Triples plant a bomb if none remain. Bombs strike low bubbles.",
      magma: "Guardian matches hit armor, chains and seals.",
      darkmatter: "Large matches hit armor or cut supports above your shot.",
      glacierstep: "Every third match in a streak recovers misses or slows the board.",
      fire: s.firstPower
        ? "Hit two neighbors, plus one per extra level."
        : "Hit two neighbors. Extra levels spread on 5+ or every third match.",
      storm: "Arc to the same color. Banks or 5+ extend the chain per level.",
      glacier: "Triples and matches of 5+ sweep the row above. Large matches also lift.",
      icepick: "Pierce ice. Triples also strike ice or armor.",
      stormforge: "Bombs hit up to 6 nearby bubbles. Charges hit up to 6 of the same color.",
      eclipse: "Match 5 or more to hit up to 4 extra bubbles around the group.",
      moonprism:
        "Every third shot adapts. Bank matches lift the board. Triples plant a prism opposite the shot.",
      starfall: "Banks clear low bubbles. Double banks also cut high supports.",
      precision: "Triples earn points and gold. They also hit wards in duels.",
      mint: "Earn gold on matches. Every third match in a duel grants rainbow ammo.",
      patron: "Earn gold on clears. Gain piercing ammo on the first guardian match.",
      inferno: "Match 5+ or make a third straight match to blast the outer ring.",
      tempest:
        s.rulesVersion >= 2
          ? "Match at least 5, or bank a match after another match, to hit one bubble of each other color."
          : "Bank or match 5+ to hit one bubble of every other color.",
      firestorm:
        s.rulesVersion >= 2
          ? "Hit up to 7 nearby bubbles on matches of 5 or more and on every match from the third in a streak."
          : "Every second straight match spreads a blast around the cleared group.",
      victory: "Breaking wards recovers misses. Defeat the guardian for bonus points.",
      goldenempire: "Drop 4+ for rainbow ammo. Clears earn gold and points.",
      supercell:
        "Hit three low bubbles in guardian fights. Every third straight match delays the attack.",
      solarflare: "Large matches blast the outer ring. Bombs also hit distant bubbles.",
      pinballnova:
        "Bank matches hit up to 3 in the row. Double banks also hit up to 5 of that color.",
      blackstar: "Large matches break armor and hit high supports. Drop 4+ for a bomb.",
      wildgrove:
        "Matches in the first 3 shots hit a low bubble. Every third match in a streak hits up to 3 high bubbles.",
      treasureplanet: "Earn 12 gold per match. Guardian matches also grant rainbow ammo.",
      supernova: "Large matches blast the outer ring. Bombs clear six more neighbors.",
      legend_nova: "Every fourth straight match blasts the impact area.",
      wintercrown:
        "Breaking shells hits both adjacent columns. Matches of 5 or more lift the board. Slowdown bonuses give up to 2 extra misses in total.",
    };
    if (details[a.id]) return details[a.id];
  }
  if (s.styleRules === 1) {
    if (a.id === "flare") return "Match 5+ to hit one bubble up each diagonal per level.";
    if (a.id === "trickster")
      return "The shot after a bank match and every sixth shot adapt to the color they touch.";
    if (a.id === "prospect")
      return "Matches hit coins. Match gold to create a coin if none remain.";
    if (a.id === "deepfreeze")
      return "Adds to your miss allowance. Slowdown bonuses share a cap of 2 extra misses.";
  }
  if (s.openingRules === 1) {
    if (a.id === "focus")
      return "Exact triples hit one extra bubble above the match per level. Matched bubbles score more.";
    if (a.id === "treasure")
      return "Drops score more. Every three bubbles dropped together earn 1 gold per level.";
    if (a.id === "jackpot") return "Match 6+ for 45 bonus points and one coin bubble per level.";
  }
  if (s.streamRules === 1) {
    if (a.id === "bounty")
      return "Start the guardian fight with 10 extra gold and a bomb per level.";
    if (a.id === "lullaby")
      return "One extra shot between row pairs per level. After the last pair, one extra miss per level.";
    if (a.id === "combo")
      return "Every third straight match hits one low bubble per level, starting in that lane.";
  }
  if (E.flowExpedition(s)) {
    if (a.id === "anchor")
      return "Drop 4+ to slow incoming rows or lift the board in a guardian fight.";
    if (a.id === "windward")
      return "Bank matches slow incoming rows or lift the board in a guardian fight.";
    if (a.id === "coolhead")
      return s.signatureUnlocked
        ? "Misses slow incoming rows and charge your special."
        : "Misses slow incoming rows.";
  }
  return coreUpgradeContext[a.id] || a.desc;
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
  const r = s.relicReforging,
    next = E.relics.find((a) => a.id === r?.offer);
  if (!next || !s.relics.some((id) => E.canReforgeRelic(s, id))) return;
  modal("FORGE", "Relic Reforging", "Swap one common relic for a new one.");
  $("choices").append(
    element("h3", "Receive: " + next.name),
    element("p", relicText(next, false), "note")
  );
  for (const id of s.relics.filter((id) => E.canReforgeRelic(s, id))) {
    const old = E.relics.find((a) => a.id === id);
    $("choices").append(
      decorated(
        button(
          "Replace " + old.name,
          old.desc,
          () => {
            if (E.reforgeRelic(s, id)) {
              save();
              showPhase();
            }
          },
          "choice"
        ),
        V.iconFor(old)
      )
    );
  }
  action("Back to upgrades", showPhase, "primary");
}
function showCoreDraft() {
  if (s.opening) {
    const hero = E.heroes.find((h) => h.id === s.hero);
    const next =
      s.wave === lastBoard(s)
        ? "The Thorn Warden awaits."
        : s.wave === 1
          ? "Next up, new rows enter from above."
          : "Keep matching to build Frenzy.";
    modal(
      hero.name.toUpperCase() + " · STAGE " + s.wave + " CLEARED",
      s.wave === 1 ? "Choose a power" : "Upgrade your build",
      next
    );
    $("overlay").classList.add("expedition-dialog", "expedition-draft");
    for (const id of s.offers) {
      const a = E.abilities.find((v) => v.id === id),
        rank = s.build[id] || 0;
      const detail =
        s.wave === 1
          ? id === "fire" && rank
            ? "Every match ignites three nearby bubbles."
            : introPowerCopy[id].detail
          : upgradeText(a);
      const card = decorated(
        button(
          a.name + (rank ? " · Lv " + (rank + 1) : ""),
          detail,
          () => {
            if (E.choose(s, id)) {
              A.cue("draft");
              selectAction();
              revealUpgrade(id);
            }
          },
          "choice expedition-upgrade"
        ),
        V.iconFor(a)
      );
      card.dataset.upgrade = id;
      $("choices").append(card);
    }
    pauseAction();
    return;
  }
  const summary = E.expeditionSummary(s),
    last = summary.completed.at(-1),
    next = s.wave + 1;
  modal(
    "STAGE " + s.wave + " CLEARED",
    next === 5 ? "Final upgrade" : "Choose an upgrade",
    next === 5
      ? "Pick one power before the guardian."
      : s.checkpointRelics?.length
        ? "Pick one upgrade or relic."
        : ""
  );
  $("overlay").classList.add("expedition-dialog", "expedition-draft");
  if (last?.finishGold !== undefined)
    $("choices").append(
      element(
        "p",
        (last.finishGold === TARGET ? "Perfect clear · " : "") +
          "+" +
          (last.finishGold + (last.extraGold || 0)) +
          " gold · " +
          s.gold +
          "g total",
        "finish-award"
      )
    );
  if (last)
    $("choices").append(
      summaryMetrics([
        ["Points", "+" + last.score.toLocaleString()],
        ["Shots", last.shots],
        ["Cleared", last.bubbles],
      ])
    );
  if (s.last?.prize)
    strategyCard("Elite reward", E.abilities.find((a) => a.id === s.last.prize).name + " +1");
  if (s.last?.eliteRelic)
    $("choices").append(
      element("p", "Elite relic: " + E.relics.find((r) => r.id === s.last.eliteRelic)?.name, "note")
    );
  const context = element("div", undefined, "expedition-context"),
    planned = E.guardians.flat().find((g) => g.id === s.plannedGuardian);
  context.append(
    element(
      "strong",
      next === 5 ? "Next: " + (planned?.name || "Guardian fight") : "Next: Stage " + next + "/5"
    )
  );
  if (next < 5 && planned) context.append(element("small", "Guardian: " + planned.name));
  $("choices").append(context);
  // Keep preview/confirm for inventory tools that act on the selected card.
  const direct =
    s.styleRules === 1 && !s.forgeDraft && !s.checkpointRelics?.length && !s.relicReforging?.offer;
  let selected = null;
  const cards = [];
  let banishButton = null,
    keepButton = null;
  const updateTools = () => {
    if (banishButton) banishButton.disabled = !selected || !E.canBanishUpgrade(s, selected);
    if (keepButton) keepButton.disabled = !selected || !E.canKeepUpgrade(s, selected);
  };
  const commit = () => {
    if (
      selected &&
      s.phase === "draft" &&
      (s.offers.includes(selected) ? E.choose(s, selected) : E.chooseCheckpointRelic(s, selected))
    ) {
      A.cue("draft");
      selectAction();
      revealUpgrade(selected);
    }
  };
  const confirm = button("Choose an upgrade", null, commit, "primary expedition-confirm", true);
  for (const [i, id] of s.offers.entries()) {
    const a = E.abilities.find((x) => x.id === id),
      old = s.build[id] || 0,
      detail = upgradeText(a),
      fam = G.familyOf(id);
    const b = decorated(
      button(
        a.name + " · " + (old ? "Lv " + old + " → " + (old + 1) : "New"),
        detail,
        () => {
          selected = id;
          if (direct) {
            commit();
            return;
          }
          for (const card of cards)
            card.setAttribute("aria-pressed", String(card.dataset.upgrade === id));
          confirm.disabled = false;
          confirm.querySelector("strong").textContent = "Confirm " + a.name;
          updateTools();
        },
        "choice expedition-upgrade" + (a.legendary ? " legendary" : a.requires ? " evolved" : "")
      ),
      V.iconFor(a)
    );
    b.dataset.upgrade = id;
    if (fam) b.dataset.family = fam.id;
    b.setAttribute("aria-pressed", "false");
    const roleLabel = a.legendary
      ? "LEGENDARY"
      : a.requires
        ? "COMBO"
        : fam
          ? fam.name.toUpperCase()
          : s.progression?.deep
            ? Techniques.rarity(a).toUpperCase()
            : ["OFFENSE", "CONTROL", "TACTICS"][i] || "UPGRADE";
    b.append(element("small", roleLabel, "upgrade-role"));
    const sparks = E.synergyPreview(s, id);
    const link = sparks.length
      ? "✦ Unlocks " + sparks.join(" + ")
      : !s.firstPower &&
        s.progression &&
        ((s.progression.mastery && rankTip(id)) || E.buildHint(s, id));
    if (link) b.append(element("small", link, "upgrade-context"));
    if (s.forgeDraft?.reserved?.from === s.wave && s.forgeDraft.reserved.id === id) {
      b.disabled = true;
      b.append(element("small", "Pinned for next stage", "upgrade-context"));
    }
    cards.push(b);
    $("choices").append(b);
  }
  if (s.fate && !s.firstPower && !s.opening && s.offers.length) {
    const spicyId = E.overchargeOffer(s);
    const spicyPower = spicyId && E.abilities.find((x) => x.id === spicyId);
    if (spicyPower) {
      const spicySparks = E.synergyPreview(s, spicyId);
      const spicy = decorated(
        button(
          "Overcharge " + spicyPower.name + " · +10% ◈",
          (spicySparks.length ? "✦ Unlocks " + spicySparks.join(" + ") + " · " : "") +
            "+1 ammo · Harder next stage",
          () => {
            if (E.chooseOvercharged(s, spicyId)) {
              A.cue("evolve");
              selectAction();
              revealUpgrade(spicyId);
            }
          },
          "choice expedition-upgrade risk-choice"
        ),
        V.iconFor(spicyPower)
      );
      spicy.dataset.kind = "risk";
      spicy.append(
        element(
          "small",
          spicySparks.length ? "BONUS RISK · COMBO · +10% ◈" : "BONUS RISK · +10% ◈",
          "upgrade-role"
        )
      );
      $("choices").append(spicy);
    }
  }
  for (const id of s.checkpointRelics || []) {
    const r = E.relics.find((x) => x.id === id);
    if (!r) continue;
    const b = decorated(
      button(
        r.name + " · Relic",
        relicText(r, false),
        () => {
          selected = id;
          for (const card of cards)
            card.setAttribute("aria-pressed", String(card.dataset.upgrade === id));
          confirm.disabled = false;
          confirm.querySelector("strong").textContent = "Confirm " + r.name;
          updateTools();
        },
        "choice expedition-upgrade relic-choice"
      ),
      V.iconFor(r)
    );
    b.dataset.upgrade = id;
    b.dataset.kind = "relic";
    b.setAttribute("aria-pressed", "false");
    b.append(element("small", r.guardian ? "GUARDIAN RELIC" : "RELIC ALTAR", "upgrade-role"));
    cards.push(b);
    $("choices").append(b);
  }
  if (s.progression && !s.firstPower) {
    const guide = button(
      "Build guide",
      pathSummary(s),
      () => buildGuide(showCoreDraft),
      "secondary path-guide"
    );
    $("choices").append(guide);
  }
  // Keep upgrade cards right at the top.
  if (s.openingRules === 1) $("choices").prepend(...cards);
  if (direct) {
    for (const card of cards) card.removeAttribute("aria-pressed");
    if (s.firstPower || s.secondTrip) context.remove();
    $("choices").querySelector(".finish-award")?.remove();
    $("choices").querySelector(".expedition-metrics")?.remove();
  } else $("modalActions").append(confirm);
  const tool = s.forgeDraft;
  if (tool) {
    const kept = tool.reserved;
    if (kept && [kept.from, kept.until].includes(s.wave))
      $("choices").append(
        element(
          "p",
          (kept.from === s.wave ? "Pinned for next stage: " : "Pinned power ready: ") +
            (E.abilities.find((a) => a.id === kept.id)?.name || kept.id),
          "note"
        )
      );
    if (tool.notice?.wave === s.wave) $("choices").append(element("p", tool.notice.text, "note"));
    if (tool.banishLeft) {
      banishButton = button(
        "Banish selected (1 left)",
        null,
        () => {
          if (selected && E.banishUpgrade(s, selected)) {
            save();
            showPhase();
          }
        },
        "secondary",
        true
      );
      $("modalActions").append(banishButton);
    }
    if (tool.keepLeft && s.wave < 4) {
      keepButton = button(
        "Pin for next stage",
        null,
        () => {
          if (selected && E.keepUpgrade(s, selected)) {
            save();
            showPhase();
          }
        },
        "secondary",
        true
      );
      $("modalActions").append(keepButton);
    }
  }
  if (s.relics.some((id) => E.canReforgeRelic(s, id))) action("Reforge a relic", showRelicReforge);
  if (next === 5 && s.reserveChamber === "ready")
    $("choices").append(element("p", "Guardian bonus ready: +1 Piercing & +1 Rainbow.", "note"));
  if (s.firstPower) {
    pauseAction();
    return;
  }
  if (s.rerolls)
    action("Reroll (" + s.rerolls + " left)", () => {
      if (E.reroll(s)) {
        save();
        showPhase();
      }
    });
  else if (E.canSpendGold(s))
    action("Reroll upgrades · " + E.rerollPrice(s) + "g", () => {
      if (E.spendGold(s)) {
        save();
        showPhase();
      }
    });
  pauseAction();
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
  $("phaseStep").hidden = true;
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
      c = seal.getContext("2d"),
      id = s.boss?.id,
      w = E.worldOf(s).id;
    const draw = (now) => {
      if (!seal.isConnected) return;
      paintVictorySeal(c, w, id, 440, 126, now, now - at, reduced());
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
          (contract.earned ? "Fulfilled: +" + contract.reward + " moonstones" : "Not fulfilled"),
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
      strategyCard(r.name, r.desc, details);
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
        "Unlock Field Kit · " + kit.cost + " ◈",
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
  $("phaseStep").hidden = true;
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
  $("phaseStep").hidden = true;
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
  if (s.phase === "draft" && E.coreExpedition(s)) {
    showCoreDraft();
    return;
  }
  if (s.phase === "draft") {
    modal(
      s.last?.bossDefeated
        ? "GUARDIAN DEFEATED"
        : s.goal?.kind !== "clear"
          ? "OBJECTIVE COMPLETE"
          : "LEVEL CLEARED",
      s.checkpointRelics?.length ? "Choose one reward" : "Choose an upgrade",
      s.mode === "intro"
        ? "Pick an upgrade for the next two boards."
        : s.draftRemaining > 1
          ? s.draftRemaining + " power picks remaining · Choose an upgrade."
          : "Pick one upgrade."
    );
    for (const id of s.offers) {
      const a = E.abilities.find((x) => x.id === id);
      $("choices").append(
        decorated(
          button(
            a.name +
              (a.legendary
                ? " · LEGENDARY"
                : a.requires
                  ? a.apex
                    ? " · APEX"
                    : " · EVOLUTION"
                  : " · Level " + ((s.build[id] || 0) + 1)),
            a.desc,
            () => {
              if (E.choose(s, id)) {
                A.cue(a.legendary ? "legend" : "draft");
                selectAction();
                revealUpgrade(id);
              }
            },
            "choice" + (a.legendary ? " legendary" : a.requires ? " evolved" : "")
          ),
          V.iconFor(a)
        )
      );
    }
    for (const id of s.checkpointRelics || []) {
      const r = E.relics.find((a) => a.id === id);
      if (r)
        $("choices").append(
          decorated(
            button(
              r.name + " · RELIC",
              r.desc,
              () => {
                if (E.chooseCheckpointRelic(s, id)) {
                  A.cue("draft");
                  selectAction();
                }
              },
              "choice legendary"
            ),
            V.iconFor(r)
          )
        );
    }
    if (s.rerolls)
      action("Reroll (" + s.rerolls + " left)", () => {
        if (E.reroll(s)) {
          save();
          showPhase();
        }
      });
    pauseAction();
    return;
  }
  if (s.phase === "mutation") {
    modal("REALITY FRACTURE", "Choose a mutation", "Keep this mutation for the rest of the run.");
    for (const id of s.cataclysm.offers) {
      const m = E.mutations.find((x) => x.id === id);
      $("choices").append(
        decorated(
          button(
            m.name,
            m.desc,
            () => {
              if (E.chooseMutation(s, id)) {
                A.cue("legend");
                selectAction();
              }
            },
            "choice legendary"
          ),
          "prism"
        )
      );
    }
    pauseAction();
    return;
  }
  if (s.phase === "route") {
    modal(
      "STAGE " + s.wave,
      s.progression ? "Choose your route" : "Choose a detour",
      s.gold + " gold",
      "world-" + E.worldOf(s).id
    );
    $("choices").append(makeJourneyMap(s.routeHistory, s.wave, 5));
    if (s.progression) routeSummary();
    const fork = element("div", undefined, "route-fork");
    $("choices").append(fork);
    for (const id of s.routeOffers) {
      const r = E.routes.find((x) => x.id === id);
      fork.append(
        decorated(
          button(
            r.name,
            s.progression ? routeText(r) : r.desc,
            () => {
              if (E.chooseRoute(s, id)) selectAction();
            },
            "choice route-" + id
          ),
          id === "mystery" ? "star" : V.iconFor(r)
        )
      );
    }
    if (s.openingRules === 1) $("choices").prepend(fork);
    pauseAction();
    return;
  }
  if (s.phase === "mystery") {
    const m = E.currentMystery(s);
    modal("ENCHANTED DETOUR", m.name, m.desc);
    $("choices").append(merchantPicture(s.world));
    for (const a of m.options)
      $("choices").append(
        decorated(
          button(
            a.name,
            a.desc,
            () => {
              if (E.chooseMystery(s, a.id)) {
                A.cue("draft");
                selectAction();
              }
            },
            "choice"
          ),
          a.relic ? "relic" : "prism"
        )
      );
    pauseAction();
    return;
  }
  if (s.phase === "relic") {
    modal("RELIC DISCOVERED", "Choose a relic", "Relics last for the rest of this run.");
    for (const id of s.relicOffers) {
      const r = E.relics.find((x) => x.id === id);
      $("choices").append(
        decorated(
          button(
            r.name,
            relicText(r, false),
            () => {
              if (E.chooseRelic(s, id)) {
                A.cue("draft");
                selectAction();
              }
            },
            "choice"
          ),
          V.iconFor(r)
        )
      );
    }
    pauseAction();
    return;
  }
  if (s.phase === "shop" && s.route === "workshop") {
    modal("WORKSHOP", "Upgrade a combo power", "Pick one free level.");
    merchantStock();
    return;
  }
  if (s.phase === "shop") {
    modal("MERCHANT", Adventure.merchantNames[s.world] + "\u0027s shop", s.gold + " gold");
    $("choices").append(merchantPicture(s.world));
    if (s.progression) {
      merchantStock();
      return;
    }
    s.shop.forEach((item, i) => {
      const v = (item.kind === "relic" ? E.relics : E.abilities).find((x) => x.id === item.id);
      $("choices").append(
        decorated(
          button(
            v.name + " · " + (item.sold ? "Sold" : item.cost + " gold"),
            v.desc,
            () => {
              if (E.buy(s, i)) {
                save();
                sync();
                A.cue("click");
                showPhase();
              }
            },
            "choice",
            item.sold || s.gold < item.cost
          ),
          V.iconFor(v)
        )
      );
    });
    action(
      "Continue adventure",
      () => {
        if (E.leaveShop(s)) selectAction();
      },
      "primary"
    );
    pauseAction();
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
        (won ? s.wave : s.wave - 1) +
        " boards cleared · " +
        s.bossWins +
        " guardians" +
        (daily
          ? " · Daily best " + profile.daily[s.day]?.score
          : " · +" + (s.paid || 0) + " moonstones"),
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
    if (s.routes) $("choices").append(makeJourneyMap(s.routeHistory, s.wave, 5));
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
function showAlchemistBench(from = null) {
  if (busy || s.phase !== "play" || s.armed || s.alchemistBench !== "ready") return;
  modal(
    "FORGE",
    "Alchemist’s Bench",
    from
      ? "Choose one special bubble to receive. This will consume two " +
          E.ammoTypes.find((a) => a.id === from).name +
          " bubbles."
      : "Trade two identical special bubbles for one of another type. Once per Adventure."
  );
  for (const a of E.ammoTypes) {
    if (from) {
      if (E.canTransmuteAmmo(s, from, a.id))
        $("choices").append(
          button(
            "Exchange for " + a.name,
            a.desc,
            () => {
              if (E.transmuteAmmo(s, from, a.id)) {
                save();
                sync();
                showAmmo();
              }
            },
            "choice"
          )
        );
    } else if (E.ammoTypes.some((b) => E.canTransmuteAmmo(s, a.id, b.id)))
      $("choices").append(
        button(
          "Use 2 " + a.name,
          "You have " + s.ammo[a.id],
          () => showAlchemistBench(a.id),
          "choice"
        )
      );
  }
  action(
    from ? "Back to exchange" : "Back to ammo",
    from ? () => showAlchemistBench() : showAmmo,
    "primary"
  );
}
function showAmmo() {
  if (busy || s.phase !== "play" || s.armed) return;
  modal(
    "SPECIAL AMMO",
    "Choose your next shot",
    s.guardianAmmoRules === 1 && objectiveView(s)
      ? "Save specials for key shots. Large regular clears can earn more ammo."
      : "Special shots are consumed when armed."
  );
  for (const am of E.ammoTypes) {
    $("choices").append(
      decorated(
        button(
          am.name + " ×" + (s.ammo[am.id] || 0),
          am.desc,
          () => {
            if (E.arm(s, am.id)) {
              save();
              close();
              sync();
              render();
            }
          },
          "choice",
          !s.ammo[am.id]
        ),
        { rainbow: "prism", pierce: "storm", bomb: "fire", split: "bank", homing: "route" }[am.id]
      )
    );
  }
  if (s.alchemistBench === "ready")
    action(
      "Alchemist’s Bench",
      () => showAlchemistBench(),
      "secondary",
      !E.ammoTypes.some((a) => E.ammoTypes.some((b) => E.canTransmuteAmmo(s, a.id, b.id)))
    );
  action("Cancel", close);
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
    if (Shop.configured) {
      const shopBtn = element("button", undefined, "toggle settings-link");
      shopBtn.type = "button";
      shopBtn.append(element("strong", "Royal cloaks"), element("span", "›"));
      shopBtn.onclick = () => {
        A.unlock();
        showCosmeticShop();
      };
      $("choices").append(shopBtn);
    }
  }
}
function showCosmeticShop() {
  modal("COSTUMES", "Royal cloaks", "Cosmetic only. Equip in Heroes.");
  const msg = element("p", "", "note");
  $("choices").append(msg);
  let inFlight = false;
  const run = (fn) => async () => {
    if (inFlight) return;
    inFlight = true;
    try {
      await fn();
      save();
    } catch (e) {
      msg.textContent = "Unavailable or canceled. No reward granted.";
    } finally {
      inFlight = false;
    }
  };
  if (Shop.configured) {
    action(
      "Browse store offers",
      run(async () => {
        const offers = await Shop.offerings();
        if (!offers.length) msg.textContent = "No offers available.";
        for (const offer of offers)
          $("choices").append(
            button(
              offer.title + " · " + offer.price,
              "Royal costume entitlement",
              run(async () => {
                if (await Shop.purchase(offer.id)) {
                  profile.royalCloaks = true;
                  msg.textContent = "Royal cloaks unlocked.";
                } else msg.textContent = "Purchase not verified.";
              }),
              "choice"
            )
          );
      })
    );
    action(
      "Restore purchases",
      run(async () => {
        profile.royalCloaks = await Shop.restore();
        msg.textContent = profile.royalCloaks ? "Royal cloaks restored." : "No active entitlement.";
      })
    );
  } else msg.textContent = "Native paid store is not configured in this build.";
  action("Back", showSettings);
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
function restoreProgress(raw) {
  const value = prepareSave(raw);
  if (!confirm("Replace local progress?\n" + describeSave(value))) return "Canceled.";
  const error = saves.write(value, true);
  if (error) throw Error(error);
  profile = value.profile;
  s = value.run;
  A.configure(profile);
  refreshMotion();
  home();
}
function showCloud() {
  modal(
    "SAVE TRANSFER",
    "Keep your progress",
    "Export an encrypted backup or use a configured HTTPS sync server. Transfers are explicit; restoring replaces the local save."
  );
  try {
    const backups = saves.backups();
    if (backups.length) $("choices").append(element("h3", "Local recovery"));
    for (const backup of backups)
      $("choices").append(
        button(
          backup.beforeRestore ? "Undo last restore" : "Restore snapshot",
          describeSave(backup),
          () => {
            try {
              restoreProgress(backup);
            } catch (error) {
              msg.textContent = error.message;
            }
          }
        )
      );
  } catch {
    $("choices").append(element("p", "Recovery storage unavailable."));
  }
  const endpoint = element("input"),
    code = element("input");
  endpoint.type = "url";
  endpoint.placeholder = "HTTPS sync server URL";
  endpoint.value = store.get("pop-cloud-url", "");
  code.type = "text";
  code.placeholder = "Recovery code";
  code.value = store.get("pop-cloud-code", "");
  code.autocomplete = "off";
  const msg = element("p", "", "note"),
    confirmBox = element("div", "", "cloud-confirm");
  confirmBox.hidden = true;
  $("choices").append(
    endpoint,
    code,
    msg,
    confirmBox,
    button(
      "Generate recovery code",
      null,
      () => {
        code.value = C.newCode();
      },
      "secondary"
    )
  );
  const askCloudOverwrite = (revision) =>
    new Promise((resolve) => {
      confirmBox.replaceChildren();
      confirmBox.hidden = false;
      const finish = (ok) => {
        confirmBox.hidden = true;
        confirmBox.replaceChildren();
        resolve(ok);
      };
      confirmBox.append(
        element("p", "Replace cloud revision " + revision + " with this local save?", "note"),
        button("Replace revision " + revision, null, () => finish(true), "primary"),
        button("Keep cloud save", null, () => finish(false), "secondary")
      );
    });
  const report = (fn) => async () => {
    confirmBox.hidden = true;
    confirmBox.replaceChildren();
    try {
      const result = await fn();
      msg.textContent = result || "Done.";
    } catch (e) {
      msg.textContent = e.message || "Transfer failed.";
    }
  };
  function settings() {
    store.set("pop-cloud-url", endpoint.value.trim());
    store.set("pop-cloud-code", code.value.trim());
  }
  action(
    "Export encrypted backup",
    report(async () => {
      const envelope = await C.encryptSave({ profile, run: s, savedAt: Date.now() }, code.value);
      const b = new Blob([JSON.stringify(envelope)], { type: "application/json" }),
        link = document.createElement("a");
      link.href = URL.createObjectURL(b);
      link.download = "pop-legends-backup.json";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      settings();
      return "Encrypted backup exported. Keep the recovery code separately.";
    })
  );
  const input = element("input");
  input.type = "file";
  input.accept = ".json,application/json";
  $("choices").append(input);
  action(
    "Restore backup file",
    report(async () => {
      const file = input.files[0];
      if (!file || file.size > 2000000) throw Error("Choose a valid backup under 2 MB.");
      const value = await C.decryptSave(JSON.parse(await file.text()), code.value);
      const canceled = restoreProgress(value);
      if (!canceled) settings();
      return canceled;
    })
  );
  action(
    "Upload encrypted cloud save",
    report(async () => {
      settings();
      const result = await C.upload(
        endpoint.value,
        code.value,
        { profile, run: s, savedAt: Date.now() },
        { confirmOverwrite: askCloudOverwrite }
      );
      return "Cloud revision " + result.revision + " saved.";
    })
  );
  action(
    "Restore cloud save",
    report(async () => {
      const value = await C.download(endpoint.value, code.value);
      const canceled = restoreProgress(value);
      if (!canceled) settings();
      return canceled;
    })
  );
  action("Back", showSettings);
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
  for (const [id, n] of Object.entries(s.build)) {
    const a = E.abilities.find((x) => x.id === id);
    if (a && n)
      $("choices").append(
        element("p", a.name + " " + n + ". " + (E.coreExpedition(s) ? upgradeText(a) : a.desc))
      );
  }
  if (s.cataclysm) {
    $("choices").append(element("h3", "Reality mutations"));
    for (const id of s.cataclysm.mutations) {
      const m = E.mutations.find((a) => a.id === id);
      $("choices").append(element("p", m.name + ". " + m.desc));
    }
    $("choices").append(
      element(
        "p",
        s.cataclysm.eruptions +
          " eruptions · Largest volley " +
          s.cataclysm.largestVolley +
          " · Largest cascade " +
          s.cataclysm.chainRecord
      )
    );
  }
  if (s.routes) action("Adventure map", showJourney);
  if (s.progression) action("Build guide", () => buildGuide(showBuild));
  const gate = (s.mechanisms || []).find((m) => !m.used);
  if (gate)
    $("choices").append(element("p", E.mechanisms.find((m) => m.id === gate.id).desc, "note"));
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
  for (const id of s.relics) {
    const a = E.relics.find((x) => x.id === id);
    if (a) $("choices").append(element("p", "◈ " + a.name + ". " + relicText(a)));
  }
}
function merchantPicture(world) {
  const img = element("img", undefined, "merchant-picture");
  img.src = Adventure.merchantArt(world);
  img.alt = Adventure.merchantNames[world] || "";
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
          ? "Stage"
          : E.routes.find((r) => r.id === n.id)?.name || "Trail";
    node.append(
      element("span", Adventure.routeSymbols[n.id] || "✦", "journey-gem"),
      element("small", n.wave + " · " + name)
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
  $("choices").append(makeJourneyMap(s.routeHistory, s.wave, 5));
  if (E.legendExpedition(s)) {
    for (let i = 1; i <= 5; i++) {
      const chapter = E.journeyChapter(s, i);
      $("choices").append(
        element(
          "p",
          (i === s.wave ? "▶ " : "") + i + ". " + chapter.name + " · " + chapter.description,
          "note"
        )
      );
    }
  }
  for (const r of s.routeHistory || [])
    if (r.choice)
      $("choices").append(element("p", "Encounter " + r.wave + ": " + r.choice, "note"));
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
    info.append(makeJourneyMap(s.routeHistory, s.wave, 5));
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
    r.score.toLocaleString() + " points · " + r.clears + " cleared · " + r.bosses + " guardians"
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
      .map(
        (x) => [E.abilities, E.relics, E.ammoTypes].flat().find((a) => a.id === x.id)?.name || x.id
      );
    strategyCard(
      [G.paths[r.hero]?.[r.heroPath]?.[0], "Ascension " + r.ascension].filter(Boolean).join(" · "),
      log.join(" → ") || "No upgrades logged"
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
      (r.heroFeats || 0) + " feats · " + (r.duelCounters || 0) + " guardian counters",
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
          (r.contract.earned ? "+" + r.contract.reward + " moonstones" : "Not fulfilled"),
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
      entry.append(icon(V.iconFor(a)), element("b", a.name + " " + n), element("small", a.desc));
      $("choices").append(entry);
    }
  }
  for (const id of r.relics || []) {
    const a = E.relics.find((v) => v.id === id);
    if (a) {
      const entry = element("div", undefined, "entry");
      entry.append(icon(V.iconFor(a)), element("b", a.name), element("small", a.desc));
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
    if (!p.fall) {
      const tier = magnitude(result.removed.length),
        scale = T.motionScale(profile.animationSpeed);
      p.t = now + Math.min((40 + tier * 24) * scale, Math.max(0, p.t - now));
      p.duration = (205 + tier * 28) * scale;
    } else {
      p.t =
        now +
        Math.min(
          80,
          Math.max(0, p.t - now) +
            (p.groupPivot ? Math.round(Math.abs(p.groupPivot.x - E.OX) / 12) : 0)
        );
      p.duration = Math.min(
        p.duration,
        (620 + 45 * magnitude(result.removed.length)) * T.motionScale(profile.animationSpeed)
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
  bossWardFX = result?.wardDamage
    ? {
        at: now,
        cells: result.removed
          .filter((b) => b.goal === "seals")
          .map((b) => E.center(b.r, b.c, previous.offset)),
      }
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
        signature: !!result?.signature,
        color: shot.color,
        at: now,
      }
    : null;
  reactionFX = (result?.reactions || []).slice(0, 40).map((e) => ({
    ...e,
    ...E.center(e.r, e.c, previous.offset),
    at: now + Math.min(220, (e.depth || 0) * 62) * T.motionScale(profile.animationSpeed),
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
    : result?.counter
      ? {
          title: "ATTACK INTERRUPTED",
          subtitle:
            result.counter.name +
            " countered" +
            (result.guardianSurge ? " · Surge still advances" : "") +
            (result.guardianObjective?.progress ? " · " + result.guardianObjective.event : ""),
          kind: "epic",
        }
      : result?.guardianObjective?.progress &&
          !result.coreExposed &&
          !result.bossDefeated &&
          !result.secondWind
        ? {
            title: result.guardianObjective.event,
            subtitle: result.wardDamage
              ? result.wardDamage + " ward" + (result.wardDamage === 1 ? "" : "s") + " broken"
              : "Guardian vulnerability opened",
            kind: "gold",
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
            : result?.coreExposed
              ? { title: "CORE EXPOSED", subtitle: "Hanging shields destroyed", kind: "epic" }
              : result?.secondWind
                ? {
                    title: "SECOND WIND",
                    subtitle: "Ceiling lifted · Used this Adventure",
                    kind: "gold",
                  }
                : result?.ceilingDrop
                  ? { title: "Ceiling drops", subtitle: "Make a match to recover", kind: "danger" }
                  : result?.rowArrival
                    ? {
                        title: "New rows",
                        subtitle:
                          result.rowArrival.count +
                          " bubbles added" +
                          (result.rowArrival.ceilingAdvance ? " · ceiling advances" : ""),
                        kind: "danger",
                      }
                    : result?.wardDamage && !result?.stageCleared && !result?.bossDefeated
                      ? {
                          title:
                            result.wardDamage +
                            " ward" +
                            (result.wardDamage === 1 ? "" : "s") +
                            " broken",
                          subtitle: "Guardian shield damaged",
                          kind: "gold",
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
  if (result?.formationShift && !result?.attack && !result?.stageCleared)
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
  if (result?.guardianSurge) {
    promptText =
      s.guardianPressureRules === 1
        ? "Guardian surge! Crack or break a ward to reset pressure."
        : "Guardian surge! Break jewels or counter attacks to stop it.";
    bossPulse = now;
    A.cue("boss", 0.8, { guardian: previous.boss?.id, world: E.worldOf(s).id });
  }
  if (result?.pressureLoss) promptText = "Out of misses in the final clear";
  if (result?.heroFeat) promptText = heroFeats[result.heroFeat].name + " · " + promptText;
  if (result?.counter) {
    promptText = "Countered " + result.counter.name + " · " + promptText;
    A.cue("counter", 1, { guardian: previous.boss?.id });
  }
  if (result?.guardianObjective) {
    promptText = result.guardianObjective.event + " · " + promptText;
    if (!result.counter && !result.wardDamage) A.cue("ward", 1, { guardian: previous.boss?.id });
  }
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
$("playerProfile").onclick = () => chooseTab("heroes");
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
  else if (!playing && lastDay !== day()) {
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

if (damage && saved) storageNotice(saveNotice || "Recovered an earlier save.");
