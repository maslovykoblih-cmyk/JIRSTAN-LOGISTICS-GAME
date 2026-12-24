// ============================================================
// OBCHOD ZE SKLADU: co se dnes vyplatí, která města něco shánějí a firmy, které si pro zboží přijedou samy
// Nákup, prodej a expedici dělá warehouse.js, ceny a sazby jsou v balance.js. Nic tu netlačí na čas: poptávka, kterou nikdo nesplní, jen zmizí.
// ============================================================

// n = název, koho = tvar do věty (shání koho, co), ceho = druhý pád (cena čeho)
const GOODS = {
    food: { n: 'Obilí', koho: 'obilí', ceho: 'obilí', icon: '🌾' },
    parts: { n: 'Ocel', koho: 'ocel', ceho: 'oceli', icon: '🔩' },
    electronics: { n: 'Elektronika', koho: 'elektroniku', ceho: 'elektroniky', icon: '💻' },
    fresh_food: { n: 'Čerstvé potraviny', koho: 'čerstvé potraviny', ceho: 'čerstvých potravin', icon: '🍎' }
};

function getTradeCities() { return Object.keys(CITIES).filter(c => c !== 'Zájezd' && !CITIES[c].isOverseas); }
function getStockTotal() { return Object.keys(GOODS).reduce((s, k) => s + numOr(state.warehouse.stock[k], 0), 0); }
function getHomePrice(item) { ensureCityPrices(); return state.cityPrices['Zájezd'][item]; }

// Kdo má prázdný sklad ze starší verze, dostane stejné první palety jako nová firma. Jen jednou.
function prepareTrade(ld) {
    const w = state.warehouse, old = ld.warehouse || {};
    if (!old.gift) {
        w.gift = true;
        if (getStockTotal() === 0) { w.stock.food = START_STOCK.food; w.stock.parts = START_STOCK.parts; }
    }
    refreshDemand();
}

// --- Města, která něco shánějí ---
function getDemand() {
    const w = state.warehouse;
    if (!Array.isArray(w.demand)) w.demand = [];
    if (w.demandDay === undefined) refreshDemand();
    return w.demand;
}
// Při prvním volání se seznam naplní celý, pak se každý den ozve nejvýš jedno nové město
function refreshDemand() {
    ensureCityPrices();
    const w = state.warehouse, any = l => l[Math.floor(Math.random() * l.length)], between = (a, b) => a + Math.random() * (b - a), km = c => getRouteKm('Zájezd', c);
    const load = Math.max(LOAD_PIECES.van, ...state.vehicles.filter(v => !isBranchVehicle(v)).map(getLoadPieces)), first = w.demandDay === undefined;
    w.demand = (Array.isArray(w.demand) ? w.demand : []).filter(d => d && CITIES[d.city] && GOODS[d.item] && d.qty > 0 && d.until >= state.day);
    for (let n = 0; n < (first ? DEMAND_COUNT : 1) && w.demand.length < DEMAND_COUNT; n++) {
        const free = getTradeCities().filter(c => !w.demand.some(d => d.city === c)), a = any(free), b = any(free), city = km(a) < km(b) ? a : b;
        const item = any(Object.keys(GOODS).filter(k => !w.demand.some(d => d.item === k))), price = Math.round(Math.max(state.marketPrices[item], getHomePrice(item)) * (1 + DEMAND_PREMIUM[item] * between(0.85, 1.15)));
        w.demand.push({ id: Date.now() + Math.floor(Math.random() * 1e6), city, item, qty: Math.max(3, Math.round(load * between(...DEMAND_LOADS) / 10)) * 10, price, until: state.day + Math.round(between(...DEMAND_DAYS)) });
    }
    w.demandDay = state.day;
    // První firma, která si pro zboží přijede, čeká hned na začátku a chce jen tolik, na kolik nová firma má
    w.b2bContracts = w.b2bContracts || [];
    if (first && !w.b2bContracts.length) w.b2bContracts.push({ id: 'b2b_prvni', company: 'FRESHFLOW', itemType: 'food', qty: 150, multiplier: B2B_BONUS, expiresDay: state.day + 7 });
}
// Zrušená jízda: zboží zpátky do regálu a město dál čeká
function returnGoods(job) {
    const w = state.warehouse; w.stock[job.commodityType] = numOr(w.stock[job.commodityType], 0) + job.qty;
    if (!job.demand || job.demand.until < state.day) return;
    const d = getDemand().find(x => String(x.id) === String(job.demand.id));
    if (d) d.qty += job.qty; else w.demand.push({ ...job.demand, qty: job.qty });
}

