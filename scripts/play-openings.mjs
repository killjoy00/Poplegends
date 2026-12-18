// Give each comparison its own browser storage. No save clearing or migration.
import {spawn} from "node:child_process";
import {openings} from "../public/first-expedition.mjs";

const children=[];
for(const [i,name] of ["v3",...Object.keys(openings)].entries()){
 const port=3100+i;
 const server=spawn(process.execPath,["scripts/serve.mjs"],{
  env:{...process.env,PORT:String(port)},stdio:["ignore","pipe","inherit"]
 });
 children.push(server);
 server.stdout.once("data",()=>{
  const query=i?"?opening="+name:"?introPreview=3";
  console.log(name.padEnd(6),"http://127.0.0.1:"+port+"/"+query);
 });
 server.on("exit",code=>{if(code){process.exitCode=code;stop();}});
}
function stop(){for(const child of children)child.kill();}
process.once("SIGTERM",stop);
process.once("SIGINT",stop);
