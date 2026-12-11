// Paired acceptance on immutable baseline and current source. Run with:
// git show 90d29bc:public/engine.mjs > /tmp/pop-0221.mjs
// node scripts/flow-acceptance.mjs /tmp/pop-0221.mjs flow-results.json
import * as E from '../public/engine.mjs';
import {flowGroupStats} from '../public/flow-director.mjs';
import {guardianIntent} from '../public/duels.mjs';
import {chooseUpgrade} from './balance-expedition.mjs';
import {runGuardianStudy} from './guardian-strategy.mjs';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {writeFileSync} from 'node:fs';
const B=await import(pathToFileURL(resolve(process.argv[2])).href);
const median=a=>{const v=a.slice().sort((a,b)=>a-b);return v.length?(v[Math.floor((v.length-1)/2)]+v[Math.ceil((v.length-1)/2)])/2:0;};
const count=s=>Object.keys(s.board).length;
const policies=['tactical','direct','novice','poor'];
const FORMATION_RULES=process.env.POP_FORMATION_RULES==='2'?2:1;
function select(engine,s,policy){let best=null,options=[];for(const swap of policy==='novice'||policy==='poor'?[false]:[false,true]){const z=swap?{...s,current:s.next,next:s.current}:s,seen=new Set();for(let i=0;i<=32;i++){const a=-1.19+i*2.38/32,x=engine.OX+Math.tan(a)*70,y=engine.OY-70,t=engine.trace(z,x,y);if(!t.slot||seen.has(t.slot.join(':')))continue;seen.add(t.slot.join(':'));const m=engine.inspectShot(z,t),drop=policy==='tactical'?engine.projectedDrop(z,m,[t]):0,same=engine.neighbors(...t.slot).filter(([r,c])=>z.board[engine.key(r,c)]?.color===z.current).length;let score=policy==='tactical'?(m.match>=3?m.match+drop*1.1:0)+same*.35+t.slot[0]*.02-(swap?.05:0):policy==='direct'?(m.match>=3?m.match:0)+same*.35-(t.banks?1.2:0):policy==='novice'?(m.match>=3?8:0)+same*.5-Math.abs(x-engine.OX)*.003:(i*17+s.totalShots*19+s.rng%31)%33;if(m.kind==='special'&&policy!=='poor')score+=2;const p={x,y,swap,score,match:m.match,setup:same>0};options.push(p);if(!best||score>best.score)best=p;}}return {best,options};}
function stage(engine,version,seed,w,v,hero='ember'){const s=engine.start(seed,'expedition',hero,0,w,{flowRules:version==='new'?1:0,formationRules:version==='new'?FORMATION_RULES:1});if(v>1){s.wave=v-1;s.phase='draft';s.offers=['focus'];assert.ok(engine.choose(s,'focus'));}return s;}
const runs=[],openings=[],journeys=[],guardianComparisons=[];
function runStage(engine,s,policy,version,full=false){
 const seq=[],reserve=version==='new'&&E.flowExpedition(s)?JSON.stringify(s.flowReserve):null;let dry=0,maxDry=0,unavailable=0,maxUnavailable=0,removed=0;const initial=count(s),budget=s.flowBudget;
 while(s.phase==='play'&&seq.length<150){
  const {best:p,options}=select(engine,s,policy),before=count(s),prevSupply=s.feedRemaining,preview=engine.previewRows(s),oldCursor=s.flowCursor;
  if(!p){engine.shoot(s,engine.OX,100);break;}
  const intent=full?guardianIntent(s):null;if(p.swap)engine.swap(s);if(full&&policy==='tactical'&&!p.match&&s.ammo?.bomb)engine.arm(s,'bomb');const r=engine.shoot(s,p.x,p.y);if(!r)break;
  const after=count(s),clear=r.matched+r.extra+r.dropped;dry=p.match||p.setup?0:dry+1;maxDry=Math.max(dry,maxDry);unavailable=options.some(o=>o.match>=3||o.setup)?0:unavailable+1;maxUnavailable=Math.max(maxUnavailable,unavailable);
  if(reserve){assert.equal(s.offset,0);assert.equal(JSON.stringify(s.flowReserve),reserve);assert.equal(s.flowBudget,budget);assert.ok(s.flowCursor===oldCursor||s.flowCursor===oldCursor+1);if(r.rowArrival){assert.deepEqual(r.rowArrival.cells,preview);assert.equal(r.rowArrival.ceilingAdvance,0);assert.equal(s.feedRemaining,prevSupply-1);}else assert.equal(s.feedRemaining,prevSupply);assert.equal(s.flowInjected,s.flowCursor*17);removed+=r.removed.length;if(!r.rowArrival?.overflow&&r.projectiles)assert.equal(s.flowInitial+s.flowInjected+s.flowPlaced-removed,after);if(s.phase==='draft'){assert.equal(after,0);assert.equal(s.feedRemaining,0);}}
  seq.push({before,after,clear,feed:r.rowArrival?.count||0,reason:r.rowArrival?.reason,remaining:s.feedRemaining,phase:s.phase,depth:Math.max(-1,...Object.values(s.board).map(b=>b.r)),matchingOptions:options.filter(o=>o.match>=3).length,actionOptions:options.filter(o=>o.match>=3||o.setup).length,guardianAttack:!!r.attack,counter:!!r.counter,counterRule:r.counter?.rule||null,intentRule:intent?.due?intent.rule:null,offset:s.offset,guardianStage:s.boss?.stage||0});
 }
 return {initial,phase:s.phase,shots:seq.length,maxDry,maxUnavailable,seq};
}
for(const [version,engine] of [['old',B],['new',E]])for(let w=0;w<5;w++)for(let v=1;v<=4;v++)for(const seed of [2050,7919]){
 const s=stage(engine,version,seed,w,v),stats=flowGroupStats(s.board),surface=engine.shotSurface(s);openings.push({version,w,v,seed,...stats,matchingColors:Object.keys(surface.matches).length,distinct:s.current!==s.next});
 for(const policy of policies){const z=structuredClone(s);runs.push({version,w,v,seed,policy,...runStage(engine,z,policy,version)});}
}
const groups=[];for(const version of ['old','new'])for(const policy of policies){const a=runs.filter(r=>r.version===version&&r.policy===policy),pre=a.flatMap(r=>r.seq.filter(s=>s.remaining>0));groups.push({version,policy,n:a.length,cleared:a.filter(r=>r.phase==='draft').length,lost:a.filter(r=>r.phase==='lost').length,medianShots:median(a.map(r=>r.shots)),first3Median:median(a.filter(r=>r.v===1).map(r=>r.seq[2]?.after||0)),thin:pre.filter(p=>p.after<=17).length,totalPre:pre.length,thinPct:100*pre.filter(p=>p.after<=17).length/Math.max(1,pre.length),firstRemovalMax:Math.max(...a.map(r=>(r.seq[0]?.clear||0)/r.initial)),maxUnavailable:Math.max(...a.map(r=>r.maxUnavailable)),maxChosenDry:Math.max(...a.map(r=>r.maxDry))});}
console.log('FLOW_COMPARISON '+JSON.stringify(groups));
const heroes=['ember','lumi','volt','pip','moss','nyx','tansy','rook'];
// Full, non-fixture runs: all eight heroes across all five worlds, real upgrade offers.
for(let w=0;w<5;w++)for(let h=0;h<heroes.length;h++){
 const seed=(450109+w*7919+h*103)>>>0,hero=heroes[h],s=E.start(seed,'expedition',hero,0,w,{flowRules:1,formationRules:FORMATION_RULES,duelRules:FORMATION_RULES===2?3:false,signatureUnlocked:FORMATION_RULES===2,companion:h%2?'moth':null,perks:h%3===0?{arsenal:1}:{}});
 const stages=[];for(let stage=1;stage<=5&&s.phase==='play';stage++){
  if(stage===5&&FORMATION_RULES===2){for(const rules of [1,2,3,4])for(const policy of ['tactical','novice','poor']){const z=structuredClone(s);z.duelRules=rules;if(rules===1)z.boss.countdown++;z.boss.warningTargets=null;if(rules===4)E.setupGuardianObjectives(z);if(rules>=3)E.prepareDuelWarning(z);const g=runStage(E,z,policy,'new',true);guardianComparisons.push({seed,w,hero,id:z.boss.id,rules,policy,phase:g.phase,shots:g.shots,attacks:g.seq.filter(v=>v.guardianAttack).length,counters:g.seq.filter(v=>v.counter).length,maxOffset:Math.max(0,...g.seq.map(v=>v.offset||0)),signatureWarnings:g.seq.filter(v=>v.intentRule?.startsWith('marked-')).length,signatureCounters:g.seq.filter(v=>v.counterRule?.startsWith('marked-')).length,fallbackWarnings:g.seq.filter(v=>['marked','clear','legal'].includes(v.intentRule)).length});}}if(stage===5&&FORMATION_RULES===2){s.duelRules=4;s.guardianPressureRules=1;E.setupGuardianObjectives(s);E.prepareDuelWarning(s);}const result=runStage(E,s,'tactical','new',true);stages.push({stage,...result});if(s.phase==='draft'){assert.ok(E.choose(s,chooseUpgrade(s,'tactical',()=>.5)));}else break;
 }
 journeys.push({seed,w,hero,phase:s.phase,stages:s.stageResults,shots:s.totalShots,feats:s.heroFeats||0,counters:s.duelCounters||0,guardian:s.boss?.id||null,details:stages});
}
console.log('FLOW_JOURNEYS '+JSON.stringify({duelsEnabled:FORMATION_RULES===2,feats:journeys.reduce((n,j)=>n+j.feats,0),counters:journeys.reduce((n,j)=>n+j.counters,0),guardianIds:[...new Set(journeys.map(j=>j.guardian).filter(Boolean))],runs:journeys.length,wins:journeys.filter(j=>j.phase==='won').length,losses:journeys.filter(j=>j.phase==='lost').length,fullStageClear:journeys.filter(j=>j.stages?.length>=4).length,heroes:[...new Set(journeys.map(j=>j.hero))]}));
const guardianStrategy=FORMATION_RULES===2?runGuardianStudy():null;if(guardianStrategy){console.log('GUARDIAN_STRATEGY '+JSON.stringify(guardianStrategy.sums));assert.equal(guardianStrategy.rows.length,240);assert.equal(guardianStrategy.golemFormation.length,24);assert.ok(guardianStrategy.golemFormation.every(r=>["won","lost"].includes(r.result)));}
writeFileSync(process.argv[3]||'flow-results.json',JSON.stringify({guardianStrategy,sourceBaseline:'90d29bc154e171e7bc6e99535a2f4575581b7a63',formationRules:FORMATION_RULES,openings,groups,runs,journeys,guardianComparisons}));
const strong=groups.find(g=>g.version==='new'&&g.policy==='tactical'),poor=groups.find(g=>g.version==='new'&&g.policy==='poor');
assert.equal(strong.n,40);assert.ok(strong.cleared>=36);assert.ok(strong.thinPct<=20);assert.ok(strong.first3Median>=28);assert.ok(strong.firstRemovalMax<=.5);assert.ok(strong.maxUnavailable<=2);assert.ok(strong.cleared-poor.cleared>=24);
assert.ok(journeys.every(j=>['won','lost'].includes(j.phase)));assert.ok(journeys.filter(j=>j.stages?.length>=4).length>=24);