// --- Kolik která cesta vynese ---
// Auta, která můžou vyjet ze Zájezdu. Volná a větší jsou první.
function getTradeCars() {
    return state.vehicles.filter(v => !isBranchVehicle(v) && !(v.handlingUntil > getGameMinute())).map(v => ({ v, why: v.isBroken ? 'Je porouchané.' : v.type === 'semi' && !v.trailer ? 'Chybí mu návěs.' : '' })).sort((a, b) => !!a.why - !!b.why || !!a.v.job - !!b.v.job || getLoadPieces(b.v) - getLoadPieces(a.v));
}
function getTradeCar() { const c = getTradeCars().find(x => !x.why); return c ? c.v : null; }
function getTradePay(v, item, city, qty, demand) { return (demand ? demand.price : state.cityPrices[city][item]) * qty + getGoodsFreight(v.type, city, qty); }
// Nejlepší město pro dané zboží: nejvíc peněz navíc na hodinu jízdy
function getBestCity(item, v) {
    const type = v || { type: 'van', model: '' }, qty = getLoadPieces(type), home = getHomePrice(item);
    return getTradeCities().map(city => { const gain = getTradePay(type, item, city, qty) - home * qty; return { city, qty, gain, price: state.cityPrices[city][item], rate: gain / (getRouteKm('Zájezd', city) + 60) }; }).sort((a, b) => b.rate - a.rate)[0];
}

// --- Horní část záložky Velkosklad ---
function renderTradeToday() {
    const box = document.getElementById('warehouse-today'); if (!box) return;
    const car = getTradeCar(), stock = state.warehouse.stock, cash = state.money, free = Math.max(0, getWarehouseCapacity() - getStockTotal()), num = n => Math.round(n).toLocaleString('cs-CZ'), kc0 = n => num(n) + '\u00A0Kč';
    const buy = (k, n, text) => `<button class="btn btn-sm btn-dark" onclick="buyCommodity('${k}', ${n})" ${n < 1 || free < n || cash < n * getHomePrice(k) ? 'disabled' : ''}>${text || `Koupit ${n}`}</button>`;
    const best = Object.keys(GOODS).map(k => ({ k, ...getBestCity(k, car) })), top = [...best].sort((a, b) => b.gain - a.gain)[0], wish = getDemand().map(d => { const qty = car ? Math.min(d.qty, getLoadPieces(car)) : 0; return { d, qty, have: numOr(stock[d.item], 0), gain: car ? getTradePay(car, d.item, d.city, qty, d) - getHomePrice(d.item) * qty : 0 }; }).sort((a, b) => b.gain - a.gain);
    const cards = best.map(b => {
        const home = getHomePrice(b.k), level = home / COMMODITY_BASE[b.k], have = numOr(stock[b.k], 0), sell = Math.min(have, b.qty);
        return `<div class="trade-good"><h4>${GOODS[b.k].icon} ${GOODS[b.k].n}<b>${num(have)} ks</b></h4>
            <p>U nás ${kc0(home)}, ${level < 0.95 ? '<i class="good">dnes levně</i>' : level > 1.08 ? '<i class="low">dnes draze</i>' : 'obvyklá cena'}</p>
            <p>Nejlíp se vyplatí ${b.city}: ${kc0(b.price)}</p>
            <p>Plné auto (${b.qty} ks) vynese navíc <i class="good">${kc0(b.gain)}</i></p>
            <div class="trade-keys"><button class="btn btn-sm btn-green" onclick="openLoadCommodityModal('${b.k}')" ${have && car ? '' : 'disabled'}>Poslat auto</button>${buy(b.k, b.qty)}${buy(b.k, b.qty * 3)}<button class="btn btn-sm btn-dark" onclick="sellCommodity('${b.k}', ${sell})" ${sell ? '' : 'disabled'}>Prodat ${sell || ''}</button></div>
        </div>`;
    }).join('');
    const rows = wish.map(({ d, qty, have, gain }) => { const miss = Math.max(0, qty - have); return `<li><div><b>${d.city}</b> shání ${GOODS[d.item].icon} ${GOODS[d.item].koho}, ${d.qty} ks<span>Platí ${kc0(d.price)} za kus, u nás stojí ${kc0(getHomePrice(d.item))}. Počká do dne ${d.until}.${car ? ` ${car.model} odveze ${qty} ks a vynese navíc <i class="good">${kc0(gain)}</i>.` : ''}</span></div>
        ${!car ? '' : miss ? buy(d.item, miss, `Dokoupit ${miss} ks za ${kc0(miss * getHomePrice(d.item))}`) : `<button class="btn btn-sm btn-green" onclick="openLoadCommodityModal('${d.item}', '${d.id}')">Poslat auto</button>`}</li>`; }).join('');
    const firms = (state.warehouse.b2bContracts || []).filter(c => c.expiresDay >= state.day).map((c, idx) => { const have = numOr(stock[c.itemType], 0), miss = Math.max(0, c.qty - have), reward = Math.floor(c.qty * (state.marketPrices[c.itemType] || 0) * c.multiplier); return `<li><div><b>${c.company}</b> koupí ${GOODS[c.itemType].icon} ${GOODS[c.itemType].koho}, ${c.qty} ks<span>Zaplatí ${kc0(reward)} a odveze si je samo. Platí do dne ${c.expiresDay}. ${miss ? `Chybí ti ${miss} ks.` : 'Všechno máš.'}</span></div>
        ${miss ? buy(c.itemType, miss, `Dokoupit ${miss} ks za ${kc0(miss * getHomePrice(c.itemType))}`) : `<button class="btn btn-sm btn-green" onclick="fulfillB2BContract(${idx})">Předat zboží</button>`}</li>`; }).join('');
    box.innerHTML = `<p class="trade-tip">${!car ? 'Zboží vozí tvoje auta. Teď žádné nemůže vyjet: podívej se, jestli není v dílně nebo bez návěsu.' : wish[0] && wish[0].gain > 0 ? `💡 Dnes se nejvíc vyplatí zavézt ${GOODS[wish[0].d.item].koho} do města ${wish[0].d.city}. Vynese to navíc ${kc0(wish[0].gain)}.` : `💡 Dnes se nejvíc vyplatí zavézt ${GOODS[top.k].koho} do města ${top.city}.`}</p>
        <div class="trade-goods">${cards}</div>
        <div class="trade-lists"><section><h3>Města, která teď něco shánějí</h3><ul>${rows}</ul></section><section><h3>Firmy, které si přijedou samy</h3>${firms ? `<ul>${firms}</ul>` : '<p class="trade-note">Zrovna nikdo. Další firma se ozve do tří dnů.</p>'}</section></div>`;
}

