// Golden Mile Tycoon — canvas renderer: paved plaza, distinct building silhouettes,
// skyline + fountain place identity, crowd life, and day/golden/dusk/night lighting.

import { BUILDINGS } from './config.js';
import { slotX, slotY, capacityOf, dayFrac } from './sim.js';

const W = 776, H = 636;
let rainDrops = null;

// Lamp posts along the avenues and the central walkway (fixed plaza furniture).
const LAMPS = [
  [64, 196], [252, 196], [524, 196], [712, 196],
  [64, 362], [252, 362], [524, 362], [712, 362],
  [64, 528], [252, 528], [524, 528], [712, 528],
  [366, 96], [410, 96], [366, 600], [410, 600],
];
// Benches face the walkway between the slot rows.
const BENCHES = [[330, 214], [446, 214], [330, 380], [446, 380], [330, 546], [446, 546]];

export function drawPlot(ctx, state, ui) {
  const phase = lightingPhase(state);
  drawSkyBand(ctx, phase);
  drawPavedPlaza(ctx, phase);
  drawPaths(ctx, phase);
  drawFountain(ctx, phase);
  for (const [x, y] of BENCHES) drawBench(ctx, x, y);
  // slots back-to-front so taller front buildings overlap correctly
  const order = [...state.slots].sort((a, b) => slotY(a.i) - slotY(b.i));
  for (const s of order) drawSlot(ctx, state, s, ui, phase);
  drawLampPosts(ctx, phase);
  drawStringLights(ctx, phase);
  drawCustomers(ctx, state);
  for (const s of order) if (s.building) drawLabel(ctx, s);
  drawCoins(ctx, state);
  drawEntrance(ctx, phase);
  if (state.event.id === 'rain') drawRain(ctx);
  drawPhaseWash(ctx, phase);
  drawBanner(ctx, state);
}

function px(x) { return x * W; } function py(y) { return y * H; }

// One lighting vocabulary for the whole scene: sky, ground, windows and lamps agree.
function lightingPhase(state) {
  const f = dayFrac(state);
  if (f >= 0.88 || f < 0.03) return 'night';
  if (f >= 0.72) return 'dusk';
  if (f >= 0.55) return 'golden';
  return 'day';
}
function lampsLit(phase) { return phase === 'dusk' || phase === 'night'; }
function windowsLit(phase) { return phase !== 'day'; }

// ---------- sky, skyline, ground ----------
function drawSkyBand(ctx, phase) {
  const sky = { day: ['#7ec3ee', '#cfeafb'], golden: ['#f2a65a', '#f9d976'],
                dusk: ['#5b4a8a', '#e88ca0'], night: ['#101c3a', '#2a3a63'] }[phase];
  const g = ctx.createLinearGradient(0, 0, 0, 58);
  g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 58);
  if (phase === 'night') { // stars + moon
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 26; i++) ctx.fillRect((i * 173) % W, 4 + (i * 37) % 34, 2, 2);
    ctx.fillStyle = '#f7ead0'; ctx.beginPath(); ctx.arc(700, 24, 11, 0, 7); ctx.fill();
    ctx.fillStyle = sky[0]; ctx.beginPath(); ctx.arc(706, 20, 9, 0, 7); ctx.fill();
  } else { // sun, lower and warmer as the day ends
    const sy = phase === 'day' ? 20 : phase === 'golden' ? 30 : 44;
    ctx.fillStyle = phase === 'day' ? '#fff3a6' : '#ffb347';
    ctx.beginPath(); ctx.arc(700, sy, 12, 0, 7); ctx.fill();
  }
  drawSkyline(ctx, phase);
}

