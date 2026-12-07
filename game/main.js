import { START, MAX_FUEL, MAX_HULL, RELICS_TO_WIN, TITLE } from "./config.js";
import {
  SITES, GATE, HAVEN, jumpCost, siteById, mapNodes,
} from "./sites.js";
import { DISCOVERIES } from "./discoveries.js";
import { UPGRADES, upgradeById } from "./upgrades.js";
import {
  resolveScan, scanHours, hazardFor, checkEnd, cardModel, findLogLabel,
} from "./scan.js";
import { drawShip } from "./ship.js";
import { drawSystem, setScene, pickLabelAt } from "./render.js";
import { renderHud, setHudState } from "./hud.js";

// VELA REACH: the map is a promise; the clock is the price.
document.title = TITLE;

export class VelaReach {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.state = null;
    this.seed = 1;
    this.clock = 0;
    this.last = 0;
    this.loop = this.loop.bind(this);
    this.bindInput();
  }

  newState(overrides = {}) {
    const state = {
      seed: this.seed,
      mode: "map",
      minutes: START.minutes,
      fuel: START.fuel,
      maxFuel: MAX_FUEL,
      hull: START.hull,
      maxHull: MAX_HULL,
      data: START.data,
      relics: START.relics,
      discoveries: 0,
      upgrades: {
        tank: false, optics: false, scoop: false, plating: false, resonator: false,
      },
      charted: ["haven", "khepri", "gate"],
      scanned: [],
      visited: ["haven"],
      at: "haven",
      selected: "khepri",
      log: [],
      ship: {
        x: HAVEN.x + 4, y: HAVEN.y - 36, angle: -Math.PI / 2,
        scale: 0.62, thrust: 0.35, rcs: 0.5,
      },
      jump: null,
      scan: null,
      beam: null,
      focus: null,
      discovery: null,
      discoveryUntil: 0,
      end: null,
      showUpgrades: false,
      gateMode: false,
      gateOpen: false,
      gateApproach: null,
      gateView: null,
      routeHistory: [],
      scanBeam: false,
      mapLabels: ["haven", "gate"],
      showRange: true,
      toast: null,
      ...overrides,
    };
    window.__vela = state;
    return state;
  }

  coverState() {
    return this.newState({
      mode: "cover",
      minutes: 23400,
      fuel: 34,
      hull: 41,
      data: 1240,
      relics: 5,
      discoveries: 16,
      charted: [
        "haven", "khepri", "veyra", "orun", "sable", "talun",
        "morn", "cinder", "iora", "anvil", "lumen", "ossa",
        "nadir", "gate",
      ],
      scanned: ["veyra", "sable", "iora", "anvil", "lumen"],
      visited: ["haven", "khepri", "veyra", "cinder", "sable", "iora", "anvil", "lumen"],
      at: "haven",
      selected: "orun",
      maxFuel: 125,
      maxHull: 130,
      log: [
        { site: "01 · DAY 14 · VEYRA II", text: "· BLOOM +1 RELIC", tone: "relic" },
        { site: "02 · DAY 15 · TALUN", text: "· SURVEY +80 DATA", tone: "fuel" },
        { site: "03 · DAY 16 · ANVIL", text: "· METEOR −41 HULL", tone: "danger" },
        { site: "04 · DAY 16 · LUMEN", text: "· VOID +1 RELIC", tone: "relic" },
      ],
      ship: { x: 682, y: 478, angle: -0.55, scale: 0.70, thrust: 0.96, rcs: 0.8 },
      mapLabels: [],
      showRange: false,
    });
  }

  scanState() {
    return this.newState({
      mode: "scan",
      minutes: 18540,
      fuel: 42,
      hull: 82,
      data: 1160,
      relics: 3,
      discoveries: 11,
      charted: [
        "haven", "khepri", "veyra", "orun", "sable",
        "talun", "morn", "iora", "lumen", "gate",
      ],
      scanned: ["veyra", "khepri", "sable", "iora"],
      visited: ["haven", "khepri", "sable", "veyra", "iora"],
      at: "iora",
      selected: "iora",
      log: [
        { site: "DAY 13 · 20:42", text: "· +1 RELIC · +150 DATA", tone: "relic" },
        { site: "DAY 13 · 04:42", text: "· ION −12 FUEL", tone: "danger" },
      ],
      maxFuel: 125,
      maxHull: 130,
      ship: { x: 900, y: 620, angle: -1.6, scale: 0.42, thrust: 0.85, rcs: 0.8 },
      focus: { site: "iora", x: 700, y: 410, radius: 195 },
      beam: { site: "iora", t: 1, to: { x: 700, y: 410 } },
      mapLabels: [],
      showRange: false,
      scanBeam: true,
      discovery: {
        eyebrow: "RELIC FOUND",
        name: "SINGING VOID",
        line: "IORA · ANOMALY RELIC",
        reward: "+1 RELIC",
        carried: "SCAN 16H · ION −12 FUEL",
        dataLine: "+150 DATA",
        next: "NEXT TARGET ORUN B",
        isRelic: true,
      },
    });
  }

  gateState() {
    return this.newState({
      mode: "gate",
      minutes: 25680,
      fuel: 14,
      hull: 74,
      data: 820,
      relics: 6,
      discoveries: 19,
      charted: [
        "haven", "khepri", "veyra", "orun", "sable", "talun",
        "morn", "cinder", "iora", "anvil", "lumen", "ossa",
        "nadir", "gate",
      ],
      scanned: [
        "veyra", "orun", "sable", "iora", "anvil", "lumen",
        "khepri", "talun", "morn", "cinder",
      ],
      visited: [
        "haven", "veyra", "orun", "sable", "iora", "anvil",
        "lumen", "khepri", "talun", "morn", "cinder",
      ],
      at: "gate",
      selected: "gate",
      upgrades: {
        tank: true, optics: true, scoop: true, plating: true, resonator: false,
      },
      maxFuel: 125,
      maxHull: 130,
      log: [
        { site: "ORUN B", text: "· LATTICE +1 RELIC", tone: "relic" },
        { site: "SABLE", text: "· DEBRIS -26 HULL", tone: "danger" },
        { site: "CINDER", text: "· SCOOP +30 FUEL", tone: "fuel" },
        { site: "VELA GATE", text: "· SIX SLOTS LIT", tone: "event" },
      ],
      ship: { x: 700, y: 412, angle: -0.52, scale: 0.52, thrust: 0.9, rcs: 0.8 },
      routeHistory: ["veyra", "orun", "sable", "iora", "anvil"],
      mapLabels: [],
      showRange: false,
      showUpgrades: true,
      gateMode: true,
      gateOpen: true,
      gateView: { x: 760, y: 300, radius: 260, t: 1, ignite: 6 },
    });
  }

  stageShot(name, state = null) {
    if (name === "cover") this.state = state || this.coverState();
    else if (name === "scan") this.state = state || this.scanState();
    else if (name === "gate") this.state = state || this.gateState();
    else this.state = state || this.coverState();
    setScene(this.state, 0);
    setHudState(this.state);
    this.render(0);
    this.render(0);
    requestAnimationFrame(() => {
      this.render(0);
      requestAnimationFrame(() => {
        this.render(0);
        window.__shotReady = true;
      });
    });
  }

  boot() {
    const params = new URLSearchParams(window.location.search);
    this.seed = Number(params.get("seed")) || 1;
    this.resize();
    window.addEventListener("resize", () => this.resize());
    const shot = params.get("shot");
    if (shot) {
      this.stageShot(shot);
    } else {
      this.state = this.newState({ mode: "title" });
      setScene(this.state, 0);
      setHudState(this.state);
      this.render(0);
    }
    requestAnimationFrame(this.loop);
  }

  resize() {
    const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
    document.body.style.setProperty("--scale", String(Math.max(0.2, scale)));
  }

  loop(now) {
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000);
    this.last = now;
    this.clock = now / 1000;
    if (this.state) {
      this.update(dt, now);
      this.render(this.clock);
    }
    requestAnimationFrame(this.loop);
  }

  update(dt, now) {
    const state = this.state;
    if (state.jump) this.updateJump(dt);
    if (state.scan) this.updateScan(dt);
    if (state.gateApproach) this.updateGateApproach();
    if (state.toast && now > state.toast.until) state.toast = null;
    if (state.discovery && state.mode !== "scan" && now > state.discoveryUntil) {
      state.discovery = null;
    }
  }

  startGateApproach() {
    const state = this.state;
    state.mode = "gateApproach";
    state.gateOpen = true;
    state.gateApproach = { started: performance.now(), duration: 2500 };
    state.gateView = { x: 760, y: 300, radius: 60, t: 0, ignite: 0 };
    state.selected = "gate";
    state.showUpgrades = false;
    state.discovery = null;
    state.toast = null;
    state.scanBeam = false;
    state.ship = { x: 600, y: 380, angle: 0, scale: 0.62, thrust: 0.9, rcs: 0.8 };
  }

  updateGateApproach() {
    const state = this.state;
    const approach = state.gateApproach;
    if (!approach) return;
    const elapsed = performance.now() - approach.started;
    const t = Math.min(1, elapsed / approach.duration);
    const eased = 1 - Math.pow(1 - t, 3);
    state.gateView.t = t;
    state.gateView.radius = 60 + 200 * eased;
    state.gateView.ignite = Math.min(6, Math.ceil(t * 6));
    if (t >= 1) {
      state.gateApproach = null;
      this.checkEnd();
    }
  }

  updateJump() {
    const state = this.state;
    const jump = state.jump;
    const elapsed = (performance.now() - jump.started) / 1000;
    jump.t = Math.min(1, elapsed / jump.duration);
    const raw = jump.t;
    const c1 = 1.18;
    const c3 = c1 + 1;
    const t = 1 + c3 * Math.pow(raw - 1, 3) + c1 * Math.pow(raw - 1, 2);
    const u = 1 - t;
    const dxPath = jump.to.x - jump.from.x;
    const dyPath = jump.to.y - jump.from.y;
    const len = Math.hypot(dxPath, dyPath) || 1;
    const drift = Math.sin(raw * Math.PI) * 13 * (1 - raw);
    const x = u * u * jump.from.x + 2 * u * t * jump.control.x + t * t * jump.to.x
      - (dyPath / len) * drift;
    const y = u * u * jump.from.y + 2 * u * t * jump.control.y + t * t * jump.to.y
      + (dxPath / len) * drift;
    const dx = 2 * u * (jump.control.x - jump.from.x) + 2 * t * (jump.to.x - jump.control.x);
    const dy = 2 * u * (jump.control.y - jump.from.y) + 2 * t * (jump.to.y - jump.control.y);
    state.ship.x = x;
    state.ship.y = y;
    state.ship.angle = Math.atan2(dy, dx);
    state.ship.scale = 0.76;
    state.ship.thrust = 0.75 + Math.sin(raw * Math.PI) * 0.25;
    state.ship.rcs = 0.7 + Math.sin(raw * Math.PI * 3) * 0.3;
    if (jump.t >= 1) this.arrive(jump.target);
  }

  arrive(id) {
    const state = this.state;
    const site = siteById(id);
    const jump = state.jump;
    state.jump = null;
    state.at = id;
    state.minutes += jump.hours * 60;
    if (!state.charted.includes(id)) state.charted.push(id);
    if (!state.visited.includes(id)) state.visited.push(id);
    state.routeHistory = [...(state.routeHistory || []), id].slice(-5);
    const dockAngle = -0.9;
    const orbit = (site.radius || 16) + 30;
    state.ship.x = site.x + Math.cos(dockAngle) * orbit;
    state.ship.y = site.y + Math.sin(dockAngle) * orbit;
    state.ship.angle = dockAngle + Math.PI / 2;
    state.ship.scale = 0.62;
    state.ship.thrust = 0.35;
    if (id === "gate" && state.relics >= RELICS_TO_WIN) {
      state.log.push({ site: "VELA GATE", text: "· SIX SLOTS ALIGNED", tone: "relic" });
      this.startGateApproach();
      return;
    }
    if (id === "gate") {
      this.toast(`GATE SEALED · ${state.relics}/6 RELICS`, "danger");
    } else if (id === "haven") {
      this.toast("DOCKED AT HAVEN", "cyan");
    } else {
      this.toast(`ARRIVED · ${site.name}`, "cyan");
    }
    this.checkEnd();
  }

  updateScan() {
    const state = this.state;
    const scan = state.scan;
    const elapsed = (performance.now() - scan.started) / 1000;
    scan.t = Math.min(1, elapsed / scan.duration);
    state.beam = { site: scan.site, t: scan.t };
    if (scan.t >= 1) this.finishScan(scan.site);
  }

  finishScan(siteId) {
    const state = this.state;
    const site = siteById(siteId);
    state.scan = null;
    state.scanBeam = false;
    state.beam = null;
    const result = resolveScan(site);
    state.data += result.data;
    state.fuel = Math.min(state.maxFuel, state.fuel + result.fuel);
    state.hull = Math.min(state.maxHull, state.hull + result.hull);
    state.minutes += (result.bonusHours || 0) * 60;
    if (result.relic) state.relics += 1;
    state.discoveries += result.finds.length;
    if (!state.scanned.includes(siteId)) state.scanned.push(siteId);
    if (!state.charted.includes(siteId)) state.charted.push(siteId);
    if (state.upgrades.scoop) {
      state.fuel = Math.min(state.maxFuel, state.fuel + 6);
    }
    for (const find of result.finds) {
      state.log.push({
        site: site.name,
        text: `· ${findLogLabel(site, find).split("· ")[1]}`,
        tone: find.relic ? "relic" : find.fuel ? "fuel" : find.hull ? "hull" : "data",
      });
    }
    const hazard = hazardFor(site);
    if (hazard) {
      if (hazard.type === "debris") {
        state.hull -= hazard.amount;
        state.log.push({ site: shortSite(site), text: `· ${hazard.label} -${hazard.amount} HULL`, tone: "danger" });
        this.toast(`${hazard.label} HIT · -${hazard.amount} HULL`, "danger");
      } else if (hazard.type === "radiation") {
        state.fuel -= hazard.amount;
        state.log.push({ site: shortSite(site), text: `· ${hazard.label} -${hazard.amount} FUEL`, tone: "danger" });
        this.toast(`${hazard.label} HIT · -${hazard.amount} FUEL`, "danger");
      } else if (hazard.type === "quake") {
        state.minutes += hazard.amount * 60;
        state.log.push({ site: shortSite(site), text: `· ${hazard.label} +${hazard.amount} HOURS`, tone: "danger" });
        this.toast(`${hazard.label} HIT · +${hazard.amount} HOURS`, "danger");
      }
    }
    state.discovery = cardModel(site, result, state);
    state.discoveryUntil = performance.now() + 5200;
    if (state.relics >= RELICS_TO_WIN) state.gateOpen = true;
    this.checkEnd();
  }

  checkEnd() {
    const state = this.state;
    const end = checkEnd(state);
    if (!end) return;
    state.end = end;
    state.mode = end.kind;
    state.showUpgrades = false;
    state.discovery = null;
    state.scanBeam = false;
    state.toast = null;
    this.renderHud();
  }

  jumpTo(id) {
    const state = this.state;
    if (!state || state.end || state.jump || state.scan || state.mode === "title"
      || state.mode === "gate" || state.mode === "gateApproach") return;
    const site = siteById(id);
    if (!site || id === state.at) return;
    if (id === "gate" && state.relics < RELICS_TO_WIN) {
      const missing = RELICS_TO_WIN - state.relics;
      this.toast(`GATE SEALED · ${missing} RELIC${missing === 1 ? "" : "S"} MISSING`, "danger");
      return;
    }
    const cost = jumpCost(site);
    if (state.fuel < cost.fuel) {
      this.toast("NOT ENOUGH FUEL", "danger");
      return;
    }
    state.fuel -= cost.fuel;
    state.selected = id;
    state.showUpgrades = false;
    state.discovery = null;
    const from = { x: state.ship.x, y: state.ship.y };
    const to = { x: site.x, y: site.y };
    const mx = (from.x + to.x) / 2;
    const my = (from.y + to.y) / 2;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const len = Math.hypot(dx, dy) || 1;
    const bow = Math.min(110, len * 0.18);
    state.jump = {
      from,
      to,
      control: { x: mx - (dy / len) * bow, y: my + (dx / len) * bow },
      target: id,
      t: 0,
      started: performance.now(),
      duration: 1.2,
      hours: cost.hours,
    };
    state.at = null;
    state.ship.scale = 0.72;
    this.toast(`JUMP · ${cost.fuel} FUEL · ${cost.hours} HOURS`, "cyan");
  }

  scanCurrent() {
    const state = this.state;
    if (!state || state.end || state.jump || state.scan || state.mode === "title"
      || state.mode === "gate" || state.mode === "gateApproach") return;
    const site = siteById(state.at);
    if (!site || site.id === "haven" || site.id === "gate") return;
    if (state.scanned.includes(site.id)) {
      this.toast("SITE ALREADY SURVEYED", "cyan");
      return;
    }
    const hours = scanHours(state, site);
    state.minutes += hours * 60;
    state.scan = { site: site.id, t: 0, started: performance.now(), duration: 1.4 };
    state.beam = { site: site.id, t: 0 };
    state.scanBeam = true;
    state.discovery = null;
    this.toast(`SCAN · ${hours} HOURS`, "cyan");
    this.checkEnd();
  }

  buyUpgrade(id) {
    const state = this.state;
    const upgrade = upgradeById(id);
    if (!state || !upgrade || state.end || state.mode === "gateApproach") return;
    if (state.upgrades[id]) return;
    if (state.data < upgrade.cost) {
      this.toast("NOT ENOUGH DATA", "danger");
      return;
    }
    state.data -= upgrade.cost;
    state.upgrades[id] = true;
    if (id === "tank") {
      state.maxFuel += 25;
      state.fuel = Math.min(state.maxFuel, state.fuel + 25);
    } else if (id === "plating") {
      state.maxHull += 30;
      state.hull = Math.min(state.maxHull, state.hull + 30);
    }
    this.toast(`${upgrade.name} INSTALLED`, "relic");
  }

  start() {
    this.state = this.newState({
      mode: "map",
      selected: "khepri",
      mapLabels: ["haven", "gate"],
    });
    setScene(this.state, 0);
    setHudState(this.state);
    this.render(0);
  }

  restart() {
    this.state = this.newState({
      mode: "map",
      selected: "khepri",
      mapLabels: ["haven", "gate"],
    });
    setScene(this.state, 0);
    setHudState(this.state);
    this.render(0);
    this.toast("SURVEY RESET · DAY 1 06:00", "cyan");
  }

  toast(message, tone = "cyan") {
    if (!this.state) return;
    this.state.toast = { message, tone, until: performance.now() + 2600 };
  }

  select(id) {
    if (!this.state || this.state.end || this.state.mode === "title"
      || this.state.mode === "gate" || this.state.mode === "gateApproach") return;
    this.state.selected = id;
    this.renderHud();
  }

  renderHud() {
    if (!this.state) return;
    setHudState(this.state);
    renderHud();
  }

  render(now) {
    if (!this.state) return;
    setScene(this.state, now);
    this.ctx.save();
    drawSystem(this.ctx);
    this.ctx.restore();
    this.renderHud();
  }

  pointerToCanvas(event) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (1280 / rect.width),
      y: (event.clientY - rect.top) * (800 / rect.height),
    };
  }

  pickSite(point) {
    const labelId = pickLabelAt(point);
    if (labelId) return siteById(labelId);
    let best = null;
    let bestDistance = Infinity;
    for (const node of mapNodes()) {
      const d = Math.hypot(node.x - point.x, node.y - point.y);
      if (d < (node.radius || 16) + 18 && d < bestDistance) {
        best = node;
        bestDistance = d;
      }
    }
    return best;
  }

  bindInput() {
    this.canvas.addEventListener("pointerdown", (event) => {
      if (!this.state || this.state.end || this.state.mode === "title"
        || this.state.mode === "gate" || this.state.mode === "gateApproach") return;
      const point = this.pointerToCanvas(event);
      const site = this.pickSite(point);
      if (site) this.select(site.id);
    });

    window.addEventListener("keydown", (event) => {
      if (!this.state) return;
      const key = event.key.toLowerCase();
      if (key === "r") {
        this.restart();
        return;
      }
      if (this.state.end) return;
      if (this.state.mode === "title" || this.state.mode === "gate" || this.state.mode === "gateApproach") return;
      if (key === "j") this.jumpTo(this.state.selected);
      else if (key === "s") this.scanCurrent();
      else if (key === "u") {
        this.state.showUpgrades = !this.state.showUpgrades;
        this.renderHud();
      } else if (key === "escape") {
        this.state.showUpgrades = false;
        this.state.discovery = null;
        this.renderHud();
      } else if (/^[1-9]$/.test(key)) {
        const site = SITES[Number(key) - 1];
        if (site) this.select(site.id);
      }
    });

    document.addEventListener("click", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      if (target.id === "jumpBtn") {
        if (target.dataset.action === "scan") this.scanCurrent();
        else this.jumpTo(this.state.selected);
      } else if (target.id === "startBtn") this.start();
      else if (target.id === "restartBtn") this.restart();
      else if (target.id === "finalJump") {
        if (this.state && this.state.mode === "gate" && this.state.relics >= RELICS_TO_WIN) {
          this.startGateApproach();
        }
      } else if (target.dataset.buy) this.buyUpgrade(target.dataset.buy);
    });
  }
}

function shortSite(site) {
  if (site.id === "sable") return "SABLE";
  return site.name;
}

const canvas = document.getElementById("game");
canvas.width = 1280;
canvas.height = 800;
const game = new VelaReach(canvas);
game.boot();
window.__velaGame = game;
