// HUD and panels: top bar (coins, catches, day clock, quest), power and
// tension meters, title screen, caught card, the catch log & tackle
// shop, and the end-of-day summary with its grade.

import { W, H, roundRect, drawFish } from './lake.js';
import { SPECIES, BAITS, RODS, RARITY, habitatHint } from './fish.js';
import { tensionZone } from './fight.js';
import { PERFECT_CAST } from './cast.js';

const PANEL = 'rgba(10,28,42,0.78)';
const PANEL_EDGE = 'rgba(255,207,92,0.45)';
const INK = '#f4ecd8';
const DIM = '#b9c9c2';

export function panel(ctx, x, y, w, h, r = 16) {
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.6;
  roundRect(ctx, x, y, w, h, r);
  ctx.stroke();
}

export function text(ctx, str, x, y, size, color = INK, align = 'left', bold = false) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${size}px Georgia, 'Songti SC', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function drawTopBar(ctx, s) {
  panel(ctx, 18, 14, 724, 58, 14);
  coinIcon(ctx, 48, 43);
  text(ctx, `${s.coins}`, 68, 44, 25, '#ffcf5c', 'left', true);
  text(ctx, 'coins 金币', 68 + ctx.measureText(`${s.coins}`).width + 12, 45, 15, DIM);
  fishIcon(ctx, 230, 43);
  text(ctx, `${s.catches.length} caught`, 272, 40, 21, INK, 'left', true);
  text(ctx, `${s.totalKg.toFixed(1)} kg`, 272, 60, 14, DIM);
  // Day clock: sun arc from dawn to night, cast pips beneath.
  const cx = 520, cy = 52;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, 30, Math.PI, 0); ctx.stroke();
  const t = s.castsPerDay <= 1 ? 0 : s.castIndex / (s.castsPerDay - 1);
  const a = Math.PI + t * Math.PI;
  ctx.fillStyle = s.phase.id === 'night' ? '#f4f0dc' : '#ffcf5c';
  ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 30, cy + Math.sin(a) * 30, 7, 0, Math.PI * 2); ctx.fill();
  text(ctx, s.phase.label, cx + 44, 34, 17, INK, 'left', true);
  text(ctx, `Cast ${Math.min(s.castIndex + 1, s.castsPerDay)} / ${s.castsPerDay} · ${s.weatherLabel}`, cx + 44, 56, 14, DIM);

  // Day-goal progress in the gap between the bars.
  panel(ctx, 756, 14, 168, 58, 14);
  const goalT = Math.min(1, s.earned / s.goalCoins);
  text(ctx, goalT >= 1 ? 'Goal met! 目标达成' : `Goal ${s.earned}/${s.goalCoins}`, 840, 33, 14.5, goalT >= 1 ? '#7fd08a' : INK, 'center', true);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, 772, 48, 136, 10, 5); ctx.fill();
  ctx.fillStyle = goalT >= 1 ? '#7fd08a' : '#ffcf5c';
  roundRect(ctx, 772, 48, Math.max(6, 136 * goalT), 10, 5); ctx.fill();

  // Quest card, top right.
  panel(ctx, W - 342, 14, 324, 58, 14);
  text(ctx, '★ ' + s.quest.label, W - 322, 34, 16.5, '#ffcf5c', 'left', true);
  text(ctx, s.quest.done ? 'Complete! Bonus banked ✓' : `${s.quest.progress} · reward ${s.quest.reward} coins`, W - 322, 56, 14.5, DIM);

  // Bait & rod chips, bottom left.
  panel(ctx, 18, H - 56, 430, 42, 12);
  text(ctx, `Bait: ${s.bait.name} ${s.bait.zh}   ·   Rod: ${s.rod.name}`, 36, H - 35, 16, INK);
  text(ctx, 'L log/shop · M mute', W - 24, H - 32, 14.5, 'rgba(244,236,216,0.75)', 'right');
}

