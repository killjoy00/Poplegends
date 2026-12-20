import {spawn} from "node:child_process";
import {createRequire} from "node:module";
import assert from "node:assert/strict";

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||"playwright");
const port=Number(process.env.POP_LAYOUT_PORT)||3053,url="http://127.0.0.1:"+port;
const server=spawn(process.execPath,["scripts/serve.mjs"],{env:{...process.env,PORT:String(port)},stdio:"ignore"});
const viewports=[[320,568],[375,667],[679,1024],[680,1024],[768,1024],[820,1180],[1024,768],[1366,768]];
const save=(page)=>page.evaluate(()=>JSON.parse(localStorage.getItem("pop-save-v3")).run);
const controls=["ammo","inspect","gameSettings"];
const ready=async page=>page.locator("#game[data-mode='intro']").waitFor({state:"visible"});
const trace=page=>page.evaluate(ids=>{
 const r=id=>{const e=document.getElementById(id),b=e.getBoundingClientRect(),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return {hidden:e.hidden,disabled:e.disabled,x:b.x,y:b.y,w:b.width,h:b.height,hit:e.contains(hit),textFits:e.scrollWidth<=e.clientWidth+1};};
 const hud=document.querySelector(".game-hud").getBoundingClientRect();
 const dots=[...document.querySelectorAll("#incomingRows i")].map(e=>e.getBoundingClientRect());
 const clippedDots=dots.filter(b=>b.left<hud.left-.5||b.right>hud.right+.5||b.top<hud.top-.5||b.bottom>hud.bottom+.5);
 return {sizes:Object.fromEntries([...ids,"canvas","pressureText","contextLine"].map(id=>[id,r(id)])),dots:dots.length,clippedDots:clippedDots.map(b=>b.toJSON()),scrollY,innerWidth,innerHeight};
},controls);
function check(t,label,insets={left:0,right:0,top:0,bottom:0}){
 for(const id of controls){const v=t.sizes[id];
  if(id==="ammo"&&v.hidden){assert.ok(v.disabled);assert.equal(v.w,0);assert.equal(v.h,0);continue;}
  assert.ok(v.hit,label+" "+id+" must be a topmost hit target");
  assert.ok(v.x>=insets.left&&v.y>=insets.top&&v.x+v.w<=t.innerWidth-insets.right+.5&&v.y+v.h<=t.innerHeight-insets.bottom+.5,label+" "+id+" outside safe edges");
 }
 const b=t.sizes.canvas;
 assert.ok(Math.abs(b.w/b.h-360/620)<.005,label+" canvas distorted");
 assert.equal(t.scrollY,0,label+" page scrolled");
 assert.ok(t.sizes.gameSettings.w>=43.9,label+" Pause target too narrow");
}
const trustedTap=async(page,id)=>{
 const r=await page.locator("#"+id).boundingBox();assert.ok(r,id+" missing");
 await page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
};
let browser;
try{
 for(let i=0;i<70;i++){try{if((await fetch(url)).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||undefined});
 for(const [width,height] of viewports){
  const tag=width+"x"+height,page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
  try{
   await page.goto(url+"?introPreview=2");
   await page.getByRole("button",{name:"Begin adventure",exact:true}).click();
   await page.getByRole("button",{name:"Start your adventure",exact:true}).click();await ready(page);
   const t=await trace(page);check(t,tag);
   assert.ok(t.sizes.pressureText.textFits,tag+" pressure text no longer fits");
   assert.equal(t.dots,17,tag+" missing preview rows");
   assert.deepEqual(t.clippedDots,[],tag+" incoming preview dots clipped");
   if(width===320){assert.ok(t.sizes.canvas.w>=230,"compact board width");assert.ok(t.sizes.inspect.h>=43.9,"compact dock tap height");}
   if(width===375)assert.ok(t.sizes.canvas.w>=277,"SE board width");
   if(width===320||width===768){
    const first=await save(page),c=t.sizes.canvas;
    await page.touchscreen.tap(c.x+247*c.w/360,c.y+575*c.h/620);const swapped=await save(page);
    assert.deepEqual([swapped.current,swapped.next,swapped.totalShots],[first.next,first.current,0],tag+" canvas swap 1");
    await page.touchscreen.tap(c.x+247*c.w/360,c.y+575*c.h/620);const back=await save(page);
    assert.deepEqual([back.current,back.next,back.totalShots],[first.current,first.next,0],tag+" canvas swap 2");
    await trustedTap(page,"inspect");assert.equal(await page.locator("#modalTitle").innerText(),"Powers & relics");
    await page.getByRole("button",{name:"Return to game",exact:true}).tap();
    await trustedTap(page,"gameSettings");assert.equal(await page.locator("#modalTitle").innerText(),"Paused");
    await page.getByRole("button",{name:"Return to game",exact:true}).tap();
    if(!(await page.locator("#ammo").isDisabled())){
     await trustedTap(page,"ammo");assert.equal(await page.locator("#modalTitle").innerText(),"Choose your next shot");
     await page.getByRole("button",{name:"Cancel",exact:true}).tap();
    }
   }
   if(width===768){
    await page.setViewportSize({width:1024,height:768});
    const safe={left:44,right:44,top:12,bottom:21};
    await page.addStyleTag({content:"#game:not([hidden]){--game-safe-left:44px;--game-safe-right:44px;--game-safe-top:12px;--game-safe-bottom:21px}"});
    check(await trace(page),"rotated simulated insets",safe);
    await trustedTap(page,"gameSettings");assert.equal(await page.locator("#modalTitle").innerText(),"Paused");
   }
   console.log(tag,t.sizes.canvas.w.toFixed(1),t.sizes.canvas.h.toFixed(1),"visible dock targets reachable");
  }finally{await page.close();}
 }
}finally{await browser?.close();server.kill();}
