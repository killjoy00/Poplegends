import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as P from "../public/profile.mjs";
import * as G from "../public/progression.mjs";
import {prepareSave} from "../public/vault.mjs";
function start(hero,seed=8928,rank=0,openingRules=1){
 return E.start(seed,"expedition",hero,0,0,{flowRules:1,formationRules:2,duelRules:4,finaleRules:1,routes:true,
  guardianPlanRules:1,guardianFormationRules:1,guardianPressureRules:1,guardianAmmoRules:1,heroDraftRules:1,
  progression:{...G.options(P.normalize(),hero,0),rank},openingRules});
}
test("Moss and Nyx can use their own first bubble for a genuine specialty shot",()=>{
 for(const hero of ["moss","nyx"]){
  const s=start(hero),again=prepareSave({run:s,profile:P.normalize()}).run;
  assert.equal(again.openingRules,1);
  assert.deepEqual(again.board,s.board);
  assert.equal(s.totalShots,0);
  assert.ok(Object.keys(E.shotSurface(s).matches).length>=3);
  let found=false;
  for(let a=-68;a<=68;a+=4){
   const r=E.shoot(structuredClone(s),E.OX+Math.tan(a*Math.PI/180)*100,E.OY-100);
   if(r.heroFeat===hero){assert.ok(hero==="nyx"?r.matched>=5:r.dropped>=3);found=true;break;}
  }
  assert.ok(found,hero);
  const old=start(hero,8928,0,0);
  assert.equal(prepareSave({run:old,profile:P.normalize()}).run.openingRules,undefined);
  assert.deepEqual(start(hero,8928,2).board,start(hero,8928,2,0).board);
 }
});
test("Match Mastery rewards an exact triple and Jackpot leaves a collectible coin on a six",()=>{
 for(const n of [3,4,6]){
  const s=start("ember");s.build={focus:1,jackpot:1};s.board={};
  for(let c=0;c<9;c++)s.board[E.key(0,c)]={r:0,c,type:"normal",color:c>=2&&c<2+n-1?"rose":"mint"};
  s.current="rose";s.mechanisms=[];
  const old=structuredClone(s);delete old.openingRules;
  const shot=E.shoot(s,E.OX,90),prior=E.shoot(old,E.OX,90);
  assert.equal(shot.matched,n);
  assert.equal(shot.extra-prior.extra,Number(n===3));
  assert.equal(Object.values(s.board).filter(b=>b.type==="coin").length,Number(n===6));
 }
});
test("Golden Cascade pays only for actual groups dropped",()=>{
 const s=start("moss");s.build.treasure=2;
 for(let a=-68;a<=68;a+=4){
  const x=E.OX+Math.tan(a*Math.PI/180)*100;
  const older=structuredClone(s),updated=structuredClone(s);delete older.openingRules;
  const r=E.shoot(updated,x,E.OY-100);if(r.dropped<3)continue;
  const before=E.shoot(older,x,E.OY-100);
  assert.equal(before.dropped,r.dropped);
  assert.equal(updated.gold-older.gold,2*Math.floor(r.dropped/3));return;
 }
 assert.fail("Missing opening drop");
});
