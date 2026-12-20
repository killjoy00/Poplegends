// Isolate four draft choices. Fast-forward boards to the same legal final match.
// No shop, paid reroll, route bonus, bonus rank or other source of upgrades.
import * as E from "../public/engine.mjs";
import * as P from "../public/profile.mjs";
import * as G from "../public/progression.mjs";
import assert from "node:assert/strict";
const rows=[];
for(const {id,ability} of E.heroes)for(const path of [0,1])for(const rank of [1,4]){
 const d=G.affinity(id,path),runs=[];
 for(let i=0;i<8;i++){
  const world=i%5,seed=7919*i+1009;
  const s=E.start(seed,"expedition",id,0,world,{routes:true,flowRules:1,formationRules:2,finaleRules:1,duelRules:4,guardianPressureRules:1,guardianFormationRules:1,guardianPlanRules:1,heroDraftRules:1,guardianAmmoRules:1,progression:{...G.options(P.normalize(),id,world),tier:3,path,rank}});
  const offers=[],picks=[];
  for(let wave=1;wave<=4;wave++){
   assert.equal(s.wave,wave);
   s.phase="play";s.flowCursor=s.flowReserve.length;s.feedRemaining=0;s.mechanisms=[];
   s.board=Object.fromEntries([3,4].map(c=>[E.key(0,c),{r:0,c,color:"rose",type:"normal"}]));
   s.current="rose";E.shoot(s,E.OX,E.OY-100);
   assert.equal(s.phase,"draft");
   // Ascension 4 chains anchors and keeps all three draft choices.
   assert.equal(s.offers.length,3);
   assert.ok(s.offers.every(k=>E.abilities.some(a=>a.id===k)));
   assert.equal(new Set(s.offers).size,s.offers.length);
   const pick=s.offers.find(k=>d.ids.includes(k))||s.offers.find(k=>k===ability)||s.offers[0];
   offers.push([...s.offers]);picks.push(pick);
   assert.ok(E.choose(s,pick));
  }
  runs.push({seed,offers,picks,depth:G.depth(s.build,d)});
 }
 rows.push({id,path,rank,first:runs.filter(r=>r.offers[0].some(k=>d.ids.includes(k))).length,reachedThreeRanks:runs.filter(r=>r.depth>=3).length,runs});
}
console.log(JSON.stringify(rows));
