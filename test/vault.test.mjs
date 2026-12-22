import test from "node:test";
import assert from "node:assert/strict";
import {vault,prepareSave,describeSave} from "../public/vault.mjs";
import {normalize} from "../public/profile.mjs";
import {start,daily} from "../public/engine.mjs";

function setup(){
 const store=new Map();let t=0;
 const storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
 const create=()=>vault(storage,()=>++t);
 return {store,storage,create,db:create()};
}
const sample=coins=>({profile:normalize({coins}),run:null});
const main="pop-save-v3";

test("read old preferences, retain two distinct saves, recover latest when truncated",()=>{
 const {store,create,db}=setup();
 store.set(main,JSON.stringify({profile:{introDone:true,welcomeSeen:true},run:null}));
 assert.equal(db.load().value.profile.introDone,true);
 for(const n of [10,20,30,30])assert.equal(db.write(sample(n)),"");
 assert.deepEqual(db.backups().map(b=>b.profile.coins),[20,10]);
 store.set(main,"{");
 const {value,damaged}=create().load();
 assert.ok(damaged);assert.equal(value.profile.coins,20);
 assert.match(describeSave(value),/20 moonstones/);
});
test("storage failures leave the current save intact and retry the pending write",()=>{
 const {storage,store,db}=setup();
 db.write(sample(8));const put=storage.setItem;
 storage.setItem=()=>{throw Error("Quota exceeded")};
 assert.match(db.write(sample(9)),/not saved/);
 assert.match(db.write(sample(100),true),/canceled/);
 assert.equal(JSON.parse(store.get(main)).profile.coins,8);
 storage.setItem=put;assert.equal(db.write(sample(9)),"");
 assert.equal(JSON.parse(store.get(main)).profile.coins,9);
});
test("no blank overwrite on failed recovery and previous save survives rotation after import",()=>{
 const {store,db}=setup();store.set(main,"corrupt");
 assert.equal(db.load().damaged,true);
 assert.match(db.write(sample(0)),/Couldn’t read/);assert.equal(store.get(main),"corrupt");
 assert.equal(db.write(sample(71),true),"");assert.equal(db.write(sample(25),true),"");
 for(const n of [26,27,28])db.write(sample(n));
 assert.equal(db.backups()[0].profile.coins,71);
});
test("validate run data before restoring, including every current mode and malformed flow reserves",()=>{
 const valid=[start(7),start(7,"intro"),start(7,"popocalypse"),daily("2026-01-01"),daily("2026-01-01",true),
  start(7,"expedition","lumi",0,1,{flowRules:1,formationRules:2,guardianPlanRules:1,duelRules:4})];
 for(const run of valid){
  const snapshot=structuredClone(run);
  const restored=prepareSave({...sample(2),run});
  assert.equal(restored.run.rng,run.rng);
  assert.deepEqual(restored.run.board,run.board);assert.deepEqual(run,snapshot);
 }
 for(const bad of [{profile:{}},{profile:{coins:-3}},{...sample(1),run:{...valid[0],board:{bad:null}}},
  {...sample(1),run:{...valid.at(-1),flowReserve:null}},{...sample(1),run:{...valid[0],phase:"unknown"}}])
  assert.throws(()=>prepareSave(bad));
});
