import { oldGuardians } from "./old-roster.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as G from "../public/guardian-objectives.mjs";
import * as P from "../public/profile.mjs";
const ids=oldGuardians.flat().map(g=>g.id),fixtureSeeds=new Map();
function bossRun(id,rules=4){
 const world=oldGuardians.findIndex(a=>a.some(g=>g.id===id));
 const create=(seed,version)=>{const s=E.start(seed,"expedition","ember",0,world,{flowRules:1,formationRules:2,duelRules:version});s.wave=4;s.phase="draft";s.offers=["focus"];assert.ok(E.choose(s,"focus"));return s;};
 if(!fixtureSeeds.has(id)){for(let i=1;i<=128;i++){const seed=(Math.imul(i,0x9e3779b1)+world*7919)>>>0;if(create(seed,3).boss.id===id){fixtureSeeds.set(id,seed);break;}}}
 assert.ok(fixtureSeeds.has(id),"seed missing "+id);const s=create(fixtureSeeds.get(id),rules);assert.equal(s.boss.id,id);return s;
}
function small(id,stage=1){
 const s=bossRun(id,3);s.duelRules=4;s.boss.stage=stage;s.boss.phase=stage;s.boss.countdown=4;s.boss.warningTargets=null;
 s.board={};for(const [r,c,color,type,role] of [[0,3,"rose","seal","ward"],[0,4,"rose","normal"],[0,8,"gold","seal","ward"]])s.board[r+":"+c]={r,c,color,type,...(role?{goal:"seals"}:{})};
 s.goal={kind:"seals",target:2,done:0};s.build={};s.mechanisms=[];s.current=s.next="rose";s.offset=0;s.shots=0;s.streak=0;E.setupGuardianObjectives(s);return s;
}
test("all ten guardians initialize both phases deterministically with the original objective budget",()=>{
 for(const id of ids){const legacy=bossRun(id,3),modern=bossRun(id),old=structuredClone(legacy);assert.equal(modern.goal.target,legacy.goal.target,id);assert.equal(G.objectiveState(modern).phase,1);assert.equal(Object.values(modern.board).filter(b=>b.goal==="seals").length,modern.goal.target);assert.deepEqual(E.migrate(JSON.parse(JSON.stringify(modern))),modern);assert.deepEqual(E.setupGuardianObjectives(legacy),null);assert.deepEqual(legacy,old);
 const s=structuredClone(legacy);s.duelRules=4;s.boss.stage=s.boss.phase=2;E.setupGuardianObjectives(s);const snap=structuredClone(s);E.setupGuardianObjectives(s);assert.deepEqual(s,snap);assert.equal(G.objectiveState(s).phase,2);assert.ok(G.objectiveView(s).detail);assert.equal(Object.values(s.board).filter(b=>b.goal==="seals").length,s.goal.target);assert.ok(Object.values(s.board).some(b=>G.objectiveMarker(s,b)),id);}
});
test("Forge vents are physical goal nodes; removing one exposes its local furnace and cools heat",()=>{
 const s=bossRun("forge"),v=Object.values(s.board).find(b=>b.guardRole==="vent"),w=Object.values(s.board).find(b=>b.guardRole==="furnace"&&b.guardBand===v.guardBand);assert.ok(v&&w);assert.equal(v.goal,"seals");assert.equal(G.objectiveProtection(s,w,{},true),true);
 s.boss.objective.heat=3;delete s.board[E.key(v.r,v.c)];const r={removed:[v],wardDamage:1};G.objectiveAfterShot(s,r);assert.equal(G.objectiveProtection(s,w,{},true),false);assert.equal(s.boss.objective.heat,1);assert.match(r.guardianObjective.event,/vent/);
 const attack=G.objectiveAttack(s);assert.ok(attack.targets.every(b=>Math.floor(b.c/3)!==v.guardBand));assert.equal(G.objectiveMarker(s,w).glyph,"O");
});
test("Manta real banked shot pierces a wind ward while the direct route cracks it",()=>{
 const s=small("manta");const ward=s.board["0:3"];assert.equal(ward.guardRole,"wind");const direct=E.trace(s,180,90);assert.equal(direct.banks,0);const predicted=E.inspectShot(s,direct);assert.ok(predicted.protected>0);
 const directState=structuredClone(s),r=E.shoot(directState,180,90);assert.equal(r.removed.some(b=>b.r===0&&b.c===3),false);assert.equal(directState.board["0:3"].type,"normal");
 let hit=null;for(let i=0;i<=96&&!hit;i++){const a=-1.19+i*2.38/96,x=E.OX+Math.tan(a)*100,y=E.OY-100,t=E.trace(s,x,y),read=E.inspectShot(s,t);if(t.banks&&read.cluster.some(b=>b.r===0&&b.c===3)){const z=structuredClone(s),result=E.shoot(z,x,y);if(result.removed.some(b=>b.r===0&&b.c===3)){hit={t,result,read};}}}
 assert.ok(hit,"must have a real bank path");assert.equal(hit.read.protected,0);assert.ok(hit.result.wardDamage>0);
 const core=small("manta",2),b=core.board["0:3"],o=core.boss.objective;assert.equal(G.objectiveProtection(core,b,{banks:1,bankPoints:[{x:20}]},true),false);assert.equal(G.objectiveProtection(core,b,{banks:1,bankPoints:[{x:340}]},true),true);assert.equal(G.objectiveProtection(core,b,{banks:2,bankPoints:[{x:340}]},true),false);G.objectiveAfterShot(core,{removed:[],wardDamage:0});assert.equal(o.active,1);
});
test("root and pylon lanes are permanently disabled; shell cracking exposes linked weak jewels",()=>{
 for(const [id,role] of [["thorn","root"],["roc","pylon"]]){const s=bossRun(id),nodes=Object.values(s.board).filter(b=>b.guardRole===role);const before=G.objectiveAttack(s);assert.ok(nodes.length>=2);for(const b of nodes)delete s.board[E.key(b.r,b.c)];G.objectiveAfterShot(s,{removed:nodes,wardDamage:nodes.length});const after=G.objectiveAttack(s);assert.ok(before.targets.length>0);assert.equal(after.targets.length,0);assert.equal(s.boss.objective.disabled,nodes.length);}
 const s=bossRun("slime"),shell=Object.values(s.board).find(b=>b.guardRole==="shell"),weak=Object.values(s.board).find(b=>b.guardRole==="weak"&&b.guardBand===shell.guardBand);assert.ok(shell&&weak);shell.type="normal";G.objectiveAfterShot(s,{removed:[],wardDamage:0});assert.equal(G.objectiveProtection(s,weak,{},true),false);
});
test("frozen jewels refreeze at most once; directional, gear, mirror and color states advance deterministically",()=>{
 const s=bossRun("snow"),b=Object.values(s.board).find(b=>b.guardRole==="ice");b.type="normal";G.objectiveAfterShot(s,{removed:[]});s.totalShots+=2;G.objectiveAfterShot(s,{removed:[]});assert.equal(b.type,"ice");b.type="normal";s.totalShots+=3;G.objectiveAfterShot(s,{removed:[]});assert.equal(b.type,"normal");assert.equal(b.guardRefrozen,true);
 const dragon=bossRun("dragon");assert.deepEqual(G.threatenedBands(dragon),[0]);G.objectiveAfterCounter(dragon);assert.deepEqual(G.threatenedBands(dragon),[1]);
 for(const id of ["golem","mirror","sorcerer"]){const z=bossRun(id),o=z.boss.objective,b=Object.values(z.board).find(v=>v.goal==="seals");const prior=o.active;delete z.board[E.key(b.r,b.c)];G.objectiveAfterShot(z,{removed:[b],matched:3,wardDamage:1});assert.notEqual(o.active,prior,id);}
});
test("version four remains opt-in, credits real counter receipts and never enters standardized modes",()=>{
 for(const mode of ["daily","daily-modifier","intro"])assert.deepEqual(E.start(71,mode,"ember",0,0,{duelRules:4}),E.start(71,mode));
 const s=bossRun("forge"),p=P.normalize();s.phase="lost";s.duelCounters=3;assert.ok(P.settle(p,s));assert.equal(P.settle(p,s),null);assert.equal(p.heroStats.ember.counters,3);
});

