// ============================================================
// LABORATOŘ: co každý výzkum opravdu odemkne, kterou ze dvou cest půjde, zkouška na jednom autě a deník
// Ceny, časy a hlavní účinky zůstávají v TECH_DB (core.js). Tady je jen to, co k nim přibylo.
// V půlce výzkumu si hráč vybere jednu ze dvou cest. Výzkum na něj nečeká a výběr nikdy nepropadne, jde udělat i po letech.
// state.lab = { ok, path: { výzkum: 0 | 1 }, trial: { id, car, rides, day } | null, log: [{ day, who, t, bad }], watch, sim, ask }
// ============================================================

// gain = co nového firma umí, path = dvě cesty [název, účinek], log = [kdo, co se nepovedlo, kdo, co se povedlo]
const LAB = {
    bulk_buy: { gain: 'Hlídač levné nafty: sám dokoupí do nádrže, když je litr levný.', path: [['Čistší nafta', { fuel: -0.01 }], ['Lepší smlouvy', { fuelPrice: -0.01 }]], log: ['Samuel', 'Zkoušeli jsme naftu s příchutí vanilky. Auto nejelo, zato vonělo.', 'Dominik', 'Kdo bere celou cisternu, platí míň. Mám to spočítané třikrát.'] },
    recruit: { gain: 'O práci se každý den hlásí o jednoho zájemce víc.', path: [['Levnější nábor', { hire: -0.05 }], ['Lepší zaučení', { training: -0.05 }]], log: ['Yuki', 'Počítač měl vybrat nejlepšího řidiče. Vybral můj skútr.', 'Doktorka Malá', 'Nejlepší otázka na pohovoru je: co si dáte k obědu?'] },
    logistics: { gain: 'U zakázek na burze vidíš, za jak dlouho bude auto zpátky.', path: [['Kratší nakládka', { speed: 0.01 }], ['Klidnější plán', { fatigue: -0.02 }]], log: ['Matěj', 'Nejkratší cesta vedla přes rybník. Mapu jsme opravili.', 'Yuki', 'Když se vyjede o deset minut dřív, kolona ještě nestojí.'] },
    branding: { gain: 'Na plakát si můžeš napsat vlastní heslo.', path: [['Úsměv u volantu', { xp: 0.03 }], ['Jméno u partnerů', { partnerRep: 0.05 }]], log: ['Beáta', 'Nápis na střeše kamionu vidí jen holubi.', 'Ingrid', 'Lidé si pamatují oranžovou. Zkoušeli jsme to na celé jídelně.'] },
    eco_trucks: { gain: 'Ozvou se zákazníci, kteří chtějí zelenou dopravu.', path: [['Lehčí noha na plynu', { fuel: -0.02 }], ['Šetrný motor', { wear: -0.03 }]], log: ['Samuel', 'Kamion na šlapání má nulovou spotřebu. Řidič ne.', 'Dominik', 'Stačilo líp seřídit vstřikování. Jedna nádrž vydrží znatelně dál.'] },
    aero_design: { gain: 'Na hladších kabinách se drží míň špíny, auta zůstanou déle čistá.', path: [['Hladký podvozek', { wear: -0.03 }], ['Tichá kabina', { fatigue: -0.02 }]], log: ['Matěj', 'Větrný tunel mi odnesl svačinu. Letěla krásně rovně.', 'Ingrid', 'Plechový oblouk nad kabinou a vítr auto skoro nepozná.'] },
    global_lic: { gain: 'Ozvou se zákazníci ze zahraničí.', path: [['Cla bez papírů', { dailyCost: -0.02 }], ['Jistota za hranicí', { damage: -0.03 }]], log: ['Beáta', 'Slovník přeložil kamion jako velbloud. Zákazník se moc těšil.', 'Yuki', 'Všechny papíry se teď vytisknou naráz. I ty modré.'] },
    corp_network: { gain: 'Ozvou se zakázky velkých partnerů.', path: [['Společné obědy', { partnerRep: 0.05 }], ['Společný nákup', { service: -0.02 }]], log: ['Doktorka Malá', 'Na schůzku přišli všichni. Jen každý do jiné budovy.', 'Ingrid', 'Partneři volají sami. Stačilo jim poslat koláče.'] },
    mega_trailers: { gain: 'Ozvou se lidé s nadměrným nákladem. Poveze ho kamion s návěsem.', path: [['Pevnější rám', { wear: -0.03 }], ['Lepší brzdy', { breakdown: -0.04 }]], log: ['Matěj', 'Návěs dlouhý sto metrů umí zatočit jen na letišti.', 'Dominik', 'Zadní náprava, která zatáčí sama. Projede i náměstím.'] },
    gps_fleet: { gain: 'Na mapě vidíš, v kolik hodin auto dojede.', path: [['Cesta bez kopců', { fuel: -0.01 }], ['Cesta bez kolon', { speed: 0.01 }]], log: ['Yuki', 'Satelit půl dne sledoval krávu. Byla na cestě včas.', 'Beáta', 'Tečka na mapě sedí na metr. Ověřeno pásmem.'] },
    quantum_gps: { gain: 'Na mapě vidíš, kdy dopluje loď a doletí letadlo.', path: [['Klidná plavba', { damage: -0.03 }], ['Přímý let', { overseasSpeed: 0.01 }]], log: ['Samuel', 'První vlastní satelit se ozval z jezírka v parku.', 'Yuki', 'Z oběžné dráhy je vidět i náš dvůr. Někdo tam nechal kolo.'] },
    nightshift: { gain: 'Při výběru auta vidíš, které dojede v noci a dostane příplatek.', path: [['Teplá káva', { fatigue: -0.02 }], ['Silná světla', { breakdown: -0.04 }]], log: ['Dominik', 'Svítící volant byl krásný. Jen přes něj nebylo vidět ven.', 'Doktorka Malá', 'V noci je silnice volná a sovy neruší.'] },
    darkweb: { gain: 'Na burze se občas objeví zakázka z černého trhu.', path: [['Tiché dveře', { damage: -0.03 }], ['Krátká paměť', { dailyCost: -0.02 }]], log: ['Samuel', 'Tajné heslo jsme si napsali na nástěnku. Nebyl to dobrý nápad.', 'Beáta', 'Kontakt se ozval. Chtěl jen vědět, jestli máme parkoviště.'] },
    sim: { gain: 'Ve školení může jeden řidič denně trénovat na simulátoru zdarma.', path: [['Zimní trať', { damage: -0.03 }], ['Městská trať', { xp: 0.05 }]], log: ['Matěj', 'Simulátor byl tak věrný, že chtěl natankovat.', 'Yuki', 'Kdo trénuje hodinu denně, zaparkuje i poslepu. Nezkoušejte to.'] },
    ai_disp: { gain: 'Dispečer zvládne o dvě auta víc.', path: [['Pozorný počítač', { service: -0.02 }], ['Zvědavý počítač', { research: 0.03 }]], log: ['Ingrid', 'Počítač si ráno vzal dovolenou. Nevíme, kdo ho to naučil.', 'Yuki', 'Rozdělil dvacet zakázek dřív, než jsem dopila čaj.'] },
    drone_delivery: { gain: 'U uzavírky pošleš napřed dron, který najde volnou cestu.', path: [['Ranní přelet', { speed: 0.01 }], ['Večerní přelet', { fatigue: -0.02 }]], log: ['Samuel', 'Dron přinesl ponožku ze sousedovy šňůry. Vrátili jsme ji.', 'Ingrid', 'Dron vidí kolonu dřív než rádio. A umí mávat.'] }
};
const LAB_TRIAL = ['eco_trucks', 'aero_design', 'gps_fleet'], LAB_RIDES = 3, LAB_LOG = 14; // co se nejdřív zkouší na jednom autě, kolik jízd a kolik zápisů má deník
const LAB_SIM_XP = 30, LAB_FUEL_CHEAP = 0.95, LAB_FUEL_SHARE = 0.1;                        // trénink na simulátoru, pod jakou částí obvyklé ceny je nafta levná a kolik z pokladny za ni hlídač dá

