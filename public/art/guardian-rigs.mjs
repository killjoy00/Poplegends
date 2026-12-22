// Original articulated vector characters. All geometry is local to a 240x200 stage.
// Independent joints are driven by actual combat events, never by simulation inputs.
const TAU = Math.PI * 2,
  clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
const profiles = {
  thorn: {
    kind: "tree",
    dark: "#183b35",
    mid: "#477e4d",
    light: "#bbdf88",
    eye: "#ffdb83",
    motion: 1.0,
  },
  slime: {
    kind: "slime",
    dark: "#47345e",
    mid: "#a96bd0",
    light: "#f2c8ff",
    eye: "#fff39a",
    motion: 1.25,
  },
  kraken: {
    kind: "kraken",
    dark: "#2b1660",
    mid: "#8c66e8",
    light: "#bdf6ff",
    eye: "#ffb52e",
    motion: 1.2,
  },
  snow: {
    kind: "beast",
    dark: "#284867",
    mid: "#9bc7e4",
    light: "#f0fdff",
    eye: "#62d9ff",
    motion: 0.75,
  },
  dragon: {
    kind: "dragon",
    dark: "#213e6e",
    mid: "#659dd6",
    light: "#c8f8ff",
    eye: "#e0ff96",
    motion: 1.0,
  },
  forge: {
    kind: "smith",
    dark: "#542c35",
    mid: "#b96742",
    light: "#ffd699",
    eye: "#fff5ad",
    motion: 0.9,
  },
  golem: {
    kind: "golem",
    dark: "#40435e",
    mid: "#8e8991",
    light: "#e5c49b",
    eye: "#ff9a4c",
    motion: 0.65,
  },
  manta: {
    kind: "manta",
    dark: "#333b75",
    mid: "#789cde",
    light: "#d1f8ff",
    eye: "#ffda9b",
    motion: 1.3,
  },
  roc: {
    kind: "bird",
    dark: "#513d75",
    mid: "#cfac67",
    light: "#fff0b5",
    eye: "#b5e9ff",
    motion: 1.3,
  },
  mirror: {
    kind: "mirror",
    dark: "#442d79",
    mid: "#a597d8",
    light: "#effaff",
    eye: "#aff8ff",
    motion: 1.05,
  },
  sorcerer: {
    kind: "mage",
    dark: "#30224e",
    mid: "#814dae",
    light: "#e2a8f8",
    eye: "#b8edff",
    motion: 1.15,
  },
};
export const guardianRigIds = Object.freeze(Object.keys(profiles));
export function guardianRigPose(
  id,
  state,
  now,
  { reduced = false, imminent = false, remaining = 6, total = 6, phase = 1 } = {}
) {
  const p = profiles[id] || profiles.thorn,
    t = reduced ? 0 : now / 1000,
    n = reduced ? "idle" : state?.name || "idle",
    q = reduced ? 0 : clamp(state?.progress || 0),
    arc = Math.sin(Math.PI * q),
    strike = n === "guardianAttack" ? Math.sin(Math.PI * clamp((q - 0.1) / 0.74)) : 0,
    hit = n === "guardianHit" ? Math.sin(q * TAU * 3) * (1 - q) : 0,
    down = n === "guardianDefeat" ? q * q : 0,
    entry = n === "guardianEntry" ? 1 - (1 - q) ** 3 : 1,
    breath = reduced ? 0 : Math.sin(t * 2 * p.motion),
    warn = imminent && !reduced ? 0.5 + 0.5 * Math.sin(t * 8) : 0;
  return {
    id,
    kind: p.kind,
    phase,
    damage: clamp(1 - remaining / Math.max(1, total)),
    breath,
    head: breath * 0.035 + strike * 0.13 + hit * 0.07,
    arm: breath * 0.06 + strike * 0.55 + warn * 0.12,
    wing: breath * 0.16 + strike * 0.42,
    tail: breath * 0.12 + strike * 0.34,
    body: 1 + breath * 0.025 - strike * 0.035,
    stretch: 1 - breath * 0.025 + strike * 0.08,
    x: hit * 5,
    y: breath * 2 - strike * 7 + down * 24,
    scale: 0.78 + 0.22 * entry - 0.3 * down,
    alpha: (0.25 + 0.75 * entry) * (1 - down),
    strike,
    hit: Math.abs(hit),
    down,
    charge: Math.max(strike, warn),
    arc,
    now: t,
  };
}
function ellipse(c, x, y, rx, ry, fill, stroke, w = 1.5) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = w;
    c.stroke();
  }
}
function poly(c, points, fill, stroke, w = 1.7) {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = w;
    c.stroke();
  }
}
function curve(c, points, color, w) {
  c.beginPath();
  c.moveTo(...points[0]);
  c.bezierCurveTo(...points[1], ...points[2], ...points[3]);
  c.lineCap = "round";
  c.strokeStyle = color;
  c.lineWidth = w;
  c.stroke();
}
function gem(c, x, y, r, col, edge = "#fbebcf") {
  poly(
    c,
    [
      [x, y - r],
      [x + r * 0.69, y],
      [x, y + r],
      [x - r * 0.69, y],
    ],
    col,
    edge,
    1.5
  );
  poly(
    c,
    [
      [x, y - r],
      [x, y],
      [x - r * 0.69, y],
    ],
    "#ffffff45"
  );
}
function shade(c, p, y = -70, h = 150) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, p.light);
  g.addColorStop(0.4, p.mid);
  g.addColorStop(1, p.dark);
  return g;
}
function joint(c, x, y, rot, fn) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  fn();
  c.restore();
}
function eyes(c, p, x = 0, y = -42, wide = 12) {
  for (const k of [-1, 1]) {
    ellipse(c, x + k * wide, y, 7, 6, "#121727", p.dark, 1);
    ellipse(c, x + k * wide, y + 1, 4, 4, p.eye);
    ellipse(c, x + k * wide + 1, y, 1.4, 1.5, "#ffffff");
  }
}
function crystal(c, p, x, y, h, w) {
  poly(
    c,
    [
      [x - w, y],
      [x - w * 0.6, y - h * 0.66],
      [x, y - h],
      [x + w * 0.55, y - h * 0.65],
      [x + w, y],
    ],
    p.mid,
    p.dark
  );
  poly(
    c,
    [
      [x, y - h],
      [x, y],
      [x - w, y],
      [x - w * 0.6, y - h * 0.66],
    ],
    p.light
  );
}
function armor(c, p, x, y, w, h) {
  poly(
    c,
    [
      [x - w, y - h * 0.6],
      [x - w * 0.58, y - h],
      [x + w * 0.58, y - h],
      [x + w, y - h * 0.55],
      [x + w * 0.82, y + h * 0.65],
      [x, y + h],
      [x - w * 0.82, y + h * 0.65],
    ],
    shade(c, p, y - h, h * 2),
    p.dark,
    2
  );
  poly(
    c,
    [
      [x - w * 0.64, y - h * 0.52],
      [x - w * 0.42, y - h * 0.72],
      [x + w * 0.44, y - h * 0.72],
      [x + w * 0.64, y - h * 0.5],
    ],
    p.light
  );
}
function claw(c, p, x, y, k = 1) {
  for (let j = 0; j < 3; j++)
    poly(
      c,
      [
        [x + j * 7 * k, y],
        [x + j * 7 * k + 4 * k, y + 12],
        [x + j * 7 * k - 5 * k, y + 7],
      ],
      p.light,
      p.dark,
      1
    );
}
function wing(c, p, side, angle, kind) {
  joint(c, side * 19, -22, side * angle, () => {
    c.scale(side, 1);
    if (kind === "dragon") {
      poly(
        c,
        [
          [0, 0],
          [28, -48],
          [72, -69],
          [91, -38],
          [55, -22],
          [68, 2],
          [30, 12],
        ],
        shade(c, p, -70, 100),
        p.dark,
        2
      );
      for (const z of [
        [72, -69],
        [91, -38],
        [68, 2],
      ])
        curve(c, [[0, 0], [28, -28], [z[0] - 12, z[1] + 12], z], p.light, 1.8);
    } else if (kind === "manta") {
      c.beginPath();
      c.moveTo(0, -8);
      c.bezierCurveTo(40, -45, 77, -44, 100, -2);
      c.bezierCurveTo(66, -8, 51, 38, 5, 25);
      c.closePath();
      c.fillStyle = shade(c, p, -45, 75);
      c.fill();
      c.strokeStyle = p.dark;
      c.lineWidth = 2;
      c.stroke();
      curve(
        c,
        [
          [8, 5],
          [42, -19],
          [70, -13],
          [96, -2],
        ],
        p.light,
        2.2
      );
    } else {
      for (let j = 0; j < 5; j++) {
        const x = 28 + j * 12,
          y = -34 + j * 8;
        poly(
          c,
          [
            [0, 0],
            [x, y],
            [x + 22, y - 8],
            [x + 10, y + 24],
            [x - 8, 21],
          ],
          shade(c, p, -48, 94),
          p.dark,
          1.3
        );
      }
    }
  });
}
function crown(c, p, y = -66) {
  poly(
    c,
    [
      [-27, y + 9],
      [-31, y - 18],
      [-13, y - 6],
      [0, y - 27],
      [13, y - 6],
      [31, y - 18],
      [27, y + 9],
    ],
    "#eac277",
    p.dark,
    2
  );
  gem(c, 0, y - 6, 9, p.eye);
}
export function paintGuardianRig(
  c,
  id,
  state,
  now,
  {
    x = 180,
    y = 255,
    radius = 90,
    phase = 1,
    remaining = 6,
    total = 6,
    reduced = false,
    imminent = false,
    aiming = false,
  } = {}
) {
  const p = profiles[id] || profiles.thorn,
    q = guardianRigPose(id, state, now, { phase, remaining, total, reduced, imminent }),
    s = radius / 110;
  c.save();
  c.translate(x + q.x, y + q.y);
  c.scale(s * q.scale, s * q.scale);
  c.globalAlpha *= q.alpha * (aiming ? 0.43 : 0.94);
  // Aura and foot shadow stay separate from independently moving body parts.
  const aura = c.createRadialGradient(0, 0, 15, 0, 0, 115);
  aura.addColorStop(0, p.mid + "80");
  aura.addColorStop(1, p.dark + "00");
  ellipse(c, 0, 0, 115, 100, aura);
  ellipse(c, 0, 83, 64, 10, "#0c0e2490");
  c.save();
  c.scale(q.body, q.stretch);
  if (p.kind === "tree") {
    for (const k of [-1, 1])
      joint(c, k * 27, -12, k * (q.arm - 0.18), () => {
        curve(
          c,
          [
            [0, 0],
            [k * 24, -7],
            [k * 48, 15],
            [k * 59, -5],
          ],
          p.dark,
          22
        );
        curve(
          c,
          [
            [0, -3],
            [k * 26, -13],
            [k * 48, 8],
            [k * 59, -8],
          ],
          p.mid,
          15
        );
        for (let i = 0; i < 3; i++)
          poly(
            c,
            [
              [k * (40 + i * 8), -6],
              [k * (43 + i * 8), -24 - i * 2],
              [k * (54 + i * 8), -12],
            ],
            p.light,
            p.dark
          );
      });
    for (const k of [-1, 1])
      poly(
        c,
        [
          [k * 10, 38],
          [k * 35, 44],
          [k * 44, 74],
          [k * 66, 83],
          [k * 15, 81],
          [k * 1, 66],
        ],
        p.dark,
        p.mid
      );
    poly(
      c,
      [
        [-37, -48],
        [-28, -70],
        [-12, -65],
        [0, -80],
        [13, -65],
        [28, -70],
        [37, -48],
        [35, 30],
        [24, 57],
        [-24, 57],
        [-35, 30],
      ],
      shade(c, p),
      p.dark,
      2
    );
    for (let i = 0; i < 5; i++)
      curve(
        c,
        [
          [i * 12 - 24, -33],
          [i * 12 - 30, -12],
          [i * 12 - 15, 22],
          [i * 12 - 22, 49],
        ],
        p.dark,
        2.7
      );
    joint(c, 0, -32, q.head, () => {
      ellipse(c, 0, 0, 34, 29, p.dark, p.light, 2);
      eyes(c, p, 0, -4, 13);
      poly(
        c,
        [
          [-13, 12],
          [0, 16],
          [13, 12],
          [6, 22],
          [-6, 22],
        ],
        p.mid
      );
    });
    gem(c, 0, 24, 14, p.eye);
  } else if (p.kind === "slime") {
    for (const k of [-1, 1])
      joint(c, k * 48, 18, k * q.arm, () => {
        ellipse(c, k * 15, 0, 22, 17, shade(c, p, -20, 48), p.dark, 2);
        ellipse(c, k * 19, -7, 6, 4, p.light);
      });
    c.beginPath();
    c.moveTo(-70, 54);
    c.bezierCurveTo(-85, 12, -54, -67, 0, -65);
    c.bezierCurveTo(56, -65, 84, 12, 70, 54);
    c.bezierCurveTo(40, 81, -39, 81, -70, 54);
    c.fillStyle = shade(c, p, -65, 144);
    c.fill();
    c.strokeStyle = p.dark;
    c.lineWidth = 2;
    c.stroke();
    ellipse(c, -27, -31, 17, 9, "#ffffff45");
    ellipse(c, 0, 32, 38, 20, "#f1c5ff38");
    eyes(c, p, 0, -14, 18);
    ellipse(c, 0, 3, 13, 8, p.dark);
    ellipse(c, 0, 7, 7, 3, p.light);
    crown(c, p, -68);
  } else if (p.kind === "kraken") {
    for (const k of [-1, 1])
      for (let i = 0; i < 3; i++)
        joint(c, k * (18 + i * 15), 42 - i * 6, k * (q.arm * (0.5 + i * 0.2) + q.tail * 0.2), () =>
          curve(
            c,
            [
              [0, 0],
              [k * (14 + i * 8), 30 - i * 6],
              [k * (34 + i * 9), 26 - i * 16],
              [k * (30 + i * 9), 10 - i * 18],
            ],
            14 - i * 2,
            i % 2 ? p.mid : "#d978c4"
          )
        );
    ellipse(c, 0, -12, 54, 62, shade(c, p, -76, 140), p.dark, 2);
    ellipse(c, -20, -46, 14, 8, "#ffffff55");
    eyes(c, p, 0, -8, 20);
    ellipse(c, 0, 18, 18, 7, p.dark);
    crown(c, p, -70);
  } else if (p.kind === "dragon" || p.kind === "bird" || p.kind === "manta") {
    for (const k of [-1, 1]) wing(c, p, k, q.wing + (p.kind === "dragon" ? -0.1 : 0), p.kind);
    if (p.kind === "dragon") {
      joint(c, 5, 29, q.tail, () =>
        curve(
          c,
          [
            [0, 0],
            [22, 31],
            [67, 45],
            [77, 12],
          ],
          p.mid,
          19
        )
      );
      for (const k of [-1, 1]) {
        ellipse(c, k * 21, 48, 15, 25, p.dark);
        claw(c, p, k * 21 - 8, 68);
      }
      ellipse(c, 0, 4, 34, 52, shade(c, p, -55, 110), p.dark, 2);
      for (let j = 0; j < 4; j++) ellipse(c, 0, 4 + j * 11, 20 - j * 2, 8, p.light, p.dark, 1);
    } else if (p.kind === "bird") {
      for (const k of [-1, 1]) {
        poly(
          c,
          [
            [k * 12, 18],
            [k * 23, 67],
            [k * 11, 76],
            [k * 6, 40],
          ],
          p.mid,
          p.dark
        );
        claw(c, p, k * 15 - 7, 68);
      }
      ellipse(c, 0, 4, 31, 47, shade(c, p, -50, 104), p.dark, 2);
      for (let i = 0; i < 5; i++)
        poly(
          c,
          [
            [-24 + i * 11, 30],
            [-17 + i * 11, 62],
            [-10 + i * 11, 25],
          ],
          p.light,
          p.dark
        );
    } else {
      joint(c, 0, 30, q.tail, () =>
        curve(
          c,
          [
            [0, 0],
            [0, 24],
            [20, 49],
            [0, 68],
          ],
          p.mid,
          9
        )
      );
      ellipse(c, 0, -3, 44, 29, shade(c, p, -34, 65), p.dark, 2);
    }
    joint(c, 0, p.kind === "manta" ? -10 : -43, q.head, () => {
      ellipse(c, 0, 0, p.kind === "manta" ? 29 : 27, 24, shade(c, p, -23, 55), p.dark, 2);
      eyes(c, p, 0, -4, 12);
      if (p.kind === "dragon") {
        for (const k of [-1, 1])
          poly(
            c,
            [
              [k * 10, -13],
              [k * 26, -40],
              [k * 28, -10],
            ],
            p.light,
            p.dark
          );
        ellipse(c, 0, 12, 18, 11, p.light, p.dark);
        ellipse(c, -7, 11, 2.5, 2, p.dark);
        ellipse(c, 7, 11, 2.5, 2, p.dark);
      } else if (p.kind === "bird") {
        poly(
          c,
          [
            [-12, 5],
            [0, 26],
            [12, 5],
            [0, 1],
          ],
          "#efac51",
          p.dark
        );
        for (const k of [-1, 1])
          poly(
            c,
            [
              [k * 7, -16],
              [k * 18, -34],
              [k * 29, -13],
            ],
            p.light,
            p.dark
          );
      } else
        for (const k of [-1, 1])
          curve(
            c,
            [
              [k * 12, -12],
              [k * 20, -33],
              [k * 35, -30],
              [k * 40, -14],
            ],
            p.light,
            4
          );
    });
    gem(c, 0, 20, 12, p.eye);
  } else if (p.kind === "mirror" || p.kind === "mage") {
    for (const k of [-1, 1])
      joint(c, k * 29, -7, k * q.arm, () => {
        poly(
          c,
          [
            [0, -8],
            [k * 32, 7],
            [k * 44, 38],
            [k * 16, 32],
            [0, 15],
          ],
          shade(c, p, -15, 60),
          p.dark
        );
        ellipse(c, k * 40, 10, 9, 9, p.light, p.dark);
        if (p.kind === "mage") {
          curve(
            c,
            [
              [k * 43, 11],
              [k * 43, -9],
              [k * 45, -39],
              [k * 45, -52],
            ],
            p.light,
            4
          );
          gem(c, k * 45, -62, 15, p.eye);
        } else crystal(c, p, k * 43, -3, 27, 12);
      });
    poly(
      c,
      [
        [-34, -42],
        [0, -59],
        [34, -42],
        [39, 24],
        [57, 75],
        [0, 59],
        [-57, 75],
        [-39, 24],
      ],
      shade(c, p, -60, 140),
      p.dark,
      2
    );
    poly(
      c,
      [
        [-11, -24],
        [11, -24],
        [23, 61],
        [-23, 61],
      ],
      p.dark
    );
    gem(c, 0, 5, 16, p.eye);
    joint(c, 0, -40, q.head, () => {
      if (p.kind === "mage") {
        poly(
          c,
          [
            [-28, 0],
            [-23, -30],
            [0, -42],
            [23, -30],
            [28, 0],
          ],
          p.dark,
          p.light,
          2
        );
        ellipse(c, 0, -2, 19, 22, "#201632");
        eyes(c, p, 0, -5, 8);
        poly(
          c,
          [
            [-21, 8],
            [0, 29],
            [21, 8],
            [0, 15],
          ],
          p.mid
        );
      } else {
        poly(
          c,
          [
            [0, -36],
            [29, -10],
            [21, 23],
            [-21, 23],
            [-29, -10],
          ],
          shade(c, p, -38, 70),
          p.dark,
          2
        );
        gem(c, 0, -6, 23, p.eye);
        for (const k of [-1, 1]) crystal(c, p, k * 30, 4, 33, 10);
      }
    });
    for (let i = 0; i < 4; i++) {
      const a = (i * TAU) / 4 + q.now * 0.7;
      gem(c, Math.cos(a) * 77, Math.sin(a) * 50 + 5, 7, p.light);
    }
  } else {
    for (const k of [-1, 1])
      joint(c, k * 39, -20, k * (q.arm - 0.1), () => {
        if (p.kind === "beast") {
          ellipse(c, k * 15, 14, 21, 36, shade(c, p, -25, 85), p.dark, 2);
          claw(c, p, k * 15 - 7, 42);
        } else {
          armor(c, p, k * 10, 2, 20, 26);
          joint(c, k * 18, 27, k * q.arm * 0.55, () => {
            armor(c, p, 0, 9, 17, 20);
            if (p.kind === "smith" && k === 1) {
              curve(
                c,
                [
                  [4, 15],
                  [8, -10],
                  [10, -35],
                  [14, -53],
                ],
                p.dark,
                9
              );
              armor(c, p, 14, -53, 27, 14);
            }
          });
        }
      });
    for (const k of [-1, 1]) {
      armor(c, p, k * 20, 49, 18, 30);
      ellipse(c, k * 21, 78, 25, 10, p.dark, p.light, 1.2);
    }
    armor(c, p, 0, 5, p.kind === "beast" ? 44 : 42, 48);
    if (p.kind === "beast")
      for (let i = 0; i < 5; i++)
        poly(
          c,
          [
            [-35 + i * 16, 19],
            [-28 + i * 16, 53],
            [-20 + i * 16, 19],
          ],
          p.light,
          p.dark,
          1
        );
    joint(c, 0, -45, q.head, () => {
      armor(c, p, 0, 0, 29, 28);
      if (p.kind === "beast") {
        for (const k of [-1, 1]) crystal(c, p, k * 24, -12, 29, 11);
        eyes(c, p, 0, -6, 12);
        ellipse(c, 0, 9, 14, 9, p.dark);
      } else {
        poly(
          c,
          [
            [-24, -9],
            [24, -9],
            [17, 10],
            [-17, 10],
          ],
          p.dark
        );
        eyes(c, p, 0, 0, 10);
      }
    });
    gem(c, 0, 11, phase === 2 ? 22 : 16, p.eye);
  }
  // Damage is objective-driven: plates disappear and fractures spread with lost wards.
  for (let i = 0; i < Math.ceil(q.damage * 5); i++) {
    const a = i * 2.399 + 1,
      x = Math.cos(a) * 33,
      y = Math.sin(a) * 40;
    curve(
      c,
      [
        [x - 10, y - 13],
        [x + 7, y - 4],
        [x - 6, y + 3],
        [x + 9, y + 12],
      ],
      p.dark,
      2.4
    );
  }
  if (phase === 2) {
    c.save();
    c.globalAlpha = 0.55 + 0.35 * q.charge;
    ellipse(c, 0, 15, 25, 25, null, p.eye, 2);
    gem(c, 0, 15, 14, p.eye);
    c.restore();
  }
  if (q.hit) {
    c.save();
    c.globalAlpha *= q.hit * 0.6;
    ellipse(c, 0, -3, 43, 55, "#ffffff55");
    c.restore();
  }
  c.restore();
  if (imminent || q.strike) {
    c.save();
    c.globalAlpha *= 0.36 + 0.35 * q.charge;
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.ellipse(0, 6, 75 + i * 10, 61 + i * 8, 0, i * 0.6, i * 0.6 + Math.PI * 1.3);
      c.strokeStyle = p.eye;
      c.lineWidth = 2;
      c.stroke();
    }
    c.restore();
  }
  c.restore();
  return q;
}