function finishingBoard(s){
 s.board={"0:3":{r:0,c:3,color:"rose",type:"seal",goal:"seals"},"0:4":{r:0,c:4,color:"rose",type:"normal"},"0:5":{r:0,c:5,color:"rose",type:"seal",goal:"seals"}};
 s.goal={kind:"seals",target:2,done:0};s.current=s.next="rose";s.build={shell:1};s.mechanisms=[];s.offset=0;s.shots=0;s.streak=0;s.boss.countdown=4;s.boss.warningTargets=null;delete s.boss.objective;E.setupGuardianObjectives(s);
}
test("all ten real shots expose the actual core, retain its state across resume and defeat exactly once",()=>{
 for(const id of ids){let s=bossRun(id);finishingBoard(s);const first=E.shoot(s,180,90);assert.equal(first.wardDamage,2,id);assert.equal(first.stageCleared,1,id);assert.equal(first.coreExposed,true,id);assert.equal(s.boss.stage,2,id);assert.equal(G.objectiveState(s).phase,2,id);assert.equal(s.goal.done,0,id);assert.ok(s.goal.target>0,id);assert.equal(Object.values(s.board).filter(b=>b.goal==="seals").length,s.goal.target,id);assert.equal(s.bossWins,0,id);
 const snap=JSON.parse(JSON.stringify(s));s=E.migrate(snap);assert.deepEqual(s,snap);finishingBoard(s);const last=E.shoot(s,180,90);assert.equal(last.bossDefeated,true,id);assert.equal(s.phase,"won",id);assert.equal(s.bossWins,1,id);assert.equal(E.shoot(s,180,90),null,id);}
});
test("lane attacks resolve through actual shots, and surviving roots or pylons determine their effects",()=>{
 for(const id of ["forge","dragon","roc","thorn"]){const s=bossRun(id);s.boss.countdown=1;const warn=Object.values(s.board).find(b=>b.type==="normal"&&!b.goal);assert.ok(warn);s.boss.warningRule="marked";s.boss.warningTargets=[{r:warn.r,c:warn.c}];
 const plan=G.objectiveAttack(s),announced=new Set(plan.targets.map(b=>E.key(b.r,b.c))),before=s.boss.attacks;let resolved=null;
 for(const color of [...new Set([s.current,s.next,...E.COLORS])]){if(resolved)break;const base=structuredClone(s);base.current=color;for(let i=0;i<=64&&!resolved;i++){const a=-1.19+i*2.38/64,x=E.OX+Math.tan(a)*100,y=E.OY-100,t=E.trace(base,x,y);if(!t.slot||E.inspectShot(base,t).kind!=="setup")continue;const z=structuredClone(base),r=E.shoot(z,x,y);if(r.attack&&z.boss.attacks===before+1)resolved={z,r};}}
 assert.ok(resolved,id+" needs an actual legal setup permitting an attack");const {z,r}=resolved;assert.equal(z.boss.attacks,before+1);assert.ok(r.attack);
 if(id==="dragon"){const lanes=G.threatenedBands(s);assert.ok((r.attackCells||[]).filter(b=>b.type==="ice").every(b=>lanes.includes(Math.min(2,Math.floor(b.c/3)))));assert.notDeepEqual(G.threatenedBands(z),lanes);assert.ok((r.attackCells||[]).every(b=>announced.has(E.key(b.r,b.c))));}
 if(id==="forge"){assert.ok((r.attackCells||[]).some(b=>b.type==="armor")||plan.targets.length===0);assert.ok((r.attackCells||[]).every(b=>announced.has(E.key(b.r,b.c))));}
 if(id==="roc"){assert.ok((r.attackCells||[]).some(b=>b.type==="charge")||plan.targets.length===0);assert.ok((r.attackCells||[]).every(b=>announced.has(E.key(b.r,b.c))));}
 if(id==="thorn"){assert.ok((r.attackCells||[]).every(b=>b.type==="normal"));}
 }
});
test("thawing and opening a shell count as progress, never only as a stall",()=>{
 for(const id of ["slime","snow"]){const s=small(id);s.boss.pressure=2;s.boss.countdown=4;const hit=s.board["0:3"];assert.ok(hit);if(id==="slime"){hit.guardRole="shell";hit.type="armor";}const r=E.shoot(s,180,90);assert.ok(r.cracked>0,id);assert.equal(r.guardianObjective?.progress,true,id);assert.equal(s.boss.pressure,0,id);assert.equal(r.guardianSurge,undefined,id);}
});

