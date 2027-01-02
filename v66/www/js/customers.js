// ============================================================
// STÁLÍ ZÁKAZNÍCI: pět firem se jménem a náladou
// Kdo přijede včas a čistým autem, tomu zákazník příště zaplatí víc. Objednávka u něj počká, jak dlouho je potřeba, a nálada sama nikdy neklesá.
// Smlouvy se spokojenými zákazníky nabízí contracts.js, ceny počítá freight.js, čísla jsou v balance.js.
// ============================================================

// types = jaká auta u něj vozí, item = zboží, které kupuje i z našeho skladu, season = období, kdy má nejvíc práce.
// Nadšený zákazník něco přidá: rides jízdy za sebou, morale nálada řidiče, stock cena zboží, rep reputace. slow = volnější termín.
const CUSTOMERS = [
    { id: 'pekarna', n: 'Pekárna Kolářovi', i: '🥐', img: 'styl/pekarna.webp', c: '#ffd27a', types: ['van', 'solo'], cities: ['Kolín', 'Praha', 'Mladá Boleslav'], cargo: ['Čerstvé pečivo', 'Koláče na oslavu', 'Mouka v pytlích'], item: 'food', season: 'winter',
        t: 'Peče každou noc a ráno potřebuje auto.', s: 'V zimě peče cukroví a platí líp.', rides: 3, perk: 'Stálá trasa: tři jízdy za sebou a za poslední prémie' },
    { id: 'kvetiny', n: 'Květinářství Astra', i: '🌷', img: 'styl/kvetiny.webp', c: '#ff9fc4', types: ['van'], cities: ['Brno', 'Olomouc', 'Praha'], cargo: ['Řezané květiny', 'Svatební kytice', 'Květináče'], season: 'spring',
        t: 'Květiny mají rády čisté auto.', s: 'Na jaře má nejvíc práce a platí líp.', morale: 10, perk: 'Řidič dostane za každou jízdu kytku a má lepší náladu' },
    { id: 'stavba', n: 'Stavebniny Bouda', i: '🧱', img: 'styl/stavba.webp', c: '#ffb07a', types: ['solo', 'semi'], cities: ['Ústí nad Labem', 'Liberec', 'Drážďany'], cargo: ['Cihly na paletách', 'Pytle s cementem', 'Střešní tašky'], item: 'parts', season: 'summer', slow: 1.5,
        t: 'Vozí těžké palety, ale na termíny je hodný.', s: 'V létě se staví nejvíc a platí líp.', rides: 2, perk: 'Velká stavba: dvě jízdy za sebou a za druhou prémie' },
    { id: 'elektro', n: 'Elektro Jiskra', i: '💡', img: 'styl/elektro.webp', c: '#8fd3ff', types: ['van', 'solo'], cities: ['Hradec Králové', 'Ostrava', 'Bratislava'], cargo: ['Osvětlení do obchodu', 'Televize', 'Pračky a ledničky'], item: 'electronics', season: 'winter',
        t: 'Potřebuje mít zboží v regálech včas.', s: 'Před Vánoci prodává nejvíc a platí líp.', stock: 0.1, perk: 'Za elektroniku z tvého skladu dá ještě o desetinu víc' },
    { id: 'pivo', n: 'Pivovar Zlatý sud', i: '🍺', img: 'styl/pivo.webp', c: '#f2c14e', types: ['solo', 'semi'], cities: ['Plzeň', 'České Budějovice', 'Mnichov'], cargo: ['Sudy a přepravky', 'Slad v pytlích', 'Lahve na paletách'], item: 'food', season: 'summer',
        t: 'Rád by měl tvoji značku i na sudech.', s: 'V létě objednává nejvíc a platí líp.', rep: 2, perk: 'Tvoje značka na sudech: +2 reputace za každou jízdu' }
];
const MOODS = [{ n: 'Naštvaný', i: '😠' }, { n: 'Zkouší tě', i: '🤔' }, { n: 'Spokojený', i: '🙂' }, { n: 'Nadšený', i: '🤩' }]; // od kolika bodů a za kolik: MOOD_FROM a MOOD_PAY v balance.js

