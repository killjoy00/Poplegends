// Benchmark the exact released 0.22 and 0.22.1 trees under the same browser,
// viewport, board, controls, and animation settings. No source instrumentation
// or reduced-motion shortcut: observe actual pointer and shot-state transitions.
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile,mkdir,writeFile} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
import {chromium} from "playwright";
const [oldDir,newDir,out="shooter-comparison"]=process.argv.slice(2);
if(!oldDir||!newDir)throw Error("usage: node docs/qa/shooter-comparison.mjs OLD_PUBLIC NEW_PUBLIC [OUTPUT]");
await mkdir(out,{recursive:true});
const types={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".js":"text/javascript; charset=utf-8",".webp":"image/webp",".png":"image/png",".svg":"image/svg+xml"};
async function serve(dir){
 const root=resolve(dir),server=createServer(async(req,res)=>{try{const u=new URL(req.url,"http://localhost"),p=resolve(root,"."+decodeURIComponent(u.pathname==="/"?"/index.html":u.pathname));if(!p.startsWith(root+sep)){res.writeHead(403).end();return;}res.writeHead(200,{"Content-Type":types[extname(p)]||"application/octet-stream","Cache-Control":"no-store"}).end(await readFile(p));}catch{if(!res.headersSent)res.writeHead(404);res.end();}});
 await new Promise((ok,fail)=>{server.once("error",fail);server.listen(0,"127.0.0.1",ok);});return {server,url:"http://127.0.0.1:"+server.address().port};
}
const scenarios=[
 {id:"miss",x:40,y:90,slot:[0,0],matched:0,dropped:0,rows:0},
 {id:"match",x:100,y:90,slot:[0,2],matched:3,dropped:0,rows:0},
 {id:"cascade",x:40,y:250,slot:[0,2],matched:3,dropped:15,rows:0},
 {id:"feed",x:40,y:90,slot:[0,0],matched:0,dropped:0,rows:17}
];
const viewports=[{width:390,height:844},{width:320,height:568}],repetitions=3;
const a=await serve(oldDir),b=await serve(newDir),browser=await chromium.launch({headless:true});
const samples=[],controls=[];
const errors=[];
async function open(url,viewport,scenario){
 const context=await browser.newContext({viewport,deviceScaleFactor:1,isMobile:true,hasTouch:true});
 const page=await context.newPage();page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
 await page.goto(url);
 await page.getByRole("button",{name:"Enter camp",exact:true}).click();
 const seed=await page.evaluate(async scenario=>{
  const E=await import("/engine.mjs"),P=await import("/profile.mjs"),old=JSON.parse(localStorage.getItem("pop-save-v3"))||{},profile=P.normalize(old.profile||{});
  Object.assign(profile,{reduced:false,tapAim:false,aimOffset:true,animationSpeed:100,aimSensitivity:70,quality:"high",music:true,sound:true,haptics:false,routes:false,hero:"ember"});
  const cell=(r,c,color)=>({r,c,color,type:"normal"}),s=E.start(71,"expedition","ember",0,0);
  Object.assign(s,{board:{"0:3":cell(0,3,"rose"),"0:4":cell(0,4,"rose"),"0:8":cell(0,8,"gold")},current:"rose",next:"gold",build:{},mechanisms:[],portals:[],relics:[],companion:null,offset:0,feedRemaining:0});
  if(scenario.id==="feed"){s.feedRemaining=3;s.encounterShots=s.feedAt-1;}
  if(scenario.id==="cascade")for(let r=1;r<=5;r++)for(let c=3;c<=5;c++)s.board[E.key(r,c)]=cell(r,c,r%2?"mint":"gold");
  if(scenario.id==="thumb"){profile.tapAim=true;s.feedRemaining=3;}
  return JSON.stringify({...old,profile,run:s});
 },scenario);
 await page.addInitScript(seed=>localStorage.setItem("pop-save-v3",seed),seed);
 await page.reload();await page.getByRole("button",{name:/Resume expedition/}).click();await page.locator("#canvas").waitFor({state:"visible"});
 await page.waitForFunction(()=>document.getElementById("game").dataset.shotState==="ready");
 await page.waitForTimeout(750);
 // Identical passive timing observer for both builds. No app code modified.
 await page.evaluate(()=>{
  const game=document.getElementById("game"),canvas=document.getElementById("canvas");
  window.__audit={events:[],state:game.dataset.shotState};
  const mark=(kind,data={})=>window.__audit.events.push({kind,at:performance.now(),...data});
  for(const type of ["pointerdown","pointermove","pointerup","pointercancel"])canvas.addEventListener(type,e=>{const r=canvas.getBoundingClientRect();mark(type,{x:(e.clientX-r.left)*360/r.width,y:(e.clientY-r.top)*620/r.height});},true);
  new MutationObserver(()=>{const v=game.dataset.shotState;if(v!==window.__audit.state){window.__audit.state=v;mark(v);}}).observe(game,{attributes:true,attributeFilter:["data-shot-state"]});
  new MutationObserver(()=>mark("guide",{cell:canvas.dataset.aimCell})).observe(canvas,{attributes:true,attributeFilter:["data-aim-cell"]});
 });
 const box=await page.locator("#canvas").boundingBox();assert.ok(box);
 return {context,page,screen:(x,y)=>({x:box.x+x*box.width/360,y:box.y+y*box.height/620})};
}
async function getResult(page){return page.evaluate(()=>({run:JSON.parse(localStorage.getItem("pop-save-v3")).run,events:window.__audit.events,canvas:{...document.getElementById("canvas").dataset}}));}
async function waitShot(page,count){await page.waitForFunction(n=>JSON.parse(localStorage.getItem("pop-save-v3")).run.totalShots===n,count);await page.waitForFunction(()=>document.getElementById("game").dataset.shotState==="ready");await page.waitForFunction(()=>window.__audit.events.some(e=>e.kind==="ready"));}
function metric(events){
 const up=events.find(e=>e.kind==="pointerup"),flight=events.find(e=>e.kind==="flight"),impact=events.find(e=>e.kind==="settling"),ready=events.find(e=>e.kind==="ready");assert.ok(up&&flight&&impact&&ready,JSON.stringify(events.slice(-16)));
 return {releaseToFlightMs:flight.at-up.at,flightMs:impact.at-flight.at,settleMs:ready.at-impact.at,releaseToReadyMs:ready.at-up.at};
}
try{
 for(const viewport of viewports)for(const scenario of scenarios)for(let i=0;i<repetitions;i++){
  // Alternate version order so cold runner load cannot consistently favor one.
  for(const [version,site] of i%2?[["0.22.1",b],["0.22",a]]:[["0.22",a],["0.22.1",b]]){
   const {context,page,screen}=await open(site.url,viewport,scenario);
   try{
    const p=screen(scenario.x,scenario.y);await page.touchscreen.tap(p.x,p.y);await waitShot(page,1);
    const {run,events}=await getResult(page),last=run.last;
    assert.deepEqual(last.projectiles[0].slot,scenario.slot);assert.equal(last.matched,scenario.matched);assert.equal(last.dropped,scenario.dropped);assert.equal(last.rowArrival?.count||0,scenario.rows);
    if(scenario.rows){assert.equal(Object.values(run.board).filter(c=>c.r===0).length,9);assert.equal(Object.values(run.board).filter(c=>c.r===1).length,8);assert.equal(run.offset,version==="0.22"?22:0);}
    const row={version,viewport:viewport.width,scenario:scenario.id,repeat:i+1,...metric(events),slot:last.projectiles[0].slot,matched:last.matched,dropped:last.dropped,roofOffset:run.offset};
    samples.push(row);console.log("SHOT_METRIC "+JSON.stringify(row));
    if(i===0&&version==="0.22.1")await page.screenshot({path:out+"/"+scenario.id+"-"+viewport.width+".png"});
   }finally{await context.close();}
  }
 }
 // Real captured local thumb touch (including a downward component) and
 // stationary release with confirmation mode enabled. The 0.22 control is
 // retained as a negative comparison; not a competing title or hardware test.
 for(const viewport of viewports)for(const [version,site] of [["0.22",a],["0.22.1",b]]){
  const {context,page,screen}=await open(site.url,viewport,{id:"thumb"});
  try{
   const cdp=await context.newCDPSession(page);
   const touch=(type,p)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:p?[{...p,id:1}]:[]});
   await touch("touchStart",screen(180,568));await touch("touchEnd");await page.waitForTimeout(950);
   const stationary=(await getResult(page)).run.totalShots;
   assert.equal(stationary,version==="0.22"?0:1);
   const before=await getResult(page);await page.evaluate(()=>{window.__audit.events=[];});
   await touch("touchStart",screen(180,568));await touch("touchMove",screen(208,583));await touch("touchEnd");await page.waitForTimeout(950);
   const after=await getResult(page);assert.equal(after.run.totalShots-before.run.totalShots,version==="0.22"?0:1);
   if(version==="0.22.1"){
    const start=after.events.find(e=>e.kind==="pointerdown"),end=after.events.find(e=>e.kind==="pointerup");
    const expected=await page.evaluate(async({state,start,end})=>{const E=await import("/engine.mjs"),I=await import("/launcher-input.mjs"),p=I.aimGesture(start,end,{baseAngle:0,sensitivity:70,confirm:true});return E.trace(state,p.x,p.y).slot;},{state:before.run,start,end});
    assert.deepEqual(after.run.last.projectiles[0].slot,expected);
    assert.equal(after.canvas.shotCell,expected.join(":"));
    await page.evaluate(()=>{window.__audit.events=[];});
    await touch("touchStart",screen(180,568));await touch("touchMove",screen(158,575));
    await page.waitForTimeout(100);await touch("touchCancel");await page.waitForTimeout(200);
    assert.equal((await getResult(page)).run.totalShots,after.run.totalShots);
   }
   const row={version,viewport:viewport.width,stationaryFired:stationary===1,localDownwardDragFired:after.run.totalShots-before.run.totalShots===1};
   controls.push(row);console.log("CONTROL_METRIC "+JSON.stringify(row));
  }finally{await context.close();}
 }
 assert.deepEqual(errors,[]);
 const median=values=>{const a=values.slice().sort((a,b)=>a-b),m=Math.floor(a.length/2);return a.length%2?a[m]:(a[m-1]+a[m])/2;};
 const groups=[];
 for(const viewport of viewports)for(const scenario of scenarios){
  const pick=v=>samples.filter(s=>s.version===v&&s.viewport===viewport.width&&s.scenario===scenario.id);
  const summarize=a=>Object.fromEntries(["releaseToFlightMs","flightMs","settleMs","releaseToReadyMs"].map(key=>[key,Math.round(median(a.map(s=>s[key])))]));
  const old=summarize(pick("0.22")),current=summarize(pick("0.22.1"));
  groups.push({viewport:viewport.width,scenario:scenario.id,old,current});
 }
 const report={source:{old:"e030bd74e7fdfe945b7ca3478f0ae615cc27916c",current:"90d29bc154e171e7bc6e99535a2f4575581b7a63"},repetitions,viewports,groups,samples,controls};
 await writeFile(out+"/report.json",JSON.stringify(report,null,2));
 console.log("SHOOTER_COMPARISON "+JSON.stringify(groups));
 // Acceptance targets defined before measuring. CI browser, not a real phone.
 for(const g of groups){
  assert.ok(g.current.releaseToFlightMs<=100,JSON.stringify(g));
  assert.ok(g.current.settleMs<=(g.scenario==="feed"?420:200),JSON.stringify(g));
  assert.ok(g.current.releaseToReadyMs<g.old.releaseToReadyMs,JSON.stringify(g));
  if(g.scenario==="cascade")assert.ok(g.current.settleMs<=g.old.settleMs*.35,JSON.stringify(g));
 }
}finally{await browser.close();await Promise.all([new Promise(ok=>a.server.close(ok)),new Promise(ok=>b.server.close(ok))]);}
