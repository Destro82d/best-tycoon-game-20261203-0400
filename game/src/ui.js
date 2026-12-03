// Golden Mile Tycoon — DOM interface: HUD strip, build palette, side panels, profit screen, modals.

import { BUILDINGS, UPGRADE, STAFF_ROLES, GOALS, LOAN_SIZE, MARKETING_COST } from './config.js';
import { buildingDef, capacityOf, staffAssigned, netWorth, satisfaction, clockText,
         build, upgrade, demolish, setPrice, hire, fire, assign, takeLoan, repayLoan, buyMarketing } from './sim.js';

const $ = id => document.getElementById(id);
const fmt = n => '$' + Math.round(n).toLocaleString('en-US');

export function buildPalette(state, ui, onPick) {
  const wrap = $('cards'); wrap.innerHTML = '';
  BUILDINGS.forEach((d, i) => {
    const el = document.createElement('div');
    el.className = 'bcard' + (ui.buildPick === d.id ? ' sel' : '') + (state.money < d.cost ? ' cant' : '');
    el.innerHTML = `<div class="nm"><span class="sw" style="background:${d.color}"></span>${d.icon} ${d.name}<i>${fmt(d.cost)}</i></div>
      <div class="dt">Upkeep ${fmt(d.upkeep)}/day · Ticket ${fmt(d.price)} · Holds ${d.capacity}<br>Staff needed ${d.staffNeed} · Appeal ${'★'.repeat(Math.round(d.appeal))} · key ${i + 1}</div>`;
    el.onclick = () => onPick(ui.buildPick === d.id ? null : d.id);
    wrap.appendChild(el);
  });
}

export function refreshHud(state) {
  const m = $('stMoney'); m.querySelector('b').textContent = fmt(state.money);
  m.classList.toggle('neg', state.money < 0);
  $('stDay').querySelector('b').textContent = `Day ${state.day} · ${clockText(state)}`;
  $('stCust').querySelector('b').textContent = state.servedToday;
  const sat = satisfaction(state);
  $('stSat').querySelector('b').textContent = sat === null ? '—' : sat + '%';
  const worth = netWorth(state);
  const next = GOALS.find(g => worth < g.worth);
  $('goalTxt').textContent = fmt(worth) + ' net worth';
  $('goalNext').textContent = next ? `Goal: ${fmt(next.worth)} ${next.title}` : '🏆 Mogul!';
  const prev = [...GOALS].reverse().find(g => worth >= g.worth);
  const lo = prev ? prev.worth : 0, hi = next ? next.worth : worth;
  $('goalFill').style.width = Math.max(0, Math.min(100, 100 * (worth - lo) / Math.max(1, hi - lo))) + '%';
  $('tickMsg').textContent = state.log[state.log.length - 1] || '';
  const L = state.today;
  $('tickLed').textContent = `Today: income ${fmt(L.income)} · upkeep ${fmt(L.upkeep)} · wages ${fmt(L.wages)} · loan ${fmt(state.loan)}`;
}

export function renderPanel(state, ui, refresh) {
  const p = $('panel');
  if (ui.view === 'staff') return renderStaffPanel(state, ui, refresh);
  const s = state.slots[ui.selectedSlot];
  if (s && s.building) return renderBuildingPanel(state, ui, s, refresh);
  // plaza overview
  const built = state.slots.filter(x => x.building);
  const sat = satisfaction(state);
  p.innerHTML = `<h3>Plaza overview</h3>
    <div class="pbox">
      <div class="row"><span>Buildings</span><b>${built.length} / 12 plots</b></div>
      <div class="row"><span>Customers in plaza</span><b>${state.customers.length}</b></div>
      <div class="row"><span>Served today</span><b>${state.servedToday}</b></div>
      <div class="row"><span>Satisfaction</span><b>${sat === null ? '—' : sat + '%'}</b></div>
      <div class="row"><span>Event</span><b>${state.event.icon} ${state.event.name}</b></div>
      <div class="row"><span>Marketing</span><b>${state.marketingDays > 0 ? state.marketingDays + ' days left' : 'none'}</b></div>
      <button class="act" id="mktBtn" ${state.money < MARKETING_COST ? 'disabled' : ''}>📣 Marketing ${fmt(MARKETING_COST)} · +50% footfall, 3 days</button>
    </div>
    <div class="pbox"><h3>Bank</h3>
      <div class="row"><span>Loan balance</span><b>${fmt(state.loan)}</b></div>
      <div class="row"><span>Interest</span><b>2% / day</b></div>
      <button class="act alt" id="loanBtn">🏦 Borrow ${fmt(LOAN_SIZE)}</button>
      <button class="act alt" id="repayBtn" ${state.loan <= 0 || state.money <= 0 ? 'disabled' : ''}>Repay loan</button>
    </div>
    <div class="pbox"><h3>Today's ledger</h3>
      <div class="row"><span>Income</span><b class="pos">${fmt(state.today.income)}</b></div>
      <div class="row"><span>Upkeep (at day end)</span><b>${fmt(built.reduce((a, x) => a + buildingDef(x.building).upkeep, 0))}</b></div>
      <div class="row"><span>Wages (at day end)</span><b>${fmt(state.staff.reduce((a, x) => a + STAFF_ROLES.find(r => r.id === x.role).wage, 0))}</b></div>
    </div>
    <div class="pbox"><h3>Tip</h3><div class="row"><span>Click a plot to inspect it. Queues mean: hire staff or upgrade.</span></div></div>`;
  $('mktBtn').onclick = () => { buyMarketing(state); refresh(); };
  $('loanBtn').onclick = () => { takeLoan(state); refresh(); };
  $('repayBtn').onclick = () => { repayLoan(state); refresh(); };
}

