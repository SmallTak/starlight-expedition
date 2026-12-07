// ship.js — the survey ship SS Wayfarer: position, velocity, heading, fuel and
// hull. One job: move like a ship (thrust and drift, no instant stops) and keep
// the resource numbers honest. It knows nothing about planets or the screen.

import { SHIP, WORLD_HALF } from './config.js';

/** A fresh ship, parked beside Lantern Gate with full tanks. */
export function createShip() {
  return {
    x: 380, y: -220,
    vx: 0, vy: 0,
    heading: -Math.PI / 2, // nose up, away from the station
    fuel: SHIP.fuelMax,
    hull: SHIP.hullMax,
    thrusting: false,
    braking: false,
    lastHitAt: -10, // mission time of the last asteroid hit
  };
}

/**
 * Step the ship one frame. controls: { thrust, brake, left, right }.
 * Returns the fuel burned this frame so the caller can log it if it wants.
 */
export function updateShip(ship, controls, dt) {
  ship.thrusting = controls.thrust && ship.fuel > 0;
  ship.braking = controls.brake && ship.fuel > 0;
  let burned = 0;

  if (controls.left) ship.heading -= SHIP.turnRate * dt;
  if (controls.right) ship.heading += SHIP.turnRate * dt;

  if (ship.thrusting) {
    ship.vx += Math.cos(ship.heading) * SHIP.thrustAccel * dt;
    ship.vy += Math.sin(ship.heading) * SHIP.thrustAccel * dt;
    burned += SHIP.fuelBurn * dt;
  }
  if (ship.braking) {
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 1) {
      const nx = ship.vx / speed;
      const ny = ship.vy / speed;
      const cut = Math.min(speed, SHIP.brakeAccel * dt);
      ship.vx -= nx * cut;
      ship.vy -= ny * cut;
    }
    burned += SHIP.brakeBurn * dt;
  }

  // Drift has a speed limit, and the Reach has an edge: the ship bounces off
  // the boundary instead of flying into the void.
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  if (ship.x < -WORLD_HALF) { ship.x = -WORLD_HALF; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD_HALF) { ship.x = WORLD_HALF; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < -WORLD_HALF) { ship.y = -WORLD_HALF; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD_HALF) { ship.y = WORLD_HALF; ship.vy = -Math.abs(ship.vy) * 0.5; }

  ship.fuel = Math.max(0, ship.fuel - burned);
  return burned;
}

/** True when the ship is close enough to dock with the station. */
export function isDocked(ship, station) {
  return Math.hypot(ship.x - station.x, ship.y - station.y) < SHIP.dockRange;
}

/** True when the ship is close enough to scan a body. */
export function inScanRange(ship, body) {
  return Math.hypot(ship.x - body.x, ship.y - body.y) < SHIP.scanRange + body.radius;
}

/** Apply an asteroid hit: lose hull, bounce away, remember the time. */
export function hitAsteroid(ship, rock, now) {
  ship.hull = Math.max(0, ship.hull - 14);
  ship.lastHitAt = now;
  const dx = ship.x - rock.x;
  const dy = ship.y - rock.y;
  const d = Math.hypot(dx, dy) || 1;
  ship.vx += (dx / d) * 120;
  ship.vy += (dy / d) * 120;
}
