// render.js — everything the player sees: the star system, the ship, the HUD
// (fuel, hull, resources, objective, expedition log, minimap), the scan ring
// and the title / victory / defeat screens. Drawing only; no game rules here.

import { COLORS, MISSION, SHIP, VIEW_W, VIEW_H } from './config.js';
import { recentLog } from './log.js';
import { surveyedCount } from './world.js';

/** Draw one frame. state holds phase, world, ship, scan, log, camera, time. */
export function render(ctx, state) {
  const { world, ship } = state;
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  ctx.save();
  ctx.translate(VIEW_W / 2 - ship.x, VIEW_H / 2 - ship.y);

  drawStarfield(ctx, world, ship);
  drawStar(ctx, world.star, state.time);
  drawOrbits(ctx, world);
  drawStation(ctx, world.station, state.time);
  for (const p of world.planets) drawPlanet(ctx, p, state.time);
  for (const a of world.anomalies) drawAnomaly(ctx, a, state.time);
  for (const rock of world.asteroids) drawAsteroid(ctx, rock);
  if (state.navTarget) drawNavLine(ctx, ship, state.navTarget);
  drawShip(ctx, ship, state.time);
  if (state.scan.target) drawScanRing(ctx, state.scan, state.time);
  ctx.restore();

  if (state.phase === 'title') { drawTitle(ctx, state); return; }
  drawHud(ctx, state);
  if (state.phase === 'paused') drawPaused(ctx);
  if (state.phase === 'won') drawEndScreen(ctx, state, true);
  if (state.phase === 'lost') drawEndScreen(ctx, state, false);
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function drawStarfield(ctx, world, ship) {
  // Visible world rectangle, from the camera that follows the ship.
  const left = ship.x - VIEW_W / 2 - 20;
  const right = ship.x + VIEW_W / 2 + 20;
  const top = ship.y - VIEW_H / 2 - 20;
  const bottom = ship.y + VIEW_H / 2 + 20;
  for (const s of world.starfield) {
    if (s.x < left || s.x > right || s.y < top || s.y > bottom) continue;
    const tw = 0.55 + 0.45 * Math.sin(s.twinkle);
    ctx.fillStyle = `rgba(223, 233, 255, ${0.35 + 0.5 * tw})`;
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }
}

function drawStar(ctx, star, time) {
  const g = ctx.createRadialGradient(star.x, star.y, 10, star.x, star.y, 320);
  g.addColorStop(0, 'rgba(255, 214, 130, 0.9)');
  g.addColorStop(0.25, 'rgba(255, 170, 60, 0.35)');
  g.addColorStop(1, 'rgba(255, 170, 60, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(star.x, star.y, 320, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd682';
  ctx.beginPath();
  ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath();
  ctx.arc(star.x, star.y, star.radius * 0.72, 0, Math.PI * 2);
  ctx.fill();
}

function drawOrbits(ctx, world) {
  ctx.strokeStyle = 'rgba(140, 170, 220, 0.14)';
  ctx.lineWidth = 1;
  for (const p of world.planets) {
    ctx.beginPath();
    ctx.arc(0, 0, p.orbit, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawStation(ctx, station, time) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 2);
  ctx.strokeStyle = `rgba(126, 231, 135, ${0.5 + 0.4 * pulse})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(station.x, station.y, station.radius + 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#1c2f4d';
  ctx.strokeStyle = '#7ee787';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(station.x, station.y, station.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Docking arms.
  ctx.beginPath();
  ctx.moveTo(station.x - station.radius - 14, station.y);
  ctx.lineTo(station.x + station.radius + 14, station.y);
  ctx.moveTo(station.x, station.y - station.radius - 14);
  ctx.lineTo(station.x, station.y + station.radius + 14);
  ctx.stroke();
  ctx.fillStyle = '#7ee787';
  ctx.beginPath();
  ctx.arc(station.x, station.y, 6, 0, Math.PI * 2);
  ctx.fill();
  drawLabel(ctx, station.name, station.x, station.y - station.radius - 22, '#7ee787');
}

function drawPlanet(ctx, p, time) {
  // Atmosphere glow.
  const g = ctx.createRadialGradient(p.x, p.y, p.size * 0.6, p.x, p.y, p.size * 1.6);
  g.addColorStop(0, hexA(p.color, 0.25));
  g.addColorStop(1, hexA(p.color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.size * 1.6, 0, Math.PI * 2);
  ctx.fill();
  // Surface with a terminator shadow on the far side from the star.
  ctx.fillStyle = p.color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.size, -Math.PI / 2, Math.PI / 2);
  ctx.fill();
  // Surface marks.
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x - p.size * 0.2, p.y - p.size * 0.15, p.size * 0.45, 0.4, 2.4);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(p.x + p.size * 0.25, p.y + p.size * 0.3, p.size * 0.3, 3.4, 5.4);
  ctx.stroke();
  if (p.surveyed) {
    ctx.strokeStyle = COLORS.accent;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size + 7, 0, Math.PI * 2);
    ctx.stroke();
    drawCheck(ctx, p.x, p.y - p.size - 16);
  }
  drawLabel(ctx, p.name, p.x, p.y - p.size - 22, p.surveyed ? COLORS.accent : COLORS.hudText);
}

function drawCheck(ctx, x, y) {
  ctx.strokeStyle = COLORS.accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 7, y);
  ctx.lineTo(x - 1, y + 6);
  ctx.lineTo(x + 9, y - 6);
  ctx.stroke();
}

function drawAnomaly(ctx, a, time) {
  const r = a.radius + 6 * Math.sin(a.pulse);
  ctx.strokeStyle = `rgba(178, 140, 255, ${0.6 + 0.3 * Math.sin(a.pulse)})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(a.x, a.y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#b28cff';
  ctx.beginPath();
  ctx.arc(a.x, a.y, 5, 0, Math.PI * 2);
  ctx.fill();
  drawLabel(ctx, a.resolved ? `${a.name} ✓` : '? signal', a.x, a.y - a.radius - 14, '#b28cff');
}

function drawAsteroid(ctx, rock) {
  ctx.save();
  ctx.translate(rock.x, rock.y);
  ctx.rotate(rock.rotation);
  ctx.fillStyle = '#6b6259';
  ctx.strokeStyle = '#8a7f70';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < rock.vertices; i++) {
    const ang = (i / rock.vertices) * Math.PI * 2;
    const r = rock.radius * rock.wobble[i % rock.wobble.length];
    if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
    else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawNavLine(ctx, ship, target) {
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.55)';
  ctx.setLineDash([8, 8]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y);
  ctx.lineTo(target.x, target.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = COLORS.accent;
  ctx.beginPath();
  ctx.arc(target.x, target.y, 10, 0, Math.PI * 2);
  ctx.stroke();
}

function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.heading);
  // Engine flame while thrusting.
  if (ship.thrusting) {
    const flick = 14 + Math.random() * 10;
    ctx.fillStyle = 'rgba(255, 170, 60, 0.9)';
    ctx.beginPath();
    ctx.moveTo(-12, -6);
    ctx.lineTo(-12 - flick, 0);
    ctx.lineTo(-12, 6);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a dart the player can recognise at a glance.
  ctx.fillStyle = '#dfe9ff';
  ctx.strokeStyle = '#7d93b8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, -10);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.accent;
  ctx.beginPath();
  ctx.arc(4, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawScanRing(ctx, scan, time) {
  const t = scan.target;
  const r = (t.radius || 22) + 16 + 4 * Math.sin(time * 3);
  ctx.strokeStyle = 'rgba(158, 203, 255, 0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(t.x, t.y, r, -Math.PI / 2, -Math.PI / 2 + scan.progress * Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(158, 203, 255, 0.25)';
  ctx.beginPath();
  ctx.arc(t.x, t.y, r, 0, Math.PI * 2);
  ctx.stroke();
  drawLabel(ctx, `SCANNING ${Math.round(scan.progress * 100)}%`, t.x, t.y + (t.radius || 22) + 26, '#9ecbff');
}

function drawLabel(ctx, text, x, y, color) {
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(4, 6, 15, 0.65)';
  const w = ctx.measureText(text).width + 12;
  ctx.fillRect(x - w / 2, y - 11, w, 17);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y + 2);
}

// ---- HUD ----

function drawHud(ctx, state) {
  const { ship } = state;
  panel(ctx, 14, 14, 300, 132);
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('SS WAYFARER', 28, 38);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText(state.clockText, 28, 56);
  bar(ctx, 28, 66, 272, 12, ship.fuel / SHIP.fuelMax, COLORS.fuel, `FUEL ${Math.ceil(ship.fuel)}`);
  bar(ctx, 28, 88, 272, 12, ship.hull / SHIP.hullMax, COLORS.hull, `HULL ${Math.ceil(ship.hull)}`);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`◆ Science ${state.science}    ⬢ Minerals ${state.minerals}    ¤ Credits ${state.credits}`, 28, 128);

  // Objective tracker.
  panel(ctx, 14, 156, 300, 66);
  ctx.fillStyle = COLORS.accent;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('OBJECTIVE', 28, 178);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '13px system-ui, sans-serif';
  const n = surveyedCount(state.world);
  ctx.fillText(`Survey planets: ${n} / ${MISSION.planetsToSurvey}`, 28, 198);
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText(n >= MISSION.planetsToSurvey ? 'All charted — dock at Lantern Gate!' : state.objectiveHint, 28, 214);

  // Expedition log, newest first.
  const entries = recentLog(state.log, 5);
  panel(ctx, 14, VIEW_H - 24 - entries.length * 20 - 34, 460, entries.length * 20 + 34);
  ctx.fillStyle = COLORS.accent;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('EXPEDITION LOG', 28, VIEW_H - 24 - entries.length * 20 - 12);
  ctx.font = '12px system-ui, sans-serif';
  entries.forEach((e, i) => {
    ctx.fillStyle = i === 0 ? COLORS.hudText : COLORS.hudDim;
    ctx.fillText(`Sol ${e.sol} — ${e.text}`, 28, VIEW_H - 24 - entries.length * 20 + 8 + i * 20, 440);
  });

  drawCompass(ctx, state);
  drawMinimap(ctx, state);
  drawHints(ctx, state);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = COLORS.hudPanel;
  ctx.strokeStyle = COLORS.hudLine;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = frac < 0.25 ? COLORS.danger : color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 10px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 5, y + 9);
}

function drawCompass(ctx, state) {
  // Arrow at the top centre pointing toward the nearest unsurveyed planet.
  const next = state.nextTarget;
  if (!next) return;
  const dx = next.body.x - state.ship.x;
  const dy = next.body.y - state.ship.y;
  const ang = Math.atan2(dy, dx);
  const cx = VIEW_W / 2;
  const cy = 30;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(ang);
  ctx.fillStyle = COLORS.accent;
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-8, -7);
  ctx.lineTo(-8, 7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${next.body.name} · ${Math.round(next.distance)}u`, cx, 52);
}

function drawMinimap(ctx, state) {
  const size = 150;
  const x0 = VIEW_W - size - 14;
  const y0 = 14;
  panel(ctx, x0, y0, size, size);
  const scale = size / 4200;
  const px = (x) => x0 + (x + 2100) * scale;
  const py = (y) => y0 + (y + 2100) * scale;
  ctx.fillStyle = '#ffd682';
  ctx.beginPath();
  ctx.arc(px(0), py(0), 4, 0, Math.PI * 2);
  ctx.fill();
  for (const p of state.world.planets) {
    ctx.fillStyle = p.surveyed ? COLORS.accent : p.color;
    ctx.beginPath();
    ctx.arc(px(p.x), py(p.y), p.surveyed ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#7ee787';
  ctx.fillRect(px(state.world.station.x) - 3, py(state.world.station.y) - 3, 6, 6);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(px(state.ship.x), py(state.ship.y), 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('KESTREL REACH', x0 + 6, y0 + size - 8);
}

function drawHints(ctx, state) {
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'right';
  const lines = [
    'W / ↑ thrust · A D steer · S brake',
    'E hold to scan · Click map to set course',
    'P pause · M mute',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W - 14, VIEW_H - 14 - (lines.length - 1 - i) * 16));
  if (state.scan.target && state.phase === 'playing') {
    ctx.fillStyle = '#9ecbff';
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Hold E to scan ${state.scan.target.name}`, VIEW_W / 2, VIEW_H - 40);
  }
  if (state.docked) {
    ctx.fillStyle = COLORS.ok;
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DOCKED at Lantern Gate — refuelling & repairs · minerals auto-sold', VIEW_W / 2, VIEW_H - 40);
  }
  if (state.fuelWarning) {
    ctx.fillStyle = COLORS.danger;
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚠ LOW FUEL — reach Lantern Gate or a fuel cache', VIEW_W / 2, 84);
  }
}

// ---- Screens ----

function drawTitle(ctx, state) {
  dim(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 54px Georgia, serif';
  ctx.fillText('STARLIGHT', VIEW_W / 2, 220);
  ctx.fillText('EXPEDITION', VIEW_W / 2, 282);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('Chart the unmapped Kestrel Reach before the supply window closes.', VIEW_W / 2, 330);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '15px/1.7 system-ui, sans-serif';
  const lines = [
    'Survey all six planets and return to Lantern Gate. Hold E near a world to scan it.',
    'Thrust burns fuel — coast on drift, and mind the asteroid belts between orbits.',
    'Anomalies hide strange signals. Fuel caches hide on half the worlds.',
    '',
    'W / ↑ thrust · A D steer · S brake · E scan · Click the map to set a course',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 380 + i * 26));
  ctx.fillStyle = COLORS.accent;
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText('— Press ENTER or click to launch —', VIEW_W / 2, 580);
}

function drawPaused(ctx) {
  dim(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '700 40px system-ui, sans-serif';
  ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('Press P to resume', VIEW_W / 2, VIEW_H / 2 + 36);
}

function drawEndScreen(ctx, state, won) {
  dim(ctx);
  // A second veil so the world behind never fights the score table.
  ctx.fillStyle = 'rgba(4, 6, 15, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? COLORS.accent : COLORS.danger;
  ctx.font = '700 46px Georgia, serif';
  ctx.fillText(won ? 'THE REACH IS CHARTED' : 'EXPEDITION LOST', VIEW_W / 2, 220);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText(
    won
      ? 'Every world surveyed, every signal answered. Lantern Gate welcomes the Wayfarer home.'
      : state.loseReason || 'The Wayfarer is silent among the stars.',
    VIEW_W / 2, 268,
  );
  const rows = [
    ['Science', `${state.science}`],
    ['Planets surveyed', `${surveyedCount(state.world)} / ${MISSION.planetsToSurvey}`],
    ['Anomalies resolved', `${state.world.anomalies.filter((a) => a.resolved).length} / ${state.world.anomalies.length}`],
    ['Credits earned', `${state.credits}`],
    ['Time', state.clockText],
    ['Log entries', `${state.log.entries.length}`],
  ];
  ctx.font = '15px system-ui, sans-serif';
  rows.forEach(([label, value], i) => {
    const y = 330 + i * 30;
    ctx.fillStyle = COLORS.hudDim;
    ctx.textAlign = 'right';
    ctx.fillText(label, VIEW_W / 2 - 12, y);
    ctx.fillStyle = COLORS.hudText;
    ctx.textAlign = 'left';
    ctx.fillText(value, VIEW_W / 2 + 12, y);
  });
  ctx.fillStyle = COLORS.accent;
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Press R to fly again', VIEW_W / 2, 560);
}

function dim(ctx) {
  ctx.fillStyle = 'rgba(4, 6, 15, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

/** '#rrggbb' + alpha → 'rgba(r,g,b,a)'. */
function hexA(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
