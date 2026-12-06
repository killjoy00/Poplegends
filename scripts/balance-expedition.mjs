// Reproducible simulation of actual engine shots, not modified board fixtures.
import * as current from "../public/engine.mjs";
import {pathToFileURL} from "node:url";

export function chooseShot(E,s,policy,random){
 const choices=[],steps=policy==="novice"?20:32;
 for(let swap=0;swap<(policy==="novice"||policy==="reckless"?1:2);swap++){
  const t=swap?{...s,current:s.next,next:s.current}:s,seen=new Set();
  for(let i=0;i<=steps;i++){
   const x=E.OX+Math.tan(-1.18+2.36*i/steps)*70,y=E.OY-70,p=E.trace(t,x,y);
   if(!p.slot||seen.has(p.slot.join(":")))continue;
   seen.add(p.slot.join(":"));const m=E.inspectShot(t,p),[rr,cc]=p.slot;
   let score=m.match*4-m.protected*3-rr*.12-p.banks*.3-swap*.1;
   if(m.match&&policy==="tactical"){
    const gone=new Set(m.cluster.map(b=>E.key(b.r,b.c))),q=Object.values(t.board).filter(b=>b.r===0&&!gone.has(E.key(b.r,b.c))),reached=new Set(q.map(b=>E.key(b.r,b.c)));
    for(let j=0;j<q.length;j++)for(const [r,c] of E.neighbors(q[j].r,q[j].c)){const k=E.key(r,c);if(t.board[k]&&!gone.has(k)&&!reached.has(k)){reached.add(k);q.push(t.board[k]);}}
    score+=(Object.keys(t.board).length-gone.size-reached.size)*3;
    if(t.boss)score+=Object.values(t.board).filter(b=>b.goal==="seals"&&!reached.has(E.key(b.r,b.c))).length*25;
   }
   if(!m.match)score+=E.neighbors(rr,cc).filter(([r,c])=>t.board[E.key(r,c)]?.color===t.current).length*3;
   choices.push({x,y,swap,score,match:m.match});
  }
 }
 choices.sort((a,b)=>b.score-a.score);
 return policy==="reckless"?choices.at(-1):policy==="novice"&&random()<.30?choices[Math.floor(random()*choices.length)]:choices[0];
}
export function chooseUpgrade(s,policy,random){
 const ids=["fire","storm","void","familiar","gravity","combo","shell","frost","lullaby","chainlink","rebound"];
 return policy==="novice"?s.offers[Math.floor(random()*s.offers.length)]:[...s.offers].sort((a,b)=>(ids.includes(a)?ids.indexOf(a):99)-(ids.includes(b)?ids.indexOf(b):99))[0];
}
export function simulate(E,n,policy,noDraft=false,{seedBase=1009,independentHeroes=true}={}){
 let wins=0,losses=0,capped=0;
 const stages=Array.from({length:5},()=>({reached:0,cleared:0,shots:[],losses:0,danger:0,feeds:0,pressureShots:0,shotCount:0})),runs=[];
 for(let i=0;i<n;i++){
  let rand=(seedBase+i*7919)>>>0;const random=()=>{rand=(Math.imul(rand,1664525)+1013904223)>>>0;return rand/4294967296;};
  const s=E.start(rand,"expedition",["ember","lumi","volt","pip","moss"][independentHeroes?Math.floor(i/5)%5:i%5],0,i%5);let guard=0,lastWave=0,bankShots=0,largeCascades=0,megaCascades=0,maxDrop=0,guardianAttacks=0,shieldShots=0,coreShots=0,wardDrops=0,wardHits=0,bossId=null;
  while(guard++<450){
   if(s.wave!==lastWave){stages[s.wave-1].reached++;lastWave=s.wave;}
   if(s.phase==="play"){
    const z=stages[s.wave-1],p=chooseShot(E,s,policy,random),bossPhase=s.boss?.stage;let shot; if(bossPhase){bossId=s.boss.id;if(bossPhase===1)shieldShots++;else if(bossPhase===2)coreShots++;}
    if(!p){shot=E.shoot(s,E.OX,100);}else{if(p.swap)E.swap(s);if(!p.match&&policy!=="novice"&&s.ammo?.bomb)E.arm(s,"bomb");shot=E.shoot(s,p.x,p.y);}
    if(shot?.banks)bankShots++;if((shot?.dropped||0)>=5)largeCascades++;if((shot?.dropped||0)>=15)megaCascades++;maxDrop=Math.max(maxDrop,shot?.dropped||0);if(bossPhase&&shot){if(shot.attack)guardianAttacks++;wardHits+=shot.wardDamage||0;wardDrops+=(shot.removed||[]).filter(b=>b.goal==="seals"&&b.fall).length;}
    const danger=Math.max(0,...Object.values(s.board).map(b=>(E.center(b.r,b.c,s.offset).y+E.R)/E.DANGER));
    z.danger=Math.max(z.danger,danger);z.shotCount++;if(danger>=.75)z.pressureShots++;
   }else if(s.phase==="draft"){
    const id=chooseUpgrade(s,policy,random),rank=s.build[id]||0;E.choose(s,id);if(noDraft){if(rank)s.build[id]=rank;else delete s.build[id];}
   }else if(s.phase==="won"){wins++;break;}else if(s.phase==="lost"){losses++;stages[s.wave-1].losses++;break;}else{capped++;break;}
  }
  if(guard>450)capped++;
  for(const x of s.stageResults||[]){const z=stages[x.stage-1];z.cleared++;z.shots.push(x.shots);z.feeds+=x.rows;}
  runs.push({seed:seedBase+i*7919,world:i%5,hero:s.hero,result:s.phase,shots:s.totalShots,upgrades:s.upgradeHistory||[],bossPhase:s.boss?.stage||0,largest:s.maxCascade||0,bankShots,largeCascades,megaCascades,maxDrop,bossId,shieldShots,coreShots,guardianAttacks,wardHits,wardDrops,stageResults:s.stageResults||[]});
 }
 return {n,policy,noDraft,wins,losses,capped,stages:stages.map(z=>({reached:z.reached,cleared:z.cleared,losses:z.losses,meanShots:z.cleared?+(z.shots.reduce((a,b)=>a+b,0)/z.cleared).toFixed(1):null,median:z.cleared?z.shots.sort((a,b)=>a-b)[Math.floor(z.cleared/2)]:null,maxShots:Math.max(0,...z.shots),maxDanger:+z.danger.toFixed(2),feeds:z.feeds,pressurePct:z.shotCount?+(100*z.pressureShots/z.shotCount).toFixed(1):0})),runs};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const n=Math.max(1,Number(process.argv[2])||40),baseline=process.argv[3]?await import(pathToFileURL(process.argv[3]).href):null,results=[];
 for(const [name,E] of [...(baseline?[["baseline",baseline]]:[]),["revised",current]])for(const policy of ["novice","greedy","tactical"])results.push({name,...simulate(E,n,policy)});
 results.push({name:"revised",...simulate(current,n,"tactical",true)});
 for(const [name,E] of [...(baseline?[["holdout-baseline",baseline]]:[]),["holdout-revised",current]])for(const policy of ["novice","tactical"])results.push({name,...simulate(E,n,policy,false,{seedBase:450109,independentHeroes:true})});
 console.log(JSON.stringify(results,null,2));
 if(results.some(r=>r.capped))process.exitCode=1;
}
