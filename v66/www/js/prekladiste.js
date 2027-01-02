// ============================================================
// PŘEKLADIŠTĚ: pronajatá hala v jiném městě
// Kamion do haly doveze velký náklad a dodávky, které tam mají domov, ho samy rozvezou po okolí. Dodávky v hale nezabírají místo v garáži.
// Bez překladiště se ve hře nic nemění. Zrušený pronájem vrátí dodávky domů, nic dalšího nestojí a nikdy se nedá pokazit.
// state.depots = { ok, list: [{ mesto, stupen: 1–3, stock, auto, runs, earned, day }] }, dodávka v hale má v.depot = město.
// Jízdy: depotLoad = město (velký náklad do haly), depotRun = město (rozvoz po okolí). Model na mapě je v prekladiste3d.js, klepání a popisek v map3d.js.
// ============================================================

const DEPOT_TOWNS = ['Brno', 'Plzeň', 'Ostrava', 'Vídeň', 'Drážďany', 'Bratislava'];
const DEPOT_SIZE = [null, { n: 'Malá rampa', cars: 2, stock: 12, cost: 400000, rent: 4000 }, { n: 'Hala', cars: 4, stock: 24, cost: 900000, rent: 9000 }, { n: 'Velká hala', cars: 8, stock: 48, cost: 1800000, rent: 18000 }];
const DEPOT_LOADS = { van: 2, solo: 4, semi: 8 }, DEPOT_PAY = 2, DEPOT_HAUL = 1.3, DEPOT_LOOP = 1.6, DEPOT_LOW = 5; // na kolik rozvozů vystačí náklad z jednoho auta, násobek běžné ceny za rozvoz a za náklad do haly, rozvoz je okruh delší než přímá cesta, kolik rozvozů na dodávku má být v zásobě
const DEPOT_CARGO = ['Balíky pro sousedy', 'Nábytek po kusech', 'Zboží do obchůdků', 'Květináče a hlína', 'Knihy a hračky', 'Kola a koloběžky z výprodeje'];
const DEPOT_BIG = ['Palety pro překladiště', 'Smíšený náklad', 'Velká zásilka balíků'];

// Srovná uložený stav, i starý nebo poškozený. Auto, jehož hala už není, má zase domov v Jirstanově.
function getDepots() {
    let d = state.depots; if (d && d.ok === 1 && Array.isArray(d.list)) return d.list;
    d = d && typeof d === 'object' ? d : {}; const seen = new Set(), num = x => Number.isFinite(x) ? Math.max(0, Math.floor(x)) : 0;
    const list = (Array.isArray(d.list) ? d.list : []).filter(x => x && DEPOT_TOWNS.includes(x.mesto) && CITIES[x.mesto] && !seen.has(x.mesto) && seen.add(x.mesto)).map(x => ({ mesto: x.mesto, stupen: Math.min(3, Math.max(1, num(x.stupen))), stock: num(x.stock), auto: x.auto !== false, runs: num(x.runs), earned: num(x.earned), day: num(x.day) }));
    (state.vehicles || []).forEach(v => { if (v.depot && !seen.has(v.depot)) delete v.depot; }); state.depots = { ok: 1, list }; return list;
}
const getDepot = city => getDepots().find(d => d.mesto === city);
const getDepotCars = city => state.vehicles.filter(v => v.depot === city);
const getDepotRent = () => state.depots ? getDepots().reduce((s, d) => s + DEPOT_SIZE[d.stupen].rent, 0) : 0; // denní nájem, platí se s ostatními náklady (balance.js)
const getDepotLoads = city => getRides(j => j.depotLoad === city);
const getDepotComing = city => getDepotLoads(city).reduce((s, x) => s + (DEPOT_LOADS[x.v.type] || 0), 0);
const getDepotRoom = d => DEPOT_SIZE[d.stupen].stock - d.stock - getDepotComing(d.mesto);
// Města za hranicemi se otevřou, až když aspoň jedna hala v Česku povyroste
const isDepotOpen = city => CZ_CITIES.includes(city) || getDepots().some(d => d.stupen > 1);
const isDepotFit = v => !v.job && !(v.queue || []).length && !v.isBroken && !v.moveTo && numOr(v.wear, 0) <= 80 && numOr(v.cond, 100) >= 30;
const getDepotVans = () => state.vehicles.filter(v => v.type === 'van' && !isBranchVehicle(v) && isDepotFit(v) && !inConvoy(v));
const getDepotNear = city => Object.keys(CITIES).filter(c => c !== city && c !== 'Jirstanov' && !CITIES[c].isOverseas && CITIES[c].region !== 'USA').sort((a, b) => getRouteKm(city, a) - getRouteKm(city, b)).slice(0, 4);

