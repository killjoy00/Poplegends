// Version 4 guardian objectives. No timers, RNG, extra currency or physics changes.
// A ward still counts when popped or detached. Signature shortcuts never make
// ordinary armor cracking or dropping a supported cluster invalid.
const key=b=>b.r+":"+b.c;
const band=b=>Math.min(2,Math.floor(b.c/3));
const half=b=>b.c<4?0:1;
const ordered=a=>a.slice().sort((x,y)=>y.r-x.r||x.c-y.c);
const cells=s=>Object.values(s.board||{});
const wards=s=>cells(s).filter(b=>b.goal==="seals");
const roles=(s,role)=>wards(s).filter(b=>b.guardRole===role);
const labels=["left","center","right"];
const sides=["left","right"];
const unique=a=>[...new Set(a)];
const next=(list,current)=>list.length?list.find(v=>v>current)??list[0]:current;
const textColor=c=>({rose:"Rose",gold:"Gold",mint:"Mint",sky:"Sky",violet:"Violet"})[c]||"Color";
export const guardianObjectives=Object.freeze({
 thorn:{title:"Root anchors",phases:["Sever roots to stop local regrowth.","Sever deeper roots; surviving roots sprout twice."],glyph:"R"},
 slime:{title:"Layered armor",phases:["Crack shell jewels to expose their group.","Break layered shells; cracked shells expose weak jewels."],glyph:"A"},
 snow:{title:"Frozen prison",phases:["Thaw ice jewels, then pop them within two shots.","Thaw ice jewels, then pop them on the next shot."],glyph:"I"},
 dragon:{title:"Frost sweep",phases:["Watch the marked frost lane; other wards are exposed.","Two lanes freeze in a rotating sweep."],glyph:"F"},
 forge:{title:"Cooling vents",phases:["Pop vents to expose furnace wards and cool the forge.","Open core vents before heat builds and coats the board."],glyph:"V"},
 golem:{title:"Linked gears",phases:["Break the lit gear group to open the next group.","The open gear group changes after each shot."],glyph:"G"},
 manta:{title:"Wind shields",phases:["Bank shots pierce wind shields; direct hits crack them.","Bank from the lit wall or double-bank to pierce shields."],glyph:"W"},
 roc:{title:"Lightning pylons",phases:["Break pylons to disable their lightning lanes.","Cut linked pylons before they charge adjacent lanes."],glyph:"P"},
 mirror:{title:"Mirror images",phases:["Match the exposed image; a match flips the image.","The exposed image flips after each shot."],glyph:"M"},
 sorcerer:{title:"Color barriers",phases:["Match the lit barrier color to pierce its wards.","The barrier color changes after every shot."],glyph:"C"}
});
export function objectiveActive(s){return s?.duelRules===4&&s.mode==="expedition"&&!s.campaign&&s.boss?.chunked&&!!guardianObjectives[s.boss.id];}
export function objectiveState(s){return objectiveActive(s)&&s.boss.objective?.phase===s.boss.stage?s.boss.objective:null;}
function resetRole(b,role,group){b.guardRole=role;b.guardBand=group;delete b.guardThawUntil;delete b.guardRefrozen;}
// Convert one existing ward per band to a reachable-looking, low normal node.
// This redistributes the existing objective count, never adds an objective.
function designateNode(s,group,role,type,neighbors){
 const local=ordered(wards(s).filter(b=>band(b)===group)),old=local[0];if(!old)return;
 const candidates=ordered(cells(s).filter(b=>band(b)===group&&!b.goal&&!b.tether&&b.type==="normal"&&neighbors(b.r,b.c).some(([r,c])=>!s.board[r+":"+c])));
 candidates.sort((a,z)=>{const score=b=>neighbors(b.r,b.c).filter(([r,c])=>s.board[r+":"+c]?.color===b.color).length*5+Math.min(8,b.r);return score(z)-score(a)||z.r-a.r||a.c-z.c;});
 const node=candidates[0]||old;
 if(node!==old){delete old.goal;delete old.guardRole;delete old.guardBand;old.type="normal";node.goal="seals";}
 node.type=type;resetRole(node,role,group);
}
export function initGuardianObjectives(s,neighbors){
 if(!objectiveActive(s))return null;
 if(objectiveState(s))return s.boss.objective;
 const id=s.boss.id,phase=s.boss.stage,initial=wards(s).length;
 const o=s.boss.objective={phase,heat:0,active:0,opened:[],disabled:0};
 for(const b of wards(s))resetRole(b,({thorn:"ward",slime:"weak",snow:"ice",dragon:"frost",forge:"furnace",golem:"gear",manta:"wind",roc:"ward",mirror:"image",sorcerer:"barrier"})[id],id==="mirror"?half(b):band(b));
 if(["thorn","forge","roc"].includes(id))for(let i=0;i<3;i++)designateNode(s,i,({thorn:"root",forge:"vent",roc:"pylon"})[id],id==="roc"?"charge":"normal",neighbors);
 if(id==="slime")for(let i=0;i<3;i++){const b=ordered(wards(s).filter(b=>band(b)===i))[0];if(b){resetRole(b,"shell",i);b.type=phase===2?"chain":"armor";}}
 if(id==="snow")for(const b of wards(s))b.type="ice";
 if(id==="golem")o.active=unique(wards(s).map(b=>b.guardBand)).sort()[0]??0;
 if(id==="mirror")o.active=unique(wards(s).map(b=>b.guardBand)).sort()[0]??0;
 if(id==="sorcerer"){o.palette=unique(wards(s).map(b=>b.color)).sort();o.active=0;}
 o.initial=initial;
 return o;
}
const liveNode=(s,role,group)=>roles(s,role).some(b=>b.guardBand===group);
export function threatenedBands(s){const o=objectiveState(s);return o&&s.boss.id==="dragon"?(o.phase===2?[o.active,(o.active+1)%3]:[o.active]):[];}
export function windWall(s){const o=objectiveState(s);return o&&s.boss.id==="manta"?sides[o.active]:null;}
const firstWall=p=>p?.bankPoints?.length?(p.bankPoints[0].x<180?"left":"right"):null;
export function windPierces(s,path){const o=objectiveState(s);return !!o&&s.boss.id==="manta"&&!!path&&(path.ammo==="pierce"||path.banks>0&&(o.phase===1||path.banks>=2||firstWall(path)===windWall(s)));}
// The same read-only rule is called from shot forecast and real strike. We
// only remove ordinary armor protection, never force an additional hit.
export function objectiveProtection(s,b,path,base){
 const o=objectiveState(s);if(!o||!b?.guardRole)return base;
 if(path?.ammo==="pierce")return false;
 switch(b.guardRole){
  case "furnace":return liveNode(s,"vent",b.guardBand)?base:false;
  case "weak":return o.opened.includes(b.guardBand)||!liveNode(s,"shell",b.guardBand)?false:base;
  case "wind":return windPierces(s,path)?false:base;
  case "frost":return threatenedBands(s).includes(b.guardBand)?base:false;
  case "gear":case "image":return b.guardBand===o.active?false:base;
  case "barrier":return b.color===o.palette[o.active]&&path?.color===b.color?false:base;
  default:return base;
 }
}
export function objectiveAfterShot(s,result){
 const o=objectiveState(s);if(!o)return null;
 const id=s.boss.id,phase=o.phase,removed=result.removed||[],broken=removed.filter(b=>b.goal==="seals"&&b.guardRole);
 const gone=role=>broken.filter(b=>b.guardRole===role);
 let event=null;
 if(id==="forge"){const n=gone("vent").length;if(n){o.heat=Math.max(0,o.heat-2*n);o.disabled+=n;event=n+" cooling vent"+(n===1?"":"s")+" opened";}else if(!result.wardDamage)o.heat=Math.min(3,o.heat+1);}
 if(id==="thorn"||id==="roc"){const role=id==="thorn"?"root":"pylon",n=gone(role).length;if(n){o.disabled+=n;event=n+(id==="thorn"?" root anchor":" lightning pylon")+(n===1?" severed":"s severed");}}
 if(id==="slime"){for(const group of unique([...gone("shell").map(b=>b.guardBand),...wards(s).filter(b=>b.guardRole==="shell"&&b.type!==(phase===2?"chain":"armor")).map(b=>b.guardBand)])){if(!o.opened.includes(group)){o.opened.push(group);event="Shell cracked · weak jewels exposed";}}}
 if(id==="snow"){for(const b of roles(s,"ice")){if(b.type==="ice")continue;if(!b.guardThawUntil){b.guardThawUntil=s.totalShots+(phase===2?1:2);event="Ice thawed · finish the match";}else if(s.totalShots>=b.guardThawUntil&&!b.guardRefrozen){b.type="ice";b.guardRefrozen=true;event="Ice refroze · next thaw stays open";}}}
 if(id==="golem"||id==="mirror"){const available=unique(wards(s).map(b=>b.guardBand)).sort();const rotate=phase===2||id==="golem"&&broken.some(b=>b.guardBand===o.active)||id==="mirror"&&result.matched>0;if(available.length&&(rotate||!available.includes(o.active))){const before=o.active;o.active=next(available,o.active);if(before!==o.active&&!event)event=id==="golem"?"Next gear group exposed":"Mirror image shifted";}}
 if(id==="sorcerer"){const available=unique(wards(s).map(b=>o.palette.indexOf(b.color)).filter(i=>i>=0)).sort((a,b)=>a-b);if(available.length&&(phase===2||broken.length||!available.includes(o.active)))o.active=next(available,o.active);}
 if(id==="manta"&&phase===2)o.active=1-o.active;
 if(event)result.guardianObjective={id,event};
 return event;
}
export function objectiveAfterCounter(s){const o=objectiveState(s);if(!o)return;if(s.boss.id==="forge")o.heat=Math.max(0,o.heat-1);if(s.boss.id==="dragon")o.active=(o.active+1)%3;}
export function objectiveAttack(s,defaultTargets){
 const o=objectiveState(s);if(!o)return null;
 const id=s.boss.id,phase=o.phase;
 const pool=ordered(cells(s).filter(b=>!b.goal&&b.type==="normal"));
 const targetsIn=groups=>pool.filter(b=>groups.includes(band(b)));
 switch(id){
  case "thorn":return {kind:"grow",targets:roles(s,"root"),count:roles(s,"root").length*(phase===2?2:1)};
  case "forge":{const active=unique(roles(s,"vent").map(b=>b.guardBand)),targets=targetsIn(active).slice(0,Math.min(4,active.length+(o.heat>=2?1:0)));return {kind:"coat",targets,type:"armor",relief:active.length?0:10};}
  case "roc":{const active=unique(roles(s,"pylon").map(b=>b.guardBand)),groups=phase===2?unique(active.flatMap(i=>[i,(i+1)%3])):active;return {kind:"coat",targets:targetsIn(groups).slice(0,Math.min(4,active.length*(phase===2?2:1))),type:"charge",relief:active.length?0:10};}
  case "dragon":return {kind:"coat",targets:targetsIn(threatenedBands(s)).slice(0,phase===2?4:2),type:"ice",rotate:true};
  default:return null;
 }
}
export function objectiveMarker(s,b){const o=objectiveState(s);if(!o||!b.guardRole)return null;switch(b.guardRole){
 case "vent":return {glyph:"V",open:true};
 case "root":return {glyph:"R",open:true};
 case "pylon":return {glyph:"P",open:true};
 case "furnace":return {glyph:liveNode(s,"vent",b.guardBand)?"F":"O",open:!liveNode(s,"vent",b.guardBand)};
 case "shell":return {glyph:b.type==="chain"?"2":b.type==="armor"?"1":"O",open:!["armor","chain"].includes(b.type)};
 case "weak":return {glyph:o.opened.includes(b.guardBand)?"O":"A",open:o.opened.includes(b.guardBand)};
 case "ice":return {glyph:b.type==="ice"?"I":b.guardRefrozen?"O":String(Math.max(0,(b.guardThawUntil||s.totalShots+1)-s.totalShots)),open:b.type!=="ice"};
 case "frost":return {glyph:threatenedBands(s).includes(b.guardBand)?"F":"O",open:!threatenedBands(s).includes(b.guardBand)};
 case "gear":return {glyph:b.guardBand===o.active?"O":"G",open:b.guardBand===o.active};
 case "wind":return {glyph:"W",open:b.type==="normal"};
 case "image":return {glyph:b.guardBand===o.active?"O":"M",open:b.guardBand===o.active};
 case "barrier":return {glyph:b.color===o.palette[o.active]?"O":"C",open:b.color===o.palette[o.active]};
 default:return null;
 }}
