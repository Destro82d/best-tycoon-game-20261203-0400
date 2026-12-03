// Golden Mile Tycoon — canvas renderer: plaza plot, 3D-look buildings, customers, weather.

import { BUILDINGS } from './config.js';
import { slotX, slotY, capacityOf, dayFrac } from './sim.js';

const W = 776, H = 636;
let rainDrops = null;

export function drawPlot(ctx, state, ui) {
  const f = dayFrac(state);
  // sky / ground tint by time of day
  const night = f > 0.82 || f < 0.04;
  ctx.fillStyle = night ? '#3d5a3a' : '#87b06a'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = night ? '#46663f' : '#93ba74';
  for (let i = 0; i < 26; i++) { const x = (i * 137) % W, y = (i * 89) % H; ctx.fillRect(x, y, 46, 14); }
  drawPaths(ctx, night);
  drawEntrance(ctx, night);
  // slots back-to-front
  const order = [...state.slots].sort((a, b) => slotY(a.i) - slotY(b.i));
  for (const s of order) drawSlot(ctx, state, s, ui, night);
  drawCustomers(ctx, state);
  for (const s of order) if (s.building) drawLabel(ctx, s);
  drawCoins(ctx, state);
  if (state.event.id === 'rain') drawRain(ctx);
  if (night) drawNightGlow(ctx, state);
  drawBanner(ctx, state);
}

function px(x) { return x * W; } function py(y) { return y * H; }

function drawPaths(ctx, night) {
  ctx.fillStyle = night ? '#8a7a5c' : '#cbb98d';
  // horizontal avenues between slot rows + central walkway
  for (let r = 0; r < 3; r++) ctx.fillRect(40, py(0.20 + r * 0.26) + 62, W - 80, 26);
  ctx.fillRect(px(0.5) - 17, 60, 34, H - 60);
  ctx.fillStyle = night ? '#77684f' : '#b8a678';
  ctx.fillRect(px(0.5) - 17, 60, 4, H - 60); ctx.fillRect(px(0.5) + 13, 60, 4, H - 60);
}

function drawEntrance(ctx, night) {
  const x = px(0.5), y = H - 8;
  ctx.fillStyle = '#5d4a2f'; ctx.fillRect(x - 46, y - 34, 8, 34); ctx.fillRect(x + 38, y - 34, 8, 34);
  ctx.fillStyle = '#d9a441'; roundRect(ctx, x - 58, y - 52, 116, 22, 6); ctx.fill();
  ctx.fillStyle = '#23180a'; ctx.font = 'bold 13px Verdana'; ctx.textAlign = 'center';
  ctx.fillText('★ GOLDEN MILE ★', x, y - 37);
  ctx.font = '11px Verdana'; ctx.fillStyle = '#fff';
  ctx.fillText('ENTRANCE', x, y - 4);
}

function drawSlot(ctx, state, s, ui, night) {
  const x = px(slotX(s.i)), y = py(slotY(s.i));
  const w = 118, d = 56;
  // plot base
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(x, y + d / 2 + 8, w / 2 + 6, 14, 0, 0, 7); ctx.fill();
  ctx.fillStyle = s.building ? '#a8c48a' : '#9db87f';
  ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x, y - d / 2); ctx.lineTo(x + w / 2, y); ctx.lineTo(x, y + d / 2); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = ui.selectedSlot === s.i ? '#ffd76a' : 'rgba(255,255,255,.35)'; ctx.lineWidth = ui.selectedSlot === s.i ? 3 : 1; ctx.stroke();
  if (!s.building) {
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.font = 'bold 12px Verdana'; ctx.textAlign = 'center';
    ctx.fillText(`PLOT ${s.i + 1}`, x, y - 2);
    ctx.font = '10px Verdana'; ctx.fillText('click to build', x, y + 12);
    if (ui.buildPick) { ctx.strokeStyle = '#ffd76a'; ctx.setLineDash([5, 4]); ctx.strokeRect(x - w / 2 + 6, y - d / 2 + 6, w - 12, d - 12); ctx.setLineDash([]); }
    drawTree(ctx, x - w / 2 + 12, y + 6, 0.7); drawTree(ctx, x + w / 2 - 12, y + 8, 0.55);
    return;
  }
  const b = s.building, def = BUILDINGS.find(v => v.id === b.type);
  drawBuilding(ctx, x, y, def, b, night);
}

