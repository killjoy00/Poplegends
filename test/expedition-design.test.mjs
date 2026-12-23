import { oldGuardians } from './old-roster.mjs';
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
 for(const [world,list] of oldGuardians.entries())for(const {id} of list)for(const stage of [1,2]){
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
test('mastery determines talents and the first crest pays exactly once across reloads',()=>{
 let p=P.normalize({heroXP:{ember:100}});
 assert.deepEqual(P.talents(p,'ember'),{tempo:0,power:1,supply:1});
 const relic=E.relics.find(r=>r.guardian==='thorn');
 p.discoveredGuardianBlueprints.push('thorn');p.craftedGuardianRelics.push(relic.id);
 for(let i=0;i<2;i++){
  const s=start();s.progression.rank=1;s.progression.defeats=[{id:'thorn',counters:0}];
  s.last={bossDefeated:true};s.phase='won';
  assert.equal(P.settle(p,s).amount,E.reward(s)+(i?0:relic.recipeCost+20));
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
 assert.equal(P.settle(p,s).amount,E.reward(s)+20);
 assert.ok(p.craftedGuardianRelics.includes(relic.id));
 assert.deepEqual(s.crafted,[relic.name]);
 assert.equal(P.settle(p,s),null);
});
test('every Forge rank charges the displayed price, with no partial purchases',()=>{
 for(const u of E.perks){
  const p=P.normalize();
  for(let n=0;n<u.max;n++){
   p.coins=P.perkPrice(u,n)-1;
   assert.equal(P.buyPerk(p,u.id),false);
   p.coins++;
   assert.ok(P.buyPerk(p,u.id));assert.equal(p.coins,0);
  }
 }
});
test('Permafrost delays the opening and Ascension 3 gives a counter immediately on core entry',()=>{
 function duel(rank,cold){
  const s=start();s.progression.rank=rank;
  s.wave=4;s.phase='draft';s.offers=['fire'];s.build.permafrost=cold;
  assert.ok(E.choose(s,'fire')&&E.prepareFight(s,'reserve'));
  return s;
 }
 for(const rank of [0,2,3,10]){
  const s=duel(rank,1);
  assert.equal(s.boss.countdown,duel(rank,0).boss.countdown+1);
  s.board={'0:3':{r:0,c:3,color:'rose',type:'seal',goal:'seals'},'0:4':{r:0,c:4,color:'rose',type:'normal'}};
  s.goal={kind:'seals',target:1,done:0};s.current=s.next='rose';s.build={shell:1};s.mechanisms=[];
  assert.ok(E.shoot(s,E.OX,90).coreExposed);
  assert.equal(s.boss.countdown===1,rank>=3);
  if(rank>=3)assert.ok(s.boss.warningRule||s.boss.warningTargets?.length);
 }
});
test('only the summit carries descent across guardians and leaves a safe opening',()=>{
 for(const rank of [9,10]){
  const s=start();s.progression.rank=rank;s.wave=4;s.phase='draft';s.offers=['fire'];
  assert.ok(E.choose(s,'fire')&&E.prepareFight(s,'reserve'));
  for(let i=0;i<2;i++){
   s.board={'0:3':{r:0,c:3,color:'rose',type:'seal',goal:'seals'},'0:4':{r:0,c:4,color:'rose',type:'normal'}};
   s.goal={kind:'seals',target:1,done:0};s.current=s.next='rose';s.build={shell:1};s.offset=3*E.ROW;
   E.shoot(s,E.OX,90);
  }
  assert.equal(s.phase,'prepare');assert.equal(s.offset,(rank===10?2:1.5)*E.ROW);
  assert.ok(Object.values(s.board).every(b=>E.center(b.r,b.c,s.offset).y+E.R<E.DANGER));
 }
});
test('a full wallet cannot skip recruitment, and the choice survives a reload',()=>{
 let p=P.normalize({coins:10000});
 assert.ok(P.selectRecruit(p,'rook'));assert.equal(P.selectRecruit(p,'ember'),false);
 p=P.normalize(JSON.parse(JSON.stringify(p)));
 for(const [world,n] of [[0,4],[0,4],[1,5],[2,6],[3,7],[4,8]]){
  const s=start();s.world=world;s.last={bossDefeated:true};s.phase='won';
  s.progression.defeats=[{id:E.guardians[world][0].id,counters:0}];
  assert.ok(P.settle(p,s));assert.ok(p.unlockedHeroes.includes('rook'));
  for(const {id} of E.heroes)assert.equal(P.unlock(p,'hero',id),false);
  assert.equal(p.unlockedHeroes.length,n);
  p=P.normalize(JSON.parse(JSON.stringify(p)));
 }
});
test('Festival is earned once from feats and never costs currency',()=>{
 const p=P.normalize({coins:500});
 assert.equal(P.equipCostume(p,'ember','festival'),false);
 p.heroStats.ember.feats=10;
 const s=start();s.phase='lost';
 P.settle(p,s);
 const balance=p.coins;
 assert.ok(P.equipCostume(p,'ember','festival'));
 assert.equal(p.coins,balance);
 assert.equal(P.equipCostume(p,'lumi','festival'),false);
 assert.ok(!p.costumes.ember.includes("verdant"));
 assert.ok(s.awards.includes("Festival costume unlocked"));
});
test('Bloomwood hands off to Slime and a short first supply, then a cache choice',()=>{
 const first=start('ember',0,{firstPower:'wild'});
 assert.equal(first.plannedGuardian,'slime');assert.equal(first.flowReserve.length,2);
 const second=start('ember',0,{journey:2});
 second.goal={kind:'rescue',target:1,done:1};second.feedRemaining=0;
 E.shoot(second,E.OX,100);E.choose(second,second.offers[0]);
 assert.deepEqual(second.routeOffers,['trail','cache']);
 assert.ok(start().flowReserve.length>first.flowReserve.length);
});
test('single-board arenas keep all goals connected and persist through saves',()=>{
 for(const [world,list] of oldGuardians.entries())for(const {id} of list){
  const s=start();s.world=world;s.plannedGuardian=id;s.wave=4;s.phase='draft';s.offers=['fire'];
  assert.ok(E.choose(s,'fire')&&E.prepareFight(s,'reserve'));
  assert.equal(s.boss.id,id);
  const single=['snow','forge','manta','roc','mirror'].includes(id);
  assert.equal(s.boss.stages,single?1:2);
  const q=Object.values(s.board).filter(b=>!b.r),seen=new Set(q);
  for(const b of q)for(const rc of E.neighbors(b.r,b.c)){
   const t=s.board[rc.join(':')];if(t&&!seen.has(t)){seen.add(t);q.push(t);}
  }
  assert.equal(q.length,Object.keys(s.board).length);
  assert.equal(q.filter(b=>b.guardRole).length,s.goal.target);
  assert.deepEqual(E.migrate(JSON.parse(JSON.stringify(s))).board,s.board);
 }
});
test('a real vine match removes its stem and drops the fruit in the tutorial',()=>{
 const s=E.start(71,'intro','ember',0,0,{introRules:3,styleRules:1});
 s.wave=4;s.phase='intro-next';assert.ok(E.continueIntro(s));
 assert.equal(s.boss.id,'thorn');
 s.current='gold';s.armed=null;
 const shot=E.shoot(s,E.OX,E.OY-100);
 assert.ok(shot.removed.some(b=>b.vine===3));
 assert.ok(shot.removed.some(b=>b.r===0&&b.c===3));
 assert.ok(shot.removed.some(b=>b.fall&&b.r>=3));
 assert.ok(Object.values(s.board).some(b=>b.vine===0));
});
test('the introductory power keeps one detour and two draft choices through Slime',()=>{
 for(const firstPower of ['bank','wild','fire']){
  const s=start('ember',0,{firstPower});
  for(let wave=1;wave<=4;wave++){
   s.goal={kind:'rescue',target:1,done:1};s.feedRemaining=0;E.shoot(s,E.OX,100);
   assert.equal(s.offers.length,2);assert.ok(E.choose(s,s.offers[0]));
   if(wave===2)assert.ok(E.chooseRoute(s,'trail'));
   else assert.equal(s.phase,wave===4?'prepare':'play');
  }
  assert.equal(s.boss.id,'slime');
 }
});
test('both double fights reward targeted ward matches',()=>{
 for(const rank of [9,10]){
 const s=start();s.progression.rank=rank;s.world=3;s.wave=4;s.phase='draft';s.offers=['fire'];s.plannedGuardian='manta';
 assert.ok(E.choose(s,'fire')&&E.prepareFight(s,'reserve'));
 const costs=[];
 for(let n=-60;n<=60;n+=2){
  const copy=structuredClone(s),x=E.OX+Math.tan(n*Math.PI/180)*100;
  const read=E.inspectVolley(copy,E.volleyPaths(copy,x,E.OY-100));
  const aimed=read.match&&read.cluster.some(b=>copy.board[E.key(b.r,b.c)]?.guardRole);
  const r=E.shoot(copy,x,E.OY-100);
  if(!r||r.guardianSurge||r.attack||r.counter||copy.phase!=='play'||r.dropped>=4)continue;
  if(!read.match||aimed)costs[aimed?1:0]=(copy.offset-s.offset)/E.ROW;
 }
 assert.ok(Math.abs(costs[0]-(rank===10?3.5:3))<1e-6);
 assert.ok(Math.abs(costs[1]-(rank===10?2.5:2))<1e-6);
 }
});
test('story victories never skip the second expedition route',()=>{
 const p=P.normalize({wins:5});
 assert.equal(P.nextExpedition(p),1);
 p.records.worlds[0].wins++;
 assert.equal(start('ember',0,{journey:P.nextExpedition(p)}).secondTrip,true);
 p.records.worlds[1].wins++;
 assert.ok(!start('ember',0,{journey:P.nextExpedition(p)}).secondTrip);
});
