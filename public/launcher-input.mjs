// Pure pointer geometry: the launcher accepts thumb-sized local drags and full-board aiming.
export const LAUNCHER={x:180,y:568};
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export function inputZone(p,{x=180,y=568}={}){if(!Number.isFinite(p.x)||!Number.isFinite(p.y))return "outside";if(p.x<0||p.x>360||p.y<0||p.y>620)return "outside";if(Math.abs(p.x-(x+67))<=28&&Math.abs(p.y-(y+12))<=31)return "swap";if(Math.abs(p.x-x)<=52&&p.y>=y-48&&p.y<=620)return "launcher";return p.y<y-40?"board":"outside";}
export function aimGesture(start,end,{origin=LAUNCHER,offset=true,confirm=false,minimum=8}={}){const zone=inputZone(start,origin);if(!["launcher","board"].includes(zone)||!Number.isFinite(end.x)||!Number.isFinite(end.y)||end.x<0||end.x>360||end.y<0||end.y>620)return null;const dx=end.x-start.x,dy=end.y-start.y,drag=Math.hypot(dx,dy)>minimum;
 if(zone==="launcher"){if(!drag||dy>=-4)return null;const angle=clamp(Math.atan2(dx,Math.max(8,-dy)),-1.16,1.16);return {x:origin.x+Math.tan(angle)*100,y:origin.y-100};}
 if(end.y>=origin.y-40)return null;return {x:end.x,y:end.y-(offset&&drag&&!confirm?32:0)};
}
export function sameTarget(a,b){return !!a&&!!b&&Math.hypot(a.x-b.x,a.y-b.y)<18;}
