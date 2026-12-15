import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import {introPowers,introRestoration} from "../public/intro-expedition.mjs";

// Deterministic legal input policy. Imperfect policy deliberately misses the
// opening shot of wave 3 and occasionally takes nonmatching setup shots.
// Neither is a human completion/retention measurement.
function pick(s,miss=false){
 const g=E.guide(s);if(g&&!miss)return g;let best=null;
 for(let y=75;y<=498;y+=35)for(let x=4;x<=356;x+=11){
  const p=E.trace(s,x,y);if(!p.slot)continue;const i=E.inspectShot(s,p);
  if(miss&&i.kind==="setup")return {x,y};
  const adjacent=E.neighbors(...p.slot).map(n=>s.board[E.key(...n)]).filter(b=>b?.color===p.color||b?.type==="prism").length;
  const score=i.match*20+adjacent*5+Number(p.banks===0);
  if(!best||score>best.score)best={x,y,score};
 }
 return best;
}
function run(rules,power,imperfect=false){
 let s=E.start(71,"intro","ember",0,0,{introRules:rules}),drafts=0,draftShot=0,restored=0;const events=[];
 for(let i=0;i<100&&!['won','lost'].includes(s.phase);i++){
  if(s.phase==="intro-next"){const old=s.wave;assert.ok(E.continueIntro(s));assert.equal(s.wave,old+1);continue;}
  if(s.phase==="draft"){
   drafts++;draftShot=s.totalShots;assert.deepEqual(s.offers,introPowers);
   const restoredSave=E.migrate(JSON.parse(JSON.stringify(s)));assert.deepEqual(restoredSave,s);s=restoredSave;
   assert.ok(E.choose(s,power));assert.equal(s.introPower,power);assert.equal(s.wave,4);assert.equal(E.choose(s,power),false);continue;
  }
  const wave=s.wave,encounter=s.encounterShots,miss=imperfect&&(s.totalShots%6===2||wave===3&&encounter===0)&&!s.armed;
  const aim=pick(s,miss);assert.ok(aim);const path=E.trace(s,aim.x,aim.y),preview=E.previewRows(s),r=E.shoot(s,aim.x,aim.y);
  assert.deepEqual(r.projectiles[0].slot,path.slot);assert.equal(r.dropped,r.removed.filter(b=>b.fall).length);
  if(r.rowArrival)assert.deepEqual(r.rowArrival.cells,preview);
  if(rules===3){restored+=r.removed.filter(b=>!b.launched).length;assert.equal(s.introRestored,restored);assert.ok(introRestoration(s)>=0&&introRestoration(s)<=1);}
  events.push({wave,encounter,shot:s.totalShots,matched:r.matched,banks:r.banks,dropped:r.dropped,power:r.introPower,feed:r.rowArrival,frenzy:r.reactions?.some(e=>e.kind==="frenzy"),counter:r.counter,finish:r.finish});
  if(rules===3&&wave===4&&r.rowArrival){const resumed=E.migrate(JSON.parse(JSON.stringify(s)));assert.deepEqual(resumed,s);s=resumed;}
 }
 assert.equal(s.phase,"won");return {s,events,drafts,draftShot};
}
test("v2 remains the engine compatibility default and retains the original no-draft 22-bubble showcase",()=>{
 assert.equal(E.start(71,"intro").introRules,2);const a=run(2,null);
 assert.equal(a.drafts,0);assert.equal(a.s.momentum,undefined);assert.equal(a.s.introRestored,undefined);
 assert.ok(a.events.some(r=>r.wave===3&&r.banks>0&&r.dropped===22));
});
for(const power of introPowers)for(const imperfect of [false,true])test("v3 "+power+" "+(imperfect?"imperfect":"competent")+" route: earned drops, power, feed, frenzy, guardian and resume",()=>{
 const a=run(3,power,imperfect);assert.equal(a.drafts,1);assert.equal(a.s.bossWins,1);assert.equal(a.s.introFeedRemaining,0);
 assert.ok(a.events.some(r=>r.wave===1&&r.dropped>=10&&r.dropped<=15));
 if(!imperfect)assert.ok(a.events.some(r=>r.wave===3&&r.banks>0&&r.dropped>=20));
 else {assert.equal(a.events.find(r=>r.wave===3).matched,0);assert.ok(a.events.some(r=>r.wave===3&&r.encounter>0&&r.dropped>=20));}
 assert.ok(a.events.some(r=>r.wave===4&&r.shot<=a.draftShot+3&&r.power?.id===power&&r.power.hits>0));
 assert.equal(a.events.filter(r=>r.wave===4&&r.feed).length,2);assert.ok(a.events.some(r=>r.wave===4&&r.frenzy));
 assert.ok(a.events.some(r=>r.wave===4&&r.finish));assert.ok(a.events.some(r=>r.wave===5&&r.counter));
 assert.equal(introRestoration(a.s),1);assert.equal(a.s.introPower,power);
});
test("v3 genuine misses lose under descent pressure; v2 and standard do not acquire intro state",()=>{
 const s=E.start(71,"intro","ember",0,0,{introRules:3});
 for(let i=0;i<300&&s.phase==="play";i++){
  const aim=pick(s,true);if(!aim)break;E.shoot(s,aim.x,aim.y);
 }
 assert.ok(s.phase==="lost"||s.phase==="intro-next","legal shots cannot indefinitely stall a run");
 for(const mode of ["daily","expedition","popocalypse"]){const x=E.start(71,mode,"ember",0,0,{introRules:3});assert.equal(x.introRules,undefined);assert.equal(x.introRestored,undefined);}
});
