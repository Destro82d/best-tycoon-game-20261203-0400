// Golden Mile Tycoon — deterministic screenshot staging (?shot=cover|title|staff|profit).
// Builds a fixed plaza and fast-forwards the seeded sim so every render is reproducible.

import { build, hire, upgrade, setPrice, buyMarketing, tick } from './sim.js';

const PLAN = [
  // slot, type, level, priceMul
  [0, 'cafe', 2, 1.0], [1, 'shop', 2, 0.9], [2, 'stall', 1, 0.85], [3, 'arcade', 1, 1.1],
  [4, 'shop', 1, 1.0], [5, 'hotel', 1, 1.0], [6, 'cafe', 1, 1.15], [7, 'stall', 2, 0.9],
  [8, 'arcade', 1, 1.0], [9, 'shop', 2, 1.05], [10, 'cafe', 1, 1.0],
];

export function stageShot(state, ui, name) {
  if (name === 'title') { ui.title = true; return; }
  ui.title = false;
  state.money = 47000;
  for (const [slot, type, level, pm] of PLAN) {
    build(state, slot, type);
    const b = state.slots[slot].building;
    if (b) { setPrice(state, slot, Math.round(b.price * pm)); for (let l = 1; l < level; l++) upgrade(state, slot); }
  }
  // staff the plaza
  const crew = [['cashier', 5], ['cashier', 5], ['cashier', 3], ['cashier', 0], ['cleaner', -1], ['cleaner', -1], ['manager', -1], ['cashier', 9], ['cashier', 10], ['cashier', 1]];
  for (const [role, slot] of crew) hire(state, role, slot);
  buyMarketing(state);
  // fast-forward 6 days in small steps (deterministic: same seed, same steps)
  const step = 0.05; // game-hours
  for (let h = 0; h < 6 * 12; h += step) { tick(state, step); state.dayJustEnded = false; }
  // land mid-morning of day 7, then let a rush hour fill the plaza
  for (let h = 0; h < 3.4; h += step) tick(state, step);
  state.event = { id: 'rush', name: 'Rush Hour', icon: '🏃', foot: 1.8, hours: 3, blurb: 'Lunch crowds flood the mile!' };
  state.log.push('🏃 Rush Hour — lunch crowds flood the mile!');
  for (let h = 0; h < 1.7; h += step) tick(state, step);
  ui.selectedSlot = 5; // hotel selected: panel shows price/upgrade depth
  if (name === 'staff') ui.view = 'staff';
  if (name === 'profit') ui.view = 'profit';
  ui.paused = true; // freeze the busy moment for the render
}