function renderBuildingPanel(state, ui, s, refresh) {
  const b = s.building, d = buildingDef(b);
  const upCost = b.level < 3 ? Math.round(d.cost * UPGRADE[b.level].costMul) : null;
  const staffHere = staffAssigned(state, s.i);
  $('panel').innerHTML = `<h3>${d.icon} ${d.name} — Plot ${s.i + 1}</h3>
    <div class="pbox">
      <div class="row"><span>Level</span><b>${b.level}${b.level === 3 ? ' ★ Landmark' : ''}</b></div>
      <div class="row"><span>Inside / capacity</span><b>${b.serving.length} / ${capacityOf(b)}</b></div>
      <div class="row"><span>Queue</span><b>${b.queue.length} waiting</b></div>
      <div class="row"><span>Staff assigned</span><b>${staffHere} / ${d.staffNeed} needed</b></div>
      <div class="row"><span>Sales today</span><b>${b.salesToday}</b></div>
      <div class="row"><span>Earned all-time</span><b class="pos">${fmt(b.earned)}</b></div>
      <div class="row"><span>Upkeep</span><b>${fmt(d.upkeep)}/day</b></div>
    </div>
    <div class="pbox"><h3>Ticket price: ${fmt(b.price)}</h3>
      <input type="range" id="priceRange" min="1" max="${d.price * 3}" value="${b.price}">
      <div class="row"><span>Cheaper = more, happier customers</span></div>
      <div class="row"><span>Standard price</span><b>${fmt(d.price)}</b></div>
    </div>
    <div class="pbox">
      ${upCost !== null ? `<button class="act" id="upBtn" ${state.money < upCost ? 'disabled' : ''}>⬆ Upgrade to Lv${b.level + 1} — ${fmt(upCost)} (more room, bigger spend)</button>` : '<div class="row"><span>★ Max level reached</span></div>'}
      <button class="act alt" id="hireBtn">🧑 Hire cashier here (${fmt(40)}/day)</button>
      <button class="act alt" id="demoBtn">🏚 Demolish (recover ${fmt(d.cost * 0.3)})</button>
    </div>`;
  $('priceRange').oninput = e => { setPrice(state, s.i, +e.target.value); refresh(); };
  const up = $('upBtn'); if (up) up.onclick = () => { upgrade(state, s.i); refresh(); };
  $('hireBtn').onclick = () => { hire(state, 'cashier', s.i); refresh(); };
  $('demoBtn').onclick = () => { demolish(state, s.i); ui.selectedSlot = -1; refresh(); };
}

