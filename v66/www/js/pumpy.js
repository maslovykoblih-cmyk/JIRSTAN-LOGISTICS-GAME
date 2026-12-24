// ============================================================
// BENZÍNKY VE 3D
// Záložka Benzínky: vzadu stanice v konkrétním městě, vpředu panel se seznamem stanic, detailem, stavbou a rozšířením.
// Kdo má seznam místo 3D nebo slabší zařízení, vidí dál původní karty (assets.js, stations.js).
// Ceny a pravidla jsou ve stations.js, assets.js a balance.js, tady se nic nepočítá jinak. Scénu kreslí pumpy3d.js, vzhled hala.css.
// ============================================================

// view = all (všechny stanice), city (jedna), new (výběr města), more (rozšíření); city = ukázané město, site = město na stavbu, more = které rozšíření
const pumps = addHall('gas', {
    box: 'pumpy-box', key: 'jirstan_pumpy', wait: 'Jedu na benzínku…', old: true, view: 'all', city: '', site: '', more: 'shop', seen: null,
    render: () => renderPumps(), click: clickPumps, back: backPumps, labels: () => getPumpTags(), fill: fillPumps, build: (T, host, o) => createPumpy3d(T, host, o), sign: () => pumps.place + '|' + getPumpCity(),
    onScene: n => { if (pumps.view === 'new') return; if (n in PUMP_MORE) showPumps('more', n); else if (getStations().length) showPumps('city', getPumpCity()); else showPumps('new'); }, leave: () => { pumps.seen = null; }
});

// have = kde je koupené, cost = cena, say = co dělá, gives = co přinese
const PUMP_MORE = {
    shop: { n: 'Obchod', have: 'hasShop', icon: 'krabice', c: '#ffd9a8', say: 'Kdo tankuje, ten i nakoupí.', gives: () => `Zisk z prodané nafty +${pct(GAS_INCOME.shop)}` },
    diner: { n: 'Motorest U Volantu', have: 'hasDiner', icon: 'talir', c: '#ffc0cc', say: 'Řidiči se mají kde najíst a odpočinout si.', gives: () => `+${kc(GAS_INCOME.diner)} denně. ${fxSentence(GAS_FX.diner)}` },
    bistro: { n: 'Bistro', have: 'hasBistro', icon: 'hrnek', c: '#bdeed6', say: 'Káva a něco dobrého pro řidiče i cestující.', gives: () => `+${kc(GAS_INCOME.bistro)} denně` }
};
const pumpNum = (n, d = 0) => n.toLocaleString('cs-CZ', { maximumFractionDigits: d }), pumpLitres = n => pumpNum(Math.floor(n)) + ' l';
const isPumpLow = s => s.fuel < STATION_TANK * STATION_RESERVE + 1;
const getPumpStation = () => getStations().find(s => s.city === pumps.city) || getStations()[0];
// Město, které je vidět ve 3D. Kdo ještě žádnou stanici nemá, vidí, jak by vypadala.
const getPumpCity = () => pumps.view === 'new' || !getPumpStation() ? pumps.site : getPumpStation().city;
const getPumpWord = n => n < 5 ? 'stanice' : 'stanic';

