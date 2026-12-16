// Fresh browser contexts, normal motion, no injected saves or gameplay changes.
// This records synthetic input policies, NOT human onboarding/retention data.
import {chromium} from "playwright";
import {spawn} from "node:child_process";
import {mkdir,writeFile} from "node:fs/promises";
import assert from "node:assert/strict";
const version=process.argv.includes("--v3")?3:2,out=version===3?"ui-preview/intro-v3-study":"ui-preview/intro-study",url="http://127.0.0.1:3059";
await mkdir(out,{recursive:true});
const server=spawn(process.execPath,["scripts/serve.mjs"],{env:{...process.env,PORT:"3059"},stdio:"ignore"});
let browser;
const reports=[];
// A visible DOM node may be off-screen or clipped by the choices scroller.
// Never allow Playwright's automatic scroll to stand in for a reachable choice.
async function requireReachable(page,selector,count){
 await page.waitForFunction(({selector,count})=>{
  const nodes=[...document.querySelectorAll(selector)];
  return nodes.length===count&&nodes.every(n=>{
   const b=n.getBoundingClientRect(),parent=n.closest("#choices"),clip=parent?.getBoundingClientRect();
   const hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
   return !n.disabled&&b.width>0&&b.height>=44&&b.left>=0&&b.right<=innerWidth+.5&&b.top>=0&&b.bottom<=innerHeight+.5&&(!clip||b.top>=clip.top-.5&&b.bottom<=clip.bottom+.5)&&Number(getComputedStyle(n).opacity)>=.98&&n.contains(hit);
  });
 },{selector,count},{timeout:5000});
}
try{
 for(let i=0;i<100;i++){try{if((await fetch(url)).ok)break;}catch{} await new Promise(r=>setTimeout(r,100));}
 browser=await chromium.launch({headless:true});
 for(const policy of version===3?["competent-guided","novice-with-misses","prism-guided"]:["competent-guided","novice-with-misses"]){
  const viewport=policy==="novice-with-misses"&&version===3?{width:320,height:568}:policy==="prism-guided"?{width:430,height:932}:{width:390,height:844};
  const context=await browser.newContext({viewport,isMobile:true,hasTouch:true,recordVideo:{dir:out,size:viewport}});
  const page=await context.newPage(),errors=[],events=[];
  const report={policy,version,kind:"synthetic-browser",audioCaptured:false,viewport:[viewport.width,viewport.height],shots:events,outcome:"incomplete"};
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
    const actionable=n=>{
     const b=n.getBoundingClientRect(),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2),clip=n.closest("#choices")?.getBoundingClientRect();
     return !n.disabled&&b.width>0&&b.height>0&&b.top>=0&&b.bottom<=innerHeight+.5&&b.left>=0&&b.right<=innerWidth+.5&&(!clip||b.top>=clip.top-.5&&b.bottom<=clip.bottom+.5)&&Number(getComputedStyle(n).opacity)>=.98&&n.contains(hit);
    };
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
      const choices=[...document.querySelectorAll("#choices .choice")].filter(actionable);
      if(state.draftAt===null&&run?.phase==="draft"&&visible("overlay")&&choices.length===3)state.draftAt=now;
      if(run?.mode==="intro"&&["won","lost"].includes(run.phase)&&visible("overlay")&&document.querySelector(".result-actor"))state.end=now;
     }
     if(state.inviteAt===null&&run?.phase==="won"&&visible("overlay")&&[...document.querySelectorAll("#modalActions button")].some(b=>b.textContent.includes("Play your first Expedition")&&actionable(b)))state.inviteAt=now;
     requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
   });
   await page.goto(url+(version===2?"?introPreview=2":""));
   if(version===2){await page.locator("#opening").waitFor({state:"visible"});
    assert.equal(await page.evaluate(()=>localStorage.getItem("pop-save-v3")===null||!JSON.parse(localStorage.getItem("pop-save-v3")).run),true);
    await page.getByRole("button",{name:"Begin adventure",exact:true}).click();
    await page.getByRole("button",{name:"Start your adventure",exact:true}).click();
   }else{await page.locator("#canvas").waitFor({state:"visible"});assert.ok(await page.locator("#opening").isHidden());assert.ok(await page.locator("#overlay").isHidden());
    const fresh=await page.evaluate(()=>JSON.parse(localStorage.getItem("pop-save-v3")));assert.equal(fresh.run.introRules,3);assert.equal(fresh.run.totalShots,0);assert.equal(fresh.profile.coins,0);
    await page.screenshot({path:out+"/"+policy+"-opening.png"});
   }
   await page.locator("#canvas").waitFor({state:"visible"});
   for(let i=0;i<100;i++){
    const snap=await page.evaluate(()=>JSON.parse(localStorage.getItem("pop-save-v3")).run);
    if(["won","lost"].includes(snap.phase)){report.outcome=snap.phase;break;}
    if(snap.phase==="intro-next"){await page.waitForTimeout(120);continue;}
    if(snap.phase==="draft"){if(version===3){const id=policy==="prism-guided"?"wild":policy==="novice-with-misses"?"bank":"fire";await page.locator("#choices [data-power]").first().waitFor({state:"visible"});await requireReachable(page,"#choices [data-power]",3);await page.screenshot({path:out+"/"+policy+"-draft.png"});await page.locator('#choices [data-power="'+id+'"]').tap();report.power=id;report.draftAllReachable=true;}else await page.locator("#choices .choice").first().click();continue;}
    await page.waitForFunction(()=>document.getElementById("game").dataset.shotState==="ready"&&document.getElementById("overlay").hidden);
    const aim=await page.evaluate(async(policy)=>{
     const E=await import("/engine.mjs"),s=JSON.parse(localStorage.getItem("pop-save-v3")).run;
     // Genuine legal setup shots, not forced collision or altered ammunition.
     if(policy==="novice-with-misses"&&(s.totalShots%6===2||s.introRules===3&&s.wave===3&&s.encounterShots===0)&&!s.armed){
      for(let y=100;y<=450;y+=50)for(let x=20;x<350;x+=15){
       const t=E.trace(s,x,y);if(t.slot&&E.inspectShot(s,t).kind==="setup")return {x,y,intent:"setup"};
      }
     }
     const g=E.guide(s);if(g)return {...g,intent:"guided"};
     let best=null;
     for(let y=75;y<=498;y+=35)for(let x=4;x<=356;x+=11){const t=E.trace(s,x,y);if(!t.slot)continue;const i=E.inspectShot(s,t),adj=E.neighbors(...t.slot).map(n=>s.board[E.key(...n)]).filter(b=>b?.color===t.color||b?.type==="prism").length,score=i.match*20+adj*5+Number(t.banks===0);if(!best||score>best.score)best={x,y,score,intent:"recovery"};}
     return best;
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
    if(version===3&&report.outcome==="won"){await requireReachable(page,"#modalActions button",2);report.victoryActionsReachable=true;}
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
    if(version===3){assert.ok(report.power);const before=await page.evaluate(()=>JSON.parse(localStorage.getItem("pop-save-v3")));assert.equal(before.profile.coins,28);assert.equal(before.run.introPower,report.power);report.invitedBoard=await page.locator(".intro-invitation strong").innerText();assert.ok(report.firstPowerChoiceMs!==null,"all three actionable powers observed");assert.ok(report.invitationMs!==null,"reachable next Expedition invitation observed");
     if(policy!=="novice-with-misses"){await page.getByRole("button",{name:/Unlock Field Kit/}).click();const after=await page.evaluate(()=>JSON.parse(localStorage.getItem("pop-save-v3")));assert.equal(after.profile.coins,0);assert.equal(after.profile.upgrades.fieldkit,1);assert.equal(await page.getByRole("button",{name:/Unlock Field Kit/}).count(),0);report.upgrade=true;await page.screenshot({path:out+"/"+policy+"-upgraded.png"});}}
    if(version===3){await requireReachable(page,"#modalActions button",2);await page.getByRole("button",{name:"Play your first Expedition",exact:true}).tap();}else await page.getByRole("button",{name:"Play your first Expedition",exact:true}).click();
    await page.waitForFunction(()=>JSON.parse(localStorage.getItem("pop-save-v3")).run?.mode==="expedition");
    if(version===3){const next=await page.evaluate(()=>JSON.parse(localStorage.getItem("pop-save-v3")).run);assert.ok(report.invitedBoard.includes(next.boardTitle));assert.equal(next.firstPower,report.power);assert.ok(next.build[report.power]>=1);assert.equal(next.ammo.bomb||0,report.upgrade?1:0);}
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
   console.log("intro-study",JSON.stringify({policy:report.policy,version:report.version,outcome:report.outcome,shots:report.shots.length,firstLaunchMs:report.firstLaunchMs,firstGenuineDrop10Ms:report.firstGenuineDrop10Ms,firstPowerChoiceMs:report.firstPowerChoiceMs,invitationMs:report.invitationMs,durationMs:report.durationMs,activeShare:report.activeShare,bestGenuineDrop:report.bestGenuineDrop,draftAllReachable:report.draftAllReachable,victoryActionsReachable:report.victoryActionsReachable,nextExpeditionVerified:report.nextExpeditionVerified,error:report.error}));
  }
 }
}finally{await browser?.close();server.kill();}
if(reports.some(r=>r.error||r.pageErrors.length||r.outcome==="incomplete"||version===3&&r.outcome!=="won"))process.exitCode=1;
