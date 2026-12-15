// Touch-driven v3 recovery, without injected or edited saves. Not a human study.
import {chromium} from "playwright";
import {spawn} from "node:child_process";
import {mkdir,writeFile} from "node:fs/promises";
import assert from "node:assert/strict";
const url="http://127.0.0.1:3061",out="ui-preview/intro-recovery";
await mkdir(out,{recursive:true});
const server=spawn(process.execPath,["scripts/serve.mjs"],{env:{...process.env,PORT:"3061"},stdio:"ignore"});
const saved=page=>page.evaluate(()=>JSON.parse(localStorage.getItem("pop-save-v3")));
const capture=(page,name)=>page.screenshot({path:out+"/"+name+".png"});
const report={kind:"synthetic-browser-recovery",checks:[]};
let browser;
const ready=page=>page.waitForFunction(()=>document.getElementById("game").dataset.shotState==="ready"&&document.getElementById("overlay").hidden&&JSON.parse(localStorage.getItem("pop-save-v3")).run?.phase==="play");
const snap=s=>Object.fromEntries(["introRules","wave","phase","totalShots","board","current","next","rng","build","offers","introPower","introRestored","introFeedRemaining","offset","armed"].map(k=>[k,s[k]]));
async function resume(page,before){
 await page.goto(url);
 await page.locator("#home").waitFor({state:"visible"});
 assert.deepEqual(snap((await saved(page)).run),snap(before),"camp preserved saved intro");
 await page.getByRole("button",{name:"Continue",exact:true}).tap();
 await page.getByRole("button",{name:"Resume tutorial",exact:true}).tap();
 await page.locator("#canvas").waitFor({state:"visible"});
 assert.deepEqual(snap((await saved(page)).run),snap(before),"resume preserved board, ammo, RNG, rules and progression");
}
async function shot(page,miss=false){
 await ready(page);
 const before=(await saved(page)).run;
 const aim=await page.evaluate(async miss=>{
  const E=await import("/engine.mjs"),s=JSON.parse(localStorage.getItem("pop-save-v3")).run;
  if(!miss){const g=E.guide(s);if(g)return g;}
  let best=null;const seen=new Set();
  for(let y=75;y<=498;y+=35)for(let x=4;x<=356;x+=11){
   const p=E.trace(s,x,y);if(!p.slot)continue;
   const key=p.slot.join(":")+":"+p.color;if(seen.has(key))continue;seen.add(key);
   const i=E.inspectShot(s,p),adj=E.neighbors(...p.slot).map(n=>s.board[E.key(...n)]).filter(b=>b?.color===p.color||b?.type==="prism").length;
   const score=miss?((i.kind==="setup"?100000:0)-(i.match||0)*10000+E.center(...p.slot,s.offset).y):i.match*20+adj*5+Number(p.banks===0);
   if(!best||score>best.score)best={x,y,score};
  }
  return best;
 },miss);
 assert.ok(aim,"legal shot available");
 const box=await page.locator("#canvas").boundingBox();assert.ok(box);
 await page.touchscreen.tap(box.x+aim.x*box.width/360,box.y+aim.y*box.height/620);
 await page.waitForFunction(n=>JSON.parse(localStorage.getItem("pop-save-v3")).run.totalShots===n,before.totalShots+1,{timeout:15000});
 await page.waitForFunction(()=>document.getElementById("game").dataset.shotState==="ready"&&JSON.parse(localStorage.getItem("pop-save-v3")).run.phase!=="intro-next");
 return (await saved(page)).run;
}
async function draft(page,id){
 const b=page.locator('#choices [data-power="'+id+'"]');
 await b.waitFor({state:"visible"});await b.tap();await ready(page);
 assert.equal((await saved(page)).run.introPower,id);
}
async function fresh(){
 const ctx=await browser.newContext({viewport:{width:320,height:568},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
 const page=await ctx.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.goto(url+"?introPreview=3");await ready(page);
 assert.equal((await saved(page)).run.introRules,3);
 return {ctx,page,errors};
}
async function lose(page){
 for(let n=0;n<150;n++){
  const s=(await saved(page)).run;
  if(s.phase==="lost"){await page.locator(".intro-loss .result-actor").waitFor({state:"visible"});return s;}
  assert.notEqual(s.phase,"won","miss-heavy policy unexpectedly won");
  if(s.phase==="draft"){await draft(page,"bank");continue;}
  await shot(page,true);
 }
 assert.fail("miss-heavy policy must reach a real loss");
}
async function actionsReachable(page){
 await page.waitForFunction(()=>[...document.querySelectorAll("#modalActions button")].length===2&&[...document.querySelectorAll("#modalActions button")].every(b=>{
  const r=b.getBoundingClientRect();return !b.disabled&&r.height>=44&&r.left>=0&&r.top>=0&&r.right<=innerWidth+.5&&r.bottom<=innerHeight+.5&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
 }));
}
try{
 for(let i=0;i<100;i++){try{if((await fetch(url)).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
 browser=await chromium.launch({headless:true});
 {
  const {ctx,page,errors}=await fresh();
  try{
   const first=await shot(page);assert.equal(first.totalShots,1);
   await resume(page,first);report.checks.push("in-progress reload without preview query");await capture(page,"resumed-board");
   for(let n=0;n<100&&(await saved(page)).run.phase==="play";n++)await shot(page);
   let state=(await saved(page)).run;assert.equal(state.phase,"draft");
   await resume(page,state);await capture(page,"resumed-draft");report.checks.push("unselected power draft persisted");
   await draft(page,"bank");
   for(let n=0;n<30;n++){state=(await saved(page)).run;if(state.wave!==4||state.introFeedRemaining<2)break;await shot(page);}
   state=(await saved(page)).run;assert.equal(state.wave,4);assert.equal(state.introFeedRemaining,1);assert.equal(state.phase,"play");
   await page.locator("#gameSettings").tap();await page.locator("#overlay").getByRole("button",{name:"Save and return to camp",exact:true}).tap();await page.locator("#home").waitFor({state:"visible"});
   await resume(page,state);assert.equal((await saved(page)).run.introPower,"bank");await capture(page,"resumed-feed");report.checks.push("power and finite feed persisted through save, camp, reload and resume");
   for(let n=0;n<100&&(await saved(page)).run.phase==="play";n++)await shot(page);
   const won=await saved(page);assert.equal(won.run.phase,"won");assert.equal(won.profile.coins,28);assert.equal(won.profile.introDone,true);assert.equal(won.run.settled,true);
   await page.locator(".intro-victory .result-actor").waitFor({state:"visible"});await actionsReachable(page);await capture(page,"resumed-victory");
   await page.getByRole("button",{name:"Return to camp",exact:true}).tap();await page.locator("#home").waitFor({state:"visible"});
   await page.reload();await page.locator("#home").waitFor({state:"visible"});const camp=await saved(page);
   assert.equal(camp.run,null);assert.equal(camp.profile.coins,28);assert.equal(camp.profile.introDone,true);assert.deepEqual(camp.profile.history,won.profile.history);
   await capture(page,"victory-return-to-camp");report.checks.push("victory return to camp and reward idempotence after reload");
   assert.deepEqual(errors,[]);
  }finally{await ctx.close();}
 }
 {
  const {ctx,page,errors}=await fresh();
  try{
   const first=await shot(page,true);await resume(page,first);
   const lost=await lose(page);assert.equal(lost.introRules,3);assert.ok(lost.totalShots>1);
   let value=await saved(page);assert.equal(value.profile.coins,0);assert.equal(value.profile.introDone,false);assert.equal(value.run.settled,true);
   await actionsReachable(page);await capture(page,"real-loss");
   await page.getByRole("button",{name:"Try again",exact:true}).tap();await ready(page);
   value=await saved(page);assert.equal(value.run.introRules,3);assert.equal(value.run.totalShots,0);assert.equal(value.run.wave,1);assert.equal(value.profile.coins,0);assert.equal(value.profile.introDone,false);assert.ok(!new URL(page.url()).searchParams.has("introPreview"));report.checks.push("actual loss and version-preserving retry without preview query");
   await lose(page);await actionsReachable(page);
   await page.getByRole("button",{name:"Return to camp",exact:true}).tap();await page.locator("#home").waitFor({state:"visible"});await page.reload();await page.locator("#home").waitFor({state:"visible"});
   value=await saved(page);assert.equal(value.run,null);assert.equal(value.profile.coins,0);assert.equal(value.profile.introDone,false);assert.equal(value.profile.history.filter(x=>x.mode==="intro"&&!x.won).length,2);
   await capture(page,"loss-return-to-camp");report.checks.push("loss return to camp, no reward, no duplicate settlements");assert.deepEqual(errors,[]);
  }finally{await ctx.close();}
 }
} catch(e){report.error=String(e);throw e;}
finally{await writeFile(out+"/report.json",JSON.stringify(report,null,2));await browser?.close();server.kill();console.log("intro-recovery",JSON.stringify(report));}