// --- Panel ---
function renderPumpList(list) {
    const gn = state.gasNetwork, refill = getRefillCost(), auto = gn.autoSupply !== false, cost = getGasLevelCost(gn.level);
    return `<h2>Benzínky</h2><p class="sv-sub">${list.length ? `${list.length} ${getPumpWord(list.length)} z ${STATION_MAX}, denně zhruba <b class="ok">+${kc(getGasIncome(gn))}</b>` : 'Zatím žádnou nemáš. Cizí auta ti na nich nechají zisk a tvoje tankují za nákupní cenu.'}</p><div class="sv-rows">
        ${list.map(s => garageRow('city-' + s.city, hallIcon('nafta'), isPumpLow(s) ? '#ffc0cc' : '#ffe08a', txt(s.city), s.sold === undefined ? 'právě otevřeno' : `včera prodáno ${pumpLitres(s.sold)}`, isPumpLow(s) ? 'dochází' : pct(s.fuel / STATION_TANK), isPumpLow(s) ? 'zle' : '')).join('')}
        ${gn.level < STATION_MAX ? garageRow('new', hallIcon('stavba'), '#bcdcff', list.length ? 'Postavit další stanici' : 'Postavit první stanici', 'vybereš město', kc(cost)) : ''}</div>
        <h3>Na každé stanici</h3><div class="sv-rows">${Object.entries(PUMP_MORE).map(([id, m]) => garageRow('more-' + id, hallIcon(m.icon), m.c, m.n, m.gives().split('. ')[0], gn[m.have] ? 'Máš' : kc(GAS_COST[id]), gn[m.have] ? 'ok' : '')).join('')}</div>
        ${list.length ? `<h3>Cisterny s naftou</h3><div class="sv-tabs" role="tablist"><button type="button" role="tab" aria-selected="${auto}" data-k="auto-1">Jezdí samy</button><button type="button" role="tab" aria-selected="${!auto}" data-k="auto-0">Jen na zavolání</button></div><div class="sv-keys">${refill > 0 ? `<button type="button" class="sv-side" data-k="refill" ${state.money < getWholesalePrice() ? 'disabled' : ''}>Doplnit všechny nádrže za ${kc(refill)}</button>` : hallDone('Všechny nádrže jsou plné')}</div>` : ''}`;
}
function renderPumpCity(s, list) {
    const need = getRefillCost([s]), step = list.length > 1 ? '<button type="button" class="ga-step" data-k="step--1" aria-label="Předchozí stanice"></button><button type="button" class="ga-step next" data-k="step-1" aria-label="Další stanice"></button>' : '';
    const line = (n, v, cls = '') => `<div><span>${n}</span><b class="${cls}">${v}</b></div>`;
    return `<div class="ga-top">${hallBack('Všechny benzínky')}${step}</div><h2>${txt(s.city)}</h2><p class="sv-sub">Cizí auta tu tankují za ${pumpNum(getPumpPrice(), 2)} Kč, tvoje za ${pumpNum(getWholesalePrice(), 2)} Kč za litr.</p>
        <div class="sv-bars one"><div><div>Nafta v nádrži<span class="cislo">${pumpLitres(s.fuel)}</span></div>${getRoad(s.fuel / STATION_TANK)}</div></div>
        <div class="sv-list pu-list">${line('Zisk za běžný den', '+' + kc(getStationDemand(s.city) * getStationMargin() * (state.gasNetwork.hasShop ? 1 + GAS_INCOME.shop : 1)), 'ok')}${line('Cizí auta včera', s.sold === undefined ? 'zatím nic' : pumpLitres(s.sold))}${line('Tvoje auta dnes', pumpLitres(numOr(s.own, 0)))}</div>
        <p class="sv-sub">${isPumpLow(s) ? '<b class="zle">Nafta dochází.</b> ' : ''}Posledních ${pct(STATION_RESERVE)} nádrže zůstává jen pro tvoje auta.</p>
        <div class="sv-keys">${need > 0 && STATION_TANK - s.fuel >= 1 ? `<button type="button" class="${isPumpLow(s) ? 'sv-main' : 'sv-side'}" data-k="refill-one" ${state.money < getWholesalePrice() ? 'disabled' : ''}>Zavolat cisternu za ${kc(need)}</button>` : hallDone('Nádrž je plná')}</div>`;
}
function renderPumpNew() {
    const cost = getGasLevelCost(state.gasNetwork.level), margin = getStationMargin(), poor = cost - state.money, first = STATION_TANK * getWholesalePrice();
    return `${hallBack('Všechny benzínky')}<h2>Kde ji postavíš?</h2><p class="sv-sub">Stavba stojí ${kc(cost)}, první cisterna až ${kc(first)}. Tvoje auta tu natankují pokaždé, když do města něco přivezou.</p>
        <div class="sv-rows" role="radiogroup" aria-label="Město">${getFreeStationCities().map(c => { const own = getHeadingCount(c); return garageRow('site-' + c, hallIcon('misto'), '#bcdcff', c, own ? `míří sem tvoje zakázky: ${own}` : CITIES[c].isPort ? 'přístav, hodně aut' : CITIES[c].isAirport ? 'letiště, hodně aut' : 'klidnější provoz', `+${kc(getStationDemand(c) * margin)}/den`, 'ok', `role="radio" aria-checked="${c === pumps.site}"`); }).join('')}</div>
        <div class="sv-keys sk-down"><button type="button" class="sv-main" data-k="build" ${poor > 0 ? 'disabled' : ''}>${poor > 0 ? `Chybí ${kc(poor)}` : `Postavit, ${txt(pumps.site)}`}</button></div>`;
}
function renderPumpMore() {
    const m = PUMP_MORE[pumps.more], cost = GAS_COST[pumps.more], none = !getStations().length, poor = cost - state.money;
    return `${hallBack('Všechny benzínky')}<h2>${m.n}</h2><p class="sv-sub">${m.say} Koupíš jednou a stojí na všech stanicích, i na těch budoucích.</p><div class="sv-say">${m.gives()}</div>
        <div class="sv-keys">${state.gasNetwork[m.have] ? hallDone('Stojí na všech stanicích') : `<button type="button" class="sv-main" data-k="buy" ${none || poor > 0 ? 'disabled' : ''}>${none ? 'Nejdřív postav stanici' : poor > 0 ? `Chybí ${kc(poor)}` : `Postavit za ${kc(cost)}`}</button>`}</div>`;
}
function renderPumps() {
    if (getActiveTab() !== 'gas') return; const flat = isHallFlat(pumps); document.getElementById('tab-gas').classList.toggle('hall', !flat); if (flat) return drawHall(pumps);
    const list = getStations(), free = getFreeStationCities(); if (!free.includes(pumps.site)) pumps.site = free[0]; if (pumps.view === 'new' && state.gasNetwork.level >= STATION_MAX || pumps.view === 'city' && !list.length) pumps.view = 'all';
    pumps.money = state.money; pumps.place = pumps.view === 'more' ? pumps.more : pumps.view === 'city' ? 'pump' : 'all';
    putHallPanel(pumps, pumps.view === 'city' ? renderPumpCity(getPumpStation(), list) : pumps.view === 'new' ? renderPumpNew() : pumps.view === 'more' ? renderPumpMore() : renderPumpList(list)); drawHall(pumps);
}

