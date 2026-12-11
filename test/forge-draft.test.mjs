import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as P from "../public/profile.mjs";
const tools=["banishment","blueprintkeeper"];
function fixture(){const s=E.start(71,"expedition","ember",0,0,{flowRules:1,formationRules:2,duelRules:3,forgeUnlocks:tools});s.phase="draft";s.offers=["fire","frost","bank"];s.rerolls=3;return s;}
test("Banishment replaces exactly one offer, persists and filters later rerolls",()=>{
 const s=fixture(),before=s.offers.slice();assert.ok(E.canBanishUpgrade(s,"fire"));assert.ok(E.banishUpgrade(s,"fire"));assert.equal(s.offers.length,before.length);assert.deepEqual(s.offers.slice(1),before.slice(1));assert.ok(!s.offers.includes("fire"));assert.equal(s.forgeDraft.banishLeft,0);assert.equal(E.banishUpgrade(s,"frost"),false);
 const resumed=E.migrate(JSON.parse(JSON.stringify(s)));for(let i=0;i<3;i++){assert.ok(E.reroll(resumed));assert.ok(!resumed.offers.includes("fire"));}assert.deepEqual(resumed.forgeDraft.banished,["fire"]);
});
test("Blueprint Keeper reserves an unchosen power across save, stage advance and reroll",()=>{
 const s=fixture();assert.ok(E.keepUpgrade(s,"frost"));assert.equal(E.choose(s,"frost"),false);assert.equal(E.keepUpgrade(s,"bank"),false);assert.equal(E.banishUpgrade(s,"frost"),false);
 const saved=E.migrate(JSON.parse(JSON.stringify(s)));assert.ok(E.reroll(saved));assert.ok(!saved.offers.includes("frost"));assert.ok(E.choose(saved,saved.offers[0]));assert.equal(saved.wave,2);
 saved.phase="draft";assert.ok(E.reroll(saved));assert.ok(saved.offers.includes("frost"));assert.ok(E.reroll(saved));assert.ok(saved.offers.includes("frost"));assert.ok(E.choose(saved,"frost"));assert.equal(saved.forgeDraft.reserved,null);assert.equal(saved.build.frost,1);
});
test("Blueprint Keeper invalidation and final-checkpoint guard; tools do not leak into standard modes",()=>{
 const s=fixture();s.wave=4;assert.equal(E.keepUpgrade(s,"fire"),false);s.wave=1;assert.ok(E.keepUpgrade(s,"frost"));assert.ok(E.choose(s,"bank"));s.build.frost=1;s.phase="draft";assert.ok(E.reroll(s));assert.equal(s.forgeDraft.reserved,null);assert.match(s.forgeDraft.notice.text,/no longer eligible/);
 for(const mode of ["intro","daily","daily-modifier","popocalypse"])assert.deepEqual(E.start(71,mode,"ember",0,0,{forgeUnlocks:tools}),E.start(71,mode));
 assert.equal(E.start(71,"expedition","ember",0,0,{forgeUnlocks:tools,campaign:true}).forgeDraft,undefined);
 const p=P.normalize({coins:170});for(const id of tools){assert.ok(P.buyCapability(p,id));assert.equal(P.buyCapability(p,id),false);}assert.equal(p.coins,0);assert.deepEqual(P.normalize(JSON.parse(JSON.stringify(p))).forgeUnlocks,tools);
});
