// Generated runs with real profile settlement. "ranks" isolates difficulty from unlocks.
import * as E from '../public/engine.mjs';
import * as P from '../public/profile.mjs';
import * as G from '../public/progression.mjs';
import {chooseShot} from './balance-expedition.mjs';
import {prepareSave} from '../public/vault.mjs';
import assert from 'node:assert/strict';
const mode=process.argv[2]||'ranks';
const batch=Number(process.argv[3]||0);
// node scripts/run-depth.mjs ranks 0 specialty (repeat batches 0 through 4).
// Compare each path with the same hero, rank and batch from the generic run.
const specialty=process.argv[4]==='specialty';
if(specialty)assert.equal(mode,'ranks');
// Vary the shopping strategy, unlock order and active hero across accounts.
const climb=mode==='climb',career=mode==='career'||climb;
const profile=P.normalize();
for(let i=0;i<(mode==='ranks'?176:climb?65:36);i++){
 const hero=mode==='ranks'?E.heroes[i%8].id:career?profile.unlockedHeroes[i%profile.unlockedHeroes.length]:'ember',world=mode==='ranks'?(i%8+batch)%5:Math.min(i%5,profile.unlockedWorld);
 const path=Math.floor(i/8)%2,rank=mode==='ranks'?Math.floor(i/16):climb?G.rankOptions(profile,world).max:0;

 const seed=mode==='ranks'?7919*(i%8+1)+batch*1031+rank*104729:43973+i*7919+batch*1031;
 const p=mode==='ranks'?P.normalize():profile;
 if(climb)p.progress.selected[world]=rank;
 const options=G.options(p,hero,world);
 if(career&&options.tier)options.path=(batch+Math.floor(i/3))%2;
 if(mode==='ranks')Object.assign(options,{rank,path,tier:3});
 const d=G.affinity(hero,options.path??path);
 let s=E.start(seed,'expedition',hero,p.upgrades.focus,world,{forgeUnlocks:p.forgeUnlocks,blueprintRelics:p.craftedGuardianRelics,routes:true,openingRules:1,styleRules:1,flowRules:1,formationRules:2,duelRules:4,finaleRules:1,guardianPlanRules:1,guardianFormationRules:1,guardianPressureRules:1,guardianAmmoRules:1,heroDraftRules:1,progression:options,companion:p.companion,perks:p.upgrades,signatureUnlocked:p.signatureHeroes.includes(hero),heroSkills:P.talents(p,hero)});
 let firstMove=null,heroMoves=0,firstGuardianMove=null;let rng=seed,attacks=0,bossShots=0,banks=0,drops=0,menus=0;
 const rand=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
 for(let n=0;!['won','lost'].includes(s.phase);n++){
  assert.ok(n<500);
  if(s.phase==='play'){
   let a=chooseShot(E,s,mode==='novice'||career&&batch%2?'novice':'greedy',rand);
   if(specialty){
    const goal=G.paths[hero][path][1];
    let best=-Infinity;
    for(const swap of [false,true]){
     const t=swap?{...s,current:s.next,next:s.current}:s;
     const seen=new Set();
     for(let j=0;j<33;j++){
      const x=E.OX+Math.tan((j-16)*.07375)*70,y=E.OY-70,paths=E.volleyPaths(t,x,y);
      const key=paths.map(p=>[p.slot,p.color,p.banks].join("/")).join("|");
      if(seen.has(key))continue;
      seen.add(key);
      const read=E.inspectVolley(t,paths);
      if(!read.match)continue;
      const points=read.match*4-read.protected*3;
      const bonus=goal==="Drop 4+"?E.projectedDrop(t,read,paths)*4:
       goal==="Bank a match"?Number(paths[0].banks>0)*12:
       goal==="Match exactly 3"?Number(read.match===3)*14:
       goal==="Crack a shell"?read.protected*8:
       goal==="Match 5+"?Number(read.match>=5)*10:0;
      if(points+bonus>best){best=points+bonus;a={x,y,swap,match:read.match};}
     }
    }
   }
   if(a?.swap)E.swap(s);
   if(!a?.match)for(const b of E.ammoTypes)if(s.ammo[b.id]&&E.arm(s,b.id))break;
   if(s.boss)bossShots++;
   const r=E.shoot(s,a?.x??180,a?.y??100);assert.ok(r);
   const count=s.progression.mastery.counts[G.pathFor(s)?.[0]]||0;
   if(count>heroMoves){firstMove??=s.totalShots;if(s.boss)firstGuardianMove??=bossShots;heroMoves=count;}
   if(r.attack)attacks++;if(r.banks)banks++;drops+=r.dropped;
  }else{
   menus++;
   if(s.phase==='draft')assert.ok(E.choose(s,s.offers.find(k=>d.ids.includes(k))||s.offers[0]));
   else if(s.phase==='route')assert.ok(E.chooseRoute(s,(career?['shop','workshop','cache','elite','trail']:['trail','shop','elite','cache']).find(k=>s.routeOffers.includes(k))));
   else if(s.phase==='relic')assert.ok(E.chooseRelic(s,s.relicOffers[0]));
   else if(s.phase==='shop'){
    if(career){
     if(s.route==='workshop'&&E.studyOptions(s).length)assert.ok(E.study(s,E.studyOptions(s)[0]));
     const index=s.shop.findIndex(item=>item.cost<=s.gold&&item.kind===(batch%2?'ability':'relic'));
     if(index>=0)E.buy(s,index);
    }
    assert.ok(E.leaveShop(s));
   }
   else if(s.phase==='prepare')assert.ok(career&&E.prepareFight(s,'tactic')||E.prepareFight(s,'reserve'));
   else throw Error(s.phase);
  }
 }
 const before=p.coins;
 assert.ok(P.settle(p,s));assert.ok(!P.settle(p,s));
 const earned=p.coins-before;
 const buys=[];
 if(mode!=='ranks'){
  const pick=E.heroes.filter(a=>!p.unlockedHeroes.includes(a.id));
  if(career&&pick.length)P.selectRecruit(p,pick[batch%pick.length].id);
  const perks=()=>{for(const a of E.perks)if(P.buyPerk(p,a.id))buys.push(a.id);};
  if(!career||batch<2)perks();
  if(career)for(const cap of P.forgeCapabilities)if(P.buyCapability(p,cap.id)){buys.push(cap.id);break;}
  if(career&&batch>=2)perks();
  Object.assign(profile,prepareSave({profile:p,run:null}).profile);
 }
 console.log(JSON.stringify({firstMove,heroMoves,firstGuardianMove,i,batch,rank,path:options.path,hero,world,won:s.phase==='won',wave:s.wave,shots:s.totalShots,bossShots,attacks,banks,drops,menus,earned,buys,best:p.progress.best,crafted:p.craftedGuardianRelics.length,counters:s.duelCounters||0,balance:p.coins,xp:p.heroXP[hero],worlds:p.unlockedWorld+1,heroes:p.unlockedHeroes.length,build:s.build}));
}
