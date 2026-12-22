// Paints the Tide Kraken portrait. node scripts/paint-kraken.mjs [output.webp]
// Then run: python3 scripts/generate_guardian_atlases.py kraken
import { writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const out = process.argv[2] || "public/art/painted/boss-kraken.webp";

function paint() {
  const S = 1024,
    c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d"),
    T = Math.PI * 2;
  let q = 71;
  const rnd = () => (q = (Math.imul(q, 1664525) + 1013904223) >>> 0) / 4294967296;
  const radial = (x, y, r, stops, x2 = x, y2 = y) => {
    const f = g.createRadialGradient(x2, y2, 0, x, y, r);
    stops.forEach(([t, col]) => f.addColorStop(t, col));
    return f;
  };
  const linear = (a, b, x, y, stops) => {
    const f = g.createLinearGradient(a, b, x, y);
    stops.forEach(([t, col]) => f.addColorStop(t, col));
    return f;
  };
  const layer = (blur, alpha, op, draw) => {
    g.save();
    g.filter = blur ? `blur(${blur}px)` : "none";
    g.globalAlpha = alpha;
    g.globalCompositeOperation = op;
    draw();
    g.restore();
  };
  const oval = (x, y, a, b, rot = 0) => {
    g.beginPath();
    g.ellipse(x, y, a, b, rot, 0, T);
  };

  // Water, light from above and a sunken temple.
  g.fillStyle = linear(0, 0, 0, S, [
    [0, "#7ff3ee"],
    [0.28, "#2fb4cf"],
    [0.65, "#1a5fa6"],
    [1, "#1b2a6b"],
  ]);
  g.fillRect(0, 0, S, S);
  layer(26, 0.55, "screen", () => {
    for (let i = 0; i < 9; i++) {
      const x = 60 + i * 125 + rnd() * 50,
        w = 18 + rnd() * 50;
      g.fillStyle = linear(0, 0, 0, 760, [
        [0, "rgba(225,255,246,.75)"],
        [1, "rgba(120,230,255,0)"],
      ]);
      g.beginPath();
      g.moveTo(x, -40);
      g.lineTo(x + w, -40);
      g.lineTo(x + w * 2.6 - 180 + i * 34, 800);
      g.lineTo(x - w - 180 + i * 34, 800);
      g.fill();
    }
  });
  layer(5, 0.62, "source-over", () => {
    for (const [x, y, w, h] of [
      [40, 330, 70, 520],
      [165, 420, 54, 430],
      [838, 390, 58, 460],
      [930, 290, 78, 560],
    ]) {
      g.fillStyle = linear(x, 0, x + w, 0, [
        [0, "#2b79a8"],
        [0.35, "#8fe2dd"],
        [1, "#1f4c8c"],
      ]);
      g.fillRect(x, y, w, h);
      g.fillStyle = "#a9ece1";
      g.fillRect(x - 14, y - 22, w + 28, 26);
      g.fillStyle = "#e3bd67";
      g.fillRect(x - 6, y + 10, w + 12, 9);
    }
  });
  const coral = (x, y, h, color, light) => {
    for (let i = 0; i < 7; i++) {
      const a = -1.2 + i * 0.4 + rnd() * 0.12,
        l = h * (0.65 + rnd() * 0.4);
      const tx = x + Math.sin(a) * l,
        ty = y - Math.cos(a) * l;
      g.lineCap = "round";
      g.lineWidth = h * 0.15;
      g.strokeStyle = linear(x, y, tx, ty, [
        [0, color],
        [1, light],
      ]);
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + Math.sin(a) * l * 0.2, y - l * 0.6, tx, ty);
      g.stroke();
      g.fillStyle = light;
      oval(tx, ty, h * 0.095, h * 0.095);
      g.fill();
    }
  };
  layer(4, 0.95, "source-over", () => {
    coral(90, 1010, 210, "#92256e", "#ff8fb6");
    coral(950, 1020, 190, "#9c4a1f", "#ffc56f");
    coral(260, 1040, 130, "#0f6e7d", "#6ff0cf");
    coral(800, 1040, 120, "#6c2d9b", "#d99bff");
  });

  // A shaded, tapering tentacle. Suckers follow the given side.
  const curve = (p, n = 260) => {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * (p.length - 1),
        k = Math.min(p.length - 2, Math.floor(t)),
        u = t - k,
        at = (j) => p[Math.max(0, Math.min(p.length - 1, j))];
      const [a, b, d, e] = [at(k - 1), at(k), at(k + 1), at(k + 2)];
      pts.push(
        [0, 1].map(
          (z) =>
            0.5 *
            (2 * b[z] +
              (d[z] - a[z]) * u +
              (2 * a[z] - 5 * b[z] + 4 * d[z] - e[z]) * u * u +
              (3 * b[z] - a[z] - 3 * d[z] + e[z]) * u * u * u)
        )
      );
    }
    return pts;
  };
  const tentacle = (p, w0, w1, side, tone = 0) => {
    const pts = curve(p),
      n = pts.length;
    const width = (t) => w0 + (w1 - w0) * Math.pow(t, 0.8);
    const skin = tone
      ? ["#251452", "#4a2a94", "#7a55cf", "#a98cf0"]
      : ["#2b1660", "#5b35b1", "#8c66e8", "#c9b0ff"];
    layer(16, 0.45, "source-over", () => {
      g.strokeStyle = "#0c1746";
      g.lineCap = "round";
      g.lineWidth = w0 * 1.5;
      g.beginPath();
      pts.slice(0, n * 0.75).forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](x + 8, y + 22));
      g.stroke();
    });
    const edge = [];
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1),
        w = width(t),
        [x, y] = pts[i],
        [a, b] = pts[Math.min(n - 1, i + 1)],
        [d, e] = pts[Math.max(0, i - 1)],
        l = Math.hypot(a - d, b - e) || 1,
        nx = (-(b - e) / l) * side,
        ny = ((a - d) / l) * side;
      edge.push({ x, y, nx, ny, w, t });
      g.fillStyle = linear(x - nx * w, y - ny * w, x + nx * w, y + ny * w, [
        [0, "#8ff6ff"],
        [0.07, skin[2]],
        [0.26, skin[3]],
        [0.5, skin[1]],
        [0.7, "#d978c4"],
        [0.88, "#ffb7cf"],
        [1, "#8b3a8f"],
      ]);
      oval(x, y, w, w);
      g.fill();
    }
    for (let i = 8, next = 0; i < n - 6; i++) {
      const v = edge[i];
      next -= Math.hypot(v.x - edge[i - 1].x, v.y - edge[i - 1].y);
      if (next > 0) continue;
      const r = v.w * 0.3;
      next = r * 2.25;
      const x = v.x + v.nx * v.w * 0.68,
        y = v.y + v.ny * v.w * 0.68,
        rot = Math.atan2(v.ny, v.nx);
      g.fillStyle = "#8c2f77";
      oval(x + 1, y + 3, r * 0.86, r * 1.1, rot);
      g.fill();
      g.fillStyle = radial(x, y, r * 1.1, [
        [0, "#b8487f"],
        [0.42, "#d9739b"],
        [0.55, "#ffd9dc"],
        [1, "#ff9dbb"],
      ]);
      oval(x, y, r * 0.78, r, rot);
      g.fill();
    }
    for (let i = 14; i < n - 30; i += 11 + Math.floor(rnd() * 9)) {
      const v = edge[i],
        k = -0.3 - rnd() * 0.35,
        r = v.w * (0.07 + rnd() * 0.1);
      g.fillStyle = "rgba(122,245,255,.62)";
      oval(v.x + v.nx * v.w * k, v.y + v.ny * v.w * k, r, r * 0.8);
      g.fill();
    }
    layer(2.5, 0.75, "screen", () => {
      g.strokeStyle = "#e9dcff";
      g.lineCap = "round";
      for (let i = 6; i < n - 10; i++) {
        const v = edge[i],
          o = edge[i + 1];
        if (Math.floor(i / 26) % 4 === 3) continue;
        g.lineWidth = v.w * 0.11;
        g.beginPath();
        g.moveTo(v.x - v.nx * v.w * 0.62, v.y - v.ny * v.w * 0.62);
        g.lineTo(o.x - o.nx * o.w * 0.62, o.y - o.ny * o.w * 0.62);
        g.stroke();
      }
    });
  };
  // A path that ends in a round curl.
  const curl = (path, x, y, radius, from, turns) => {
    const list = [...path],
      steps = Math.round(Math.abs(turns) * 10);
    for (let i = 0; i <= steps; i++) {
      const a = from + (turns * T * i) / steps,
        d = radius * (1 - (0.72 * i) / steps);
      list.push([x + Math.cos(a) * d, y + Math.sin(a) * d]);
    }
    return list;
  };
  const ring = (x, y, w, h, rot) => {
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    g.fillStyle = "#6b3a12";
    g.beginPath();
    g.roundRect(-w, -h + 5, w * 2, h * 2, h * 0.7);
    g.fill();
    g.fillStyle = linear(-w, 0, w, 0, [
      [0, "#a8661c"],
      [0.22, "#fff0a8"],
      [0.45, "#f0b13d"],
      [0.72, "#b8701f"],
      [0.9, "#ffd879"],
      [1, "#8b4e14"],
    ]);
    g.beginPath();
    g.roundRect(-w, -h, w * 2, h * 2, h * 0.7);
    g.fill();
    g.fillStyle = "rgba(255,255,230,.75)";
    g.fillRect(-w * 0.86, -h * 0.72, w * 1.72, h * 0.2);
    g.restore();
  };

  g.translate(512, 560);
  g.scale(1.09, 1.09);
  g.translate(-512, -548);
  // Back arms rise on both sides.
  tentacle(curl([[340, 740], [190, 760], [70, 650], [36, 500]], 138, 392, 102, Math.PI, 1.15), 68, 13, -1, 1);
  tentacle(curl([[684, 740], [834, 760], [954, 640], [990, 480]], 886, 372, 104, 0, -1.15), 68, 13, 1, 1);

  // Head: a tall dome with side fins.
  const fin = (k) => {
    g.save();
    g.translate(512, 0);
    g.scale(k, 1);
    g.fillStyle = linear(215, 300, 390, 430, [
      [0, "#5a35b0"],
      [0.55, "#3f9fd8"],
      [1, "#9ffcf0"],
    ]);
    g.beginPath();
    g.moveTo(215, 300);
    g.quadraticCurveTo(300, 190, 392, 196);
    g.quadraticCurveTo(352, 262, 372, 300);
    g.quadraticCurveTo(410, 316, 414, 360);
    g.quadraticCurveTo(352, 366, 346, 402);
    g.quadraticCurveTo(366, 430, 352, 470);
    g.quadraticCurveTo(284, 440, 226, 462);
    g.fill();
    g.strokeStyle = "rgba(220,255,250,.8)";
    g.lineWidth = 5;
    g.stroke();
    g.strokeStyle = "rgba(43,22,96,.4)";
    g.lineWidth = 6;
    for (const [x, y] of [[380, 208], [402, 350], [346, 456]]) {
      g.beginPath();
      g.moveTo(222, 380);
      g.quadraticCurveTo(300, (380 + y) / 2 - 20, x - 12, y);
      g.stroke();
    }
    g.restore();
  };
  fin(1);
  fin(-1);
  const head = new Path2D(
    "M512 82 C660 78 772 186 780 344 C786 446 748 500 742 574 C736 676 640 738 512 738 C384 738 288 676 282 574 C276 500 238 446 244 344 C252 186 364 78 512 82Z"
  );
  layer(22, 0.6, "source-over", () => {
    g.translate(0, 22);
    g.fillStyle = "#101b55";
    g.fill(head);
  });
  g.fillStyle = radial(512, 420, 430, [
    [0, "#c6a9ff"],
    [0.3, "#9068ec"],
    [0.62, "#5d37b6"],
    [0.86, "#371d7c"],
    [1, "#251259"],
  ], 430, 250);
  g.fill(head);
  g.save();
  g.clip(head);
  layer(34, 0.95, "screen", () => {
    g.fillStyle = "#1fa9c9";
    oval(512, 752, 260, 92);
    g.fill();
    g.fillStyle = "#3b2bb0";
    oval(730, 330, 70, 220);
    g.fill();
  });
  layer(10, 0.8, "source-over", () => {
    g.strokeStyle = "#a6fbff";
    g.lineWidth = 15;
    g.stroke(head);
  });
  for (let i = 0; i < 34; i++) {
    const a = -Math.PI * (0.06 + rnd() * 0.88),
      d = 0.74 + rnd() * 0.2,
      x = 512 + Math.cos(a) * 262 * d,
      y = 350 + Math.sin(a) * 262 * d,
      r = 6 + rnd() * 15;
    g.fillStyle = radial(x, y, r, [
      [0, "rgba(170,255,250,.95)"],
      [0.6, "rgba(86,214,240,.75)"],
      [1, "rgba(70,150,230,.15)"],
    ]);
    oval(x, y, r, r * 0.82, a);
    g.fill();
  }
  layer(12, 0.8, "screen", () => {
    g.fillStyle = "#efe2ff";
    oval(385, 205, 74, 30, -0.72);
    g.fill();
  });
  layer(3, 0.95, "screen", () => {
    g.fillStyle = "#fff";
    oval(362, 214, 38, 12, -0.8);
    g.fill();
    oval(318, 280, 11, 15, 0.4);
    g.fill();
  });
  g.restore();

  // Gold diadem with a sea gem.
  const gold = (y0, y1) =>
    linear(0, y0, 0, y1, [
      [0, "#fff6bd"],
      [0.3, "#f7c653"],
      [0.6, "#c67d22"],
      [0.8, "#f8cf6a"],
      [1, "#8d5018"],
    ]);
  const diadem = new Path2D(
    "M258 318 C340 276 416 262 446 262 L470 150 L512 214 L554 150 L578 262 C608 262 684 276 766 318 L770 368 C690 330 610 318 584 322 L512 396 L440 322 C414 318 334 330 254 368Z"
  );
  layer(8, 0.6, "source-over", () => {
    g.translate(0, 14);
    g.fillStyle = "#1d0c4c";
    g.fill(diadem);
  });
  g.fillStyle = gold(150, 390);
  g.fill(diadem);
  g.strokeStyle = "#7a4413";
  g.lineWidth = 5;
  g.stroke(diadem);
  g.strokeStyle = "rgba(255,252,214,.9)";
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(268, 326);
  g.quadraticCurveTo(360, 284, 448, 272);
  g.moveTo(576, 272);
  g.quadraticCurveTo(664, 284, 756, 326);
  g.stroke();
  for (const [x, y] of [[470, 146], [554, 146]]) {
    g.fillStyle = radial(x, y, 17, [[0, "#fff"], [0.5, "#fde7f3"], [1, "#d59cc8"]], x - 5, y - 6);
    oval(x, y, 17, 17);
    g.fill();
  }
  for (const [x, y] of [[330, 325], [390, 304], [634, 304], [694, 325]]) {
    g.fillStyle = radial(x, y, 13, [[0, "#d7fffb"], [0.5, "#36c6d8"], [1, "#0d5f8d"]], x - 4, y - 4);
    oval(x, y, 13, 13);
    g.fill();
  }
  layer(20, 0.85, "screen", () => {
    g.fillStyle = "#2be4e6";
    oval(512, 300, 60, 66);
    g.fill();
  });
  g.fillStyle = "#8d5018";
  g.beginPath();
  g.moveTo(512, 226);
  g.quadraticCurveTo(566, 290, 512, 368);
  g.quadraticCurveTo(458, 290, 512, 226);
  g.fill();
  g.fillStyle = linear(480, 240, 545, 350, [
    [0, "#f2fffb"],
    [0.3, "#5df2e4"],
    [0.65, "#1398c4"],
    [1, "#0b3f8d"],
  ]);
  g.beginPath();
  g.moveTo(512, 240);
  g.quadraticCurveTo(552, 292, 512, 354);
  g.quadraticCurveTo(472, 292, 512, 240);
  g.fill();
  g.fillStyle = "rgba(255,255,255,.95)";
  oval(500, 274, 6, 15, 0.35);
  g.fill();

  // Eyes, brows and a sly grin.
  for (const k of [-1, 1]) {
    g.save();
    g.translate(512 + k * 118, 486);
    g.scale(k, 1);
    layer(16, 0.7, "source-over", () => {
      g.fillStyle = "#1c0b4d";
      oval(2, -4, 86, 62, -0.12);
      g.fill();
    });
    layer(20, 0.6, "screen", () => {
      g.fillStyle = "#ffa62c";
      oval(0, 6, 70, 46);
      g.fill();
    });
    const eye = new Path2D("M-82 6 C-40 0 34 -30 92 -66 C104 -8 74 44 12 50 C-36 54 -70 38 -82 6Z");
    g.fillStyle = radial(4, 6, 84, [
      [0, "#fffde0"],
      [0.35, "#ffe469"],
      [0.7, "#ff9f1f"],
      [1, "#c04a12"],
    ]);
    g.fill(eye);
    g.save();
    g.clip(eye);
    g.fillStyle = "rgba(94,30,20,.5)";
    oval(0, -48, 110, 42, -0.24);
    g.fill();
    g.fillStyle = "#2a0d3f";
    g.beginPath();
    g.ellipse(-6, 4, 15, 38, 0.16, 0, T);
    g.fill();
    g.fillStyle = "#fff";
    oval(-6 - 17 * k, -12, 13, 11);
    g.fill();
    g.restore();
    g.strokeStyle = "#1a0a45";
    g.lineWidth = 8;
    g.stroke(eye);
    g.fillStyle = linear(0, -92, 0, -20, [
      [0, "#8b62e6"],
      [1, "#2f1770"],
    ]);
    g.beginPath();
    g.moveTo(-104, 14);
    g.quadraticCurveTo(-20, -38, 116, -112);
    g.quadraticCurveTo(98, -52, 26, -26);
    g.quadraticCurveTo(-44, 2, -104, 14);
    g.fill();
    g.restore();
  }
  const mouth = new Path2D(
    "M398 606 C450 634 560 640 640 588 C634 652 584 692 520 692 C460 692 414 658 398 606Z"
  );
  g.fillStyle = linear(0, 600, 0, 694, [
    [0, "#2a0a3e"],
    [1, "#8a1f5b"],
  ]);
  g.fill(mouth);
  g.save();
  g.clip(mouth);
  layer(4, 0.95, "source-over", () => {
    g.fillStyle = "#ff7ba5";
    oval(524, 696, 62, 26);
    g.fill();
  });
  g.fillStyle = "#fffdf4";
  for (const [x, y, h] of [[438, 618, 27], [592, 612, 32]]) {
    g.beginPath();
    g.moveTo(x - 17, y);
    g.lineTo(x + 17, y + 2);
    g.lineTo(x + 2, y + h);
    g.fill();
  }
  g.restore();
  g.strokeStyle = "#1a0a45";
  g.lineWidth = 7;
  g.lineJoin = "round";
  g.stroke(mouth);
  g.beginPath();
  g.moveTo(384, 596);
  g.quadraticCurveTo(392, 600, 400, 608);
  g.moveTo(638, 590);
  g.quadraticCurveTo(650, 580, 656, 568);
  g.stroke();

  // Front arms curl under the chin.
  tentacle(curl([[450, 748], [350, 790], [230, 792]], 196, 906, 104, -Math.PI / 2, -1.2), 72, 15, 1);
  tentacle(curl([[574, 748], [674, 790], [794, 792]], 828, 906, 104, -Math.PI / 2, 1.2), 72, 15, -1);
  tentacle(curl([[512, 772], [540, 830], [556, 890]], 482, 934, 72, 0, 1.1), 64, 14, -1);
  ring(338, 794, 74, 19, 1.32);
  ring(686, 794, 74, 19, -1.32);

  g.setTransform(1, 0, 0, 1, 0, 0);
  // Bubbles and sparkles.
  const bubble = (x, y, r) => {
    g.fillStyle = radial(x, y, r, [
      [0, "rgba(255,255,255,.04)"],
      [0.72, "rgba(170,240,255,.16)"],
      [0.9, "rgba(255,190,240,.5)"],
      [1, "rgba(235,255,255,.95)"],
    ]);
    oval(x, y, r, r);
    g.fill();
    g.fillStyle = "rgba(255,255,255,.95)";
    oval(x - r * 0.38, y - r * 0.42, r * 0.22, r * 0.13, -0.7);
    g.fill();
    g.fillStyle = "rgba(255,255,255,.6)";
    oval(x + r * 0.4, y + r * 0.45, r * 0.1, r * 0.07, -0.7);
    g.fill();
  };
  for (const v of [[108, 150, 66], [226, 84, 27], [905, 130, 78], [806, 60, 25], [968, 268, 24], [44, 268, 20], [640, 940, 40], [350, 1000, 24], [955, 770, 32], [48, 762, 28]])
    bubble(...v);
  layer(0, 0.9, "screen", () => {
    for (let i = 0; i < 26; i++) {
      const x = rnd() * S,
        y = rnd() * S,
        r = 3 + rnd() * 9;
      g.fillStyle = radial(x, y, r * 2, [
        [0, "#fff"],
        [0.3, "rgba(170,255,250,.7)"],
        [1, "rgba(120,220,255,0)"],
      ]);
      oval(x, y, r * 2, r * 2);
      g.fill();
    }
  });
  const small = document.createElement("canvas");
  small.width = small.height = 256;
  const h = small.getContext("2d");
  h.imageSmoothingQuality = "high";
  h.filter = "contrast(1.06) saturate(1.08)";
  h.drawImage(c, 0, 0, 256, 256);
  return small.toDataURL("image/webp", 0.92);
}

const browser = await chromium.launch();
const page = await browser.newPage();
const url = await page.evaluate(paint);
await browser.close();
await writeFile(out, Buffer.from(url.split(",")[1], "base64"));
console.log("Painted " + out);
