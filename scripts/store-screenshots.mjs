import {chromium} from "playwright";
import {spawn} from "node:child_process";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
const server=spawn(process.execPath,["scripts/serve.mjs"],{env:{...process.env,PORT:"3048"},stdio:"ignore"});
let browser;
try{
 for(let i=0;i<100;i++){try{if((await fetch("http://127.0.0.1:3048")).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
 browser=await chromium.launch({headless:true});
 for(const [type,width,height,scale] of [["phone",402,874,3],["tablet",1032,1376,2]]){
  const dir="store-screenshots/"+type;await mkdir(dir,{recursive:true});
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:scale,isMobile:true,hasTouch:true});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
  await page.goto("http://127.0.0.1:3048");await page.locator("#opening .opening-emblem").evaluate(img=>img.decode());
  async function capture(name){await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(240);await page.screenshot({path:dir+"/"+name+".png",animations:"disabled",fullPage:false});}
  await capture("01-welcome");await page.getByRole("button",{name:"Enter camp",exact:true}).click();await page.locator("#campBanner .banner-art").evaluate(img=>img.decode());await capture("02-camp");
  await page.getByRole("button",{name:/Begin guided Adventure/}).click();
  await page.getByRole("button",{name:"Skip story",exact:true}).click();
  await page.locator("#canvas").waitFor({state:"visible"});
  await capture("03-shooting");
  for(let i=0;i<40;i++){const state=await page.evaluate(async()=>{const E=await import("/engine.mjs"),s=JSON.parse(localStorage.getItem("pop-save-v3")).run;return {phase:s.phase,point:E.guide(s)};});if(state.phase==="draft")break;const g=state.point;assert.ok(g);const box=await page.locator("#canvas").boundingBox();await page.touchscreen.tap(box.x+g.x*box.width/360,box.y+g.y*box.height/620);await page.waitForFunction(n=>JSON.parse(localStorage.getItem("pop-save-v3")).run.totalShots===n,i+1);await page.waitForFunction(()=>document.getElementById("game").dataset.shotState==="ready");}
  await page.locator("#overlay").waitFor({state:"visible"});await capture("04-powers");
  await page.getByRole("button",{name:"Pause",exact:true}).click();await page.getByRole("button",{name:"Save and return to camp",exact:true}).click();await page.locator("#overlay").waitFor({state:"hidden"});
  await page.getByRole("button",{name:"Heroes",exact:true}).click();await capture("05-heroes");
  await page.getByRole("button",{name:"Worlds",exact:true}).click();await capture("06-worlds");
  await page.getByRole("button",{name:"Play",exact:true}).click();await page.getByRole("button",{name:"Popocalypse",exact:false}).first().click();await page.locator("#canvas").waitFor({state:"visible"});await page.locator("#overlay").waitFor({state:"hidden"});await capture("07-popocalypse");
  assert.deepEqual(errors,[]);await page.close();
 }
}finally{await browser?.close();server.kill();}
