import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/engine.mjs';
import * as P from '../public/profile.mjs';
import * as G from '../public/progression.mjs';
import * as M from '../public/mastery.mjs';
import {aimGesture,releaseAim,LAUNCHER} from '../public/launcher-input.mjs';
const rules={styleRules:1,openingRules:1,routes:true,flowRules:1,formationRules:2,
 duelRules:4,finaleRules:1,guardianPlanRules:1,guardianFormationRules:1,
 guardianAmmoRules:1,guardianPressureRules:1,heroDraftRules:1};
function start(hero,path,extra={}){
 const progression={...G.options(P.normalize(),hero,0),tier:1,path};
 return E.start(71,'expedition',hero,0,0,{...rules,progression,...extra});
}
test('straight and slightly off-center opening shots release both clusters and leave a playable next color',()=>{
 for(let angle=-6;angle<=6;angle++){
  const s=E.start(71,'intro','ember',0,0,{introRules:3,styleRules:1});
  const shot=E.shoot(s,180+Math.tan(angle*Math.PI/180)*100,468);
  assert.equal(shot.dropped,12);
  assert.equal(s.current,'rose');
  assert.equal(s.phase,'play');
  assert.ok(E.guide(s));
 }
});
test('the first win carries one chosen power into a normal expedition only',()=>{
 for(const id of ['bank','wild','fire']){
  const profile=P.normalize();
  const intro=E.start(71,'intro','ember',0,0,{introRules:3,styleRules:1});
  intro.phase='won';intro.introPower=id;
  assert.ok(P.settle(profile,intro));
  assert.equal(profile.bloomPower,id);
  const bonus=start('ember',0,{firstPower:profile.bloomPower});
  assert.equal(bonus.build[id],id==='fire'?2:1);
  assert.equal(E.migrate(structuredClone(bonus)).firstPower,id);
  assert.equal(start('ember',0,{styleRules:0,firstPower:id}).firstPower,undefined);
  assert.equal(start('ember',0,{progression:{rank:1},firstPower:id}).firstPower,undefined);
 }
});
test('precision steering keeps full banks and preserves a board drag on small release jitter',()=>{
 const aim=(dx,precision)=>aimGesture(LAUNCHER,LAUNCHER,{launcherCssDx:dx,precision});
 for(const x of [-80,-20,20,80])assert.deepEqual(aim(x,true),aim(x,false));
 assert.ok(aim(2,true).x<aim(2,false).x);
 const last={x:140,y:120},end={x:143,y:121};
 assert.equal(releaseAim(last,end,false,4),last);
 assert.equal(releaseAim(last,null,false,4),null);
 assert.equal(releaseAim(last,end,false,2),end);
});
test('all paired paths change different targets on a qualifying shot at tier one',()=>{
 for(const {id:hero} of E.heroes){
  const effects=[];
  for(const path of [0,1]){
   const s=start(hero,path),m=s.progression.mastery;
   assert.equal(s.styleRules,1);
   s.streak=3;
   const low=['3:1','3:6','2:4','2:8','1:3','1:0','0:1','0:2'];
   s.board=Object.fromEntries(low.map(k=>{
    const [r,c]=k.split(':').map(Number);
    return [k,{r,c,type:k==='2:4'?'ice':'normal',color:'rose'}];
   }));
   const pools={low,near:['3:6','2:4'],ring:['1:3','2:8'],echo:['3:6','2:8'],shell:['2:4'],sides:['2:8','1:0'],chain:['0:1','1:3'],thaw:['2:4']};
   const fired=[];
   if(hero==='nyx'&&!path||hero==='moss'&&path){
    M.resolve(s,{matched:3,dropped:4,removed:[],momentum:{}},()=>{});
   }
   const shot={matched:hero==='ember'||hero==='volt'||hero==='nyx'?6:3,banks:1,cracked:1,row:3};
   M.strike(s,shot,pools,keys=>fired.push(...keys),new Set(),1);
   assert.equal(m.counts[G.pathFor(s)[0]],1,hero+path);
   effects.push([fired,Object.values(s.board).map(b=>b.type)]);
  }
  assert.notDeepEqual(effects[0],effects[1],hero);
 }
});
test('a low-score victory unlocks specialization once and the first power never leaks into daily play',()=>{
 const p=P.normalize(),s=start('ember',null);
 s.phase='won';s.score=50;s.bossWins=1;s.last={bossDefeated:true};
 assert.ok(P.settle(p,s));assert.equal(P.heroLevel(p,'ember'),2);
 const saved=structuredClone(p);
 assert.ok(!P.settle(p,s));assert.deepEqual(p,saved);
 const daily=E.start(8,'daily','ember',0,0,{...rules,firstPower:'wild'});
 assert.equal(daily.styleRules,undefined);
 assert.equal(daily.firstPower,undefined);
});
test('the new opening logic preserves prior rules and the last two worlds keep ranked feed timing',()=>{
 for(const rank of [0,1,5,10]){
  const progression={...G.options(P.normalize(),'ember',4),rank};
  const run=styleRules=>E.start(71,'expedition','ember',0,4,{...rules,styleRules,progression});
  assert.equal(run(1).feedAt-run(0).feedAt,rank?0:1);
  assert.equal(E.limit(run(1))-E.limit(run(0)),rank?0:1);
  const legacy=run(0);assert.equal(E.migrate(structuredClone(legacy)).styleRules,undefined);
 }
});
test('fine steering reduces accidental changes in landing cell and wall bounces',()=>{
 const stats=[];
 for(const precision of [false,true]){
  let slots=0,banks=0;
  for(let i=0;i<100;i++){
   const s=E.start(i*7919+7,"expedition","ember",0,i%5,{flowRules:1,formationRules:2});
   for(let angle=-64;angle<=64;angle+=4){
    const aim=dx=>{
     const p=aimGesture(LAUNCHER,LAUNCHER,{baseAngle:angle*Math.PI/180,launcherCssDx:dx,precision});
     return E.trace(s,p.x,p.y);
    };
    const start=aim(0);
    for(const dx of [-2,-1,1,2]){
     const end=aim(dx);
     slots+=Number(start.slot?.join()!==end.slot?.join());
     banks+=Number(start.banks!==end.banks);
    }
   }
  }
  stats.push({slots,banks});
 }
 assert.ok(stats[1].slots<stats[0].slots&&stats[1].banks<stats[0].banks);
});