test("announced objective attacks cannot retarget when a marked cell or its vent is removed",()=>{
 const s=bossRun("forge"),plan=G.objectiveAttack(s),v=Object.values(s.board).find(b=>b.guardRole==="vent"),announced=plan.targets.map(({r,c})=>({r,c}));assert.ok(plan.targets.length>=2);
 const chosen=plan.targets.find(b=>Math.floor(b.c/3)===v.guardBand);assert.ok(chosen);delete s.board[E.key(chosen.r,chosen.c)];delete s.board[E.key(v.r,v.c)];s.boss.objective.heat=3;
 const resolved=G.objectiveAttack(s,announced);assert.ok(resolved.targets.every(b=>announced.some(a=>a.r===b.r&&a.c===b.c)));assert.ok(resolved.targets.every(b=>Math.floor(b.c/3)!==v.guardBand));assert.ok(!resolved.targets.some(b=>b.r===chosen.r&&b.c===chosen.c));
});

import {guardianIntent,countersIntent} from "../public/duels.mjs";
test("specialist counters require a real qualifying projectile on the marked cell, not aggregate banks or a detached ward",()=>{
 const s=small("manta");s.boss.countdown=1;s.boss.warningRule="marked-bank";s.boss.warningTargets=[{r:0,c:3}];const intent=guardianIntent(s);assert.equal(intent.routeSpecific,true);assert.match(intent.counter,/shield/);const r={matched:4,banks:2,removed:[{r:0,c:3}],guardianRouteHits:[{r:0,c:3,banks:[0]},{r:0,c:4,banks:[2]}]};assert.equal(countersIntent(intent,r),false);r.guardianRouteHits[0].banks=[1];assert.equal(countersIntent(intent,r),true);r.guardianRouteHits=[];assert.equal(countersIntent(intent,r),false);
 const forge=small("forge");forge.boss.countdown=1;forge.boss.warningRule="marked-direct";forge.boss.warningTargets=[{r:0,c:4}];const f=guardianIntent(forge);assert.equal(countersIntent(f,{matched:3,banks:1,guardianRouteHits:[{r:0,c:4,banks:[0]}]}),true);assert.equal(countersIntent(f,{matched:3,banks:0,guardianRouteHits:[{r:0,c:4,banks:[1]}]}),false);
});
test("multi-projectile wind shielding uses the routes that match each cell in preview and execution",()=>{
 const base=small("manta");base.board={};for(const [r,c,color,type] of [[0,0,"rose","seal"],[0,1,"rose","normal"],[0,3,"gold","seal"],[0,4,"gold","normal"],[0,6,"mint","seal"],[0,7,"mint","normal"]])base.board[E.key(r,c)]={r,c,color,type,...(type==="seal"?{goal:"seals",guardRole:"wind",guardBand:Math.floor(c/3)}:{})};base.goal={kind:"seals",target:3,done:0};base.current="rose";base.next="gold";base.companion="clockling";base.totalShots=2;let checked=0;
 for(const hero of ["ember","tansy"]){for(const ammo of ["split","rainbow",null]){const s=structuredClone(base);s.hero=hero;s.armed=ammo;for(let i=0;i<=96;i++){const a=-1.19+2.38*i/96,x=E.OX+Math.tan(a)*100,y=E.OY-100,paths=E.volleyPaths(s,x,y);if(paths.length<2||!paths[0].slot||!paths.some(p=>p.banks!==paths[0].banks))continue;const read=E.inspectVolley(s,paths);if(read.kind==="setup"||!read.cluster.some(b=>s.board[E.key(b.r,b.c)]?.guardRole==="wind"))continue;const z=structuredClone(s),r=E.shoot(z,x,y);for(const hit of r.guardianRouteHits||[]){const ward=s.board[E.key(hit.r,hit.c)];if(ward?.guardRole==="wind")assert.ok(hit.banks.some(b=>b>0),JSON.stringify({hero,ammo,hit}));}if(ammo===null){assert.equal(r.cracked,read.protected);checked++;}}}}
 assert.ok(checked>0,"at least one actual mixed-route non-special volley");
});
test("all ten guardian attacks expose deterministic targets and cannot replace removed announced cells",()=>{
 for(const id of ids){const s=bossRun(id),plan=G.objectiveAttack(s);assert.ok(plan?.label,id);assert.ok(plan.targets.length,id);const announced=plan.targets.map(({r,c})=>({r,c})),first=announced[0];delete s.board[E.key(first.r,first.c)];const resolved=G.objectiveAttack(s,announced);assert.ok(resolved.targets.every(b=>announced.some(a=>a.r===b.r&&a.c===b.c)),id);assert.ok(!resolved.targets.some(b=>b.r===first.r&&b.c===first.c),id);}
});

