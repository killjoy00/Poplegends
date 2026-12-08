import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/engine.mjs';
import {flowPlan,openingBoard,reserveRows,flowGroupStats,drawFlowColor} from '../public/flow-director.mjs';
const start=(seed=12,world=0,stage=1,hero='ember',extra={})=>{const s=E.start(seed,'expedition',hero,0,world,{flowRules:1,...extra});if(stage>1){s.wave=stage-1;s.phase='draft';s.offers=['focus'];assert.ok(E.choose(s,'focus'));}return s;};
const count=s=>Object.keys(s.board).length;
const cell=(r,c,color,type='normal')=>({r,c,color,type});
function anchored(s){const seen=new Set(),q=Object.values(s.board).filter(b=>b.r===0);while(q.length){const b=q.pop(),k=E.key(b.r,b.c);if(seen.has(k))continue;seen.add(k);for(const [r,c] of E.neighbors(b.r,b.c)){const n=s.board[E.key(r,c)];if(n&&!seen.has(E.key(r,c)))q.push(n);}}return seen.size;}
function select(s,policy='tactical'){let best=null;for(const swap of policy==='poor'?[false]:[false,true]){const z=swap?{...s,current:s.next,next:s.current}:s,seen=new Set();for(let i=0;i<=32;i++){const angle=-1.19+i*2.38/32,x=E.OX+Math.tan(angle)*70,y=E.OY-70,t=E.trace(z,x,y);if(!t.slot||seen.has(t.slot.join(':')))continue;seen.add(t.slot.join(':'));const read=E.inspectShot(z,t),same=E.neighbors(...t.slot).filter(([r,c])=>z.board[E.key(r,c)]?.color===z.current).length;const value=policy==='poor'?(i*17+s.totalShots*19+s.rng%31)%33:read.match+E.projectedDrop(z,read,[t])*1.1+same*.35+t.slot[0]*.02-(swap?.05:0)+(read.kind==='special'?2:0);if(!best||value>best.value)best={x,y,swap,value,t};}}return best;}
function shoot(s,p){assert.ok(p);if(p.swap)E.swap(s);return E.shoot(s,p.x,p.y);}
function fixture(s){s.board={'0:3':cell(0,3,'rose'),'0:4':cell(0,4,'rose'),'0:8':cell(0,8,'gold')};s.current=s.next='rose';s.build={};s.mechanisms=[];s.companion=null;s.encounterShots=0;return s;}
test('2,000 generated openings and all committed reserve seams obey the normal color-group cap',()=>{
 let total=0,small=0;
 for(let w=0;w<5;w++)for(let v=1;v<=4;v++)for(let seed=1;seed<=100;seed++){
  const plan=flowPlan(w,v),palette=E.COLORS.slice(0,plan.colors),board=openingBoard(seed,w,v,palette),stats=flowGroupStats(board);assert.ok(stats.count>=45&&stats.count<=68);assert.ok(stats.largest<=5);assert.equal(anchored({board}),stats.count);total+=stats.count;small+=stats.smallShare*stats.count;
  const pairs=reserveRows(seed,w,v,palette,board);assert.equal(pairs.length,plan.batches);
  let virtual=board;for(const p of pairs){assert.equal(p.length,17);assert.equal(p.filter(b=>b.r===0).length,9);assert.equal(p.filter(b=>b.r===1).length,8);virtual=Object.fromEntries(Object.values(virtual).map(b=>[E.key(b.r+2,b.c),{...b,r:b.r+2}]));for(const b of p)virtual[E.key(b.r,b.c)]={...b};assert.ok(flowGroupStats(virtual).largest<=5);}
 }
 assert.ok(small/total>=.65);console.log('FLOW_GENERATION '+JSON.stringify({openings:2000,bubbles:total,smallShare:small/total}));
});
test('actual openings have distinct useful current/next colors, full ceiling, deterministic replay and reserve',()=>{
 for(let w=0;w<5;w++)for(let v=1;v<=4;v++)for(const seed of [12,13,2050,7919]){
  const s=start(seed,w,v),again=start(seed,w,v);assert.deepEqual(s,again);assert.equal(anchored(s),count(s));assert.equal(s.offset,0);assert.ok(count(s)>=45);if(v===1)assert.ok(count(s)<=60);const surf=E.shotSurface(s);assert.ok(surf.matches[s.current]>0);assert.ok(surf.matches[s.next]>0);assert.notEqual(s.current,s.next);assert.equal(E.expeditionProgress(s).remaining,s.flowBudget);assert.equal(E.expeditionProgress(s).progress,0);assert.equal(E.expeditionProgress(s).rows,s.feedRemaining*2);
  assert.deepEqual(E.migrate(JSON.parse(JSON.stringify(s))),s);const bad=structuredClone(s);bad.flowCursor++;assert.equal(E.migrate(bad),null);const old=E.start(seed,'expedition','ember',0,w);assert.equal(E.flowExpedition(old),false);
 }
});
test('low-water pulls forward exactly the next precommitted pair without shifting roof or changing budget',()=>{
 for(let w=0;w<5;w++){
  const s=fixture(start(71,w)),initial=s.flowBudget,reserve=structuredClone(s.flowReserve),expected=E.previewRows(s);assert.equal(s.encounterShots,0);const r=E.shoot(s,180,90);assert.equal(r.rowArrival.reason,'low-water');assert.deepEqual(r.rowArrival.cells,expected);assert.equal(r.rowArrival.rows,2);assert.equal(r.rowArrival.ceilingAdvance,0);assert.equal(s.board['2:8'].color,'gold');assert.equal(s.offset,0);assert.equal(s.flowCursor,1);assert.equal(s.flowInjected,17);assert.equal(s.flowBudget,initial);assert.deepEqual(s.flowReserve,reserve);assert.deepEqual(E.previewRows(s),reserve[1]);assert.equal(E.expeditionProgress(s).shotsUntilFeed,flowPlan(w,1).interval);
 }
});
test('a successful early clear never forces a dangerous low-water feed; real due pressure remains',()=>{
 const s=fixture(start(71));for(let r=1;r<=12;r++)s.board[E.key(r,7)]=cell(r,7,r%2?'mint':'gold');assert.equal(anchored(s),count(s));s.current='sky';s.next='gold';const p=select(s,'poor');const r=shoot(s,p);assert.equal(r.rowArrival,undefined);assert.equal(s.flowCursor,0);assert.equal(s.offset,0);
});
test('finite reserve exhausts, final miss budget is visible and never generates hidden rows',()=>{
 const s=start(71);s.flowCursor=s.flowReserve.length;s.feedRemaining=0;assert.deepEqual(E.previewRows(s),[]);s.board={'0:0':cell(0,0,'gold')};s.current='rose';s.next='gold';s.build={};s.mechanisms=[];s.shots=E.limit(s)+1;const r=E.shoot(s,180,90);assert.equal(s.phase,'lost');assert.equal(r.pressureLoss,true);assert.equal(r.rowArrival,undefined);assert.equal(s.flowInjected,0);
 const a=start(72);a.flowCursor=a.flowReserve.length;a.feedRemaining=0;a.board={'0:3':cell(0,3,'rose'),'0:4':cell(0,4,'rose'),'0:8':cell(0,8,'gold')};a.current=a.next='rose';a.build={};a.mechanisms=[];a.shots=3;E.shoot(a,180,90);assert.equal(a.shots,2);assert.equal(a.phase,'play');assert.deepEqual(E.previewRows(a),[]);
});
test('swap preserves reserve and ammo RNG; surviving next color is committed; eliminated color refresh is explicit',()=>{
 const s=start(12),a=s.current,b=s.next,seed=s.flowAmmoSeed,reserve=structuredClone(s.flowReserve);assert.ok(E.swap(s));assert.deepEqual([s.current,s.next],[b,a]);assert.ok(E.swap(s));assert.deepEqual([s.current,s.next],[a,b]);assert.equal(s.flowAmmoSeed,seed);assert.deepEqual(s.flowReserve,reserve);
 const p=select(s),prior=p.swap?s.current:s.next,r=shoot(s,p);if(s.phase==='play'&&(Object.values(s.board).some(b=>b.color===prior)||Object.values(s.board).some(b=>b.type==='prism')))assert.equal(s.current,prior);else if(s.phase==='play')assert.equal(r.ammoRefresh.from,prior);
 const z=fixture(start(12));z.flowCursor=z.flowReserve.length;z.feedRemaining=0;E.shoot(z,180,90);assert.equal(z.last.ammoRefresh.from,'rose');assert.equal(z.current,'gold');assert.equal(z.next,'gold');
});
test('full actual stages preserve bubble conservation, one feed at a time, fixed roof and deterministic saved continuation',()=>{
 const outcomes=[];for(let w=0;w<5;w++)for(const [v,seed] of [[1,2050],[4,7919]]){const s=start(seed,w,v),reserve=structuredClone(s.flowReserve),initial=s.flowInitial,budget=s.flowBudget;let removed=0,shots=0;while(s.phase==='play'&&shots++<100){const p=select(s),previous=s.flowCursor,expected=E.previewRows(s),prevNext=p.swap?s.current:s.next;const saved=E.migrate(JSON.parse(JSON.stringify(s)));assert.ok(saved);const r=shoot(s,p),again=shoot(saved,p);assert.deepEqual(r,again);assert.deepEqual(s,saved);removed+=r.removed.length;assert.ok(s.flowCursor===previous||s.flowCursor===previous+1);if(r.rowArrival){assert.deepEqual(r.rowArrival.cells,expected);assert.equal(s.flowCursor,previous+1);assert.equal(r.rowArrival.overflow,false);}assert.deepEqual(s.flowReserve,reserve);assert.equal(s.offset,0);assert.equal(s.flowBudget,budget);assert.equal(s.flowInjected,s.flowCursor*17);assert.equal(initial+s.flowInjected+s.flowPlaced-removed,count(s));assert.equal(anchored(s),count(s));if(s.phase==='play'&&Object.values(s.board).some(b=>b.color===prevNext))assert.equal(s.current,prevNext);if(s.phase==='draft'){assert.equal(s.feedRemaining,0);assert.equal(count(s),0);assert.equal(E.expeditionProgress(s).progress,1);}}
  outcomes.push(s.phase);}
 assert.ok(outcomes.filter(v=>v==='draft').length>=8,outcomes.join(','));
});
test('new rules are isolated from old saves, campaign, daily, Popocalypse, tutorial and guardians',()=>{
 for(const mode of ['intro','daily','daily-modifier','popocalypse'])assert.deepEqual(E.start(12,mode,'ember',0,0,{flowRules:1}),E.start(12,mode,'ember',0,0));assert.deepEqual(E.start(12,'expedition','ember',0,0,{campaign:true,flowRules:1}),E.start(12,'expedition','ember',0,0,{campaign:true}));for(const opts of [{expeditionRules:2},{expeditionRules:3},{feedRules:0}])assert.deepEqual(E.start(12,'expedition','ember',0,0,{...opts,flowRules:1}),E.start(12,'expedition','ember',0,0,opts));const s=start(71,0,5);assert.equal(E.flowExpedition(s),false);assert.ok(s.boss);assert.equal(s.feedRemaining,0);assert.deepEqual(E.previewRows(s),[]);
});
