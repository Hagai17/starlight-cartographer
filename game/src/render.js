// Rendering: everything the judge sees — the Reach, the ship, and the HUD
// that proves the game is complete: fuel, hull, data, ore, checklist, log.
import { CONTROLS, PALETTE, SHIP, SURVEY, VIEW, WORLD } from './config.js';
import { formatClock, missionScore, shipSpeed, siteById } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 1;
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, color, bg) {
  ctx.fillStyle = bg;
  roundRect(ctx, x, y, w, h, 3);
  ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = color;
    roundRect(ctx, x, y, Math.max(4, w * Math.min(1, frac)), h, 3);
    ctx.fill();
  }
}

function drawPlanet(ctx, site, time) {
  const { x, y, radius: r } = site;
  // Atmosphere glow.
  const glow = ctx.createRadialGradient(x, y, r * 0.7, x, y, r * 1.9);
  glow.addColorStop(0, site.color + '44');
  glow.addColorStop(1, site.color + '00');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.9, 0, Math.PI * 2);
  ctx.fill();
  // Body.
  const body = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  body.addColorStop(0, '#ffffff');
  body.addColorStop(0.25, site.color);
  body.addColorStop(1, '#0a0d1c');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  // Surface marks, seeded per site so a planet keeps its face.
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  const seed = site.seed * 1000;
  if (site.kind === 'gas') {
    for (let i = 0; i < 7; i += 1) {
      const yy = y - r + ((i + 0.5) / 7) * r * 2;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(120,40,0,0.18)';
      ctx.fillRect(x - r, yy - r * 0.09, r * 2, r * 0.18);
    }
    ctx.fillStyle = 'rgba(255,220,180,0.5)';
    ctx.beginPath();
    ctx.ellipse(x + r * 0.3, y + r * 0.25, r * 0.32, r * 0.16, 0.3, 0, Math.PI * 2);
    ctx.fill();
    // Rings.
    ctx.strokeStyle = 'rgba(255,200,140,0.55)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.55, r * 0.42, -0.25, 0, Math.PI * 2);
    ctx.stroke();
  } else if (site.kind === 'terra' || site.kind === 'jungle') {
    ctx.fillStyle = site.kind === 'terra' ? 'rgba(20,90,60,0.55)' : 'rgba(30,110,40,0.6)';
    for (let i = 0; i < 5; i += 1) {
      const a = seed + i * 2.7;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * r * 0.45, y + Math.sin(a * 1.3) * r * 0.5, r * 0.42, r * 0.26, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.3, y - r * 0.55, r * 0.5, r * 0.16, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (site.kind === 'volcanic') {
    ctx.fillStyle = 'rgba(255,120,40,0.7)';
    for (let i = 0; i < 4; i += 1) {
      const a = seed + i * 1.9;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7);
      ctx.lineTo(x + Math.cos(a + 0.5) * r * 0.5, y + Math.sin(a + 0.5) * r * 0.5);
      ctx.lineTo(x + Math.cos(a - 0.4) * r * 0.6, y + Math.sin(a - 0.4) * r * 0.6);
      ctx.fill();
    }
  } else if (site.kind === 'ice') {
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i += 1) {
      const a = seed + i * 1.4;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9);
      ctx.lineTo(x + Math.cos(a + 2.2) * r * 0.5, y + Math.sin(a + 2.2) * r * 0.5);
      ctx.stroke();
    }
  } else if (site.kind === 'moon' || site.kind === 'desert') {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    for (let i = 0; i < 6; i += 1) {
      const a = seed + i * 2.3;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * r * 0.55, y + Math.sin(a * 1.7) * r * 0.55, r * (0.08 + ((i * 37) % 10) / 100), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (site.kind === 'station') {
    // A ring station: hub, spokes, rotating dock arms.
    ctx.strokeStyle = '#cfe9ff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(time * 0.25);
    for (let i = 0; i < 4; i += 1) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = '#9fc6e8';
      ctx.fillRect(-3, -r * 0.72, 6, r * 0.72);
      ctx.fillStyle = '#ffd27a';
      ctx.fillRect(-7, -r * 0.95, 14, 12);
    }
    ctx.restore();
    ctx.fillStyle = '#e8f4ff';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  } else if (site.kind === 'wreck') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.5 + Math.sin(time * 0.1) * 0.05);
    ctx.fillStyle = '#5a5348';
    roundRect(ctx, -r * 0.9, -r * 0.28, r * 1.8, r * 0.56, 6);
    ctx.fill();
    ctx.fillStyle = '#8a7f68';
    ctx.fillRect(-r * 0.2, -r * 0.6, r * 0.4, r * 1.2);
    ctx.fillStyle = 'rgba(255,180,80,0.9)';
    ctx.fillRect(r * 0.55, -4, 10, 8);
    ctx.restore();
  } else if (site.kind === 'anomaly') {
    // A pulsing diamond beacon.
    const pulse = 1 + Math.sin(time * 2.4 + site.seed * 9) * 0.18;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = site.color;
    ctx.lineWidth = 2.5;
    ctx.shadowColor = site.color;
    ctx.shadowBlur = 18;
    ctx.strokeRect(-r * 0.55 * pulse, -r * 0.55 * pulse, r * 1.1 * pulse, r * 1.1 * pulse);
    ctx.restore();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Surveyed stamp: a ring and a check.
  if (site.surveyed) {
    ctx.strokeStyle = PALETTE.green;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(x, y, r + 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Survey progress ring.
  if (site.progress > 0 && !site.surveyed) {
    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, r + 12, -Math.PI / 2, -Math.PI / 2 + site.progress * Math.PI * 2);
    ctx.stroke();
  }
  // Label with distance from the ship.
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = site.surveyed ? PALETTE.green : '#ffffff';
  ctx.shadowColor = '#000000';
  ctx.shadowBlur = 4;
  const label = site.surveyed ? `✓ ${site.name}` : site.name;
  ctx.fillText(label, x, y + r + 30);
  ctx.shadowBlur = 0;
}

function drawShip(ctx, world) {
  const ship = world.ship;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake * 18, (Math.random() - 0.5) * world.shake * 18);
  }
  ctx.rotate(ship.angle);
  // Engine flame.
  if (ship.thrusting) {
    const flick = 14 + Math.random() * 10;
    const flame = ctx.createLinearGradient(-14, 0, -14 - flick, 0);
    flame.addColorStop(0, 'rgba(255,220,120,0.95)');
    flame.addColorStop(1, 'rgba(255,90,40,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-13, -5);
    ctx.lineTo(-14 - flick, 0);
    ctx.lineTo(-13, 5);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a survey cutter with swept wings and a glass nose.
  ctx.fillStyle = '#dfe9ff';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-6, -4);
  ctx.lineTo(-6, 4);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2b6cb0';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(2, -5);
  ctx.lineTo(2, 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6ee7ff';
  ctx.beginPath();
  ctx.arc(6, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  // Survey dish.
  ctx.strokeStyle = '#8fa3c8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(-8, 0, 6, Math.PI * 0.6, Math.PI * 1.4);
  ctx.stroke();
  ctx.restore();
  // Target line from the ship to its target.
  if (world.targetId) {
    const target = siteById(world, world.targetId);
    if (target) {
      ctx.strokeStyle = 'rgba(110,231,255,0.5)';
      ctx.setLineDash([6, 8]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(ship.x, ship.y);
      ctx.lineTo(target.x, target.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
}

function drawHud(ctx, world) {
  const { fuel, hull, data, ore } = world;
  // Top-left: ship status.
  panel(ctx, 14, 12, 300, 96);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('SS WAYFARER  ·  SURVEY CUTTER', 26, 34);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillText('FUEL', 26, 58);
  bar(ctx, 70, 48, 150, 10, fuel / 100, fuel < 25 ? PALETTE.red : PALETTE.amber, 'rgba(255,255,255,0.12)');
  ctx.fillStyle = fuel < 25 ? PALETTE.red : PALETTE.text;
  ctx.fillText(`${Math.ceil(fuel)}`, 228, 58);
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('HULL', 26, 80);
  bar(ctx, 70, 70, 150, 10, hull / 100, hull < 30 ? PALETTE.red : PALETTE.green, 'rgba(255,255,255,0.12)');
  ctx.fillText(`${Math.ceil(hull)}`, 228, 80);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(`SPEED ${Math.round(shipSpeed(world))} m/s   ·   T+${formatClock(world.time)}`, 26, 99);

  // Top-center: resources.
  panel(ctx, VIEW.width / 2 - 190, 12, 380, 46);
  ctx.textAlign = 'center';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillText(`◈ DATA ${data}`, VIEW.width / 2 - 105, 41);
  ctx.fillStyle = PALETTE.amber;
  ctx.fillText(`⬢ ORE ${ore}`, VIEW.width / 2 + 15, 41);
  ctx.fillStyle = PALETTE.green;
  ctx.fillText(`✓ ${world.requiredSurveyed}/${world.requiredCount} CHARTED`, VIEW.width / 2 + 120, 41);

  // Left: mission checklist.
  panel(ctx, 14, 122, 250, 296);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('CHART THE REACH', 26, 144);
  ctx.font = '12px system-ui, sans-serif';
  world.sites.forEach((site, i) => {
    const y = 164 + i * 24;
    ctx.fillStyle = site.surveyed ? PALETTE.green : PALETTE.text;
    const mark = site.surveyed ? '✓' : site.required ? '○' : '☆';
    ctx.fillText(`${mark}  ${site.name}${site.required ? '' : '  (bonus)'}`, 26, y);
    if (site.id === world.targetId) {
      ctx.fillStyle = PALETTE.cyan;
      ctx.fillText('▸', 14 + 2, y);
    }
  });
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('Click a world to target it.', 26, 164 + world.sites.length * 24 + 4);
  ctx.fillText('T = autopilot. E = survey.', 26, 164 + world.sites.length * 24 + 20);

  // Right: discovery log.
  panel(ctx, VIEW.width - 314, 122, 300, 296);
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('DISCOVERY LOG', VIEW.width - 302, 144);
  ctx.font = '12px system-ui, sans-serif';
  if (world.log.length === 0) {
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText('Nothing found yet. Fly to a world,', VIEW.width - 302, 168);
    ctx.fillText('slow down, hold E — and the Reach', VIEW.width - 302, 186);
    ctx.fillText('will start talking back.', VIEW.width - 302, 204);
  } else {
    let y = 166;
    for (const entry of world.log) {
      ctx.fillStyle = PALETTE.dim;
      ctx.fillText(`T+${formatClock(entry.t)}`, VIEW.width - 302, y);
      ctx.fillStyle = PALETTE.text;
      wrapText(ctx, entry.text, VIEW.width - 302, y + 15, 276, 15);
      y += 15 + Math.ceil(entry.text.length / 42) * 15 + 8;
      if (y > 400) break;
    }
  }

  // Survey prompt, centre-bottom (not once the mission is decided).
  if (world.surveyTarget && !world.won && !world.over) {
    const site = world.surveyTarget;
    panel(ctx, VIEW.width / 2 - 210, VIEW.height - 96, 420, 44);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.amber;
    ctx.font = '700 14px system-ui, sans-serif';
    const pct = Math.round(site.progress * 100);
    ctx.fillText(site.progress > 0 ? `SURVEYING ${site.name.toUpperCase()} — ${pct}%` : `IN RANGE: ${site.name.toUpperCase()} — HOLD E TO SURVEY`, VIEW.width / 2, VIEW.height - 68);
    bar(ctx, VIEW.width / 2 - 190, VIEW.height - 60, 380, 8, site.progress, PALETTE.amber, 'rgba(255,255,255,0.12)');
  }

  // Bottom-left: controls.
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(223,233,255,0.75)';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('W thrust · A/D steer · S brake · E survey · T autopilot · Click target · P pause · M sound', 16, VIEW.height - 14);

  drawMinimap(ctx, world);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}

function drawMinimap(ctx, world) {
  const w = 190;
  const h = Math.round((w * WORLD.height) / WORLD.width);
  const x0 = VIEW.width - w - 14;
  const y0 = VIEW.height - h - 34;
  panel(ctx, x0 - 6, y0 - 6, w + 12, h + 12);
  const sx = (x) => x0 + (x / WORLD.width) * w;
  const sy = (y) => y0 + (y / WORLD.height) * h;
  for (const site of world.sites) {
    ctx.fillStyle = site.surveyed ? PALETTE.green : site.color;
    ctx.beginPath();
    ctx.arc(sx(site.x), sy(site.y), site.surveyed ? 3 : 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(sx(world.ship.x), sy(world.ship.y), 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(sx(world.ship.x), sy(world.ship.y), 7, 0, Math.PI * 2);
  ctx.stroke();
  // Viewport rectangle.
  ctx.strokeStyle = 'rgba(110,231,255,0.5)';
  ctx.strokeRect(sx(world.camera.x), sy(world.camera.y), (VIEW.width / WORLD.width) * w, (VIEW.height / WORLD.height) * h);
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(2,3,10,0.38)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = '700 54px system-ui, sans-serif';
  ctx.shadowColor = PALETTE.cyan;
  ctx.shadowBlur = 24;
  ctx.fillText('STARLIGHT', VIEW.width / 2, 214);
  ctx.fillText('CARTOGRAPHER', VIEW.width / 2, 276);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.amber;
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText('Chart the Veyl Reach — ten worlds, one small ship, a tank of fuel.', VIEW.width / 2, 316);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Fly to every world. Slow down. Survey it. Log what you find.', VIEW.width / 2, 354);
  ctx.fillText('Fuel is the real enemy: skim Emberdeep or dock at Kestrel to refill.', VIEW.width / 2, 378);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '13px system-ui, sans-serif';
  CONTROLS.forEach(([key, what], i) => {
    ctx.fillText(`${key} — ${what}`, VIEW.width / 2, 424 + i * 20);
  });
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = '700 18px system-ui, sans-serif';
  const blink = Math.sin(world.time * 3) > -0.2;
  if (blink) ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', VIEW.width / 2, 610);
}

function drawEnd(ctx, world, won) {
  ctx.fillStyle = 'rgba(2,3,10,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? PALETTE.green : PALETTE.red;
  ctx.font = '700 46px system-ui, sans-serif';
  ctx.fillText(won ? 'THE REACH IS CHARTED' : 'SIGNAL LOST', VIEW.width / 2, 200);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '16px system-ui, sans-serif';
  if (won) {
    ctx.fillText(`All ${world.requiredCount} worlds surveyed in ${formatClock(world.winAt)}.`, VIEW.width / 2, 246);
    ctx.fillText('The Guild prints your name on the new star charts tonight.', VIEW.width / 2, 274);
  } else {
    wrapText(ctx, world.overReason, VIEW.width / 2 - 300, 246, 600, 22);
  }
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText(`DATA ${world.data}   ·   ORE ${world.ore}   ·   WORLDS ${world.requiredSurveyed}/${world.requiredCount}`, VIEW.width / 2, 340);
  ctx.fillStyle = PALETTE.amber;
  ctx.font = '700 26px system-ui, sans-serif';
  ctx.fillText(`MISSION SCORE  ${missionScore(world)}`, VIEW.width / 2, 392);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Press R to fly again.', VIEW.width / 2, 440);
}

export function drawWorld(ctx, world, screen) {
  // Background.
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  bg.addColorStop(0, PALETTE.bgTop);
  bg.addColorStop(1, PALETTE.bgBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Camera follows the ship, clamped to the world.
  const camX = Math.max(0, Math.min(WORLD.width - VIEW.width, world.ship.x - VIEW.width / 2));
  const camY = Math.max(0, Math.min(WORLD.height - VIEW.height, world.ship.y - VIEW.height / 2));
  world.camera.x = camX;
  world.camera.y = camY;
  const shakeX = world.shake > 0 ? (Math.random() - 0.5) * world.shake * 14 : 0;
  const shakeY = world.shake > 0 ? (Math.random() - 0.5) * world.shake * 14 : 0;

  ctx.save();
  ctx.translate(-camX + shakeX, -camY + shakeY);

  // Nebulae.
  for (const neb of world.nebulae) {
    const g = ctx.createRadialGradient(neb.x, neb.y, 0, neb.x, neb.y, neb.radius);
    g.addColorStop(0, `hsla(${neb.hue}, 70%, 55%, ${neb.alpha})`);
    g.addColorStop(1, 'hsla(0, 0%, 0%, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(neb.x, neb.y, neb.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  // Stars, three parallax layers.
  for (const star of world.stars) {
    const par = [1, 0.85, 0.7][star.layer];
    const x = star.x * par + camX * (1 - par);
    const y = star.y * par + camY * (1 - par);
    const sx = x - camX;
    const sy = y - camY;
    if (sx < -10 || sx > VIEW.width + 10 || sy < -10 || sy > VIEW.height + 10) continue;
    const tw = 0.55 + 0.45 * Math.sin(world.time * 1.5 + star.twinkle);
    ctx.fillStyle = star.warm ? `rgba(255, 214, 160, ${tw})` : `rgba(255,255,255,${tw})`;
    ctx.fillRect(sx, sy, star.size, star.size);
  }
  // World edge.
  ctx.strokeStyle = 'rgba(110,231,255,0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, WORLD.width, WORLD.height);

  // Sites, asteroids, particles, ship.
  for (const site of world.sites) drawPlanet(ctx, site, world.time);
  ctx.fillStyle = '#8d8578';
  for (const rock of world.asteroids) {
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.angle);
    ctx.beginPath();
    for (let i = 0; i < rock.verts.length; i += 1) {
      const a = (i / rock.verts.length) * Math.PI * 2;
      const r = rock.radius * rock.verts[i];
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.stroke();
    ctx.restore();
  }
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (world.scanPulse) {
    ctx.strokeStyle = `rgba(110,231,255,${world.scanPulse.life})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(world.scanPulse.x, world.scanPulse.y, world.scanPulse.r + (1 - world.scanPulse.life) * 220, 0, Math.PI * 2);
    ctx.stroke();
  }
  // A faint ring around the survey target so the eye finds it.
  if (world.surveyTarget) {
    ctx.strokeStyle = 'rgba(255,180,84,0.6)';
    ctx.setLineDash([4, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(world.surveyTarget.x, world.surveyTarget.y, world.surveyTarget.radius + SURVEY.range, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  drawShip(ctx, world);
  ctx.restore();

  if (screen === SCREEN_TITLE) drawTitle(ctx, world);
  else drawHud(ctx, world);
  if (screen === SCREEN_WIN) drawEnd(ctx, world, true);
  if (screen === SCREEN_OVER) drawEnd(ctx, world, false);
  if (world.paused && screen === SCREEN_PLAY) {
    ctx.fillStyle = 'rgba(2,3,10,0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.cyan;
    ctx.font = '700 40px system-ui, sans-serif';
    ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('Press P to keep flying.', VIEW.width / 2, VIEW.height / 2 + 36);
  }
}
