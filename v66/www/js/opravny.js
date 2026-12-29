// ============================================================
// AUTOSERVIS PRO CIZÍ ZÁKAZNÍKY
// Přijede auto se závadou, hráč vybere díly a oprava běží v herním čase i bez něj. Peníze přijdou při předání, kdo nepředá, tomu zákazník zaplatí ráno sám.
// Čekání nikdy nic nestojí: kdo se nedočká, odjede a přijede jindy. Vlastní auta mají přednost, opraví se hned i při plném zvedáku.
// Stránku kreslí servis.js, čísla níže hlídá test tools/testy/servis.cjs: servis nesmí vydělat víc než jízdy.
// ============================================================

const SERVICE_FROM = 3; // od kterého dne jezdí první zákazníci
const SERVICE_RATE = { van: 900, solo: 1300, semi: 1800 }, SERVICE_MARGIN = 1.25, SERVICE_BEST = 1.4; // sazba za hodinu, přirážka na díly, kolikrát dražší jsou lepší díly
const SERVICE_COST = { pit: 450000, lift: 600000 }, SERVICE_WAIT = 4; // brzdová stolice, zvedák pro nákladní auta, kolik aut se vejde na parkoviště
const SERVICE_MOOD = [2, 6], SERVICE_REP = 1; // o kolik potěší stálého zákazníka běžné a lepší díly, co udělají lepší díly s pověstí u ostatních
const SERVICE_SLOTS = { small: [8, 13], big: [9, 15], pit: [11] }; // hodiny, kdy může někdo přijet: dodávky, velká auta se zvedákem, brzdy se stolicí
const SERVICE_SCALE = { van: [1, 1], solo: [1.3, 2], semi: [1.5, 2.6] }; // kolikrát delší práce a dražší díly
// h = hodiny práce, d = díly u dodávky, spot = kde je závada na autě (pořadí jako PART_SPOTS v servis.js), brake = práce na brzdách
const SERVICE_FAULTS = [
    { id: 'brzdy', n: 'Brzdy vpředu', say: 'Při brzdění to píská.', h: 4, d: 4800, spot: 3, brake: 1 },
    { id: 'olej', n: 'Výměna oleje a filtrů', say: 'Svítí mi kontrolka oleje.', h: 2, d: 1400, spot: 0 },
    { id: 'spojka', n: 'Spojka', say: 'Nejde mi tam zařadit trojka.', h: 5, d: 7500, spot: 0 },
    { id: 'baterie', n: 'Baterie', say: 'Ráno skoro nenastartoval.', h: 1, d: 3200, spot: 0 },
    { id: 'gumy', n: 'Pneumatiky a vyvážení', say: 'Volant se mi třese v rukou.', h: 2, d: 6800, spot: 3 },
    { id: 'chladic', n: 'Chladič', say: 'Pod autem mi zůstává louže.', h: 3, d: 5200, spot: 0 },
    { id: 'topeni', n: 'Topení v kabině', say: 'V kabině je zima jako venku.', h: 2, d: 2600, spot: 2 },
    { id: 'tlumice', n: 'Tlumiče', say: 'Na každém hrbolu to bouchne.', h: 3, d: 5600, spot: 3 },
    { id: 'kotouce', n: 'Brzdové kotouče', say: 'Když brzdím, celé auto se chvěje.', h: 5, d: 8200, spot: 3, brake: 1 }
];
// Kdo jezdí kromě stálých zákazníků: jméno, nápis na autě, barva nápisu, jaká auta
const SERVICE_GUESTS = [
    { n: 'Truhlářství Dub', sign: 'TRUHLÁŘSTVÍ DUB', c: '#e8c48f', types: ['van'] }, { n: 'Instalace Kapka', sign: 'KAPKA', c: '#a9dcff', types: ['van'] }, { n: 'Zámečnictví Klíček', sign: 'KLÍČEK', c: '#ffe08a', types: ['van'] },
    { n: 'Ovoce Zelenka', sign: 'OVOCE ZELENKA', c: '#bfe8a0', types: ['van', 'solo'] }, { n: 'Stěhování Rychlík', sign: 'STĚHOVÁNÍ RYCHLÍK', c: '#ffc2a8', types: ['solo'] }, { n: 'Kamenictví Skála', sign: 'SKÁLA', c: '#d5d8e2', types: ['solo', 'semi'] },
    { n: 'Autodoprava Vávra', sign: 'VÁVRA', c: '#cdbcff', types: ['semi'] }, { n: 'Pila Smrček', sign: 'PILA SMRČEK', c: '#b9dfb0', types: ['semi', 'solo'] }
];

