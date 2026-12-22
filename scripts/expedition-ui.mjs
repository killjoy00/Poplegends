// Real browser journeys from intact seeded starts, with mouse and touch input.
// Reduced motion keeps these long tests fast; the separate guardian-intro capture uses motion.
import {chromium} from "playwright";
import {spawn} from "node:child_process";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
import {chooseShot,chooseUpgrade} from "./balance-expedition.mjs";
const server=spawn(process.execPath,["scripts/serve.mjs"],{env:{...process.env,PORT:"3048"},stdio:"ignore"});
let browser;
const url="http://127.0.0.1:3048",saved=page=>page.evaluate(()=>JSON.parse(localStorage.getItem("pop-save-v3")));
async function capture(page,name){
 await page.screenshot({path:"ui-preview/"+name+".png",fullPage:true});
 // Compact images in the job log permit remote visual review without a binary artifact client.
 const jpeg=await page.screenshot({type:"jpeg",quality:35});
 const data=jpeg.toString("base64");for(let i=0;i<data.length;i+=3000)console.log("PLSHOT "+name+" "+(i/3000)+" "+data.slice(i,i+3000));
}
async function open(page,fixture){
 await page.goto(url+"?introPreview=2");await page.getByRole("button",{name:"Enter camp",exact:true}).click();
 const value=await page.evaluate(async fixture=>{const E=await import("/engine.mjs"),P=await import("/profile.mjs"),old=JSON.parse(localStorage.getItem("pop-save-v3"))||{},profile=P.normalize(old.profile||{});
  if(fixture.saved)return JSON.stringify(fixture.saved);
  profile.reduced=!fixture.motion;profile.tapAim=false;profile.routes=false;profile.hero="ember";

  if(fixture.forgeTool){profile.forgeUnlocks=["relicaltar","alchemistbench","relicreforging","reservechamber","expeditioncontracts"];const run=E.start(71,"expedition","ember",0,0,{flowRules:1,formationRules:2,duelRules:4,forgeUnlocks:profile.forgeUnlocks,contractId:"guardian"});if(fixture.forgeTool==="alchemy")run.ammo={bomb:2};else{run.wave=fixture.forgeTool==="reforge"?3:1;run.phase="draft";run.rerolls=3;if(run.wave===3)run.relics=["suncoin"];E.reroll(run);}return JSON.stringify({...old,profile,run});}
  if(fixture.preview){const run=E.start(71,"expedition","ember",0,0,{flowRules:1,formationRules:2,duelRules:4,heroDraftRules:1,guardianPlanRules:1,guardianFormationRules:1,guardianPressureRules:1});run.phase="draft";run.rerolls=1;E.reroll(run);return JSON.stringify({...old,profile,run});}
  if(fixture.objective){
   const id=fixture.objective,world=E.guardians.findIndex(g=>g.some(b=>b.id===id));profile.world=world;profile.unlockedWorld=4;profile.colorSymbols=true;
   let run=null;for(let i=1;i<=128;i++){const seed=(Math.imul(i,0x9e3779b1)+world*7919)>>>0,d=E.start(seed,"expedition","ember",0,world,{flowRules:1,formationRules:2,duelRules:4,guardianFormationRules:fixture.formation?1:0,guardianPressureRules:fixture.formation?1:0});d.wave=4;d.phase="draft";d.offers=["focus"];E.choose(d,"focus");if(d.boss.id===id){run=d;break;}}
   if(!run)throw Error("guardian fixture missing "+id);
   if(fixture.pressure){run.guardianPressureRules=1;run.boss.pressure=E.guardianPressureLimit(run)-1;run.secondWind="ready";}
   if(fixture.finish){run.board={"0:3":{r:0,c:3,color:"rose",type:"seal",goal:"seals"},"0:4":{r:0,c:4,color:"rose",type:"normal"},"0:5":{r:0,c:5,color:"rose",type:"seal",goal:"seals"}};run.goal={kind:"seals",target:2,done:0};run.current=run.next="rose";run.build={shell:1};run.mechanisms=[];run.offset=0;run.shots=0;run.boss.countdown=4;delete run.boss.objective;E.setupGuardianObjectives(run);}
   return JSON.stringify({...old,profile,run});
  }
  if(fixture.duel){profile.hero="lumi";profile.signatureHeroes=["lumi"];const d=E.start(1,"expedition","lumi",0,2,{flowRules:1,formationRules:2,duelRules:fixture.specialist?3:fixture.marked?2:true,signatureUnlocked:true});
   d.wave=4;d.phase="draft";d.offers=["focus"];if(!E.choose(d,"focus"))throw Error("duel fixture draft");
   d.boss={...d.boss,...E.guardians.flat().find(g=>g.id===(fixture.specialist||'forge')),stage:fixture.stage||1,phase:fixture.stage||1,stages:2,arcade:true,chunked:true,countdown:1,attacks:0};
   d.board={"0:3":{r:0,c:3,color:"rose",type:"normal",chunk:2},"0:4":{r:0,c:4,color:"rose",type:"normal",chunk:2},"0:8":{r:0,c:8,color:"gold",type:"seal",goal:"seals",chunk:3}};
   if(fixture.marked)d.boss.warningTargets=[{r:0,c:3}];d.current=d.next=fixture.miss?"mint":"rose";d.build={};d.mechanisms=[];d.goal={kind:"seals",target:1,done:0};d.offset=0;d.shots=2;d.streak=0;d.energy=0;if(fixture.specialist){profile.colorSymbols=true;E.prepareDuelWarning(d);}
   return JSON.stringify({...old,profile,run:d});
  }
  const s=E.start(fixture.seed,fixture.mode||"expedition","ember",0,fixture.world??0,{routes:true,expeditionRules:fixture.rules});
  if(fixture.wave&&fixture.wave>1){s.wave=fixture.wave-1;if(s.mode==="intro"){s.phase="intro-next";E.continueIntro(s);}else{s.phase="draft";s.offers=["focus"];E.choose(s,"focus");}}
  if(fixture.boss){s.wave=4;s.phase="draft";s.offers=["shell"];E.choose(s,"shell");}if(fixture.countdown&&s.boss)s.boss.countdown=fixture.countdown;
  if(fixture.shooterFeed){s.board={"0:3":{r:0,c:3,color:"rose",type:"normal"},"0:4":{r:0,c:4,color:"rose",type:"normal"},"0:8":{r:0,c:8,color:"mint",type:"normal"}};s.current=s.next="rose";s.build={};s.mechanisms=[];s.encounterShots=s.feedAt-1;profile.tapAim=true;}

  return JSON.stringify({...old,profile,run:s});
 },fixture);
 await page.addInitScript(value=>localStorage.setItem("pop-save-v3",value),value);
 await page.reload();await page.getByRole("button",{name:"Continue",exact:true}).click();if(fixture.mode!=="intro")await page.getByRole("button",{name:/Resume Adventure/}).click();await page.locator("#canvas").waitFor({state:"visible"});
}
async function input(page,p,mobile){
 const b=await page.locator("#canvas").boundingBox();assert.ok(b);
 const x=b.x+p.x*b.width/360,y=b.y+p.y*b.height/620;
 if(mobile)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
}
async function assertReachable(page,locator){const b=await locator.boundingBox();assert.ok(b,"missing control");const result=await locator.evaluate((el)=>{const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.top>=0&&r.bottom<=innerHeight+.5&&r.left>=0&&r.right<=innerWidth+.5&&!!hit&&el.contains(hit);});assert.ok(result,"control clipped or obscured: "+await locator.textContent());}
async function journey(page,policy,mobile){
 let drafts=0,phase2=false,shotCount=0,draftSave=null,coreSave=null,resultSave=null;
 for(let i=0;i<400;i++){
  const state=(await saved(page)).run;
  if(state.phase==="won"||state.phase==="lost"){resultSave=await saved(page);assert.ok(await page.locator(".run-details > summary").isVisible());assert.ok(await page.locator(".expedition-recap").isHidden());await assertReachable(page,page.locator("#modalActions .primary"));await page.locator(".run-details > summary").click();await page.locator(".expedition-recap").waitFor({state:"visible"});assert.equal(await page.locator(".expedition-recap-row").count(),5);break;}
  if(state.phase==="draft"){
   await page.locator(".expedition-upgrade").first().waitFor({state:"visible"});
   assert.equal(await page.locator(".expedition-upgrade").count(),3);
   assert.equal(await page.locator(".expedition-upgrade[aria-pressed=true]").count(),0,"Last shot must not preselect a reward");assert.equal(await page.locator(".expedition-confirm").isDisabled(),true);await assertReachable(page,page.locator(".expedition-confirm"));
   if(!drafts&&mobile){draftSave=await saved(page);await capture(page,"expedition-mobile-draft");}
   const id=chooseUpgrade(state,policy,()=>.5),at=state.offers.indexOf(id);
   const choice=page.locator(".expedition-upgrade").nth(at);if(mobile)await choice.tap();else await choice.click();
   assert.equal((await saved(page)).run.phase,"draft","Preview must not commit an upgrade");assert.equal(await choice.getAttribute("aria-pressed"),"true");const confirm=page.locator(".expedition-confirm");assert.equal(await confirm.isEnabled(),true);await assertReachable(page,confirm);if(mobile)await confirm.tap();else await confirm.click();
   await page.waitForFunction(({wave,id})=>{const s=JSON.parse(localStorage.getItem("pop-save-v3")).run;return s.wave===wave+1&&s.upgradeHistory?.at(-1)?.id===id;},{wave:state.wave,id});
   drafts++;console.log("EXPEDITION_PICK "+JSON.stringify({mobile,wave:state.wave,id}));continue;
  }
  assert.equal(state.phase,"play");await page.waitForFunction(()=>document.getElementById("game").dataset.shotState==="ready");
  if(state.boss?.stage===2&&!phase2){phase2=true;if(mobile){coreSave=await saved(page);await capture(page,"expedition-mobile-core");}}
  const p=await page.evaluate(async ({src,policy})=>{const E=await import("/engine.mjs"),s=JSON.parse(localStorage.getItem("pop-save-v3")).run;return Function("return ("+src+")")()(E,s,policy,()=>.5)||{x:180,y:100};},{src:chooseShot.toString(),policy});
  if(p.swap)await input(page,{x:247,y:575},mobile);
  await input(page,p,mobile);
  await page.waitForFunction(n=>JSON.parse(localStorage.getItem("pop-save-v3")).run.totalShots===n,state.totalShots+1,{timeout:10000});
  const after=(await saved(page)).run;
  if(after.wave!==state.wave||after.upgradeHistory.length!==(state.upgradeHistory?.length||0)){await capture(page,mobile?"unexpected-mobile-advance":"unexpected-desktop-advance");throw Error("A shot advanced the expedition without a deliberate upgrade: "+JSON.stringify({before:{wave:state.wave,phase:state.phase,history:state.upgradeHistory},after:{wave:after.wave,phase:after.phase,history:after.upgradeHistory}}));}
  shotCount++;
 }
 assert.ok(resultSave,"Journey did not finish");
 return {drafts,phase2,shotCount,draftSave,coreSave,resultSave};
}
try{
 for(let i=0;i<60;i++){try{if((await fetch(url)).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
 await mkdir("ui-preview",{recursive:true});browser=await chromium.launch({headless:true});
 const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),errors=[];
 mobile.on("pageerror",e=>errors.push(e.message));await open(mobile,{seed:1009});await capture(mobile,"expedition-mobile-stage1");
 const win=await journey(mobile,"tactical",true);
 console.log("EXPEDITION_VICTORY_AUDIT "+JSON.stringify({drafts:win.drafts,history:win.resultSave.run.upgradeHistory,stages:win.resultSave.run.stageResults}));assert.equal(win.resultSave.run.phase,"won");assert.equal(win.drafts,4);assert.equal(win.resultSave.run.upgradeHistory.length,4);assert.equal(win.phase2,true);assert.equal(win.resultSave.run.stageResults.length,5);assert.ok(win.resultSave.run.bestDrop>=15,"Ordinary expedition must actually deliver a mega cascade");
 await assertReachable(mobile,mobile.getByRole("button",{name:/Next world/}));await assertReachable(mobile,mobile.getByRole("button",{name:"Play this world again",exact:true}));await assertReachable(mobile,mobile.getByRole("button",{name:"Return to camp",exact:true}));await capture(mobile,"expedition-mobile-victory");assert.ok(await mobile.getByRole("button",{name:/Next world/}).isVisible());assert.ok(await mobile.getByRole("button",{name:"Play this world again",exact:true}).isVisible());assert.deepEqual(errors,[]);
 await mobile.getByRole("button",{name:/Next world/}).click();assert.equal((await saved(mobile)).run.world,1);
 await mobile.close();
 const desktop=await browser.newPage({viewport:{width:1280,height:800}});desktop.on("pageerror",e=>errors.push(e.message));await open(desktop,{seed:1009});const defeat=await journey(desktop,"reckless",false);
 assert.equal(defeat.resultSave.run.phase,"lost");await assertReachable(desktop,desktop.getByRole("button",{name:"Try again",exact:true}));await assertReachable(desktop,desktop.getByRole("button",{name:"Return to camp",exact:true}));await capture(desktop,"expedition-desktop-defeat");await desktop.getByRole("button",{name:"Try again",exact:true}).click();assert.equal((await saved(desktop)).run.wave,1);assert.equal((await saved(desktop)).run.world,0);await desktop.close();
 for(const [name,state] of [["expedition-desktop-draft",win.draftSave],["expedition-desktop-core",win.coreSave]]){
  const p=await browser.newPage({viewport:{width:1280,height:800}});p.on("pageerror",e=>errors.push(e.message));await open(p,{saved:state});await p.locator(name.endsWith("draft")?".expedition-upgrade":"#boss").first().waitFor({state:"visible"});await capture(p,name);await p.close();
 }
 const compact=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true});compact.on("pageerror",e=>errors.push(e.message));await open(compact,{saved:win.draftSave});await assertReachable(compact,compact.locator(".expedition-confirm"));await compact.locator(".expedition-upgrade").last().scrollIntoViewIfNeeded();await assertReachable(compact,compact.locator(".expedition-upgrade").last());await assertReachable(compact,compact.locator(".expedition-confirm"));await capture(compact,"expedition-compact-draft");await compact.close();
 // Genuine motion-enabled shots across a new world. The seeded stage start is a visual fixture, not a completed run.
 const motion=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});motion.on("pageerror",e=>errors.push(e.message));await open(motion,{seed:2049,world:3,wave:3,motion:true});assert.equal(await motion.locator("#game").getAttribute("data-arcade"),"true");assert.match(await motion.locator("#contextLine").textContent(),/Sundered sky|Lightning bridge/);assert.equal(await motion.locator("#incomingRows i[data-special=charge]").count(),1);await motion.waitForTimeout(850);await capture(motion,"arcade-storm-stage3");
 const initial=(await saved(motion)).run,box=await motion.locator("#canvas").boundingBox();const cdp=await motion.context().newCDPSession(motion);const screen=(x,y)=>({x:box.x+x*box.width/360,y:box.y+y*box.height/620});const start=screen(180,568),end=screen(218,528);
 await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[start]});await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[end]});await motion.waitForTimeout(250);await capture(motion,"arcade-motion-aim");await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await motion.waitForFunction(n=>JSON.parse(localStorage.getItem("pop-save-v3")).run.totalShots===n,initial.totalShots+1);await motion.waitForFunction(()=>document.getElementById("game").dataset.shotState==="ready");const landed=(await saved(motion)).run;assert.equal(landed.last.projectiles.length>=1,true);await capture(motion,"arcade-motion-shot");await motion.close();
 // Compare actual world-specific starting layouts on phone and confirm each HUD identity.
 for(const [world,name] of [[0,"Vine pendants"],[1,"Glacial staircase"],[2,"Anvil ledges"],[4,"Prism fan"]]){const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});page.on("pageerror",e=>errors.push(e.message));await open(page,{seed:2049,world});assert.match(await page.locator("#contextLine").textContent(),new RegExp(name));await capture(page,"arcade-world-"+world);await page.close();}
 // Motion-on capture of the actual taught bank shot and large falling cluster.
 const tutorial=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});tutorial.on("pageerror",e=>errors.push(e.message));await open(tutorial,{seed:71,mode:"intro",wave:3,motion:true});await tutorial.waitForTimeout(500);await capture(tutorial,"legend-tutorial-before");const guided=await tutorial.evaluate(async()=>{const E=await import("/engine.mjs"),s=JSON.parse(localStorage.getItem("pop-save-v3")).run;return E.guide(s);});assert.ok(guided.drop>=15&&guided.banks>0);await input(tutorial,guided,true);await tutorial.waitForFunction(()=>JSON.parse(localStorage.getItem("pop-save-v3")).run.bestDrop>=15);await tutorial.waitForTimeout(400);await capture(tutorial,"legend-tutorial-mega-cascade");await tutorial.waitForFunction(()=>JSON.parse(localStorage.getItem("pop-save-v3")).run.wave===4);await tutorial.close();
 // Use the same CSS displacement on both phones; a shifted pointerup must
 // fire the last live guide, even with board confirmation on.
 for(const viewport of [{width:390,height:844},{width:320,height:568}]){
  const thumb=await browser.newPage({viewport,isMobile:true,hasTouch:true});
  thumb.on("pageerror",e=>errors.push(e.message));await open(thumb,{seed:12,shooterFeed:true,motion:true});
  await thumb.waitForTimeout(1100);assert.equal(await thumb.locator("#incomingRows").isVisible(),false);
  const box=await thumb.locator("#canvas").boundingBox(),screen=(x,y)=>({x:box.x+x*box.width/360,y:box.y+y*box.height/620});
  const session=await thumb.context().newCDPSession(thumb);
  const touch=async(type,p)=>session.send("Input.dispatchTouchEvent",{type,touchPoints:p?[{...p,id:1}]:[]});
  const thumbDisplacementCss=28*372/360,start=screen(180,568),end={x:start.x+thumbDisplacementCss,y:screen(180,583).y};
  const expected=await thumb.evaluate(async dx=>{const E=await import("/engine.mjs"),s=JSON.parse(localStorage.getItem("pop-save-v3")).run;const theta=dx*360/372*.70*.0175,r=E.shoot(s,E.OX+Math.tan(theta)*100,E.OY-100);return {projectiles:r.projectiles,board:s.board,rows:r.rowArrival.cells};},thumbDisplacementCss);
  await thumb.evaluate(()=>document.getElementById("canvas").addEventListener("pointerdown",e=>{window.testPointer=e.pointerId;},{once:true}));await touch("touchStart",start);await touch("touchMove",end);await thumb.waitForFunction(()=>!!document.getElementById("canvas").dataset.aimCell);await thumb.waitForTimeout(45);const visible=await thumb.locator("#canvas").getAttribute("data-aim-cell");await thumb.evaluate(p=>document.getElementById("canvas").dispatchEvent(new PointerEvent("pointerup",{pointerId:window.testPointer,pointerType:"touch",isPrimary:true,clientX:p.x,clientY:p.y,bubbles:true})),start);await touch("touchEnd");assert.equal(await thumb.locator("#canvas").getAttribute("data-shot-cell"),visible,"lift coordinates must not change the displayed shot");
  await thumb.waitForFunction(()=>JSON.parse(localStorage.getItem("pop-save-v3")).run.totalShots===1);
  await thumb.waitForFunction(()=>document.getElementById("game").dataset.shotState==="ready");
  const inserted=(await saved(thumb)).run;
  assert.deepEqual(inserted.last.projectiles,expected.projectiles);assert.deepEqual(inserted.board,expected.board);
  assert.deepEqual(inserted.last.rowArrival.cells,expected.rows);assert.equal(inserted.offset,0);
  assert.equal(Object.values(inserted.board).filter(b=>b.r===0).length,9);assert.equal(Object.values(inserted.board).filter(b=>b.r===1).length,8);
  await capture(thumb,"fixed-roof-feed-"+viewport.width);
  await touch("touchStart",screen(180,568));await touch("touchMove",screen(160,575));await touch("touchCancel");
  await thumb.waitForTimeout(250);assert.equal((await saved(thumb)).run.totalShots,1);
  await touch("touchStart",screen(180,568));await touch("touchEnd");
  await thumb.waitForFunction(()=>JSON.parse(localStorage.getItem("pop-save-v3")).run.totalShots===2);
  await thumb.waitForFunction(()=>document.getElementById("game").dataset.shotState==="ready");
  await capture(thumb,"thumb-release-"+viewport.width);await thumb.close();
 }

 // Counterplay must be visible on both phone sizes and resolve through actual
 // touch input, with the correct hero's earned signature charge and save state.
 for(const viewport of [{width:390,height:844},{width:320,height:568}]){
  const page=await browser.newPage({viewport,isMobile:true,hasTouch:true});
  page.on("pageerror",e=>errors.push(e.message));await open(page,{duel:true});
  assert.equal(await page.locator("#boss").getAttribute("data-counter"),"true");
  assert.match(await page.locator("#bossAttack").innerText(),/Counter now: Make a direct match/);
  await assertReachable(page,page.locator("#bossAttack"));await capture(page,"duel-counter-ready-"+viewport.width);
  const before=(await saved(page)).run;await input(page,{x:180,y:90},true);
  await page.waitForFunction(n=>JSON.parse(localStorage.getItem("pop-save-v3")).run.totalShots===n,before.totalShots+1);
  await page.waitForFunction(()=>document.getElementById("game").dataset.shotState==="ready");
  const after=(await saved(page)).run;
  assert.equal(after.last.counter?.id,"forge");assert.equal(after.boss.attacks,0);assert.equal(after.duelCounters,1);
  assert.equal(after.last.heroFeat,"lumi");assert.equal(after.heroFeats,1);assert.equal(after.energy,2);
  assert.match(await page.locator("#hint").textContent(),/Countered Hammerfall.*Winter Rescue/);
  assert.equal(await page.locator("#boss").getAttribute("data-counter"),"false");
  await capture(page,"duel-counter-success-"+viewport.width);await page.close();
 }
 // v2 guardians: actual touch interrupts marked attacks and failed shots allow stronger attacks.
 for(const viewport of [{width:390,height:844},{width:320,height:568}]){
  const page=await browser.newPage({viewport,isMobile:true,hasTouch:true});page.on("pageerror",e=>errors.push(e.message));await open(page,{duel:true,marked:true});
  assert.equal(await page.locator("#boss").getAttribute("data-duel"),"2");assert.match(await page.locator("#bossAttack").innerText(),/Clear a marked bubble/);assert.match(await page.locator("#bossObjective").innerText(),/Break 1 shield jewel/);
  await assertReachable(page,page.locator("#bossAttack"));await capture(page,"marked-counter-ready-"+viewport.width);
  const before=(await saved(page)).run;await input(page,{x:180,y:90},true);
  await page.waitForFunction(n=>JSON.parse(localStorage.getItem("pop-save-v3")).run.totalShots===n,before.totalShots+1);
  await page.waitForFunction(()=>document.getElementById("game").dataset.shotState==="ready");
  const after=(await saved(page)).run;assert.equal(after.last.counter?.rule,"marked");assert.equal(after.boss.attacks,0);assert.equal(after.duelCounters,1);assert.ok(after.last.removed.some(b=>b.r===0&&b.c===3));await capture(page,"marked-counter-success-"+viewport.width);
  await page.locator("#gameSettings").click();assert.equal(await page.locator("#choices>button").first().innerText(),"Return to game");await page.getByRole("button",{name:"Return to game",exact:true}).click();
  await page.locator("#inspect").click();assert.equal(await page.locator("#modalTitle").innerText(),"Powers & relics");await page.getByRole("button",{name:"Return to game",exact:true}).click();await page.close();
  const miss=await browser.newPage({viewport,isMobile:true,hasTouch:true});miss.on("pageerror",e=>errors.push(e.message));await open(miss,{duel:true,marked:true,miss:true});await input(miss,{x:180,y:90},true);await miss.waitForFunction(()=>JSON.parse(localStorage.getItem("pop-save-v3")).run.totalShots===1);const m=(await saved(miss)).run;assert.equal(m.boss.attacks,1);assert.ok(m.offset>=37);assert.equal(m.last.counter,undefined);await capture(miss,"marked-attack-"+viewport.width);await miss.close();
 }
 // Specialist counterplay, real phone touch paths and saved result evidence.
 for(const viewport of [{width:390,height:844},{width:320,height:568}])for(const id of ["forge","manta"]){
  const page=await browser.newPage({viewport,isMobile:true,hasTouch:true});page.on("pageerror",e=>errors.push(e.message));await open(page,{duel:true,specialist:id,stage:id==="manta"?2:1});
  assert.equal(await page.locator("#boss").getAttribute("data-duel"),"3");assert.match(await page.locator("#bossAttack").innerText(),id==="forge"?/Direct-match the marked vent/:/Bank to clear|bank to clear/);
  const shot=await page.evaluate(async()=>{const E=await import("/engine.mjs"),D=await import("/duels.mjs"),s=JSON.parse(localStorage.getItem("pop-save-v3")).run,intent=D.guardianIntent(s);for(let i=0;i<=48;i++){const theta=-1.19+2.38*i/48,x=E.OX+Math.tan(theta)*55,y=E.OY-55,z=structuredClone(s),r=E.shoot(z,x,y);if(r.counter?.rule===intent.rule)return {x,y,banks:r.banks,rule:r.counter.rule,slot:r.projectiles[0].slot};}return null;});
  assert.ok(shot,id+" must have an executable signature counter");await assertReachable(page,page.locator("#bossAttack"));await capture(page,"specialist-"+id+"-ready-"+viewport.width);
  await input(page,shot,true);await page.waitForFunction(()=>JSON.parse(localStorage.getItem("pop-save-v3")).run.totalShots===1);
  await page.waitForFunction(()=>document.getElementById("game").dataset.shotState==="ready");
  const after=(await saved(page)).run;assert.equal(after.last.counter?.rule,shot.rule);assert.equal(after.last.banks,shot.banks);assert.deepEqual(after.last.projectiles[0].slot,shot.slot);assert.equal(after.boss.attacks,0);await capture(page,"specialist-"+id+"-success-"+viewport.width);await page.close();
 }
 // All ten generated boards must display their actual objective and non-color-only symbols.
 for(const id of ["thorn","slime","snow","dragon","forge","golem","manta","roc","mirror","sorcerer"]){
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});page.on("pageerror",e=>errors.push(e.message));await open(page,{objective:id});
  const run=(await saved(page)).run,view=await page.evaluate(async()=>{const G=await import("/guardian-objectives.mjs");return G.objectiveView(JSON.parse(localStorage.getItem("pop-save-v3")).run);});
  assert.equal(run.duelRules,4);assert.equal(run.boss.id,id);assert.equal(await page.locator("#bossObjective").innerText(),view.summary);await page.waitForFunction(()=>Number(document.getElementById("canvas").dataset.guardianMarkers)>0);await assertReachable(page,page.locator("#bossObjective"));await capture(page,"objective-"+id+"-390");await page.locator("#boss").tap();await page.locator("#modalTitle").waitFor({state:"visible"});assert.equal(await page.locator("#modalTitle").innerText(),run.boss.name);assert.ok((await page.locator("#choices").innerText()).includes(view.detail));assert.ok((await page.locator("#choices").innerText()).includes("Gold rings mark counters"));if(id==="forge")await capture(page,"guardian-tactics-390");await assertReachable(page,page.getByRole("button",{name:"Return to game",exact:true}));await page.getByRole("button",{name:"Return to game",exact:true}).tap();await page.locator("#overlay").waitFor({state:"hidden"});assert.deepEqual((await saved(page)).run,run,"inspection must not advance or change run");await page.close();
 }
 // Real touches expose the core; confirm phase-specific objective state and compact HUD.
 for(const viewport of [{width:320,height:568},{width:390,height:844}])for(const id of ["forge","manta","golem"]){
  const page=await browser.newPage({viewport,isMobile:true,hasTouch:true});page.on("pageerror",e=>errors.push(e.message));await open(page,{objective:id,finish:true,formation:id==="golem"});const before=(await saved(page)).run;
  await assertReachable(page,page.locator("#bossObjective"));await input(page,{x:180,y:90},true);await page.waitForFunction(()=>JSON.parse(localStorage.getItem("pop-save-v3")).run.boss.stage===2);
  await page.waitForFunction(()=>document.getElementById("game").dataset.shotState==="ready");const after=(await saved(page)).run;assert.equal(after.totalShots,before.totalShots+1);assert.equal(after.boss.objective.phase,2);assert.equal(after.last.coreExposed,true);if(id==="golem"){assert.equal(after.guardianPressureRules,1);assert.match(await page.locator("#bossAttack").innerText(),/^Attack in \d shots?$/);assert.match(await page.locator("#pressureText").innerText(),/Surge in 2 shots/);}
  await page.waitForFunction(()=>Number(document.getElementById("canvas").dataset.guardianMarkers)>0);await assertReachable(page,page.locator("#bossObjective"));await capture(page,"objective-"+id+"-core-"+viewport.width);await page.locator("#boss").tap();await page.locator("#modalTitle").waitFor({state:"visible"});assert.match(await page.locator("#modalDesc").innerText(),/Core exposed/);const back=page.getByRole("button",{name:"Return to game",exact:true});await assertReachable(page,back);assert.ok(await page.locator("#overlay").evaluate(el=>el.classList.contains("guardian-help")));await page.locator("#choices").evaluate(el=>{assertScrollable(el);function assertScrollable(node){if(node.clientHeight<=0)throw Error("tactics body clipped");node.scrollTop=node.scrollHeight;}});await assertReachable(page,back);if(id==="golem"||viewport.width===320&&id==="manta")await capture(page,id==="golem"?"guardian-tactics-golem-"+viewport.width:"guardian-tactics-core-320");await back.tap();assert.equal(await page.locator("#overlay").evaluate(el=>el.classList.contains("guardian-help")),false);assert.deepEqual((await saved(page)).run,after);await page.close();
 }

 // The launch plan is visible without purchasing or selecting another item.
 for(const viewport of [{width:320,height:568},{width:390,height:844}]){const page=await browser.newPage({viewport,isMobile:true,hasTouch:true});page.on("pageerror",e=>errors.push(e.message));await open(page,{preview:true});const before=(await saved(page)).run;const name=await page.evaluate(async id=>{const E=await import("/engine.mjs");return E.guardians.flat().find(g=>g.id===id).name;},before.plannedGuardian);assert.ok((await page.locator(".expedition-context").innerText()).includes("Guardian: "+name));await capture(page,"guardian-plan-"+viewport.width);assert.deepEqual((await saved(page)).run,before);await page.close();}

 // Refined pressure warnings must fit both phone sizes, with no incoming rows during a guardian.
 for(const viewport of [{width:320,height:568},{width:390,height:844}]){const page=await browser.newPage({viewport,isMobile:true,hasTouch:true});page.on("pageerror",e=>errors.push(e.message));await open(page,{objective:"forge",pressure:true});const before=(await saved(page)).run;assert.match(await page.locator("#pressureText").innerText(),/Surge next.*misses.*Second Wind/);assert.equal(await page.locator("#incomingRows").isVisible(),false);await assertReachable(page,page.locator("#pressureText"));await capture(page,"guardian-pressure-"+viewport.width);await page.locator("#boss").tap();assert.match(await page.locator("#choices").innerText(),/Countering an attack alone doesn’t stop a surge/);await page.getByRole("button",{name:"Return to game",exact:true}).tap();assert.deepEqual((await saved(page)).run,before);await page.close();}

 // New Forge tools are usable at compact and normal phone sizes without spending a turn or auto-selecting a draft.
 for(const viewport of [{width:320,height:568},{width:390,height:844}])for(const tool of ["altar","alchemy","reforge"]){const page=await browser.newPage({viewport,isMobile:true,hasTouch:true});page.on("pageerror",e=>errors.push(e.message));await open(page,{forgeTool:tool});const before=(await saved(page)).run;
 if(tool==="altar"){const id=before.checkpointRelics[0],card=page.locator(".expedition-upgrade[data-upgrade="+id+"]");await card.waitFor({state:"visible"});await card.tap();assert.deepEqual((await saved(page)).run,before);await page.locator(".expedition-confirm").tap();const after=(await saved(page)).run;assert.equal(after.wave,2);assert.ok(after.relics.includes(id));}
 if(tool==="alchemy"){await page.locator("#ammo").tap();await page.getByRole("button",{name:"Alchemist’s Bench",exact:true}).tap();await page.getByRole("button",{name:/Use 2 Bomb/}).tap();assert.deepEqual((await saved(page)).run,before);await page.getByRole("button",{name:/Exchange for Piercing/}).tap();const after=(await saved(page)).run;assert.equal(after.ammo.bomb,0);assert.equal(after.ammo.pierce,1);assert.equal(after.alchemistBench,"used");assert.equal(after.totalShots,before.totalShots);await page.getByRole("button",{name:"Cancel",exact:true}).tap();await page.locator("#gameSettings").tap();assert.ok((await page.locator("#choices").innerText()).includes("Guardian Hunter · 0/2"));}
 if(tool==="reforge"){await page.getByRole("button",{name:"Reforge a relic",exact:true}).tap();assert.deepEqual((await saved(page)).run,before);await page.getByRole("button",{name:/Replace Sun Coin/}).tap();const after=(await saved(page)).run;assert.deepEqual(after.relics,[before.relicReforging.offer]);assert.deepEqual(after.offers,before.offers);assert.equal(after.phase,"draft");assert.ok(await page.locator(".expedition-confirm").isDisabled());}
 await page.close();}
 const intro=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});intro.on("pageerror",e=>errors.push(e.message));await open(intro,{seed:1009,boss:true,motion:true});await intro.waitForTimeout(320);await capture(intro,"expedition-guardian-intro-fixture");await intro.waitForTimeout(1200);await capture(intro,"legend-guardian-presence");await intro.close();
 // The artwork gallery is not a gameplay journey. Use a same-origin blank document so
 // importing the real art modules cannot race a live auto-started introduction or its RAF.
 const gallery=await browser.newPage({viewport:{width:850,height:960}});gallery.on("pageerror",e=>errors.push(e.stack||e.message));
 const galleryURL=url+"/guardian-gallery-fixture";
 await gallery.route(galleryURL,route=>route.fulfill({contentType:"text/html",body:"<!doctype html><html><head><title>Guardian artwork fixture</title></head><body></body></html>"}));
 await gallery.goto(galleryURL);await gallery.evaluate(async()=>{const G=await import("/art/guardian-paintings.mjs");if(!await G.preloadGuardianPaintings())throw Error("painted guardian assets missing");document.body.innerHTML="";document.body.style.cssText="margin:0;padding:0;background:#15152c;display:block";const canvas=document.createElement("canvas");canvas.width=820;canvas.height=920;canvas.style.cssText="display:block;max-width:100%;height:auto;margin:auto";document.body.append(canvas);const c=canvas.getContext("2d");c.fillStyle="#15152c";c.fillRect(0,0,820,920);G.paintedGuardianIds.forEach((id,i)=>{const x=110+(i%4)*200,y=126+Math.floor(i/4)*280;if(G.paintGuardianPainting(c,id,{name:"guardianAttack",progress:.42},800,{x,y,radius:95,phase:2,remaining:4,total:9})!=="articulated")throw Error("unexpected guardian fallback "+id);c.textAlign="center";c.fillStyle="#ffe8b4";c.font="700 18px system-ui";c.fillText(id,x,y+115);});});await capture(gallery,"painted-guardian-gallery");
 await gallery.setViewportSize({width:1200,height:1850});
 await gallery.evaluate(async()=>{
  const G=await import("/art/guardian-paintings.mjs"),H=await import("/art/actor-manifest.mjs");
  const c=document.querySelector("canvas");c.width=1200;c.height=1850;const ctx=c.getContext("2d");ctx.fillStyle="#15152c";ctx.fillRect(0,0,c.width,c.height);
  const clips=[["idle",null,1],["attack",{name:"guardianAttack",progress:.5},1],["hit",{name:"guardianHit",progress:.24},1],["core",{name:"guardianStage",progress:.5},2],["defeat",{name:"guardianDefeat",progress:.55},2],["reduced",{name:"guardianAttack",progress:.5},2]];
  ctx.font="600 15px system-ui";ctx.textAlign="center";
  for(const [col,[label,state,phase]] of clips.entries()){
   const x=100+col*200;ctx.fillStyle="#ffe8b4";ctx.fillText(label,x,20);
   for(const [row,id] of G.paintedGuardianIds.entries()){
    const y=92+row*148;
    if(G.paintGuardianPainting(ctx,id,state,600,{x,y,radius:65,phase,remaining:3,total:phase===2?9:6,reduced:label==="reduced"})!=="articulated")throw Error(id+" "+label+" fallback");
    ctx.fillStyle="#ffe8b4";ctx.fillText(id,x,y+68);
   }
  }
  const heroes=Object.entries(H.actorSprites);if(heroes.length!==8)throw Error("missing hero art");
  for(const [i,[id,sprite]] of heroes.entries()){const im=new Image();H.setHeroScene(im,id);await im.decode();if(im.naturalWidth!==sprite.width||im.naturalHeight!==sprite.height||!im.src.endsWith(id+".webp"))throw Error("hero fallback "+id);const x=75+i*150,y=1640,h=160,w=h*im.naturalWidth/im.naturalHeight;ctx.drawImage(im,x-w/2,y,w,h);ctx.fillStyle="#ffe8b4";ctx.fillText(id,x,y+h+22);}
 });await capture(gallery,"articulated-guardian-states");await gallery.close();
 assert.deepEqual(errors,[]);console.log("EXPEDITION_JOURNEY "+JSON.stringify({mobileVictoryShots:win.shotCount,desktopDefeatShots:defeat.shotCount,drafts:win.drafts,core:win.phase2,nextWorld:true,retry:true,motionTouch:true,worldLayouts:5,tutorialMega:true}));
}finally{await browser?.close();server.kill();}
