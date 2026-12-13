// Scene composition: sky, mountains, water, dock and angler, then the
// fishing itself — rod line with its sag, bobber, circling shadows,
// the hooked fish thrashing and leaping — and finally the HUD layer.

import {
  W, H, drawSky, drawMountains, drawWater, drawReeds, drawDock,
  drawAngler, drawFish, ripple, splash, roundRect,
} from './lake.js';
import { SPECIES } from './fish.js';
import {
  drawTopBar, drawPowerMeter, drawTensionMeter, drawBanner,
  drawTitle, drawCaughtCard, drawLogShop, drawSummary, text,
} from './hud.js';

export function render(ctx, s) {
  const time = s.time;
  // World layer shakes on the big beats (hook, snap, landing); the
  // HUD never does, so the meters stay readable.
  ctx.save();
  if (s.shake > 0.2) {
    ctx.translate(Math.sin(time * 71) * s.shake, Math.cos(time * 83) * s.shake * 0.7);
  }
  drawSky(ctx, s.phase, time);
  drawMountains(ctx, s.phase);
  drawWater(ctx, s.phase, time, s.weather);
  drawAmbientFish(ctx, s);

  if (s.wait) drawShadows(ctx, s);
  drawDock(ctx, s.phase);

  const rod = rodPose(s);
  const { tipX, tipY } = drawAngler(ctx, s.phase, time, rod.angle, rod.bend);
  s.rodTip = { x: tipX, y: tipY };

  drawLineAndBobber(ctx, s, tipX, tipY);
  if (s.fight) drawFightingFish(ctx, s);
  if (s.state === 'caught' && s.lastCatch) drawHeldFish(ctx, s);
  drawReeds(ctx, time, s.phase);
  drawFireflies(ctx, s);
  drawParticles(ctx, s);
  ctx.restore();

  // A soft vignette seats the scene; deeper after dark.
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vg.addColorStop(0, 'rgba(4,14,24,0)');
  vg.addColorStop(1, `rgba(4,14,24,${0.16 + s.phase.glow * 0.14})`);
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);

  if (s.state !== 'title') drawTopBar(ctx, s);
  if (s.state === 'aim' && s.holding) drawPowerMeter(ctx, s.power, s.angleBias);
  if (s.state === 'aim' && !s.holding) {
    hint(ctx, 'Hold SPACE to charge the cast · ◀ ▶ aim shallows / deep');
  }
  if (s.state === 'wait' && s.wait && !s.wait.biting) {
    hint(ctx, 'Watch the bobber… press SPACE the instant it plunges!');
  }
  if (s.state === 'fight' && s.fight) drawTensionMeter(ctx, s.fight);
  if (s.banner) drawBanner(ctx, s.banner.text, s.banner.sub, s.banner.t);
  if (s.state === 'title') drawTitle(ctx, s, time);
  if (s.state === 'caught' && s.lastCatch) drawCaughtCard(ctx, s, s.lastCatch, s.lastCatchNew, time);
  if (s.state === 'summary') drawSummary(ctx, s);
  if (s.shopOpen) s.shopTargets = drawLogShop(ctx, s);
}

function hint(ctx, str) {
  ctx.font = '17px Georgia, serif';
  const w = ctx.measureText(str).width + 44;
  ctx.fillStyle = 'rgba(10,28,42,0.66)';
  roundRect(ctx, W / 2 - w / 2, H - 104, w, 38, 19);
  ctx.fill();
  text(ctx, str, W / 2, H - 84, 17, '#f4ecd8', 'center');
}

function rodPose(s) {
  const sway = Math.sin(s.time * 1.6) * 0.012;
  switch (s.state) {
    case 'aim': return { angle: -0.72 - (s.holding ? s.power * 0.34 : 0) + sway, bend: s.holding ? s.power * 0.16 : 0 };
    case 'casting': return { angle: -0.38 + sway, bend: 0.05 };
    case 'wait': return { angle: -0.52 + sway, bend: s.wait && s.wait.biting ? 0.3 : 0.04 };
    case 'fight': {
      const t = s.fight ? s.fight.tension : 0.3;
      // Past the creak point the rod tip itself trembles.
      const jitter = t > 0.85 ? Math.sin(s.time * 47) * 0.012 * (t - 0.85) * 6 : 0;
      return { angle: -0.66 + sway + jitter, bend: 0.25 + t * 0.75 };
    }
    case 'caught': return { angle: -0.95 + sway, bend: 0.12 };
    default: return { angle: -0.6 + sway, bend: 0.03 };
  }
}

