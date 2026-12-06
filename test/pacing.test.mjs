import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as T from "../public/pacing.mjs";
test("flight stays on exact engine trace and respects duration bounds",()=>{
 const s=E.start(71),trace=E.trace(s,48,95),before=JSON.stringify(trace),plan=T.makeFlight(trace);
 assert.ok(plan.duration>=145&&plan.duration<=760);
 assert.deepEqual([T.sampleFlight(plan,0).x,T.sampleFlight(plan,0).y],[trace.points[0].x,trace.points[0].y]);
 const end=T.sampleFlight(plan,plan.duration);assert.deepEqual([end.x,end.y],[trace.points.at(-1).x,trace.points.at(-1).y]);assert.equal(end.done,true);
 assert.equal(JSON.stringify(trace),before);
 const small=T.makeFlight({points:[{x:0,y:0},{x:2.5,y:0}],color:"rose"});
 assert.equal(T.sampleFlight(small,small.duration/2).x,1.25);
});
test("portal jumps never interpolate through obstacles or draw a cross-board trail",()=>{
 const plan=T.makeFlight({points:[{x:0,y:0},{x:2.5,y:0},{x:300,y:300},{x:302.5,y:300}],color:"sky",warped:true});
 const before=T.sampleFlight(plan,plan.duration*.5),after=T.sampleFlight(plan,plan.duration*.8);
 assert.deepEqual([before.x,before.y],[2.5,0]);assert.ok(after.x>=300);assert.ok(after.trail.every(p=>p.x>=300));
});
test("settle lock is shorter than decorative animation",()=>{
 const base={matched:3,removed:[{}]},match=T.resultTiming(base);
 assert.equal(match.lock,380);assert.ok(match.visual>match.lock);
 assert.equal(T.resultTiming({matched:0}).lock,110);
 assert.equal(T.resultTiming({matched:4,dropped:7}).lock,680);
 assert.equal(T.resultTiming({matched:3,attack:"Frozen"}).lock,850);
 assert.equal(T.resultTiming(base,{offsetChanged:true}).lock,390);
 assert.equal(T.resultTiming(base,{phase:"draft"}).lock,1050);
 assert.equal(T.resultTiming({...base,bossDefeated:true},{phase:"relic"}).lock,1350);
 assert.equal(T.resultTiming({}, {phase:"lost"}).lock,620);
 assert.deepEqual(T.resultTiming(base,{offsetChanged:true,reduced:true}),{lock:0,visual:0,descent:0});
 assert.equal(T.makeFlight({points:[{x:0,y:0},{x:2.5,y:0}]},null,true).duration,0);
});
test("real-cell particles are bounded and staggered by distance",()=>{
 const a={r:0,c:0,offset:0,fall:false,type:"ice",color:"sky"},b={r:1,c:1,offset:0,fall:true,color:"rose"};
 const source=E.center(0,0,0),p=T.popPlan([a,b],source,E.center,1000);assert.equal(p[0].t,1000);assert.ok(p[1].t>p[0].t);assert.equal(p[0].type,"ice");assert.ok(p[1].duration>p[0].duration);assert.equal(T.popPlan(Array(100).fill(a),source,E.center,0).length,72);assert.equal(T.popPlan([],source,E.center,0).length,0);
});
test("only playable settling phases accept buffered input",()=>{
 const state={playing:true,phase:"play",settling:true,busy:true,overlayOpen:false};assert.equal(T.canBuffer(state),true);
 for(const change of [{playing:false},{phase:"draft"},{settling:false},{busy:false},{overlayOpen:true}])assert.equal(T.canBuffer({...state,...change}),false);
 assert.equal(T.landingProgress({at:0},10000),1);assert.equal(T.landingProgress({at:100},0),0);
 assert.ok(T.entryScale(3,2,0)<1);assert.equal(T.entryScale(3,2,999),1);
});
test("phase label reflects real rewards and encounter progress",()=>{assert.equal(T.phaseLabel({mode:"popocalypse",wave:8,phase:"draft",draftRemaining:2}),"Wave 8 · 2 powers left");assert.equal(T.phaseLabel({mode:"intro",wave:2,phase:"play"}),"Lesson 2 of 5");assert.equal(T.phaseLabel({mode:"expedition",wave:3,phase:"route"}),"Encounter 3 of 5 · Choose a path");});
