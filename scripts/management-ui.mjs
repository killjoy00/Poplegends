import { mkdir } from "node:fs/promises";
await mkdir("ui-preview", { recursive: true });
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
const server = spawn(process.execPath, ["scripts/serve.mjs"], {
  env: { ...process.env, PORT: "3071" },
});
const browser = await chromium.launch({ headless: true });
try {
  for (const [width, height, mode] of [
    [320, 568, "fresh"],
    [375, 667, "early"],
    [390, 844, "established"],
    [430, 932, "max"],
    [820, 1180, "max"],
    [1024, 768, "established"],
  ]) {
    const p = await browser.newPage({
      viewport: { width, height },
      hasTouch: true,
      isMobile: true,
      reducedMotion: width === 320 ? "reduce" : "no-preference",
    });
    p.setDefaultTimeout(15000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto("http://127.0.0.1:3071");
    await p.evaluate(async (mode) => {
      const E = await import("./engine.mjs"),
        P = await import("./profile.mjs");
      const max = mode === "max",
        advanced = max || mode === "established";
      const profile = P.normalize({
        welcomeSeen: true,
        introDone: true,
        coins: advanced ? 20000 : mode === "fresh" ? 0 : 20,
      });
      if (advanced) {
        profile.unlockedHeroes = E.heroes.map((h) => h.id);
        profile.signatureHeroes = profile.unlockedHeroes;
        for (const id of profile.unlockedHeroes) {
          profile.heroXP[id] = max ? 1120 : 500;
          profile.campaigns[id] = { completed: true, best: 27890 };
          profile.costumes[id].push("verdant");
          profile.investments[id] = max ? 5 : 2;
        }
        if (max) {
          profile.forgeUnlocks = P.forgeCapabilities.map((c) => c.id);
          for (const u of E.perks) profile.upgrades[u.id] = u.max;
          profile.heroQuestClaims = E.heroes.flatMap((h) =>
            P.heroQuests(profile, h.id).map((q) => q.id)
          );
        }
      }
      localStorage.setItem("pop-save-v3", JSON.stringify({ profile, run: null }));
    }, mode);
    await p.reload();
    const click = (s) => p.locator(s).click(),
      saved = () => p.evaluate(() => JSON.parse(localStorage.getItem("pop-save-v3")).profile);
    async function check(name) {
      await p.evaluate(() => document.fonts.ready);
      const state = await p.evaluate(() => {
        const el = document.querySelector(".ledger"),
          rect = el.getBoundingClientRect();
        return [
          el.scrollWidth - el.clientWidth,
          rect.bottom - document.querySelector("#tabs").getBoundingClientRect().top,
          document.documentElement.scrollWidth - innerWidth,
          ...[...document.querySelectorAll(".management-tabs button,.blueprint-link")].map(
            (b) => b.scrollWidth - b.clientWidth
          ),
        ];
      });
      assert.ok(Math.max(...state) <= 1, name + " " + width + " " + state);
      await p.screenshot({ path: "ui-preview/management-" + width + name + ".png" });
    }
    await click('#tabs [data-tab="heroes"]');
    await check("Heroes");
    if (height <= 740)
      await p
        .locator(".portrait-pick")
        .last()
        .evaluate((el) => {
          if (
            el.getBoundingClientRect().bottom >
            document.querySelector("#tabs").getBoundingClientRect().top
          )
            throw Error("Roster obscured by navigation");
        });
    await p.evaluate(async () => {
      for (const file of [
        "icons",
        "ember",
        "arsenal",
        "alchemist",
        "treasury",
        "astrolabe",
        "sanctum",
      ]) {
        const image = new Image();
        image.src = "./art/camp/" + file + ".webp";
        await image.decode();
      }
    });
    if (mode === "fresh") {
      await click("#pick-moss");
      await check("Locked");
      await p.getByText("Recruit next", { exact: true }).click();
      assert.equal((await saved()).recruit, "moss");
      await click("#pick-ember");
    }
    for (const t of ["training", "story", "loadout"]) {
      await click("#manage-" + t);
      await check(t);
      assert.equal(await p.locator(".portrait-pick").count(), 8);
      if (t === "story" && ["max", "established"].includes(mode))
        assert.match(await p.locator(".ledger").innerText(), /Replay.*Lantern/);
      if (t === "training" && mode === "established") {
        await p.locator(".mastery-choice").last().click();
        assert.equal((await saved()).progress.paths.ember, 2);
      }
    }
    await p.locator("summary").filter({ hasText: "Launcher" }).click();
    await check("launch");
    if (mode === "established") {
      await click("#launcher-sunforge");
      assert.equal((await saved()).launcher, "sunforge");
      await click(".costume-link");
      await click("[data-look=verdant]");
      await p.getByRole("button", { name: "Equip", exact: true }).click();
      assert.equal((await saved()).equippedCostumes.ember, "verdant");
      await p.getByText("Back to hero").click();
    }
    await click('#tabs [data-tab="forge"]');
    for (const station of ["arsenal", "alchemist", "astrolabe", "treasury", "sanctum"]) {
      await click("#manage-" + station);
      await check(station);
      if (mode === "max") {
        assert.equal(await p.locator(".buy").count(), 0);
        const owned = p.locator(".owned");
        assert.ok(await owned.locator(".finished").first().isHidden());
        assert.ok(
          await p
            .locator(".blueprint-link")
            .evaluate(
              (el) =>
                el.getBoundingClientRect().bottom <=
                document.querySelector("#tabs").getBoundingClientRect().top
            )
        );
        await owned.locator("summary").click();
        assert.ok(await owned.locator(".finished").first().isVisible());
        await owned.locator("summary").click();
        assert.ok(await owned.locator(".finished").first().isHidden());
      }
      if (mode === "fresh") assert.equal(await p.locator(".buy:enabled").count(), 0);
      if (mode === "early" && station === "treasury") {
        assert.ok(await p.locator("#buy-fortune").isEnabled());
        await click("#buy-fortune");
        assert.equal((await saved()).coins, 2);
        assert.ok(await p.locator("#buy-fortune").isDisabled());
      }
      if (width === 390) {
        for (let n = 0; await p.locator(".buy").count(); n++) {
          assert.ok(n < 25);
          await p.locator(".buy").first().click();
        }
      }
      if (mode === "max" && station === "astrolabe") {
        await p.getByText("Manage Draft Seals").click();
        await p.locator("#choices button:enabled").first().click();
        assert.equal((await saved()).sealedPowers.length, 1);
        await p.locator("#modalActions button").click();
      }
      if (mode === "max" && station === "treasury") {
        await p.getByText("Choose contract").click();
        await p.locator("#choices button:enabled").first().click();
        assert.ok((await saved()).expeditionContract);
        await p.locator("#modalActions button").click();
      }
    }
    if (width === 390) {
      const profile = await saved();
      assert.equal(profile.forgeUnlocks.length, 13);
      assert.equal(
        Object.values(profile.upgrades).reduce((a, b) => a + b, 0),
        50
      );
    }
    assert.deepEqual(errors, []);
    console.log(width, mode, "passed");
    await p.close();
  }
} finally {
  await browser.close();
  server.kill();
}
