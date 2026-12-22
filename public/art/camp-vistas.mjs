// Original scalable camp landscape compositions. Keep the painted portraits in
// portrait-shaped frames; never stretch the low-resolution arena art into a banner.
const palettes = {
  bloomwood: [
    "#142b37",
    "#498d84",
    "#f4ce81",
    "#b6dca1",
    "#315e50",
    "#142d33",
    "Moss & lantern light",
  ],
  frostpeak: [
    "#162b50",
    "#679cbb",
    "#e1f2ff",
    "#91cee8",
    "#486c97",
    "#192c4c",
    "Snow & crystal light",
  ],
  cinderforge: [
    "#372338",
    "#ab544a",
    "#ffc17c",
    "#df8d61",
    "#783e47",
    "#312333",
    "Embers & warm light",
  ],
  "storm-isles": [
    "#263657",
    "#6fa8bf",
    "#fff3c9",
    "#abd7df",
    "#456c83",
    "#243949",
    "Clouds & drifting sparks",
  ],
  "void-citadel": [
    "#241e45",
    "#6e579f",
    "#dcd0ff",
    "#b09be8",
    "#52437a",
    "#241e3f",
    "Stars & arcane light",
  ],
};
export const campTheme = (id) => palettes[id] || palettes.bloomwood;
const path = (d, fill, extra = "") => '<path d="' + d + '" fill="' + fill + '" ' + extra + "/>";
const circle = (x, y, r, fill, extra = "") =>
  '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '" ' + extra + "/>";
const tree = (x, y, h, c) =>
  '<g transform="translate(' +
  x +
  " " +
  y +
  ") scale(" +
  h / 100 +
  ')">' +
  path("M-4 0L-4 -76H4V0Z", c) +
  path("M0 -100L-24 -61H-14L-32 -35H-19L-40 -9H40L19 -35H32L14 -61H24Z", c) +
  "</g>";
const crystal = (x, y, h, c, d) =>
  '<g transform="translate(' +
  x +
  " " +
  y +
  ") scale(" +
  h / 100 +
  ')">' +
  path("M-24 0L-20 -60 0 -100 20 -63 25 0Z", c) +
  path("M0 -100L0 0 25 0 20 -63Z", d) +
  path("M-20 -60L0 -100 0 -48Z", "#f7eeff", 'opacity=".4"') +
  "</g>";
const tower = (x, y, h, c, d) =>
  '<g transform="translate(' +
  x +
  " " +
  y +
  ") scale(" +
  h / 100 +
  ')">' +
  path("M-22 0V-64L-31 -64 0 -100 31 -64H22V0Z", c) +
  path("M-8 -28V-53Q0 -68 8 -53V-28Z", d) +
  path("M-27 -61H27V-56H-27Z", d, 'opacity=".5"') +
  "</g>";
const spark = (x, y, r, c) =>
  path(
    "M" +
      x +
      " " +
      (y - r) +
      "l" +
      r * 0.25 +
      " " +
      r * 0.75 +
      " " +
      r * 0.75 +
      " " +
      r * 0.25 +
      " -" +
      r * 0.75 +
      " " +
      r * 0.25 +
      " -" +
      r * 0.25 +
      " " +
      r * 0.75 +
      " -" +
      r * 0.25 +
      " -" +
      r * 0.75 +
      " -" +
      r * 0.75 +
      " -" +
      r * 0.25 +
      " " +
      r * 0.75 +
      " -" +
      r * 0.25 +
      "Z",
    c
  );
