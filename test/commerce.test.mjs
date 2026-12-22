import test from "node:test";
import assert from "node:assert/strict";
import * as Shop from "../public/commerce.mjs";

test("default commerce is fail closed", async () => {
  assert.equal(Shop.configured, false);
  assert.deepEqual(await Shop.offerings(), []);
  await assert.rejects(() => Shop.purchase("royal"));
  await assert.rejects(() => Shop.restore());
});
