export const UPGRADES = [
  {
    id: "tank", name: "AUXILIARY TANK", cost: 400,
    line: "+25 MAX FUEL", detail: "A bladder tank bolted into the cargo spine.",
    tag: "FUEL",
  },
  {
    id: "optics", name: "LONG OPTICS", cost: 500,
    line: "SCAN TIME -3H", detail: "A wider aperture reads a site in fewer hours.",
    tag: "SCAN",
  },
  {
    id: "scoop", name: "FUEL SCOOP", cost: 700,
    line: "+6 FUEL PER SCAN", detail: "The scoop skims volatiles while the array works.",
    tag: "FUEL",
  },
  {
    id: "plating", name: "HULL PLATING", cost: 350,
    line: "+30 HULL", detail: "Layered ceramic over the pressure frames.",
    tag: "HULL",
  },
  {
    id: "resonator", name: "RELIC RESONATOR", cost: 650,
    line: "EXACT RELIC SITES", detail: "The resonator reads a relic's exact signal.",
    tag: "RELIC",
  },
];

export function upgradeById(id) {
  return UPGRADES.find((upgrade) => upgrade.id === id) || null;
}

export function upgradeTotal(state) {
  return UPGRADES.reduce((sum, upgrade) => sum + (state.upgrades[upgrade.id] ? upgrade.cost : 0), 0);
}