const hasTech = id => (state.tech || []).includes(id);
function getLab() {
    let l = state.lab; if (l && l.ok === 1 && l.path && Array.isArray(l.log)) return l; l = l && typeof l === 'object' ? l : {}; const t = l.trial;
    return state.lab = { ok: 1, path: Object.fromEntries(Object.entries(l.path && typeof l.path === 'object' ? l.path : {}).filter(([id, i]) => LAB[id] && (i === 0 || i === 1))), trial: t && LAB_TRIAL.includes(t.id) ? { id: t.id, car: t.car === undefined ? null : t.car, rides: Math.max(0, numOr(t.rides, 0)), day: numOr(t.day, state.day) } : null, log: (Array.isArray(l.log) ? l.log : []).filter(x => x && typeof x.t === 'string').slice(-LAB_LOG), watch: !!l.watch, sim: numOr(l.sim, 0), ask: LAB[l.ask] ? l.ask : '' };
}
function addLabLog(who, t, bad) { const l = getLab(); l.log.push({ day: state.day, who, t, ...(bad ? { bad: 1 } : {}) }); if (l.log.length > LAB_LOG) l.log.shift(); }

// --- Průběh (engine.js) ---
// r = state.researching. Ve čtvrtině se něco nepovede, v půlce si hráč vybere cestu, ve třech čtvrtinách to začne fungovat.
function labTick(r) {
    const x = LAB[r.id], p = r.progress / r.duration, n = numOr(r.notes, 0); if (!x || p < [0.25, 0.5, 0.75, 9][n]) return; r.notes = n + 1;
    if (n === 0) addLabLog(x.log[0], x.log[1], true); else if (n === 2) addLabLog(x.log[2], x.log[3]);
    else if (getLab().path[r.id] === undefined) { getLab().ask = r.id; notify('LABORATOŘ', `${r.n}: jsme v půlce a můžeme jít dvěma cestami. Vyber na stránce Výzkum, kdykoliv.`, 'info'); }
}
function labDone(id) {
    const x = LAB[id]; if (!x) return;
    if (LAB_TRIAL.includes(id) && getTrialCars().length > 1) { getLab().trial = { id, car: null, rides: 0, day: state.day }; getLab().ask = id; notify('LABORATOŘ', 'Novinku nejdřív zkusíme na jednom autě. Vyber na stránce Výzkum, na kterém.', 'info'); } else notify('LABORATOŘ', x.gain, 'success');
    addKnownOffers();
}
function pickLabPath(id, i) { const l = getLab(); if (!LAB[id] || !LAB[id].path[i] || l.path[id] !== undefined || !canPickPath(id)) return false; l.path[id] = i; if (l.ask === id && !(l.trial && l.trial.id === id && l.trial.car === null)) l.ask = ''; saveGame(); updateUI(); return true; }
const canPickPath = id => hasTech(id) || !!state.researching && state.researching.id === id && state.researching.progress >= state.researching.duration / 2;
// Účinky vybraných cest začnou platit, až když je výzkum hotový
function getLabFx() { const path = state.lab && state.lab.path; return path ? Object.keys(path).filter(id => LAB[id] && hasTech(id)).map(id => LAB[id].path[path[id]][1]) : []; }

