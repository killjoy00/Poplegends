import test from "node:test";import assert from "node:assert/strict";import {readFile} from "node:fs/promises";import {painted,artPath} from "../public/art/painted-manifest.mjs";import {heroes,worlds,guardians} from "../public/engine.mjs";
test("every hero, guardian, world and feature has an offline painted asset",async()=>{const ids=[...heroes.filter(h=>painted[h.id]).map(h=>h.id),...worlds.map(w=>"world-"+w.id),...guardians.flat().map(g=>"boss-"+g.id),"hero-party","key-art","popocalypse","launcher-detail"];assert.equal(ids.length,25);assert.equal(Object.keys(painted).length,25);for(const id of ids){const p=artPath(id);assert.ok(p.endsWith(".webp"));const b=await readFile(new URL("../public/"+p.slice(2),import.meta.url));assert.equal(b.toString("ascii",0,4),"RIFF");assert.equal(b.toString("ascii",8,12),"WEBP");assert.equal(b.readUInt32LE(4)+8,b.length);assert.ok(b.length>1000);}});

import {createHash} from "node:crypto";
const revisedHeroHashes={
  "ember": "9388639a82febb03e890a66225f1a7b20ddbf41d0664c7137238c1459b91bd90",
  "hero-party": "a1114ced32caeddaa53945fbe316fbb35c225ab4d37445f27d11b2b4c7fbdc6b",
  "lumi": "58e04c81a1a35f9d27091af42b305a79ff3973894e1969a9ad8eae83eaf62f1d",
  "moss": "5a5148fa956cf0797a3b50e2f553efebdb86e928d2c32ab74a010ec2167ecc26",
  "nyx": "4cbacaa4c0376802099f54a51397003a29a9e3d02d3d681f8f8070d366c38307",
  "pip": "dea3f9c1395ab5175769b0c1481bd14c26f793ebdc647b8a3bd1c0c978699d1b",
  "volt": "b4a61cc0e1f5a83072dd1bd856b1e61aa959ff561ecb03235ef7f1ec6d1bda50"
};
test("approved character portraits and party artwork are the exact bundled files",async()=>{for(const [id,expected] of Object.entries(revisedHeroHashes)){const file=await readFile(new URL("../public/"+artPath(id).slice(2),import.meta.url));assert.equal(createHash("sha256").update(file).digest("hex"),expected,id);}});