function renderStaffPanel(state, ui, refresh) {
  const wageTotal = state.staff.reduce((a, s) => a + STAFF_ROLES.find(r => r.id === s.role).wage, 0);
  const built = state.slots.filter(s => s.building);
  let rows = state.staff.map(s => {
    const role = STAFF_ROLES.find(r => r.id === s.role);
    const at = s.slot >= 0 && state.slots[s.slot].building ? buildingDef(state.slots[s.slot].building).name : 'Plaza-wide';
    return `<div class="staffrow"><span class="who"><b>${s.name}</b> · ${role.name}<br><small>${at} · ${fmt(role.wage)}/day</small></span>
      <button data-assign="${s.id}">Assign ▸</button><button data-fire="${s.id}">Fire</button></div>`;
  }).join('') || '<div class="row"><span>No staff yet — buildings run slowly without them.</span></div>';
  $('panel').innerHTML = `<h3>🧑‍🤝‍🧑 Staff & customers</h3>
    <div class="pbox"><h3>Team (${state.staff.length}) · wages ${fmt(wageTotal)}/day</h3>${rows}</div>
    <div class="pbox"><h3>Hire</h3>
      ${STAFF_ROLES.map(r => `<button class="act alt" data-hire="${r.id}">+ ${r.name} — ${fmt(r.wage)}/day · ${r.blurb}</button>`).join('')}
    </div>
    <div class="pbox"><h3>Customers right now</h3>
      <div class="row"><span>In plaza</span><b>${state.customers.length}</b></div>
      <div class="row"><span>Served today</span><b>${state.servedToday}</b></div>
      <div class="row"><span>Satisfaction</span><b>${satisfaction(state) ?? '—'}${satisfaction(state) !== null ? '%' : ''}</b></div>
      ${built.map(s => `<div class="row"><span>${buildingDef(s.building).icon} ${buildingDef(s.building).name}</span><b>${s.building.serving.length} in · ${s.building.queue.length} queued</b></div>`).join('')}
    </div>`;
  $('panel').querySelectorAll('[data-hire]').forEach(el => el.onclick = () => { hire(state, el.dataset.hire, -1); refresh(); });
  $('panel').querySelectorAll('[data-fire]').forEach(el => el.onclick = () => { fire(state, +el.dataset.fire); refresh(); });
  $('panel').querySelectorAll('[data-assign]').forEach(el => el.onclick = () => {
    const id = +el.dataset.assign;
    const cur = state.staff.find(s => s.id === id);
    const opts = built.map(s => s.i);
    const next = opts.length ? opts[(opts.indexOf(cur.slot) + 1) % opts.length] : -1;
    assign(state, id, next); refresh();
  });
}

export function renderProfit(state) {
  const v = $('profitView');
  const hist = state.history.slice(-30);
  const rows = BUILDINGS.map(d => {
    const bs = state.slots.filter(s => s.building && s.building.type === d.id).map(s => s.building);
    if (!bs.length) return '';
    const earned = bs.reduce((a, b) => a + b.earned, 0);
    const upkeep = bs.length * d.upkeep;
    const sales = bs.reduce((a, b) => a + b.salesToday, 0);
    return `<tr><td>${d.icon} ${d.name} ×${bs.length}</td><td>${sales}</td><td>${fmt(earned)}</td><td>${fmt(upkeep)}</td><td class="${earned - upkeep * state.day >= 0 ? 'pos' : 'negv'}">${fmt(earned - upkeep * state.day)}</td></tr>`;
  }).join('');
  const worth = netWorth(state);
  v.innerHTML = `<h2>📈 Profit — Day ${state.day}</h2>
    <canvas id="chart" width="730" height="156" style="background:#1d344f;border-radius:8px"></canvas>
    <table><tr><th>Building</th><th>Sales today</th><th>Earned all-time</th><th>Upkeep/day</th><th>Profit so far</th></tr>${rows || '<tr><td colspan="5">No buildings yet</td></tr>'}</table>
    <table><tr><th>Day</th><th>Income</th><th>Costs</th><th>Net</th><th>Served</th><th>Net worth</th></tr>
    ${hist.slice(-7).map(h => `<tr><td>Day ${h.day}</td><td>${fmt(h.income)}</td><td>${fmt(h.costs)}</td><td class="${h.net >= 0 ? 'pos' : 'negv'}">${fmt(h.net)}</td><td>${h.served}</td><td>${fmt(h.worth)}</td></tr>`).join('') || '<tr><td colspan="6">First day still running…</td></tr>'}</table>
    <div class="goals">${GOALS.map(g => `<div class="goal ${worth >= g.worth ? 'done' : ''}"><b>${worth >= g.worth ? '✓ ' : ''}${fmt(g.worth)}</b>${g.title}</div>`).join('')}</div>`;
  drawChart($('chart'), hist);
}