function drawSkyline(ctx, phase) {
  // Distant city blocks behind the back row: place identity without hiding labels.
  const heights = [26, 40, 20, 34, 48, 24, 38, 28, 44, 22, 36, 30, 42, 26];
  ctx.fillStyle = phase === 'day' ? 'rgba(90,120,150,.55)' : 'rgba(24,30,58,.8)';
  heights.forEach((h, i) => {
    const x = 8 + i * 56;
    ctx.fillRect(x, 58 - h, 40, h);
    if (windowsLit(phase)) { // scattered lit windows, deterministic pattern
      ctx.fillStyle = 'rgba(255,233,163,.9)';
      for (let r = 0; r < Math.floor(h / 9); r++) for (let c = 0; c < 3; c++)
        if ((i * 7 + r * 3 + c) % 3 === 0) ctx.fillRect(x + 6 + c * 12, 58 - h + 5 + r * 9, 5, 5);
      ctx.fillStyle = phase === 'day' ? 'rgba(90,120,150,.55)' : 'rgba(24,30,58,.8)';
    }
  });
}

function drawPavedPlaza(ctx, phase) {
  ctx.fillStyle = phase === 'night' ? '#4a5d3f' : '#87b06a'; ctx.fillRect(0, 58, W, H - 58);
  // stone plaza slab the plots sit on
  ctx.fillStyle = phase === 'night' ? '#8d8268' : '#cdbf9e'; ctx.fillRect(28, 66, W - 56, H - 84);
  ctx.strokeStyle = 'rgba(90,75,45,.18)'; ctx.lineWidth = 1; ctx.beginPath();
  for (let x = 28; x <= W - 28; x += 26) { ctx.moveTo(x, 66); ctx.lineTo(x, H - 18); }
  for (let y = 66; y <= H - 18; y += 26) { ctx.moveTo(28, y); ctx.lineTo(W - 28, y); }
  ctx.stroke();
  ctx.strokeStyle = '#8a744a'; ctx.lineWidth = 3; ctx.strokeRect(28, 66, W - 56, H - 84);
  // grass corners keep the green-plaza read at the edges
  ctx.fillStyle = phase === 'night' ? '#42563a' : '#7da55f';
  ctx.fillRect(0, 58, 28, H - 58); ctx.fillRect(W - 28, 58, 28, H - 58);
}

function drawPaths(ctx, phase) {
  ctx.fillStyle = phase === 'night' ? '#77684f' : '#b8a678';
  for (let r = 0; r < 3; r++) ctx.fillRect(40, py(0.20 + r * 0.26) + 62, W - 80, 26);
  ctx.fillRect(px(0.5) - 17, 60, 34, H - 60);
  ctx.fillStyle = phase === 'night' ? '#8a7a5c' : '#d6c69c';
  ctx.fillRect(px(0.5) - 13, 60, 26, H - 60);
  // red carpet from the entrance up the walkway
  ctx.fillStyle = '#a63a3a'; ctx.fillRect(px(0.5) - 9, H - 70, 18, 62);
  ctx.fillStyle = '#c04a4a'; ctx.fillRect(px(0.5) - 9, H - 70, 4, 62);
}

