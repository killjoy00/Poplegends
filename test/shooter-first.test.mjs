import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as P from "../public/profile.mjs";
import * as T from "../public/pacing.mjs";
import {aimGesture,trackAim} from "../public/launcher-input.mjs";
function clearFixture(s){s.board={"0:3":{r:0,c:3,color:"rose",type:"normal"},"0:4":{r:0,c:4,color:"rose",type:"normal"}};s.goal={kind:"clear",target:0,done:0};s.build={};s.current=s.next="rose";s.armed=null;s.offset=0;s.mechanisms=[];return E.shoot(s,180,90);}
test("four substantial streamed stages, four choices, then one guardian",()=>{
 const s=E.start(1,"expedition","ember",0,0,{routes:true});
 for(let stage=1;stage<=4;stage++){
  assert.equal(s.wave,stage);assert.equal(s.boss,null);assert.equal(E.sectionCount(s),1);
  assert.ok(Object.keys(s.board).length>=30);assert.ok(E.expeditionProgress(s).remaining>=100);
  let feeds=s.feedRemaining;
  while(s.feedRemaining){const r=clearFixture(s);assert.equal(s.phase,"play");assert.equal(r.rowArrival.count,17);assert.equal(s.feedRemaining,--feeds);assert.equal(s.offers.length,0);}
  clearFixture(s);assert.equal(s.phase,"draft");assert.equal(s.offers.length,3);assert.equal(s.stageResults.length,stage);
  assert.ok(E.choose(s,s.offers[0]));assert.equal(s.phase,"play");assert.equal(s.upgradeHistory.length,stage);
 }
 assert.equal(s.wave,5);assert.ok(s.boss.chunked);assert.equal(s.boss.stages,2);assert.equal(s.goal.target,6);
 assert.equal(new Set(Object.values(s.board).map(b=>b.chunk)).size,3);
 assert.equal(s.stageResults.length,4);assert.equal(E.expeditionSummary(s).upgrades.length,4);
});
test("regular feeds use the exact preview and restart the feed clock",()=>{
 const s=E.start(12);s.board={"0:3":{r:0,c:3,color:"rose",type:"normal"},"0:4":{r:0,c:4,color:"rose",type:"normal"},"0:8":{r:0,c:8,color:"mint",type:"normal"}};s.current=s.next="rose";s.build={};s.mechanisms=[];s.encounterShots=s.feedAt-1;
 const preview=E.previewRows(s),remaining=s.feedRemaining;const result=E.shoot(s,180,90);assert.ok(result.matched>=3);assert.deepEqual(result.rowArrival.cells,preview);assert.equal(s.feedRemaining,remaining-1);assert.equal(E.expeditionProgress(s).shotsUntilFeed,8);assert.equal(result.rowArrival.ceilingAdvance,0);assert.equal(s.offset,0);assert.equal(s.board["0:0"].color,preview[0].color);assert.equal(E.center(0,0,s.offset).y,32);
});
test("seeded opening boards vary but all cells are attached and in bounds",()=>{
 for(let w=0;w<5;w++){const s=E.start(123,"expedition","ember",0,w),other=E.start(124,"expedition","ember",0,w);assert.notDeepEqual(s.board,other.board);assert.deepEqual(s,E.start(123,"expedition","ember",0,w));const q=Object.values(s.board).filter(b=>b.r===0).map(b=>[b.r,b.c]),seen=new Set();while(q.length){const [r,c]=q.pop(),id=E.key(r,c);if(seen.has(id)||!s.board[id])continue;seen.add(id);q.push(...E.neighbors(r,c));}assert.equal(seen.size,Object.keys(s.board).length);assert.ok(seen.size>=30);}
});
test("severing a tether drops ward cores, reduces health, and does not replace the boss board",()=>{
 const s=E.start(7);s.wave=4;s.phase="draft";s.offers=["focus"];assert.ok(E.choose(s,"focus"));s.build={};s.mechanisms=[];s.boss.countdown=10;
 s.board={"0:3":{r:0,c:3,color:"rose",type:"normal",chunk:1,tether:true},"0:4":{r:0,c:4,color:"rose",type:"normal",chunk:1,tether:true},"1:3":{r:1,c:3,color:"rose",type:"normal",chunk:1,tether:true},"2:3":{r:2,c:3,color:"mint",type:"seal",goal:"seals",chunk:1},"2:4":{r:2,c:4,color:"gold",type:"seal",goal:"seals",chunk:1},"0:8":{r:0,c:8,color:"gold",type:"seal",goal:"seals",chunk:2}};
 s.goal={kind:"seals",target:3,done:0};s.current=s.next="rose";
 let shot=null;for(let y of [90,200,330,450])for(let x=4;x<360&&!shot;x+=4){const p=E.trace(s,x,y);if(p.slot&&E.inspectShot(s,p).match>=3)shot={x,y};}
 assert.ok(shot);const result=E.shoot(s,shot.x,shot.y);assert.equal(result.wardDamage,2);assert.equal(result.removed.filter(b=>b.goal==="seals"&&b.fall).length,2);assert.ok(Math.abs(E.guardianStatus(s).health-2/3)<1e-9);assert.equal(s.phase,"play");assert.equal(s.boss.stage,1);assert.ok(s.board["0:8"]);
 s.board={"0:3":{r:0,c:3,color:"rose",type:"normal",goal:"seals",chunk:2},"0:4":{r:0,c:4,color:"rose",type:"normal",chunk:2}};s.current=s.next="rose";const first=E.shoot(s,180,90);assert.equal(s.phase,"play");assert.equal(s.boss.stage,2);assert.equal(first.coreExposed,true);assert.equal(E.guardianStatus(s).health,0.5);assert.ok(Object.keys(s.board).length>20);assert.equal(s.bossWins,0);s.board={"0:3":{r:0,c:3,color:"rose",type:"normal",goal:"seals"},"0:4":{r:0,c:4,color:"rose",type:"normal"}};s.goal={kind:"seals",target:1,done:0};s.current=s.next="rose";E.shoot(s,180,90);assert.equal(s.phase,"won");assert.equal(s.bossWins,1);
});
test("early defeat keeps partial stage stats and journal records",()=>{
 const s=E.start(8);s.totalShots=9;s.score=200;s.clears=14;s.stageBest=6;s.phase="lost";const summary=E.expeditionSummary(s);assert.equal(summary.completed.length,0);assert.equal(summary.current.shots,9);assert.equal(summary.current.score,200);assert.equal(summary.current.bubbles,14);const p=P.normalize();P.settle(p,s);assert.deepEqual(p.history[0].expedition,summary);
});
test("sensitivity changes angular gain, smoothing is bounded and reaches the same displayed target",()=>{
 const origin={x:E.OX,y:E.OY},end={x:origin.x+36,y:origin.y-35},slow=aimGesture(origin,end,{origin,sensitivity:35}),fast=aimGesture(origin,end,{origin,sensitivity:150});assert.ok(Math.abs(slow.x-origin.x)<Math.abs(fast.x-origin.x));const direct={x:90,y:180};assert.deepEqual(aimGesture(direct,direct,{origin,sensitivity:35}),direct);
 const straight={x:origin.x,y:origin.y-100};let current=trackAim(straight,fast,16,{origin,sensitivity:35});assert.ok(current.x>straight.x&&current.x<fast.x);for(let i=0;i<90;i++)current=trackAim(current,fast,16,{origin,sensitivity:35});assert.deepEqual(current,fast);
 const p=P.normalize({aimSensitivity:1,animationSpeed:200});assert.equal(p.aimSensitivity,35);assert.equal(p.animationSpeed,140);assert.equal(P.normalize().aimSensitivity,70);
});
test("animation speed adjusts trajectory duration and settling without changing trajectory points",()=>{
 const s=E.start(71,"intro"),trace=E.trace(s,90,150),slow=T.makeFlight(trace,null,false,65),fast=T.makeFlight(trace,null,false,140);assert.ok(slow.duration>fast.duration);assert.deepEqual(slow.points,fast.points);assert.equal(T.sampleFlight(slow,slow.duration).done,true);assert.ok(T.resultTiming({matched:4,dropped:7},{speed:65}).lock>T.resultTiming({matched:4,dropped:7},{speed:140}).lock);assert.equal(T.makeFlight(trace,null,true,65).duration,0);
});

