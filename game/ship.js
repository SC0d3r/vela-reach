let pose = { thrust: 0.75, time: 0, rcs: 1 };

export function setShipPose(next) {
  pose = { ...pose, ...next };
}

function flame(ctx, x, y, len, width, color, alpha) {
  const wobble = 0.92 + Math.sin(pose.time * 11 + y) * 0.06 + Math.sin(pose.time * 23) * 0.03;
  const l = len * wobble * (0.7 + pose.thrust * 0.3);
  ctx.beginPath();
  ctx.moveTo(x, y - width / 2);
  ctx.bezierCurveTo(x - l * 0.34, y - width * 0.72, x - l * 0.72, y - width * 0.24, x - l, y);
  ctx.bezierCurveTo(x - l * 0.72, y + width * 0.24, x - l * 0.34, y + width * 0.72, x, y + width / 2);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  ctx.fill();
  ctx.globalAlpha = 1;
}

function trail(ctx) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 5; i += 1) {
    const y = -42 + i * 21;
    const a = 0.035 + (i % 2) * 0.018;
    const len = 190 + (i % 3) * 52;
    const grad = ctx.createLinearGradient(-160, y, -160 - len, y);
    grad.addColorStop(0, `rgba(111,242,255,${a})`);
    grad.addColorStop(1, "rgba(111,242,255,0)");
    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.2 + (i % 2);
    ctx.beginPath();
    ctx.moveTo(-158, y);
    ctx.lineTo(-158 - len, y + Math.sin(pose.time * 3 + i) * 4);
    ctx.stroke();
  }
  ctx.restore();
}

