import { SITES, GATE, HAVEN, HAZARDS, siteById, jumpCost } from "./sites.js";
import { findsAt } from "./discoveries.js";
import { drawShip, setShipPose } from "./ship.js";
import { CANVAS, FONT_COND } from "./config.js";

export function drawSystem(ctx) {
  const state = current;
  if (!state) return;
  ctx.save();
  ctx.clearRect(0, 0, CANVAS.w, CANVAS.h);
  if (state.mode === "scan" && state.focus) {
    drawScanScene(ctx, state);
    ctx.restore();
    return;
  }
  if (state.mode === "gate" || state.mode === "gateApproach"
    || (state.mode === "win" && state.gateView)) {
    drawGateScene(ctx, state);
    ctx.restore();
    return;
  }
  if (state.mode === "cover") {
    drawCoverScene(ctx, state);
    ctx.restore();
    return;
  }
  drawBackground(ctx);
  drawStars(ctx, state.seed || 1);
  drawBackgroundPlanet(ctx);
  drawOrbits(ctx);
  if (state.mode === "title") {
    for (const site of SITES) drawSite(ctx, site, state);
    drawGate(ctx, GATE, state);
    drawHaven(ctx, HAVEN);
    drawVignette(ctx);
    ctx.restore();
    return;
  }
  drawRouteHistory(ctx, state);
  drawRoutes(ctx, state);
  for (const site of SITES) {
    if (site.feature === "comet") drawCometTail(ctx, site);
    drawSite(ctx, site, state);
    drawChartedRing(ctx, site, state);
  }
  drawGate(ctx, GATE, state);
  drawHaven(ctx, HAVEN);
  drawRange(ctx, state);
  drawScanBeam(ctx, state);
  drawVignette(ctx);
  drawShipLayer(ctx, state);
  drawLabels(ctx, state);
  ctx.restore();
}

let current = null;
let clock = 0;
let labelHits = [];
const starCache = new Map();

function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildStars(seed) {
  const key = String(seed);
  if (starCache.has(key)) return starCache.get(key);
  const rng = makeRng(seed * 977 + 41);
  const layers = [
    { count: 168, rMin: 0.35, rMax: 0.9, aMin: 0.18, aMax: 0.48 },
    { count: 86, rMin: 0.7, rMax: 1.35, aMin: 0.32, aMax: 0.68 },
    { count: 46, rMin: 1.2, rMax: 2.1, aMin: 0.55, aMax: 0.95 },
  ].map((layer) => {
    const stars = [];
    for (let i = 0; i < layer.count; i += 1) {
      stars.push({
        x: rng() * CANVAS.w,
        y: rng() * CANVAS.h,
        r: layer.rMin + rng() * (layer.rMax - layer.rMin),
        a: layer.aMin + rng() * (layer.aMax - layer.aMin),
        warm: rng() > 0.86,
      });
    }
    return stars;
  });
  const bright = [
    [112, 96, 26], [356, 168, 18], [540, 74, 22], [714, 642, 20],
    [936, 118, 30], [1192, 318, 24], [262, 690, 18], [1092, 724, 16],
  ].map(([x, y, flare]) => ({ x, y, flare }));
  const cache = { layers, bright };
  starCache.set(key, cache);
  return cache;
}

function drawBackground(ctx) {
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS.h);
  sky.addColorStop(0, "#05070f");
  sky.addColorStop(0.45, "#091022");
  sky.addColorStop(0.78, "#070c18");
  sky.addColorStop(1, "#04060c");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS.w, CANVAS.h);

  const nebula = (x, y, rx, ry, color, alpha) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, color.replace("ALPHA", String(alpha)));
    g.addColorStop(0.45, color.replace("ALPHA", String(alpha * 0.45)));
    g.addColorStop(1, color.replace("ALPHA", "0"));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  nebula(214, 190, 390, 290, "rgba(96,72,190,ALPHA)", 0.10);
  nebula(1046, 612, 440, 300, "rgba(24,132,150,ALPHA)", 0.075);
  nebula(636, 88, 330, 240, "rgba(44,96,188,ALPHA)", 0.07);

  const sun = ctx.createRadialGradient(-52, 462, 12, -52, 462, 470);
  sun.addColorStop(0, "rgba(190,235,255,0.22)");
  sun.addColorStop(0.22, "rgba(120,190,255,0.10)");
  sun.addColorStop(0.6, "rgba(60,110,200,0.035)");
  sun.addColorStop(1, "rgba(20,40,90,0)");
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, 640, CANVAS.h);
  const core = ctx.createRadialGradient(-18, 462, 2, -18, 462, 62);
  core.addColorStop(0, "rgba(240,252,255,0.55)");
  core.addColorStop(0.35, "rgba(160,224,255,0.18)");
  core.addColorStop(1, "rgba(120,190,255,0)");
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(-18, 462, 62, 0, Math.PI * 2);
  ctx.fill();
}