function coinIcon(ctx, x, y) {
  ctx.fillStyle = '#ffcf5c';
  ctx.beginPath(); ctx.arc(x, y, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e0a83a';
  ctx.beginPath(); ctx.arc(x, y, 9.5, 0, Math.PI * 2); ctx.fill();
  text(ctx, '¥', x, y + 1, 14, '#7a5410', 'center', true);
}

function fishIcon(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  drawFish(ctx, SPECIES[1], 44, 1.2);
  ctx.restore();
}

export function drawPowerMeter(ctx, power, angleBias) {
  const x = 470, y = 668, w = 470, h = 26;
  panel(ctx, x - 18, y - 56, w + 36, 116, 14);
  text(ctx, 'CAST POWER 抛竿力度', x, y - 36, 16, '#ffcf5c', 'left', true);
  text(ctx, angleBias < -0.15 ? '◀ shallows 芦苇浅滩' : angleBias > 0.15 ? 'deep water ▶ 深水区' : 'aim with ◀ ▶ · release Space to cast', x + w, y - 36, 14.5, DIM, 'right');
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, '#7fd08a'); g.addColorStop(0.55, '#ffcf5c'); g.addColorStop(0.85, '#ff9a5c'); g.addColorStop(1, '#ff6b5c');
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, x, y, w, h, 8); ctx.fill();
  ctx.fillStyle = g;
  roundRect(ctx, x, y, Math.max(10, w * power), h, 8); ctx.fill();
  // Zone ticks: shallows | deep | far reeds.
  ctx.fillStyle = 'rgba(10,28,42,0.8)';
  [0.42, 0.92].forEach((t) => ctx.fillRect(x + w * t - 1.5, y - 4, 3, h + 8));
  // The perfect-cast bracket: land in the gold and fish come sooner.
  const px0 = x + w * PERFECT_CAST.lo, px1 = x + w * PERFECT_CAST.hi;
  ctx.strokeStyle = '#ffcf5c';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(px0, y - 9); ctx.lineTo(px0, y - 15); ctx.lineTo(px1, y - 15); ctx.lineTo(px1, y - 9);
  ctx.stroke();
  text(ctx, '★ PERFECT', (px0 + px1) / 2, y - 24, 12.5, '#ffcf5c', 'center', true);
  text(ctx, 'shallows', x + w * 0.21, y + h + 18, 13.5, DIM, 'center');
  text(ctx, 'DEEP · big fish', x + w * 0.67, y + h + 18, 13.5, '#ffcf5c', 'center', true);
  text(ctx, 'reeds!', x + w * 0.965, y + h + 18, 13.5, '#ff9a8a', 'center');
}

export function drawTensionMeter(ctx, fight) {
  const x = 400, y = 152, w = 480, h = 24;
  const zone = tensionZone(fight.tension);
  panel(ctx, x - 18, y - 40, w + 36, 108, 14);
  text(ctx, `LINE TENSION 线的张力 — ${zone.label}`, x, y - 18, 16.5, zone.color, 'left', true);
  text(ctx, fight.surgeDir === -1 ? 'fish runs ◀ lean ▶' : fight.surgeDir === 1 ? 'fish runs ▶ lean ◀' : 'hold Space to reel 收线', x + w, y - 18, 15, DIM, 'right');
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, '#5db7e8'); g.addColorStop(0.14, '#7fd08a'); g.addColorStop(0.68, '#7fd08a');
  g.addColorStop(0.88, '#ffcf5c'); g.addColorStop(1, '#ff6b5c');
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, x, y, w, h, 8); ctx.fill();
  ctx.fillStyle = g;
  roundRect(ctx, x, y, Math.max(8, w * Math.min(1, fight.tension)), h, 8); ctx.fill();
  // Distance to the dock.
  text(ctx, 'fish distance', x, y + h + 17, 13.5, DIM);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, x + 112, y + h + 9, w - 112, 12, 6); ctx.fill();
  ctx.fillStyle = '#5db7e8';
  roundRect(ctx, x + 112, y + h + 9, Math.max(6, (w - 112) * Math.min(1, fight.distance)), 12, 6); ctx.fill();
}

export function drawBanner(ctx, str, sub, time) {
  const scale = 1 + Math.sin(Math.min(1, time * 3) * Math.PI) * 0.06;
  ctx.save();
  ctx.translate(W / 2, 196);
  ctx.scale(scale, scale);
  ctx.font = 'bold 54px Georgia, serif';
  const w = ctx.measureText(str).width + 90;
  panel(ctx, -w / 2, -44, w, sub ? 104 : 82, 20);
  text(ctx, str, 0, sub ? -12 : 0, 54, '#ffcf5c', 'center', true);
  if (sub) text(ctx, sub, 0, 32, 19, INK, 'center');
  ctx.restore();
}

