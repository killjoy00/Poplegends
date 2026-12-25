import { Capacitor, registerPlugin } from "@capacitor/core";

const Native = registerPlugin("PopNative");
const platform = Capacitor.getPlatform();
const native = Capacitor.isNativePlatform();
const id = "com.rsm.poplegends.fullgame";
// The last iPhone build given away as the whole game. Apple reports the first one downloaded.
const lastFreeBuild = 100093;

export const cloud = !native ? null : {
  name: platform === "ios" ? "iCloud" : "Google Play Games",
  account: () => Native.account(),
  signIn: async () => (await Native.signIn()).ready,
  load: async () => (await Native.load()).saves,
  save: (text) => Native.save({ text }),
  onChange: (run) => Native.addListener("cloudChanged", (info) => run(info)),
};
export const store = !native ? null : {
  name: platform === "ios" ? "the App Store" : "Google Play",
  price: async () => (await Native.product({ id })).price,
  async owned() {
    const { owned, firstBuild } = await Native.owned({ id });
    return { owned, early: firstBuild > 0 && firstBuild <= lastFreeBuild };
  },
  purchase: async () => (await Native.purchase({ id })).state,
  restore: async () => (await Native.restore({ id })).owned,
  onChange: (run) => Native.addListener("purchaseChanged", run),
};
