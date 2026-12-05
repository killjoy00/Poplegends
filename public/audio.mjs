import {impact} from "./native-haptics.mjs";
const notes=[60,64,67,71,69,67,64,62,60,65,69,72,71,69,65,64];
const bass=[48,48,48,48,45,45,45,45,53,53,53,53,55,55,55,55];
let ctx=null,timer=null,step=0,settings={sound:true,music:true,haptics:true},scene="camp";
function ensure(){try{ctx??=new (window.AudioContext||window.webkitAudioContext)();if(ctx.state==="suspended")ctx.resume().catch(()=>{});return ctx;}catch{return null;}}
function play(freq,dur,vol,type="sine",delay=0,end=freq){if(!ctx||ctx.state!=="running")return;const t=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,end),t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,vol),t+.025);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+dur+.02);}
const hz=n=>440*2**((n-69)/12);
function pulse(){if(!ctx||ctx.state!=="running"||document.hidden||!settings.music)return;const i=step++%notes.length,tense=scene==="boss"||scene==="popocalypse";play(hz(notes[i]+(tense?2:0)),tense?.25:.48,.012,"triangle");if(i%4===0)play(hz(bass[i]),.9,.009,"sine");}
export function configure(p){settings={...settings,...p};if(settings.music&&ctx&&!timer)timer=setInterval(pulse,430);if(!settings.music&&timer){clearInterval(timer);timer=null;}}
export function unlock(){if(!settings.sound&&!settings.music)return;ensure();configure(settings);}
export function setScene(s){scene=s;}
export function cue(event,power=1){if(settings.sound&&ensure()){const sounds={launch:[310,.12,.024,220],swap:[420,.1,.02,350],pop:[510+Math.min(power,10)*24,.15,.035,260],crack:[260,.12,.023,160],draft:[660,.3,.025,880],boss:[155,.3,.028,110],win:[523,.35,.035,784],loss:[220,.3,.025,130],click:[480,.08,.015,440]};const q=sounds[event]||sounds.click;play(q[0],q[1],q[2],event==="boss"?"triangle":"sine",0,q[3]);if(event==="pop"&&power>=5)play(q[0]*1.25,.2,.018,"sine",.07,q[0]*1.5);if(event==="win"||event==="draft"){play(659,.25,.018,"triangle",.1);play(784,.3,.018,"triangle",.19);}}if(settings.haptics&&["launch","pop","crack","boss","win","draft"].includes(event))void impact(event==="boss"||event==="win"?"HEAVY":event==="pop"&&power>=5?"MEDIUM":"LIGHT");}
document.addEventListener("visibilitychange",()=>{if(document.hidden)ctx?.suspend().catch(()=>{});else if(ctx&&(settings.music||settings.sound))ctx.resume().catch(()=>{});});
