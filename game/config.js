export const RULE="Every jump costs fuel and hours; every find changes the route";
export const TITLE = "VELA REACH";
export const SUBTITLE = "SURVEY SHIP HALCYON";
export const WIN = "WIN: 6 relics at the Gate before Day 18.";
export const LOSE = "LOSE: fuel, hull, or the clock.";
export const COUNTS = [
  "12 WORLDS · 24 FINDS",
  "6 RELICS · 5 UPGRADES · 1 GATE",
];
export const CONTROL_HINT = "CLICK SITE · J JUMP · S SCAN · U UPGRADES";

export const CANVAS = { w: 1280, h: 800 };
export const START = {
  fuel: 100,
  hull: 100,
  data: 0,
  relics: 0,
  minutes: 360,
};
export const MAX_FUEL = 100;
export const MAX_HULL = 100;
export const DAY_LIMIT = 18;
export const DAY_MINUTES = 1440;
export const RELICS_TO_WIN = 6;

export const COLORS = {
  void: "#05070f",
  deep: "#0b1224",
  panel: "rgba(8,12,22,0.82)",
  line: "rgba(120,200,255,0.30)",
  amber: "#ffb347",
  cyan: "#6ff2ff",
  danger: "#ff5a5a",
  success: "#6bff9e",
  hull: "#d8dee9",
  cream: "#f2eee4",
  muted: "rgba(242,238,228,0.62)",
  ink: "#0a0e18",
};

export const FONT = '"DejaVu Sans", "Liberation Sans", Arial, sans-serif';
export const FONT_COND = '"DejaVu Sans Condensed", "Liberation Sans Narrow", Arial, sans-serif';

export const SHOT_STATES = ["cover", "scan", "gate"];
