// Golden Mile Tycoon — deterministic economy simulation.
// One seeded RNG drives spawns, choices and events, so a fixed seed replays identically.

import { BUILDINGS, UPGRADE, STAFF_ROLES, EVENTS, GOALS, START_MONEY, LOAN_SIZE, LOAN_RATE,
         MARKETING_COST, MARKETING_DAYS, MARKETING_BOOST, DAY_START_HOUR, DAY_HOURS, SLOTS_X, SLOTS_Y } from './config.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function newGame(seed) {
  const rng = mulberry32(seed);
  return {
    rng, seed,
    money: START_MONEY, loan: 0, day: 1, hour: 0, minute: 0, // hour 0..11 within the day
    slots: Array.from({ length: SLOTS_X * SLOTS_Y }, (_, i) => ({ i, building: null })),
    customers: [], coins: [], nextCust: 1,
    staff: [], nextStaff: 1,
    marketingDays: 0,
    event: EVENTS[5], eventHoursLeft: DAY_HOURS,
    today: freshLedger(), history: [], // history: per-day {day, income, costs, net, worth}
    servedToday: 0, satSum: 0, satCount: 0,
    goalsHit: [], over: false, won: false,
    log: ['Welcome to the Golden Mile. Build your first stall!'],
  };
}

function freshLedger() { return { income: 0, upkeep: 0, wages: 0, interest: 0, other: 0, perBuilding: {} }; }

export function buildingDef(b) { return BUILDINGS.find(x => x.id === b.type); }
export function capacityOf(b) { const d = buildingDef(b); return Math.round(d.capacity * (b.level === 1 ? 1 : UPGRADE[b.level - 1].capMul)); }
export function spendMulOf(b) { return b.level === 1 ? 1 : UPGRADE[b.level - 1].spendMul; }
export function staffAssigned(state, slotIdx) { return state.staff.filter(s => s.slot === slotIdx).length; }
export function serviceSpeed(state, b) {
  const need = buildingDef(b).staffNeed, have = staffAssigned(state, b.slot);
  const managers = state.staff.filter(s => s.role === 'manager').length;
  return Math.min(1.6, 0.45 + 0.55 * Math.min(1, have / need) + 0.08 * managers);
}
export function netWorth(state) {
  let v = state.money - state.loan;
  for (const s of state.slots) if (s.building) {
    const d = buildingDef(s.building);
    v += d.cost * 0.7 + (s.building.level > 1 ? d.cost * UPGRADE[s.building.level - 1].costMul * 0.7 : 0);
  }
  return Math.round(v);
}
export function satisfaction(state) { return state.satCount ? Math.round(100 * state.satSum / state.satCount) : null; }

// ---------- player actions ----------
export function build(state, slotIdx, typeId) {
  const slot = state.slots[slotIdx], def = BUILDINGS.find(x => x.id === typeId);
  if (!def || slot.building || state.money < def.cost) return false;
  state.money -= def.cost;
  slot.building = { type: typeId, slot: slotIdx, level: 1, price: def.price, queue: [], serving: [], salesToday: 0, earned: 0, builtDay: state.day };
  say(state, `${def.icon} ${def.name} built for $${def.cost.toLocaleString()}!`);
  return true;
}
export function upgrade(state, slotIdx) {
  const b = state.slots[slotIdx].building; if (!b || b.level >= 3) return false;
  const cost = Math.round(buildingDef(b).cost * UPGRADE[b.level].costMul);
  if (state.money < cost) return false;
  state.money -= cost; b.level++;
  say(state, `⬆ ${buildingDef(b).name} upgraded to Lv${b.level}!`);
  return true;
}
export function demolish(state, slotIdx) {
  const b = state.slots[slotIdx].building; if (!b) return false;
  state.money += Math.round(buildingDef(b).cost * 0.3);
  state.staff = state.staff.filter(s => s.slot !== slotIdx);
  state.slots[slotIdx].building = null;
  say(state, `🏚 Demolished. Recovered $${Math.round(buildingDef(b).cost * 0.3)}.`);
  return true;
}
export function setPrice(state, slotIdx, price) { const b = state.slots[slotIdx].building; if (b) b.price = Math.max(1, Math.round(price)); }
export function hire(state, roleId, slotIdx) {
  const role = STAFF_ROLES.find(r => r.id === roleId);
  state.staff.push({ id: state.nextStaff++, role: roleId, slot: slotIdx ?? -1, name: pickName(state) });
  say(state, `🧑 Hired a ${role.name} ($${role.wage}/day).`);
  return true;
}
export function fire(state, staffId) { state.staff = state.staff.filter(s => s.id !== staffId); }
export function assign(state, staffId, slotIdx) { const s = state.staff.find(x => x.id === staffId); if (s) s.slot = slotIdx; }
export function takeLoan(state) { state.loan += LOAN_SIZE; state.money += LOAN_SIZE; say(state, `🏦 Loan taken: +$${LOAN_SIZE.toLocaleString()} (2%/day interest).`); }
export function repayLoan(state) { const p = Math.min(state.loan, Math.max(0, state.money)); state.money -= p; state.loan -= p; say(state, `🏦 Repaid $${p.toLocaleString()} of the loan.`); }
export function buyMarketing(state) {
  if (state.money < MARKETING_COST) return false;
  state.money -= MARKETING_COST; state.marketingDays = MARKETING_DAYS;
  say(state, `📣 Marketing campaign! Footfall +50% for ${MARKETING_DAYS} days.`);
  return true;
}
const NAMES = ['Ana','Ben','Cleo','Dan','Eve','Finn','Gia','Hugo','Ivy','Jay','Kim','Leo','Mia','Ned','Ora','Paz','Quinn','Ruth','Sam','Tara'];
function pickName(state) { return NAMES[Math.floor(state.rng() * NAMES.length)]; }
function say(state, msg) { state.log.push(msg); if (state.log.length > 6) state.log.shift(); }