// A few idle fish shapes drifting under the surface, plus the odd jump.
function drawAmbientFish(ctx, s) {
  for (const f of s.ambient) {
    ctx.save();
    ctx.translate(f.x, f.y + Math.sin(s.time * 1.4 + f.phase) * 3);
    if (f.dir < 0) ctx.scale(-1, 1);
    drawFish(ctx, SPECIES[f.speciesIdx], f.size, s.time * 5 + f.phase, 0.34);
    ctx.restore();
  }
  if (s.jumper) {
    const j = s.jumper;
    const lift = Math.sin(j.t * Math.PI) * 74;
    ctx.save();
    ctx.translate(j.x + j.dir * j.t * 90, j.y - lift);
    ctx.rotate(j.dir * (j.t - 0.5) * 1.5);
    if (j.dir < 0) ctx.scale(-1, 1);
    drawFish(ctx, SPECIES[j.speciesIdx], 92, s.time * 9);
    ctx.restore();
    splash(ctx, j.x, j.y + 4, 34, s.time);
  }
}

function drawShadows(ctx, s) {
  for (const sh of s.wait.shadows) {
    ctx.save();
    ctx.translate(sh.x, sh.y);
    if (sh.facing < 0) ctx.scale(-1, 1);
    drawFish(ctx, SPECIES[sh.speciesIdx], sh.size, s.time * 5 + sh.angle, 0.4);
    ctx.restore();
  }
}

