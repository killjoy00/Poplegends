// Camp-only acceptance against actual application markup and local save actions.
// All game modes/physics remain covered by the existing native workflow.
import assert from "node:assert/strict";
import {chromium} from "playwright";
import {spawn} from "node:child_process";
import {mkdir,writeFile} from "node:fs/promises";
const server=spawn(process.execPath,["scripts/serve.mjs"],{env:{...process.env,PORT:"3058"},stdio:"ignore"});
const url="http://127.0.0.1:3058",saved=p=>p.evaluate(()=>JSON.parse(localStorage.getItem("pop-save-v3")));
let browser;
async function shot(p,name){await p.evaluate(()=>window.scrollTo(0,0));await p.screenshot({path:"ui-preview/camp-"+name+".png",fullPage:true});}
async function tab(p,name){await p.locator("#tabs").getByRole("button",{name,exact:true}).click();assert.equal(await p.locator("#tabs button[aria-current=page]").innerText(),name);await p.waitForFunction(()=>window.scrollY===0);}
async function fit(p){assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"horizontal overflow");for(const l of [p.locator("#currencyBtn"),p.locator("#settings"),...await p.locator("#tabs button").all()]){const b=await l.boundingBox();assert.ok(b&&b.width>=36&&b.height>=40,"small touch target");assert.ok(b.x>=0&&b.x+b.width<=await p.evaluate(()=>innerWidth)+1);}}
try{
 for(let i=0;i<60;i++){try{if((await fetch(url)).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
 await mkdir("ui-preview",{recursive:true});browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
 const results=[];
 for(const viewport of [{width:390,height:844},{width:320,height:568},{width:820,height:1180}]){
  const ctx=await browser.newContext({viewport,isMobile:viewport.width<680,hasTouch:true,deviceScaleFactor:1,reducedMotion:"reduce"}),p=await ctx.newPage(),errors=[];p.on("pageerror",e=>errors.push(e.message));p.on("dialog",d=>d.accept());await p.goto(url);
  const seed=await p.evaluate(async()=>{const E=await import("/engine.mjs"),P=await import("/profile.mjs"),profile=P.normalize({introDone:true,welcomeSeen:true,coins:319,discoveredGuardianBlueprints:["toad"],hero:"lumi",world:0,unlockedWorld:2,heroXP:{lumi:137},runs:14,bosses:5,totalClears:1720,history:[{won:true,mode:"expedition",hero:"lumi",world:0,score:13850,wave:5,clears:193,bosses:1,build:{fire:1},relics:[],powerCasts:0,rescued:0}],daily:{[new Date().toISOString().slice(0,10)]:{won:true,score:4560,attempts:2}}});const run=E.start(71,"expedition","lumi",0,1,{flowRules:1});run.wave=1;run.phase="draft";run.stageResults=[{stage:1,shots:21,rows:8,bubbles:124,score:2200}];run.offers=["focus"];E.choose(run,"focus");return JSON.stringify({profile,run});});
  await p.addInitScript(seed=>localStorage.setItem("pop-save-v3",seed),seed);await p.reload();await p.locator("#home").waitFor({state:"visible"});
  const baseline=(await saved(p)).run;
  assert.equal(await p.locator("#featuredWorld").innerText(),"Pop Camp");assert.match(await p.locator(".camp-saved").innerText(),/Frostpeak.*Lumi.*Stage 2/);assert.equal(await p.locator(".camp-stage").count(),0);assert.equal(await p.locator(".camp-other-modes button").count(),2);assert.match(await p.locator(".camp-loadout-card").first().innerText(),/Lumi/);
  await fit(p);
  const homeBounds=await p.locator("#campBanner").boundingBox(),nav=await p.locator("#tabs").boundingBox();assert.ok(homeBounds.y+homeBounds.height<=nav.y+1,"home below navigation");assert.ok(await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+2),"camp home scrolls");await shot(p,"play-"+viewport.width);
  for(const mode of ["Daily Challenge","Popocalypse"]){
   const b=p.getByRole("button",{name:mode,exact:true}),bounds=await b.boundingBox();
   assert.ok(bounds&&bounds.height>=44&&bounds.y+bounds.height<=nav.y+1,mode+" at first glance");
   let confirmed=false;const cancel=async d=>{confirmed=d.message()==="Replace your saved run?";await d.dismiss();};
   p.removeAllListeners("dialog");p.once("dialog",cancel);await b.click();assert.ok(confirmed);
   p.on("dialog",d=>d.accept());assert.deepEqual((await saved(p)).run,baseline);
  }
  await p.locator("#currencyBtn").click();assert.equal(await p.locator("#tabs button[aria-current=page]").innerText(),"Forge");await tab(p,"Camp");
  await p.locator("#settings").click();
  await p.getByRole("button",{name:"How to play",exact:true}).click();
  assert.equal(await p.locator("#choices button").filter({hasText:/Daily Challenge|Popocalypse/}).count(),0);
  assert.equal(await p.getByRole("button",{name:/Daily Event/}).count(),0);
  assert.ok(await p.getByRole("button",{name:"Replay guided Adventure",exact:true}).isVisible());
  await p.getByRole("button",{name:"Close",exact:true}).click();
  await p.getByRole("button",{name:"Continue",exact:true}).click();assert.equal(await p.locator("#modalTitle").innerText(),"Frostpeak");assert.equal(await p.locator(".camp-stage.done").count(),1);assert.equal(await p.locator(".camp-preview-guardians img").count(),2);assert.ok(await p.locator("#home").evaluate(el=>el.inert));await shot(p,"map-"+viewport.width);await p.getByRole("button",{name:"Back to camp",exact:true}).click();
  await tab(p,"Worlds");assert.equal(await p.locator(".world-gallery .world").count(),5);assert.equal(await p.locator(".world-gallery .world:disabled").count(),2);assert.equal(await p.locator(".world-feature-title h2").innerText(),"Bloomwood");assert.equal(await p.getByRole("button",{name:/Start Adventure|Launch adventure/}).count(),0);await p.locator(".world-gallery .world").nth(2).click();assert.equal(await p.locator(".world-feature-title h2").innerText(),"Cinderforge");assert.equal((await saved(p)).profile.world,2);await fit(p);await shot(p,"worlds-"+viewport.width);
  assert.equal(await p.locator(".guardian-grid .guardian").count(),10);
  const guardianOverlap=await p.evaluate(()=>[...document.querySelectorAll(".guardian-grid .guardian")].some(g=>{const m=g.querySelector(".atlas-medal"),n=g.querySelector("strong");if(!m||!n)return false;const a=m.getBoundingClientRect(),b=n.getBoundingClientRect();return !(a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom);}));
  assert.equal(guardianOverlap,false,"guardian star overlaps guardian name");
  for(let i=0;i<10;i++){await p.locator(".guardian-grid .guardian").nth(i).click();assert.equal(await p.locator("#choices").getByText(/^[123]\. /).count(),3);assert.equal(await p.locator("#modalActions button").count(),1);if(i===0)await p.screenshot({path:"ui-preview/camp-guardian-detail-"+viewport.width+".png"});await p.getByRole("button",{name:"Close",exact:true}).click();}
  await tab(p,"Camp");await p.locator(".camp-loadout-card").first().click();assert.equal(await p.locator(".portrait-pick").count(),8);assert.equal(await p.locator(".hero-stage-actor").count(),1);assert.equal(await p.locator(".hero-feature-info h2").innerText(),"Lumi");await fit(p);await shot(p,"heroes-"+viewport.width);
  await p.evaluate(()=>{
   const draw=CanvasRenderingContext2D.prototype.drawImage;
   CanvasRenderingContext2D.prototype.drawImage=function(source,...args){
    if(this.canvas.closest(".hero-showcase")&&source instanceof HTMLImageElement&&source.src.endsWith("/art/actors/pip.webp"))this.canvas.dataset.paintedPip="true";
    return draw.call(this,source,...args);
   };
  });
  await p.locator("#pick-pip").click();await p.getByText("Preview costumes").click();
  await p.locator('.hero-showcase canvas[data-painted-pip="true"]').waitFor();
  await p.screenshot({path:"ui-preview/camp-pip-painted-"+viewport.width+".png"});
  await p.getByText("Back to hero").click();await p.locator("#pick-lumi").click();
  // The roster stays in one place, fully above the menu, for every hero and tab.
  const rosterSpots=new Set(),spot=async()=>rosterSpots.add(JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll(".portrait-pick")].map(el=>{const r=el.getBoundingClientRect();if(r.bottom>document.querySelector("#tabs").getBoundingClientRect().top)throw Error("Menu covers the roster");return [r.x,r.y,r.width,r.height].map(Math.round);}))));
  for(const tile of await p.locator(".portrait-pick").all()){await tile.click();await spot();}
  await p.locator("#pick-lumi").click();for(const button of await p.locator(".management-tabs button").all()){await button.click();await spot();}
  assert.equal(rosterSpots.size,1,"the roster moved");assert.equal(JSON.parse([...rosterSpots][0]).length,8);
  await p.locator("#pick-pip").click();assert.equal(await p.locator("#manage-overview").getAttribute("aria-selected"),"true");await p.locator("#pick-lumi").click();
  await p.getByRole("tab",{name:"Training",exact:true}).click();
  await p.getByRole("button",{name:/Train for 45/}).click();
  assert.equal((await saved(p)).profile.investments.lumi,1);
  assert.ok(await p.locator("[data-purchase=train-lumi].purchase-glow").isVisible());
  assert.ok(await p.getByRole("button",{name:/Train for 90.*Requires Level 4/}).isDisabled());
  await p.getByRole("tab",{name:"Loadout",exact:true}).click();
  await p.locator("summary").filter({hasText:"Launcher"}).click();await p.getByRole("button",{name:/Train for 40/}).click();
  assert.equal((await saved(p)).profile.investments.sprig,1);
  assert.ok(await p.locator("[data-purchase=train-sprig].purchase-glow").isVisible());
  assert.deepEqual((await saved(p)).run,baseline);
  await p.locator("#manage-overview").click();const wallet=(await saved(p)).profile.coins;for(const tile of await p.locator(".portrait-pick.locked").all()){assert.ok(await tile.isEnabled());await tile.click();assert.match(await p.locator("#managementBody").innerText(),/Special/);assert.equal((await saved(p)).profile.coins,wallet);assert.ok(await p.locator("#manage-training").isDisabled());}
  await p.locator(".portrait-pick").first().click();assert.equal((await saved(p)).profile.hero,"lumi");await p.locator("#manage-loadout").click();await p.locator(".costume-link").click();
  await p.getByRole("button",{name:"Sunburst",exact:true}).click();
  assert.match(await p.locator(".hero-showcase figcaption").innerText(),/Sunburst/);
  await shot(p,"costume-"+viewport.width);
  await p.getByRole("button",{name:"Back to hero",exact:true}).click();
  assert.equal((await saved(p)).profile.coins,wallet);
  await p.getByRole("button",{name:"Equip Ember",exact:true}).click();assert.equal((await saved(p)).profile.hero,"ember");await p.getByRole("tab",{name:"Loadout",exact:true}).click();assert.ok(await p.locator("summary").filter({hasText:"Launcher"}).isVisible());
  await tab(p,"Forge");const ids=new Set();
  for(const button of await p.locator(".management-tabs button").all()){
   await button.click();await fit(p);
   const rows=await p.locator(".forge-row").evaluateAll(rows=>rows.filter(r=>r.checkVisibility()).map(r=>[r.querySelector(".camp-glyph"),r.querySelector("h3"),r.querySelector(".forge-detail")].map((el,i)=>{const b=el.getBoundingClientRect();return Math.round(b.x)+(i?"":"/"+Math.round(b.width));}).join()));
   assert.equal(new Set(rows).size,1,"Forge items use different layouts: "+rows);
   for(const id of await p.locator(".forge-row").evaluateAll(rows=>rows.map(r=>r.dataset.upgrade)))ids.add(id);
  }
  assert.equal(ids.size,23);
  await p.locator("#manage-arsenal").click();await shot(p,"forge-"+viewport.width);
  const before=(await saved(p)).profile;const perk=await p.evaluate(async()=>{const E=await import("/engine.mjs");return E.perks.find(v=>v.id==="fieldkit");});
  assert.match(await p.locator('[data-upgrade=fieldkit]').innerText(),/1 Bomb/);
  assert.deepEqual((await saved(p)).profile,before,"inspection must not spend");
  await p.locator("#buy-fieldkit").scrollIntoViewIfNeeded();
  const position=()=>p.locator("#managementBody").evaluate(el=>el.scrollTop),top=await position();
  await p.locator("#buy-fieldkit").click();assert.equal(await position(),top);
  const glow=p.locator("[data-upgrade=fieldkit].purchase-glow");assert.ok(await glow.isVisible());assert.equal(await glow.evaluate(el=>el.getAnimations().length),0);
  assert.ok(await p.locator("#currencyBtn.purchase-glow").isVisible());const after=(await saved(p)).profile;assert.equal(after.upgrades[perk.id],(before.upgrades[perk.id]||0)+1);assert.equal(after.coins,before.coins-perk.cost*((before.upgrades[perk.id]||0)+1));assert.deepEqual((await saved(p)).run,baseline,"Camp purchases must not mutate the saved run");
  assert.match(await p.locator("[data-upgrade=spark]").innerText(),/Special power/);assert.deepEqual((await saved(p)).profile,after);
  await p.getByRole("tab",{name:"Astrolabe",exact:true}).click();
  assert.match(await p.locator("[data-upgrade=secondwind]").innerText(),/Once per run/);assert.deepEqual((await saved(p)).profile,after);
  await p.emulateMedia({reducedMotion:"no-preference"});
  await p.locator("#buy-secondwind").click();const unlocked=(await saved(p)).profile;assert.ok(unlocked.forgeUnlocks.includes("secondwind"));assert.equal(unlocked.coins,after.coins-90);assert.deepEqual((await saved(p)).run,baseline);
  const bought=p.locator("[data-upgrade=secondwind]");assert.ok(await bought.evaluate(el=>el.getAnimations().some(a=>a.effect.getKeyframes().some(k=>k.boxShadow))));await p.locator("[data-upgrade=secondwind].purchase-glow").waitFor({state:"detached"});await p.emulateMedia({reducedMotion:"reduce"});
  await p.getByRole("tab",{name:"Sanctum",exact:true}).click();
  await p.getByRole("button",{name:/Blueprints/}).click();assert.equal(await p.locator("#modalTitle").innerText(),"Guardian Blueprints");assert.equal(await p.locator("#choices button").count(),1,"Only found blueprints are listed");assert.match(await p.locator("#choices .note").innerText(),/find 9 more/);assert.deepEqual((await saved(p)).profile,unlocked);await p.getByRole("button",{name:/Cooling Core/}).click();assert.ok(await p.getByRole("button",{name:/Craft for/}).isEnabled());await p.screenshot({path:"ui-preview/camp-guardian-blueprint-"+viewport.width+".png"});await p.getByRole("button",{name:/Craft for/}).click();const crafted=(await saved(p)).profile;assert.ok(crafted.craftedGuardianRelics.includes("guardian_coolingcore"));assert.equal(crafted.coins,unlocked.coins-45);assert.equal(await p.getByRole("button",{name:/Craft for/}).count(),0);assert.deepEqual((await saved(p)).run,baseline);await p.getByRole("button",{name:"Back",exact:true}).click();await p.getByRole("button",{name:"Done",exact:true}).click();

  await tab(p,"Journal");assert.equal(await p.locator(".camp-journal-stats strong").count(),3);assert.equal(await p.locator(".run-history").count(),1);await fit(p);await shot(p,"journal-"+viewport.width);await p.locator(".run-history").click();assert.match(await p.locator("#modalTitle").innerText(),/Victory/);await p.getByRole("button",{name:"Close journal",exact:true}).click();await p.getByRole("tab",{name:"Bubbles",exact:true}).click();assert.equal(await p.locator(".bubble-sample").count(),13);assert.ok(await p.locator(".bubble-sample").first().isVisible());await p.getByRole("tab",{name:"History",exact:true}).click();
  await p.locator("#settings").click();assert.equal(await p.locator(".settings-heading").count(),4);assert.equal(await p.getByRole("button",{name:/Cloud save/}).count(),0);assert.ok(await p.getByLabel("Aim sensitivity").isVisible());const doneBox=await p.locator("#modalClose").boundingBox();assert.ok(doneBox&&doneBox.y<180,"Settings Done must be pinned near top");await shot(p,"settings-"+viewport.width);await p.getByRole("button",{name:"Done",exact:true}).click();
  await tab(p,"Camp");assert.match(await p.locator(".camp-saved").innerText(),/Frostpeak/);await p.getByRole("button",{name:"Continue",exact:true}).click();await p.getByRole("button",{name:"Resume Adventure",exact:true}).click();await p.locator("#canvas").waitFor({state:"visible"});assert.equal((await saved(p)).run.world,1);assert.equal((await saved(p)).run.hero,"lumi");assert.equal((await saved(p)).run.flowRules,1);assert.deepEqual((await saved(p)).run,baseline);await p.getByRole("button",{name:"Save and return to camp"}).click();
  assert.deepEqual(errors,[]);results.push({viewport,tabs:5,savedRunUnchanged:true,forgePurchase:true});await ctx.close();
 }
 // A resumed current-rules shop must show what the paid level will do and
 // keep showing that same benefit once the stock is sold.
 for (const stage of ["shop","altar","tools"]) {
  const page=await browser.newPage({reducedMotion:"reduce"});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.goto(url);
  const data=await page.evaluate(async stage=>{
   const E=await import("/engine.mjs"), P=await import("/profile.mjs"), G=await import("/progression.mjs");
   const profile=P.normalize({introDone:true, welcomeSeen:true, runs:6,forgeUnlocks:["relicaltar",...(stage==="tools"?["banishment"]:[])]});
   const run=E.start(31,"expedition","ember",0,0,{rulesVersion:2,progression:G.options(profile,"ember",0),forgeUnlocks:profile.forgeUnlocks});
   run.gold=40;
   run.build={fire:1,precision:1};
   if(stage==="shop"){
    run.phase="shop";run.route="shop";
    run.shop=[{kind:"ability",id:"precision",cost:18},{kind:"ammo",id:"bomb",cost:8}];
    run.ammo.bomb=9;
   }else{
    run.phase="draft";run.offers=["fire","storm","frost"];run.checkpointRelics=["suncoin"];
   }
   return JSON.stringify({profile,run});
  },stage);
  await page.addInitScript(data=>localStorage.setItem("pop-save-v3",data),data);
  await page.reload();
  await page.getByRole("button",{name:"Continue",exact:true}).click();
  if(stage==="shop"){
   assert.ok(await page.locator(".merchant-picture").evaluate(async img=>{await img.decode();return img.naturalWidth>0;}));
   const card=page.locator("[data-purchase=stock-0]");
   assert.match(await card.innerText(),/4 gold/);
   await card.click();
   assert.ok(await card.evaluate(b=>b.disabled&&b.classList.contains("purchase-glow")));
   assert.match(await card.innerText(),/4 gold/);
   assert.doesNotMatch(await card.innerText(),/6 gold/);
   const run=(await saved(page)).run;
   assert.equal(run.gold,22);assert.equal(run.build.precision,2);
  }else{
   const relic=page.locator(".relic-choice"),instead=page.getByRole("button",{name:"Take a relic instead",exact:true});
   await page.locator("#modalTitle").waitFor();if(await instead.isVisible())await instead.click();
   await relic.waitFor();
   await relic.click();
   assert.ok((await saved(page)).run.relics.includes("suncoin"));
  }
  assert.deepEqual(errors,[]);
  await page.close();
 }
 // Tablets and landscape phones must be able to reach every Camp button.
 for(const [width,height] of [[744,1133],[768,1024],[1024,1366],[1280,800],[844,390],[667,375]]){
  const p=await browser.newPage({viewport:{width,height},reducedMotion:"reduce"});await p.goto(url);
  const data=await p.evaluate(async()=>{const E=await import("/engine.mjs"),P=await import("/profile.mjs");return JSON.stringify({profile:P.normalize({introDone:true,welcomeSeen:true,runs:6}),run:E.start(71,"expedition","ember",0,0,{flowRules:1})});});
  await p.addInitScript(data=>localStorage.setItem("pop-save-v3",data),data);await p.reload();await p.locator("#home").waitFor({state:"visible"});
  const navTop=(await p.locator("#tabs").boundingBox()).y;
  for(const b of await p.locator("#campBanner button").all()){await b.scrollIntoViewIfNeeded();const r=await b.boundingBox();assert.ok(r&&r.x>=0&&r.y>=0&&r.x+r.width<=width&&r.y+r.height<=navTop+1,(await b.innerText())+" cut off at "+width+"x"+height);}
  await p.close();
 }
 // Difficulty is one control. It never lists levels the player can't pick.
 {
  const p=await browser.newPage({viewport:{width:320,height:568},reducedMotion:"reduce"});await p.goto(url);
  const data=await p.evaluate(async()=>{const P=await import("/profile.mjs"),profile=P.normalize({introDone:true,welcomeSeen:true,runs:6});profile.progress.best[0]=1;profile.records.worlds[0].wins=2;return JSON.stringify({profile});});
  await p.addInitScript(data=>localStorage.setItem("pop-save-v3",data),data);await p.reload();
  await p.locator("#tabs").getByRole("button",{name:"Worlds",exact:true}).click();await p.locator(".world-gallery .world").first().click();await p.getByRole("button",{name:/^Difficulty/}).click();
  assert.equal(await p.locator("#modalTitle").innerText(),"Difficulty");assert.equal(await p.locator("#choices .choice, #choices .path-info").count(),0);
  assert.ok((await p.locator("#overlay").innerText()).split(/\s+/).length<60);
  const up=p.locator("#choices button").last();let steps=0;while(await up.isEnabled()&&steps<12){await up.click();steps++;}
  assert.equal(await p.locator("#choices button").count(),2);assert.ok(steps>0&&steps<10,"stops at the highest level open: "+steps);
  assert.ok(await p.evaluate(()=>{const c=document.querySelector("#choices");return c.scrollHeight<=c.clientHeight+1;}));await p.close();
 }
 // Picking a Guardian boost is free until the fight starts.
 {
  const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:"reduce"});await p.goto(url);
  const data=await p.evaluate(async()=>{const E=await import("/engine.mjs"),P=await import("/profile.mjs"),G=await import("/progression.mjs");const profile=P.normalize({introDone:true,welcomeSeen:true,runs:6}),run=E.start(31,"expedition","ember",0,0,{rulesVersion:2,progression:G.options(profile,"ember",0)});run.wave=4;run.phase="draft";run.offers=["focus"];E.choose(run,"focus");if(run.phase==="route")E.chooseRoute(run,"trail");run.gold=60;return JSON.stringify({profile,run});});
  await p.addInitScript(data=>localStorage.setItem("pop-save-v3",data),data);await p.reload();
  await p.getByRole("button",{name:"Continue",exact:true}).click();const start=p.getByRole("button",{name:/^Start fight/}),boosts=p.locator(".prep-boost");await start.waitFor();
  assert.equal(await boosts.count(),0,"Boosts wait behind one button");
  const open=p.locator(".prep-open"),pick=async()=>{await open.click();await boosts.first().click();await start.waitFor();};
  assert.ok((await start.boundingBox()).y<(await open.boundingBox()).y,"Start fight must come first");
  await pick();assert.equal(await open.innerText(),"Change boost");assert.equal((await saved(p)).run.gold,60);await pick();assert.equal(await open.innerText(),"Add a boost");
  await pick();const cost=Number((await start.innerText()).match(/for (\d+) gold/)[1]);await start.click();await p.waitForFunction(()=>JSON.parse(localStorage.getItem("pop-save-v3")).run.phase==="play");
  assert.equal((await saved(p)).run.gold,60-cost);await p.close();
 }
 await writeFile("ui-preview/camp-acceptance.json",JSON.stringify(results,null,2));console.log("CAMP_ACCEPTANCE "+JSON.stringify(results));
}finally{await browser?.close();server.kill();}
