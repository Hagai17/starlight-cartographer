// Screenshot scenes behind ?shot=start|play|end&seed=N. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by an
// autopilot that flies to the nearest unsurveyed site, brakes, and surveys it —
// so every frame is what a real game really looks like, and the same seed
// always gives the same frame.
import { EVENT_OVER, EVENT_WIN, nearestUnsurveyed, stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 150;
const END_LIMIT_SECONDS = 900;
const STEP = 1 / 60;

/** Steer the ship like a careful pilot: pick the nearest unsurveyed site,
 * refuel first when the tank is low, and never survey while moving fast. */
function autopilot(world) {
  if (world.fuel < 28) {
    const ember = world.sites.find((s) => s.id === 'emberdeep');
    const kestrel = world.sites.find((s) => s.id === 'kestrel');
    const dock = world.fuel < 12 ? kestrel : ember;
    world.targetId = dock.id;
    world.autopilot = true;
    return;
  }
  const next = nearestUnsurveyed(world, world.ship.x, world.ship.y);
  if (next) {
    world.targetId = next.id;
    world.autopilot = true;
  } else {
    world.autopilot = false;
  }
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it.
 */
export function stageShot(name, world, playSeconds = PLAY_SECONDS) {
  world.started = true;
  if (name !== 'play' && name !== 'end') {
    // Title: park the camera where the Reach shows off — Emberdeep looming
    // upper-right, the belt drifting left — nothing surveyed yet.
    world.ship.x = 2000;
    world.ship.y = 1050;
    world.ship.angle = -0.6;
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      stepWorld(world, STEP, { thrust: false, left: false, right: false, brake: false, survey: false, autopilot: false });
    }
    world.started = false;
    return { screen: SCREEN_TITLE };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : playSeconds;
  let events = 0;
  for (let i = 0; i < limit / STEP; i += 1) {
    autopilot(world);
    events = stepWorld(world, STEP, { thrust: false, left: false, right: false, brake: false, survey: true, autopilot: world.autopilot });
    if (events & EVENT_WIN) break;
    if (events & EVENT_OVER) break;
  }
  if (world.won) return { screen: SCREEN_WIN };
  if (world.over) return { screen: SCREEN_OVER };
  return { screen: SCREEN_PLAY };
}