import {soundPlan} from "../public/art/score.mjs";
test("each guardian has a distinct audible attack, interrupt, reveal, damage and defeat plan",()=>{for(const event of ["boss","counter","reveal","ward","win"]){const plans=ids.map(guardian=>JSON.stringify(soundPlan(event,1,{guardian,stage:2})));assert.equal(new Set(plans).size,ids.length,event);for(const guardian of ids)assert.ok(soundPlan(event,1,{guardian,stage:2}).every(v=>v.rate>0&&v.volume>0&&v.delay>=0));}});

test("no-match warnings have a legal fallback on all guardians, including after arming ammo",()=>{
 for(const id of ids){const s=small(id);s.current=s.next="mint";s.boss.countdown=1;s.boss.warningTargets=null;E.prepareDuelWarning(s);assert.equal(guardianIntent(s).rule,"legal",id);const copy=structuredClone(s);copy.ammo={rainbow:1};assert.ok(E.arm(copy,"rainbow"));assert.equal(copy.ammo.rainbow,0);const intent=guardianIntent(copy);assert.ok(intent.due);assert.ok(intent.targets.every(b=>copy.board[E.key(b.r,b.c)]));const r=E.shoot(s,180,90);assert.equal(r.counter?.rule,"legal",id);assert.equal(s.boss.attacks,0,id);}
});
test("generated shield and core positions expose an executable interruption using current or next ammunition",()=>{
 const results=[];
 for(const id of ids){let s=bossRun(id);for(const phase of [1,2]){if(phase===2){finishingBoard(s);const r=E.shoot(s,180,90);assert.equal(r.coreExposed,true,id);s.build={};}s.boss.countdown=1;s.boss.warningTargets=null;E.prepareDuelWarning(s);const intent=guardianIntent(s);assert.ok(intent?.due,id);let counterOnly=0,damageOnly=0,both=0,clearPhase=0;const seen=new Set();for(const swap of [false,true]){const z=structuredClone(s);if(swap)E.swap(z);for(let i=0;i<=48;i++){const a=-1.19+2.38*i/48,x=E.OX+Math.tan(a)*100,y=E.OY-100,p=E.trace(z,x,y);if(!p.slot)continue;const tag=[z.current,...p.slot,p.banks,p.bankPoints?.[0]?.x<180].join(":");if(seen.has(tag))continue;seen.add(tag);const copy=structuredClone(z),r=E.shoot(copy,x,y);if(!r)continue;if(r.stageCleared||r.bossDefeated)clearPhase++;else if(r.counter&&r.wardDamage)both++;else if(r.counter)counterOnly++;else if(r.wardDamage)damageOnly++;}}assert.ok(counterOnly+both+clearPhase>0,id+" phase "+phase+" has no executable "+intent.rule+" interruption");results.push({id,phase,rule:intent.rule,counterOnly,damageOnly,both,clearPhase});}}
 console.log("GUARDIAN_ACTION_SURFACE "+JSON.stringify(results));assert.equal(results.length,20);assert.ok(results.some(x=>x.counterOnly&&x.damageOnly),"at least one real strategic tradeoff between counter and ward progress");
});