const getMoodLevel = mood => MOOD_FROM.reduce((level, from, i) => mood >= from ? i : level, 0);
const ridesText = n => n + (n === 1 ? ' jízda' : n < 5 ? ' jízdy' : ' jízd');

// Chybějící nebo poškozený záznam se doplní, stará hra tak dostane všech pět zákazníků naráz
function prepareCustomers() {
    if (!state.customers || typeof state.customers !== 'object' || Array.isArray(state.customers)) state.customers = {};
    CUSTOMERS.forEach(c => {
        const s = state.customers[c.id] = { mood: MOOD_START, rides: 0, next: 0, order: null, ...(state.customers[c.id] || {}) }, o = s.order;
        s.mood = Math.max(0, Math.min(100, numOr(s.mood, MOOD_START))); if (o && !(CITIES[o.dest] && RIDE_RATE[o.type] && o.pay > 0)) s.order = null;
    });
    customersDaily();
}
// Každé ráno: kdo nic nechce, objedná si znovu. Objednávka pro auto, které už firma nemá, se vymění.
function customersDaily() {
    CUSTOMERS.forEach(c => { const s = state.customers[c.id]; if (getCustomerRides(c.id).length) return; if (s.order ? !getCustomerTypes(c).includes(s.order.type) : numOr(s.next, 0) <= state.day) s.order = makeOrder(c, s); });
    renderCustomers();
}
function getCustomerTypes(c) { return c.types.filter(t => state.vehicles.some(v => v.type === t && !isBranchVehicle(v))); }
function getCustomerName(job) { const c = job.customerId && CUSTOMERS.find(x => x.id === job.customerId); return c ? c.n + ': ' : ''; } // na začátek popisu nákladu
function getCustomerRides(id) { return getRides(j => j.customerId === id); }

// Dopravné za zboží z našeho skladu, i tady stálí zákazníci připlatí za spolehlivost
const getOrderFreight = o => Math.round(getGoodsFreight(o.type, o.dest, o.qty) * (1 + (o.customerId ? getWayFx('jizdy', 'pay') : 0)));
function makeOrder(c, s) {
    const own = getCustomerTypes(c); if (!own.length) return null;
    ensureCityPrices();
    const type = pickOne(own), dest = pickOne(c.cities), dist = getRouteKm('Jirstanov', dest), level = getMoodLevel(s.mood), happy = level === 3, why = [], o = { id: newRideId(), customerId: c.id, type, dest, dist, reqLic: null, why };
    if (c.slow) o.slow = c.slow;
    if (c.item && level && Math.random() < CUSTOMER_STOCK) { // chce zboží z našeho skladu, cena za kus je domluvená
        o.item = c.item; o.cargo = GOODS[c.item].n; o.qty = Math.max(1, Math.round(LOAD_PIECES[type] * (0.6 + Math.random() * 0.4) / 10)) * 10;
        o.unitPrice = Math.round(Math.max(state.marketPrices[c.item], getHomePrice(c.item)) * (1 + DEMAND_PREMIUM[c.item] * CUSTOMER_GOODS * MOOD_PAY[level]) * (happy && c.stock ? 1 + c.stock : 1));
        o.pay = o.unitPrice * o.qty + getOrderFreight(o); if (getWayFx('jizdy', 'pay')) why.push(['spoleh', getWayFx('jizdy', 'pay')]); return o;
    }
    let pay = getRidePay(type, dist); const add = (key, part) => { if (part) { pay *= 1 + part; why.push([key, part]); } };
    add(level ? 'mood' : 'sorry', MOOD_PAY[level] - 1); if (level) add('spoleh', getWayFx('jizdy', 'pay')); // za spolehlivost (povest-cesty.js)
    if (level && getSeason().id === c.season) add('season', CUSTOMER_SEASON);
    o.cargo = pickOne(c.cargo); o.pay = priceRide(pay, type, dist, o.cargo, dest, why); if (happy && c.rides) o.series = c.rides; return o;
}
// Objednávky, pro které ještě nikdo nejede
function getOpenOrders() { return CUSTOMERS.map(c => state.customers && state.customers[c.id] && state.customers[c.id].order).filter(o => o && !getCustomerRides(o.customerId).length); }

