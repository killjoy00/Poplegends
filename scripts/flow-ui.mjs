// Full motion-enabled first stages on two mobile viewport sizes from the actual
// new-game entry point. Record uninterrupted video rather than staged screenshots.
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {chooseShot} from './balance-expedition.mjs';
const server=spawn(process.execPath,['scripts/serve.mjs'],{env:{...process.env,PORT:'3053'},stdio:'ignore'});
const url='http://127.0.0.1:3053',saved=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('pop-save-v3')).run);
let browser;
try{
 for(let i=0;i<60;i++){try{if((await fetch(url)).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
 await mkdir('ui-preview',{recursive:true});browser=await chromium.launch({headless:true});const results=[];
 for(const viewport of [{width:390,height:844},{width:320,height:568}]){
  const ctx=await browser.newContext({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,recordVideo:{dir:'ui-preview',size:viewport}}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(()=>{if(!localStorage.getItem('pop-save-v3')){localStorage.setItem('pop-save-v3',JSON.stringify({profile:{welcomeSeen:true,introDone:true,reduced:false,tapAim:false,animationSpeed:100,hero:'ember',companion:'moth',world:0},run:null}));}Date.now=()=>2050;});
  await page.goto(url);await page.getByRole('button',{name:'Launch adventure',exact:true}).click();await page.getByRole('button',{name:/Play Adventure/}).click();await page.locator('#canvas').waitFor({state:'visible'});
  const initial=await saved(page),bounds=await page.locator('#canvas').boundingBox();assert.equal(initial.flowRules,1);assert.equal(initial.finaleRules,1);assert.equal(initial.formationRules,2);assert.equal(initial.duelRules,4);assert.equal(initial.guardianAmmoRules,1);assert.equal(initial.formationSeed,2050);assert.ok(Object.keys(initial.board).length>=45);assert.equal(initial.offset,0);assert.equal(initial.feedRemaining,4);assert.match(await page.locator('#goalCount').textContent(),/8 rows/);
  // An unpowered run should not spend board space on an empty dock.
  assert.ok(await page.locator('.special-dock').isHidden(),'empty special dock must collapse');
  assert.ok(bounds.width>=viewport.width*(viewport.width===320?.69:.93),'phone board too narrow: '+bounds.width);
  assert.ok(Math.abs(bounds.width/bounds.height-360/620)<.003,'board aspect changed');
  const minActionHeight=viewport.height<=650?40:44;
  assert.ok(await page.locator('#ammo').isHidden());assert.ok(await page.locator('#ammo').isDisabled());assert.equal(await page.locator('.controls button:visible').count(),2);
  for(const action of await page.locator('.controls button:visible').all()){
   const hit=await action.boundingBox();assert.ok(hit&&hit.height>=minActionHeight-.1,'action clipped or too small');
   assert.ok(hit.y>=0&&hit.y+hit.height<=viewport.height+.1,'action outside viewport');
  }
  await page.screenshot({path:'ui-preview/flow-opening-'+viewport.width+'.png'});
  let rows=0,shots=0,removed=0;const series=[];
  while(shots<100){const state=await saved(page);if(state.phase!=='play')break;
   await page.waitForFunction(()=>document.getElementById('game').dataset.shotState==='ready');
   const p=await page.evaluate(async src=>{const E=await import('/engine.mjs'),s=JSON.parse(localStorage.getItem('pop-save-v3')).run;return Function('return ('+src+')')()(E,s,'tactical',()=>.5);},chooseShot.toString());assert.ok(p);
   const b=await page.locator('#canvas').boundingBox();for(const k of ['x','y','width','height'])assert.ok(Math.abs(b[k]-bounds[k])<1,'playfield moved: '+k);
   const tap=async(x,y)=>page.touchscreen.tap(b.x+x*b.width/360,b.y+y*b.height/620);
   if(p.swap)await tap(247,575);await tap(p.x,p.y);
   await page.waitForFunction(n=>JSON.parse(localStorage.getItem('pop-save-v3')).run.totalShots===n,state.totalShots+1,{timeout:10000});await page.waitForFunction(()=>document.getElementById('game').dataset.shotState==='ready');const next=await saved(page);shots++;removed+=next.last.removed.length+(next.last.finish?.left||0);
   assert.equal(next.offset,0);assert.equal(next.flowBudget,initial.flowBudget);assert.deepEqual(next.flowReserve,initial.flowReserve);assert.equal(next.flowInitial+next.flowInjected+next.flowPlaced-removed,Object.keys(next.board).length);
   if(next.last.rowArrival){rows+=2;assert.deepEqual(next.last.rowArrival.cells,initial.flowReserve[state.flowCursor]);assert.equal(next.last.rowArrival.ceilingAdvance,0);await page.screenshot({path:'ui-preview/flow-feed-'+viewport.width+'-'+rows+'.png'});}
   if(next.phase==='play'&&!next.feedRemaining)assert.match(await page.locator('#pressureText').textContent(),/No more rows/);
   series.push({shot:shots,live:Object.keys(next.board).length,rowsLeft:next.feedRemaining*2,reason:next.last.rowArrival?.reason,matched:next.last.matched,dropped:next.last.dropped});
  }
  const end=await saved(page);assert.equal(end.phase,'draft');assert.ok(end.last.finish.left<=12);assert.equal(end.last.finish.gold,end.stageResults.at(-1).finishGold);assert.equal(end.feedRemaining,0);assert.equal(rows,8);assert.equal(Object.keys(end.board).length,0);await page.locator('.expedition-upgrade').first().waitFor({state:'visible'});assert.equal(end.styleRules,1);assert.equal(await page.locator('.expedition-confirm').count(),0);await page.screenshot({path:'ui-preview/flow-draft-'+viewport.width+'.png'});
  assert.equal(end.openingRules,1);
  assert.ok(await page.locator('#choices > :first-child').evaluate(e=>e.classList.contains('expedition-upgrade')));
  await page.locator('.path-guide').tap();
  assert.equal(await page.locator('.recipe:visible').count(),6);
  await page.getByRole('button',{name:/Show all \d+ combos/}).tap();
  await page.locator('.recipe.apex').first().waitFor();
  assert.equal(await page.locator('.recipe').count(),21);
  await page.locator('.recipe:not(:disabled)').first().tap();
  assert.ok((await saved(page)).progression.target);
  await page.getByRole('button',{name:'Back',exact:true}).tap();
  const nextContext=await page.locator('.expedition-context').first().textContent();assert.match(nextContext,/Stage 2\/5/);assert.match(nextContext,/Guardian:/);const choice=page.locator('.expedition-upgrade').first();const selected=await choice.getAttribute('data-upgrade');await choice.tap();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('pop-save-v3')).run.wave===2);const next=await saved(page);assert.equal(next.upgradeHistory.at(-1).id,selected);assert.equal(next.flowRules,1);assert.equal(next.formationRules,2);assert.equal(next.duelRules,4);assert.equal(next.feedRemaining,5);assert.equal(next.feedAt,9+(next.build.lullaby||0),"World 1 stage two has 6 shots plus 3 for its calm pace, plus any newly chosen Lullaby ranks");assert.equal(next.flowCursor,0);assert.ok(Object.keys(next.board).length>=45);assert.equal(next.phase,'route');
  await page.locator('.route-shop').waitFor();
  assert.match(await page.locator('.route-shop').textContent(),/Spend gold on powers, relics, ammo/);
  if(await page.locator('.route-trail').count()){const trailText=await page.locator('.route-trail').textContent();assert.equal(trailText.split('Standard board').length-1,1,'Lantern Trail must not repeat Standard board');}
  await page.locator('.route-shop').scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  await page.screenshot({path:'ui-preview/routes-'+viewport.width+'.png'});
  await page.locator('.route-shop').tap();
  assert.equal((await saved(page)).phase,'shop');
  await page.getByRole('button',{name:'Continue adventure',exact:true}).waitFor();
  assert.equal(await page.getByRole('button',{name:/Double /}).count(),0);
  await page.locator('summary').filter({hasText:'Power upgrades'}).tap();
  assert.ok(await page.getByRole('button',{name:/Double /}).count());
  const legendary=(await saved(page)).shop.find(item=>item.tier==="Legendary");
  const effect=await page.evaluate(async id=>(await import("/mastery.mjs")).legendary[id],legendary.id);
  assert.ok(effect&&(await page.locator('#choices').textContent()).includes(effect));
  const card=page.locator('#choices button').filter({hasText:effect});
  assert.equal((await card.textContent()).split('Legendary · ').length,2);
  await card.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  await page.screenshot({path:'ui-preview/merchant-'+viewport.width+'.png'});
  await page.getByRole('button',{name:'Continue adventure',exact:true}).tap();
  assert.equal((await saved(page)).phase,'play');
  await page.screenshot({path:'ui-preview/flow-stage2-'+viewport.width+'.png'});
  assert.deepEqual(errors,[]);results.push({viewport,shots,rows,series});const video=page.video();await ctx.close();await video.saveAs('ui-preview/flow-stage-'+viewport.width+'.webm');
 }
 // Real saved runs with a signature must retain its dock even while charging.
 // Check both phones, then open Settings to verify the board is still usable.
 for(const viewport of [{width:390,height:844},{width:320,height:568}]){
  const ctx=await browser.newContext({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.goto(url);
  const fixture=await page.evaluate(async()=>{const E=await import('/engine.mjs'),P=await import('/profile.mjs');
   const profile=P.normalize({introDone:true,welcomeSeen:true,hero:'ember',world:0});
   const run=E.start(2050,'expedition','ember',0,0,{flowRules:1,formationRules:2,duelRules:2,signatureUnlocked:true});
   return JSON.stringify({profile,run});
  });
  await page.addInitScript(fixture=>localStorage.setItem('pop-save-v3',fixture),fixture);
  await page.reload();await page.getByRole('button',{name:'Continue',exact:true}).click();await page.getByRole('button',{name:'Resume Adventure',exact:true}).click();
  await page.locator('#canvas').waitFor({state:'visible'});
  assert.equal((await saved(page)).duelRules,2,'saved rules 2 expedition must remain unchanged');assert.equal((await saved(page)).guardianAmmoRules,undefined);assert.ok(await page.locator('#signature').isVisible(),'charging signature must remain visible');
  assert.ok(await page.locator('#signature').isDisabled(),'initial signature is charging');
  const special=await page.locator('#signature').boundingBox(),board=await page.locator('#canvas').boundingBox();
  assert.ok(special&&board&&special.y>=board.y+board.height&&special.y+special.height<=viewport.height+.1,'signature overlaps playfield or is clipped');
  assert.ok(Math.abs(board.width/board.height-360/620)<.003,'powered board aspect changed');
  await page.screenshot({path:'ui-preview/flow-powered-'+viewport.width+'.png'});
  await page.locator('#gameSettings').click();assert.ok(await page.locator('#overlay').isVisible());
  assert.deepEqual(errors,[]);await ctx.close();
 }
 await writeFile('ui-preview/flow-browser-results.json',JSON.stringify(results,null,2));console.log('FLOW_BROWSER '+JSON.stringify(results.map(r=>({viewport:r.viewport,shots:r.shots,rows:r.rows}))));
}finally{await browser?.close();server.kill();}
