// The world: the Reach itself — sites, asteroids, the ship, and the rules
// that turn flying into charting: fuel, hull, survey, discovery log, score.
import { ASTEROID_BELTS, SCORE, SHIP, SITE_DEFS, SURVEY, WORLD } from './config.js';
import { mulberry32 } from './random.js';

export const EVENT_SURVEYED = 1;
export const EVENT_HIT = 2;
export const EVENT_WIN = 4;
export const EVENT_OVER = 8;
export const EVENT_REFUEL = 16;

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function angleTo(ax, ay, bx, by) {
  return Math.atan2(by - ay, bx - ax);
}

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function createWorld(seed) {
  const rand = mulberry32(seed);
  const sites = SITE_DEFS.map((def) => ({
    ...def,
    surveyed: false,
    progress: 0,
    // A slow drift for anomalies and the wreck, so the map feels alive.
    driftAngle: def.kind === 'anomaly' || def.kind === 'wreck' ? rand() * Math.PI * 2 : 0,
    driftSpeed: def.kind === 'anomaly' ? 4 + rand() * 4 : def.kind === 'wreck' ? 1.5 : 0,
    seed: rand(),
  }));
  const asteroids = [];
  for (const belt of ASTEROID_BELTS) {
    for (let i = 0; i < belt.count; i += 1) {
      const a = rand() * Math.PI * 2;
      const r = belt.radius * (0.55 + rand() * 0.45);
      asteroids.push({
        x: belt.x + Math.cos(a) * r,
        y: belt.y + Math.sin(a) * r,
        radius: 9 + rand() * 16,
        angle: rand() * Math.PI * 2,
        spin: (rand() - 0.5) * 0.6,
        vx: (rand() - 0.5) * 8,
        vy: (rand() - 0.5) * 8,
        verts: Array.from({ length: 8 }, () => 0.75 + rand() * 0.45),
      });
    }
  }
  // Background stars in three parallax layers, baked once per seed.
  const stars = [];
  for (let layer = 0; layer < 3; layer += 1) {
    const count = [260, 170, 90][layer];
    for (let i = 0; i < count; i += 1) {
      stars.push({
        x: rand() * WORLD.width, y: rand() * WORLD.height,
        layer, size: 0.6 + rand() * (layer === 2 ? 1.8 : 1.1),
        twinkle: rand() * Math.PI * 2,
        warm: rand() < 0.18,
      });
    }
  }
  // Soft nebula clouds, baked once per seed.
  const nebulae = [];
  for (let i = 0; i < 9; i += 1) {
    nebulae.push({
      x: rand() * WORLD.width, y: rand() * WORLD.height,
      radius: 320 + rand() * 420,
      hue: [265, 195, 320, 20][i % 4],
      alpha: 0.05 + rand() * 0.05,
    });
  }
  return {
    seed,
    sites,
    asteroids,
    stars,
    nebulae,
    ship: freshShip(),
    camera: { x: 0, y: 0 },
    time: 0,
    fuel: SHIP.fuelMax,
    hull: SHIP.hullMax,
    data: 0,
    ore: 0,
    surveyedCount: 0,
    requiredSurveyed: 0,
    requiredCount: sites.filter((s) => s.required).length,
    log: [],
    targetId: null,
    autopilot: false,
    surveyTarget: null,
    invulnerableUntil: 0,
    shake: 0,
    over: false,
    overReason: '',
    won: false,
    winAt: 0,
    started: false,
    paused: false,
    muted: false,
    particles: [],
    scanPulse: null,
  };
}

function freshShip() {
  return { x: 620, y: 780, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false };
}

export function resetWorld(world) {
  const fresh = createWorld(world.seed);
  Object.assign(world, fresh);
}

export function shipSpeed(world) {
  return Math.hypot(world.ship.vx, world.ship.vy);
}

export function nearestUnsurveyed(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const site of world.sites) {
    if (site.surveyed) continue;
    const d = distance(x, y, site.x, site.y);
    if (d < bestD) {
      bestD = d;
      best = site;
    }
  }
  return best;
}

export function siteById(world, id) {
  return world.sites.find((s) => s.id === id) ?? null;
}

function addLog(world, text) {
  world.log.unshift({ t: world.time, text });
  if (world.log.length > 7) world.log.length = 7;
}

