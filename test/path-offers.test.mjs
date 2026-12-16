import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as P from "../public/profile.mjs";
import * as G from "../public/progression.mjs";
import {prepareSave} from "../public/vault.mjs";

function start(hero="moss",path=1,rank=1,tier=3){
 return E.start(1009,"expedition",hero,0,0,{
  routes:true,flowRules:1,formationRules:2,finaleRules:1,duelRules:4,guardianPlanRules:1,
  guardianFormationRules:1,heroDraftRules:1,guardianPressureRules:1,guardianAmmoRules:1,
  forgeUnlocks:["banishment","blueprintkeeper"],perks:{reroll:2},
  progression:{...G.options(P.normalize(),hero,0),tier,path,rank}
 });
}
function checkpoint(s){
 s.phase="play";s.flowCursor=s.flowReserve.length;s.feedRemaining=0;s.mechanisms=[];
 s.board=Object.fromEntries([3,4].map(c=>[E.key(0,c),{r:0,c,color:"rose",type:"normal"}]));
 s.current="rose";E.shoot(s,E.OX,E.OY-100);
 assert.equal(s.phase,"draft");
}
const reload=s=>prepareSave({profile:P.normalize(),run:s}).run;

test("each path can build three discipline ranks through four ordinary drafts",()=>{
 for(const {id,ability} of E.heroes)for(const path of [0,1])for(const rank of [0,4]){
  const s=start(id,path,rank),d=G.affinity(id,path);
  for(let i=1;i<=4;i++){
   const before=G.depth(s.build,d);
   checkpoint(s);
   assert.equal(G.depth(s.build,d),before);
   assert.equal(new Set(s.offers).size,rank===4?2:3);
   if(i<=2)assert.ok(s.offers.includes(ability));
   const pick=s.offers.find(k=>d.ids.includes(k));
   if(i===1)assert.ok(pick,id+" "+path);
   assert.ok(E.choose(s,pick||s.offers[0]));
  }
  assert.ok(G.depth(s.build,d)>=3,id+" "+path);
  assert.equal(s.progression.badge,undefined);
 }
});
test("an explicit recipe takes priority and the starter remains optional",()=>{
 const s=start();
 assert.ok(E.trackRecipe(s,"inferno"));checkpoint(s);
 assert.ok(s.offers.includes("fire"));
 const t=start();checkpoint(t);
 assert.ok(E.choose(t,"familiar"));checkpoint(t);
 assert.ok(E.choose(t,"familiar"));
 assert.equal(t.build.familiar,3);
 assert.equal(G.depth(t.build,G.affinity("moss",1)),0);
});
test("held upgrades, exclusions and resumed offers survive the path choice",()=>{
 const s=start("moss",1,4);
 checkpoint(s);
 const held=s.offers.find(k=>k!=="familiar");
 assert.ok(E.keepUpgrade(s,held));assert.ok(E.choose(s,"familiar"));
 const copy=reload(s);
 checkpoint(s);checkpoint(copy);
 assert.deepEqual(copy.offers,s.offers);assert.ok(copy.offers.includes(held));
 const t=start(),d=G.affinity("moss",1);
 checkpoint(t);
 const banned=t.offers.find(k=>d.ids.includes(k));
 assert.ok(E.banishUpgrade(t,banned));assert.ok(E.reroll(t));
 assert.ok(!t.offers.includes(banned));
 const u=start();u.progression.removed=[...d.ids];checkpoint(u);
 assert.ok(!u.offers.some(k=>d.ids.includes(k)));
});
test("legacy runs and heroes without a selected path keep the original offers and RNG",()=>{
 const s=start(),old=structuredClone(s);
 delete old.progression.pathDraft;
 const restored=reload(old);
 assert.equal(restored.progression.pathDraft,undefined);
 checkpoint(s);checkpoint(restored);checkpoint(old);
 assert.deepEqual(old.offers,restored.offers);
 assert.equal(old.rng,s.rng);
 assert.ok(!old.offers.some(k=>G.affinity("moss",1).ids.includes(k)));
 const fresh=start("ember",null,0,0);
 assert.equal(fresh.progression.pathDraft,undefined);
});
