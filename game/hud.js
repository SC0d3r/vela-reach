import { DAY_LIMIT, DAY_MINUTES, RELICS_TO_WIN } from "./config.js";
import { SITES, GATE, HAVEN, HAZARDS, jumpCost } from "./sites.js";
import { UPGRADES, upgradeTotal } from "./upgrades.js";
import { scanHours } from "./scan.js";
import { findsAt, DISCOVERIES } from "./discoveries.js";

export function renderHud() {
  const state = current;
  if (!state) return;
  renderVitals(state);
  renderRail(state);
  renderLog(state);
  renderSiteCard(state);
  renderUpgrades(state);
  renderDiscovery(state);
  renderEnd(state);
  renderTitle(state);
  renderGate(state);
  renderToast(state);
  renderCover(state);
  renderIntent(state);
  document.body.dataset.mode = state.mode;
}

let current = null;

const el = (id) => document.getElementById(id);

function dayParts(minutes) {
  const day = Math.floor(minutes / DAY_MINUTES) + 1;
  const rem = Math.floor(minutes % DAY_MINUTES);
  const h = String(Math.floor(rem / 60)).padStart(2, "0");
  const m = String(rem % 60).padStart(2, "0");
  return { day, clock: `${h}:${m}`, label: `${day}/${DAY_LIMIT} · ${h}:${m}` };
}

function hazardCard(site) {
  const hazard = HAZARDS[site.hazard];
  if (!hazard || hazard.type === "none") {
    return { label: "RISK", value: "CLEAR", penalty: false };
  }
  const unit = hazard.type === "debris" ? "H" : hazard.type === "quake" ? "HRS" : "F";
  const sign = hazard.type === "quake" ? "+" : "−";
  return { label: hazard.label, value: `${sign}${hazard.amount}${unit}`, penalty: true };
}

function hazardIntent(site) {
  const hazard = HAZARDS[site.hazard];
  if (!hazard || hazard.type === "none") {
    return { text: `${site.name}: CLEAR SCAN · NO HAZARD`, danger: false };
  }
  const unit = hazard.type === "debris" ? "HULL" : hazard.type === "quake" ? "HOURS" : "FUEL";
  const sign = hazard.type === "quake" ? "+" : "−";
  return { text: `${hazard.label}: ON SCAN, ${sign}${hazard.amount} ${unit}`, danger: true };
}

function selectedSite(state) {
  if (state.selected === "gate") return GATE;
  if (state.selected === "haven") return HAVEN;
  return SITES.find((site) => site.id === state.selected) || SITES[0];
}

function setText(id, text) {
  const node = el(id);
  if (node) node.textContent = text;
}

function setBar(id, fraction) {
  const node = el(id);
  if (node) node.style.width = `${Math.max(0, Math.min(1, fraction)) * 100}%`;
}

function renderVitals(state) {
  const maxFuel = state.maxFuel || 100;
  const maxHull = state.maxHull || 100;
  setText("fuelValue", `${Math.max(0, Math.round(state.fuel))}/${maxFuel}`);
  setText("hullValue", `${Math.max(0, Math.round(state.hull))}/${maxHull}`);
  setText("dataValue", Math.max(0, Math.round(state.data)).toLocaleString("en-US"));
  setText("relicValue", `${state.relics}/${RELICS_TO_WIN}`);
  const day = dayParts(state.minutes);
  setText("dayValue", day.label);
  const left = Math.max(0, DAY_LIMIT - day.day);
  setText("daysLeftValue", `${left} DAY${left === 1 ? "" : "S"} LEFT`);
  setBar("fuelBar", state.fuel / maxFuel);
  setBar("hullBar", state.hull / maxHull);
  const fuelVital = el("fuelValue")?.closest(".vital");
  if (fuelVital) fuelVital.classList.toggle("low", state.fuel / maxFuel < 0.3);

  const pips = el("relicPips");
  if (pips) {
    const children = Array.from(pips.children);
    children.forEach((pip, index) => {
      pip.classList.toggle("lit", index < state.relics);
    });
  }

  const dayBar = el("dayBar");
  if (dayBar) {
    const total = (DAY_LIMIT - 1) * DAY_MINUTES;
    dayBar.style.width = `${Math.max(0, Math.min(1, state.minutes / total)) * 100}%`;
  }
}

