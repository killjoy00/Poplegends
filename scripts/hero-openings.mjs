// Compare tied best shots by actual bubbles cleared in the first three turns.
// No injected ammo, score weighting, or artificial bonus for using hero powers.
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as P from "../public/profile.mjs";
import * as G from "../public/progression.mjs";
function choices(s){
 const options=[],seen=new Set();
 for(const swap of [false,true]){
  const t=structuredClone(s);
  if(swap&&!E.swap(t))continue;
  for(let angle=-68;angle<=68;angle+=4){
   const x=E.OX+Math.tan(angle*Math.PI/180)*100,y=E.OY-100;
   const paths=E.volleyPaths(t,x,y);
   if(!paths[0].slot)continue;
   const key=JSON.stringify(paths.map(p=>[...p.slot,p.color,p.banks,p.bankPoints?.[0]?.x]));
   const id=JSON.stringify([swap,...paths[0].slot,paths[0].banks,paths[0].bankPoints?.[0]?.x]);
   if(seen.has(key))continue;
   seen.add(key);
   const a=structuredClone(t),read=E.inspectVolley(t,paths);
   const shot=E.shoot(a,x,y);
   assert.equal(shot.matchSize??shot.matched,read.match);
   options.push({delay:a.flowDelay>t.flowDelay,id,count:shot.removed.length,shot,a});
  }
 }
 return options.sort((a,b)=>b.count-a.count||a.shot.banks-b.shot.banks);
}
const results=[];
for(let i=1;i<=10;i++){
 const seed=7919*i+1009,world=(i-1)%5;
 for(const {id:hero} of E.heroes){
  let s=E.start(seed,"expedition",hero,0,world,{openingRules:1,styleRules:1,flowRules:1,formationRules:2,duelRules:4,finaleRules:1,routes:true,
   guardianPlanRules:1,guardianFormationRules:1,guardianPressureRules:1,guardianAmmoRules:1,heroDraftRules:1,
   progression:G.options(P.normalize(),hero,world),companion:"moth"});
  const turns=[];
  for(let turn=0;turn<3&&s.phase==="play";turn++){
   const opts=choices(s),best=opts[0];
   turns.push({best:opts.filter(v=>v.count===best.count).map(v=>v.id),count:best.count,
    feedDelayed:best.delay,featAvailable:opts.some(v=>v.shot.heroFeat),bank:best.shot.banks,echo:best.shot.projectiles.length>1,drop:best.shot.dropped});
   s=best.a;
  }
  results.push({seed,hero,world,turns});
 }
}
console.log(JSON.stringify(results));
