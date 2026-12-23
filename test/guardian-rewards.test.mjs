import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as P from "../public/profile.mjs";
import {soundPlan} from "../public/art/score.mjs";

const ids=E.guardians.flat().map(g=>g.id),options={flowRules:1,formationRules:2,duelRules:4,guardianPlanRules:1};
function bossRun(id){
 const world=E.guardians.findIndex(a=>a.some(g=>g.id===id)),s=E.start(71,"expedition","ember",0,world,options);
 s.plannedGuardian=id;s.wave=4;s.phase="draft";s.offers=["focus"];assert.ok(E.choose(s,"focus"));
 assert.equal(s.boss.id,id);s.build={};s.mechanisms=[];return s;
}
// Leave one matching pair, so the next shot ends the last part of the fight.
function lastShot(s){
 s.boss.stage=s.boss.stages;s.mechanisms=[];s.build={};s.offset=0;
 s.board={"0:3":{r:0,c:3,color:"rose",type:"normal"},"0:4":{r:0,c:4,color:"rose",type:"normal"}};
 s.goal={kind:"guard",target:1,done:0};s.current=s.next="rose";
 // The Void Sorcerer only takes damage in its barrier color.
 if(s.boss.id==="sorcerer")s.boss.move.color="rose";
 return E.shoot(s,180,90);
}

test("each guardian has a distinct audible attack, interrupt, reveal, damage and defeat plan",()=>{for(const event of ["boss","counter","reveal","ward","win"]){const plans=ids.map(guardian=>JSON.stringify(soundPlan(event,1,{guardian,stage:2})));assert.equal(new Set(plans).size,ids.length,event);for(const guardian of ids)assert.ok(soundPlan(event,1,{guardian,stage:2}).every(v=>v.rate>0&&v.volume>0&&v.delay>=0));}});

test("defeating each guardian discovers its recipe once, crafting is permanent, and old or standardized runs do not discover recipes",()=>{
 const p=P.normalize({coins:1000});const recipes=E.relics.filter(a=>a.guardian);assert.equal(recipes.length,10);assert.equal(new Set(recipes.map(a=>a.guardian)).size,10);
 for(const a of recipes){assert.equal(P.craftGuardianRelic(p,a.id),false);const s=bossRun(a.guardian);P.recordDiscoveries(p,s);assert.ok(!p.discoveredGuardianBlueprints.includes(a.guardian));lastShot(s);assert.ok(P.settle(p,s));assert.equal(s.blueprintDiscovered,a.guardian);assert.equal(P.settle(p,s),null);assert.equal(p.discoveredGuardianBlueprints.filter(id=>id===a.guardian).length,1);const coins=p.coins;assert.ok(P.craftGuardianRelic(p,a.id));assert.equal(p.coins,coins-a.recipeCost);assert.equal(P.craftGuardianRelic(p,a.id),false);assert.equal(p.coins,coins-a.recipeCost);}
 assert.deepEqual(P.normalize(JSON.parse(JSON.stringify(p))).craftedGuardianRelics,p.craftedGuardianRelics);assert.equal(p.craftedGuardianRelics.length,10);
 for(const mode of ["daily","daily-modifier","intro","popocalypse"]){assert.deepEqual(E.start(71,mode,"ember",0,0,{blueprintRelics:p.craftedGuardianRelics}),E.start(71,mode));}
 assert.deepEqual(E.start(71,"expedition","ember",0,0,{campaign:true,blueprintRelics:p.craftedGuardianRelics}),E.start(71,"expedition","ember",0,0,{campaign:true}));
 const lost=bossRun("toad");lost.phase="lost";const empty=P.normalize();P.settle(empty,lost);assert.equal(empty.discoveredGuardianBlueprints.length,0);
});

test("crafted guardian relics are snapshotted at launch and persist as a single alternative checkpoint choice",()=>{
 const id="guardian_rootheart",owned=[id],s=E.start(81,"expedition","ember",0,0,{blueprintRelics:owned,duelRules:4,feedRules:0});owned.push("guardian_frostwing");assert.deepEqual(s.blueprintRelics,[id]);s.wave=1;s.phase="draft";s.offers=["focus"];assert.ok(E.choose(s,"focus"));assert.equal(s.wave,2);s.board={"0:3":{r:0,c:3,color:"rose",type:"normal"},"0:4":{r:0,c:4,color:"rose",type:"normal"}};s.goal={kind:"clear",target:0,done:0};s.feedRemaining=0;s.current=s.next="rose";s.build={};s.mechanisms=[];s.offset=0;s.shots=0;E.shoot(s,180,90);assert.equal(s.phase,"draft");assert.deepEqual(s.checkpointRelics,[id]);s.rerolls=1;assert.ok(E.reroll(s));assert.deepEqual(s.checkpointRelics,[id]);const resumed=E.migrate(JSON.parse(JSON.stringify(s)));assert.ok(E.chooseCheckpointRelic(resumed,id));assert.equal(resumed.wave,3);assert.deepEqual(resumed.relics,[id]);assert.equal(E.chooseCheckpointRelic(resumed,id),false);const blocked=structuredClone(s);delete blocked.blueprintRelics;assert.equal(E.chooseCheckpointRelic(blocked,id),false);
});

