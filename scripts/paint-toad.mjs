// Paints the Hoard Toad portrait. node scripts/paint-toad.mjs [output.webp]
// Then run: python3 scripts/generate_guardian_atlases.py toad
import { writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const out = process.argv[2] || "public/art/painted/boss-toad.webp";

function paint() {
  const S = 1024,
    c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d"),
    T = Math.PI * 2;
  let q = 29;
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

  const gold = (y0, y1) =>
    linear(0, y0, 0, y1, [
      [0, "#fff6bd"],
      [0.3, "#f7c653"],
      [0.6, "#c67d22"],
      [0.8, "#f8cf6a"],
      [1, "#8d5018"],
    ]);

  // A furnace hall: hot light from below, pipes and drifting sparks.
  g.fillStyle = linear(0, 0, 0, S, [
    [0, "#3a1c44"],
    [0.4, "#8a3447"],
    [0.75, "#ee7a3a"],
    [1, "#ffd071"],
  ]);
  g.fillRect(0, 0, S, S);
  layer(60, 0.85, "screen", () => {
    g.fillStyle = "#ff8f3d";
    oval(512, 700, 470, 300);
    g.fill();
  });
  layer(6, 0.9, "source-over", () => {
    for (const [x, w] of [
      [18, 92],
      [150, 52],
      [822, 52],
      [914, 92],
    ]) {
      g.fillStyle = linear(x, 0, x + w, 0, [
        [0, "#3b1c33"],
        [0.3, "#b9633f"],
        [0.55, "#6b2f3c"],
        [1, "#2a1430"],
      ]);
      g.fillRect(x, 0, w, 760);
      for (const y of [110, 390, 640]) {
        g.fillStyle = "#e19a4e";
        g.fillRect(x - 10, y, w + 20, 30);
      }
    }
  });

  // A shaded shape: dark rim, lit from the upper left.
  const skin = ["#c9ffb4", "#62cf93", "#26936f", "#0d5a50", "#063a3c"];
  const solid = (path, cx, cy, r, tones = skin, shadow = 0.55) => {
    layer(20, shadow, "source-over", () => {
      g.translate(0, 20);
      g.fillStyle = "#23102f";
      g.fill(path);
    });
    g.fillStyle = radial(
      cx,
      cy,
      r,
      [
        [0, tones[0]],
        [0.26, tones[1]],
        [0.6, tones[2]],
        [0.86, tones[3]],
        [1, tones[4]],
      ],
      cx - r * 0.24,
      cy - r * 0.42
    );
    g.fill(path);
    g.save();
    g.clip(path);
    // Warm light from the furnace on the lower edge, cool light on the upper one.
    layer(16, 0.7, "source-over", () => {
      g.lineWidth = 18;
      g.strokeStyle = linear(0, cy - r, 0, cy + r, [
        [0, "#d6ffd0"],
        [0.45, "rgba(60,170,120,0)"],
        [1, "#ffae52"],
      ]);
      g.stroke(path);
    });
    g.restore();
    g.strokeStyle = "#04292e";
    g.lineWidth = 6;
    g.stroke(path);
  };
  const wart = (x, y, r) => {
    g.fillStyle = "rgba(4,50,48,.55)";
    oval(x + 2, y + r * 0.32, r * 1.08, r * 0.95);
    g.fill();
    g.fillStyle = radial(
      x,
      y,
      r,
      [
        [0, "#fff0a0"],
        [0.45, "#ffb84d"],
        [1, "#c9662a"],
      ],
      x - r * 0.3,
      y - r * 0.35
    );
    oval(x, y, r, r * 0.86);
    g.fill();
  };
  const coin = (x, y, r, tilt = 0.45, rot = 0) => {
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    g.fillStyle = "#7a4210";
    oval(0, r * 0.2, r, r * tilt);
    g.fill();
    g.fillStyle = linear(-r, 0, r, 0, [
      [0, "#c9811f"],
      [0.28, "#fff3a6"],
      [0.6, "#f6bd3c"],
      [1, "#b56a17"],
    ]);
    oval(0, 0, r, r * tilt);
    g.fill();
    g.strokeStyle = "#a45f14";
    g.lineWidth = Math.max(2, r * 0.07);
    oval(0, 0, r * 0.7, r * 0.7 * tilt);
    g.stroke();
    g.strokeStyle = "rgba(255,255,225,.85)";
    g.beginPath();
    g.ellipse(0, 0, r * 0.9, r * 0.9 * tilt, 0, Math.PI * 1.05, Math.PI * 1.5);
    g.stroke();
    g.restore();
  };

  // The hoard behind and around the feet.
  layer(18, 0.75, "source-over", () => {
    g.fillStyle = "#6d2f1c";
    oval(512, 1000, 560, 150);
    g.fill();
  });
  for (let i = 0; i < 90; i++) {
    const t = i / 90,
      x = rnd() * 1060 - 18,
      top = 850 + Math.abs(x - 512) * -0.1 + 40;
    coin(x, top + t * 150, 34 + rnd() * 14, 0.4 + rnd() * 0.18, (rnd() - 0.5) * 0.6);
  }

  // Back legs, folded on both sides.
  for (const k of [-1, 1]) {
    g.save();
    g.translate(512, 0);
    g.scale(k, 1);
    const leg = new Path2D(
      "M250 640 C330 540 452 560 470 680 C486 790 420 880 330 904 C270 916 220 890 210 840 C196 770 210 700 250 640Z"
    );
    solid(leg, 360, 730, 210, ["#8fe6a4", "#3fae80", "#1b7a62", "#0a4a46", "#052f34"]);
    for (const [x, y, r] of [
      [392, 640, 20],
      [430, 720, 15],
      [360, 702, 12],
    ])
      wart(x, y, r);
    g.restore();
  }

  // Body with a pale belly.
  const body = new Path2D(
    "M512 440 C690 440 800 560 806 720 C812 860 700 950 512 950 C324 950 212 860 218 720 C224 560 334 440 512 440Z"
  );
  solid(body, 512, 700, 330);
  const belly = new Path2D(
    "M512 640 C640 640 706 720 700 806 C694 890 620 938 512 938 C404 938 330 890 324 806 C318 720 384 640 512 640Z"
  );
  g.fillStyle = radial(
    512,
    800,
    220,
    [
      [0, "#fff7c9"],
      [0.55, "#f3dc8c"],
      [1, "#b99a55"],
    ],
    470,
    740
  );
  g.fill(belly);
  layer(3, 0.35, "source-over", () => {
    g.strokeStyle = "#8a6a2f";
    g.lineWidth = 7;
    for (const y of [760, 826, 888]) {
      g.beginPath();
      g.moveTo(372, y);
      g.quadraticCurveTo(512, y + 46, 652, y);
      g.stroke();
    }
  });

  // Front arms rest on the coins with webbed hands.
  for (const k of [-1, 1]) {
    g.save();
    g.translate(512, 0);
    g.scale(k, 1);
    const arm = new Path2D(
      "M206 610 C292 596 352 660 352 748 C352 812 334 852 322 884 C372 890 410 912 420 942 C426 962 402 966 386 956 C392 984 364 992 344 972 C338 1000 304 1002 292 976 C276 996 244 990 246 962 C220 962 214 934 236 916 C246 860 226 820 206 780 C172 712 160 634 206 610Z"
    );
    solid(arm, 290, 780, 220, ["#b4f7ad", "#55c48d", "#22896b", "#0c544c", "#06363a"]);
    for (const [x, y, r] of [
      [282, 668, 19],
      [318, 736, 13],
      [262, 740, 11],
    ])
      wart(x, y, r);
    g.restore();
  }

  // Wide head with raised eyes.
  const head = new Path2D(
    "M512 262 C566 262 600 268 634 238 C672 176 786 176 824 262 C840 300 838 338 826 366 C876 414 896 474 880 536 C858 622 716 676 512 676 C308 676 166 622 144 536 C128 474 148 414 198 366 C186 338 184 300 200 262 C238 176 352 176 390 238 C424 268 458 262 512 262Z"
  );
  solid(head, 512, 460, 400);
  g.save();
  g.clip(head);
  layer(26, 0.85, "source-over", () => {
    g.fillStyle = "#f3dc8c";
    oval(512, 668, 300, 74);
    g.fill();
  });
  layer(12, 0.6, "screen", () => {
    g.fillStyle = "#e9ffd9";
    oval(420, 318, 92, 24, -0.1);
    g.fill();
  });
  g.restore();
  for (const [x, y, r] of [
    [196, 446, 22],
    [236, 398, 13],
    [180, 508, 14],
    [828, 446, 22],
    [788, 398, 13],
    [844, 508, 14],
    [440, 356, 12],
    [584, 356, 12],
  ])
    wart(x, y, r);

  // Eyes: gold, half closed and pleased with themselves.
  for (const k of [-1, 1]) {
    const x = 512 + k * 216,
      y = 300;
    g.fillStyle = "#052f34";
    oval(x, y + 4, 92, 86);
    g.fill();
    g.save();
    oval(x, y, 80, 76);
    g.clip();
    g.fillStyle = radial(
      x,
      y,
      88,
      [
        [0, "#fffde0"],
        [0.35, "#ffe469"],
        [0.7, "#ff9f1f"],
        [1, "#b43d12"],
      ],
      x,
      y + 14
    );
    g.fillRect(x - 100, y - 100, 200, 200);
    g.fillStyle = "#240c26";
    g.beginPath();
    g.roundRect(x - 50 - k * 6, y - 1, 100, 34, 17);
    g.fill();
    g.fillStyle = "#fff";
    oval(x - 26, y + 4, 15, 11);
    g.fill();
    // Heavy lid, lower on the inside.
    g.fillStyle = linear(0, y - 80, 0, y, [
      [0, "#8fe6a4"],
      [1, "#1b7a62"],
    ]);
    g.beginPath();
    g.moveTo(x - 100, y - 100);
    g.lineTo(x + 100, y - 100);
    g.lineTo(x + 100, y - (k > 0 ? 38 : 4));
    g.quadraticCurveTo(x, y - 30, x - 100, y - (k > 0 ? 4 : 38));
    g.fill();
    g.strokeStyle = "#04292e";
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(x + 100, y - (k > 0 ? 38 : 4));
    g.quadraticCurveTo(x, y - 30, x - 100, y - (k > 0 ? 4 : 38));
    g.stroke();
    g.restore();
  }

  // A wide grin holding one gold coin.
  g.strokeStyle = "#04292e";
  g.lineWidth = 6;
  const mouth = new Path2D(
    "M214 486 C330 540 694 540 810 486 C780 588 660 632 512 632 C364 632 244 588 214 486Z"
  );
  g.fillStyle = linear(0, 500, 0, 640, [
    [0, "#2a0a2e"],
    [1, "#8f2347"],
  ]);
  g.fill(mouth);
  g.save();
  g.clip(mouth);
  layer(3, 1, "source-over", () => {
    g.fillStyle = radial(512, 640, 190, [
      [0, "#ff9ab0"],
      [1, "#d9486f"],
    ]);
    oval(512, 646, 190, 58);
    g.fill();
  });
  g.restore();
  g.lineWidth = 9;
  g.lineJoin = "round";
  g.stroke(mouth);
  g.beginPath();
  g.moveTo(196, 466);
  g.quadraticCurveTo(200, 484, 220, 492);
  g.moveTo(828, 466);
  g.quadraticCurveTo(824, 484, 804, 492);
  g.stroke();
  g.fillStyle = "#04292e";
  for (const x of [482, 542]) {
    oval(x, 432, 8, 11);
    g.fill();
  }
  g.fillStyle = "#7a4210";
  oval(512, 584, 66, 64);
  g.fill();
  g.fillStyle = radial(
    512,
    576,
    66,
    [
      [0, "#fffbd0"],
      [0.5, "#ffd457"],
      [1, "#c9801f"],
    ],
    490,
    552
  );
  oval(512, 576, 64, 62);
  g.fill();
  g.strokeStyle = "#a45f14";
  g.lineWidth = 7;
  oval(512, 576, 45, 43);
  g.stroke();
  g.fillStyle = "#b56a17";
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * T) / 10 - Math.PI / 2,
      r = i % 2 ? 13 : 29;
    g.lineTo(512 + Math.cos(a) * r, 576 + Math.sin(a) * r);
  }
  g.fill();

  // Crown between the eyes.
  const crown = new Path2D(
    "M400 272 L376 122 L446 188 L512 78 L578 188 L648 122 L624 272 C560 300 464 300 400 272Z"
  );
  layer(10, 0.55, "source-over", () => {
    g.translate(0, 16);
    g.fillStyle = "#1c1233";
    g.fill(crown);
  });
  g.fillStyle = gold(80, 300);
  g.fill(crown);
  g.strokeStyle = "#7a4413";
  g.lineWidth = 6;
  g.stroke(crown);
  g.strokeStyle = "rgba(255,252,214,.9)";
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(410, 246);
  g.quadraticCurveTo(512, 274, 614, 246);
  g.stroke();
  for (const [x, y, r] of [
    [376, 118, 16],
    [512, 72, 20],
    [648, 118, 16],
  ]) {
    g.fillStyle = radial(
      x,
      y,
      r,
      [
        [0, "#fff"],
        [0.5, "#ffe9b8"],
        [1, "#d58f3c"],
      ],
      x - 5,
      y - 6
    );
    oval(x, y, r, r);
    g.fill();
  }
  layer(18, 0.8, "screen", () => {
    g.fillStyle = "#ff4f5e";
    oval(512, 214, 44, 46);
    g.fill();
  });
  g.fillStyle = linear(480, 170, 545, 260, [
    [0, "#ffe3dc"],
    [0.3, "#ff6d6d"],
    [0.7, "#c81f45"],
    [1, "#6d0d35"],
  ]);
  g.beginPath();
  g.moveTo(512, 168);
  g.lineTo(546, 214);
  g.lineTo(512, 262);
  g.lineTo(478, 214);
  g.fill();
  g.fillStyle = "rgba(255,255,255,.9)";
  oval(500, 200, 6, 14, 0.5);
  g.fill();

  // Coins in front, then sparks.
  for (const [x, y, r, tilt, rot] of [
    [70, 948, 60, 0.42, -0.2],
    [170, 996, 66, 0.4, 0.15],
    [330, 1010, 58, 0.36, -0.1],
    [512, 996, 70, 0.4, 0.06],
    [700, 1012, 58, 0.36, 0.12],
    [860, 994, 66, 0.4, -0.16],
    [960, 944, 58, 0.44, 0.22],
  ])
    coin(x, y, r, tilt, rot);
  layer(0, 0.95, "screen", () => {
    for (let i = 0; i < 34; i++) {
      const x = rnd() * S,
        y = rnd() * S,
        r = 3 + rnd() * 9;
      g.fillStyle = radial(x, y, r * 2, [
        [0, "#fff"],
        [0.3, "rgba(255,214,120,.75)"],
        [1, "rgba(255,130,50,0)"],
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
