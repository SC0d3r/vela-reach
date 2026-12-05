import { DAY_LIMIT, DAY_MINUTES, RELICS_TO_WIN } from "./config.js";
import { SITES, GATE, HAVEN, HAZARDS, jumpCost } from "./sites.js";
import { UPGRADES, upgradeTotal } from "./upgrades.js";
import { scanHours } from "./scan.js";
import { findsAt } from "./discoveries.js";

export function renderHud() {
  const state = current;
  if (!state) return;
  renderVitals(state);
  renderLog(state);
  renderSiteCard(state);
  renderUpgrades(state);
  renderDiscovery(state);
  renderEnd(state);
  renderTitle(state);
  renderGate(state);
  renderToast(state);
  const hint = el("controlsHint");
  if (hint) hint.classList.toggle("hidden", state.mode === "title");
  document.body.dataset.mode = state.mode;
}

let current = null;

const el = (id) => document.getElementById(id);

function formatDay(minutes) {
  const day = Math.floor(minutes / DAY_MINUTES) + 1;
  const rem = Math.floor(minutes % DAY_MINUTES);
  const h = String(Math.floor(rem / 60)).padStart(2, "0");
  const m = String(rem % 60).padStart(2, "0");
  return `${day} · ${h}:${m}`;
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
  setText("gateValue", `AT GATE ${state.relics}/${RELICS_TO_WIN}`);
  setText("dayValue", formatDay(state.minutes));
  setBar("fuelBar", state.fuel / maxFuel);
  setBar("hullBar", state.hull / maxHull);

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
  setText("siteName", site.name);

  const cost = jumpCost(site);
  const atSite = state.at === site.id;
  const scanTime = site.id === "haven" || site.id === "gate" ? 0 : scanHours(state, site);
  const signal = signalFor(state, site);
  const sealedGate = site.id === "gate" && state.relics < RELICS_TO_WIN;
  const rewardData = findsAt(site.id).reduce((sum, find) => sum + find.data, 0);

  setText("siteJump", `${cost.fuel}F · ${cost.hours}H`);
  setText("siteData", rewardData ? `+${rewardData}` : "—");
  setText("siteHazardLabel", "HAZARD");
  setText("siteHazard", HAZARDS[site.hazard] ? HAZARDS[site.hazard].label : "NONE");
  setText("siteSignalLabel", site.id === "gate" ? "AT GATE" : "SIGNAL");
  setText(
    "siteSignal",
    site.id === "gate"
      ? `${state.relics}/${RELICS_TO_WIN}`
      : signal === null ? "—" : `${signal}%`,
  );

  const signalNode = el("siteSignal");
  if (signalNode) {
    signalNode.classList.toggle("exact", Boolean(state.upgrades && state.upgrades.resonator && site.relic));
  }

  const jump = el("jumpBtn");
  if (jump) {
    jump.disabled = Boolean(state.end) || atSite || (!sealedGate && state.fuel < cost.fuel);
    jump.classList.toggle("disabled", jump.disabled);
    jump.textContent = atSite
      ? ((state.scanned || []).includes(site.id) ? "SURVEYED" : "ARRIVED")
      : sealedGate
        ? "SEALED"
        : site.id === "gate" && state.relics >= RELICS_TO_WIN ? "FINAL JUMP" : "JUMP";
  }

  const scan = el("scanBtn");
  if (scan) {
    const canScan = Boolean(state.at === site.id && site.id !== "haven" && site.id !== "gate" && !(state.scanned || []).includes(site.id));
    scan.classList.toggle("hidden", !canScan);
    scan.disabled = !canScan;
    scan.textContent = canScan ? `SCAN ${scanTime}H` : "SCAN";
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
  setText("upgradeSpentFoot", state.gateMode ? ` · ${spent.toLocaleString("en-US")} SPENT` : "");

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
    UPGRADES.forEach((upgrade, index) => {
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
      status.textContent = owned ? "OWNED" : "AVAILABLE";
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
  setText("gateAnchorRelics", `${state.relics}/6`);
}

function renderToast(state) {
  const toast = el("toast");
  if (!toast) return;
  const show = Boolean(state.toast) && state.mode !== "cover" && !state.end;
  toast.className = `toast ${state.toast ? state.toast.tone : ""}`;
  toast.classList.toggle("hidden", !show);
  if (show) toast.textContent = state.toast.message;
}


export function setHudState(state) {
  current = state;
}