function renderRail(state) {
  const count = el("railCount");
  const nodes = el("railNodes");
  if (!nodes) return;
  const total = SITES.length;
  const visited = (state.visited || []).filter((id) => SITES.some((site) => site.id === id));
  if (count) count.textContent = `${visited.length}/${total}`;
  if (nodes.children.length !== total) {
    nodes.replaceChildren();
    for (let i = 0; i < total; i += 1) nodes.append(document.createElement("i"));
  }
  Array.from(nodes.children).forEach((node, index) => {
    node.classList.toggle("lit", index < visited.length);
    node.classList.toggle("current", index === visited.length - 1);
  });
}

function renderLog(state) {
  const list = el("logList");
  if (!list) return;
  const entries = state.log || [];
  list.replaceChildren();
  for (const entry of entries.slice(-8).reverse()) {
    const row = document.createElement("div");
    row.className = `log-line ${entry.tone || ""}`;
    const site = document.createElement("span");
    site.className = "log-site";
    site.textContent = entry.site;
    const find = document.createElement("span");
    find.className = "log-find";
    find.textContent = entry.text;
    row.append(site, find);
    list.append(row);
  }
  if (entries.length === 0) {
    const empty = document.createElement("div");
    empty.className = "log-empty";
    empty.textContent = "NO SURVEY ENTRIES";
    list.append(empty);
  }
}

function signalFor(state, site) {
  if (!site || site.id === "haven") return null;
  if (site.id === "gate") return null;
  if (state.upgrades && state.upgrades.resonator) return site.relic ? 100 : 0;
  return site.signal;
}

