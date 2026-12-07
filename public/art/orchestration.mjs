// Original deterministic instrumental arrangements. All notes and preview renders use the same score.
import {soundtrack} from "./score.mjs";
const TAU=Math.PI*2,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),hz=n=>440*2**((n-69)/12);
const configs={
 camp:["harp","strings","flute","cello","wood",.13,0],
 bloomwood:["flute","strings","harp","cello","wood",.20,0],
 frostpeak:["celeste","strings","harp","cello","glass",.11,0],
 cinderforge:["horn","strings","pizz","cello","drum",.26,0],
 "storm-isles":["flute","strings","pizz","cello","drum",.28,0],
 "void-citadel":["celeste","choir","harp","cello","glass",.12,0],
 popocalypse:["horn","strings","pizz","cello","drum",.34,1],
 boss:["horn","choir","pizz","cello","drum",.34,1],
 "guardian-thorn":["flute","strings","harp","cello","wood",.25,1],
 "guardian-slime":["pizz","strings","celeste","cello","wood",.22,1],
 "guardian-snow":["horn","strings","celeste","cello","glass",.23,1],
 "guardian-dragon":["horn","choir","harp","cello","drum",.30,1],
 "guardian-forge":["horn","strings","pizz","cello","drum",.35,1],
 "guardian-golem":["celeste","strings","pizz","cello","wood",.32,1],
 "guardian-manta":["flute","strings","harp","cello","glass",.19,1],
 "guardian-roc":["horn","strings","flute","cello","drum",.33,1],
 "guardian-mirror":["celeste","choir","harp","cello","glass",.23,1],
 "guardian-sorcerer":["horn","choir","celeste","cello","drum",.28,1]
};
// Each guardian uses a bespoke harmonic arc, rather than the same eight-bar progression.
const changes={
 "guardian-thorn":[[0,3,7],[5,8,12],[3,7,10],[7,10,14],[8,12,15],[3,7,10],[5,8,12],[7,11,14]],
 "guardian-slime":[[0,3,7],[7,10,14],[5,9,12],[0,3,7],[3,7,10],[2,5,9],[5,9,12],[7,11,14]],
 "guardian-snow":[[0,3,7],[8,12,15],[5,8,12],[3,7,10],[0,3,7],[10,14,17],[8,12,15],[7,10,14]],
 "guardian-dragon":[[0,3,7],[1,5,8],[8,12,15],[7,10,14],[0,3,7],[5,8,12],[1,5,8],[7,11,14]],
 "guardian-forge":[[0,3,7],[10,13,17],[5,8,12],[7,10,14],[0,3,7],[6,10,13],[5,8,12],[7,11,14]],
 "guardian-golem":[[0,3,6],[3,6,10],[6,10,13],[0,3,7],[5,8,12],[3,6,10],[1,5,8],[7,11,14]],
 "guardian-manta":[[0,4,7],[5,9,12],[2,5,9],[7,11,14],[9,12,16],[5,9,12],[2,5,9],[7,11,14]],
 "guardian-roc":[[0,4,7],[7,11,14],[9,12,16],[5,9,12],[2,5,9],[5,9,12],[7,11,14],[0,4,7]],
 "guardian-mirror":[[0,3,7],[1,5,8],[6,10,13],[8,12,15],[0,3,7],[3,7,10],[1,5,8],[7,11,14]],
 "guardian-sorcerer":[[0,3,7],[6,10,13],[1,5,8],[7,11,14],[0,3,7],[8,12,15],[5,8,12],[7,11,14]]
};
export const instrumentIds=Object.freeze(["harp","pizz","flute","celeste","strings","cello","horn","choir","wood","glass","drum"]);
const nearest=(note,chord)=>{let best=note,err=99;for(const v of chord)for(let o=-2;o<=3;o++){const n=v+12*o,e=Math.abs(n-note);if(e<err){err=e;best=n;}}return best;};
export function arrange(scene,step,intensity=0){
 const cfg=configs[scene]||configs.camp,s=soundtrack[scene]||soundtrack.camp,level=clamp(intensity),[lead,pad,arp,bass,drum,power,boss]=cfg,i=((step%64)+64)%64,bar=Math.floor(i/8),beat=i%8,d=30/s.bpm,chord=(changes[scene]||s.chords)[bar],notes=[];
 const note=(instrument,midi,duration,gain,pan=0,delay=0)=>notes.push({instrument,frequency:hz(midi),duration:Math.max(.09,Math.min(3.5,duration)),gain:clamp(gain,0,.20),pan:clamp(pan,-.8,.8),delay});
 const melody=s.melody[bar*4+Math.floor(beat/2)],strong=beat===0||beat===4,m=strong?nearest(melody,chord):melody;
 // Space between phrases makes the tune feel phrased rather than a stream of metronomic beeps.
 if((beat%2===0&&!(beat===6&&bar%4===3))||(boss&&level>.66&&beat===7&&bar%2===0)){
  const sustain=lead==="flute"||lead==="horn"?1.72:2.2;
  note(lead,s.root+m+(lead==="horn"&&s.root<52?12:0),d*sustain,(.086+level*.024)*(strong?1:.84),-.13,.004);
 }
 if(beat===0||beat===4){
  const root=s.root-12+(beat===0?chord[0]:chord[2]-12);
  note(bass,Math.max(31,root),d*(boss?3.2:3.75),.065+level*.020,.04);
 }
 if(beat===0){
  for(let k=0;k<3;k++)note(pad,s.root+chord[k]+(s.root<55?12:0),d*7.9,.022+level*.012,[-.42,0,.42][k],k*.012);
 }
 const rhythmic=beat===1||beat===3||beat===6||(boss&&level>.5&&beat===5);
 if(rhythmic){const k=[0,2,1,2,0,1,2,1][beat];note(arp,s.root+chord[k]+12,d*1.65,.042+level*.020,.30,.010);}
 if(beat===2&&bar%2===1)note(lead,s.root+nearest(melody-5,chord),d*1.9,.023+level*.01,.42,.045);
 if((boss||level>.38)&&(beat===0||beat===4||beat===7&&bar%2===1))note(drum,drum==="glass"?72:drum==="wood"?50:35,d*.9,(power+level*.15)*.18,beat===4?.18:-.08);
 if((boss||level>.56)&&(beat===3||beat===7))note("wood",57,d*.45,.022+level*.025,-.20);
 return {seconds:d,notes};
}
// Original timbres, rendered as short instrument samples instead of oscillator beeps.
// Tables are shared; note envelopes, vibrato, breath, detuned string voices, and modal resonance are synthesized.
const partials={
 harp:[1,.58,.34,.20,.12,.07,.03],pizz:[1,.46,.28,.18,.10,.05],flute:[1,.13,.16,.035,.025],celeste:[1,.12,.13,.025,.01],strings:[1,.66,.39,.27,.19,.12,.08,.05],cello:[1,.62,.40,.23,.17,.08,.06],horn:[1,.44,.31,.18,.09,.045],choir:[1,.23,.40,.12,.09,.03]
},tableSize=2048,tables={};
function table(id){if(tables[id])return tables[id];const a=partials[id]||partials.harp,t=new Float32Array(tableSize);const norm=a.reduce((s,v)=>s+Math.abs(v),0);for(let i=0;i<tableSize;i++){let v=0;for(let j=0;j<a.length;j++)v+=a[j]*Math.sin(TAU*i*(j+1)/tableSize);t[i]=v/norm;}return tables[id]=t;}
function lookup(a,p){const x=((p%1+1)%1)*tableSize,i=Math.floor(x),f=x-i;return a[i]*(1-f)+a[(i+1)%tableSize]*f;}
export function renderInstrument(id,frequency,duration,sampleRate=22050){
 const f=clamp(frequency,28,2400),dur=clamp(duration,.09,3.5),n=Math.ceil(dur*sampleRate),out=new Float32Array(n),wave=table(id),pluck=["harp","pizz","celeste"].includes(id),perc=["wood","glass","drum"].includes(id),bow=["strings","cello","choir"].includes(id);
 const attack=perc?.003:pluck?.008:id==="horn"?.065:id==="flute"?.05:.11,release=perc?Math.min(.12,dur*.5):pluck?Math.min(.16,dur*.35):Math.min(.20,dur*.32);
 let phase=0,phase2=0,seed=1234567,lp=0,prev=0;
 for(let i=0;i<n;i++){const t=i/sampleRate,u=t/dur,env=Math.min(1,t/attack)*Math.min(1,(dur-t)/release);seed=(Math.imul(seed,1664525)+1013904223)>>>0;const noise=seed/2147483648-1;lp=lp*.88+noise*.12;const high=noise-lp;
  const vib=pluck||perc?0:(1-Math.exp(-t*5))*Math.sin(TAU*(id==="flute"?5.6:4.8)*t)*(id==="choir"?.003:.005);
  phase+=f*(1+vib)/sampleRate;phase2+=f*(1.0038-vib*.3)/sampleRate;let value;
  if(perc){const e=Math.exp(-t*(id==="drum"?12:20));value=id==="drum"?(.78*Math.sin(TAU*(f*.82*t+35*(1-Math.exp(-t*45))/45))*Math.exp(-t*9)+.18*lp*e):id==="glass"?(.47*Math.sin(TAU*f*2.01*t)+.26*Math.sin(TAU*f*3.17*t)+.14*Math.sin(TAU*f*4.22*t))*Math.exp(-t*7)+high*.05*e:(.52*Math.sin(TAU*f*1.17*t)+.26*Math.sin(TAU*f*2.61*t))*Math.exp(-t*19)+.24*high*e;}
  else if(pluck){const decay=Math.exp(-t*(id==="pizz"?6.1:id==="celeste"?2.5:3.4)),bright=Math.exp(-t*11);value=(lookup(wave,phase)*(.50+.5*bright)+Math.sin(TAU*phase)*(.48-.2*bright)+.13*Math.sin(TAU*phase*2.003)*bright)*decay+(id==="celeste"?.13*Math.sin(TAU*phase*3.98)*Math.exp(-t*4):high*.025*bright);}
  else{value=lookup(wave,phase)*.74+(bow?lookup(wave,phase2)*.21:Math.sin(TAU*phase2)*.16)+(id==="flute"?high*.032:bow?lp*.022:high*.013);value*=.92+.08*Math.sin(TAU*3.6*t+.4);}
  // A gentle DC blocker, no abrupt sample edge or clipped peak.
  const y=value*env*.72;out[i]=clamp(y-prev*.035,-.92,.92);prev=y;
 }out[0]=out[n-1]=0;return out;
}
