import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as P from "../public/profile.mjs";
import * as G from "../public/progression.mjs";
import * as I from "../public/investments.mjs";
import {prepareSave} from "../public/vault.mjs";

function start(p=P.normalize(),extras={}){
 return E.start(81,"expedition",p.hero,p.upgrades.focus,0,{
  routes:true,openingRules:1,styleRules:1,flowRules:1,formationRules:2,duelRules:4,finaleRules:1,
  guardianPlanRules:1,guardianFormationRules:1,guardianPressureRules:1,guardianAmmoRules:1,heroDraftRules:1,
  progression:G.options(p,p.hero,0),training:P.trainingOptions(p),launcher:p.launcher,perks:p.upgrades,...extras});
}
test("all 90 linear hero, launcher, and companion investments require ownership, mastery, and price",()=>{
 const p=P.normalize({rescued:6,campaigns:{lumi:{completed:true},rook:{completed:true},nyx:{completed:true}}});
 assert.ok(!P.buyInvestment(p,"hero","pip")&&!P.buyInvestment(p,"launcher","comet"));
 assert.ok(!P.buyInvestment(p,"hero","sprig"));
 for(const kind of ["hero","launcher","companion"])for(const {id} of kind==="hero"?E.heroes:kind==="launcher"?E.launchers:E.companions){
  if(kind==="hero")p.unlockedHeroes.push(id);else if(kind==="launcher")p.unlockedLaunchers.push(id);
  assert.equal(I.training[id].length,5);
  for(const [i,cost] of I.prices[kind].entries()){
   p.coins=cost;
   if(kind==="hero"){
    p.heroXP[id]=99+200*i;assert.equal(P.buyInvestment(p,kind,id),false);
    p.heroXP[id]++;
   }
   p.coins--;assert.equal(P.buyInvestment(p,kind,id),false);p.coins++;
   assert.ok(P.buyInvestment(p,kind,id));assert.equal(p.coins,0);
   assert.equal(P.normalize(structuredClone(p)).investments[id],i+1);
  }
  p.coins=999;assert.equal(P.buyInvestment(p,kind,id),false);
 }
 assert.equal(P.trainingOptions(p).team.filter((v,i,a)=>a.indexOf(v)===i).length,8);
 assert.equal(P.trainingOptions(p).team2.length,8);
 assert.equal(P.trainingOptions(p).masterworkLaunchers.length,5);
 assert.equal(P.trainingOptions(p).masterworkCompanions.length,5);
});
test("mastery grants a team bonus without purchase and snapshots survive resume",()=>{
 const p=P.normalize({heroXP:{lumi:300},investments:{sprig:1},coins:100});
 const s=start(p);assert.deepEqual(s.training.team,["lumi"]);assert.equal(s.ammo.rainbow,1);
 assert.ok(P.buyInvestment(p,"launcher","sprig"));assert.equal(start(p).training.launcher,2);
 assert.ok(I.gift(s,"lumi"));
 const {run}=prepareSave({profile:p,run:s});assert.equal(run.training.launcher,1);
 assert.ok(!I.gift(run,"lumi"));assert.ok(!I.gift(run,"ember"));
 assert.ok(!E.start(81,"daily","ember",0,0,{training:P.trainingOptions(p)}).training);
 assert.ok(!start(p,{campaign:true}).training);
});
test("shot rewards stack across sources and respect board and expedition limits",()=>{
 const s=start(P.normalize({heroXP:{pip:300,volt:300},unlockedHeroes:["ember","lumi","volt","pip"],hero:"pip",
  unlockedLaunchers:["sprig","comet"],launcher:"comet",investments:{pip:2,comet:2}}));
 const ammo=[],gold=s.gold;
 const hit=()=>{s.last={banks:2,dropped:3};I.afterShot(s,3,false,(_,id)=>ammo.push(id),()=>{});};
 hit();hit();assert.equal(s.gold,gold+6);assert.deepEqual(ammo,["split","bomb"]);
 s.wave++;hit();assert.equal(s.gold,gold+9);assert.equal(ammo.length,4);
});
test("merchant offers survive reload, reject forged choices and commit once",()=>{
 const s=start();s.phase="shop";s.route="shop";s.shop=[];s.gold=100;s.build={fire:1};
 for(const n of [1,2,3,4]){
  s.build.fire=n;assert.equal(E.duplicatePrice(s,"fire"),[0,16,32,32,16][n]);
 }
 const before=structuredClone(s),offers=E.trades(s);
 assert.equal(new Set(offers).size,2);assert.equal(E.service(s,"fire","remove","fire"),false);
 assert.deepEqual(s,before);
 const {run}=prepareSave({profile:P.normalize(),run:s});
 assert.deepEqual(E.trades(run),offers);
 assert.ok(E.service(run,"fire","remove",offers[1]));
 assert.equal(run.gold,85);assert.equal(run.build[offers[1]],1);assert.ok(!run.build.fire);
 assert.ok(!E.service(run,offers[1],"duplicate"));
});
test("max market has additional stock, resale respects rarity, and Ascension 7 keeps full relic choice",()=>{
 for(const rank of [0,7]){
  const p=P.normalize({upgrades:{market:5}});
  const s=start(p);s.progression.rank=rank;
  s.phase="route";s.routeOffers=["shop"];s.relics=["suncoin"];
  assert.ok(E.chooseRoute(s,"shop"));
  const stock=s.shop.filter(v=>v.kind==="relic");
  assert.equal(stock.length,4);
  assert.equal(new Set(stock.map(v=>v.id)).size,stock.length);
  assert.equal(s.shop.find(v=>v.kind==="sell").cost,-6);
 }
});
test("expedition milestones charge and pay once",()=>{
 const p=P.normalize({upgrades:{reroll:3,spark:3}});
 const s=start(p,{signatureUnlocked:true});s.energy=E.signatureCost(s);
 assert.ok(E.activate(s));assert.equal(s.energy,1);s.armed=null;s.energy=E.signatureCost(s);
 assert.ok(E.activate(s));assert.equal(s.energy,0);
 s.phase="draft";s.rerolls=0;s.offers=["fire"];s.gold=5;
 assert.ok(E.spendGold(s));assert.equal(s.gold,0);assert.equal(E.rerollPrice(s),10);
 s.phase="won";s.score=0;s.bossWins=1;assert.equal(E.reward(s),70);
 s.contractId="routes";s.routeHistory=["trail","shop","cache","elite","guardian"].map((id,i)=>({wave:i+1,id}));
 assert.equal(E.reward(s),85);s.contractId="evolve";
 for(const a of E.abilities.filter(a=>a.requires).slice(0,2))s.build[a.id]=1;
 assert.equal(E.reward(s),92);
});
test("the purchase budget excludes free recruits and earned mastery",()=>{
 const sum=values=>values.reduce((a,b)=>a+b,0);
 const perks=sum(E.perks.flatMap(u=>Array.from({length:u.max},(_,i)=>P.perkPrice(u,i))));
 const training=E.heroes.length*sum(I.prices.hero)+E.launchers.length*sum(I.prices.launcher)+E.companions.length*sum(I.prices.companion);
 const core=perks+training+sum([...P.forgeCapabilities,...E.launchers].map(v=>v.cost));
 assert.equal(core,19684);
 assert.equal(core+sum(E.relics.filter(v=>v.guardian).map(v=>v.recipeCost)),20134);
});
test("rare and legendary relics sell once, guardian relics never enter resale",()=>{
 const s=start();s.phase="route";s.routeOffers=["shop"];E.chooseRoute(s,"shop");
 const items=s.shop.filter(v=>v.tier==="Rare"||v.tier==="Legendary");
 assert.equal(items.length,2);
 s.relics=[...items.map(v=>v.id),E.relics.find(v=>v.guardian).id];
 s.wave++;s.phase="route";s.routeOffers=["shop"];E.chooseRoute(s,"shop");
 const sales=s.shop.filter(v=>v.kind==="sell");
 assert.deepEqual(sales.map(v=>v.cost),[-10,-15]);
 const gold=s.gold;
 for(const item of sales){
  assert.ok(E.buy(s,s.shop.indexOf(item)));
  assert.ok(!E.buy(s,s.shop.indexOf(item)));
 }
 assert.equal(s.gold,gold+25);
});

test("Field Kit owns the opening bomb once per board, with no separate score track",()=>{
 assert.ok(!E.perks.some(u=>u.id==="opening"));
 assert.equal(new Set(E.abilities.map(a=>a.name)).size,E.abilities.length);
 const s=start(P.normalize({upgrades:{fieldkit:3}})),ammo=[];
 const hit=()=>{s.last={banks:0,dropped:0};I.afterShot(s,5,false,(_,id)=>ammo.push(id),()=>{});};
 s.encounterShots=3;hit();hit();s.wave++;s.encounterShots=4;hit();
 assert.deepEqual(ammo,["bomb"]);
});
test("story and endless progress pay eligible quests once without entering Heroes",()=>{
 for(const mode of ["expedition","popocalypse"]){
  const p=P.normalize({heroXP:{ember:99}});
  const s=E.start(71,mode,"ember",0,0,mode==="expedition"?{campaign:true}:{});
  s.phase="lost";const before=p.coins;
  const receipt=P.settle(p,s);
  assert.equal(p.coins-before,receipt.amount);
  assert.ok(p.signatureHeroes.includes("ember"));
  assert.equal(P.settle(p,s),null);
  assert.equal(P.claimQuest(p,"ember","ember:initiate"),false);
 }
});