function renderSiteCard(state) {
  const site = selectedSite(state);
  const card = el("siteCard");
  if (!card) return;
  const maxFuel = state.maxFuel || 100;
  setText("siteName", site.name);
  setText("siteKind", site.kind || "");

  const cost = jumpCost(site);
  const atSite = state.at === site.id;
  const scanTime = site.id === "haven" || site.id === "gate" ? 0 : scanHours(state, site);
  const signal = signalFor(state, site);
  const sealedGate = site.id === "gate" && state.relics < RELICS_TO_WIN;
  const rewardData = findsAt(site.id).reduce((sum, find) => sum + find.data, 0);

  const risk = hazardCard(site);
  const hazard = HAZARDS[site.hazard];
  const hazardActive = Boolean(hazard && hazard.type !== "none");
  const hazardUnit = hazard && hazard.type === "debris" ? "HULL" : hazard && hazard.type === "quake" ? "HOURS" : "FUEL";
  const hazardSign = hazard && hazard.type === "quake" ? "+" : "−";
  const hazardLabel = hazard && hazard.label === "ION STORM" ? "ION" : hazard ? hazard.label : "RISK";
  const reward = rewardData ? `+${rewardData} DATA` : "—";
  const chance = signal === null ? "—" : `${signal}%`;
  const canScan = atSite && site.id !== "haven" && site.id !== "gate"
    && !(state.scanned || []).includes(site.id);

  if (state.mode === "cover") {
    const scanGain = hazardActive
      ? `+${rewardData} DATA · ${chance} RELIC · ${hazardSign}${hazard.amount} ${hazardUnit}`
      : `+${rewardData} DATA · ${chance} RELIC`;
    setText("coverJumpCost", `${cost.fuel} FUEL · ${cost.hours} HOURS`);
    setText("coverJumpGain", `ARRIVE AT ${site.name}`);
    setText("coverScanCost", `${scanTime} HOURS`);
    setText("coverScanGain", scanGain);
    const afterJump = Math.max(0, Math.round(state.fuel) - cost.fuel);
    const scanFuel = hazardActive && hazardUnit === "FUEL"
      ? Math.max(0, afterJump - hazard.amount)
      : afterJump;
    const fuelLine = el("coverFuel");
    if (fuelLine) {
      const short = Math.max(0, GATE.fuel - scanFuel);
      fuelLine.innerHTML = `AFTER SCAN <b>${scanFuel}</b> FUEL · GATE <b>${GATE.fuel}</b> · <b class="short">${short} SHORT</b>`;
    }
    const remedyLine = el("coverRemedy");
    if (remedyLine) {
      const spare = scanFuel + 30 - GATE.fuel;
      remedyLine.innerHTML = `CINDER DETOUR · SCOOP <b>+30</b> · <b>${spare} SPARE</b>`;
    }
  } else if (state.mode === "scan") {
    setText("siteCostLabel", "SCAN COST");
    setText("siteJump", `${scanTime} HOURS`);
    setText("siteHazardLabel", hazardActive ? hazardLabel : "RISK");
    setText("siteHazard", hazardActive ? `${hazardSign}${hazard.amount} ${hazardUnit}` : "CLEAR");
  } else {
    setText("siteCostLabel", canScan ? "SCAN COST" : "COST");
    setText("siteJump", canScan ? `${scanTime}H` : `${cost.fuel}F · ${cost.hours}H`);
    setText("siteHazardLabel", risk.label);
    setText("siteHazard", risk.value);
  }
  setText("siteData", rewardData ? `+${rewardData}` : "—");
  setText("siteSignalLabel", "RELIC CHANCE");
  setText("siteSignal", chance);

  const hazardNode = el("siteHazard");
  if (hazardNode) hazardNode.classList.toggle("penalty", hazardActive);

  const signalNode = el("siteSignal");
  if (signalNode) {
    signalNode.classList.toggle("exact", Boolean(state.upgrades && state.upgrades.resonator && site.relic));
  }

  const hint = el("cardHint");
  if (hint) {
    if (state.mode === "cover") {
      hint.textContent = "";
    } else if (state.mode === "scan") {
      hint.textContent = `SCAN ${scanTime}H · ${state.relics}/6`;
    } else {
      const spend = canScan ? `SCAN ${scanTime}H` : `${cost.fuel}F·${cost.hours}H`;
      hint.textContent = `${spend} → ${reward}·${chance}·${risk.penalty ? risk.value : "CLEAR"}`;
    }
  }

  const deadline = el("cardDeadline");
  if (deadline) {
    const liveScan = state.mode === "scan";
    deadline.classList.toggle("hidden", !liveScan);
    if (liveScan) deadline.textContent = "SCAN RESOLVES 0:12";
  }

  const jump = el("jumpBtn");
  if (jump) {
    jump.dataset.action = canScan ? "scan" : "jump";
    jump.disabled = Boolean(state.end)
      || (!canScan && (atSite || (!sealedGate && state.fuel < cost.fuel)));
    jump.classList.toggle("disabled", jump.disabled);
    if (state.mode === "scan") {
      jump.textContent = `SCAN ${scanTime}H`;
    } else {
      jump.textContent = canScan
        ? `SCAN ${scanTime}H`
        : atSite
          ? ((state.scanned || []).includes(site.id) ? "SURVEYED" : "ARRIVED")
          : sealedGate
            ? "SEALED"
            : site.id === "gate" && state.relics >= RELICS_TO_WIN ? "FINAL JUMP" : "JUMP";
    }
  }

  card.classList.toggle("is-gate", site.id === "gate");
  card.classList.toggle("is-relic", Boolean(site.relic));
}

