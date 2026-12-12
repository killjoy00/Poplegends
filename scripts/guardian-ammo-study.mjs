// Paired resource-loop study; generated entry boards and complete expeditions.
// Policy uses 32 angular intervals, real cloned shots, and bounded shortlists.
// These are deterministic heuristic policies, not human playtests.
import * as E from '../public/engine.mjs';
import * as P from '../public/profile.mjs';
import {profiles,heroes,entry,candidates,execute,play} from './guardian-strategy.mjs';
import assert from 'node:assert/strict';
const rows=[];
for(const [ordinal,profile] of profiles.entries())for(const id of E.guardians.flat().map(v=>v.id)){
 const {s,seed,hero}=entry(id,profile,ordinal,true);
 for(const policy of ['match','tactical','novice','poor'])for(const rule of [0,1])rows.push({id,profile:profile.id,seed,hero,policy,rule,...play(s,1,policy,rule)});
}
assert.equal(rows.length,240);assert.ok(rows.every(r=>['won','lost'].includes(r.result)));
const sums=[];
for(const profile of profiles)for(const policy of ['match','tactical','novice','poor'])for(const rule of [0,1]){
 const a=rows.filter(x=>x.profile===profile.id&&x.policy===policy&&x.rule===rule),p=a.flatMap(v=>v.phases);
 sums.push({profile:profile.id,policy,rule,wins:a.filter(v=>v.result==='won').length,...Object.fromEntries(['shots','specials','ammoGained','ammoSpent','attacks','counters','surges','tradeoffs'].map(k=>[k,p.reduce((n,v)=>n+v[k],0)]))});
}
function ordinary(s){let best=null;for(const swap of [false,true]){const z=swap?{...s,current:s.next,next:s.current}:s,seen=new Set();for(let i=0;i<=32;i++){const x=E.OX+Math.tan(-1.19+i*2.38/32)*70,y=E.OY-70,t=E.trace(z,x,y);if(!t.slot)continue;const k=[...t.slot,t.banks,t.bankPoints?.[0]?.x<180?'L':'R',t.color,t.contact?.r,t.contact?.c].join(':');if(seen.has(k))continue;seen.add(k);const m=E.inspectShot(z,t),drop=E.projectedDrop(z,m,[t]),same=E.neighbors(...t.slot).filter(([r,c])=>z.board[E.key(r,c)]?.color===t.color).length;const score=(m.match>=3?m.match+drop*1.1:0)+same*.35+t.slot[0]*.02-(swap?.05:0)+(m.kind==='special'?2:0);if(!best||score>best.score)best={x,y,swap,score,match:m.match};}}return best;}
function run(hero,w,tier,seed,rule){
 const profile=profiles[tier],p=P.normalize({coins:10000,campaigns:{lumi:{completed:true},rook:{completed:true},nyx:{completed:true}},rescued:6});if(!p.unlockedHeroes.includes(hero))assert.ok(P.unlock(p,'hero',hero));for(const [id,n] of Object.entries(profile.perks))for(let j=0;j<n;j++)assert.ok(P.buyPerk(p,id));for(const id of profile.forgeUnlocks)assert.ok(P.buyCapability(p,id));if(tier>=1)p.signatureHeroes.push(hero);const companion=tier===0?'moth':['moth','frostling','clockling','wisp','orbitling',null,'moth','clockling'][heroes.indexOf(hero)];assert.ok(P.equipCompanion(p,companion));if(tier===2){const r=E.relics.find(a=>a.guardian===E.guardians[w][0].id);p.discoveredGuardianBlueprints.push(r.guardian);assert.ok(P.craftGuardianRelic(p,r.id));}p.coins=0;
 let s=E.start(seed,'expedition',hero,p.upgrades.focus,w,{routes:true,flowRules:1,formationRules:2,duelRules:4,guardianPressureRules:1,heroDraftRules:1,guardianFormationRules:1,guardianPlanRules:1,guardianAmmoRules:rule,perks:p.upgrades,forgeUnlocks:p.forgeUnlocks,blueprintRelics:p.craftedGuardianRelics,signatureUnlocked:p.signatureHeroes.includes(hero),heroSkills:p.heroTree[hero],companion:p.companion});
 let loops=0,guardianShots=0,specials=0,attacks=0,counters=0,guardStartAmmo=null,generated=0,spent=0;
 const sum=s=>Object.values(s.ammo||{}).reduce((n,v)=>n+v,0),school=E.archetypes.find(a=>a.powers.includes(E.heroes.find(h=>h.id===hero).ability));
 while(!['won','lost'].includes(s.phase)&&loops++<650){
  if(s.phase==='draft'){if(tier===2&&s.wave===2&&s.checkpointRelics?.length){assert.ok(E.chooseCheckpointRelic(s,s.checkpointRelics[0]));continue;}const id=s.offers.find(id=>school.powers.includes(id)&&E.archetypeRank(s,school.id)<3)||['fire','storm','familiar','void','shell','frost','gravity'].find(id=>s.offers.includes(id))||s.offers[0];if(id)assert.ok(E.choose(s,id));else if(s.checkpointRelics?.length)assert.ok(E.chooseCheckpointRelic(s,s.checkpointRelics[0]));else throw Error('empty draft');continue;}
  if(s.phase==='route'){assert.ok(E.chooseRoute(s,s.routeOffers.includes('cache')&&tier===2?'cache':'trail'));continue;}if(s.phase==='relic'){assert.ok(E.chooseRelic(s,s.relicOffers[0]));continue;}if(s.phase==='shop'){E.leaveShop(s);continue;}if(s.phase==='board-next'){assert.ok(E.continueBoard(s));continue;}
  assert.equal(s.phase,'play');if(E.canOpenRoute(s)){E.openRoute(s);continue;}
  if(s.boss&&guardStartAmmo===null)guardStartAmmo=sum(s);
  if(!s.armed){if(s.signatureUnlocked&&s.energy>=E.signatureCost(s))E.activate(s);if(!s.armed){const spell=E.availablePowers(s).find(a=>s.powerSlots.includes(a.id)&&s.powerCharge[a.id]>=a.charge&&(a.ammo||s.boss));if(spell)E.castPower(s,spell.id);}}
  let shot,v;if(s.boss){
   const list=candidates(s,'tactical'),shortlist=[...new Set([...list.slice().sort((a,b)=>b.base-a.base).slice(0,6),...list.slice().sort((a,b)=>(b.base+b.priority)-(a.base+a.priority)).slice(0,6)])];
   for(const a of shortlist){const {z,v}=execute(s,a);a.z=z;a.v=v;a.score=(v.matched||0)+(v.extra||0)+(v.dropped||0)*1.2+(v.cracked||0)*.5+a.base*.08-(a.ammo?3:0)-(z.phase==='lost'?500:0)+(z.phase==='won'?100:0)+(v.coreExposed?50:0)+(v.wardDamage||0)*9+Number(!!v.guardianObjective?.progress)*4+Number(!!v.counter)*6-Number(!!v.attack)*4-Number(!!v.guardianSurge)*3;}
   shortlist.sort((a,b)=>b.score-a.score);shot=shortlist[0];if(shot){v=shot.v;generated+=Math.max(0,sum(shot.z)-sum(s)+Number(!!shot.ammo));spent+=Number(!!shot.ammo);s=shot.z;}else v=E.shoot(s,E.OX,100);guardianShots++;specials+=!!v.special;attacks+=!!v.attack;counters+=!!v.counter;
  }else{shot=ordinary(s);if(shot&&!shot.match&&!s.armed&&s.ammo?.bomb){E.arm(s,'bomb');shot=ordinary(s);}if(shot?.swap)E.swap(s);v=E.shoot(s,shot?.x??E.OX,shot?.y??100);}assert.ok(v);
 }
 assert.ok(['won','lost'].includes(s.phase));const earned=E.reward(s);assert.ok(P.settle(p,s));assert.equal(P.settle(p,s),null);
 return {tier,hero,w,seed,rule,result:s.phase,guardian:s.boss?.id,shots:s.totalShots,guardianShots,specials,attacks,counters,generated,spent,guardStartAmmo,earned,casts:s.powerCasts,signatures:s.signaturesUsed};
}
const journeys=[];for(let tier=0;tier<3;tier++)for(let i=0;i<8;i++)for(const rule of [0,1])journeys.push(run(heroes[i],i%5,tier,(67001+i*7919)>>>0,rule));
assert.equal(journeys.length,48);
console.log(JSON.stringify({rows,sums,journeys},null,2));