function plume(ctx) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const halo = ctx.createRadialGradient(-205, 0, 4, -205, 0, 130);
  halo.addColorStop(0, "rgba(255,244,204,0.26)");
  halo.addColorStop(0.45, "rgba(255,179,71,0.12)");
  halo.addColorStop(1, "rgba(255,179,71,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(-205, 0, 130, 0, Math.PI * 2);
  ctx.fill();
  for (const side of [-1, 1]) {
    flame(ctx, -188, side * 21, 218, 34, "#fff4cc", 0.14);
    flame(ctx, -188, side * 21, 158, 23, "#ffd27a", 0.50);
    flame(ctx, -188, side * 21, 104, 12, "#ffb347", 0.90);
    flame(ctx, -188, side * 21, 52, 5, "#ffffff", 0.92);
  }
  const core = ctx.createRadialGradient(-184, 0, 2, -184, 0, 38);
  core.addColorStop(0, "rgba(255,255,235,0.9)");
  core.addColorStop(0.35, "rgba(255,210,122,0.5)");
  core.addColorStop(1, "rgba(255,138,61,0)");
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(-184, 0, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function rcs(ctx) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const puffs = [
    [112, -72, 1.0],
    [112, 72, -1.0],
    [-150, -36, 0.7],
    [-150, 36, -0.7],
  ];
  puffs.forEach(([x, y, dir], index) => {
    const pulse = 0.45 + 0.55 * Math.abs(Math.sin(pose.time * 7 + index * 1.7));
    for (let i = 0; i < 4; i += 1) {
      const spread = (i - 1.5) * 5;
      const drift = 10 + i * 7;
      ctx.fillStyle = `rgba(200,245,255,${0.16 * pulse * (1 - i / 5)})`;
      ctx.beginPath();
      ctx.arc(x + dir * 5 + spread * 0.3, y + dir * drift + spread, 2.2 + i * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  ctx.restore();
}

function wings(ctx) {
  const wing = new Path2D();
  wing.moveTo(26, -24);
  wing.lineTo(86, -62);
  wing.lineTo(110, -70);
  wing.lineTo(114, -57);
  wing.lineTo(62, -34);
  wing.lineTo(12, -30);
  wing.closePath();

  const wingLow = new Path2D();
  wingLow.moveTo(26, 24);
  wingLow.lineTo(86, 62);
  wingLow.lineTo(110, 70);
  wingLow.lineTo(114, 57);
  wingLow.lineTo(62, 34);
  wingLow.lineTo(12, 30);
  wingLow.closePath();

  for (const [path, side] of [[wing, -1], [wingLow, 1]]) {
    const grad = ctx.createLinearGradient(0, side * 20, 0, side * 72);
    grad.addColorStop(0, "#7f90a6");
    grad.addColorStop(0.55, "#435267");
    grad.addColorStop(1, "#1b2433");
    ctx.fillStyle = grad;
    ctx.strokeStyle = "#02040a";
    ctx.lineWidth = 4;
    ctx.lineJoin = "round";
    ctx.fill(path);
    ctx.stroke(path);
    ctx.strokeStyle = "rgba(255,179,71,0.82)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(26, side * 24);
    ctx.lineTo(86, side * 62);
    ctx.lineTo(110, side * 70);
    ctx.stroke();
    ctx.strokeStyle = "rgba(216,222,233,0.28)";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(36, side * 27);
    ctx.lineTo(78, side * 54);
    ctx.stroke();
    ctx.fillStyle = side < 0 ? "rgba(111,242,255,0.9)" : "rgba(255,90,90,0.8)";
    ctx.beginPath();
    ctx.arc(110, side * 70, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function fin(ctx) {
  const finPath = new Path2D();
  finPath.moveTo(-32, -26);
  finPath.lineTo(-56, -54);
  finPath.lineTo(-88, -65);
  finPath.lineTo(-98, -60);
  finPath.lineTo(-70, -26);
  finPath.closePath();
  const grad = ctx.createLinearGradient(-90, -65, -40, -26);
  grad.addColorStop(0, "#8ea0b7");
  grad.addColorStop(0.5, "#3a485d");
  grad.addColorStop(1, "#1a2230");
  ctx.fillStyle = grad;
  ctx.strokeStyle = "#02040a";
  ctx.lineWidth = 4;
  ctx.lineJoin = "round";
  ctx.fill(finPath);
  ctx.stroke(finPath);
  ctx.strokeStyle = "rgba(255,179,71,0.8)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-56, -54);
  ctx.lineTo(-88, -65);
  ctx.stroke();

  const finLow = new Path2D();
  finLow.moveTo(-58, 26);
  finLow.lineTo(-80, 44);
  finLow.lineTo(-98, 46);
  finLow.lineTo(-86, 26);
  finLow.closePath();
  ctx.fillStyle = "#273346";
  ctx.strokeStyle = "#02040a";
  ctx.lineWidth = 3;
  ctx.fill(finLow);
  ctx.stroke(finLow);
}

function hull(ctx) {
  const body = new Path2D();
  body.moveTo(172, 0);
  body.bezierCurveTo(150, -8, 118, -16, 78, -22);
  body.lineTo(18, -30);
  body.lineTo(-52, -30);
  body.lineTo(-112, -22);
  body.lineTo(-150, -16);
  body.lineTo(-166, -10);
  body.lineTo(-166, 10);
  body.lineTo(-150, 16);
  body.lineTo(-112, 22);
  body.lineTo(-52, 30);
  body.lineTo(18, 30);
  body.bezierCurveTo(78, 22, 150, 8, 172, 0);
  body.closePath();

  const grad = ctx.createLinearGradient(0, -30, 0, 30);
  grad.addColorStop(0, "#f4f8fb");
  grad.addColorStop(0.28, "#c7d3e1");
  grad.addColorStop(0.55, "#8798ad");
  grad.addColorStop(0.82, "#48566b");
  grad.addColorStop(1, "#26303f");
  ctx.fillStyle = grad;
  ctx.strokeStyle = "#02040a";
  ctx.lineWidth = 4.5;
  ctx.lineJoin = "round";
  ctx.fill(body);
  ctx.stroke(body);

  ctx.save();
  ctx.clip(body);
  const shade = ctx.createLinearGradient(0, -4, 0, 30);
  shade.addColorStop(0, "rgba(5,7,15,0)");
  shade.addColorStop(1, "rgba(5,7,15,0.72)");
  ctx.fillStyle = shade;
  ctx.fillRect(-170, -2, 345, 36);
  const sheen = ctx.createLinearGradient(0, -30, 0, 2);
  sheen.addColorStop(0, "rgba(255,255,255,0.55)");
  sheen.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(-150, -30, 310, 28);
  ctx.restore();

  ctx.strokeStyle = "rgba(255,255,255,0.78)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(164, -1);
  ctx.bezierCurveTo(138, -8, 104, -15, 66, -20);
  ctx.stroke();

  ctx.strokeStyle = "rgba(255,179,71,0.72)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(148, -4);
  ctx.lineTo(92, -16);
  ctx.lineTo(34, -24);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(146, 5);
  ctx.lineTo(76, 18);
  ctx.lineTo(6, 24);
  ctx.stroke();

  ctx.strokeStyle = "rgba(8,12,22,0.55)";
  ctx.lineWidth = 1.2;
  for (const x of [44, -18, -82]) {
    ctx.beginPath();
    ctx.moveTo(x, -26);
    ctx.lineTo(x - 8, 26);
    ctx.stroke();
  }

  ctx.strokeStyle = "rgba(255,179,71,0.9)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(124, -8);
  ctx.lineTo(106, -11);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(124, 8);
  ctx.lineTo(106, 11);
  ctx.stroke();
}

function cockpit(ctx) {
  const glass = new Path2D();
  glass.moveTo(74, -12);
  glass.bezierCurveTo(90, -19, 108, -11, 117, 0);
  glass.bezierCurveTo(108, 11, 90, 19, 74, 12);
  glass.bezierCurveTo(66, 4, 66, -4, 74, -12);
  glass.closePath();
  const grad = ctx.createLinearGradient(76, -14, 112, 12);
  grad.addColorStop(0, "#e8ffff");
  grad.addColorStop(0.35, "#8ff4ff");
  grad.addColorStop(0.7, "#2aa7c9");
  grad.addColorStop(1, "#0b3a52");
  ctx.fillStyle = grad;
  ctx.strokeStyle = "#02070c";
  ctx.lineWidth = 3;
  ctx.fill(glass);
  ctx.stroke(glass);
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(82, -6);
  ctx.lineTo(104, -2);
  ctx.stroke();
  ctx.fillStyle = "rgba(111,242,255,0.22)";
  ctx.beginPath();
  ctx.ellipse(96, 2, 20, 8, -0.1, 0, Math.PI * 2);
  ctx.fill();
}

function engines(ctx) {
  for (const side of [-1, 1]) {
    const y = side * 21;
    ctx.fillStyle = "#111926";
    ctx.strokeStyle = "#02040a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-190, y - 10, 28, 20, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(255,179,71,0.9)";
    ctx.beginPath();
    ctx.roundRect(-187, y - 6, 8, 12, 3);
    ctx.fill();
    ctx.fillStyle = "rgba(255,244,204,0.95)";
    ctx.beginPath();
    ctx.arc(-184, y, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,179,71,0.7)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-190, y - 10);
    ctx.lineTo(-162, y - 9);
    ctx.stroke();
  }
}

export function drawShip(ctx) {
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  trail(ctx);
  rcs(ctx);
  plume(ctx);
  wings(ctx);
  fin(ctx);
  hull(ctx);
  cockpit(ctx);
  engines(ctx);
  ctx.restore();
}