function drawLabel(ctx, s) {
  const x = px(slotX(s.i)), y = py(slotY(s.i));
  const b = s.building, def = BUILDINGS.find(v => v.id === b.type);
  ctx.font = 'bold 11px Verdana'; ctx.textAlign = 'center';
  const label = `${def.icon} ${def.name}${b.level > 1 ? ' Lv' + b.level : ''}`;
  const tw = ctx.measureText(label).width + 12;
  ctx.fillStyle = 'rgba(16,30,48,.9)'; roundRect(ctx, x - tw / 2, y + 20, tw, 17, 5); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillText(label, x, y + 32);
  const q = b.queue.length, sv = b.serving.length, cap = capacityOf(b);
  ctx.font = 'bold 10px Verdana';
  ctx.fillStyle = q > 2 ? '#ff9d5c' : '#eaf4ff';
  ctx.fillText(`$${b.price} · ${sv}/${cap} in · ${q} waiting · $${b.salesToday} sales`, x, y + 49);
}

function drawBuilding(ctx, x, y, def, b, night) {
  const w = 74, h = def.h * (1 + (b.level - 1) * 0.22), skew = 16;
  const top = y - h;
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x + 8, y + 6, w / 2 + 8, 10, 0, 0, 7); ctx.fill();
  // side face
  ctx.fillStyle = shade(def.color, -28);
  ctx.beginPath(); ctx.moveTo(x + w / 2, top); ctx.lineTo(x + w / 2 + skew, top - 10); ctx.lineTo(x + w / 2 + skew, y - 10); ctx.lineTo(x + w / 2, y); ctx.closePath(); ctx.fill();
  // front face
  ctx.fillStyle = def.color; ctx.fillRect(x - w / 2, top, w, h);
  // roof
  ctx.fillStyle = def.roof;
  ctx.beginPath(); ctx.moveTo(x - w / 2, top); ctx.lineTo(x - w / 2 + skew, top - 10); ctx.lineTo(x + w / 2 + skew, top - 10); ctx.lineTo(x + w / 2, top); ctx.closePath(); ctx.fill();
  if (b.type === 'stall') { // striped awning
    for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#fff3d6' : '#c0392b'; ctx.fillRect(x - w / 2 + i * (w / 6), top + 2, w / 6, 9); }
  }
  // windows
  const rows = Math.max(1, Math.floor(h / 22)), cols = 3;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const wx = x - w / 2 + 9 + c * (w - 18) / cols, wy = top + 10 + r * 20;
    ctx.fillStyle = night ? '#ffe9a3' : '#dff2ff'; ctx.fillRect(wx, wy, 12, 12);
    ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.strokeRect(wx, wy, 12, 12);
  }
  // door + sign
  ctx.fillStyle = '#3a2a18'; ctx.fillRect(x - 8, y - 20, 16, 20);
  ctx.fillStyle = night ? '#ffd76a' : '#fff'; ctx.font = 'bold 13px Verdana'; ctx.textAlign = 'center';
  ctx.fillText(def.icon, x, top - 14);
  if (b.level === 3) { ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 11px Verdana'; ctx.fillText('★ LANDMARK ★', x, top - 26); }
}