function renderUpgrades(state) {
  const panel = el("upgradePanel");
  const list = el("upgradeList");
  if (!panel || !list) return;
  panel.classList.toggle("hidden", !state.showUpgrades);
  panel.classList.toggle("gate-mode", Boolean(state.gateMode));
  if (!state.showUpgrades) return;

  const spent = upgradeTotal(state);
  setText("upgradeHead", state.gateMode ? "REFIT PROGRESSION" : "UPGRADES");
  setText("upgradeData", Math.round(state.data).toLocaleString("en-US"));
  setText("upgradeSpentFoot", "");

  const meter = el("upgradeMeter");
  if (meter) {
    meter.classList.toggle("hidden", !state.gateMode);
    if (state.gateMode) {
      const owned = UPGRADES.filter((upgrade) => state.upgrades[upgrade.id]).length;
      setText("upgradeMeterLabel", `${owned}/${UPGRADES.length} INSTALLED`);
      setText("upgradeSpent", `${spent.toLocaleString("en-US")} SPENT`);
      const bar = el("upgradeMeterBar");
      if (bar) bar.style.width = `${(owned / UPGRADES.length) * 100}%`;
    }
  }

  list.replaceChildren();

  if (state.gateMode) {
    [UPGRADES[0], UPGRADES[1], UPGRADES[2], UPGRADES[4]].forEach((upgrade, index) => {
      const owned = Boolean(state.upgrades[upgrade.id]);
      const row = document.createElement("div");
      row.className = `upgrade-row gate-row ${owned ? "owned" : "available"}`;
      const number = document.createElement("div");
      number.className = "gate-index";
      number.textContent = String(index + 1).padStart(2, "0");
      const main = document.createElement("div");
      main.className = "upgrade-main";
      const name = document.createElement("div");
      name.className = "upgrade-name";
      name.textContent = upgrade.name;
      main.append(name);
      const status = document.createElement("div");
      status.className = "gate-status";
      status.textContent = owned ? "OWNED" : `${upgrade.cost} DATA`;
      row.append(number, main, status);
      list.append(row);
    });
    return;
  }

  for (const upgrade of UPGRADES) {
    const owned = Boolean(state.upgrades[upgrade.id]);
    const affordable = state.data >= upgrade.cost;
    const row = document.createElement("div");
    row.className = `upgrade-row ${owned ? "owned" : ""}`;
    const main = document.createElement("div");
    main.className = "upgrade-main";
    const name = document.createElement("div");
    name.className = "upgrade-name";
    name.textContent = upgrade.name;
    const line = document.createElement("div");
    line.className = "upgrade-line";
    line.textContent = upgrade.line;
    main.append(name, line);
    const button = document.createElement("button");
    button.className = "upgrade-buy";
    button.dataset.buy = upgrade.id;
    button.textContent = owned ? "OWNED" : `BUY ${upgrade.cost}`;
    button.disabled = owned || !affordable;
    row.append(main, button);
    list.append(row);
  }
}

function renderDiscovery(state) {
  const card = el("discoveryCard");
  if (!card) return;
  const model = state.discovery;
  card.classList.toggle("hidden", !model);
  if (!model) return;
  card.classList.toggle("is-relic", Boolean(model.isRelic));
  setText("discEyebrow", model.eyebrow);
  setText("discName", model.name);
  setText("discLine", model.line);
  setText("discReward", model.reward);
  setText("discCarried", model.carried || "");
  setText("discData", model.dataLine || "");
  setText("discNext", model.next || "");
  drawRelicGlyph(el("discGlyph"), model);
}

function drawRelicGlyph(canvas, model) {
  if (!canvas) return;
  canvas.classList.toggle("hidden", !model || !model.isRelic);
  if (!model || !model.isRelic) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, 120, 120);
  ctx.save();
  ctx.translate(60, 60);
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(111,242,255,0.95)";
  ctx.fillStyle = "rgba(6,16,28,0.9)";
  const hex = (cx, cy, radius) => {
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const angle = Math.PI / 6 + (i * Math.PI) / 3;
      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };
  hex(0, 0, 26);
  ctx.fillStyle = "rgba(255,179,71,0.92)";
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(12, 0);
  ctx.lineTo(0, 12);
  ctx.lineTo(-12, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(6,16,28,0.9)";
  for (let i = 0; i < 6; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 3;
    hex(Math.cos(angle) * 40, Math.sin(angle) * 40, 8);
  }
  ctx.restore();
}

