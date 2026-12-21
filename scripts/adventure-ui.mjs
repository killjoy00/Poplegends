import { chromium } from "playwright";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as G from "../public/progression.mjs";
import * as P from "../public/profile.mjs";
import { chooseShot } from "./balance-expedition.mjs";
import { mkdir } from "node:fs/promises";

function checkpoint() {
  const profile = P.normalize();
  profile.welcomeSeen = profile.introDone = true;
  const run = E.start(323, "expedition", "ember", 0, 2, {
    rulesVersion: 2,
    shotRules: 1,
    adventureRules: 1,
    progression: G.options(profile, "ember", 2),
  });
  while (run.wave < 3 && run.totalShots < 150) {
    if (run.phase === "draft") {
      E.choose(run, run.offers[0]);
      continue;
    }
    if (run.phase === "route") {
      assert.ok(E.chooseRoute(run, "trail"));
      continue;
    }
    assert.equal(run.phase, "play");
    const p = chooseShot(E, run, "tactical", () => 0.5);
    if (p.swap) E.swap(run);
    E.shoot(run, p.x, p.y);
  }
  assert.ok(run.routeOffers.includes("vault"));
  return { profile, run };
}

const url = "http://127.0.0.1:3102";
const server = spawn(process.execPath, ["scripts/serve.mjs"], {
  env: { ...process.env, PORT: "3102" },
  stdio: "ignore",
});
let browser;
try {
  const initial = checkpoint();
  for (let attempt = 0; attempt < 100; attempt++) {
    if (
      await fetch(url).then(
        (r) => r.ok,
        () => false
      )
    )
      break;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  await mkdir("ui-preview", { recursive: true });
  browser = await chromium.launch();
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [820, 1180],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: true,
      hasTouch: true,
      reducedMotion: width === 390 ? "reduce" : "no-preference",
    });
    const errors = [];
    page.on("pageerror", (e) => (console.error(e), errors.push(e.message)));
    page.setDefaultTimeout(10000);
    await page.addInitScript((data) => {
      if (!localStorage.getItem("pop-save-v3"))
        localStorage.setItem("pop-save-v3", JSON.stringify(data));
    }, initial);
    await page.goto(url);
    const resume = async () => {
      await page.getByRole("button", { name: "Continue", exact: true }).tap();
      const detail = page.getByRole("button", { name: /Resume Adventure/ });
      if (await detail.isVisible()) await detail.tap();
    };
    await resume();
    await page.locator(".route-vault").tap();
    const state = () => page.evaluate(() => JSON.parse(localStorage.getItem("pop-save-v3")).run);
    for (let i = 0; i < 5; i++) {
      if (i === 2) {
        await page.reload();
        await resume();
      }
      await page.waitForFunction(
        () =>
          document.querySelector("#overlay").hidden &&
          document.querySelector("#game").dataset.shotState === "ready"
      );
      const run = await state();
      assert.equal(run.puzzle.left, 5 - i);
      if (!i) await page.screenshot({ path: "ui-preview/vault-" + width + ".png" });
      const hit = Object.values(run.board).find(
        (b) => b.color === run.current && b.feature !== "lock"
      );
      const target = E.center(hit.r, hit.c);
      const box = await page.locator("#canvas").boundingBox();
      await page.touchscreen.tap(
        box.x + (box.width * target.x) / 360,
        box.y + (box.width * target.y) / 360
      );
      await page.waitForFunction(
        (n) => JSON.parse(localStorage.getItem("pop-save-v3")).run.totalShots === n + 1,
        run.totalShots
      );
    }
    const end = await state();
    assert.ok(!end.puzzle);
    assert.equal(end.gold, initial.run.gold + 20);
    assert.deepEqual(end.board, initial.run.board);
    assert.deepEqual(errors, []);
    console.log(width, "vault touch, reload, payout and return passed");
    const merchant = structuredClone(initial);
    Object.assign(merchant.run.build, { bank: 1, focus: 1 });
    await page.evaluate(
      (data) => localStorage.setItem("pop-save-v3", JSON.stringify(data)),
      merchant
    );
    await page.reload();
    await resume();
    await page.locator(".route-shop").tap();
    await page.locator("summary").filter({ hasText: "Trades" }).tap();
    await page.getByRole("button", { name: /Trade for Firewheel/ }).tap();
    assert.ok(!(await state()).ascended);
    await page.getByRole("button", { name: /Confirm trade/ }).tap();
    assert.ok((await state()).ascended);
    const claw = page.getByRole("button", { name: /Obsidian claw/ });
    await claw.tap();
    await claw.tap();
    assert.equal((await state()).curse, "claw");
    await page.reload();
    await resume();
    assert.equal((await state()).curse, "claw");
    assert.ok((await state()).ascended);
    assert.deepEqual(errors, []);
    console.log(width, "merchant exchange and curse passed");
    await page.close();
  }
} finally {
  await browser?.close();
  server.kill();
}
