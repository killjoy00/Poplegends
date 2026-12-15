// Test-only instrumentation; this file is not part of the mobile bundle.
const path = require("node:path");
const fs = require("node:fs");
const {createHash} = require("node:crypto");
const {tmpdir} = require("node:os");
const {spawn, execFileSync} = require("node:child_process");
const assert = require("node:assert/strict");
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");

const root = path.resolve(process.env.POP_SRC || path.join(__dirname, ".."));
const port = Number(process.env.POP_PORT || 3176);
const origin = "http://127.0.0.1:" + port;
const out = process.env.POP_AUDIT_OUT ? path.resolve(process.env.POP_AUDIT_OUT) : fs.mkdtempSync(path.join(tmpdir(),"pop-shot-performance-"));
const profile = process.argv.includes("--profile");
const repeat = Number(process.env.POP_AUDIT_REPEATS || (profile ? 8 : 2));
const sha = execFileSync("git", ["rev-parse", "HEAD"], {cwd:root, encoding:"utf8"}).trim();
const dirty = execFileSync("git", ["status", "--porcelain", "--", "public"], {cwd:root, encoding:"utf8"}).length > 0;
const productDiffSha256 = createHash("sha256").update(execFileSync("git",["diff","HEAD","--","public"],{cwd:root})).digest("hex");
const variants = ["ordinary-match", "cascade-only", "cascade-transition"];
const instrument = `
(() => {
  let shot = null;
  const render0 = render, afterShot0 = afterShot;
  const ops = ["clearRect", "fillRect", "strokeRect", "drawImage", "arc", "fill", "stroke", "createLinearGradient", "createRadialGradient", "fillText", "save", "restore"];
  const stats = () => ({shotCount:s.totalShots, phase:s.phase, match:s.last?.matched || 0, drop:s.last?.dropped || 0, wave:s.wave});
  if (window.__popAuditProfile) {
    render = function(...args) {
      if (!shot || shot.ready || !shot.launch) return render0(...args);
      const t = performance.now(), phase = $("game").dataset.shotState;
      const stage = phase === "ready" ? "ready" : +canvas.dataset.impactAt >= shot.launch ? "settle" : "flight";
      try {return render0(...args)} finally {shot.frames.push({t,ms:performance.now()-t,stage});}
    };
    afterShot = function(...args) {
      if (!shot || !shot.launch) return afterShot0(...args);
      const t=performance.now();
      try {return afterShot0(...args)} finally {shot.afterShotMs=performance.now()-t;}
    };
    for (const op of ops) {
      const original = ctx[op];
      ctx[op] = function(...args) {
        if (shot?.launch && !shot.ready) {
          const phase=$("game").dataset.shotState;
          const counters = shot.operations[phase==="ready"?"ready":+canvas.dataset.impactAt>=shot.launch?"settle":"flight"];
          counters[op] = (counters[op] || 0) + 1;
        }
        return original.apply(this,args);
      };
    }
  }
  const snap = () => ({slot:canvas.dataset.shotCell, ...stats()});
  canvas.addEventListener("pointerup",e => {
    if (shot && !shot.release) shot.release={at:performance.now(),isTrusted:e.isTrusted,state:$("game").dataset.shotState};
  },true);
  const watch = new MutationObserver(() => {
    if (!shot) return;
    const state=$("game").dataset.shotState;
    if (state==="flight" && !shot.launch) {
      shot.launch=+canvas.dataset.releaseAt; shot.launchSlot=canvas.dataset.shotCell;
    } else if (state==="settling" && shot.launch && !shot.impact) {
      shot.impact=+canvas.dataset.impactAt; shot.impactState=snap();
    } else if (state==="ready" && shot.impact && !shot.ready) {
      shot.ready=+canvas.dataset.readyAt; shot.finalState=snap();
    }
  });
  watch.observe($("game"),{attributes:true,attributeFilter:["data-shot-state"]});
  window.__popShotAudit = {
    setup(kind) {
      shot=null;
      s=E.start(4242,"intro","ember",0,0,{});
      profile.welcomeSeen=true;
      // Disable noise from hardware-dependent audio playback, not FX.
      profile.sound=false; profile.music=false; profile.reduced=false;
      A.configure(profile); refreshMotion();
      if (kind!=="ordinary-match") {
        for(let i=0;i<2;i++){s.phase="intro-next";if(!E.continueIntro(s)) throw Error("fixture advance failed");}
      }
      const aim=E.guide(s);
      if(!aim) throw Error("fixture guide missing");
      if(kind==="cascade-only") {
        const k=E.key(0,5);
        if(s.board[k]) throw Error("anchor position no longer empty");
        s.board[k]={r:0,c:5,color:"rose",type:"normal"};
      }
      const slot=E.trace(s,aim.x,aim.y).slot?.join(":");
      const mode=structuredClone(s), result=E.shoot(mode,aim.x,aim.y);
      const expected={phase:mode.phase,match:result.matched,drop:result.dropped,wave:mode.phase==="intro-next"?s.wave+1:s.wave,slot};
      enter(); save();
      const r=canvas.getBoundingClientRect();
      return {x:r.x+aim.x*r.width/E.W,y:r.y+aim.y*r.height/E.H,expected};
    },
    arm() {shot={frames:[],operations:{flight:{},settle:{},ready:{}}};},
    result() {return shot?.ready ? shot : null;}
  };
})();
`;
const server=spawn(process.execPath,["scripts/serve.mjs"],{cwd:root,env:{...process.env,PORT:String(port)},stdio:"ignore"});
const byName = xs => Object.fromEntries(xs.metrics.map(x=>[x.name,x.value]));
const quant=(values,p)=>values.length?[...values].sort((a,b)=>a-b)[Math.max(0,Math.ceil(p*values.length)-1)]:null;
const summary=(values)=>({n:values.length,median:quant(values,.5),p95:quant(values,.95),max:values.length?Math.max(...values):null});