test("defeating each guardian discovers its recipe once, crafting is permanent, and old or standardized runs do not discover recipes",()=>{
 const p=P.normalize({coins:1000});const recipes=E.relics.filter(a=>a.guardian);assert.equal(recipes.length,10);assert.equal(new Set(recipes.map(a=>a.guardian)).size,10);
 for(const a of recipes){assert.equal(P.craftGuardianRelic(p,a.id),false);let s=bossRun(a.guardian==="kraken"?"slime":a.guardian);finishingBoard(s);E.shoot(s,180,90);P.recordDiscoveries(p,s);assert.ok(!p.discoveredGuardianBlueprints.includes(a.guardian));finishingBoard(s);E.shoot(s,180,90);assert.ok(P.settle(p,s));assert.equal(s.blueprintDiscovered,a.guardian);assert.equal(P.settle(p,s),null);assert.equal(p.discoveredGuardianBlueprints.filter(id=>id===a.guardian).length,1);const coins=p.coins;assert.ok(P.craftGuardianRelic(p,a.id));assert.equal(p.coins,coins-a.recipeCost);assert.equal(P.craftGuardianRelic(p,a.id),false);assert.equal(p.coins,coins-a.recipeCost);}
 assert.deepEqual(P.normalize(JSON.parse(JSON.stringify(p))).craftedGuardianRelics,p.craftedGuardianRelics);assert.equal(p.craftedGuardianRelics.length,10);
 for(const mode of ["daily","daily-modifier","intro","popocalypse"]){assert.deepEqual(E.start(71,mode,"ember",0,0,{blueprintRelics:p.craftedGuardianRelics}),E.start(71,mode));}
 assert.deepEqual(E.start(71,"expedition","ember",0,0,{campaign:true,blueprintRelics:p.craftedGuardianRelics}),E.start(71,"expedition","ember",0,0,{campaign:true}));
 const lost=bossRun("forge");lost.phase="lost";const empty=P.normalize();P.settle(empty,lost);assert.equal(empty.discoveredGuardianBlueprints.length,0);
});
test("crafted guardian relics are snapshotted at launch and persist as a single alternative checkpoint choice",()=>{
 const id="guardian_rootheart",owned=[id],s=E.start(81,"expedition","ember",0,0,{blueprintRelics:owned,duelRules:4,feedRules:0});owned.push("guardian_frostwing");assert.deepEqual(s.blueprintRelics,[id]);s.wave=1;s.phase="draft";s.offers=["focus"];assert.ok(E.choose(s,"focus"));assert.equal(s.wave,2);s.board={"0:3":{r:0,c:3,color:"rose",type:"normal"},"0:4":{r:0,c:4,color:"rose",type:"normal"}};s.goal={kind:"clear",target:0,done:0};s.feedRemaining=0;s.current=s.next="rose";s.build={};s.mechanisms=[];s.offset=0;s.shots=0;E.shoot(s,180,90);assert.equal(s.phase,"draft");assert.deepEqual(s.checkpointRelics,[id]);s.rerolls=1;assert.ok(E.reroll(s));assert.deepEqual(s.checkpointRelics,[id]);const resumed=E.migrate(JSON.parse(JSON.stringify(s)));assert.ok(E.chooseCheckpointRelic(resumed,id));assert.equal(resumed.wave,3);assert.deepEqual(resumed.relics,[id]);assert.equal(E.chooseCheckpointRelic(resumed,id),false);const blocked=structuredClone(s);delete blocked.blueprintRelics;assert.equal(E.chooseCheckpointRelic(blocked,id),false);
});


