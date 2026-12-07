// Individually shaped original effects: liquid transients, glass resonances, percussion and musical cues.
const TAU=2*Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function renderEffect(id,recipe,sampleRate=22050){
 const [duration,start,end,body,noiseAmount]=recipe,n=Math.ceil(duration*sampleRate),data=new Float32Array(n);let seed=19271,phase=0,low=0;
 const bell=(t,f,decay=8)=>Math.sin(TAU*f*t)*Math.exp(-Math.max(0,t)*decay);
 for(let i=0;i<n;i++){const t=i/sampleRate,u=t/duration,fade=Math.min(1,t/.003)*Math.min(1,(duration-t)/Math.min(.045,duration*.35));seed=(Math.imul(seed,1664525)+1013904223)>>>0;const noise=seed/2147483648-1;low=low*.83+noise*.17;const high=noise-low;const f=start*Math.pow(end/start,u);phase+=TAU*f/sampleRate;let v=0;
  if(id==="pop"){const snap=Math.exp(-t*95),liquid=Math.exp(-t*24);v=.58*Math.sin(phase)*liquid+.16*Math.sin(phase*1.52)*liquid+.16*high*snap;}
  else if(id==="drop"||id==="land"){v=.58*Math.sin(phase)*Math.exp(-t*(id==="land"?40:14))+.16*low*Math.exp(-t*13)+.075*high*Math.exp(-t*42);}
  else if(id==="launch"||id==="swap"||id==="click"){v=.35*Math.sin(phase)*Math.exp(-t*15)+.12*Math.sin(phase*2.05)*Math.exp(-t*25)+high*.12*Math.sin(Math.PI*u)**2;}
  else if(["crack","shatter","frost","bank","glass"].includes(id)){const a=id==="bank"?890:id==="frost"?1350:1050;v=.22*bell(t,a,11)+.16*bell(t,a*1.414,16)+.12*bell(t,a*2.12,18)+high*(id==="shatter"?.31:id==="crack"?.25:.08)*Math.exp(-t*17);}
  else if(["bomb","rumble","guardian","forge","wood"].includes(id)){v=.48*Math.sin(phase)*Math.exp(-t*7)+.18*bell(t,start*2.13,14)+.12*low*Math.exp(-t*6)+high*(id==="forge"?.12:.07)*Math.exp(-t*19);if(id==="forge")v+=.10*bell(t,370,8)+.07*bell(t,584,13);}
  else if(["charge","magnet","wind"].includes(id)){v=.25*Math.sin(phase+.6*Math.sin(TAU*19*t))*Math.sin(Math.PI*u)+.20*high*Math.sin(Math.PI*u)**1.5+.12*low*Math.exp(-t*7);}
  else if(["reward","win","loss","chime","prism","void"].includes(id)){const tones=id==="loss"?[1,.84,.667]:id==="void"?[1,1.189,1.414]:id==="prism"?[1,1.498,2]:[1,1.26,1.498,2];const base=id==="loss"?392:id==="void"?220:id==="win"?523:id==="prism"?659:587;for(let j=0;j<tones.length;j++){const dt=t-j*duration*.115;if(dt<0)continue;const a=Math.min(1,dt/.009);v+=a*(.21*bell(dt,base*tones[j],5.7)+.075*bell(dt,base*tones[j]*2.01,13)+.03*bell(dt,base*tones[j]*3.99,19));}}
  else v=body*Math.sin(phase)*Math.exp(-t*10)+noiseAmount*high*Math.exp(-t*13);
  data[i]=clamp(v*fade,-.94,.94);
 }data[0]=data[n-1]=0;return data;
}
