// Shared runtime / audition gain staging. Signals are intentionally not normalized individually.
export const mixProfile = Object.freeze({
  master: 0.75,
  music: 3.6,
  effects: 1.65,
  reflection: 0.14,
  reflectionDelay: 0.067,
  reflection2: 0.075,
  reflectionDelay2: 0.113,
  limiterThreshold: -12,
  limiterRatio: 5,
});
export function musicHeadroom(peak, rms) {
  return (
    Number.isFinite(peak) &&
    Number.isFinite(rms) &&
    peak >= 0.13 &&
    peak <= 0.49 &&
    rms >= 0.03 &&
    rms <= 0.1
  );
}