export function campVista(id) {
  const [sky, horizon, light, mist, mid, near] = campTheme(id);
  let art = "";
  const ridge = path(
    "M0 219L104 132 169 182 282 62 366 166 442 112 535 204 630 72 720 182 800 112V340H0Z",
    mid,
    'opacity=".70"'
  );
  const front = path("M0 276Q86 216 174 260T370 256 530 240 800 255V340H0Z", near);
  if (id === "frostpeak") {
    art =
      ridge +
      path(
        "M104 132L76 195 108 177 128 201 169 182 282 62 242 143 281 130 315 172 366 166 442 112 411 180 455 164 535 204 630 72 595 141 630 124 665 166 720 182 800 112V159L720 221 630 155 535 245 442 200 366 221 282 172 169 229 104 200 0 254V219Z",
        "#dbeeff",
        'opacity=".88"'
      ) +
      path("M0 285L165 248 340 271 512 232 800 248V340H0Z", "#a5cada") +
      front;
    for (const [x, y, h] of [
      [63, 288, 112],
      [128, 295, 86],
      [738, 311, 132],
      [670, 306, 87],
    ])
      art += tree(x, y, h, near);
    art +=
      crystal(540, 310, 125, "#a8d8ee", "#7271cf") +
      crystal(602, 316, 80, "#d8d0ff", "#8c77cf") +
      crystal(495, 316, 51, "#91caea", "#4c8bb8");
  } else if (id === "bloomwood") {
    art = ridge + path("M0 250Q135 162 270 238T570 201 800 230V340H0Z", "#487c68") + front;
    for (const [x, y, h] of [
      [35, 315, 190],
      [140, 286, 118],
      [760, 312, 166],
      [660, 280, 116],
    ])
      art += tree(x, y, h, near);
    art +=
      path(
        "M460 310Q444 230 471 168Q502 127 495 66Q549 108 533 168Q610 108 625 83Q606 169 555 202Q541 270 568 310Z",
        "#4b3e3c"
      ) +
      circle(510, 103, 60, "#457a58") +
      circle(565, 87, 48, "#65976b") +
      circle(475, 90, 45, "#7daa67") +
      path("M484 308V249Q513 204 542 249V308Z", "#dfb678") +
      path("M495 307V257Q513 228 531 257V307Z", "#684b47");
    for (const [x, y] of [
      [458, 147],
      [564, 145],
      [604, 109],
      [410, 195],
    ])
      art += circle(x, y, 8, "#ffe6a0") + circle(x, y, 19, "#ffe6a0", 'opacity=".12"');
  } else if (id === "cinderforge") {
    art =
      ridge +
      path("M0 251L100 208 222 235 344 177 497 245 640 183 800 233V340H0Z", "#694250") +
      front;
    for (const [x, y, h] of [
      [475, 270, 137],
      [564, 283, 185],
      [652, 295, 120],
      [732, 301, 149],
    ])
      art += tower(x, y, h, "#4a323d", "#ffb676");
    art +=
      path("M0 319Q170 265 340 313T800 290V340H0Z", "#c76c55") +
      path("M0 330Q170 284 340 322T800 303", "none", 'stroke="#ffc17c" stroke-width="5"');
    for (let i = 0; i < 4; i++)
      art += path(
        "M" + (540 + i * 48) + " " + (87 - i * 6) + "q-24 -29 10 -54",
        "none",
        'stroke="#e5aa89" stroke-width="11" opacity=".2" stroke-linecap="round"'
      );
  } else if (id === "storm-isles") {
    art = path(
      "M0 164Q65 104 160 162T320 155 480 168 640 120 800 149V212Q700 190 600 224T360 213 170 226 0 216Z",
      "#d4e8ea",
      'opacity=".64"'
    );
    for (const [x, y, w] of [
      [90, 235, 120],
      [310, 155, 98],
      [540, 205, 155],
      [735, 123, 92],
    ]) {
      art +=
        '<g transform="translate(' +
        x +
        " " +
        y +
        ')">' +
        path(
          "M-" + w + " 0Q0 -38 " + w + " 0L" + w * 0.6 + " 34 10 98 -" + w * 0.48 + " 54Z",
          "#4e6c82"
        ) +
        path("M-" + w + " 0Q0 -38 " + w + " 0Q0 16 -" + w + " 0Z", "#a4ca91") +
        path("M30 7L30 46 21 76", "none", 'stroke="#cde9f1" stroke-width="8" opacity=".8"') +
        "</g>" +
        tower(x - 12, y - 9, 66, "#55708a", "#fff4c3");
    }
    art += path("M0 310Q95 262 193 293T392 292 600 269 800 306V340H0Z", "#304e67");
  } else {
    art =
      ridge +
      path("M0 272L130 221 229 260 393 206 529 252 682 198 800 239V340H0Z", "#40355f") +
      front;
    for (const [x, y, h] of [
      [438, 288, 122],
      [521, 290, 206],
      [622, 294, 145],
      [702, 309, 112],
    ])
      art += tower(x, y, h, "#403258", "#d4a2ff");
    art +=
      path("M482 290V220Q521 155 560 220V290Z", "#7863a4") +
      path("M494 290V222Q521 174 548 222V290Z", "#d6a8ff") +
      crystal(683, 314, 75, "#b69ee8", "#7656a9") +
      crystal(395, 318, 61, "#ba9cea", "#694e95");
  }
  const stars = Array.from({ length: 38 }, (_, i) => {
    const x = (i * 173 + 43) % 800,
      y = 18 + ((i * 71) % 203);
    return i % 7 === 0
      ? spark(x, y, 3.6, light)
      : circle(x, y, i % 3 === 0 ? 1.8 : 0.9, light, 'opacity=".54"');
  }).join("");
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="510" viewBox="0 0 800 340"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="' +
    sky +
    '"/><stop offset="1" stop-color="' +
    horizon +
    '"/></linearGradient><radialGradient id="sun"><stop stop-color="' +
    light +
    '"/><stop offset="1" stop-color="' +
    light +
    '" stop-opacity="0"/></radialGradient><linearGradient id="shade" x2="1" y2="0"><stop stop-color="' +
    near +
    '" stop-opacity=".28"/><stop offset="1" stop-color="' +
    near +
    '" stop-opacity="0"/></linearGradient></defs><rect width="800" height="340" fill="url(#sky)"/><circle cx="583" cy="92" r="123" fill="url(#sun)" opacity=".62"/><circle cx="583" cy="92" r="39" fill="' +
    light +
    '" opacity=".8"/>' +
    stars +
    art +
    '<rect width="800" height="340" fill="url(#shade)"/></svg>';
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}
export const campModeLabel = (mode) =>
  ({
    intro: "First Adventure",
    daily: "Daily Challenge",
    "daily-modifier": "Daily Challenge",
    expedition: "Adventure",
    popocalypse: "Popocalypse",
  })[mode] || "Adventure";