// --- Zkouška na jednom autě ---
const getTrialCars = () => state.vehicles.filter(v => !isBranchVehicle(v));
const isOnTrial = id => !!(state.lab && state.lab.trial && state.lab.trial.id === id);
function getTrialFx(v) { const t = state.lab && state.lab.trial; return combineFx(t && t.car !== null && String(t.car) === String(v.id) ? [TECH_DB.find(x => x.id === t.id).fx] : []); }
function pickTrialCar(id) { const t = getLab().trial, v = getTrialCars().find(x => String(x.id) === String(id)); if (!t || !v) return false; t.car = v.id; if (getLab().ask === t.id && getLab().path[t.id] !== undefined) getLab().ask = ''; saveGame(); return true; }
function countTrialRide(v) {
    const t = state.lab && state.lab.trial; if (!t || t.car === null || String(t.car) !== String(v.id) || ++t.rides < LAB_RIDES) return; endTrial(v);
}
function endTrial(v) {
    const t = getLab().trial, n = TECH_DB.find(x => x.id === t.id).n; getLab().trial = null; if (v) addLabLog('Doktorka Malá', `${v.model} zkoušku zvládl. Montujeme to do všech aut.`);
    notify('LABORATOŘ', `${n}: zkouška skončila dobře a novinku teď mají všechna auta.`, 'success'); if (getActiveTab() === 'tech') renderTech();
}
// Každé ráno (simulation.js)
function labDaily() {
    const l = getLab(), t = l.trial, cars = getTrialCars();
    if (t && cars.length < 2) endTrial(cars[0]); else if (t && !cars.some(v => String(v.id) === String(t.car)) && state.day > t.day) pickTrialCar((cars.find(v => v.job) || cars[0]).id); // když si hráč nevybere, zvolí laboratoř
    if (l.watch && hasTech('bulk_buy') && numOr(state.fuelPrice, FUEL_USUAL) <= FUEL_USUAL * LAB_FUEL_CHEAP) { const want = Math.floor(Math.min(getFuelTankCapacity() - numOr(state.fuelTank, 0), Math.max(0, state.money) * LAB_FUEL_SHARE / getTankFuelPrice())); if (want >= 200) buyFuelToTank(want); }
}

