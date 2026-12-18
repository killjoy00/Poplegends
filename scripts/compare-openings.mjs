// Paired synthetic routes. Stop at the first real world unlock, first loss,
// or the five-minute budget. No inference about enjoyment or voluntary replay.
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import * as P from "../public/profile.mjs";
import * as G from "../public/progression.mjs";
import * as T from "../public/pacing.mjs";
import {openings,firstOptions} from "../public/first-expedition.mjs";
import {chooseShot,chooseUpgrade} from "./balance-expedition.mjs";

const side=process.argv.find(x=>x.startsWith("--hero="))?.slice(7);
if(side)assert.ok(["ember","volt"].includes(side));
function run(opening,seed,policy,power){
 const profile=P.normalize(), baseline=opening==="v3";
 let s=baseline?E.start(71,"intro","ember",0,0,{introRules:3,styleRules:1,routes:true}):
  E.start(seed,"expedition","ember",0,0,firstOptions(opening));
 let rng=seed,ms=0,shots=0,menus=0,picked=null,boss=null,practice=null,drop=null,impact=false;
 let active=0,firstMatch=null,firstVictory=null;
 const random=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
 const think=policy==="novice"?3000:1800;
 while(ms<300000){
  if(s.phase==="intro-next"){assert.ok(E.continueIntro(s));continue;}
  if(s.phase==="lost")break;
  if(s.phase==="won"){
   firstVictory??=Math.round(ms);
   assert.ok(P.settle(profile,s));
   if(s.mode==="expedition")break;
   menus++;ms+=think*2;
   // Accept the invitation, skip the optional purchase. Preserve the shipped seed.
   const {opening:unused,...options}=firstOptions("trail");
   s=E.start((s.rng^0x8f02b513)>>>0,"expedition","ember",0,0,{
    ...options,firstPower:profile.bloomPower,progression:G.options(profile,"ember",0),
    journey:P.nextExpedition(profile),perks:profile.upgrades,heroSkills:P.talents(profile,"ember")
   });
   continue;
  }
  if(s.phase!=="play"){
   menus++;ms+=think*(s.phase==="draft"?s.offers.length:2);
   if(s.phase==="draft"){
    const id=picked===null?power:chooseUpgrade(s,policy,random);
    picked??=shots;
    assert.ok(E.choose(s,id));
   }else if(s.phase==="route")assert.ok(E.chooseRoute(s,"trail"));
   else if(s.phase==="prepare")assert.ok(E.prepareFight(s,"reserve"));
   else throw Error(s.phase);
   continue;
  }
  if(s.boss&&boss===null){boss=shots;practice=shots-picked;}
  if(s.boss&&s.mode==="expedition"&&!s.encounterShots)ms+=1320;
  ms+=think;
  if(ms>=300000)break;
  const aim=side&&!shots?{x:side==="ember"?140:220,y:168}:chooseShot(E,s,policy,random);
  if(aim?.swap)E.swap(s);
  const x=aim?.x??180,y=aim?.y??100,off=s.offset;
  const flight=Math.max(...E.volleyPaths(s,x,y).map(t=>T.makeFlight(t,t.slot?E.center(...t.slot,off):null,false,100,{responsive:true}).duration+(t.delay||0)));
  // Replay the exact same shot without one rank. Count immediate differences
  // in points or board state, not passive possession or a charged icon.
  const check=picked!==null&&shots-picked<3&&boss===null;
  const shadow=check?structuredClone(s):null;
  const r=E.shoot(s,x,y);assert.ok(r);shots++;
  if(shadow){
   if(!--shadow.build[power])delete shadow.build[power];
   if(shadow.firstPower===power)delete shadow.firstPower;
   E.shoot(shadow,x,y);
   impact ||= shadow.score!==s.score||JSON.stringify(shadow.board)!==JSON.stringify(s.board);
  }
  if(side&&shots===1)assert.equal(s.hero,side);
  if(r.matched)firstMatch??=shots;
  if(r.dropped>=10)drop??=shots;
  const lock=T.resultTiming(r,{phase:s.phase,offsetChanged:s.offset!==off,responsive:true}).lock;
  ms+=flight+Math.max(lock,r.finish?.gold?920:0);
  active+=think;
 }
 return {opening,seed,policy,power,hero:s.hero,firstMatch,drop,picked,practice,boss,impact,menus,shots,active,firstVictory,ms:Math.min(300000,Math.round(ms)),won:profile.unlockedWorld>0,loss:s.phase==="lost"};
}
const count=Number(process.argv[2]||8);
const median=values=>{
 const xs=values.filter(Number.isFinite).sort((a,b)=>a-b);
 const i=xs.length/2;
 return xs.length?(xs[Math.floor(i)]+xs[Math.ceil(i)-1])/2:null;
};
for(const opening of side?["grove","rush"]:["v3",...Object.keys(openings)])for(const policy of ["novice","greedy"]){
 const rows=[];
 for(let i=0;i<count;i++)for(const power of ["fire","bank","wild"])
  rows.push(run(opening,71+7919*i,policy,power));
 if(process.argv.includes("--raw"))for(const row of rows)console.log(JSON.stringify(row));
 else console.log(JSON.stringify({opening,policy,n:rows.length,
  ...Object.fromEntries(["firstMatch","picked","practice","boss","firstVictory","menus","shots","ms"].map(k=>[k,median(rows.map(r=>r[k]))])),
  earlyDrop:rows.filter(r=>r.drop&&r.drop<=3).length,
  effect:["fire","bank","wild"].map(p=>rows.filter(r=>r.power===p&&r.impact).length),
  volt:rows.filter(r=>r.hero==="volt").length,wins:rows.filter(r=>r.won).length,losses:rows.filter(r=>r.loss).length}));
}
