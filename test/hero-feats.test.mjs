import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as P from "../public/profile.mjs";
import {heroFeats,earnedFeat} from "../public/duels.mjs";
import {heroPose,heroMotion,heroChoreography,createDirector} from "../public/actors.mjs";
import {articulatedPose,guardianChoreography,guardianAtlas,atlasTransforms} from "../public/art/painted-rigs.mjs";

function forgeFixture(){
 const s=E.start(71,"expedition","ember",0,2,{duelRules:4,guardianPlanRules:1});
 s.plannedGuardian="forge";s.wave=4;s.phase="draft";s.offers=["focus"];assert.ok(E.choose(s,"focus"));
 s.build={};s.mechanisms=[];s.offset=0;s.shots=0;s.streak=0;
 s.board={"0:3":{r:0,c:3,color:"rose",type:"normal"},"0:4":{r:0,c:4,color:"rose",type:"normal"},"0:8":{r:0,c:8,color:"gold",type:"normal"}};
 s.goal={kind:"guard",target:40,done:0};s.current=s.next="rose";return s;
}

test("eight hero feats recognize real result evidence, not empty shots",()=>{
 const samples={ember:[{matched:3},{streak:3}],lumi:[{matched:3},{misses:1}],volt:[{matched:3,banks:1},{}],pip:[{matched:2,banks:1},{}],moss:[{dropped:3},{}],nyx:[{matched:5},{}],tansy:[{matched:3,projectiles:[{}, {source:"turret"}]},{}],rook:[{matched:3,banks:1,projectiles:[{}, {source:"ricochet"}]},{}]};
 assert.deepEqual(Object.keys(heroFeats).sort(),E.heroes.map(h=>h.id).sort());
 for(const [id,args] of Object.entries(samples)){assert.ok(earnedFeat(id,...args),id);assert.equal(earnedFeat(id,{matched:0,dropped:0},args[1]),false);}
 const s=forgeFixture();s.hero="lumi";s.shots=2;s.signatureUnlocked=true;s.energy=0;const r=E.shoot(s,180,90);assert.equal(r.heroFeat,"lumi");assert.equal(s.heroFeats,1);assert.equal(s.energy,2);
});

test("mastery feats settle once, retain old profile data and unlock distinct claims",()=>{
 const p=P.normalize({heroStats:{ember:{runs:8,clears:25}},heroXP:{ember:200}});
 assert.equal(p.heroStats.ember.runs,8);assert.equal(p.heroStats.ember.feats,0);
 const s=E.start(1,"expedition","ember",0,0,{duelRules:true});s.phase="lost";s.heroFeats=50;s.duelCounters=3;
 assert.ok(P.settle(p,s));assert.equal(P.settle(p,s),null);assert.equal(p.heroStats.ember.feats,50);assert.equal(p.heroStats.ember.counters,3);
 assert.ok(P.claimQuest(p,"ember","ember:specialist"));assert.equal(P.claimQuest(p,"ember","ember:specialist"),false);assert.ok(P.claimQuest(p,"ember","ember:virtuoso"));assert.equal(P.heroTitle(p,"ember"),heroFeats.ember.title);
 assert.equal(P.heroTitle(p,"lumi"),"");assert.equal(P.normalize(JSON.parse(JSON.stringify(p))).heroStats.ember.feats,50);
});

test("all characters have explicit action profiles; counter poses are separate and reduced motion stays static",()=>{
 assert.equal(Object.keys(heroMotion).length,8);assert.equal(Object.keys(heroChoreography).length,8);assert.equal(Object.keys(guardianChoreography).length,10);
 const poses=new Set();for(const h of E.heroes){const p=heroPose(h.id,{name:"shoot",progress:.4},900);poses.add(JSON.stringify(p));assert.ok(Object.values(p).filter(v=>typeof v==="number").every(Number.isFinite));assert.deepEqual(heroPose(h.id,{name:"cast",progress:.5},900,true),heroPose(h.id,null,0,true));}
 assert.equal(poses.size,8);
 for(const [id,rig] of Object.entries(guardianAtlas)){const q=articulatedPose(id,{name:"guardianCounter",progress:.5},600),attack=articulatedPose(id,{name:"guardianAttack",progress:.5},600);assert.notDeepEqual(q,attack);assert.ok(atlasTransforms(rig,q).every(j=>[j.angle,j.x,j.y].every(Number.isFinite)));assert.deepEqual(articulatedPose(id,{name:"guardianCounter",progress:.5},600,{reduced:true}),articulatedPose(id,null,0,{reduced:true}));}
 const d=createDirector();d.result(100,{matched:3,counter:{id:"forge"},heroFeat:"ember"},{hero:"ember",bossId:"forge"});assert.equal(d.frame(200).guardian.name,"guardianCounter");assert.equal(d.frame(200).hero.feat,"ember");assert.equal(d.frame(200,{reduced:true}).guardian,null);
});

test("three forge additions have real effects, never change standard modes or previously saved runs",()=>{const p=P.normalize({coins:500});for(const id of ["fieldkit","spark","countercraft"])assert.ok(P.buyPerk(p,id));const s=E.start(71,"expedition","ember",0,0,{perks:p.upgrades,signatureUnlocked:true,duelRules:2});assert.equal(s.ammo.bomb,1);assert.equal(s.energy,1);assert.equal(s.perks.countercraft,1);assert.equal(s.duelRules,2);assert.deepEqual(E.migrate(JSON.parse(JSON.stringify(s))),s);for(const mode of ["daily","intro","daily-modifier"]){const a=E.start(71,mode,"ember",0,0,{perks:p.upgrades,signatureUnlocked:true,duelRules:2});assert.deepEqual(a,E.start(71,mode,"ember",0,0,{}));}});

test("Second Wind prevents a fatal descent exactly once, including save and resume",()=>{
 const fixture=()=>{const s=forgeFixture();for(let r=0;r<2;r++)for(let c=0;c<8;c++)if(c!==4||!r)s.board[r+":"+c]={r,c,color:c%2?"rose":"gold",type:"normal"};for(let c=0;c<8;c++)if(c!==4)s.board["2:"+c]={r:2,c,color:c%2?"gold":"rose",type:"normal"};s.current=s.next="mint";s.boss.countdown=1;s.offset=E.DANGER-E.R-E.center(2,0,0).y-8;return s;};
 const old=fixture(),loss=E.shoot(old,180,90);assert.equal(loss.matched,0);assert.equal(old.phase,"lost");
 const s=fixture();s.secondWind="ready";const rescued=E.shoot(s,180,90);assert.ok(rescued.secondWind?.lift>0);assert.equal(s.phase,"play");assert.equal(s.secondWind,"spent");assert.ok(Object.values(s.board).every(b=>E.center(b.r,b.c,s.offset).y+E.R<E.DANGER));
 const resumed=E.migrate(JSON.parse(JSON.stringify(s)));assert.equal(resumed.secondWind,"spent");const repeat=fixture();repeat.secondWind=resumed.secondWind;assert.equal(E.shoot(repeat,180,90).secondWind,undefined);assert.equal(repeat.phase,"lost");
});