// --- Co hotový výzkum umí navíc ---
function getLabOffers() { return { ...(hasTech('eco_trucks') ? { zelena: 1 } : {}), ...(hasTech('global_lic') ? { zahranici: 1 } : {}), ...(hasTech('mega_trailers') ? { nadmerny: 1 } : {}) }; } // povest.js
const getAiCars = () => hasTech('ai_disp') ? 2 : 0;              // dispecer.js
const getDailyDirt = () => hasTech('aero_design') ? 4 : 5;       // simulation.js, kolik čistoty auto na cestě za den ztratí
// Za kolik hodin bude auto na místě a zase doma, na burze (fleet.js)
function getRoundTrip(o) {
    if (!hasTech('logistics') || !LOAD_PIECES[o.type] || o.region) return ''; const v = state.vehicles.find(x => x.type === o.type && x.driverId && !isBranchVehicle(x)); if (!v) return '';
    const h = getBusyHours({ ...v, job: o, progress: 0, queue: [{ dist: o.dist }] }); return `, doma asi za ${h < 24 ? `${Math.max(1, Math.round(h))} h` : daysText(Math.round(h / 24))}`;
}
// Dojede auto s touhle zakázkou v noci, kdy se platí příplatek?
function isNightArrival(v, o) {
    if (!hasTech('nightshift') || v.type === 'ship' || v.type === 'plane') return false;
    const h = (getGameMinute() / 60 + getBusyHours(v.job ? { ...v, queue: [...(v.queue || []), ...(o.lead ? [o.lead] : []), o] } : { ...v, job: o.lead || o, progress: 0, queue: o.lead ? [o] : [] })) % 24; return h >= 20 || h < 6;
}
// V kolik dojede, na mapě (map3d.js). Prázdný text = neví se.
function getArrival(v, kind) {
    if (!v.job || !hasTech(kind === 'truck' ? 'gps_fleet' : 'quantum_gps')) return ''; const left = numOr(v.job.dist, 500) * (1 - numOr(v.progress, 0) / 100);
    const h = kind === 'truck' ? getBusyHours({ ...v, queue: [] }) : left / (BASE_KMH[kind] * numOr(v.spd, 1) * (1 + getGlobalFx().overseasSpeed)), at = getGameMinute() + h * 60, d = Math.floor(at / 1440) - state.day;
    return d > 1 ? `dojede asi za ${daysText(d)}` : `dojede asi ${d ? 'zítra ' : ''}v ${Math.floor(at % 1440 / 60)} h`;
}
// Denní trénink na simulátoru (skoleni.js)
const canTrainSim = () => hasTech('sim') && getLab().sim !== state.day;
function trainSim(id) { const d = state.drivers.find(x => String(x.id) === String(id)); if (!d || !canTrainSim()) return; getLab().sim = state.day; trainDriver(d.id, 'sim', 0, LAB_SIM_XP); }

