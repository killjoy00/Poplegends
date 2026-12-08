import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import {aimGesture,inputZone,releaseAim} from "../public/launcher-input.mjs";
const shooter={x:E.OX,y:E.OY};
const angle=p=>Math.atan2(p.x-E.OX,E.OY-p.y);
test("stationary shooter release fires straight or at the retained angle",()=>{
 assert.deepEqual(aimGesture(shooter,shooter),{x:E.OX,y:E.OY-100});
 for(const baseAngle of [-1.1,-.35,0,.4,1.1])assert.ok(Math.abs(angle(aimGesture(shooter,shooter,{baseAngle}))-baseAngle)<1e-12);
 assert.equal(inputZone({x:247,y:575}),"swap");
 assert.equal(aimGesture({x:247,y:575},shooter),null);
});
test("local horizontal drags and captured off-canvas releases resolve immediately without a vertical gesture",()=>{
 const final={x:208,y:583},target=aimGesture(shooter,final);
 assert.ok(angle(target)>.3);assert.deepEqual(target,aimGesture(shooter,{x:208,y:568}));
 assert.deepEqual(target,aimGesture(shooter,{x:208,y:640}));
 assert.ok(angle(aimGesture(shooter,{x:155,y:580}))<0);
 assert.ok(angle(aimGesture(shooter,{x:400,y:640}))<Math.PI/2);
 assert.equal(aimGesture(shooter,{x:NaN,y:580}),null);
 const s=E.start(71);const path=E.trace(s,target.x,target.y),result=E.shoot(s,target.x,target.y);
 assert.deepEqual(result.projectiles?.[0]?.slot,path.slot);
});
test("board aiming still supports direct taps and introduces finger offset continuously",()=>{
 const p={x:130,y:210};
 assert.deepEqual(aimGesture(p,p),p);
 assert.deepEqual(aimGesture(p,{x:137,y:210}),{x:137,y:210});
 assert.ok(Math.abs(aimGesture(p,{x:139,y:210}).y-209)<1e-9);
 assert.equal(aimGesture(p,{x:139,y:560}),null);
});
function readyFeed(s){
 s.board={"0:3":{r:0,c:3,color:"rose",type:"normal"},"0:4":{r:0,c:4,color:"rose",type:"normal"},"0:8":{r:0,c:8,color:"mint",type:"normal"}};
 s.current=s.next="rose";s.build={};s.mechanisms=[];s.encounterShots=s.feedAt-1;
 const expected=E.previewRows(s),remaining=s.feedRemaining;
 const r=E.shoot(s,180,90);
 assert.equal(r.matched,3);assert.deepEqual(r.rowArrival.cells,expected);
 assert.equal(s.feedRemaining,remaining-1);assert.equal(s.board["2:8"].color,"mint");
 assert.equal(Object.values(s.board).filter(b=>b.r===0).length,9);
 assert.equal(Object.values(s.board).filter(b=>b.r===1).length,8);
 return r;
}
test("fresh expeditions insert repeated full rows at the fixed roof, moving surviving cells only once",()=>{
 for(let world=0;world<5;world++){
  const s=E.start(12,"expedition","ember",0,world);
  assert.equal(E.fixedFeed(s),true);assert.equal(s.offset,0);
  for(let i=0;i<3;i++){const r=readyFeed(s);assert.equal(r.rowArrival.ceilingAdvance,0);assert.equal(s.offset,0);assert.equal(E.center(0,0,s.offset).y,32);assert.equal(E.center(2,8,s.offset).y,32+E.ROW*2);}
  assert.deepEqual(E.migrate(JSON.parse(JSON.stringify(s))),s);
 }
});
test("legacy saves retain their feed pressure; top-row empty slots remain shootable",()=>{
 const old=E.start(12,"expedition","ember",0,0,{feedRules:0});
 assert.equal(E.fixedFeed(old),false);assert.equal(readyFeed(old).rowArrival.ceilingAdvance,22);assert.equal(old.offset,22);
 const s=E.start(12);s.board={};s.mechanisms=[];s.offset=0;
 assert.deepEqual(E.trace(s,E.OX,100).slot,[0,4]);
 for(const mode of ["daily","daily-modifier","intro","popocalypse"])assert.equal(E.fixedFeed(E.start(12,mode)),false);
});

test("thumb release retains the last live target even when lift coordinates return toward center",()=>{const start={x:E.OX,y:E.OY},last=aimGesture(start,{x:E.OX+28,y:E.OY+15}),end=aimGesture(start,start);assert.notDeepEqual(last,end);assert.deepEqual(releaseAim(last,end,true),last);assert.deepEqual(releaseAim(last,end,false),end);assert.deepEqual(releaseAim(null,end,true),end);assert.equal(releaseAim(last,null,false),null);});