function drawTree(ctx, x, y, s) {
  ctx.fillStyle = '#6b4a2a'; ctx.fillRect(x - 2, y - 6 * s, 4, 8 * s);
  ctx.fillStyle = '#4e7d3a'; ctx.beginPath(); ctx.arc(x, y - 12 * s, 9 * s, 0, 7); ctx.fill();
  ctx.fillStyle = '#5d9147'; ctx.beginPath(); ctx.arc(x - 4 * s, y - 16 * s, 6 * s, 0, 7); ctx.fill();
}

function drawCustomers(ctx, state) {
  const sorted = [...state.customers].sort((a, b) => a.y - b.y);
  for (const c of sorted) {
    const x = px(c.x), y = py(c.y);
    ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(x, y + 5, 6, 2.5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = `hsl(${c.hue},65%,55%)`; roundRect(ctx, x - 5, y - 6, 10, 11, 4); ctx.fill(); // body
    ctx.fillStyle = '#f6cfa5'; ctx.beginPath(); ctx.arc(x, y - 10, 4.5, 0, 7); ctx.fill();        // head
    ctx.fillStyle = '#333'; ctx.fillRect(x - 3, y - 11, 2, 2); ctx.fillRect(x + 1, y - 11, 2, 2);   // eyes
    if (c.phase === 'serve') { ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 9px Verdana'; ctx.textAlign = 'center'; ctx.fillText('…', x, y - 18); }
    if (c.mood === 0) { ctx.fillStyle = '#ff8f8f'; ctx.font = 'bold 10px Verdana'; ctx.textAlign = 'center'; ctx.fillText('✖', x, y - 18); }
    if (c.mood === 2 && c.phase === 'leave') { ctx.fillStyle = '#8df09a'; ctx.font = 'bold 10px Verdana'; ctx.textAlign = 'center'; ctx.fillText('♥', x, y - 18); }
  }
}

function drawCoins(ctx, state) {
  for (const c of state.coins) {
    const x = px(c.x), y = py(c.y) - c.t * 34;
    ctx.globalAlpha = 1 - c.t;
    ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fill();
    ctx.strokeStyle = '#a87f22'; ctx.stroke();
    ctx.fillStyle = '#23180a'; ctx.font = 'bold 10px Verdana'; ctx.textAlign = 'center'; ctx.fillText('$', x, y + 3.5);
    ctx.fillStyle = '#8df09a'; ctx.font = 'bold 11px Verdana'; ctx.fillText('+$' + c.amt, x + 16, y + 3);
    ctx.globalAlpha = 1;
  }
}

function drawRain(ctx) {
  if (!rainDrops) rainDrops = Array.from({ length: 90 }, (_, i) => ({ x: (i * 53) % W, y: (i * 97) % H, s: 9 + (i % 5) * 3 }));
  ctx.strokeStyle = 'rgba(180,215,255,.55)'; ctx.lineWidth = 1.4; ctx.beginPath();
  for (const d of rainDrops) { d.y = (d.y + d.s) % H; ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 3, d.y + 11); }
  ctx.stroke();
  ctx.fillStyle = 'rgba(40,60,90,.18)'; ctx.fillRect(0, 0, W, H);
}

function drawNightGlow(ctx, state) {
  ctx.fillStyle = 'rgba(10,18,44,.22)'; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 8; i++) {
    const x = 60 + i * 96, y = 150 + (i % 3) * 150;
    const g = ctx.createRadialGradient(x, y, 2, x, y, 34);
    g.addColorStop(0, 'rgba(255,215,106,.5)'); g.addColorStop(1, 'rgba(255,215,106,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 34, 0, 7); ctx.fill();
  }
}

function drawBanner(ctx, state) {
  if (state.event.id === 'normal') return;
  const txt = `${state.event.icon} ${state.event.name} — ${state.event.blurb}`;
  ctx.font = 'bold 13px Verdana'; const tw = ctx.measureText(txt).width + 24;
  ctx.fillStyle = 'rgba(16,30,48,.9)'; roundRect(ctx, W / 2 - tw / 2, 10, tw, 24, 8); ctx.fill();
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
