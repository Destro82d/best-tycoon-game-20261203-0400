// Golden Mile Tycoon — deterministic screenshot staging (?shot=cover|title|staff|profit).
// Each shot builds a fixed plaza and fast-forwards the seeded sim to a chosen moment:
// a dusk viral rush on the full plaza, the title over that same glowing plaza, a rainy
// mid-game staff crunch, and a Day-12 ledger with a dip and recovery. Same seed and
// same fixed steps replay identically, so every render is reproducible.

import { build, hire, upgrade, setPrice, buyMarketing, takeLoan, repayLoan, tick } from './sim.js';
import { EVENTS } from './config.js';

const STEP = 0.05;        // bulk fast-forward step, game-hours
const FINE = 0.02;        // fine step while hunting for the freeze moment
const eventById = id => EVENTS.find(e => e.id === id);

export function stageShot(state, ui, name) {
  if (name === 'title') { stageDuskRush(state, ui); ui.title = true; return; }
  if (name === 'staff') return stageRainyStaffCrunch(state, ui);
  if (name === 'profit') return stageLedgerArc(state, ui);
  return stageDuskRush(state, ui); // cover
}

// ---------- staging helpers ----------
function buildPlan(state, plan) {
  for (const [slot, type, level, priceMul] of plan) {
    build(state, slot, type);
    const b = state.slots[slot].building;
    if (b) { setPrice(state, slot, Math.round(b.price * priceMul)); for (let l = 1; l < level; l++) upgrade(state, slot); }
  }
}

function hireCrew(state, crew) { for (const [role, slot] of crew) hire(state, role, slot); }

function runHours(state, hours, step = STEP) {
  for (let h = 0; h < hours; h += step) { tick(state, step); state.dayJustEnded = false; }
}

// Advance whole days; onMorning(day) may script that day's event or prices.
function runDays(state, days, onMorning) {
  const target = state.day + days;
  let guard = 0;
  while (state.day < target && guard++ < 20000) {
    tick(state, STEP);
    if (state.dayJustEnded) { state.dayJustEnded = false; if (onMorning) onMorning(state.day); }
  }
}

// Step finely until cond(state) holds or the hour budget runs out; returns success.
function runUntil(state, cond, maxHours) {
  let h = 0;
  while (h < maxHours) {
    tick(state, FINE); state.dayJustEnded = false; h += FINE;
    if (cond(state)) return true;
  }
  return cond(state);
}

function queueStats(state) {
  let queuedBuildings = 0, maxQueue = 0;
  for (const s of state.slots) if (s.building) {
    const q = s.building.queue.length;
    if (q > 0) queuedBuildings++;
    if (q > maxQueue) maxQueue = q;
  }
  return { queuedBuildings, maxQueue };
}

function freeze(state, ui) { ui.title = false; ui.paused = true; }

// ---------- cover + title: dusk viral rush on the full 12-plot plaza ----------
const FULL_PLAN = [
  // slot, type, level, priceMul — cheap understaffed stalls/café are the queue magnets
  [0, 'cafe', 2, 0.95], [1, 'shop', 2, 0.95], [2, 'stall', 1, 0.72], [3, 'arcade', 2, 1.05],
  [4, 'shop', 2, 1.0], [5, 'hotel', 3, 1.0], [6, 'cafe', 3, 1.1], [7, 'stall', 1, 0.75],
  [8, 'arcade', 3, 1.0], [9, 'shop', 3, 1.05], [10, 'cafe', 2, 0.8], [11, 'stall', 2, 0.9],
];

function stageDuskRush(state, ui) {
  state.money = 150000;
  buildPlan(state, FULL_PLAN);
  // Deliberately short-handed (need is 20): viral crowds outrun the tills and queue.
  hireCrew(state, [
    ['cashier', 5], ['cashier', 5], ['cashier', 8], ['cashier', 6], ['cashier', 3],
    ['cashier', 9], ['cashier', 0], ['cashier', 4], ['cleaner', -1], ['cleaner', -1],
  ]);
  buyMarketing(state);
  runDays(state, 11); // land on the morning of Day 12 with a real earnings history
  state.event = eventById('viral');
  state.log.push('📱 Viral Day — a post about your plaza went viral!');
  buyMarketing(state);
  runHours(state, 9.3); // to ~17:18, dusk deepening over the plaza
  const busy = s => {
    const q = queueStats(s);
    return q.queuedBuildings >= 3 && q.maxQueue >= 3 && s.coins.length >= 2 && s.customers.length >= 26;
  };
  runUntil(state, busy, 2.6); // freeze inside the dusk rush, queues and coins live
  ui.selectedSlot = 3; // Neon Arcade Lv2: panel shows price slider + Lv3 upgrade depth
  ui.view = 'plot';
  freeze(state, ui);
}

