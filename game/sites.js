export const SITES = [
  {
    id: "veyra", name: "VEYRA II", kind: "OCEAN WORLD",
    x: 600, y: 300, au: 1.8, fuel: 11, scanHours: 8,
    hazard: "none", relic: true, signal: 94, radius: 20, ring: true,
    palette: ["#2f9fb4", "#071f33", "#9ef7ff"],
    feature: "reef", labelSide: "left",
  },
  {
    id: "orun", name: "ORUN B", kind: "RUST DESERT",
    x: 760, y: 240, au: 2.4, fuel: 14, scanHours: 10,
    hazard: "ion", relic: true, signal: 92, radius: 18, ring: false,
    palette: ["#b46a3f", "#2a1008", "#ffb347"],
    feature: "dunes", labelSide: "right",
  },
  {
    id: "khepri", name: "KHEPRI", kind: "ICE MOON",
    x: 520, y: 220, au: 1.2, fuel: 8, scanHours: 6,
    hazard: "none", relic: false, signal: 8, radius: 14, ring: false,
    palette: ["#b9d7e6", "#233746", "#d9f6ff"],
    feature: "craters", special: "fuel", labelSide: "left",
  },
  {
    id: "talun", name: "TALUN", kind: "GAS GIANT",
    x: 860, y: 380, au: 3.1, fuel: 18, scanHours: 12,
    hazard: "none", relic: false, signal: 12, radius: 22, ring: false,
    palette: ["#5a7fa8", "#152033", "#9fd8ff"],
    feature: "bands", special: "data", labelSide: "right",
  },
  {
    id: "sable", name: "SABLE REACH", kind: "DERELICT",
    x: 700, y: 480, au: 3.6, fuel: 16, scanHours: 14,
    hazard: "debris", relic: true, signal: 89, radius: 17, ring: false,
    palette: ["#7d8597", "#191b22", "#ff9b7a"],
    feature: "wreck", labelSide: "right",
  },
  {
    id: "iora", name: "IORA", kind: "ANOMALY",
    x: 940, y: 300, au: 4.2, fuel: 18, scanHours: 16,
    hazard: "radiation", relic: true, signal: 96, radius: 19, ring: false,
    palette: ["#9a6cff", "#1a0b33", "#d9a6ff"],
    feature: "anomaly", labelSide: "right",
  },
  {
    id: "morn", name: "MORN", kind: "VOLCANIC",
    x: 620, y: 540, au: 2.8, fuel: 16, scanHours: 11,
    hazard: "quake", relic: false, signal: 6, radius: 18, ring: false,
    palette: ["#b5532f", "#1e0a06", "#ff8a3d"],
    feature: "cracks", special: "hull", labelSide: "left",
  },
  {
    id: "cinder", name: "CINDER SHOAL", kind: "ASTEROID BELT",
    x: 820, y: 560, au: 3.9, fuel: 21, scanHours: 9,
    hazard: "debris", relic: false, signal: 4, radius: 15, ring: false,
    palette: ["#8a7f70", "#1a1714", "#ffcf8a"],
    feature: "shoal", special: "fuel", labelSide: "right",
  },
  {
    id: "anvil", name: "ANVIL", kind: "DERELICT",
    x: 1020, y: 480, au: 5.4, fuel: 20, scanHours: 15,
    hazard: "debris", relic: true, signal: 91, radius: 18, ring: false,
    palette: ["#6e7d8f", "#10151d", "#9fc7ff"],
    feature: "drydock", labelSide: "left",
  },
  {
    id: "lumen", name: "LUMEN", kind: "RINGED GIANT",
    x: 1080, y: 260, au: 6.0, fuel: 22, scanHours: 18,
    hazard: "radiation", relic: true, signal: 97, radius: 22, ring: true,
    palette: ["#c9c2a3", "#2a2618", "#ffe9b0"],
    feature: "bands", labelSide: "left",
  },
  {
    id: "ossa", name: "OSSA", kind: "DEAD WORLD",
    x: 980, y: 620, au: 5.1, fuel: 25, scanHours: 13,
    hazard: "quake", relic: false, signal: 9, radius: 16, ring: false,
    palette: ["#6c6577", "#14101c", "#b9a6ff"],
    feature: "craters", special: "data", labelSide: "right",
  },
  {
    id: "nadir", name: "NADIR", kind: "COMET",
    x: 660, y: 660, au: 4.6, fuel: 23, scanHours: 7,
    hazard: "radiation", relic: false, signal: 5, radius: 14, ring: false,
    palette: ["#9fe8ff", "#0a2430", "#e6ffff"],
    feature: "comet", special: "data", labelSide: "left",
  },
];

export const GATE = {
  id: "gate", name: "VELA GATE", kind: "PRECURSOR RING",
  x: 1160, y: 400, au: 7.0, fuel: 24, scanHours: 6,
  hazard: "none", relic: false, signal: 0, radius: 34,
  palette: ["#ffb347", "#0a0e18", "#6ff2ff"],
  feature: "gate", labelSide: "left",
};

export const HAVEN = {
  id: "haven", name: "HAVEN", kind: "SURVEY STATION",
  x: 430, y: 480, au: 0, fuel: 6, scanHours: 0,
  hazard: "none", relic: false, signal: 0, radius: 15,
  palette: ["#9fb8d8", "#111827", "#6ff2ff"],
  feature: "station",
};

export const HAZARDS = {
  none: { label: "NONE", type: "none", amount: 0, text: "Clear approach" },
  ion: { label: "ION STORM", type: "radiation", amount: 12, text: "Charged dust front" },
  debris: { label: "METEOR DEBRIS", type: "debris", amount: 34, text: "Debris field" },
  radiation: { label: "RADIATION", type: "radiation", amount: 12, text: "Radiation belt" },
  quake: { label: "QUAKE", type: "quake", amount: 8, text: "Seismic swarm" },
};

// Action hours run 1.8x the base estimate: a full survey can reach Day 18
// while the six-relic winning line still lands around Day 14.
export function jumpHours(au) {
  return Math.round((4 + au * 2) * 1.8);
}

export function jumpCost(site) {
  return { fuel: site.fuel, hours: jumpHours(site.au) };
}

export function siteById(id) {
  if (id === "gate") return GATE;
  if (id === "haven") return HAVEN;
  return SITES.find((site) => site.id === id) || null;
}

export function mapNodes() {
  return [...SITES, GATE, HAVEN];
}
