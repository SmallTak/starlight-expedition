// shots.js — deterministic screenshot presets: given a shot name and a seed,
// put the game into a fixed, lively state and render one frozen frame. The
// screenshots are real renders of the game's own code, never staged images.

import { ECONOMY, SHIP } from './config.js';
import { addLog, formatClock } from './log.js';
import { surveyedCount } from './world.js';

/**
 * Apply a shot preset to a live game state, then return true when the frame
 * should be rendered once and frozen (no game loop). Shots: start, play,
 * survey, end. Any other name leaves the game running.
 */
export function applyShot(state, name, seed) {
  const { world, ship, log } = state;
  if (name === 'start') {
    state.phase = 'title';
    state.time = 12;
    return true;
  }
  if (name === 'play') {
    // Mid-flight: coasting past Tidehollow with Emberfall surveyed, a scan
    // target ahead, asteroids nearby and a log already going.
    state.phase = 'playing';
    state.time = 210;
    const ember = world.planets[0];
    const tide = world.planets[1];
    ember.surveyed = true;
    state.science = ECONOMY.scanScience;
    state.minerals = ember.minerals;
    ship.x = tide.x - 260;
    ship.y = tide.y - 120;
    ship.vx = 130;
    ship.vy = 60;
    ship.heading = 0.45;
    ship.fuel = 62;
    ship.hull = 88;
    state.navTarget = { x: tide.x, y: tide.y };
    state.scan.target = tide;
    state.scan.kind = 'planet';
    state.scan.progress = 0;
    const clock = formatClock(state.time, 150);
    state.sol = clock.sol;
    state.clockText = clock.text;
    addLog(log, 3, 150, `Surveyed Emberfall: ${ember.blurb} (+${ember.minerals} minerals)`);
    addLog(log, 3, 190, 'Fuel cache on Emberfall: +30 fuel.');
    addLog(log, 3, 205, 'Picked up a faint signal from the dark between orbits.');
    state.objectiveHint = 'Next: survey Tidehollow';
    state.nextTarget = { body: tide, distance: 290 };
    return true;
  }
  if (name === 'survey') {
    // The scan ring mid-fill on Gallowglass, three worlds charted.
    state.phase = 'playing';
    state.time = 480;
    world.planets[0].surveyed = true;
    world.planets[1].surveyed = true;
    world.planets[4].surveyed = false;
    const gallow = world.planets[4];
    const pale = world.planets[3];
    pale.surveyed = true;
    state.science = ECONOMY.scanScience * 3;
    state.minerals = 41;
    state.credits = 120;
    ship.x = gallow.x - 150;
    ship.y = gallow.y - 60;
    ship.vx = 20;
    ship.vy = 8;
    ship.heading = 0.2;
    ship.fuel = 48;
    ship.hull = 76;
    state.navTarget = null;
    state.scan.target = gallow;
    state.scan.kind = 'planet';
    state.scan.progress = 0.62;
    const clock = formatClock(state.time, 150);
    state.sol = clock.sol;
    state.clockText = clock.text;
    addLog(log, 2, 300, 'Surveyed Tidehollow: Ocean world. Tidal caves breathe in and out.');
    addLog(log, 3, 410, 'Surveyed Pale Choir: Ice world. Frozen geysers sing.');
    addLog(log, 4, 470, 'Resolved The Whisper Beacon: older than the Reach, still counting.');
    world.anomalies[0].resolved = true;
    state.objectiveHint = 'Scanning Gallowglass…';
    state.nextTarget = { body: gallow, distance: 162 };
    return true;
  }
  if (name === 'end') {
    // Mission complete: every planet charted, docked home, score on the board.
    state.phase = 'won';
    state.time = 1020;
    for (const p of world.planets) p.surveyed = true;
    for (const a of world.anomalies) a.resolved = true;
    state.science = ECONOMY.scanScience * 6 + ECONOMY.anomalyScience * 3;
    state.minerals = 0;
    state.credits = 486;
    ship.x = world.station.x + 40;
    ship.y = world.station.y - 30;
    ship.vx = 0;
    ship.vy = 0;
    ship.fuel = 34;
    ship.hull = 71;
    const clock = formatClock(state.time, 150);
    state.sol = clock.sol;
    state.clockText = clock.text;
    addLog(log, 7, 1000, 'Surveyed Ashen Vigil: Dead rock, watchful craters.');
    addLog(log, 7, 1010, 'All six worlds charted. Returning to Lantern Gate.');
    addLog(log, 7, 1020, 'Docked. The Reach is charted.');
    state.objectiveHint = 'All charted — dock at Lantern Gate!';
    state.nextTarget = null;
    return true;
  }
  return false;
}

/** The shot list the screenshots are taken from, in cover order. */
export const SHOT_LIST = [
  { name: '1-start.jpg', query: '?shot=start&seed=1' },
  { name: '2-play.jpg', query: '?shot=play&seed=1' },
  { name: '3-survey.jpg', query: '?shot=survey&seed=1' },
  { name: '4-end.jpg', query: '?shot=end&seed=1' },
];
