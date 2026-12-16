import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import {entry,profiles} from "../scripts/guardian-strategy.mjs";
import {openingTactic,aimTactic} from "../public/shot-tactics.mjs";

const start=id=>E.start(8,"expedition",id,0,0,{flowRules:1,formationRules:2,duelRules:4});
const path={slot:[6,1],banks:0};
const match={cluster:[],match:3,drop:0};
test("each hero has a first-shot cue and a conditional aim cue",()=>{
 const tips=new Set();
 for(const [id,props,route,read,echo,expected] of [
  ["ember",{streak:2},{},{},"","Ignite ring"],
  ["lumi",{streak:2,shots:1},{},{},"","Ease pressure"],
  ["volt",{},{banks:1},{},"","Arc chain"],
  ["pip",{},{banks:1},{match:2},"","Trickshot"],
  ["moss",{},{},{drop:3},"","Homing ammo"],
  ["nyx",{},{},{match:5},"","Gravity well"],
  ["tansy",{},{},{},"turret","Catalyst"],
  ["rook",{},{banks:1},{},"ricochet","Echo"]
 ]){
  const s=start(id);tips.add(openingTactic(s));
  assert.equal(aimTactic(s,[path],match),"");
  Object.assign(s,props);
  const volley=[{...path,...route}];if(echo)volley.push({source:echo});
  assert.equal(aimTactic(s,volley,{...match,...read}),expected);
  assert.equal(aimTactic(s,[{slot:null}],match),"");
  s.encounterShots=1;assert.equal(openingTactic(s),"");
 }
 assert.equal(tips.size,8);assert.ok(!tips.has(""));
});
test("Pip's preview corresponds to a real two-bubble bank match",()=>{
 const s=start("pip");
 for(let i=-70;i<=70;i++){
  const x=E.OX+Math.tan(i*Math.PI/180)*100,y=E.OY-100;
  const v=E.volleyPaths(s,x,y),r=E.inspectVolley(s,v);
  if(r.match!==2||!v[0].banks)continue;
  assert.equal(aimTactic(s,v,r),"Trickshot");
  assert.equal(E.shoot(s,x,y).matched,2);return;
 }
 assert.fail("No pair on seeded board");
});
test("all ten guardian entries explain their own objective without changing the run",()=>{
 const tips=new Set();
 for(const {id} of E.guardians.flat()){
  const {s}=entry(id,profiles[0],0,true),before=structuredClone(s);
  tips.add(openingTactic(s));
  const target=Object.values(s.board).find(b=>b.guardRole&&b.guardRole!=="ward");
  assert.ok(target,id);
  const r={...match,protected:1,cluster:[target]};
  assert.ok(aimTactic(s,[{...path,color:target.color}],r),id);
  assert.deepEqual(s,before);
  s.boss.countdown=1;assert.equal(aimTactic(s,[path],r),"");
 }
 assert.equal(tips.size,10);assert.ok(!tips.has(""));
});
test("Manta distinguishes a bank, direct hit, and bypassed armor",()=>{
 const {s}=entry("manta",profiles[0],0,true);
 const shield=Object.values(s.board).find(b=>b.guardRole==="wind"&&b.type!=="normal");
 const r={...match,cluster:[shield],protected:1};
 assert.equal(aimTactic(s,[path],r),"Crack shield");
 assert.equal(aimTactic(s,[{...path,banks:1}],{...r,protected:0}),"Pierce shield");
 assert.equal(aimTactic(s,[path],{...r,protected:0}),"Open shield");
});
test("legacy, campaign, tutorial and standardized modes retain their cues",()=>{
 for(const options of [{duelRules:3},{campaign:true},{mode:"intro"},{mode:"daily"},{mode:"popocalypse"}]){
  const s=Object.assign(start("volt"),options);
  assert.equal(openingTactic(s),"");
  assert.equal(aimTactic(s,[{...path,banks:1}],match),"");
 }
});
