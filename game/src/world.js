// world.js — builds the Kestrel Reach from a seed: the star, the home station,
// the six planets on their orbits, the anomalies, the asteroid belts and the
// background starfield. Pure data: no drawing, no input, no game rules here.

import { WORLD_HALF, PLANETS, ANOMALIES, BELTS } from './config.js';
import { makeRandom, randomInt } from './random.js';

/** Build a whole star system. The same seed always builds the same system. */
export function generateSystem(seed) {
  const rnd = makeRandom(seed);
  const star = { x: 0, y: 0, radius: 90 };

  // Background stars: fixed points in world space, drawn dimmer far away.
  const starfield = [];
  for (let i = 0; i < 420; i++) {
    starfield.push({
      x: (rnd() * 2 - 1) * WORLD_HALF,
      y: (rnd() * 2 - 1) * WORLD_HALF,
      size: 0.6 + rnd() * 1.7,
      twinkle: rnd() * Math.PI * 2,
    });
  }

  // Home station "Lantern Gate" sits on a low orbit, the ship's safe harbour.
  const station = {
    name: 'Lantern Gate',
    x: 320, y: -140,
    radius: 30,
    surveyed: false,
  };

  // Planets ride their orbits; each one remembers its starting angle so its
  // slow drift around the star is deterministic.
  const planets = PLANETS.map((def, i) => ({
    ...def,
    id: `planet-${i}`,
    x: Math.cos(def.angle) * def.orbit,
    y: Math.sin(def.angle) * def.orbit,
    orbitSpeed: (0.008 + rnd() * 0.01) * (i % 2 === 0 ? 1 : -1),
    angleNow: def.angle,
    surveyed: false,
    minerals: randomInt(rnd, 8, 26),
    hasFuelCache: rnd() < 0.5,
  }));

  // Anomalies drift in the dark between orbits.
  const anomalies = ANOMALIES.map((def, i) => {
    const angle = 0.9 + i * 2.1 + rnd() * 0.5;
    const orbit = 700 + i * 330 + rnd() * 120;
    return {
      ...def,
      id: `anomaly-${i}`,
      x: Math.cos(angle) * orbit,
      y: Math.sin(angle) * orbit,
      radius: 22,
      resolved: false,
      pulse: rnd() * Math.PI * 2,
    };
  });

  // Asteroid belts: rocks on ring orbits with their own drift.
  const asteroids = [];
  for (const belt of BELTS) {
    for (let i = 0; i < belt.count; i++) {
      const angle = rnd() * Math.PI * 2;
      const orbit = belt.orbit + (rnd() * 2 - 1) * belt.spread;
      asteroids.push({
        x: Math.cos(angle) * orbit,
        y: Math.sin(angle) * orbit,
        radius: 8 + rnd() * 16,
        angle,
        orbit,
        orbitSpeed: (0.02 + rnd() * 0.03) * (rnd() < 0.5 ? 1 : -1),
        spin: (rnd() - 0.5) * 1.2,
        rotation: rnd() * Math.PI * 2,
        vertices: 7 + Math.floor(rnd() * 4),
        wobble: Array.from({ length: 11 }, () => 0.75 + rnd() * 0.45),
      });
    }
  }

  return { seed, star, starfield, station, planets, anomalies, asteroids };
}

/** Advance every slow orbital motion by dt seconds. */
export function updateWorld(world, dt) {
  for (const p of world.planets) {
    p.angleNow += p.orbitSpeed * dt;
    p.x = Math.cos(p.angleNow) * p.orbit;
    p.y = Math.sin(p.angleNow) * p.orbit;
  }
  for (const a of world.anomalies) a.pulse += dt * 1.4;
  for (const rock of world.asteroids) {
    rock.angle += rock.orbitSpeed * dt;
    rock.x = Math.cos(rock.angle) * rock.orbit;
    rock.y = Math.sin(rock.angle) * rock.orbit;
    rock.rotation += rock.spin * dt;
  }
}

/** Distance between two points. */
export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** The nearest unsurveyed planet, or null when the survey is complete. */
export function nearestUnsurveyedPlanet(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of world.planets) {
    if (p.surveyed) continue;
    const d = dist(x, y, p.x, p.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best ? { body: best, distance: bestD } : null;
}

/** How many planets have been surveyed so far. */
export function surveyedCount(world) {
  return world.planets.filter((p) => p.surveyed).length;
}
