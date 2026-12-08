// Living paintings: original project illustrations, softly masked and depth-warped.
// This is 2.5D presentation, not a claim that the existing square paintings are full-body sprites.
import {paintGuardianRig,guardianRigPose,guardianRigIds} from "./guardian-rigs.mjs";
import {artPath} from "./painted-manifest.mjs";
import {paintArticulatedGuardian,preloadArticulatedGuardians,articulatedPose} from "./painted-rigs.mjs";
const P={
 thorn:{ink:"#9bcf65",warm:"#e8cf83",focus:[.60,.44],style:"leaves",bend:.8},
 slime:{ink:"#bd89fa",warm:"#f7cc72",focus:[.53,.49],style:"bubbles",bend:1.5},
 snow:{ink:"#8ad9ff",warm:"#e2f9ff",focus:[.64,.32],style:"snow",bend:.65},
 dragon:{ink:"#83e5ff",warm:"#d8f8ff",focus:[.40,.28],style:"ice",bend:1.0},
 forge:{ink:"#ff9a52",warm:"#ffe19a",focus:[.48,.40],style:"embers",bend:.85},
 golem:{ink:"#f7bf68",warm:"#fff0ad",focus:[.63,.34],style:"gears",bend:.65},
 manta:{ink:"#94c7ff",warm:"#ffe7a6",focus:[.58,.48],style:"wind",bend:1.35},
 roc:{ink:"#e7bcff",warm:"#ffd274",focus:[.67,.32],style:"lightning",bend:1.1},
 mirror:{ink:"#d1adff",warm:"#e6fbff",focus:[.50,.42],style:"prisms",bend:.75},
 sorcerer:{ink:"#c77af9",warm:"#f7c2ff",focus:[.49,.37],style:"runes",bend:.95}
};
const cache=new Map(),sources=new Map(),TAU=2*Math.PI,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const paintedGuardianIds=Object.freeze([...guardianRigIds]);
function source(id){if(typeof Image==="undefined")return null;if(!sources.has(id)){const im=new Image();im.src=artPath("boss-"+id);sources.set(id,im);}return sources.get(id);}
export async function preloadGuardianPaintings(){if(typeof Image==="undefined")return false;return (await Promise.all([preloadArticulatedGuardians(),...paintedGuardianIds.map(async id=>{const im=source(id);try{await im.decode();return im.naturalWidth>0}catch{return false}})])).every(Boolean);}
function ready(im){return im?.complete&&im.naturalWidth>0;}
function masked(id,im){
 if(cache.has(id))return cache.get(id).canvas;
 if(typeof document==="undefined"||!ready(im))return null;
 const s=document.createElement("canvas");s.width=s.height=320;const c=s.getContext("2d");c.drawImage(im,0,0,320,320);
 // The full center of the high-quality illustration is preserved; only its outer edge fades.
 c.globalCompositeOperation="destination-in";const g=c.createRadialGradient(160,145,92,160,155,179);g.addColorStop(0,"#fff");g.addColorStop(.48,"#fff");g.addColorStop(.76,"#ffffffd5");g.addColorStop(1,"#ffffff00");c.fillStyle=g;c.fillRect(0,0,320,320);
 cache.set(id,{source:im,canvas:s});return s;
}
export function portraitBounds(bottom,danger){const gap=Math.max(0,danger-bottom);if(gap<52)return null;const radius=Math.min(120,(gap-15)/2.12),y=bottom+(gap-11)/2;return {x:180,y,radius,pipY:danger-7};}
export function paintingPose(id,state,now,opts={}){
 const p=P[id]||P.thorn,q=guardianRigPose(id,state,now,opts),t=opts.reduced?0:now/1000;
 return {...q,tilt:opts.reduced?0:q.head*.30+q.hit*.025,depth:opts.reduced?0:p.bend*(q.breath*.014+q.strike*.052),lift:opts.reduced?0:-q.strike*.035+q.breath*.009,focus:p.focus,style:p.style,t};
}
function diamond(c,x,y,r,color){c.beginPath();c.moveTo(x,y-r*1.6);c.lineTo(x+r,y);c.lineTo(x,y+r*1.6);c.lineTo(x-r,y);c.closePath();c.fillStyle=color;c.fill();}
function mote(c,p,x,y,r,a){
 c.save();c.translate(x,y);c.rotate(a);c.fillStyle=p.ink;c.strokeStyle=p.warm;c.lineWidth=.8;
 if(p.style==="leaves"){c.beginPath();c.ellipse(0,0,r*1.6,r*.7,0,0,TAU);c.fill();c.beginPath();c.moveTo(-r,0);c.lineTo(r,0);c.stroke();}
 else if(p.style==="bubbles"){c.beginPath();c.arc(0,0,r*1.2,0,TAU);c.stroke();c.beginPath();c.arc(-r*.35,-r*.35,r*.25,0,TAU);c.fill();}
 else if(p.style==="snow"||p.style==="ice"){for(let j=0;j<3;j++){c.rotate(Math.PI/3);c.beginPath();c.moveTo(-r,0);c.lineTo(r,0);c.stroke();}}
 else if(p.style==="lightning"||p.style==="wind"){c.beginPath();c.moveTo(-r,-r);c.lineTo(r,0);c.lineTo(-r*.3,0);c.lineTo(r,r);c.stroke();}
 else if(p.style==="gears"||p.style==="runes"){c.beginPath();for(let j=0;j<8;j++){const k=j*TAU/8,rr=j%2?r*.62:r;c.lineTo(Math.cos(k)*rr,Math.sin(k)*rr);}c.closePath();c.stroke();}
 else diamond(c,0,0,r,p.ink);c.restore();
}
export function paintGuardianPainting(c,id,state,now,options={}){
 if(paintArticulatedGuardian(c,id,state,now,options)){
  const {x=180,y=255,radius:r=90,phase=1,imminent=false,aiming=false,reduced=false}=options,p=P[id]||P.thorn,q=articulatedPose(id,state,now,options),t=reduced?0:now/1000;
  c.save();c.translate(x+q.x*r/120,y+q.y*r/120);c.scale(q.scale,q.scale);c.globalAlpha*=q.alpha*(aiming?.60:.98);
  const count=aiming?5:10;for(let i=0;i<count;i++){const a=i*2.399+t*(.32+(i%3)*.06),rad=r*(.82+(i%3)*.085);c.save();c.globalAlpha*=.24+q.charge*.34+(phase===2?.12:0);mote(c,p,Math.cos(a)*rad,Math.sin(a)*rad*.86,Math.max(1.2,r*.024)*(1+(i%3)*.35),a);c.restore();}
  if(phase===2||imminent||q.strike>0){const glow=c.createRadialGradient(0,r*.18,0,0,r*.18,r*.48);glow.addColorStop(0,p.warm+"70");glow.addColorStop(.38,p.ink+"36");glow.addColorStop(1,p.ink+"00");c.save();c.globalAlpha*=imminent?.48+q.charge*.24:phase===2?.27+q.strike*.32:q.strike*.48;c.globalCompositeOperation="screen";c.fillStyle=glow;c.fillRect(-r*.48,-r*.30,r*.96,r*.96);c.restore();}
  if(state?.name==="guardianCounter"&&!reduced){const a=Math.sin(Math.PI*Math.max(0,Math.min(1,state.progress||0)));c.save();c.globalAlpha*=a*.8;c.strokeStyle="#fff2bd";c.lineWidth=Math.max(1,r*.025);for(let i=0;i<5;i++){const z=i*TAU/5+.45,rad=r*(.65+.30*state.progress);diamond(c,Math.cos(z)*rad,Math.sin(z)*rad,Math.max(1,r*.048),"#fff2bd");c.beginPath();c.arc(0,0,rad,z-.23,z+.23);c.stroke();}c.restore();}
  if(q.hit>.01){c.save();c.globalAlpha*=q.hit*.42;c.strokeStyle=p.warm;c.lineWidth=Math.max(1,r*.022);c.beginPath();c.ellipse(0,0,r*.83,r*.71,0,0,TAU);c.stroke();c.restore();}
  if(q.damage>.1){for(let i=0;i<Math.ceil(q.damage*5);i++){const a=1.6+i*1.1;c.save();c.globalAlpha*=.26+q.damage*.26;c.strokeStyle=p.warm;c.lineWidth=Math.max(1,r*.012);c.beginPath();c.moveTo(Math.cos(a)*r*.85,Math.sin(a)*r*.85);c.lineTo(Math.cos(a+.09)*r*.75,Math.sin(a+.09)*r*.75);c.lineTo(Math.cos(a-.02)*r*.68,Math.sin(a-.02)*r*.68);c.stroke();c.restore();}}
  c.restore();return "articulated";
 }
 const {x=180,y=255,radius=90,phase=1,remaining=6,total=6,reduced=false,imminent=false,aiming=false,art=null}=options;
 const p=P[id]||P.thorn,im=ready(art)?art:source(id),bitmap=masked(id,im);
 if(!bitmap){paintGuardianRig(c,id,state,now,options);return "fallback";}
 const q=paintingPose(id,state,now,options),r=radius,s=2*r,alpha=q.alpha*(aiming?.60:.98);
 c.save();c.translate(x,y+q.lift*s+q.y*.18);c.rotate(q.tilt);c.scale(q.scale,q.scale);c.globalAlpha*=alpha;
 const halo=c.createRadialGradient(0,-r*.07,r*.12,0,0,r*1.08);halo.addColorStop(0,p.ink+"5c");halo.addColorStop(.65,p.ink+"30");halo.addColorStop(1,p.ink+"00");c.fillStyle=halo;c.fillRect(-r*1.08,-r*1.08,r*2.16,r*2.16);
 // Twelve overlapping horizontal bands produce slight, smooth deformation of the painted image.
 // Each band is cached artwork, not a newly rasterized illustration.
 const bands=reduced?1:16;
 for(let i=0;i<bands;i++){const sy=Math.floor(i*320/bands),ey=Math.floor((i+1)*320/bands),v=(i+.5)/bands,bend=Math.sin(v*Math.PI)*q.depth*s,spread=1+Math.sin(v*Math.PI)*q.depth*.65;const top=-r+sy/320*s,h=(ey-sy)/320*s;c.drawImage(bitmap,0,sy,320,ey-sy,-r*spread+bend,top,s*spread,h+.3);}
 // Soft directional rim light; never paint over the actual bubbles or aim line.
 const rim=c.createRadialGradient(0,0,r*.65,0,0,r);rim.addColorStop(0,p.ink+"00");rim.addColorStop(.86,p.ink+"00");rim.addColorStop(1,p.ink+"32");c.fillStyle=rim;c.beginPath();c.arc(0,0,r,0,TAU);c.fill();
 if(imminent||q.strike>0||phase===2){const k=imminent?(.42+q.charge*.38):phase===2?.30+q.strike*.35:q.strike*.55;const fx=(p.focus[0]-.5)*s,fy=(p.focus[1]-.5)*s;const glow=c.createRadialGradient(fx,fy,0,fx,fy,r*.55);glow.addColorStop(0,p.warm+"70");glow.addColorStop(.36,p.ink+"3a");glow.addColorStop(1,p.ink+"00");c.save();c.globalAlpha*=k;c.globalCompositeOperation="screen";c.fillStyle=glow;c.fillRect(fx-r*.55,fy-r*.55,r*1.1,r*1.1);c.restore();}
 // Attack identity is expressed by hand-authored motifs outside the focus, not generic rings through the face.
 const count=aiming?5:10;for(let i=0;i<count;i++){const a=i*2.399+q.t*(.32+(i%3)*.06),rad=r*(.78+(i%3)*.10),rr=Math.max(1.2,r*.025)*(1+(i%3)*.35);c.save();c.globalAlpha*=.25+q.charge*.35+(phase===2?.12:0);mote(c,p,Math.cos(a)*rad,Math.sin(a)*rad*.90,rr,a);c.restore();}
 if(q.hit){c.save();c.globalAlpha*=q.hit*.33;c.globalCompositeOperation="screen";c.fillStyle=p.warm;c.beginPath();c.ellipse(0,0,r*.68,r*.68,0,0,TAU);c.fill();c.restore();}
 if(q.damage>.1){for(let i=0;i<Math.ceil(q.damage*5);i++){const a=1.6+i*1.1;c.save();c.globalAlpha*=.30+q.damage*.3;c.strokeStyle=p.warm;c.lineWidth=Math.max(1,r*.012);c.beginPath();c.moveTo(Math.cos(a)*r*.88,Math.sin(a)*r*.88);c.lineTo(Math.cos(a+.09)*r*.78,Math.sin(a+.09)*r*.78);c.lineTo(Math.cos(a-.02)*r*.69,Math.sin(a-.02)*r*.69);c.stroke();c.restore();}}
 c.restore();return "painted";
}
