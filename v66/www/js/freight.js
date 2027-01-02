// ============================================================
// CENA ZA PŘEPRAVU: s čím se dnes hýbe a proč. K tomu náklady na cestu zpátky.
// Naftu, cenu zboží a období připočítá už nabídka, hráč u ní vidí důvod. Čísla jsou v balance.js, zboží v trade.js.
// Náklad zpátky čeká v každém městě nejvýš jeden denně pro každý druh auta. Nikdo ho vzít nemusí.
// ============================================================

// Do které skupiny zboží náklad patří. U ostatních nákladů se s cenou zboží nic neděje.
const CARGO_GOODS = [
    ['food', /obilí|food|mléko|sýry|potravin|krmivo|řepa|brambor|mouka|pečivo|koláč|minerální voda|slad/i],
    ['parts', /ocel|parts|železo|železničn|desky|díl|součástk|pneumatik|turbín|vagón/i],
    ['electronics', /elektronik|electronics|čipy|televiz|pračky|servery|telefon|osvětlen/i],
    ['fresh_food', /ovoce|jablka|dýně|ryby|zmrzlin|nanuk|jogurt|pizza|čokolád|maso|banán|delikates/i]
];
function getCargoGoods(cargo) { const g = CARGO_GOODS.find(([, words]) => words.test(cargo || '')); return g ? g[0] : null; }

// Obvyklá odměna za cestu
function getRidePay(type, km) { const [base, rate] = RIDE_RATE[type] || RIDE_RATE.semi; return base + km * rate; }
// Rozdíl mezi dnešní a obvyklou cenou nafty platí zákazník. Lodě a letadla mají palivo v ceně.
function getFuelExtra(type, km) { return FUEL_USE[type] ? FUEL_USE[type] / 100 * km * (numOr(state.fuelPrice, FUEL_USUAL) - FUEL_USUAL) : 0; }
// Když je zboží ve městě dražší než obvykle, zaplatí tam líp i za dovoz. Celá procenta, ať sedí s tím, co hráč čte.
function getGoodsShift(item, city) {
    const p = state.cityPrices && state.cityPrices[city]; if (!item || !p || !(p[item] > 0)) return 0;
    return Math.round(Math.max(-GOODS_PASS_MAX, Math.min(GOODS_PASS_MAX, (p[item] / (COMMODITY_BASE[item] * getCityFactor(city, item)) - 1) * GOODS_PASS)) * 100) / 100 || 0;
}
// Dnešní cena a do why její důvody: [klíč, o jaký díl, zboží]
function priceRide(pay, type, km, cargo, dest, why) {
    const item = getCargoGoods(cargo), shift = getGoodsShift(item, dest), fuel = getFuelExtra(type, km);
    if (fuel) why.push(['fuel', fuel / pay]); if (shift) why.push(['goods', shift, item]);
    return Math.max(100, Math.floor(pay * (1 + shift) + fuel));
}

const WHY = { daily: ['denní zakázka'], spoleh: ['spolehlivost'], fuel: ['drahá nafta', 'levná nafta'], start: ['pomoc do začátku'], special: ['zvláštní zakázka'], lic: ['licence řidiče'], season: ['sezóna'], vip: ['VIP zákazník'], partner: ['partner firmy'], black: ['černý trh'], usa: ['americké ceny'], dump: ['', 'soupeř tam tlačí ceny dolů'], mood: ['spokojený zákazník'], sorry: ['', 'na usmířenou'], big: ['větší náklad'], known: ['dobrá pověst'] };
function getWhyList(o) {
    return (o.why || []).filter(([, p]) => Math.abs(p) >= 0.005).map(([key, p, item]) => {
        const name = key === 'goods' ? GOODS[item] && `${p > 0 ? 'vysoká' : 'nízká'} cena ${GOODS[item].ceho} v cíli` : WHY[key] && (p < 0 && WHY[key][1] || WHY[key][0]);
        return name ? { name, up: p > 0, text: `${name} ${p > 0 ? '+' : '−'}${Math.round(Math.abs(p) * 100)} %` } : null;
    }).filter(Boolean);
}
function renderWhy(o) { const list = getWhyList(o); return list.length ? `<div class="offer-why">Cena: ${list.map(w => `<i class="${w.up ? 'good' : 'low'}">${w.text}</i>`).join(', ')}</div>` : ''; }

