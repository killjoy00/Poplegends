import { oldGuardians } from "./old-roster.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as P from "../public/profile.mjs";
import * as G from "../public/progression.mjs";

const opts={routes:true,flowRules:1,formationRules:2,duelRules:4,finaleRules:1,
 guardianPlanRules:1,guardianFormationRules:1,guardianAmmoRules:1,guardianPressureRules:1,
 heroDraftRules:1,companion:"moth"};
function fight(id,seed,version=1){
 const w=oldGuardians.findIndex(a=>a.some(g=>g.id===id));
 const s=E.start(seed,"expedition","ember",0,w,{...opts,expeditionTactics:version,progression:G.options(P.normalize(),"ember",w)});
 s.wave=4;s.phase="draft";s.offers=["focus"];
 assert.ok(E.choose(s,"focus")&&E.prepareFight(s,"reserve"));
 assert.equal(s.boss.id,id);
 return s;
}
const fire=(s,angle)=>E.shoot(s,E.OX+Math.tan(angle*Math.PI/180)*100,E.OY-100);

test("shield openings retain sizes, objective budgets and attack timing",()=>{
 for(const [i,{id}] of oldGuardians.flat().entries()){
  const seed=i%2+1,s=fight(id,seed),old=fight(id,seed,0);
  assert.deepEqual(Object.keys(s.board),Object.keys(old.board));
  assert.deepEqual(s.goal,old.goal);
  assert.equal(s.boss.countdown,old.boss.countdown);
  assert.equal(s.rng,old.rng);
  assert.equal(E.migrate(JSON.parse(JSON.stringify(old))).expeditionTactics,undefined);
  assert.equal(E.migrate(JSON.parse(JSON.stringify(s))).expeditionTactics,1);
 }
 for(const mode of ["intro","daily","popocalypse"])
  assert.equal(E.start(8,mode,"ember",0,0,opts).expeditionTactics,undefined);
 assert.equal(E.start(8,"expedition","ember",0,0,{...opts,campaign:true}).expeditionTactics,undefined);
});

// Same board and ammo, only the matched guardian response differs.
for(const [id,seed,swap,angle] of [
 ["thorn",1,false,-68],["slime",2,true,-38],["dragon",2,false,-38],
 ["forge",1,false,4],["golem",2,true,-68],["manta",1,false,40],
 ["roc",2,false,-28],["mirror",1,false,-68],["sorcerer",2,false,-38]
])test(id+" responds to a real aimed match",()=>{
 const s=fight(id,seed);if(swap)assert.ok(E.swap(s));
 const before=structuredClone(s);delete before.expeditionTactics;
 const saved=E.migrate(JSON.parse(JSON.stringify(s)));
 const result=fire(s,angle),baseline=fire(before,angle);
 assert.deepEqual(fire(saved,angle),result);
 assert.equal(result.matched,baseline.matched);
 assert.ok(result.cracked>baseline.cracked||result.extra>baseline.extra);
 assert.equal(new Set(result.removed.map(b=>E.key(b.r,b.c))).size,result.removed.length);
 if(id==="thorn")assert.ok(result.dropped>baseline.dropped);
});

test("Snow spreads a thaw only on the follow-up shot",()=>{
 const s=fight("snow",1),before=structuredClone(s);delete before.expeditionTactics;
 const first=fire(s,-68);
 assert.ok(first.cracked>0);
 assert.equal(first.matchSize,3);
 assert.equal(first.matched,2);
 assert.deepEqual(first,{...fire(before,-68),matchSize:3});
 const next=fire(s,-68),baseline=fire(before,-68);
 assert.equal(next.cracked,baseline.cracked+1);
 assert.equal(next.matched,baseline.matched);
});

test("Pip's pair activates bank effects and never a miss refund",()=>{
 const a=E.start(8,"expedition","pip",0,0,{...opts,signatureUnlocked:true});
 const b=structuredClone(a);a.build.coolhead=1;a.build.ricochetgold=1;
 const shot=fire(a,-70);fire(b,-70);
 assert.equal(shot.matched,2);assert.ok(shot.banks);
 assert.equal(a.energy,b.energy);assert.equal(a.ammo.split,1);
 assert.equal(a.gold,b.gold+3);
});

test("Rook and Tansy still launch the second bubble at the far left limit",()=>{
 for(const id of ["rook","tansy"]){
  const s=E.start(8,"expedition",id,0,0,opts);
  if(id==="tansy")s.totalShots=2;
  const old=structuredClone(s);delete old.expeditionTactics;
  const before=fire(old,-68),after=fire(s,-68);
  assert.equal(before.projectiles.length,1);
  assert.equal(after.projectiles.length,2);
  assert.deepEqual(before.projectiles[0].slot,after.projectiles[0].slot);
  assert.notDeepEqual(after.projectiles[1].slot,after.projectiles[0].slot);
 }
});