// Posune náladu a při změně stupně to klidně oznámí
function moveMood(id, points) {
    const c = CUSTOMERS.find(x => x.id === id), s = c && state.customers[id]; if (!s) return;
    const old = getMoodLevel(s.mood); s.mood = Math.max(0, Math.min(100, s.mood + points));
    const now = getMoodLevel(s.mood); if (now === old) return;
    const say = ['Usmíří se, když mu příště přijedeš včas.', 'Zkouší, jestli je na tebe spoleh.', `Za jízdy teď zaplatí o ${pct(MOOD_PAY[2] - 1, 0)} víc a může nabídnout smlouvu.`, `Za jízdy teď zaplatí o ${pct(MOOD_PAY[3] - 1, 0)} víc. ${c.perk}.`][now];
    notify('STÁLÝ ZÁKAZNÍK', `${c.i} ${c.n}: ${MOODS[now].i} ${MOODS[now].n}. ${say}`, now > old ? 'success' : 'info'); pushToTicker(`<b>${c.n}:</b> ${MOODS[now].n}. ${say}`, now > old ? 'success' : 'info');
}
// Auto dorazilo k zákazníkovi. Volá se, dokud ještě jízdu má u sebe.
function customerDelivered(v, job, late, dirty) {
    const c = CUSTOMERS.find(x => x.id === job.customerId), s = c && state.customers[c.id]; if (!s) return;
    const happy = getMoodLevel(s.mood) === 3, good = !late && !dirty; s.rides = numOr(s.rides, 0) + 1;
    if (good && happy) { const d = state.drivers.find(x => String(x.id) === String(v.driverId)); if (c.rep) addReputation(c.rep, 'spokojený stálý zákazník'); if (c.morale && d) d.morale = Math.min(100, numOr(d.morale, 100) + c.morale); }
    if (late) moveMood(c.id, MOOD_MOVE.late); else if (dirty) moveMood(c.id, MOOD_MOVE.dirty);
    else if (!getMoodLevel(s.mood)) moveMood(c.id, MOOD_MOVE.peace - s.mood); else moveMood(c.id, MOOD_MOVE.good + (numOr(v.cleanliness, 100) >= 80 ? MOOD_MOVE.clean : 0));
    if (getCustomerRides(c.id).length <= 1) { s.order = null; s.next = state.day + 1; } renderCustomers();
}
// Dispečer nejdřív obslouží stálé zákazníky a podepsané smlouvy, teprve potom burzu. Zboží z našeho skladu posílá jen hráč.
// Přání z Jirstanova vezme jen ten, komu hráč nechal i lepší zakázky.
function dispatchOwnRides(cars) {
    let n = 0;
    cars.filter(v => !v.newlyAssigned && numOr(v.cleanliness, 100) >= 50).forEach(v => {
        const o = [...getOpenOrders(), ...(getDispatcher().best ? getTownOrders() : []), ...getContractRides().filter(x => getOfferCars(x).includes(v))].map(x => getOfferFor(x, v)).find(x => x.type === v.type && !x.item && getEligibility(v, x).eligible); if (!o) return;
        const r = loadRide(v, o); v.newlyAssigned = true; n++; notify('CHYTRÝ DISPEČINK', `${v.model} pojede do ${r.first.dest}: ${r.ride.cargo}.`, 'info'); SysLog('DISPEČINK', `🤝 ${v.model}: ${r.ride.cargo} do ${r.ride.dest}.`);
    });
    if (n) renderCustomers(); return n;
}