function selfSamples(cpu) {
  const names=new Map(cpu.nodes.map(n=>[n.id,n.callFrame])); const grouped={};
  for(let i=0;i<cpu.samples.length;i++){
    const f=names.get(cpu.samples[i]);if(!f)continue;
    const k=(f.url?.startsWith(origin)? f.url.slice(origin.length) : (f.url||"(runtime)"))+":"+(f.functionName||"(anonymous)")+":"+(f.lineNumber+1);
    grouped[k]=(grouped[k]||0)+(cpu.timeDeltas[i]||0)/1000;
  }
  return Object.entries(grouped).sort((a,b)=>b[1]-a[1]).slice(0,30);
}

(async()=>{
  let browser, errors=[];
  try {
    fs.mkdirSync(out,{recursive:true});
    for(let i=0;i<60;i++){try{if((await fetch(origin)).ok)break}catch{} await new Promise(r=>setTimeout(r,100));}
    browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:["--disable-dev-shm-usage"]});
    const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
    page.on("pageerror",e=>errors.push(String(e)));
    await page.addInitScript(value=>window.__popAuditProfile=value,profile);
    const app=fs.readFileSync(path.join(root,"public/app.mjs"),"utf8");
    await page.route("**/app.mjs",r=>r.fulfill({contentType:"text/javascript",body:app+"\n"+instrument}));
    const cdp=await page.context().newCDPSession(page);
    await cdp.send("Performance.enable");
    await page.goto(origin);
    await page.waitForFunction(()=>window.__popShotAudit);

    const rows=[];
    function deliver(){fs.writeFileSync(path.join(out,"rows.json"),JSON.stringify({sha,dirty,productDiffSha256,browser:browser.version(),profile,repeatsPerCase:repeat,errors,rows},null,2));}
    // Interleave and rotate presentation order so cold-cache state does not
    // always belong to the same cohort. Record one excluded warmup per cohort.
    for(let i=-1;i<repeat;i++){
      for(let j=0;j<variants.length;j++){
        const kind=variants[(j+Math.max(0,i))%variants.length];
        const fixture=await page.evaluate(kind=>__popShotAudit.setup(kind),kind);
        if(kind==="ordinary-match"){
          assert.equal(fixture.expected.drop,0);assert.ok(fixture.expected.match>=3);assert.equal(fixture.expected.phase,"play");
        }else{
          assert.equal(fixture.expected.drop,22);assert.equal(fixture.expected.match,5);
          assert.equal(fixture.expected.phase,kind==="cascade-only"?"play":"intro-next");
        }
        if(profile){
          await cdp.send("Profiler.enable");await cdp.send("Profiler.setSamplingInterval",{interval:1000});await cdp.send("Profiler.start");
        }
        const start=byName(await cdp.send("Performance.getMetrics"));
        await page.evaluate(()=>__popShotAudit.arm());
        const {x,y}=fixture;
        await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y,id:1}]});
        await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
        let actual, timedOut=false;
        try {const h=await page.waitForFunction(()=>__popShotAudit.result(),null,{timeout:15000});actual=await h.jsonValue();await h.dispose();}
        catch(e){timedOut=true;}
        const end=byName(await cdp.send("Performance.getMetrics"));
        const r={kind,warmup:i===-1,fixture,actual,timedOut,performanceDelta:{}};
        for(const k of ["TaskDuration","ScriptDuration","LayoutDuration","RecalcStyleDuration","JSHeapUsedSize"])r.performanceDelta[k]=end[k]-start[k];
        if(profile){
          const {profile:cp}=await cdp.send("Profiler.stop");r.sampledSelfMs=selfSamples(cp);
          fs.writeFileSync(path.join(out,`cpu-${i+1}-${kind}.cpuprofile`),JSON.stringify(cp));
        }
        rows.push(r); deliver();
        assert.ok(actual && !timedOut,kind+" did not reach ready within diagnostic timeout");
        assert.ok(actual.release?.isTrusted);assert.equal(actual.release.state,"ready");
        assert.equal(actual.launchSlot,fixture.expected.slot);
        assert.equal(actual.impactState.shotCount,1);assert.equal(actual.finalState.shotCount,1);
        for(const field of ["phase","match","drop"])assert.equal(actual.impactState[field],fixture.expected[field]);
        assert.equal(actual.finalState.wave,fixture.expected.wave);
        assert.ok(actual.release.at<=actual.launch && actual.launch<=actual.impact && actual.impact<=actual.ready);
        assert.equal(errors.length,0);
      }
    }
    const grouped={};
    for(const label of variants){
      const a=rows.filter(r=>r.kind===label&&!r.warmup), marks=a.map(r=>r.actual); const frames=marks.flatMap(m=>m.frames);
      grouped[label]={
        confirmed:a.length,
        handlerToLaunchMs:summary(marks.map(m=>m.launch-m.release.at)),
        flightMs:summary(marks.map(m=>m.impact-m.launch)),
        settleToReadyMs:summary(marks.map(m=>m.ready-m.impact)),
        releaseToReadyMs:summary(marks.map(m=>m.ready-m.release.at)),
        renderCallMs:summary(frames.map(f=>f.ms)),
        afterShotSynchronousMs:summary(marks.filter(m=>Number.isFinite(m.afterShotMs)).map(m=>m.afterShotMs)),
        renderCallMsByPhase:Object.fromEntries(["flight","settle","ready"].map(p=>[p,summary(frames.filter(f=>f.stage===p).map(f=>f.ms))])),
        renderedFlightCallbacks:summary(marks.map(m=>m.frames.filter(f=>f.stage==="flight").length)),
        renderedSettleCallbacks:summary(marks.map(m=>m.frames.filter(f=>f.stage==="settle").length)),
        registerCounters:profile?Object.fromEntries(["flight","settle","ready"].map(p=>[p,Object.fromEntries([...new Set(marks.flatMap(m=>Object.keys(m.operations[p])))].map(k=>[k,summary(marks.map(m=>m.operations[p][k]||0))]))])):null
      };
    }
    fs.writeFileSync(path.join(out,"summary.json"),JSON.stringify(grouped,null,2)); console.log(JSON.stringify(grouped,null,2));
    console.log("Shot audit artifacts: "+out);
  } catch(e){console.error(e);process.exitCode=1;} finally {await browser?.close();server.kill();}
})();
