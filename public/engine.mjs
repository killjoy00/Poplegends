// Deterministic simulation, shared across both mobile targets.
const E=(function engine(){
 const W=360,H=620,R=20,ROW=Math.sqrt(3)*R,OX=180,OY=568,DANGER=515,COLORS=["rose","gold","mint","sky","violet"];
 const abilities=[
 {id:"fire",name:"Ember Burst",desc:"Matches strike two adjacent bubbles per rank."},
 {id:"storm",name:"Chain Spark",desc:"Matches strike additional same-color bubbles."},
 {id:"frost",name:"Frost Ward",desc:"Extra shots before every descent.",max:4},
 {id:"bank",name:"Ricochet Rune",desc:"Bank-shot matches strike extra bubbles and score more."},
 {id:"treasure",name:"Golden Cascade",desc:"Dropped clusters earn extra points."},
 {id:"focus",name:"Match Mastery",desc:"Successful matches earn extra points."},
 {id:"void",name:"Void Pulse",desc:"Large matches strike nearby bubbles beyond the cluster."},
 {id:"combo",name:"Combo Bloom",desc:"Every third consecutive match strikes additional bubbles."},
 {id:"shell",name:"Shell Breaker",desc:"Strikes break armor and ice immediately.",max:1},
 {id:"anchor",name:"Sky Lift",desc:"Dropping four or more bubbles lifts the board."},
 {id:"wild",name:"Prism Shot",desc:"Every few shots, your ammunition adapts to the contact color.",max:4},
 {id:"familiar",name:"Familiar",desc:"Every third match strikes additional lowest bubbles."},
 {id:"inferno",name:"Inferno",desc:"Ember bursts spread outward through a second ring.",max:1,requires:{fire:3}},
 {id:"tempest",name:"Tempest",desc:"Lightning strikes additional colors.",max:1,requires:{storm:3}},
 {id:"firestorm",name:"Firestorm",desc:"Fire and lightning combine to strike a wide area.",max:1,requires:{fire:2,storm:2}},
 {id:"glacier",name:"Glacier",desc:"Ice and board control lift the board on large matches.",max:1,requires:{frost:2,anchor:2}},
 {id:"starfall",name:"Starfall",desc:"Bank-shot combos rain down on the lowest bubbles.",max:1,requires:{bank:2,combo:2}},
 {id:"eclipse",name:"Eclipse",desc:"Large matches and familiars consume extra clusters.",max:1,requires:{void:2,familiar:2}}
 ];
 const heroes=[
 {id:"ember",name:"Ember",ability:"fire",desc:"Explosive matches",cost:0},
 {id:"lumi",name:"Lumi",ability:"frost",desc:"More time to aim",cost:0},
 {id:"volt",name:"Volt",ability:"storm",desc:"Chain lightning",cost:0},
 {id:"pip",name:"Pip",ability:"bank",desc:"Bank-shot specialist",cost:30},
 {id:"moss",name:"Moss",ability:"familiar",desc:"Helpful companion",cost:45},
 {id:"nyx",name:"Nyx",ability:"void",desc:"Powerful large matches",cost:60}
 ];
 const worlds=[
 {id:"bloomwood",name:"Bloomwood",boss:"Slime King",attack:"Coats a bubble in sticky armor",kind:"armor",colors:3},
 {id:"frostpeak",name:"Frostpeak",boss:"Frost Dragon",attack:"Freezes two bubbles",kind:"ice",colors:4},
 {id:"cinderforge",name:"Cinderforge",boss:"Clockwork Golem",attack:"Reinforces two bubbles with armor",kind:"armor",colors:4},
 {id:"storm-isles",name:"Storm Isles",boss:"Thunder Roc",attack:"Charges a bubble and advances the board",kind:"charge",colors:5},
 {id:"void-citadel",name:"Void Citadel",boss:"Void Sorcerer",attack:"Changes the colors of three bubbles",kind:"shift",colors:5}
 ];
 const specials={armor:"Armor absorbs one strike",ice:"Ice absorbs one strike",bomb:"Blast clears nearby bubbles",charge:"Lightning strikes matching colors",coin:"Gold bonus on removal"};
 function rand(s){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296;}
 const key=(r,c)=>r+":"+c;
 const valid=(r,c)=>Number.isInteger(r)&&Number.isInteger(c)&&r>=0&&r<18&&c>=0&&c<9-r%2;
 const center=(r,c,offset=0)=>({x:R+c*2*R+(r%2)*R,y:32+r*ROW+offset});
 function neighbors(r,c){const d=r%2?1:-1;return [[r,c-1],[r,c+1],[r-1,c],[r-1,c+d],[r+1,c],[r+1,c+d]].filter(([a,b])=>valid(a,b));}
 function cells(s){return Object.values(s.board);}
 function rank(s,k){return s.build[k]||0;}
 function worldOf(s){return worlds[s.mode==="popocalypse"?Math.floor((s.wave-1)/5)%worlds.length:s.world]||worlds[0];}
 function color(s){
  const counts={};for(const b of cells(s)){const edge=neighbors(b.r,b.c).some(([a,c])=>!s.board[key(a,c)]&&a>=b.r);counts[b.color]=(counts[b.color]||0)+(edge?3:1);}
  const entries=Object.entries(counts);if(!entries.length)return COLORS[0];
  let n=rand(s)*entries.reduce((t,[,v])=>t+v,0);for(const [c,v] of entries){n-=v;if(n<0)return c;}return entries.at(-1)[0];
 }
 function limit(s){const base=s.mode==="popocalypse"?Math.max(2,6-Math.floor((s.wave-1)/5)):Math.max(3,6-Math.floor(s.world/2));return base+Math.min(4,rank(s,"frost"));}
 function bossPeriod(s){return Math.max(3,5-Math.floor(s.wave/15));}
 function fill(s){
  s.board={};s.offset=0;s.shots=0;s.streak=0;s.encounterShots=0;s.last=null;s.phase="play";s.offers=[];
  const world=worldOf(s),boss=s.wave%5===0,idx=worlds.indexOf(world),rows=Math.min(10,4+Math.floor((s.wave-1)/3)+Math.floor(idx/2)+(boss?1:0)),palette=COLORS.slice(0,world.colors);
  s.boss=boss?{name:world.boss,attack:world.attack,kind:world.kind,countdown:bossPeriod(s),attacks:0}:null;
  for(let r=0;r<rows;r++)for(let c=0;c<9-r%2;c++){
   if(r===rows-1&&rand(s)<.18)continue;
   const adj=neighbors(r,c).map(([a,b])=>s.board[key(a,b)]).filter(Boolean);
   const v=adj.length&&rand(s)<.57?adj[Math.floor(rand(s)*adj.length)].color:palette[Math.floor(rand(s)*palette.length)];
   let type="normal";const roll=rand(s);
   if(s.wave>1||idx>0){if(roll<.04)type="bomb";else if(roll<.075)type="coin";else if(roll<.105)type="charge";else if(roll<(boss?.25:.15))type=world.kind==="ice"?"ice":"armor";}
   s.board[key(r,c)]={r,c,color:v,type};
  }
  if(boss){const b=cells(s).at(-1);if(b)b.type=world.kind==="ice"?"ice":"armor";}
  s.current=color(s);s.next=color(s);
 }
 function start(seed,mode="expedition",hero="ember",mastery=0,world=0){
  if(!["expedition","popocalypse"].includes(mode))throw Error("Unknown mode");
  const h=heroes.find(x=>x.id===hero)||heroes[0],w=Math.max(0,Math.min(4,Math.floor(world)||0));
  const s={version:2,rng:Number(seed)>>>0,mode,hero:h.id,world:w,wave:1,score:0,shots:0,totalShots:0,clears:0,streak:0,bestCombo:0,bossWins:0,build:{[h.ability]:1},phase:"play",offers:[],mastery:Math.max(0,Math.min(3,Math.floor(mastery)||0)),last:null};
  if(s.mastery)s.build.focus=s.mastery;fill(s);return s;
 }
 function migrate(s){if(!s||![1,2].includes(s.version)||!s.board||!s.build)return null;if(s.version===1){s.version=2;s.world=0;s.boss=null;s.bossWins=0;s.encounterShots=0;for(const b of cells(s))b.type="normal";}return s;}
 function direction(x,y){const dx=x-OX,dy=Math.min(-70,y-OY),len=Math.hypot(dx,dy);return {dx:dx/len,dy:dy/len};}
 function trace(s,x,y){
  const v=direction(x,y);let px=OX,py=OY,dx=v.dx,dy=v.dy,banks=0;const points=[{x:px,y:py}],all=cells(s).map(b=>({...b,...center(b.r,b.c,s.offset)}));let contact=null,ceiling=false;
  for(let i=0;i<1600;i++){
   px+=dx*2.5;py+=dy*2.5;if(px<R){px=2*R-px;dx=Math.abs(dx);banks++;}if(px>W-R){px=2*(W-R)-px;dx=-Math.abs(dx);banks++;}
   points.push({x:px,y:py});const hits=all.filter(b=>Math.hypot(px-b.x,py-b.y)<=2*R);
   if(hits.length){hits.sort((a,b)=>Math.hypot(px-a.x,py-a.y)-Math.hypot(px-b.x,py-b.y));contact=hits[0];break;}
   if(py<=32+s.offset){ceiling=true;break;}
  }
  const candidates=contact?neighbors(contact.r,contact.c):ceiling?Array.from({length:9},(_,i)=>[0,i]):[];
  const open=candidates.filter(([r,c])=>!s.board[key(r,c)]).sort(([r,c],[a,b])=>{const p=center(r,c,s.offset),q=center(a,b,s.offset);return Math.hypot(p.x-px,p.y-py)-Math.hypot(q.x-px,q.y-py);});
  const wild=rank(s,"wild")>0&&(s.totalShots+1)%Math.max(2,6-rank(s,"wild"))===0;
  return {points,banks,slot:open[0]||null,color:wild&&contact?contact.color:s.current,wild};
 }
 function component(s,starts,predicate){const seen=new Set(),q=[...starts];while(q.length){const k=q.pop();if(seen.has(k)||!s.board[k]||!predicate(s.board[k]))continue;seen.add(k);const b=s.board[k];for(const [r,c] of neighbors(b.r,b.c))q.push(key(r,c));}return seen;}
 function eligible(s,a){return rank(s,a.id)<(a.max||5)&&Object.entries(a.requires||{}).every(([k,v])=>rank(s,k)>=v);}
 function draft(s){const pool=abilities.filter(a=>eligible(s,a)).map(a=>a.id);s.offers=[];const evo=pool.filter(k=>abilities.find(a=>a.id===k).requires);
  if(evo.length){const k=evo[Math.floor(rand(s)*evo.length)];s.offers.push(k);pool.splice(pool.indexOf(k),1);}
  while(pool.length&&s.offers.length<3)s.offers.push(pool.splice(Math.floor(rand(s)*pool.length),1)[0]);
  if(s.offers.length)s.phase="draft";else{s.wave++;fill(s);}
 }
 function choose(s,id){if(s.phase!=="draft"||!s.offers.includes(id))return false;const a=abilities.find(a=>a.id===id);if(!a||!eligible(s,a))return false;s.build[id]=rank(s,id)+1;s.wave++;fill(s);return true;}
 function swap(s){if(s.phase!=="play")return false;[s.current,s.next]=[s.next,s.current];return true;}
 function adjacentKeys(s,list){const out=new Set();for(const k of list){const b=s.board[k];if(b)for(const [a,c] of neighbors(b.r,b.c)){const j=key(a,c);if(s.board[j])out.add(j);}}return [...out];}
 function bossAttack(s){if(!s.boss)return "";s.boss.countdown--;if(s.boss.countdown>0)return "";s.boss.countdown=bossPeriod(s);s.boss.attacks++;
  const candidates=cells(s).filter(b=>!b.type||b.type==="normal").sort((a,b)=>b.r-a.r||a.c-b.c),kind=s.boss.kind;
  const count=kind==="shift"?3:kind==="ice"||worldOf(s).id==="cinderforge"?2:1;
  for(let i=0;i<count&&candidates.length;i++){const b=candidates.splice(Math.floor(rand(s)*Math.min(8,candidates.length)),1)[0];if(kind==="shift"){const p=COLORS.slice(0,worldOf(s).colors);b.color=p[(p.indexOf(b.color)+1)%p.length];}else b.type=kind;}
  if(kind==="charge")s.offset+=12;
  return s.boss.attack;
 }
 function shoot(s,x,y){
  if(s.phase!=="play"||!Number.isFinite(x)||!Number.isFinite(y))return null;
  const path=trace(s,x,y);s.totalShots++;s.encounterShots++;s.shots++;
  if(!path.slot){s.phase="lost";s.last={matched:0,dropped:0,points:0,banks:path.banks,removed:[],cracked:0};return s.last;}
  const [r,c]=path.slot,k=key(r,c),v=path.color;s.board[k]={r,c,color:v,type:"normal"};
  const cluster=component(s,[k],b=>b.color===v);let matched=0,dropped=0,extra=0,points=0,cracked=0,bonus=0;const removed=[],gone=new Set(),struck=new Set(),queue=[];
  if(cluster.size>=3){
   s.streak++;s.bestCombo=Math.max(s.bestCombo,s.streak);
   function strike(j){const b=s.board[j];if(!b||gone.has(j)||struck.has(j))return;struck.add(j);
    if((b.type==="armor"||b.type==="ice")&&!rank(s,"shell")){b.type="normal";cracked++;return;}
    gone.add(j);queue.push(j);
   }
   function target(list,n){for(const j of list.filter(j=>!struck.has(j)).slice(0,n))strike(j);}
   for(const j of cluster)strike(j);matched=gone.size;
   const around=adjacentKeys(s,cluster);target(around,rank(s,"fire")*2);
   const same=cells(s).filter(b=>b.color===v).sort((a,b)=>Math.hypot(a.r-r,a.c-c)-Math.hypot(b.r-r,b.c-c)).map(b=>key(b.r,b.c));target(same,rank(s,"storm"));
   const low=cells(s).sort((a,b)=>b.r-a.r||a.c-b.c).map(b=>key(b.r,b.c));
   if(path.banks)target(around,rank(s,"bank"));
   if(cluster.size>=5)target(adjacentKeys(s,around),rank(s,"void")*2+rank(s,"eclipse")*4);
   if(s.streak%3===0)target(low,rank(s,"combo")+rank(s,"familiar")*2);
   if(rank(s,"inferno"))target(adjacentKeys(s,around),6);
   if(rank(s,"tempest"))target(low,4);
   if(rank(s,"firestorm"))target(adjacentKeys(s,[...gone]),7);
   if(rank(s,"starfall")&&path.banks)target(low,5);
   // A board cell is struck at most once per shot; special reactions are bounded by board size.
   for(let i=0;i<queue.length;i++){const j=queue[i],b=s.board[j];
    if(b.type==="bomb")target(adjacentKeys(s,[j]),6);
    if(b.type==="charge")target(cells(s).filter(t=>t.color===b.color).map(t=>key(t.r,t.c)),3);
    if(b.type==="coin")bonus+=35;
   }
   extra=gone.size-matched;
   for(const j of gone){removed.push({...s.board[j],offset:s.offset,fall:false});delete s.board[j];}
   const anchored=component(s,cells(s).filter(b=>b.r===0).map(b=>key(b.r,b.c)),()=>true);
   for(const j of Object.keys(s.board))if(!anchored.has(j)){removed.push({...s.board[j],offset:s.offset,fall:true});if(s.board[j].type==="coin")bonus+=35;delete s.board[j];dropped++;}
   if(dropped>=4)s.offset=Math.max(0,s.offset-rank(s,"anchor")*8);
   if(rank(s,"glacier")&&cluster.size>=5)s.offset=Math.max(0,s.offset-18);
   points=(matched+extra)*10+dropped*(20+rank(s,"treasure")*5)+s.streak*5+matched*rank(s,"focus")*3+(path.banks?rank(s,"bank")*25:0)+bonus+cracked*3;
   s.score+=points;s.clears+=matched+extra+dropped;
  }else s.streak=0;
  s.last={matched,dropped,extra,points,banks:path.banks,cracked,removed,attack:""};
  if(!cells(s).length){
   if(s.boss){s.bossWins++;s.score+=250;s.last.bossDefeated=true;}
   s.score+=100*s.wave;
   const result=s.last;
   if(s.mode==="expedition"&&s.wave>=5)s.phase="won";else draft(s);
   return result;
  }
  if(s.shots>=limit(s)){s.shots=0;s.offset+=Math.min(64,18+Math.floor(s.wave/3)*2+worlds.indexOf(worldOf(s))*2);}
  s.last.attack=bossAttack(s);
  if(cells(s).some(b=>center(b.r,b.c,s.offset).y+R>=DANGER)){s.phase="lost";return s.last;}
  const available=new Set(cells(s).map(b=>b.color));s.current=available.has(s.next)?s.next:color(s);s.next=color(s);return s.last;
 }
 function reward(s){return Math.max(1,Math.floor(s.score/180)+(s.wave-1)*3+(s.phase==="won"?15:0)+s.bossWins*5);}
 return {W,H,R,ROW,OX,OY,DANGER,COLORS,abilities,heroes,worlds,specials,key,center,neighbors,start,migrate,worldOf,trace,shoot,swap,choose,limit,reward,eligible};
})();
export const {W,H,R,ROW,OX,OY,DANGER,COLORS,abilities,heroes,worlds,specials,key,center,neighbors,start,migrate,worldOf,trace,shoot,swap,choose,limit,reward,eligible}=E;