export function objectiveView(s){
 const o=objectiveState(s);if(!o)return null;const id=s.boss.id,d=guardianObjectives[id],remaining=wards(s).length;
 let summary=d.title,detail=d.phases[o.phase-1];
 switch(id){
  case "thorn":summary="Roots "+roles(s,"root").length+" · wards "+remaining;break;
  case "slime":summary="Shells "+roles(s,"shell").filter(b=>["chain","armor"].includes(b.type)).length+" · wards "+remaining;break;
  case "snow":summary="Frozen "+roles(s,"ice").filter(b=>b.type==="ice").length+" · jewels "+remaining;break;
  case "dragon":summary="Frost "+threatenedBands(s).map(i=>labels[i]).join(" + ")+" · "+remaining+" left";break;
  case "forge":summary="Vents "+roles(s,"vent").length+" · heat "+o.heat+"/3 · "+remaining+" left";break;
  case "golem":summary="Open gear: "+labels[o.active]+" · "+remaining+" left";break;
  case "manta":summary=(o.phase===2?"Bank "+windWall(s)+" wall":"Bank to pierce")+" · "+remaining+" left";break;
  case "roc":summary="Pylons "+roles(s,"pylon").length+" · "+remaining+" left";break;
  case "mirror":summary="Open image: "+sides[o.active]+" · "+remaining+" left";break;
  case "sorcerer":summary="Open: "+textColor(o.palette[o.active])+" · "+remaining+" left";break;
 }
 return {title:d.title,summary,detail,remaining};
}
