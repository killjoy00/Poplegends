import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/engine.mjs';
import * as G from '../public/progression.mjs';
import * as P from '../public/profile.mjs';
function run(hero='ember',path=0,firstPower){
 const progression={...G.options(P.normalize(),hero,0),tier:1,path};
 return E.start(71,'expedition',hero,0,0,{progression,firstPower,styleRules:1,openingRules:1,
  routes:true,flowRules:1,formationRules:2,duelRules:4,finaleRules:1,
  guardianPlanRules:1,heroDraftRules:1});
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
 for(const id of ['thorn','kraken','snow']){
  const s=run();s.world=Number(id==='snow');s.phase='won';s.last={bossDefeated:true};s.progression.defeats=[{id,counters:0}];p.coins=0;
  assert.ok(P.settle(p,s));assert.ok(!P.settle(p,s));
  assert.equal(p.unlockedHeroes.length,id==='snow'?5:4);
 }
 assert.deepEqual(p.signatureHeroes,['ember']);
 assert.ok(p.heroQuestClaims.includes('ember:initiate'));assert.equal(P.claimQuest(p,'ember','ember:initiate'),false);assert.deepEqual(p.signatureHeroes,['ember']);
});
test('Trickster rewards banks independently of the periodic Prism Shot',()=>{
 const s=run('pip',0);
 s.build.wild=1;s.last={matched:3,banks:1};s.totalShots=1;
 assert.equal(E.trace(s,180,100).wild,false);
 s.build.trickster=1;assert.equal(E.trace(s,180,100).wild,true);
 s.last.matched=0;assert.equal(E.trace(s,180,100).wild,false);
});
