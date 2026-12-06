// Render the new checked-in illustration at the Apple icon size; no dependence on online artwork.
import {chromium} from "playwright";
import {readFile} from "node:fs/promises";
const svg=await readFile(new URL("../public/art/app-icon.svg",import.meta.url),"utf8");
const browser=await chromium.launch();
try{const page=await browser.newPage({viewport:{width:1024,height:1024},deviceScaleFactor:1});
 await page.setContent('<html><body style="margin:0;width:1024px;height:1024px;overflow:hidden;background:#1a183b"><img style="display:block;width:1024px;height:1024px" src="data:image/svg+xml;base64,'+Buffer.from(svg).toString("base64")+'"></body></html>');
 const img=page.locator("img");await img.evaluate(i=>i.decode());const b=await img.boundingBox();
 if(b.width!==1024||b.height!==1024)throw Error("Icon has wrong dimensions");
 await page.screenshot({path:"store-icon.png",omitBackground:false});console.log("Rendered full-bleed 1024x1024 Pop Legends icon");
}finally{await browser.close();}
