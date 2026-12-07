// Shared runtime / audition gain staging. Signals are intentionally not normalized individually.
export const mixProfile=Object.freeze({master:.75,music:3.6,effects:1.65,reflection:.14,reflectionDelay:.067,reflection2:.075,reflectionDelay2:.113,limiterThreshold:-12,limiterRatio:5});
export function musicHeadroom(peak,rms){return Number.isFinite(peak)&&Number.isFinite(rms)&&peak>=.13&&peak<=.49&&rms>=.030&&rms<=.10;}