export function drawTitle(ctx, s, time) {
  ctx.fillStyle = 'rgba(8,22,36,0.34)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'LANTERN LAKE', W / 2, 138, 84, '#fff6dd', 'center', true);
  text(ctx, '灯 湖 垂 钓', W / 2, 196, 34, '#ffcf5c', 'center', true);
  text(ctx, 'One lake, one lantern, twelve fish — and something golden after dark.', W / 2, 238, 20, INK, 'center');
  const rows = [
    ['Hold & release SPACE', 'cast — aim with ◀ ▶, deep water hides big fish'],
    ['Wait for the bobber…', 'press SPACE the instant it plunges: !'],
    ['Hold SPACE to reel', 'lean ◀ ▶ against the surge, mind the tension'],
    ['L', 'catch log & tackle shop — bait, rods, the day\u2019s worth'],
  ];
  panel(ctx, W / 2 - 360, 272, 720, 196, 18);
  rows.forEach(([k, v], i) => {
    text(ctx, k, W / 2 - 330, 308 + i * 44, 18.5, '#ffcf5c', 'left', true);
    text(ctx, v, W / 2 - 40, 308 + i * 44, 17.5, INK, 'left');
  });
  const pulse = 0.72 + 0.28 * Math.sin(time * 3.2);
  ctx.globalAlpha = pulse;
  text(ctx, '▶  Press SPACE or click to start the day', W / 2, 528, 26, '#ffffff', 'center', true);
  ctx.globalAlpha = 1;
  text(ctx, `Goal: earn ${s.goalCoins} coins before night · ${s.castsPerDay} casts, dawn to dark`, W / 2, 566, 17, DIM, 'center');
  if (s.bestScore > 0) {
    text(ctx, `Best day so far: ${s.bestScore} points · log ${s.bestSpecies}/${SPECIES.length} species`, W / 2, 596, 16, '#ffcf5c', 'center');
  }
}

export function drawCaughtCard(ctx, s, caught, isNew, time) {
  const sp = caught.species;
  const rar = RARITY[sp.rarity];
  const w = 580, h = 404, x = W / 2 - w / 2, y = 128;
  panel(ctx, x, y, w, h, 22);
  ctx.strokeStyle = rar.color;
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 22); ctx.stroke();
  text(ctx, caught.trophy ? '★ TROPHY CATCH! ★' : 'CAUGHT!', W / 2, y + 38, 30, '#ffcf5c', 'center', true);
  // The fish itself, gently wiggling, with sparkles for the rare ones.
  ctx.save();
  ctx.translate(W / 2, y + 138);
  ctx.rotate(Math.sin(time * 2.2) * 0.05);
  drawFish(ctx, sp, 218 + caught.t * 42, time * 6);
  ctx.restore();
  if (sp.rarity !== 'common') {
    ctx.fillStyle = rar.color;
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4 + time * 1.4;
      const r = 150 + Math.sin(time * 3 + i) * 26;
      const sx = W / 2 + Math.cos(a) * r, sy = y + 136 + Math.sin(a) * r * 0.42;
      star(ctx, sx, sy, 5 + (i % 3) * 2);
    }
  }
  text(ctx, `${sp.name} ${sp.zh}`, W / 2, y + 226, 31, INK, 'center', true);
  const entry = s.log[sp.id];
  const tags = [
    `${'★'.repeat(rar.stars)} ${rar.label}`,
    isNew ? 'NEW species for the log!' : s.lastCatchRecord ? 'NEW personal best!' : null,
  ].filter(Boolean).join(' · ');
  text(ctx, tags, W / 2, y + 258, 18, rar.color, 'center', true);
  text(ctx, `${caught.kg.toFixed(2)} kg   ·   +${caught.coins} coins   ·   catch #${s.catches.length}`, W / 2, y + 288, 20, INK, 'center');
  // Size against its own kind: the roll leans small, so a big one
  // is a story — say exactly how big.
  const pct = Math.round(100 * Math.pow(caught.t, 0.625));
  const bx = W / 2 - 190, bw = 380;
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, bx, y + 308, bw, 10, 5); ctx.fill();
  ctx.fillStyle = rar.color;
  roundRect(ctx, bx, y + 308, Math.max(8, bw * Math.min(1, caught.t)), 10, 5); ctx.fill();
  text(ctx, `bigger than ${pct}% of its kind${entry ? ` · log ×${entry.count} · best ${entry.bestKg.toFixed(2)} kg` : ''}`, W / 2, y + 334, 14.5, DIM, 'center');
  text(ctx, sp.flavor, W / 2, y + 364, 15.5, '#d8c9a3', 'center');
  text(ctx, 'SPACE / click — cast again', W / 2, y + h + 34, 17, 'rgba(244,236,216,0.85)', 'center');
}

