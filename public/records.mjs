import {heroes,guardians,worlds,launchers,contractChoices,companions} from "./engine.mjs";

export function equipment(run){
  return {hero:run.hero,world:run.world,launcher:run.launcher,companion:run.companion??null,
    costume:run.costume||"classic",contractId:run.contractId||null};
}

// Recreate choices, never copy old perks, inventory, rewards, seed or campaign flags.
export function availableSetup(profile,row,unlocked){
  const e=row.setup;
  if(!e||row.mode!=="expedition"||row.campaign||!row.won||e.world!==row.world||e.hero!==row.hero)return false;
  return Number.isInteger(e.world)&&!!worlds[e.world]&&e.world<=profile.unlockedWorld&&
    heroes.some(h=>h.id===e.hero)&&profile.unlockedHeroes.includes(e.hero)&&
    launchers.some(l=>l.id===e.launcher)&&profile.unlockedLaunchers.includes(e.launcher)&&
    profile.costumes[e.hero]?.includes(e.costume)&&
    (e.companion===null||companions.some(c=>c.id===e.companion)&&unlocked(profile,e.companion))&&
    (e.contractId===null||profile.forgeUnlocks.includes("expeditioncontracts")&&contractChoices.some(c=>c.id===e.contractId));
}

const count=n=>Number.isSafeInteger(n)&&n>0?n:0;
export function readRecords(p){
  const data=p.records||{};
  const record=(src)=>({wins:count(src?.wins),score:count(src?.score),drop:count(src?.drop)});
  return {
    worlds:worlds.map((_,i)=>record(data.worlds?.[i])),
    heroes:Object.fromEntries(heroes.map(h=>[h.id,record(data.heroes?.[h.id])])),
    trophies:Object.fromEntries(guardians.flat().map(g=>[g.id,count(data.trophies?.[g.id])]))
  };
}

export function recordRun(p,s){
  if(s.mode!=="expedition"||s.campaign||!heroes.some(h=>h.id===s.hero)||!worlds[s.world])return {};
  const records=p.records=readRecords(p),hero=records.heroes[s.hero],world=records.worlds[s.world];
  const won=s.phase==="won",score=count(s.score),drop=count(s.bestDrop);
  const personal={score:score>hero.score,drop:drop>hero.drop};
  for(const item of [world,hero]){
    if(won)item.wins++;
    item.score=Math.max(item.score,score);
    item.drop=Math.max(item.drop,drop);
  }
  const guardian=guardians[s.world].find(g=>g.id===s.boss?.id);
  if(won&&guardian&&s.last?.bossDefeated)records.trophies[guardian.id]++;
  return {personal,drop,guardian:guardian?.id,setup:s.startingSetup||equipment(s)};
}
