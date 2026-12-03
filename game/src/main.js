// Golden Mile Tycoon — entry point: game loop, input, view switching.

import { BUILDINGS, HOUR_SECONDS } from './config.js';
import { newGame, tick, build, slotX, slotY } from './sim.js';
import { drawPlot } from './render.js';
import { buildPalette, refreshHud, renderPanel, renderProfit, showDayEnd, showGameOver } from './ui.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || '7', 10) || 7;
const shot = params.get('shot');

let state = newGame(seed);
const ui = { view: 'plot', selectedSlot: -1, buildPick: null, speed: 1, paused: false, title: true };

const canvas = document.getElementById('plot');
const ctx = canvas.getContext('2d');

function refresh() {
  buildPalette(state, ui, pick => { ui.buildPick = pick; refresh(); });
  renderPanel(state, ui, refresh);
  if (ui.view === 'profit') renderProfit(state);
  refreshHud(state);
  document.getElementById('profitView').classList.toggle('show', ui.view === 'profit');
  for (const [id, v] of [['tabPlot', 'plot'], ['tabStaff', 'staff'], ['tabProfit', 'profit']])
    document.getElementById(id).classList.toggle('on', ui.view === v);
  for (const [id, sp] of [['sp0', 0], ['sp1', 1], ['sp3', 3]])
    document.getElementById(id).classList.toggle('on', (ui.paused ? 0 : ui.speed) === sp);
}

function setView(v) { ui.view = v; refresh(); }
document.getElementById('tabPlot').onclick = () => setView('plot');
document.getElementById('tabStaff').onclick = () => setView('staff');
document.getElementById('tabProfit').onclick = () => setView('profit');
document.getElementById('sp0').onclick = () => { ui.paused = true; refresh(); };
document.getElementById('sp1').onclick = () => { ui.paused = false; ui.speed = 1; refresh(); };
document.getElementById('sp3').onclick = () => { ui.paused = false; ui.speed = 3; refresh(); };
document.getElementById('playBtn').onclick = () => {
  ui.title = false;
  document.getElementById('titleScr').classList.remove('show');
  refresh();
};

canvas.addEventListener('click', e => {
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  let best = -1, bd = 1e9;
  state.slots.forEach(s => {
    const dx = x - slotX(s.i), dy = (y - slotY(s.i)) * 1.9, d = dx * dx + dy * dy;
    if (d < bd) { bd = d; best = s.i; }
  });
  if (best < 0 || bd > 0.012) return;
  const slot = state.slots[best];
  if (!slot.building && ui.buildPick) {
    if (build(state, best, ui.buildPick)) { ui.selectedSlot = best; if (state.money < 400) ui.buildPick = null; }
  } else ui.selectedSlot = best;
  ui.view = 'plot';
  refresh();
});

addEventListener('keydown', e => {
  if (e.code === 'Space') { e.preventDefault(); ui.paused = !ui.paused; refresh(); }
  const n = parseInt(e.key, 10);
  if (n >= 1 && n <= BUILDINGS.length) { ui.buildPick = BUILDINGS[n - 1].id; refresh(); }
  if (e.key === 'Escape') { ui.buildPick = null; ui.selectedSlot = -1; refresh(); }
});

let last = performance.now(), panelTimer = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const dtReal = Math.min(0.1, (now - last) / 1000); last = now;
  if (!ui.title && !ui.paused && !state.over) {
    tick(state, dtReal / HOUR_SECONDS * ui.speed);
    if (state.dayJustEnded) {
      state.dayJustEnded = false; ui.paused = true;
      if (state.won) showGameOver(state, () => { state.won = false; ui.paused = false; refresh(); });
      else showDayEnd(state, () => { ui.paused = false; refresh(); });
      refresh();
    }
    if (state.over) { showGameOver(state, () => { state = newGame(seed); ui.paused = false; refresh(); }); }
  }
  drawPlot(ctx, state, ui);
  panelTimer += dtReal;
  if (panelTimer > 0.6) { panelTimer = 0; refreshHud(state); if (ui.view === 'staff') renderPanel(state, ui, refresh); }
}

if (shot) {
  stageShot(state, ui, shot);
  if (!ui.title) document.getElementById('titleScr').classList.remove('show');
  refresh();
  // draw a few frames so coins/queues settle into the staged moment
  for (let i = 0; i < 3; i++) drawPlot(ctx, state, ui);
} else {
  refresh();
}
requestAnimationFrame(loop);
