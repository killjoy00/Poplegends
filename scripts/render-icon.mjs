// Render the new checked-in illustration at the Apple icon size; no dependence on online artwork.
import {chromium} from "playwright";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
const svg=await readFile(new URL("../public/art/app-icon.svg",import.meta.url),"utf8");
const approved=svg.match(/href="data:image\/webp;base64,([A-Za-z0-9+/=]+)"/)?.[1];if(!approved)throw Error("Approved icon asset missing");if(createHash("sha256").update(Buffer.from(approved,"base64")).digest("hex")!=="fec5349838e49bc889933887ac394903606d5eab352ca8dc8d68a717324d7568")throw Error("Approved icon asset checksum mismatch");
const browser=await chromium.launch();
try{const page=await browser.newPage({viewport:{width:1024,height:1024},deviceScaleFactor:1});
 await page.setContent('<html><body style="margin:0;width:1024px;height:1024px;overflow:hidden;background:#1a183b"><img style="display:block;width:1024px;height:1024px" src="data:image/webp;base64,'+approved+'"></body></html>');
 const img=page.locator("img");await img.evaluate(i=>i.decode());const b=await img.boundingBox();
 if(b.width!==1024||b.height!==1024)throw Error("Icon has wrong dimensions");
 await page.screenshot({path:"store-icon.png",omitBackground:false});console.log("Rendered and verified approved 1024x1024 Pop Legends icon");
}finally{await browser.close();}
