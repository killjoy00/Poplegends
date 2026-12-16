import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as P from "../public/profile.mjs";
import * as G from "../public/progression.mjs";
import {prepareSave} from "../public/vault.mjs";
const start=(rank=0,streamRules=1,mode="expedition")=>E.start(1009,mode,"ember",0,0,{
 routes:true,flowRules:1,formationRules:2,duelRules:4,finaleRules:1,guardianPlanRules:1,
 guardianFormationRules:1,streamRules,progression:{...G.options(P.normalize(),"ember",0),rank}
});
test("ordinary scheduled pairs wait one extra shot without changing their contents",()=>{
 const s=start(),old=start(0,0);
 assert.equal(s.feedAt,old.feedAt+1);
 assert.deepEqual(s.flowReserve,old.flowReserve);
 assert.deepEqual(s.board,old.board);
 for(const rank of [1,2,4,8])assert.equal(start(rank).feedAt,start(rank,0).feedAt);
 for(const mode of ["intro","daily","popocalypse"])assert.equal(start(0,1,mode).streamRules,undefined);
 for(const run of [s,old]){
  const saved=prepareSave({run,profile:P.normalize()}).run;
  assert.equal(saved.streamRules,run.streamRules);
  assert.equal(saved.feedAt,run.feedAt);
 }
});
test("Frost Ward covers misses while Lullaby delays scheduled arrivals",()=>{
 const a=start(),b=start(),c=start(),legacy=start(0,0);
 for(const [s,id] of [[a,"frost"],[b,"lullaby"],[c,"fire"],[legacy,"lullaby"]]){
  s.phase="draft";s.offers=[id];assert.ok(E.choose(s,id));
  assert.ok(E.chooseRoute(s,"trail"));
 }
 assert.equal(a.feedAt,c.feedAt);
 assert.equal(b.feedAt,c.feedAt+1);
 assert.equal(E.limit(a),E.limit(c)+1);
 assert.equal(E.limit(b),E.limit(c));
 assert.equal(E.limit(legacy),E.limit(a));
 b.feedRemaining=0;
 assert.equal(E.limit(b),E.limit(a));
});
