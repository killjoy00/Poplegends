import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as P from "../public/profile.mjs";
import * as R from "../public/art/hero-rigs.mjs";
import * as C from "../public/art/catalog-icons.mjs";
import * as S from "../public/art/score.mjs";
import * as A from "../public/art/arena-studio.mjs";
const clone=s=>JSON.parse(JSON.stringify(s));
test("splitting shots preview and resolve multiple distinct real attachments in one turn",()=>{
 const s=E.start(12,"expedition","ember");s.armed="split";const before=clone(s),plans=E.volleyPaths(s,180,150);assert.equal(plans.length,3);assert.equal(new Set(plans.map(t=>E.key(...t.slot))).size,3);assert.ok(plans.every(t=>!s.board[E.key(...t.slot)]));const preview=E.inspectVolley(s,plans);assert.equal(preview.projectiles,3);assert.deepEqual(s,before);const r=E.shoot(s,180,150);assert.equal(s.totalShots,1);assert.equal(s.encounterShots,1);assert.deepEqual(r.projectiles.map(t=>t.slot),plans.map(t=>t.slot));for(const t of plans){const id=E.key(...t.slot);assert.ok(s.board[id]||r.removed.some(b=>E.key(b.r,b.c)===id));}
});
test("Tansy's catalyst and Rook's bank echo create real secondary trajectories",()=>{
 const s=E.start(12,"expedition","tansy");s.totalShots=2;const plans=E.volleyPaths(s,180,150);assert.ok(plans.length>1);assert.ok(plans[1].delay>0);
 const r=E.start(12,"expedition","rook");let found=false;for(let x=4;x<360&&!found;x+=12)for(const y of [330,450,498]){const v=E.volleyPaths(r,x,y);if(v[0].banks&&v.length>1){assert.equal(v[1].source,"ricochet");found=true;break;}}assert.ok(found);
});
test("six canonical families have distinct named mechanical triggers and rank from acquired powers",()=>{
 assert.equal(E.archetypes.length,6);assert.equal(new Set(E.archetypes.map(a=>a.id)).size,6);const s=E.start(12);s.build={};for(const a of E.archetypes){s.build={};assert.equal(E.archetypeRank(s,a.id),0);for(const id of a.powers.slice(0,3)){assert.ok(E.abilities.some(v=>v.id===id));s.build[id]=1;}assert.equal(E.archetypeRank(s,a.id),3);}
});
test("eight unique hero campaigns generate real boards, progress chapters, and award a costume only for completed stories",()=>{
 assert.equal(E.heroCampaigns.length,8);assert.equal(E.heroes.length,8);const chapters=E.heroCampaigns.flatMap(a=>a.chapters);assert.equal(chapters.length,24);assert.equal(new Set(chapters.map(c=>c.name)).size,24);for(const h of E.heroes){const story=E.heroCampaigns.find(c=>c.id===h.id),s=E.start(71,"expedition",h.id,0,story.world,{campaign:true});assert.equal(s.campaign,h.id);assert.equal(s.world,story.world);assert.equal(s.goal.kind,"clear");assert.equal(E.sectionCount(s),2);assert.equal(s.routes,false);s.phase="won";s.score=500;const p=P.normalize({unlockedHeroes:E.heroes.map(a=>a.id)});P.settle(p,s);assert.equal(p.campaigns[h.id].completed,true);assert.equal(p.campaigns[h.id].best,500);assert.ok(p.costumes[h.id].includes("verdant"));assert.equal(p.unlockedWorld,0);}
});
test("five guided lessons finish through actual match, fall, bank, prism and special shot events",()=>{
 const s=E.start(71,"intro");assert.equal(E.introLessons.length,5);let bank=false,drop=false,prism=false,special=false;for(let i=0;i<40&&s.phase!=="won";i++){if(s.phase==="intro-next"){assert.ok(E.continueIntro(s));continue;}if(s.phase==="draft"){assert.ok(E.choose(s,s.offers[0]));continue;}const point=E.guide(s);assert.ok(point);const r=E.shoot(s,point.x,point.y);bank||=s.wave===2&&r.banks>0;drop||=s.wave===3&&r.dropped>0;prism||=s.wave===4&&r.reactions.some(e=>e.kind==="prism");special||=s.wave===5&&r.special==="bomb";}assert.equal(s.phase,"won");assert.ok(bank&&drop&&prism&&special);
});
test("all eight original vector rigs and all named power and relic icons resolve offline",()=>{
 assert.deepEqual(R.rigIds,E.heroes.map(h=>h.id));for(const id of R.rigIds){assert.match(R.rigPortrait(id),/^data:image\/svg\+xml/);assert.match(R.rigFull(id),/^data:image\/svg\+xml/);}for(const name of Object.keys(R.clips))for(const t of [0,.25,.5,1])assert.ok(R.rigPose(name,t).every(Number.isFinite));for(const a of [...E.abilities,...E.relics])assert.match(C.catalogIcon(a.id),/^data:image\/svg\+xml/);assert.equal(new Set([...E.abilities,...E.relics].map(a=>C.catalogIcon(a.id))).size,E.abilities.length+E.relics.length);assert.equal(A.arenaIDs.length,5);
});
test("original score motifs and sample library are bounded and reproducible",()=>{
 assert.equal(Object.keys(S.soundtrack).length,18);assert.equal(Object.keys(S.soundtrack).filter(k=>k.startsWith('guardian-')).length,10);for(const scene of Object.keys(S.soundtrack)){for(let i=0;i<64;i++){const n=S.phrase(scene,i);assert.ok(n.seconds>0&&n.lead>0&&n.harmony.every(v=>v>0));}assert.deepEqual(S.phrase(scene,0),S.phrase(scene,64));}for(const id of S.effectNames){const data=S.synthSample(id,8000);assert.ok(data.length>0&&data.length<8000);assert.ok(data.every(v=>Number.isFinite(v)&&Math.abs(v)<=1));assert.deepEqual(data,S.synthSample(id,8000));}
});
test("touch offset and cancellation preserve taps, and render budgets reduce workload",()=>{
 const p={x:100,y:300};assert.deepEqual(A.aimPoint(p,{offset:true,drag:false}),p);assert.deepEqual(A.aimPoint(p,{offset:true,drag:true}),{x:100,y:268});assert.deepEqual(A.aimPoint(p,{offset:true,drag:true,tap:true}),p);assert.equal(A.cancelPoint({x:-1,y:100}),true);assert.equal(A.cancelPoint({x:100,y:560}),true);assert.equal(A.cancelPoint(p),false);const hi=A.renderBudget("high",true),low=A.renderBudget("battery",true);assert.ok(low.fps<hi.fps&&low.particles<hi.particles&&low.dpr<hi.dpr);
});
