import test from "node:test";
import assert from "node:assert/strict";
import {actorSprites,actorURL,setHeroScene} from "../public/art/actor-manifest.mjs";
import {rigFull} from "../public/art/hero-rigs.mjs";
const fake=()=>({src:"",handlers:[],addEventListener(type,fn,options){this.handlers.push({type,fn,options});}});
test("all approved sprites are preferred in hero scenes and fall back after loading failure",()=>{
 for(const id of Object.keys(actorSprites)){
  const img=fake();setHeroScene(img,id);assert.equal(img.src,actorURL(id));
  assert.equal(img.handlers.length,1);assert.equal(img.handlers[0].type,"error");assert.equal(img.handlers[0].options.once,true);
  img.handlers[0].fn();assert.equal(img.src,rigFull(id));
 }
});
test("heroes without approved art retain their existing full-body character rigs",()=>{
 for(const id of ["tansy","rook"]){if(actorURL(id))continue;const img=fake();setHeroScene(img,id);assert.equal(img.src,rigFull(id));assert.equal(img.handlers.length,0);}
});
