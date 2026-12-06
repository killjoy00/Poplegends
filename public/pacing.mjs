// Presentation timing only. Engine traces, scoring and save data are never changed.
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
export const timing=Object.freeze({flightMin:95,flightMax:390,msPerPoint:1.10,landing:92,descent:180,miss:0,match:112,cascade:166,guardianAttack:230,clear:280,guardianClear:520,loss:340,entry:210});
export function makeFlight(trace,landing=null,reduced=false){
 const points=trace.points,segments=Math.max(1,points.length-1);
 // Points come from the simulation at 2.5 units per step. Portal jumps are discontinuities, not long flights.
 const duration=reduced?0:clamp(segments*timing.msPerPoint,timing.flightMin,timing.flightMax);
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
export function resultTiming(result,{phase="play",offsetChanged=false,overdrive=false,reduced=false}={}){
 const n=(result?.matched||0)+(result?.extra||0)+(result?.dropped||0);
 if(reduced)return {lock:0,visual:0,descent:0};
 const descent=offsetChanged?timing.descent:0;
 const special=!!(result?.signature||result?.special);
 let lock=phase==="lost"?timing.loss:result?.stageCleared?420:phase!=="play"?(result?.bossDefeated?timing.guardianClear:timing.clear):result?.attack?timing.guardianAttack:overdrive||n>=8||special?timing.cascade:n||result?.cracked?timing.match:timing.miss;
 lock=Math.max(lock,descent,result?.formationShift?190:0);
 const visual=Math.max(lock,result?.stageCleared?620:result?.bossDefeated?700:result?.attack?510:overdrive?650:n>=8?520:n?350:result?.cracked?240:130,descent);
 return {lock,visual,descent};
}
export function popPlan(removed,impact,center,now,max=72){
 if(!removed?.length)return [];
 const source=impact||center(removed[0].r,removed[0].c,removed[0].offset);
 return removed.slice(0,max).map((b,i)=>{const p=center(b.r,b.c,b.offset),distance=Math.hypot(p.x-source.x,p.y-source.y),delay=Math.min(85,distance*.21)+Math.min(150,(b.depth||0)*42)+(b.fall?32:0);return {...p,rCell:b.r,c:b.c,depth:b.depth||0,fall:!!b.fall,type:b.type||"normal",vx:b.fall?((b.c%3)-1)*15:((b.c%3)-1)*56,vy:b.fall?152:-38-(b.r%3)*8,r:b.fall?17:12,color:b.color,t:now+delay,duration:b.fall?390:260,seed:i};});
}
export function entryScale(row,col,elapsed){
 const t=clamp((elapsed-Math.min(72,row*12+col*4))/135);return .86+.14*(1-Math.pow(1-t,3));
}
export function landingProgress(event,now){return event?clamp((now-event.at)/timing.landing):1;}
export function canBuffer({playing,phase,settling,busy,overlayOpen}){return !!(playing&&phase==="play"&&settling&&busy&&!overlayOpen);}
export function phaseLabel(s){if(!s)return "";const name=s.mode==="popocalypse"?"Wave "+s.wave:s.mode==="intro"?"Lesson "+s.wave+" of 5":"Encounter "+s.wave+" of "+(s.campaign?3:5);const action=({"intro-next":"Board cleared",draft:s.draftRemaining>1?s.draftRemaining+" powers left":"Power reward",relic:"Relic reward",route:"Choose a path",mutation:"Reality mutation",mystery:"Enchanted detour",shop:"Merchant",won:"Complete",lost:"Run ended"})[s.phase];return action?name+" · "+action:name;}
