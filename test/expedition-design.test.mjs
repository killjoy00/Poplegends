import assert from 'node:assert/strict';
import test from 'node:test';
import * as E from '../public/engine.mjs';
import * as P from '../public/profile.mjs';
import * as G from '../public/progression.mjs';
import * as M from '../public/mastery.mjs';
import {arenas,layArena,initGuardianObjectives,inheritBreak} from '../public/guardian-objectives.mjs';
function start(hero='ember',path=0,extra={}){
 return E.start(71,'expedition',hero,0,0,{styleRules:1,openingRules:1,flowRules:1,formationRules:2,
  duelRules:4,routes:true,finaleRules:1,guardianPressureRules:1,guardianPlanRules:1,guardianFormationRules:1,
  guardianAmmoRules:1,heroDraftRules:1,progression:{...G.options(P.normalize(),hero,0),tier:1,path},...extra});
}
test('twenty distinct anchored layouts support every occupied cell and both stages have targets',()=>{
 const shapes=new Set();
 for(const [world,list] of E.guardians.entries())for(const {id} of list)for(const stage of [1,2]){
  const s={boss:{id,stage},world,formationSeed:7};
  layArena(s,E.COLORS.slice(0,E.worlds[world].colors));
  const cells=Object.values(s.board),q=cells.filter(b=>!b.r),seen=new Set(q);
  for(const b of q)for(const n of E.neighbors(b.r,b.c)){
   const t=s.board[n.join(':')];if(t&&!seen.has(t)){seen.add(t);q.push(t);}
  }
  assert.ok(cells.every(b=>seen.has(b)&&b.c<9-b.r%2),id);
  assert.ok(cells.filter(b=>b.goal).length>=4,id);
  shapes.add(Object.keys(s.board).join());
 }
 assert.equal(shapes.size,20);
});
test('first break can change the core for every guardian without invalidating the objective',()=>{
 for(const id of Object.keys(arenas)){
  const s=start();s.boss={id,stage:2,chunked:true};layArena(s,E.COLORS);
  const o=initGuardianObjectives(s,E.neighbors);
  const before=JSON.stringify([s.board,o]);
  let changed=false;
  for(const b of Object.values(s.board).filter(b=>b.goal)){
   const copy=structuredClone(s);
   inheritBreak(copy,{lane:Math.floor(b.c/3),left:b.c<4,color:b.color,bank:true},E.neighbors);
   if(JSON.stringify([copy.board,copy.boss.objective])!==before)changed=true;
   assert.equal(Object.values(copy.board).filter(b=>b.goal).length,o.initial);
  }
  assert.ok(changed,id);
 }
});
test('all sixteen path evolutions are reachable in four normal drafts without shop purchases',()=>{
 for(const {id:hero} of E.heroes)for(const path of [0,1]){
  const s=start(hero,path),id=M.pairing(s)[0];
  for(let j=0;j<4&&!s.build[id];j++){
   // Complete an objective to isolate the actual draft and crossing logic.
   s.goal={kind:'rescue',target:1,done:1};s.feedRemaining=0;
   E.shoot(s,E.OX,100);
   const needs=E.recipeNeeds(s,id),k=s.offers.find(k=>needs.includes(k));
   assert.ok(k,hero+path+' '+id);
   assert.ok(E.choose(s,k));
   if(s.phase==='route')assert.ok(E.chooseRoute(s,'trail'));
  }
  assert.ok(s.build[id],id);
 }
});
test('first expedition goes from two upgrades to a single detour and three shop items',()=>{
 const s=start('ember',0,{firstPower:'wild'});
 for(let i=0;i<2;i++){
  s.goal={kind:'rescue',target:1,done:1};s.feedRemaining=0;E.shoot(s,E.OX,100);
  if(!i)assert.equal(s.offers.length,2);
  E.choose(s,s.offers[0]);
  if(!i)assert.equal(s.phase,'play');
 }
 assert.deepEqual(s.routeOffers,['trail','shop']);assert.ok(E.chooseRoute(s,'shop'));
 assert.deepEqual(s.shop.map(x=>x.kind),['ability','relic','ammo']);
});
test('piercing ice still earns Ice Cutter credit',()=>{
 const s=start('lumi',1);s.build.shell=1;
 s.board={'0:4':{r:0,c:4,color:'mint',type:'ice'},'0:5':{r:0,c:5,color:'mint',type:'normal'},'0:6':{r:0,c:6,color:'rose',type:'normal'}};
 s.current='mint';const r=E.shoot(s,E.OX,100);
 assert.ok(r.cut);assert.equal(s.progression.mastery.hits,1);assert.ok(s.ammo.pierce);
});
test('mastery honors old purchases and the first crest pays exactly once across reloads',()=>{
 let p=P.normalize({heroTree:{ember:{tempo:2}},heroXP:{ember:100}});
 assert.deepEqual(P.talents(p,'ember'),{tempo:2,power:1,supply:1});
 const relic=E.relics.find(r=>r.guardian==='thorn');
 p.discoveredGuardianBlueprints.push('thorn');p.craftedGuardianRelics.push(relic.id);
 for(let i=0;i<2;i++){
  const s=start();s.progression.rank=1;s.progression.defeats=[{id:'thorn',counters:0}];
  s.last={bossDefeated:true};s.phase='won';
  assert.equal(P.settle(p,s).amount,E.reward(s)+(i?0:relic.recipeCost));
  p=P.normalize(JSON.parse(JSON.stringify(p)));
 }
 assert.equal(p.progress.paths.ember,0);
});
test('every hero can earn full talents without spending, and a new crest crafts once',()=>{
 const p=P.normalize();
 for(const {id} of E.heroes){
  p.heroXP[id]=600;
  assert.deepEqual(P.talents(p,id),{power:3,supply:3,tempo:2});
 }
 const relic=E.relics.find(r=>r.guardian==='thorn');
 const s=start();s.progression.rank=1;s.progression.defeats=[{id:'thorn',counters:0}];
 s.last={bossDefeated:true};s.phase='won';
 assert.equal(P.settle(p,s).amount,E.reward(s));
 assert.ok(p.craftedGuardianRelics.includes(relic.id));
 assert.deepEqual(s.crafted,[relic.name]);
 assert.equal(P.settle(p,s),null);
});