// --- Okno: kam a kterým autem ---
function openLoadCommodityModal(item, demandId, city) {
    const stock = numOr(state.warehouse.stock[item], 0), wanted = getDemand().filter(d => d.item === item);
    if (stock <= 0) return notify('SKLAD', `${GOODS[item].n}: ve skladu teď nic není.`, 'warning');
    ensureCityPrices();
    const cities = getTradeCities().sort((a, b) => state.cityPrices[b][item] - state.cityPrices[a][item]), best = getBestCity(item, getTradeCar()).city, start = demandId || (wanted.find(d => d.city === city) || {}).id || (city ? '' : (wanted[0] || {}).id);
    const line = (value, text, on) => `<option value="${value}" ${on ? 'selected' : ''}>${text}</option>`, km = c => `${getRouteKm('Zájezd', c)} km`;
    showModal(`<div class="trade-send"><h2>${GOODS[item].icon} Poslat: ${GOODS[item].n}</h2><p>Ve skladu je ${stock} ks. Auto dostane za každý kus cenu v městě a k tomu dopravné.</p>
        <label for="modal-load-dest">Kam</label><select id="modal-load-dest">${wanted.length ? `<optgroup label="Shánějí to">${wanted.map(d => line('d:' + d.id, `${d.city}: ${d.price} Kč za kus, chce ${d.qty} ks, ${km(d.city)}`, String(d.id) === String(start))).join('')}</optgroup>` : ''}<optgroup label="Běžný prodej">${cities.map(c => line('c:' + c, `${c}: ${state.cityPrices[c][item]} Kč za kus, ${km(c)}`, !start && c === (city || best))).join('')}</optgroup></select>
        <div id="modal-load-cars"></div><button class="btn btn-dark" onclick="closeModal()">Zavřít</button></div>`);
    const select = document.getElementById('modal-load-dest'); select.onchange = () => drawTradeCars(item, select.value); drawTradeCars(item, select.value);
}
function drawTradeCars(item, to) {
    const demand = to.startsWith('d:') ? getDemand().find(d => String(d.id) === to.slice(2)) : null, city = demand ? demand.city : to.slice(2), stock = numOr(state.warehouse.stock[item], 0), home = getHomePrice(item);
    document.getElementById('modal-load-cars').innerHTML = getTradeCars().map(({ v, why }) => {
        const qty = Math.min(stock, getLoadPieces(v), demand ? demand.qty : Infinity), pay = getTradePay(v, item, city, qty, demand), d = state.drivers.find(x => String(x.id) === String(v.driverId));
        return `<div class="trade-car"><div><b>${v.model}</b><span>${why || `${d ? d.name : 'Řidič se přidělí sám'}, ${v.job ? `teď jede do ${v.job.dest}, pojede hned potom` : 'je volné'}`}</span></div>${why ? '' : `<div class="trade-pay">${pay.toLocaleString('cs-CZ')} Kč<span>navíc ${(pay - home * qty).toLocaleString('cs-CZ')} Kč</span></div><button class="btn btn-green btn-sm" onclick="dispatchCustomCommodity(${v.id}, '${item}', '${city}', ${qty}${demand ? `, '${demand.id}'` : ''})">Naložit ${qty} ks</button>`}</div>`;
    }).join('') || '<p>Zatím nemáš žádné auto. Koupíš ho v autosalonu.</p>';
}
