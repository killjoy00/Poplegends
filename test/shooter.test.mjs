import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
const clone=s=>JSON.parse(JSON.stringify(s));
const anchored=s=>{const seen=new Set(),q=Object.values(s.board).filter(b=>b.r===0).map(b=>[b.r,b.c]);while(q.length){const [r,c]=q.pop(),k=E.key(r,c);if(seen.has(k)||!s.board[k])continue;seen.add(k);q.push(...E.neighbors(r,c));}return seen.size===Object.keys(s.board).length;};
test("new expeditions and endless runs use precise physics; daily and old saves remain legacy",()=>{
 for(const mode of ["expedition","popocalypse"])assert.equal(E.start(12,mode).shooterRules,2);
 for(const mode of ["intro","daily","daily-modifier"])assert.equal(E.start(12,mode).shooterRules,undefined);
 const legacy=E.start(12,"expedition","ember",0,0,{shooterRules:1});assert.equal(E.migrate(clone(legacy)).shooterRules,undefined);assert.deepEqual(E.migrate(clone(legacy)),legacy);
 const current=E.start(12);assert.deepEqual(E.migrate(clone(current)),current);
});
test("precise contacts obey wall and circle geometry and always land in valid empty neighbouring cells",()=>{
 for(let w=0;w<5;w++)for(let seed=1;seed<=4;seed++){const s=E.start(seed,"expedition","ember",0,w);for(let x=4;x<=356;x+=32)for(const y of [90,300,498]){const t=E.trace(s,x,y);assert.ok(t.slot);assert.equal(s.board[E.key(...t.slot)],undefined);assert.ok(t.points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=E.R-1e-6&&p.x<=E.W-E.R+1e-6));const end=t.points.at(-1),slot=E.center(...t.slot,s.offset);assert.ok(Math.hypot(end.x-slot.x,end.y-slot.y)<=44.0001);if(t.contact){const q=E.center(t.contact.r,t.contact.c,s.offset);assert.ok(Math.abs(Math.hypot(end.x-q.x,end.y-q.y)-2*E.R)<.0001);}assert.equal(t.banks,t.bankPoints.length);for(const p of t.bankPoints)assert.ok(Math.abs(p.x-E.R)<1e-6||Math.abs(p.x-(E.W-E.R))<1e-6);}}
});
test("shot read is nonmutating and agrees with an actual match and armor cracks",()=>{
 const s=E.start(123);s.board={"0:3":{r:0,c:3,color:"rose",type:"armor"},"0:4":{r:0,c:4,color:"rose",type:"normal"}};s.build={};s.current=s.next="rose";
 const before=clone(s),p=E.trace(s,180,40),read=E.inspectShot(s,p);assert.deepEqual(s,before);assert.equal(read.kind,"match");assert.equal(read.match,3);assert.equal(read.protected,1);assert.equal(read.cluster.length,2);const r=E.shoot(s,180,40);assert.equal(r.cracked,read.protected);assert.equal(r.matched+r.cracked,read.match);
});
test("reachable ammo excludes buried-only colors, and surface sampling does not mutate a run",()=>{
 const s=E.start(2);s.board={};for(let r=0;r<4;r++)for(let c=0;c<9-r%2;c++)s.board[E.key(r,c)]={r,c,color:r<2?"violet":"rose",type:"normal"};s.build={};s.current="gold";s.next="violet";s.dryShots=2;
 const before=clone(s),surface=E.shotSurface(s);assert.deepEqual(s,before);assert.ok(surface.counts.rose);assert.equal(surface.counts.violet,undefined);
 E.shoot(s,180,110);const after=E.shotSurface(s);assert.ok(after.counts[s.next]);assert.ok(!after.matches[s.current]?after.matches[s.next]||Object.keys(after.matches).length===0:true);
});
test("new layouts are anchored and introduce openings, not floating islands",()=>{
 let found=new Set();for(let world=0;world<5;world++){const s=E.start(19,"expedition","ember",0,world);for(let wave=2;wave<=5;wave++){s.wave=wave-1;s.phase="draft";s.offers=["focus"];s.build={};s.draftRemaining=0;assert.ok(E.choose(s,"focus"));assert.ok(anchored(s));assert.ok(Object.keys(s.board).length>0);found.add(s.layout);const surface=E.shotSurface(s);assert.ok(surface.counts[s.current]||surface.counts[s.next]);}}assert.ok(found.size>=4);
});
test("portal path teleports only once without crossing intervening bubbles",()=>{
 const s=E.start(9);s.board={"0:4":{r:0,c:4,color:"rose",type:"normal"}};s.portals=[{x:180,y:400,to:1},{x:280,y:270,to:0}];s.current="rose";const t=E.trace(s,180,100);assert.equal(t.warped,true);const jumps=t.points.slice(1).filter((v,i)=>Math.hypot(v.x-t.points[i].x,v.y-t.points[i].y)>10);assert.equal(jumps.length,1);assert.ok(t.slot);
});
