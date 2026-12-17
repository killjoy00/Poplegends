// Hero levels unlock the next two techniques in the selected path. Switching is free.
export const paths={
 ember:[["Blast artist","Match 5+","bomb"],["Kindler","Three straight","pierce"]],
 lumi:[["Winter ward","Three straight","relief"],["Ice cutter","Crack a shell","pierce"]],
 volt:[["Conductor","Match 5+","split"],["Switchback","Bank a match","pierce"]],
 pip:[["Ricochet","Bank a match","split"],["Sharpshooter","Match exactly 3","gold"]],
 moss:[["Keeper","Three straight","homing"],["Canopy","Drop 4+","bomb"]],
 nyx:[["Undertow","Drop 4+","pierce"],["Eclipse","Match 5+","homing"]],
 tansy:[["Prism","Match exactly 3","rainbow"],["Catalyst","Three straight","split"]],
 rook:[["Echo","Bank a match","homing"],["Machinist","Match exactly 3","pierce"]]
};
export const levels=[2,4,6];
export const payoff=id=>id==="gold"?"4 gold":id==="relief"?"one miss restored":"one "+id+" bubble";
export const trials=[
 "Standard expedition",
 "Armor on two exposed bubbles per board",
 "Incoming pairs arrive one shot sooner",
 "Faster attacks. Counter as the core opens.",
 "Two upgrade offers per checkpoint",
 "Armored elite crossings replace the easy trail",
 "One chained bubble in each incoming pair",
 "Merchant stocks just one relic",
 "One fewer miss. Guardian boards descend each shot.",
 "Defeat both guardians. 1½ rows descend per shot.",
 "Armored supports. Hit wards to slow descent from three rows to two. Counter to lift."
];
export function tier(level){return levels.filter(n=>level>=n).length;}
export function pathFor(s){return paths[s.hero]?.[s.progression?.path];}
export function pathReward(s,r,ammo){
 const p=s.progression,path=pathFor(s);
 if(!path||!p.tier)return;
 const [,goal,prize]=path;
 const met={"Match 5+":r.matched>=5,"Three straight":r.matched&&s.streak%3===0,
  "Crack a shell":r.cracked>0,"Bank a match":r.banks&&r.matched,
  "Match exactly 3":r.matched===3,"Drop 4+":r.dropped>=4};
 if(!met[goal])return;
 p.triggers++;
 if(p.tier>=2){s.momentum=Math.min(10,s.momentum+1);r.momentum.level=s.momentum;}
 if(p.triggers%(p.tier>=3?2:3))return;
 if(prize==="gold")s.gold+=4;
 else if(prize==="relief")s.shots=Math.max(0,s.shots-1);
 else ammo(s,prize);
 r.technique=path[0]+" · "+payoff(prize);
}

// Each discipline has a different shot objective. Ranks in related abilities count together.
export const disciplines=[
 ["Demolition","fire flare magma wildfire bonfire","Match 6+ for a bomb"],
 ["Trickshot","bank doublebank rebound corner","Bank a match for +1 momentum"],
 ["Precision","precision focus skyline","Exact triples earn 2 gold"],
 ["Momentum","combo chainlink emberheart","A miss costs only one momentum"],
 ["Cascade","gravity treasure void darkmatter","Drop 6+ to restore a miss"],
 ["Alchemy","wild sunbrand mint trickster","Special matches refund a rainbow every third time"],
 ["Summoner","familiar sprout owl firefly","Every fourth consecutive match earns homing ammo"],
 ["Control","frost anchor windward coolhead","Match 5+ to delay the next feed"],
 ["Treasure","goldleaf jackpot patron hoard bounty","Earn 10% interest on clear, up to 8 gold"],
 ["Guardian hunter","storm static icepick thunderhead","Breaking wards charges a piercing shot"]
].map(([name,ids,desc])=>({name,ids:ids.split(" "),desc}));
export const depth=(build,d)=>d.ids.reduce((a,k)=>a+(build[k]||0),0);
export function disciplineEffects(s,r,ammo){
 const p=s.progression;
 for(const d of disciplines){
  if(depth(s.build,d)<3)continue;
  switch(d.name){
   case "Demolition":if(r.matched>=6)ammo(s,"bomb");break;
   case "Trickshot":if(r.banks&&r.matched)s.momentum=Math.min(10,s.momentum+1);break;
   case "Precision":if(r.matched===3)s.gold+=2;break;
   case "Momentum":if(!r.matched)s.momentum=Math.max(0,r.momentum.before-1);break;
   case "Cascade":if(r.dropped>=6)s.shots=Math.max(0,s.shots-1);break;
   case "Alchemy":if(r.matched&&r.special&&++p.alchemy%3===0)ammo(s,"rainbow");break;
   case "Summoner":if(r.matched&&s.streak%4===0)ammo(s,"homing");break;
   case "Control":if(r.matched>=5&&s.feedRemaining&&s.flowDelay<2){s.feedAt++;s.flowDelay++;}break;
   case "Treasure":if(r.finish){r.interest=Math.min(8,Math.floor(s.gold/10));s.gold+=r.interest;}break;
   case "Guardian hunter":if(r.wardDamage)ammo(s,"pierce");break;
  }
 }
 pathReward(s,r,ammo);
 r.momentum.level=s.momentum;
}

