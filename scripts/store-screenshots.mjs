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
  await page.goto("http://127.0.0.1:3048");await page.locator("#campBanner img").evaluate(img=>img.decode());
  async function capture(name){await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(240);await page.screenshot({path:dir+"/"+name+".png",animations:"disabled",fullPage:false});}
  await capture("01-camp");
  await page.getByRole("button",{name:/Begin guided expedition/}).click();
  await page.getByRole("button",{name:"Skip story",exact:true}).click();
  await page.locator("#canvas").waitFor({state:"visible"});
  await capture("02-shooting");
  const g=await page.evaluate(async()=>{const E=await import("/engine.mjs");return E.guide(JSON.parse(localStorage.getItem("pop-save-v3")).run);});
  const box=await page.locator("#canvas").boundingBox();
  await page.touchscreen.tap(box.x+g.x*box.width/360,box.y+g.y*box.height/620);
  await page.locator("#overlay").waitFor({state:"visible"});await capture("03-powers");
  await page.getByRole("button",{name:/Return to camp|Save and return to camp/}).first().click();
  await page.getByRole("button",{name:"Heroes",exact:true}).click();await capture("04-heroes");
  await page.getByRole("button",{name:"Worlds",exact:true}).click();await capture("05-worlds");
  await page.getByRole("button",{name:"Play",exact:true}).click();await page.getByRole("button",{name:"Popocalypse",exact:false}).first().click();await page.locator("#canvas").waitFor({state:"visible"});await capture("06-popocalypse");
  assert.deepEqual(errors,[]);await page.close();
 }
}finally{await browser?.close();server.kill();}