test("every guardian recipe changes an actual shot, rather than only adding a description",()=>{
 function board(s,entries){s.board={};for(const [r,c,color,type="normal",goal] of entries)s.board[E.key(r,c)]={r,c,color,type,...(goal?{goal}:{})};s.current=s.next="rose";s.build={};s.mechanisms=[];s.ammo={};s.companion=null;s.offset=0;s.shots=0;s.streak=0;s.armed=null;s.relics=[];if(s.boss){s.boss.countdown=4;s.boss.warningTargets=null;delete s.boss.warningRule;}else{s.feedRemaining=0;s.goal={kind:"clear",target:0,done:0};}return s;}
 const basic=()=>board(E.start(81,"expedition","ember",0,0,{feedRules:0}),[[0,3,"rose"],[0,4,"rose"],[0,8,"gold"]]);
 function paired(s,id,verify,qualify=()=>true){for(let i=0;i<=96;i++){const angle=-1.19+2.38*i/96,x=E.OX+Math.tan(angle)*100,y=E.OY-100,path=E.trace(s,x,y);if(!path.slot||!qualify(path,E.inspectShot(s,path)))continue;const original=structuredClone(s),crafted=structuredClone(s);crafted.relics=[id];const a=E.shoot(original,x,y),b=E.shoot(crafted,x,y);if(a&&b&&verify(original,crafted,a,b))return;}assert.fail("no real qualifying effect for "+id);}
 const ammo=(s,k)=>s.ammo[k]||0;
 const drop=board(E.start(81,"expedition","ember",0,0,{feedRules:0}),[[0,2,"rose"],[0,3,"rose"],[1,3,"gold"],[2,3,"mint"],[2,4,"blue"],[3,3,"gold"],[0,8,"gold"]]);
 paired(drop,"guardian_rootheart",(a,b,r,q)=>q.dropped>=4&&ammo(b,"homing")===ammo(a,"homing")+1);
 paired(drop,"guardian_voidprism",(a,b,r,q)=>new Set(q.removed.map(v=>v.color)).size>=3&&ammo(b,"bomb")===ammo(a,"bomb")+1);
 const shell=small("slime");board(shell,[[0,3,"rose"],[0,4,"rose"],[0,6,"gold","armor"],[0,8,"gold","seal","seals"]]);shell.goal={kind:"seals",target:1,done:0};delete shell.boss.objective;E.setupGuardianObjectives(shell);paired(shell,"guardian_royalshell",(a,b,r,q)=>q.cracked>r.cracked||q.extra>r.extra);
 const ice=basic();ice.board["0:8"].type="ice";ice.streak=2;paired(ice,"guardian_thawstone",(a,b,r,q)=>q.cracked>r.cracked||q.extra>r.extra);
 const frost=small("dragon");board(frost,[[0,2,"rose"],[0,3,"rose"],[0,4,"rose"],[0,5,"rose"],[0,8,"gold","seal","seals"]]);frost.goal={kind:"seals",target:1,done:0};delete frost.boss.objective;E.setupGuardianObjectives(frost);paired(frost,"guardian_frostwing",(a,b,r,q)=>a.boss.countdown+1===b.boss.countdown&&q.matched>=5);
 const cool=small("forge");cool.offset=30;cool.boss.countdown=1;cool.boss.warningTargets=null;E.prepareDuelWarning(cool);paired(cool,"guardian_coolingcore",(a,b,r,q)=>r.counter&&q.counter&&a.offset-b.offset===8&&!r.stageCleared);
 const gears=basic();gears.build={fire:3};gears.streak=2;gears.powerCharge={};paired(gears,"guardian_gearrelay",(a,b,r,q)=>a.powerCharge.nova===1&&b.powerCharge.nova===2);
 paired(basic(),"guardian_galefin",(a,b,r,q)=>q.banks>0&&q.matched>=3&&ammo(b,"split")===ammo(a,"split")+1,p=>p.banks>0);
 const charge=basic();charge.board["0:3"].type="charge";paired(charge,"guardian_stormpylon",(a,b,r,q)=>q.reactions.some(v=>v.kind==="charge")&&ammo(b,"pierce")===ammo(a,"pierce")+1);
 paired(basic(),"guardian_mirrorshard",(a,b,r,q)=>q.matched===3&&ammo(b,"rainbow")===ammo(a,"rainbow")+1);
});

