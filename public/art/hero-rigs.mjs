// Original vector character model sheets. Every moving part is a separate drawn shape.
const models = {
  ember: {
    name: "Ember",
    fur: "#e9a35c",
    shade: "#a85642",
    light: "#ffe0a4",
    coat: "#ae4954",
    trim: "#f7d69b",
    ears: "M-28 -103L-32 -144 -8 -126Q0 -132 8 -126L30 -144 28 -103Z",
    head: "M-33 -105Q-40 -130 0 -132Q40 -130 33 -105L24 -91Q0 -78 -24 -91Z",
    tail: "M-19 -52Q-65 -75 -60 -39Q-56 -15 -30 -21L-14 -34Z",
    hat: "M-20 -126Q-12 -142 1 -137L24 -125Z",
    prop: "M0 -8L3 -32 12 -45 16 -29 9 -13Z",
    mark: "M-17 -102Q-7 -92 0 -96Q8 -92 17 -102L12 -88 -12 -88Z",
    kind: "cat",
  },
  lumi: {
    name: "Lumi",
    fur: "#eee7ed",
    shade: "#b7bad5",
    light: "#fff8f0",
    coat: "#6b76b5",
    trim: "#bce9ed",
    ears: "M-20 -120Q-42 -165 -25 -172Q-13 -168 -6 -128L7 -129Q8 -169 24 -168Q40 -157 21 -120Z",
    head: "M-34 -110Q-36 -133 0 -133Q36 -133 34 -110Q35 -86 0 -83Q-35 -86 -34 -110Z",
    tail: "M-23 -43Q-48 -53 -46 -32Q-43 -19 -20 -28Z",
    hat: "M-29 -126L-3 -155 8 -135 23 -144 32 -123Z",
    prop: "M0 -7L2 -47 9 -56 16 -47 9 -37 7 -7Z",
    mark: "M-15 -96Q0 -89 15 -96Q8 -81 0 -83Q-8 -81 -15 -96Z",
    kind: "rabbit",
  },
  volt: {
    name: "Volt",
    fur: "#b79a66",
    shade: "#654d51",
    light: "#efdfb0",
    coat: "#d79946",
    trim: "#fce2a0",
    ears: "M-34 -123L-20 -143 -8 -128 9 -129 22 -144 33 -122Z",
    head: "M-34 -117Q0 -145 34 -117L29 -95Q0 -76 -29 -95Z",
    tail: "M-23 -52L-52 -71 -45 -37 -31 -27Z",
    hat: "M-25 -133Q0 -147 25 -133L18 -124 -18 -124Z",
    prop: "M3 -9L1 -31 15 -48 22 -35 11 -31 17 -25 5 -12Z",
    mark: "M-8 -108L0 -96 8 -108 0 -103Z",
    kind: "owl",
  },
  pip: {
    name: "Pip",
    fur: "#e2a062",
    shade: "#9c584c",
    light: "#ffe3b0",
    coat: "#477d69",
    trim: "#e0d197",
    ears: "M-31 -109L-37 -145 -11 -125Q0 -130 11 -125L37 -145 31 -109Z",
    head: "M-35 -119Q0 -138 35 -119L25 -96 0 -82 -25 -96Z",
    tail: "M-18 -53Q-54 -85 -64 -57Q-65 -32 -37 -24L-20 -28Z",
    hat: "M-37 -128Q-13 -148 18 -135L33 -119Q0 -135 -37 -128Z",
    prop: "M2 -6L2 -43 17 -44 11 -36 17 -29 2 -28Z",
    mark: "M-31 -103L0 -89 31 -103 15 -85 -15 -85Z",
    kind: "fox",
  },
  moss: {
    name: "Moss",
    fur: "#e6d6af",
    shade: "#6a6454",
    light: "#fff1cf",
    coat: "#678c55",
    trim: "#e1df9b",
    ears: "M-32 -121Q-45 -145 -26 -148Q-12 -149 -9 -131L11 -130Q13 -151 29 -146Q46 -139 32 -121Z",
    head: "M-38 -113Q-37 -137 0 -137Q37 -137 38 -113Q38 -83 0 -82Q-38 -83 -38 -113Z",
    tail: "M-25 -37Q-43 -49 -43 -30L-26 -22Z",
    hat: "M-28 -134Q-13 -150 0 -141Q20 -163 32 -139L12 -129Z",
    prop: "M2 -7L-4 -33Q-14 -48 4 -47Q22 -48 16 -30L7 -7Z",
    mark: "M-23 -114Q-12 -127 -5 -112Q-4 -98 -17 -98Q-30 -101 -23 -114ZM23 -114Q12 -127 5 -112Q4 -98 17 -98Q30 -101 23 -114Z",
    kind: "panda",
  },
  nyx: {
    name: "Nyx",
    fur: "#b5b0db",
    shade: "#62678b",
    light: "#e6e2f8",
    coat: "#6d4d94",
    trim: "#f6d1a0",
    ears: "M-31 -108L-22 -143 -7 -125 7 -125 22 -143 31 -108Z",
    head: "M-33 -110Q-30 -137 0 -137Q30 -137 33 -110L23 -91Q0 -81 -23 -91Z",
    tail: "M-17 -42Q-58 -29 -44 -61Q-35 -81 -31 -51Z",
    hat: "M-32 -129L-6 -159 9 -144 20 -147 35 -130Z",
    prop: "M2 -8L4 -30Q-6 -51 16 -50Q5 -43 19 -36L9 -30 7 -8Z",
    mark: "M-19 -104Q0 -89 19 -104L9 -89 -9 -89Z",
    kind: "owl",
  },
  tansy: {
    name: "Tansy",
    fur: "#a8a8a0",
    shade: "#51576c",
    light: "#f7e4bd",
    coat: "#4d9d91",
    trim: "#e9cb88",
    ears: "M-33 -122Q-49 -143 -31 -148L-12 -133 12 -133 31 -148Q49 -143 33 -122Z",
    head: "M-37 -113Q0 -141 37 -113L25 -91 0 -82 -25 -91Z",
    tail: "M-23 -45Q-59 -81 -63 -50Q-65 -24 -36 -22L-22 -28Z",
    hat: "M-36 -128L-14 -145 25 -140 38 -123 2 -128Z",
    prop: "M2 -8L0 -26 11 -39 8 -47 17 -49 21 -41 15 -35Q30 -20 17 -14Z",
    mark: "M-33 -116L-6 -113 -4 -100 -25 -98ZM33 -116L6 -113 4 -100 25 -98Z",
    kind: "raccoon",
  },
  rook: {
    name: "Rook",
    fur: "#cbb887",
    shade: "#6f674e",
    light: "#ffeab0",
    coat: "#57728b",
    trim: "#e8bc68",
    ears: "M-25 -128L-30 -147 -22 -151 -12 -132M25 -128L30 -147 22 -151 12 -132",
    head: "M-35 -118L-20 -136 20 -136 35 -118 31 -98 16 -85 -16 -85 -31 -98Z",
    tail: "M-22 -55Q-50 -79 -47 -38L-20 -23Z",
    hat: "M-31 -132L-27 -141 28 -141 32 -132 12 -125Z",
    prop: "M0 -7L2 -28 13 -30 10 -45 19 -47 23 -38 19 -28 10 -24 7 -7Z",
    mark: "M-20 -104L-12 -91 12 -91 20 -104Z",
    kind: "beetle",
  },
};
export const rigIds = Object.freeze(Object.keys(models));
export const clips = Object.freeze({
  idle: [
    [0, 0, 0, 0, 0],
    [0.5, -2, 3, -3, 4],
    [1, 0, 0, 0, 0],
  ],
  aim: [
    [0, 0, -22, 8, 2],
    [1, 0, -22, 8, 2],
  ],
  entry: [
    [0, 5, 16, -14, 22],
    [0.6, -5, -16, 12, -10],
    [1, 0, 0, 0, 0],
  ],
  shoot: [
    [0, 0, -20, 8, 0],
    [0.18, 3, 34, -23, -15],
    [0.55, -2, -13, 6, 9],
    [1, 0, 0, 0, 0],
  ],
  match: [
    [0, 2, 6, -6, 0],
    [0.38, -9, -50, 34, 18],
    [0.78, 1, -10, 10, -6],
    [1, 0, 0, 0, 0],
  ],
  cast: [
    [0, 0, -10, 10, 0],
    [0.4, -8, -80, 65, 22],
    [0.75, -4, -45, 32, -15],
    [1, 0, 0, 0, 0],
  ],
  celebrate: [
    [0, 0, -10, 10, 0],
    [0.4, -10, -70, 65, 22],
    [0.8, -3, -30, 25, -8],
    [1, 0, 0, 0, 0],
  ],
  miss: [
    [0, 0, 0, 0, 0],
    [0.5, 3, 10, -10, -6],
    [1, 0, 0, 0, 0],
  ],
  defeat: [
    [0, 0, 0, 0, 0],
    [1, 8, 15, -15, -10],
  ],
  ready: [
    [0, -2, -18, 12, 10],
    [1, -2, -18, 12, 10],
  ],
});
export function rigPose(name, progress) {
  const c = clips[name] || clips.idle,
    t = Math.max(0, Math.min(1, progress || 0));
  let i = 1;
  while (i < c.length - 1 && t > c[i][0]) i++;
  const a = c[i - 1],
    b = c[i],
    f = (t - a[0]) / (b[0] - a[0] || 1),
    k = f * f * (3 - 2 * f);
  return a.slice(1).map((v, j) => v + (b[j + 1] - v) * k);
}
const paths = new Map();
function fill(c, d, f, stroke = "#403343", width = 2.2) {
  let p = paths.get(d);
  if (!p) {
    p = new Path2D(d);
    paths.set(d, p);
  }
  c.fillStyle = f;
  c.fill(p);
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.lineJoin = "round";
    c.lineCap = "round";
    c.stroke(p);
  }
}
const rad = Math.PI / 180;
function oval(c, x, y, rx, ry, color, stroke = null) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
  c.fillStyle = color;
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = 2;
    c.stroke();
  }
}
export function paintRig(
  c,
  id,
  x,
  y,
  now,
  state = {},
  reduced = false,
  aim = 180,
  costume = "classic"
) {
  const m = models[id];
  if (!m) return false;
  const name = reduced ? "idle" : state.name || "idle",
    p = reduced ? 0 : name === "idle" ? (now / 1500) % 1 : state.progress || 0,
    [lift, left, right, tail] = rigPose(name, p),
    ink = "#403343",
    cloak =
      {
        starlight: "#7773a9",
        sunburst: "#c97654",
        verdant: "#678f62",
        royal: "#ba924d",
        festival: "#b96f9d",
      }[costume] || m.coat;
  c.save();
  oval(c, x, y - 2, 28, 5, "#160d256e");
  c.translate(x, y + lift * 0.58);
  c.scale(0.64, 0.64);
  c.save();
  c.translate(-19, -39);
  c.rotate(tail * rad);
  c.translate(19, 39);
  fill(c, m.tail, m.shade);
  if (m.kind === "raccoon") {
    fill(c, "M-57 -59L-43 -46 -51 -35 -62 -45Z", m.light, null);
    fill(c, "M-41 -39L-31 -29 -37 -24 -49 -30Z", m.light, null);
  }
  c.restore();
  fill(c, "M-23 -47Q-30 -19 -29 -6L-11 -5 -5 -28 6 -28 12 -5 31 -5 25 -47Z", m.shade);
  fill(c, "M-26 -10Q-38 -5 -33 1L-9 1 -9 -10ZM10 -10L10 1 35 1Q39 -6 26 -11Z", m.light);
  fill(c, "M-24 -90Q0 -105 25 -90L38 -36Q12 -24 0 -39Q-13 -25 -38 -36Z", cloak);
  fill(c, "M-23 -90L0 -68 23 -90 18 -81 0 -62 -18 -81Z", m.trim, null);
  for (const side of [-1, 1]) {
    c.save();
    c.translate(side * 22, -83);
    const cheer = {
      ember: [-35, 0],
      lumi: [-17, 17],
      volt: [0, 42],
      pip: [-40, -18],
      moss: [-6, 6],
      nyx: [21, 35],
      tansy: [-33, 33],
      rook: [-22, -17],
    };
    const flourish =
      name === "celebrate" ? (cheer[id]?.[side < 0 ? 0 : 1] || 0) * Math.sin(Math.PI * p) : 0;
    c.rotate(
      ((side < 0 ? left : right) + flourish) * rad + (name === "aim" ? (aim - 180) * 0.001 : 0)
    );
    c.scale(side, 1);
    fill(c, "M-7 -5Q15 -10 19 13L14 32Q1 35 -5 22Z", cloak);
    oval(c, 10, 26, 9, 9, m.fur, ink);
    if (side === 1) {
      c.translate(10, 25);
      fill(c, m.prop, m.trim);
      oval(c, 10, -39, 6, 6, m.light, ink);
    }
    c.restore();
  }
  fill(c, m.ears, m.shade);
  fill(c, m.head, m.fur);
  fill(c, m.mark, m.kind === "panda" || m.kind === "raccoon" ? m.shade : m.light, null);
  fill(c, m.hat, cloak);
  fill(c, "M-17 -128Q0 -132 17 -128L16 -124 -16 -124Z", m.trim, null);
  const smiling = name === "celebrate" && p > 0.2 && p < 0.88;
  const blink = !reduced && name === "idle" && now % 3500 > 3350;
  for (const side of [-1, 1]) {
    if (smiling && (id !== "pip" || side === 1)) {
      c.beginPath();
      c.arc(side * 13, -109, 4.6, Math.PI, 2 * Math.PI);
      c.strokeStyle = ink;
      c.lineWidth = 2.7;
      c.stroke();
      continue;
    }
    oval(c, side * 13, -111, 4.2, blink ? 1.1 : 5.3, ink);
    if (!blink) oval(c, side * 13 - 1, -113, 1.3, 1.4, "#fff8e7");
  }
  oval(c, 0, -99, 4, 3, ink);
  c.beginPath();
  c.moveTo(-6, -94);
  c.quadraticCurveTo(0, name === "celebrate" ? -86 : -91, 6, -94);
  c.strokeStyle = ink;
  c.lineWidth = 2;
  c.stroke();
  oval(c, -24, -100, 4, 2, "#d58d83");
  oval(c, 24, -100, 4, 2, "#d58d83");
  fill(c, "M-10 -72L0 -80 10 -72 0 -64Z", m.trim);
  c.restore();
  return true;
}
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
export function portraitSVG(id) {
  const m = models[id];
  if (!m) return "";
  const p = (d, f) =>
    '<path d="' +
    d +
    '" fill="' +
    f +
    '" stroke="#403343" stroke-width="2.5" stroke-linejoin="round"/>';
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="-58 -176 116 116"><rect x="-58" y="-176" width="116" height="116" rx="14" fill="#312842"/><circle cy="-115" r="51" fill="' +
    m.coat +
    '" opacity=".55"/>' +
    p("M-30 -91Q0 -104 30 -91L43 -60 -43 -60Z", m.coat) +
    p(m.ears, m.shade) +
    p(m.head, m.fur) +
    p(m.mark, m.kind === "panda" || m.kind === "raccoon" ? m.shade : m.light) +
    p(m.hat, m.coat) +
    '<path d="M-17 -128Q0 -132 17 -128" stroke="' +
    m.trim +
    '" stroke-width="4" fill="none"/><g fill="#403343"><ellipse cx="-13" cy="-111" rx="4" ry="5"/><ellipse cx="13" cy="-111" rx="4" ry="5"/><ellipse cy="-99" rx="4" ry="3"/></g><path d="M-6 -94Q0 -89 6 -94" stroke="#403343" stroke-width="2" fill="none"/><title>' +
    esc(m.name) +
    "</title></svg>"
  );
}
export function rigPortrait(id) {
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(portraitSVG(id));
}

