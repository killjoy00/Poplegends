// Isolate the marginal effect of each ability on the same next shot. Include
// prerequisites on both sides and distinguish score changes from changed play.
import * as E from '../public/engine.mjs';
import * as G from '../public/progression.mjs';
import * as P from '../public/profile.mjs';
import {chooseShot} from './balance-expedition.mjs';
import assert from 'node:assert/strict';
const stock=new Map(E.abilities.map(a=>[a.id,a]));
const samples=[];
for(const world of [0,2,4])for(const wave of [1,5]){
 const s=E.start(7919+world,'expedition','ember',0,world,{routes:true,openingRules:1,flowRules:1,formationRules:2,duelRules:4,finaleRules:1,guardianPlanRules:1,guardianFormationRules:1,guardianPressureRules:1,guardianAmmoRules:1,heroDraftRules:1,progression:G.options(P.normalize(),'ember',world),signatureUnlocked:true});
 if(wave===5){s.wave=4;s.phase='draft';s.offers=['fire'];assert.ok(E.choose(s,'fire')&&E.prepareFight(s,'reserve'))}
 for(let i=0;i<12&&s.phase==='play';i++){
  const p=chooseShot(E,s,'greedy',()=>0);if(!p)break;
  if(p.swap)E.swap(s);
  samples.push([structuredClone(s),p]);E.shoot(s,p.x,p.y);
 }
}
for(const a of stock.values()){
 const stats={id:a.id,samples:0,changed:0,score:0,resources:0,cleared:0,drop:0};
 for(const [state,p] of samples){
  const base=structuredClone(state);base.build={};
  function add(req){for(const [id,n] of Object.entries(req||{})){base.build[id]=Math.max(base.build[id]||0,n);add(stock.get(id).requires)}}
  add(a.requires);const variant=structuredClone(base);variant.build[a.id]=1;
  const fire=s=>{const r=E.shoot(s,p.x,p.y);return {r,board:JSON.stringify([s.board,s.offset,s.shots,s.feedAt,s.boss?.countdown,E.limit(s)]),resources:JSON.stringify([s.ammo,s.energy,s.gold,s.momentum])}};
  const x=fire(base),y=fire(variant);stats.samples++;
  if(x.board!==y.board)stats.changed++;
  if(x.resources!==y.resources)stats.resources++;
  if(base.score!==variant.score)stats.score++;
  stats.cleared+=y.r.removed.length-x.r.removed.length;stats.drop+=y.r.dropped-x.r.dropped;
 }
 console.log(JSON.stringify(stats));
}
