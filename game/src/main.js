// Lantern Lake — game state and loop. One day: ten casts from dawn to
// night, a coin goal, a daily quest, a species log and a tackle shop.
// Cast, wait, hook, fight, land — then the light changes and the lake
// offers different fish. Screenshot staging lives at the bottom:
// ?shot=cover|cast|fight|log&seed=1 freezes a representative scene.

import { SPECIES, BAITS, RODS, rollSpecies, rollCatch } from './fish.js';
import { phaseForCast } from './lake.js';
import { startCast, stepCast, startWait, stepWait, powerAt, zoneForX, isPerfectCast } from './cast.js';
import { startFight, stepFight } from './fight.js';
import { createInput } from './input.js';
import { ensureAudio, toggleMute, sfx } from './audio.js';
import { render } from './render.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed') || 1);

function makeRng(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let rng = makeRng(seedParam || Math.floor(Math.random() * 1e9));

const QUESTS = [
  { label: 'Quest: catch 3 different species', reward: 80, test: (s) => Object.keys(s.log).length, target: 3 },
  { label: 'Quest: land a fish over 3 kg', reward: 90, test: (s) => (s.heaviest && s.heaviest.kg > 3 ? 1 : 0), target: 1 },
  { label: 'Quest: catch 5 fish today', reward: 70, test: (s) => s.catches.length, target: 5 },
  { label: 'Quest: a rare-or-better fish', reward: 120, test: (s) => s.catches.filter((c) => ['rare', 'epic', 'legendary'].includes(c.species.rarity)).length, target: 1 },
];

function newDay(keep) {
  const questDef = QUESTS[Math.floor(rng() * QUESTS.length)];
  const weatherRoll = rng();
  const weather = weatherRoll < 0.22 ? 'rain' : weatherRoll < 0.42 ? 'mist' : 'clear';
  return {
    state: 'title',
    time: 0,
    castIndex: 0,
    castsPerDay: 10,
    goalCoins: 650,
    coins: keep ? keep.coins : 60,
    earned: 0,
    catches: [],
    totalKg: 0,
    heaviest: null,
    log: keep ? keep.log : {},
    bait: keep ? keep.bait : BAITS[0],
    rod: keep ? keep.rod : RODS[0],
    ownedBaits: keep ? keep.ownedBaits : ['worm'],
    ownedRods: keep ? keep.ownedRods : ['bamboo'],
    weather,
    weatherLabel: weather === 'rain' ? 'rain 雨 (fish bite fast)' : weather === 'mist' ? 'mist 雾 (slow, rare)' : 'clear 晴',
    quest: { ...questDef, done: false, progress: `0 / ${questDef.target}` },
    holding: false,
    holdTime: 0,
    power: 0,
    angleBias: 0,
    cast: null,
    bobber: null,
    wait: null,
    nibbleDip: 0,
    fight: null,
    pendingCatch: null,
    lastCatch: null,
    lastCatchNew: false,
    lastCatchRecord: false,
    perfectHooks: 0,
    shake: 0,
    ambientTimer: 5,
    bestScore: loadBest().score,
    bestSpecies: loadBest().species,
    newRecord: false,
    banner: null,
    shopOpen: false,
    shopTargets: [],
    particles: [],
    floaters: [],
    ambient: makeAmbient(),
    jumper: null,
    jumperTimer: 3,
    rodTip: { x: 640, y: 300 },
    get phase() { return phaseForCast(this.castIndex, this.castsPerDay); },
  };
}

function makeAmbient() {
  const fish = [];
  for (let i = 0; i < 7; i++) {
    fish.push({
      x: 420 + rng() * 780,
      y: 470 + rng() * 240,
      dir: rng() < 0.5 ? -1 : 1,
      speed: 12 + rng() * 22,
      size: 52 + rng() * 58,
      speciesIdx: Math.floor(rng() * 8),
      phase: rng() * 9,
    });
  }
  return fish;
}

let s = newDay(null);
const input = createInput(canvas);

// Best-day record across visits (local only; the game stays offline).
function loadBest() {
  try {
    const raw = localStorage.getItem('lantern-lake-best');
    if (raw) { const b = JSON.parse(raw); return { score: b.score || 0, species: b.species || 0 }; }
  } catch { /* private mode etc. — records are a nicety, not a need */ }
  return { score: 0, species: 0 };
}
function saveBest(score, species) {
  try { localStorage.setItem('lantern-lake-best', JSON.stringify({ score, species })); } catch { /* ignore */ }
}

function banner(textStr, sub) {
  s.banner = { text: textStr, sub: sub || '', t: 0 };
}
function floater(str, x, y, color = '#ffcf5c') {
  s.floaters.push({ str, x, y, color, t: 0 });
}
function burst(x, y, color, n = 22) {
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2;
    const v = 40 + rng() * 150;
    s.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70,
      r: 2 + rng() * 3.4, color, t: 0, life: 0.7 + rng() * 0.7,
    });
  }
}

