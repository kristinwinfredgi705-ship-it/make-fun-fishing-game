// Painting Lantern Lake: sky by time of day, layered mountains, pine
// shore, animated water with sun/moon glitter, reeds, the wooden dock,
// the angler with her lantern, and code-drawn fish of every species.
// Everything is canvas paths — no images anywhere.

export const W = 1280;
export const H = 800;
export const HORIZON = 348;

// Light phases across one fishing day (cast index drives the clock).
export const PHASES = [
  { id:'dawn',  label:'Dawn 黎明',  sky:['#2b4a73','#7d9bb8','#f2c48d'], sun:'#ffd9a0', sunY:0.86, water:['#3d6a8a','#274b66'], hill:'#33506b', hill2:'#223c52', glow:0.5 },
  { id:'day',   label:'Morning 上午', sky:['#4a90c4','#8fc3e0','#dff0f2'], sun:'#fff3c4', sunY:0.34, water:['#4d93b8','#2f6d94'], hill:'#4a7a8c', hill2:'#35606e', glow:0.25 },
  { id:'day',   label:'Noon 正午',  sky:['#3f8fd2','#93cfee','#eaf7f5'], sun:'#ffffff', sunY:0.18, water:['#55a3c4','#35779e'], hill:'#52879a', hill2:'#3a6878', glow:0.15 },
  { id:'dusk',  label:'Dusk 黄昏',  sky:['#3a3a6e','#b85c7a','#f7a95c'], sun:'#ffb066', sunY:0.9,  water:['#5a5a8c','#3a3f6e'], hill:'#403a63', hill2:'#2d2a4c', glow:0.85 },
  { id:'night', label:'Night 夜晚', sky:['#0c1a33','#1d3355','#33507a'], sun:'#f4f0dc', sunY:0.3,  water:['#1d3a5c','#122740'], hill:'#16283f', hill2:'#0e1c2e', glow:1.0 },
];

