// Every sound is synthesised with WebAudio — no audio files, no network.
// A soft lake ambience (filtered noise lapping), cast whoosh, plop,
// bite chirp, reel clicks, splash bursts and a caught-fish arpeggio.

let ctx = null;
let master = null;
let muted = false;
let ambienceOn = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.55;
  master.connect(ctx.destination);
  startAmbience();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.55;
  return muted;
}
export function isMuted() { return muted; }

function noiseBuffer(seconds) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

function startAmbience() {
  if (ambienceOn || !ctx) return;
  ambienceOn = true;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(4);
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const gain = ctx.createGain();
  gain.gain.value = 0.035;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.13;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.018;
  lfo.connect(lfoGain).connect(gain.gain);
  src.connect(filter).connect(gain).connect(master);
  src.start();
  lfo.start();
}

function tone(freq, dur, type, vol, slideTo, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, filterFreq, vol, delay = 0, type = 'bandpass') {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(dur + 0.05);
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
}

export const sfx = {
  cast()   { noiseBurst(0.45, 1400, 0.16); tone(520, 0.4, 'sine', 0.05, 980); },
  plop()   { tone(340, 0.22, 'sine', 0.22, 90); noiseBurst(0.18, 700, 0.12); },
  nibble() { tone(880, 0.09, 'sine', 0.10); tone(1174, 0.09, 'sine', 0.08, null, 0.1); },
  bite()   { tone(1318, 0.12, 'triangle', 0.22); tone(1760, 0.16, 'triangle', 0.22, null, 0.11); noiseBurst(0.25, 900, 0.14); },
  hook()   { tone(660, 0.15, 'triangle', 0.18, 990); noiseBurst(0.2, 1100, 0.12); },
  reel()   { noiseBurst(0.05, 2600, 0.05); },
  splash() { noiseBurst(0.4, 600, 0.22, 0, 'lowpass'); tone(220, 0.3, 'sine', 0.12, 70); },
  snap()   { tone(1500, 0.18, 'sawtooth', 0.10, 300); noiseBurst(0.15, 3000, 0.1); },
  coin()   { tone(1568, 0.1, 'square', 0.06); tone(2093, 0.18, 'square', 0.06, null, 0.08); },
  buy()    { tone(784, 0.12, 'triangle', 0.16); tone(1046, 0.12, 'triangle', 0.16, null, 0.1); tone(1318, 0.2, 'triangle', 0.16, null, 0.2); },
  caught(rarity) {
    const base = rarity === 'legendary' ? 523 : rarity === 'epic' ? 494 : 440;
    [0, 4, 7, 12, 16].forEach((semi, i) => {
      tone(base * Math.pow(2, semi / 12), 0.34, 'triangle', 0.16, null, i * 0.11);
    });
    if (rarity === 'legendary' || rarity === 'epic') {
      tone(base * 2, 0.7, 'sine', 0.12, null, 0.55);
    }
  },
  quest()  { [659, 880, 1108].forEach((f, i) => tone(f, 0.25, 'triangle', 0.14, null, i * 0.12)); },
  dayEnd() { [392, 494, 587, 784].forEach((f, i) => tone(f, 0.5, 'sine', 0.13, null, i * 0.18)); },
  // A surge tears water sideways; the line creaks before it snaps.
  surge()  { noiseBurst(0.5, 480, 0.2, 0, 'lowpass'); tone(180, 0.4, 'sine', 0.1, 90); },
  creak()  { tone(1180 + Math.random() * 500, 0.13, 'sawtooth', 0.035, 700); },
  // Perfect cast / perfect hook: a small bright chime.
  perfect() { tone(1318, 0.16, 'sine', 0.16); tone(1975, 0.3, 'sine', 0.14, null, 0.09); },
  // Striking too soon: a startled plip and scattering ripples.
  scare()  { tone(620, 0.16, 'sine', 0.14, 240); noiseBurst(0.22, 800, 0.1); },
  // Ambient life by light: birdsong by day, crickets after dark.
  bird() {
    const f = 2400 + Math.random() * 900;
    tone(f, 0.09, 'sine', 0.045, f * 1.25);
    tone(f * 1.12, 0.08, 'sine', 0.04, f * 0.9, 0.13);
    if (Math.random() < 0.6) tone(f, 0.07, 'sine', 0.035, f * 1.3, 0.26);
  },
  cricket() {
    for (let i = 0; i < 4; i++) tone(4400, 0.045, 'sine', 0.028, null, i * 0.09);
  },
};
