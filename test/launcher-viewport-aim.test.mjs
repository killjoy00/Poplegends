import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/engine.mjs';
import {aimGesture,releaseAim} from '../public/launcher-input.mjs';

const origin={x:E.OX,y:E.OY};
const angle=p=>Math.atan2(p.x-origin.x,origin.y-p.y);
const widths=[224.7,269.4,344,372,396,414];
const thumb=(canvasWidth,cssDx,options={})=>aimGesture(
 origin,{x:origin.x+cssDx*E.W/canvasWidth,y:origin.y-66},
 {origin,launcherCssDx:cssDx,...options}
);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-12,`${a} differs from ${b}`);

test('equal CSS thumb displacement gives equal aim over six board widths and preserves reference gain',()=>{
 for(const dx of [-80,-35,-12,0,12,31,80])for(const sensitivity of [35,70,150])for(const baseAngle of [-.4,0,.35]){
  const original=aimGesture(origin,{x:origin.x+dx*E.W/372,y:origin.y-66},{origin,sensitivity,baseAngle});
  for(const width of widths)near(angle(thumb(width,dx,{sensitivity,baseAngle})),angle(original));
 }
});

test('local CSS movement stays smooth and width-invariant across the same stable shot neighborhood',()=>{
 const state=E.start(71,'intro');
 const centerCss=18;
 const offsets=[-1,-.5,-.01,0,.01,.5,1];
 const base=offsets.map(d=>angle(thumb(372,centerCss+d)));
 assert.ok(base.every((v,i)=>!i||v>base[i-1]));
 const q=thumb(372,centerCss);
 const expected=E.trace(state,q.x,q.y).slot;
 assert.ok(expected);
 for(const width of widths)for(const [i,d] of offsets.entries()){
  const v=thumb(width,centerCss+d);near(angle(v),base[i]);
  assert.deepEqual(E.trace(state,v.x,v.y).slot,expected);
 }
});

test('board points, board offsets, rejected exits and last-live launcher release keep their existing semantics',()=>{
 const start={x:100,y:205},moves=[start,{x:107,y:205},{x:145,y:170},{x:110,y:555}];
 for(const end of moves)for(const confirm of [false,true]){
  assert.deepEqual(aimGesture(start,end,{origin,confirm,launcherCssDx:73}),aimGesture(start,end,{origin,confirm}));
 }
 const last=thumb(224.7,26),release=thumb(224.7,0);
 assert.notDeepEqual(last,release);
 assert.equal(releaseAim(last,release,true),last);
 assert.equal(releaseAim(last,release,false),release);
 assert.equal(releaseAim(null,release,true),release);
 assert.equal(releaseAim(null,null,true),null);
});
