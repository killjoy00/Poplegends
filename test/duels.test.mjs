import { oldGuardians } from "./old-roster.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as P from "../public/profile.mjs";
import {guardianIntent,countersIntent,duelDefinitions,heroFeats,earnedFeat} from "../public/duels.mjs";
import {heroPose,heroMotion,heroChoreography,createDirector} from "../public/actors.mjs";
import {articulatedPose,guardianChoreography,guardianAtlas,atlasTransforms} from "../public/art/painted-rigs.mjs";
function bossRun(world,seed=1,opts={duelRules:true}){const s=E.start(seed,"expedition","ember",0,world,opts);s.wave=4;s.phase="draft";s.offers=["focus"];assert.ok(E.choose(s,"focus"));return s;}
const sample={
 drop:n=>({dropped:n}),crack:n=>({cracked:n}),special:()=>({special:"bomb",matched:1}),match:n=>({matched:n}),direct:n=>({matched:n,banks:0}),ward:n=>({wardDamage:n}),bank:n=>({matched:3,banks:n}),streak:()=>({matched:3}),exact:n=>({matched:n}),colors:n=>({removed:E.COLORS.slice(0,n).map(color=>({color}))})
};
test("all ten guardian intents cover both phases, choose only live normal targets and do not mutate state",()=>{
 assert.deepEqual(Object.keys(duelDefinitions).sort(),oldGuardians.flat().map(g=>g.id).sort());
 const rules=new Set(),names=new Set();
 for(const [world,guards] of oldGuardians.entries())for(const g of guards){
  const seed=Array.from({length:128},(_,i)=>i+1).find(n=>bossRun(world,n).boss.id===g.id);
  assert.ok(seed,g.id+" seed");const s=bossRun(world,seed);
  for(const stage of [1,2]){s.boss.stage=stage;s.boss.countdown=1;const before=structuredClone(s),intent=guardianIntent(s);assert.equal(intent.id,g.id);assert.equal(intent.stage,stage);assert.equal(intent.due,true);assert.deepEqual(E.guardianTargets(s),intent.targets);assert.deepEqual(s,before);
   assert.ok(intent.targets.length>0);assert.equal(new Set(intent.targets.map(b=>E.key(b.r,b.c))).size,intent.targets.length);
   for(const b of intent.targets){const v=s.board[E.key(b.r,b.c)];assert.equal(v.type,"normal");assert.ok(!v.goal);}
   rules.add(intent.rule);names.add(intent.name);const r=sample[intent.rule](intent.threshold);
   assert.ok(countersIntent(intent,r,intent.threshold),g.id);assert.equal(countersIntent(intent,{matched:0},0),false);assert.equal(countersIntent({...intent,due:false},r,intent.threshold),false);
  }
 }
 assert.equal(rules.size,10);assert.equal(names.size,20);
});
function forgeFixture(){
 const s=bossRun(2);s.boss={...s.boss,...E.guardians[2][0],stage:1,phase:1,stages:2,arcade:true,chunked:true,countdown:1,attacks:0};
 s.board={"0:3":{r:0,c:3,color:"rose",type:"normal",chunk:2},"0:4":{r:0,c:4,color:"rose",type:"normal",chunk:2},"0:8":{r:0,c:8,color:"gold",type:"seal",goal:"seals",chunk:3}};
 s.current=s.next="rose";s.build={};s.mechanisms=[];s.goal={kind:"seals",target:1,done:0};s.offset=0;s.shots=0;s.streak=0;return s;
}
test("a real qualifying shot interrupts forge pressure; a miss permits the attack",()=>{
 const s=forgeFixture(),before=s.offset,result=E.shoot(s,180,90);
 assert.ok(result.matched>=3);assert.equal(result.banks,0);assert.equal(result.counter?.id,"forge");assert.equal(result.attack,"");assert.equal(s.boss.attacks,0);assert.equal(s.duelCounters,1);assert.equal(s.offset,before);assert.ok(s.boss.countdown>1);
 const miss=forgeFixture();miss.current=miss.next="mint";const r=E.shoot(miss,180,90);assert.equal(r.counter,undefined);assert.ok(r.attack);assert.equal(miss.boss.attacks,1);assert.ok(miss.offset>0);
});
test("new rules are opt-in, legacy runs and standard modes keep their original deterministic behavior",()=>{
 const old=E.start(19,"expedition");assert.equal(old.duelRules,undefined);assert.deepEqual(E.migrate(JSON.parse(JSON.stringify(old))),old);
 for(const mode of ["intro","daily","daily-modifier"]){const a=E.start(19,mode,"ember",0,0,{duelRules:true});assert.equal(a.duelRules,undefined);assert.equal(a.heroFeatRules,undefined);assert.equal(guardianIntent(a),null);assert.deepEqual(a,E.start(19,mode,"ember",0,0,{}));}
 const s=E.start(19,"expedition","ember",0,0,{duelRules:true});assert.equal(s.duelRules,1);assert.equal(s.heroFeatRules,1);assert.deepEqual(E.migrate(JSON.parse(JSON.stringify(s))),s);
 for(const rules of [2,3]){const a=E.start(19,"expedition","ember",0,0,{duelRules:true,expeditionRules:rules});assert.equal(a.duelRules,undefined);}
});
test("eight hero feats recognize real result evidence, not empty shots",()=>{
 const samples={ember:[{matched:3},{streak:3}],lumi:[{matched:3},{misses:1}],volt:[{matched:3,banks:1},{}],pip:[{matched:2,banks:1},{}],moss:[{dropped:3},{}],nyx:[{matched:5},{}],tansy:[{matched:3,projectiles:[{}, {source:"turret"}]},{}],rook:[{matched:3,banks:1,projectiles:[{}, {source:"ricochet"}]},{}]};
 assert.deepEqual(Object.keys(heroFeats).sort(),E.heroes.map(h=>h.id).sort());
 for(const [id,args] of Object.entries(samples)){assert.ok(earnedFeat(id,...args),id);assert.equal(earnedFeat(id,{matched:0,dropped:0},args[1]),false);}
 const s=forgeFixture();s.hero="lumi";s.shots=2;s.signatureUnlocked=true;s.energy=0;const r=E.shoot(s,180,90);assert.equal(r.heroFeat,"lumi");assert.equal(s.heroFeats,1);assert.equal(s.energy,2);
});
test("mastery feats settle once, retain old profile data and unlock distinct claims",()=>{
 const p=P.normalize({heroStats:{ember:{runs:8,clears:25}},heroXP:{ember:200}});
 assert.equal(p.heroStats.ember.runs,8);assert.equal(p.heroStats.ember.feats,0);
 const s=E.start(1,"expedition","ember",0,0,{duelRules:true});s.phase="lost";s.heroFeats=50;s.duelCounters=3;
 assert.ok(P.settle(p,s));assert.equal(P.settle(p,s),null);assert.equal(p.heroStats.ember.feats,50);assert.equal(p.heroStats.ember.counters,3);
 assert.ok(P.claimQuest(p,"ember","ember:specialist"));assert.equal(P.claimQuest(p,"ember","ember:specialist"),false);assert.ok(P.claimQuest(p,"ember","ember:virtuoso"));assert.equal(P.heroTitle(p,"ember"),heroFeats.ember.title);
 assert.equal(P.heroTitle(p,"lumi"),"");assert.equal(P.normalize(JSON.parse(JSON.stringify(p))).heroStats.ember.feats,50);
});
test("all characters have explicit action profiles; counter poses are separate and reduced motion stays static",()=>{
 assert.equal(Object.keys(heroMotion).length,8);assert.equal(Object.keys(heroChoreography).length,8);assert.equal(Object.keys(guardianChoreography).length,11);
 const poses=new Set();for(const h of E.heroes){const p=heroPose(h.id,{name:"shoot",progress:.4},900);poses.add(JSON.stringify(p));assert.ok(Object.values(p).filter(v=>typeof v==="number").every(Number.isFinite));assert.deepEqual(heroPose(h.id,{name:"cast",progress:.5},900,true),heroPose(h.id,null,0,true));}
 assert.equal(poses.size,8);
 for(const [id,rig] of Object.entries(guardianAtlas)){const q=articulatedPose(id,{name:"guardianCounter",progress:.5},600),attack=articulatedPose(id,{name:"guardianAttack",progress:.5},600);assert.notDeepEqual(q,attack);assert.ok(atlasTransforms(rig,q).every(j=>[j.angle,j.x,j.y].every(Number.isFinite)));assert.deepEqual(articulatedPose(id,{name:"guardianCounter",progress:.5},600,{reduced:true}),articulatedPose(id,null,0,{reduced:true}));}
 const d=createDirector();d.result(100,{matched:3,counter:{id:"forge"},heroFeat:"ember"},{hero:"ember",bossId:"forge"});assert.equal(d.frame(200).guardian.name,"guardianCounter");assert.equal(d.frame(200).hero.feat,"ember");assert.equal(d.frame(200,{reduced:true}).guardian,null);
});