function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.8);
    world.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.7 + Math.random() * 0.5, max: 1.2, color, size: 1.5 + Math.random() * 2.5 });
  }
}

function completeSurvey(world, site) {
  site.surveyed = true;
  site.progress = 1;
  world.surveyedCount += 1;
  if (site.required) world.requiredSurveyed += 1;
  const bonus = site.required ? 0 : SCORE.bonusAnomaly;
  world.data += SCORE.dataPerSite + bonus;
  world.ore += SCORE.orePerSite;
  addLog(world, `SURVEYED ${site.name.toUpperCase()} — +${SCORE.dataPerSite + bonus} data, +${SCORE.orePerSite} ore`);
  addLog(world, site.blurb);
  burst(world, site.x, site.y, site.color, 26, 120);
  world.scanPulse = { x: site.x, y: site.y, r: site.radius, life: 1 };
  if (site.id === world.targetId) world.targetId = null;
  let events = EVENT_SURVEYED;
  if (world.requiredSurveyed >= world.requiredCount) {
    world.won = true;
    world.winAt = world.time;
    addLog(world, 'THE REACH IS FULLY CHARTED. The Guild owes you a drink the size of a moon.');
    events |= EVENT_WIN;
  }
  return events;
}

/**
 * Advance the world one fixed step. `input` is { thrust, left, right, brake,
 * survey, autopilot } — the autopilot steers itself, a human steers by keys.
 * Returns an event bitmask for sounds and screens.
 */
