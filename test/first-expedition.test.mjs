import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as P from "../public/profile.mjs";
import {equipment} from "../public/records.mjs";
import {firstOptions,heroAt,pickingHero,openings} from "../public/first-expedition.mjs";
import {prepareSave} from "../public/vault.mjs";
import {chooseShot} from "../scripts/balance-expedition.mjs";

function start(opening="grove",seed=71){
 const s=E.start(seed,"expedition","ember",0,0,firstOptions(opening));
 s.startingSetup=equipment(s);
 return s;
}
function resume(s,profile=P.normalize()){
 const copy=prepareSave(JSON.parse(JSON.stringify({profile,run:s}))).run;
 assert.deepEqual(copy,JSON.parse(JSON.stringify(s)));
 return copy;
}
function lanes(s){
 const slots=new Map();
 for(let d=-68;d<=68;d+=.5){
  const x=180+Math.tan(d*Math.PI/180)*70,y=498,t=E.trace(s,x,y);
  if(t.slot)slots.set(t.slot.join(":"),{x,y,match:E.inspectShot(s,t).match,hero:heroAt(t.slot)});
 }
 return [...slots.values()];
}
test("a real match chooses a starter on impact, even after a miss and reload",()=>{
 const s=start();
 assert.ok(pickingHero(s));
 assert.deepEqual(s.build,{});
 const misses=lanes(s).filter(a=>!a.match);
 assert.ok(misses.length>=15);
 for(const miss of misses){
  const copy=structuredClone(s);
  assert.equal(E.shoot(copy,miss.x,miss.y).matched,0);
  const after=resume(copy);
  assert.ok(pickingHero(after));
  assert.equal(after.current,s.next);
  const options=lanes(after).filter(a=>a.match);
  for(const hero of ["ember","volt"]){
   const a=options.find(o=>o.hero===hero);
   assert.ok(a,"both choices still reachable with the loaded color");
   const run=structuredClone(after);
   assert.ok(E.shoot(run,a.x,a.y).matched);
   assert.equal(run.hero,hero);
   assert.equal(run.heroShot,2);
   assert.equal(run.startingSetup.hero,hero);
  }
 }
});

for(const opening of Object.keys(openings))for(const hero of openings[opening].heroShot?["ember","volt"]:["ember"]){
 test(opening+" · "+hero+" · all powers, save continuity, guardian and real progress",()=>{
  for(const power of ["fire","bank","wild"]){
   const profile=P.normalize({introDone:true,welcomeSeen:true});
   let s=start(opening),menus=[],boss=false;
   if(pickingHero(s)){
    const result=E.shoot(s,hero==="ember"?140:220,168);
    assert.ok(result.dropped>=10);
    assert.equal(s.heroShot,1);
    assert.equal(s.hero,hero);
    assert.deepEqual(s.build,hero==="ember"?{fire:1}:{storm:1});
    assert.ok(s.introRestored>=10);
   }
   while(!["won","lost"].includes(s.phase)){
    assert.ok(s.totalShots<150&&menus.length<10);
    assert.equal(s.hero,hero);
    if(s.phase==="play"){
     if(!s.encounterShots){
      s=resume(s,profile);
      if(s.boss){boss=true;assert.equal(s.boss.id,"thorn");}
      else assert.equal(s.feedRemaining,openings[opening].pairs[s.wave-1]);
     }
     const a=chooseShot(E,s,"greedy",Math.random);
     assert.ok(a);
     if(a.swap)assert.ok(E.swap(s));
     assert.ok(E.shoot(s,a.x,a.y));
    }else{
     menus.push(s.phase);s=resume(s,profile);
     if(s.phase==="draft"){
      if(s.wave===1)assert.deepEqual(s.offers,["fire","bank","wild"]);
      else assert.equal(s.offers.length,2);
      assert.ok(E.choose(s,s.wave===1?power:s.offers[0]));
      assert.equal(s.firstPower,power);
     }else if(s.phase==="route")assert.ok(E.chooseRoute(s,"trail"));
     else if(s.phase==="prepare")assert.ok(E.prepareFight(s,"reserve"));
     else assert.fail(s.phase);
    }
   }
   assert.ok(boss&&s.last.bossDefeated);
   assert.equal(s.phase,"won");
   assert.equal(menus.length,opening==="trail"?6:opening==="grove"?4:2);
   const summary=E.expeditionSummary(s);
   assert.deepEqual(summary.completed.map(x=>x.stage),Array.from({length:summary.stages},(_,i)=>i+1));
   assert.equal(summary.stages,opening==="rush"?3:5);
   assert.ok(P.settle(profile,s));
   assert.equal(profile.unlockedWorld,1);
   assert.equal(P.nextExpedition(profile),2);
   assert.equal(profile.heroStats[hero].wins,1);
   assert.equal(profile.history[0].setup.hero,hero);
   assert.equal(profile.bloomPower,undefined);
   assert.equal(P.settle(profile,resume(s,profile)),null);
   assert.ok(P.buyPerk(profile,"fieldkit"));
  }
 });
}
test("lost runs do not unlock a world, normal and old saves keep their rules",()=>{
 const p=P.normalize(),s=start();
 for(let i=0;i<60&&s.phase==="play";i++){
  const a=chooseShot(E,s,"reckless",Math.random);
  E.shoot(s,a.x,a.y);
 }
 assert.equal(s.phase,"lost");
 P.settle(p,s);
 assert.equal(p.unlockedWorld,0);
 assert.equal(P.nextExpedition(p),1);
 assert.equal(P.settle(p,resume(s,p)),null);
 for(const introRules of [1,2,3]){
  const intro=E.start(71,"intro","ember",0,0,{introRules,styleRules:1});
  assert.equal(resume(intro).opening,undefined);
 }
 const opts=firstOptions("grove");delete opts.opening;
 const normal=E.start(71,"expedition","ember",0,0,opts);
 assert.equal(normal.feedRemaining,4);
 assert.equal(resume(normal).opening,undefined);
 assert.equal(E.migrate({...normal,opening:"unknown"}),null);
});

test("a shown Ricochet mark corresponds to a reachable match and expires on use",async()=>{
 const {bankCue}=await import("../public/first-expedition.mjs");
 let found=0;
 for(let seed=1;seed<=16;seed++){
  const s=start("grove",seed);
  E.shoot(s,140,168);E.swap(s);E.shoot(s,220,168);
  assert.ok(E.choose(s,"bank"));
  const point=bankCue(s,E);
  if(!point)continue;
  const r=E.shoot(s,point.x,point.y);
  assert.ok(r.matched&&r.banks);
  assert.equal(bankCue(s,E),null);
  found++;
 }
 assert.ok(found>=14);
});