function drawLineAndBobber(ctx, s, tipX, tipY) {
  let endX = null, endY = null, sag = 0;
  if (s.state === 'casting' && s.cast) {
    endX = s.cast.x; endY = s.cast.y; sag = 26;
  } else if (s.state === 'wait' && s.bobber) {
    endX = s.bobber.x; endY = s.bobber.y; sag = 64;
  } else if (s.state === 'fight' && s.fight) {
    endX = s.fight.fishX + 34; endY = s.fight.fishY - 6; sag = 8 + (1 - s.fight.tension) * 90;
  } else if (s.state === 'aim' || s.state === 'title') {
    endX = tipX + 26; endY = tipY + 74; sag = 4;
  }
  if (endX === null) return;

  // In a fight the line itself reports the tension: it whitens, then
  // flushes red and starts to sing as the snap approaches.
  let lineColor = 'rgba(245,248,240,0.85)';
  let lineWidth = 1.7;
  let vib = 0;
  if (s.state === 'fight' && s.fight) {
    const t = s.fight.tension;
    const r = Math.round(245 - Math.max(0, t - 0.55) * 30);
    const g = Math.round(248 - Math.max(0, t - 0.55) * 330);
    const b = Math.round(240 - Math.max(0, t - 0.55) * 320);
    lineColor = `rgba(${r},${Math.max(60, g)},${Math.max(50, b)},0.95)`;
    lineWidth = 1.7 + t * 1.3;
    if (t > 0.8) vib = Math.sin(s.time * 64) * (t - 0.8) * 16;
  }
  ctx.strokeStyle = lineColor;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.quadraticCurveTo((tipX + endX) / 2 + vib, (tipY + endY) / 2 + sag, endX, endY);
  ctx.stroke();

  if (s.state === 'wait' && s.bobber) drawBobber(ctx, s);
  if (s.state === 'casting') {
    ctx.fillStyle = '#e04f3a';
    ctx.beginPath(); ctx.arc(endX, endY, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(endX, endY - 3, 4.4, 0, Math.PI * 2); ctx.fill();
  }
  if (s.state === 'aim' || s.state === 'title') {
    ctx.fillStyle = '#e04f3a';
    ctx.beginPath(); ctx.arc(endX, endY, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(endX, endY - 2.6, 4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawBobber(ctx, s) {
  const b = s.bobber;
  const biting = s.wait && s.wait.biting;
  const dip = biting ? 13 + Math.sin(s.time * 26) * 3 : Math.sin(s.time * 2.4) * 2.6 + (s.nibbleDip || 0);
  ripple(ctx, b.x, b.y + 4, 26 + Math.sin(s.time * 2.2) * 5, 0.4);
  ripple(ctx, b.x, b.y + 4, 48 + Math.sin(s.time * 1.7) * 7, 0.22);
  // The bobber's smeared reflection, and on the bite an expanding
  // gold ring so the moment reads even at the edge of vision.
  ctx.fillStyle = 'rgba(224,79,58,0.28)';
  ctx.beginPath(); ctx.ellipse(b.x, b.y + 16 + dip * 0.4, 8, 3.4, 0, 0, Math.PI * 2); ctx.fill();
  if (biting) {
    splash(ctx, b.x, b.y + 2, 40, s.time);
    const ringT = (s.time * 1.6) % 1;
    ctx.strokeStyle = `rgba(255,207,92,${0.75 * (1 - ringT)})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(b.x, b.y + 5, 18 + ringT * 72, (18 + ringT * 72) * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = '#e04f3a';
  ctx.beginPath(); ctx.arc(b.x, b.y + dip, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(b.x, b.y + dip - 4.4, 6.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a3f22';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(b.x, b.y + dip - 9); ctx.lineTo(b.x, b.y + dip - 21); ctx.stroke();
  ctx.fillStyle = '#ffcf5c';
  ctx.beginPath(); ctx.arc(b.x, b.y + dip - 23, 3.6, 0, Math.PI * 2); ctx.fill();
  if (biting) {
    const bounce = Math.abs(Math.sin(s.time * 7)) * 12;
    text(ctx, '!', b.x + 4, b.y - 66 - bounce, 62, '#ffcf5c', 'center', true);
    text(ctx, 'HOOK IT! 提竿!', b.x + 4, b.y - 108 - bounce, 22, '#ffffff', 'center', true);
  }
}

function drawFightingFish(ctx, s) {
  const f = s.fight;
  const leaping = f.leap > 0;
  const size = 120 + Math.min(150, f.kg * 26);
  if (!leaping) {
    splash(ctx, f.fishX, f.fishY + 12, 52 + f.strength * 22, s.time);
    ripple(ctx, f.fishX, f.fishY + 14, 74, 0.4);
  }
  ctx.save();
  ctx.translate(f.fishX, f.fishY);
  const facing = f.surgeDir !== 0 ? f.surgeDir : -1;
  ctx.rotate(leaping ? (f.leap - 0.5) * 1.7 * facing : Math.sin(s.time * 7) * 0.16);
  if (facing < 0) ctx.scale(-1, 1);
  drawFish(ctx, f.species, size, s.time * 13);
  ctx.restore();
  if (leaping) splash(ctx, f.fishX, f.homeY + 16, 44, s.time);
  // Surge arrow telegraphs which way to lean; it fades in as the
  // surge builds, so an early lean is a skill, not a guess.
  if (f.surgeDir !== 0) {
    const ax = f.fishX + f.surgeDir * 108;
    ctx.globalAlpha = 0.3 + 0.7 * (f.surgePower ?? 1);
    text(ctx, f.surgeDir < 0 ? '◀◀' : '▶▶', ax, f.fishY - 58, 26 + 8 * (f.surgePower ?? 1), '#ffcf5c', 'center', true);
    ctx.globalAlpha = 1;
  }
}

function drawHeldFish(ctx, s) {
  // The caught fish dangles from the line beside the dock, dripping.
  const x = 462, y = 566 + Math.sin(s.time * 2.6) * 6;
  ctx.strokeStyle = 'rgba(245,248,240,0.85)';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(s.rodTip.x, s.rodTip.y);
  ctx.quadraticCurveTo(590, 420, x + 52, y - 14);
  ctx.stroke();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.5 + Math.sin(s.time * 3.4) * 0.12);
  drawFish(ctx, s.lastCatch.species, 148 + s.lastCatch.t * 44, s.time * 8);
  ctx.restore();
  splash(ctx, x, 632, 30, s.time);
}

function drawFireflies(ctx, s) {
  if (s.phase.id !== 'night' && s.phase.id !== 'dusk') return;
  for (let i = 0; i < 26; i++) {
    const x = (i * 173 + Math.sin(s.time * 0.6 + i * 2.1) * 60 + 1280) % 1280;
    const y = 420 + ((i * 97) % 300) + Math.cos(s.time * 0.8 + i * 1.7) * 22;
    const a = 0.35 + 0.65 * Math.abs(Math.sin(s.time * 1.8 + i * 2.6));
    ctx.fillStyle = `rgba(255,230,140,${a})`;
    ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(255,230,140,${a * 0.22})`;
    ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
  }
}

function drawParticles(ctx, s) {
  for (const p of s.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of s.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.6);
    text(ctx, f.str, f.x, f.y - f.t * 44, 21, f.color, 'center', true);
  }
  ctx.globalAlpha = 1;
}
