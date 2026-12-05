// Pure deterministic simulation, shared by native wrappers and tests.
const E=(function engine(){
 const W=360,H=620,R=20,ROW=Math.sqrt(3)*R,OX=180,OY=568,DANGER=515, COLORS=["rose","gold","mint","sky","violet"];
 const abilities=[
 {id:"fire",name:"Ember Burst",desc:"Matches destroy extra adjacent bubbles."},
 {id:"storm",name:"Chain Spark",desc:"Matches strike extra bubbles of the same color."},
 {id:"frost",name:"Frost Ward",desc:"Gain an extra shot before the board descends."},
 {id:"bank",name:"Ricochet Rune",desc:"Bank-shot clears award extra points."},
 {id:"treasure",name:"Golden Cascade",desc:"Dropped clusters earn additional points."},
 {id:"focus",name:"Match Mastery",desc:"Successful matches earn more points."}
 ];
 const heroes=[{id:"ember",name:"Ember",ability:"fire"},{id:"lumi",name:"Lumi",ability:"frost"},{id:"volt",name:"Volt",ability:"storm"}];
 function rand(s){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296;}
 const key=(r,c)=>r+":"+c;
 const valid=(r,c)=>Number.isInteger(r)&&Number.isInteger(c)&&r>=0&&r<18&&c>=0&&c<9-(r%2);
 const center=(r,c,offset=0)=>({x:R+c*2*R+(r%2)*R,y:32+r*ROW+offset});
 function neighbors(r,c){const d=r%2?1:-1;return [[r,c-1],[r,c+1],[r-1,c],[r-1,c+d],[r+1,c],[r+1,c+d]].filter(([a,b])=>valid(a,b));}
 function cells(s){return Object.values(s.board);}
 function color(s){const a=[...new Set(cells(s).map(b=>b.color))];return (a.length?a:COLORS)[Math.floor(rand(s)*(a.length||COLORS.length))];}
 function rank(s,k){return s.build[k]||0;}
 function limit(s){return Math.max(3,6-Math.floor((s.wave-1)/4))+rank(s,"frost");}
 function fill(s){
  s.board={};s.offset=0;s.shots=0;s.streak=0;
  const rows=Math.min(7,4+Math.floor((s.wave-1)/3)), palette=COLORS.slice(0,Math.min(5,3+Math.floor(s.wave/3)));
  for(let r=0;r<rows;r++)for(let c=0;c<9-r%2;c++){
   if(r===rows-1&&rand(s)<.18)continue;
   const adj=neighbors(r,c).map(([a,b])=>s.board[key(a,b)]).filter(Boolean);
   const v=adj.length&&rand(s)<.56?adj[Math.floor(rand(s)*adj.length)].color:palette[Math.floor(rand(s)*palette.length)];
   s.board[key(r,c)]={r,c,color:v};
  }
  s.current=color(s);s.next=color(s);s.phase="play";s.offers=[];s.last=null;
 }
 function start(seed,mode="expedition",hero="ember",mastery=0){
  if(!["expedition","popocalypse"].includes(mode))throw Error("Unknown mode");
  const h=heroes.find(x=>x.id===hero)||heroes[0];
  const s={version:1,rng:Number(seed)>>>0,mode,hero:h.id,wave:1,score:0,shots:0,totalShots:0,clears:0,streak:0,bestCombo:0,build:{[h.ability]:1},phase:"play",offers:[],mastery:Math.max(0,Math.min(3,Math.floor(mastery)||0)),last:null};
  if(s.mastery)s.build.focus=s.mastery;
  fill(s);return s;
 }
 function direction(x,y){let dx=x-OX,dy=Math.min(-70,y-OY);const len=Math.hypot(dx,dy);return {dx:dx/len,dy:dy/len};}
 function trace(s,x,y){
  const v=direction(x,y);let px=OX,py=OY,dx=v.dx,dy=v.dy,banks=0;const points=[{x:px,y:py}],all=cells(s).map(b=>({...b,...center(b.r,b.c,s.offset)}));let contact=null,ceiling=false;
  for(let i=0;i<1600;i++){
   px+=dx*2.5;py+=dy*2.5;
   if(px<R){px=2*R-px;dx=Math.abs(dx);banks++;}
   if(px>W-R){px=2*(W-R)-px;dx=-Math.abs(dx);banks++;}
   points.push({x:px,y:py});
   const hits=all.filter(b=>Math.hypot(px-b.x,py-b.y)<=2*R);
   if(hits.length){hits.sort((a,b)=>Math.hypot(px-a.x,py-a.y)-Math.hypot(px-b.x,py-b.y));contact=hits[0];break;}
   if(py<=32+s.offset){ceiling=true;break;}
  }
  const candidates=contact?neighbors(contact.r,contact.c):ceiling?Array.from({length:9},(_,i)=>[0,i]):[];
  const open=candidates.filter(([r,c])=>!s.board[key(r,c)]).sort(([r,c],[a,b])=>{const p=center(r,c,s.offset),q=center(a,b,s.offset);return Math.hypot(p.x-px,p.y-py)-Math.hypot(q.x-px,q.y-py);});
  return {points,banks,slot:open[0]||null};
 }
 function component(s,starts,predicate){const seen=new Set(),q=[...starts];while(q.length){const k=q.pop();if(seen.has(k)||!s.board[k]||!predicate(s.board[k]))continue;seen.add(k);const b=s.board[k];for(const [r,c] of neighbors(b.r,b.c))q.push(key(r,c));}return seen;}
 function draft(s){const pool=abilities.filter(a=>rank(s,a.id)<5).map(a=>a.id);s.offers=[];while(pool.length&&s.offers.length<3)s.offers.push(pool.splice(Math.floor(rand(s)*pool.length),1)[0]);if(s.offers.length){s.phase="draft";}else{s.wave++;fill(s);}}
 function choose(s,id){if(s.phase!=="draft"||!s.offers.includes(id))return false;s.build[id]=rank(s,id)+1;s.wave++;fill(s);return true;}
 function swap(s){if(s.phase!=="play")return false;[s.current,s.next]=[s.next,s.current];return true;}
 function shoot(s,x,y){
  if(s.phase!=="play"||!Number.isFinite(x)||!Number.isFinite(y))return null;
  const path=trace(s,x,y);s.totalShots++;s.shots++;
  if(!path.slot){s.phase="lost";s.last={matched:0,dropped:0,points:0,banks:path.banks};return s.last;}
  const [r,c]=path.slot,k=key(r,c),v=s.current;s.board[k]={r,c,color:v};
  const cluster=component(s,[k],b=>b.color===v);let matched=0,dropped=0,extra=0,points=0;
  if(cluster.size>=3){
   matched=cluster.size;s.streak++;s.bestCombo=Math.max(s.bestCombo,s.streak);
   const gone=new Set(cluster),around=new Set();
   for(const j of cluster){const b=s.board[j];for(const [a,z] of neighbors(b.r,b.c)){const n=key(a,z);if(s.board[n]&&!gone.has(n))around.add(n);}}
   for(const n of [...around].slice(0,rank(s,"fire")*2))gone.add(n);
   const sparks=cells(s).filter(b=>b.color===v&&!gone.has(key(b.r,b.c))).sort((a,b)=>Math.hypot(a.r-r,a.c-c)-Math.hypot(b.r-r,b.c-c));
   for(const b of sparks.slice(0,rank(s,"storm")))gone.add(key(b.r,b.c));
   extra=gone.size-matched;for(const j of gone)delete s.board[j];
   const anchored=component(s,cells(s).filter(b=>b.r===0).map(b=>key(b.r,b.c)),()=>true);
   for(const j of Object.keys(s.board))if(!anchored.has(j)){delete s.board[j];dropped++;}
   points=(matched+extra)*10+dropped*(20+rank(s,"treasure")*5)+s.streak*5+matched*rank(s,"focus")*3+(path.banks?rank(s,"bank")*25:0);
   s.score+=points;s.clears+=matched+extra+dropped;
  }else{s.streak=0;}
  s.last={matched,dropped,extra,points,banks:path.banks};
  if(!cells(s).length){s.score+=100*s.wave;if(s.mode==="expedition"&&s.wave>=5)s.phase="won";else draft(s);return s.last;}
  if(s.shots>=limit(s)){s.shots=0;s.offset+=Math.min(42,18+Math.floor(s.wave/3)*2);}
  if(cells(s).some(b=>center(b.r,b.c,s.offset).y+R>=DANGER)){s.phase="lost";return s.last;}
  const available=new Set(cells(s).map(b=>b.color));s.current=available.has(s.next)?s.next:color(s);s.next=color(s);
  return s.last;
 }
 function reward(s){return Math.max(1,Math.floor(s.score/180)+(s.wave-1)*3+(s.phase==="won"?15:0));}
 return {W,H,R,ROW,OX,OY,DANGER,COLORS,abilities,heroes,key,center,neighbors,start,trace,shoot,swap,choose,limit,reward};
})();
export const {W,H,R,ROW,OX,OY,DANGER,COLORS,abilities,heroes,key,center,neighbors,start,trace,shoot,swap,choose,limit,reward}=E;