// ---------- simulation tick (dt in game-hours) ----------
export function tick(state, dtH) {
  if (state.over) return;
  state.minute += dtH * 60;
  while (state.minute >= 60) { state.minute -= 60; state.hour++; hourTick(state); }
  moveCustomers(state, dtH);
  for (const c of state.coins) c.t += dtH * 2.2;
  state.coins = state.coins.filter(c => c.t < 1);
}

function hourTick(state) {
  if (state.hour >= DAY_HOURS) { endDay(state); return; }
  if (state.eventHoursLeft > 0) state.eventHoursLeft--;
  spawnCustomers(state);
}

function footfall(state) {
  const built = state.slots.filter(s => s.building);
  if (!built.length) return 0;
  const appeal = built.reduce((a, s) => a + buildingDef(s.building).appeal * spendMulOf(s.building), 0);
  let f = 2 + appeal * 0.55;
  if (state.marketingDays > 0) f *= MARKETING_BOOST;
  f *= state.event.foot;
  const sat = satisfaction(state);
  if (sat !== null) f *= 0.6 + 0.8 * (sat / 100); // reputation compounds
  return f;
}

function spawnCustomers(state) {
  const n = Math.round(footfall(state) * (0.7 + state.rng() * 0.6));
  const built = state.slots.filter(s => s.building);
  if (!built.length) return;
  for (let i = 0; i < n; i++) {
    // pick a building: appeal up, price down
    let total = 0; const w = built.map(s => { const b = s.building, d = buildingDef(b);
      const x = d.appeal * spendMulOf(b) / Math.pow(b.price / d.price, 1.3); total += x; return x; });
    let r = state.rng() * total, pick = built[0];
    for (let j = 0; j < built.length; j++) { r -= w[j]; if (r <= 0) { pick = built[j]; break; } }
    state.customers.push({ id: state.nextCust++, slot: pick.i, phase: 'walk', t: 0,
      x: 0.5 + (state.rng() - 0.5) * 0.06, y: 1.04, wait: 0, hue: Math.floor(state.rng() * 360), mood: 1 });
  }
}

