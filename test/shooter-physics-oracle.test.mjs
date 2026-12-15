import test from "node:test";
import assert from "node:assert/strict";
import {shoot, start, trace} from "../public/engine.mjs";

// Ordinary, static-board geometry. Expected paths use a reflected infinite
// strip and bracketed circle entry, never the production trajectory code.
// This is not coverage of portals, moving boards, power-ups, or animation.
// Default: bounded CI sample. Full: POP_PHYSICS_FULL=1 node --test test/shooter-physics-oracle.test.mjs
const minX=20, maxX=340, width=maxX-minX, ox=180, oy=568, spacing=20*Math.sqrt(3);
const lattice=Array.from({length:18},(_,r)=>Array.from({length:9-r%2},(_,c)=>({r,c,x:20+40*c+20*(r%2),y:32+r*spacing}))).flat();
const key=({r,c})=>r+':'+c;
const hypot=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function oracle(state,aim) {
 const occupied=new Set(Object.values(state.board).map(key));
 const nodes=lattice.map(n=>({...n,y:n.y+state.offset}));
 const bubbles=nodes.filter(n=>occupied.has(key(n)));
 const slope=(aim.x-ox)/Math.max(70,oy-aim.y);
 const end=oy-32-state.offset, u0=ox-minX;
 const uEnd=u0+slope*end, dr=Math.min(u0,uEnd),ur=Math.max(u0,uEnd);
 const at=d=>({x:minX+width-Math.abs(((u0+slope*d)%(2*width)+2*width)%(2*width)-width),y:oy-d});
 // Tile mirror images of the stationary circles onto an infinite strip; intersect once without reflecting or tracing production segments.
 const contactCandidates=[];
 for(const b of bubbles){
  const uy=oy-b.y, a=b.x-minX;
  const image0=Math.floor((dr-40)/(2*width))-1, image1=Math.ceil((ur+40)/(2*width))+1;
  for(let j=image0;j<=image1;j++)for(const mirror of [-1,1]){
   const ux=2*j*width+mirror*a;
   if(ux<dr-40||ux>ur+40)continue;
   const near=((ux-u0)*slope+uy)/(1+slope*slope);
   if(near<0)continue;
   const closest=Math.min(end,near);
   const signed=d=>(u0+slope*d-ux)**2+(d-uy)**2-1600;
   if(signed(closest)>1e-8||signed(0)<-1e-7)continue;
   // Distance decreases monotonically up to closest approach. Bracket entry independently by bisection.
   let first=closest;
   if(signed(closest)<0){let lo=0,hi=closest;
    for(let it=0;it<55;it++){const mid=(lo+hi)/2;if(signed(mid)>0)lo=mid;else hi=mid;}
    first=hi;
   }
   contactCandidates.push({b,d:first,grazing:Math.abs(signed(closest))<=1e-8});
  }
 }
 contactCandidates.sort((a,b)=>a.d-b.d);
 const depth=contactCandidates[0]?.d??end;
 const hit=at(depth);
 const simultaneous=[...new Map(contactCandidates.filter(c=>Math.abs(c.d-depth)<1e-6).map(c=>[key(c.b),c.b])).values()].sort((a,b)=>a.r-b.r||a.c-b.c);
 const touching=simultaneous.length?bubbles.filter(b=>hypot(b,hit)<=40.02):[];
 // Determine hex neighbors by center-to-center distance, independently of production grid helpers.
 const seats=nodes.filter(n=>!occupied.has(key(n))&&(simultaneous.length?touching.some(b=>Math.abs(hypot(n,b)-40)<1e-7):n.r===0)).map(n=>({n,d:hypot(n,hit)})).filter(x=>x.d<=44+1e-9).sort((a,b)=>Math.abs(a.d-b.d)<1e-9?a.n.r-b.n.r||a.n.c-b.n.c:a.d-b.d);
 const banks=[];
 if(slope){
  for(let i=Math.floor(dr/width)-1;i<=Math.ceil(ur/width)+1;i++){
   const d=(i*width-u0)/slope;
   if(d>0&&d<depth-1e-7)banks.push({x:i%2?340:20,y:oy-d,d});
  }
  banks.sort((a,b)=>a.d-b.d);
 }
 return {contact:simultaneous[0]?key(simultaneous[0]):null,simultaneous:simultaneous.map(key),slot:seats[0]?key(seats[0].n):null,hit,banks};
}
function board(points){return Object.fromEntries(points.map(([r,c])=>[r+':'+c,{r,c,color:'gold',type:'normal'}]));}