function drawStars(ctx, seed) {
  const { layers, bright } = buildStars(seed);
  for (const layer of layers) {
    for (const star of layer) {
      ctx.fillStyle = star.warm
        ? `rgba(255,226,190,${star.a})`
        : `rgba(206,232,255,${star.a})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (const star of bright) {
    const glow = ctx.createRadialGradient(star.x, star.y, 0, star.x, star.y, star.flare);
    glow.addColorStop(0, "rgba(230,250,255,0.9)");
    glow.addColorStop(0.15, "rgba(150,220,255,0.30)");
    glow.addColorStop(1, "rgba(100,180,255,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.flare, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(200,240,255,0.32)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(star.x - star.flare, star.y);
    ctx.lineTo(star.x + star.flare, star.y);
    ctx.moveTo(star.x, star.y - star.flare * 0.8);
    ctx.lineTo(star.x, star.y + star.flare * 0.8);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    ctx.beginPath();
    ctx.arc(star.x, star.y, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBackgroundPlanet(ctx) {
  const cx = 1008;
  const cy = 8;
  const r = 178;
  const tilt = -0.34;
  ctx.save();
  ctx.translate(cx, cy);

  const ringBack = (rx, ry, width, alpha) => {
    ctx.save();
    ctx.rotate(tilt);
    ctx.strokeStyle = `rgba(154,208,255,${alpha})`;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };
  ringBack(r * 2.28, r * 0.62, 9, 0.10);
  ringBack(r * 1.86, r * 0.52, 4, 0.14);
  ringBack(r * 2.52, r * 0.68, 2, 0.07);

  const body = ctx.createRadialGradient(-r * 0.42, -r * 0.38, r * 0.08, 0, 0, r * 1.05);
  body.addColorStop(0, "#31445f");
  body.addColorStop(0.42, "#1b2740");
  body.addColorStop(0.78, "#0d1425");
  body.addColorStop(1, "#060a14");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.clip();
  for (let i = 0; i < 5; i += 1) {
    ctx.fillStyle = `rgba(130,180,230,${0.022 + i * 0.006})`;
    ctx.fillRect(-r, -r * 0.5 + i * r * 0.22, r * 2, r * 0.075);
  }
  const shade = ctx.createLinearGradient(-r, 0, r, 0);
  shade.addColorStop(0, "rgba(2,4,10,0)");
  shade.addColorStop(0.5, "rgba(2,4,10,0.10)");
  shade.addColorStop(1, "rgba(2,4,10,0.62)");
  ctx.fillStyle = shade;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.restore();

  ctx.strokeStyle = "rgba(111,242,255,0.16)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, r + 1, Math.PI * 0.72, Math.PI * 1.5);
  ctx.stroke();

  const ringFront = (rx, ry, width, alpha) => {
    ctx.save();
    ctx.rotate(tilt);
    ctx.strokeStyle = `rgba(174,218,255,${alpha})`;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI);
    ctx.stroke();
    ctx.restore();
  };
  ringFront(r * 2.28, r * 0.62, 9, 0.13);
  ringFront(r * 1.86, r * 0.52, 4, 0.18);
  ringFront(r * 2.52, r * 0.68, 2, 0.08);
  ctx.restore();
}

function drawOrbits(ctx) {
  ctx.save();
  ctx.strokeStyle = "rgba(111,242,255,0.065)";
  ctx.lineWidth = 1;
  ctx.setLineDash([2, 10]);
  for (const r of [300, 430, 560, 700, 840]) {
    ctx.beginPath();
    ctx.ellipse(-56, 470, r, r * 0.73, -0.04, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.strokeStyle = "rgba(111,242,255,0.045)";
  ctx.beginPath();
  ctx.ellipse(-56, 470, 900, 656, -0.04, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function rgba(hex, alpha) {
  const value = parseInt(hex.slice(1), 16);
  return `rgba(${(value >> 16) & 255},${(value >> 8) & 255},${value & 255},${alpha})`;
}

function shade(hex, amount) {
  const value = parseInt(hex.slice(1), 16);
  let r = (value >> 16) & 255;
  let g = (value >> 8) & 255;
  let b = value & 255;
  if (amount >= 0) {
    r += (255 - r) * amount;
    g += (255 - g) * amount;
    b += (255 - b) * amount;
  } else {
    r *= 1 + amount;
    g *= 1 + amount;
    b *= 1 + amount;
  }
  return `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
}

function drawRing(ctx, site, front) {
  const r = site.radius;
  const tilt = site.id === "lumen" ? -0.18 : -0.36;
  const rx = site.id === "lumen" ? r * 2.35 : r * 2.05;
  const ry = site.id === "lumen" ? r * 0.58 : r * 0.42;
  ctx.save();
  ctx.translate(site.x, site.y);
  ctx.rotate(tilt);
  const bands = site.id === "lumen"
    ? [[1, 3.5, 0.28], [0.82, 2, 0.20], [1.16, 1.5, 0.16]]
    : [[1, 2.4, 0.34], [0.86, 1, 0.16]];
  for (const [scale, width, alpha] of bands) {
    ctx.strokeStyle = `rgba(214,238,255,${alpha})`;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * scale, ry * scale, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFeature(ctx, site) {
  const r = site.radius;
  ctx.save();
  ctx.beginPath();
  ctx.arc(site.x, site.y, r, 0, Math.PI * 2);
  ctx.clip();
  if (site.feature === "bands") {
    for (let i = 0; i < 4; i += 1) {
      const y = site.y - r * 0.55 + i * r * 0.34;
      ctx.fillStyle = i % 2 ? "rgba(255,255,255,0.07)" : "rgba(2,6,14,0.12)";
      ctx.beginPath();
      ctx.ellipse(site.x, y, r * 1.15, r * 0.13, 0.05, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (site.feature === "craters") {
    for (let i = 0; i < 5; i += 1) {
      const a = i * 2.1;
      const d = r * (0.18 + (i % 3) * 0.2);
      ctx.fillStyle = "rgba(6,12,20,0.30)";
      ctx.beginPath();
      ctx.arc(site.x + Math.cos(a) * d, site.y + Math.sin(a) * d, r * (0.12 + (i % 2) * 0.05), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (site.feature === "cracks") {
    ctx.strokeStyle = "rgba(255,138,61,0.55)";
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(site.x - r * 0.6, site.y - r * 0.5 + i * r * 0.45);
      ctx.lineTo(site.x - r * 0.1, site.y - r * 0.2 + i * r * 0.35);
      ctx.lineTo(site.x + r * 0.25, site.y - r * 0.35 + i * r * 0.4);
      ctx.lineTo(site.x + r * 0.7, site.y - r * 0.05 + i * r * 0.35);
      ctx.stroke();
    }
  } else if (site.feature === "dunes") {
    ctx.strokeStyle = "rgba(30,10,6,0.35)";
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(site.x - r, site.y - r * 0.3 + i * r * 0.35);
      ctx.quadraticCurveTo(site.x, site.y - r * 0.55 + i * r * 0.35, site.x + r, site.y - r * 0.15 + i * r * 0.35);
      ctx.stroke();
    }
  } else if (site.feature === "reef") {
    for (let i = 0; i < 4; i += 1) {
      ctx.fillStyle = `rgba(158,247,255,${0.25 + i * 0.08})`;
      ctx.beginPath();
      ctx.arc(site.x - r * 0.4 + i * r * 0.22, site.y + r * 0.1 - i * r * 0.12, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (site.feature === "wreck" || site.feature === "drydock") {
    ctx.strokeStyle = "rgba(255,155,122,0.45)";
    ctx.lineWidth = 1.2;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.ellipse(site.x, site.y, r * 1.25, r * 0.5, -0.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(8,12,20,0.5)";
    ctx.fillRect(site.x - r * 0.3, site.y - r * 0.08, r * 0.55, r * 0.16);
  }
  ctx.restore();
}

function drawSite(ctx, site, state) {
  const charted = !state.charted || state.charted.includes(site.id);
  const selected = state.selected === site.id;
  const r = site.radius;
  if (!charted) {
    ctx.save();
    ctx.fillStyle = "rgba(120,160,200,0.10)";
    ctx.strokeStyle = "rgba(140,190,240,0.30)";
    ctx.lineWidth = 1.2;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.arc(site.x, site.y, r * 0.66, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(190,225,255,0.52)";
    ctx.font = `700 20px ${FONT_COND}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("?", site.x, site.y + 1);
    ctx.restore();
    return;
  }

  if (selected) {
    const glow = ctx.createRadialGradient(site.x, site.y, r * 0.4, site.x, site.y, r * 2.6);
    glow.addColorStop(0, "rgba(255,179,71,0.16)");
    glow.addColorStop(1, "rgba(255,179,71,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(site.x, site.y, r * 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  if (site.ring) drawRing(ctx, site, false);

  const body = ctx.createRadialGradient(
    site.x - r * 0.36, site.y - r * 0.42, r * 0.06,
    site.x, site.y, r * 1.04,
  );
  body.addColorStop(0, shade(site.palette[0], 0.34));
  body.addColorStop(0.42, site.palette[0]);
  body.addColorStop(0.82, shade(site.palette[0], -0.58));
  body.addColorStop(1, site.palette[1]);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(site.x, site.y, r, 0, Math.PI * 2);
  ctx.fill();

  drawFeature(ctx, site);

  ctx.save();
  ctx.beginPath();
  ctx.arc(site.x, site.y, r, 0, Math.PI * 2);
  ctx.clip();
  const crescent = ctx.createLinearGradient(site.x - r, site.y, site.x + r, site.y);
  crescent.addColorStop(0, "rgba(2,4,10,0)");
  crescent.addColorStop(0.48, "rgba(2,4,10,0.06)");
  crescent.addColorStop(1, "rgba(2,4,10,0.72)");
  ctx.fillStyle = crescent;
  ctx.fillRect(site.x - r, site.y - r, r * 2, r * 2);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = `rgba(${site.palette[2] === "#ffb347" ? "255,179,71" : "158,230,255"},0.52)`;
  ctx.lineWidth = 1.5;
  ctx.shadowColor = site.palette[2];
  ctx.shadowBlur = 9;
  ctx.beginPath();
  ctx.arc(site.x, site.y, r + 1, Math.PI * 0.72, Math.PI * 1.52);
  ctx.stroke();
  ctx.restore();

  if (site.ring) drawRing(ctx, site, true);

  if (selected) {
    ctx.save();
    ctx.strokeStyle = "rgba(255,179,71,0.82)";
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 5]);
    ctx.lineDashOffset = -clock * 14;
    ctx.beginPath();
    ctx.arc(site.x, site.y, r + 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#ffb347";
    ctx.beginPath();
    ctx.moveTo(site.x, site.y - r - 15);
    ctx.lineTo(site.x + 4, site.y - r - 11);
    ctx.lineTo(site.x, site.y - r - 7);
    ctx.lineTo(site.x - 4, site.y - r - 11);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawCometTail(ctx, site) {
  const r = site.radius;
  const tail = ctx.createLinearGradient(site.x, site.y, site.x + r * 4.4, site.y - r * 1.7);
  tail.addColorStop(0, "rgba(190,248,255,0.34)");
  tail.addColorStop(0.45, "rgba(120,220,255,0.12)");
  tail.addColorStop(1, "rgba(120,220,255,0)");
  ctx.fillStyle = tail;
  ctx.beginPath();
  ctx.moveTo(site.x + r * 0.4, site.y - r * 0.8);
  ctx.quadraticCurveTo(site.x + r * 2.4, site.y - r * 1.4, site.x + r * 4.5, site.y - r * 1.8);
  ctx.quadraticCurveTo(site.x + r * 2.2, site.y - r * 0.1, site.x + r * 0.4, site.y + r * 0.8);
  ctx.closePath();
  ctx.fill();
}

function drawGate(ctx, gate, state, view = null, showSlots = true) {
  const x = view ? view.x : gate.x;
  const y = view ? view.y : gate.y;
  const r = view ? view.radius : gate.radius;
  const k = Math.max(1, r / 90);
  const lit = view
    ? Math.min(6, view.ignite ?? 0)
    : (state.gateOpen ? 6 : Math.min(6, state.relics || 0));
  const glow = ctx.createRadialGradient(x, y, 6, x, y, r * 2.6);
  glow.addColorStop(0, "rgba(111,242,255,0.14)");
  glow.addColorStop(0.5, "rgba(255,179,71,0.09)");
  glow.addColorStop(1, "rgba(255,179,71,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, r * 2.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.strokeStyle = "rgba(111,242,255,0.24)";
  ctx.lineWidth = 1.2 * k;
  ctx.setLineDash([3 * k, 9 * k]);
  ctx.lineDashOffset = -clock * 10 * k;
  ctx.beginPath();
  ctx.arc(x, y, r + 9 * k, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  if (view) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(clock * 0.06);
    ctx.strokeStyle = "rgba(255,179,71,0.14)";
    ctx.lineWidth = 1.6 * k;
    ctx.setLineDash([34 * k, 40 * k]);
    ctx.beginPath();
    ctx.arc(0, 0, r + 24 * k, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // The near half of the ring is closer to the eye: it is thicker and holds
  // its light, while the far half thins and dims. A single uniform stroke
  // reads as a flat emblem pasted on the sky.
  const torus = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
  torus.addColorStop(0, "#ffe9c4");
  torus.addColorStop(0.48, "#ffb347");
  torus.addColorStop(1, "#b85f12");
  const band = (a0, a1, width, alpha) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = torus;
    ctx.lineWidth = width;
    ctx.shadowColor = "rgba(255,179,71,0.45)";
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(x, y, r, a0, a1);
    ctx.stroke();
    ctx.restore();
  };
  band(Math.PI, Math.PI * 2, 5.6 * Math.max(1, r / 120), 0.86);
  band(0, Math.PI, 8.6 * Math.max(1, r / 120), 1);

  for (let i = 0; i < 6; i += 1) {
    if (!showSlots) break;
    const angle = -Math.PI / 2 + (i / 6) * Math.PI * 2;
    const sx = x + Math.cos(angle) * r;
    const sy = y + Math.sin(angle) * r;
    const on = i < lit;
    // Pads on the near (lower) arc face the viewer and sit larger; the far
    // ones shrink and dim. sin(angle) is -1 at the top and +1 at the bottom.
    const depth = (Math.sin(angle) + 1) / 2;
    const ps = 0.80 + 0.34 * depth;
    const w = 13 * k * ps;
    const h = 18 * k * ps;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(angle);
    if (!view || depth > 0.5) ctx.globalAlpha = 1;
    else ctx.globalAlpha = 0.82;
    ctx.fillStyle = "rgba(3,6,12,0.95)";
    ctx.beginPath();
    ctx.roundRect(-w / 2 - 4 * k, -h / 2 - 4 * k, w + 8 * k, h + 8 * k, 4 * k);
    ctx.fill();
    if (on) {
      const slot = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
      slot.addColorStop(0, "#fff0cd");
      slot.addColorStop(0.5, "#ffc05a");
      slot.addColorStop(1, "#d9771c");
      ctx.fillStyle = slot;
      ctx.shadowColor = "#ffb347";
      ctx.shadowBlur = 14 * k;
    } else {
      ctx.fillStyle = "rgba(8,14,24,0.9)";
    }
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 2 * k);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = on ? "rgba(255,233,196,0.95)" : "rgba(120,200,255,0.35)";
    ctx.lineWidth = 1.2 * k;
    ctx.stroke();
    ctx.restore();
  }

  // Aperture: an open portal, not tinted glass. The centre stays see-through
  // (stars read through it) and darkens only toward the inner wall.
  const core = ctx.createRadialGradient(x, y, r * 0.04, x, y, r * 0.98);
  core.addColorStop(0, "rgba(3,6,12,0.30)");
  core.addColorStop(0.5, "rgba(3,6,12,0.42)");
  core.addColorStop(0.84, "rgba(3,7,14,0.66)");
  core.addColorStop(1, "rgba(2,4,10,0.90)");
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(x, y, r - 5 * k, 0, Math.PI * 2);
  ctx.fill();

  if (view) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r - 6 * k, 0, Math.PI * 2);
    ctx.clip();
    // An opening is darker than the sky it opens onto, lit by one off-centre
    // source, with a dark inner lip: a bright centre reads as frosted glass.
    ctx.fillStyle = "rgba(3,6,12,0.55)";
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    const far = ctx.createRadialGradient(x + r * 0.16, y - r * 0.18, 2, x + r * 0.16, y - r * 0.18, r * 0.62);
    far.addColorStop(0, "rgba(150,215,255,0.26)");
    far.addColorStop(0.45, "rgba(96,170,220,0.09)");
    far.addColorStop(1, "rgba(96,170,220,0)");
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = far;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < 22; i += 1) {
      const a = i * 2.399963;
      const d = (0.10 + ((i * 37) % 100) / 100 * 0.78) * r;
      const sx = x + Math.cos(a) * d;
      const sy = y + Math.sin(a) * d;
      const big = i % 7 === 0;
      ctx.fillStyle = `rgba(238,248,255,${0.45 + (i % 4) * 0.12})`;
      ctx.fillRect(sx, sy, big ? 2.6 : 1.4, big ? 2.6 : 1.4);
      if (big) {
        ctx.fillStyle = "rgba(220,244,255,0.35)";
        ctx.fillRect(sx - 3.7, sy + 0.9, 10, 0.9);
        ctx.fillRect(sx + 0.9, sy - 3.7, 0.9, 10);
      }
    }

    // The gate opens onto a world. Without it the aperture is a dead hole in
    // the middle of the frame; with a lit limb and receding rings it reads as
    // a destination you are about to fly into.
    const rings = [
      { rr: 0.82, w: 1.2, a: 0.09 },
      { rr: 0.66, w: 1.4, a: 0.13 },
      { rr: 0.50, w: 1.7, a: 0.19 },
      { rr: 0.36, w: 2.1, a: 0.27 },
    ];
    for (const ring of rings) {
      ctx.strokeStyle = `rgba(168,236,255,${ring.a})`;
      ctx.lineWidth = ring.w * k;
      ctx.beginPath();
      ctx.arc(x, y - r * 0.03, r * ring.rr, 0, Math.PI * 2);
      ctx.stroke();
    }

    const limbR = r * 1.16;
    const limbX = x + r * 0.05;
    const limbY = y + r * 1.62;
    // Cool atmosphere hugging the limb before the body is laid in.
    ctx.save();
    ctx.strokeStyle = "rgba(132,228,255,0.32)";
    ctx.lineWidth = 5 * k;
    ctx.shadowColor = "rgba(132,228,255,0.55)";
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(limbX, limbY, limbR + 2.5 * k, Math.PI * 1.10, Math.PI * 1.90);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(limbX, limbY, limbR, 0, Math.PI * 2);
    ctx.clip();
    const dusk = ctx.createLinearGradient(0, limbY - limbR, 0, limbY - limbR + r * 0.78);
    dusk.addColorStop(0, "#e8ac74");
    dusk.addColorStop(0.16, "#b26a3d");
    dusk.addColorStop(0.52, "#4a2010");
    dusk.addColorStop(1, "#120705");
    ctx.fillStyle = dusk;
    ctx.fillRect(limbX - limbR, limbY - limbR, limbR * 2, limbR * 1.2);
    // Two slow cloud bands, kept wide and faint so they survive the downscale.
    for (let i = 0; i < 3; i += 1) {
      const yy = limbY - limbR + r * (0.13 + i * 0.10);
      ctx.strokeStyle = `rgba(255,226,194,${0.13 - i * 0.03})`;
      ctx.lineWidth = (4.2 - i) * k;
      ctx.beginPath();
      ctx.ellipse(limbX, yy, limbR * 0.96, r * 0.10, 0, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    }
    // Sunlit rim: the same warm key the torus and the cover planet use.
    ctx.strokeStyle = "rgba(255,228,184,0.94)";
    ctx.lineWidth = 2.8 * k;
    ctx.shadowColor = "rgba(255,196,120,0.85)";
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(limbX, limbY, limbR - 1.6 * k, Math.PI * 1.10, Math.PI * 1.90);
    ctx.stroke();
    ctx.restore();

    const lip = ctx.createRadialGradient(x, y, r * 0.72, x, y, r - 2 * k);
    lip.addColorStop(0, "rgba(0,0,0,0)");
    lip.addColorStop(1, "rgba(0,0,0,0.62)");
    ctx.fillStyle = lip;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();
  }

  if (!view) {
    const dx = x + r * 0.34;
    const dy = y - r * 0.26;
    const destGlow = ctx.createRadialGradient(dx, dy, 2, dx, dy, r * 0.5);
    destGlow.addColorStop(0, "rgba(255,233,196,0.32)");
    destGlow.addColorStop(0.38, "rgba(111,242,255,0.12)");
    destGlow.addColorStop(1, "rgba(111,242,255,0)");
    ctx.fillStyle = destGlow;
    ctx.beginPath();
    ctx.arc(dx, dy, r * 0.5, 0, Math.PI * 2);
    ctx.fill();

    const pr = Math.max(8, r * 0.12);
    const destBody = ctx.createRadialGradient(dx - pr * 0.4, dy - pr * 0.45, pr * 0.1, dx, dy, pr);
    destBody.addColorStop(0, "#f7f0d8");
    destBody.addColorStop(0.55, "#8fb6c9");
    destBody.addColorStop(1, "#0a2638");
    ctx.fillStyle = destBody;
    ctx.beginPath();
    ctx.arc(dx, dy, pr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(158,247,255,0.55)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(dx, dy, pr, Math.PI * 0.72, Math.PI * 1.5);
    ctx.stroke();
  }

  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.30)";
  ctx.lineWidth = Math.max(1, k);
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 13 * k), y + Math.sin(a) * (r - 13 * k));
    ctx.lineTo(x + Math.cos(a) * (r - 8 * k), y + Math.sin(a) * (r - 8 * k));
    ctx.stroke();
  }
  ctx.restore();
}

function drawGateForeground(ctx, view) {
  const { x, y, radius: r } = view;
  const k = Math.max(1, r / 90);
  const lit = Math.min(6, view.ignite ?? 0);
  ctx.save();
  ctx.strokeStyle = "#ffb347";
  ctx.lineWidth = 7 * Math.max(1, r / 120);
  ctx.shadowColor = "rgba(255,179,71,0.55)";
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.arc(x, y, r, Math.PI * 0.69, Math.PI * 1.06);
  ctx.stroke();
  ctx.shadowBlur = 0;

  const angle = (Math.PI * 5) / 6;
  const on = lit > 4;
  const w = 13 * k;
  const h = 18 * k;
  ctx.translate(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
  ctx.rotate(angle);
  ctx.fillStyle = "rgba(3,6,12,0.95)";
  ctx.beginPath();
  ctx.roundRect(-w / 2 - 4 * k, -h / 2 - 4 * k, w + 8 * k, h + 8 * k, 4 * k);
  ctx.fill();
  if (on) {
    const slot = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    slot.addColorStop(0, "#fff0cd");
    slot.addColorStop(0.5, "#ffc05a");
    slot.addColorStop(1, "#d9771c");
    ctx.fillStyle = slot;
    ctx.shadowColor = "#ffb347";
    ctx.shadowBlur = 14 * k;
  } else {
    ctx.fillStyle = "rgba(8,14,24,0.9)";
  }
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 2 * k);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = on ? "rgba(255,233,196,0.95)" : "rgba(120,200,255,0.35)";
  ctx.lineWidth = 1.2 * k;
  ctx.stroke();
  ctx.restore();
}

function drawHaven(ctx, haven) {
  const x = haven.x;
  const y = haven.y;
  ctx.save();
  ctx.strokeStyle = "rgba(111,242,255,0.35)";
  ctx.lineWidth = 1;
  ctx.setLineDash([2, 5]);
  ctx.beginPath();
  ctx.arc(x, y, 24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.translate(x, y);
  ctx.rotate(clock * 0.12);
  ctx.strokeStyle = "rgba(158,230,255,0.8)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-18, 0);
  ctx.lineTo(-7, 0);
  ctx.moveTo(7, 0);
  ctx.lineTo(18, 0);
  ctx.stroke();
  ctx.fillStyle = "#0b1224";
  ctx.strokeStyle = "#d8dee9";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(9, 0);
  ctx.lineTo(0, 8);
  ctx.lineTo(-9, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#6ff2ff";
  ctx.beginPath();
  ctx.arc(0, 0, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "rgba(111,242,255,0.9)";
  ctx.beginPath();
  ctx.arc(x + 14, y - 12, 1.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawRoute(ctx, from, to, control, color, width, alpha, dash) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.globalAlpha = alpha;
  ctx.setLineDash(dash);
  ctx.lineDashOffset = -clock * 20;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.quadraticCurveTo(control.x, control.y, to.x, to.y);
  ctx.stroke();
  ctx.restore();
}

function routePoint(from, control, to, t) {
  const u = 1 - t;
  return {
    x: u * u * from.x + 2 * u * t * control.x + t * t * to.x,
    y: u * u * from.y + 2 * u * t * control.y + t * t * to.y,
  };
}

function drawRoutes(ctx, state) {
  const haven = HAVEN;
  const selected = SITES.find((site) => site.id === state.selected);
  const fullControl = { x: 590, y: 390 };
  drawRoute(ctx, haven, selected || GATE, fullControl, "#ffb347", 2, 0.20, [5, 10]);

  const ship = state.ship || { x: 609, y: 363 };
  if (selected) {
    const remControl = { x: 684, y: 304 };
    drawRoute(ctx, ship, selected, remControl, "#ffb347", 2.4, 0.86, [9, 8]);
    for (const t of [0.38, 0.72]) {
      const p = routePoint(ship, remControl, selected, t);
      const q = routePoint(ship, remControl, selected, t + 0.02);
      const angle = Math.atan2(q.y - p.y, q.x - p.x);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(angle);
      ctx.fillStyle = "rgba(255,179,71,0.85)";
      ctx.beginPath();
      ctx.moveTo(5, 0);
      ctx.lineTo(-3, -4);
      ctx.lineTo(-3, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  drawRoute(ctx, ship, GATE, { x: 880, y: 336 }, "#6ff2ff", 1.6, 0.34, [4, 9]);
}

function drawShipLayer(ctx, state) {
  const ship = state.ship;
  if (!ship) return;
  setShipPose({ thrust: ship.thrust ?? 0.9, time: clock, rcs: ship.rcs ?? 1 });
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle || 0);
  const scale = ship.scale || 1;
  ctx.scale(scale, scale);
  drawShip(ctx);
  ctx.restore();
}

function drawRange(ctx, state) {
  const ship = state.ship;
  if (!ship || state.showRange === false) return;
  const radius = 190;
  ctx.save();
  ctx.strokeStyle = "rgba(111,242,255,0.26)";
  ctx.lineWidth = 1.4;
  ctx.setLineDash([4, 11]);
  ctx.lineDashOffset = clock * 8;
  ctx.beginPath();
  ctx.arc(ship.x, ship.y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = "rgba(111,242,255,0.5)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y + radius - 7);
  ctx.lineTo(ship.x, ship.y + radius + 7);
  ctx.stroke();
  ctx.restore();
}


function drawSitePlate(ctx, site) {
  const spots = {
    veyra: { x: 294, y: 236 },
    sable: { x: 430, y: 325 },
    orun: { x: 794, y: 96 },
  };
  const spot = spots[site.id];
  if (!spot) return null;
  const cost = jumpCost(site);
  const hazard = HAZARDS[site.hazard];
  const hazardActive = Boolean(hazard && hazard.type !== "none");
  const unit = hazard && hazard.type === "debris" ? "HULL" : hazard && hazard.type === "quake" ? "HOURS" : "FUEL";
  const sign = hazard && hazard.type === "quake" ? "+" : "−";
  const price = `${cost.fuel} FUEL · ${cost.hours} HOURS`;
  const risk = hazardActive ? `ON SCAN: ${hazard.label} ${sign}${hazard.amount} ${unit}` : "CLEAR SCAN";
  const nameSize = 26;
  const infoSize = 18;
  const pad = 8;
  ctx.save();
  ctx.font = `800 ${nameSize}px ${FONT_COND}`;
  const nameW = ctx.measureText(site.name).width;
  ctx.font = `700 ${infoSize}px ${FONT_COND}`;
  const priceW = ctx.measureText(price).width;
  const riskW = ctx.measureText(risk).width;
  const width = Math.max(nameW, priceW, riskW) + pad * 2;
  const height = pad * 2 + nameSize + 3 + infoSize + 2 + infoSize;
  const x = spot.x;
  const y = spot.y;

  const anchor = site.id === "veyra"
    ? { x: x + width, y: y + height / 2 }
    : site.id === "sable"
      ? { x: x + width - 20, y: y + height }
      : { x: x + width / 2, y: y + height };
  const target = site.id === "veyra"
    ? { x: site.x - site.radius - 4, y: site.y }
    : { x: site.x, y: site.y - site.radius - 4 };
  ctx.strokeStyle = "rgba(255,179,71,0.58)";
  ctx.lineWidth = 1.3;
  ctx.setLineDash([4, 5]);
  ctx.beginPath();
  ctx.moveTo(anchor.x, anchor.y);
  ctx.lineTo(target.x, target.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#ffb347";
  ctx.beginPath();
  ctx.arc(target.x, target.y, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(4,8,16,0.92)";
  ctx.strokeStyle = hazardActive ? "rgba(255,90,90,0.46)" : "rgba(255,179,71,0.46)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 4);
  ctx.fill();
  ctx.stroke();
  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.font = `800 ${nameSize}px ${FONT_COND}`;
  ctx.fillStyle = "#f2eee4";
  ctx.fillText(site.name, x + pad, y + pad);
  ctx.font = `700 ${infoSize}px ${FONT_COND}`;
  ctx.fillStyle = "#ffb347";
  ctx.fillText(price, x + pad, y + pad + nameSize + 3);
  ctx.fillStyle = hazardActive ? "#ff5a5a" : "rgba(242,238,228,0.72)";
  ctx.fillText(risk, x + pad, y + pad + nameSize + 3 + infoSize + 2);
  ctx.restore();
  return { x, y, w: width, h: height };
}

function drawLabel(ctx, text, x, y, color, align = "center", size = 28) {
  ctx.save();
  ctx.font = `700 ${size}px ${FONT_COND}`;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  const width = ctx.measureText(text).width;
  ctx.lineWidth = 5;
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(3,6,12,0.92)";
  ctx.strokeText(text, x, y);
  ctx.shadowColor = "rgba(2,4,10,0.85)";
  ctx.shadowBlur = 8;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
  let left = x;
  if (align === "center") left -= width / 2;
  else if (align === "right") left -= width;
  return { x: left - 7, y: y - size - 4, w: width + 14, h: size + 12 };
}

function labelPlacement(site) {
  if (site.id === "gate") return { x: site.x, y: site.y - site.radius - 16, align: "center" };
  if (site.id === "haven") return { x: site.x - site.radius - 16, y: site.y + 9, align: "right" };
  if (site.id === "orun") return { x: site.x, y: site.y - site.radius - 14, align: "center" };
  if (site.labelSide === "left") return { x: site.x - site.radius - 16, y: site.y + 9, align: "right" };
  return { x: site.x + site.radius + 16, y: site.y + 9, align: "left" };
}

function labelText(state, site) {
  if (site.id === "gate") return `VELA GATE ${state.relics || 0}/6`;
  return site.name;
}

function labelColor(state, site) {
  if (site.id === "gate") return "#6ff2ff";
  if (site.id === "haven") return "#f2eee4";
  if ((state.scanned || []).includes(site.id)) return "#fff4cc";
  if (state.selected === site.id) return "#ffb347";
  return "rgba(255,196,120,0.82)";
}

function drawLabels(ctx, state) {
  labelHits = [];
  let ids = [];
  if (state.mode === "cover" || state.mode === "scan" || state.mode === "gate") {
    ids = state.mapLabels || [];
  } else {
    const charted = state.charted || [];
    ids = SITES.filter((site) => charted.includes(site.id)).map((site) => site.id);
    if (!ids.includes("haven")) ids.push("haven");
    if (!ids.includes("gate")) ids.push("gate");
  }
  for (const id of ids) {
    const site = siteById(id);
    if (!site) continue;
    if (state.mode === "cover" && (id === "orun" || id === "veyra" || id === "sable")) {
      const box = drawSitePlate(ctx, site);
      if (box) labelHits.push({ id, ...box });
      continue;
    }
    const place = labelPlacement(site);
    const size = state.mode === "cover" && id === "gate" ? 24 : 28;
    const box = drawLabel(ctx, labelText(state, site), place.x, place.y, labelColor(state, site), place.align, size);
    labelHits.push({ id, ...box });
  }
}

export function pickLabelAt(point) {
  for (const hit of labelHits) {
    if (point.x >= hit.x && point.x <= hit.x + hit.w
      && point.y >= hit.y && point.y <= hit.y + hit.h) {
      return hit.id;
    }
  }
  return null;
}

function drawVignette(ctx) {
  const vignette = ctx.createRadialGradient(640, 400, 280, 640, 400, 770);
  vignette.addColorStop(0, "rgba(2,4,10,0)");
  vignette.addColorStop(0.62, "rgba(2,4,10,0.12)");
  vignette.addColorStop(1, "rgba(2,4,10,0.62)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, CANVAS.w, CANVAS.h);
  const floor = ctx.createLinearGradient(0, 640, 0, 800);
  floor.addColorStop(0, "rgba(2,4,10,0)");
  floor.addColorStop(1, "rgba(2,4,10,0.24)");
  ctx.fillStyle = floor;
  ctx.fillRect(0, 640, CANVAS.w, 160);
}

function drawBigRing(ctx, site, cx, cy, r, front) {
  const rx = r * 1.46;
  const ry = r * 0.36;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.22);
  const bands = [[1, 5, 0.22], [0.86, 2, 0.16], [1.12, 1.4, 0.10]];
  for (const [scale, width, alpha] of bands) {
    ctx.strokeStyle = `rgba(190,240,255,${alpha})`;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * scale, ry * scale, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBigPlanet(ctx, site, cx, cy, r) {
  const base = site.palette?.[0] || "#2f9fb4";
  const deep = site.palette?.[1] || "#071f33";
  const accent = site.palette?.[2] || "#9ef7ff";
  const halo = ctx.createRadialGradient(cx, cy, r * 0.9, cx, cy, r * 1.16);
  halo.addColorStop(0, rgba(accent, 0.16));
  halo.addColorStop(0.55, rgba(accent, 0.05));
  halo.addColorStop(1, rgba(accent, 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.16, 0, Math.PI * 2);
  ctx.fill();

  const body = ctx.createRadialGradient(cx - r * 0.42, cy - r * 0.46, r * 0.08, cx, cy, r * 1.02);
  body.addColorStop(0, shade(base, 0.55));
  body.addColorStop(0.18, shade(base, 0.26));
  body.addColorStop(0.44, base);
  body.addColorStop(0.7, shade(base, -0.36));
  body.addColorStop(0.9, deep);
  body.addColorStop(1, "#020a12");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  for (let i = 0; i < 8; i += 1) {
    const y = cy - r * 0.72 + i * r * 0.2;
    ctx.fillStyle = i % 2 ? rgba(accent, 0.075) : "rgba(2,10,20,0.11)";
    ctx.beginPath();
    ctx.ellipse(cx, y, r * 1.1, r * 0.075, 0.04, 0, Math.PI * 2);
    ctx.fill();
  }

  // Surface grain: broad dark basins, crater dishes with a lit rim, and fine dust.
  const grain = (n) => {
    const v = Math.sin(n * 91.73 + 41.19) * 43758.5453;
    return v - Math.floor(v);
  };
  for (let i = 0; i < 6; i += 1) {
    const a = grain(i * 5 + 0.5) * Math.PI * 2;
    const d = Math.sqrt(grain(i * 5 + 1.5)) * 0.72;
    const mx = cx + Math.cos(a) * d * r;
    const my = cy + Math.sin(a) * d * r;
    const mr = r * (0.09 + grain(i * 5 + 2.5) * 0.15);
    const basin = ctx.createRadialGradient(mx, my, mr * 0.1, mx, my, mr);
    basin.addColorStop(0, "rgba(26,10,6,0.17)");
    basin.addColorStop(0.62, "rgba(26,10,6,0.09)");
    basin.addColorStop(1, "rgba(26,10,6,0)");
    ctx.fillStyle = basin;
    ctx.beginPath();
    ctx.ellipse(mx, my, mr, mr * (0.62 + grain(i + 9) * 0.3), grain(i + 4) * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 58; i += 1) {
    const a = grain(i * 7 + 3.1) * Math.PI * 2;
    const d = Math.sqrt(grain(i * 7 + 4.7)) * 0.96;
    const cr = r * (0.008 + Math.pow(grain(i * 7 + 5.3), 2.2) * 0.045);
    const x = cx + Math.cos(a) * d * r;
    const y = cy + Math.sin(a) * d * r;
    const dish = ctx.createRadialGradient(x - cr * 0.35, y - cr * 0.35, cr * 0.08, x, y, cr);
    dish.addColorStop(0, "rgba(18,7,4,0.38)");
    dish.addColorStop(0.58, "rgba(20,8,4,0.20)");
    dish.addColorStop(1, "rgba(20,8,4,0)");
    ctx.fillStyle = dish;
    ctx.beginPath();
    ctx.arc(x, y, cr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,214,160,0.17)";
    ctx.lineWidth = Math.max(0.7, cr * 0.16);
    ctx.beginPath();
    ctx.arc(x, y, cr * 0.9, Math.PI * 0.65, Math.PI * 1.35);
    ctx.stroke();
  }

  const rocky = site.id ? site.id === "orun" : true;
  if (rocky) {
    // Landmark relief: three impact craters with high-contrast rims, sized to
    // survive the contact-sheet downscale (the biggest is ~0.23 of the radius).
    const bigCraters = [
      { x: cx - r * 0.36, y: cy + r * 0.16, rr: r * 0.21, squash: 0.72, peak: true },
      { x: cx - r * 0.70, y: cy - r * 0.18, rr: r * 0.14, squash: 0.64, peak: true },
      { x: cx + r * 0.10, y: cy - r * 0.52, rr: r * 0.12, squash: 0.60, peak: false },
    ];
    for (const c of bigCraters) {
      const rx = c.rr;
      const ry = c.rr * c.squash;
      const floor = ctx.createRadialGradient(c.x - rx * 0.3, c.y - ry * 0.3, rx * 0.05, c.x, c.y, rx);
      floor.addColorStop(0, "rgba(8,3,2,0.84)");
      floor.addColorStop(0.6, "rgba(18,8,4,0.50)");
      floor.addColorStop(0.92, "rgba(26,11,6,0.20)");
      floor.addColorStop(1, "rgba(28,12,6,0)");
      ctx.fillStyle = floor;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Sunlit inner wall, lower right. Light sits bottom-right everywhere on
      // this body, so every lit edge below is drawn on the same side.
      ctx.strokeStyle = "rgba(255,238,205,0.30)";
      ctx.lineWidth = Math.max(3, rx * 0.115);
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, rx * 0.93, ry * 0.93, 0, Math.PI * 0.02, Math.PI * 0.62);
      ctx.stroke();

      // Shadowed inner wall, upper left.
      ctx.strokeStyle = "rgba(6,2,0,0.64)";
      ctx.lineWidth = Math.max(2.6, rx * 0.105);
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, rx * 0.93, ry * 0.93, 0, Math.PI * 0.96, Math.PI * 1.58);
      ctx.stroke();

      // Raised ejecta rim. Light is upper-left on this body, so the ridge is
      // bright where it faces the light and dark where it turns away, and a
      // hard 2 px crest line is what survives the contact sheet's 60% scale.
      ctx.strokeStyle = "rgba(255,241,216,0.22)";
      ctx.lineWidth = Math.max(2, rx * 0.075);
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, rx * 1.05, ry * 1.05, 0, Math.PI * 0.94, Math.PI * 1.50);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,247,230,0.28)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, rx * 1.02, ry * 1.02, 0, Math.PI * 0.96, Math.PI * 1.44);
      ctx.stroke();
      ctx.strokeStyle = "rgba(10,4,2,0.34)";
      ctx.lineWidth = Math.max(1.6, rx * 0.055);
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, rx * 1.05, ry * 1.05, 0, Math.PI * 0.06, Math.PI * 0.56);
      ctx.stroke();

      if (c.peak) {
        ctx.fillStyle = "rgba(255,220,172,0.34)";
        ctx.beginPath();
        ctx.ellipse(c.x, c.y, rx * 0.12, ry * 0.12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(10,4,2,0.40)";
        ctx.beginPath();
        ctx.ellipse(c.x + rx * 0.05, c.y + ry * 0.08, rx * 0.16, ry * 0.10, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  for (let i = 0; i < 240; i += 1) {
    const a = grain(i * 3 + 0.7) * Math.PI * 2;
    const d = Math.sqrt(grain(i * 3 + 1.9)) * 0.98;
    const x = cx + Math.cos(a) * d * r;
    const y = cy + Math.sin(a) * d * r;
    const s = 0.6 + grain(i * 3 + 2.3) * 1.4;
    ctx.fillStyle = i % 3 === 0 ? "rgba(255,214,160,0.05)" : "rgba(22,9,5,0.07)";
    ctx.fillRect(x, y, s, s * 0.7);
  }
  for (let i = 0; i < 26; i += 1) {
    const a = i * 2.37;
    const d = r * (0.12 + ((i * 7) % 100) / 100 * 0.78);
    const x = cx + Math.cos(a) * d;
    const y = cy + Math.sin(a) * d * 0.86;
    const glow = ctx.createRadialGradient(x, y, 0, x, y, 7 + (i % 4) * 3);
    glow.addColorStop(0, rgba(accent, 0.62));
    glow.addColorStop(0.35, rgba(accent, 0.20));
    glow.addColorStop(1, rgba(accent, 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, 7 + (i % 4) * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  const shadeGrad = ctx.createLinearGradient(cx - r, cy, cx + r, cy);
  shadeGrad.addColorStop(0, "rgba(2,4,10,0)");
  shadeGrad.addColorStop(0.46, "rgba(2,4,10,0.10)");
  shadeGrad.addColorStop(1, "rgba(2,4,10,0.78)");
  ctx.fillStyle = shadeGrad;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.restore();

  ctx.strokeStyle = rgba(accent, 0.58);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 1, Math.PI * 0.7, Math.PI * 1.52);
  ctx.stroke();
}

function drawScanBeam(ctx, state) {
  const beam = state.beam || (state.scan ? { site: state.scan.site, t: state.scan.t } : null);
  if (!beam) return;
  const site = siteById(beam.site);
  const ship = state.ship;
  if (!site || !ship) return;
  const to = beam.to || { x: site.x, y: site.y };
  const t = beam.t ?? 0.5;
  const offset = 72 * (ship.scale || 1);
  const from = {
    x: ship.x + Math.cos(ship.angle || 0) * offset,
    y: ship.y + Math.sin(ship.angle || 0) * offset,
  };
  const reach = 0.16 + t * 0.84;
  const tip = {
    x: from.x + (to.x - from.x) * reach,
    y: from.y + (to.y - from.y) * reach,
  };
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(111,242,255,0.22)";
  ctx.lineWidth = 30;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();
  const grad = ctx.createLinearGradient(from.x, from.y, to.x, to.y);
  grad.addColorStop(0, "rgba(111,242,255,0.08)");
  grad.addColorStop(0.2, "rgba(111,242,255,0.70)");
  grad.addColorStop(0.82, "rgba(220,255,255,0.95)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.strokeStyle = grad;
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();
  const back = {
    x: tip.x - (to.x - from.x) * 0.035,
    y: tip.y - (to.y - from.y) * 0.035,
  };
  ctx.strokeStyle = "rgba(235,255,255,0.62)";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(back.x, back.y);
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();
  const pulse = 0.8 + 0.2 * Math.sin(clock * 12);
  ctx.fillStyle = "rgba(255,255,255,0.95)";
  ctx.beginPath();
  ctx.arc(tip.x, tip.y, 4 * pulse, 0, Math.PI * 2);
  ctx.fill();
  // Impact bloom: the far end needs a light source or the beam reads as a rod.
  const bloom = ctx.createRadialGradient(to.x, to.y, 0, to.x, to.y, 30);
  bloom.addColorStop(0, "rgba(255,255,255,0.55)");
  bloom.addColorStop(0.35, "rgba(160,245,255,0.22)");
  bloom.addColorStop(1, "rgba(120,235,255,0)");
  ctx.fillStyle = bloom;
  ctx.beginPath();
  ctx.arc(to.x, to.y, 30, 0, Math.PI * 2);
  ctx.fill();
  // Surface reaction: an expanding ring pulse.
  const ph = (clock * 0.9) % 1;
  ctx.strokeStyle = `rgba(120,240,255,${0.5 * (1 - ph)})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(to.x, to.y, 8 + ph * 22, 0, Math.PI * 2);
  ctx.stroke();
  // A few sparks kicked off the impact point.
  for (let i = 0; i < 5; i += 1) {
    const a = i * 1.256 + 0.4;
    const d = 10 + (i % 3) * 6 + 4 * Math.sin(clock * 3 + i);
    const len = 4 + (i % 3) * 3;
    ctx.strokeStyle = `rgba(210,250,255,${0.5 - (i % 3) * 0.12})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(to.x + Math.cos(a) * d, to.y + Math.sin(a) * d);
    ctx.lineTo(to.x + Math.cos(a) * (d + len), to.y + Math.sin(a) * (d + len));
    ctx.stroke();
  }
  ctx.restore();
}

function drawScanScene(ctx, state) {
  labelHits = [];
  drawBackground(ctx);
  drawStars(ctx, state.seed || 1);
  const focus = state.focus;
  const site = focus ? siteById(focus.site) : null;
  if (focus && site) {
    if (site.ring) {
      drawBigRing(ctx, site, focus.x, focus.y, focus.radius, false);
      drawBigPlanet(ctx, site, focus.x, focus.y, focus.radius);
      drawBigRing(ctx, site, focus.x, focus.y, focus.radius, true);
    } else {
      drawBigPlanet(ctx, site, focus.x, focus.y, focus.radius);
    }
    // Reticle: a bracket set that survives the 250 px cell. The halo stays
    // thin so the marker never reads as a third crater, cardinal ticks give
    // it crosshair grammar, and the progress arc reports the scan on its own.
    const mx = focus.x;
    const my = focus.y;
    ctx.save();
    ctx.strokeStyle = "rgba(4,10,16,0.42)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(mx, my, 40, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(150,250,255,0.98)";
    ctx.lineWidth = 4.5;
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(mx, my, 40, a - 0.22, a + 0.22);
      ctx.stroke();
    }
    ctx.lineWidth = 4;
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(mx + Math.cos(a) * 27, my + Math.sin(a) * 27);
      ctx.lineTo(mx + Math.cos(a) * 34, my + Math.sin(a) * 34);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(150,250,255,0.35)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(mx, my, 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(198,255,255,0.55)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(mx, my, 47, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * 0.92);
    ctx.stroke();
    const pa = -Math.PI / 2 + Math.PI * 2 * 0.92;
    ctx.fillStyle = "rgba(198,255,255,0.9)";
    ctx.beginPath();
    ctx.arc(mx + Math.cos(pa) * 47, my + Math.sin(pa) * 47, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(4,10,16,0.72)";
    ctx.beginPath();
    ctx.arc(mx, my, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(198,255,255,1)";
    ctx.beginPath();
    ctx.arc(mx, my, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  drawScanBeam(ctx, state);
  if (focus && site) {
    // The pip is drawn last: the beam must land on it, not cover it.
    ctx.fillStyle = "rgba(4,10,16,0.85)";
    ctx.beginPath();
    ctx.arc(focus.x, focus.y, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(198,255,255,1)";
    ctx.beginPath();
    ctx.arc(focus.x, focus.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  drawVignette(ctx);
  drawShipLayer(ctx, state);
}

function drawGateScene(ctx, state) {
  labelHits = [];
  drawBackground(ctx);
  drawStars(ctx, state.seed || 1);
  const view = state.gateView || { x: 640, y: 400, radius: 210, t: 1, ignite: 6 };

  ctx.save();
  ctx.translate(view.x, view.y);
  ctx.scale(1, 0.42);
  const band = ctx.createRadialGradient(0, 0, 30, 0, 0, 470);
  band.addColorStop(0, "rgba(111,242,255,0.13)");
  band.addColorStop(0.42, "rgba(255,179,71,0.06)");
  band.addColorStop(0.75, "rgba(44,96,188,0.04)");
  band.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = band;
  ctx.beginPath();
  ctx.arc(0, 0, 470, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Squash the whole gate on one axis so the ring reads as a vast disc seen
  // at an angle, not a flat emblem pasted on the sky.
  ctx.save();
  ctx.translate(view.x, view.y);
  ctx.scale(1, 0.70);
  ctx.translate(-view.x, -view.y);
  drawGate(ctx, GATE, state, view);
  ctx.restore();

  if (state.gateApproach && state.ship) {
    const ship = state.ship;
    ctx.save();
    ctx.strokeStyle = "rgba(111,242,255,0.22)";
    ctx.lineWidth = 1.4;
    ctx.setLineDash([3, 10]);
    ctx.lineDashOffset = -clock * 18;
    ctx.beginPath();
    ctx.moveTo(ship.x + 34, ship.y);
    ctx.lineTo(view.x - view.radius - 12, view.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  drawVignette(ctx);
  drawShipLayer(ctx, state);
  if (view) {
    ctx.save();
    ctx.translate(view.x, view.y);
    ctx.scale(1, 0.70);
    ctx.translate(-view.x, -view.y);
    drawGateForeground(ctx, view);
    ctx.restore();
  }
}

function drawCoverScene(ctx, state) {
  labelHits = [];
  drawBackground(ctx);
  drawStars(ctx, state.seed || 1);
  drawCoverBody(ctx);
  drawCoverRoute(ctx, state);
  drawCoverMarkers(ctx, state);
  drawGate(ctx, GATE, state, null, false);
  drawCoverBeat(ctx, state);
  drawVignette(ctx);
  drawShipLayer(ctx, state);
}

function drawCoverBody(ctx) {
  const cx = 850;
  const cy = 400;
  const r = 275;
  drawBigPlanet(ctx, { palette: ["#b46a3f", "#2a1008", "#ffb347"] }, cx, cy, r);

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  const term = ctx.createLinearGradient(cx - r * 0.2, cy, cx + r, cy);
  term.addColorStop(0, "rgba(2,4,10,0)");
  term.addColorStop(0.55, "rgba(2,4,10,0.18)");
  term.addColorStop(1, "rgba(2,4,10,0.84)");
  ctx.fillStyle = term;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = "rgba(255,179,71,0.80)";
  ctx.lineWidth = 3;
  ctx.shadowColor = "rgba(255,179,71,0.52)";
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 2, Math.PI * 1.02, Math.PI * 1.72);
  ctx.stroke();
  ctx.restore();

  const mx = cx + r * 0.92;
  const my = cy - r * 0.62;
  const mr = 13;
  const moon = ctx.createRadialGradient(mx - 4, my - 4, 1, mx, my, mr);
  moon.addColorStop(0, "#f3e6d2");
  moon.addColorStop(0.55, "#b7a08a");
  moon.addColorStop(1, "#3a2a20");
  ctx.fillStyle = moon;
  ctx.beginPath();
  ctx.arc(mx, my, mr, 0, Math.PI * 2);
  ctx.fill();
}

function drawCoverRoute(ctx, state) {
  const ship = state.ship;
  if (!ship) return;
  const veyra = { x: 480, y: 380 };
  const sable = { x: 560, y: 540 };
  const orun = { x: 690, y: 585 };
  const gate = { x: 1160, y: 400 };
  const segments = [
    { from: veyra, to: sable, control: { x: 470, y: 470 }, color: "#ffb347", alpha: 0.82, width: 2.6, dash: [9, 8] },
    { from: sable, to: orun, control: { x: 625, y: 612 }, color: "#ffb347", alpha: 0.82, width: 2.6, dash: [9, 8] },
    { from: orun, to: gate, control: { x: 985, y: 214 }, color: "#6ff2ff", alpha: 0.85, width: 2.8, dash: [5, 9] },
  ];
  // Short cyan spur from the ship's tail to the ORUN B marker, so the ship
  // visibly terminates the jump route instead of riding the amber one. The
  // tail is derived from the ship's own transform, so the line starts on the
  // nozzle at any heading.
  let spurTail = null;
  if (ship) {
    const ca = Math.cos(ship.angle || 0);
    const sa = Math.sin(ship.angle || 0);
    const reach = 188 * (ship.scale || 1);
    spurTail = { x: ship.x - reach * ca, y: ship.y - reach * sa };
    segments.push({
      from: spurTail,
      to: orun,
      control: { x: 646, y: 536 },
      color: "#6ff2ff",
      alpha: 0.92,
      width: 3.2,
      dash: [6, 8],
    });
  }
  for (const segment of segments) {
    ctx.save();
    ctx.strokeStyle = "rgba(2,4,10,0.64)";
    ctx.lineWidth = segment.width + 4;
    ctx.beginPath();
    ctx.moveTo(segment.from.x, segment.from.y);
    ctx.quadraticCurveTo(segment.control.x, segment.control.y, segment.to.x, segment.to.y);
    ctx.stroke();
    ctx.restore();
    drawRoute(ctx, segment.from, segment.to, segment.control, segment.color, segment.width, segment.alpha, segment.dash);
  }
  // Anchor dots: the tail is the shared origin of the cyan network.
  if (spurTail) {
    ctx.fillStyle = "#6ff2ff";
    ctx.beginPath();
    ctx.arc(spurTail.x, spurTail.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(orun.x, orun.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCoverMarkers(ctx, state) {
  const veyra = siteById("veyra");
  const sable = siteById("sable");
  if (veyra) drawSite(ctx, { ...veyra, x: 480, y: 380 }, state);
  if (sable) drawSite(ctx, { ...sable, x: 560, y: 540 }, state);
  drawLabel(ctx, "VEYRA II", 480, 422, "#fff4cc", "center", 20);
  drawLabel(ctx, "SABLE REACH", 538, 552, "#fff4cc", "right", 20);
}

function drawCoverBeat(ctx, state) {
  const cx = 850;
  const cy = 400;
  const r = 275;
  const glow = ctx.createRadialGradient(cx, cy, r, cx, cy, r + 40);
  glow.addColorStop(0, "rgba(111,242,255,0.20)");
  glow.addColorStop(1, "rgba(111,242,255,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 40, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(clock * 0.45);
  ctx.strokeStyle = "rgba(111,242,255,0.86)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r + 12, -0.32, 0.32);
  ctx.stroke();
  ctx.strokeStyle = "rgba(111,242,255,0.24)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, r + 12, 0.32, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();

  drawLabel(ctx, "ORUN B", 700, 344, "#ffb347", "left", 46);
  drawLabel(ctx, "RUST DESERT · RELIC 92%", 700, 378, "#f2eee4", "left", 22);
  drawLabel(ctx, "VELA GATE", 1160, 330, "#6ff2ff", "center", 22);
}

function drawChartedRing(ctx, site, state) {
  if (state.mode !== "map") return;
  if (!(state.charted || []).includes(site.id)) return;
  if (site.id === "gate") return;
  const r = site.radius;
  ctx.save();
  ctx.strokeStyle = "rgba(111,242,255,0.28)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(site.x, site.y, r + 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawRouteHistory(ctx, state) {
  if (state.mode !== "map") return;
  const history = (state.routeHistory || []).slice(-5);
  if (history.length < 2) return;
  ctx.save();
  ctx.strokeStyle = "rgba(111,242,255,0.16)";
  ctx.lineWidth = 1.2;
  ctx.setLineDash([3, 9]);
  ctx.lineDashOffset = -clock * 6;
  for (let i = 0; i < history.length - 1; i += 1) {
    const a = siteById(history[i]);
    const b = siteById(history[i + 1]);
    if (!a || !b) continue;
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const bow = Math.min(36, len * 0.12);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo(mx - (dy / len) * bow, my + (dx / len) * bow, b.x, b.y);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();
}


export function setScene(state, time) {
  current = state;
  clock = time;
}
