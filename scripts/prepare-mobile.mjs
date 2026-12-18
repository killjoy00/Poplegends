import {cp,rm,access,readFile,writeFile} from "node:fs/promises";
import {build} from "esbuild";
import {painted} from "../public/art/painted-manifest.mjs";
import {actorSprites} from "../public/art/actor-manifest.mjs";
import {guardianAtlas,validateAtlas} from "../public/art/painted-rigs.mjs";
if(Object.keys(guardianAtlas).length!==10||!Object.values(guardianAtlas).every(validateAtlas))throw new Error("Invalid guardian atlas manifest");
await rm("dist",{recursive:true,force:true});await cp("public","dist",{recursive:true});
const nativeHTML=await readFile("dist/index.html","utf8");
const markers=[...nativeHTML.matchAll(/<meta name="pop-intro-preview" content="([23])">/g)];
if(markers.length!==1)throw new Error("Missing or duplicate default intro preview marker");
const introPreview=process.env.POP_NATIVE_INTRO_PREVIEW??markers[0][1];
if(!["2","3"].includes(introPreview))throw new Error("POP_NATIVE_INTRO_PREVIEW must be 2 or 3");
const firstExpedition='<meta name="pop-first-expedition" content="grove">';
if(nativeHTML.split(firstExpedition).length!==2)throw Error("Missing or duplicate Grove marker");
// An explicit 2 or 3 requests the guided adventure instead of a first Expedition.
if(process.env.POP_NATIVE_INTRO_PREVIEW){
 const html=nativeHTML.replace(firstExpedition,"").replace(markers[0][0],'<meta name="pop-intro-preview" content="'+introPreview+'">');
 await writeFile("dist/index.html",html);
}
console.log(process.env.POP_NATIVE_INTRO_PREVIEW?"Guided intro v"+introPreview:"First Expedition · Grove");
await build({entryPoints:["scripts/native-haptics.mjs"],outfile:"dist/native-haptics.mjs",bundle:true,format:"esm",platform:"browser",target:"es2022"});if(process.env.POP_NATIVE_COMMERCE==="1")await build({entryPoints:["scripts/native-commerce.mjs"],outfile:"dist/commerce.mjs",bundle:true,format:"esm",platform:"browser",target:"es2022"});await Promise.all(["index.html","app.mjs","engine.mjs","flow-director.mjs","duels.mjs","guardian-objectives.mjs","style.css","profile.mjs","audio.mjs","painted.css","polish.css","painted-render.mjs","visual-fx.mjs","actors.mjs","pacing.mjs","combat-fx.mjs","studio.css","art/hero-rigs.mjs","art/catalog-icons.mjs","art/arena-studio.mjs","art/score.mjs","art/mix-profile.mjs","art/sound-design.mjs","art/orchestration.mjs","art/guardian-rigs.mjs","art/guardian-paintings.mjs","art/painted-rigs.mjs","art/guardian-atlas-manifest.mjs",...Object.values(guardianAtlas).map(a=>a.url),"art/cinematics.mjs","art/adventure.mjs","adventure.css","front-door.css","camp.css","art/camp-vistas.mjs","launcher-input.mjs","art/app-icon.svg","cloud-save.mjs","commerce.mjs","art/painted-manifest.mjs","art/actor-manifest.mjs",...Object.values(actorSprites).map(a=>a.url),...Object.values(painted)].map(p=>access("dist/"+p)));console.log("Offline native bundle ready");
