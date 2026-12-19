// Visual timings never enter the simulation or the next-shot lock.
export function magnitude(n) {
  return [3, 5, 9, 15, 25, 40].filter((size) => n >= size).length;
}
export function shockwave(c, hit, elapsed) {
  if (!hit || !hit.tier || elapsed < 0) return;
  const tier = hit.tier,
    t = elapsed / (185 + 52 * tier);
  if (t >= 1) return;
  c.save();
  c.translate(hit.x, hit.y);
  c.globalCompositeOperation = "lighter";
  const distance = (19 + tier * 19) * (1 - (1 - t) ** 3);
  c.globalAlpha = (1 - t) ** 2 * 0.72;
  c.strokeStyle = tier >= 5 ? "#ffbd52" : "#86edff";
  c.lineWidth = 1 + tier * 0.65;
  c.beginPath();
  c.ellipse(0, 0, distance, distance * (0.55 + 0.45 * t), 0, 0, Math.PI * 2);
  c.stroke();
  if (tier >= 3) {
    c.fillStyle = "#ffecab";
    for (let i = 0; i < tier * 4; i++) {
      c.rotate(2.4);
      const d = distance * (0.7 + (i % 5) * 0.11);
      c.beginPath();
      c.moveTo(d, 0);
      c.lineTo(d - 6 - tier, 1.6);
      c.lineTo(d - 3, -1.6);
      c.fill();
    }
  }
  c.restore();
}
export function momentumArc(c, x, y, n, time) {
  if (!n) return;
  c.save();
  c.translate(x, y);
  c.lineCap = "round";
  const ink = n === 10 ? "#ff8654" : n >= 7 ? "#ffc450" : n >= 5 ? "#69fbee" : "#99cfff";
  for (let i = 0; i < 10; i++) {
    const a = Math.PI + 0.055 + i * 0.306;
    c.strokeStyle = i < n ? ink : "#7685a580";
    c.lineWidth = i < n ? 3.6 : 2;
    c.beginPath();
    c.arc(0, 0, 39, a, a + 0.218);
    c.stroke();
  }
  if (n >= 3) {
    c.globalAlpha = 0.26 + 0.1 * Math.cos(time / 155);
    c.strokeStyle = ink;
    c.lineWidth = n === 10 ? 9 : 5;
    c.beginPath();
    c.arc(0, 0, 35, Math.PI, Math.PI * 2);
    c.stroke();
  }
  c.restore();
}

// Fly beyond the canvas to the actual gold counter, independent of screen size.
export function collectGold(canvas, counter, coins, scale) {
  if (!coins.length || !counter.animate) return;
  const box = canvas.getBoundingClientRect(),
    to = counter.getBoundingClientRect();
  const endX = to.left + to.width / 2,
    endY = to.top + to.height / 2;
  for (const [i, p] of coins.entries()) {
    const node = document.createElement("i");
    node.className = "finish-coin";
    node.setAttribute("aria-hidden", "true");
    const x = box.left + (box.width * p.x) / 360,
      y = box.top + (box.height * p.y) / 620;
    const at = (x, y, s) =>
      "translate(" + x + "px," + y + "px) translate(-50%,-50%) scale(" + s + ")";
    document.body.append(node);
    const anim = node.animate(
      [
        { transform: at(x, y, 0.65), opacity: 0 },
        { transform: at(x, y, 1.15), opacity: 1, offset: 0.23 },
        { transform: at((x + endX) / 2 - 22, (y + endY) / 2 - 24, 0.9), opacity: 1, offset: 0.65 },
        { transform: at(endX, endY, 0.3), opacity: 0 },
      ],
      { delay: (75 + i * 30) * scale, duration: 505 * scale, fill: "both", easing: "ease-in-out" }
    );
    anim.onfinish = anim.oncancel = () => node.remove();
  }
  counter.animate(
    [{ color: "#fff" }, { color: "#ffcd45", transform: "scale(1.22)" }, { transform: "scale(1)" }],
    { delay: 450 * scale, duration: 440 * scale }
  );
}