function beginAim() {
  s.state = 'aim';
  s.holding = false;
  s.holdTime = 0;
  s.power = 0;
  s.angleBias = 0;
  s.cast = null;
  s.bobber = null;
  s.wait = null;
  s.fight = null;
}

function releaseCast() {
  s.holding = false;
  s.cast = startCast(s.rodTip.x, s.rodTip.y, s.power, s.angleBias);
  s.state = 'casting';
  sfx.cast();
}

function landBobber() {
  const zone = zoneForX(s.cast.targetX);
  s.bobber = { x: s.cast.targetX, y: s.cast.targetY };
  s.wait = startWait(rng, s.bait, s.weather);
  s.state = 'wait';
  sfx.plop();
  burst(s.bobber.x, s.bobber.y, '#dff2ff', 16);
  if (zone === 'deep' && isPerfectCast(s.cast.power)) {
    // Dead centre of the deep water: the bite comes sooner.
    s.wait.biteAt *= 0.72;
    s.wait.nibbles = s.wait.nibbles.map((n) => n * 0.72);
    sfx.perfect();
    burst(s.bobber.x, s.bobber.y, '#ffcf5c', 26);
    floater('★ PERFECT CAST! 完美抛竿', s.bobber.x, s.bobber.y - 52, '#ffcf5c');
  } else {
    floater(zone === 'deep' ? 'Deep water 深水区' : 'Reed shallows 芦苇浅滩', s.bobber.x, s.bobber.y - 44, '#bfe3f2');
  }
}

function hookFish() {
  const zone = zoneForX(s.bobber.x);
  const species = rollSpecies(rng, zone, s.phase.id, s.bait);
  s.pendingCatch = rollCatch(rng, species);
  s.fight = startFight(species, s.pendingCatch.kg, s.rod, s.bobber.x, s.bobber.y + 14);
  // Reaction time is graded: a strike in the first blink starts the
  // fight already winning; a late one starts it deep in trouble.
  const remaining = s.wait ? s.wait.biteWindow : 0;
  if (remaining > s.wait.biteWindowMax * 0.68) {
    s.fight.tension = 0.16;
    s.fight.distance = 0.86;
    s.perfectHooks += 1;
    sfx.perfect();
    floater('★ PERFECT HOOK! 完美提竿', s.bobber.x, s.bobber.y - 84, '#ffcf5c');
  } else if (remaining < s.wait.biteWindowMax * 0.28) {
    s.fight.tension = 0.46;
    floater('Late hook… 慢了半拍', s.bobber.x, s.bobber.y - 84, '#ff9a8a');
  }
  s.state = 'fight';
  s.shake = Math.max(s.shake, 5);
  sfx.hook();
  sfx.splash();
  banner('HOOKED! 上钩了!', `${species.name} ${species.zh} — reel with Space, lean against the surge`);
}

function missFish(reason) {
  sfx.snap();
  s.shake = Math.max(s.shake, 8);
  banner(reason, 'The lake keeps its secrets… cast again');
  endCast();
}