function moveCustomers(state, dtH) {
  const done = [];
  for (const c of state.customers) {
    const slot = state.slots[c.slot], b = slot.building;
    if (!b) { c.phase = 'leave'; }
    const tx = slotX(c.slot), ty = slotY(c.slot) + 0.055;
    if (c.phase === 'walk') {
      c.t += dtH * 1.5;
      c.x += (tx - c.x) * Math.min(1, dtH * 2.4); c.y += (ty - c.y) * Math.min(1, dtH * 2.4);
      if (Math.abs(c.x - tx) < 0.01 && Math.abs(c.y - ty) < 0.01) {
        if (b.serving.length < capacityOf(b)) { b.serving.push(c.id); c.phase = 'serve'; c.t = 0; }
        else { b.queue.push(c.id); c.phase = 'queue'; c.t = 0; }
      }
    } else if (c.phase === 'queue') {
      c.wait += dtH; c.t += dtH;
      const qi = b.queue.indexOf(c.id);
      c.x = tx + (qi % 4 - 1.5) * 0.022; c.y = ty + 0.02 + Math.floor(qi / 4) * 0.02;
      if (qi === 0 && b.serving.length < capacityOf(b)) { b.queue.shift(); b.serving.push(c.id); c.phase = 'serve'; c.t = 0; }
      else if (c.wait > 0.9) { b.queue = b.queue.filter(id => id !== c.id); c.mood = 0; c.phase = 'leave'; recordSat(state, 0.15); }
    } else if (c.phase === 'serve') {
      c.t += dtH * serviceSpeed(state, b);
      c.x = tx + ((c.id % 5) - 2) * 0.016; c.y = ty - 0.012;
      if (c.t > 0.55) {
        b.serving = b.serving.filter(id => id !== c.id);
        const d = buildingDef(b);
        const spend = Math.round(b.price * spendMulOf(b) * (0.8 + state.rng() * 0.5));
        state.money += spend; b.salesToday++; b.earned += spend;
        state.today.income += spend;
        state.today.perBuilding[b.type] = (state.today.perBuilding[b.type] || 0) + spend;
        state.servedToday++;
        const cleaners = state.staff.filter(s => s.role === 'cleaner').length;
        const sat = Math.max(0.05, Math.min(1, 1.15 - 0.35 * (b.price / d.price) - 0.25 * c.wait + 0.04 * cleaners + (b.level - 1) * 0.08));
        recordSat(state, sat); c.mood = sat > 0.55 ? 2 : 1;
        state.coins.push({ x: tx, y: ty - 0.05, t: 0, amt: spend });
        c.phase = 'leave';
      }
    } else { // leave
      c.y += dtH * 0.55; c.x += (0.5 - c.x) * dtH * 1.2;
      if (c.y > 1.08) done.push(c.id);
    }
  }
  state.customers = state.customers.filter(c => !done.includes(c.id));
}
function recordSat(state, v) { state.satSum += v; state.satCount++; }
export function slotX(i) { return 0.16 + (i % SLOTS_X) * 0.225; }
export function slotY(i) { return 0.20 + Math.floor(i / SLOTS_X) * 0.26; }

function endDay(state) {
  const L = state.today;
  for (const s of state.slots) if (s.building) { const u = buildingDef(s.building).upkeep; L.upkeep += u; }
  L.wages = state.staff.reduce((a, s) => a + STAFF_ROLES.find(r => r.id === s.role).wage, 0);
  L.interest = Math.round(state.loan * LOAN_RATE);
  if (state.event.id === 'inspect') {
    const sat = satisfaction(state);
    if (sat !== null && sat < 50) { L.other += 500; say(state, '🔍 Inspector: satisfaction too low — $500 fine!'); }
    else { L.other -= 200; say(state, '🔍 Inspector impressed — $200 city bonus!'); }
  }
  const costs = L.upkeep + L.wages + L.interest + L.other;
  state.money -= costs;
  const net = L.income - costs;
  state.history.push({ day: state.day, income: L.income, costs, net, worth: netWorth(state), served: state.servedToday, sat: satisfaction(state) });
  state.lastDay = { ...L, costs, net, served: state.servedToday, sat: satisfaction(state), event: state.event.name };
  // goals
  for (const g of GOALS) if (netWorth(state) >= g.worth && !state.goalsHit.includes(g.worth)) {
    state.goalsHit.push(g.worth); say(state, `🏆 Goal reached: ${g.title} ($${g.worth.toLocaleString()})!`);
    if (g.worth === 50000) state.won = true;
  }
  if (state.money < -1000) { state.over = true; return; }
  // next day
  state.day++; state.hour = 0; state.minute = 0;
  state.today = freshLedger(); state.servedToday = 0; state.satSum = 0; state.satCount = 0;
  for (const s of state.slots) if (s.building) { s.building.salesToday = 0; s.building.queue = []; s.building.serving = []; }
  state.customers = [];
  if (state.marketingDays > 0) state.marketingDays--;
  const roll = state.rng();
  state.event = roll < 0.22 ? EVENTS[0] : roll < 0.38 ? EVENTS[1] : roll < 0.5 ? EVENTS[2] : roll < 0.62 ? EVENTS[3] : roll < 0.78 ? EVENTS[4] : EVENTS[5];
  state.eventHoursLeft = state.event.hours;
  say(state, `${state.event.icon} Day ${state.day}: ${state.event.name} — ${state.event.blurb}`);
  state.dayJustEnded = true;
}

export function clockText(state) {
  const h = DAY_START_HOUR + state.hour, m = Math.floor(state.minute);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
export function dayFrac(state) { return (state.hour + state.minute / 60) / DAY_HOURS; }
