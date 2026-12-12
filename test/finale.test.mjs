import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import {bankFinish,momentumAfter} from "../public/finale.mjs";
import {magnitude} from "../public/art/finale.mjs";

function ready(n=12,opts={}){
 const s=E.start(71,"expedition","lumi",0,0,{flowRules:1,formationRules:2,finaleRules:1,...opts});
 s.flowCursor=s.flowReserve.length;s.flowInjected=s.flowCursor*17;s.feedRemaining=0;
 s.board={};s.build={};s.current=s.next="rose";s.mechanisms=[];
 function add(r,c,color){s.board[E.key(r,c)]={r,c,type:"normal",color};}
 add(0,3,"rose");add(0,4,"rose");
 for(let i=0;i<n;i++)add(Math.floor(i/6),[0,1,2,5,6,7][i%6],"mint");
 return s;
}
const fire=s=>E.shoot(s,E.OX,E.OY-100);
test("12 survives, 13 continues, full clear pays no survivor bonus",()=>{
 for(const n of [0,4,11,12,13]){
  const s=ready(n),legacy=ready(n,{finaleRules:0});
  const r=fire(s);fire(legacy);
  assert.equal(s.phase,n<=12?"draft":"play");assert.equal(s.gold-legacy.gold,n<=12&&n>0?n+8:0);
  if(n>12)continue;
  assert.equal(r.finish.left,n);assert.equal(r.finish.perfect,n===12);
  assert.equal(s.stageResults[0].finishGold,n);assert.equal(s.clears,legacy.clears);
  assert.equal(Object.keys(s.board).length,0);assert.equal(E.expeditionProgress(s).progress,1);
  const restored=E.migrate(structuredClone(s));assert.ok(restored);
  assert.equal(fire(restored),null);assert.equal(restored.gold,s.gold);
 }
});
test("drops resolve before counting and launched bubbles cannot farm gold",()=>{
 const s=ready(2);s.board["0:0"].launched=true;
 s.board["1:4"]={r:1,c:4,color:"gold",type:"normal"};
 const r=E.shoot(s,E.OX-6,E.OY-100);assert.ok(r.dropped);assert.equal(r.finish.gold,r.finish.left-1);
});
test("reserve, guardian, campaign, objectives and misses cannot trigger a conversion",()=>{
 for(const change of [{boss:{}},{campaign:"ember"},{goal:{kind:"seals"}},{feedRemaining:1},{flowCursor:0},{phase:"draft"},{mode:"daily"}]){
  const s=Object.assign(ready(1),change),r={removed:[{}]};bankFinish(s,r);assert.equal(r.finish,undefined);
 }
 const s=ready(5);s.current="sky";assert.equal(fire(s).finish,undefined);assert.equal(s.phase,"play");
});
test("momentum rewards banks and drops, loses two on a miss, carries and spares final targets",()=>{
 assert.equal(momentumAfter(5,{matched:3,banks:1,dropped:6}),8);
 assert.equal(momentumAfter(10,{matched:0}),8);
 const s=ready();s.momentum=10;const r=fire(s);
 assert.equal(r.momentum.points,30);assert.equal(r.finish.gold,12);
 assert.ok(E.choose(s,s.offers[0]));assert.equal(s.momentum,10);
 assert.deepEqual([0,3,5,9,15,25,40].map(magnitude),[0,1,2,3,4,5,6]);
});
test("frenzy strikes a neighbor only with more rows to come",()=>{
 const s=ready();s.momentum=10;s.flowCursor=0;s.flowInjected=0;s.feedRemaining=s.flowReserve.length;
 const r=fire(s);assert.equal(r.reactions.filter(v=>v.kind==="frenzy").length,1);
 assert.equal(s.phase,"play");assert.equal(r.finish,undefined);
});
test("gold buys one replacement draft after free rolls, cannot duplicate after reload",()=>{
 const s=ready();fire(s);s.rerolls=1;assert.equal(E.spendGold(s),false);
 assert.ok(E.reroll(s));const before=s.gold,old=s.offers.slice();
 assert.ok(E.spendGold(s));assert.equal(s.gold,before-10);assert.ok(old.every(id=>!s.offers.includes(id)));
 assert.equal(E.spendGold(E.migrate(structuredClone(s))),false);
});
