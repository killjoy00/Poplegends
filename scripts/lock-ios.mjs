// Capacitor regenerates iOS on every native build, so enforce orientations after sync.
import {execFileSync} from "node:child_process";
import {access,readFile,writeFile} from "node:fs/promises";
const plist="ios/App/App/Info.plist";await access(plist);
for(const key of ["UISupportedInterfaceOrientations","UISupportedInterfaceOrientations~ipad"]){
 try{execFileSync("/usr/libexec/PlistBuddy",["-c","Delete "+key,plist],{stdio:"ignore"});}catch{}
 execFileSync("/usr/libexec/PlistBuddy",["-c","Add "+key+" array",plist]);
 execFileSync("/usr/libexec/PlistBuddy",["-c","Add "+key+":0 string UIInterfaceOrientationPortrait",plist]);
 const verified=execFileSync("/usr/libexec/PlistBuddy",["-c","Print "+key,plist],{encoding:"utf8"});
 if(!verified.includes("UIInterfaceOrientationPortrait")||verified.includes("Landscape")||verified.includes("UpsideDown"))throw Error("Failed to lock "+key);
}
// Older iPadOS requires full-screen compatibility for a portrait-only universal app.
// The canvas also adapts to any window bounds on newer iPadOS.
try{execFileSync("/usr/libexec/PlistBuddy",["-c","Delete UIRequiresFullScreen",plist],{stdio:"ignore"});}catch{}
execFileSync("/usr/libexec/PlistBuddy",["-c","Add UIRequiresFullScreen bool true",plist]);
console.log("Verified portrait-only iPhone and iPad orientations");

// Cloud saves need the iCloud key-value entitlement, which the generated project doesn't have.
await writeFile("ios/App/App/App.entitlements",`<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>com.apple.developer.ubiquity-kvstore-identifier</key>
	<string>$(TeamIdentifierPrefix)$(CFBundleIdentifier)</string>
</dict>
</plist>
`);
const project="ios/App/App.xcodeproj/project.pbxproj",before=await readFile(project,"utf8");
const marker="PRODUCT_BUNDLE_IDENTIFIER = ",line="CODE_SIGN_ENTITLEMENTS = App/App.entitlements;";
const after=before.includes(line)?before:before.replaceAll(marker,line+"\n\t\t\t\t"+marker);
if(after.split(line).length!==3)throw Error("Expected iCloud in the Debug and Release settings");
await writeFile(project,after);
console.log("Added the iCloud entitlement");
