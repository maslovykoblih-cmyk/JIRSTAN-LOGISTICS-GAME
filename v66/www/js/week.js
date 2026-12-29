// ============================================================
// TÝDENNÍ PŘEHLED: co se za týden stalo, kolik se vydělalo a kdo byl řidič týdne
// Všechna čísla se sčítají za běhu z opravdových plateb a jízd. Hotový přehled počká v liště, sám se neotevře.
//   state.week  = týden, který právě běží (zakládá se sám, i ve starých hrách)
//   state.weeks = hotové přehledy, posledních WEEK_KEEP
//   state.weekTop = nejvyšší tržby a zisk ze všech přehledů, all = počítá se od prvního dne firmy
//   state.weekNew = na poslední přehled se hráč ještě nepodíval
// ============================================================

const getWeeks = () => state.weeks = Array.isArray(state.weeks) ? state.weeks : [];
const getWeekNo = (day = state.day) => Math.ceil(day / 7);

function getWeek() {
    const w = state.week; if (w && Number.isFinite(w.from) && w.drivers) return w;
    return state.week = { from: state.day, income: 0, costs: 0, invest: 0, bank: 0, deliveries: getDeliveries(), km: numOr(state.stats.distance, 0), rep: numOr(state.reputation, 100), cars: state.vehicles.length, drivers: {}, tale: null, far: null };
}

// --- Co se počítá za běhu ---

// Volá se z addMoney(). kind: 'asset' = nákup nebo prodej vybavení, 'bank' = peníze jen změnily místo (půjčky, vklady, investice), jinak tržba nebo provoz
function countWeekMoney(amt, kind) {
    if (!Number.isFinite(amt) || !amt) return;
    const w = getWeek();
    if (kind === 'bank') w.bank = numOr(w.bank, 0) + amt;
    else if (kind === 'asset') w.invest = numOr(w.invest, 0) - amt;
    else if (amt > 0) w.income = numOr(w.income, 0) + amt;
    else w.costs = numOr(w.costs, 0) - amt;
}
// Doručená zakázka: kdo ji odvezl, čím a jestli včas
function countWeekTrip(v, d, pay) {
    const w = getWeek(), x = w.drivers[d.id] = w.drivers[d.id] || { n: 0, late: 0, km: 0, pay: 0 }, km = numOr(v.job.dist, 0);
    x.n++; x.km += km; x.pay += pay; x.car = v.model; if (isJobLate(v.job)) x.late++;
    countTripWage(v, d, pay); // výplata řidiče a kniha auta (mzdy.js)
    if (km > numOr(w.far && w.far.km, 0)) w.far = { name: d.name, img: getDriverPortrait(d), to: v.job.dest, km, car: v.model };
}
// Příhoda z cesty. Do přehledu se dostane ta, o které se nejvíc mluví.
function tellWeek(d, text, fx) {
    const w = getWeek(), size = Math.abs(numOr(fx.money, 0)) + Math.abs(numOr(fx.rep, 0)) * 1000;
    if (!w.tale || size >= numOr(w.tale.size, 0)) w.tale = { name: d.name, img: getDriverPortrait(d), text, money: numOr(fx.money, 0), size };
}

// --- Konec týdne ---

