import {cp,rm,access} from "node:fs/promises";
import {build} from "esbuild";
import {painted} from "../public/art/painted-manifest.mjs";
await rm("dist",{recursive:true,force:true});await cp("public","dist",{recursive:true});await build({entryPoints:["scripts/native-haptics.mjs"],outfile:"dist/native-haptics.mjs",bundle:true,format:"esm",platform:"browser",target:"es2022"});await Promise.all(["index.html","app.mjs","engine.mjs","style.css","profile.mjs","audio.mjs","painted.css","polish.css","painted-render.mjs","visual-fx.mjs","art/painted-manifest.mjs",...Object.values(painted)].map(p=>access("dist/"+p)));console.log("Offline native bundle ready");
