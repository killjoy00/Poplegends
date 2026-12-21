// Production presentation layer. Simulation coordinates and colors are unchanged.
const colors = {
  rose: ["#ffb5ce", "#fb637e", "#ac264f"],
  gold: ["#fff7ae", "#ffc62c", "#a9600b"],
  mint: ["#dcffb1", "#74ed96", "#14865a"],
  sky: ["#a1e8ff", "#1779c2", "#103b83"],
  violet: ["#d8bdff", "#7540c4", "#40217a"],
};
const glyphs = {
  armor: "⬡",
  ice: "❄",
  bomb: "✹",
  charge: "ϟ",
  coin: "◈",
  prism: "✧",
  magnet: "∪",
  stone: "▰",
  chain: "∞",
  shift: "↻",
  captive: "♧",
  treasure: "♦",
  seal: "✥",
};
const rim = {
  armor: "#c3cedb",
  ice: "#c8faff",
  bomb: "#ffad67",
  charge: "#fff79c",
  coin: "#ffd574",
  prism: "#f4c7ff",
  magnet: "#8cd9e8",
  stone: "#a7a0a6",
  chain: "#c4a56e",
  shift: "#c3e9be",
  captive: "#b7f09e",
  treasure: "#ffe291",
  seal: "#daafff",
};
const spriteCache = new Map(),
  TAU = Math.PI * 2;
