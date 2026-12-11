import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as G from "../public/guardian-objectives.mjs";
import * as P from "../public/profile.mjs";
const ids=E.guardians.flat().map(g=>g.id);
function bossRun(id,rules=4){
 const world=E.guardians.findIndex(a=>a.some(g=>g.id===id));for(let seed=1;seed<128;seed++){const s=E.start(seed,"expedition","ember",0,world,{flowRules:1,formationRules:2,duelRules:rules});s.wave=4;s.phase="draft";s.offers=["focus"];E.choose(s,"focus");if(s.boss.id===id)return s;}throw Error("seed missing "+id);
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
 const attack=G.objectiveAttack(s,[]);assert.ok(attack.targets.every(b=>Math.floor(b.c/3)!==v.guardBand));assert.equal(G.objectiveMarker(s,w).glyph,"O");
});
test("Manta real banked shot pierces a wind ward while the direct route cracks it",()=>{
 const s=small("manta");const ward=s.board["0:3"];assert.equal(ward.guardRole,"wind");const direct=E.trace(s,180,90);assert.equal(direct.banks,0);const predicted=E.inspectShot(s,direct);assert.ok(predicted.protected>0);
 const directState=structuredClone(s),r=E.shoot(directState,180,90);assert.equal(r.removed.some(b=>b.r===0&&b.c===3),false);assert.equal(directState.board["0:3"].type,"normal");
 let hit=null;for(let i=0;i<=96&&!hit;i++){const a=-1.19+i*2.38/96,x=E.OX+Math.tan(a)*100,y=E.OY-100,t=E.trace(s,x,y),read=E.inspectShot(s,t);if(t.banks&&read.cluster.some(b=>b.r===0&&b.c===3)){const z=structuredClone(s),result=E.shoot(z,x,y);if(result.removed.some(b=>b.r===0&&b.c===3)){hit={t,result,read};}}}
 assert.ok(hit,"must have a real bank path");assert.equal(hit.read.protected,0);assert.ok(hit.result.wardDamage>0);
 const core=small("manta",2),b=core.board["0:3"],o=core.boss.objective;assert.equal(G.objectiveProtection(core,b,{banks:1,bankPoints:[{x:20}]},true),false);assert.equal(G.objectiveProtection(core,b,{banks:1,bankPoints:[{x:340}]},true),true);assert.equal(G.objectiveProtection(core,b,{banks:2,bankPoints:[{x:340}]},true),false);G.objectiveAfterShot(core,{removed:[],wardDamage:0});assert.equal(o.active,1);
});
test("root and pylon lanes are permanently disabled; shell cracking exposes linked weak jewels",()=>{
 for(const [id,role] of [["thorn","root"],["roc","pylon"]]){const s=bossRun(id),nodes=Object.values(s.board).filter(b=>b.guardRole===role);const before=G.objectiveAttack(s,[]);assert.ok(nodes.length>=2);for(const b of nodes)delete s.board[E.key(b.r,b.c)];G.objectiveAfterShot(s,{removed:nodes,wardDamage:nodes.length});const after=G.objectiveAttack(s,[]);assert.ok(before.targets.length>0);assert.equal(after.targets.length,0);assert.equal(s.boss.objective.disabled,nodes.length);}
 const s=bossRun("slime"),shell=Object.values(s.board).find(b=>b.guardRole==="shell"),weak=Object.values(s.board).find(b=>b.guardRole==="weak"&&b.guardBand===shell.guardBand);assert.ok(shell&&weak);shell.type="normal";G.objectiveAfterShot(s,{removed:[],wardDamage:0});assert.equal(G.objectiveProtection(s,weak,{},true),false);
});
test("frozen jewels refreeze at most once; directional, gear, mirror and color states advance deterministically",()=>{
 const s=bossRun("snow"),b=Object.values(s.board).find(b=>b.guardRole==="ice");b.type="normal";G.objectiveAfterShot(s,{removed:[]});s.totalShots+=2;G.objectiveAfterShot(s,{removed:[]});assert.equal(b.type,"ice");b.type="normal";s.totalShots+=3;G.objectiveAfterShot(s,{removed:[]});assert.equal(b.type,"normal");assert.equal(b.guardRefrozen,true);
 const dragon=bossRun("dragon");assert.deepEqual(G.threatenedBands(dragon),[0]);G.objectiveAfterCounter(dragon);assert.deepEqual(G.threatenedBands(dragon),[1]);
 for(const id of ["golem","mirror","sorcerer"]){const z=bossRun(id),o=z.boss.objective,b=Object.values(z.board).find(v=>v.goal==="seals");const prior=o.active;G.objectiveAfterShot(z,{removed:[b],matched:3,wardDamage:1});assert.notEqual(o.active,prior,id);}
});
test("version four remains opt-in, credits real counter receipts and never enters standardized modes",()=>{
 for(const mode of ["daily","daily-modifier","intro"])assert.deepEqual(E.start(71,mode,"ember",0,0,{duelRules:4}),E.start(71,mode));
 const s=bossRun("forge"),p=P.normalize();s.phase="lost";s.duelCounters=3;assert.ok(P.settle(p,s));assert.equal(P.settle(p,s),null);assert.equal(p.heroStats.ember.counters,3);
});
