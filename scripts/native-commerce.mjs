import {Capacitor} from "@capacitor/core";
import {Purchases} from "@revenuecat/purchases-capacitor";
import config from "./commerce-config.mjs";
const platform=Capacitor.getPlatform(),key=config[platform]?.revenuecat||"";
export const configured=Capacitor.isNativePlatform()&&!!key;
let ready=null,packages=new Map(),busy=false;
async function init(){if(!configured)throw Error("Store not configured");if(!ready)ready=Purchases.configure({apiKey:key}).catch(e=>{ready=null;throw e;});await ready;}
function entitled(info){return !!info?.entitlements?.active?.royal_cloaks;}
export async function offerings(){await init();const result=await Purchases.getOfferings();packages.clear();for(const p of result.current?.availablePackages||[])if(p.product.identifier===config[platform]?.royalProduct){packages.set(p.identifier,p);}return [...packages.values()].map(p=>({id:p.identifier,title:p.product.title,price:p.product.priceString}));}
export async function purchase(id){await init();const p=packages.get(id);if(!p||busy)throw Error("Store item unavailable");busy=true;try{const r=await Purchases.purchasePackage({aPackage:p});return entitled(r.customerInfo);}finally{busy=false;}}
export async function restore(){await init();const r=await Purchases.restorePurchases();return entitled(r.customerInfo);}