// --- Pronájem ---
function rentDepot(city) {
    if (getDepot(city) || !DEPOT_TOWNS.includes(city) || !isDepotOpen(city) || getLock('zalozky', 'depots')) return false; const s = DEPOT_SIZE[1];
    if (state.money < s.cost) { notify('PŘEKLADIŠTĚ', `Na první rampu potřebuješ ${kc(s.cost)}.`, 'warning'); return false; }
    addMoney(-s.cost, 'asset'); getDepots().push({ mesto: city, stupen: 1, stock: 4, auto: true, runs: 0, earned: 0, day: state.day });
    notify('PŘEKLADIŠTĚ', `${city}: rampa je tvoje. Pár balíků už na ní čeká, stačí tam poslat dodávku.`, 'gold'); pushToTicker(`<b>PŘEKLADIŠTĚ:</b> JIRSTAN má halu ve městě ${city}.`, 'gold'); return depotDone();
}
function growDepot(city) {
    const d = getDepot(city), s = d && DEPOT_SIZE[d.stupen + 1]; if (!s) return false; if (state.money < s.cost) { notify('PŘEKLADIŠTĚ', `Na větší halu potřebuješ ${kc(s.cost)}.`, 'warning'); return false; }
    addMoney(-s.cost, 'asset'); d.stupen++; notify('PŘEKLADIŠTĚ', `${city}: ${s.n.toLowerCase()} je hotová, vejde se do ní ${carsText(s.cars)}.`, 'gold'); return depotDone();
}
// Konec pronájmu: dodávky se vrátí domů, rozjeté jízdy v klidu dojedou
function closeDepot(city) {
    const d = getDepot(city); if (!d) return false; const cars = getDepotCars(city); cars.forEach(v => moveDepotCar(v, '')); state.depots.list = getDepots().filter(x => x !== d); depotView.drop = '';
    notify('PŘEKLADIŠTĚ', `${city}: pronájem skončil.${cars.length ? ` ${carsText(cars.length)} ${plural(cars.length, 'se vrací', 'se vracejí', 'se vrací')} do Jirstanova.` : ''}`, 'info'); return depotDone();
}
function depotDone() { saveGame(); updateUI(); renderDepots(); return true; }

// --- Domov dodávky ---
function moveDepotCar(v, city) {
    const from = getHomeCity(v); if (city) v.depot = city; else delete v.depot; delete v.stayHome;
    if (!v.job) { v.loc = getHomeCity(v); v.handlingUntil = getGameMinute() + Math.round(getRouteKm(from, v.loc)); } // stěhování trvá, jako by tam dojela prázdná
}
function sendToDepot(id, city) {
    const v = state.vehicles.find(x => String(x.id) === String(id)), d = getDepot(city); if (!v || !d || !getDepotVans().includes(v) || getDepotCars(city).length >= DEPOT_SIZE[d.stupen].cars) return false;
    if (getHomeFleetCount() <= 1) { notify('PŘEKLADIŠTĚ', 'Aspoň jedno auto musí zůstat v Jirstanově.', 'warning'); return false; }
    moveDepotCar(v, city); depotView.add = ''; return depotDone();
}
function backFromDepot(id) { const v = state.vehicles.find(x => String(x.id) === String(id)); if (!v || !v.depot) return false; moveDepotCar(v, ''); return depotDone(); }

