// The fight: reel the fish in without snapping the line. The fish
// surges left and right and sometimes leaps; holding Space reels but
// builds tension, leaning against the surge (arrow keys) bleeds it
// off. Keep tension in the green, bring the distance to zero.

export function startFight(species, kg, rod, startX, startY) {
  const strength = species.fight * (0.75 + Math.min(1.1, kg / 6));
  return {
    species,
    kg,
    strength,
    distance: 1,          // 1 = far, 0 = at the dock
    tension: 0.32,        // 0 slack .. 1 snap
    fishX: startX,
    fishY: startY,
    homeX: startX,
    homeY: startY,
    surgeDir: 0,          // -1 left, +1 right, 0 calm
    surgePower: 0,        // ramps 0..1 as a surge builds, so it can be read
    surgeTimer: 1.1,
    leap: 0,              // leap animation progress, 0 = in water
    leapTimer: 2.4,
    t: 0,
    reelClick: 0,
    creakTimer: 0,
    rodPower: rod.power,
    rodCalm: rod.calm,
    done: null,           // 'landed' | 'snapped' | 'slipped'
  };
}

// input: { reel: bool, lean: -1|0|1 }
export function stepFight(f, dt, input, rng) {
  f.t += dt;
  const events = [];

  // Surge pattern: calm spells, then a directional run.
  f.surgeTimer -= dt;
  if (f.surgeTimer <= 0) {
    if (f.surgeDir === 0) {
      f.surgeDir = rng() < 0.5 ? -1 : 1;
      f.surgeTimer = 0.9 + rng() * 1.1;
      events.push('surge');
    } else {
      f.surgeDir = 0;
      f.surgeTimer = 0.7 + rng() * 1.2 / f.strength;
    }
  }

  // Leaps: brief, spectacular, and dangerous if you keep reeling.
  f.leapTimer -= dt;
  if (f.leapTimer <= 0 && f.leap === 0) {
    f.leap = 0.0001;
    f.leapTimer = 2.6 + rng() * 2.6;
    events.push('leap');
  }
  if (f.leap > 0) {
    f.leap += dt / 0.85;
    if (f.leap >= 1) { f.leap = 0; events.push('splashdown'); }
  }

  const surging = f.surgeDir !== 0;
  // A surge builds over ~0.45 s instead of switching on: the arrow and
  // the fish telegraph it, and a quick lean blunts the worst of it.
  f.surgePower = clamp(f.surgePower + (surging ? dt / 0.45 : -dt / 0.3), 0, 1);
  const leaningRight = surging && input.lean === -f.surgeDir;
  const leaningWrong = surging && input.lean === f.surgeDir;

  // The fish tires: past ten seconds its strength ebbs, so a patient
  // fight always ends — one way or the other.
  const str = f.strength * Math.max(0.55, 1 - Math.max(0, f.t - 10) * 0.022);

  // Tension dynamics.
  let dTension = -0.34 * f.rodCalm;               // line relaxes
  if (input.reel) dTension += 0.52 * str / f.rodCalm;
  dTension += 0.30 * str * f.surgePower;
  if (leaningRight) dTension -= 0.55 * (0.4 + 0.6 * f.surgePower);
  if (leaningWrong) dTension += 0.38 * f.surgePower;
  if (f.leap > 0 && input.reel) dTension += 0.45 * str;
  f.tension = clamp(f.tension + dTension * dt, 0, 1.05);

  // Distance: reeling gains line, surges and slack lose it. The last
  // stretch to the dock reels faster — the fish can smell the net.
  let dDist = 0.012 * str;                         // fish drifts away
  if (input.reel && f.tension < 0.92) {
    const lastStretch = f.distance < 0.18 ? 1.4 : 1;
    dDist -= 0.085 * f.rodPower * lastStretch / (0.7 + str * 0.45);
  }
  if (!leaningRight) dDist += 0.045 * str * f.surgePower;
  if (f.tension < 0.12) dDist += 0.03;             // slack line, fish rests & recovers
  f.distance = clamp(f.distance + dDist * dt, 0, 1.12);

  if (input.reel) {
    f.reelClick -= dt;
    if (f.reelClick <= 0) { f.reelClick = 0.17 - f.tension * 0.08; events.push('reel'); }
  }
  // The line complains before it breaks.
  f.creakTimer -= dt;
  if (f.tension > 0.86 && f.creakTimer <= 0) { f.creakTimer = 0.45; events.push('creak'); }

  // Fish position eases toward the dock as distance falls; surges pull
  // it sideways, leaps lift it clear of the surface.
  const dockX = 452, dockY = 636;
  const baseX = dockX + (f.homeX - dockX) * f.distance;
  const baseY = dockY + (f.homeY - dockY) * f.distance;
  const surgeOffset = f.surgeDir * 66 * f.surgePower * Math.min(1, f.distance + 0.25);
  f.fishX += (baseX + surgeOffset - f.fishX) * Math.min(1, dt * 2.6);
  const leapLift = f.leap > 0 ? Math.sin(f.leap * Math.PI) * 128 : 0;
  f.fishY += (baseY - leapLift - f.fishY) * Math.min(1, dt * (f.leap > 0 ? 14 : 3.2));
  f.leapLift = leapLift;

  if (f.tension >= 1) f.done = 'snapped';
  else if (f.distance >= 1.1) f.done = 'slipped';
  else if (f.distance <= 0.015) f.done = 'landed';
  return events;
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

export function tensionZone(tension) {
  if (tension < 0.14) return { label: 'Slack!', color: '#8fb8c9' };
  if (tension < 0.68) return { label: 'Steady', color: '#7fd08a' };
  if (tension < 0.88) return { label: 'Tight!', color: '#ffcf5c' };
  return { label: 'SNAPPING!', color: '#ff6b5c' };
}