function renderEnd(state) {
  const overlay = el("endOverlay");
  if (!overlay) return;
  const end = state.end;
  overlay.classList.toggle("hidden", !end);
  if (!end) return;
  const win = end.kind === "win";
  overlay.classList.toggle("win", win);
  overlay.classList.toggle("lose", !win);
  setText("endTitle", win ? "WIN, THE GATE OPENS" : "LOSE");
  setText("endReason", win ? "SIX RELICS ALIGNED" : end.reason || "");

  const summary = el("endSummary");
  if (!summary) return;
  const days = Math.max(1, Math.floor(state.minutes / DAY_MINUTES));
  const rows = [
    ["DAYS USED", `${days} DAYS`],
    ["FUEL LEFT", `${Math.max(0, Math.round(state.fuel))}/${state.maxFuel}`],
    ["HULL LEFT", `${Math.max(0, Math.round(state.hull))}/${state.maxHull}`],
    ["DATA · RELICS", `${Math.round(state.data).toLocaleString("en-US")} · ${state.relics}/6`],
  ];
  summary.replaceChildren();
  for (const [label, value] of rows) {
    const row = document.createElement("div");
    row.className = "end-summary-row";
    const left = document.createElement("span");
    left.className = "end-summary-label";
    left.textContent = label;
    const right = document.createElement("span");
    right.className = "end-summary-value";
    right.textContent = value;
    row.append(left, right);
    summary.append(row);
  }
}

function renderTitle(state) {
  const screen = el("titleScreen");
  if (screen) screen.classList.toggle("hidden", state.mode !== "title");
}

function renderGate(state) {
  const overlay = el("gateOverlay");
  if (!overlay) return;
  const gate = state.mode === "gate" || state.mode === "gateApproach";
  overlay.classList.toggle("hidden", !gate);
  if (!gate) return;
  setText("gateRelics", `${state.relics}/6 RELICS`);
  setText("gateFinds", `${state.discoveries}/24 FINDS`);
  setText("gateDeadline", "GATE CLOSES IN 4 HOURS");
  const day = dayParts(state.minutes);
  setText("gateDay", `DAY ${day.day} / ${DAY_LIMIT}`);
  setText("gateFuel", `FUEL ${Math.round(state.fuel)} / ${state.maxFuel || 100}`);
  setText("runContext", `VELA REACH / DAY ${day.day} ${day.clock} / GATE APPROACH`);
}

function renderIntent(state) {
  const strip = el("controlsHint");
  if (!strip) return;
  const intent = hazardIntent(selectedSite(state));
  const node = el("hazardIntent");
  if (node) node.textContent = intent.text;
  strip.classList.toggle("danger", intent.danger);
}

function renderToast(state) {
  const toast = el("toast");
  if (!toast) return;
  const show = Boolean(state.toast) && state.mode !== "cover" && !state.end;
  toast.className = `toast ${state.toast ? state.toast.tone : ""}`;
  toast.classList.toggle("hidden", !show);
  if (show) toast.textContent = state.toast.message;
}

function renderCover(state) {
  const line = el("coverContent");
  if (line) {
    line.innerHTML = `${SITES.length} WORLDS · ${DISCOVERIES.length} FINDS · ${UPGRADES.length} REFITS<br>RAISE ${RELICS_TO_WIN} RELICS · GATE BY DAY ${DAY_LIMIT}`;
  }
  const toast = el("coverToast");
  if (!toast) return;
  const model = state.coverDiscovery;
  const show = state.mode === "cover" && Boolean(model);
  toast.classList.toggle("hidden", !show);
  if (show) toast.textContent = `${model.label}: ${model.name} +${model.data} DATA`;
}


export function setHudState(state) {
  current = state;
}
