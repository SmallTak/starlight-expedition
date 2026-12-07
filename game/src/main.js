// main.js — the game itself: wires input, ship, world, scanner, audio and the
// renderer into one loop, and owns the phase machine (title → playing →
// paused → won / lost) plus the mission clock, docking, asteroid collisions
// and the win/lose rules. Open game/index.html in a desktop browser to play.

import { ECONOMY, MISSION, SHIP, VIEW_W, VIEW_H } from './config.js';
import { generateSystem, updateWorld, nearestUnsurveyedPlanet, surveyedCount, dist } from './world.js';
import { createShip, updateShip, isDocked, hitAsteroid } from './ship.js';
import { createInput, attachInput, readControls, pressed } from './input.js';
import { createLog, addLog, formatClock } from './log.js';
import { createScan, updateScan, sellMinerals, SCAN_SECONDS } from './scan.js';
import { createAudio, ensureAudio, beep, discoveryChime, damageBuzz, setThrustHum } from './audio.js';
import { render } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// Fit the 1280x800 view to the window while keeping its shape.
function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

/** A whole fresh expedition, seeded so every run starts from the same Reach. */
function createState(seed) {
  const world = generateSystem(seed);
  const state = {
    seed,
    world,
    ship: createShip(),
    scan: createScan(),
    log: createLog(),
    input: createInput(),
    audio: createAudio(),
    phase: 'title', // title | playing | paused | won | lost
    time: 0, // mission seconds since launch
    sol: 1,
    clockText: 'Sol 1 · 00:00',
    science: 0,
    minerals: 0,
    credits: 0,
    navTarget: null,
    nextTarget: null,
    objectiveHint: 'Survey Emberfall first — the ember world, close in.',
    docked: false,
    fuelWarning: false,
    loseReason: '',
    frozen: false, // a screenshot preset: render once, never advance
  };
  return state;
}

let state = createState(1);
attachInput(state.input, canvas);
addLog(state.log, 1, 0, 'Expedition launched from Lantern Gate. The Reach awaits.');

// Screenshot mode: ?shot=start|play|survey|end&seed=N renders one frozen frame.
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') || '1') || 1;
if (shotName) {
  state = createState(shotSeed);
  attachInput(state.input, canvas);
  state.frozen = applyShot(state, shotName, shotSeed);
  render(ctx, state);
} else {
  requestAnimationFrame(loop);
}

let last = performance.now();

function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  step(dt);
  render(ctx, state);
  requestAnimationFrame(loop);
}

