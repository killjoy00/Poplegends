import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
const root=resolve(process.env.POP_WEB_ROOT||"public"),types={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".webp":"image/webp",".svg":"image/svg+xml"};
createServer(async(req,res)=>{try{const u=new URL(req.url,"http://localhost");const path=resolve(root,"."+decodeURIComponent(u.pathname==="/" ? "/index.html":u.pathname));if(!path.startsWith(root+sep)){res.writeHead(403).end();return;}const data=await readFile(path);res.writeHead(200,{"Content-Type":types[extname(path)]||"application/octet-stream","Cache-Control":"no-store"}).end(data);}catch{res.writeHead(404).end("Not found");}}).listen(Number(process.env.PORT)||3000,"127.0.0.1",()=>console.log("Pop Legends: http://localhost:"+(process.env.PORT||3000)));