// --- Jízdy ---
function getDepotRun(d, v) {
    const near = getDepotNear(d.mesto), dest = near[d.runs % near.length], dist = Math.round(getRouteKm(d.mesto, dest) * DEPOT_LOOP); d.runs++;
    return { id: newRideId(), depotRun: d.mesto, type: 'van', from: d.mesto, dest, dist, cargo: DEPOT_CARGO[d.runs % DEPOT_CARGO.length], reqLic: null, pay: Math.floor(getRidePay('van', dist) * DEPOT_PAY + getFuelExtra('van', dist)) };
}
function getDepotRide(v, from, to) { const dist = getRouteKm(from, to); return { id: newRideId(), depotLoad: to, type: v.type, from, dest: to, dist, cargo: DEPOT_BIG[Math.floor(rollDay('hala' + to + v.id) * DEPOT_BIG.length)], reqLic: null, pay: Math.floor(getRidePay(v.type, dist) * DEPOT_HAUL + getFuelExtra(v.type, dist)) }; }
// Auto, které může hned odvézt velký náklad. Největší má přednost.
const getDepotTruck = (small = true) => state.vehicles.filter(v => canConvoy(v) && isDepotFit(v) && !v.stayHome && !isCourseBooked(getDepotDriver(v)) && !inConvoy(v) && !(v.handlingUntil > getGameMinute()) && v.loc === 'Jirstanov' && (small || v.type !== 'van')).sort((a, b) => DEPOT_LOADS[b.type] - DEPOT_LOADS[a.type])[0];
// Jedna cesta může zajet do víc hal za sebou
function supplyDepots(cities, small = true, quiet = false) {
    const v = getDepotTruck(small), list = cities.filter(c => getDepot(c) && getDepotRoom(getDepot(c)) > 0); if (!v || !list.length) return false; let at = 'Jirstanov'; v.queue = [];
    list.forEach((c, i) => { const r = getDepotRide(v, at, c); if (i) v.queue.push(r); else { v.job = r; v.progress = 0; } at = c; });
    if (!quiet) notify('PŘEKLADIŠTĚ', `${v.model} veze náklad: ${list.join(', ')}.${getRideButton(v)}`, 'success'); renderOverview(); depotDone(); return true;
}
// Když jsou všechny kamiony na cestě, dostane ten s nejkratší frontou náklad do haly hned za rozjetou jízdu. Dvojici tam a zpátky nerozdělí.
function queueDepotLoad(city) {
    const v = state.vehicles.filter(x => x.job && x.type !== 'van' && canConvoy(x) && !x.stayHome && !isCourseBooked(getDepotDriver(x)) && !inConvoy(x) && x.autoDispatch !== false && !getRides(j => j.depotLoad).some(q => q.v === x)).sort((a, b) => DEPOT_LOADS[b.type] - DEPOT_LOADS[a.type] || (a.queue || []).length - (b.queue || []).length)[0]; if (!v) return false;
    v.queue = v.queue || []; let i = 0; while (i < v.queue.length && v.queue[i].from) i++; const ride = getDepotRide(v, 'Jirstanov', city); delete ride.from; v.queue.splice(i, 0, ride); return true;
}
function depotDelivered(v, job, pay) {
    const d = getDepot(job.depotLoad || job.depotRun); if (!d) return;
    if (job.depotLoad) { d.stock = Math.min(DEPOT_SIZE[d.stupen].stock, d.stock + (DEPOT_LOADS[v.type] || 0)); notify('PŘEKLADIŠTĚ', `${d.mesto}: ${v.model} dovezl náklad.`, 'success'); } else d.earned += Math.max(0, Math.floor(numOr(pay, 0)));
    renderDepots();
}
// Zrušený rozvoz vrátí balíky do haly (releaseRide ve freight.js)
function releaseDepotRide(j) { const d = j.depotRun && getDepot(j.depotRun); if (d) d.stock++; return true; }
// Každou čtvrthodinu (engine.js): dodávky si naloží a hale, která má málo, se objedná náklad
function depotTick() {
    if (!state.depots || state.minute % 15 || !getDepots().length) return; const now = getGameMinute(); let moved = false;
    for (const d of getDepots()) {
        const cars = getDepotCars(d.mesto);
        for (const v of cars) { if (d.stock < 1 || !isDepotFit(v) || v.handlingUntil > now) continue; const p = getDepotDriver(v); if (!p || isCourseBooked(p) || p.restUntil > now || p.energy < 20) continue; d.stock--; v.loc = d.mesto; v.job = getDepotRun(d, v); v.progress = 0; moved = true; }
        if (d.auto && cars.length && d.stock + getDepotComing(d.mesto) < cars.length * DEPOT_LOW && getDepotRoom(d) > 0) supplyDepots([d.mesto], false, true) || queueDepotLoad(d.mesto);
    }
    if (moved) renderDepots();
}
const getDepotDriver = v => state.drivers.find(x => String(x.id) === String(v.driverId));

