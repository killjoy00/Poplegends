// Exercise the actual generated native web bundle, not a simulated preview flag.
import assert from "node:assert/strict";
import {spawn,execFileSync} from "node:child_process";
import {readFile} from "node:fs/promises";
import {chromium} from "playwright";
const url="http://127.0.0.1:3062";
const source=await readFile("public/index.html","utf8");
const marker=v=>'<meta name="pop-intro-preview" content="'+v+'">';
const grove='<meta name="pop-first-expedition" content="grove">';
assert.ok(source.includes(grove)&&source.includes(marker(3))&&!source.includes(marker(2)));
const build=async(version)=>{
 const env={...process.env};delete env.POP_NATIVE_INTRO_PREVIEW;
 if(version!==undefined)env.POP_NATIVE_INTRO_PREVIEW=String(version);
 execFileSync(process.execPath,["scripts/prepare-mobile.mjs"],{env,stdio:"inherit"});
 const html=await readFile("dist/index.html","utf8");
 assert.equal(html,version===undefined?source:source.replace(grove,"").replace(marker(3),marker(version)));
 assert.equal(await readFile("public/index.html","utf8"),source);
};
let browser,server;
const saved=page=>page.evaluate(()=>JSON.parse(localStorage.getItem("pop-save-v3")));
try{
 await build(2);
 server=spawn(process.execPath,["scripts/serve.mjs"],{env:{...process.env,PORT:"3062",POP_WEB_ROOT:"dist"},stdio:"ignore"});
 for(let i=0;i<100;i++){try{if((await fetch(url)).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
 browser=await chromium.launch({headless:true});
 const legacy=await browser.newContext({viewport:{width:320,height:568},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
 const oldPage=await legacy.newPage();await oldPage.goto(url);
 await oldPage.getByRole("button",{name:"Begin adventure",exact:true}).tap();
 await oldPage.getByRole("button",{name:"Start your adventure",exact:true}).tap();
 await oldPage.locator("#canvas").waitFor({state:"visible"});
 const original=(await saved(oldPage)).run;assert.equal(original.introRules,2);
 // Both guided versions must survive installing the Grove bundle.
 await build(3);
 const previous=await browser.newContext({viewport:{width:320,height:568},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
 const v3=await previous.newPage();await v3.goto(url);await v3.locator("#canvas").waitFor({state:"visible"});
 const before=(await saved(v3)).run;
 assert.equal(before.introRules,3);
 assert.match(await v3.locator("#contextLine").innerText(),/^0% restored/);
 await build();await oldPage.reload();await oldPage.locator("#home").waitFor({state:"visible"});
 assert.equal((await saved(oldPage)).run.introRules,2);
 await oldPage.getByRole("button",{name:"Continue",exact:true}).tap();
 await oldPage.locator("#canvas").waitFor({state:"visible"});
 const resumed=(await saved(oldPage)).run;
 assert.deepEqual(resumed.board,original.board);assert.equal(resumed.rng,original.rng);assert.equal(resumed.introRules,2);
 await v3.reload();await v3.getByRole("button",{name:"Continue",exact:true}).tap();
 await v3.locator("#canvas").waitFor({state:"visible"});
 const after=(await saved(v3)).run;
 assert.equal(after.introRules,3);assert.deepEqual(after.board,before.board);assert.equal(after.rng,before.rng);
 await previous.close();
 const fresh=await browser.newContext({viewport:{width:320,height:568},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
 const page=await fresh.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.goto(url);await page.locator("#canvas").waitFor({state:"visible"});
 const first=(await saved(page)).run;
 assert.equal(first.mode,"expedition");assert.equal(first.opening,"grove");
 assert.equal(first.heroShot,undefined);assert.equal(first.feedRemaining,0);
 assert.equal((await saved(page)).run.totalShots,0);
 assert.ok(await page.locator("#opening").isHidden()&&await page.locator("#overlay").isHidden());
 const hud=await page.locator("#contextLine").evaluate(el=>{
  const text=el.firstChild,range=document.createRange();range.setStart(text,0);range.setEnd(text,text.length);
  const a=range.getBoundingClientRect(),b=el.getBoundingClientRect();
  return {text:el.textContent,visible:a.left>=b.left-.5&&a.right<=b.right+.5};
 });
 assert.ok(hud.text.includes("Ember")&&hud.text.includes("Volt")&&hud.visible,"compact HUD shows both starter choices");
 // Returning players with an already completed introduction must remain in Camp.
 const returning=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
 const returningPage=await returning.newPage();
 const completedProfile=await oldPage.evaluate(async()=>{const P=await import("/profile.mjs");return P.normalize({introDone:true,welcomeSeen:true,coins:123,runs:4});});
 await returningPage.addInitScript(profile=>localStorage.setItem("pop-save-v3",JSON.stringify({profile,run:null})),completedProfile);
 await returningPage.goto(url);await returningPage.locator("#home").waitFor({state:"visible"});
 const returned=await saved(returningPage);assert.equal(returned.run,null);assert.equal(returned.profile.coins,123);assert.equal(returned.profile.runs,4);assert.equal(returned.profile.introDone,true);
 assert.ok(await returningPage.locator("#opening").isHidden()&&await returningPage.locator("#game").isHidden());
 // Keep the explicit web regression/rollback route available on a default Grove bundle.
 const rollback=await browser.newContext({viewport:{width:320,height:568},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
 const rollbackPage=await rollback.newPage();await rollbackPage.goto(url+"?introPreview=2");
 await rollbackPage.getByRole("button",{name:"Begin adventure",exact:true}).tap();
 await rollbackPage.getByRole("button",{name:"Start your adventure",exact:true}).tap();
 assert.equal((await saved(rollbackPage)).run.introRules,2);
 assert.deepEqual(errors,[]);await rollback.close();await returning.close();await fresh.close();await legacy.close();
 console.log("Native intro QA: default Grove, v2 and v3 save resume, returning Camp, explicit v2 fallback and compact hero choice passed");
}finally{await browser?.close();server?.kill();await build();}