function drawFountain(ctx, phase) {
  const x = px(0.5), y = 352;
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(x, y + 8, 34, 10, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#9a8a68'; ctx.beginPath(); ctx.ellipse(x, y, 32, 15, 0, 0, 7); ctx.fill();
  ctx.fillStyle = phase === 'day' ? '#7ec8ee' : '#4a7fb8'; ctx.beginPath(); ctx.ellipse(x, y - 2, 26, 11, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#9a8a68'; ctx.fillRect(x - 3, y - 20, 6, 18);
  ctx.strokeStyle = phase === 'day' ? 'rgba(200,235,255,.95)' : 'rgba(255,215,150,.95)'; ctx.lineWidth = 1.6;
  for (const dx of [-16, -8, 0, 8, 16]) {
    ctx.beginPath(); ctx.moveTo(x, y - 20);
    ctx.quadraticCurveTo(x + dx * 0.6, y - 30, x + dx, y - 4); ctx.stroke();
  }
  if (lampsLit(phase)) { // warm sparkle on the water at dusk
    ctx.fillStyle = 'rgba(255,215,106,.85)';
    for (const dx of [-14, -4, 7, 15]) ctx.fillRect(x + dx, y - 5, 3, 2);
  }
}

function drawBench(ctx, x, y) {
  ctx.fillStyle = '#6b4a2a'; ctx.fillRect(x - 13, y, 26, 4); ctx.fillRect(x - 13, y - 6, 26, 3);
  ctx.fillStyle = '#4a3420'; ctx.fillRect(x - 11, y + 4, 3, 4); ctx.fillRect(x + 8, y + 4, 3, 4);
}

function drawLampPosts(ctx, phase) {
  for (const [x, y] of LAMPS) {
    ctx.fillStyle = '#3a3428'; ctx.fillRect(x - 1.5, y - 16, 3, 16);
    ctx.fillStyle = lampsLit(phase) ? '#ffe9a3' : '#e8e2cc';
    ctx.beginPath(); ctx.arc(x, y - 19, 4.5, 0, 7); ctx.fill();
    if (lampsLit(phase)) {
      const g = ctx.createRadialGradient(x, y - 19, 2, x, y - 19, 30);
      g.addColorStop(0, 'rgba(255,215,106,.45)'); g.addColorStop(1, 'rgba(255,215,106,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 19, 30, 0, 7); ctx.fill();
    }
  }
}

function drawStringLights(ctx, phase) {
  // Sagging bulb strings across the walkway between the lamp rows.
  const spans = [[252, 196, 524, 196], [252, 362, 524, 362], [252, 528, 524, 528]];
  const bulbColors = ['#ffd76a', '#ff9d5c', '#8df09a', '#7ec8ee', '#ff8fb0'];
  for (const [x1, y1, x2, y2] of spans) {
    ctx.strokeStyle = 'rgba(40,34,22,.6)'; ctx.lineWidth = 1.2; ctx.beginPath();
    ctx.moveTo(x1, y1 - 18); ctx.quadraticCurveTo((x1 + x2) / 2, y1 + 6, x2, y2 - 18); ctx.stroke();
    for (let i = 1; i < 10; i++) {
      const t = i / 10, bx = x1 + (x2 - x1) * t;
      const by = (1 - t) * (1 - t) * (y1 - 18) + 2 * (1 - t) * t * (y1 + 6) + t * t * (y2 - 18);
      ctx.fillStyle = bulbColors[i % bulbColors.length];
      ctx.globalAlpha = lampsLit(phase) ? 1 : 0.55;
      ctx.beginPath(); ctx.arc(bx, by + 3, lampsLit(phase) ? 3.4 : 2.4, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}

function drawEntrance(ctx, phase) {
  const x = px(0.5), y = H - 8;
  ctx.fillStyle = '#5d4a2f'; ctx.fillRect(x - 52, y - 40, 10, 40); ctx.fillRect(x + 42, y - 40, 10, 40);
  ctx.fillStyle = '#d9a441'; roundRect(ctx, x - 64, y - 60, 128, 24, 7); ctx.fill();
  ctx.fillStyle = '#23180a'; ctx.font = 'bold 13px Verdana'; ctx.textAlign = 'center';
  ctx.fillText('★ GOLDEN MILE ★', x, y - 44);
  if (lampsLit(phase)) { // arch bulbs
    ctx.fillStyle = '#ffe9a3';
    for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(x - 48 + i * 16, y - 63, 2.6, 0, 7); ctx.fill(); }
  }
  ctx.font = 'bold 11px Verdana'; ctx.fillStyle = '#fff';
  ctx.fillText('ENTRANCE', x, y - 4);
}

// ---------- plots and buildings ----------
function drawSlot(ctx, state, s, ui, phase) {
  const x = px(slotX(s.i)), y = py(slotY(s.i));
  const w = 118, d = 56;
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(x, y + d / 2 + 8, w / 2 + 6, 14, 0, 0, 7); ctx.fill();
  // stone plot pad with a grass-green centre so built and empty plots read alike
  ctx.fillStyle = '#b3a37e';
  ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x, y - d / 2); ctx.lineTo(x + w / 2, y); ctx.lineTo(x, y + d / 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = s.building ? '#a8c48a' : '#9db87f';
  ctx.beginPath(); ctx.moveTo(x - w / 2 + 6, y); ctx.lineTo(x, y - d / 2 + 4); ctx.lineTo(x + w / 2 - 6, y); ctx.lineTo(x, y + d / 2 - 4); ctx.closePath(); ctx.fill();
  const sel = ui.selectedSlot === s.i;
  ctx.strokeStyle = sel ? '#ffd76a' : 'rgba(255,255,255,.4)'; ctx.lineWidth = sel ? 3 : 1;
  ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x, y - d / 2); ctx.lineTo(x + w / 2, y); ctx.lineTo(x, y + d / 2); ctx.closePath(); ctx.stroke();
  if (sel) { // corner ticks make the inspected plot unmistakable
    ctx.fillStyle = '#ffd76a';
    for (const [cx, cy] of [[x - w / 2, y], [x + w / 2, y], [x, y - d / 2], [x, y + d / 2]]) ctx.fillRect(cx - 3, cy - 3, 6, 6);
  }
  if (!s.building) {
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = 'bold 12px Verdana'; ctx.textAlign = 'center';
    ctx.fillText(`PLOT ${s.i + 1}`, x, y - 2);
    ctx.font = '10px Verdana'; ctx.fillText('click to build', x, y + 12);
    if (ui.buildPick) { ctx.strokeStyle = '#ffd76a'; ctx.setLineDash([5, 4]); ctx.strokeRect(x - w / 2 + 6, y - d / 2 + 6, w - 12, d - 12); ctx.setLineDash([]); }
    drawTree(ctx, x - w / 2 + 14, y + 8, 0.8); drawTree(ctx, x + w / 2 - 14, y + 10, 0.62);
    return;
  }
  const b = s.building, def = BUILDINGS.find(v => v.id === b.type);
  drawBuilding(ctx, x, y, def, b, phase);
  // built plots keep their dressing: corner tree + flower planters
  drawTree(ctx, x - w / 2 + 12, y + 10, 0.72);
  drawPlanter(ctx, x + w / 2 - 16, y + 12);
  drawPlanter(ctx, x - w / 2 + 22, y + 16);
}

function drawBuilding(ctx, x, y, def, b, phase) {
  const w = 74, skew = 16;
  const h = def.h * (1 + (b.level - 1) * 0.22);
  const top = y - h;
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x + 8, y + 6, w / 2 + 8, 10, 0, 0, 7); ctx.fill();
  // shared 3D-look shell: side face, front face, roof slab
  ctx.fillStyle = shade(def.color, -28);
  ctx.beginPath(); ctx.moveTo(x + w / 2, top); ctx.lineTo(x + w / 2 + skew, top - 10); ctx.lineTo(x + w / 2 + skew, y - 10); ctx.lineTo(x + w / 2, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = def.color; ctx.fillRect(x - w / 2, top, w, h);
  ctx.fillStyle = def.roof;
  ctx.beginPath(); ctx.moveTo(x - w / 2, top); ctx.lineTo(x - w / 2 + skew, top - 10); ctx.lineTo(x + w / 2 + skew, top - 10); ctx.lineTo(x + w / 2, top); ctx.closePath(); ctx.fill();
  if (b.level >= 2) { ctx.fillStyle = '#ffd76a'; ctx.fillRect(x - w / 2, top + 3, w, 3); } // upgrade trim
  // per-type silhouette dressing: each building reads differently at a glance
  if (b.type === 'stall') drawMarketStall(ctx, x, y, top, w);
  else if (b.type === 'shop') drawGiftShop(ctx, x, y, top, w, phase);
  else if (b.type === 'cafe') drawSunnyCafe(ctx, x, y, top, w, phase);
  else if (b.type === 'arcade') drawNeonArcade(ctx, x, y, top, w, phase);
  else if (b.type === 'hotel') drawGrandHotel(ctx, x, y, top, w, b, phase);
  // door + floating icon, shared by every type (the hotel's sits above its clock tower)
  ctx.fillStyle = '#3a2a18'; ctx.fillRect(x - 8, y - 20, 16, 20);
  const iconY = b.type === 'hotel' ? top - 44 : top - 14;
  ctx.fillStyle = lampsLit(phase) ? '#ffd76a' : '#fff'; ctx.font = 'bold 13px Verdana'; ctx.textAlign = 'center';
  ctx.fillText(def.icon, x, iconY);
  if (b.level === 3) { ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 11px Verdana'; ctx.fillText('★ LANDMARK ★', x, iconY - 13); }
}

function drawWindows(ctx, x, top, w, rows, cols, phase, seedOff) {
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const wx = x - w / 2 + 8 + c * (w - 16) / cols, wy = top + 9 + r * 19;
    const lit = windowsLit(phase) && ((r * 3 + c + seedOff) % 4 !== 0);
    ctx.fillStyle = lit ? '#ffe9a3' : '#dff2ff'; ctx.fillRect(wx, wy, 12, 12);
    ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.strokeRect(wx, wy, 12, 12);
  }
}

function drawMarketStall(ctx, x, y, top, w) {
  // wide striped canopy wider than the counter, scalloped edge, crates and barrels
  const cw = w + 22;
  ctx.fillStyle = '#6b4a2a'; ctx.fillRect(x - cw / 2 + 3, top + 6, 3, y - top - 6); ctx.fillRect(x + cw / 2 - 6, top + 6, 3, y - top - 6);
  for (let i = 0; i < 7; i++) { ctx.fillStyle = i % 2 ? '#fff3d6' : '#c0392b'; ctx.fillRect(x - cw / 2 + i * (cw / 7), top - 2, cw / 7, 11); }
  ctx.fillStyle = '#c0392b';
  for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(x - cw / 2 + (i + 0.5) * (cw / 7), top + 9, cw / 14, 0, Math.PI); ctx.fill(); }
  ctx.fillStyle = '#8a5a2e'; // crates left, barrels right
  ctx.fillRect(x - w / 2 - 12, y - 13, 11, 11); ctx.fillRect(x - w / 2 - 8, y - 23, 9, 9);
  ctx.fillStyle = '#a9713a'; ctx.beginPath(); ctx.arc(x + w / 2 + 7, y - 7, 6, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(x + w / 2 + 13, y - 5, 5, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffe9a3'; ctx.font = 'bold 8px Verdana'; ctx.textAlign = 'center'; ctx.fillText('FRESH', x, y - 24);
}

function drawGiftShop(ctx, x, y, top, w, phase) {
  // signboard band, sloped awning over a big glass display window
  ctx.fillStyle = '#1d344f'; ctx.fillRect(x - w / 2 + 4, top + 4, w - 8, 13);
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 9px Verdana'; ctx.textAlign = 'center'; ctx.fillText('GIFTS', x, top + 14);
  ctx.fillStyle = '#33597e';
  ctx.beginPath(); ctx.moveTo(x - w / 2 + 2, top + 24); ctx.lineTo(x + w / 2 - 2, top + 24); ctx.lineTo(x + w / 2 - 8, top + 31); ctx.lineTo(x - w / 2 + 8, top + 31); ctx.closePath(); ctx.fill();
  ctx.fillStyle = windowsLit(phase) ? '#ffe9a3' : '#bfe6ff'; ctx.fillRect(x - w / 2 + 8, top + 33, w - 34, 16);
  ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.strokeRect(x - w / 2 + 8, top + 33, w - 34, 16);
  ctx.fillStyle = '#ff8fb0'; ctx.fillRect(x - w / 2 + 14, top + 40, 8, 6); // gift boxes in the window
  ctx.fillStyle = '#8df09a'; ctx.fillRect(x - w / 2 + 26, top + 42, 7, 5);
}

function drawSunnyCafe(ctx, x, y, top, w, phase) {
  drawWindows(ctx, x, top, w, 2, 3, phase, 1);
  // two umbrella tables out front: the café silhouette nobody else has
  for (const [dx, col] of [[-24, '#e2574c'], [22, '#3aa79c']]) {
    const ux = x + dx, uy = y + 2;
    ctx.fillStyle = '#5d4a2f'; ctx.fillRect(ux - 1, uy - 12, 2, 12);
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(ux, uy - 11, 11, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(ux, uy - 1, 6, 2.5, 0, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#557a45'; ctx.fillRect(x - w / 2 + 4, y - 8, 14, 6); ctx.fillRect(x + w / 2 - 18, y - 8, 14, 6);
  ctx.fillStyle = '#ff8fb0';
  for (const dx of [-28, -22, 24, 30]) { ctx.beginPath(); ctx.arc(x + dx, y - 9, 2.2, 0, 7); ctx.fill(); }
}

function drawNeonArcade(ctx, x, y, top, w, phase) {
  // bulb marquee + vertical neon sign that glows after dark
  ctx.fillStyle = '#2a1a4a'; ctx.fillRect(x - w / 2 + 3, top + 4, w - 6, 14);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? '#ff5fa2' : '#ffe9a3';
    ctx.beginPath(); ctx.arc(x - w / 2 + 9 + i * 8, top + 11, 2.6, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#1a1030'; ctx.fillRect(x - w / 2 + 8, top + 24, w - 30, 26); // dark glass front
  const dots = ['#ff5fa2', '#7ec8ee', '#8df09a', '#ffd76a', '#ff9d5c', '#c39bff'];
  dots.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(x - w / 2 + 13 + (i % 3) * 12, top + 29 + Math.floor(i / 3) * 11, 6, 6); });
  const sx = x + w / 2 - 13;
  ctx.save();
  if (lampsLit(phase)) { ctx.shadowColor = '#ff5fa2'; ctx.shadowBlur = 12; }
  ctx.strokeStyle = '#ff5fa2'; ctx.lineWidth = 2; roundRect(ctx, sx - 5, top + 22, 12, 34, 4); ctx.stroke();
  ctx.fillStyle = '#7ee8fa'; ctx.font = 'bold 8px Verdana'; ctx.textAlign = 'center';
  'PLAY'.split('').forEach((ch, i) => ctx.fillText(ch, sx + 1, top + 32 + i * 8));
  ctx.restore();
}

function drawGrandHotel(ctx, x, y, top, w, b, phase) {
  drawWindows(ctx, x, top + 8, w, 4, 4, phase, 2);
  // sign tower with clock and flag: the tallest silhouette on the mile
  ctx.fillStyle = '#a87f22'; ctx.fillRect(x - 13, top - 24, 26, 24);
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, top - 13, 8, 0, 7); ctx.fill();
  ctx.strokeStyle = '#23180a'; ctx.lineWidth = 1.6; ctx.beginPath();
  ctx.moveTo(x, top - 13); ctx.lineTo(x, top - 19); ctx.moveTo(x, top - 13); ctx.lineTo(x + 5, top - 11); ctx.stroke();
  ctx.fillStyle = '#5d4a2f'; ctx.fillRect(x - 1, top - 36, 2, 12);
  ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.moveTo(x + 1, top - 36); ctx.lineTo(x + 13, top - 32); ctx.lineTo(x + 1, top - 28); ctx.closePath(); ctx.fill();
  // entrance canopy on columns, lit after dark
  ctx.fillStyle = lampsLit(phase) ? '#ffd76a' : '#e8dcc0'; ctx.fillRect(x - 16, y - 24, 32, 5);
  ctx.fillStyle = '#fff'; ctx.fillRect(x - 15, y - 19, 3, 19); ctx.fillRect(x + 12, y - 19, 3, 19);
  if (b.level === 3) { ctx.fillStyle = '#ffd76a'; ctx.fillRect(x - w / 2, top + 1, w, 3); }
}

function drawTree(ctx, x, y, s) {
  ctx.fillStyle = '#6b4a2a'; ctx.fillRect(x - 2, y - 7 * s, 4, 9 * s);
  ctx.fillStyle = '#4e7d3a'; ctx.beginPath(); ctx.arc(x, y - 14 * s, 10 * s, 0, 7); ctx.fill();
  ctx.fillStyle = '#5d9147'; ctx.beginPath(); ctx.arc(x - 5 * s, y - 19 * s, 7 * s, 0, 7); ctx.fill();
  ctx.fillStyle = '#6fae55'; ctx.beginPath(); ctx.arc(x + 4 * s, y - 17 * s, 5.5 * s, 0, 7); ctx.fill();
}

function drawPlanter(ctx, x, y) {
  ctx.fillStyle = '#8a5a2e'; ctx.fillRect(x - 8, y - 3, 16, 5);
  ctx.fillStyle = '#4e7d3a'; ctx.fillRect(x - 7, y - 6, 14, 4);
  ctx.fillStyle = '#ff8fb0';
  for (const dx of [-5, 0, 5]) { ctx.beginPath(); ctx.arc(x + dx, y - 7, 1.8, 0, 7); ctx.fill(); }
}

// ---------- people, money, labels ----------
function drawLabel(ctx, s) {
  const x = px(slotX(s.i)), y = py(slotY(s.i));
  const b = s.building, def = BUILDINGS.find(v => v.id === b.type);
  ctx.font = 'bold 11px Verdana'; ctx.textAlign = 'center';
  const label = `${def.icon} ${def.name}${b.level > 1 ? ' Lv' + b.level : ''}`;
  const tw = ctx.measureText(label).width + 12;
  ctx.fillStyle = 'rgba(16,30,48,.92)'; roundRect(ctx, x - tw / 2, y + 20, tw, 17, 5); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillText(label, x, y + 32);
  // stats line: the waiting count turns orange, then red, as pressure builds
  const q = b.queue.length, sv = b.serving.length, cap = capacityOf(b);
  ctx.font = 'bold 10px Verdana';
  const parts = [
    [`$${b.price} · ${sv}/${cap} in · `, '#eaf4ff'],
    [`${q} waiting`, q > 2 ? '#ff8f8f' : q > 0 ? '#ffb347' : '#eaf4ff'],
    [` · $${b.salesToday} sales`, '#eaf4ff'],
  ];
  const total = parts.reduce((a, [t]) => a + ctx.measureText(t).width, 0);
  ctx.fillStyle = 'rgba(16,30,48,.72)'; roundRect(ctx, x - total / 2 - 5, y + 39, total + 10, 14, 4); ctx.fill();
  let cx = x - total / 2;
  ctx.textAlign = 'left';
  for (const [t, col] of parts) { ctx.fillStyle = col; ctx.fillText(t, cx, y + 49); cx += ctx.measureText(t).width; }
  ctx.textAlign = 'center';
}

function drawCustomers(ctx, state) {
  const sorted = [...state.customers].sort((a, b) => a.y - b.y);
  for (const c of sorted) {
    const x = px(c.x), y = py(c.y);
    const bob = Math.sin(c.id * 2.3) * 1.2; // frozen mid-stride, still reads as motion
    ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(x, y + 6, 7, 3, 0, 0, 7); ctx.fill();
    ctx.fillStyle = `hsl(${c.hue},65%,52%)`; roundRect(ctx, x - 6.5, y - 7 + bob, 13, 14, 5); ctx.fill(); // body
    ctx.fillStyle = '#f6cfa5'; ctx.beginPath(); ctx.arc(x, y - 12 + bob, 5.5, 0, 7); ctx.fill();            // head
    ctx.fillStyle = `hsl(${c.hue},40%,30%)`; ctx.beginPath(); ctx.arc(x, y - 14 + bob, 5.5, Math.PI, 0); ctx.fill(); // hair
    ctx.fillStyle = '#333'; ctx.fillRect(x - 3, y - 12 + bob, 2, 2); ctx.fillRect(x + 1, y - 12 + bob, 2, 2);
    if (c.phase === 'queue') { ctx.fillStyle = '#fff'; ctx.font = 'bold 10px Verdana'; ctx.textAlign = 'center'; ctx.fillText('…', x, y - 21 + bob); }
    if (c.mood === 0) { ctx.fillStyle = '#ff8f8f'; ctx.font = 'bold 11px Verdana'; ctx.textAlign = 'center'; ctx.fillText('✖', x, y - 21 + bob); }
    if (c.mood === 2 && c.phase === 'leave') { ctx.fillStyle = '#8df09a'; ctx.font = 'bold 11px Verdana'; ctx.textAlign = 'center'; ctx.fillText('♥', x, y - 21 + bob); }
  }
}

function drawCoins(ctx, state) {
  // cap the popups on screen so a viral rush reads as money arriving, not confetti
  for (const c of state.coins.slice(-16)) {
    const x = px(c.x), y = py(c.y) - c.t * 36;
    ctx.globalAlpha = 1 - c.t * 0.85;
    ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.arc(x, y, 8.5, 0, 7); ctx.fill();
    ctx.strokeStyle = '#a87f22'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#23180a'; ctx.font = 'bold 11px Verdana'; ctx.textAlign = 'center'; ctx.fillText('$', x, y + 4);
    ctx.font = 'bold 12px Verdana';
    ctx.strokeStyle = 'rgba(16,30,48,.85)'; ctx.lineWidth = 3; ctx.strokeText('+$' + c.amt, x + 19, y + 4);
    ctx.fillStyle = '#8df09a'; ctx.fillText('+$' + c.amt, x + 19, y + 4);
    ctx.globalAlpha = 1;
  }
}

// ---------- weather and time-of-day washes ----------
function drawRain(ctx) {
  if (!rainDrops) rainDrops = Array.from({ length: 150 }, (_, i) => ({ x: (i * 53) % W, y: (i * 97) % H, s: 10 + (i % 5) * 3 }));
  ctx.fillStyle = 'rgba(40,60,90,.20)'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(190,220,255,.65)'; ctx.lineWidth = 1.5; ctx.beginPath();
  for (const d of rainDrops) { d.y = (d.y + d.s) % H; ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 3, d.y + 13); }
  ctx.stroke();
  ctx.fillStyle = 'rgba(140,180,220,.35)'; // puddles on the paving
  for (const [x, y] of [[180, 250], [430, 300], [610, 420], [260, 480], [520, 560], [120, 560]]) {
    ctx.beginPath(); ctx.ellipse(x, y, 22, 5, 0, 0, 7); ctx.fill();
  }
}

function drawPhaseWash(ctx, phase) {
  if (phase === 'day') return;
  const wash = { golden: 'rgba(255,170,80,.10)', dusk: 'rgba(70,50,120,.24)', night: 'rgba(10,18,44,.30)' }[phase];
  ctx.fillStyle = wash; ctx.fillRect(0, 0, W, H);
  if (phase === 'dusk') { // warm horizon glow bleeding down from the sky band
    const g = ctx.createLinearGradient(0, 40, 0, 220);
    g.addColorStop(0, 'rgba(255,150,90,.18)'); g.addColorStop(1, 'rgba(255,150,90,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 40, W, 180);
  }
}

function drawBanner(ctx, state) {
  if (state.event.id === 'normal') return;
  const txt = `${state.event.icon} ${state.event.name} — ${state.event.blurb}`;
  ctx.font = 'bold 13px Verdana'; const tw = ctx.measureText(txt).width + 24;
  ctx.fillStyle = 'rgba(16,30,48,.92)'; roundRect(ctx, W / 2 - tw / 2, 10, tw, 24, 8); ctx.fill();
  ctx.strokeStyle = '#d9a441'; ctx.stroke();
  ctx.fillStyle = '#ffd76a'; ctx.textAlign = 'center'; ctx.fillText(txt, W / 2, 27);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt)), g = Math.max(0, Math.min(255, (n >> 8 & 255) + amt)), b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}
