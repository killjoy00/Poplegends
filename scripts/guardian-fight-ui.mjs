// Real touches against all ten Guardians: do the move, read the help, reload and finish a fight.
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as P from "../public/profile.mjs";
import { guardianMoves } from "../public/guardian-moves.mjs";

const url = "http://127.0.0.1:3064",
  server = spawn(process.execPath, ["scripts/serve.mjs"], { env: { ...process.env, PORT: "3064" } }),
  errors = [];
let browser;

function fight(id) {
  const world = E.guardians.findIndex((pair) => pair.some((g) => g.id === id)),
    profile = P.normalize({ introDone: true, unlockedWorld: 4, hero: "ember", world, reduced: true, tapAim: false });
  profile.records.worlds.forEach((w) => (w.wins = 1));
  const run = E.start(41, "expedition", "ember", 0, world, P.adventureOptions(profile, { hero: "ember", world }));
  run.plannedGuardian = id;
  run.wave = 4 + Number(world > 0);
  run.phase = "draft";
  run.offers = ["focus"];
  assert.ok(E.choose(run, "focus") && E.prepareFight(run, "reserve"));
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
  await page.getByRole("button", { name: /Resume Adventure|Continue/ }).first().tap();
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
    return r.width > 0 && r.top >= 0 && r.left >= 0 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5;
  });
  assert.ok(ok, selector + " is off screen");
}
async function check(id, viewport) {
  const page = await open(fight(id), viewport);
  assert.equal(await page.locator("#boss").getAttribute("data-move"), "true", id);
  assert.ok(await page.evaluate(() => "guardianMarkers" in document.getElementById("canvas").dataset), id);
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
  const steps = page.locator("#choices").getByText(/^[123]\. /);
  assert.deepEqual(
    await steps.allInnerTexts(),
    guardianMoves[id].phases.map((text, i) => i + 1 + ". " + text)
  );
  await visible(page, "#modalActions .primary");
  await page.getByRole("button", { name: "Return to game", exact: true }).tap();
  await page.screenshot({ path: "ui-preview/fight-" + id + "-" + viewport.width + ".png" });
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
    if (await fetch(url).then((r) => r.ok, () => false)) break;
    await new Promise((r) => setTimeout(r, 100));
  }
  await mkdir("ui-preview", { recursive: true });
  browser = await chromium.launch();
  const ids = E.guardians.flat().map((g) => g.id);
  for (const viewport of [{ width: 390, height: 844 }, { width: 320, height: 568 }])
    for (const id of ids) await check(id, viewport);
  const shots = await finish("kraken");
  assert.deepEqual(errors, []);
  console.log("Guardian fights: all ten moves, help and reload passed. Kraken won in " + shots + " shots.");
} finally {
  await browser?.close();
  server.kill();
}
