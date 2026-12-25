// Cloud saves and the full game in the real app, with a pretend iCloud and store.
import assert from "node:assert/strict";
import {chromium} from "playwright";
import {spawn} from "node:child_process";
import {mkdir} from "node:fs/promises";
const server=spawn(process.execPath,["scripts/serve.mjs"],{env:{...process.env,PORT:"3063"},stdio:"ignore"}),url="http://127.0.0.1:3063";
const fake=`
const call=(name,...a)=>window.fakeService(name,...a);
const ok=async(...a)=>{const r=await call(...a);if(r?.error)throw Object.assign(Error(r.error),{code:r.error});return r;};
export const cloud={name:"iCloud",account:()=>ok("account"),signIn:()=>ok("signIn"),load:()=>ok("load"),save:t=>ok("save",t),onChange:f=>window.cloudChanged=f};
export const store={name:"the App Store",price:()=>ok("price"),owned:()=>ok("owned"),purchase:()=>ok("purchase"),restore:()=>ok("restore"),onChange:f=>window.purchaseChanged=f};`;
let browser;
try{
 for(let i=0;i<60;i++){try{if((await fetch(url)).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
 await mkdir("ui-preview",{recursive:true});browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
 const icloud={docs:[]},errors=[];
 async function device(save,{owned=false,early=false,viewport={width:390,height:844}}={}){
  const ctx=await browser.newContext({viewport,isMobile:true,hasTouch:true,reducedMotion:"reduce"}),p=await ctx.newPage();
  const phone={owned,early,buy:"owned",price:"$4.99",cloud:{ready:true},p};
  p.on("pageerror",e=>errors.push(e.message));
  await p.exposeFunction("fakeService",(name,arg)=>{
   if(name==="account")return phone.cloud;
   if(name==="signIn")return (phone.cloud={ready:true}).ready;
   if(name==="load")return phone.broken?{error:"failed"}:icloud.docs;
   if(name==="save"){icloud.docs=[arg];return;}
   if(name==="price")return phone.price||{error:"unavailable"};
   if(name==="owned")return {owned:phone.owned,early:phone.early};
   if(name==="purchase"){if(phone.buy==="owned")phone.owned=true;return phone.buy==="failed"?{error:"failed"}:phone.buy;}
   if(name==="restore")return phone.owned;
  });
  await p.route("**/services.mjs",r=>r.fulfill({contentType:"text/javascript",body:fake}));
  if(save)await p.addInitScript(v=>{if(!localStorage.getItem("pop-save-v3"))localStorage.setItem("pop-save-v3",v);},JSON.stringify(save));
  await p.goto(url);
  phone.saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem("pop-save-v3")));
  phone.tab=n=>p.locator("#tabs").getByRole("button",{name:n,exact:true}).click();
  phone.press=n=>p.getByRole("button",{name:n,exact:typeof n==="string"}).click();
  phone.title=()=>p.locator("#modalTitle").innerText();
  phone.until=f=>p.waitForFunction(f,null,{timeout:15000});
  return phone;
 }
 const base={introDone:true,welcomeSeen:true,coins:300,runs:9,wins:4,unlockedWorld:2,world:1,heroXP:{lumi:120},earlyPlayer:false};
 const seeded=await (async()=>{const p=await browser.newPage();await p.goto(url);const v=await p.evaluate(async base=>{const E=await import("/engine.mjs"),P=await import("/profile.mjs"),s=E.start(31,"expedition","lumi",0,1);s.runId="saved";return {profile:P.normalize(base),run:s};},base);await p.close();return v;})();

 // A new player: two worlds and the Daily Challenge are free.
 for(const viewport of [{width:320,height:568},{width:390,height:844},{width:768,height:1024}]){
  icloud.docs=[];const a=await device({profile:seeded.profile,run:null},{viewport}),p=a.p;
  await p.locator("#home").waitFor();
  assert.match(await p.locator(".camp-other-modes").innerText(),/Full game/);
  await p.getByRole("button",{name:"Popocalypse, full game"}).click();
  assert.equal(await a.title(),"Unlock the full game?");
  await p.getByRole("button",{name:"Unlock for $4.99"}).waitFor();
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  const box=await p.getByRole("button",{name:"Not now"}).boundingBox();assert.ok(box&&box.y+box.height<=viewport.height,"every action fits");
  await p.screenshot({path:"ui-preview/full-game-"+viewport.width+".png"});
  a.buy="canceled";await a.press("Unlock for $4.99");await a.until(()=>!document.querySelector("#modalActions button").disabled);assert.equal(await p.locator("#choices .note").innerText(),"");
  a.buy="failed";await a.press("Unlock for $4.99");await p.getByText("That didn’t go through. Try again.").waitFor();
  a.buy="pending";await a.press("Unlock for $4.99");await p.getByText("Waiting for approval. The full game unlocks when it goes through.").waitFor();
  await a.press("Restore purchase");await p.getByText("No purchase found for this account.").waitFor();
  await a.press("Not now");assert.equal((await a.saved()).run,null);
  // Starter hero Volt's story is in Storm Isles (World 4) and requires the full game.
  await a.tab("Heroes");await p.locator("#pick-volt").click();await p.getByRole("tab",{name:"Story",exact:true}).click();
  await p.getByRole("button",{name:/Start The Missing Thunder/}).click();
  assert.equal(await a.title(),"Unlock the full game?");await a.press("Not now");
  await a.tab("Worlds");await p.screenshot({path:"ui-preview/full-game-worlds-"+viewport.width+".png"});
  const worlds=p.locator(".world-gallery .world");
  assert.doesNotMatch(await worlds.nth(1).innerText(),/Full game|Locked/);assert.match(await worlds.nth(2).innerText(),/Full game/);assert.match(await worlds.nth(3).innerText(),/Locked/);
  await worlds.nth(2).click();a.buy="owned";await a.press("Unlock for $4.99");
  await a.until(()=>!document.querySelector(".world-gallery").innerText.includes("Full game"));
  assert.equal((await a.saved()).profile.fullGame,true);
  await worlds.nth(2).click();await a.tab("Camp");await p.getByRole("button",{name:"Popocalypse",exact:true}).click();await p.locator("#canvas").waitFor({state:"visible"});
  // A refund locks it again the next time the store answers, even with Cinderforge still selected.
  a.owned=false;await p.reload();await a.until(()=>JSON.parse(localStorage.getItem("pop-save-v3")).profile.fullGame===false);
  await p.getByRole("button",{name:"Launch adventure",exact:true}).click();await a.press("Play Adventure");
  assert.equal(await a.title(),"Unlock the full game?");await a.press("Not now");
  await p.context().close();
 }
 // The Daily Challenge needs no purchase, and the store being away blocks nothing free.
 icloud.docs=[];const d=await device({profile:seeded.profile,run:null});d.price=null;
 await d.p.getByRole("button",{name:"Popocalypse, full game"}).click();await d.p.getByText("Couldn’t reach the App Store. Try again.").waitFor();await d.press("Not now");
 await d.press("Daily Challenge");await d.p.locator("#canvas").waitFor({state:"visible"});await d.p.context().close();
 // Anyone who played before the purchase existed keeps everything.
 const old=structuredClone(seeded);delete old.profile.earlyPlayer;delete old.profile.fullGame;
 icloud.docs=[];const e=await device({profile:old.profile,run:null});await e.p.locator("#home").waitFor();
 assert.doesNotMatch(await e.p.locator(".camp-other-modes").innerText(),/Full game/);await e.p.locator("#settings").click();assert.match(await e.p.locator(".settings-owned").innerText(),/Full game\s*Unlocked/);await e.p.context().close();
 icloud.docs=[];const f=await device({profile:seeded.profile,run:null},{early:true});await f.p.getByRole("button",{name:"Popocalypse",exact:true}).waitFor();await f.p.context().close();

 // Two devices. The second one starts fresh and is offered the first one's game.
 icloud.docs=[];
 const one=await device(seeded);await one.p.locator("#home").waitFor();
 await one.until(()=>JSON.parse(localStorage.getItem("pop-cloud-v1")||"{}").sent);
 const two=await device(null);
 await two.p.getByRole("button",{name:"Load saved game",exact:true}).waitFor({timeout:15000});await two.p.screenshot({path:"ui-preview/cloud-offer.png"});
 await two.press("Load saved game");await two.until(()=>JSON.parse(localStorage.getItem("pop-save-v3")).profile.runs===9);
 let v=await two.saved();assert.deepEqual([v.profile.coins,v.profile.unlockedWorld,v.run.runId],[300,2,"saved"]);
 assert.match(await two.p.locator(".camp-saved").innerText(),/Frostpeak.*Lumi/);
 // Spend on one device, then open the other.
 await two.tab("Forge");await two.p.locator("#buy-fieldkit").click();const spent=(await two.saved()).profile.coins;assert.ok(spent<300);
 await two.until(()=>{const c=JSON.parse(localStorage.getItem("pop-cloud-v1"));return c.sent?.c?.coins<0;});
 await one.p.evaluate(()=>window.cloudChanged());await one.until(()=>JSON.parse(localStorage.getItem("pop-save-v3")).profile.coins<300);
 v=await one.saved();assert.equal(v.profile.coins,spent);assert.equal(v.profile.upgrades.fieldkit,1);
 // Settings says what is happening, and a failure can be retried.
 one.broken=true;await one.p.evaluate(()=>window.cloudChanged());await one.p.waitForTimeout(300);
 await one.p.locator("#settings").click();assert.equal(await one.p.locator("#cloudState").innerText(),"Not saved");
 await one.press(/^Cloud save/);assert.match(await one.p.locator("#modalDesc").innerText(),/still on this device/);await one.p.screenshot({path:"ui-preview/cloud-error.png"});
 one.broken=false;await one.press("Try again");await one.p.getByRole("button",{name:"Try again"}).waitFor({state:"detached"});await one.p.screenshot({path:"ui-preview/cloud-on.png"});
 await one.press("Back");await one.p.screenshot({path:"ui-preview/settings-services.png",fullPage:true});
 // iCloud quota notification surfaces an error without looping.
 await one.p.evaluate(()=>window.cloudChanged({reason:"quota"}));assert.equal(await one.p.locator("#cloudState").innerText(),"Not saved");
 one.cloud={ready:false,signIn:true};await one.press("Done");await one.p.evaluate(()=>window.cloudChanged());await one.p.waitForTimeout(300);
 await one.p.locator("#settings").click();assert.equal(await one.p.locator("#cloudState").innerText(),"Sign in");await one.press(/^Cloud save/);await one.press("Sign in");await one.p.getByRole("button",{name:"Sign in"}).waitFor({state:"detached"});
 await one.p.context().close();await two.p.context().close();

 // Account switching (Google Play Games): modal refreshes out of other-account immediately.
 icloud.docs=[];
 const acct=await device({profile:seeded.profile,run:null});
 acct.cloud={ready:true,id:"acct-one"};await acct.p.locator("#home").waitFor();
 await acct.p.evaluate(()=>window.cloudChanged());
 await acct.until(()=>JSON.parse(localStorage.getItem("pop-cloud-v1")||"{}").account==="acct-one");
 icloud.docs=[];acct.cloud={ready:true,id:"acct-two"};
 await acct.p.evaluate(()=>window.cloudChanged());await acct.p.waitForTimeout(300);
 await acct.p.locator("#settings").click();assert.equal(await acct.p.locator("#cloudState").innerText(),"Paused");
 await acct.press(/^Cloud save/);await acct.press("Switch account");
 await acct.p.getByRole("button",{name:"Switch account"}).waitFor({state:"detached"});
 assert.equal((await acct.saved()).profile.runs,0);
 await acct.p.context().close();

 assert.deepEqual(errors,[]);console.log("Cloud saves and full game verified");
}finally{await browser?.close();server.kill();}
