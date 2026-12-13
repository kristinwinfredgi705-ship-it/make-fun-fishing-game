// Casting and waiting: power meter, bobber flight on a parabola,
// where it lands (reed shallows vs the deep middle), fish shadows
// circling the bait, nibbles, and the bite moment you must answer.

export const SHALLOW_X = 760; // left of this = reed shallows, right = deep

// Landing power in this band drops the bobber into the heart of the
// deep water: a perfect cast, and the fish notice sooner.
export const PERFECT_CAST = { lo: 0.6, hi: 0.86 };
export function isPerfectCast(power) {
  return power >= PERFECT_CAST.lo && power <= PERFECT_CAST.hi;
}

export function zoneForX(x) {
  return x < SHALLOW_X ? 'shallow' : 'deep';
}

// Power 0..1 maps to a landing spot across the lake; the bobber arcs
// from the rod tip and splashes down. Returns the flight state.
export function startCast(tipX, tipY, power, angleBias) {
  const targetX = 470 + power * 640 + angleBias * 46;
  const targetY = 468 + power * 118 + Math.abs(angleBias) * 14;
  return {
    t: 0,
    dur: 0.85 + power * 0.35,
    fromX: tipX, fromY: tipY,
    targetX: Math.min(1180, targetX),
    targetY: Math.min(640, targetY),
    power,
    x: tipX, y: tipY,
  };
}

export function stepCast(cast, dt) {
  cast.t += dt / cast.dur;
  const t = Math.min(1, cast.t);
  cast.x = cast.fromX + (cast.targetX - cast.fromX) * t;
  const arc = Math.sin(t * Math.PI) * (150 + cast.power * 130);
  cast.y = cast.fromY + (cast.targetY - cast.fromY) * t - arc;
  return cast.t >= 1;
}

// The wait: shadows drift in, nibbles tease, then a real bite opens a
// short hook window. Better bait and matching light shorten the wait.
export function startWait(rng, bait, weather) {
  const weatherFactor = weather === 'rain' ? 0.75 : weather === 'mist' ? 1.2 : 1;
  const biteAt = (3.2 + rng() * 4.6) * weatherFactor / bait.lure;
  return {
    t: 0,
    biteAt,
    nibbles: [biteAt * (0.35 + rng() * 0.2), biteAt * (0.68 + rng() * 0.18)],
    nibbleFired: [false, false],
    biting: false,
    biteWindow: 1.15,
    biteWindowMax: 1.15,
    scares: 0,        // striking too soon startles the fish; three and it is gone
    shadows: [],
  };
}

export function stepWait(wait, dt, bobberX, bobberY, rng) {
  wait.t += dt;
  const events = [];
  wait.nibbles.forEach((at, i) => {
    if (!wait.nibbleFired[i] && wait.t >= at) {
      wait.nibbleFired[i] = true;
      events.push('nibble');
    }
  });
  if (!wait.biting && wait.t >= wait.biteAt) {
    wait.biting = true;
    events.push('bite');
  }
  if (wait.biting) {
    wait.biteWindow -= dt;
    if (wait.biteWindow <= 0) events.push('escaped');
  }
  // Fish shadows circle ever closer as the bite approaches.
  const closeness = Math.min(1, wait.t / wait.biteAt);
  while (wait.shadows.length < 3) {
    wait.shadows.push({
      angle: rng() * Math.PI * 2,
      radius: 190 - wait.shadows.length * 34,
      speed: (0.25 + rng() * 0.3) * (rng() < 0.5 ? -1 : 1),
      size: 44 + rng() * 40,
      speciesIdx: Math.floor(rng() * 6),
    });
  }
  for (const s of wait.shadows) {
    s.angle += s.speed * dt * (0.7 + closeness);
    const targetR = 150 - closeness * 118;
    s.radius += (targetR + (s.size - 60) - s.radius) * dt * 0.5;
    s.x = bobberX + Math.cos(s.angle) * s.radius;
    s.y = bobberY + Math.sin(s.angle) * s.radius * 0.32 + 16;
    s.facing = Math.cos(s.angle) * (s.speed > 0 ? -1 : 1) > 0 ? 1 : -1;
  }
  return events;
}

// Power meter while holding Space: sweeps up and down, sweet spot near
// the deep water but overshooting splashes into the far reeds. Each leg
// is eased (smoothstep) so the needle lingers at both ends — fine
// control where mistakes live — and hurries through the middle.
export function powerAt(holdTime) {
  const cycle = (holdTime * 0.8) % 2;
  const leg = cycle < 1 ? cycle : 2 - cycle;
  return leg * leg * (3 - 2 * leg);
}
