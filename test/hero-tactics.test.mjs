import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as P from "../public/profile.mjs";
import * as G from "../public/progression.mjs";

const opts={routes:true,flowRules:1,formationRules:2,duelRules:4,finaleRules:1,
 guardianPlanRules:1,
 heroDraftRules:1,companion:"moth"};
const fire=(s,angle)=>E.shoot(s,E.OX+Math.tan(angle*Math.PI/180)*100,E.OY-100);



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

test("precision paths count the aimed group even when armor absorbs one hit",()=>{
 for(const [hero,path] of [["tansy",0],["rook",1],["pip",1]])for(const size of [3,4]){
  const s=specialized(hero,path,4);
  s.build={};s.mechanisms=[];s.companion=null;s.board={};s.current=s.next="rose";s.ammo={};
  for(let c=3;c<2+size;c++)s.board["0:"+c]={r:0,c,color:"rose",type:c===3?"armor":"normal"};
  s.board["0:8"]={r:0,c:8,color:"gold",type:"normal"};
  const aim=Array.from({length:69},(_,i)=>i*2-68).find(a=>{
   const paths=E.volleyPaths(s,E.OX+Math.tan(a*Math.PI/180)*100,E.OY-100);
   return E.inspectVolley(s,paths).match===size&&(hero!=="pip"||paths[0].banks);
  });
  assert.ok(Number.isFinite(aim),hero+size);
  const shot=fire(s,aim);
  assert.equal(shot.matchSize,size);assert.equal(shot.matched,size-1);
  assert.equal(shot.removed.length,shot.matched+shot.dropped+shot.extra);
  assert.equal(s.progression.mastery.hits,Number(size===3));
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

test("Lumi's third match delays the next Guardian attack, but not one that is due",()=>{
 for(const [time,misses,gain] of [[4,0,1],[4,1,0],[1,0,0]]){
  const s=specialized("lumi",1,4);s.build={};s.mechanisms=[];s.shots=misses;s.boss.countdown=time;
  const aim=Array.from({length:69},(_,i)=>i*2-68).find(a=>{
   const x=E.OX+Math.tan(a*Math.PI/180)*100,p=E.trace(s,x,E.OY-100);
   return p.slot&&E.inspectShot(s,p).match>=3&&!E.guardianMoveAim(s,p);
  });
  assert.ok(Number.isFinite(aim));
  const second=structuredClone(s);second.streak=1;s.streak=2;
  const third=fire(s,aim),before=fire(second,aim);
  assert.equal(!!third.attack,!!before.attack);
  assert.equal(s.boss.countdown-second.boss.countdown,gain);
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
