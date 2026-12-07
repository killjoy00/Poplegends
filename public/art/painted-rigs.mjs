// Segmented painted characters. Atlas parts are authored assets, not crops of a flattened portrait.
// Empty until approved transparent, overlapping layer sheets have been produced.
import {guardianRigPose} from "./guardian-rigs.mjs";
export const guardianAtlas=Object.freeze({});
const channels=new Set(["head","arm","wing","tail","breath","strike","hit"]);
const finite=n=>typeof n==="number"&&Number.isFinite(n);
const validId=s=>typeof s==="string"&&/^[a-z][a-z0-9-]*$/.test(s);
export function validateAtlas(rig){
 if(!rig||typeof rig.url!=="string"||!/^\.\/art\/guardian-atlases\/[a-z0-9-]+\.(webp|png)$/.test(rig.url)||!Number.isInteger(rig.width)||!Number.isInteger(rig.height)||rig.width<=0||rig.height<=0||rig.width>4096||rig.height>4096||!Array.isArray(rig.parts)||rig.parts.length<3||rig.parts.length>32)return false;
 const map=new Map();
 for(const p of rig.parts){
  if(!p||!validId(p.id)||map.has(p.id)||!(p.parent===null||validId(p.parent))||!Array.isArray(p.rect)||p.rect.length!==4||!p.rect.every(Number.isInteger))return false;
  const [sx,sy,w,h]=p.rect;
  if(sx<0||sy<0||w<=0||h<=0||sx+w>rig.width||sy+h>rig.height||![p.x,p.y,p.px,p.py,p.z,p.scale].every(finite)||p.px<0||p.py<0||p.px>w||p.py>h||Math.abs(p.x)>240||Math.abs(p.y)>240||p.scale<=0||p.scale>4)return false;
  if(!Array.isArray(p.motion)||p.motion.some(m=>!Array.isArray(m)||m.length!==2||!channels.has(m[0])||!finite(m[1])||Math.abs(m[1])>4))return false;
  map.set(p.id,p);
 }
 if(rig.parts.filter(p=>p.parent===null).length!==1||rig.parts.filter(p=>p.parent!==null&&p.motion.some(m=>m[1]!==0)).length<2)return false;
 for(const p of rig.parts){
  const seen=new Set([p.id]);let parent=p.parent;
  while(parent!==null){if(seen.has(parent)||!map.has(parent))return false;seen.add(parent);parent=map.get(parent).parent;}
 }
 return true;
}
// Joint coordinates are in a centered 240-unit character space. Local x/y are relative
// to the parent's pivot, not its image top-left. Resolve transforms independently of z order.
export function atlasTransforms(rig,pose,reduced=false){
 if(!validateAtlas(rig))return [];
 const map=new Map(rig.parts.map(p=>[p.id,p])),resolved=new Map();
 function resolve(p){
  if(resolved.has(p.id))return resolved.get(p.id);
  const parent=p.parent===null?{x:0,y:0,angle:0}:resolve(map.get(p.parent));
  const c=Math.cos(parent.angle),s=Math.sin(parent.angle);
  const turn=reduced?0:p.motion.reduce((sum,[k,g])=>sum+(finite(pose?.[k])?pose[k]*g:0),0);
  const result={part:p,x:parent.x+c*p.x-s*p.y,y:parent.y+s*p.x+c*p.y,angle:parent.angle+turn};
  resolved.set(p.id,result);return result;
 }
 return rig.parts.map(resolve).sort((a,b)=>a.part.z-b.part.z);
}
const images=new Map();
function load(rig){
 if(typeof Image==="undefined")return null;
 if(!images.has(rig.url)){const im=new Image();images.set(rig.url,im);im.src=rig.url;}
 return images.get(rig.url);
}
export function paintAtlas(c,rig,im,pose,{x=180,y=255,radius=90,reduced=false,aiming=false}={}){
 if(!im?.complete||im.naturalWidth!==rig?.width||im.naturalHeight!==rig?.height)return false;
 const joints=atlasTransforms(rig,pose,reduced);
 if(!joints.length)return false;
 c.save();try{
  c.translate(x+pose.x,y+pose.y);c.scale(radius/120*pose.scale,radius/120*pose.scale);
  c.globalAlpha*=pose.alpha*(aiming?.60:.98);
  for(const {part:p,x,y,angle} of joints){
   const [sx,sy,w,h]=p.rect;
   c.save();try{c.translate(x,y);c.rotate(angle);c.drawImage(im,sx,sy,w,h,-p.px*p.scale,-p.py*p.scale,w*p.scale,h*p.scale);}finally{c.restore();}
  }
 }finally{c.restore();}
 return true;
}
export function paintArticulatedGuardian(c,id,state,now,options={}){
 const rig=guardianAtlas[id];
 if(!rig||!validateAtlas(rig))return false;
 const im=load(rig),pose=guardianRigPose(id,state,now,options);
 return paintAtlas(c,rig,im,pose,options);
}
