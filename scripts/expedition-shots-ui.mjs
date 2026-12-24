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
    progression: G.options(profile, "ember", 2),
  });
  while (run.phase === "play" && run.totalShots < 100) {
    const p = chooseShot(E, run, "tactical", () => 0.5);
    if (p.swap) E.swap(run);
    E.shoot(run, p.x, p.y);
  }
  assert.equal(run.phase, "draft");
  return { profile, run };
}

const url = "http://127.0.0.1:3098";
const server = spawn(process.execPath, ["scripts/serve.mjs"], {
  env: { ...process.env, PORT: "3098" },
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
    page.on("pageerror", (e) => errors.push(e.message));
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
    const extras = () => page.getByRole("button", { name: "Extras", exact: true }).tap();
    await extras();
    const check = page.getByRole("checkbox", {
      name: "Gold ring · 5 gold Match the gold ring in 5 shots to earn 15 gold.",
      exact: true,
    });
    assert.ok(
      await check.evaluate((el) => {
        const b = el.closest("label").getBoundingClientRect();
        return b.top >= 0 && b.bottom <= innerHeight;
      })
    );
    await check.check();
    await page.reload();
    await resume();
    await extras();
    await check.waitFor();
    assert.ok(await check.isChecked());
    await page.screenshot({ path: "ui-preview/stake-" + width + ".png" });
    await page.getByRole("button", { name: "Back", exact: true }).tap();
    await page.locator("#choices [data-upgrade]").first().tap();
    await page.waitForFunction(
      () => JSON.parse(localStorage.getItem("pop-save-v3")).run.wave === 2
    );
    const run = await page.evaluate(() => JSON.parse(localStorage.getItem("pop-save-v3")).run);
    assert.ok(run.ring.paid);
    if (run.phase === "route")
      await page
        .getByRole("button", { name: /Lantern Trail/i })
        .first()
        .tap();
    await page.waitForFunction(() => document.querySelector("#overlay").hidden);
    await page.waitForTimeout(500);
    assert.equal(await page.locator("#hint").innerText(), "Match the ring in 5 shots for 15 gold.");
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth + 1));
    await page.screenshot({ path: "ui-preview/ring-" + width + ".png" });
    const box = await page.locator("#canvas").boundingBox();
    await page.touchscreen.tap(box.x + box.width * 0.45, box.y + box.height * 0.31);
    await page.waitForFunction(
      (n) => JSON.parse(localStorage.getItem("pop-save-v3")).run.totalShots === n + 1,
      run.totalShots
    );
    assert.deepEqual(errors, []);
    console.log(width, "draft, reload, target and touch passed");
    await page.close();
  }
} finally {
  await browser?.close();
  server.kill();
}
