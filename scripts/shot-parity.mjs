// Same 600 snapshots per browser. Compare steering, preview, actual attachment and bank count.
import {chromium,webkit} from "playwright";
import {spawn} from "node:child_process";
import {once} from "node:events";
import assert from "node:assert/strict";
const server=spawn(process.execPath,["scripts/serve.mjs"],{env:{...process.env,PORT:"3058"}});
const results=[];
try{
 await once(server.stdout,"data");
 for(const engine of [chromium,webkit]){
  const browser=await engine.launch();
  try{
   const rows=[];
   for(const [width,height] of [[320,568],[390,844],[768,1024]]){
    // Keep one WebKit process per viewport and reset the save before each fresh document.
    const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true});
    await page.addInitScript(()=>localStorage.clear());
    for(const dx of [44,0,-2,2,-8,8,-60,60,-84,84]){
     await page.goto("http://127.0.0.1:3058/");
     const canvas=page.locator("#canvas");
     await canvas.waitFor({state:"visible"});
     const rect=await canvas.boundingBox();
     // Exercise a real captured pointer through the UI before sampling engine snapshots.
     const x=rect.x+rect.width/2,y=rect.y+rect.height*568/620;
     await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+dx,y);
     await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
     const preview=await canvas.getAttribute("data-aim-cell");
     await page.mouse.up();
     assert.match(preview,/^\d+:\d+$/);
     assert.equal(await canvas.getAttribute("data-shot-cell"),preview);
     await page.waitForFunction(()=>JSON.parse(localStorage.getItem("pop-save-v3"))?.run.totalShots===1);
     const slot=await page.evaluate(()=>JSON.parse(localStorage.getItem("pop-save-v3")).run.last.projectiles[0].slot);
     assert.equal(slot.join(":"),preview);
     if(dx===0||Math.abs(dx)===8){
      const run=await page.evaluate(()=>JSON.parse(localStorage.getItem("pop-save-v3")).run);
      assert.equal(run.opening,"grove");
      if(dx===0)assert.equal(run.heroShot,undefined,"center miss leaves both heroes available");
      else{
       assert.equal(run.heroShot,1);
       assert.equal(run.hero,dx<0?"ember":"volt");
       assert.equal(run.last.dropped,dx<0?11:13);
      }
     }
    }
    const rect=await page.locator("#canvas").boundingBox();
    rows.push(...await page.evaluate(async w=>{
     const E=await import("/engine.mjs"),L=await import("/launcher-input.mjs");
     const out=[];
     for(let i=0;i<200;i++){
      const s=E.start(1009+7919*i,"expedition",E.heroes[i%8].id,0,i%5,{flowRules:1,formationRules:2,duelRules:4});
      const dx=(i*37%181)-90,origin=L.LAUNCHER;
      const live=L.aimGesture(origin,{x:180+360*dx/w,y:568},{precision:true,launcherCssDx:dx,sensitivity:[35,70,100,150][i%4]});
      const p=L.releaseAim(live,origin,true),t=E.volleyPaths(s,live.x,live.y)[0];
      const result=E.shoot(s,p.x,p.y),first=result.projectiles?.[0];
      if(!t.slot||first?.slot.join()!==t.slot.join()||first.banks!==t.banks)throw Error("release "+i);
      out.push([i,...first.slot,first.banks,result.matched,result.dropped]);
     }
     return out;
    },rect.width));
    await page.close();
   }
   assert.equal(rows.length,600);
   console.log(engine.name(),rows.length,"shots",rows.filter(r=>r[3]).length,"banks");
   results.push(rows);
  }finally{await browser.close();}
 }
 assert.deepEqual(results[0],results[1]);
}finally{server.kill();}
