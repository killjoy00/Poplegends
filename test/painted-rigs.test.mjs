import test from "node:test";
import assert from "node:assert/strict";
import {validateAtlas,atlasTransforms,paintAtlas,guardianAtlas,paintArticulatedGuardian} from "../public/art/painted-rigs.mjs";
import {guardianRigPose,guardianRigIds} from "../public/art/guardian-rigs.mjs";
import {articulatedPose} from "../public/art/painted-rigs.mjs";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
const part=(id,parent,x,y,z,motion)=>({id,parent,x,y,z,motion,rect:[0,0,32,32],px:16,py:16,scale:1});
const fixture=()=>({url:"./art/guardian-atlases/dragon.webp",width:128,height:128,parts:[
 part("tail","body",0,24,-1,[["tail",1]]),
 part("body",null,0,0,0,[]),
 part("wing","body",20,-10,1,[["wing",1]]),
 part("tip","wing",24,0,2,[["wing",.5]])
]});
test("requires a bounded atlas, a single rooted acyclic rig and at least two moving child joints",()=>{
 assert.ok(validateAtlas(fixture()));
 for(const mutate of [
  r=>{r.parts[0].parent="missing";},
  r=>{r.parts[2].parent="tip";},
  r=>{r.parts[2].parent=null;},
  r=>{r.parts[2].id="body";},
  r=>{r.parts[2].rect=[120,0,32,32];},
  r=>{r.parts[2].px=33;},
  r=>{r.parts[2].motion=[["unknown",1]];},
  r=>{r.parts[2].scale=0;},
  r=>{r.url="https://example.com/remote.png";},
  r=>{r.parts.forEach(p=>p.motion=[]);}
 ]){const r=fixture();mutate(r);assert.equal(validateAtlas(r),false);}
});
test("children inherit pivot rotation and draw order is independent of hierarchy order",()=>{
 const r=fixture(),j=atlasTransforms(r,{wing:Math.PI/2,tail:-.3});
 assert.deepEqual(j.map(v=>v.part.id),["tail","body","wing","tip"]);
 const tip=j.find(v=>v.part.id==="tip");
 assert.ok(Math.abs(tip.x-20)<1e-8);
 assert.ok(Math.abs(tip.y-14)<1e-8);
 assert.ok(Math.abs(tip.angle-3*Math.PI/4)<1e-8);
 const reduced=atlasTransforms(r,{wing:Math.PI/2,tail:-.3},true);
 assert.ok(reduced.every(p=>p.angle===0));
 assert.equal(reduced.find(p=>p.part.id==="tip").x,44);
});
test("live guardian attack drives independent painted-part transforms",()=>{
 const r=fixture(),idle=guardianRigPose("dragon",null,0),strike=guardianRigPose("dragon",{name:"guardianAttack",progress:.5},0);
 const a=atlasTransforms(r,idle),b=atlasTransforms(r,strike);
 assert.notEqual(a.find(p=>p.part.id==="wing").angle,b.find(p=>p.part.id==="wing").angle);
 assert.notEqual(a.find(p=>p.part.id==="tail").angle,b.find(p=>p.part.id==="tail").angle);
});
test("atlas draws every part, balances canvas state and rejects missing or wrong-sized assets",()=>{
 const calls=[],c={globalAlpha:1,save(){calls.push("save")},restore(){calls.push("restore")},translate(){},scale(){},rotate(){},drawImage(...args){calls.push(args)}};
 const r=fixture(),p=guardianRigPose("dragon",null,0);
 assert.equal(paintAtlas(c,r,{complete:false},p),false);
 assert.equal(paintAtlas(c,r,{complete:true,naturalWidth:64,naturalHeight:128},p),false);
 assert.equal(calls.length,0);
 const im={complete:true,naturalWidth:128,naturalHeight:128};
 assert.equal(paintAtlas(c,r,im,p),true);
 assert.equal(calls.filter(Array.isArray).length,4);
 assert.equal(calls.filter(x=>x==="save").length,calls.filter(x=>x==="restore").length);
});
test("missing atlas gracefully preserves current painted guardian rendering",()=>{
 assert.equal(paintArticulatedGuardian({},"unknown",null,0),false);
 for(const rig of Object.values(guardianAtlas))assert.ok(validateAtlas(rig));
});

test("all ten real atlases are offline, byte exact, nonoverlapping, and have moving joints",async()=>{
 assert.deepEqual(Object.keys(guardianAtlas).sort(),[...guardianRigIds].sort());
 for(const [id,rig] of Object.entries(guardianAtlas)){
  assert.ok(validateAtlas(rig),id);assert.ok(rig.parts.length>=8,id);
  const bytes=await readFile(new URL("../public/"+rig.url.slice(2),import.meta.url));
  assert.equal(bytes.toString("ascii",0,4),"RIFF");assert.equal(bytes.toString("ascii",8,12),"WEBP");assert.equal(createHash("sha256").update(bytes).digest("hex"),rig.sha256);
  for(const [i,a] of rig.parts.entries())for(const b of rig.parts.slice(i+1)){
   const [x,y,w,h]=a.rect,[X,Y,W,H]=b.rect;assert.ok(x+w<=X||X+W<=x||y+h<=Y||Y+H<=y,id+" overlapping source rects");
  }
  const idle=atlasTransforms(rig,articulatedPose(id,null,0)),attack=atlasTransforms(rig,articulatedPose(id,{name:"guardianAttack",progress:.5},0));
  assert.ok(attack.filter((j,i)=>Math.abs(j.angle-idle[i].angle)>.03).length>=2,id);
  for(const name of ["guardianEntry","guardianAttack","guardianHit","guardianStage","guardianDefeat"])for(const p of [0,.25,.5,.75,1]){
   const q=articulatedPose(id,{name,progress:p},600),joints=atlasTransforms(rig,q);
   assert.ok(joints.every(j=>[j.x,j.y,j.angle].every(Number.isFinite)),id+name);
   assert.ok(atlasTransforms(rig,q,true).every(j=>j.angle===0));
  }
 }
});