// Volá se z daily(). Týden, který se počítá teprve chvilku (stará hra), se dopočítá s tím dalším.
function weekDaily() {
    if ((state.day - 1) % 7 || state.day - getWeek().from < 3) return;
    const slip = payWages(), r = createWeekReport(getWeek()), top = state.weekTop;
    if (slip.total) r.pay = slip;
    state.weekTop = { income: Math.max(r.income, top ? top.income : 0), profit: Math.max(getWeekProfit(r), top ? top.profit : 0), all: top ? !!top.all : r.from === 1 };
    state.weeks = [...getWeeks(), r].slice(-WEEK_KEEP); state.week = null; getWeek(); state.weekNew = true;
    pushToTicker(`<b>TÝDENNÍ PŘEHLED:</b> ${r.title}.`, 'info');
    SysLog('EKONOMIKA', `📅 Týden ${r.n}: tržby ${kc(r.income)}, zisk ${kc(getWeekProfit(r))}, zakázky ${r.deliveries}.`);
    renderWeekReady();
}
const getWeekProfit = r => numOr(r.income, 0) - numOr(r.costs, 0);
// Kdo doručil nejvíc zakázek včas. Při shodě rozhodnou kilometry.
function getWeekBest(w) {
    return state.drivers.map(d => ({ d, x: w.drivers[d.id] })).filter(o => o.x && o.x.n > 0).sort((a, b) => (b.x.n - b.x.late) - (a.x.n - a.x.late) || b.x.km - a.x.km)[0];
}
function createWeekReport(w) {
    const b = getWeekBest(w), to = state.day - 1, rep = numOr(state.reputation, 100);
    const r = {
        n: getWeekNo(to), from: w.from, to, income: Math.round(numOr(w.income, 0)), costs: Math.round(numOr(w.costs, 0)), invest: Math.round(numOr(w.invest, 0)),
        deliveries: Math.max(0, getDeliveries() - numOr(w.deliveries, 0)), km: Math.max(0, Math.round(numOr(state.stats.distance, 0) - numOr(w.km, 0))),
        rep: Math.round(rep - numOr(w.rep, rep)), repNow: Math.round(rep), cars: state.vehicles.length - numOr(w.cars, state.vehicles.length),
        best: b ? { id: b.d.id, name: b.d.name, img: getDriverPortrait(b.d), f: isWoman(b.d), ...b.x } : null, tale: w.tale || null, far: w.far || null
    };
    r.bank = Math.round(numOr(w.bank, 0));
    r.title = getWeekTitle(r, getWeeks(), state.weekTop);
    return r;
}
const WEEK_STEPS = [[100000, 'sto tisíc'], [250000, 'čtvrt milionu'], [500000, 'půl milionu'], [1e6, 'milion'], [2e6, 'dva miliony'], [5e6, 'pět milionů'], [1e7, 'deset milionů'], [2e7, 'dvacet milionů'], [5e7, 'padesát milionů'], [1e8, 'sto milionů']];
// Titulek říká jen to, co je z čísel vidět
function getWeekTitle(r, old, top) {
    const profit = getWeekProfit(r), last = old[old.length - 1], step = top && top.all && WEEK_STEPS.filter(([x]) => r.income >= x && top.income < x).pop();
    if (r.n === 1) return r.deliveries ? 'První týden je za námi' : 'První týden, firma se rozkoukává';
    if (!r.deliveries && profit <= 0) return 'Klidný týden bez zakázek';
    if (step) return `Poprvé přes ${step[1]} za týden`;
    if (top && old.length > 1 && profit > top.profit) return top.all ? 'Rekordní týden, zisk ještě nebyl vyšší' : 'Nejlepší týden z těch sečtených';
    if (r.cars > 0) return r.cars === 1 ? 'Do firmy přibylo další auto' : r.cars < 5 ? `Do firmy přibyla ${r.cars} auta` : `Do firmy přibylo ${r.cars} aut`;
    if (profit < 0) return 'Tentokrát byly výdaje vyšší než tržby';
    return last && profit > getWeekProfit(last) ? 'Vedlo se líp než minulý týden' : 'Poctivý týden práce';
}

// --- Lišta: přehled je hotový a počká ---

function renderWeekReady() {
    const box = document.getElementById('toast-box'); if (!box || window.__IS_SIMULATION__) return;
    const r = state.weekNew ? getWeeks()[getWeeks().length - 1] : null, bar = box.querySelector('.wk-ready'), key = r ? `${r.n}/${r.to}` : '';
    if (!key) { if (bar) bar.remove(); return; }
    if (bar && bar.dataset.key === key) return;
    const e = document.createElement('div'); e.className = 'toast rd-call wk-ready'; e.dataset.key = key; e.setAttribute('role', 'status');
    e.innerHTML = `<img src="${txt(r.best ? r.best.img : 'ikona-192.png')}" alt="" onerror="imgFallback(this)"><div><b>Týden ${r.n} je za námi</b><span>přehled je připravený</span></div><button type="button" class="btn btn-green" onclick="openWeek()">Ukázat</button><button type="button" class="rd-quiet" onclick="hideWeekReady()" aria-label="Teď ne" title="Teď ne, najdu ho ve Statistikách">×</button>`;
    if (bar) bar.replaceWith(e); else box.append(e);
}
function hideWeekReady() { state.weekNew = false; renderWeekReady(); }

