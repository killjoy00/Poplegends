import test from "node:test";import assert from "node:assert/strict";import * as E from "../public/engine.mjs";import * as P from "../public/profile.mjs";
test("legacy mastery and purchases survive normalization",()=>{const p=P.normalize({coins:100,mastery:2});assert.equal(p.upgrades.focus,2);assert.ok(P.unlock(p,"launcher","sunforge"));assert.equal(p.coins,65);assert.equal(P.unlock(p,"launcher","sunforge"),false);assert.ok(P.buyPerk(p,"fortune"));assert.equal(p.upgrades.fortune,1);});
test("settlement is idempotent; daily and intro cannot be farmed",()=>{const p=P.normalize();let s=E.start(1,"intro");s.phase="won";P.settle(p,s);assert.equal(p.coins,20);P.settle(p,s);assert.equal(p.coins,20);s=E.start(2,"intro");s.phase="won";P.settle(p,s);assert.equal(p.coins,20);const d=E.daily("2026-12-04");d.phase="won";d.score=123;P.settle(p,d);P.settle(p,d);assert.equal(p.daily[d.day].attempts,1);assert.equal(p.coins,20);});
test("expedition unlocks next world and awards mastery once",()=>{const p=P.normalize(),s=E.start(1);s.phase="won";s.score=500;s.clears=40;s.bossWins=2;s.build.inferno=1;s.relics=["suncoin"];P.settle(p,s);assert.equal(p.unlockedWorld,1);assert.equal(p.bosses,2);assert.ok(p.heroXP.ember>0);assert.ok(p.discovered.includes("inferno"));assert.ok(p.foundRelics.includes("suncoin"));const coins=p.coins;P.settle(p,s);assert.equal(p.coins,coins);});

test("signature mastery quest, automatic talents and costume rewards are independent per hero",()=>{const p=P.normalize({coins:100,heroXP:{ember:100}});assert.equal(p.signatureHeroes.includes("ember"),false);assert.equal(P.talents(p,"ember").power,1);assert.equal(p.coins,100);assert.equal(P.claimQuest(p,"lumi","lumi:initiate"),false);assert.ok(P.claimQuest(p,"ember","ember:initiate"));assert.equal(P.claimQuest(p,"ember","ember:initiate"),false);assert.ok(p.signatureHeroes.includes("ember"));assert.equal(p.coins,120);assert.equal(P.talents(p,"lumi").power,0);assert.ok(P.equipCostume(p,"ember","starlight"));assert.equal(p.equippedCostumes.ember,"starlight");assert.equal(P.equipCostume(p,"ember","royal"),false);assert.equal(P.equipCostume(p,"ember","festival"),false);p.heroStats.ember.feats=10;assert.ok(P.claimQuest(p,"ember","ember:specialist"));assert.ok(P.equipCostume(p,"ember","festival"));});
test("both daily rules share the date record and award no currency",()=>{const p=P.normalize(),s=E.daily("2026-12-05",true);s.phase="won";s.score=555;P.settle(p,s);P.settle(p,s);assert.equal(p.daily[s.day].attempts,1);assert.equal(p.daily[s.day].score,555);assert.equal(p.coins,0);});

test("Forge capabilities purchase once, preserve old profile and isolate normal expeditions",()=>{
 const p=P.normalize({coins:100,mastery:2,forgeUnlocks:[]});assert.equal(P.buyCapability(p,"unknown"),false);assert.ok(P.buyCapability(p,"secondwind"));assert.equal(p.coins,10);assert.equal(P.buyCapability(p,"secondwind"),false);
 const q=P.normalize(JSON.parse(JSON.stringify(p)));assert.deepEqual(q.forgeUnlocks,["secondwind"]);assert.equal(q.upgrades.focus,2);
 const opts={forgeUnlocks:q.forgeUnlocks};assert.equal(E.start(71,"expedition","ember",0,0,opts).secondWind,"ready");
 for(const mode of ["intro","daily","daily-modifier","popocalypse"])assert.deepEqual(E.start(71,mode,"ember",0,0,opts),E.start(71,mode));
 assert.equal(E.start(71,"expedition","ember",0,0,{...opts,campaign:true}).secondWind,undefined);
});
test("all admitted guardian rule versions credit counter receipts exactly once",()=>{
 for(const rules of [1,2,3]){const p=P.normalize(),s=E.start(1,"expedition","ember",0,0,{duelRules:rules===1?true:rules});s.phase="lost";s.duelCounters=4;assert.ok(P.settle(p,s));assert.equal(P.settle(p,s),null);assert.equal(p.heroStats.ember.counters,4);assert.equal(p.history[0].duelCounters,4);}
});