/** Advance the game one frame. */
function step(dt) {
  const input = state.input;

  // Any key or click on the title screen launches the expedition.
  if (state.phase === 'title') {
    if (input.keys.size > 0 || input.click) {
      ensureAudio(state.audio);
      state.phase = 'playing';
      input.keys.clear();
      input.click = null;
      addLog(state.log, state.sol, state.time, 'Wayfarer is underway. Good hunting, Captain.');
    }
    return;
  }

  // Restart after the end screens.
  if (state.phase === 'won' || state.phase === 'lost') {
    if (pressed(input, 'r')) restart();
    return;
  }

  // Pause and mute work from anywhere in play.
  if (pressed(input, 'p')) {
    state.phase = state.phase === 'paused' ? 'playing' : 'paused';
    setThrustHum(state.audio, false);
  }
  if (pressed(input, 'm')) {
    state.audio.muted = !state.audio.muted;
    if (state.audio.muted) setThrustHum(state.audio, false);
  }
  if (state.phase === 'paused') return;

  // Click on the map sets a navigation target (world coordinates).
  if (input.click) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const sx = input.click.x * scaleX;
    const sy = input.click.y * scaleY;
    state.navTarget = {
      x: state.ship.x + (sx - VIEW_W / 2),
      y: state.ship.y + (sy - VIEW_H / 2),
    };
    input.click = null;
    beep(state.audio, 520, 0.07);
  }

  const controls = readControls(input);
  updateShip(state.ship, controls, dt);
  updateWorld(state.world, dt);
  state.time += dt;

  // Mission clock: Sols tick by; the supply window closes at the end of Sol 12.
  const clock = formatClock(state.time, MISSION.solSeconds);
  state.sol = clock.sol;
  state.clockText = clock.text;
  if (state.sol > MISSION.lastSol) {
    return lose('The supply window closed at the end of Sol 12. The Reach keeps its secrets.');
  }

  // Docking: parked at Lantern Gate the ship refuels, repairs and sells ore.
  state.docked = isDocked(state.ship, state.world.station);
  if (state.docked) {
    state.ship.fuel = Math.min(SHIP.fuelMax, state.ship.fuel + ECONOMY.dockRefuelRate * dt);
    state.ship.hull = Math.min(SHIP.hullMax, state.ship.hull + ECONOMY.dockRepairRate * dt);
    if (state.minerals > 0) sellMinerals(state, state.log, state.time);
    if (surveyedCount(state.world) >= MISSION.planetsToSurvey) {
      return win();
    }
  }

  // Asteroids: a hit costs hull and shoves the ship; a short mercy window
  // keeps one rock from shredding the hull in a single pass.
  for (const rock of state.world.asteroids) {
    if (state.time - state.ship.lastHitAt < ECONOMY.asteroidCooldownSec) break;
    if (dist(state.ship.x, state.ship.y, rock.x, rock.y) < rock.radius + SHIP.radius) {
      hitAsteroid(state.ship, rock, state.time);
      damageBuzz(state.audio);
      addLog(state.log, state.sol, state.time, `Asteroid strike! Hull down to ${Math.ceil(state.ship.hull)}.`);
      if (state.ship.hull <= 0) return lose('The Wayfarer broke apart in the asteroid belt.');
      break;
    }
  }

  // Scanning: hold E near an unsurveyed world or anomaly.
  const done = updateScan(state.scan, state.ship, state.world, state, state.log, state.time, controls.scan, dt);
  if (done) {
    discoveryChime(state.audio);
    if (surveyedCount(state.world) >= MISSION.planetsToSurvey) {
      state.objectiveHint = 'All charted — dock at Lantern Gate!';
    }
  }

  // Nearest unsurveyed planet, for the compass and the objective line.
  state.nextTarget = nearestUnsurveyedPlanet(state.world, state.ship.x, state.ship.y);
  if (state.nextTarget && surveyedCount(state.world) < MISSION.planetsToSurvey) {
    state.objectiveHint = `Next: survey ${state.nextTarget.body.name}`;
  }

  // Fuel: thrusting on empty tanks strands the ship; drifting on fumes is
  // allowed only while docked (which refuels) — anywhere else it is the end.
  state.fuelWarning = state.ship.fuel < 20;
  if (state.ship.fuel <= 0 && !state.docked) {
    const speed = Math.hypot(state.ship.vx, state.ship.vy);
    if (speed < 5) return lose('Out of fuel, adrift between the stars. No rescue in range.');
  }

  setThrustHum(state.audio, state.ship.thrusting);
  // Arriving at a nav target clears it.
  if (state.navTarget && dist(state.ship.x, state.ship.y, state.navTarget.x, state.navTarget.y) < 40) {
    state.navTarget = null;
  }
}

function win() {
  state.phase = 'won';
  setThrustHum(state.audio, false);
  discoveryChime(state.audio);
  addLog(state.log, state.sol, state.time, 'Mission complete. The Reach is charted.');
}

function lose(reason) {
  state.phase = 'lost';
  state.loseReason = reason;
  setThrustHum(state.audio, false);
  damageBuzz(state.audio);
}

function restart() {
  const seed = state.seed;
  state = createState(seed);
  attachInput(state.input, canvas);
  addLog(state.log, 1, 0, 'Expedition launched from Lantern Gate. The Reach awaits.');
}
