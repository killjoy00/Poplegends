// Presentation timing only. Engine traces, scoring and save data are never changed.
const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
export const timing = Object.freeze({
  flightMin: 145,
  flightMax: 760,
  msPerPoint: 1.85,
  landing: 155,
  descent: 390,
  miss: 110,
  match: 380,
  cascade: 680,
  guardianAttack: 490,
  clear: 1050,
  guardianClear: 1350,
  loss: 620,
  entry: 420,
});
export const motionScale = (speed) => 100 / clamp(Number.isFinite(speed) ? speed : 100, 65, 140);
export function makeFlight(
  trace,
  landing = null,
  reduced = false,
  speed = 100,
  { arcade = false, responsive = false } = {}
) {
  const points = trace.points,
    segments = Math.max(1, points.length - 1);
  // Points come from the simulation at 2.5 units per step. Portal jumps are discontinuities, not long flights.
  if (responsive) {
    // Follow physical distance, including short exact wall contacts. Portals
    // are discontinuities; finish monotonically at the predicted hex.
    const lengths = [0];
    for (let i = 1; i < points.length; i++) {
      const d = Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
      lengths.push(lengths.at(-1) + (d > 10 ? 2.5 : d));
    }
    const distance = lengths.at(-1),
      contact = points.at(-1),
      seat = contact && landing ? Math.hypot(landing.x - contact.x, landing.y - contact.y) : 0,
      k = motionScale(speed);
    const travel = reduced ? 0 : clamp(distance / 1.85, 44, 800) * k,
      seatTime = reduced || seat < 0.01 ? 0 : clamp(seat / 2.4, 8, 24) * k;
    return {
      points,
      segments,
      duration: travel + seatTime,
      travel,
      seatTime,
      lengths,
      distance,
      landing,
      warped: !!trace.warped,
      color: trace.color,
      responsive: true,
    };
  }
  const duration = reduced
    ? 0
    : clamp(
        segments * (arcade ? 1.48 : timing.msPerPoint),
        arcade ? 120 : timing.flightMin,
        arcade ? 620 : timing.flightMax
      ) * motionScale(speed);
  return { points, segments, duration, landing, warped: !!trace.warped, color: trace.color };
}
export function sampleFlight(plan, elapsed) {
  const { points, segments, duration } = plan;
  if (!points.length) return { x: 0, y: 0, index: 0, done: true, trail: [] };
  if (plan.responsive) {
    const done = !duration || elapsed >= duration;
    if (done || elapsed >= plan.travel) {
      const a = points.at(-1),
        b = plan.landing || a,
        t = done ? 1 : clamp((elapsed - plan.travel) / (plan.seatTime || 1));
      return {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        index: points.length - 1,
        done,
        trail: [],
      };
    }
    const d = clamp(elapsed / plan.travel) * plan.distance;
    let lo = 0,
      hi = points.length - 1;
    while (lo < hi) {
      const m = Math.ceil((lo + hi) / 2);
      if (plan.lengths[m] <= d) lo = m;
      else hi = m - 1;
    }
    const i = lo,
      a = points[i],
      b = points[Math.min(i + 1, points.length - 1)],
      span = plan.lengths[i + 1] - plan.lengths[i],
      u = span > 0 ? clamp((d - plan.lengths[i]) / span) : 0,
      jump = Math.hypot(b.x - a.x, b.y - a.y) > 10;
    let start = i;
    while (
      start > 0 &&
      i - start < 18 &&
      Math.hypot(points[start].x - points[start - 1].x, points[start].y - points[start - 1].y) <= 10
    )
      start--;
    return {
      x: jump ? a.x : a.x + (b.x - a.x) * u,
      y: jump ? a.y : a.y + (b.y - a.y) * u,
      index: i,
      done: false,
      trail: points.slice(start, i).filter((_, j) => j % 3 === 0),
    };
  }
  const progress = duration ? clamp(elapsed / duration) : 1,
    at = progress * segments,
    i = Math.min(points.length - 1, Math.floor(at)),
    a = points[i],
    b = points[Math.min(points.length - 1, i + 1)],
    u = at - i;
  const jump = Math.hypot(b.x - a.x, b.y - a.y) > 10;
  const x = jump ? a.x : a.x + (b.x - a.x) * u,
    y = jump ? a.y : a.y + (b.y - a.y) * u;
  let start = i;
  while (
    start > 0 &&
    i - start < 26 &&
    Math.hypot(points[start].x - points[start - 1].x, points[start].y - points[start - 1].y) <= 10
  )
    start--;
  const trail = points.slice(start, i).filter((_, j) => j % 3 === 0);
  return { x, y, index: i, done: progress >= 1, trail };
}
export function resultTiming(
  result,
  {
    phase = "play",
    offsetChanged = false,
    overdrive = false,
    reduced = false,
    speed = 100,
    shooterFirst = false,
    arcade = false,
    responsive = false,
  } = {}
) {
  const n = (result?.matched || 0) + (result?.extra || 0) + (result?.dropped || 0);
  if (reduced) return { lock: 0, visual: 0, descent: 0 };
  if (responsive) {
    const k = motionScale(speed),
      descent = offsetChanged ? 220 : 0,
      row = result?.rowArrival ? 260 : 0,
      shift = result?.formationShift ? 220 : 0;
    // Board motion and phase changes, not decorative effects, govern input.
    let lock =
      phase === "lost"
        ? 440
        : result?.stageCleared
          ? 900
          : phase !== "play"
            ? result?.bossDefeated
              ? 900
              : 420
            : result?.attack
              ? 220
              : n || result?.cracked
                ? 64
                : 32;
    lock = Math.max(lock, descent, row, shift, result?.ceilingDrop ? 240 : 0);
    const visual = Math.max(
      lock,
      result?.stageCleared
        ? 900
        : result?.bossDefeated
          ? 850
          : result?.attack
            ? 560
            : n >= 8
              ? 650
              : n
                ? 320
                : 160
    );
    return { lock: lock * k, visual: visual * k, descent: descent * k };
  }
  const descent = offsetChanged ? timing.descent : 0;
  const special = !!(result?.signature || result?.special);
  let lock =
    phase === "lost"
      ? timing.loss
      : result?.stageCleared
        ? 1250
        : phase !== "play"
          ? result?.bossDefeated
            ? timing.guardianClear
            : timing.clear
          : result?.attack
            ? timing.guardianAttack
            : overdrive || n >= 8 || special
              ? arcade
                ? 510
                : timing.cascade
              : n || result?.cracked
                ? arcade
                  ? 185
                  : shooterFirst
                    ? 270
                    : timing.match
                : arcade
                  ? 65
                  : shooterFirst
                    ? 85
                    : timing.miss;
  lock = Math.max(
    lock,
    descent,
    result?.formationShift ? 420 : 0,
    result?.rowArrival ? (arcade ? 620 : shooterFirst ? 680 : 850) : 0,
    result?.stageCleared ? 1700 : 0,
    result?.attack ? 850 : 0,
    result?.ceilingDrop ? 540 : 0,
    result?.mechanismHits?.length ? 620 : 0
  );
  if (result?.cascade?.tier >= 3) lock = Math.max(lock, result.cascade.tier === 4 ? 1420 : 1170);
  const visual = Math.max(
    lock,
    result?.stageCleared
      ? 1700
      : result?.bossDefeated
        ? 1450
        : result?.attack
          ? 750
          : overdrive
            ? 850
            : n >= 8
              ? 1000
              : n
                ? 550
                : result?.cracked
                  ? 380
                  : 200,
    descent
  );
  const k = motionScale(speed);
  return { lock: lock * k, visual: visual * k, descent: descent * k };
}
export function chainBeat(depth = 0) {
  return Math.min(220, 88 * Math.log2(1 + depth));
}
// Slow the middle of a large clear and catch up before its last frame.
// This curve is monotone and never changes the time input becomes available.
export function clearAge(t, large) {
  return large && t > 0 && t < 1 ? t + 0.132 * Math.sin(2 * Math.PI * t) : t;
}
export function popPlan(removed, impact, center, now, max = 72, speed = 100) {
  if (!removed?.length) return [];
  const k = motionScale(speed),
    source = impact || center(removed[0].r, removed[0].c, removed[0].offset);
  return removed.slice(0, max).map((b, i) => {
    const p = center(b.r, b.c, b.offset),
      distance = Math.hypot(p.x - source.x, p.y - source.y),
      delay = (Math.min(125, distance * 0.32) + chainBeat(b.depth) + (b.fall ? 55 : 0)) * k;
    return {
      ...p,
      rCell: b.r,
      c: b.c,
      depth: b.depth || 0,
      fall: !!b.fall,
      type: b.type || "normal",
      vx: b.fall ? ((b.c % 3) - 1) * 15 : ((b.c % 3) - 1) * 56,
      vy: b.fall ? 152 : -38 - (b.r % 3) * 8,
      r: b.fall ? 17 : 12,
      color: b.color,
      t: now + delay,
      duration: (b.fall ? 650 : 410) * k,
      seed: i,
    };
  });
}
export function entryScale(row, col, elapsed, speed = 100) {
  const t = clamp((elapsed / motionScale(speed) - Math.min(150, row * 22 + col * 6)) / 265);
  return 0.72 + 0.28 * (1 - Math.pow(1 - t, 3));
}
export function landingProgress(event, now, speed = 100) {
  return event ? clamp((now - event.at) / (timing.landing * motionScale(speed))) : 1;
}
export function canBuffer({ playing, phase, settling, busy, overlayOpen }) {
  return !!(playing && phase === "play" && settling && busy && !overlayOpen);
}
export function phaseLabel(s) {
  if (!s) return "";
  const name =
    s.mode === "popocalypse"
      ? "Wave " + s.wave
      : s.mode === "intro"
        ? "Lesson " + s.wave + " of 5"
        : "Encounter " + s.wave + " of " + (s.campaign ? 3 : 5);
  const action = {
    "intro-next": "Board cleared",
    "board-next": "Board cleared",
    draft: s.draftRemaining > 1 ? s.draftRemaining + " powers left" : "Power reward",
    relic: "Relic reward",
    route: "Choose a path",
    mutation: "Reality mutation",
    mystery: "Enchanted detour",
    shop: "Merchant",
    won: "Complete",
    lost: "Run ended",
  }[s.phase];
  return action ? name + " · " + action : name;
}
