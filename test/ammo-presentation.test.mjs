import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {COLORS,OX,OY,ammoTypes} from "../public/engine.mjs";
import {inputZone} from "../public/launcher-input.mjs";
import {ammoColorName,nextAmmoRadius,paintNextAmmo,paintArmedAmmo} from "../public/painted-render.mjs";

const canvasCtx=()=> {
 const actions=[];
 const effect=()=>({addColorStop(){}});
 return {actions,ctx:new Proxy({
  createRadialGradient:effect,createLinearGradient:effect,measureText:s=>({width:s.length*6}),
 },{get(t,k){return t[k]||((...args)=>actions.push([k,...args]));}})};
};
test("next ammo remains within the existing swap target and names every color",()=>{
 const old=globalThis.document;
 globalThis.document={createElement:()=>({getContext:()=>canvasCtx().ctx})};
 try{
  assert.equal(nextAmmoRadius,20);
  const x=OX+67,y=OY;
  for(const color of COLORS){
   const {ctx,actions}=canvasCtx();
   paintNextAmmo(ctx,x,y,color);
   const rect=actions.find(a=>a[0]==="roundRect");
   for(const [a,b] of [[rect[1],rect[2]],[rect[1]+rect[3],rect[2]+rect[4]]])assert.equal(inputZone({x:a,y:b}),"swap");
   assert.equal(inputZone({x,y:y+3}),"swap");
   assert.deepEqual(actions.filter(a=>a[0]==="fillText").map(a=>a[1]),["NEXT ↔",ammoColorName(color)]);
  }
  assert.equal(new Set(COLORS.map(ammoColorName)).size,COLORS.length);
 }finally{globalThis.document=old;}
});
test("the launcher announces every armed special visually without a generic badge",()=>{
 const labels=[];
 for(const ammo of ammoTypes){
  const {ctx,actions}=canvasCtx();
  paintArmedAmmo(ctx,OX,OY,ammo.id,ammo.name);
  const t=actions.find(a=>a[0]==="fillText");
  assert.ok(t[1].endsWith(ammo.name));
  assert.ok(t[3]>OY+19 && t[3]<620);
  labels.push(t[1]);
 }
 assert.equal(new Set(labels).size,ammoTypes.length);
 const {ctx,actions}=canvasCtx();
 paintArmedAmmo(ctx,OX,OY,null,undefined);
 assert.equal(actions.length,0);
});
test("DOM swap remains nameable without relying on canvas or hue",async()=>{
 const app=await readFile(new URL("../public/app.mjs",import.meta.url),"utf8");
 assert.match(app,/swap\.setAttribute\(\s*"aria-label"\s*,\s*"Swap bubbles\. Current: "\s*\+\s*ammoColorName\(s\.current\)\s*\+\s*"\. Next: "\s*\+\s*ammoColorName\(s\.next\)/);
 const html=await readFile(new URL("../public/index.html",import.meta.url),"utf8");
 assert.match(html,/<button id="swap" aria-label="Swap bubbles"/);
});