test("refined guardian pressure is launch-snapshotted, core-specific and isolated from existing runs",()=>{
 const opts={flowRules:1,formationRules:2,duelRules:4,guardianPressureRules:1};
 const active=E.start(71,"expedition","ember",0,0,opts);
 assert.equal(active.guardianPressureRules,1);
 assert.deepEqual(E.migrate(JSON.parse(JSON.stringify(active))),active);
 assert.equal(E.start(71,"expedition","ember",0,0,{...opts,guardianPressureRules:0}).guardianPressureRules,undefined);
 for(const mode of ["intro","daily","daily-modifier","popocalypse"])assert.equal(E.start(71,mode,"ember",0,0,opts).guardianPressureRules,undefined);
 assert.equal(E.start(71,"expedition","ember",0,0,{...opts,campaign:true}).guardianPressureRules,undefined);
 assert.equal(E.start(71,"expedition","ember",0,0,{...opts,duelRules:3}).guardianPressureRules,undefined);
 const core=small("golem",2);core.current=core.next="mint";core.boss.pressure=1;core.boss.countdown=1;core.boss.warningRule="legal";core.boss.warningTargets=[];
 const old=structuredClone(core),newRun=structuredClone(core);newRun.guardianPressureRules=1;
 assert.equal(E.guardianPressureLimit(old),3);assert.equal(E.guardianPressureLimit(newRun),2);
 const a=E.shoot(old,180,90),b=E.shoot(newRun,180,90);
 assert.ok(a.counter&&b.counter);assert.equal(a.wardDamage,0);assert.equal(b.wardDamage,0);
 assert.equal(a.attack,"");assert.equal(b.attack,"");assert.equal(a.guardianSurge,undefined);assert.equal(b.guardianSurge,true);
 assert.equal(newRun.offset-old.offset,30);assert.equal(newRun.boss.pressure,0);
 assert.deepEqual(E.migrate(JSON.parse(JSON.stringify(newRun))),newRun);
 const shield=small("golem");shield.guardianPressureRules=1;assert.equal(E.guardianPressureLimit(shield),3);
});
test("ordinary ward cracking prevents a refined core surge without a signature counter",()=>{
 const s=small("manta",2);s.guardianPressureRules=1;s.boss.pressure=1;
 const v=E.shoot(s,180,90);
 assert.equal(v.wardDamage,0);assert.ok(v.cracked>0);
 assert.equal(s.board["0:3"].type,"normal");assert.equal(s.boss.pressure,0);assert.equal(v.guardianSurge,undefined);
});
