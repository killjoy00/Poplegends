// Same-entry guardian strategy study. All shots execute the production engine.
// Samples angles, not every continuous trajectory; shortlist tradeoffs are lower bounds.
// Entry fixtures advance through a real draft to stage five, not full journeys.
// No human difficulty claim or forced win-rate target.
import * as E from "../public/engine.mjs";
import {pathToFileURL} from "node:url";
export const profiles=[
 {id:"fresh",perks:{},forgeUnlocks:[]},
 {id:"intermediate",perks:{arsenal:1,fieldkit:1,focus:1,resolve:1},forgeUnlocks:["reservechamber","spellwright"],signatureUnlocked:true,companion:"moth"},
 {id:"developed",perks:{arsenal:3,fieldkit:3,focus:3,resolve:3,ward:2,countercraft:2,spark:2},forgeUnlocks:["reservechamber","secondwind","spellwright"],signatureUnlocked:true,companion:"moth"}
];
export const heroes=["ember","lumi","volt","pip","moss","nyx","tansy","rook"];
// These studies play the older fights, where World 1 has the Slime King instead of the Tide Kraken.
export const olderGuardians=E.guardians.map((pair,w)=>w?pair:[pair[0],E.guardianById("slime")]);
const ids=olderGuardians.flat().map(v=>v.id),policies=["match","tactical","novice","poor"];
export function entry(id,profile,ordinal,formation=false){
 const w=olderGuardians.findIndex(a=>a.some(v=>v.id===id)),hero=heroes[(ids.indexOf(id)+ordinal*3)%heroes.length];
 for(let i=1;i<=128;i++){
  const seed=(Math.imul(i+ordinal*128,0x9e3779b1)+w*7919)>>>0,s=E.start(seed,"expedition",hero,0,w,{...profile,flowRules:1,formationRules:2,duelRules:4,guardianFormationRules:formation?1:0});
  s.wave=4;s.phase="draft";s.offers=["focus"];if(!E.choose(s,"focus")){s.offers=["bank"];if(!E.choose(s,"bank"))throw Error("cannot generate entry");}
  if(s.boss.id===id)return {s,seed,hero};
 }
 throw Error("missing guardian "+id);
}
export function candidates(s,policy){
 const simple=policy==="novice"||policy==="poor",list=[];
 for(const swap of simple?[false]:[false,true]){
  for(const ammo of simple||s.armed?[null]:[null,...E.ammoTypes.filter(a=>s.ammo?.[a.id]>0).map(a=>a.id)]){
   const z=structuredClone(s);if(swap)E.swap(z);if(ammo&&!E.arm(z,ammo))continue;
   const seen=new Set();
   for(let i=0;i<=32;i++){
    const x=E.OX+Math.tan(-1.19+2.38*i/32)*100,y=E.OY-100,p=E.trace(z,x,y);if(!p.slot)continue;
    // A bank route or special projectile is not interchangeable with a direct shot.
    const k=[...p.slot,p.banks,p.bankPoints?.[0]?.x<180?"left":"right",p.color,p.contact?.r,p.contact?.c].join(":");
    if(seen.has(k))continue;seen.add(k);
    const m=E.inspectShot(z,p),same=E.neighbors(...p.slot).filter(([r,c])=>z.board[E.key(r,c)]?.color===p.color).length;
    const marked=m.cluster.filter(b=>z.boss.warningTargets?.some(v=>b.r===v.r&&b.c===v.c)).length,ward=m.cluster.filter(b=>z.board[E.key(b.r,b.c)]?.goal==="seals").length;
    list.push({x,y,swap,ammo,match:m.match,base:m.match*4-m.protected*2+same*.8+E.projectedDrop(z,m,[p])*2+(m.kind==="special"?4:0)-(ammo?3:0),priority:ward*5+marked*6});
   }
  }
 }
 return list;
}
export function execute(s,a){
 const z=structuredClone(s);if(a.swap&&!E.swap(z))throw Error("swap");if(a.ammo&&!E.arm(z,a.ammo))throw Error("arm");
 const v=E.shoot(z,a.x,a.y);if(!v)throw Error("shot");return {z,v};
}
export function play(original,rule,policy,ammoRule=0){
 let s=structuredClone(original);if(rule)s.guardianPressureRules=1;if(ammoRule)s.guardianAmmoRules=1;
 const phases=[null,{shots:0,attacks:0,counters:0,surges:0,wards:0,objectiveProgress:0,peakOffset:0,peakDanger:0,options:0,examined:0,tradeoffs:0,counterOptions:0,specials:0,stallCounters:0,ammoGained:0,ammoSpent:0},{shots:0,attacks:0,counters:0,surges:0,wards:0,objectiveProgress:0,peakOffset:0,peakDanger:0,options:0,examined:0,tradeoffs:0,counterOptions:0,specials:0,stallCounters:0,ammoGained:0,ammoSpent:0}];
 while(s.phase==="play"&&phases[1].shots+phases[2].shots<120){
  const ammoTotal=z=>Object.values(z.ammo||{}).reduce((n,v)=>n+v,0),beforeAmmo=ammoTotal(s),m=phases[s.boss.stage],list=candidates(s,policy);m.options+=list.length;
  let a,v,z;
  if(!list.length){v=E.shoot(s,E.OX,100);z=s;}
  else if(policy==="novice"||policy==="poor"){
   list.sort((a,b)=>b.match-a.match||Math.abs(a.x-E.OX)-Math.abs(b.x-E.OX));
   const idx=policy==="poor"?((s.rng+s.totalShots*19)>>>0)%list.length:s.totalShots%4===3?Math.floor(list.length/2):0;
   a=list[idx];({z,v}=execute(s,a));m.examined++;
  }else{
   const shortlist=[...new Set([...list.slice().sort((a,b)=>b.base-a.base).slice(0,6),...list.slice().sort((a,b)=>(b.base+b.priority)-(a.base+a.priority)).slice(0,6)])];
   for(const a of shortlist){
    const {z,v}=execute(s,a);a.z=z;a.v=v;
    a.score=(v.matched||0)+(v.extra||0)+(v.dropped||0)*1.2+(v.cracked||0)*.5+a.base*.08-(a.ammo?3:0)-(z.phase==="lost"?500:0)+(z.phase==="won"?100:0)+(v.coreExposed?50:0)+(policy==="tactical"?(v.wardDamage||0)*9+Number(!!v.guardianObjective?.progress)*4+Number(!!v.counter)*6-Number(!!v.attack)*4-Number(!!v.guardianSurge)*3:0);
   }
   m.examined+=shortlist.length;m.counterOptions+=shortlist.filter(a=>a.v.counter).length;
   if(shortlist.some(a=>a.v.wardDamage&&!a.v.counter)&&shortlist.some(a=>a.v.counter&&!a.v.wardDamage))m.tradeoffs++;
   shortlist.sort((a,b)=>b.score-a.score);a=shortlist[0];({z,v}=a);
  }
  m.ammoSpent+=Number(!!a?.ammo);m.ammoGained+=Math.max(0,ammoTotal(z)-beforeAmmo+Number(!!a?.ammo));m.shots++;m.attacks+=Number(!!v.attack);m.counters+=Number(!!v.counter);m.surges+=Number(!!v.guardianSurge);m.wards+=v.wardDamage||0;m.objectiveProgress+=Number(!!v.guardianObjective?.progress);m.specials+=Number(!!v.special);m.stallCounters+=Number(!!v.counter&&!v.wardDamage&&!v.guardianObjective?.progress);m.peakOffset=Math.max(m.peakOffset,z.offset);m.peakDanger=Math.max(m.peakDanger,...Object.values(z.board).map(b=>(E.center(b.r,b.c,z.offset).y+E.R)/E.DANGER));s=z;
 }
 return {result:s.phase,phases:phases.slice(1)};
}
export function runGuardianStudy({profileCount=3}={}){
 const rows=[];
 for(const [ordinal,profile] of profiles.slice(0,profileCount).entries())for(const id of ids){
  const {s,seed,hero}=entry(id,profile,ordinal);
  for(const policy of policies)for(const rule of [0,1])rows.push({id,profile:profile.id,seed,hero,policy,rule,...play(s,rule,policy)});
 }
 const sums=[];
 for(const profile of profiles.slice(0,profileCount))for(const policy of policies)for(const rule of [0,1]){
  const a=rows.filter(v=>v.profile===profile.id&&v.policy===policy&&v.rule===rule),p=a.flatMap(v=>v.phases);
  sums.push({profile:profile.id,policy,rule,n:a.length,wins:a.filter(v=>v.result==="won").length,losses:a.filter(v=>v.result==="lost").length,capped:a.filter(v=>!["won","lost"].includes(v.result)).length,...Object.fromEntries(["shots","attacks","counters","surges","wards","objectiveProgress","specials","tradeoffs","stallCounters"].map(k=>[k,p.reduce((n,v)=>n+v[k],0)])),meanPeakOffset:p.reduce((n,v)=>n+v.peakOffset,0)/p.length});
 }
 const golemFormation=[];for(const [ordinal,profile] of profiles.slice(0,profileCount).entries())for(const formation of [false,true]){const {s,seed,hero}=entry("golem",profile,ordinal,formation);for(const policy of policies)golemFormation.push({id:"golem",profile:profile.id,seed,hero,policy,formation,...play(s,1,policy)});}
 return {entryKind:"generated stage-five fixtures; not full expeditions",sampling:"32 angular intervals, route-aware; actual cloned shortlist shots",rows,sums,golemFormation};
}
if(typeof process!=="undefined"&&process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)console.log(JSON.stringify(runGuardianStudy({profileCount:Math.min(3,Math.max(1,Number(process.argv[2])||3))}),null,2));