function compare(state,aim,label){
 const expected=oracle(state,aim);
 const actual=trace(state,aim.x,aim.y);
 assert.equal(actual.contact?key(actual.contact):null,expected.contact,label+" contact");
 assert.equal(actual.slot?.join(":")??null,expected.slot,label+" attachment");
 assert.equal(actual.banks,expected.banks.length,label+" bank count");
 assert.equal(actual.bankPoints.length,expected.banks.length,label+" bank point count");
 assert.ok(hypot(actual.points.at(-1),expected.hit)<1e-5,label+" endpoint");
 for(const [i,p] of expected.banks.entries()){
  assert.ok(hypot(actual.bankPoints[i],p)<1e-5,label+" bank coordinate "+i);
 }
 return expected;
}
const ordinary=(points,offset=0)=>({board:board(points),offset,build:{},current:"mint",totalShots:0});
const full=process.env.POP_PHYSICS_FULL==="1";
const aims=full?[
 ...[120,315,498,540].flatMap(y=>Array.from({length:33},(_,i)=>({x:11*i,y}))),
 ...[0,20,140,159.999,160,160.001,179.999,180,180.001,199.999,200,200.001,320,340,360].map(x=>({x,y:120}))
]:[
 {x:180,y:120},{x:179.999,y:120},{x:180.001,y:120},{x:41,y:120},{x:319,y:120},{x:20,y:315},{x:340,y:315},
 {x:0,y:498},{x:360,y:498},{x:35,y:540},{x:325,y:540},{x:120,y:315},{x:240,y:315}
];
const templates=[
 ["empty",[]],["vertical center",[[6,4]]],["vertical edge",[[4,0],[4,8]]],
 ["gap blocked",[[8,3],[8,4]]],["gap tangent",[[8,3],[8,5]]],["gap open",[[8,2],[8,5]]],
 ["diagonal corner",[[7,3],[8,4],[7,4]]],["stair gap",[[4,4],[5,4],[6,5],[7,5],[8,6],[5,3],[6,3],[7,2],[8,2]]]
];
test("static collision, attachment and wall banks agree with an independent mirror-strip oracle",()=>{
 let checked=0,multiBank=0,ceiling=0,bubble=0;
 const check=(state,label)=>{
  for(const aim of aims){
   const settled=compare(state,aim,label+" aim "+aim.x+","+aim.y);
   checked++;
   if(settled.banks.length>1)multiBank++;
   if(settled.contact)bubble++;
   else ceiling++;
  }
 };
 for(const [name,points] of templates)for(const offset of [-12,0,18])check(ordinary(points,offset),name+" offset "+offset);
 for(let world=0;world<5;world++)for(let seed=1;seed<=(full?10:2);seed++){
  const opening=start(seed,"expedition","ember",0,world,{flowRules:1,formationRules:2,duelRules:4,guardianFormationRules:1,guardianPressureRules:1});
  check({...opening,portals:[],mechanisms:[],armed:null},"world "+world+" seed "+seed);
 }
 assert.equal(checked,full?10878:442);
 assert.ok(multiBank>0&&ceiling>0&&bubble>0,"all travel/contact families exercised");
});
test("narrow gaps stop, graze or admit a shot at the independently predicted edge",()=>{
 const fixtures=[
  ["40 spacing stops",[[8,3],[8,4]],160,"8:4","9:3"],
  ["80 exact tangent hits both blockers",[[8,3],[8,5]],180,"8:3","8:4",["8:3","8:5"]],
  ["80 tangent minus .001 stops left",[[8,3],[8,5]],179.999,"8:3","8:4"],
  ["80 tangent plus .001 stops right",[[8,3],[8,5]],180.001,"8:5","8:4"],
  ["120 centered passes",[[8,2],[8,5]],160,null,"0:3"],
  ["120 off-center clips",[[8,2],[8,5]],138,"8:2","8:3"]
 ];
 for(const [label,points,atRowX,contact,slot,tie] of fixtures){
  const atRowY=32+8*spacing,y=120,x=ox+(atRowX-ox)*(oy-y)/(oy-atRowY);
  const observed=compare(ordinary(points),{x,y},label);
  assert.equal(observed.contact,contact,label);
  assert.equal(observed.slot,slot,label);
  if(tie)assert.deepEqual(observed.simultaneous,tie,label);
 }
});
test("a packed bottom stops the projectile without selecting a nonexistent hex",()=>{
 const state=ordinary(lattice.filter(p=>p.r>=16).map(p=>[p.r,p.c]),-110);
 for(const aim of aims){
  const result=compare(state,aim,"packed bottom "+aim.x+","+aim.y);
  assert.ok(result.contact);
  assert.equal(result.slot,null);
 }
});
test("banked and direct setup shots persist exactly the independently predicted cell",()=>{
 let banked=0,direct=0;
 const fixture=start(5771,"expedition","ember",0,0,{feedRules:0});
 Object.assign(fixture,ordinary([[0,0],[0,1],[0,2],[0,5],[0,6]]),{armed:null,portals:[],mechanisms:[],feedRemaining:0,boss:null});
 for(const aim of aims){
  const s=structuredClone(fixture);
  const expected=oracle(s,aim),before=Object.keys(s.board);
  assert.ok(expected.slot);
  const committed=shoot(s,aim.x,aim.y);
  const newKeys=Object.keys(s.board).filter(k=>!before.includes(k));
  assert.deepEqual(newKeys,[expected.slot]);
  assert.equal(s.board[expected.slot].color,"mint");
  assert.equal(committed.projectiles[0].slot.join(":"),expected.slot);
  if(expected.banks.length)banked++;
  else direct++;
 }
 assert.ok(banked>0&&direct>0);
});
