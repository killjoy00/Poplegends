import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as P from "../public/profile.mjs";
import * as G from "../public/progression.mjs";
import {prepareSave} from "../public/vault.mjs";

const fresh=(progression={},opts={})=>E.start(81,"expedition","ember",0,0,{
 flowRules:1,formationRules:2,finaleRules:1,duelRules:4,guardianPressureRules:1,heroDraftRules:1,
 guardianPlanRules:1,routes:true,progression,...opts});
function checkpoint(s,n=1){
 s.wave=n;s.phase="play";s.flowCursor=s.flowReserve.length;s.feedRemaining=0;s.mechanisms=[];
 s.board=Object.fromEntries([3,4].map(c=>[E.key(0,c),{r:0,c,color:"rose",type:"normal"}]));
 s.current="rose";E.shoot(s,E.OX,E.OY-100);assert.equal(s.phase,"draft");
}
const reload=s=>prepareSave({profile:P.normalize(),run:s}).run;
test("every recipe activates at its last prerequisite without buying a second copy",()=>{
 for(const a of E.abilities.filter(a=>a.requires)){
  const s=fresh();const id=Object.keys(a.requires).find(k=>!E.abilities.find(b=>b.id===k).requires);
  s.build={...a.requires};s.build[id]--;s.phase="draft";s.offers=[id];
  assert.ok(E.choose(s,id),a.id);assert.equal(s.build[a.id],1,a.id);
  assert.ok(s.progression.earned.includes(a.id));assert.equal(s.phase,"route");
  assert.equal(reload(s).build[a.id],1);
 }
});
test("starter perks can evolve immediately and the merchant can complete a second recipe",()=>{
 const s=fresh({},{perks:{arsenal:2}});assert.equal(s.build.inferno,1);
 checkpoint(s);assert.ok(E.choose(s,s.offers[0]));assert.ok(E.chooseRoute(s,"shop"));
 s.gold=100;s.build.storm=1;assert.ok(E.studyOptions(s).includes("storm"));
 assert.ok(E.study(s,"storm"));assert.equal(s.build.firestorm,1);assert.equal(s.gold,80);
 assert.equal(E.study(reload(s),"storm"),false);
});
test("merchant sells, restocks ammunition and prevents reselling after reload",()=>{
 const s=fresh();s.relics=["suncoin"];checkpoint(s);E.choose(s,s.offers[0]);E.chooseRoute(s,"shop");
 const i=s.shop.findIndex(x=>x.kind==="sell"),start=s.gold;
 assert.ok(E.buy(s,i));assert.equal(s.gold,start+6);assert.ok(!s.relics.includes("suncoin"));
 assert.equal(E.buy(reload(s),i),false);
 const j=s.shop.findIndex(x=>x.kind==="ammo");assert.ok(E.buy(s,j));assert.equal(s.gold,start-2);
 assert.ok(E.leaveShop(s));assert.equal(E.buy(s,j),false);
});
test("route and rank choices survive checkpoints while old runs retain automatic advance",()=>{
 for(const rank of [0,4,10]){
  const s=fresh({rank});
  const topChains=Object.values(s.board).filter(b=>b.r===0&&b.type==="chain").length;
  assert.equal(topChains,rank>=4?2:0);
  checkpoint(s);assert.equal(s.offers.length,3);
  assert.ok(E.choose(s,s.offers[0]));assert.equal(s.phase,"route");
  assert.deepEqual(reload(s).routeOffers,[rank>=5?"elite":"trail","shop","cache","treasury"]);
  assert.ok(E.chooseRoute(s,"cache"));assert.equal(s.phase,"relic");assert.ok(E.chooseRelic(s,s.relicOffers[0]));
  assert.equal(s.phase,"play");assert.equal(E.chooseRoute(s,"cache"),false);
 }
 const old=fresh(null);checkpoint(old);E.choose(old,old.offers[0]);assert.equal(old.phase,"play");
});
test("crafting and preference reserve a relic, awakening carries into guardian prep",()=>{
 const id="guardian_coolingcore",s=fresh({preferred:id,attuned:["forge"]},{blueprintRelics:[id,"guardian_galefin"]});
 checkpoint(s,2);assert.deepEqual(s.checkpointRelics,[id]);assert.ok(E.chooseCheckpointRelic(s,id));
 E.chooseRoute(s,"trail");checkpoint(s,4);E.choose(s,s.offers[0]);assert.equal(s.phase,"prepare");
 assert.ok(s.ammo.pierce>=1);const saved=reload(s),n=saved.boss.countdown;assert.ok(E.prepareFight(saved,"ward"));
 assert.equal(saved.boss.countdown,n+2);assert.equal(E.prepareFight(saved,"ward"),false);
});
test("both guardians must fall at rank nine and each gets its own achievement record",()=>{
 const s=fresh({rank:9});checkpoint(s,4);E.choose(s,s.offers[0]);
 const first=s.boss.id,kept=id=>id==="slime"?"kraken":id;
 for(let i=0;i<2;i++){
  assert.equal(s.phase,"prepare");assert.ok(E.prepareFight(s,"reserve"));
  s.duelCounters=2;s.board={"0:3":{r:0,c:3,color:"rose",type:"normal"},"0:4":{r:0,c:4,color:"rose",type:"normal"}};
  s.current="rose";s.boss.stage=2;s.mechanisms=[];s.goal={kind:"clear",target:0,done:0};
  E.shoot(s,E.OX,E.OY-100);
  if(!i){assert.notEqual(s.boss.id,first);assert.equal(reload(s).phase,"prepare");}
 }
 assert.equal(s.phase,"won");const p=P.normalize();P.settle(p,s);
 assert.equal(p.progress.best[0],9);assert.equal(G.rankOptions(p,0).max,10);
 assert.equal(p.progress.marks[kept(first)].counter,true);assert.equal(p.progress.marks[kept(s.boss.id)].counter,false);
 assert.equal(p.records.trophies[kept(first)],1);assert.equal(p.records.trophies[kept(s.boss.id)],1);
 assert.equal(P.settle(p,s),null);assert.equal(p.progress.marks[kept(first)].crest,true);
 assert.equal(p.history[0].ascension,9);
});
test("all paths trigger on their own conditions and mastery bounds persist across saves",()=>{
 const p=P.normalize({heroXP:{ember:99},progress:{paths:{ember:1},selected:[10]}});
 assert.equal(G.options(p,"ember",0).tier,0);assert.equal(G.options(p,"ember",0).rank,0);
 for(const h of E.heroes)for(const path of [0,1]){
  const s=fresh({tier:3,path});s.hero=h.id;s.streak=3;s.shots=2;s.gold=0;
  const reward=G.pathFor(s)[2],r={matched:G.pathFor(s)[1]==="Match exactly 3"?3:5,banks:1,cracked:1,dropped:4,momentum:{}};
  for(let i=0;i<2;i++)G.pathReward(s,r,(run,id)=>{run.ammo[id]=1;});
  assert.ok(r.technique);assert.equal(s.momentum,2);
  assert.ok(reward==="gold"?s.gold===4:reward==="relief"?s.shots===1:s.ammo[reward]===1);
 }
});
test("treasury doubles eligible survivors once and workshop grants exactly one free lesson",()=>{
 const s=fresh();checkpoint(s);E.choose(s,s.offers[0]);assert.ok(E.chooseRoute(s,"treasury"));
 s.flowCursor=s.flowReserve.length;s.feedRemaining=0;s.mechanisms=[];s.build={fire:1};s.current="rose";
 s.board=Object.fromEntries([0,1,3,4,7,8].map(c=>[E.key(0,c),{r:0,c,color:c===3||c===4?"rose":"mint",type:"normal"}]));
 const r=E.shoot(s,E.OX,E.OY-100);assert.ok(r.finish.gold>0);assert.equal(r.vaultGold,r.finish.gold);
 assert.equal(s.stageResults.at(-1).extraGold,r.vaultGold);
 E.choose(s,s.offers[0]);assert.ok(E.chooseRoute(s,"workshop"));s.gold=0;
 const id=E.studyOptions(s)[0];assert.ok(E.study(s,id));assert.equal(s.gold,0);assert.deepEqual(E.studyOptions(reload(s)),[]);
});
test("all six canonical families have observable shot or reward effects",()=>{
 for(const f of G.families){
  const s=fresh();s.build={[f.ids[0]]:3};s.shots=2;s.momentum=0;s.streak=4;s.progression.alchemy=2;
  const result={matched:f.id==="ricochet"?3:6,banks:1,wardDamage:1,special:"bomb",dropped:6,finish:{},momentum:{before:2}};
  const gold=s.gold,feed=s.feedAt;
  const given=[];G.familyEffects(s,result,(_,id)=>given.push(id));
  assert.ok(given.length||s.gold>gold||s.momentum>0||s.shots<2||s.feedAt>feed,f.name);
 }
});
