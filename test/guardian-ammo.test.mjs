import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/engine.mjs';
const options={flowRules:1,formationRules:2,duelRules:4};
function fixture(rule,guardian=true){
 const s=E.start(71,'expedition','ember',0,0,{...options,guardianAmmoRules:rule});
 if(guardian){s.wave=4;s.phase='draft';s.offers=['focus'];assert.ok(E.choose(s,'focus'));}
 s.board={};for(let r=0;r<3;r++)for(let c=0;c<3;c++)s.board[r+':'+c]={r,c,color:'rose',type:'normal'};
 s.board['0:8']={r:0,c:8,color:'gold',type:guardian?'seal':'normal',...(guardian?{goal:'seals'}:{})};
 s.goal={kind:guardian?'seals':'clear',target:guardian?1:0,done:0};s.current=s.next='rose';s.build={};s.relics=[];s.ammo={};s.mechanisms=[];s.offset=0;s.shots=0;s.totalShots=0;s.streak=0;
 if(guardian){s.boss.countdown=4;delete s.boss.objective;E.setupGuardianObjectives(s);}return s;
}
function clear(s,special){if(special){s.ammo.bomb=1;assert.ok(E.arm(s,'bomb'));}const x=E.OX+Math.tan(-1.19)*100,y=E.OY-100,v=E.shoot(s,x,y);assert.ok(v.matched+v.extra+v.dropped>=7);assert.equal(s.phase,'play');return v;}
test('guardian specials no longer refill generic ammunition; regular clears still earn ammo',()=>{for(const rule of [0,1])for(const special of [false,true]){const s=fixture(rule);clear(s,special);assert.equal(s.ammo.pierce||0,rule&&special?0:1);if(special)assert.equal(s.ammo.bomb,0);}});
test('the earlier expedition stages and explicit relic ammo effects are unchanged',()=>{for(const rule of [0,1]){const s=fixture(rule,false);clear(s,true);assert.equal(s.ammo.bomb,1);const g=fixture(rule);g.relics=['guardian_galefin'];const v=clear(g,true);assert.ok(v.banks>0);assert.equal(g.ammo.split,1);assert.equal(g.ammo.pierce||0,rule?0:1);}});
test('new guardian ammo rules are opt-in, mode isolated and saved at launch',()=>{for(const mode of ['daily','daily-modifier','intro','popocalypse'])assert.equal(E.start(71,mode,'ember',0,0,{...options,guardianAmmoRules:1}).guardianAmmoRules,undefined);assert.equal(E.start(71,'expedition','ember',0,0,{...options,guardianAmmoRules:1,campaign:true}).guardianAmmoRules,undefined);assert.equal(E.start(71,'expedition','ember',0,0,{...options,duelRules:3,guardianAmmoRules:1}).guardianAmmoRules,undefined);const old=fixture(0),s=fixture(1),z=E.migrate(JSON.parse(JSON.stringify(s)));assert.equal(E.migrate(JSON.parse(JSON.stringify(old))).guardianAmmoRules,undefined);assert.equal(z.guardianAmmoRules,1);assert.deepEqual(clear(s,true),clear(z,true));assert.deepEqual(z,s);});
