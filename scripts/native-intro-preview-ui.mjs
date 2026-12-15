// Exercise the actual generated native web bundle, not a simulated preview flag.
import assert from "node:assert/strict";
import {spawn,execFileSync} from "node:child_process";
import {readFile} from "node:fs/promises";
import {chromium} from "playwright";
const url="http://127.0.0.1:3062";
const source=await readFile("public/index.html","utf8");
const marker=v=>'<meta name="pop-intro-preview" content="'+v+'">';
assert.ok(source.includes(marker(2))&&!source.includes(marker(3)));
const build=async(version)=>{
 execFileSync(process.execPath,["scripts/prepare-mobile.mjs"],{env:{...process.env,POP_NATIVE_INTRO_PREVIEW:String(version)},stdio:"inherit"});
 const html=await readFile("dist/index.html","utf8");
 assert.equal(html,version===3?source.replace(marker(2),marker(3)):source);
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
 // The opt-in bundle must not migrate or replace a saved v2 adventure.
 await build(3);await oldPage.reload();await oldPage.locator("#home").waitFor({state:"visible"});
 assert.equal((await saved(oldPage)).run.introRules,2);
 await oldPage.getByRole("button",{name:"Continue",exact:true}).tap();
 await oldPage.getByRole("button",{name:"Resume tutorial",exact:true}).tap();
 await oldPage.locator("#canvas").waitFor({state:"visible"});
 const resumed=(await saved(oldPage)).run;
 assert.deepEqual(resumed.board,original.board);assert.equal(resumed.rng,original.rng);assert.equal(resumed.introRules,2);
 const fresh=await browser.newContext({viewport:{width:320,height:568},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
 const page=await fresh.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.goto(url);await page.locator("#canvas").waitFor({state:"visible"});
 assert.equal((await saved(page)).run.introRules,3);
 assert.equal((await saved(page)).run.totalShots,0);
 assert.ok(await page.locator("#opening").isHidden()&&await page.locator("#overlay").isHidden());
 const hud=await page.locator("#contextLine").evaluate(el=>{
  const text=el.firstChild,range=document.createRange();range.setStart(text,0);range.setEnd(text,"0% restored".length);
  const a=range.getBoundingClientRect(),b=el.getBoundingClientRect();
  return {text:el.textContent,visible:a.left>=b.left-.5&&a.right<=b.right+.5};
 });
 assert.ok(hud.text.startsWith("0% restored")&&hud.visible,"compact HUD shows restoration before the chapter label");
 assert.deepEqual(errors,[]);await fresh.close();await legacy.close();
 console.log("Native intro QA: default v2, v2 resume in v3 bundle, fresh v3 without query, compact restoration HUD passed");
}finally{await browser?.close();server?.kill();await build(2);}
