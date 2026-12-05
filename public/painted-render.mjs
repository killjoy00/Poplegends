// Production presentation layer. Simulation coordinates and colors are unchanged.
const colors={rose:["#ffb5e1","#ed2370","#971147","♥"],gold:["#fff7ae","#ffc62c","#a9600b","✦"],mint:["#d2ffba","#35c86f","#116d4b","◆"],sky:["#b8faff","#29a9ef","#1350a9","●"],violet:["#f4ceff","#b34cec","#592ca3","✿"]};
const glyphs={armor:"⬡",ice:"❄",bomb:"✹",charge:"ϟ",coin:"◈"};
const rim={armor:"#c3cedb",ice:"#c8faff",bomb:"#ffad67",charge:"#fff79c",coin:"#ffd574"};
const spriteCache=new Map(),TAU=Math.PI*2;
function circle(c,x,y,r,fill,stroke,width=1){c.beginPath();c.arc(x,y,r,0,TAU);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}}
function orbSprite(color,type){const key=color+":"+type;if(spriteCache.has(key))return spriteCache.get(key);const el=document.createElement("canvas");el.width=180;el.height=180;const c=el.getContext("2d"),p=colors[color]||colors.rose,x=60,y=60,r=53;c.scale(1.5,1.5);
circle(c,x,y+2,r+2,"#0d092ba8");
const g=c.createRadialGradient(41,29,2,x,y,r);g.addColorStop(0,"#fffefc");g.addColorStop(.16,p[0]);g.addColorStop(.46,p[1]);g.addColorStop(.78,p[2]);g.addColorStop(1,p[1]);circle(c,x,y,r,g,"#fff6dfbb",2.3);
const depth=c.createRadialGradient(x,y-7,26,x,y,54);depth.addColorStop(0,"#100a2600");depth.addColorStop(.75,"#100a2600");depth.addColorStop(1,"#1a0b426b");circle(c,x,y,r-1,depth);
const lower=c.createLinearGradient(0,32,0,115);lower.addColorStop(0,"#ffffff00");lower.addColorStop(.66,"#ffffff00");lower.addColorStop(1,p[0]+"b8");circle(c,x,y,r-3,lower);
c.beginPath();c.ellipse(39,31,16,7,-.56,0,TAU);c.fillStyle="#ffffffdb";c.fill();circle(c,77,87,5.4,"#ffffff91");
c.beginPath();c.arc(x,y,r-4,.18,1.5);c.strokeStyle="#ffffefae";c.lineWidth=3;c.stroke();c.beginPath();c.arc(x,y,r-6,3.8,4.55);c.strokeStyle="#ffffffb5";c.lineWidth=2;c.stroke();c.beginPath();c.moveTo(31,17);c.lineTo(33,23);c.lineTo(39,25);c.lineTo(33,27);c.lineTo(31,33);c.lineTo(29,27);c.lineTo(23,25);c.lineTo(29,23);c.closePath();c.fillStyle="#fff9ec";c.fill();
c.textAlign="center";c.textBaseline="middle";c.font="900 41px system-ui";c.lineWidth=3;c.strokeStyle="#ffffff77";c.strokeText(p[3],x,y+3);c.fillStyle="#17122cbb";c.fillText(p[3],x,y+3);
if(type!=="normal"){circle(c,x,y,r-3,null,rim[type]||"#fff",5);if(type==="armor"||type==="ice"){c.save();for(let i=0;i<6;i++){const a=i*TAU/6-.5,xx=x+Math.cos(a)*43,yy=y+Math.sin(a)*43;c.beginPath();c.moveTo(xx,yy);c.lineTo(x+Math.cos(a+.18)*49,y+Math.sin(a+.18)*49);c.lineTo(x+Math.cos(a+.36)*39,y+Math.sin(a+.36)*39);c.closePath();c.fillStyle=type==="ice"?"#d3f7ff9e":"#c7cdddab";c.fill();}c.restore();}else if(type==="bomb"||type==="charge"){for(let i=0;i<4;i++){const a=i*TAU/4+.32;circle(c,x+Math.cos(a)*43,y+Math.sin(a)*43,3,"#fff6b8");}}circle(c,93,26,20,"#21152f","#ffe2a5",2.5);c.font="bold 26px system-ui";c.fillStyle="#fff6d1";c.fillText(glyphs[type]||"?",93,27);}
spriteCache.set(key,el);return el;}
export function paintOrb(c,x,y,color,r=19,alpha=1,type="normal"){c.save();c.globalAlpha=Math.max(0,Math.min(1,alpha));const size=r*120/53;c.drawImage(orbSprite(color,type),x-size/2,y-size/2,size,size);c.restore();}
function diamond(c,x,y,r,fill){c.beginPath();c.moveTo(x,y-r);c.lineTo(x+r*.72,y);c.lineTo(x,y+r);c.lineTo(x-r*.72,y);c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle="#fff0b2";c.lineWidth=1.2;c.stroke();}
export function paintScene(c,art,w,h,danger){c.fillStyle="#23183c";c.fillRect(0,0,w,h);if(art?.complete&&art.naturalWidth){const scale=Math.max(w/art.naturalWidth,h/art.naturalHeight),aw=art.naturalWidth*scale,ah=art.naturalHeight*scale;c.drawImage(art,(w-aw)/2,(h-ah)/2,aw,ah);}const veil=c.createLinearGradient(0,0,0,h);veil.addColorStop(0,"#171027a8");veil.addColorStop(.5,"#140f2b73");veil.addColorStop(.83,"#110f26a3");veil.addColorStop(1,"#150d2be8");c.fillStyle=veil;c.fillRect(0,0,w,h);
const middle=c.createRadialGradient(w/2,h*.38,w*.12,w/2,h*.4,w*.65);middle.addColorStop(0,"#100b2852");middle.addColorStop(1,"#120d2810");c.fillStyle=middle;c.fillRect(0,0,w,h);
for(const x of [3,w-3]){const g=c.createLinearGradient(x-3,0,x+3,0);g.addColorStop(0,"#754117");g.addColorStop(.5,"#ffe1a0");g.addColorStop(1,"#a7632b");c.fillStyle=g;c.fillRect(x-2,0,4,danger+3);}
c.save();c.strokeStyle="#fbd278";c.lineWidth=1.4;c.setLineDash([5,7]);c.beginPath();c.moveTo(4,danger);c.lineTo(w-4,danger);c.stroke();c.restore();diamond(c,7,danger,5,"#ffad4e");diamond(c,w-7,danger,5,"#ffad4e");
const floor=c.createLinearGradient(0,danger,0,h);floor.addColorStop(0,"#2e19441a");floor.addColorStop(1,"#241332c9");c.fillStyle=floor;c.fillRect(0,danger,w,h-danger);}
export function paintLauncher(c,x,y,id,target,fx={}){const jewel=({sprig:"#63e9a0",sunforge:"#ff8b44",icewind:"#64d8f8",comet:"#ffdc6b",moonweaver:"#d3a4ff"})[id]||"#63e9a0";c.save();c.translate(x,y);
const phase=(fx.now||0)/1000,kick=fx.kick||0;c.save();c.globalAlpha=.42;for(let i=0;i<2;i++){c.beginPath();c.ellipse(0,25,49+i*5,15+i*3,0,0,TAU);c.strokeStyle=i?jewel:"#f8dd9e";c.lineWidth=i?1:2;c.stroke();}c.restore();
const glow=c.createRadialGradient(0,14,2,0,14,51);glow.addColorStop(0,jewel+"73");glow.addColorStop(1,jewel+"00");circle(c,0,14,51,glow);
c.beginPath();c.ellipse(0,26,46,14,0,0,TAU);c.fillStyle="#110b27c9";c.fill();
const metal=c.createLinearGradient(-38,0,38,36);metal.addColorStop(0,"#7a3b24");metal.addColorStop(.2,"#e4a345");metal.addColorStop(.42,"#fff0af");metal.addColorStop(.62,"#bd772d");metal.addColorStop(1,"#754321");
c.beginPath();c.ellipse(0,18,42,22,0,0,TAU);c.fillStyle=metal;c.fill();c.strokeStyle="#ffe7a4";c.lineWidth=1.7;c.stroke();
c.beginPath();c.ellipse(0,15,31,16,0,0,TAU);c.fillStyle="#35264b";c.fill();c.strokeStyle="#a65d2d";c.stroke();
c.save();c.rotate(target?Math.atan2(target.x-x,Math.max(70,y-target.y)):0);c.translate(0,kick*5);
const tube=c.createLinearGradient(-23,0,23,0);tube.addColorStop(0,"#8f4a2a");tube.addColorStop(.24,"#f4b44c");tube.addColorStop(.48,"#ffedb3");tube.addColorStop(.73,"#a75d2f");tube.addColorStop(1,"#66301d");
c.beginPath();c.roundRect(-22,-32,44,48,11);c.fillStyle=tube;c.fill();c.strokeStyle="#ffdf91";c.lineWidth=1.5;c.stroke();
c.fillStyle="#4c3051";c.beginPath();c.roundRect(-16,-21,32,27,7);c.fill();c.strokeStyle="#e7b671";c.stroke();diamond(c,0,5,12,jewel);
 // Unique equipment silhouettes, not just recolored barrels.
 for(const side of [-1,1]){c.save();c.scale(side,1);c.beginPath();
 if(id==="icewind"){c.moveTo(15,-22);c.lineTo(30,-35);c.lineTo(27,-12);c.lineTo(17,-1);}
 else if(id==="sunforge"){c.moveTo(18,-25);c.lineTo(30,-23);c.lineTo(33,-8);c.lineTo(20,4);}
 else if(id==="comet"){c.moveTo(16,-28);c.lineTo(34,-21);c.lineTo(19,-8);c.lineTo(16,0);}
 else if(id==="moonweaver"){c.moveTo(18,-26);c.quadraticCurveTo(42,-11,18,6);c.quadraticCurveTo(26,-8,18,-26);}
 else{c.moveTo(17,-21);c.quadraticCurveTo(34,-30,32,-12);c.quadraticCurveTo(28,0,17,0);}
 c.closePath();const trim=c.createLinearGradient(15,-25,32,2);trim.addColorStop(0,"#fff2ae");trim.addColorStop(.35,jewel);trim.addColorStop(1,"#6b3c39");c.fillStyle=trim;c.fill();c.strokeStyle="#f5d18e";c.lineWidth=1.2;c.stroke();c.restore();}
 c.save();c.globalAlpha=fx.reduced?.4:.4+Math.sin(phase*2.4)*.12;c.beginPath();c.arc(0,5,14,0,TAU);c.strokeStyle=jewel;c.lineWidth=1.8;c.stroke();c.restore();
c.beginPath();c.ellipse(0,-30,24,10,0,0,TAU);c.fillStyle=metal;c.fill();c.strokeStyle="#fff1bb";c.stroke();c.beginPath();c.ellipse(0,-30,17,6,0,0,TAU);c.fillStyle="#361c49";c.fill();c.strokeStyle=jewel;c.lineWidth=2;c.stroke();if(kick>.05){c.save();c.globalAlpha=kick*.8;const flash=c.createRadialGradient(0,-35,0,0,-35,27);flash.addColorStop(0,"#fff9d9");flash.addColorStop(.3,jewel);flash.addColorStop(1,jewel+"00");circle(c,0,-35,27,flash);c.restore();}
c.restore();for(const side of [-1,1]){circle(c,side*34,19,4,"#fff0b0","#9a5528",1);diamond(c,side*31,9,6,jewel);}c.restore();}
export function paintAim(c,points,guided,kind="setup",banks=[]){c.save();const tint=guided||kind==="match"?"#ffdf88":kind==="special"?"#e4bcff":kind==="blocked"?"#ffaf9d":"#f1f4ff";for(let i=0;i<points.length;i+=6){const p=points[i],r=guided?2.8:2.3;circle(c,p.x,p.y,r+1.4,"#110c2bb8");circle(c,p.x,p.y,r,tint);}for(const p of banks||[]){circle(c,p.x,p.y,6,null,"#20132b",3);circle(c,p.x,p.y,6,null,tint,1.5);circle(c,p.x,p.y,2,tint);}c.restore();}
export function paintBurst(c,p,age){const x=p.x+p.vx*age,y=p.y+p.vy*age+70*age*age;paintOrb(c,x,y,p.color,p.r*(1-age*.65),1-age);c.save();c.globalAlpha=(1-age)*.8;for(let i=0;i<5;i++){const a=i*TAU/5;const d=6+age*18;diamond(c,x+Math.cos(a)*d,y+Math.sin(a)*d,Math.max(.5,2.8*(1-age)),"#ffe7a5");}c.restore();}