// Chybějící nebo poškozený záznam se doplní, stará hra tak začne s prázdným parkovištěm
function prepareService() {
    const s = state.service && typeof state.service === 'object' && !Array.isArray(state.service) ? state.service : {};
    const jobs = (Array.isArray(s.jobs) ? s.jobs : []).filter(j => j && SERVICE_RATE[j.type] && getServiceFault(j) && ['wait', 'work', 'done'].includes(j.st));
    jobs.forEach(j => { j.left = Math.max(0, numOr(j.left, 0)); j.until = numOr(j.until, numOr(state.day, 1) + 1); });
    state.service = { ...s, jobs, n: numOr(s.n, 0), first: numOr(s.first, 1), lift: !!s.lift, pit: !!s.pit, done: numOr(s.done, 0), earned: numOr(s.earned, 0) };
    jobs.forEach(checkServiceWork);
    jobs.forEach(j => { if (j.st === 'wait') return; if (!(j.pay > 0)) j.pay = getServicePay(j); if (!(j.hours > 0)) j.hours = getServiceHours(j); j.cost = numOr(j.cost, 0); j.bay = SERVIS_BAYS[j.bay] ? j.bay : j.type === 'van' ? 'van' : 'truck'; });
}
const getServiceFault = j => SERVICE_FAULTS.find(f => f.id === j.fault);
const getServiceJob = id => state.service.jobs.find(j => String(j.id) === String(id));
const getServiceJobs = st => (state.service ? state.service.jobs : []).filter(j => j.st === st);
// Na kterém stání se oprava dělá. Brzdy mají se stolicí svoje.
function getServiceBay(j) { return j.st !== 'wait' && j.bay ? j.bay : state.service.pit && getServiceFault(j).brake && !j.find ? 'pit' : j.type === 'van' ? 'van' : 'truck'; }
function getServiceOn(bay) { return state.service.jobs.find(j => j.st !== 'wait' && j.bay === bay); }
const getServiceHours = j => { const f = getServiceFault(j), h = f.h * SERVICE_SCALE[j.type][0]; return Math.max(1, Math.round(f.brake && state.service.pit ? h * 2 / 3 : h)); }; // stolice zkrátí práci na brzdách o třetinu
const getServiceParts = (j, best = j.best) => Math.round(getServiceFault(j).d * SERVICE_SCALE[j.type][1] * (best ? SERVICE_BEST : 1) / 10) * 10;
// Zákazník platí stejně, ať je stolice nebo ne, takže se vyplatí
const getServicePay = j => Math.round((getServiceFault(j).h * SERVICE_SCALE[j.type][0] * SERVICE_RATE[j.type] + getServiceParts(j, 0) * SERVICE_MARGIN) / 10) * 10;
const getServiceProfit = (j, best = j.best) => getServicePay(j) - getServiceParts(j, best);