export function rankOptions(profile,world){
 const wins=profile.records?.worlds?.[world]?.wins||0;
 const best=profile.progress?.best?.[world]||0;
 return {best,max:wins?Math.min(10,best+1):0};
}
export function normalizeProgress(p,heroes,guardians){
 const old=p.progress||{},q=p.progress={badges:{},paths:{},best:[],selected:[],marks:{},preferred:null,attuned:[]};
 for(const h of heroes)if([0,1].includes(old.paths?.[h.id]))q.paths[h.id]=old.paths[h.id];
 for(const h of heroes)for(const i of [0,1]){
  const key=badgeKey(h.id,i);
  if(old.badges?.[key]===true)q.badges[key]=true;
 }
 const clamp=n=>Number.isInteger(n)?Math.min(10,Math.max(0,n)):0;
 for(const [i,gs] of guardians.entries()){
  q.best[i]=clamp(old.best?.[i]);
  q.selected[i]=Math.min(rankOptions(p,i).max,clamp(old.selected?.[i]));
  for(const g of gs){
   const m=old.marks?.[g.id];
   q.marks[g.id]={counter:m?.counter===true,crest:m?.crest===true};
   if(m?.counter===true)q.attuned.push(g.id);
   if(m?.paid===true)q.marks[g.id].paid=true;
  }
 }
 if(p.craftedGuardianRelics.includes(old.preferred))q.preferred=old.preferred;
 return q;
}
export function options(p,hero,world){
 const q=p.progress||{};
 return {masteryRules:1,deep:true,crests:Object.keys(q.marks||{}).filter(id=>q.marks[id].crest),path:q.paths?.[hero],tier:tier(1+Math.floor((p.heroXP[hero]||0)/100)),preferred:q.preferred,
  attuned:q.attuned||[],rank:Math.min(q.selected?.[world]||0,rankOptions(p,world).max)};
}
export function awardProgress(p,s){
 const x=s.progression;
 if(!x||s.phase!=="won"||!s.last?.bossDefeated||s.mode!=="expedition"||s.campaign)return;
 const q=p.progress;
 const d=affinity(s.hero,x.path);
 if(x.deep&&x.rank&&d&&depth(s.build,d)>=3&&(x.mastery?x.mastery.hits>=3&&x.mastery.stages.length>=2:x.triggers>0)){
  q.badges[badgeKey(s.hero,x.path)]=true;x.badge=true;
 }
 q.best[s.world]=Math.max(q.best[s.world],x.rank);
 for(const {id,counters,awakened} of x.defeats){
  if(!q.marks[id])continue;
  if(!p.discoveredGuardianBlueprints.includes(id))p.discoveredGuardianBlueprints.push(id);
  if(awakened??(counters>=2)){
   q.marks[id].counter=true;
   if(!q.attuned.includes(id))q.attuned.push(id);
  }
  if(x.rank>=1)q.marks[id].crest=true;
 }
}

// Awakened blueprints keep their usual effect and add a loadout at the guardian gate.
export const awakened={
 thorn:["homing",2,0],slime:["bomb",1,1],snow:["rainbow",1,1],dragon:["rainbow",2,0],
 forge:["pierce",1,1],golem:["bomb",2,0],manta:["split",2,0],roc:["pierce",2,0],
 mirror:["split",1,1],sorcerer:["homing",1,1]
};
export function awakeningText(id){
 const [ammo,count,delay]=awakened[id];
 return "Guardian gate · "+count+" "+ammo+(delay?" and one extra shot before the first attack":"")+".";
}
export const honor=n=>n===10?"Crown":n>=6?"Platinum":n>=3?"Gold":n>=1?"Silver":"";

// Hero paths point to existing discipline ranks, never grant free ranks.
export const affinities={
 ember:["Demolition","Momentum"],lumi:["Control","Guardian hunter"],
 volt:["Guardian hunter","Trickshot"],pip:["Trickshot","Precision"],
 moss:["Summoner","Cascade"],nyx:["Cascade","Demolition"],
 tansy:["Alchemy","Momentum"],rook:["Trickshot","Precision"]
};
export const affinity=(h,i)=>disciplines.find(d=>d.name===affinities[h]?.[i]);
export const badgeKey=(h,i)=>h+"-"+i;
