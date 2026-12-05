import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/engine.mjs";
test("seed and replay are deterministic",()=>{for(let seed=1;seed<=20;seed++){const a=E.start(seed,"popocalypse"),b=E.start(seed,"popocalypse");for(let i=0;i<70;i++){for(const s of [a,b]){if(s.phase==="draft")E.choose(s,s.offers[0]);else if(s.phase==="play")E.shoot(s,25+(i*97)%310,80+(i*41)%250);}assert.deepEqual(a,b);if(a.phase==="lost")break;}assert.ok(Number.isFinite(a.score));}});
test("hex adjacency is reciprocal",()=>{for(let r=0;r<8;r++)for(let c=0;c<9-r%2;c++)for(const [a,b] of E.neighbors(r,c))assert.ok(E.neighbors(a,b).some(([x,y])=>x===r&&y===c));});
test("match clears board and draft advances endless mode",()=>{const s=E.start(123,"popocalypse");s.board={"0:3":{r:0,c:3,color:"rose"},"0:4":{r:0,c:4,color:"rose"}};s.current=s.next="rose";s.build={};assert.ok(E.trace(s,180,40).slot);E.shoot(s,180,40);assert.equal(s.phase,"draft");assert.equal(s.score,135);assert.equal(E.choose(s,"invalid"),false);assert.ok(E.choose(s,s.offers[0]));assert.equal(s.wave,2);});
test("expedition ends at fifth clear",()=>{const s=E.start(123);s.wave=5;s.board={"0:3":{r:0,c:3,color:"rose"},"0:4":{r:0,c:4,color:"rose"}};s.current=s.next="rose";E.shoot(s,180,40);assert.equal(s.phase,"won");assert.ok(E.reward(s)>0);});
test("swap and serialized state",()=>{const s=E.start(8);const a=s.current,b=s.next;assert.ok(E.swap(s));assert.equal(s.current,b);assert.equal(s.next,a);assert.deepEqual(JSON.parse(JSON.stringify(s)),s);});
test("bank trajectory respects walls",()=>{const s=E.start(1);const p=E.trace(s,0,498);assert.ok(p.banks>=1);assert.ok(p.points.every(q=>q.x>=E.R-1e-8&&q.x<=E.W-E.R+1e-8));});
