import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { newCode, encryptSave, decryptSave, upload, download } from "../public/cloud-save.mjs";
import * as Shop from "../public/commerce.mjs";
import { createCloudSaveServer } from "../server/cloud-save.mjs";

test("encrypted saves round-trip and reject wrong keys", async () => {
  const code = newCode();
  const save = { profile: { coins: 19 }, run: null };
  const env = await encryptSave(save, code);
  assert.ok(!JSON.stringify(env).includes("coins"));
  assert.deepEqual(await decryptSave(env, code), save);
  await assert.rejects(() => decryptSave(env, newCode()));
});

test("default commerce is fail closed", async () => {
  assert.equal(Shop.configured, false);
  assert.deepEqual(await Shop.offerings(), []);
  await assert.rejects(() => Shop.purchase("royal"));
  await assert.rejects(() => Shop.restore());
});

test("cloud save server handles 204 CORS preflight, revisions, 413 limits, and confirmOverwrite callback", async () => {
  const dir = await mkdtemp(join(tmpdir(), "pop-cloud-"));
  const server = await createCloudSaveServer({
    dir,
    maxBytes: 4096,
    maxSaves: 2,
    rateLimitPerMin: 100,
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;
  try {
    const preflight = await fetch(`${base}/save/${"a".repeat(43)}`, { method: "OPTIONS" });
    assert.equal(preflight.status, 204);
    assert.equal(await preflight.text(), "");

    const code = newCode();
    const first = { profile: { coins: 12 }, run: null };
    const r1 = await upload(base, code, first);
    assert.equal(r1.revision, 1);
    assert.deepEqual(await download(base, code), first);

    const second = { profile: { coins: 45 }, run: null };
    await assert.rejects(
      () => upload(base, code, second, { confirmOverwrite: async () => false }),
      /Upload canceled/
    );
    assert.deepEqual(await download(base, code), first);

    let seenRevision = 0;
    const r2 = await upload(base, code, second, {
      confirmOverwrite: async (rev) => {
        seenRevision = rev;
        return true;
      },
    });
    assert.equal(seenRevision, 1);
    assert.equal(r2.revision, 2);
    assert.deepEqual(await download(base, code), second);

    const oversized = await fetch(`${base}/save/${"b".repeat(43)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: "x".repeat(5000),
    });
    assert.equal(oversized.status, 413);
  } finally {
    await new Promise((r) => server.close(r));
    await rm(dir, { recursive: true, force: true });
  }
});
