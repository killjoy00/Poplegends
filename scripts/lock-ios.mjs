// Capacitor regenerates iOS on every native build, so enforce orientations after sync.
import {execFileSync} from "node:child_process";
import {access} from "node:fs/promises";
const plist="ios/App/App/Info.plist";await access(plist);
for(const key of ["UISupportedInterfaceOrientations","UISupportedInterfaceOrientations~ipad"]){
 try{execFileSync("/usr/libexec/PlistBuddy",["-c","Delete "+key,plist],{stdio:"ignore"});}catch{}
 execFileSync("/usr/libexec/PlistBuddy",["-c","Add "+key+" array",plist]);
 execFileSync("/usr/libexec/PlistBuddy",["-c","Add "+key+":0 string UIInterfaceOrientationPortrait",plist]);
 const verified=execFileSync("/usr/libexec/PlistBuddy",["-c","Print "+key,plist],{encoding:"utf8"});
 if(!verified.includes("UIInterfaceOrientationPortrait")||verified.includes("Landscape")||verified.includes("UpsideDown"))throw Error("Failed to lock "+key);
}
console.log("Verified portrait-only iPhone and iPad orientations");
