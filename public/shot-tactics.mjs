// Presentation only. Read the cached forecast without simulating another shot.
import {objectiveState,objectiveProtection,windPierces,windWall} from "./guardian-objectives.mjs";

const opening={
 ember:"Chain 3 matches to ignite a ring.",
 lumi:"Chain 3 matches to ease pressure.",
 volt:"Bank a match to chain lightning.",
 pip:"Bank into one matching bubble for a pair.",
 moss:"Drop 3 bubbles to earn homing ammo.",
 nyx:"Match 5 to strike the lowest bubbles.",
 tansy:"Every third shot adds a catalyst.",
 rook:"Bank a shot to launch an echo."
};

const expedition=s=>s.mode==="expedition"&&!s.campaign&&s.duelRules===4;
export function openingTactic(s){
 if(!expedition(s)||s.phase!=="play"||(s.encounterShots!==0&&!s.last?.coreExposed))return "";
 const o=objectiveState(s);
 if(o)return ({
  thorn:"Cut R roots to stop regrowth.",
  slime:"Crack shells to expose nearby wards.",
  snow:o.phase===1?"Pop thawed jewels within 2 shots.":"Pop thawed jewels on your next shot.",
  dragon:"Aim outside the frost lanes.",
  forge:"Break V vents to expose furnace wards.",
  golem:o.phase===1?"Target the open gears.":"Open gears shift after each shot.",
  manta:o.phase===1?"Bank to pierce wind shields.":"Bank off the "+windWall(s)+" wall or bank twice.",
  roc:"Cut P pylons to disable lightning.",
  mirror:o.phase===1?"Matches flip the open side.":"The open side flips after each shot.",
  sorcerer:o.phase===1?"Match the open barrier color.":"The open color changes each shot."
 })[s.boss.id]||"";
 return !s.boss&&s.wave===1?opening[s.hero]||"":"";
}

function wardCue(s,path,read,volley){
 // Mixed routes may reach the same ward. Only label an unambiguous path.
 if(!objectiveState(s)||volley.length!==1||path.ammo||path.mechanismHits?.length)return "";
 let fallback="";
 for(const cell of read.cluster){
  const b=s.board[cell.r+":"+cell.c];
  if(!b?.guardRole)continue;
  const armored=read.protected>0&&["armor","ice","seal","chain"].includes(b.type);
  const guarded=objectiveProtection(s,b,path,armored);
  switch(b.guardRole){
   case "root":return "Cut root";
   case "pylon":return "Cut pylon";
   case "vent":return "Open vent";
   case "shell":return armored?"Crack shell":"Break shell";
   case "ice":return armored?"Thaw jewel":"Break jewel";
   case "wind":return b.type==="normal"?"Open shield":windPierces(s,path)?"Pierce shield":armored?"Crack shield":"Open shield";
   case "gear":case "image":case "barrier":case "frost":case "weak":case "furnace":
    if(!guarded)return ({gear:"Open gear",image:"Open image",barrier:"Open color",frost:"Clear lane",weak:"Exposed jewel",furnace:"Open furnace"})[b.guardRole];
    fallback="Crack armor";
  }
 }
 return fallback;
}

export function aimTactic(s,volley,read){
 if(!expedition(s)||s.phase!=="play"||!volley[0]?.slot||s.armed)return "";
 const path=volley[0];
 if(s.boss?.countdown===1)return ""; // Keep the counter instruction paramount.
 if(read.match&&s.boss){
  const ward=wardCue(s,path,read,volley);
  if(ward)return ward;
 }
 if(s.hero==="tansy"&&volley.some(p=>p.source==="turret"))return "Catalyst";
 if(s.hero==="rook"&&path.banks&&volley.some(p=>p.source==="ricochet"))return "Echo";
 if(!read.match)return "";
 switch(s.hero){
  case "ember":return (s.streak+1)%3===0?"Ignite ring":"";
  case "lumi":return (s.streak+1)%3===0&&s.shots>0?"Ease pressure":"";
  case "volt":return path.banks?"Arc chain":"";
  case "pip":return path.banks&&read.match===2?"Trickshot":"";
  case "moss":return read.drop>=3?"Homing ammo":"";
  case "nyx":return read.match>=5?"Gravity well":"";
  default:return "";
 }
}
