// Every tuning number, colour and place name for Starfall Drift in one place.
// The playfield is a fixed 1280x800 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size. The left 960 px are open
// space; the right 320 px are the discovery-log panel. The top 64 px are the HUD.
export const VIEW = { width: 1280, height: 800 };
export const HUD_HEIGHT = 64;
export const LOG_X = 960;
export const PLAY = { x: 8, y: HUD_HEIGHT + 8, width: 944, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const SHIP = {
  radius: 14,
  thrust: 430,
  maxSpeed: 330,
  drag: 0.55,
  // The launch point is a corner of the sector, clear of every site, so
  // the first scan is a short flight and the far sites are a real decision.
  startX: 120,
  startY: 130,
};

export const FUEL = {
  max: 100,
  start: 100,
  thrustDrain: 2.2,
  idleDrain: 0.22,
  podRefill: 25,
  lowAt: 25,
};

export const HULL = { max: 100, start: 100, hitDamage: 34, invulnerable: 1.2 };

export const SCAN = { rangeBonus: 72, cooldown: 0.8, points: 120, crystals: 6 };

export const CRYSTAL = { points: 50, fuel: 4, count: 10, radius: 9 };
export const POD = { count: 4, radius: 11 };

/** Seconds a scan channel or a hit flash is shown; purely cosmetic. */
export const FLASH = { scan: 0.9, hit: 0.5 };

/**
 * The six sites worth reaching. Each has a name, a colour, a size, a fixed
 * spot on the map and one discovery: the fact the log records when it is scanned.
 * Kestrel Relay is a derelict station, not a planet — it refuels the ship.
 */
export const SITES = [
  { name: 'Aurelia', kind: 'planet', color: '#f2b544', ring: false, radius: 46, x: 218, y: 218, fact: 'Crystal fields under a thin amber sky', crystals: 6, fuel: 0 },
  { name: 'Thalassa', kind: 'planet', color: '#39c2c9', ring: false, radius: 54, x: 758, y: 178, fact: 'A world ocean, warm at the equator', crystals: 6, fuel: 0 },
  { name: 'Pyrrhos', kind: 'planet', color: '#e5534b', ring: false, radius: 40, x: 512, y: 428, fact: 'Volcanoes venting iron-rich ash', crystals: 6, fuel: 0 },
  { name: 'Vesper', kind: 'planet', color: '#9b7ede', ring: true, radius: 58, x: 176, y: 622, fact: 'Rings of ice over violet clouds', crystals: 6, fuel: 0 },
  { name: 'Nereid', kind: 'planet', color: '#7ec8f2', ring: false, radius: 36, x: 856, y: 566, fact: 'Glaciers hiding a liquid sea', crystals: 6, fuel: 0 },
  { name: 'Kestrel Relay', kind: 'station', color: '#c8ccd4', ring: false, radius: 30, x: 636, y: 668, fact: 'Derelict relay — its tanks still hold fuel', crystals: 2, fuel: 30 },
];

export const ASTEROIDS = [
  { x: 330, y: 330, vx: 14, vy: -9, radius: 22, seed: 3 },
  { x: 660, y: 300, vx: -11, vy: 13, radius: 17, seed: 7 },
  { x: 420, y: 560, vx: 9, vy: 11, radius: 26, seed: 11 },
  { x: 820, y: 380, vx: -16, vy: -7, radius: 19, seed: 5 },
  { x: 250, y: 470, vx: 12, vy: 8, radius: 15, seed: 9 },
  { x: 740, y: 640, vx: -9, vy: -12, radius: 21, seed: 13 },
  { x: 560, y: 150, vx: 15, vy: 10, radius: 16, seed: 17 },
  { x: 120, y: 380, vx: -13, vy: 9, radius: 18, seed: 21 },
];

export const PALETTE = {
  backdrop: '#070a16',
  space: '#0b1026',
  panel: '#12172e',
  panelEdge: '#2a3358',
  hud: '#0d1226',
  text: '#eef1f5',
  muted: '#9aa3bd',
  accent: '#ffd166',
  fuel: '#4fc3f7',
  hull: '#7ee081',
  danger: '#e5534b',
  crystal: '#7df9ff',
  ship: '#ffd166',
  logText: '#c9d2e8',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'starfall-drift.best';
