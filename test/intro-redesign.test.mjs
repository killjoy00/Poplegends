import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";

// First implementation checkpoint: keep the known-good formations and restore a
// distinct, versioned power choice. This is not yet the final pacing/board design.
function reachThirdClear(rules) {
 const s=E.start(71,"intro","ember",0,0,{introRules:rules});
 const shots=[];
 for(let i=0;i<80;i++){
  if(s.phase==="draft"||s.wave>3)return {s,shots};
  if(s.phase==="intro-next"){assert.ok(E.continueIntro(s));continue;}
  assert.equal(s.phase,"play");
  const aim=E.guide(s);assert.ok(aim,"guide exists on baseline formations");
  const wave=s.wave,trace=E.trace(s,aim.x,aim.y),r=E.shoot(s,aim.x,aim.y);
  assert.deepEqual(r.projectiles[0].slot,trace.slot);
  shots.push({wave,banks:r.banks,dropped:r.dropped,matched:r.matched});
 }
 assert.fail("third board not cleared within shot/transition bound");
}
test("fresh default remains v2 and v3 preserves the known bank/drop showcase",()=>{
 assert.equal(E.start(71,"intro").introRules,2);
 const baseline=reachThirdClear(2),candidate=reachThirdClear(3);
 assert.deepEqual(candidate.shots,baseline.shots);
 assert.ok(baseline.shots.some(r=>r.wave===3&&r.banks>0&&r.dropped>=15));
 assert.equal(baseline.s.wave,4);
 assert.equal(candidate.s.wave,3);
 assert.equal(candidate.s.phase,"draft");
 assert.deepEqual(candidate.s.offers,["fire","bank","wild"]);
});
test("all three v3 power choices survive resume and advance exactly once",()=>{
 const {s}=reachThirdClear(3);
 for(const id of s.offers){
  const resumed=E.migrate(JSON.parse(JSON.stringify(s)));
  assert.equal(resumed.introRules,3);
  assert.equal(resumed.phase,"draft");
  assert.ok(E.choose(resumed,id));
  assert.equal(resumed.wave,4);
  assert.equal(resumed.phase,"play");
  assert.equal(resumed.build[id],1);
  assert.equal(E.choose(resumed,id),false);
  const again=E.migrate(JSON.parse(JSON.stringify(resumed)));
  assert.equal(again.introRules,3);
  assert.equal(again.build[id],1);
  assert.deepEqual(again.board,resumed.board);
 }
});
