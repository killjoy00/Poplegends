// Fresh profiles. Play every board, including the guardian, without paid upgrades.
import * as E from "../public/engine.mjs";
import * as G from "../public/progression.mjs";
import * as P from "../public/profile.mjs";
import {chooseShot,chooseUpgrade} from "./balance-expedition.mjs";
import assert from "node:assert/strict";
const n=Number(process.argv[2]||10);
for(const policy of ["novice","greedy"]){
 for(let world=Number(process.argv[4]||0);world<5;world++){
  const losses=[0,0,0,0,0],shots=[0,0,0,0,0],misses=[0,0,0,0,0];
  for(let i=0;i<n;i++){
   const hero=E.heroes[i%8].id,seed=Number(process.argv[3]||1009)+7919*i+world;
   let rand=seed;
   const random=()=>((rand=(Math.imul(rand,1664525)+1013904223)>>>0)/4294967296);
   const profile=P.normalize();
   const s=E.start(seed,"expedition",hero,0,world,{routes:true,openingRules:1,styleRules:1,flowRules:1,formationRules:2,duelRules:4,finaleRules:1,
    guardianPlanRules:1,guardianFormationRules:1,guardianPressureRules:1,guardianAmmoRules:1,heroDraftRules:1,
    progression:G.options(profile,hero,world),companion:profile.companion});
   for(let turn=0;turn<500&&!["won","lost"].includes(s.phase);turn++){
    if(s.phase==="play"){
     const p=chooseShot(E,s,policy,random);
     if(p?.swap)E.swap(s);
     if(!p?.match&&s.ammo.bomb)E.arm(s,"bomb");
     const wave=s.wave-1,r=E.shoot(s,p?.x??E.OX,p?.y??100);
     assert.ok(r);shots[wave]++;if(!r.removed.length)misses[wave]++;
    }else if(s.phase==="draft")assert.ok(E.choose(s,chooseUpgrade(s,policy,random)));
    else if(s.phase==="route"){
     assert.ok(E.chooseRoute(s,s.routeOffers.includes("trail")?"trail":"shop"));
     if(s.phase==="shop")assert.ok(E.leaveShop(s));
    }else if(s.phase==="prepare")assert.ok(E.prepareFight(s,"reserve"));
    else throw Error(s.phase);
   }
   assert.ok(["won","lost"].includes(s.phase));
   if(s.phase==="lost")losses[s.wave-1]++;
  }
  console.log(JSON.stringify({policy,world,n,losses,shots,misses}));
 }
}
