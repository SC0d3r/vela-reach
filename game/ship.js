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
  for (let i = 0; i < 4; i += 1) {
    const y = -34 + i * 22;
    const a = 0.025 + (i % 2) * 0.012;
    const len = 170 + (i % 3) * 40;
    const grad = ctx.createLinearGradient(-160, y, -160 - len, y);
    grad.addColorStop(0, `rgba(111,242,255,${a})`);
    grad.addColorStop(1, "rgba(111,242,255,0)");
    ctx.strokeStyle = grad;
    ctx.lineWidth = 1 + (i % 2);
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
  const halo = ctx.createRadialGradient(-196, 0, 4, -196, 0, 120);
  halo.addColorStop(0, "rgba(255,211,140,0.12)");
  halo.addColorStop(0.45, "rgba(255,179,71,0.05)");
  halo.addColorStop(1, "rgba(255,179,71,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(-196, 0, 120, 0, Math.PI * 2);
  ctx.fill();
  for (const side of [-1, 1]) {
    flame(ctx, -188, side * 21, 190, 30, "#ffb347", 0.22);
    flame(ctx, -188, side * 21, 138, 20, "#ffd27a", 0.34);
    flame(ctx, -188, side * 21, 88, 10, "#ffe9c4", 0.42);
  }
  const core = ctx.createRadialGradient(-184, 0, 2, -184, 0, 32);
  core.addColorStop(0, "rgba(255,233,196,0.40)");
  core.addColorStop(0.4, "rgba(255,179,71,0.20)");
  core.addColorStop(1, "rgba(255,138,61,0)");
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(-184, 0, 32, 0, Math.PI * 2);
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
      ctx.fillStyle = `rgba(158,230,255,${0.14 * pulse * (1 - i / 5)})`;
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
    ctx.fillStyle = side < 0 ? "#5b6a80" : "#445268";
    ctx.strokeStyle = "#02040a";
    ctx.lineWidth = 2;
    ctx.fill(path);
    ctx.stroke(path);
    ctx.strokeStyle = side < 0 ? "#ffe9c4" : "rgba(255,233,196,0.34)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(26, side * 24);
    ctx.lineTo(86, side * 62);
    ctx.lineTo(110, side * 70);
    ctx.stroke();
    ctx.fillStyle = side < 0 ? "#6ff2ff" : "#ffb347";
    ctx.beginPath();
    ctx.arc(110, side * 70, 2.2, 0, Math.PI * 2);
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
  ctx.fillStyle = "#4d5b70";
  ctx.strokeStyle = "#02040a";
  ctx.lineWidth = 2;
  ctx.fill(finPath);
  ctx.stroke(finPath);
  ctx.strokeStyle = "#ffe9c4";
  ctx.lineWidth = 1.5;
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
  ctx.fillStyle = "#37445a";
  ctx.strokeStyle = "#02040a";
  ctx.lineWidth = 2;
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

  ctx.fillStyle = "#9aa8bb";
  ctx.strokeStyle = "#02040a";
  ctx.lineWidth = 2;
  ctx.lineJoin = "round";
  ctx.fill(body);
  ctx.stroke(body);

  ctx.save();
  ctx.clip(body);
  ctx.fillStyle = "#5d6b80";
  ctx.fillRect(-170, 8, 350, 26);
  ctx.fillStyle = "#c7d2df";
  ctx.fillRect(-150, -30, 300, 14);
  ctx.restore();

  ctx.strokeStyle = "#ffe9c4";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(160, -2);
  ctx.bezierCurveTo(136, -9, 104, -16, 66, -21);
  ctx.stroke();

  ctx.strokeStyle = "#ffb347";
  ctx.lineWidth = 1.5;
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

  ctx.strokeStyle = "rgba(8,12,22,0.45)";
  ctx.lineWidth = 1;
  for (const x of [44, -18, -82]) {
    ctx.beginPath();
    ctx.moveTo(x, -26);
    ctx.lineTo(x - 8, 26);
    ctx.stroke();
  }
}

function cockpit(ctx) {
  const glass = new Path2D();
  glass.moveTo(74, -12);
  glass.bezierCurveTo(90, -19, 108, -11, 117, 0);
  glass.bezierCurveTo(108, 11, 90, 19, 74, 12);
  glass.bezierCurveTo(66, 4, 66, -4, 74, -12);
  glass.closePath();
  ctx.fillStyle = "#2f9fb4";
  ctx.strokeStyle = "#02040a";
  ctx.lineWidth = 2;
  ctx.fill(glass);
  ctx.stroke(glass);
  ctx.fillStyle = "rgba(111,242,255,0.55)";
  ctx.beginPath();
  ctx.ellipse(94, -2, 16, 6, -0.12, 0, Math.PI * 2);
  ctx.fill();
}

function engines(ctx) {
  for (const side of [-1, 1]) {
    const y = side * 21;
    ctx.fillStyle = "#26313f";
    ctx.strokeStyle = "#02040a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-190, y - 10, 28, 20, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffb347";
    ctx.beginPath();
    ctx.roundRect(-187, y - 6, 8, 12, 3);
    ctx.fill();
    ctx.fillStyle = "#ffe9c4";
    ctx.beginPath();
    ctx.arc(-184, y, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }
}
