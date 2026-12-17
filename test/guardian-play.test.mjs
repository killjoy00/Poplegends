import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/engine.mjs';
import * as G from '../public/progression.mjs';
import * as P from '../public/profile.mjs';
import {playGuardian} from '../public/guardian-objectives.mjs';

function arena(id){
 const board={},objective={phase:1,dynamic:true,active:0,palette:['mint','rose']};
 const s={board,expeditionTactics:1,duelRules:4,mode:'expedition',boss:{id,stage:1,chunked:true,objective,countdown:3}};
 const put=(r,c,role,type='normal',color='rose')=>{
  const b={r,c,type,color};
  if(role)Object.assign(b,{goal:'seals',guardRole:role,guardBand:Math.floor(c/3)});
  return board[E.key(r,c)]=b;
 };
 const hit=(b,banks=0,crack=false)=>{
  const k=E.key(b.r,b.c),sources=new Map([[k,[{banks,bankPoints:banks?[{x:0}]:[]}]]]);
  return playGuardian(s,sources,new Set([k]),new Set(crack?[]:[k]),E.neighbors,crack?[b]:[]);
 };
 return {put,hit,objective,s};
}

test('Thorn severs only the hanging stem over the root',()=>{
 const {put,hit}=arena('thorn');
 for(const c of [0,3])for(const r of [0,1,2])put(r,c).tether=true;
 assert.deepEqual(hit(put(6,0,'root')),['1:0']);
});
test('Slime cracks pool around the weak center and leave the other shells alone',()=>{
 const {put,hit}=arena('slime');
 const weak=put(4,1,'weak','armor','mint'),a=put(4,0),b=put(4,2),other=put(4,4,'shell','armor');
 hit(put(5,1,'shell'),0,true);
 assert.equal(weak.type,'normal');assert.equal(other.type,'armor');
 assert.equal(a.color,'mint');assert.equal(b.color,'mint');
});
test('Snow spreads the first crack by color and a finishing hit by proximity',()=>{
 const {put,hit}=arena('snow');
 const source=put(4,0,'ice');
 put(4,1,'ice','ice','mint');put(2,7,'ice','ice');
 assert.deepEqual(hit(source,0,true),['2:7']);
 assert.deepEqual(hit(source),['4:1']);
});
test('Dragon follows a flank without redirecting an imminent warning',()=>{
 const {put,hit,objective,s}=arena('dragon');
 const frozen=put(4,0,'frost','ice');
 hit(put(4,7,'frost'));assert.equal(objective.active,2);assert.equal(frozen.type,'normal');
 s.boss.countdown=1;hit(put(4,3,'frost'));assert.equal(objective.active,2);
});
test('Forge vents clear up or across depending on the incoming bank',()=>{
 const {put,hit}=arena('forge');
 const vent=put(5,3,'vent');put(4,3);put(5,0);
 assert.deepEqual(hit(vent),['4:3']);assert.deepEqual(hit(vent,1),['5:0']);
});
test('Golem turns the next set of teeth into a playable pair',()=>{
 const {put,hit}=arena('golem');
 const gear=put(4,3,'gear','seal','mint'),mate=put(4,4),last=put(4,6,'gear','seal');
 hit(put(4,0,'gear'));assert.equal(gear.type,'normal');assert.equal(mate.color,gear.color);assert.equal(last.type,'seal');
});
test('Manta returns a bank along the row from the entry wall',()=>{
 const {put,hit}=arena('manta');
 const node=put(4,3,'wind');for(const c of [0,1,6,7])put(4,c);
 assert.deepEqual(hit(node,0),[]);assert.deepEqual(hit(node,1),['4:0','4:1']);
});
test('Roc discharges a conductor and leaves another charge to aim for',()=>{
 const {put,hit}=arena('roc');
 put(4,3,null,'charge');const relay=put(4,7);
 assert.deepEqual(hit(put(5,0,'pylon','charge')),['4:3']);assert.equal(relay.type,'charge');
});
test('Mirror reflects odd and even rows on different axes',()=>{
 const {put,hit}=arena('mirror');
 put(4,8);put(5,7);
 assert.deepEqual(hit(put(4,0,'image')),['4:8']);assert.deepEqual(hit(put(5,0,'image')),['5:7']);
});
test('Sorcerer paints off-color edges and links on-color barriers across lanes',()=>{
 const {put,hit}=arena('sorcerer');
 const edge=put(4,1);put(4,6,'barrier','seal','mint');
 hit(put(4,0,'barrier'));assert.equal(edge.color,'mint');
 assert.deepEqual(hit(edge),['4:6']);
});

