// Fresh contexts only. No injected storage or engine mutation.
import {chromium} from "playwright";
import {spawn} from "node:child_process";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
import {chooseShot} from "./balance-expedition.mjs";

const url="http://127.0.0.1:3073",out="ui-preview/first-expedition";
await mkdir(out,{recursive:true});
const server=spawn(process.execPath,["scripts/serve.mjs"],{env:{...process.env,PORT:"3073"}});
const saved=page=>page.evaluate(()=>JSON.parse(localStorage.getItem("pop-save-v3")));
async function shoot(page,x,y){
 const {run}=await saved(page);
 const box=await page.locator("#canvas").boundingBox();
 await page.touchscreen.tap(box.x+x*box.width/360,box.y+y*box.height/620);
 await page.waitForFunction(n=>JSON.parse(localStorage.getItem("pop-save-v3")).run.totalShots===n+1&&document.getElementById("game").dataset.shotState==="ready",run.totalShots);
 return (await saved(page)).run;
}
let browser;
try{
 for(let i=0;i<100;i++){
  try{if((await fetch(url)).ok)break;}catch{}
  await new Promise(r=>setTimeout(r,100));
 }
 browser=await chromium.launch();
 for(const [opening,width,height,hero] of [["grove",320,568,"volt"],["rush",390,844,"ember"],["trail",375,667,"ember"],["grove",430,932,"volt"],["grove",820,1180,"volt"]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.goto(opening==="grove"?url:url+"/?opening="+opening);
  await page.locator("#canvas").waitFor({state:"visible"});
  const start=(await saved(page)).run;
  assert.equal(start.opening,opening);
  assert.equal(start.mode,"expedition");
  for(const id of ["score","gold","ammo"])assert.ok(await page.locator("#"+id).isHidden(),id);
  for(const id of ["inspect","gameSettings"])assert.ok(await page.locator("#"+id).isVisible(),id);
  const prefix=out+"/"+opening+"-"+width;
  await page.screenshot({path:prefix+".png"});
  if(opening!=="trail"){
   let s=await shoot(page,hero==="volt"?220:140,168);
   for(const id of ["score","gold"])assert.ok(await page.locator("#"+id).isVisible(),id);
   assert.equal(s.hero,hero);assert.ok(s.last.dropped>=10);
   assert.equal((await saved(page)).profile.hero,hero);
   await page.goto(url);
   await page.getByRole("button",{name:"Continue",exact:true}).tap();
   await page.locator("#canvas").waitFor({state:"visible"});
   assert.deepEqual((await saved(page)).run.board,s.board);
   // The opposite stem may be available on swap, but Volt can draw a
   // different next color. Play the actual loadout until the board clears.
   while(s.phase==="play"&&s.totalShots<15){
    const a=chooseShot(E,s,"greedy",Math.random);
    if(a.swap){const box=await page.locator("#canvas").boundingBox();await page.touchscreen.tap(box.x+247*box.width/360,box.y+575*box.height/620);}
    s=await shoot(page,a.x,a.y);
   }
   assert.equal(s.phase,"draft");
   const cards=page.locator("#choices [data-upgrade]");
   await cards.first().waitFor({state:"visible"});
   assert.equal(await cards.count(),3);
   // Visibility alone is true while the third card is still fading in.
   await page.waitForFunction(()=>[...document.querySelectorAll("#choices [data-upgrade]")].every(card=>{
    const box=card.getBoundingClientRect();
    return Number(getComputedStyle(card).opacity)===1&&card.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2));
   }),null,{timeout:5000});
   await page.screenshot({path:prefix+"-powers.png",animations:"disabled"});
   await page.locator('[data-upgrade="wild"]').tap();
   const next=(await saved(page)).run;
   assert.equal(next.firstPower,"wild");assert.equal(next.wave,2);
   assert.equal(next.phase,"play");assert.equal(next.hero,hero);
  }
  console.log(opening,hero,"touch checks passed");
  assert.deepEqual(errors,[]);
  await page.close();
 }
}finally{await browser?.close();server.kill();}