// --- Scéna a štítky ---
function fillPumps(now) {
    if (!isHallOn(pumps)) return; const gn = state.gasNetwork, name = getPumpCity(), s = getStation(name), fuel = s ? s.fuel : 0, old = pumps.seen;
    // Auta firmy, která ve městě stojí nebo tam míří, jsou vidět u pump
    const own = s ? state.vehicles.filter(v => v.loc === name && !v.job || v.job && v.job.dest === name).slice(0, 3).map(v => ({ type: v.type, model: v.model, color: v.color || '', trailer: '' })) : [];
    if (s && old && old.city === name && fuel - old.fuel > STATION_TANK * 0.05) pumps.hall.fuelTruck(); pumps.seen = { city: name, fuel };
    const has = id => !!gn[PUMP_MORE[id].have] || pumps.view === 'more' && pumps.more === id; // otevřené rozšíření se ukáže, ještě než se koupí
    pumps.hall.show({ city: { name, kind: getMapTown(name)[1], price: getPumpPrice().toLocaleString('cs-CZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }, fill: fuel / STATION_TANK, shop: has('shop'), diner: has('diner'), bistro: has('bistro'), own }, now);
}
function getPumpTags() {
    const gn = state.gasNetwork, s = getStation(getPumpCity()), out = [], spots = { shop: [2.5, 5.2, -9], diner: [15.5, 6.6, -6], bistro: [-16, 5.2, -6] };
    if (pumps.view === 'new') return [hallTag('all', [-1, 7.4, 8], 'misto', `${txt(pumps.site)}<small>takhle bude vypadat</small>`, null, { c: '#bcdcff' })];
    if (pumps.view === 'more') return gn[PUMP_MORE[pumps.more].have] ? [] : [hallTag('all', spots[pumps.more], 'stavba', `${PUMP_MORE[pumps.more].n}<small>takhle bude vypadat</small>`, null, { c: PUMP_MORE[pumps.more].c })];
    if (s) out.push(hallTag('all', [-4, -0.7, 21], 'nafta', `${pumpLitres(s.fuel)}<small>z ${pumpLitres(STATION_TANK)}</small>`, pumps.view === 'all' ? () => showPumps('city', s.city) : null, { cls: isPumpLow(s) ? 'zle' : '', c: isPumpLow(s) ? '' : '#ffe08a' }));
    else out.push(hallTag('all', [-1, 7.4, 8], 'stavba', `Tady může stát tvoje první<small>${kc(getGasLevelCost(gn.level))}</small>`, () => showPumps('new'), { c: '#bcdcff' }));
    if (pumps.view === 'all') for (const id in PUMP_MORE) { const m = PUMP_MORE[id]; if (!gn[m.have]) out.push(hallTag('all', spots[id], m.icon, `${m.n}<small>${kc(GAS_COST[id])}</small>`, () => showPumps('more', id), { c: m.c })); }
    return out;
}

// --- Klepnutí ---
function showPumps(view, id) { pumps.view = view; if (view === 'city') pumps.city = id; if (view === 'more') pumps.more = id; renderPumps(); if (!isHallFlat(pumps)) getHallPanel(pumps).scrollTop = 0; }
function backPumps() {
    if (pumps.view === 'all') return; const k = { city: 'city-' + pumps.city, more: 'more-' + pumps.more, new: 'new' }[pumps.view]; showPumps('all'); const b = getHallKey(pumps, k); if (b) { b.scrollIntoView({ block: 'nearest', behavior: 'instant' }); b.focus({ preventScroll: true, focusVisible: false }); }
}
function clickPumps(k) {
    const i = k.indexOf('-'), a = i < 0 ? k : k.slice(0, i), id = i < 0 ? '' : k.slice(i + 1), gn = state.gasNetwork;
    if (k === 'new' || a === 'city' || a === 'more') return showPumps(a, id);
    if (a === 'step') { const list = getStations(), at = list.indexOf(getPumpStation()); pumps.city = list[(at + Number(id) + list.length) % list.length].city; return renderPumps(); }
    if (a === 'site') { pumps.site = id; return renderPumps(); }
    if (a === 'auto') { if ((gn.autoSupply !== false) !== (id === '1')) toggleAutoSupply(); return; }
    if (k === 'refill') return refillStations(); if (k === 'refill-one') return refillStations(getPumpStation().city);
    if (k === 'build') { const n = gn.level, city = pumps.site; buyGasUpgrade('level', getGasLevelCost(n), city); if (gn.level > n) showPumps('city', city); return; }
    if (k === 'buy' && !gn[PUMP_MORE[pumps.more].have]) buyGasUpgrade(pumps.more, GAS_COST[pumps.more]);
}
// Když se na otevřené stránce změní peníze, přepočítá se, na co je
{ const ui = window.updateUI; window.updateUI = function () { ui.apply(this, arguments); if (!window.__IS_SIMULATION__ && pumps.money !== state.money && document.getElementById('tab-gas').classList.contains('hall')) renderPumps(); }; }
