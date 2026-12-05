import {impact} from "./native-haptics.mjs";
let ctx=null,timer=null,step=0,settings={sound:true,music:true,haptics:true},scene="camp",level=0,target=0,noise=null,master=null;
const hz=n=>440*2**((n-69)/12),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function ensure(){try{if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();master=ctx.createGain();master.gain.value=.75;const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-17;limiter.ratio.value=4;master.connect(limiter);limiter.connect(ctx.destination);}if(ctx.state==="suspended")ctx.resume().catch(()=>{});return ctx;}catch{return null;}}
function play(freq,dur,vol,type="sine",delay=0,end=freq){if(!ctx||ctx.state!=="running"||!master)return;const t=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(Math.max(20,freq),t);o.frequency.exponentialRampToValueAtTime(Math.max(20,end),t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,vol),t+Math.min(.022,dur*.24));g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(master);o.start(t);o.stop(t+dur+.015);}
function breath(dur,vol,cutoff=2200,delay=0){if(!ctx||ctx.state!=="running"||!master)return;if(!noise){noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.45),ctx.sampleRate);const a=noise.getChannelData(0);let seed=1729;for(let i=0;i<a.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;a[i]=seed/2147483648-1;}}const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),t=ctx.currentTime+delay;s.buffer=noise;f.type="lowpass";f.frequency.value=cutoff;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,vol),t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(f);f.connect(g);g.connect(master);s.start(t);s.stop(t+dur+.01);}
const scores={camp:[60,64,67,71,69,67,64,62],bloomwood:[60,67,72,76,74,72,67,64],frostpeak:[72,76,79,83,81,79,76,74],cinderforge:[48,55,60,63,58,60,55,51],"storm-isles":[62,69,74,78,76,74,69,66],"void-citadel":[57,60,64,68,67,64,60,58],boss:[45,52,48,55,45,53,48,56],popocalypse:[60,67,72,79,65,72,77,84]};
export function intensityFor({streak=0,overdrive=0,stage=0,pressure=0}={}){return clamp(streak*.09+overdrive*.035+(stage>0?.15+stage*.09:0)+clamp(pressure,0,1)*.16,0,1);}
export function setIntensity(data){target=typeof data==="number"?clamp(data,0,1):intensityFor(data);}
export function setScene(next){if(scene!==next){scene=next;step=0;if(next==="camp"){target=0;level=0;}}}
function pulse(){if(!ctx||ctx.state!=="running"||document.hidden||!settings.music)return;level+=(target-level)*.3;const melody=scores[scene]||scores.camp,i=step++%melody.length,n=melody[i],root=melody[0]-12,tense=scene==="boss"||scene==="popocalypse";
 play(hz(n),.38,.012+level*.007,scene==="frostpeak"?"sine":"triangle");
 if(i%2===0)play(hz(root+(i>=4?5:0)),.67,.008+level*.009,"sine");
 if(i%4===0){play(hz(n+7),.72,.005,"triangle",.10);play(hz(root+12),.75,.004,"sine",.03);}
 if(level>.22){play(hz(n+12),.16,.007*level,"sine",.19);play(hz(n+7),.15,.006*level,"triangle",.27);}
 if(level>.45||tense){play(85,.15,.009+level*.012,"sine",0,42);breath(.07,.003+level*.005,1600,.19);}
 if(level>.72){play(hz(n+19),.115,.005,"triangle",.09);play(hz(n+12),.12,.006,"sine",.33);if(i%2===1)breath(.10,.008,3500);}
}
export function configure(p){settings={...settings,...p};if(settings.music&&ctx&&!timer)timer=setInterval(pulse,410);if(!settings.music&&timer){clearInterval(timer);timer=null;}}
export function unlock(){if(!settings.sound&&!settings.music)return;ensure();configure(settings);}
export function cue(event,power=1){power=Math.max(1,Math.min(40,Number(power)||1));if(settings.sound&&ensure()){
 switch(event){
 case"launch":play(370,.095,.024,"sine",0,140);breath(.07,.018,1400);break;
 case"bank":play(680,.055,.018,"triangle",0,420);play(940,.035,.007,"sine",.01);break;
 case"land":play(160,.06,.025,"sine",0,100);break;
 case"swap":play(410,.075,.018,"sine",0,570);break;
 case"crack":breath(.12,.034,4800);play(230,.12,.018,"triangle",0,110);break;
 case"pop":{const n=3+Math.min(4,Math.floor(power/3));for(let i=0;i<n;i++){play(400+i*105+Math.min(power,10)*18,.065,.022/n*2,"sine",i*.025,210+i*35);breath(.045,.006,2300,i*.025);}if(power>=8){play(880,.25,.017,"triangle",.08,1180);play(1320,.18,.008,"sine",.12);}break;}
 case"drop":for(let i=0;i<Math.min(5,power);i++)play(820-i*110,.15,.011,"triangle",.035*i,180+i*24);break;
 case"bomb":case"special":play(120,.21,.032,"sine",0,45);breath(.23,.025,1200);break;
 case"charge":for(let i=0;i<3;i++)play(880+i*200,.07,.013,"triangle",.035*i,350);break;
 case"magnet":play(220,.20,.022,"sine",0,660);play(440,.18,.009,"triangle",.04,880);break;
 case"prism":for(let i=0;i<4;i++)play(hz(72+[0,4,7,12][i]),.24,.012,"sine",i*.045);break;
 case"stage":case"goal":case"legend":case"draft":case"win":{const pitches=event==="legend"?[60,67,72,76,79]:event==="stage"?[55,62,67]:[60,64,67,72];pitches.forEach((n,i)=>play(hz(n),.29,.018,"triangle",i*.065));if(event==="legend"||event==="win")breath(.18,.011,3200);break;}
 case"boss":play(110,.27,.033,"triangle",0,55);breath(.19,.023,900);break;
 case"loss":play(260,.32,.024,"sine",0,90);break;
 default:play(480,.065,.014,"sine",0,440);
 }}
 if(settings.haptics&&["launch","pop","crack","boss","win","draft","stage","goal","legend"].includes(event))void impact(["boss","win","legend","stage"].includes(event)?"HEAVY":event==="pop"&&power>=5?"MEDIUM":"LIGHT");
}
export function chain(events=[]){if(!settings.sound)return;const kinds=new Set();for(const e of events.slice(0,18)){if(!["bomb","charge","magnet","prism"].includes(e.kind)||kinds.has(e.kind))continue;kinds.add(e.kind);const delay=Math.min(160,(e.depth||0)*32);if(delay)setTimeout(()=>{if(!document.hidden&&settings.sound)cue(e.kind);},delay);else cue(e.kind);}}
document.addEventListener("visibilitychange",()=>{if(document.hidden)ctx?.suspend().catch(()=>{});else if(ctx&&(settings.music||settings.sound))ctx.resume().catch(()=>{});});
