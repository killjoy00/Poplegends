// Fresh browser contexts, normal motion, no injected saves or gameplay changes.
// This records synthetic input policies, NOT human onboarding/retention data.
import {chromium} from "playwright";
import {spawn} from "node:child_process";
import {mkdir,writeFile} from "node:fs/promises";
import assert from "node:assert/strict";
const out="ui-preview/intro-study",url="http://127.0.0.1:3059";
await mkdir(out,{recursive:true});
const server=spawn(process.execPath,["scripts/serve.mjs"],{env:{...process.env,PORT:"3059"},stdio:"ignore"});
let browser;
const reports=[];
try{
 for(let i=0;i<100;i++){try{if((await fetch(url)).ok)break;}catch{} await new Promise(r=>setTimeout(r,100));}
 browser=await chromium.launch({headless:true});
 for(const policy of ["competent-guided","novice-with-misses"]){
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,recordVideo:{dir:out,size:{width:390,height:844}}});
  const page=await context.newPage(),errors=[],events=[];
  const report={policy,kind:"synthetic-browser",audioCaptured:false,viewport:[390,844],shots:events,outcome:"incomplete"};
  reports.push(report);
  page.on("pageerror",e=>errors.push(e.message));
  try{
   // Observe the first interactive screen and classify actual rendered UI time.
   // The sampling interval includes script input delays; it is not a human metric.
   await page.addInitScript(()=>{
    const state={start:null,prev:null,time:{interactive:0,flight:0,settling:0,menu:0,other:0},firstLaunch:null,draftAt:null,inviteAt:null,end:null,shots:{}};
    window.__introStudy=state;
    const read=()=>{try{return JSON.parse(localStorage.getItem("pop-save-v3"));}catch{return null;}};
    const visible=id=>{const n=document.getElementById(id);return !!n&&!n.hidden&&n.getClientRects().length>0;};
    const native=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){
     const ret=native.call(this,k,v);
     if(k==="pop-save-v3")try{
      const s=JSON.parse(v).run,c=document.getElementById("canvas");
      if(s?.mode==="intro"&&s.totalShots>0&&s.last?.removed&&c?.dataset.impactAt){
       const n=s.totalShots;
       if(!state.shots[n])state.shots[n]={shot:n,wave:s.wave,matched:s.last.matched||0,dropped:s.last.removed.filter(b=>b.fall).length,banks:s.last.banks||0,impactAt:Number(c.dataset.impactAt),phase:s.phase};
      }
     }catch{}
     return ret;
    };
    function frame(now){
     const game=document.getElementById("game"),canvas=document.getElementById("canvas"),run=read()?.run;
     if(state.start===null&&(visible("opening")||visible("home")||visible("game"))){state.start=now;state.prev=now;}
     if(state.start!==null&&state.end===null){
      const shot=game?.dataset.shotState;
      const category=!visible("game")||visible("overlay")?"menu":shot==="flight"?"flight":shot==="settling"?"settling":shot==="ready"?"interactive":"other";
      state.time[category]+=Math.max(0,now-state.prev);state.prev=now;
      if(state.firstLaunch===null&&run?.mode==="intro"&&canvas?.dataset.releaseAt)state.firstLaunch=Number(canvas.dataset.releaseAt);
      const choices=[...document.querySelectorAll("#choices .choice")].filter(n=>!n.disabled&&n.getClientRects().length);
      if(state.draftAt===null&&run?.phase==="draft"&&visible("overlay")&&choices.length===3)state.draftAt=now;
      if(state.inviteAt===null&&run?.phase==="won"&&visible("overlay")&&[...document.querySelectorAll("#choices button")].some(b=>b.textContent.includes("Play your first Expedition")&&b.getClientRects().length))state.inviteAt=now;
      if(run?.mode==="intro"&&["won","lost"].includes(run.phase)&&visible("overlay")&&document.querySelector(".result-actor"))state.end=now;
     }
     requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
   });
   await page.goto(url);await page.locator("#opening").waitFor({state:"visible"});
   assert.equal(await page.evaluate(()=>localStorage.getItem("pop-save-v3")===null||!JSON.parse(localStorage.getItem("pop-save-v3")).run),true);
   await page.getByRole("button",{name:"Begin adventure",exact:true}).click();
   await page.getByRole("button",{name:"Start your adventure",exact:true}).click();
   await page.locator("#canvas").waitFor({state:"visible"});
   for(let i=0;i<100;i++){
    const snap=await page.evaluate(()=>JSON.parse(localStorage.getItem("pop-save-v3")).run);
    if(["won","lost"].includes(snap.phase)){report.outcome=snap.phase;break;}
    if(snap.phase==="draft"){await page.locator("#choices .choice").first().click();continue;}
    await page.waitForFunction(()=>document.getElementById("game").dataset.shotState==="ready"&&document.getElementById("overlay").hidden);
    const aim=await page.evaluate(async(policy)=>{
     const E=await import("/engine.mjs"),s=JSON.parse(localStorage.getItem("pop-save-v3")).run;
     // Genuine legal setup shots, not forced collision or altered ammunition.
     if(policy==="novice-with-misses"&&s.totalShots%6===2&&!s.armed){
      for(let y=100;y<=450;y+=50)for(let x=20;x<350;x+=15){
       const t=E.trace(s,x,y);if(t.slot&&E.inspectShot(s,t).kind==="setup")return {x,y,intent:"setup"};
      }
     }
     const g=E.guide(s);if(g)return {...g,intent:"guided"};
     for(let x=20;x<350;x+=10){const t=E.trace(s,x,100);if(t.slot)return {x,y:100,intent:"recovery"};}
     return null;
    },policy);
    assert.ok(aim,"legal shot available");
    await page.waitForTimeout(policy==="competent-guided"?450:850);
    const box=await page.locator("#canvas").boundingBox();
    await page.touchscreen.tap(box.x+aim.x*box.width/360,box.y+aim.y*box.height/620);
    await page.waitForFunction(n=>JSON.parse(localStorage.getItem("pop-save-v3")).run.totalShots===n,snap.totalShots+1,{timeout:15000});
    await page.waitForFunction(()=>document.getElementById("game").dataset.shotState==="ready");
    events.push({shot:snap.totalShots+1,wave:snap.wave,intent:aim.intent});
   }
   if(report.outcome==="incomplete"){
    const s=await page.evaluate(()=>JSON.parse(localStorage.getItem("pop-save-v3")).run);
    if(["won","lost"].includes(s.phase))report.outcome=s.phase;
   }
   if(["won","lost"].includes(report.outcome)){
    await page.locator(".result-actor").waitFor({state:"visible"});
    await page.waitForTimeout(500);
    await page.screenshot({path:out+"/"+policy+"-result.png"});
   }
   const observed=await page.evaluate(()=>window.__introStudy);
   const elapsed=t=>t==null||observed.start==null?null:Math.round(t-observed.start);
   const firstDrop=Object.values(observed.shots).find(s=>s.dropped>=10);
   const duration=observed.end===null?null:elapsed(observed.end);
   report.firstLaunchMs=elapsed(observed.firstLaunch);
   report.firstGenuineDrop10Ms=firstDrop?elapsed(firstDrop.impactAt):null;
   report.firstPowerChoiceMs=elapsed(observed.draftAt);
   report.invitationMs=elapsed(observed.inviteAt);
   report.durationMs=duration;
   report.uiTimeMs=observed.time;
   report.activeShare=duration?(observed.time.interactive+observed.time.flight)/duration:null;
   report.observedShotResults=Object.values(observed.shots);
   report.missingShotResults=events.filter(e=>!observed.shots[e.shot]).map(e=>e.shot);
   report.bestGenuineDrop=Math.max(0,...report.observedShotResults.map(r=>r.dropped));
   // Automated replay is navigation verification, never a voluntary conversion.
   if(report.outcome==="won"){
    await page.getByRole("button",{name:"Play your first Expedition",exact:true}).click();
    await page.waitForFunction(()=>JSON.parse(localStorage.getItem("pop-save-v3")).run?.mode==="expedition");
    report.nextExpeditionVerified=true;
    await page.waitForTimeout(2000);
    await page.screenshot({path:out+"/"+policy+"-next-expedition.png"});
   }
  }catch(e){report.error=String(e);await page.screenshot({path:out+"/"+policy+"-error.png"}).catch(()=>{});}
  finally{
   report.pageErrors=errors;
   const video=page.video();await context.close();
   if(video)await video.saveAs(out+"/"+policy+".webm");
   await writeFile(out+"/report.json",JSON.stringify({baseline:"1a109c91eb01ff7f9bb574799a34c52bf269a9d4",reports},null,2));
  }
 }
}finally{await browser?.close();server.kill();}
if(reports.some(r=>r.error||r.pageErrors.length||r.outcome==="incomplete"))process.exitCode=1;