function landFish() {
  const caught = s.pendingCatch;
  s.lastCatch = caught;
  s.lastCatchNew = !s.log[caught.species.id];
  s.lastCatchRecord = !s.lastCatchNew && caught.kg > s.log[caught.species.id].bestKg;
  s.shake = Math.max(s.shake, 4);
  const entry = s.log[caught.species.id] || { count: 0, bestKg: 0 };
  entry.count += 1;
  entry.bestKg = Math.max(entry.bestKg, caught.kg);
  s.log[caught.species.id] = entry;
  s.catches.push(caught);
  s.totalKg += caught.kg;
  if (!s.heaviest || caught.kg > s.heaviest.kg) s.heaviest = caught;
  s.coins += caught.coins;
  s.earned += caught.coins;
  s.state = 'caught';
  s.banner = null;
  sfx.caught(caught.species.rarity);
  sfx.coin();
  burst(520, 440, caught.species.rarity === 'legendary' ? '#ffcf5c' : '#bfe3f2', 34);
  checkQuest();
}

function checkQuest() {
  const q = s.quest;
  const value = q.test(s);
  q.progress = `${Math.min(value, q.target)} / ${q.target}`;
  if (!q.done && value >= q.target) {
    q.done = true;
    s.coins += q.reward;
    s.earned += q.reward;
    sfx.quest();
    floater(`Quest complete! +${q.reward} coins`, 640, 150, '#7fd08a');
  }
}

function endCast() {
  s.castIndex += 1;
  s.fight = null;
  s.wait = null;
  s.bobber = null;
  if (s.castIndex >= s.castsPerDay) {
    s.state = 'summary';
    s.banner = null;
    sfx.dayEnd();
    const found = Object.keys(s.log).length;
    const score = s.earned + found * 40 + s.catches.length * 12;
    if (score > s.bestScore) {
      s.newRecord = s.bestScore > 0;
      s.bestScore = score;
      s.bestSpecies = Math.max(s.bestSpecies, found);
      saveBest(s.bestScore, s.bestSpecies);
    }
  } else {
    beginAim();
  }
}

function handlePress() {
  ensureAudio();
  if (s.shopOpen) return;
  switch (s.state) {
    case 'title': s.state = 'aim'; banner(s.phase.label, 'Hold Space, release to cast'); break;
    case 'aim': s.holding = true; s.holdTime = 0; break;
    case 'wait':
      if (s.wait && s.wait.biting) hookFish();
      else if (s.wait) {
        // Striking at a nibble startles the fish: the wait restarts
        // longer, the shadows scatter — three scares and it is gone.
        s.wait.scares += 1;
        sfx.scare();
        burst(s.bobber.x, s.bobber.y, '#bfe3f2', 14);
        if (s.wait.scares >= 3) {
          missFish('Scared away… 吓跑了');
        } else {
          s.wait.biteAt = s.wait.t + 2.2 + rng() * 2.4;
          s.wait.nibbles = [s.wait.t + 0.9, s.wait.biteAt * 0.82];
          s.wait.nibbleFired = [false, false];
          for (const sh of s.wait.shadows) sh.radius += 90;
          banner('Too soon! 惊鱼了', `It startled — wait for the plunge (${3 - s.wait.scares} scares left)`);
        }
      }
      break;
    case 'caught': endCast(); break;
    case 'summary': {
      const keep = { coins: s.coins, log: s.log, bait: s.bait, rod: s.rod, ownedBaits: s.ownedBaits, ownedRods: s.ownedRods };
      const time = s.time;
      s = newDay(keep);
      s.time = time;
      s.state = 'aim';
      banner('A new day dawns', s.phase.label + ' · ' + s.weatherLabel);
      break;
    }
    default: break;
  }
}