// ---------- staff: rainy Day-5 crunch on a half-built plaza ----------
const EARLY_PLAN = [
  // cheap unstaffed stalls/café draw the rainy-day crowd; pricey neighbours deflect theirs
  [0, 'cafe', 2, 1.7], [1, 'shop', 1, 1.8], [2, 'stall', 1, 0.5], [3, 'arcade', 2, 1.7],
  [4, 'shop', 2, 1.6], [5, 'hotel', 1, 1.8], [6, 'cafe', 1, 0.45], [7, 'stall', 1, 0.5],
  [8, 'stall', 1, 0.45], [9, 'shop', 1, 1.7], [11, 'stall', 1, 0.48],
];

function stageRainyStaffCrunch(state, ui) {
  state.money = 80000;
  buildPlan(state, EARLY_PLAN);
  // A small named team posted to the big buildings; the cheap stalls run unstaffed.
  hireCrew(state, [
    ['cashier', 5], ['cashier', 3], ['cashier', 0], ['cleaner', -1], ['cleaner', -1],
  ]);
  runDays(state, 4, day => { if (day === 5) state.event = eventById('rain'); });
  state.log.push('🌧 Rain Slump — rain keeps shoppers home.');
  buyMarketing(state); // a rainy-day promotion pulls a stubborn crowd in anyway
  runHours(state, 3.2); // late morning: hunt the freeze moment in afternoon rain
  const pressed = s => {
    const q = queueStats(s);
    return q.queuedBuildings >= 2 && q.maxQueue >= 3 && s.customers.length >= 18;
  };
  runUntil(state, pressed, 5.0);
  ui.selectedSlot = -1;
  ui.view = 'staff';
  freeze(state, ui);
}

// ---------- profit: Day-12 ledger with a spend-and-rain dip, then recovery ----------
function stageLedgerArc(state, ui) {
  state.money = 90000;
  buildPlan(state, [
    [0, 'cafe', 2, 1.0], [1, 'shop', 2, 0.95], [2, 'stall', 2, 0.9], [3, 'arcade', 1, 1.05],
    [4, 'shop', 1, 1.0], [6, 'cafe', 1, 1.0], [7, 'stall', 1, 0.9], [9, 'shop', 2, 1.0],
  ]);
  hireCrew(state, [
    ['cashier', 0], ['cashier', 1], ['cashier', 3], ['cashier', 9],
    ['cashier', 4], ['cleaner', -1], ['manager', -1],
  ]);
  buyMarketing(state);
  runDays(state, 5); // Days 1-5: steady growth
  // Day 6: the big spend — hotel plus landmark upgrades dent net worth on paper…
  build(state, 5, 'hotel');
  upgrade(state, 5); upgrade(state, 5);
  upgrade(state, 3); upgrade(state, 3);
  upgrade(state, 0);
  hireCrew(state, [['cashier', 5], ['cashier', 5], ['cashier', 8]]);
  build(state, 8, 'arcade'); upgrade(state, 8);
  build(state, 10, 'cafe'); upgrade(state, 10);
  build(state, 11, 'stall'); upgrade(state, 11);
  // …then panic: a loan-fuelled price slash into two rainy days — the avoidable bad stretch.
  takeLoan(state); takeLoan(state);
  for (const s of state.slots) if (s.building) setPrice(state, s.i, Math.max(1, Math.round(s.building.price * 0.16)));
  state.event = eventById('rain');
  runDays(state, 2, day => { if (day === 7) state.event = eventById('rain'); });
  // Day 8 recovery: restore sane prices, repay, market hard, ride the viral rebound.
  for (const s of state.slots) if (s.building) setPrice(state, s.i, Math.round(s.building.price * 5.6));
  repayLoan(state);
  buyMarketing(state);
  runDays(state, 4, day => {
    if (day === 9 || day === 10) state.event = eventById('viral');
    if (day === 10) repayLoan(state); // recovery complete: the expansion loan is cleared
  });
  runHours(state, 5.2); // into Day 12 midday, sales ticking beside the ledger
  ui.selectedSlot = 5; // Grand Hotel Lv3 beside the profit screen
  ui.view = 'profit';
  freeze(state, ui);
}
