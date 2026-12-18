// Play full accounts. The stopping point excludes cosmetic collection and optional
// guardian shortcuts, both reported separately. No injected XP, ranks or victories.
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as P from "../public/profile.mjs";
import * as G from "../public/progression.mjs";
import {chooseShot,chooseUpgrade} from "./balance-expedition.mjs";
const plans={
 roster:["hero","launcher","gear","cap","perk"],
 forge:["perk","cap","gear","launcher","hero"],
 economy:["income","cap","gear","launcher","hero","perk"],
 collector:["look","craft","hero","gear","launcher","cap","perk"],
 cheapest:[]
};
function spend(p,plan){
 const order=plans[plan];
 for(;;){
  const items=[];
  function add(type,cost,buy){items.push({priority:order.indexOf(type),cost,buy});}
  for(const u of E.perks)if(p.upgrades[u.id]<u.max)
   add(plan==="economy"&&["market","fortune"].includes(u.id)?"income":"perk",P.perkPrice(u,p.upgrades[u.id]),()=>P.buyPerk(p,u.id));
  for(const c of P.forgeCapabilities)if(!p.forgeUnlocks.includes(c.id))
   add(plan==="economy"&&c.id==="expeditioncontracts"?"income":"cap",c.cost,()=>P.buyCapability(p,c.id));
  for(const l of E.launchers)if(!p.unlockedLaunchers.includes(l.id))add("gear",l.cost,()=>P.unlock(p,"launcher",l.id));
  for(const kind of ["hero","launcher"])for(const id of kind==="hero"?p.unlockedHeroes:p.unlockedLaunchers){
   const item=P.investment(p,kind,id);
   if(item.available)add(kind,item.cost,()=>P.buyInvestment(p,kind,id));
  }
  if(plan==="collector"){
   for(const id of p.unlockedHeroes)for(const look of P.costumeCatalog.filter(v=>v.cost))
    if(!p.costumes[id].includes(look.id))add("look",look.cost,()=>P.equipCostume(p,id,look.id));
   for(const r of E.relics)if(r.guardian&&p.discoveredGuardianBlueprints.includes(r.guardian)&&!p.craftedGuardianRelics.includes(r.id))
    add("craft",r.recipeCost,()=>P.craftGuardianRelic(p,r.id));
  }
  const pick=items.filter(i=>i.cost<=p.coins).sort((a,b)=>a.priority-b.priority||a.cost-b.cost)[0];
  if(!pick)return;
  assert.ok(pick.buy());
 }
}
const policy=process.argv[2]||"greedy";
for(const plan of process.argv.slice(3).length?process.argv.slice(3):Object.keys(plans)){
 const p=P.normalize({introDone:true,coins:20});
 let contracts=0,earned=0,trainingAt=null,gearAt=null;
 for(let i=1;i<=150;i++){
  spend(p,plan);
  const hero=p.unlockedHeroes[(i-1)%p.unlockedHeroes.length],world=p.unlockedWorld<4?p.unlockedWorld:(i-1)%5;
  const launcher=p.unlockedLaunchers[(i-1)%p.unlockedLaunchers.length];
  let seed=1009+i*7919;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const s=E.start(seed,"expedition",hero,p.upgrades.focus,world,{routes:true,openingRules:1,styleRules:1,flowRules:1,formationRules:2,duelRules:4,finaleRules:1,
   guardianPlanRules:1,guardianFormationRules:1,guardianPressureRules:1,guardianAmmoRules:1,heroDraftRules:1,journey:P.nextExpedition(p),
   progression:G.options(p,hero,world),launcher,training:P.trainingOptions(p),perks:p.upgrades,forgeUnlocks:p.forgeUnlocks,
   blueprintRelics:p.craftedGuardianRelics,heroSkills:P.talents(p,hero),signatureUnlocked:p.signatureHeroes.includes(hero),
   companion:p.companion,contractId:plan==="economy"?"bank":null});
  for(let turn=0;turn<600&&!["won","lost"].includes(s.phase);turn++){
   if(s.phase==="play"){
    if(s.signatureUnlocked&&!s.armed&&s.energy>=E.signatureCost(s))E.activate(s);
    const shot=chooseShot(E,s,policy,random);
    if(shot?.swap)E.swap(s);
    if(!shot?.match&&s.ammo.bomb&&!s.armed)E.arm(s,"bomb");
    assert.ok(E.shoot(s,shot?.x??E.OX,shot?.y??100));
   }else if(s.phase==="draft")assert.ok(E.choose(s,chooseUpgrade(s,policy,random)));
   else if(s.phase==="route")assert.ok(E.chooseRoute(s,s.routeOffers.includes("trail")?"trail":"shop"));
   else if(s.phase==="shop"){
    const j=s.shop.findIndex(v=>v.kind==="ability"&&s.build[v.id]&&s.gold>=v.cost);
    if(j>=0)E.buy(s,j);
    assert.ok(E.leaveShop(s));
   }else if(s.phase==="prepare"){if(!E.prepareFight(s,"ward"))assert.ok(E.prepareFight(s,"reserve"));}
   else throw Error(s.phase);
  }
  assert.ok(["won","lost"].includes(s.phase));
  if(E.contractProgress(s)?.earned)contracts++;
  earned+=P.settle(p,s).amount;spend(p,plan);
  if(E.heroes.every(h=>p.investments[h.id]===2))trainingAt??=i;
  if(E.launchers.every(h=>p.investments[h.id]===2))gearAt??=i;
  const done=trainingAt&&gearAt&&p.forgeUnlocks.length===P.forgeCapabilities.length&&E.perks.every(u=>p.upgrades[u.id]===u.max);
  if(done||i===150){console.log(JSON.stringify({policy,plan,runs:i,complete:!!done,wins:p.wins,trainingAt,gearAt,contracts,earned,remaining:p.coins,crafted:p.craftedGuardianRelics.length}));break;}
 }
}