function handleClick(click) {
  if (!s.shopOpen) return;
  for (const t of s.shopTargets) {
    if (click.x < t.x || click.x > t.x + t.w || click.y < t.y || click.y > t.y + t.h) continue;
    const list = t.kind === 'bait' ? BAITS : RODS;
    const owned = t.kind === 'bait' ? s.ownedBaits : s.ownedRods;
    const item = list.find((i) => i.id === t.id);
    if (!owned.includes(item.id)) {
      if (s.coins < item.cost) { floater('Not enough coins', click.x, click.y - 14, '#ff8a7a'); return; }
      s.coins -= item.cost;
      owned.push(item.id);
      sfx.buy();
      floater(`Bought ${item.name}!`, click.x, click.y - 14, '#7fd08a');
    } else {
      sfx.coin();
    }
    if (t.kind === 'bait') s.bait = item; else s.rod = item;
    return;
  }
}

function update(dt) {
  s.time += dt;
  s.shake = Math.max(0, s.shake - dt * 26);
  // Ambient life: birdsong in the light, crickets after dark.
  s.ambientTimer -= dt;
  if (s.ambientTimer <= 0) {
    s.ambientTimer = 3.5 + rng() * 5.5;
    if (s.phase.id === 'dusk' || s.phase.id === 'night') sfx.cricket(); else sfx.bird();
  }
  if (s.banner) {
    s.banner.t += dt;
    if (s.banner.t > 2.1) s.banner = null;
  }
  s.nibbleDip = Math.max(0, s.nibbleDip - dt * 26);
  for (const p of s.particles) {
    p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 320 * dt;
  }
  s.particles = s.particles.filter((p) => p.t < p.life);
  for (const f of s.floaters) f.t += dt;
  s.floaters = s.floaters.filter((f) => f.t < 1.6);

  for (const f of s.ambient) {
    f.x += f.dir * f.speed * dt;
    if (f.x > 1300) { f.x = 1300; f.dir = -1; }
    if (f.x < 400) { f.x = 400; f.dir = 1; }
  }
  s.jumperTimer -= dt;
  if (!s.jumper && s.jumperTimer <= 0) {
    s.jumper = { x: 560 + rng() * 560, y: 470 + rng() * 130, dir: rng() < 0.5 ? -1 : 1, t: 0, speciesIdx: Math.floor(rng() * 8) };
    s.jumperTimer = 4 + rng() * 5;
  }
  if (s.jumper) {
    s.jumper.t += dt / 0.9;
    if (s.jumper.t >= 1) { sfx.plop(); s.jumper = null; }
  }

  const { events, clicks } = input.drain();
  for (const click of clicks) handleClick(click);
  for (const e of events) {
    if (e === 'mute') { ensureAudio(); floater(toggleMute() ? 'Muted' : 'Sound on', 640, 120, '#bfe3f2'); }
    else if (e === 'log') {
      if (s.state !== 'title') { s.shopOpen = !s.shopOpen; ensureAudio(); }
    } else if (e === 'press') handlePress();
    else if (e === 'release') {
      if (s.state === 'aim' && s.holding && !s.shopOpen) releaseCast();
      s.holding = false;
    }
  }
  if (s.shopOpen) return;

  if (s.state === 'aim') {
    s.angleBias = Math.max(-1, Math.min(1, s.angleBias + input.aim * dt * 1.7));
    if (s.holding) {
      s.holdTime += dt;
      s.power = powerAt(s.holdTime);
    }
  } else if (s.state === 'casting' && s.cast) {
    if (stepCast(s.cast, dt)) landBobber();
  } else if (s.state === 'wait' && s.wait) {
    for (const e of stepWait(s.wait, dt, s.bobber.x, s.bobber.y, rng)) {
      if (e === 'nibble') { s.nibbleDip = 7; sfx.nibble(); }
      if (e === 'bite') { sfx.bite(); s.shake = Math.max(s.shake, 3); burst(s.bobber.x, s.bobber.y, '#ffcf5c', 12); }
      if (e === 'escaped') missFish('It slipped away… 脱钩了');
    }
  } else if (s.state === 'fight' && s.fight) {
    const evs = stepFight(s.fight, dt, { reel: input.spaceHeld, lean: input.lean }, rng);
    for (const e of evs) {
      if (e === 'reel') sfx.reel();
      if (e === 'leap' || e === 'splashdown') sfx.splash();
      if (e === 'surge') { sfx.surge(); burst(s.fight.fishX, s.fight.fishY + 8, '#dff2ff', 10); }
      if (e === 'creak') sfx.creak();
    }
    if (s.fight.done === 'landed') landFish();
    else if (s.fight.done === 'snapped') missFish('The line snapped! 断线了');
    else if (s.fight.done === 'slipped') missFish('It shook the hook… 脱钩了');
  }
}