test("Combo Bloom follows the third shot's lane while Familiar clears the global low edge",()=>{
 const s=E.start(8,"expedition","lumi",0,0,opts);
 function extras(build,streak=2,modern=true){
  const t=structuredClone(s);
  t.streak=streak;
  if(!modern)delete t.expeditionTactics;
  Object.assign(t.build,build);
  const shot=fire(t,-58);
  assert.equal(shot.matched,4);
  return shot.removed.filter(b=>b.depth===1&&!b.fall).map(b=>[b.r,b.c]);
 }
 assert.deepEqual(extras({combo:1},1),[]);
 assert.deepEqual(extras({combo:1},2,false),[[6,0]]);
 assert.deepEqual(extras({combo:1}),[[6,6]]);
 assert.deepEqual(extras({familiar:1}),[[6,0],[6,1]]);
 assert.deepEqual(extras({combo:1,familiar:1}),[[6,6],[6,0],[6,1]]);
});

function specialized(hero,path,seed){
 const progression={...G.options(P.normalize(),hero,0),tier:1,path};
 const s=E.start(seed,"expedition",hero,0,0,{...opts,progression});
 s.wave=4;s.phase="draft";s.offers=["focus"];
 assert.ok(E.choose(s,"focus")&&E.prepareFight(s,"reserve"));
 return s;
}

test("precision paths use the aimed group even when a guardian absorbs one hit",()=>{
 for(const [hero,path,seed,angle,size] of [
  ["tansy",0,4,-68,3],["tansy",0,5,-38,4],["rook",1,4,-66,3],
  ["rook",1,4,-68,4],["pip",1,4,-68,3],["pip",1,5,-38,4]
 ]){
  const s=specialized(hero,path,seed);
  const paths=E.volleyPaths(s,E.OX+Math.tan(angle*Math.PI/180)*100,E.OY-100);
  assert.equal(E.inspectVolley(s,paths).match,size);
  const shot=fire(s,angle);
  assert.equal(shot.matchSize,size);
  assert.equal(shot.matched,size-1);
  assert.equal(shot.removed.length,shot.matched+shot.dropped+shot.extra);
  assert.equal(s.progression.mastery.hits,Number(size===3));
  if(hero==="tansy")assert.equal(s.ammo.rainbow||0,Number(size===3));
 }
});

test("Moss preserves a three-bubble drop instead of using Familiar on falling bubbles",()=>{
 const s=E.start(56442,"expedition","moss",0,1,{...opts,progression:G.options(P.normalize(),"moss",1)});
 fire(s,-64);assert.ok(E.swap(s));fire(s,-44);assert.ok(E.swap(s));
 const old=structuredClone(s);delete old.expeditionTactics;
 const a=fire(s,-60),b=fire(old,-60);
 assert.equal(a.dropped,3);assert.equal(b.dropped,1);
 assert.equal(a.extra,b.extra);assert.equal(a.heroFeat,"moss");
 assert.equal(s.ammo.homing,old.ammo.homing+1);
});

test("Lumi spends a clean third match on the next feed, or recovers a miss first",()=>{
 for(const misses of [0,1]){
  const s=E.start(8928,"expedition","lumi",0,0,opts);
  s.streak=2;s.shots=misses;
  const old=structuredClone(s);delete old.expeditionTactics;
  const p=Array.from({length:69},(_,i)=>i*2-68).find(a=>{
   const v=E.volleyPaths(s,E.OX+Math.tan(a*Math.PI/180)*100,E.OY-100);
   return E.inspectVolley(s,v).match>=3;
  });
  assert.ok(Number.isFinite(p));
  fire(s,p);fire(old,p);
  assert.equal(s.shots,0);
  assert.equal(s.feedAt-old.feedAt,misses?0:1);
 }
});

test("Lumi can delay the next guardian attack but preserves a live counter",()=>{
 for(const time of [4,1]){
  const s=specialized("lumi",1,4);s.streak=2;s.boss.countdown=time;
  const old=structuredClone(s);delete old.expeditionTactics;
  const a=fire(s,-68),b=fire(old,-68);
  assert.equal(s.boss.countdown-old.boss.countdown,time===4?1:0);
  if(time===1){assert.equal(a.attack,b.attack);assert.deepEqual(a.counter,b.counter);}
 }
});

test("Moss uses the same two Familiar hits to cut supports next to the third match",()=>{
 const s=E.start(64361,"expedition","moss",0,2,{...opts,progression:G.options(P.normalize(),"moss",2)});
 fire(s,48);fire(s,-68);
 const old=structuredClone(s);delete old.expeditionTactics;
 const shot=fire(s,-68),baseline=fire(old,-68);
 assert.equal(shot.extra,2);assert.equal(shot.extra,baseline.extra);
 assert.equal(shot.matched,baseline.matched);
 assert.equal(shot.dropped,3);assert.ok(shot.dropped>baseline.dropped);
 assert.equal(shot.heroFeat,"moss");
});