// --- Okno s přehledem ---

const weekJobs = n => `${n}\u00A0${n === 1 ? 'zakázka' : n > 1 && n < 5 ? 'zakázky' : 'zakázek'}`;
const weekSign = (n, unit = '') => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toLocaleString('cs-CZ') + unit;
const weekKm = km => Math.round(km).toLocaleString('cs-CZ') + '\u00A0km';

function openWeek(i = getWeeks().length - 1) {
    const all = getWeeks(), r = all[i]; if (!r) return;
    if (i === all.length - 1) { state.weekNew = false; renderWeekReady(); }
    const old = all[i - 1], b = r.best, profit = getWeekProfit(r), was = (f, show) => old ? `<em>minule ${show(f(old))}</em>` : '';
    const face = (o, c, head, body) => `<div class="wk-card" style="--c:${c}"><img src="${txt(o.img)}" alt="" onerror="imgFallback(this)"><div><h3>${head}</h3>${body}</div></div>`;
    const onTime = b && (b.late ? `${b.n - b.late} včas` : b.n === 1 ? 'doručená včas' : 'všechny včas'), here = b && state.drivers.find(d => String(d.id) === String(b.id));
    const thanks = b && i === all.length - 1 && here ? `<button type="button" class="wk-thanks" onclick="thankWeekDriver()" ${r.thanked ? 'disabled' : ''}>${r.thanked ? 'Poděkováno ♥' : `Poděkovat <i>nálada +${WEEK_THANKS} %</i>`}</button>` : '';
    // Společná fotka patří k první tváři, ostatní mají svůj portrét a auto, které řídili
    const photo = !b ? '<img class="wk-photo" src="menu-pocitac.jpg" alt="Základna firmy v podvečer">' : b.img === PORTRAITS[0].img ? `<img class="wk-photo" src="ridic-tydne.jpg" alt="${txt(b.name)} u tahače">`
        : `<div class="wk-pair"><img src="${txt(b.img)}" alt="${txt(b.name)}" onerror="imgFallback(this)"><img src="${txt(getCarPhoto(b.car))}" alt="${txt(b.car || 'Auto')}" onerror="imgFallback(this)"></div>`;
    const cards = [b ? face(b, '#ff9a52', `${b.f ? 'Řidička' : 'Řidič'} týdne: ${txt(b.name)}`, `<p>${weekJobs(b.n)}, ${onTime}. Najeto ${weekKm(b.km)}.</p>${thanks}`) : '',
        r.tale ? face(r.tale, '#5fa8ff', 'Příhoda týdne', `<p>${txt(r.tale.text)}${r.tale.money ? ` <b>${weekSign(Math.round(r.tale.money), '\u00A0Kč')}</b>` : ''}</p>`)
            : r.far ? face(r.far, '#5fa8ff', 'Nejdelší cesta', `<p>${txt(r.far.name)}, ${txt(r.far.car)}: ${txt(r.far.to)}, ${weekKm(r.far.km)}.</p>`) : ''].filter(Boolean);
    const num = (name, value, c, prev) => `<div style="--c:${c}"><small>${name}</small><b>${value}</b>${prev}</div>`;
    showModal(`<div class="wk"><div class="wk-top">${photo}<div class="wk-title"><span>Týden ${r.n} · ${r.from === r.to ? 'den ' + r.to : `dny ${r.from}–${r.to}`}</span><h2>${txt(r.title)}</h2></div></div><div class="wk-body">
        <div class="wk-nums">${num('Tržby', kc(r.income), '#8be07a', was(o => o.income, kc))}${num('Zisk', weekSign(profit, '\u00A0Kč'), profit < 0 ? '#ffb38a' : '#8be07a', was(getWeekProfit, x => weekSign(x, '\u00A0Kč')))}${num('Zakázky', r.deliveries.toLocaleString('cs-CZ'), '#5fe0c8', was(o => o.deliveries, x => x.toLocaleString('cs-CZ')))}${num('Reputace', r.rep ? weekSign(r.rep) : 'beze změny', '#ffd66b', `<em>teď ${r.repNow}\u00A0%</em>`)}</div>
        <p class="wk-note">${r.costs ? `Provoz stál ${kc(r.costs)}: nafta, opravy, zboží, lidé a úroky.` : 'Provoz tentokrát nic nestál.'}${r.invest > 0 ? ` Do aut, budov a dalšího rozvoje šlo ${kc(r.invest)}.` : r.invest < 0 ? ` Prodej aut a vybavení přinesl ${kc(-r.invest)}.` : ''}${r.bank ? ` Půjčky, vklady a podíly (${weekSign(r.bank, '\u00A0Kč')}) se do zisku nepočítají.` : ''}${r.km ? ` Všechny stroje najely ${weekKm(r.km)}.` : ''}</p>
        ${r.pay ? `<details class="mz-last"><summary>Výplaty ${kc(r.pay.paid)}</summary>${renderSlip(r.pay)}</details>` : ''}
        ${cards.length ? `<div class="wk-cards">${cards.join('')}</div>` : ''}
        <div class="wk-end">${old ? `<button type="button" class="btn btn-dark" onclick="openWeek(${i - 1})">‹ Týden ${old.n}</button>` : ''}${all[i + 1] ? `<button type="button" class="btn btn-dark" onclick="openWeek(${i + 1})">Týden ${all[i + 1].n} ›</button>` : ''}<button type="button" class="btn btn-green" onclick="closeModal()">Pokračovat</button></div></div></div>`);
    const box = document.querySelector('.modal-box'); if (box) box.scrollTop = 0;
}
function thankWeekDriver() {
    const r = getWeeks()[getWeeks().length - 1], d = r && r.best && state.drivers.find(x => String(x.id) === String(r.best.id)); if (!d || r.thanked) return;
    r.thanked = true; d.morale = Math.min(100, numOr(d.morale, 100) + WEEK_THANKS);
    const b = document.querySelector('.wk-thanks'); if (b) { b.disabled = true; b.textContent = 'Poděkováno ♥'; }
    saveGame();
}