// ---- Screenshot staging: deterministic frozen scenes for the dossier.
function stageShot(shot) {
  rng = makeRng(seedParam || 1);
  s = newDay(null);
  s.weather = 'clear';
  s.weatherLabel = 'clear 晴';
  s.time = 12.4;
  s.coins = 386;
  s.earned = 412;
  const seedCatch = (idx, kg, coins) => {
    const species = SPECIES[idx];
    const c = { species, kg, coins, trophy: kg > species.maxKg * 0.82, t: 0.7 };
    s.catches.push(c);
    s.totalKg += kg;
    if (!s.heaviest || kg > s.heaviest.kg) s.heaviest = c;
    const entry = s.log[species.id] || { count: 0, bestKg: 0 };
    entry.count += 1; entry.bestKg = Math.max(entry.bestKg, kg);
    s.log[species.id] = entry;
    return c;
  };
  seedCatch(1, 1.12, 18);
  seedCatch(2, 2.64, 30);
  seedCatch(3, 1.48, 44);
  seedCatch(5, 2.21, 128);
  seedCatch(6, 4.37, 152);
  s.quest.progress = '3 / 3';
  s.quest.done = true;

  s.perfectHooks = 2;
  if (shot === 'cover') {
    // Dusk, the legendary Lantern Keeper just landed and glowing.
    s.castIndex = 7;
    s.lastCatch = seedCatch(11, 6.84, 940);
    s.lastCatch.trophy = true;
    s.lastCatchNew = true;
    s.state = 'caught';
    burst(486, 560, '#ffcf5c', 30);
    for (const p of s.particles) p.t = 0.25;
  } else if (shot === 'cast') {
    s.castIndex = 2;
    s.state = 'wait';
    s.bobber = { x: 906, y: 552 };
    s.wait = startWait(rng, s.bait, s.weather);
    s.wait.t = s.wait.biteAt;
    s.wait.biting = true;
    stepWait(s.wait, 0.01, s.bobber.x, s.bobber.y, rng);
    for (const sh of s.wait.shadows) sh.radius = 44;
    stepWait(s.wait, 0.01, s.bobber.x, s.bobber.y, rng);
  } else if (shot === 'fight') {
    s.castIndex = 5;
    s.state = 'fight';
    const species = SPECIES[10]; // Jade Dragonfish
    s.pendingCatch = { species, kg: 5.6, coins: 410, trophy: false, t: 0.6 };
    s.fight = startFight(species, 5.6, s.rod, 940, 566);
    s.fight.distance = 0.62;
    s.fight.tension = 0.74;
    s.fight.surgeDir = 1;
    s.fight.surgePower = 1;
    s.fight.fishX = 872;
    s.fight.fishY = 470;
    s.fight.leap = 0.42;
    s.fight.leapLift = 118;
  } else if (shot === 'log') {
    s.castIndex = 8;
    seedCatch(8, 9.72, 318);
    seedCatch(9, 1.08, 296);
    s.coins = 742;
    s.state = 'aim';
    s.shopOpen = true;
    s.bait = BAITS[2];
    s.ownedBaits = ['worm', 'shrimp', 'glow'];
    s.ownedRods = ['bamboo', 'willow'];
    s.rod = RODS[1];
  } else if (shot === 'summary') {
    s.castIndex = 10;
    seedCatch(8, 9.72, 318);
    s.earned = 688;
    s.newRecord = true;
    s.state = 'summary';
  } else if (shot === 'title') {
    s.castIndex = 0;
    s.catches = []; s.totalKg = 0; s.heaviest = null; s.log = {};
    s.state = 'title';
  }
  render(ctx, s);
}

const shot = params.get('shot');
if (shot) {
  stageShot(shot);
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    render(ctx, s);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