// Řádek nad burzou: co dnes hýbe cenami
function renderFreightToday() {
    const box = document.getElementById('freight-today'); if (!box) return;
    const now = numOr(state.fuelPrice, FUEL_USUAL), diff = now - FUEL_USUAL, s = getSeason(), price = now.toLocaleString('cs-CZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' Kč';
    box.innerHTML = `<span>⛽ Nafta stojí ${price}, ${Math.abs(diff) < 1 ? 'to je obvyklá cena.' : diff > 0 ? 'to je víc než obvykle. Rozdíl doplácejí zákazníci.' : 'to je míň než obvykle. Zákazníci proto platí o něco míň.'}</span><span>${s.i} Teď se líp platí: ${s.goods.join(', ').toLowerCase()}.</span>`;
}

// --- Náklad na cestu zpátky ---
// Stejný den, město a druh auta dá vždycky stejný náklad, takže se nabídka při překreslení nemění
function rollDay(text) {
    let h = 2166136261; for (const ch of state.day + '|' + text) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0;
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}
function getBackKeys() { if (!state.backTaken || state.backTaken.day !== state.day) state.backTaken = { day: state.day, keys: [] }; return state.backTaken.keys; }
function getBackLoad(type, city) {
    const q = CITIES[city], key = city + '|' + type; if (!q || q.isOverseas || city === 'Jirstanov' || !LOAD_PIECES[type] || getBackKeys().includes(key) || rollDay('back|' + key) > BACK_CHANCE) return null;
    const goods = getCommonCargo(), cargo = goods[Math.floor(rollDay('cargo|' + key) * goods.length)], dist = getRouteKm(city, 'Jirstanov'), why = [];
    return { back: true, key, type, from: city, dest: 'Jirstanov', cargo, dist, reqLic: null, pay: priceRide(getRidePay(type, dist), type, dist, cargo, 'Jirstanov', why), why };
}
function wantsBack() { return state.takeBack !== false; }
function newRideId() { return Date.now() + 1000 + Math.floor(Math.random() * 1e9); }
// Přidá náklad zpátky hned za jízdu o (u jízd za sebou až za poslední). Vrací ho, nebo null.
function addBackRide(v, o) {
    if (!wantsBack() || !LOAD_PIECES[v.type] || isBranchVehicle(v) || o.region === 'usa' || o.back) return null;
    const all = [v.job, ...(v.queue = v.queue || [])]; let i = all.lastIndexOf(o); if (i < 0) return null;
    while (all[i + 1] && Math.floor(all[i + 1].id) === Math.floor(o.id)) i++;
    const next = all[i + 1]; if (next && next.from && next.from !== 'Jirstanov') return null; // auto odsud už něco veze
    const load = getBackLoad(v.type, o.dest); if (!load) return null;
    const { key, ...ride } = { ...load, id: newRideId() }; getBackKeys().push(key); v.queue.splice(i, 0, ride); return ride;
}
function getBackNote(type, city) { const b = getBackLoad(type, city); return b ? `<div class="offer-back">↩ Zpátky odsud: ${b.cargo}, +${b.pay.toLocaleString('cs-CZ')} Kč</div>` : ''; }
function renderBackPick() {
    return `<label class="back-pick"><input type="checkbox" ${wantsBack() ? 'checked' : ''} onchange="setTakeBack(this.checked)"><span><b>Brát náklady i na cestu zpátky</b><small>Když ve městě nějaký čeká, auto ho naloží a přiveze domů.</small></span></label>`;
}
function setTakeBack(on) { state.takeBack = !!on; saveGame(); }

// Zrušená jízda, která nepatří zpátky na burzu: náklad zpátky čeká dál ve městě, objednávka u zákazníka a jízda ve smlouvě se uvolní samy
function releaseRide(j) {
    if (j.isCustomCommodity) { returnGoods(j); return true; }
    if (j.back) { const keys = getBackKeys(), i = keys.indexOf(j.from + '|' + j.type); if (i >= 0) keys.splice(i, 1); return true; }
    if (j.depotRun || j.depotLoad) return releaseDepotRide(j);
    return !!(j.customerId || j.contractId || j.contractLead || j.convoy || j.town || j.townLead || j.townOrder || j.townOrderLead || j.fest || j.festLead);
}
// Auto se nečekaně vrátilo domů: jízdy, které měly začít v jiném městě, už nemá odkud odvézt
function dropFarRides(v) { while (v.queue && v.queue[0] && v.queue[0].from && v.queue[0].from !== 'Jirstanov') releaseRide(v.queue.shift()); }

// --- Jízdy mimo burzu: stálí zákazníci a smlouvy ---
function findOffer(id) { return state.offers.find(o => String(o.id) === String(id)) || getOpenOrders().find(o => String(o.id) === String(id)) || getContractRides().find(o => String(o.id) === String(id)) || getDailyOffers().find(o => String(o.id) === String(id)) || getTownRides().find(o => String(o.id) === String(id)) || getTownOrders().find(o => String(o.id) === String(id)) || getFestRides().find(o => String(o.id) === String(id)) || null; }
// Všechny jízdy, které auta, lodě a letadla vezou nebo mají ve frontě
function getRides(test) { return [...state.vehicles, ...state.ships, ...state.planes].flatMap(v => [v.job, ...(v.queue || [])].filter(j => j && test(j)).map(j => ({ v, j }))); }
// Smlouvu může vézt cokoli, cena se proto počítá až podle auta
function getOfferFor(o, v) {
    if (!o.any) return o;
    const sea = v.type === 'ship' || v.type === 'plane', dist = v.type === 'ship' ? Math.max(1200, o.dist) : v.type === 'plane' ? Math.max(1500, o.dist) : o.dist, why = [];
    const ride = { ...o, type: v.type, dist, why, pay: priceRide(getRidePay(v.type, dist), v.type, dist, o.cargo, o.dest, why) };
    if (o.lead) ride.lead = { ...o.lead, type: v.type, pay: Math.floor(getRidePay(v.type, o.lead.dist) + getFuelExtra(v.type, o.lead.dist)) };
    if (sea) delete ride.lead; return ride;
}
function getOfferCars(o) {
    if (!o.any) return o.type === 'ship' ? state.ships : o.type === 'plane' ? state.planes : state.vehicles;
    const q = CITIES[o.dest] || {}; return q.isOverseas ? [...(q.isPort ? state.ships : []), ...(q.isAirport ? state.planes : [])] : state.vehicles.filter(v => !isBranchVehicle(v));
}
// Proč jízda zrovna nejde naložit (prázdný text = jde)
function getLoadBlock(o) { const have = o.item ? numOr(state.warehouse.stock[o.item], 0) : 0; return o.item && have < o.qty ? `Ve skladu chybí ${cs(o.qty - have)} ks (${GOODS[o.item].n}).` : ''; }
// Naloží jízdu i s tím, co k ní patří: cesta pro náklad, další jízdy za sebou a náklad zpátky
function loadRide(v, offer) {
    let o = offer; const lead = offer.lead;
    if (o.customerId || o.contractId || o.daily || o.town || o.townOrder || o.fest) { // nabídka zůstává u zákazníka nebo ve smlouvě, auto dostane svůj opis
        o = { ...offer, id: newRideId() }; delete o.any; delete o.lead;
        if (o.item) { state.warehouse.stock[o.item] -= o.qty; countSent(o.item, o.qty, v); state.warehouse.sent = numOr(state.warehouse.sent, 0) + 1; Object.assign(o, { isCustomCommodity: true, isManualWarehouseJob: true, commodityType: o.item, freight: getOrderFreight(o), pay: 0, cargo: `Ze skladu: ${GOODS[o.item].n} (${cs(o.qty)} ks)` }); }
    }
    const first = lead ? { ...lead, id: newRideId() } : o; v.queue = v.queue || [];
    (lead ? [first, o] : [o]).forEach(r => { if (!v.job) { v.job = r; v.progress = 0; } else v.queue.push(r); });
    addSeriesRides(v, o); return { first, ride: o, now: v.job === first, back: addBackRide(v, o) };
}
