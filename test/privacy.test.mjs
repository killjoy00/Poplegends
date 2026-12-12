import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {policy} from "../public/privacy.mjs";

test("offline privacy text matches the public policy and includes the support contact",async()=>{
  assert.equal(policy,(await readFile(new URL("../PRIVACY.md",import.meta.url),"utf8")).trim());
  assert.match(policy,/^# Pop Legends privacy policy\n\nEffective /);
  assert.ok(policy.includes("https://github.com/killjoy00/Poplegends/issues"));
});
