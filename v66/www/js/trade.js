// ============================================================
// OBCHOD ZE SKLADU: co se dnes vyplatí, která města něco shánějí a firmy, které si pro zboží přijedou samy
// Nákup, prodej a expedici dělá warehouse.js, ceny a sazby jsou v balance.js. Nic tu netlačí na čas: poptávka, kterou nikdo nesplní, jen zmizí.
// ============================================================

// n = název, koho = tvar do věty (shání koho, co), ceho = druhý pád (cena čeho)
const GOODS = {
    food: { n: 'Obilí', koho: 'obilí', ceho: 'obilí', icon: '🌾' },
    parts: { n: 'Ocel', koho: 'ocel', ceho: 'oceli', icon: '🔩' },
    electronics: { n: 'Elektronika', koho: 'elektroniku', ceho: 'elektroniky', icon: '💻' },
    fresh_food: { n: 'Čerstvé potraviny', koho: 'čerstvé potraviny', ceho: 'čerstvých potravin', icon: '🍎' },
    zahrada: { n: 'Zahrada', koho: 'zboží na zahradu', ceho: 'zboží na zahradu', icon: '🌷' }, // sezónní zboží, období má v SEASON_GOODS (balance.js)
    napoje: { n: 'Nápoje', koho: 'nápoje', ceho: 'nápojů', icon: '🥤' },
    skola: { n: 'Školní potřeby', koho: 'školní potřeby', ceho: 'školních potřeb', icon: '✏️' },
    hracky: { n: 'Hračky', koho: 'hračky', ceho: 'hraček', icon: '🧸' }
};

function getTradeCities() { return Object.keys(CITIES).filter(c => c !== 'Jirstanov' && !CITIES[c].isOverseas); }
function getStockTotal() { return Object.keys(GOODS).reduce((s, k) => s + numOr(state.warehouse.stock[k], 0), 0); }
function getHomePrice(item) { ensureCityPrices(); return state.cityPrices['Jirstanov'][item]; }