// --- Stránka ---
const depotView = { add: '', drop: '' };
const loadsLeft = n => `${n} ${plural(n, 'rozvoz', 'rozvozy', 'rozvozů')}`;
function getDepotCarText(v, d) {
    const p = getDepotDriver(v), now = getGameMinute(); if (v.isBroken) return 'má poruchu'; if (v.job) return `rozváží do města ${v.job.dest}`; if (!p) return 'nemá řidiče'; if (v.handlingUntil > now) return 'je na cestě nebo vykládá'; if (!isDepotFit(v)) return 'potřebuje servis'; if (p.restUntil > now || p.energy < 20) return 'řidič odpočívá'; return d.stock ? 'za chvíli vyrazí' : 'čeká na náklad';
}
function getDepotCard(d) {
    const s = DEPOT_SIZE[d.stupen], up = DEPOT_SIZE[d.stupen + 1], cars = getDepotCars(d.mesto), coming = getDepotLoads(d.mesto).length, vans = getDepotVans(), free = s.cars - cars.length, car = (v, text, key, say) => `<li><img src="${txt(getCarImage(v))}" alt="" onerror="imgFallback(this)"><span><b>${txt(v.model)}</b><small>${text}</small></span><button type="button" data-pr="${key}" data-id="${txt(v.id)}" data-city="${d.mesto}">${say}</button></li>`;
    return `<section class="pr-hala"><header><h2>${d.mesto}</h2><p>${s.n}, nájem ${kc(s.rent)} denně. Rozvozy zatím vydělaly <b>${kc(d.earned)}</b>.</p></header>
        <div class="pr-zasoba"><p><b>V hale je náklad na ${loadsLeft(d.stock)}.</b>${coming ? ` Další už ${plural(coming, 'veze jedno auto', 'vezou auta', 'vezou auta')}.` : ''}</p><div class="pr-lista" role="img" aria-label="Zásoba ${d.stock} z ${s.stock}"><i style="width:${Math.min(100, d.stock / s.stock * 100)}%"></i></div>
            <div class="pr-do"><button type="button" class="btn btn-green" data-pr="load" data-city="${d.mesto}" ${getDepotTruck() && getDepotRoom(d) > 0 ? '' : 'disabled'}>Poslat náklad</button><button type="button" class="btn btn-dark" data-pr="auto" data-city="${d.mesto}" aria-pressed="${d.auto}">Kamiony vozí náklad samy: ${d.auto ? 'ano' : 'ne'}</button></div>${getDepotRoom(d) <= 0 ? '<p>Víc se sem zatím nevejde.</p>' : getDepotTruck() ? '' : '<p>Náklad pojede, až bude doma volné auto.</p>'}</div>
        <h3>Dodávky ${cars.length} z ${s.cars}</h3>${cars.length ? `<ul class="pr-auta">${cars.map(v => car(v, getDepotCarText(v, d), 'home', 'Domů')).join('')}</ul>` : '<p>Zatím tu žádná nemá domov.</p>'}
        ${free > 0 ? depotView.add === d.mesto ? vans.length ? `<ul class="pr-auta vyber">${vans.slice(0, 8).map(v => car(v, v.driverId ? 'volná v Jirstanově' : 'volná, bez řidiče', 'put', 'Poslat')).join('')}</ul>` : '<p>Volná dodávka teď doma není. Až se nějaká vrátí, půjde sem poslat.</p>' : `<button type="button" class="btn btn-dark" data-pr="add" data-city="${d.mesto}">Přidat dodávku</button>` : ''}
        <footer>${up ? `<button type="button" class="btn btn-dark" data-pr="grow" data-city="${d.mesto}" ${state.money >= up.cost ? '' : 'disabled'}>${up.n} pro ${carsText(up.cars)} za ${kc(up.cost)}</button>` : ''}${depotView.drop === d.mesto ? `<button type="button" class="btn btn-red" data-pr="close" data-city="${d.mesto}">Opravdu zrušit</button><button type="button" class="btn btn-dark" data-pr="keep">Nechat si ji</button>` : `<button type="button" class="pr-zrusit" data-pr="drop" data-city="${d.mesto}">Zrušit pronájem</button>`}</footer></section>`;
}
function getDepotsHtml() {
    const list = getDepots(), free = DEPOT_TOWNS.filter(c => !getDepot(c)), s = DEPOT_SIZE[1], low = list.filter(d => getDepotRoom(d) > 0);
    return `<header class="pr-hlava"><img src="styl/prekladiste.webp" alt=""><div><h1>Překladiště</h1><p>Kamion doveze velký náklad do haly a dodávky, které v ní mají domov, ho rozvezou po okolí. Doma v garáži místo nezabírají.</p>${low.length > 1 ? `<button type="button" class="btn btn-green" data-pr="tour" ${getDepotTruck() ? '' : 'disabled'}>Objet všechny haly jedním autem</button>` : ''}</div></header>
        ${list.length ? `<div class="pr-haly">${list.map(getDepotCard).join('')}</div>` : ''}
        ${free.length ? `<section class="pr-mesta"><h2>${list.length ? 'Další města' : 'Kde začneme?'}</h2><p>Malá rampa pro ${carsText(s.cars)} stojí ${kc(s.cost)} a potom ${kc(s.rent)} denně.</p><div>${free.map(c => { const on = isDepotOpen(c); return `<article><h3>${c}</h3><p>${on ? `${cs(getRouteKm('Jirstanov', c))} km z domova, rozváží se do měst ${getDepotNear(c).slice(0, 3).join(', ')}.` : 'Za hranice se pustíme, až bude jedna z českých hal větší.'}</p>${on ? `<button type="button" class="btn btn-green" data-pr="rent" data-city="${c}" ${state.money >= s.cost ? '' : 'disabled'}>Pronajmout</button>` : ''}</article>`; }).join('')}</div></section>` : ''}`;
}
function renderDepots() { const el = document.getElementById('depots-box'); if (el && getActiveTab() === 'depots') putTower(el, getDepotsHtml()); }
document.getElementById('depots-box').addEventListener('click', e => {
    const b = e.target.closest('[data-pr]'); if (!b || b.disabled) return; const city = b.dataset.city, id = b.dataset.id;
    ({ rent: () => rentDepot(city), grow: () => growDepot(city), load: () => supplyDepots([city]), tour: () => supplyDepots(getDepots().filter(d => getDepotRoom(d) > 0).map(d => d.mesto)), put: () => sendToDepot(id, city), home: () => backFromDepot(id), close: () => closeDepot(city),
        auto: () => { const d = getDepot(city); d.auto = !d.auto; depotDone(); }, add: () => { depotView.add = city; renderDepots(); }, drop: () => { depotView.drop = city; renderDepots(); }, keep: () => { depotView.drop = ''; renderDepots(); } })[b.dataset.pr]();
});
// Kdo zrovna je v hale, na kartu města v mapě (map3d.js)
function getDepotNote(city) { const d = state.depots && getDepot(city); if (!d) return ''; const cars = getDepotCars(city), here = cars.filter(v => !v.job).length; return `Tvoje překladiště: ${cars.length ? `${carsText(cars.length)}, v hale ${here}` : 'zatím bez dodávek'}, náklad na ${loadsLeft(d.stock)}.`; }