// --- Kdo přijede. Rozhoduje den a hodina, takže nahraná hra dá pokaždé totéž. ---
// first = první zákazník po téhle změně neví, co autu je, ať si to hráč hned vyzkouší
function makeServiceJob(types, seed, brake, first) {
    const s = state.service, pick = (list, x) => list[baseHash(seed + x) % list.length], type = pick(types, 'auto');
    const here = new Set(s.jobs.map(j => j.n)), known = CUSTOMERS.filter(c => c.types.includes(type) && !here.has(c.n)), guests = SERVICE_GUESTS.filter(g => g.types.includes(type) && !here.has(g.n));
    const c = known.length && (baseHash(seed + 'kdo') % 3 || !guests.length) ? pick(known, 'stálý') : null, g = c ? null : guests.length ? pick(guests, 'host') : null; if (!c && !g) return null;
    const fault = pick(SERVICE_FAULTS.filter(f => (brake === undefined || !!f.brake === brake) && (!first || SERVICE_WORK[f.id])), 'závada'), car = pick(CAR_DB.filter(x => x.cat === type), 'vůz');
    return { id: 's' + ++s.n, customerId: c ? c.id : null, n: (c || g).n, sign: c ? SERVICE_SIGNS[c.id] : g.sign, bg: (c || g).c, type, model: car.model, fault: fault.id, st: 'wait', best: 0, left: 0, until: state.day + 1, ...(SERVICE_WORK[fault.id] ? { find: 1, seen: [] } : {}) };
}
const SERVICE_SIGNS = { pekarna: 'PEKÁRNA KOLÁŘOVI', kvetiny: 'ASTRA', stavba: 'STAVEBNINY BOUDA', elektro: 'ELEKTRO JISKRA', pivo: 'ZLATÝ SUD' };
function serviceHourly() {
    if (!state.service) prepareService(); const s = state.service, h = state.hour;
    if (h === 7) collectServiceJobs();
    if (h === 18) s.jobs = s.jobs.filter(j => !(j.st === 'wait' && j.until <= state.day)); // kdo se nedočkal, přijede jindy
    if (state.day >= SERVICE_FROM && getServiceJobs('wait').length < SERVICE_WAIT) {
        const seed = `servis${state.day}-${h}-`, comes = baseHash(seed) % 5 > 0; let j = null;
        if (comes && SERVICE_SLOTS.small.includes(h)) j = makeServiceJob(['van'], seed, s.pit ? false : undefined, s.first);
        else if (comes && s.lift && SERVICE_SLOTS.big.includes(h)) j = makeServiceJob(['solo', 'semi'], seed, s.pit ? false : undefined);
        else if (comes && s.pit && SERVICE_SLOTS.pit.includes(h)) j = makeServiceJob(s.lift ? ['van', 'solo', 'semi'] : ['van'], seed, true);
        if (j) { s.jobs.push(j); if (j.find) s.first = 0; }
    }
    renderServis();
}
// Práce běží po minutách, i když je hráč jinde
function serviceMinute() {
    if (!state.service) return;
    state.service.jobs.forEach(j => {
        if (j.st !== 'work' || isWatchingWork(j) || --j.left > 0) return; j.left = 0; delete j.self; j.st = 'done';
        notify('AUTOSERVIS', `${j.n}: ${getServiceFault(j).n.toLowerCase()} hotovo. Auto čeká na předání.`, 'success');
    });
}

// --- Co udělá hráč ---
function startServiceJob(id, best) {
    const j = getServiceJob(id); if (!j || j.st !== 'wait' || j.find) return false; const bay = getServiceBay(j), cost = getServiceParts(j, best);
    if (getServiceOn(bay)) return notify('AUTOSERVIS', 'Zvedák je teď obsazený.', 'info'), false;
    if (bay === 'truck' && !state.service.lift) return false;
    if (state.money < cost) return notify('AUTOSERVIS', `Na díly chybí ${kc(cost - state.money)}.`, 'warning'), false;
    j.pay = getServicePay(j); j.hours = getServiceHours(j); j.left = j.hours * 60; j.cost = cost; j.best = best ? 1 : 0; j.bay = bay; j.st = 'work'; addMoney(-cost); saveGame(); return true;
}
// Předání: peníze, nálada nebo pověst. Vrátí, kolik zákazník zaplatil.
function payServiceJob(j) {
    const s = state.service, sum = j.pay + numOr(j.tip, 0); s.jobs = s.jobs.filter(x => x !== j); s.done++; s.earned += sum - numOr(j.cost, 0); addMoney(sum); state.stats.totalEarned += sum;
    if (j.customerId) moveMood(j.customerId, SERVICE_MOOD[j.best ? 1 : 0]); else if (j.best) addReputation(SERVICE_REP);
    return sum;
}
function handOverService(id) { const j = getServiceJob(id); if (!j || j.st !== 'done') return 0; const pay = payServiceJob(j); notify('AUTOSERVIS', `${j.n} odjíždí spokojeně a platí ${kc(pay)}.`, 'success'); saveGame(); return pay; }
// Ráno si zbylá hotová auta vyzvednou zákazníci sami
function collectServiceJobs() {
    const done = getServiceJobs('done'); if (!done.length) return; const pay = done.reduce((a, j) => a + payServiceJob(j), 0);
    notify('AUTOSERVIS', `${done.length === 1 ? `${done[0].n}: auto je vyzvednuté` : `Vyzvednutá auta: ${done.length}`}, zaplaceno ${kc(pay)}.`, 'success');
}
function buyServiceTool(id) {
    const s = state.service, cost = SERVICE_COST[id]; if (!cost || s[id]) return; if (state.money < cost) return notify('AUTOSERVIS', `Chybí ${kc(cost - state.money)}.`, 'warning');
    addMoney(-cost, 'asset'); s[id] = true; notify('AUTOSERVIS', id === 'pit' ? 'Brzdová stolice stojí v hale. Práce na brzdách bude o třetinu rychlejší.' : 'Zvedák stojí v hale. Můžeš brát i velká auta zákazníků.', 'success'); saveGame();
}