function drawChart(cv, hist) {
  if (!cv) return;
  const ctx = cv.getContext('2d'), W = cv.width, H = cv.height;
  ctx.clearRect(0, 0, W, H);
  ctx.strokeStyle = '#3a5a7d'; ctx.beginPath(); ctx.moveTo(44, 12); ctx.lineTo(44, H - 26); ctx.lineTo(W - 10, H - 26); ctx.stroke();
  ctx.fillStyle = '#9db8d4'; ctx.font = '11px Verdana'; ctx.textAlign = 'left';
  ctx.fillText('Net worth by day', 50, 22);
  if (hist.length < 2) { ctx.fillText('Play a full day to see the curve grow.', 60, 60); return; }
  const vals = hist.map(h => h.worth), max = Math.max(...vals) * 1.06, min = Math.min(...vals) * 0.9;
  const X = i => 48 + i * (W - 70) / (hist.length - 1), Y = v => H - 30 - (v - min) / (max - min) * (H - 60);
  // $50,000 Mogul goal line: the milestone the curve is judged against
  if (50000 > min && 50000 < max) {
    ctx.strokeStyle = '#8df09a'; ctx.lineWidth = 1.2; ctx.setLineDash([5, 4]); ctx.beginPath();
    ctx.moveTo(48, Y(50000)); ctx.lineTo(W - 14, Y(50000)); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#8df09a'; ctx.font = '10px Verdana'; ctx.fillText('$50,000 Mogul goal', 52, Y(50000) - 4);
  }
  ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 2.5; ctx.beginPath();
  hist.forEach((h, i) => i ? ctx.lineTo(X(i), Y(h.worth)) : ctx.moveTo(X(i), Y(h.worth)));
  ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  hist.forEach((h, i) => { ctx.beginPath(); ctx.arc(X(i), Y(h.worth), 3, 0, 7); ctx.fill(); });
  // label the curve's low point so the dip-and-recovery story reads at a glance
  const loI = vals.indexOf(Math.min(...vals));
  if (loI > 0 && loI < vals.length - 1) {
    ctx.fillStyle = '#ff8f8f'; ctx.beginPath(); ctx.arc(X(loI), Y(vals[loI]), 4, 0, 7); ctx.fill();
    ctx.font = 'bold 11px Verdana'; ctx.fillText('low ' + fmt(vals[loI]), X(loI) - 24, Y(vals[loI]) + 18);
  }
  ctx.fillStyle = '#dcebfb'; ctx.font = 'bold 12px Verdana';
  ctx.fillText(fmt(vals[vals.length - 1]), X(hist.length - 1) - 30, Y(vals[vals.length - 1]) - 10);
  ctx.fillStyle = '#9db8d4'; ctx.font = '10px Verdana';
  ctx.fillText('Day ' + hist[0].day, 48, H - 12); ctx.fillText('Day ' + hist[hist.length - 1].day, W - 60, H - 12);
}

export function showDayEnd(state, onContinue) {
  const L = state.lastDay; if (!L) return;
  const per = Object.entries(L.perBuilding).map(([t, v]) => {
    const d = BUILDINGS.find(x => x.id === t);
    return `<tr><td>${d.icon} ${d.name}</td><td>${fmt(v)}</td></tr>`;
  }).join('');
  $('dayEndCard').innerHTML = `<h2>🌙 Day ${state.day - 1} — closing ledger</h2>
    <p>${L.served} customers served · satisfaction ${L.sat ?? '—'}% · ${L.event}</p>
    <table>${per || '<tr><td>No sales</td><td>$0</td></tr>'}
    <tr><td><b>Total income</b></td><td><b>${fmt(L.income)}</b></td></tr>
    <tr><td>Upkeep</td><td>−${fmt(L.upkeep)}</td></tr>
    <tr><td>Wages</td><td>−${fmt(L.wages)}</td></tr>
    ${L.interest ? `<tr><td>Loan interest</td><td>−${fmt(L.interest)}</td></tr>` : ''}
    ${L.other ? `<tr><td>Inspector</td><td>${L.other > 0 ? '−' : '+'}${fmt(Math.abs(L.other))}</td></tr>` : ''}
    <tr><td><b>Net for the day</b></td><td><b class="${L.net >= 0 ? 'pos' : 'negv'}">${fmt(L.net)}</b></td></tr></table>
    <p>Money: <b>${fmt(state.money)}</b> · Net worth: <b>${fmt(netWorth(state))}</b></p>
    <button class="bigbtn" id="contBtn">Start Day ${state.day} ▶</button>`;
  $('dayEnd').classList.add('show');
  $('contBtn').onclick = () => { $('dayEnd').classList.remove('show'); onContinue(); };
}

export function showGameOver(state, onRestart) {
  $('overCard').innerHTML = state.won
    ? `<h2>🏆 GOLDEN MILE MOGUL!</h2><p>You reached ${fmt(netWorth(state))} net worth in ${state.day} days. The mile is yours.</p>
       <button class="bigbtn" id="againBtn">Keep playing</button>`
    : `<h2>💸 Bankrupt</h2><p>The plaza ran out of money on day ${state.day}. Net worth peaked at ${fmt(Math.max(...state.history.map(h => h.worth), 0))}.</p>
       <p>Tip: cheaper tickets fill queues; staff shorten them. Loans are for building, not for upkeep.</p>
       <button class="bigbtn" id="againBtn">Try again</button>`;
  $('overScr').classList.add('show');
  $('againBtn').onclick = () => { $('overScr').classList.remove('show'); onRestart(); };
}
