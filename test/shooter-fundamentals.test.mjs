import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as T from "../public/pacing.mjs";
import {aimGesture} from "../public/launcher-input.mjs";
import {soundPlan} from "../public/art/score.mjs";
const plain=(board,opts={})=>{const s=E.start(88,"expedition","ember",0,0);Object.assign(s,{board,build:{},mechanisms:[],portals:[],relics:[],companion:null,feedRemaining:0,offset:0,current:"rose",next:"gold",...opts});return s;};
const b=(r,c,color)=>({r,c,color,type:"normal"});
const near=(a,z,tol=1e-6)=>Math.hypot(a.x-z.x,a.y-z.y)<tol;
test("classic reference: three adjacent matches and only unanchored bubbles fall",()=>{
 const board={"0:3":b(0,3,"rose"),"0:4":b(0,4,"rose"),"1:3":b(1,3,"mint"),"2:4":b(2,4,"gold"),"0:8":b(0,8,"gold")};
 const s=plain(board);let p;
 for(let x=20;x<340&&!p;x+=2){const t=E.trace(s,x,110);if(t.slot&&E.inspectShot(s,t).match>=3)p={x,y:110};}
 assert.ok(p);
 const t=E.trace(s,p.x,p.y),predicted=E.inspectShot(s,t),r=E.shoot(s,p.x,p.y);
 assert.equal(predicted.match,3);assert.equal(r.matched,3);assert.equal(r.dropped,2);assert.equal(r.extra,0);assert.deepEqual(Object.keys(s.board),["0:8"]);
});
test("classic reference: miss attaches at the ghost cell, top row is playable, swap is free",()=>{
 const s=plain({"0:0":b(0,0,"gold"),"0:1":b(0,1,"gold")});
 assert.ok(E.swap(s));assert.equal(s.totalShots,0);assert.ok(E.swap(s));
 const t=E.trace(s,E.OX,90),q=E.center(...t.slot,s.offset);
 assert.deepEqual(t.slot,[0,4]);assert.equal(E.inspectShot(s,t).kind,"setup");
 const plan=T.makeFlight(t,q,false,100,{responsive:true}),end=T.sampleFlight(plan,plan.duration);
 assert.ok(near(end,q));assert.equal(end.done,true);
 const r=E.shoot(s,E.OX,90);assert.equal(r.matched,0);assert.equal(s.board["0:4"].color,"rose");assert.equal(s.totalShots,1);
});
test("guide, physical bounce, collision, final seating and actual fired slot agree over seeded boards",()=>{
 let paths=0,banks=0,empty=0;
 for(let world=0;world<5;world++)for(const seed of [12,71,2049]){
  const state=E.start(seed,"expedition","ember",0,world);state.build={};state.mechanisms=[];state.portals=[];state.feedRemaining=0;state.companion=null;
  for(const y of [90,210,390,480])for(let x=8;x<360;x+=12){
   const t=E.trace(state,x,y);if(!t.slot){empty++;continue;}paths++;
   const [r,c]=t.slot,seat=E.center(r,c,state.offset);
   assert.ok(!state.board[E.key(r,c)]);assert.ok(r===0||E.neighbors(r,c).some(([a,z])=>state.board[E.key(a,z)]));
   assert.ok(t.points.every(p=>p.x>=E.R-1e-6&&p.x<=E.W-E.R+1e-6&&p.y>=32+state.offset-1e-6));
   const q=T.makeFlight(t,seat,false,100,{responsive:true});assert.ok(near(T.sampleFlight(q,0),t.points[0]));assert.ok(near(T.sampleFlight(q,q.duration),seat));
   for(const hit of t.bankPoints){banks++;assert.ok(Math.abs(hit.x-E.R)<1e-6||Math.abs(hit.x-(E.W-E.R))<1e-6);const at=q.lengths[hit.index]/q.distance*q.travel,pose=T.sampleFlight(q,at);assert.ok(near(pose,hit,1e-5));}
   for(const cell of Object.values(state.board)){const z=E.center(cell.r,cell.c,state.offset);assert.ok(Math.hypot(seat.x-z.x,seat.y-z.y)>=2*E.R-1e-6);}
   if(paths%7===0){const clone=structuredClone(state),result=E.shoot(clone,x,y);assert.deepEqual(result.projectiles[0].slot,t.slot);assert.equal(result.banks,t.banks);}
  }
 }
 assert.ok(paths>=1200,paths);assert.ok(banks>=100,banks);
 console.log("SHOOTER_REFERENCE "+JSON.stringify({paths,banks,blocked:empty}));
});
test("flight seats monotonically and uses true distance; portals do not draw across the board",()=>{
 const trace={points:[{x:0,y:0},{x:2.5,y:0},{x:300,y:300},{x:302.5,y:300}],color:"rose",warped:true},seat={x:310,y:300};
 const p=T.makeFlight(trace,seat,false,100,{responsive:true});
 assert.ok(T.sampleFlight(p,p.travel*.5).x<3);
 assert.ok(T.sampleFlight(p,p.travel*.9).x>=300);
 assert.ok(T.sampleFlight(p,p.travel*.9).trail.every(q=>q.x>=300));
 let last=302.5;for(let i=0;i<=8;i++){const pose=T.sampleFlight(p,p.travel+p.seatTime*i/8);assert.ok(pose.x>=last-1e-6&&pose.x<=seat.x+1e-6);last=pose.x;}
 assert.deepEqual([T.sampleFlight(p,p.duration).x,T.sampleFlight(p,p.duration).y],[310,300]);
 const noMotion=T.makeFlight(trace,seat,true,100,{responsive:true});assert.ok(near(T.sampleFlight(noMotion,0),seat));
});
test("default-speed reaction windows are short while real geometry changes remain synchronized",()=>{
 const timing=r=>T.resultTiming(r,{responsive:true,arcade:true});
 assert.equal(timing({matched:0}).lock,32);assert.equal(timing({matched:3}).lock,64);
 assert.equal(timing({matched:3,dropped:25,cascade:{tier:4}}).lock,64);
 assert.equal(timing({rowArrival:{rows:2,count:17}}).lock,260);
 assert.equal(T.resultTiming({matched:3},{responsive:true,offsetChanged:true}).lock,220);
 assert.ok(T.resultTiming({matched:3},{responsive:true,phase:"draft"}).lock>=420);
 assert.equal(T.resultTiming({rowArrival:{}},{responsive:true,reduced:true}).lock,0);
});
test("launch, wall, seat, pop and row cues are distinct, immediate and bounded",()=>{
 const ids=["launch","bank","land","pop","row"],plans=ids.map(id=>soundPlan(id,8));
 assert.equal(new Set(plans.map(p=>JSON.stringify(p))).size,5);
 for(const p of plans){assert.equal(p[0].delay,0);assert.ok(p.every(v=>v.delay<=.085&&v.volume>0&&v.volume<=.4));}
});
