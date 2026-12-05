import {Capacitor} from "@capacitor/core";
import {Purchases} from "@revenuecat/purchases-capacitor";
import {AdMob,AdmobConsentStatus} from "@capacitor-community/admob";
import config from "./commerce-config.mjs";
const platform=Capacitor.getPlatform(),key=config[platform]?.revenuecat||"",adId=config[platform]?.rewarded||"";
export const configured=Capacitor.isNativePlatform()&&!!key;
export const adsConfigured=Capacitor.isNativePlatform()&&!!adId&&config.adsEnabled===true;
let ready=null,packages=new Map(),busy=false;
async function init(){if(!configured)throw Error("Store not configured");if(!ready)ready=Purchases.configure({apiKey:key}).catch(e=>{ready=null;throw e;});await ready;}
function entitled(info){return !!info?.entitlements?.active?.royal_cloaks;}
export async function offerings(){await init();const result=await Purchases.getOfferings();packages.clear();for(const p of result.current?.availablePackages||[])if(p.product.identifier===config[platform]?.royalProduct){packages.set(p.identifier,p);}return [...packages.values()].map(p=>({id:p.identifier,title:p.product.title,price:p.product.priceString}));}
export async function purchase(id){await init();const p=packages.get(id);if(!p||busy)throw Error("Store item unavailable");busy=true;try{const r=await Purchases.purchasePackage({aPackage:p});return entitled(r.customerInfo);}finally{busy=false;}}
export async function restore(){await init();const r=await Purchases.restorePurchases();return entitled(r.customerInfo);}
export async function rewardAd(){if(!adsConfigured||busy)throw Error("Rewarded video unavailable");busy=true;try{let consent=await AdMob.requestConsentInfo();if(consent.status===AdmobConsentStatus.REQUIRED&&consent.isConsentFormAvailable)consent=await AdMob.showConsentForm();if(!consent.canRequestAds)throw Error("Ad consent required");await AdMob.initialize();await AdMob.prepareRewardVideoAd({adId});const reward=await AdMob.showRewardVideoAd();return Number(reward?.amount)>0;}finally{busy=false;}}
export async function privacyOptions(){if(!adsConfigured)throw Error("Ads unavailable");await AdMob.showPrivacyOptionsForm();}