if(FORMATION_RULES===2){assert.ok(journeys.filter(j=>j.phase==='won').length>=32,'expanded rules must preserve tactical viability');assert.ok(journeys.some(j=>j.counters>0),'must exercise a real counter');assert.ok(journeys.some(j=>j.feats>0),'must exercise actual mastery');}

if(FORMATION_RULES===2){const summaries=[];for(const rules of [1,2,3,4])for(const policy of ['tactical','novice','poor']){const rows=guardianComparisons.filter(v=>v.rules===rules&&v.policy===policy);summaries.push({rules,policy,n:rows.length,wins:rows.filter(v=>v.phase==='won').length,losses:rows.filter(v=>v.phase==='lost').length,medianShots:median(rows.map(v=>v.shots)),medianPeakOffset:median(rows.map(v=>v.maxOffset)),attacks:rows.reduce((n,v)=>n+v.attacks,0),counters:rows.reduce((n,v)=>n+v.counters,0)});}console.log('GUARDIAN_COMPARISON '+JSON.stringify(summaries));assert.ok(summaries.every(v=>v.n===40&&v.wins+v.losses===40));assert.ok(summaries.find(v=>v.rules===2&&v.policy==='tactical').wins>=32);assert.ok(summaries.find(v=>v.rules===3&&v.policy==='tactical').wins>=32);assert.ok(summaries.find(v=>v.rules===4&&v.policy==='tactical').wins>=32);}

if(FORMATION_RULES===2){const specialists=[];for(const id of ['forge','manta'])for(const rules of [2,3,4])for(const policy of ['tactical','novice','poor']){const a=guardianComparisons.filter(v=>v.id===id&&v.rules===rules&&v.policy===policy);specialists.push({id,rules,policy,n:a.length,wins:a.filter(v=>v.phase==='won').length,attacks:a.reduce((n,v)=>n+v.attacks,0),signatureWarnings:a.reduce((n,v)=>n+v.signatureWarnings,0),signatureCounters:a.reduce((n,v)=>n+v.signatureCounters,0),fallbackWarnings:a.reduce((n,v)=>n+v.fallbackWarnings,0),medianPeakOffset:median(a.map(v=>v.maxOffset))});}console.log('SPECIALIST_COMPARISON '+JSON.stringify(specialists));}
