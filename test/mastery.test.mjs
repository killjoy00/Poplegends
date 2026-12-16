import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as G from "../public/progression.mjs";
import * as T from "../public/techniques.mjs";
import * as P from "../public/profile.mjs";
import {prepareSave} from "../public/vault.mjs";

function start(seed=81,hero="ember",options={}){
 return E.start(seed,"expedition",hero,0,0,{flowRules:1,formationRules:2,finaleRules:1,duelRules:4,
  guardianPressureRules:1,heroDraftRules:1,guardianPlanRules:1,routes:true,
  progression:{...G.options(P.normalize(),hero,0),...options}});
}
function clear(s,wave){
 s.wave=wave;s.phase="play";s.flowCursor=s.flowReserve.length;s.feedRemaining=0;s.mechanisms=[];
 s.board=Object.fromEntries([3,4].map(c=>[E.key(0,c),{r:0,c,color:"rose",type:"normal"}]));
 s.current="rose";E.shoot(s,E.OX,E.OY-100);
}
function cross(s,wave){
 clear(s,wave);assert.equal(s.phase,"draft");assert.ok(E.choose(s,s.offers[0]));
}
const reload=s=>prepareSave({profile:P.normalize(),run:s}).run;
import * as M from "../public/mastery.mjs";

const result=(extras={})=>({matched:3,banks:0,dropped:0,removed:[],momentum:{level:0},...extras});
function badge(s){
 const p=P.normalize();
 const win=structuredClone(s);
 win.phase="won";win.last={bossDefeated:true};
 G.awardProgress(p,win);
 return !!p.progress.badges[G.badgeKey(s.hero,s.progression.path)];
}
test("Sharpshooter requires triples in different stages, independent of starting ranks and passive discounts",()=>{
 const s=start(99,"pip",{rank:1,tier:3,path:1});s.build={focus:3};
 for(const wave of [1,2,3]){
  s.wave=wave;
  const r=result({matched:5,finish:{gold:4}});
  T.reward(s,r,()=>{});M.resolve(s,r,()=>{});
 }
 assert.equal(s.progression.discount,4);assert.equal(s.progression.triggers,3);
 assert.equal(s.progression.mastery.hits,0);assert.equal(badge(s),false);
 for(let i=0;i<3;i++)clear(s,3);
 assert.equal(badge(s),false);
 const copy=reload(s);clear(copy,4);assert.ok(badge(copy));
 copy.progression.rank=0;assert.equal(badge(copy),false);
 copy.progression.rank=1;copy.build.focus=2;assert.equal(badge(copy),false);
 const old=start(99,"pip",{masteryRules:0,rank:1,tier:3,path:1});
 old.build={focus:3};old.progression.triggers=1;
 assert.ok(badge(reload(old)));
});
test("each path needs its own evolution and held relic, and awakening adds pressure relief",()=>{
 for(const {id} of E.heroes)for(const path of [0,1]){
  const s=start(22,id,{path,tier:3}),p=s.progression,[recipe,g,ammo]=M.pairing(s);
  assert.ok(E.abilities.some(v=>v.requires&&v.id===recipe));
  assert.equal(E.relics.find(v=>v.id===p.partner).guardian,g);
  const r=result({matched:M.goals[id][path][0].includes("exactly")?3:6,banks:2,reactions:[{kind:"bomb"}],cracked:1,dropped:5});
  const prizes=[],give=(_,k)=>prizes.push(k);
  s.streak=3;s.shots=2;
  M.resolve(s,r,give);s.build[recipe]=1;M.resolve(s,r,give);
  assert.equal(prizes.length,0);
  s.relics=[p.partner];M.resolve(s,r,give);assert.deepEqual(prizes,[ammo]);assert.equal(s.shots,2);
  p.links[g]=p.partner;M.resolve(s,r,give);assert.equal(s.shots,1);assert.equal(p.mastery.counts["Path combo"],2);
 }
});
test("merchants skip one fork and free relic sources exclude legendary items",()=>{
 const offered=new Set();
 for(let seed=1;seed<=64;seed++){
  const s=start(seed);cross(s,1);const copy=reload(s);
  E.chooseRoute(s,"shop");const stock=s.shop.filter(i=>i.tier==="Legendary");
  assert.equal(stock.length,1);assert.ok(M.legendary[stock[0].id]);offered.add(stock[0].id);
  E.leaveShop(s);cross(s,2);assert.ok(!s.routeOffers.includes("shop"));
  copy.routeOffers=["cache"];E.chooseRoute(copy,"cache");
  assert.deepEqual(copy.relicOffers.map(T.relicTier),["Rare","Common","Common"]);
  E.chooseRelic(copy,copy.relicOffers[0]);cross(copy,2);E.chooseRoute(copy,"shop");
  assert.equal(copy.shop.filter(i=>i.tier==="Rare").length,2);
  const elite=start(seed,"pip",{rank:5});cross(elite,1);E.chooseRoute(elite,"elite");clear(elite,2);
  assert.equal(T.relicTier(elite.last.eliteRelic),"Rare");
 }
 assert.equal(offered.size,5);
});
test("route discounts, workshop credit and guardian protection persist and spend once",()=>{
 const s=start();cross(s,1);E.chooseRoute(s,"trail");cross(s,2);
 assert.ok(!s.routeOffers.includes("trail"));
 const t=reload(s);E.chooseRoute(t,"shop");assert.equal(t.shop.find(i=>i.kind==="ammo").cost,5);
 assert.equal(t.progression.mastery.coupon,0);
 const u=start();u.build={fire:1};cross(u,1);u.routeOffers=["workshop"];E.chooseRoute(u,"workshop");
 assert.ok(E.study(u,E.studyOptions(u)[0]));E.leaveShop(u);cross(u,2);
 u.build.storm=1;E.chooseRoute(u,"shop");u.gold=0;
 assert.ok(E.study(u,"storm"));assert.equal(u.progression.mastery.lesson,false);assert.equal(u.phase,"shop");
 M.visit(u,"sanctuary");M.visit(u,"elite");u.route="treasury";M.resolve(u,result({finish:{gold:10}}),()=>{});
 cross(u,4);const duel=reload(u);assert.equal(M.price(duel,"ward"),13);
 duel.gold=13;assert.ok(E.prepareFight(duel,"ward"));assert.equal(duel.gold,0);
 duel.shots=1;M.protect(duel,result({matched:0}));assert.equal(duel.shots,0);
 duel.shots=1;M.protect(duel,result({matched:0}));assert.equal(duel.shots,1);
});
function volley(s,event){
 const keys=["a","b","c","d","e","f"];
 s.board=Object.fromEntries(keys.map((k,i)=>[k,{r:0,c:[0,8,3,3,4,2][i],type:["bomb","armor","ice","normal","charge","normal"][i]}]));
 const hit=[];
 M.strike(s,event,{low:keys,ring:keys,echo:["a"],near:keys,shell:["b","c"],sides:["a","b"],thaw:["c"]},(list,n)=>hit.push(...list.slice(0,n)),new Set(),3);
 return hit;
}
test("all ten capstones add gameplay effects at five ranks",()=>{
 for(const d of G.disciplines){
  const s=start(),m=s.progression.mastery;
  s.build={[d.ids[0]]:4};s.momentum=10;s.gold=70;s.streak=d.name==="Summoner"?4:3;
  const r=result({banks:2,dropped:7,special:d.name==="Alchemy"?"rainbow":"bomb"});
  const run=()=>{volley(s,r);M.resolve(s,r,()=>{});return m.shield||m.fall||m.counts[d.name];};
  assert.ok(!run(),d.name);s.build[d.ids[0]]=5;assert.ok(run(),d.name);
 }
});
test("legendary mechanics apply on their own board events",()=>{
 const s=start(),m=s.progression.mastery;s.relics=Object.keys(M.legendary);
 s.shots=1;M.protect(s,result({matched:0}));assert.equal(s.shots,0);
 s.shots=1;M.protect(s,result({matched:0}));assert.equal(s.shots,1);
 M.resolve(s,result({finish:{gold:10},special:"rainbow"}),()=>{});
 assert.ok(m.lesson&&m.echo);volley(s,result());assert.equal(m.counts["Echo blast"],1);
 volley(s,result({banks:2}));volley(s,result({special:"pierce"}));
 assert.equal(m.counts["Comet Stone"],1);assert.equal(m.counts["Brass Claw"],1);
});
test("each awakened relic has a distinct additional effect requiring ownership",()=>{
 for(const a of E.relics.filter(v=>v.guardian)){
  const s=start(),m=s.progression.mastery;s.streak=3;s.progression.links[a.guardian]=a.id;
  const run=()=>{
   M.resolve(s,result({cracked:1,dropped:4,removed:[1,2,3].map(color=>({color}))}),()=>{});
   M.interrupt(s);volley(s,result({special:"rainbow",banks:2}));
  };
  run();assert.deepEqual(m.counts,{});s.relics=[a.id];run();assert.equal(Object.keys(m.counts).length,1,a.id);
 }
});

test("Pip's two-bubble bank earns Ricochet mastery once, but not Sharpshooter",()=>{
 for(const path of [0,1]){
  const s=start(8,"pip",{path,tier:1});
  const result=E.shoot(s,E.OX+Math.tan(-70*Math.PI/180)*100,E.OY-100);
  assert.ok(result.banks>0);
  assert.equal(result.matched,2);
  assert.equal(result.heroFeat,"pip");
  assert.equal(s.progression.mastery.hits,path===0?1:0);
  assert.deepEqual(s.progression.mastery.stages,path===0?[1]:[]);
 }
});
