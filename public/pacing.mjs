// Presentation timing only. Engine traces, scoring and save data are never changed.
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
export const timing=Object.freeze({flightMin:145,flightMax:760,msPerPoint:1.85,landing:155,descent:390,miss:110,match:380,cascade:680,guardianAttack:490,clear:1050,guardianClear:1350,loss:620,entry:420});
export const motionScale=speed=>100/clamp(Number.isFinite(speed)?speed:100,65,140);
export function makeFlight(trace,landing=null,reduced=false,speed=100,{arcade=false}={}){
 const points=trace.points,segments=Math.max(1,points.length-1);
 // Points come from the simulation at 2.5 units per step. Portal jumps are discontinuities, not long flights.
 const duration=reduced?0:clamp(segments*(arcade?1.48:timing.msPerPoint),arcade?120:timing.flightMin,arcade?620:timing.flightMax)*motionScale(speed);
 return {points,segments,duration,landing,warped:!!trace.warped,color:trace.color};
}
export function sampleFlight(plan,elapsed){
 const {points,segments,duration}=plan;
 if(!points.length)return {x:0,y:0,index:0,done:true,trail:[]};
 const progress=duration?clamp(elapsed/duration):1,at=progress*segments,i=Math.min(points.length-1,Math.floor(at)),a=points[i],b=points[Math.min(points.length-1,i+1)],u=at-i;
 const jump=Math.hypot(b.x-a.x,b.y-a.y)>10;
 const x=jump?a.x:a.x+(b.x-a.x)*u,y=jump?a.y:a.y+(b.y-a.y)*u;
 let start=i;while(start>0&&i-start<26&&Math.hypot(points[start].x-points[start-1].x,points[start].y-points[start-1].y)<=10)start--;
 const trail=points.slice(start,i).filter((_,j)=>j%3===0);
 return {x,y,index:i,done:progress>=1,trail};
}
export function resultTiming(result,{phase="play",offsetChanged=false,overdrive=false,reduced=false,speed=100,shooterFirst=false,arcade=false}={}){
 const n=(result?.matched||0)+(result?.extra||0)+(result?.dropped||0);
 if(reduced)return {lock:0,visual:0,descent:0};
 const descent=offsetChanged?timing.descent:0;
 const special=!!(result?.signature||result?.special);
 let lock=phase==="lost"?timing.loss:result?.stageCleared?1250:phase!=="play"?(result?.bossDefeated?timing.guardianClear:timing.clear):result?.attack?timing.guardianAttack:overdrive||n>=8||special?(arcade?510:timing.cascade):n||result?.cracked?(arcade?185:shooterFirst?270:timing.match):(arcade?65:shooterFirst?85:timing.miss);
 lock=Math.max(lock,descent,result?.formationShift?420:0,result?.rowArrival?(arcade?620:shooterFirst?680:850):0,result?.stageCleared?1700:0,result?.attack?850:0,result?.ceilingDrop?540:0,result?.mechanismHits?.length?620:0);
 if(result?.cascade?.tier>=3)lock=Math.max(lock,result.cascade.tier===4?1420:1170);
 const visual=Math.max(lock,result?.stageCleared?1700:result?.bossDefeated?1450:result?.attack?750:overdrive?850:n>=8?1000:n?550:result?.cracked?380:200,descent);
 const k=motionScale(speed);return {lock:lock*k,visual:visual*k,descent:descent*k};
}
export function popPlan(removed,impact,center,now,max=72,speed=100){
 if(!removed?.length)return [];
 const k=motionScale(speed),source=impact||center(removed[0].r,removed[0].c,removed[0].offset);
 return removed.slice(0,max).map((b,i)=>{const p=center(b.r,b.c,b.offset),distance=Math.hypot(p.x-source.x,p.y-source.y),delay=(Math.min(125,distance*.32)+Math.min(220,(b.depth||0)*62)+(b.fall?55:0))*k;return {...p,rCell:b.r,c:b.c,depth:b.depth||0,fall:!!b.fall,type:b.type||"normal",vx:b.fall?((b.c%3)-1)*15:((b.c%3)-1)*56,vy:b.fall?152:-38-(b.r%3)*8,r:b.fall?17:12,color:b.color,t:now+delay,duration:(b.fall?650:410)*k,seed:i};});
}
export function entryScale(row,col,elapsed,speed=100){
 const t=clamp((elapsed/motionScale(speed)-Math.min(150,row*22+col*6))/265);return .72+.28*(1-Math.pow(1-t,3));
}
export function landingProgress(event,now,speed=100){return event?clamp((now-event.at)/(timing.landing*motionScale(speed))):1;}
export function canBuffer({playing,phase,settling,busy,overlayOpen}){return !!(playing&&phase==="play"&&settling&&busy&&!overlayOpen);}
export function phaseLabel(s){if(!s)return "";const name=s.mode==="popocalypse"?"Wave "+s.wave:s.mode==="intro"?"Lesson "+s.wave+" of 5":"Encounter "+s.wave+" of "+(s.campaign?3:5);const action=({"intro-next":"Board cleared","board-next":"Board cleared",draft:s.draftRemaining>1?s.draftRemaining+" powers left":"Power reward",relic:"Relic reward",route:"Choose a path",mutation:"Reality mutation",mystery:"Enchanted detour",shop:"Merchant",won:"Complete",lost:"Run ended"})[s.phase];return action?name+" · "+action:name;}
