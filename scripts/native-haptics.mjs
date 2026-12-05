import {Haptics} from "@capacitor/haptics";
export async function impact(style="LIGHT"){try{await Haptics.impact({style});}catch{}}
