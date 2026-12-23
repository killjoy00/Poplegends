import { everyGuardian } from "./old-roster.mjs";
import test from "node:test";import assert from "node:assert/strict";import {readFile} from "node:fs/promises";import {painted,artPath} from "../public/art/painted-manifest.mjs";import {heroes,worlds,guardians} from "../public/engine.mjs";
test("every hero, guardian, world and feature has an offline painted asset",async()=>{const ids=[...heroes.map(h=>h.id),...worlds.map(w=>"world-"+w.id),...everyGuardian.map(g=>"boss-"+g.id),"hero-party","key-art","popocalypse","launcher-detail"];assert.equal(ids.length,28);assert.equal(Object.keys(painted).length,28);for(const id of ids){const p=artPath(id);assert.ok(p.endsWith(".webp"));const b=await readFile(new URL("../public/"+p.slice(2),import.meta.url));assert.equal(b.toString("ascii",0,4),"RIFF");assert.equal(b.toString("ascii",8,12),"WEBP");assert.equal(b.readUInt32LE(4)+8,b.length);assert.ok(b.length>1000);}});

import {createHash} from "node:crypto";
const revisedHeroHashes={
  "rook": "e6e01683dd4a05d2c35e8a7526a981b9b9e95360b2f0e1b9ec166b46a7c9a6fb",
  "tansy": "29d0224521429dacde1508f782b69be0567fb4b3f4233d216615884e9e03c87b",
  "ember": "0d19aedc6eed13009bab6cc889d44096057dbfc22ab84589c0ae83e0b4642ca0",
  "hero-party": "a1114ced32caeddaa53945fbe316fbb35c225ab4d37445f27d11b2b4c7fbdc6b",
  "lumi": "6dd92efe6beb20d9e472b5dc0a48ff0ba62b92d6a4cfe6b2527c0c0bfdc953ee",
  "moss": "5a4b482dceb2affe8fb81bcb3896ec37d0e599a5ba4112b79999a28aa211a2b8",
  "nyx": "d646d7b316c374335d0a853a2724aca4100764491de076ac09be69203e6f8499",
  "pip": "daf8779dbb06bd457d40ad0ad8acc73199d3f07d5be22b483daf35eab93a5405",
  "volt": "0ecd047bcde96b47b7ffad13ed33f0e05f37410ece12cf3f86a76a7252a3e102"
};
test("approved character portraits and party artwork are the exact bundled files",async()=>{for(const [id,expected] of Object.entries(revisedHeroHashes)){const file=await readFile(new URL("../public/"+artPath(id).slice(2),import.meta.url));assert.equal(createHash("sha256").update(file).digest("hex"),expected,id);}});
