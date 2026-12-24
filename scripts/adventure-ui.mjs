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
    Object.assign(merchant.run.build, { bank: 1, focus: 1, treasure: 1, void: 1 });
    await page.evaluate(
      (data) => localStorage.setItem("pop-save-v3", JSON.stringify(data)),
      merchant
    );
    await page.reload();
    await resume();
    await page.locator(".route-shop").tap();
    const deals = async () => {
      await page.locator(".seg-tab").filter({ hasText: "More" }).tap();
      await page.getByRole("button", { name: "Risky deals", exact: true }).tap();
    };
    await deals();
    const pair = page.getByLabel("Powers to give up");
    const offer = E.shopTrades(await state()).find((t) => t.pair);
    const selected = offer.pairs.at(-1);
    await page.getByRole("button", { name: /Trade for Firewheel/ }).tap();
    await pair.selectOption({ index: offer.pairs.length - 1 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.screenshot({ path: "ui-preview/trade-" + width + ".png" });
    assert.ok(!(await state()).ascended);
    await page.getByRole("button", { name: /Confirm trade/ }).tap();
    assert.ok((await state()).ascended);
    const after = await state();
    for (const id of selected.ids) assert.ok(!after.build[id]);
    for (const id of offer.pair.filter((id) => !selected.ids.includes(id)))
      assert.ok(after.build[id]);
    const claw = page.getByRole("button", { name: /Obsidian claw/ });
    await deals();
    await claw.tap();
    assert.ok(!(await state()).curse);
    await page.getByRole("button", { name: "Take Obsidian claw", exact: true }).tap();
    assert.equal((await state()).curse, "claw");
    await page.reload();
    await resume();
    assert.equal((await state()).curse, "claw");
    assert.ok((await state()).ascended);
    assert.deepEqual(errors, []);
    console.log(width, "merchant exchange and curse passed");
    if (width === 820) {
      await page.evaluate(async () => {
        const { paintActor } = await import("/actors.mjs");
        const { heroes } = await import("/engine.mjs");
        const canvas = document.createElement("canvas");
        canvas.id = "actors";
        canvas.width = 520;
        canvas.height = 240;
        canvas.style = "position:fixed;left:0;top:0;z-index:99999;background:#241d3c";
        document.body.append(canvas);
        const c = canvas.getContext("2d");
        for (const [i, h] of heroes.entries()) {
          const img = new Image();
          img.src = "/art/actors/" + h.id + ".webp";
          await img.decode();
          paintActor(
            c,
            img,
            null,
            h.id,
            65 + (i % 4) * 130,
            110 + Math.floor(i / 4) * 120,
            1600,
            false,
            { name: "idle", ascended: true }
          );
        }
      });
      await page.locator("#actors").screenshot({ path: "ui-preview/actors.png" });
    }
    await page.close();
  }
} finally {
  await browser?.close();
  server.kill();
}
