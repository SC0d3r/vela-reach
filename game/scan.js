import { findsAt } from "./discoveries.js";
import { HAZARDS, SITES, siteById } from "./sites.js";
import { DAY_LIMIT, DAY_MINUTES, RELICS_TO_WIN } from "./config.js";

export function resolveScan(site) {
  const finds = findsAt(site.id);
  const relic = finds.find((find) => find.relic) || null;
  const data = finds.reduce((sum, find) => sum + find.data, 0);
  const fuel = finds.reduce((sum, find) => sum + find.fuel, 0);
  const hull = finds.reduce((sum, find) => sum + find.hull, 0);
  const bonusHours = finds.reduce((sum, find) => sum + find.hours, 0);
  return { site, finds, relic, data, fuel, hull, bonusHours };
}

export function scanHours(state, site) {
  const optics = state.upgrades && state.upgrades.optics ? 3 : 0;
  return Math.max(2, site.scanHours - optics);
}

export function hazardFor(site) {
  if (!site || site.hazard === "none") return null;
  const hazard = HAZARDS[site.hazard];
  return { ...hazard, site };
}

export function checkEnd(state) {
  if (state.at === "gate" && state.relics >= RELICS_TO_WIN) {
    return { kind: "win", reason: "SIX RELICS ALIGNED" };
  }
  const site = state.at ? siteById(state.at) : null;
  const where = site ? site.name : "DEEP SPACE";
  if (state.hull <= 0) return { kind: "lose", reason: `HULL BREACH AT ${where}` };
  if (state.fuel <= 0) return { kind: "lose", reason: `OUT OF FUEL AT ${where}` };
  if (state.minutes >= (DAY_LIMIT - 1) * DAY_MINUTES) {
    return { kind: "lose", reason: "DAY 18: THE GATE STAYS DARK" };
  }
  return null;
}

function nextRelicTarget(state, currentId) {
  const next = SITES.find((site) => site.relic && site.id !== currentId
    && !(state.scanned || []).includes(site.id));
  return next ? next.name : "VELA GATE";
}

export function cardModel(site, result, state) {
  const found = result.relic || result.finds[0];
  const isRelic = Boolean(result.relic);
  const data = result.data;
  const parts = [];
  if (isRelic) parts.push("+1 RELIC");
  if (data) parts.push(`+${data} DATA`);
  if (result.fuel) parts.push(`+${result.fuel} FUEL`);
  if (result.hull) parts.push(`+${result.hull} HULL`);
  const hazard = hazardFor(site);
  if (hazard) {
    if (hazard.type === "debris") parts.push(`-${hazard.amount} HULL`);
    else if (hazard.type === "radiation") parts.push(`-${hazard.amount} FUEL`);
    else if (hazard.type === "quake") parts.push(`+${hazard.amount} HOURS`);
  }
  return {
    eyebrow: isRelic ? "RELIC FOUND" : "SURVEY COMPLETE",
    name: site.name,
    line: found ? shortName(found.name) : "NO SIGNAL",
    reward: isRelic ? "+1 RELIC" : (data ? `+${data} DATA` : "SURVEY LOGGED"),
    carried: isRelic ? `CARRIED ${state.relics}/6` : "",
    dataLine: data ? `+${data} DATA` : "",
    next: isRelic ? `NEXT TARGET ${nextRelicTarget(state, site.id)}` : "",
    isRelic,
    finds: result.finds,
    relics: state.relics,
    data,
  };
}

export function findLogLabel(site, find) {
  if (find.relic) return `${site.name} · ${shortName(find.name)} +1 RELIC +${find.data} DATA`;
  if (find.fuel) return `${site.name} · ${shortName(find.name)} +${find.fuel} FUEL +${find.data} DATA`;
  if (find.hull) return `${site.name} · ${shortName(find.name)} +${find.hull} HULL +${find.data} DATA`;
  return `${site.name} · ${shortName(find.name)} +${find.data} DATA`;
}

export function shortName(name) {
  const parts = name.split(" ");
  if (name === "VEYRA BLOOM") return "BLOOM";
  if (name === "SUNKEN LATTICE") return "LATTICE";
  if (name === "CAPTAIN'S SEAL") return "SEAL";
  if (name === "SINGING VOID") return "VOID";
  if (name === "FORGE HEART") return "HEART";
  if (name === "RING CHOIR") return "CHOIR";
  return parts[0];
}

export function formatReward(result) {
  if (result.relic) return `+1 RELIC +${result.data} DATA`;
  return `+${result.data} DATA`;
}