test("new guardian rules show concrete marked targets, not impossible specialist counters",()=>{const s=forgeFixture();s.duelRules=2;s.boss.warningTargets=[{r:0,c:3}];const intent=guardianIntent(s);assert.equal(intent.rule,"marked");assert.equal(countersIntent(intent,{matched:3,removed:[{r:0,c:4}]}),false);s.perks.countercraft=2;s.offset=18;const r=E.shoot(s,180,90);assert.equal(r.counter?.id,"forge");assert.equal(r.attack,"");assert.equal(s.offset,6);const miss=forgeFixture();miss.duelRules=2;miss.current=miss.next="mint";miss.boss.warningTargets=[{r:0,c:3}];const result=E.shoot(miss,180,90);assert.equal(result.counter,undefined);assert.ok(result.attack);assert.ok(miss.offset>=37);});
test("three forge additions have real effects, never change standard modes or previously saved runs",()=>{const p=P.normalize({coins:500});for(const id of ["fieldkit","spark","countercraft"])assert.ok(P.buyPerk(p,id));const s=E.start(71,"expedition","ember",0,0,{perks:p.upgrades,signatureUnlocked:true,duelRules:2});assert.equal(s.ammo.bomb,1);assert.equal(s.energy,1);assert.equal(s.perks.countercraft,1);assert.equal(s.duelRules,2);assert.deepEqual(E.migrate(JSON.parse(JSON.stringify(s))),s);for(const mode of ["daily","intro","daily-modifier"]){const a=E.start(71,mode,"ember",0,0,{perks:p.upgrades,signatureUnlocked:true,duelRules:2});assert.deepEqual(a,E.start(71,mode,"ember",0,0,{}));}});

