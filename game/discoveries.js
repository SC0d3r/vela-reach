export const DISCOVERIES = [
  {
    id: "veyra-bloom", site: "veyra", name: "VEYRA BLOOM", relic: true,
    short: "A reef that sings", text: "A bioluminescent reef answers the ship's sonar.",
    data: 140, fuel: 0, hull: 0, hours: 0,
  },
  {
    id: "veyra-gardens", site: "veyra", name: "TIDAL GARDENS", relic: false,
    short: "Terraces under ice", text: "Stepped gardens survive beneath the frozen shelf.",
    data: 0, fuel: 0, hull: 0, hours: 0,
  },
  {
    id: "orun-lattice", site: "orun", name: "SUNKEN LATTICE", relic: true,
    short: "A frame in the rust", text: "A precursor lattice holds its shape under the dunes.",
    data: 120, fuel: 0, hull: 0, hours: 0,
  },
  {
    id: "orun-archive", site: "orun", name: "DUST ARCHIVE", relic: false,
    short: "Maps in the dust", text: "Sealed tiles are scratched with routes to old stars.",
    data: 110, fuel: 0, hull: 0, hours: 0,
  },
  {
    id: "sable-seal", site: "sable", name: "CAPTAIN'S SEAL", relic: true,
    short: "A cipher ring", text: "The lost survey captain left a cipher ring in the cold.",
    data: 130, fuel: 0, hull: 0, hours: 0,
  },
  {
    id: "sable-berths", site: "sable", name: "COLD BERTHS", relic: false,
    short: "Forty empty bunks", text: "Forty bunks, forty names, and no bodies aboard.",
    data: 100, fuel: 0, hull: 0, hours: 0,
  },
  {
    id: "iora-void", site: "iora", name: "SINGING VOID", relic: true,
    short: "A harmonic shard", text: "A harmonic shard answers every call the Halcyon makes.",
    data: 150, fuel: 0, hull: 0, hours: 0,
  },
  {
    id: "iora-choir", site: "iora", name: "RADIATION CHOIR", relic: false,
    short: "Static with a voice", text: "The static repeats your call sign in a borrowed voice.",
    data: 120, fuel: 0, hull: 0, hours: 0,
  },
  {
    id: "anvil-heart", site: "anvil", name: "FORGE HEART", relic: true,
    short: "A warm dead core", text: "A dead shipyard's core still ticks with old heat.",
    data: 160, fuel: 0, hull: 0, hours: 0,
  },
  {
    id: "anvil-ghosts", site: "anvil", name: "DRYDOCK GHOSTS", relic: false,
    short: "Welds of a fleet", text: "Weld scars outline a fleet that never launched.",
    data: 130, fuel: 0, hull: 0, hours: 0,
  },
  {
    id: "lumen-choir", site: "lumen", name: "RING CHOIR", relic: true,
    short: "Ice cut to a note", text: "The ice rings are carved into one long, low note.",
    data: 170, fuel: 0, hull: 0, hours: 0,
  },
  {
    id: "lumen-veil", site: "lumen", name: "LUMEN VEIL", relic: false,
    short: "A storm that glows", text: "A storm belt glows from within its own weather.",
    data: 140, fuel: 0, hull: 0, hours: 0,
  },
  {
    id: "khepri-well", site: "khepri", name: "ICE WELL", relic: false,
    short: "Fuel under crust", text: "A clean fuel seam runs beneath the ice shelf.",
    data: 60, fuel: 30, hull: 0, hours: 0,
  },
  {
    id: "khepri-camp", site: "khepri", name: "FROZEN SURVEY", relic: false,
    short: "A camp mid-sentence", text: "A survey camp was abandoned in the middle of a sentence.",
    data: 70, fuel: 0, hull: 0, hours: 0,
  },
  {
    id: "talun-bands", site: "talun", name: "STORM BANDS", relic: false,
    short: "Weather mapped", text: "The gas giant's weather is mapped in eleven bands.",
    data: 180, fuel: 0, hull: 0, hours: 0,
  },
  {
    id: "talun-siphon", site: "talun", name: "HELIUM WELL", relic: false,
    short: "A siphon breathing", text: "A helium siphon still breathes at the edge of the storm.",
    data: 120, fuel: 0, hull: 0, hours: 0,
  },
  {
    id: "morn-forge", site: "morn", name: "ASH FORGE", relic: false,
    short: "A caldera that heals", text: "The caldera's heat can weld fresh plate to a hull.",
    data: 80, fuel: 0, hull: 12, hours: 0,
  },
  {
    id: "morn-tide", site: "morn", name: "OBSIDIAN TIDE", relic: false,
    short: "Glass waves", text: "Glass waves stand frozen in the middle of breaking.",
    data: 90, fuel: 0, hull: 0, hours: 0,
  },
  {
    id: "cinder-depot", site: "cinder", name: "CINDER DEPOT", relic: false,
    short: "A buoy in the rocks", text: "A depot buoy still spins among the broken rock.",
    data: 80, fuel: 30, hull: 0, hours: 0,
  },
  {
    id: "cinder-choir", site: "cinder", name: "GRAVEL CHOIR", relic: false,
    short: "Rocks in rhythm", text: "The asteroids click together in a slow, regular rhythm.",
    data: 110, fuel: 0, hull: 0, hours: 0,
  },
  {
    id: "ossa-orbit", site: "ossa", name: "DEAD ORBIT", relic: false,
    short: "A world stopped", text: "The world stopped turning long before the survey arrived.",
    data: 190, fuel: 0, hull: 0, hours: 0,
  },
  {
    id: "ossa-city", site: "ossa", name: "BONE CITY", relic: false,
    short: "Salt and old iron", text: "Spires of salt and iron rise where a city should be.",
    data: 130, fuel: 0, hull: 0, hours: 0,
  },
  {
    id: "nadir-tail", site: "nadir", name: "COMET TAIL", relic: false,
    short: "Volatiles in the tail", text: "The comet's tail is rich in volatiles and old ice.",
    data: 170, fuel: 0, hull: 0, hours: 0,
  },
  {
    id: "nadir-signal", site: "nadir", name: "NIGHT SIGNAL", relic: false,
    short: "A pulse in the coma", text: "A repeating pulse hides inside the comet's coma.",
    data: 140, fuel: 0, hull: 0, hours: 0,
  },
];

export const RELICS = DISCOVERIES.filter((find) => find.relic);

export function findsAt(siteId) {
  return DISCOVERIES.filter((find) => find.site === siteId);
}

export function relicAt(siteId) {
  return DISCOVERIES.find((find) => find.site === siteId && find.relic) || null;
}

export function discoveryById(id) {
  return DISCOVERIES.find((find) => find.id === id) || null;
}
