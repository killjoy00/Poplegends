// Compare speed and motion locks over the same 600 actual traces.
// Default comparisons use source constants. Extra arguments are measured diameters/sec.
// Frozen Bubble Android e83c55320e120f12a64ff79ab18b3c8bcd916ea9:
// two 8px moves per 40ms update, 32px grid. BubbleFun
// 74f787b6c591212a1e2158789379683f2e06c5fa: 810px/s and a 21px radius.
import * as E from '../public/engine.mjs';
import * as T from '../public/pacing.mjs';
import assert from 'node:assert/strict';
const samples=[];
for(let seed=1;seed<=20;seed++){
 const s=E.start(seed*7919,'expedition',E.heroes[seed%8].id,0,seed%5,{formationRules:2,flowRules:1,duelRules:4,guardianFormationRules:1,guardianPlanRules:1,openingRules:1});
 for(let j=0;j<30;j++){
  const x=E.OX+Math.tan((j-14.5)*.08)*100,y=E.OY-100;
  const path=E.trace(s,x,y),landing=E.center(...path.slot,s.offset);
  const shot=E.shoot(structuredClone(s),x,y);
  const motion=T.makeFlight(path,landing,false,100,{responsive:true});
  const settle=T.resultTiming(shot,{responsive:true});
  assert.equal(T.sampleFlight(motion,motion.duration).done,true);
  samples.push({distance:motion.distance,travel:motion.travel,seat:motion.seatTime,bank:path.banks,lock:settle.lock,visual:settle.visual});
 }
}
const q=(xs,p)=>xs.sort((a,b)=>a-b)[Math.floor(p*(xs.length-1))];
const extra=process.argv.slice(2).map(Number);
for(const rate of [2*8/0.04/32,810/42,38.75,46.25,51.25,...extra])for(const lock of [32,64,96]){
 assert.ok(Number.isFinite(rate)&&rate>0);
 const velocity=rate/25;
 const times=samples.map(s=>(rate===46.25?s.travel:s.distance/velocity)+s.seat+(s.lock===64?lock:s.lock));
 console.log(JSON.stringify({diametersPerSecond:velocity*25,lock,median:q(times,.5),p95:q(times,.95),crossingFramesAt60Hz:40*60/1000/velocity}));
}
