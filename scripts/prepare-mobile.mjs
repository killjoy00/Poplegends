import {cp,rm,access} from "node:fs/promises";
await rm("dist",{recursive:true,force:true});
await cp("public","dist",{recursive:true});
await Promise.all(["index.html","app.mjs","engine.mjs","style.css"].map(p=>access("dist/"+p)));
console.log("Offline native bundle ready");