function circle(c, x, y, r, fill, stroke, width = 1) {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke();
  }
}
// Clean glass spheres with actual drawn special cores. No text or emoji inside the playfield.
function gemCore(c, type, x, y, ink) {
  c.save();
  c.translate(x, y);
  c.lineCap = "round";
  c.lineJoin = "round";
  function shape(points, fill, stroke = "#311e3d", w = 2) {
    c.beginPath();
    points.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b)));
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    c.strokeStyle = stroke;
    c.lineWidth = w;
    c.stroke();
  }
  function line(x1, y1, x2, y2, color, w) {
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.strokeStyle = color;
    c.lineWidth = w;
    c.stroke();
  }
  if (type === "bomb") {
    circle(c, 0, 4, 22, "#452b46", "#ffe0a3", 2.5);
    circle(c, -6, -2, 12, "#8b4a55");
    line(6, -17, 13, -29, "#fff0bd", 5);
    shape(
      [
        [15, -34],
        [19, -24],
        [29, -23],
        [21, -16],
        [23, -7],
        [14, -13],
        [5, -9],
        [8, -20],
        [1, -27],
        [11, -26],
      ],
      "#ffd16d",
      "#8f4f3a",
      1.5
    );
  } else if (type === "charge") {
    shape(
      [
        [6, -30],
        [-23, 8],
        [-3, 8],
        [-11, 31],
        [24, -10],
        [5, -10],
      ],
      "#ffed9d",
      "#84552b",
      3
    );
  } else if (type === "prism") {
    shape(
      [
        [0, -30],
        [23, -9],
        [15, 23],
        [-15, 23],
        [-23, -9],
      ],
      "#d1f9ff",
      "#fff4f2",
      2
    );
    shape(
      [
        [0, -30],
        [0, 4],
        [-23, -9],
      ],
      "#fcbfe9",
      "#e5edff",
      1
    );
    shape(
      [
        [0, 4],
        [23, -9],
        [15, 23],
      ],
      "#9868d8",
      "#e5edff",
      1
    );
    shape(
      [
        [0, 4],
        [-15, 23],
        [15, 23],
      ],
      "#81dcd0",
      "#e5edff",
      1
    );
  } else if (type === "magnet") {
    c.beginPath();
    c.arc(0, -1, 19, 0, Math.PI);
    c.strokeStyle = "#4f284b";
    c.lineWidth = 16;
    c.stroke();
    c.strokeStyle = "#f7d0b2";
    c.lineWidth = 11;
    c.stroke();
    c.fillStyle = "#f07074";
    c.fillRect(-24, -15, 11, 15);
    c.fillStyle = "#7dd1ec";
    c.fillRect(13, -15, 11, 15);
  } else if (type === "coin" || type === "treasure") {
    circle(c, 0, 0, 23, "#f2c456", "#8c512e", 3);
    circle(c, 0, 0, 17, null, "#fff2a4", 2);
    shape(
      [
        [0, -13],
        [10, 0],
        [0, 13],
        [-10, 0],
      ],
      "#fff2b4",
      "#b46b33",
      2
    );
  } else if (type === "captive") {
    shape(
      [
        [0, -21],
        [5, -7],
        [20, -5],
        [9, 5],
        [13, 20],
        [0, 12],
        [-13, 20],
        [-9, 5],
        [-20, -5],
        [-5, -7],
      ],
      "#ddffb6",
      "#477860",
      2
    );
  } else if (type === "seal") {
    shape(
      [
        [0, -30],
        [23, -13],
        [19, 16],
        [0, 30],
        [-19, 16],
        [-23, -13],
      ],
      "#342951",
      "#ffd899",
      4
    );
    shape(
      [
        [0, -18],
        [13, 0],
        [0, 18],
        [-13, 0],
      ],
      "#ffcf7b",
      "#fff0bc",
      2
    );
    line(0, -18, 0, 18, "#f6a965", 2);
  } else if (type === "ice") {
    for (let i = 0; i < 6; i++) {
      c.rotate(TAU / 6);
      line(0, 0, 0, -25, "#edffff", 4);
      line(0, -16, 7, -22, "#edffff", 3);
      line(0, -16, -7, -22, "#edffff", 3);
    }
  } else if (type === "armor") {
    shape(
      [
        [-18, -23],
        [18, -23],
        [23, -6],
        [17, 16],
        [0, 27],
        [-17, 16],
        [-23, -6],
      ],
      "#9caec3",
      "#edf6ff",
      3
    );
    shape(
      [
        [-11, -14],
        [11, -14],
        [12, 5],
        [0, 17],
        [-12, 5],
      ],
      "#68798e",
      "#dae5f1",
      1.4
    );
  } else if (type === "chain") {
    for (const x of [-12, 12]) {
      c.save();
      c.translate(x, 0);
      c.rotate(-0.6);
      c.beginPath();
      c.ellipse(0, 0, 10, 18, 0, 0, TAU);
      c.strokeStyle = "#553b4a";
      c.lineWidth = 10;
      c.stroke();
      c.strokeStyle = "#e2bc79";
      c.lineWidth = 6;
      c.stroke();
      c.restore();
    }
  } else if (type === "shift") {
    c.beginPath();
    c.arc(0, 0, 20, -0.9, 4.8);
    c.strokeStyle = "#f0fac7";
    c.lineWidth = 6;
    c.stroke();
    shape(
      [
        [12, -26],
        [26, -11],
        [8, -7],
      ],
      "#e0f8c0",
      "#55775f",
      1
    );
  } else if (type === "stone") {
    shape(
      [
        [-22, -17],
        [-5, -27],
        [19, -19],
        [29, 4],
        [13, 24],
        [-18, 21],
        [-29, 0],
      ],
      "#8c8593",
      "#d7cdd2",
      2
    );
    line(-5, -27, 4, -3, "#dad3d9", 2);
    line(4, -3, 29, 4, "#544e62", 3);
  }
  c.restore();
}
const names = Object.freeze({
  rose: "Rose",
  gold: "Gold",
  mint: "Mint",
  sky: "Sky",
  violet: "Violet",
});
export function ammoColorName(color) {
  return names[color] || "Unknown";
}
function colorMark(c, color, enhanced) {
  c.save();
  c.translate(60, 61);
  if (enhanced) c.scale(1.2, 1.2);
  c.lineJoin = "round";
  c.lineCap = "round";
  if (color === "sky") {
    for (const y of [-7, 7]) {
      c.beginPath();
      c.moveTo(-10, y);
      c.lineTo(10, y);
      c.strokeStyle = "#20152f";
      c.lineWidth = 10;
      c.stroke();
      c.strokeStyle = "#f8f4e9";
      c.lineWidth = 5;
      c.stroke();
    }
  } else {
    c.beginPath();
    if (color === "rose") {
      c.moveTo(0, 14);
      c.bezierCurveTo(-6, 9, -15, 1, -15, -6);
      c.bezierCurveTo(-15, -15, -4, -16, 0, -8);
      c.bezierCurveTo(4, -16, 15, -15, 15, -6);
      c.bezierCurveTo(15, 1, 6, 9, 0, 14);
    } else {
      const shape =
        color === "gold"
          ? [
              [0, -15],
              [5, -5],
              [15, -3],
              [8, 5],
              [9, 15],
              [0, 10],
              [-9, 15],
              [-8, 5],
              [-15, -3],
              [-5, -5],
            ]
          : color === "mint"
            ? [
                [0, -15],
                [13, 0],
                [0, 15],
                [-13, 0],
              ]
            : [
                [-5, -14],
                [5, -14],
                [5, -5],
                [14, -5],
                [14, 5],
                [5, 5],
                [5, 14],
                [-5, 14],
                [-5, 5],
                [-14, 5],
                [-14, -5],
                [-5, -5],
              ];
      shape.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    }
    c.closePath();
    c.strokeStyle = "#20152f";
    c.lineWidth = enhanced ? 5 : 3.5;
    c.stroke();
    c.fillStyle = "#f8f4e9";
    c.fill();
  }
  c.restore();
}
function orbSprite(color, type, symbols) {
  const key = color + ":" + type + ":" + Number(symbols);
  if (spriteCache.has(key)) return spriteCache.get(key);
  const el = document.createElement("canvas");
  el.width = 180;
  el.height = 180;
  const c = el.getContext("2d"),
    p = colors[color] || colors.rose,
    x = 60,
    y = 60,
    r = 53;
  c.scale(1.5, 1.5);
  circle(c, x, y + 3, r + 2, "#050b20c8");
  const g = c.createRadialGradient(39, 29, 2, x, y, r + 1);
  g.addColorStop(0, p[0]);
  g.addColorStop(0.3, p[1]);
  g.addColorStop(0.72, p[1]);
  g.addColorStop(0.94, p[2]);
  g.addColorStop(1, p[2]);
  circle(c, x, y, r, g, p[0], 1.5);
  const inner = c.createLinearGradient(0, 5, 0, 115);
  inner.addColorStop(0, "#ffffff45");
  inner.addColorStop(0.45, "#ffffff00");
  inner.addColorStop(0.78, "#10082018");
  inner.addColorStop(1, p[0] + "91");
  circle(c, x, y, r - 3, inner);
  c.beginPath();
  c.arc(x, y, r - 5, 0.36, 1.9);
  c.strokeStyle = p[0] + "b8";
  c.lineWidth = 3;
  c.stroke();
  c.beginPath();
  c.ellipse(39, 29, 16, 7, -0.52, 0, TAU);
  c.fillStyle = "#fffdf5e6";
  c.fill();
  c.beginPath();
  c.ellipse(45, 24, 9, 2.7, -0.48, 0, TAU);
  c.fillStyle = "#ffffffae";
  c.fill();
  circle(c, 76, 87, 4, "#fffdf58f");
  c.beginPath();
  c.arc(x, y, r - 8, 2.65, 3.95);
  c.strokeStyle = "#ffffff25";
  c.lineWidth = 2;
  c.stroke();
  if (type !== "normal") {
    circle(c, x, y, r - 4, null, rim[type] || "#eae4ec", 3.2);
    gemCore(c, type, x, y, p[0]);
  } else colorMark(c, colors[color] ? color : "rose", symbols);
  spriteCache.set(key, el);
  return el;
}
export function paintOrb(c, x, y, color, r = 19, alpha = 1, type = "normal", symbols = false) {
  c.save();
  c.globalAlpha = Math.max(0, Math.min(1, alpha));
  const size = (r * 120) / 53;
  c.drawImage(orbSprite(color, type, symbols), x - size / 2, y - size / 2, size, size);
  c.restore();
}
// This panel stays inside the existing 56×62 logical canvas swap target.
export const nextAmmoRadius = 20;
export function paintNextAmmo(c, x, y, color, symbols = false) {
  c.save();
  c.fillStyle = "rgba(24, 30, 48, 0.92)";
  c.strokeStyle = "#e8c986";
  c.lineWidth = 1.4;
  c.beginPath();
  c.roundRect(x - 27, y - 18, 54, 60, 12);
  c.fill();
  c.stroke();
  paintOrb(c, x, y + 2, color, nextAmmoRadius - 1, 1, "normal", symbols);
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  c.fillStyle = "#f7d996";
  c.font = "700 9.5px system-ui, -apple-system, sans-serif";
  c.fillText("⇄ SWAP", x, y + 31);
  c.fillStyle = "#eef2f9";
  c.font = "600 10.5px system-ui, -apple-system, sans-serif";
  c.fillText(ammoColorName(color), x, y + 40);
  c.restore();
}
const armedSymbols = Object.freeze({
  rainbow: "✧",
  pierce: "↑",
  bomb: "✹",
  split: "↔",
  homing: "◎",
});
export function paintArmedAmmo(c, x, y, id, name) {
  if (!armedSymbols[id] || !name) return;
  c.save();
  circle(c, x, y, 22, null, "#ffe7a4", 2.5);
  c.font = "700 14px system-ui";
  const label = armedSymbols[id] + " " + name,
    width = Math.ceil(c.measureText(label).width) + 16;
  c.fillStyle = "#271739";
  c.strokeStyle = "#edca84";
  c.lineWidth = 1;
  c.beginPath();
  c.roundRect(x - width / 2, y + 30, width, 18, 8);
  c.fill();
  c.stroke();
  c.fillStyle = "#fff3d5";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(label, x, y + 39);
  c.restore();
}
function diamond(c, x, y, r, fill) {
  c.beginPath();
  c.moveTo(x, y - r);
  c.lineTo(x + r * 0.72, y);
  c.lineTo(x, y + r);
  c.lineTo(x - r * 0.72, y);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  c.strokeStyle = "#fff0b2";
  c.lineWidth = 1.2;
  c.stroke();
}
export function paintScene(c, art, w, h, danger) {
  c.fillStyle = "#23183c";
  c.fillRect(0, 0, w, h);
  if (art?.complete && art.naturalWidth) {
    const scale = Math.max(w / art.naturalWidth, h / art.naturalHeight),
      aw = art.naturalWidth * scale,
      ah = art.naturalHeight * scale;
    c.drawImage(art, (w - aw) / 2, (h - ah) / 2, aw, ah);
  }
  const veil = c.createLinearGradient(0, 0, 0, h);
  veil.addColorStop(0, "#171027a8");
  veil.addColorStop(0.5, "#140f2b73");
  veil.addColorStop(0.83, "#110f26a3");
  veil.addColorStop(1, "#150d2be8");
  c.fillStyle = veil;
  c.fillRect(0, 0, w, h);
  const middle = c.createRadialGradient(w / 2, h * 0.38, w * 0.12, w / 2, h * 0.4, w * 0.65);
  middle.addColorStop(0, "#100b2852");
  middle.addColorStop(1, "#120d2810");
  c.fillStyle = middle;
  c.fillRect(0, 0, w, h);
  for (const x of [3, w - 3]) {
    const g = c.createLinearGradient(x - 3, 0, x + 3, 0);
    g.addColorStop(0, "#754117");
    g.addColorStop(0.5, "#ffe1a0");
    g.addColorStop(1, "#a7632b");
    c.fillStyle = g;
    c.fillRect(x - 2, 0, 4, danger + 3);
  }
  c.save();
  c.strokeStyle = "#fbd278";
  c.lineWidth = 1.4;
  c.setLineDash([5, 7]);
  c.beginPath();
  c.moveTo(4, danger);
  c.lineTo(w - 4, danger);
  c.stroke();
  c.restore();
  diamond(c, 7, danger, 5, "#ffad4e");
  diamond(c, w - 7, danger, 5, "#ffad4e");
  const floor = c.createLinearGradient(0, danger, 0, h);
  floor.addColorStop(0, "#2e19441a");
  floor.addColorStop(1, "#241332c9");
  c.fillStyle = floor;
  c.fillRect(0, danger, w, h - danger);
}
export function paintLauncher(c, x, y, id, target, fx = {}) {
  const jewel =
    {
      sprig: "#63e9a0",
      sunforge: "#ff8b44",
      icewind: "#64d8f8",
      comet: "#ffdc6b",
      moonweaver: "#d3a4ff",
    }[id] || "#63e9a0";
  c.save();
  c.translate(x, y);
  const phase = (fx.now || 0) / 1000,
    kick = fx.kick || 0,
    charge = fx.aiming && !fx.reduced ? 0.5 + 0.5 * Math.sin(phase * 5) : 0;
  c.save();
  c.globalAlpha = 0.42;
  for (let i = 0; i < 2; i++) {
    c.beginPath();
    c.ellipse(0, 25, 49 + i * 5, 15 + i * 3, 0, 0, TAU);
    c.strokeStyle = i ? jewel : "#f8dd9e";
    c.lineWidth = i ? 1 : 2;
    c.stroke();
  }
  c.restore();
  const glow = c.createRadialGradient(0, 14, 2, 0, 14, 51);
  glow.addColorStop(0, jewel + "73");
  glow.addColorStop(1, jewel + "00");
  circle(c, 0, 14, 51, glow);
  c.beginPath();
  c.ellipse(0, 26, 46, 14, 0, 0, TAU);
  c.fillStyle = "#110b27c9";
  c.fill();
  const metal = c.createLinearGradient(-38, 0, 38, 36);
  metal.addColorStop(0, "#7a3b24");
  metal.addColorStop(0.2, "#e4a345");
  metal.addColorStop(0.42, "#fff0af");
  metal.addColorStop(0.62, "#bd772d");
  metal.addColorStop(1, "#754321");
  c.beginPath();
  c.ellipse(0, 18, 42, 22, 0, 0, TAU);
  c.fillStyle = metal;
  c.fill();
  c.strokeStyle = "#ffe7a4";
  c.lineWidth = 1.7;
  c.stroke();
  c.beginPath();
  c.ellipse(0, 15, 31, 16, 0, 0, TAU);
  c.fillStyle = "#35264b";
  c.fill();
  c.strokeStyle = "#a65d2d";
  c.stroke();
  c.save();
  c.rotate(target ? Math.atan2(target.x - x, Math.max(70, y - target.y)) : 0);
  c.translate(0, kick * 8);
  c.scale(1 + kick * 0.045, 1 - kick * 0.075);
  const tube = c.createLinearGradient(-23, 0, 23, 0);
  tube.addColorStop(0, "#8f4a2a");
  tube.addColorStop(0.24, "#f4b44c");
  tube.addColorStop(0.48, "#ffedb3");
  tube.addColorStop(0.73, "#a75d2f");
  tube.addColorStop(1, "#66301d");
  c.beginPath();
  c.roundRect(-22, -32, 44, 48, 11);
  c.fillStyle = tube;
  c.fill();
  c.strokeStyle = "#ffdf91";
  c.lineWidth = 1.5;
  c.stroke();
  c.fillStyle = "#4c3051";
  c.beginPath();
  c.roundRect(-16, -21, 32, 27, 7);
  c.fill();
  c.strokeStyle = "#e7b671";
  c.stroke();
  diamond(c, 0, 5, 12, jewel);
  // Unique equipment silhouettes, not just recolored barrels.
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    c.beginPath();
    if (id === "icewind") {
      c.moveTo(15, -22);
      c.lineTo(30, -35);
      c.lineTo(27, -12);
      c.lineTo(17, -1);
    } else if (id === "sunforge") {
      c.moveTo(18, -25);
      c.lineTo(30, -23);
      c.lineTo(33, -8);
      c.lineTo(20, 4);
    } else if (id === "comet") {
      c.moveTo(16, -28);
      c.lineTo(34, -21);
      c.lineTo(19, -8);
      c.lineTo(16, 0);
    } else if (id === "moonweaver") {
      c.moveTo(18, -26);
      c.quadraticCurveTo(42, -11, 18, 6);
      c.quadraticCurveTo(26, -8, 18, -26);
    } else {
      c.moveTo(17, -21);
      c.quadraticCurveTo(34, -30, 32, -12);
      c.quadraticCurveTo(28, 0, 17, 0);
    }
    c.closePath();
    const trim = c.createLinearGradient(15, -25, 32, 2);
    trim.addColorStop(0, "#fff2ae");
    trim.addColorStop(0.35, jewel);
    trim.addColorStop(1, "#6b3c39");
    c.fillStyle = trim;
    c.fill();
    c.strokeStyle = "#f5d18e";
    c.lineWidth = 1.2;
    c.stroke();
    c.restore();
  }
  c.save();
  c.globalAlpha = fx.reduced ? 0.4 : 0.4 + Math.sin(phase * 2.4) * 0.12;
  c.beginPath();
  c.arc(0, 5, 14, 0, TAU);
  c.strokeStyle = jewel;
  c.lineWidth = 1.8;
  c.stroke();
  c.restore();
  c.beginPath();
  c.ellipse(0, -30, 24, 10, 0, 0, TAU);
  c.fillStyle = metal;
  c.fill();
  c.strokeStyle = "#fff1bb";
  c.stroke();
  c.beginPath();
  c.ellipse(0, -30, 17, 6, 0, 0, TAU);
  c.fillStyle = "#361c49";
  c.fill();
  c.strokeStyle = jewel;
  c.lineWidth = 2;
  c.stroke();
  if (charge) {
    c.save();
    c.strokeStyle = jewel;
    c.lineWidth = 1.5;
    c.globalAlpha = 0.35 + 0.25 * charge;
    c.beginPath();
    c.ellipse(0, -32, 24 + charge * 5, 10 + charge * 2, 0, 0, TAU);
    c.stroke();
    c.restore();
  }
  if (kick > 0.05) {
    c.save();
    c.globalAlpha = kick * 0.8;
    const flash = c.createRadialGradient(0, -35, 0, 0, -35, 27);
    flash.addColorStop(0, "#fff9d9");
    flash.addColorStop(0.3, jewel);
    flash.addColorStop(1, jewel + "00");
    circle(c, 0, -35, 27, flash);
    c.restore();
  }
  c.restore();
  for (const side of [-1, 1]) {
    circle(c, side * 34, 19, 4, "#fff0b0", "#9a5528", 1);
    diamond(c, side * 31, 9, 6, jewel);
  }
  c.restore();
}
export function paintAim(c, points, guided, kind = "setup", banks = []) {
  c.save();
  const tint =
    guided || kind === "match"
      ? "#ffdf88"
      : kind === "special"
        ? "#e4bcff"
        : kind === "blocked"
          ? "#ffaf9d"
          : "#f1f4ff";
  let length = 0,
    next = 16;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i],
      d = Math.hypot(b.x - a.x, b.y - a.y);
    if (d > 10) {
      length = 0;
      next = 4;
      continue;
    }
    if (d < 1e-6) continue;
    while (next <= length + d) {
      const t = (next - length) / d,
        x = a.x + (b.x - a.x) * t,
        y = a.y + (b.y - a.y) * t,
        r = guided ? 2.8 : 2.5;
      circle(c, x, y, r + 1.4, "#110c2bb8");
      circle(c, x, y, r, tint);
      next += 16;
    }
    length += d;
  }
  for (const p of banks || []) {
    circle(c, p.x, p.y, 6, null, "#20132b", 3);
    circle(c, p.x, p.y, 6, null, tint, 1.5);
    circle(c, p.x, p.y, 2, tint);
  }
  c.restore();
}
export function fallPose(p, age) {
  const a = Math.max(0, Math.min(1, age)),
    pivot = p.groupPivot;
  if (!pivot) return { x: p.x + p.vx * a, y: p.y + p.vy * a + 220 * a * a, alpha: 1 - a };
  // The group keeps its shared center of mass until the support snaps.
  const z = p.groupSpin * (a + 1.8 * a * a),
    dx = p.x - pivot.x,
    dy = p.y - pivot.y;
  const fracture = p.fracture ? Math.max(0, (a - 0.58) / 0.42) : 0,
    spread = fracture * fracture;
  return {
    x:
      pivot.x +
      dx * Math.cos(z) -
      dy * Math.sin(z) +
      p.vx * a +
      dx * spread * 0.65 +
      Math.sin((p.c || 0) * 3) * spread * 24,
    y:
      pivot.y +
      dx * Math.sin(z) +
      dy * Math.cos(z) +
      p.vy * a +
      255 * a * a +
      dy * spread * 0.45 +
      Math.cos((p.rCell || 0) * 2) * spread * 16 +
      spread * 20,
    alpha: Math.min(1, (1 - a) * 3.5),
  };
}
export function cascadeGlint(age, tier = 0) {
  const t = Math.max(0, Math.min(1, age));
  return {
    ring: Math.sin(Math.PI * Math.min(1, t * 2)),
    spark: Math.max(0, 1 - t) * Math.min(1, 0.52 + tier * 0.12),
    radius: 11 + 26 * t,
  };
}
function popHalo(c, x, y, age, ink, tier = 0) {
  const q = cascadeGlint(age, tier);
  if (q.ring <= 0) return;
  c.save();
  c.globalAlpha *= q.ring * 0.52;
  c.strokeStyle = ink;
  c.lineWidth = 1.5;
  c.beginPath();
  c.arc(x, y, q.radius, 0, TAU);
  c.stroke();
  c.globalAlpha *= 0.65;
  c.strokeStyle = "#fff5db";
  c.beginPath();
  c.arc(x, y, q.radius * 0.72, -0.9, 1.15);
  c.stroke();
  c.restore();
}
export function paintBurst(c, p, age) {
  const x = p.x + p.vx * age,
    y = p.y + p.vy * age + 70 * age * age;
  const alpha = 1 - age,
    ink = colors[p.color]?.[0] || "#fff0b3";
  if (p.fall) {
    const q = fallPose(p, age);
    if (p.fracture && age > 0.62) {
      const t = (age - 0.62) / 0.38;
      c.save();
      c.globalAlpha *= q.alpha;
      popHalo(c, q.x, q.y, t, ink, p.cascadeTier);
      for (let i = 0; i < 5; i++) {
        const a = (p.seed || 0) + (i * TAU) / 5,
          d = 3 + t * 22,
          xx = q.x + Math.cos(a) * d,
          yy = q.y + Math.sin(a) * d;
        circle(c, xx, yy, Math.max(0.5, 3.4 * (1 - t)), i === 0 ? "#fff5db" : ink);
        if (i % 2 === 0) {
          c.strokeStyle = ink;
          c.lineWidth = 1.2;
          c.beginPath();
          c.moveTo(xx, yy);
          c.lineTo(xx - Math.cos(a) * 5 * (1 - t), yy - Math.sin(a) * 5 * (1 - t));
          c.stroke();
        }
      }
      c.restore();
    } else
      paintOrb(
        c,
        q.x,
        q.y,
        p.color,
        Math.max(5, p.r * (1 - age * (p.groupPivot ? 0.1 : 0.24))),
        q.alpha,
        p.type,
        p.symbols
      );
    return;
  }
  if (age < 0.22)
    paintOrb(c, x, y, p.color, p.r * (1 + age * 0.9), alpha * 0.75, p.type, p.symbols);
  popHalo(c, x, y, age, ink);
  c.save();
  c.globalAlpha *= alpha * 0.9;
  const hard = ["ice", "armor", "chain", "stone", "seal"].includes(p.type),
    fire = p.type === "bomb",
    electric = p.type === "charge";
  for (let i = 0; i < (hard ? 8 : 6); i++) {
    const a = (i * TAU) / (hard ? 8 : 6) + (p.seed || 0) * 0.33,
      d = 5 + age * (hard ? 31 : fire ? 39 : 25),
      xx = x + Math.cos(a) * d,
      yy = y + Math.sin(a) * d;
    if (hard) {
      c.save();
      c.translate(xx, yy);
      c.rotate(a + age * 3);
      c.beginPath();
      c.moveTo(0, -5 * alpha);
      c.lineTo(5 * alpha, 2 * alpha);
      c.lineTo(-3 * alpha, 4 * alpha);
      c.closePath();
      c.fillStyle = ink;
      c.fill();
      c.restore();
    } else if (electric) {
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(xx + 3, yy - 4);
      c.lineTo(xx, yy);
      c.strokeStyle = "#fff2ac";
      c.lineWidth = 1.4;
      c.stroke();
    } else if (fire) {
      circle(c, xx, yy, Math.max(0.5, 4 * alpha), "#ffbc6d");
    } else {
      circle(c, xx, yy, Math.max(0.6, 3.3 * alpha), ink);
    }
  }
  c.restore();
}
