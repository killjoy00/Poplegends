// Pure pointer geometry: the launcher accepts thumb-sized local drags and full-board aiming.
export const LAUNCHER = { x: 180, y: 568 };
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
// Preserve the original thumb gain on the reference phone (372 CSS-px playfield).
const LAUNCHER_UNITS_PER_CSS_PIXEL = 360 / 372;
export function inputZone(p, { x = 180, y = 568 } = {}) {
  if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return "outside";
  if (p.x < 0 || p.x > 360 || p.y < 0 || p.y > 620) return "outside";
  if (Math.abs(p.x - (x + 67)) <= 28 && Math.abs(p.y - (y + 12)) <= 31) return "swap";
  if (Math.abs(p.x - x) <= 52 && p.y >= y - 48 && p.y <= 620) return "launcher";
  return p.y < y - 40 ? "board" : "outside";
}
// A captured launcher gesture is relative to the resting angle, so a thumb can stay
// on the shooter. A stationary release fires that angle. Only board gestures use
// a finger offset; a captured thumb may leave the canvas without losing its shot.
export function aimGesture(
  start,
  end,
  {
    origin = LAUNCHER,
    offset = true,
    confirm = false,
    minimum = 8,
    sensitivity = 70,
    baseAngle = 0,
    precision = false,
    launcherCssDx,
  } = {}
) {
  if (!start || !end || ![start.x, start.y, end.x, end.y].every(Number.isFinite)) return null;
  const zone = inputZone(start, origin);
  if (!["launcher", "board"].includes(zone)) return null;
  const dx = end.x - start.x,
    dy = end.y - start.y;
  if (zone === "launcher") {
    const gain = clamp(Number.isFinite(sensitivity) ? sensitivity : 70, 35, 150) / 100;
    const thumbDx = Number.isFinite(launcherCssDx)
      ? launcherCssDx * LAUNCHER_UNITS_PER_CSS_PIXEL
      : dx;
    // Fine steering close to the resting angle, full travel for banks.
    const steer = precision
      ? thumbDx * (0.52 + 0.48 * clamp(Math.abs(thumbDx) / 12, 0, 1))
      : thumbDx;
    const angle = clamp(
      (Number.isFinite(baseAngle) ? baseAngle : 0) + steer * gain * 0.0175,
      -Math.atan2(180, 70),
      Math.atan2(180, 70)
    );
    return { x: origin.x + Math.tan(angle) * 100, y: origin.y - 100 };
  }
  if (end.x < 0 || end.x > 360 || end.y < 0 || end.y >= origin.y - 40) return null;
  // Ease in the optional offset so crossing the drag threshold cannot jump the aim.
  const lift = offset && !confirm ? 32 * clamp((Math.hypot(dx, dy) - minimum) / 32, 0, 1) : 0;
  return { x: end.x, y: Math.max(0, end.y - lift) };
}
export function sameTarget(a, b) {
  return !!a && !!b && Math.hypot(a.x - b.x, a.y - b.y) < 18;
}

// Time-based angular smoothing for drags, with exact taps left unchanged.
export function trackAim(
  current,
  target,
  elapsed,
  { origin = LAUNCHER, sensitivity = 70, arcade = false } = {}
) {
  if (!target) return current;
  if (!current) return target;
  const a = Math.atan2(current.x - origin.x, origin.y - current.y),
    b = Math.atan2(target.x - origin.x, origin.y - target.y),
    rate = arcade
      ? Math.min(12, 5.2 + Math.abs(b - a) * 4 + clamp(sensitivity, 35, 150) * 0.022)
      : 2.8 + clamp(sensitivity, 35, 150) * 0.022,
    step = rate * Math.min(0.064, Math.max(0.001, elapsed / 1000)),
    v = a + clamp(b - a, -step, step);
  return Math.abs(b - a) <= step ? target : { x: origin.x + Math.tan(v) * 100, y: origin.y - 100 };
}

// Keep the live launcher direction when a lifting thumb relaxes at release.
export function releaseAim(lastLive, end, fromLauncher, tolerance = 0) {
  if (fromLauncher) return lastLive || end;
  if (!end || !lastLive || !tolerance) return end;
  return Math.hypot(end.x - lastLive.x, end.y - lastLive.y) <= tolerance ? lastLive : end;
}