test("every guardian recipe changes an actual shot, rather than only adding a description",()=>{
 function board(s,entries){s.board={};for(const [r,c,color,type="normal",goal] of entries)s.board[E.key(r,c)]={r,c,color,type,...(goal?{goal}:{})};s.current=s.next="rose";s.build={};s.mechanisms=[];s.ammo={};s.companion=null;s.offset=0;s.shots=0;s.streak=0;s.armed=null;s.relics=[];if(s.boss){s.boss.countdown=4;}else{s.feedRemaining=0;s.goal={kind:"clear",target:0,done:0};}return s;}
 const basic=()=>board(E.start(81,"expedition","ember",0,0,{feedRules:0}),[[0,3,"rose"],[0,4,"rose"],[0,8,"gold"]]);
 function paired(s,id,verify,qualify=()=>true){for(let i=0;i<=96;i++){const angle=-1.19+2.38*i/96,x=E.OX+Math.tan(angle)*100,y=E.OY-100,path=E.trace(s,x,y);if(!path.slot||!qualify(path,E.inspectShot(s,path)))continue;const original=structuredClone(s),crafted=structuredClone(s);crafted.relics=[id];const a=E.shoot(original,x,y),b=E.shoot(crafted,x,y);if(a&&b&&verify(original,crafted,a,b))return;}assert.fail("no real qualifying effect for "+id);}
 const ammo=(s,k)=>s.ammo[k]||0;
 const drop=board(E.start(81,"expedition","ember",0,0,{feedRules:0}),[[0,2,"rose"],[0,3,"rose"],[1,3,"gold"],[2,3,"mint"],[2,4,"blue"],[3,3,"gold"],[0,8,"gold"]]);
 paired(drop,"guardian_rootheart",(a,b,r,q)=>q.dropped>=4&&ammo(b,"homing")===ammo(a,"homing")+1);
 paired(drop,"guardian_voidprism",(a,b,r,q)=>new Set(q.removed.map(v=>v.color)).size>=3&&ammo(b,"bomb")===ammo(a,"bomb")+1);
 const low=board(bossRun("kraken"),[[0,3,"rose"],[0,4,"rose"],[0,6,"gold"],[0,8,"gold"]]);paired(low,"guardian_royalshell",(a,b,r,q)=>q.cracked>r.cracked||q.extra>r.extra);
 const ice=basic();ice.board["0:8"].type="ice";ice.streak=2;paired(ice,"guardian_thawstone",(a,b,r,q)=>q.cracked>r.cracked||q.extra>r.extra);
 const frost=board(bossRun("dragon"),[[0,2,"rose"],[0,3,"rose"],[0,4,"rose"],[0,5,"rose"],[0,8,"gold"]]);paired(frost,"guardian_frostwing",(a,b,r,q)=>a.boss.countdown+1===b.boss.countdown&&q.matched>=5);
 const cool=board(bossRun("manta"),[[0,3,"rose"],[0,4,"rose"],[0,8,"gold"]]);cool.offset=90;paired(cool,"guardian_coolingcore",(a,b,r,q)=>r.counter&&q.counter&&a.offset-b.offset===8&&!r.stageCleared);
 const gears=basic();gears.build={fire:3};gears.streak=2;gears.powerCharge={};paired(gears,"guardian_gearrelay",(a,b,r,q)=>a.powerCharge.nova===1&&b.powerCharge.nova===2);
 paired(basic(),"guardian_galefin",(a,b,r,q)=>q.banks>0&&q.matched>=3&&ammo(b,"split")===ammo(a,"split")+1,p=>p.banks>0);
 const charge=basic();charge.board["0:3"].type="charge";paired(charge,"guardian_stormpylon",(a,b,r,q)=>q.reactions.some(v=>v.kind==="charge")&&ammo(b,"pierce")===ammo(a,"pierce")+1);
 paired(basic(),"guardian_mirrorshard",(a,b,r,q)=>q.matched===3&&ammo(b,"rainbow")===ammo(a,"rainbow")+1);
});

test("the planned guardian is world-correct, deterministic, and survives save and draft history",()=>{
 for(let w=0;w<5;w++)for(let seed=1;seed<=12;seed++){
  const s=E.start(seed,"expedition","ember",0,w,options);
  assert.ok(E.guardians[w].some(g=>g.id===s.plannedGuardian));
  assert.equal(E.start(seed,"expedition","ember",0,w,options).plannedGuardian,s.plannedGuardian);
  const saved=E.migrate(JSON.parse(JSON.stringify(s)));
  saved.wave=4;saved.phase="draft";saved.offers=["focus"];assert.ok(E.choose(saved,"focus"));
  assert.equal(saved.boss.id,s.plannedGuardian);
 }
 for(const mode of ["daily","daily-modifier","intro","popocalypse"])assert.equal(E.start(17,mode,"ember",0,2,options).plannedGuardian,undefined);
 assert.equal(E.start(17,"expedition","ember",0,2,{...options,campaign:true}).plannedGuardian,undefined);
});

test("a save from the removed Guardian fights is turned away instead of crashing",()=>{
 const s=bossRun("thorn");assert.ok(E.migrate(JSON.parse(JSON.stringify(s))));
 delete s.boss.move;assert.equal(E.migrate(JSON.parse(JSON.stringify(s))),null);
 const keeper=bossRun("toad");keeper.boss.id="forge";assert.equal(E.migrate(JSON.parse(JSON.stringify(keeper))),null);
 const early=E.start(71,"expedition","ember",0,0,options);early.plannedGuardian="slime";
 assert.equal(E.migrate(JSON.parse(JSON.stringify(early))).plannedGuardian,undefined);
});

test("a large clear earns ammo during a Guardian fight",()=>{
 const s=bossRun("thorn");s.board={};
 for(let r=0;r<3;r++)for(let c=0;c<3;c++)s.board[r+":"+c]={r,c,color:"rose",type:"normal"};
 s.current=s.next="rose";s.ammo={};s.relics=[];s.goal={kind:"guard",target:40,done:0};
 const r=E.shoot(s,E.OX+Math.tan(-1.19)*100,E.OY-100);
 assert.ok(r.matched+r.extra+r.dropped>=7);assert.equal(s.ammo.pierce,1);
});
