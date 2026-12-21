// World effects sit behind the guide. All coordinates are logical board units.
import { heroMotion } from "./actors.mjs";
const tau = 2 * Math.PI;
function path(c, points, color, width, fill = false) {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.lineWidth = width;
  c.strokeStyle = color;
  c.stroke();
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
}
function arc(c, x, y, r, color, width = 2, a = 0, b = tau) {
  c.beginPath();
  c.arc(x, y, r, a, b);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
const edge = ["#74c488", "#adf5ff", "#ff794c", "#d4c4ff", "#c681ff"];
export function depth(c, w, now, pressure) {
  const t = now / 1000;
  c.save();
  for (const side of [0, 1]) {
    c.save();
    c.translate(side * 360, 0);
    c.scale(side ? -1 : 1, 1);
    const light = c.createLinearGradient(0, 0, 66, 0);
    light.addColorStop(0, edge[w]);
    light.addColorStop(1, edge[w] + "00");
    c.globalAlpha = 0.09 + pressure * 0.12;
    c.fillStyle = light;
    c.fillRect(0, 0, 66, 512);
    for (let layer = 0; layer < 2; layer++) {
      const sway = Math.sin(t * (0.42 + layer * 0.21) + side) * 4;
      for (let j = 0; j < 6; j++) {
        c.save();
        c.translate(-5, 92 * j + side * 34 + layer * 39 + Math.sin(j + t * 0.23) * 6);
        c.rotate(((j % 3) - 1) * 0.35 + sway * 0.018);
        c.globalAlpha = layer ? 0.34 : 0.18;
        const reach = 22 + layer * 9 + sway + Math.sin(j * 22) * 10;
        if (w === 0) {
          c.beginPath();
          c.moveTo(0, -10);
          c.quadraticCurveTo(16, -20, reach, 6);
          c.quadraticCurveTo(10, 17, 0, -10);
          c.fillStyle = "#0b302c";
          c.fill();
          path(
            c,
            [
              [1, -6],
              [reach - 3, 5],
            ],
            edge[w],
            1
          );
        } else if (w === 3) {
          c.beginPath();
          c.ellipse(3, 0, reach, 6, -0.3, 0, tau);
          c.strokeStyle = edge[w];
          c.lineWidth = 1.2;
          c.stroke();
        } else {
          const dy = w === 1 ? 36 : w === 2 ? -20 : 0;
          path(
            c,
            [
              [0, -29],
              [reach, dy],
              [0, 21],
            ],
            edge[w],
            1,
            "#211833"
          );
          path(
            c,
            [
              [0, 4],
              [reach, dy],
            ],
            edge[w],
            1
          );
        }
        c.restore();
      }
    }
    c.restore();
  }
  c.restore();
}
export function marker(c, b, x, y, s, center, offset) {
  const f = b.feature;
  if (!f || f === "fruit" || f === "gust") return;
  if ((f === "blight" || f === "gate" || f === "wall") && b.type === "normal") return;
  c.save();
  c.lineCap = "round";
  c.lineJoin = "round";
  if (f === "vine") {
    const root = s.board[b.root];
    if (root?.guardRole === "root") {
      const p = center(root.r, root.c, offset);
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x, p.y + 18, p.x, p.y);
      c.strokeStyle = "#183523";
      c.lineWidth = 4;
      c.stroke();
      c.strokeStyle = "#bcf584";
      c.lineWidth = 2;
      c.stroke();
    }
    c.restore();
    return;
  }
  c.translate(x, y);
  if (f === "illusion") {
    c.setLineDash([4, 3]);
    arc(c, 0, 0, 17, "#fff", 3);
    arc(c, 0, 0, 13, "#dcabff", 2);
  } else if (f === "wall" || f === "blight" || f === "gate") {
    const color = f === "gate" ? "#ffb55c" : f === "wall" ? "#c6fbff" : "#ce76ff";
    for (let i = 0; i < 6; i++) {
      c.rotate(tau / 6);
      path(
        c,
        [
          [-10, -16],
          [0, -13],
          [10, -16],
        ],
        "#25163f",
        5
      );
      path(
        c,
        [
          [-10, -16],
          [0, -13],
          [10, -16],
        ],
        color,
        3
      );
    }
  } else {
    c.translate(0, 11);
    arc(c, 0, 0, 9, "#331f3e", 2);
    c.fillStyle = "#2b1c33";
    c.fill();
    const gold = "#ffde87";
    if (f === "anchor") {
      arc(c, 0, -4, 2, gold);
      path(
        c,
        [
          [0, -2],
          [0, 6],
        ],
        gold,
        2
      );
      arc(c, 0, 0, 6, gold, 2, 0.35, Math.PI - 0.35);
    } else if (f === "key" || f === "switch") {
      arc(c, -3, -2, 3, gold);
      path(
        c,
        [
          [0, 0],
          [5, 5],
          [7, 3],
        ],
        gold,
        2
      );
    } else if (f === "lock" || f === "chest") {
      arc(c, 0, -2, 4, gold, 2, Math.PI, f === "lock" ? tau : 1.6 * Math.PI);
      c.fillStyle = f === "lock" ? gold : "#82ffc8";
      c.fillRect(-6, -2, 12, 7);
      c.fillStyle = "#442049";
      c.fillRect(-1, 0, 2, 3);
    } else if (f === "fuse") {
      arc(c, 0, 0, 9, "#ff6744", 3);
      c.fillStyle = "#fff";
      c.font = "bold 14px system-ui";
      c.textAlign = "center";
      c.fillText(String(b.fuse), 0, 5);
    }
  }
  c.restore();
}
export function launch(c, f, hero, t, legend) {
  const spec = heroMotion[hero],
    color = spec.color;
  c.save();
  c.translate(f.x, f.y);
  c.rotate(t * 0.009);
  const rays = legend
    ? { legend_phoenix: 9, legend_time: 12, legend_mirror: 6, legend_gravity: 3 }[legend] || 8
    : 4;
  for (let i = 0; i < rays; i++) {
    c.rotate(tau / rays);
    if (legend === "legend_phoenix") {
      c.beginPath();
      c.moveTo(17, 0);
      c.quadraticCurveTo(23, -7, 31, 4);
      c.quadraticCurveTo(23, 1, 17, 5);
      c.fillStyle = i % 2 ? "#ff9457" : "#ffe489";
      c.fill();
    } else if (legend === "legend_mirror") {
      path(
        c,
        [
          [18, -3],
          [26, -5],
          [26, 5],
          [18, 3],
          [18, -3],
        ],
        "#fff",
        1,
        "#a9dcff"
      );
    } else if (legend === "legend_prism")
      path(
        c,
        [
          [18, 0],
          [23, -4],
          [28, 0],
          [23, 4],
          [18, 0],
        ],
        "#fff",
        1,
        edge[i % 5]
      );
    else if (legend === "legend_time")
      path(
        c,
        [
          [20, 0],
          [i % 3 ? 23 : 27, 0],
        ],
        "#fff4a0",
        2
      );
    else if (legend === "legend_gravity") arc(c, 0, 0, 21, color, 3, 0, 1.6);
    else if (legend === "legend_nova")
      path(
        c,
        [
          [16, 0],
          [32, 0],
        ],
        "#fff2bc",
        2
      );
    else if (legend === "legend_familiar") arc(c, 23, 0, 2.8, "#fff0af", 2);
    else if (legend === "legend_thunder" || hero === "volt" || hero === "pip")
      path(
        c,
        [
          [18, -4],
          [25, -1],
          [21, 1],
          [28, 5],
        ],
        color,
        1.7
      );
    else if (hero === "moss" || hero === "ember")
      path(
        c,
        [
          [17, -4],
          [26, 0],
          [18, 4],
        ],
        color,
        1,
        "#fff2bd"
      );
    else if (hero === "tansy" || hero === "rook") arc(c, 22, 0, hero === "rook" ? 3 : 2.5, color);
    else arc(c, 0, 0, 22, color, 2.2, 0, 1);
  }
  if (legend) {
    arc(c, 0, 0, 27, "#ffdc85", 1.3);
    arc(c, 0, 0, 30, "#ffedbc", 1.2, 0, Math.PI);
  }
  c.restore();
}
export function shatter(c, age, hero, victory = false) {
  if (age < 0 || age >= 1) return;
  const color = heroMotion[hero].color;
  c.save();
  c.globalAlpha = Math.sin(Math.PI * age);
  const n = victory ? 42 : 24;
  for (let i = 0; i < n; i++) {
    const angle = i * 2.4,
      r = (18 + (i % 6) * 8) * (1 + age * 3);
    c.save();
    c.translate(
      (victory ? 220 : 180) + Math.cos(angle) * r,
      (victory ? 66 : 160) + Math.sin(angle) * r * 0.65 + age * age * 35
    );
    c.rotate(angle + age * 6);
    c.fillStyle = i % 2 ? color : "#ffdf96";
    c.fillRect(-1, -4, 2 + (i % 3), 8);
    c.restore();
  }
  c.restore();
}
