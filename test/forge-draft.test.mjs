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

test("Relic Altar is an optional ordinary first-checkpoint reward, stable through reroll and resume",()=>{
 const s=E.start(71,"expedition","ember",0,0,{flowRules:1,formationRules:2,duelRules:4,forgeUnlocks:["relicaltar"]});
 assert.equal(s.relicAltar,"ready");s.phase="draft";s.rerolls=3;assert.ok(E.reroll(s));assert.equal(s.relicAltar,"offered");
 assert.equal(s.checkpointRelics.length,1);const id=s.checkpointRelics[0];assert.ok(E.relics.some(a=>a.id===id&&!a.guardian));
 const saved=E.migrate(JSON.parse(JSON.stringify(s)));assert.ok(E.reroll(saved));assert.deepEqual(saved.checkpointRelics,[id]);
 const declined=structuredClone(saved);assert.ok(E.choose(declined,declined.offers[0]));assert.equal(declined.wave,2);assert.ok(!declined.relics.includes(id));declined.phase="draft";assert.ok(E.reroll(declined));assert.deepEqual(declined.checkpointRelics,[]);
 assert.ok(E.chooseCheckpointRelic(saved,id));assert.equal(saved.wave,2);assert.ok(saved.relics.includes(id));assert.deepEqual(saved.checkpointRelics,[]);
});
test("Reserve Chamber delivers ammo once on guardian entry, survives save and respects caps",()=>{
 const s=E.start(71,"expedition","ember",0,0,{flowRules:1,formationRules:2,duelRules:4,forgeUnlocks:["reservechamber"]});
 assert.equal(s.reserveChamber,"ready");assert.equal(s.ammo.pierce||0,0);assert.equal(s.ammo.rainbow||0,0);
 s.phase="draft";s.wave=4;s.offers=["focus"];s.ammo.pierce=9;const saved=E.migrate(JSON.parse(JSON.stringify(s)));
 assert.ok(E.choose(saved,"focus"));assert.equal(saved.wave,5);assert.ok(saved.boss);assert.equal(saved.reserveChamber,"delivered");assert.equal(saved.ammo.pierce,9);assert.equal(saved.ammo.rainbow,1);
 assert.deepEqual(E.migrate(JSON.parse(JSON.stringify(saved))),saved);
 const plain=E.start(71,"expedition","ember",0,0,{flowRules:1,formationRules:2,duelRules:4});assert.equal(plain.reserveChamber,undefined);assert.equal(plain.relicAltar,undefined);
});
test("Both capabilities are explicit purchases and isolated from legacy and standardized modes",()=>{
 const unlocks=["relicaltar","reservechamber"],p=P.normalize({coins:175});
 for(const id of unlocks){assert.ok(P.buyCapability(p,id));assert.equal(P.buyCapability(p,id),false);}
 assert.equal(p.coins,0);assert.deepEqual(P.normalize(JSON.parse(JSON.stringify(p))).forgeUnlocks,unlocks);
 for(const mode of ["intro","daily","daily-modifier","popocalypse"])assert.deepEqual(E.start(71,mode,"ember",0,0,{forgeUnlocks:unlocks}),E.start(71,mode));
 for(const opts of [{campaign:true},{expeditionRules:2},{expeditionRules:3}]){const s=E.start(71,"expedition","ember",0,0,{...opts,forgeUnlocks:unlocks});assert.equal(s.relicAltar,undefined);assert.equal(s.reserveChamber,undefined);}
});