function star(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rad = i % 2 === 0 ? r : r * 0.38;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
}

// Log & shop share one panel: left the species log (what the day was
// worth), right the tackle shelf. Click targets are returned.
export function drawLogShop(ctx, s) {
  ctx.fillStyle = 'rgba(8,22,36,0.55)';
  ctx.fillRect(0, 0, W, H);
  const x = 92, y = 66, w = W - 184, h = H - 132;
  panel(ctx, x, y, w, h, 22);
  text(ctx, 'Catch Log 图鉴 — what the day was worth', x + 34, y + 40, 27, '#ffcf5c', 'left', true);
  coinIcon(ctx, x + w - 150, y + 40);
  text(ctx, `${s.coins}`, x + w - 128, y + 41, 25, '#ffcf5c', 'left', true);

  const found = SPECIES.filter((sp) => s.log[sp.id]);
  text(ctx, `${s.catches.length} fish · ${s.totalKg.toFixed(1)} kg total · heaviest ${s.heaviest ? s.heaviest.kg.toFixed(2) + ' kg ' + s.heaviest.species.name : '—'} · species ${found.length}/${SPECIES.length}`, x + 34, y + 76, 16.5, DIM);

  // Species grid, 3 columns x 4 rows.
  SPECIES.forEach((sp, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const gx = x + 34 + col * 218, gy = y + 104 + row * 92;
    const entry = s.log[sp.id];
    ctx.fillStyle = entry ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)';
    roundRect(ctx, gx, gy, 204, 80, 12); ctx.fill();
    ctx.save();
    ctx.translate(gx + 48, gy + 36);
    if (entry) drawFish(ctx, sp, 76, 1.4);
    else { ctx.globalAlpha = 0.16; drawFish(ctx, { ...sp, body: '#22303c', belly: '#22303c', fin: '#22303c', stripe: '#22303c' }, 76, 1.4); }
    ctx.restore();
    text(ctx, entry ? sp.name : '???', gx + 94, gy + 22, sp.name.length > 14 ? 11.5 : 13.5, entry ? INK : DIM, 'left', true);
    text(ctx, entry ? `${sp.zh} ×${entry.count} · best ${entry.bestKg.toFixed(2)}kg` : RARITY[sp.rarity].label, gx + 94, gy + 42, 12.5, RARITY[sp.rarity].color);
    // Missing species still teach: where and when to hunt them.
    text(ctx, habitatHint(sp), gx + 94, gy + 62, 11, 'rgba(185,201,194,0.75)');
  });

  // Tackle shelf.
  const sx = x + 716;
  text(ctx, 'Tackle Shop 渔具店', sx, y + 118, 21, '#ffcf5c', 'left', true);
  const targets = [];
  let ty = y + 146;
  const shelfRow = (item, owned, equipped, kind) => {
    ctx.fillStyle = equipped ? 'rgba(255,207,92,0.16)' : 'rgba(255,255,255,0.06)';
    roundRect(ctx, sx, ty, 330, 62, 12); ctx.fill();
    if (equipped) { ctx.strokeStyle = PANEL_EDGE; roundRect(ctx, sx, ty, 330, 62, 12); ctx.stroke(); }
    text(ctx, `${item.name} ${item.zh}`, sx + 16, ty + 20, 16.5, INK, 'left', true);
    text(ctx, item.desc, sx + 16, ty + 43, 12.5, DIM);
    const label = equipped ? 'EQUIPPED' : owned ? 'EQUIP' : `${item.cost} coins`;
    const afford = owned || s.coins >= item.cost;
    text(ctx, label, sx + 314, ty + 31, 15, equipped ? '#7fd08a' : afford ? '#ffcf5c' : '#ff8a7a', 'right', true);
    targets.push({ x: sx, y: ty, w: 330, h: 62, kind, id: item.id });
    ty += 72;
  };
  BAITS.forEach((b) => shelfRow(b, s.ownedBaits.includes(b.id), s.bait.id === b.id, 'bait'));
  ty += 8;
  RODS.forEach((r) => shelfRow(r, s.ownedRods.includes(r.id), s.rod.id === r.id, 'rod'));
  text(ctx, 'Click to buy / equip · L or SPACE to close', x + w / 2, y + h - 26, 15.5, DIM, 'center');
  return targets;
}

