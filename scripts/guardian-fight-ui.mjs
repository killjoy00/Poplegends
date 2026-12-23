// Real touches against all ten Guardians: do the move, read the help, reload and finish a fight.
// Then does the same in every other mode.
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as P from "../public/profile.mjs";
import { firstOptions } from "../public/first-expedition.mjs";
import { guardianMoves } from "../public/guardian-moves.mjs";
import { advance, chooseShot } from "./balance-expedition.mjs";

const url = "http://127.0.0.1:3064",
  server = spawn(process.execPath, ["scripts/serve.mjs"], {
    env: { ...process.env, PORT: "3064" },
  }),
  errors = [];
let browser;

function fight(id) {
  const world = E.guardians.findIndex((pair) => pair.some((g) => g.id === id)),
    profile = P.normalize({
      introDone: true,
      unlockedWorld: 4,
      hero: "ember",
      world,
      reduced: true,
      tapAim: false,
    });
  profile.records.worlds.forEach((w) => (w.wins = 1));
  const run = E.start(
    41,
    "expedition",
    "ember",
    0,
    world,
    P.adventureOptions(profile, { hero: "ember", world })
  );
  run.plannedGuardian = id;
  run.wave = 4 + Number(world > 0);
  run.phase = "draft";
  run.offers = ["focus"];
  assert.ok(E.choose(run, "focus") && E.prepareFight(run, "reserve"));
  return { profile, run, savedAt: 1 };
}
// The first Guardian of every mode that isn't an ordinary Adventure.
const modes = {
  daily: () => E.daily("2026-01-01"),
  story: (p) =>
    E.start(
      5,
      "expedition",
      "rook",
      0,
      2,
      P.adventureOptions(p, { hero: "rook", world: 2, campaign: true })
    ),
  popocalypse: (p) =>
    E.start(5, "popocalypse", "ember", 0, 0, P.adventureOptions(p, { hero: "ember", world: 0 })),
  first: () => E.start(5, "expedition", "ember", 0, 0, firstOptions("grove")),
  tutorial: (p) => E.start(71, "intro", "ember", 0, 0, P.adventureOptions(p, { introRules: 2 })),
  "tutorial-preview": (p) =>
    E.start(71, "intro", "ember", 0, 0, P.adventureOptions(p, { introRules: 3 })),
};
function modeFight(name) {
  const profile = P.normalize({ introDone: true, unlockedWorld: 4, reduced: true, tapAim: false }),
    run = modes[name](profile);
  for (let i = 0; i < 400 && !(run.boss && run.phase === "play"); i++) {
    if (run.phase === "intro-next") E.continueIntro(run);
    else if (run.mode === "intro" && run.phase === "draft") E.choose(run, run.offers[0]);
    else if (run.phase !== "play") advance(E, run, "tactical", () => 0.5);
    else {
      const shot =
        (run.mode === "intro" && E.guide(run)) || chooseShot(E, run, "tactical", () => 0.5);
      if (shot.swap) E.swap(run);
      E.shoot(run, shot.x, shot.y);
    }
  }
  assert.ok(run.boss?.move, name + " never reached a new fight");
  return { profile, run, savedAt: 1 };
}
// The first shot that does the move, or else the biggest match.
function aim(s) {
  let best = null;
  for (const swap of [false, true]) {
    const t = swap ? { ...s, current: s.next, next: s.current } : s;
    for (let angle = -66; angle <= 66; angle += 1) {
      const x = E.OX + Math.tan((angle * Math.PI) / 180) * 70,
        y = E.OY - 70,
        path = E.trace(t, x, y);
      if (!path.slot) continue;
      const move = E.guardianMoveAim(t, path),
        score = Number(move) * 100 + E.inspectShot(t, path).match;
      if (!best || score > best.score) best = { x, y, swap, move, score };
    }
  }
  return best;
}
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("pop-save-v3")).run);
async function open(fixture, viewport) {
  const page = await browser.newPage({ viewport, isMobile: true, hasTouch: true });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript((v) => {
    if (!localStorage.getItem("pop-save-v3")) localStorage.setItem("pop-save-v3", v);
  }, JSON.stringify(fixture));
  await page.goto(url);
  await resume(page);
  return page;
}
async function resume(page) {
  const button = page.getByRole("button", { name: /^(Resume|Continue)/ }).first(),
    details = page.locator("#overlay").getByRole("button", { name: /^Resume/ }),
    chapter = page.locator("#overlay").getByRole("button", { name: "Begin chapter", exact: true });
  await button.tap();
  // Other modes show their details in Camp first, and stories open on a chapter card.
  for (let i = 0; i < 2; i++) {
    await page.waitForTimeout(150);
    if (await chapter.isVisible()) await chapter.tap();
    else if (await details.isVisible()) await details.tap();
  }
  await page.locator("#canvas").waitFor({ state: "visible" });
  await ready(page);
}
const ready = (page) =>
  page.waitForFunction(() => document.getElementById("game").dataset.shotState === "ready");
