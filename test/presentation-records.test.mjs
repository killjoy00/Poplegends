import assert from "node:assert/strict";
import test from "node:test";
import * as E from "../public/engine.mjs";
import * as P from "../public/profile.mjs";
import {equipment,availableSetup} from "../public/records.mjs";
import {guardianMarks,heroMarks,guardianCrest,guardianCast,heroLight,biome,signatureImpact} from "../public/art/flourish.mjs";
import {soundPlan} from "../public/art/score.mjs";

function victory(){
 const run=E.start(31,"expedition","ember",0,0,{launcher:"sprig",companion:"moth",flowRules:1,duelRules:4});
 run.startingSetup=equipment(run);
 Object.assign(run,{phase:"won",score:401,bestDrop:32,bossWins:1,boss:{id:"thorn"},last:{bossDefeated:true},
   heroFeatRules:1,heroFeats:6,duelCounters:2,upgradeHistory:[{stage:1,id:"fire",rank:2}]});
 return run;
}
test("world trophies and hero records survive journal eviction and settlement replay",()=>{
 const p=P.normalize(),run=victory();
 P.settle(p,run);
 const row=p.history[0];
 assert.deepEqual(row.personal,{score:true,drop:true});
 assert.deepEqual([row.heroFeats,row.duelCounters],[6,2]);
 assert.deepEqual(row.expedition.upgrades,run.upgradeHistory);
 assert.equal(P.settle(p,structuredClone(run)),null);
 for(let i=0;i<32;i++)P.settle(p,{...victory(),phase:"lost",score:1,bestDrop:0,bossWins:0});
 const saved=P.normalize(JSON.parse(JSON.stringify(p)));
 assert.equal(saved.history.length,30);
 assert.deepEqual(saved.records.worlds[0],{wins:1,score:401,drop:32});
 assert.equal(saved.records.trophies.thorn,1);
 assert.equal(saved.records.heroes.ember.score,401);
 assert.deepEqual(saved.history[0].personal,{score:false,drop:false});
 for(const mode of ["daily","daily-modifier","intro","popocalypse"]){
  const r=E.start(3,mode);r.phase="won";r.score=5000;P.settle(p,r);
 }
 assert.deepEqual(saved.records,p.records);
});
test("journal equipment replay respects ownership and cannot import power ranks or rewards",()=>{
 const p=P.normalize();P.settle(p,victory());const row=p.history[0];
 assert.ok(availableSetup(p,row,P.companionUnlocked));
 assert.deepEqual(Object.keys(row.setup).sort(),["companion","contractId","costume","hero","launcher","world"]);
 for(const change of [{world:4},{launcher:"moonweaver"},{costume:"royal"},{companion:"frostling"},{hero:"rook"},{contractId:"bank"}])
  assert.ok(!availableSetup(p,{...row,setup:{...row.setup,...change}},P.companionUnlocked));
 for(const change of [{mode:"daily"},{won:false},{setup:null},{campaign:"ember"}])
  assert.ok(!availableSetup(p,{...row,...change},P.companionUnlocked));
});
test("motifs cover the full cast and preserve canvas state",()=>{
 const ids=E.guardians.flat().map(g=>g.id);
 assert.equal(new Set(ids.map(id=>guardianMarks[id][0])).size,10);
 assert.equal(new Set(E.heroes.map(h=>heroMarks[h.id][0])).size,8);
 let depth=0;
 const c=new Proxy({globalAlpha:1,save(){depth++;},restore(){depth--;}},
  {get:(o,k)=>o[k]??((...args)=>assert.ok(args.every(n=>typeof n!=="number"||Number.isFinite(n))))});
 for(const id of ids){
  for(const kind of ["entry","defeat","counter","core"])guardianCrest(c,id,180,320,.5,kind);
  guardianCast(c,id,{x:180,y:320},[{x:25,y:42}],.4);
 }
 for(const {id} of E.heroes)heroLight(c,id,180,568,{trail:[{x:28,y:44}]},380,true,.45);
 for(const {id} of E.heroes)signatureImpact(c,id,128,85,.42);
 for(const w of E.worlds)biome(c,w.id,400,360,515);
 assert.equal(depth,0);
});
test("cascade, collection and evolution accents stay bounded",()=>{
 const plain=soundPlan("pop",3),chain=soundPlan("pop",3,{depth:6,streak:9});
 assert.ok(chain[0].rate>plain[0].rate&&chain.length>plain.length);
 for(const plan of [chain,soundPlan("purse",200),soundPlan("evolve")]){
  assert.ok(plan.length>1&&plan.length<=7);
  for(const a of plan)assert.ok(a.volume<=.25&&a.rate>0&&a.rate<=2&&a.delay<=.4);
 }
});
test("migrate only known expedition outcomes once without replaying rewards",()=>{
 const history=[{hero:"ember",mode:"expedition",world:0,won:true,score:81},
  {hero:"lumi",mode:"daily",world:0,won:true,score:100},
  {hero:"volt",mode:"hero-story",world:0,won:true,score:120}];
 const first=P.normalize({history,coins:5}),again=P.normalize(JSON.parse(JSON.stringify(first)));
 assert.deepEqual(again.records.worlds[0],{score:81,drop:0,wins:1});
 assert.deepEqual(again.records,first.records);
 assert.equal(again.coins,5);
 assert.ok(Object.values(again.records.trophies).every(n=>n===0));
});
