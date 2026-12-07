// config.js — every tuning number and every named place in the Kestrel Reach.
// One job: hold the game's constants and planet definitions so the rest of the
// code reads like the fiction instead of a pile of magic numbers.

// World size in world units; the camera follows the ship inside it.
export const WORLD_SIZE = 4200;
export const WORLD_HALF = WORLD_SIZE / 2;

// Canvas the game draws into (the page sizes it to the window).
export const VIEW_W = 1280;
export const VIEW_H = 800;

// Ship flight model.
export const SHIP = {
  radius: 14,
  thrustAccel: 150, // world units per second^2 while the main engine burns
  turnRate: 3.4, // radians per second
  brakeAccel: 120, // retro-thrusters
  maxSpeed: 340,
  fuelBurn: 5.2, // fuel per second of full thrust
  brakeBurn: 2.0,
  scanRange: 190, // must be this close to a body to scan it
  dockRange: 120, // must be this close to the home station to dock
  hullMax: 100,
  fuelMax: 100,
};

// Mission economy: what a scan is worth, what a rescue costs.
export const ECONOMY = {
  scanScience: 120, // science points per planet surveyed
  anomalyScience: 180, // per anomaly resolved
  mineralYieldMin: 8,
  mineralYieldMax: 26, // minerals found on a surveyed planet
  mineralPrice: 6, // credits per mineral when sold at the station
  fuelCanister: 30, // fuel found in a cache
  dockRefuelRate: 22, // fuel per second while docked
  dockRepairRate: 12, // hull per second while docked
  asteroidDamage: 14, // hull lost per rock hit
  asteroidCooldownSec: 0.9, // mercy window between rock hits
};

// Mission clock: one Sol lasts this long in real seconds; the expedition
// must finish before the supply window closes.
export const MISSION = {
  solSeconds: 150,
  lastSol: 12, // the window closes at the end of Sol 12
  planetsToSurvey: 6,
};

// Planets of the Kestrel Reach. Original names, written for this game.
// orbit: distance from the system star; angle: where it sits on its orbit;
// size: draw radius; color: its surface; blurb: what the first scan says.
export const PLANETS = [
  { name: 'Emberfall', orbit: 560, angle: 0.6, size: 46, color: '#c65b33',
    blurb: 'A scorched ember world. Glass deserts glitter where lava seas cooled.' },
  { name: 'Tidehollow', orbit: 780, angle: 2.4, size: 54, color: '#3f7fb8',
    blurb: 'Ocean world. Tidal caves breathe in and out with the twin moons.' },
  { name: 'Vermilion Steppe', orbit: 980, angle: 4.1, size: 42, color: '#b8455a',
    blurb: 'Rust-red plains. Wind-carved arches hide old riverbeds.' },
  { name: 'Pale Choir', orbit: 1180, angle: 5.5, size: 38, color: '#c9d4e6',
    blurb: 'Ice world. Frozen geysers sing when the star rises.' },
  { name: 'Gallowglass', orbit: 1380, angle: 1.5, size: 60, color: '#6f8f4f',
    blurb: 'Jungle giant. Canopy storms roll across continents of green.' },
  { name: 'Ashen Vigil', orbit: 1560, angle: 3.3, size: 34, color: '#8a7f70',
    blurb: 'Dead rock, watchful craters. Something glints in the dark side.' },
];

// Deep-space anomalies: strange signals worth chasing.
export const ANOMALIES = [
  { name: 'The Whisper Beacon', blurb: 'A beacon older than the Reach, still counting down.' },
  { name: 'Derelict Ark', blurb: 'A generation ship, dark for a century. Its log survives.' },
  { name: 'Ion Bloom', blurb: 'A flower of charged gas, blooming once a decade.' },
];

// Asteroid belts: rings of drifting rock between the inner and outer planets.
export const BELTS = [
  { orbit: 880, count: 26, spread: 90 },
  { orbit: 1280, count: 34, spread: 110 },
];

// Colours of the fiction, shared by the renderer and the HUD.
export const COLORS = {
  bg: '#04060f',
  star: '#dfe9ff',
  hudPanel: 'rgba(8, 16, 34, 0.82)',
  hudLine: 'rgba(120, 180, 255, 0.45)',
  hudText: '#cfe1ff',
  hudDim: '#7d93b8',
  accent: '#ffd166',
  danger: '#ff5d5d',
  ok: '#7ee787',
  fuel: '#ffb454',
  hull: '#6ee7a0',
  science: '#9ecbff',
};
