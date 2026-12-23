// Run with node scripts/guardian-links-study.mjs. These are generated stage-five
// scenarios, not full journeys, human win rates or exhaustive angle searches.
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as P from "../public/profile.mjs";
import * as G from "../public/progression.mjs";
import {chooseShot} from "./balance-expedition.mjs";
import {olderGuardians} from "./guardian-strategy.mjs";

function encounter(world,id,hero,seed,path){
 const progression=G.options(P.normalize(),hero,world);
 if(path!==undefined)Object.assign(progression,{path,tier:3});
 const s=E.start(seed,"expedition",hero,0,world,{
  styleRules:1,openingRules:1,flowRules:1,formationRules:2,duelRules:4,finaleRules:1,routes:true,
  guardianPressureRules:1,guardianPlanRules:1,guardianFormationRules:1,
  guardianAmmoRules:1,heroDraftRules:1,expeditionTactics:1,
  progression,companion:"moth"
 });
 if(s.plannedGuardian!==id)return null;
 s.wave=4;s.phase="draft";s.offers=["focus"];
 assert.ok(E.choose(s,"focus")&&E.prepareFight(s,"reserve"));
 assert.equal(s.boss.id,id);
 return s;
}

// A second angle to the same set of objective cells isn't a new decision.
function options(s){
 const sets=new Set();
 for(const swap of [false,true]){
  if(swap)E.swap(s);
  for(let angle=-68;angle<=68;angle+=2){
   const paths=E.volleyPaths(s,E.OX+Math.tan(angle*Math.PI/180)*100,E.OY-100);
   const read=E.inspectVolley(s,paths);
   if(!read.match)continue;
   const targets=read.cluster.map(b=>E.key(b.r,b.c)).filter(k=>s.board[k]?.guardRole);
   if(targets.length)sets.add(targets.sort().join(","));
  }
 }
 return sets.size;
}

function play(s,allowAmmo=true){
 let responses=0,firstResponse=null;
 let shots=0,core=0,attacks=0;
 const phases=[1,2].map(()=>({shots:0,triples:0,triggers:0,wards:0}));
 while(s.phase==="play"&&shots<125){
  const p=chooseShot(E,s,"greedy",()=>0);
  if(p?.swap)E.swap(s);
  if(allowAmmo&&p&&!p.match)for(const a of E.ammoTypes)if(s.ammo[a.id]&&E.arm(s,a.id))break;
  const x=p?.x??E.OX,y=p?.y??100,stage=phases[s.boss.stage-1],before=s.progression.triggers;
  const preview=E.inspectVolley(s,E.volleyPaths(s,x,y));
  const shot=E.shoot(s,x,y);
  assert.ok(shot);
  if(shot.guardianMove){assert.equal(shot.guardianMove,s.boss.id);responses++;firstResponse??=shots+1;}
  if(!allowAmmo)assert.equal(shot.matchSize??shot.matched,preview.match);
  stage.shots++;
  if(preview.match===3)stage.triples++;
  stage.wards+=shot.wardDamage||0;
  stage.triggers+=s.progression.triggers-before;
  shots++;
  assert.equal(new Set(shot.removed.map(b=>E.key(b.r,b.c))).size,shot.removed.length);
  if(shot.attack)attacks++;
  if(shot.coreExposed){
   core=shots;
   const saved=E.migrate(JSON.parse(JSON.stringify(s)));
   assert.equal(saved.expeditionTactics,1);
   assert.deepEqual(saved.board,s.board);
   s=saved;
  }
 }
 assert.ok(["won","lost"].includes(s.phase),s.phase);
 return {responses,firstResponse,shots,core,attacks,phases,outcome:s.phase,mastery:s.progression.mastery.hits,triggers:s.progression.triggers};
}

const openings=[],fights=[],ordinaryShots=[];
for(const [world,guardians] of olderGuardians.entries())for(const {id} of guardians)for(const {id:hero} of E.heroes){
 const seeds=[];
 for(let i=1;seeds.length<4&&i<=100;i++){
  const seed=Math.imul(i,0x9e3779b1)>>>0;
  const entry=encounter(world,id,hero,seed);
  if(!entry)continue;
  seeds.push(seed);
  openings.push({id,hero,seed,targets:options(entry)});
 }
 assert.equal(seeds.length,4);
 for(const seed of seeds)for(const path of [0,1]){
  const entry=encounter(world,id,hero,seed,path);
  ordinaryShots.push({id,hero,seed,path,...play(structuredClone(entry),false)});
  fights.push({id,hero,seed,path,...play(entry)});
 }
}
const summary={
 reachable:openings.filter(o=>o.targets>0).length,
 multiple:openings.filter(o=>o.targets>1).length
};
console.log(JSON.stringify({summary,openings,fights,ordinaryShots}));
