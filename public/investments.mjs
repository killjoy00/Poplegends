// Standard expeditions take a copy at launch. No camp references survive into a run.
export const prices={hero:[45,90],launcher:[40,80]};
export const training={
 ember:["Every third match strikes one more neighbor.","That burst also reaches two bubbles in the next ring."],
 lumi:["A streak of four earns pressure relief.","A streak of six also earns a piercing bubble."],
 volt:["Bank matches strike one more bubble of the same color.","Groups of five arc to a high support of the same color."],
 pip:["The first bank match on each board earns 3 gold.","The first bank drop of three per board earns a split bubble."],
 moss:["The first drop of four per board earns homing ammo.","Homing shots also strike a high support."],
 nyx:["Groups of five pull two more bubbles from the outer ring.","The first drop of five per board earns a bomb."],
 tansy:["First exact triple per board earns a rainbow bubble.","Prism matches also strike two neighbors."],
 rook:["Every fourth match strikes the lowest bubble.","That echo also hits a bubble across the board."],
 sprig:["Start with a rainbow bubble.","First exact triple per board earns a piercing bubble."],
 sunforge:["First matching shot in the opening three strikes an extra neighbor.","That flare also reaches two bubbles in the next ring."],
 icewind:["Protect the first miss each expedition.","First streak of four per board earns pressure relief."],
 comet:["Bank matches strike one more neighbor.","First double-bank match per board earns a bomb."],
 moonweaver:["First drop of four per board earns pressure relief.","First group of six per board earns a split bubble."]
};
export const gifts={
 ember:"First bomb strikes another bubble in the outer ring.",
 lumi:"Protect one miss.",volt:"First bank match adds one momentum.",
 pip:"First bank match earns 3 gold.",moss:"First drop of five earns homing ammo.",
 nyx:"First drop of four earns pressure relief.",tansy:"First prism match earns a rainbow bubble.",
 rook:"First spell refunds one charge."
};
export const milestones={
 fortune:"First elite victory earns 8 extra gold.",
 resolve:"First drop of six on each board grants pressure relief.",
 fieldkit:"First group of five in the opening three shots of each board earns a bomb.",
 ward:"Gain two more shots at each guardian transformation.",
 focus:"First streak of five per board earns a split bubble.",
 reroll:"First paid reroll costs 5 gold.",
 market:"One extra rare relic offer below Ascension 7.",
 spark:"First signature refunds one charge.",
 countercraft:"First counter earns a piercing bubble."
};
export function snapshot(opts,hero,launcher){
 const {levels={},team=[]}=opts;
 const level=id=>[1,2].includes(levels[id])?levels[id]:0;
 return {hero:level(hero),launcher:level(launcher),team:Object.keys(gifts).filter(id=>team.includes(id)),used:{}};
}
export function once(s,id,board=false){
 const used=s.training.used,key=board?id+"."+s.wave+"."+s.section+"."+(s.boss?.id||""):id;
 if(used[key])return false;
 used[key]=true;
 return true;
}
export function gift(s,id){
 return s.training?.team.includes(id)&&once(s,id);
}
export function strikes(s,{near,ring,same,low,echo},target,size,bank,prism,special){
 const {hero:h,launcher:l}=s.training;
 if(h){
  switch(s.hero){
   case "ember":if(s.totalMatches%3===0){target(near,1);if(h===2)target(ring,2);}break;
   case "volt":if(bank)target(same,1);if(h===2&&size>=5)target(same.slice().sort((a,b)=>s.board[a].r-s.board[b].r),1);break;
   case "moss":if(h===2&&special==="homing")target(low.slice().reverse(),1);break;
   case "nyx":if(size>=5)target(ring,2);break;
   case "tansy":if(h===2&&prism)target(near,2);break;
   case "rook":if(s.totalMatches%4===0){target(low,1);if(h===2)target(echo,1);}break;
  }
 }
 if(l&&s.launcher==="comet"&&bank)target(near,1);
 if(l&&s.launcher==="sunforge"&&s.encounterShots<=3&&once(s,"flare",true)){
  target(near,1);if(l===2)target(ring,2);
 }
 if(special==="bomb"&&gift(s,"ember"))target(ring,1);
}
export function afterShot(s,size,prism,ammo,lift){
 const {hero:h,launcher:l}=s.training,{banks,dropped}=s.last;
 const board=id=>once(s,id,true);
 const relief=()=>lift(s,16);
 const give=id=>ammo(s,id);
 if(dropped>=5&&gift(s,"moss"))give("homing");
 if(dropped>=4&&gift(s,"nyx"))relief();
 if(dropped>=6&&s.perks.resolve===5&&board("resolve"))relief();
 if(!size)return;
 if(banks&&gift(s,"pip"))s.gold+=3;
 if(banks&&gift(s,"volt"))s.momentum=Math.min(10,(s.momentum||0)+1);
 if(prism&&gift(s,"tansy"))give("rainbow");
 if(s.perks.fieldkit===3&&s.encounterShots<=3&&size>=5&&board("opening"))give("bomb");
 if(s.perks.focus===3&&s.streak===5&&board("focus"))give("split");
 if(h)switch(s.hero){
  case "lumi":if(s.streak===4)relief();if(h===2&&s.streak===6)give("pierce");break;
  case "pip":if(banks&&board("bank"))s.gold+=3;
   if(h===2&&banks&&dropped>=3&&board("bankDrop"))give("split");break;
  case "moss":if(dropped>=4&&board("hunt"))give("homing");break;
  case "nyx":if(h===2&&dropped>=5&&board("pull"))give("bomb");break;
  case "tansy":if(size===3&&board("prism"))give("rainbow");break;
 }
 if(l===2)switch(s.launcher){
  case "sprig":if(size===3&&board("triple"))give("pierce");break;
  case "icewind":if(s.streak===4&&board("ice"))relief();break;
  case "comet":if(banks>=2&&board("double"))give("bomb");break;
  case "moonweaver":if(size>=6&&board("moon"))give("split");break;
 }
 if(l&&s.launcher==="moonweaver"&&dropped>=4&&board("tide"))relief();
}