export function fullSVG(id) {
  const m = models[id];
  if (!m) return "";
  const p = (d, f) =>
    '<path d="' +
    d +
    '" fill="' +
    f +
    '" stroke="#403343" stroke-width="2.2" stroke-linejoin="round"/>';
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="220" height="320" viewBox="-75 -180 150 190"><ellipse cy="2" rx="42" ry="5" fill="#1a132b" opacity=".3"/>' +
    p(m.tail, m.shade) +
    p("M-23 -47Q-30 -19 -29 -6L-11 -5 -5 -28 6 -28 12 -5 31 -5 25 -47Z", m.shade) +
    p("M-26 -10Q-38 -5 -33 1L-9 1 -9 -10ZM10 -10L10 1 35 1Q39 -6 26 -11Z", m.light) +
    p("M-24 -90Q0 -105 25 -90L38 -36Q12 -24 0 -39Q-13 -25 -38 -36Z", m.coat) +
    p("M-23 -90L0 -68 23 -90 18 -81 0 -62 -18 -81Z", m.trim) +
    p("M-25 -88Q-46 -89 -45 -59L-34 -52 -20 -66Z", m.coat) +
    p("M25 -88Q46 -89 45 -59L34 -52 20 -66Z", m.coat) +
    '<g transform="translate(39 -55)">' +
    p(m.prop, m.trim) +
    "</g>" +
    p(m.ears, m.shade) +
    p(m.head, m.fur) +
    p(m.mark, m.kind === "panda" || m.kind === "raccoon" ? m.shade : m.light) +
    p(m.hat, m.coat) +
    '<path d="M-17 -128Q0 -132 17 -128" stroke="' +
    m.trim +
    '" stroke-width="4" fill="none"/><g fill="#403343"><ellipse cx="-13" cy="-111" rx="4" ry="5"/><ellipse cx="13" cy="-111" rx="4" ry="5"/><ellipse cy="-99" rx="4" ry="3"/></g><path d="M-6 -94Q0 -89 6 -94" stroke="#403343" stroke-width="2" fill="none"/><path d="M-10 -72L0 -80 10 -72 0 -64Z" fill="' +
    m.trim +
    '"/><title>' +
    esc(m.name) +
    "</title></svg>"
  );
}
export function rigFull(id) {
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(fullSVG(id));
}

