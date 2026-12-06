import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as P from "../public/profile.mjs";
import * as T from "../public/pacing.mjs";
import {aimGesture,trackAim} from "../public/launcher-input.mjs";
function clearFixture(s){s.board={"0:3":{r:0,c:3,color:"rose",type:"normal"},"0:4":{r:0,c:4,color:"rose",type:"normal"}};s.goal={kind:"clear",target:0,done:0};s.build={};s.current=s.next="rose";s.armed=null;s.offset=0;s.mechanisms=[];return E.shoot(s,180,90);}
test("expedition levels have two substantial authored sections before a checkpoint reward",()=>{
 const s=E.start(1,"expedition","ember",0,0,{routes:true});const first=s.boardTitle;assert.equal(E.sectionCount(s),2);assert.ok(Object.keys(s.board).length>=48);
 const a=clearFixture(s);assert.equal(a.sectionCleared,1);assert.equal(s.phase,"board-next");assert.ok(E.continueBoard(s));assert.equal(s.wave,1);assert.equal(s.section,2);assert.notEqual(s.boardTitle,first);assert.ok(Object.keys(s.board).length>=48);assert.equal(s.phase,"play");
 clearFixture(s);assert.equal(s.phase,"board-next");assert.ok(E.continueBoard(s));assert.equal(s.wave,2);assert.equal(s.section,1);assert.equal(s.phase,"play");assert.ok(E.canOpenRoute(s));
 clearFixture(s);assert.ok(E.continueBoard(s));assert.equal(s.goal.kind,"rescue");assert.equal(s.goal.target,6);assert.ok(Object.values(s.board).some(b=>b.goal==="rescue"&&b.r<=2));clearFixture(s);assert.equal(s.phase,"draft");assert.ok(E.choose(s,s.offers[0]));assert.equal(s.wave,3);assert.equal(s.phase,"play");
});
test("guardian checkpoint offers powers and relics in one selection and advances without another mandatory menu",()=>{
 const s=E.start(1,"expedition","ember",0,0,{routes:true});s.wave=3;s.boss={id:"thorn",name:"Thorn Warden",stage:3,stages:3,countdown:5,attacks:0,kind:"vine",attack:"Vines"};clearFixture(s);
 assert.equal(s.phase,"draft");assert.ok(s.offers.some(id=>E.abilities.find(a=>a.id===id)?.legendary));assert.equal(s.checkpointRelics.length,2);const id=s.checkpointRelics[0];assert.ok(E.chooseCheckpointRelic(s,id));assert.ok(s.relics.includes(id));assert.equal(s.wave,4);assert.equal(s.phase,"play");assert.ok(E.canOpenRoute(s));assert.ok(E.openRoute(s));assert.ok(E.chooseRoute(s,"trail"));assert.equal(s.phase,"play");assert.equal(E.canOpenRoute(s),false);
});
test("all authored opening boards and second sections are connected and substantial",()=>{
 for(let w=0;w<5;w++){const s=E.start(123,"expedition","ember",0,w);for(let i=0;i<2;i++){const q=Object.values(s.board).filter(b=>b.r===0).map(b=>[b.r,b.c]),seen=new Set();while(q.length){const [r,c]=q.pop(),id=E.key(r,c);if(seen.has(id)||!s.board[id])continue;seen.add(id);q.push(...E.neighbors(r,c));}assert.equal(seen.size,Object.keys(s.board).length);assert.ok(seen.size>=48);if(i===0){clearFixture(s);E.continueBoard(s);}}}
});
test("sensitivity changes angular gain, smoothing is bounded and reaches the same displayed target",()=>{
 const origin={x:E.OX,y:E.OY},end={x:origin.x+36,y:origin.y-35},slow=aimGesture(origin,end,{origin,sensitivity:35}),fast=aimGesture(origin,end,{origin,sensitivity:150});assert.ok(Math.abs(slow.x-origin.x)<Math.abs(fast.x-origin.x));const direct={x:90,y:180};assert.deepEqual(aimGesture(direct,direct,{origin,sensitivity:35}),direct);
 const straight={x:origin.x,y:origin.y-100};let current=trackAim(straight,fast,16,{origin,sensitivity:35});assert.ok(current.x>straight.x&&current.x<fast.x);for(let i=0;i<90;i++)current=trackAim(current,fast,16,{origin,sensitivity:35});assert.deepEqual(current,fast);
 const p=P.normalize({aimSensitivity:1,animationSpeed:200});assert.equal(p.aimSensitivity,35);assert.equal(p.animationSpeed,140);assert.equal(P.normalize().aimSensitivity,70);
});
test("animation speed adjusts trajectory duration and settling without changing trajectory points",()=>{
 const s=E.start(71,"intro"),trace=E.trace(s,90,150),slow=T.makeFlight(trace,null,false,65),fast=T.makeFlight(trace,null,false,140);assert.ok(slow.duration>fast.duration);assert.deepEqual(slow.points,fast.points);assert.equal(T.sampleFlight(slow,slow.duration).done,true);assert.ok(T.resultTiming({matched:4,dropped:7},{speed:65}).lock>T.resultTiming({matched:4,dropped:7},{speed:140}).lock);assert.equal(T.makeFlight(trace,null,true,65).duration,0);
});
