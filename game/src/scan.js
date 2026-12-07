// scan.js — the survey scanner: hold near a planet or anomaly and the scan
// ring fills; when it completes, the body is surveyed, the log gains a
// discovery, and the expedition earns science, minerals and sometimes fuel.

import { ECONOMY, SHIP } from './config.js';
import { inScanRange } from './ship.js';
import { addLog } from './log.js';

export const SCAN_SECONDS = 2.2; // how long a scan takes to complete

/** Fresh scan state: what is being scanned and how far along it is. */
export function createScan() {
  return { target: null, progress: 0 };
}

/**
 * Step the scanner. ship, world, state and log are the live game objects;
 * now is mission time in seconds; wantsScan is true while the player holds
 * the scan key. Returns 'planet' | 'anomaly' | null when a scan completes.
 */
export function updateScan(scan, ship, world, state, log, now, wantsScan, dt) {
  // Find the nearest scannable body in range.
  let target = null;
  let kind = null;
  for (const p of world.planets) {
    if (!p.surveyed && inScanRange(ship, p)) { target = p; kind = 'planet'; break; }
  }
  if (!target) {
    for (const a of world.anomalies) {
      if (!a.resolved && inScanRange(ship, a)) { target = a; kind = 'anomaly'; break; }
    }
  }

  if (!target || !wantsScan) {
    scan.target = target; // still show the prompt when in range
    scan.kind = kind;
    scan.progress = 0;
    return null;
  }

  scan.target = target;
  scan.kind = kind;
  scan.progress += dt / SCAN_SECONDS; // one full scan takes SCAN_SECONDS
  if (scan.progress < 1) return null;

  // Scan complete: record the discovery.
  scan.progress = 0;
  if (kind === 'planet') {
    target.surveyed = true;
    state.science += ECONOMY.scanScience;
    state.minerals += target.minerals;
    addLog(log, state.sol, now, `Surveyed ${target.name}: ${target.blurb} (+${target.minerals} minerals)`);
    if (target.hasFuelCache) {
      ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + ECONOMY.fuelCanister);
      addLog(log, state.sol, now, `Fuel cache on ${target.name}: +${ECONOMY.fuelCanister} fuel.`);
    }
    return 'planet';
  }
  target.resolved = true;
  state.science += ECONOMY.anomalyScience;
  addLog(log, state.sol, now, `Resolved ${target.name}: ${target.blurb}`);
  return 'anomaly';
}

/** Sell all carried minerals at the station for credits. */
export function sellMinerals(state, log, now) {
  if (state.minerals <= 0) return 0;
  const earned = state.minerals * ECONOMY.mineralPrice;
  state.credits += earned;
  addLog(log, state.sol, now, `Sold ${state.minerals} minerals at Lantern Gate: +${earned} credits.`);
  state.minerals = 0;
  return earned;
}
