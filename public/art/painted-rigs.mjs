// Transparent, separately packed painted cutout parts with hierarchical joints.
import { guardianRigPose } from "./guardian-rigs.mjs";
import { guardianAtlas } from "./guardian-atlas-manifest.mjs";
export { guardianAtlas };
const channels = new Set(["head", "arm", "wing", "tail", "breath", "strike", "hit"]);
const finite = (n) => typeof n === "number" && Number.isFinite(n);
const validId = (s) => typeof s === "string" && /^[a-z][a-z0-9-]*$/.test(s);
export function validateAtlas(rig) {
  if (
    !rig ||
    typeof rig.url !== "string" ||
    !/^\.\/art\/guardian-atlases\/[a-z0-9-]+\.(webp|png)$/.test(rig.url) ||
    !Number.isInteger(rig.width) ||
    !Number.isInteger(rig.height) ||
    rig.width <= 0 ||
    rig.height <= 0 ||
    rig.width > 4096 ||
    rig.height > 4096 ||
    !Array.isArray(rig.parts) ||
    rig.parts.length < 3 ||
    rig.parts.length > 32
  )
    return false;
  const map = new Map();
  for (const p of rig.parts) {
    if (
      !p ||
      !validId(p.id) ||
      map.has(p.id) ||
      !(p.parent === null || validId(p.parent)) ||
      !Array.isArray(p.rect) ||
      p.rect.length !== 4 ||
      !p.rect.every(Number.isInteger)
    )
      return false;
    const [sx, sy, w, h] = p.rect;
    if (
      sx < 0 ||
      sy < 0 ||
      w <= 0 ||
      h <= 0 ||
      sx + w > rig.width ||
      sy + h > rig.height ||
      ![p.x, p.y, p.px, p.py, p.z, p.scale].every(finite) ||
      p.px < 0 ||
      p.py < 0 ||
      p.px > w ||
      p.py > h ||
      Math.abs(p.x) > 240 ||
      Math.abs(p.y) > 240 ||
      p.scale <= 0 ||
      p.scale > 4
    )
      return false;
    if (
      !Array.isArray(p.motion) ||
      p.motion.some(
        (m) =>
          !Array.isArray(m) ||
          m.length !== 2 ||
          !channels.has(m[0]) ||
          !finite(m[1]) ||
          Math.abs(m[1]) > 4
      )
    )
      return false;
    map.set(p.id, p);
  }
  if (
    rig.parts.filter((p) => p.parent === null).length !== 1 ||
    rig.parts.filter((p) => p.parent !== null && p.motion.some((m) => m[1] !== 0)).length < 2
  )
    return false;
  for (const p of rig.parts) {
    const seen = new Set([p.id]);
    let parent = p.parent;
    while (parent !== null) {
      if (seen.has(parent) || !map.has(parent)) return false;
      seen.add(parent);
      parent = map.get(parent).parent;
    }
  }
  return true;
}
// Joint coordinates are in a centered 240-unit character space. Local x/y are relative
// to the parent's pivot, not its image top-left. Resolve transforms independently of z order.
export function atlasTransforms(rig, pose, reduced = false) {
  if (!validateAtlas(rig)) return [];
  const map = new Map(rig.parts.map((p) => [p.id, p])),
    resolved = new Map();
  function resolve(p) {
    if (resolved.has(p.id)) return resolved.get(p.id);
    const parent = p.parent === null ? { x: 0, y: 0, angle: 0 } : resolve(map.get(p.parent));
    const c = Math.cos(parent.angle),
      s = Math.sin(parent.angle);
    const turn = reduced
      ? 0
      : p.motion.reduce((sum, [k, g]) => sum + (finite(pose?.[k]) ? pose[k] * g : 0), 0);
    const result = {
      part: p,
      x: parent.x + c * p.x - s * p.y,
      y: parent.y + s * p.x + c * p.y,
      angle: parent.angle + turn,
    };
    resolved.set(p.id, result);
    return result;
  }
  return rig.parts.map(resolve).sort((a, b) => a.part.z - b.part.z);
}
const images = new Map();
function load(rig) {
  if (typeof Image === "undefined") return null;
  if (!images.has(rig.url)) {
    const im = new Image();
    images.set(rig.url, im);
    im.src = rig.url;
  }
  return images.get(rig.url);
}
const decoded = new Map();
export function preloadArticulatedGuardians(ids = Object.keys(guardianAtlas)) {
  return Promise.all(
    ids.map((id) => {
      const rig = guardianAtlas[id];
      if (!rig) return Promise.resolve(false);
      if (!decoded.has(id)) {
        const im = load(rig);
        decoded.set(
          id,
          im
            ? im
                .decode()
                .then(() => im.naturalWidth === rig.width && im.naturalHeight === rig.height)
                .catch(() => false)
            : Promise.resolve(false)
        );
      }
      return decoded.get(id);
    })
  ).then((results) => results.every(Boolean));
}
// Individual joint emphasis: head, arm, wing, tail, horizontal sweep, rise.
export const guardianChoreography = Object.freeze({
  thorn: [0.8, 1.6, 0.6, 1.5, -5, 2],
  slime: [1.3, 0.8, 0.6, 0.8, 1, 5],
  kraken: [0.7, 1.5, 0.9, 1.4, 3, 7],
  snow: [0.7, 1.4, 0.6, 0.7, -2, 2],
  dragon: [1.6, 0.7, 1.4, 1.3, 6, 6],
  forge: [0.6, 1.7, 0.6, 0.7, -5, -2],
  golem: [0.7, 1.1, 0.6, 0.7, 2, -3],
  manta: [0.6, 0.5, 1.65, 1.6, 10, 8],
  roc: [1.1, 0.6, 1.8, 0.9, -7, 8],
  mirror: [1.5, 1.2, 1.3, 1.1, 7, 5],
  sorcerer: [1.2, 1.5, 0.7, 1.3, -6, 4],
});
export function articulatedPose(id, state, now, options = {}) {
  const counter = state?.name === "guardianCounter",
    q = guardianRigPose(id, counter ? { ...state, name: "guardianHit" } : state, now, options);
  if (options.phase === 2) {
    const [head, arm, wing, tail] = {
      thorn: [-0.09, 0.48, 0.15, 0.2],
      slime: [0.12, -0.28, 0, 0.4],
      kraken: [0.06, 0.42, 0.3, 0.35],
      snow: [-0.08, 0.29, 0.4, 0],
      dragon: [-0.19, 0.1, 0.64, -0.3],
      forge: [0.12, -0.48, 0, 0.12],
      golem: [-0.12, 0.5, 0, 0],
      manta: [0.05, 0, -0.5, 0.55],
      roc: [-0.14, 0.12, 0.57, -0.1],
      mirror: [0.16, -0.27, 0.35, 0],
      sorcerer: [-0.05, 0.54, -0.12, 0.26],
    }[id] || [0, 0, 0, 0];
    q.head += head;
    q.arm += arm;
    q.wing += wing;
    q.tail += tail;
    q.scale *= 1.06;
  }
  if (options.reduced) return q;
  const [head, arm, wing, tail, sweep, rise] =
      guardianChoreography[id] || guardianChoreography.thorn,
    p = Math.max(0, Math.min(1, state?.progress || 0)),
    arc = Math.sin(Math.PI * p);
  if (state?.name === "guardianAttack") {
    q.head *= head;
    q.arm *= arm;
    q.wing *= wing;
    q.tail *= tail;
    q.x += sweep * q.strike;
    q.y -= rise * q.strike;
  }
  if (counter) {
    q.head -= 0.32 * arc;
    q.arm -= 0.42 * arc * arm;
    q.wing -= 0.35 * arc * wing;
    q.tail -= 0.22 * arc * tail;
    q.x -= sweep * 0.45 * arc;
    q.y += 6 * arc;
    q.scale *= 1 - 0.08 * arc;
    q.hit = arc;
  }
  if (state?.name === "guardianStage") {
    q.arm += q.arc * 0.22;
    q.wing += q.arc * 0.32;
    q.head -= q.arc * 0.13;
    q.scale *= 1 + 0.08 * q.arc;
  }
  if (state?.name === "guardianDefeat") {
    q.arm -= q.down * 0.46;
    q.wing -= q.down * 0.54;
    q.head += q.down * 0.29;
    q.tail -= q.down * 0.24;
  }
  return q;
}
export function paintAtlas(
  c,
  rig,
  im,
  pose,
  { x = 180, y = 255, radius = 90, reduced = false, aiming = false } = {}
) {
  if (!im?.complete || im.naturalWidth !== rig?.width || im.naturalHeight !== rig?.height)
    return false;
  const joints = atlasTransforms(rig, pose, reduced);
  if (!joints.length) return false;
  c.save();
  try {
    // Keep the moving cutouts inside the character's allocated visual envelope.
    let extent = 1;
    for (const j of joints) {
      const p = j.part,
        cs = Math.cos(j.angle),
        sn = Math.sin(j.angle);
      for (const dx of [-p.px * p.scale, (p.rect[2] - p.px) * p.scale])
        for (const dy of [-p.py * p.scale, (p.rect[3] - p.py) * p.scale])
          extent = Math.max(
            extent,
            Math.abs(j.x + dx * cs - dy * sn),
            Math.abs(j.y + dx * sn + dy * cs)
          );
    }
    const fit = Math.min(1, 111 / extent),
      k = radius / 120;
    c.translate(x + pose.x * k, y + pose.y * k);
    c.scale(k * pose.scale * fit, k * pose.scale * fit);
    c.globalAlpha *= pose.alpha * (aiming ? 0.6 : 0.98);
    for (const { part: p, x, y, angle } of joints) {
      const [sx, sy, w, h] = p.rect;
      c.save();
      try {
        c.translate(x, y);
        c.rotate(angle);
        c.drawImage(im, sx, sy, w, h, -p.px * p.scale, -p.py * p.scale, w * p.scale, h * p.scale);
      } finally {
        c.restore();
      }
    }
  } finally {
    c.restore();
  }
  return true;
}
export function paintArticulatedGuardian(c, id, state, now, options = {}) {
  const rig = guardianAtlas[id];
  if (!rig || !validateAtlas(rig)) return false;
  const im = load(rig),
    pose = articulatedPose(id, state, now, options);
  return paintAtlas(c, rig, im, pose, options);
}
