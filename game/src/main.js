// Main loop: screens, input, the fixed-step simulation, and the draw call.
// The game also answers ?shot=start|play|end&seed=N with a staged frame,
// so its screenshots are real renders of its own code.
import { VIEW } from './config.js';
import { KEY, PRESSED, attachInput, consumePress } from './input.js';
import { EVENT_HIT, EVENT_OVER, EVENT_SURVEYED, EVENT_WIN, createWorld, formatClock, resetWorld, siteById, stepWorld } from './world.js';
import { drawWorld, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { playDiscovery, playHit, playScanPing, playWin, setThrust, unlockAudio } from './audio.js';
import { stageShot } from './shots.js';
import { pickSeed } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const query = new URLSearchParams(window.location.search);
const world = createWorld(pickSeed(query));
let screen = SCREEN_TITLE;
let last = performance.now();
let accumulator = 0;
const STEP = 1 / 60;

function handleEvents(events) {
  if (events & EVENT_SURVEYED) playDiscovery(world.muted);
  if (events & EVENT_HIT) playHit(world.muted);
  if (events & EVENT_WIN) {
    playWin(world.muted);
    screen = SCREEN_WIN;
  }
  if (events & EVENT_OVER) screen = SCREEN_OVER;
}

function clickToWorld(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = VIEW.width / rect.width;
  const scaleY = VIEW.height / rect.height;
  return { x: (clientX - rect.left) * scaleX, y: (clientY - rect.top) * scaleY };
}

function onClick(clientX, clientY) {
  unlockAudio();
  if (screen === SCREEN_TITLE) {
    world.started = true;
    screen = SCREEN_PLAY;
    return;
  }
  if (screen === SCREEN_WIN || screen === SCREEN_OVER) return;
  const p = clickToWorld(clientX, clientY);
  const wx = p.x + world.camera.x;
  const wy = p.y + world.camera.y;
  // Pick the nearest site within a generous click radius and target it.
  let best = null;
  let bestD = 120;
  for (const site of world.sites) {
    const d = Math.hypot(wx - site.x, wy - site.y);
    if (d < bestD + site.radius) {
      bestD = d;
      best = site;
    }
  }
  if (best) {
    world.targetId = best.id;
    world.autopilot = false;
    playScanPing(world.muted);
  }
}

attachInput(canvas, onClick);

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;

  if (consumePress('Enter') || consumePress('Space')) {
    if (screen === SCREEN_TITLE) {
      world.started = true;
      screen = SCREEN_PLAY;
      unlockAudio();
    }
  }
  if (consumePress('KeyR')) {
    resetWorld(world);
    screen = SCREEN_TITLE;
  }
  if (consumePress('KeyM')) world.muted = !world.muted;
  if (consumePress('KeyP') && screen === SCREEN_PLAY) world.paused = !world.paused;
  if (consumePress('KeyT') && screen === SCREEN_PLAY) {
    if (world.targetId) world.autopilot = !world.autopilot;
    else if (world.surveyTarget) {
      world.targetId = world.surveyTarget.id;
      world.autopilot = true;
    }
  }

  if (screen === SCREEN_PLAY && !world.paused) {
    accumulator += dt;
    while (accumulator >= STEP) {
      const events = stepWorld(world, STEP, {
        thrust: KEY.thrust,
        left: KEY.left,
        right: KEY.right,
        brake: KEY.brake,
        survey: KEY.survey,
        autopilot: world.autopilot,
      });
      handleEvents(events);
      accumulator -= STEP;
      if (screen !== SCREEN_PLAY) break;
    }
    setThrust(world.ship.thrusting && !world.paused, world.muted);
  } else {
    setThrust(false, world.muted);
  }

  drawWorld(ctx, world, screen);
  requestAnimationFrame(frame);
}

// A staged screenshot: run the scene synchronously, draw once, stop.
const shot = query.get('shot');
if (shot) {
  const secs = Number.parseInt(query.get('secs') ?? '', 10);
  const staged = stageShot(shot, world, Number.isFinite(secs) && secs > 0 ? secs : undefined);
  screen = staged.screen;
  drawWorld(ctx, world, screen);
  document.title = `Starlight Cartographer — ${shot}`;
} else {
  requestAnimationFrame(frame);
}

// Keep the page honest about its own state, for play-testing.
window.__starlight = { world, formatClock, siteById };