// Kdo má prázdný sklad ze starší verze, dostane stejné první palety jako nová firma. Jen jednou.
function prepareTrade(ld) {
    prepareWarehouse(); // police, skladník, razítka (sklad-provoz.js)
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
    const w = state.warehouse, any = l => l[Math.floor(Math.random() * l.length)], between = (a, b) => a + Math.random() * (b - a), km = c => getRouteKm('Jirstanov', c);
    const load = Math.max(LOAD_PIECES.van, ...state.vehicles.filter(v => !isBranchVehicle(v)).map(getLoadPieces)), first = w.demandDay === undefined;
    w.demand = (Array.isArray(w.demand) ? w.demand : []).filter(d => d && CITIES[d.city] && GOODS[d.item] && d.qty > 0 && d.until >= state.day);
    for (let n = 0; n < (first ? DEMAND_COUNT : 1) && w.demand.length < DEMAND_COUNT; n++) {
        const free = getTradeCities().filter(c => !w.demand.some(d => d.city === c)), a = any(free), b = any(free), city = km(a) < km(b) ? a : b;
        const item = any(Object.keys(GOODS).filter(k => (!SEASON_GOODS[k] || SEASON_GOODS[k] === getSeason().id) && !w.demand.some(d => d.item === k))), price = Math.round(Math.max(state.marketPrices[item], getHomePrice(item)) * (1 + DEMAND_PREMIUM[item] * between(0.85, 1.15)));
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
// Auta, která můžou vyjet z Jirstanova. Volná a větší jsou první.
function getTradeCars() {
    return state.vehicles.filter(v => !isBranchVehicle(v) && !(v.handlingUntil > getGameMinute())).map(v => ({ v, why: v.isBroken ? 'Je porouchané.' : v.type === 'semi' && !v.trailer ? 'Chybí mu návěs.' : '' })).sort((a, b) => !!a.why - !!b.why || !!a.v.job - !!b.v.job || getLoadPieces(b.v) - getLoadPieces(a.v));
}
function getTradeCar() { const c = getTradeCars().find(x => !x.why); return c ? c.v : null; }
function getTradePay(v, item, city, qty, demand) { return (demand ? demand.price : state.cityPrices[city][item]) * qty + getGoodsFreight(v.type, city, qty); }
// Nejlepší město pro dané zboží: nejvíc peněz navíc na hodinu jízdy
function getBestCity(item, v) {
    const type = v || { type: 'van', model: '' }, qty = getLoadPieces(type), home = getHomePrice(item);
    return getTradeCities().map(city => { const gain = getTradePay(type, item, city, qty) - home * qty; return { city, qty, gain, price: state.cityPrices[city][item], rate: gain / (getRouteKm('Jirstanov', city) + 60) }; }).sort((a, b) => b.rate - a.rate)[0];
}

// --- Okno: kam a kterým autem ---
function openLoadCommodityModal(item, demandId, city) {
    const stock = numOr(state.warehouse.stock[item], 0), wanted = getDemand().filter(d => d.item === item);
    if (stock <= 0) return notify('SKLAD', `${GOODS[item].n}: ve skladu teď nic není.`, 'warning');
    ensureCityPrices();
    const cities = getTradeCities().sort((a, b) => state.cityPrices[b][item] - state.cityPrices[a][item]), best = getBestCity(item, getTradeCar()).city, start = demandId || (wanted.find(d => d.city === city) || {}).id || (city ? '' : (wanted[0] || {}).id);
    const line = (value, text, on) => `<option value="${value}" ${on ? 'selected' : ''}>${text}</option>`, km = c => `${cs(getRouteKm('Jirstanov', c))} km`;
    showModal(`<div class="trade-send"><h2>${GOODS[item].icon} Poslat: ${GOODS[item].n}</h2><p>Ve skladu je ${cs(stock)} ks. Auto dostane za každý kus cenu v městě a k tomu dopravné.</p>
        <label for="modal-load-dest">Kam</label><select id="modal-load-dest">${wanted.length ? `<optgroup label="Shánějí to">${wanted.map(d => line('d:' + d.id, `${d.city}: ${cs(d.price)} Kč za kus, chce ${cs(d.qty)} ks, ${km(d.city)}`, String(d.id) === String(start))).join('')}</optgroup>` : ''}<optgroup label="Běžný prodej">${cities.map(c => line('c:' + c, `${c}: ${cs(state.cityPrices[c][item])} Kč za kus, ${km(c)}`, !start && c === (city || best))).join('')}</optgroup></select>
        <div id="modal-load-cars"></div><button class="btn btn-dark" onclick="closeModal()">Zavřít</button></div>`);
    const select = document.getElementById('modal-load-dest'); select.onchange = () => drawTradeCars(item, select.value); drawTradeCars(item, select.value);
}
function drawTradeCars(item, to) {
    const demand = to.startsWith('d:') ? getDemand().find(d => String(d.id) === to.slice(2)) : null, city = demand ? demand.city : to.slice(2), stock = numOr(state.warehouse.stock[item], 0), home = getHomePrice(item);
    document.getElementById('modal-load-cars').innerHTML = getTradeCars().map(({ v, why }) => {
        const qty = Math.min(stock, getLoadPieces(v), demand ? demand.qty : Infinity), pay = getTradePay(v, item, city, qty, demand), d = state.drivers.find(x => String(x.id) === String(v.driverId));
        return `<div class="trade-car"><div><b>${v.model}</b><span>${why || `${d ? d.name : 'Řidič se přidělí sám'}, ${v.job ? `teď jede do ${v.job.dest}, pojede hned potom` : 'je volné'}`}</span></div>${why ? '' : `<div class="trade-pay">${pay.toLocaleString('cs-CZ')} Kč<span>navíc ${(pay - home * qty).toLocaleString('cs-CZ')} Kč</span></div><button class="btn btn-green btn-sm" onclick="dispatchCustomCommodity(${v.id}, '${item}', '${city}', ${qty}${demand ? `, '${demand.id}'` : ''})">Naložit ${cs(qty)} ks</button>`}</div>`;
    }).join('') || '<p>Zatím nemáš žádné auto. Koupíš ho v autosalonu.</p>';
}
