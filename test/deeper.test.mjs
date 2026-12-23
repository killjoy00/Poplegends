import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as G from "../public/progression.mjs";
import * as T from "../public/techniques.mjs";
import * as P from "../public/profile.mjs";
import {prepareSave} from "../public/vault.mjs";

function start(seed=81,hero="ember",options={}){
 return E.start(seed,"expedition",hero,0,0,{flowRules:1,formationRules:2,finaleRules:1,duelRules:4,
  heroDraftRules:1,guardianPlanRules:1,routes:true,
  progression:{...G.options(P.normalize(),hero,0),...options}});
}
function clear(s,wave){
 s.wave=wave;s.phase="play";s.flowCursor=s.flowReserve.length;s.feedRemaining=0;s.mechanisms=[];
 s.board=Object.fromEntries([3,4].map(c=>[E.key(0,c),{r:0,c,color:"rose",type:"normal"}]));
 s.current="rose";if(s.boss){s.boss.stage=3;s.goal={kind:"guard",target:1,done:0};if(s.boss.move)s.boss.move.color="rose";}
 E.shoot(s,E.OX,E.OY-100);
}
function cross(s,wave){
 clear(s,wave);assert.equal(s.phase,"draft");assert.ok(E.choose(s,s.offers[0]));
}
const reload=s=>prepareSave({profile:P.normalize(),run:s}).run;
test("new expeditions connect all paths to five mastery rewards and a matching build",()=>{
 for(const {id} of E.heroes)for(const path of [0,1,2]){
  const f=G.affinity(id,path);assert.ok(f);
  for(const tier of [1,2,3,4,5]){
   const s=start(81,id,{path,tier});s.build={};
   assert.deepEqual(T.rules(s).map(a=>a[1]),T.schools[id][path].slice(0,tier));
   assert.deepEqual(T.rules(reload(s)),T.rules(s));
  }
 }
 assert.equal(Object.values(T.schools).flat(2).length,120);
 for(const f of G.families){
  const s=start();s.build={};
  for(const [i,k] of T.thresholds.entries()){
   s.build[f.ids[0]]=k;
   assert.deepEqual(T.rules(s).map(a=>a[1]),T.tracks[f.name].slice(0,i+1));
  }
 }
});
test("individual techniques affect the volley or the settlement of the shot",()=>{
 const rules=[...Object.values(T.schools).flat(2),...Object.values(T.tracks).flat(),...Object.values(T.guards).flatMap(a=>[a[2],a[4]])];
 const s=start(71,"pip",{path:0,tier:1});s.build={};
 // Isolate each rule in an equipped path slot to catch misspelled objectives and operations.
 const original=T.schools.pip[0][0];
 try{
  for(const rule of rules){
   T.schools.pip[0][0]=rule;
   const x=structuredClone(s),g=rule.split(" ")[0];
   assert.doesNotMatch(T.describe(rule),/undefined/);
   x.momentum=7;x.gold=65;x.shots=3;x.streak=g==="fourth"?4:3;x.offset=40;x.progression.alchemy=2;
   x.board={k:{type:"normal"}};x.feedRemaining=2;x.flowDelay=0;
   const owner={root:"thorn",hoard:"toad",gear:"golem",pylon:"roc",image:"mirror"}[g];if(owner)x.boss={id:owner,countdown:3};
   const r={banks:2,matched:g==="miss"?0:g==="exact"?3:7,special:["homing","split","pierce","rainbow"].includes(g)?g:"bomb",
    reactions:[{kind:"bomb"},{kind:"bomb"},{kind:"charge"}],removed:[1,2,3].map(color=>({color})),move:{hit:["root","hoard","gear","pylon","image"].includes(g)},
    counter:g==="counter",wardDamage:1,finish:{gold:9},cracked:2,dropped:g==="smallDrop"?2:9,momentum:{before:10}};
   const pools=Object.fromEntries("near ring same low chain echo shell thaw void sides".split(" ").map(op=>[op,["k"]]));
   const before=()=>JSON.stringify([x.gold,x.shots,x.momentum,x.offset,x.feedAt,x.board,x.progression.discount,x.boss?.countdown]);
   const old=before(),calls=[];
   T.volley(x,r,pools,(list,n)=>calls.push(n),new Set());
   T.reward(x,r,(_,id)=>calls.push(id),!!r.counter);
   assert.ok(calls.length||old!==before(),rule);
  }
 }finally{T.schools.pip[0][0]=original;}
});
test("precision finishes discount stock, elite rewards follow the equipped path",()=>{
 const s=start(81,"pip",{tier:3,path:1,rank:5});cross(s,1);
 assert.ok(G.affinity("pip",1).ids.includes(s.progression.prize));
 const copy=reload(s);E.chooseRoute(copy,"elite");const k=copy.progression.prize,n=copy.build[k]||0;clear(copy,2);
 assert.equal(copy.build[k],n+1);
 assert.ok(E.chooseRoute(s,"shop"));assert.equal(s.shop.find(i=>i.kind==="ammo").cost,4);
 assert.deepEqual(s.shop.filter(i=>i.tier).map(i=>i.cost),[18,31,56]);
 assert.equal(s.progression.discount,0);
});
test("merchant services are exclusive, capped, persist, and ban removed ranks",()=>{
 const s=start();cross(s,1);E.chooseRoute(s,"shop");s.gold=100;s.build={fire:2,storm:2};
 const copy=reload(s);assert.ok(E.service(copy,"fire","duplicate"));assert.equal(copy.build.fire,4);
 assert.equal(copy.build.inferno,1);assert.equal(copy.gold,68);assert.equal(E.service(reload(copy),"storm","remove"),false);
 assert.ok(E.service(s,"fire","remove",E.trades(s)[0]));assert.equal(s.gold,85);assert.ok(s.build[s.progression.replacement]);
 assert.ok(!E.studyOptions(s).includes("fire"));E.leaveShop(s);clear(s,2);
 assert.ok(!s.offers.includes("fire"));assert.ok(!E.trackRecipe(s,"inferno"));
});
test("Apex tracking expands prerequisites and biases a future draft and workshop",()=>{
 const s=start();s.build={fire:1};
 assert.deepEqual(E.recipeNeeds(s,"supernova").sort(),["fire","flare","storm"]);
 assert.ok(E.trackRecipe(s,"supernova"));clear(s,1);assert.ok(s.offers.includes("fire"));
 E.choose(s,"fire");assert.ok(s.routeOffers.includes("workshop"));
 const copy=reload(s);E.chooseRoute(copy,"workshop");assert.ok(E.study(copy,"fire"));assert.equal(copy.build.inferno,1);
 assert.equal(copy.progression.target,"supernova");
});
test("forks vary across seeds, keep the merchant, and retain deterministic choices",()=>{
 const forks=new Set();
 for(let i=0;i<15;i++){
  const s=start(i+5);cross(s,1);forks.add(s.routeOffers.join());
  assert.equal(new Set(s.routeOffers).size,4);assert.ok(s.routeOffers.includes("shop"));
  assert.deepEqual(reload(s).routeOffers,s.routeOffers);
 }
 assert.ok(forks.size>3);
});
test("each guardian sells a unique tactic, respects its crest and requires its own challenge",()=>{
 for(const [id,guard] of Object.entries(T.guards)){
  const s=start(71,"pip",{crests:[id],tier:3,path:0,rank:1});
  s.world=E.guardians.findIndex(a=>a.some(g=>g.id===id));s.plannedGuardian=id;cross(s,4);
  assert.equal(s.boss.id,id);s.gold=8;
  assert.ok(E.prepareFight(s,"tactic"));assert.equal(s.gold,0);
  assert.ok(T.rules(reload(s)).some(([name,rule])=>name===guard[3]&&rule===guard[4]));
  const p=P.normalize();s.build={bank:3};s.progression.triggers=1;Object.assign(s.progression.mastery,{hits:3,stages:[1,2]});
  s.progression.progress=guard[1];clear(s,5);
  assert.equal(s.phase,"won");G.awardProgress(p,s);
  assert.ok(p.progress.marks[id].counter);assert.ok(P.normalize(p).progress.badges["pip-0"]);
 }
});

test("a guardian tactic waits for that guardian's own move",()=>{
 const s=start();cross(s,4);
 s.boss.id="toad";s.progression.prep="tactic";
 const n=s.boss.countdown;
 for(const hit of [false,true]){
  T.reward(s,{matched:3,removed:[],move:{hit},momentum:{before:0}},()=>{});
  assert.equal(s.boss.countdown,n+(hit?2:0));
 }
});
test("awakening progress and tactics reset for the next guardian, even after restoring a save",()=>{
 const s=start(71,"ember",{rank:9});cross(s,4);s.gold=90;
 assert.ok(E.prepareFight(s,"tactic"));s.progression.progress=10;
 clear(s,5);const next=reload(s);
 assert.equal(next.phase,"prepare");assert.ok(next.progression.defeats[0].awakened);
 assert.equal(next.progression.progress,0);assert.equal(next.progression.prep,null);
 assert.ok(E.prepareFight(next,"reserve"));clear(next,5);
 assert.equal(next.progression.defeats[1].awakened,false);
});