function run(hero='ember',path=0,firstPower){
 const progression={...G.options(P.normalize(),hero,0),tier:1,path};
 return E.start(71,'expedition',hero,0,0,{progression,firstPower,styleRules:1,openingRules:1,
  routes:true,flowRules:1,formationRules:2,duelRules:4,finaleRules:1,
  guardianPlanRules:1,guardianFormationRules:1,guardianAmmoRules:1,guardianPressureRules:1,heroDraftRules:1});
}
test('Prism carries its rhythm through a save and the first crossing goes straight to play',()=>{
 const s=run('ember',0,'wild');
 for(let i=0;i<7;i++){
  s.encounterShots=i;
  assert.equal(E.trace(E.migrate(structuredClone(s)),180,100).wild,i%3===0);
 }
 s.phase='draft';s.offers=['focus'];assert.ok(E.choose(s,'focus'));
 assert.equal(s.wave,2);assert.equal(s.phase,'play');assert.equal(s.route,'trail');
 assert.ok(E.trace(s,180,100).wild);
 s.phase='draft';s.offers=['focus'];assert.ok(E.choose(s,'focus'));assert.equal(s.phase,'route');
});
test('Canopy and Undertow open charged and spend the charge on the first match',()=>{
 for(const [hero,path,charge] of [['moss',1,'canopy'],['nyx',0,'undertow']]){
  const s=run(hero,path),m=s.progression.mastery;
  assert.equal(m[charge],true);
  const x=Array.from({length:161},(_,i)=>i*5-220).find(x=>E.inspectShot(s,E.trace(s,x,468)).match);
  assert.ok(Number.isFinite(x));const r=E.shoot(s,x,468);
  assert.equal(m.counts[G.pathFor(s)[0]],1);assert.equal(m[charge],r.dropped>=4);
 }
});
test('A first world clear recruits once even with an empty wallet',()=>{
 const p=P.normalize();
 for(const id of ['thorn','slime','snow']){
  const s=run();s.world=Number(id==='snow');s.phase='won';s.last={bossDefeated:true};s.progression.defeats=[{id,counters:0}];p.coins=0;
  assert.ok(P.settle(p,s));assert.ok(!P.settle(p,s));
  assert.equal(p.unlockedHeroes.length,id==='snow'?5:4);
 }
 assert.deepEqual(p.signatureHeroes,['ember']);
 assert.ok(p.heroQuestClaims.includes('ember:initiate'));assert.equal(P.claimQuest(p,'ember','ember:initiate'),false);assert.deepEqual(p.signatureHeroes,['ember']);
});
test('A Forge bomb on a setup shot is a real pop but contributes no color match',()=>{
 const hero='tansy',world=2,progression={...G.options(P.normalize(),hero,world),path:1,tier:3};
 const s=E.start(7,'expedition',hero,0,world,{styleRules:1,openingRules:1,flowRules:1,formationRules:2,
  duelRules:4,finaleRules:1,routes:true,guardianPressureRules:1,guardianPlanRules:1,guardianFormationRules:1,
  guardianAmmoRules:1,heroDraftRules:1,progression,companion:'moth'});
 // Replay the original saved layout where this regression occurred.
 delete s.encounterRules;
 s.wave=4;s.phase='draft';s.offers=['focus'];
 assert.ok(E.choose(s,'focus')&&E.prepareFight(s,'reserve'));
 assert.equal(s.boss.id,'forge');
 let r;
 for(const step of [-3,1,1,-4]){
  const x=E.OX+Math.tan(step*.07375)*70,y=E.OY-70;
  const preview=E.inspectVolley(s,E.volleyPaths(s,x,y));
  r=E.shoot(s,x,y);assert.equal(r.matchSize??r.matched,preview.match);
 }
 assert.equal(r.special,'bomb');assert.equal(r.matched,1);assert.equal(r.matchSize,0);
});
test('Trickster rewards banks independently of the periodic Prism Shot',()=>{
 const s=run('pip',0);
 s.build.wild=1;s.last={matched:3,banks:1};s.totalShots=1;
 assert.equal(E.trace(s,180,100).wild,false);
 s.build.trickster=1;assert.equal(E.trace(s,180,100).wild,true);
 s.last.matched=0;assert.equal(E.trace(s,180,100).wild,false);
});