// A single studio-drawn camp banner, using the same eight character model sheets.
export function rigParty() {
  const cast = rigIds
    .map((id, i) => {
      const inner = fullSVG(id)
        .replace(/^<svg[^>]*>/, "")
        .replace(/<\/svg>$/, "");
      return (
        '<g transform="translate(' +
        (92 + i * 145) +
        " " +
        (443 - (i % 2) * 32) +
        ') scale(1.25)">' +
        inner +
        "</g>"
      );
    })
    .join("");
  const stars = Array.from({ length: 15 }, (_, i) => {
    const x = 42 + ((i * 83) % 1120),
      y = 31 + ((i * 37) % 199),
      r = 3 + (i % 4);
    return (
      '<path d="M' +
      x +
      " " +
      (y - r) +
      "l" +
      r * 0.35 +
      " " +
      r * 0.65 +
      " " +
      r * 0.65 +
      " " +
      r * 0.35 +
      " -" +
      r * 0.65 +
      " " +
      r * 0.35 +
      " -" +
      r * 0.35 +
      " " +
      r * 0.65 +
      " -" +
      r * 0.35 +
      " -" +
      r * 0.65 +
      " -" +
      r * 0.65 +
      " -" +
      r * 0.35 +
      " " +
      r * 0.65 +
      " -" +
      r * 0.35 +
      'Z" fill="#ead2a0" opacity=".6"/>'
    );
  }).join("");
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="540" viewBox="0 0 1200 540"><defs><linearGradient id="night" x2=".4" y2="1"><stop stop-color="#564b68"/><stop offset=".6" stop-color="#3f4259"/><stop offset="1" stop-color="#27283d"/></linearGradient><radialGradient id="dawn"><stop stop-color="#a99682" stop-opacity=".6"/><stop offset="1" stop-color="#6e6372" stop-opacity="0"/></radialGradient></defs><rect width="1200" height="540" rx="32" fill="url(#night)"/><ellipse cx="600" cy="282" rx="540" ry="240" fill="url(#dawn)"/><path d="M0 434Q140 382 285 434T570 434T855 434T1200 434V540H0Z" fill="#52665e" opacity=".6"/><path d="M0 478Q190 438 360 474T740 474T1200 470V540H0Z" fill="#354b4b"/><path d="M12 230Q82 166 118 45M1188 230Q1118 166 1082 45" fill="none" stroke="#bda57c" stroke-width="3" opacity=".8"/>' +
    stars +
    '<text x="600" y="100" font-family="Georgia,serif" text-anchor="middle" font-size="75" font-weight="bold" letter-spacing="3" fill="#f9e3ac" stroke="#302941" stroke-width="1.8">POP LEGENDS</text><path d="M360 129H840" stroke="#d5b882" stroke-width="2"/><text x="600" y="164" font-family="Georgia,serif" text-anchor="middle" font-size="26" fill="#e5d2ba">Eight little heroes. A world of magic.</text>' +
    cast +
    "</svg>";
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}