test("guardian surges punish stalling, reset on a successful counter, and leave legacy fights alone",()=>{for(const version of [1,2]){const state=forgeFixture();state.duelRules=version;state.boss.pressure=2;state.boss.countdown=4;state.current=state.next="mint";const result=E.shoot(state,180,90);assert.equal(Boolean(result.guardianSurge),version===2);assert.equal(state.offset,version===2?22:0);assert.equal(state.boss.pressure,version===2?0:2);}const counter=forgeFixture();counter.duelRules=2;counter.boss.pressure=2;counter.boss.warningTargets=[{r:0,c:3}];const result=E.shoot(counter,180,90);assert.ok(result.counter);assert.equal(counter.boss.pressure,0);assert.equal(result.guardianSurge,undefined);});


// Actual trajectory and target removal, with legacy and Daily isolation.
test("specialist counters demand the correct trajectory and marked removal",()=>{
 const marked=[{r:0,c:3}],removed=[{r:0,c:3}],wrong=[{r:0,c:4}];
 for(const [rule,threshold,banks] of [["marked-direct",1,0],["marked-bank",1,1],["marked-double-bank",2,2]]){
  const i={due:true,rule,threshold,targets:marked};
  assert.ok(countersIntent(i,{matched:3,banks,removed}));
  assert.equal(countersIntent(i,{matched:3,banks,removed:wrong}),false);
  assert.equal(countersIntent(i,{matched:3,banks:banks===0?1:0,removed}),false);
 }
 assert.ok(countersIntent({due:true,rule:"legal"},{projectiles:[{slot:[1,4]}]}));
 assert.equal(countersIntent({due:true,rule:"legal"},{projectiles:[{slot:null}]}),false);
});
test("Forge and Manta select deterministic reachable counters for both phases",()=>{
 for(const id of ["forge","manta"])for(const stage of [1,2]){
  const s=forgeFixture();s.duelRules=3;s.boss.id=id;s.boss.stage=stage;s.boss.phase=stage;
  E.prepareDuelWarning(s);const intent=guardianIntent(s);
  const before=structuredClone(s);E.prepareDuelWarning(s);assert.deepEqual(s,before);
  assert.equal(intent.rule==="marked-direct",id==="forge");if(id==="manta")assert.ok(["marked-bank","marked-double-bank","marked"].includes(intent.rule));
  const successful=new Set();
  for(const swap of [false,true])for(let i=0;i<=48;i++){
   const z=structuredClone(s);if(swap)E.swap(z);const theta=-1.19+2.38*i/48,x=E.OX+Math.tan(theta)*100,y=E.OY-100;
   const t=E.trace(z,x,y),m=E.inspectShot(z,t);
   if(m.kind!=="match"||!m.cluster.some(b=>intent.targets.some(v=>v.r===b.r&&v.c===b.c)))continue;
   if(intent.rule==="marked-direct"&&t.banks!==0||intent.rule==="marked-bank"&&t.banks<1||intent.rule==="marked-double-bank"&&t.banks<2)continue;
   const result=E.shoot(z,x,y);if(result.counter?.id===id){assert.equal(result.attack,"");successful.add(t.color+":"+t.slot.join(":")+":"+t.banks);}
  }
  assert.ok(successful.size>0,id+" phase "+stage+" must have an actual qualifying shot");console.log("SPECIALIST_PATHS "+JSON.stringify({id,stage,rule:intent.rule,distinctSuccessfulPaths:successful.size}));
  assert.deepEqual(E.migrate(JSON.parse(JSON.stringify(s))),s);
 }
});
test("specialist no-match fallback accepts a real setup without granting a phantom clear",()=>{
 const s=forgeFixture();s.duelRules=3;s.current=s.next="mint";E.prepareDuelWarning(s);
 assert.equal(guardianIntent(s).rule,"legal");const result=E.shoot(s,180,90);assert.equal(result.matched,0);assert.ok(result.projectiles[0].slot);assert.equal(result.counter?.id,"forge");
});
test("version 3 opt-in does not migrate old runs or affect Daily",()=>{
 const opts={flowRules:1,formationRules:2,duelRules:3};
 assert.equal(E.start(71,"expedition","ember",0,0,opts).duelRules,3);
 const legacy=E.start(71,"expedition","ember",0,0,{...opts,duelRules:2});
 assert.deepEqual(E.migrate(JSON.parse(JSON.stringify(legacy))),legacy);
 for(const mode of ["daily","daily-modifier","intro"])assert.deepEqual(E.start(71,mode,"ember",0,0,opts),E.start(71,mode,"ember",0,0,{}));
});

test("Second Wind prevents a fatal descent exactly once, including save and resume",()=>{
 const fixture=()=>{const s=forgeFixture();s.duelRules=2;s.boss.warningTargets=[{r:0,c:8}];s.offset=E.DANGER-E.R-E.center(0,0,0).y-8;return s;};
 const old=fixture(),loss=E.shoot(old,180,90);assert.ok(loss.attack);assert.equal(old.phase,"lost");
 const s=fixture();s.secondWind="ready";const rescued=E.shoot(s,180,90);assert.ok(rescued.secondWind?.lift>0);assert.equal(s.phase,"play");assert.equal(s.secondWind,"spent");assert.ok(Object.values(s.board).every(b=>E.center(b.r,b.c,s.offset).y+E.R<E.DANGER));
 const resumed=E.migrate(JSON.parse(JSON.stringify(s)));assert.equal(resumed.secondWind,"spent");const repeat=fixture();repeat.secondWind=resumed.secondWind;assert.equal(E.shoot(repeat,180,90).secondWind,undefined);assert.equal(repeat.phase,"lost");
});