async function shoot(page, shot) {
  const before = await saved(page);
  const b = await page.locator("#canvas").boundingBox(),
    tap = (x, y) => page.touchscreen.tap(b.x + (x * b.width) / 360, b.y + (y * b.height) / 620);
  if (shot.swap) await tap(247, 575);
  await tap(shot.x, shot.y);
  await page.waitForFunction(
    (n) => JSON.parse(localStorage.getItem("pop-save-v3")).run?.totalShots !== n,
    before.totalShots
  );
}
async function visible(page, selector) {
  const ok = await page.locator(selector).evaluate((el) => {
    const r = el.getBoundingClientRect();
    return (
      r.width > 0 &&
      r.top >= 0 &&
      r.left >= 0 &&
      r.right <= innerWidth + 0.5 &&
      r.bottom <= innerHeight + 0.5
    );
  });
  assert.ok(ok, selector + " is off screen");
}
async function check(id, viewport, fixture = fight(id), name = id) {
  const page = await open(fixture, viewport),
    once = fixture.run.boss.stages === 1;
  assert.equal(await page.locator("#boss").getAttribute("data-move"), "true", id);
  assert.ok(
    await page.evaluate(() => "guardianMarkers" in document.getElementById("canvas").dataset),
    id
  );
  for (const part of ["#bossObjective", "#bossAttack"]) await visible(page, part);
  // The Roc needs a streak, so its move can take two shots.
  let hit = false;
  for (let i = 0; i < 8 && !hit; i++) {
    const shot = aim(await saved(page));
    await shoot(page, shot);
    hit = (await saved(page)).last.move.hit;
    await ready(page);
  }
  assert.ok(hit, id + " move never landed");
  assert.equal(await page.locator("#boss").getAttribute("data-stunned"), "true", id);
  const before = await saved(page);
  await page.locator("#boss").tap();
  const steps = page.locator("#choices").getByText(/^[123]\. /),
    phases = guardianMoves[id].phases;
  assert.deepEqual(
    await steps.allInnerTexts(),
    once ? [] : phases.map((text, i) => i + 1 + ". " + text)
  );
  if (once) {
    await page
      .locator("#choices")
      .getByText(phases[before.boss.move.phase - 1], { exact: true })
      .waitFor();
    assert.doesNotMatch(await page.locator("#bossName").innerText(), /\d\/\d/);
  }
  await visible(page, "#modalActions .primary");
  await page.getByRole("button", { name: "Return to game", exact: true }).tap();
  await page.screenshot({ path: "ui-preview/fight-" + name + "-" + viewport.width + ".png" });
  await page.reload();
  await resume(page);
  const after = await saved(page);
  assert.deepEqual(after.board, before.board);
  assert.deepEqual(after.boss.move, before.boss.move);
  await page.close();
}
async function finish(id) {
  const page = await open(fight(id), { width: 390, height: 844 });
  let run,
    shots = 0;
  const phases = new Set();
  while ((run = await saved(page)).phase === "play" && shots++ < 90) {
    phases.add(run.boss.stage);
    await ready(page);
    await shoot(page, aim(run));
  }
  assert.equal(run.phase, "won", id + " fight was not won");
  assert.deepEqual([...phases], [1, 2, 3]);
  await page.locator("#modalActions .primary").waitFor({ state: "visible" });
  await page.screenshot({ path: "ui-preview/fight-" + id + "-won.png" });
  await page.close();
  return shots;
}
try {
  for (let i = 0; i < 100; i++) {
    if (
      await fetch(url).then(
        (r) => r.ok,
        () => false
      )
    )
      break;
    await new Promise((r) => setTimeout(r, 100));
  }
  await mkdir("ui-preview", { recursive: true });
  browser = await chromium.launch();
  const ids = E.guardians.flat().map((g) => g.id);
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 320, height: 568 },
  ]) {
    for (const id of ids) await check(id, viewport);
    for (const name of Object.keys(modes)) {
      const fixture = modeFight(name);
      await check(fixture.run.boss.id, viewport, fixture, name);
    }
  }
  const shots = await finish("kraken");
  assert.deepEqual(errors, []);
  console.log(
    "Guardian fights: all ten moves, six other modes, help and reload passed. Kraken won in " +
      shots +
      " shots."
  );
} finally {
  await browser?.close();
  server.kill();
}
