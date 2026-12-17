// Isolate the marginal effect of each ability on the same next shot. Include
// prerequisites on both sides and distinguish score changes from changed play.
import * as E from '../public/engine.mjs';
import * as G from '../public/progression.mjs';
import * as P from '../public/profile.mjs';
import {chooseShot} from './balance-expedition.mjs';
import assert from 'node:assert/strict';
const stock=new Map(E.abilities.map(a=>[a.id,a]));
const samples=[];
const hero=process.argv[4]||'ember';
const path=Number(process.argv[5]||0);
assert.ok(E.heroes.some(h=>h.id===hero)&&[0,1].includes(path));
for(const world of [0,2,4])for(const wave of [1,5]){
 const s=E.start(7919+world,'expedition',hero,0,world,{styleRules:1,routes:true,openingRules:1,flowRules:1,formationRules:2,duelRules:4,finaleRules:1,guardianPlanRules:1,guardianFormationRules:1,guardianPressureRules:1,guardianAmmoRules:1,heroDraftRules:1,progression:{...G.options(P.normalize(),hero,world),path,tier:3},signatureUnlocked:true});
 if(wave===5){s.wave=4;s.phase='draft';s.offers=['fire'];assert.ok(E.choose(s,'fire')&&E.prepareFight(s,'reserve'))}
 for(let i=0;i<(process.argv[2]==="--roster"?2:12)&&s.phase==='play';i++){
  const p=chooseShot(E,s,'greedy',()=>0);if(!p)break;
  if(p.swap)E.swap(s);
  samples.push([structuredClone(s),p]);E.shoot(s,p.x,p.y);
 }
}
for(const a of stock.values()){
 const stats={hero,path,id:a.id,samples:0,changed:0,score:0,resources:0,cleared:0,drop:0};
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

// For each hero and path run --roster 0 HERO PATH for a short cross-roster sample.
// Optional five-way split. Run with --pairs 0 through --pairs 4.
// Interaction counts additional clears beyond both individual contributions.
// Shared targets can reduce this measure even for useful combinations.
if(['--pairs','--roster'].includes(process.argv[2])){
 const shard=Number(process.argv[3]);
 assert.ok(Number.isInteger(shard)&&shard>=0&&shard<5);
 const normal=E.abilities.filter(a=>!a.requires&&!a.legendary).map(a=>a.id);
 const scores=ids=>samples.map(([state,p])=>{
  const s=structuredClone(state);s.build=Object.fromEntries(ids.map(id=>[id,1]));
  const r=E.shoot(s,p.x,p.y);
  assert.ok(r.removed.length===new Set(r.removed.map(b=>b.r+':'+b.c)).size);
  return r.removed.length;
 });
 const base=scores([]),single=normal.map(k=>scores([k]));
 for(let i=shard;i<normal.length;i+=process.argv[2]==='--roster'?1:5)for(let j=i+1;j<normal.length;j++){
  const both=scores([normal[i],normal[j]]);
  const marginal=both.map((x,t)=>x-single[i][t]-single[j][t]+base[t]);
  console.log(JSON.stringify({hero,path,a:normal[i],b:normal[j],total:both.reduce((n,b,t)=>n+b-base[t],0),interaction:marginal.reduce((n,b)=>n+b,0),better:marginal.filter(v=>v>0).length,worse:marginal.filter(v=>v<0).length}));
 }
}