export function drawSummary(ctx, s) {
  ctx.fillStyle = 'rgba(8,22,36,0.5)';
  ctx.fillRect(0, 0, W, H);
  const w = 660, h = 592, x = W / 2 - w / 2, y = 84;
  panel(ctx, x, y, w, h, 24);
  text(ctx, 'THE DAY\u2019S WORTH', W / 2, y + 48, 38, '#ffcf5c', 'center', true);
  text(ctx, '一日渔获结算', W / 2, y + 86, 20, DIM, 'center');
  const grade = gradeFor(s);
  ctx.fillStyle = grade.color;
  ctx.beginPath(); ctx.arc(W / 2, y + 162, 50, 0, Math.PI * 2); ctx.fill();
  text(ctx, grade.letter, W / 2, y + 164, 56, '#14283c', 'center', true);
  text(ctx, grade.title, W / 2, y + 234, 21, INK, 'center', true);
  if (s.newRecord) text(ctx, '★ NEW BEST DAY! 新纪录 ★', W / 2, y + 264, 17, '#ffcf5c', 'center', true);
  const found = SPECIES.filter((sp) => s.log[sp.id]).length;
  const rarest = s.catches.reduce((best, c) =>
    !best || RARITY[c.species.rarity].stars > RARITY[best.species.rarity].stars ? c : best, null);
  const rows = [
    ['Fish caught 上鱼', `${s.catches.length} of ${s.castsPerDay} casts`],
    ['Total weight 总重', `${s.totalKg.toFixed(1)} kg`],
    ['Heaviest 最重', s.heaviest ? `${s.heaviest.species.name} · ${s.heaviest.kg.toFixed(2)} kg` : '—'],
    ['Rarest 最稀有', rarest ? `${rarest.species.name} ${'★'.repeat(RARITY[rarest.species.rarity].stars)}` : '—'],
    ['Species in log 图鉴', `${found} / ${SPECIES.length}`],
    ['Perfect hooks 完美提竿', `${s.perfectHooks || 0}`],
    ['Daily quest 每日任务', s.quest.done ? `done ✓ +${s.quest.reward}` : s.quest.progress],
    ['Coins earned 金币', `${s.earned}  (goal ${s.goalCoins}${s.earned >= s.goalCoins ? ' ✓' : ''})`],
  ];
  const rowY = y + (s.newRecord ? 296 : 282);
  rows.forEach(([k, v], i) => {
    text(ctx, k, x + 90, rowY + i * 34, 17.5, DIM, 'left');
    text(ctx, v, x + w - 90, rowY + i * 34, 18, INK, 'right', true);
  });
  // Goal bar under the rows: how close the day came.
  const gy = rowY + rows.length * 34 + 6;
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, x + 90, gy, w - 180, 12, 6); ctx.fill();
  ctx.fillStyle = s.earned >= s.goalCoins ? '#7fd08a' : '#ffcf5c';
  roundRect(ctx, x + 90, gy, Math.max(8, (w - 180) * Math.min(1, s.earned / s.goalCoins)), 12, 6); ctx.fill();
  text(ctx, 'SPACE / click — a new day dawns', W / 2, y + h + 36, 18, '#ffffff', 'center', true);
}

export function gradeFor(s) {
  const found = SPECIES.filter((sp) => s.log[sp.id]).length;
  const score = s.earned + found * 40 + s.catches.length * 12;
  if (score >= 1500) return { letter: 'S', title: 'Legend of Lantern Lake 守灯传奇', color: '#ffcf5c' };
  if (score >= 950) return { letter: 'A', title: 'Master Angler 垂钓大师', color: '#7fd08a' };
  if (score >= 600) return { letter: 'B', title: 'Lake Regular 湖边常客', color: '#5db7e8' };
  if (score >= 320) return { letter: 'C', title: 'Patient Beginner 耐心新手', color: '#c792ea' };
  return { letter: 'D', title: 'The fish thank you 鱼儿致谢', color: '#b9c9c2' };
}
