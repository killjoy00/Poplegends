// Simulated clock. Decision times are inputs, flight and lock times come from production.
import * as E from '../public/engine.mjs';
import * as P from '../public/profile.mjs';
import * as G from '../public/progression.mjs';
import * as T from '../public/pacing.mjs';
import {chooseShot} from './balance-expedition.mjs';
import assert from 'node:assert/strict';
for(const power of ['fire','bank','wild'])for(const think of [900,1800,3000])for(const policy of ['novice','greedy']){
 const p=P.normalize(),hero='ember';
 let rng=71,time=0,menu=0,blocked=0,shots=0,continues=0,dropAt=null,powerAt=null,firstBoss=null,nextAt=null;
 const random=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
 let s=E.start(71,'intro',hero,0,0,{introRules:3,styleRules:1,routes:true});
 const phases={};
 const expedition=(seed,world)=>E.start(seed,'expedition',hero,0,world,{firstPower:continues===0?power:null,styleRules:1,flowRules:1,openingRules:1,formationRules:2,duelRules:4,finaleRules:1,routes:true,guardianPlanRules:1,guardianFormationRules:1,guardianPressureRules:1,guardianAmmoRules:1,heroDraftRules:1,progression:G.options(p,hero,world),companion:p.companion,perks:p.upgrades});
 while(time<300000){
  if(s.phase==='intro-next'){assert.ok(E.continueIntro(s));continue}
  if(s.phase==='play'){
   if(s.boss)firstBoss??=time;
   time+=think;if(time>=300000)break;
   const a=(s.mode==='intro'&&!(policy==='novice'&&s.totalShots%5===2)?E.guide(s):null)||chooseShot(E,s,policy,random);
   if(a?.swap)E.swap(s);
   if(!a?.match&&s.mode!=='intro'&&s.ammo.bomb)E.arm(s,'bomb');
   const x=a?.x??E.OX,y=a?.y??100,off=s.offset;
   const duration=Math.max(...E.volleyPaths(s,x,y).map(t=>T.makeFlight(t,t.slot?E.center(...t.slot,off):null,false,100,{responsive:true}).duration+(t.delay||0)));
   const r=E.shoot(s,x,y);assert.ok(r);shots++;
   const lock=T.resultTiming(r,{phase:s.phase,offsetChanged:s.offset!==off,responsive:true}).lock;
   if(r.dropped>=10)dropAt??=time+duration;
   blocked+=Math.min(duration+lock,300000-time);time+=duration+lock;
   continue;
  }
  const delay=think*(s.phase==='draft'?3:2);
  menu+=Math.min(delay,300000-time);time+=delay;if(time>=300000)break;
  phases[s.phase]=(phases[s.phase]||0)+1;
  if(s.phase==='draft'){
   powerAt??=time;
   assert.ok(E.choose(s,s.mode==='intro'?power:s.offers.includes('fire')?'fire':s.offers[0]));
  }else if(s.phase==='route')assert.ok(E.chooseRoute(s,s.routeOffers.includes('trail')?'trail':'shop'));
  else if(s.phase==='shop')assert.ok(E.leaveShop(s));
  else if(s.phase==='prepare')assert.ok(E.prepareFight(s,'reserve'));
  else if(['won','lost'].includes(s.phase)){
   assert.ok(P.settle(p,s));
   if(s.mode==='intro'){assert.equal(s.phase,'won');assert.ok(P.buyPerk(p,'fieldkit'));nextAt=time;}
   s=expedition((s.rng^0x8f02b513)>>>0,p.unlockedWorld);continues++;
  }else throw Error(s.phase);
 }
 assert.ok(nextAt&&firstBoss&&powerAt&&dropAt);
 console.log(JSON.stringify({policy,power,think,shots,continues,dropAt,powerAt,firstBoss,nextAt,menu,blocked,phases,world:s.world,wave:s.wave}));
}