export function phaseForCast(castIndex, castsPerDay) {
  const t = castsPerDay <= 1 ? 0 : castIndex / (castsPerDay - 1);
  const idx = Math.min(PHASES.length - 1, Math.floor(t * PHASES.length));
  return PHASES[idx];
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function drawSky(ctx, phase, time) {
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON + 40);
  g.addColorStop(0, phase.sky[0]);
  g.addColorStop(0.62, phase.sky[1]);
  g.addColorStop(1, phase.sky[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, HORIZON + 40);

  if (phase.id === 'night' || phase.id === 'dusk') {
    const rand = seededRand(77);
    ctx.fillStyle = 'rgba(255,255,240,0.85)';
    for (let i = 0; i < 90; i++) {
      const x = rand() * W, y = rand() * 240, r = rand() * 1.6 + 0.4;
      const tw = 0.55 + 0.45 * Math.sin(time * 2 + i * 1.7);
      ctx.globalAlpha = (phase.id === 'night' ? 0.9 : 0.4) * tw;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Sun or moon, with a soft halo.
  const sx = 980, sy = 60 + phase.sunY * 250;
  const halo = ctx.createRadialGradient(sx, sy, 4, sx, sy, 150);
  halo.addColorStop(0, phase.sun);
  halo.addColorStop(0.25, 'rgba(255,220,160,0.35)');
  halo.addColorStop(1, 'rgba(255,220,160,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sx - 160, sy - 160, 320, 320);
  ctx.fillStyle = phase.sun;
  ctx.beginPath(); ctx.arc(sx, sy, phase.id === 'night' ? 30 : 38, 0, Math.PI * 2); ctx.fill();
  if (phase.id === 'night') {
    ctx.fillStyle = 'rgba(180,190,205,0.5)';
    [[-9,-6,6],[8,4,4],[2,-14,3]].forEach(([dx,dy,r]) => {
      ctx.beginPath(); ctx.arc(sx + dx, sy + dy, r, 0, Math.PI * 2); ctx.fill();
    });
  }

  // Drifting clouds.
  ctx.fillStyle = phase.id === 'night' ? 'rgba(40,60,95,0.55)' : 'rgba(255,255,255,0.55)';
  const rand = seededRand(31);
  for (let i = 0; i < 6; i++) {
    const baseX = rand() * (W + 300) - 150;
    const x = ((baseX + time * (4 + i)) % (W + 300)) - 150;
    const y = 36 + rand() * 130;
    const s = 0.7 + rand() * 0.9;
    cloud(ctx, x, y, s);
  }
}

function cloud(ctx, x, y, s) {
  ctx.beginPath();
  ctx.ellipse(x, y, 62 * s, 17 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 38 * s, y + 5 * s, 40 * s, 13 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 42 * s, y + 6 * s, 44 * s, 14 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 4 * s, y - 13 * s, 38 * s, 15 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawMountains(ctx, phase) {
  ridge(ctx, phase.hill, 86, 9, 222);
  ridge(ctx, phase.hill2, 38, 14, 292);
  // Pine shore along the far bank.
  ctx.fillStyle = phase.hill2;
  const rand = seededRand(1234);
  for (let x = 6; x < W; x += 17) {
    const hgt = 22 + rand() * 30;
    pine(ctx, x + rand() * 8, HORIZON + 4, hgt);
  }
}

function ridge(ctx, color, amp, seed, baseY) {
  const rand = seededRand(seed);
  const peaks = [];
  for (let x = -40; x <= W + 40; x += 90) peaks.push([x, baseY - rand() * amp]);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-40, HORIZON + 6);
  peaks.forEach(([x, y], i) => {
    if (i === 0) ctx.lineTo(x, y);
    else {
      const [px, py] = peaks[i - 1];
      ctx.quadraticCurveTo(px + 45, Math.min(py, y) - 26, x, y);
    }
  });
  ctx.lineTo(W + 40, HORIZON + 6);
  ctx.closePath();
  ctx.fill();
}

function pine(ctx, x, baseY, hgt) {
  ctx.beginPath();
  ctx.moveTo(x, baseY - hgt);
  ctx.lineTo(x - hgt * 0.24, baseY - hgt * 0.35);
  ctx.lineTo(x - hgt * 0.1, baseY - hgt * 0.35);
  ctx.lineTo(x - hgt * 0.3, baseY);
  ctx.lineTo(x + hgt * 0.3, baseY);
  ctx.lineTo(x + hgt * 0.1, baseY - hgt * 0.35);
  ctx.lineTo(x + hgt * 0.24, baseY - hgt * 0.35);
  ctx.closePath();
  ctx.fill();
}

export function drawWater(ctx, phase, time, weather) {
  const g = ctx.createLinearGradient(0, HORIZON, 0, H);
  g.addColorStop(0, phase.water[0]);
  g.addColorStop(1, phase.water[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, HORIZON, W, H - HORIZON);

  // Sun/moon glitter path.
  const rand = seededRand(555);
  for (let i = 0; i < 130; i++) {
    const y = HORIZON + 8 + rand() * (H - HORIZON - 20);
    const spread = 26 + (y - HORIZON) * 0.42;
    const x = 980 + (rand() - 0.5) * 2 * spread + Math.sin(time * 1.6 + i) * 7;
    const len = 8 + rand() * 30 * ((y - HORIZON) / 300 + 0.3);
    ctx.strokeStyle = phase.id === 'night' ? 'rgba(220,232,255,0.4)' : 'rgba(255,226,170,0.42)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x - len / 2, y); ctx.lineTo(x + len / 2, y); ctx.stroke();
  }
  // Gentle wave strokes everywhere.
  const rand2 = seededRand(909);
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 110; i++) {
    const y = HORIZON + 10 + rand2() * (H - HORIZON - 24);
    const x = rand2() * W + Math.sin(time * 0.9 + i * 2.3) * 10;
    const len = 14 + rand2() * 42;
    ctx.strokeStyle = `rgba(255,255,255,${0.05 + rand2() * 0.1})`;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len / 2, y - 2.5, x + len, y);
    ctx.stroke();
  }
  // Drifting caustic light patches under the surface.
  const rand3 = seededRand(2718);
  for (let i = 0; i < 9; i++) {
    const cx = rand3() * W + Math.sin(time * 0.35 + i * 1.9) * 26;
    const cy = HORIZON + 60 + rand3() * (H - HORIZON - 110);
    const cr = 60 + rand3() * 110;
    const cg = ctx.createRadialGradient(cx, cy, 2, cx, cy, cr);
    cg.addColorStop(0, `rgba(255,244,200,${0.05 + phase.glow * 0.03})`);
    cg.addColorStop(1, 'rgba(255,244,200,0)');
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.ellipse(cx, cy, cr, cr * 0.32, 0, 0, Math.PI * 2); ctx.fill();
  }
  // The dock lantern's reflection: a trembling column of gold that
  // strengthens as the light fails.
  if (phase.glow > 0.3) {
    const rand4 = seededRand(161);
    for (let i = 0; i < 46; i++) {
      const y = 646 + rand4() * 140;
      const spread = 8 + (y - 646) * 0.16;
      const x = 188 + (rand4() - 0.5) * 2 * spread + Math.sin(time * 2.1 + i * 1.3) * 5;
      const len = 6 + rand4() * 22;
      ctx.strokeStyle = `rgba(255,190,90,${(0.1 + rand4() * 0.3) * phase.glow})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(x - len / 2, y); ctx.lineTo(x + len / 2, y); ctx.stroke();
    }
  }
  if (weather === 'rain') drawRain(ctx, time);
  if (weather === 'mist') {
    ctx.fillStyle = 'rgba(230,240,244,0.20)';
    for (let i = 0; i < 4; i++) {
      const y = HORIZON + 16 + i * 44 + Math.sin(time * 0.4 + i) * 5;
      ctx.beginPath(); ctx.ellipse(W / 2 + Math.sin(time * 0.2 + i * 2) * 60, y, 760, 21, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawRain(ctx, time) {
  ctx.strokeStyle = 'rgba(200,225,245,0.45)';
  ctx.lineWidth = 1.3;
  const rand = seededRand(4242);
  for (let i = 0; i < 150; i++) {
    const x = (rand() * W + time * 260) % W;
    const y = (rand() * H + time * 640) % H;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 15); ctx.stroke();
  }
  // Rain rings on the surface.
  const rand2 = seededRand(777);
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  for (let i = 0; i < 26; i++) {
    const x = rand2() * W, y = HORIZON + 20 + rand2() * 380;
    const r = 3 + ((time * 14 + i * 7) % 11);
    ctx.globalAlpha = 1 - r / 14;
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.7, r * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export function drawReeds(ctx, time, phase) {
  const rand = seededRand(2024);
  const dark = phase.id === 'night' || phase.id === 'dusk';
  for (const side of [0, 1]) {
    for (let i = 0; i < 34; i++) {
      const x = side === 0 ? rand() * 150 - 12 : W - rand() * 170 + 12;
      const baseY = H - rand() * 46;
      const hgt = 90 + rand() * 150;
      const sway = Math.sin(time * 1.3 + i * 1.4 + side * 3) * 6;
      ctx.strokeStyle = dark ? '#1e3a2e' : '#3d6b4a';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.quadraticCurveTo(x + sway * 0.4, baseY - hgt * 0.6, x + sway, baseY - hgt);
      ctx.stroke();
      if (i % 4 === 0) { // cattail head
        ctx.fillStyle = dark ? '#4a3421' : '#7a5326';
        ctx.beginPath();
        ctx.ellipse(x + sway, baseY - hgt + 16, 4.6, 17, sway * 0.02, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // Lily pads with two lotus blooms.
  const pads = [[196, 690, 34], [268, 726, 26], [1086, 706, 38], [1168, 664, 27], [986, 742, 24]];
  for (const [x, y, r] of pads) {
    ctx.fillStyle = dark ? '#26503c' : '#4d8a5f';
    ctx.beginPath();
    ctx.ellipse(x, y + Math.sin(time + x) * 1.6, r, r * 0.34, 0, 0.35, Math.PI * 2 - 0.35);
    ctx.lineTo(x, y);
    ctx.closePath(); ctx.fill();
  }
  lotus(ctx, 1086, 688 + Math.sin(time + 9) * 1.6, dark);
  lotus(ctx, 196, 672 + Math.sin(time + 3) * 1.6, dark);
}

function lotus(ctx, x, y, dark) {
  ctx.fillStyle = dark ? '#c97d9d' : '#f2a7c3';
  for (const a of [-0.7, -0.35, 0, 0.35, 0.7]) {
    ctx.beginPath();
    ctx.ellipse(x + Math.sin(a) * 13, y - Math.cos(a) * 7, 6, 13, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffd95c';
  ctx.beginPath(); ctx.arc(x, y - 4, 4, 0, Math.PI * 2); ctx.fill();
}

// The dock reaches from the left bank; the angler sits at its end.
export const DOCK = { x: 66, y: 618, endX: 392, seatX: 330, seatY: 606 };

export function drawDock(ctx, phase) {
  const dark = phase.id === 'night' || phase.id === 'dusk';
  ctx.fillStyle = dark ? '#3d2c1e' : '#6b4a2f';
  for (let i = 0; i < 7; i++) {
    const x = DOCK.x + i * 48;
    ctx.fillRect(x, DOCK.y + (i % 2) * 2, 44, 13);
  }
  ctx.fillStyle = dark ? '#2e2015' : '#54381f';
  ctx.fillRect(DOCK.x - 6, DOCK.y + 13, DOCK.endX - DOCK.x + 16, 9);
  for (const px of [110, 240, 368]) {
    ctx.fillRect(px, DOCK.y + 18, 15, 104);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.ellipse(px + 7, DOCK.y + 122, 26, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = dark ? '#2e2015' : '#54381f';
  }
  // Bucket and tackle box beside the angler.
  ctx.fillStyle = dark ? '#5a6b72' : '#8fa3ab';
  ctx.beginPath();
  ctx.moveTo(258, DOCK.y - 2); ctx.lineTo(264, DOCK.y - 34); ctx.lineTo(296, DOCK.y - 34); ctx.lineTo(302, DOCK.y - 2);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b8ccd2';
  ctx.beginPath(); ctx.ellipse(280, DOCK.y - 34, 16, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = dark ? '#7a3b2e' : '#b0552f';
  roundRect(ctx, 178, DOCK.y - 26, 58, 26, 5); ctx.fill();
  ctx.strokeStyle = dark ? '#5c2a20' : '#8a3f22';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(207, DOCK.y - 26, 13, Math.PI, 0); ctx.stroke();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Angler silhouette with straw hat, holding the rod. rodAngle in radians
// (negative = tip up), bend curves the rod under load. Returns rod tip.
export function drawAngler(ctx, phase, time, rodAngle, bend) {
  const dark = phase.id === 'night' || phase.id === 'dusk';
  const x = DOCK.seatX, y = DOCK.seatY;
  const coat = dark ? '#274156' : '#3f6d8e';
  const skin = dark ? '#c99a76' : '#eec39a';
  const bob = Math.sin(time * 1.6) * 1.6;

  // Lantern on a post behind her — the lake's namesake light.
  ctx.strokeStyle = dark ? '#2e2015' : '#54381f';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(150, DOCK.y); ctx.lineTo(150, DOCK.y - 128); ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(150, DOCK.y - 128); ctx.lineTo(188, DOCK.y - 128); ctx.stroke();
  const lx = 188, ly = DOCK.y - 104 + Math.sin(time * 1.8) * 2.4;
  if (phase.glow > 0.3) {
    const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 120 * phase.glow);
    glow.addColorStop(0, 'rgba(255,190,90,0.5)');
    glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 130, ly - 130, 260, 260);
  }
  ctx.strokeStyle = '#3a2a18'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(188, DOCK.y - 128); ctx.lineTo(lx, ly - 17); ctx.stroke();
  ctx.fillStyle = '#ffb84d';
  roundRect(ctx, lx - 13, ly - 17, 26, 34, 9); ctx.fill();
  ctx.fillStyle = '#fff0c0';
  roundRect(ctx, lx - 7, ly - 11, 14, 22, 6); ctx.fill();
  ctx.fillStyle = '#8a3f22';
  ctx.fillRect(lx - 14, ly - 20, 28, 5);
  ctx.fillRect(lx - 14, ly + 15, 28, 5);

  // Legs dangling off the dock edge.
  ctx.strokeStyle = dark ? '#22384c' : '#33526b';
  ctx.lineWidth = 15; ctx.lineCap = 'round';
  const kick = Math.sin(time * 2.1) * 4;
  ctx.beginPath(); ctx.moveTo(x + 4, y - 8); ctx.lineTo(x + 34, y + 8); ctx.lineTo(x + 36 + kick, y + 52); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 10, y - 6); ctx.lineTo(x + 16, y + 12); ctx.lineTo(x + 14 - kick, y + 54); ctx.stroke();
  ctx.fillStyle = '#8a3f22';
  ctx.beginPath(); ctx.ellipse(x + 40 + kick, y + 56, 11, 5.5, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 18 - kick, y + 58, 11, 5.5, 0.2, 0, Math.PI * 2); ctx.fill();

  // Coat body leaning into the cast.
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(x - 26, y + 4);
  ctx.quadraticCurveTo(x - 32, y - 58 + bob, x - 6, y - 76 + bob);
  ctx.quadraticCurveTo(x + 26, y - 82 + bob, x + 30, y - 44 + bob);
  ctx.quadraticCurveTo(x + 32, y - 12, x + 22, y + 4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(x - 2, y - 78 + bob, 5, 78);

  // Head, hair bun, straw hat.
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(x + 6, y - 94 + bob, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2a20';
  ctx.beginPath(); ctx.arc(x - 8, y - 106 + bob, 8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 2, y - 102 + bob, 15, Math.PI * 0.95, Math.PI * 1.95); ctx.fill();
  ctx.fillStyle = dark ? '#b89a5c' : '#e3c37e';
  ctx.beginPath(); ctx.ellipse(x + 6, y - 108 + bob, 34, 8, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 6, y - 114 + bob, 19, 11, -0.06, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#b0552f';
  ctx.fillRect(x - 13, y - 112 + bob, 38, 5);

  // Arms to the rod grip; rod bends toward the fish under load.
  const gripX = x + 44, gripY = y - 52 + bob;
  ctx.strokeStyle = coat; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(x + 20, y - 62 + bob); ctx.lineTo(gripX, gripY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 14, y - 46 + bob); ctx.lineTo(gripX - 16, gripY + 9); ctx.stroke();
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(gripX, gripY, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(gripX - 16, gripY + 9, 6.5, 0, Math.PI * 2); ctx.fill();

  const rodLen = 300;
  const tipX = gripX + Math.cos(rodAngle) * rodLen;
  const tipY = gripY + Math.sin(rodAngle) * rodLen + bend * 90;
  const midX = gripX + Math.cos(rodAngle) * rodLen * 0.55;
  const midY = gripY + Math.sin(rodAngle) * rodLen * 0.55 + bend * 34;
  ctx.strokeStyle = dark ? '#5c4630' : '#8a6a42';
  ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(gripX - 34, gripY + 12); ctx.lineTo(gripX, gripY); ctx.stroke();
  ctx.lineWidth = 3.6;
  ctx.beginPath(); ctx.moveTo(gripX, gripY); ctx.quadraticCurveTo(midX, midY, tipX, tipY); ctx.stroke();
  // Reel.
  ctx.fillStyle = '#c8ccd0';
  ctx.beginPath(); ctx.arc(gripX + 8, gripY + 13, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6b7a86';
  ctx.beginPath(); ctx.arc(gripX + 8, gripY + 13, 4.5, 0, Math.PI * 2); ctx.fill();
  return { tipX, tipY, gripX, gripY };
}

// A code-drawn fish, facing right, centred at (0,0) after translate.
// len = body length in px; wiggle bends the tail; alpha for shadows.
export function drawFish(ctx, species, len, wiggle, alpha = 1) {
  const depth = species.shape === 'round' ? 0.46 : species.shape === 'long' ? 0.24 : 0.34;
  const hgt = len * depth;
  ctx.save();
  ctx.globalAlpha = alpha;
  const tailSwing = Math.sin(wiggle) * len * 0.09;

  // The two light-bearing species carry their own glow.
  if (species.id === 'lantern' || species.id === 'moonfish') {
    const pulse = 0.75 + 0.25 * Math.sin(wiggle * 0.7);
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, len * 0.85);
    const tint = species.id === 'lantern' ? '255,184,77' : '190,205,255';
    glow.addColorStop(0, `rgba(${tint},${0.4 * pulse})`);
    glow.addColorStop(1, `rgba(${tint},0)`);
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.ellipse(0, 0, len * 0.85, len * 0.5, 0, 0, Math.PI * 2); ctx.fill();
  }

  // Tail fin.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.62, -hgt * 0.75 + tailSwing, -len * 0.66, -hgt * 0.85 + tailSwing);
  ctx.quadraticCurveTo(-len * 0.55, tailSwing * 0.6, -len * 0.66, hgt * 0.85 + tailSwing);
  ctx.quadraticCurveTo(-len * 0.62, hgt * 0.75 + tailSwing, -len * 0.42, 0);
  ctx.closePath(); ctx.fill();
  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, -hgt * 0.42);
  ctx.quadraticCurveTo(len * 0.02, -hgt * 0.95, len * 0.24, -hgt * 0.4);
  ctx.quadraticCurveTo(len * 0.02, -hgt * 0.3, -len * 0.18, -hgt * 0.42);
  ctx.closePath(); ctx.fill();

  // Body.
  const g = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  g.addColorStop(0, species.body);
  g.addColorStop(0.72, species.body);
  g.addColorStop(1, species.belly);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-len * 0.46, 0);
  ctx.quadraticCurveTo(-len * 0.2, -hgt * 0.58, len * 0.18, -hgt * 0.5);
  ctx.quadraticCurveTo(len * 0.46, -hgt * 0.34, len * 0.52, 0);
  ctx.quadraticCurveTo(len * 0.46, hgt * 0.34, len * 0.18, hgt * 0.5);
  ctx.quadraticCurveTo(-len * 0.2, hgt * 0.58, -len * 0.46, 0);
  ctx.closePath(); ctx.fill();

  // Stripes / patches clipped to the body.
  ctx.save();
  ctx.clip();
  ctx.fillStyle = species.stripe;
  ctx.globalAlpha = alpha * 0.55;
  if (species.id === 'koi' || species.id === 'lantern') {
    const rand = seededRand(species.id.length * 131);
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.ellipse((rand() - 0.42) * len, (rand() - 0.5) * hgt, len * (0.07 + rand() * 0.09), hgt * 0.3, rand(), 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    for (let i = 0; i < 4; i++) {
      const sx = -len * 0.3 + i * len * 0.17;
      ctx.beginPath();
      ctx.ellipse(sx, 0, len * 0.035, hgt * 0.55, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Scale sheen.
  ctx.globalAlpha = alpha * 0.18;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.ellipse(len * 0.05, -hgt * 0.24, len * 0.34, hgt * 0.2, -0.1, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.globalAlpha = alpha;

  // Pectoral fin, gill, eye, mouth. Catfish & sturgeon get whiskers.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.ellipse(len * 0.16, hgt * 0.24, len * 0.11, hgt * 0.2, 0.7 + Math.sin(wiggle * 1.3) * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = Math.max(1.4, len * 0.014);
  ctx.beginPath(); ctx.arc(len * 0.3, 0, hgt * 0.42, -1.1, 1.1); ctx.stroke();
  if (species.id === 'catfish' || species.id === 'sturgeon' || species.id === 'dragon') {
    ctx.strokeStyle = species.fin;
    ctx.lineWidth = Math.max(1.2, len * 0.012);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.5, s * hgt * 0.1);
      ctx.quadraticCurveTo(len * 0.72, s * hgt * 0.34, len * 0.62, s * hgt * 0.62);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(len * 0.38, -hgt * 0.16, Math.max(2.4, len * 0.038), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#18242e';
  ctx.beginPath(); ctx.arc(len * 0.395, -hgt * 0.16, Math.max(1.4, len * 0.021), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = Math.max(1.2, len * 0.012);
  ctx.beginPath(); ctx.arc(len * 0.5, hgt * 0.08, len * 0.035, 0.4, 2.4); ctx.stroke();
  ctx.restore();
}

export function ripple(ctx, x, y, r, alpha) {
  ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(x, y, r * 0.62, r * 0.19, 0, 0, Math.PI * 2); ctx.stroke();
}

export function splash(ctx, x, y, power, time) {
  ctx.fillStyle = 'rgba(240,250,255,0.9)';
  const rand = seededRand(Math.floor(x) * 7 + Math.floor(y));
  for (let i = 0; i < 22; i++) {
    const a = -Math.PI / 2 + (rand() - 0.5) * 1.7;
    const dist = (0.3 + rand() * 0.7) * power * (0.55 + 0.45 * Math.sin(time * 9 + i));
    const px = x + Math.cos(a) * dist;
    const py = y + Math.sin(a) * dist * 0.8 + dist * dist * 0.004;
    ctx.beginPath(); ctx.arc(px, py, 1.6 + rand() * 2.8, 0, Math.PI * 2); ctx.fill();
  }
  ripple(ctx, x, y + 3, power * 0.85, 0.55);
}
