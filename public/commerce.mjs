// Browser and unconfigured native builds deliberately cannot charge money or show ads.
export const configured = false;
export async function offerings() {
  return [];
}
export async function purchase() {
  throw Error("Native store is not configured.");
}
export async function restore() {
  throw Error("Native store is not configured.");
}