// --- Záložka Zákazníci ---
function renderCustomers(again) {
    const mark = document.getElementById('customers-count'), wait = getOpenOrders().length; if (mark && (again || mark.textContent !== String(wait))) { mark.textContent = wait; mark.hidden = !wait; } // kolik objednávek čeká na auto
    const box = document.getElementById('customers-list'); if (!box || !document.getElementById('tab-customers').classList.contains('active')) return;
    const num = n => Math.floor(n).toLocaleString('cs-CZ') + '\u00A0Kč';
    const html = CUSTOMERS.map(c => {
        const s = state.customers[c.id], level = getMoodLevel(s.mood), o = s.order, rides = getCustomerRides(c.id), left = level < 3 && level ? Math.ceil((MOOD_FROM[level + 1] - s.mood) / (MOOD_MOVE.good + MOOD_MOVE.clean)) : 0, inSeason = getSeason().id === c.season;
        const pay = level === 0 ? 'Jedna jízda včas za poloviční cenu to spraví.' : level === 1 ? 'Platí běžnou cenu.' : `Platí o ${pct(MOOD_PAY[level] - 1, 0)} víc.`, next = left ? ` Ještě ${ridesText(left)} včas a čistým autem a nálada stoupne na ${MOODS[level + 1].n}.` : '';
        let what;
        if (rides.length) { const { v, j } = rides[0]; what = `<p class="cu-want">Na cestě: <b>${j.cargo}</b></p><p>${v.model} ${v.job === j ? `veze náklad do města ${j.dest}, má za sebou ${Math.floor(numOr(v.progress, 0))}\u00A0%` : `pojede do města ${j.dest}, až dokončí předchozí jízdu`}.${rides.length > 1 ? ` Potom ještě ${ridesText(rides.length - 1)}.` : ''}</p>`; }
        else if (o) {
            const block = getLoadBlock(o), miss = o.item ? o.qty - numOr(state.warehouse.stock[o.item], 0) : 0, cost = miss * getHomePrice(o.item || 'food'), room = getSkladSpace() >= miss;
            what = `<p class="cu-want">${o.item ? `Chce z tvého skladu: <b>${cs(o.qty)} ks ${GOODS[o.item].ceho}</b>` : `Chce odvézt: <b>${o.cargo}</b>`}</p><p>${o.dest}, ${cs(o.dist)} km. ${o.item ? `Dá ${num(o.unitPrice)} za kus, u nás stojí ${num(getHomePrice(o.item))}.` : ''}${o.series > 1 ? `${ridesText(o.series)} za sebou, za poslední navíc ${num(getSeriesBonus(o))}.` : ''}</p>${renderWhy(o)}${getBackNote(o.type, o.dest)}
                <div class="cu-do"><strong>+${num(o.pay)}</strong>${block ? `<button type="button" class="btn btn-dark" onclick="buyForOrder('${c.id}')" ${state.money < cost || !room ? 'disabled' : ''}>${room ? `Dokoupit ${cs(miss)} ks za ${num(cost)}` : 'Sklad je plný'}</button>` : `<button type="button" class="btn btn-gold" onclick="takeJobModal(${o.id})">Poslat auto</button>`}</div>`;
        }
        else if (!getCustomerTypes(c).length) what = `<p class="cu-want">Čeká, až budeš mít ${c.types.includes('van') ? 'dodávku' : 'sólo náklaďák nebo kamion'}.</p><div class="cu-do"><button type="button" class="btn btn-dark" onclick="openTab('dealer')">Do autosalonu</button></div>`;
        else what = '<p class="cu-want">Dnes má všechno, co potřebuje.</p><p>Zítra ráno pošle další objednávku.</p>';
        return `<section class="cu" style="--c:${c.c}"><header>${c.img ? `<img src="${c.img}" alt="" onerror="imgFallback(this)">` : `<i aria-hidden="true">${c.i}</i>`}<div><h3>${c.n}</h3><p>${inSeason ? c.s : c.t}</p></div></header>
            <div class="cu-mood"><b>${MOODS[level].i} ${MOODS[level].n}</b><span class="cu-bar" role="img" aria-label="Nálada ${Math.round(s.mood)} ze 100"><i style="width:${s.mood}%"></i></span><p>${pay}${next}</p>${level > 1 ? `<p class="cu-perk">${level === 3 ? `★ ${c.perk}` : `Až bude nadšený: ${c.perk[0].toLowerCase()}${c.perk.slice(1)}`}.</p>` : ''}</div>
            <div class="cu-order">${what}</div></section>`;
    }).join('');
    if (again || box.dataset.html !== html) { box.dataset.html = html; box.innerHTML = html; }
    renderContracts();
}
// Dokoupí do skladu jen to, co objednávce chybí
function buyForOrder(id) { const o = state.customers[id] && state.customers[id].order; if (!o || !o.item) return; const miss = o.qty - numOr(state.warehouse.stock[o.item], 0); if (miss > 0) buyCommodity(o.item, miss); renderCustomers(); }
