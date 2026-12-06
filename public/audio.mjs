import {impact} from "./native-haptics.mjs";
import {phrase,synthSample,effectNames} from "./art/score.mjs";
let ctx=null,timer=null,step=0,settings={sound:true,music:true,haptics:true},scene="camp",level=0,target=0,noise=null,master=null;
const hz=n=>440*2**((n-69)/12),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function ensure(){try{if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();master=ctx.createGain();master.gain.value=.75;const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-17;limiter.ratio.value=4;master.connect(limiter);limiter.connect(ctx.destination);}if(ctx.state==="suspended")ctx.resume().catch(()=>{});return ctx;}catch{return null;}}
function play(freq,dur,vol,type="sine",delay=0,end=freq){if(!ctx||ctx.state!=="running"||!master)return;const t=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(Math.max(20,freq),t);o.frequency.exponentialRampToValueAtTime(Math.max(20,end),t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,vol),t+Math.min(.022,dur*.24));g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(master);o.start(t);o.stop(t+dur+.015);}
function breath(dur,vol,cutoff=2200,delay=0){if(!ctx||ctx.state!=="running"||!master)return;if(!noise){noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.45),ctx.sampleRate);const a=noise.getChannelData(0);let seed=1729;for(let i=0;i<a.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;a[i]=seed/2147483648-1;}}const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),t=ctx.currentTime+delay;s.buffer=noise;f.type="lowpass";f.frequency.value=cutoff;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,vol),t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(f);f.connect(g);g.connect(master);s.start(t);s.stop(t+dur+.01);}
const sampleCache=new Map();let nextBeat=0,playingVoices=0;
function sample(id,rate=1,vol=.55,delay=0){if(!ctx||ctx.state!=="running"||playingVoices>=20)return;let buffer=sampleCache.get(id);if(!buffer){const data=synthSample(id);buffer=ctx.createBuffer(1,data.length,22050);buffer.getChannelData(0).set(data);sampleCache.set(id,buffer);}const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=buffer;s.playbackRate.value=rate;g.gain.value=vol;s.connect(g);g.connect(master);playingVoices++;s.onended=()=>{playingVoices=Math.max(0,playingVoices-1);s.disconnect();g.disconnect();};s.start(ctx.currentTime+delay);}
export function intensityFor({streak=0,overdrive=0,stage=0,pressure=0}={}){return clamp(streak*.09+overdrive*.035+(stage>0?.15+stage*.09:0)+clamp(pressure,0,1)*.16,0,1);}
export function setIntensity(data){target=typeof data==="number"?clamp(data,0,1):intensityFor(data);}
export function setScene(next){if(scene!==next){scene=next;step=0;nextBeat=0;if(next==="camp"){target=0;level=0;}}}
function pulse(){if(!ctx||ctx.state!=="running"||document.hidden||!settings.music){nextBeat=0;return;}if(!nextBeat||nextBeat<ctx.currentTime-.3)nextBeat=ctx.currentTime+.02;while(nextBeat<ctx.currentTime+.12){level+=(target-level)*.12;const n=phrase(scene,step++),delay=Math.max(0,nextBeat-ctx.currentTime),d=n.seconds;const tense=scene==="boss"||scene==="popocalypse";
 if(n.beat%2===0||level>.36)play(n.lead,d*(n.beat%2?.68:1.65),.018+level*.004,scene==="frostpeak"?"sine":"triangle",delay);
 if(n.beat%2===0)play(n.bass,d*1.7,.016,"sine",delay);
 if(n.beat===0||n.beat===4)for(const f of n.harmony)play(f,d*3.5,.0045,"sine",delay);
 if(level>.24)play(n.harmony[(n.beat+1)%3]*2,d*.63,.007*level,"triangle",delay);
 if(tense||level>.48){if(n.beat%4===0)play(83,.15,.019,"sine",delay,44);if(n.beat%2===1)breath(.075,.006+level*.004,2500,delay);}
 nextBeat+=d;}}
export function configure(p){settings={...settings,...p};if(settings.music&&ctx&&!timer)timer=setInterval(pulse,65);if(!settings.music&&timer){clearInterval(timer);timer=null;}}
export function unlock(){if(!settings.sound&&!settings.music)return;ensure();configure(settings);}
export function cue(event,power=1){power=Math.max(1,Math.min(40,Number(power)||1));if(settings.sound&&ensure()){
 const names={launch:"launch",bank:"bank",land:"land",swap:"swap",crack:"crack",pop:"pop",drop:"drop",bomb:"bomb",special:"bomb",charge:"charge",magnet:"magnet",prism:"prism",boss:"guardian",row:"guardian",gate:"prism",ward:"crack",stage:"reward",goal:"reward",legend:"win",draft:"reward",win:"win",loss:"loss"};const id=names[event]||"click";
 if(event==="pop"){const n=Math.min(6,Math.max(2,Math.ceil(power/2)));for(let i=0;i<n;i++)sample(id,1+i*.065,.18,i*.022);}
 else if(event==="drop"){for(let i=0;i<Math.min(5,power);i++)sample(id,1-i*.08,.17,i*.045);if(power>=8)sample("reward",1.15,.22,.20);if(power>=15){for(let i=0;i<3;i++)sample("pop",1.05+i*.18,.14,.25+i*.085);sample("reward",1.28,.24,.46);}if(power>=25)sample("win",1.12,.26,.66);}
 else sample(id,1,["boss","bomb","win","legend"].includes(event)?.48:.36);
 }
 if(settings.haptics&&["launch","pop","crack","boss","win","draft","stage","goal","legend","row","gate","ward","drop"].includes(event))void impact((["boss","win","legend","stage","row"].includes(event)||event==="drop"&&power>=15)?"HEAVY":(event==="pop"||event==="drop")&&power>=5?"MEDIUM":"LIGHT");
}
export function chain(events=[]){if(!settings.sound)return;const kinds=new Set();for(const e of events.slice(0,18)){if(!["bomb","charge","magnet","prism"].includes(e.kind)||kinds.has(e.kind))continue;kinds.add(e.kind);const delay=Math.min(160,(e.depth||0)*32);if(delay)setTimeout(()=>{if(!document.hidden&&settings.sound)cue(e.kind);},delay);else cue(e.kind);}}
document.addEventListener("visibilitychange",()=>{if(document.hidden)ctx?.suspend().catch(()=>{});else if(ctx&&(settings.music||settings.sound))ctx.resume().catch(()=>{});});