// --- Co je vidět na stránce Výzkum (vyzkum.js) ---
function getLabNews() { const l = getLab(); return l.ask ? { t: 'Laboratoř potřebuje radu', s: TECH_DB.find(t => t.id === l.ask).n, tab: 'tech' } : null; }
function getLabCard(t, st) {
    const x = LAB[t.id], l = getLab(); if (!x) return ''; const i = l.path[t.id], tr = l.trial && l.trial.id === t.id ? l.trial : null, car = tr && tr.car !== null && getTrialCars().find(v => String(v.id) === String(tr.car));
    const umi = `<div class="vy-umi"><b>${st === 'hotovo' ? 'Umíme' : 'Naučíme se'}</b><p>${x.gain}</p>${t.id === 'bulk_buy' && st === 'hotovo' ? `<button type="button" data-lab="watch" aria-pressed="${l.watch}">${l.watch ? 'Hlídač je zapnutý' : 'Zapnout hlídače'}</button><small>Kupuje nejvýš za desetinu peněz v pokladně.</small>` : ''}</div>`;
    const zk = !tr ? '' : car ? `<div class="vy-zkouska"><b>Zkouší se: ${txt(car.model)}</b><p>Jízda ${Math.min(LAB_RIDES, tr.rides + 1)} ze ${LAB_RIDES}. Potom to dostanou všechna auta.</p></div>` : `<div class="vy-zkouska"><b>Na kterém autě to zkusíme?</b><p>Po ${LAB_RIDES} jízdách to dostanou všechna.</p><div>${[...getTrialCars()].sort((a, b) => !!b.driverId - !!a.driverId).slice(0, 6).map(v => `<button type="button" data-lab="car" data-car="${txt(v.id)}"><img src="${txt(getCarImage(v))}" alt="" onerror="imgFallback(this)"><span>${txt(v.model)}<small>${txt((state.drivers.find(d => String(d.id) === String(v.driverId)) || { name: 'bez řidiče' }).name)}</small></span></button>`).join('')}</div></div>`;
    const cesta = i !== undefined ? `<p class="vy-vybrano">Vybraná cesta: <b>${x.path[i][0]}</b>, ${fxText(x.path[i][1])}</p>` : canPickPath(t.id) ? `<div class="vy-cesty"><b>Kterou cestou půjdeme?</b>${x.path.map(([n, fx], k) => `<button type="button" data-lab="path" data-tech="${t.id}" data-i="${k}"><b>${n}</b><small>${fxSentence(fx)}</small></button>`).join('')}</div>` : '';
    return zk + cesta + umi;
}
function clickLab(b) { const k = b.dataset.lab; if (k === 'watch') { getLab().watch = !getLab().watch; saveGame(); } else if (k === 'path') pickLabPath(b.dataset.tech, +b.dataset.i); else if (k === 'car') pickTrialCar(b.dataset.car); renderTech(); }
const LAB_FACE = { 'Doktorka Malá': '#a98aff', Dominik: '#3f8cff', Yuki: '#ff5d8f', 'Matěj': '#ff9f1c', Ingrid: '#22b07d', Samuel: '#e0503c', 'Beáta': '#1ba39c' };
function renderLabLog() {
    const el = document.getElementById('lab-log'); if (!el) return; const list = getLab().log;
    putTower(el, list.length ? `<section class="vy-denik"><h2>Deník laboratoře</h2><div>${[...list].reverse().slice(0, 8).map(x => `<article class="${x.bad ? 'ne' : ''}" style="--c:${LAB_FACE[x.who] || '#a98aff'}"><b>${txt(x.who)}</b><p>${txt(x.t)}</p><small>${x.bad ? 'Nepovedlo se' : 'Povedlo se'}, den ${x.day}</small></article>`).join('')}</div></section>` : '');
}
