// Branch only at real drafts. Keep the same aim policy, route, seed and
// preparation across siblings. Losing lines remain in the output.
import * as E from '../public/engine.mjs';
import * as P from '../public/profile.mjs';
import * as G from '../public/progression.mjs';
import * as M from '../public/mastery.mjs';
import {chooseShot} from './balance-expedition.mjs';
import assert from 'node:assert/strict';
const world=Number(process.argv[2]||0),rank=Number(process.argv[3]||4);
// "summit" isolates endgame choices after permanent unlocks. Optional
// "tactical" changes only aim, using the same drafts and progression.
const summit=process.argv[4]==="summit",policy=process.argv[5]||"greedy";
for(const {id:hero} of E.heroes)for(const path of [0,1]){
 const seed=31081+world*7919,profile=P.normalize(),progression={...G.options(profile,hero,world),rank,path,tier:3};
 const perks=summit?Object.fromEntries(E.perks.map(p=>[p.id,p.max])):{};
 if(summit)profile.heroXP[hero]=600;
 const start=E.start(seed,'expedition',hero,perks.focus||0,world,{perks,heroSkills:P.talents(profile,hero),signatureUnlocked:summit,forgeUnlocks:summit?["secondwind","reservechamber"]:[],routes:true,openingRules:1,styleRules:1,flowRules:1,formationRules:2,duelRules:4,finaleRules:1,guardianPlanRules:1,guardianFormationRules:1,guardianPressureRules:1,guardianAmmoRules:1,heroDraftRules:1,progression});
 const goal=M.pairing(start)[0],lines=[];
 function search(s,draft){
  while(s.totalShots<400){
   if(s.phase==='draft'){
    for(const id of new Set(s.offers)){
     const copy=structuredClone(s);assert.ok(E.choose(copy,id));search(copy,draft.concat(id));
    }
    return;
   }
   if(s.phase==='route'){assert.ok(E.chooseRoute(s,s.routeOffers.includes('trail')?'trail':'elite'));continue;}
   if(s.phase==='prepare'){assert.ok(E.prepareFight(s,'reserve'));continue;}
   if(['won','lost'].includes(s.phase)){
    lines.push({policy,summit,hero,path,world,rank,draft,won:s.phase==='won',score:s.score,shots:s.totalShots,goal,evolved:!!s.build[goal],moves:s.progression.mastery.counts[G.paths[hero][path][0]]||0,drops:s.bestDrop||0,banks:s.totalBanks||0,build:s.build});
    return;
   }
   assert.equal(s.phase,'play');
   const a=chooseShot(E,s,policy,()=>0);
   if(a?.swap)E.swap(s);
   if(!a?.match&&s.ammo.bomb)E.arm(s,'bomb');
   assert.ok(E.shoot(s,a?.x??E.OX,a?.y??100));
  }
  throw Error('Unfinished '+hero);
 }
 search(start,[]);
 lines.sort((x,y)=>Number(y.won)-Number(x.won)||x.shots-y.shots||y.score-x.score);
 for(const [place,line] of lines.entries())console.log(JSON.stringify({...line,place}));
}
