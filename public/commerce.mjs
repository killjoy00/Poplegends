// Browser and unconfigured native builds deliberately cannot charge money or show ads.
export const configured=false;
export const adsConfigured=false;
export async function offerings(){return [];}
export async function purchase(){throw Error("Native store is not configured.");}
export async function restore(){throw Error("Native store is not configured.");}
export async function rewardAd(){throw Error("Rewarded ads are not configured.");}
export async function privacyOptions(){throw Error("Ads are not configured.");}