// --- Statistiky: jak se daří tenhle týden ---

function renderWeekNow() {
    const box = document.getElementById('week-now'); if (!box) return;
    const w = getWeek(), end = Math.ceil(state.day / 7) * 7, last = end - w.from < 2 ? end + 7 : end, b = getWeekBest(w), profit = Math.round(getWeekProfit(w)), n = getWeeks().length;
    const html = `<div><h3>Tenhle týden</h3><p>${w.from === state.day ? `Počítá se ode dneška, dne ${w.from}.` : `Počítá se od dne ${w.from}.`} Přehled přijde na konci dne ${last}.</p></div>
        <dl><div><dt>Tržby</dt><dd>${kc(numOr(w.income, 0))}</dd></div><div><dt>Zisk</dt><dd>${weekSign(profit, '\u00A0Kč')}</dd></div><div><dt>Zakázky</dt><dd>${Math.max(0, getDeliveries() - numOr(w.deliveries, 0))}</dd></div><div><dt>Nejvíc zakázek</dt><dd>${b ? `${txt(b.d.name)} (${b.x.n})` : 'zatím nikdo'}</dd></div></dl>
        ${n ? `<button type="button" class="btn btn-dark" onclick="openWeek()">Minulé týdny</button>` : ''}`;
    if (box.dataset.key !== html) { box.innerHTML = html; box.dataset.key = html; }
}
// Každou herní minutu: lišta se srovná se stavem hry a otevřené Statistiky dostanou nová čísla
function tickWeek() {
    getWeek(); renderWeekReady();
    const tab = document.getElementById('tab-stats'); if (tab && tab.classList.contains('active')) renderWeekNow();
}
