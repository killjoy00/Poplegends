import test from "node:test";
import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import * as E from "../public/engine.mjs";
import * as P from "../public/profile.mjs";
import * as Art from "../public/art/adventure.mjs";
const copy=s=>JSON.parse(JSON.stringify(s));
function fixture(hero="ember",opts={}){const s=E.start(17,"expedition",hero,0,0,opts);s.build={};s.board={"0:3":{r:0,c:3,color:"gold",type:"normal"},"0:4":{r:0,c:4,color:"gold",type:"normal"},"0:8":{r:0,c:8,color:"mint",type:"normal"}};s.current=s.next="gold";return s;}
function gate(s,id){s.mechanisms=[{id,x:180,y:432,r:18,used:false,side:1}];}
test("all five world mechanisms have matching preview and actual effects, with no mutation during aiming",()=>{
 for(const id of ["lantern","thaw","forge","wind","mirror"]){const s=fixture();gate(s,id);if(id==="thaw")s.board["0:3"].type="ice";if(id==="forge"||id==="mirror")s.current=s.next="rose";const before=copy(s),t=E.trace(s,180,90),read=E.inspectShot(s,t);assert.ok(t.slot);assert.equal(t.mechanismHits[0].id,id);assert.deepEqual(s,before);
 if(id==="forge")assert.equal(read.kind,"special");if(id==="mirror")assert.equal(t.color,"gold");if(id==="thaw")assert.equal(read.protected,0);if(id==="wind"){const h=t.mechanismHits[0];assert.ok(t.points[h.index+4].x>h.x);}
 const r=E.shoot(s,180,90);assert.equal(r.mechanismHits[0].id,id);assert.equal(s.mechanisms[0].used,true);assert.equal(E.trace(s,180,90).mechanismHits.length,0);if(id==="lantern")assert.ok(r.reactions.some(e=>e.kind==="bomb"));if(id==="thaw"){assert.equal(r.cracked,0);assert.equal(r.matched,3);}if(id==="forge")assert.equal(r.special,"bomb");if(id==="mirror")assert.equal(r.matched,3);}
});
test("covered mechanisms cannot activate and daily modes never get companions or active spells",()=>{
 const s=fixture();gate(s,"lantern");s.offset=400;assert.equal(E.mechanismOpen(s,s.mechanisms[0]),false);
 for(const mode of ["daily","daily-modifier","intro"]){const a=E.start(1,mode,"ember",0,0,{companion:"moth",routes:true});a.build.fire=3;assert.equal(a.companion,null);assert.equal(E.availablePowers(a).length,0);assert.deepEqual(a.mechanisms,[]);assert.equal(E.castPower(a,"nova"),false);}
});
test("active spells unlock through archetype ranks, equip independently, charge and cast",()=>{
 const s=fixture();s.build={fire:3,frost:3,storm:3};assert.equal(E.availablePowers(s).length,3);assert.ok(E.equipPower(s,0,"nova"));assert.ok(E.equipPower(s,1,"arc"));assert.deepEqual(s.powerSlots,["nova","arc"]);assert.equal(E.castPower(s,"nova"),false);
 s.powerCharge.nova=3;s.powerCharge.arc=3;assert.ok(E.castPower(s,"nova"));assert.equal(s.armed,"bomb");assert.equal(s.powerCharge.nova,0);assert.equal(s.powerCharge.arc,3);assert.equal(E.castPower(s,"arc"),false);assert.equal(s.powerCasts,1);E.shoot(s,180,90);assert.equal(s.powerCharge.nova,1);
});
test("companions have real distinct board or projectile effects",()=>{
 const s=fixture("ember",{companion:"moth"});s.streak=2;const r=E.shoot(s,180,90);assert.equal(r.companionAction,"Wick lights a bubble");assert.equal(s.board["0:8"].type,"bomb");
 const c=E.start(12,"expedition","ember",0,0,{companion:"clockling"});c.totalShots=2;const volley=E.volleyPaths(c,180,150);assert.ok(volley.some(t=>t.source==="companion"&&t.delay>0));const result=E.shoot(c,180,150);assert.equal(result.companionAction,"Cog launches an echo");
});
test("companion unlocks use rescued sprites and story completion, run history is recorded once",()=>{
 const p=P.normalize();assert.equal(p.companion,"moth");assert.equal(P.equipCompanion(p,"wisp"),false);const s=fixture();s.phase="won";s.score=501;s.rescued=6;s.powerCasts=2;P.settle(p,s);assert.equal(p.rescued,6);assert.ok(P.equipCompanion(p,"wisp"));assert.equal(p.history.length,1);assert.equal(p.history[0].powerCasts,2);assert.equal(p.history[0].rescued,6);assert.equal(P.settle(p,s),null);assert.equal(p.history.length,1);p.campaigns.rook={completed:true};assert.ok(P.equipCompanion(p,"clockling"));assert.ok(P.equipCompanion(p,null));
});
test("mystery route records an actual choice and cannot be claimed twice",()=>{
 for(let world=0;world<5;world++){const s=E.start(123,"expedition","ember",0,world,{routes:true});s.phase="route";s.wave=2;s.routeOffers=["trail","mystery","shop"];assert.ok(E.chooseRoute(s,"mystery"));assert.equal(s.phase,"mystery");const m=E.currentMystery(s),gift=m.options[0],before=s.ammo[gift.ammo]||0;assert.ok(E.chooseMystery(s,"gift"));assert.equal(s.phase,"play");assert.equal(s.ammo[gift.ammo],before+gift.n);assert.equal(E.chooseMystery(s,"gift"),false);assert.equal(s.routeHistory.find(r=>r.wave===2).choice,gift.name);assert.ok(Art.journeyMap(s.routeHistory,2).some(n=>n.id==="mystery"&&n.state==="current"));s.phase="route";s.routeOffers=["mystery"];assert.ok(E.chooseRoute(s,"mystery"));assert.ok(E.chooseMystery(s,"trade"));assert.equal(s.phase,"relic");}
});
test("companion and merchant artwork and route map resolve offline",()=>{for(const c of E.companions)assert.match(Art.companionArt(c.id),/^data:image\/svg\+xml/);for(let i=0;i<5;i++)assert.ok(existsSync(new URL("../public/"+Art.merchantArt(i),import.meta.url)));assert.equal(new Set(E.companions.map(c=>Art.companionArt(c.id))).size,5);const map=Art.journeyMap([{wave:1,id:"trail"}],2);assert.equal(map.length,5);assert.equal(map[1].id,"crossroads");assert.equal(map[2].id,"crossroads");assert.equal(map[4].id,"guardian");});
