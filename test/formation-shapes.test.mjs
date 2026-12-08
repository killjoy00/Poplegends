import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/engine.mjs';
import {formationPlan,openingBoard,flowGroupStats,reserveRows} from '../public/flow-director.mjs';
import {cascadeGlint} from '../public/painted-render.mjs';
test('twenty realm silhouettes retain connected, dense, small-color-group openings',()=>{
 const names=new Set(),shapes=new Set();
 for(let w=0;w<5;w++)for(let stage=1;stage<=4;stage++){
  const plan=formationPlan(w,stage);names.add(plan.name);shapes.add(JSON.stringify(plan.depth));
  const palette=E.COLORS.slice(0,w>=3?5:4);
  for(let seed=1;seed<=40;seed++){
   const board=openingBoard(seed,w,stage,palette,0,2),stats=flowGroupStats(board);
   assert.deepEqual(board,openingBoard(seed,w,stage,palette,0,2));assert.ok(stats.count>=45&&stats.count<=68,plan.name+': '+stats.count);assert.ok(stats.largest<=5,plan.name);
   assert.equal(Object.values(board).filter(b=>b.r===0).length,9);
   const seen=new Set(),q=Object.values(board).filter(b=>b.r===0);while(q.length){const b=q.pop(),id=E.key(b.r,b.c);if(seen.has(id))continue;seen.add(id);for(const [r,c] of E.neighbors(b.r,b.c)){const x=board[E.key(r,c)];if(x)q.push(x);}}
   assert.equal(seen.size,stats.count);
   assert.deepEqual(openingBoard(seed,w,stage,palette,0,1),openingBoard(seed,w,stage,palette));
  }
 }
 assert.equal(names.size,20);assert.equal(shapes.size,20);
});
test('new formations are explicit per-run, survive migration and do not affect old saves or daily',()=>{
 for(let w=0;w<5;w++){
  const old=E.start(2050,'expedition','ember',0,w,{flowRules:1}),next=E.start(2050,'expedition','ember',0,w,{flowRules:1,formationRules:2});
  assert.equal(old.formationRules,undefined);assert.equal(next.formationRules,2);assert.notDeepEqual(old.board,next.board);assert.equal(next.boardTitle,formationPlan(w,1).name);assert.equal(next.flowReserve.length,4);
  assert.deepEqual(E.migrate(JSON.parse(JSON.stringify(old))),old);assert.deepEqual(E.migrate(JSON.parse(JSON.stringify(next))),next);
  for(const s of [old,next]){s.wave=1;s.phase='draft';s.offers=['focus'];assert.ok(E.choose(s,'focus'));}
  assert.equal(old.formationRules,undefined);assert.equal(next.formationRules,2);assert.equal(next.boardTitle,formationPlan(w,2).name);
 }
 for(const mode of ['daily','daily-modifier','intro','popocalypse'])assert.deepEqual(E.start(11,mode,'ember',0,0,{flowRules:1,formationRules:2}),E.start(11,mode,'ember',0,0,{flowRules:1}));
});
test('cascade glint is bounded and returns to rest',()=>{
 for(const t of [0,.1,.3,.5,.9,1]){const v=cascadeGlint(t,4);assert.ok(v.ring>=0&&v.ring<=1&&v.spark>=0&&v.spark<=1);assert.ok(v.radius>=11&&v.radius<=37);}
 assert.ok(cascadeGlint(1,4).ring<1e-12);assert.equal(cascadeGlint(1,4).spark,0);
});