test("guardian miss pressure moves the ceiling without bridging hanging chunks",()=>{const s=E.start(71);s.wave=4;s.phase="draft";s.offers=["focus"];E.choose(s,"focus");s.build={};s.mechanisms=[];s.boss.countdown=8;s.shots=E.limit(s)-1;s.current="violet";s.next="gold";let p;for(let x=10;x<350&&!p;x+=5){const t=E.trace(s,x,100);if(t.slot&&!E.inspectShot(s,t).match)p={x,y:100};}assert.ok(p);assert.deepEqual(E.previewRows(s),[]);const result=E.shoot(s,p.x,p.y);assert.equal(result.ceilingDrop,true);assert.ok(!result.rowArrival);assert.equal(s.offset,E.ROW);assert.equal(s.shots,0);});
test("a pre-overhaul save retains legacy section flow",()=>{const s=E.start(21);delete s.expeditionRules;delete s.feedRemaining;const saved=JSON.parse(JSON.stringify(s));assert.equal(E.coreExpedition(E.migrate(saved)),false);assert.equal(E.sectionCount(saved),2);assert.deepEqual(saved.board,s.board);assert.equal(saved.score,s.score);});
test("routine expedition shots settle sooner without shortening major guardian transitions",()=>{assert.ok(T.resultTiming({matched:3},{shooterFirst:true}).lock<T.resultTiming({matched:3}).lock);assert.equal(T.resultTiming({stageCleared:1},{shooterFirst:true}).lock,1700);});