export function stepWorld(world, dt, input) {
  if (world.over || world.won) return 0;
  let events = 0;
  world.time += dt;
  const ship = world.ship;

  // Drift the anomalies and the wreck, slowly, so the map breathes.
  for (const site of world.sites) {
    if (site.driftSpeed > 0) {
      site.x += Math.cos(site.driftAngle) * site.driftSpeed * dt;
      site.y += Math.sin(site.driftAngle) * site.driftSpeed * dt;
      if (site.x < 200 || site.x > WORLD.width - 200) site.driftAngle = Math.PI - site.driftAngle;
      if (site.y < 200 || site.y > WORLD.height - 200) site.driftAngle = -site.driftAngle;
    }
  }
  for (const rock of world.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.angle += rock.spin * dt;
    if (rock.x < 80) rock.vx = Math.abs(rock.vx);
    if (rock.x > WORLD.width - 80) rock.vx = -Math.abs(rock.vx);
    if (rock.y < 80) rock.vy = Math.abs(rock.vy);
    if (rock.y > WORLD.height - 80) rock.vy = -Math.abs(rock.vy);
  }

  // Autopilot: turn toward the target, thrust when lined up, brake when close.
  let thrust = input.thrust;
  let left = input.left;
  let right = input.right;
  let brake = input.brake;
  if (input.autopilot && world.targetId) {
    const target = siteById(world, world.targetId);
    if (target) {
      const d = distance(ship.x, ship.y, target.x, target.y);
      const want = angleTo(ship.x, ship.y, target.x, target.y);
      const diff = wrapAngle(want - ship.angle);
      left = diff < -0.08;
      right = diff > 0.08;
      const speed = shipSpeed(world);
      const stopDist = (speed * speed) / (2 * SHIP.brake) + 40;
      if (d < SURVEY.range + 30) {
        brake = true;
        thrust = false;
      } else if (d < stopDist && speed > 60) {
        brake = true;
        thrust = false;
      } else {
        thrust = Math.abs(diff) < 0.6;
      }
    }
  }

  if (left) ship.angle -= SHIP.turnRate * dt;
  if (right) ship.angle += SHIP.turnRate * dt;
  ship.thrusting = false;
  if (thrust && world.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * SHIP.accel * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.accel * dt;
    world.fuel = Math.max(0, world.fuel - SHIP.thrustFuelPerSecond * dt);
    ship.thrusting = true;
    world.particles.push({
      x: ship.x - Math.cos(ship.angle) * 16, y: ship.y - Math.sin(ship.angle) * 16,
      vx: -Math.cos(ship.angle) * 90 + (Math.random() - 0.5) * 30,
      vy: -Math.sin(ship.angle) * 90 + (Math.random() - 0.5) * 30,
      life: 0.4, max: 0.4, color: '#ffb454', size: 2.5,
    });
  }
  if (brake) {
    const speed = shipSpeed(world);
    if (speed > 0) {
      const cut = Math.min(speed, SHIP.brake * dt);
      ship.vx -= (ship.vx / speed) * cut;
      ship.vy -= (ship.vy / speed) * cut;
    }
  }
  // Gentle drag, then clamp.
  ship.vx *= 1 - SHIP.drag * dt;
  ship.vy *= 1 - SHIP.drag * dt;
  const speed = shipSpeed(world);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x = Math.max(30, Math.min(WORLD.width - 30, ship.x + ship.vx * dt));
  ship.y = Math.max(30, Math.min(WORLD.height - 30, ship.y + ship.vy * dt));

  // Survey: close, slow, and either holding E or on autopilot.
  world.surveyTarget = null;
  for (const site of world.sites) {
    if (site.surveyed) continue;
    const d = distance(ship.x, ship.y, site.x, site.y);
    if (d < site.radius + SURVEY.range && shipSpeed(world) < SURVEY.maxSpeed) {
      world.surveyTarget = site;
      if (input.survey || input.autopilot) {
        site.progress += dt / SURVEY.secondsPerSite;
        if (site.progress >= 1) events |= completeSurvey(world, site);
      }
      break;
    }
  }

  // Refuel at the station or the gas giant: dock slow and close.
  for (const site of world.sites) {
    if (site.kind !== 'station' && site.kind !== 'gas') continue;
    const d = distance(ship.x, ship.y, site.x, site.y);
    if (d < site.radius + SURVEY.dockRange && shipSpeed(world) < 80 && world.fuel < SHIP.fuelMax) {
      const before = world.fuel;
      world.fuel = Math.min(SHIP.fuelMax, world.fuel + SURVEY.refuelRate * dt);
      if (before < SHIP.fuelMax && world.fuel >= SHIP.fuelMax && world.time - (world.lastRefuelLog ?? -999) > 120) {
        world.lastRefuelLog = world.time;
        addLog(world, `TANKS FULL at ${site.name.toUpperCase()} — the Reach is yours again.`);
        events |= EVENT_REFUEL;
      }
    }
  }

  // Asteroid hits: hull damage, a bounce, a shake, a second of grace.
  if (world.time > world.invulnerableUntil) {
    for (const rock of world.asteroids) {
      const d = distance(ship.x, ship.y, rock.x, rock.y);
      if (d < rock.radius + SHIP.radius) {
        world.hull = Math.max(0, world.hull - 9);
        world.invulnerableUntil = world.time + 1;
        world.shake = 0.45;
        const push = angleTo(rock.x, rock.y, ship.x, ship.y);
        ship.vx += Math.cos(push) * 160;
        ship.vy += Math.sin(push) * 160;
        burst(world, ship.x, ship.y, '#ff6b5e', 14, 140);
        addLog(world, 'HULL HIT — asteroid strike, −9 hull. Mind the belts.');
        events |= EVENT_HIT;
        if (world.hull <= 0) {
          world.over = true;
          world.overReason = 'Hull breached in the asteroid belt. The Cartographers will send a recovery tug — eventually.';
          events |= EVENT_OVER;
        }
        break;
      }
    }
  }

  // Out of fuel and adrift: the Reach keeps your ship as a monument.
  if (world.fuel <= 0 && shipSpeed(world) < 12 && !world.over) {
    const nearDock = world.sites.some((s) => (s.kind === 'station' || s.kind === 'gas') && distance(ship.x, ship.y, s.x, s.y) < s.radius + SURVEY.dockRange);
    if (!nearDock) {
      world.over = true;
      world.overReason = 'Out of fuel, adrift between the stars. A rescue beacon is lit — the Guild charges by the light-year.';
      events |= EVENT_OVER;
    }
  }

  // Particles and pulses age out.
  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const p = world.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.life <= 0) world.particles.splice(i, 1);
  }
  if (world.scanPulse) {
    world.scanPulse.life -= dt * 0.8;
    if (world.scanPulse.life <= 0) world.scanPulse = null;
  }
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt);

  return events;
}

export function missionScore(world) {
  const timeBonus = world.won ? Math.max(0, Math.round(1200 - world.winAt) * SCORE.timeBonusPerSecond) : 0;
  return world.data * 10 + world.ore * 5 + timeBonus;
}

export function formatClock(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
