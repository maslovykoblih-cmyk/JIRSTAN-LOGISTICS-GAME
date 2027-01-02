// ============================================================
// KONVOJ: jednou za čas velká zakázka, na kterou je potřeba víc aut najednou. Hráč vybere auta a kdo pojede první, zbytek běží sám.
// Auta nejdřív dojezdí, co mají, a sejdou se doma. Potom jedou za sebou, spí na jednom parkovišti a nikdo nikomu neujede. Lhůta není a zkazit se to nedá.
// state.convoy = { n, offer: { id, kind, dest, dist, cars }, run: { ...nabídka, team: [čísla aut], phase: 'home' | 'road', got, from }, next: den další nabídky, seen, done: [{ kind, day, dest, cars, lead, pay }] }
// ============================================================

const CONVOY_MIN = 3, CONVOY_MAX = 5, CONVOY_FROM = 12;            // nejmíň a nejvíc aut, po kolika zakázkách přijde první nabídka
const CONVOY_PAY = 1.4, CONVOY_BONUS = 0.2, CONVOY_REP = 5, CONVOY_MOOD = 8; // násobek běžné jízdy, společná prémie po dojezdu, reputace, nálada řidičů
const CONVOY_AGAIN = 6, CONVOY_SKIP = 2, CONVOY_GAP = 4;           // za kolik dní přijde další, za kolik po odmítnutí, kolik km smí být auto napřed před posledním
// parts = co vezou jednotlivá auta. V názvech nesmí být zboží z trhu (díly, ocel, potraviny), jinak by jízda hýbala cenami ve městě.
const CONVOYS = [
    { id: 'cirkus', n: 'Cirkus se stěhuje', say: 'Celý cirkus potřebuje do dalšího města. Klaun prosí, ať mu nikdo nesedá na klobouk.', end: 'Šapitó stojí a první řada je vaše.', parts: ['Šapitó', 'Manéž a koberce', 'Trapézy a světla', 'Maringotka klauna', 'Popcorn a limonády'] },
    { id: 'koncert', n: 'Velký koncert', say: 'Kapela hraje na náměstí a potřebuje pódium, světla i bubny. Všechno najednou.', end: 'Hrálo se do noci a jednu písničku věnovali řidičům.', parts: ['Pódium', 'Reproduktory', 'Světla', 'Nástroje kapely', 'Konfety'] },
    { id: 'vrtule', n: 'Větrná elektrárna', say: 'Obří vrtule jede po kouskách. Každé auto veze jeden.', end: 'Vrtule se točí a je vidět přes tři kopce.', parts: ['První list vrtule', 'Druhý list vrtule', 'Třetí list vrtule', 'Hlava vrtule', 'Věž'] },
    { id: 'dino', n: 'Výstava dinosaurů', say: 'Dinosaurus v životní velikosti se do jednoho auta nevejde.', end: 'Stojí celý. Děti hned poznaly, že ocas přijel poslední.', parts: ['Hlava dinosaura', 'Trup dinosaura', 'Ocas dinosaura', 'Nohy dinosaura', 'Vejce a kapradiny'] },
    { id: 'pout', n: 'Pouť s ruským kolem', say: 'Kolotočáři balí a jedou dál. Ruské kolo zabere místa nejvíc.', end: 'Kolo se točí. Kdo řídil, má jízdy zdarma.', parts: ['Ruské kolo', 'Řetízkový kolotoč', 'Autíčka', 'Střelnice', 'Cukrová vata'] },
    { id: 'hvezdarna', n: 'Nová hvězdárna', say: 'Na kopci za městem staví hvězdárnu. Kopule je veliká a zrcadlo křehké.', end: 'První pohled patřil Měsíci, druhý vašim autům.', parts: ['Kopule', 'Velké zrcadlo', 'Dalekohled', 'Schodiště', 'Hvězdné mapy'] },
    { id: 'akvarium', n: 'Mořské akvárium', say: 'Akvárium se stěhuje do většího. Želva jede v první třídě.', end: 'Želva hned vyzkoušela celý bazén.', parts: ['Skla akvária', 'Želva Berta', 'Korály', 'Mořská voda', 'Hejno klaunů'] },
    { id: 'hriste', n: 'Obří hřiště', say: 'Městečko dostane hřiště s lodí, skluzavkou a prolézačkou jako dům.', end: 'Skluzavku vyzkoušel jako první starosta.', parts: ['Pirátská loď', 'Dlouhá skluzavka', 'Prolézačka', 'Houpačky', 'Písek'] }
];
// Kdo jede první, dá celému konvoji svoji povahu. fx jsou násobky pro getTruckStats (effects.js).
const CONVOY_LEAD = {
    racer: { t: 'Svižný konvoj', s: 'všichni pojedou o 10 % rychleji', fx: { speed: 1.10 } }, nightowl: { t: 'Svižný konvoj', s: 'všichni pojedou o 10 % rychleji', fx: { speed: 1.10 } },
    eco: { t: 'Úsporný konvoj', s: 'všichni spálí o 15 % míň nafty', fx: { fuel: 0.85 } }, safe: { t: 'Pečlivý konvoj', s: 'společná prémie bude větší', bonus: 0.3 },
    iron: { t: 'Pohodový konvoj', s: 'řidiči se unaví o 20 % míň', fx: { fatigue: 0.80 } }, beast: { t: 'Pohodový konvoj', s: 'řidiči se unaví o 20 % míň', fx: { fatigue: 0.80 } },
    normal: { t: 'Veselý konvoj', s: 'nálada všech stoupne dvakrát tolik', mood: 2 }
};
// Obrázky, viewBox 0 0 108 84 jako pohledy na nástěnce (sny.js)
const CONVOY_ART = {
    cirkus: '<path fill="#bfe6ff" d="M0 0h108v84H0z"/><path fill="#7cc46a" d="M0 66h108v18H0z"/><path fill="#fff" d="M18 46h72v24H18z"/><path fill="#f0483c" d="M18 46h12v24H18zM42 46h12v24H42zM66 46h12v24H66z"/><path fill="#f0483c" d="M54 16 12 46h84z"/><path fill="#fff" d="M54 16 28 46h13zM54 16l13 30h13z"/><path fill="#ffc93c" d="M12 44h84v5H12z"/><path stroke="#3a3560" stroke-width="2" d="M54 17V5"/><path fill="#ffc93c" d="m54 5 12 3.500L54 12z"/><path fill="#3a3560" d="M47 70V58q7-8 14 0v12z"/>',
    koncert: '<path fill="#2a1f52" d="M0 0h108v84H0z"/><path fill="#ff8fc6" opacity=".45" d="M24 10 6 62h36z"/><path fill="#7fe3ff" opacity=".45" d="M54 10 36 62h36z"/><path fill="#ffe08a" opacity=".5" d="M84 10 66 62h36z"/><path fill="#5a4b94" d="M10 6h88v6H10z"/><path fill="#8a5a3a" d="M10 60h88v10H10z"/><path fill="#15102e" d="M12 36h16v24H12zM80 36h16v24H80z"/><g fill="#5a4b94"><circle cx="20" cy="43" r="4"/><circle cx="20" cy="53" r="5"/><circle cx="88" cy="43" r="4"/><circle cx="88" cy="53" r="5"/></g><circle cx="54" cy="51" r="9" fill="#f0483c" stroke="#fff" stroke-width="2.500"/><path stroke="#ffc93c" stroke-width="3" stroke-linecap="round" d="M36 42h11M61 42h11"/><g fill="#15102e"><circle cx="14" cy="78" r="6"/><circle cx="32" cy="80" r="6"/><circle cx="52" cy="78" r="6"/><circle cx="72" cy="80" r="6"/><circle cx="92" cy="78" r="6"/></g>',
    vrtule: '<path fill="#9fdcff" d="M0 0h108v84H0z"/><circle cx="90" cy="16" r="8" fill="#ffe08a"/><path fill="#8fd08a" d="M0 66q30-14 60-4t48-4v26H0z"/><path fill="#fff" d="m51 34 6 0 3 38H48z"/><g fill="#fff" stroke="#c9d6ea" stroke-width="1"><path d="M52 32Q46 14 54 2q6 12 3 29z"/><path d="M52 31q-17 6-28 17 16 1 30-13z"/><path d="M57 31q17 6 28 17-16 1-30-13z"/></g><circle cx="54" cy="32" r="4.500" fill="#ff8f3a"/><path fill="#fff" d="M10 28a6 6 0 0 1 11-3 5 5 0 0 1 7 6H11z"/>',
    dino: '<path fill="#ffe2b8" d="M0 0h108v84H0z"/><path fill="#c98a56" d="M0 70h108v14H0z"/><path fill="none" stroke="#4fae6b" stroke-width="13" stroke-linecap="round" d="M70 48Q84 40 84 18"/><path fill="none" stroke="#4fae6b" stroke-width="8" stroke-linecap="round" d="M34 52Q18 52 8 40"/><ellipse cx="52" cy="50" rx="25" ry="15" fill="#4fae6b"/><path stroke="#3d9158" stroke-width="9" stroke-linecap="round" d="M38 58v10M64 58v10"/><ellipse cx="89" cy="15" rx="11" ry="7" fill="#4fae6b"/><circle cx="90" cy="13" r="1.800" fill="#1b1238"/><path fill="none" stroke="#1b1238" stroke-width="1.500" stroke-linecap="round" d="M90 19q4 1 7-1"/><g fill="#ffc93c"><circle cx="44" cy="45" r="3"/><circle cx="55" cy="42" r="3"/><circle cx="64" cy="48" r="3"/></g>',
    pout: '<path fill="#ffd3e2" d="M0 0h108v84H0z"/><path fill="#7cc46a" d="M0 70h108v14H0z"/><path stroke="#5a4b94" stroke-width="4" stroke-linecap="round" d="m54 38-18 34M54 38l18 34"/><circle cx="54" cy="38" r="28" fill="none" stroke="#7a5ae0" stroke-width="3.500"/><path stroke="#7a5ae0" stroke-width="1.800" d="M54 10v56M26 38h56M34 18l40 40M74 18 34 58"/><circle cx="54" cy="38" r="4.500" fill="#ffc93c"/><g stroke="#fff" stroke-width="1.500"><circle cx="54" cy="10" r="5.500" fill="#f0483c"/><circle cx="74" cy="18" r="5.500" fill="#ffc93c"/><circle cx="82" cy="38" r="5.500" fill="#2fcf9b"/><circle cx="74" cy="58" r="5.500" fill="#4d9fe0"/><circle cx="34" cy="58" r="5.500" fill="#ffc93c"/><circle cx="26" cy="38" r="5.500" fill="#4d9fe0"/><circle cx="34" cy="18" r="5.500" fill="#2fcf9b"/></g>',
    hvezdarna: '<path fill="#1d2358" d="M0 0h108v84H0z"/><g fill="#fff"><circle cx="16" cy="14" r="1.500"/><circle cx="38" cy="8" r="1.200"/><circle cx="96" cy="34" r="1.300"/><circle cx="12" cy="40" r="1.200"/><circle cx="68" cy="12" r="1.200"/></g><circle cx="90" cy="16" r="7" fill="#ffe9a8"/><path fill="#2f4a55" d="M0 76q30-16 56-12t52 4v16H0z"/><path fill="#e6ebf8" d="M30 46h44v24H30z"/><path fill="#aab8dc" d="M28 46a24 24 0 0 1 48 0z"/><path fill="#1b1238" d="m52 24 12 3-7 19H46z"/><path stroke="#ff8f3a" stroke-width="7" stroke-linecap="round" d="m54 38 11-19"/><path fill="#ffe08a" d="M36 54h9v8h-9zM60 54h9v8h-9z"/>',
    akvarium: '<path fill="#bdf0ff" d="M0 0h108v84H0z"/><rect x="8" y="10" width="92" height="60" rx="8" fill="#2fa3d8"/><path fill="#8fdcf7" d="M8 18q0-8 8-8h76q8 0 8 8z"/><path fill="#f6dfa8" d="M8 60q24-6 46 0t46-1v3q0 8-8 8H16q-8 0-8-8z"/><path fill="none" stroke="#ff7fa8" stroke-width="4" stroke-linecap="round" d="M22 62V48M22 55l-6-6M22 53l6-5"/><ellipse cx="60" cy="38" rx="17" ry="11" fill="#4fae6b"/><path fill="none" stroke="#2f7a4c" stroke-width="2" d="M52 29v18M60 27v22M68 29v18"/><circle cx="81" cy="36" r="6" fill="#8fd08a"/><circle cx="83" cy="34.500" r="1.400" fill="#1b1238"/><path fill="#8fd08a" d="m52 47-8 9 13-6zM68 47l7 8 0-11z"/><path fill="#ff8f3a" d="M26 28q7-6 14 0-7 6-14 0zM26 28l-6-4v8z"/><path fill="#6a5a9c" d="M6 70h96v8H6z"/>',
    hriste: '<path fill="#bfe6ff" d="M0 0h108v84H0z"/><path fill="#8fd08a" d="M0 64h108v20H0z"/><path fill="#a8693c" d="M10 48h46l-7 20H18z"/><path fill="#8a5230" d="M10 48h46l-1.500 5H12z"/><path stroke="#6a4630" stroke-width="3" d="M32 48V10"/><path fill="#fff" d="M34 14q16 6 14 26H34z"/><path fill="#f0483c" d="M32 6h-14l4 4-4 4h14z"/><path stroke="#5a4b94" stroke-width="3" d="M70 72V32M82 72V32"/><path fill="#ffc93c" d="M66 26h20v8H66z"/><path fill="#f0483c" d="m76 12 14 14H62z"/><path fill="none" stroke="#f0483c" stroke-width="6" stroke-linecap="round" d="M86 38q2 26 16 32"/><path stroke="#5a4b94" stroke-width="2" d="M70 42h12M70 52h12M70 62h12"/>'
};

const getConvoyKind = x => CONVOYS.find(k => k.id === (x && x.kind));
const convoyNum = x => Number.isFinite(x) ? x : 0;
// Srovná uložený stav, i starý nebo poškozený
function getConvoy() {
    let c = state.convoy; if (c && c.ok === 1 && Array.isArray(c.done)) return c;
    c = c && typeof c === 'object' ? c : {}; const fine = o => o && typeof o === 'object' && getConvoyKind(o) && CITIES[o.dest] && o.dist > 0 && o.id ? o : null, run = fine(c.run);
    return state.convoy = { ok: 1, n: convoyNum(c.n), offer: fine(c.offer), run: run && Array.isArray(run.team) ? { ...run, got: Array.isArray(run.got) ? run.got : [] } : null, next: convoyNum(c.next), seen: !!c.seen, done: Array.isArray(c.done) ? c.done.filter(x => x && getConvoyKind(x)) : [] };
}
const getConvoyDriver = v => v && state.drivers.find(d => String(d.id) === String(v.driverId));
// Auta, která můžou do konvoje: evropská, s řidičem, tahač i s návěsem a v dobrém stavu
const canConvoy = v => !isBranchVehicle(v) && !v.moveTo && !v.isBroken && !!getConvoyDriver(v) && !isCourseBooked(getConvoyDriver(v)) && !(v.type === 'semi' && !v.trailer) && numOr(v.wear, 0) <= 80 && numOr(v.cond, 100) >= 30;
const getConvoyCars = () => state.vehicles.filter(canConvoy).sort((a, b) => getBusyHours(a) - getBusyHours(b));
const getConvoySize = n => n >= 10 ? CONVOY_MAX : n >= 6 ? 4 : CONVOY_MIN;
const inConvoy = v => { const r = getConvoy().run; return !!r && r.team.some(id => String(id) === String(v.id)); };
// Náklad na autě pro 3D (konvoj3d.js): 'druh:část', první auto navíc ':1' a má praporek. '' = jede jako obvykle.
function getConvoyLook(v) {
    const r = v && v.job && v.job.convoy && state.convoy && getConvoy().run; if (!r || r.id !== v.job.convoy) return ''; const k = getConvoyKind(r), i = Number(v.job.order) || 0; return k ? `${k.id}:${i % k.parts.length}${i === 0 ? ':1' : ''}` : '';
}
const isConvoyRide = v => { const r = v && v.job && v.job.convoy && getConvoy().run; return !!r && r.id === v.job.convoy; };
function getConvoyTeam() { const r = getConvoy().run; return r ? r.team.map(id => state.vehicles.find(v => String(v.id) === String(id))).filter(Boolean) : []; }
function getConvoyLead(d) { return d && CONVOY_LEAD[d.trait] || CONVOY_LEAD.normal; }
// Povaha prvního řidiče platí pro celý konvoj, dokud jede
function getConvoyFx(v) { return isConvoyRide(v) && CONVOY_LEAD[getConvoy().run.style] && CONVOY_LEAD[getConvoy().run.style].fx || null; }
function getConvoyRide(o, v, i) {
    const k = getConvoyKind(o); return { id: newRideId(), convoy: o.id, order: i, type: v.type, dest: o.dest, dist: o.dist, cargo: k.parts[i % k.parts.length], reqLic: null, pay: Math.floor(getRidePay(v.type, o.dist) * CONVOY_PAY + getFuelExtra(v.type, o.dist)) };
}
const getConvoyBonus = lead => lead.bonus || CONVOY_BONUS;
const getConvoyPay = (o, cars, lead) => Math.floor(cars.reduce((s, v, i) => s + getExpectedPay(v, getConvoyRide(o, v, i)), 0) * (1 + getConvoyBonus(lead)));

// --- Nabídka: volá se z daily() ---
function convoyDaily() {
    const c = getConvoy(); if (c.run || c.offer || state.day < c.next || getDeliveries() < CONVOY_FROM) return;
    const cars = getConvoyCars(); if (cars.length < CONVOY_MIN) return;
    const left = CONVOYS.filter(k => !c.done.some(x => x.kind === k.id) && k.id !== c.last), kind = pickOne(left.length ? left : CONVOYS.filter(k => k.id !== c.last));
    const far = cars.filter(v => v.type === 'semi').length >= CONVOY_MIN, towns = Object.keys(CITIES).filter(t => t !== 'Jirstanov' && !CITIES[t].isOverseas && (CZ_CITIES.includes(t) || far && getRouteKm('Jirstanov', t) <= 900)), dest = pickOne(towns.filter(t => getRouteKm('Jirstanov', t) >= 100));
    c.n++; c.last = kind.id; c.seen = false; c.offer = { id: 'k' + c.n, kind: kind.id, dest, dist: getRouteKm('Jirstanov', dest), cars: getConvoySize(cars.length) };
    pushToTicker(`<b>KONVOJ:</b> ${kind.n}, ${dest}. Najdeš ho v Zakázkách.`, 'info');
}
function refuseConvoy() { const c = getConvoy(); if (!c.offer) return; c.offer = null; c.next = state.day + CONVOY_SKIP; convoyView.pick = null; saveGame(); renderConvoy(); renderHome(); }

// --- Příprava: auta se sjedou domů ---
function startConvoy(team, leadId) {
    const c = getConvoy(), o = c.offer; if (!o || c.run) return false;
    const cars = [...new Set(team.map(String))].map(id => state.vehicles.find(v => String(v.id) === id)).filter(v => v && canConvoy(v)); if (cars.length !== o.cars) return false;
    cars.sort((a, b) => (String(b.id) === String(leadId)) - (String(a.id) === String(leadId)));
    const d = getConvoyDriver(cars[0]); c.run = { ...o, team: cars.map(v => v.id), phase: 'home', got: [], style: CONVOY_LEAD[d.trait] ? d.trait : 'normal', lead: d.name }; c.offer = null; convoyView.pick = null;
    convoyTick(); saveGame(); updateUI(); renderConvoy(); renderHome(); return true;
}
// Dokud se nevyjelo, jde konvoj zrušit a nabídka zůstane
function cancelConvoy(why) {
    const c = getConvoy(), r = c.run; if (!r || r.phase !== 'home') return false; getConvoyTeam().forEach(v => { delete v.stayHome; });
    c.offer = { id: r.id, kind: r.kind, dest: r.dest, dist: r.dist, cars: Math.min(r.cars, getConvoySize(getConvoyCars().length)) }; c.run = null; if (why) notify('KONVOJ', why, 'info'); saveGame(); renderConvoy(); return true;
}
// Proč auto ještě nemůže vyrazit (prázdný text = je připravené)
function getConvoyWait(v) {
    if (v.isBroken) return 'má poruchu'; if (!getConvoyDriver(v)) return 'nemá řidiče'; if (v.type === 'semi' && !v.trailer) return 'nemá návěs';
    return v.job || (v.queue || []).length ? `dojíždí, doma ${getBusyText(v)}` : '';
}
// Každou herní minutu (engine.js): sejít se, jet spolu, spát spolu a dojet
function convoyTick() {
    const c = state.convoy && getConvoy(), r = c && c.run; if (!r) return;
    const team = getConvoyTeam();
    if (r.phase === 'home') {
        if (team.length < r.team.length) return void cancelConvoy('Jedno z aut už ve firmě není. Vyber konvoj znovu.');
        team.forEach(v => { v.stayHome = true; }); if (team.some(getConvoyWait)) return;
        team.forEach((v, i) => { delete v.stayHome; v.loc = getHomeCity(v); v.job = getConvoyRide(r, v, i); v.progress = 0; }); r.phase = 'road'; r.from = getGameMinute();
        notify('KONVOJ', `${carsText(team.length)} vyráží do města ${r.dest}: ${getConvoyKind(r).n}.${getRideButton(team[0])}`, 'success'); saveGame(); return;
    }
    const on = team.filter(isConvoyRide); if (!on.length) return finishConvoy();
    const crew = on.map(getConvoyDriver).filter(Boolean), until = Math.max(0, ...crew.map(d => numOr(d.restUntil, 0))); if (until > getGameMinute()) crew.forEach(d => { d.restUntil = until; });
}
// Auto, které je moc napřed, počká na poslední (engine.js)
function isConvoyWaiting(v) {
    if (!isConvoyRide(v)) return false; const on = getConvoyTeam().filter(isConvoyRide);
    return numOr(v.progress, 0) > Math.min(...on.map(x => numOr(x.progress, 0))) + CONVOY_GAP / v.job.dist * 100;
}
function convoyDelivered(v, pay) { const r = getConvoy().run; if (r && r.id === v.job.convoy) r.got.push({ v: v.id, d: v.driverId, pay }); }
function finishConvoy() {
    const c = getConvoy(), r = c.run, k = getConvoyKind(r); c.run = null; c.next = state.day + CONVOY_AGAIN;
    if (!r.got.length) { c.next = state.day + 1; return saveGame(); }
    const lead = CONVOY_LEAD[r.style] || CONVOY_LEAD.normal, sum = r.got.reduce((s, x) => s + numOr(x.pay, 0), 0), bonus = Math.floor(sum * getConvoyBonus(lead)), crew = r.got.map(x => state.drivers.find(d => String(d.id) === String(x.d))).filter(Boolean);
    addMoney(bonus); state.stats.totalEarned += bonus; addReputation(CONVOY_REP, 'konvoj dojel společně'); crew.forEach(d => { d.morale = Math.min(100, numOr(d.morale, 100) + CONVOY_MOOD * (lead.mood || 1)); });
    c.done.unshift({ kind: r.kind, day: state.day, dest: r.dest, cars: r.got.length, lead: r.lead, pay: sum + bonus, bonus }); if (c.done.length > 60) c.done.length = 60; c.news = true;
    if (crew[0]) tellWeek(crew[0], `${k.n}. ${k.end}`, { money: bonus });
    notify('KONVOJ DOJEL', `${k.n}: ${k.end} Společná prémie ${kc(bonus)}.`, 'success'); saveGame(); renderConvoy();
}

// --- Stránka ---
const CONVOY_ROWS = 8; // kolik aut je v seznamu hned vidět
const convoyView = { pick: null, all: false };
// Co je zrovna vybrané. Napoprvé auta, která jsou nejdřív doma.
function getConvoyPick(o) {
    const cars = getConvoyCars(), p = convoyView.pick, ok = id => cars.some(v => String(v.id) === String(id));
    if (!p || p.id !== o.id) { const team = cars.slice(0, o.cars).map(v => String(v.id)); return convoyView.pick = { id: o.id, team, lead: team[0] }; }
    p.team = p.team.filter(ok); if (!p.team.includes(p.lead)) p.lead = p.team[0]; return p;
}
function toggleConvoyCar(id) {
    const o = getConvoy().offer; if (!o) return; const p = getConvoyPick(o); id = String(id);
    if (p.team.includes(id)) p.team = p.team.filter(x => x !== id); else { if (p.team.length >= o.cars) p.team.splice(p.team.findIndex(x => x !== p.lead), 1); p.team.push(id); }
    renderConvoy();
}
const convoyArt = id => `<svg viewBox="0 0 108 84" aria-hidden="true">${CONVOY_ART[id]}</svg>`;
function getConvoyRow(v, more) {
    const d = getConvoyDriver(v); return `<img src="${d ? getCutout(d) : ''}" alt="" style="--c:${d ? getFaceColor(d) : '#ddd'}" onerror="imgFallback(this)"><span><b>${txt(v.model)}</b><small>${d ? txt(d.name) : 'bez řidiče'}${more ? `, ${more}` : ''}</small></span>`;
}
function getConvoyHtml() {
    const c = getConvoy(), o = c.offer, r = c.run, x = r || o, k = getConvoyKind(x), old = c.done[0]; let main;
    if (o) {
        const p = getConvoyPick(o), cars = getConvoyCars(), team = p.team.map(id => cars.find(v => String(v.id) === id)), miss = o.cars - team.length, d = getConvoyDriver(team.find(v => String(v.id) === p.lead)), lead = getConvoyLead(d);
        const wait = team.length ? Math.max(...team.map(getBusyHours)) : 0, last = team.find(v => getBusyHours(v) === wait);
        main = `<div class="kv-top">${convoyArt(o.kind)}<div><h2>${k.n}</h2><p>${k.say}</p><p class="kv-what"><b>${o.dest}</b><span>${cs(o.dist)} km</span><span>${carsText(o.cars)}</span></p></div></div>
            <h3>Která auta pojedou?</h3><div class="kv-cars">${cars.filter((v, i) => convoyView.all || i < CONVOY_ROWS || p.team.includes(String(v.id))).map(v => { const on = p.team.includes(String(v.id)); return `<button type="button" data-kv="car" data-id="${txt(v.id)}" aria-pressed="${on}">${getConvoyRow(v, v.job || (v.queue || []).length ? `doma ${getBusyText(v)}` : 'doma')}<i>${on ? '✓' : ''}</i></button>`; }).join('')}</div>${cars.length > CONVOY_ROWS ? `<button type="button" class="btn kv-more" data-kv="all">${convoyView.all ? 'Ukázat jen první' : `Ukázat všechna auta (${cars.length})`}</button>` : ''}
            ${team.length ? `<h3>Kdo pojede první?</h3><div class="kv-lead">${team.map(v => { const q = getConvoyDriver(v); return `<button type="button" data-kv="lead" data-id="${txt(v.id)}" aria-pressed="${String(v.id) === p.lead}"><b>${txt(q.name.split(' ')[0])}</b><small>${getConvoyLead(q).t}</small></button>`; }).join('')}</div><p class="kv-say"><b>${lead.t}:</b> ${lead.s}.</p>` : ''}
            <div class="kv-end"><p>${miss ? `Vyber ještě ${carsText(miss)}.` : `<strong>Asi ${kc(getConvoyPay(o, team, lead))}</strong> dohromady, i s prémií za společný dojezd.${wait >= 1 ? ` Vyrazí, až bude doma ${txt(last.model)}, ${getBusyText(last)}.` : ' Vyrazí hned.'}`}</p><div class="kv-keys"><button type="button" class="btn btn-green" data-kv="go" ${miss ? 'disabled' : ''}>Vypravit konvoj</button><button type="button" class="btn" data-kv="no">Teď ne</button></div></div>`;
    } else if (r) {
        const team = getConvoyTeam(), road = r.phase === 'road', on = team.filter(isConvoyRide), part = on.length ? Math.min(...on.map(v => numOr(v.progress, 0))) / 100 : 1, sleep = road && on.some(v => { const d = getConvoyDriver(v); return d && d.restUntil > getGameMinute(); }), stuck = on.find(v => v.isBroken);
        main = `<div class="kv-top">${convoyArt(r.kind)}<div><h2>${k.n}</h2><p>${road ? stuck ? `${txt(stuck.model)} má poruchu, ostatní na něj čekají.` : sleep ? 'Všichni spí na jednom parkovišti. Ráno pojedou dál.' : `Konvoj je na cestě do města ${r.dest}. První jede ${txt(r.lead)}.` : 'Auta se sjíždějí domů. Jakmile budou všechna, vyrazí sama.'}</p>${road ? getRoad(part) : ''}</div></div>
            <div class="kv-cars">${team.map((v, i) => { const why = road ? isConvoyRide(v) ? k.parts[i % k.parts.length] : 'už je v cíli' : getConvoyWait(v) || 'připravené doma'; return `<div>${getConvoyRow(v, why.toLowerCase())}<i>${road ? '' : getConvoyWait(v) ? '' : '✓'}</i></div>`; }).join('')}</div>
            <div class="kv-end"><p><b>${(CONVOY_LEAD[r.style] || CONVOY_LEAD.normal).t}:</b> ${(CONVOY_LEAD[r.style] || CONVOY_LEAD.normal).s}.</p><div class="kv-keys">${road ? on.length ? '<button type="button" class="btn btn-green" data-kv="ride">Jet s konvojem</button>' : '' : '<button type="button" class="btn" data-kv="stop">Zrušit přípravu</button>'}</div></div>`;
    } else {
        const few = getConvoyCars().length, soon = old && c.next > state.day; main = old && soon && state.day - old.day < CONVOY_AGAIN ? `<div class="kv-top">${convoyArt(old.kind)}<div><h2>Konvoj dojel</h2><p>${getConvoyKind(old).end}</p><p class="kv-what"><b>${old.dest}</b><span>${carsText(old.cars)}</span><span>${kc(old.pay)}</span></p><p>Další velká zakázka přijde za pár dní.</p></div></div>`
            : `<div><h2>Teď žádný konvoj nejede</h2><p>${few < CONVOY_MIN ? `Velké zakázky jsou pro ${CONVOY_MIN} auta najednou. Zatím ${few === 1 ? 'máš jedno, které může jet' : few ? `máš ${few}, která můžou jet` : 'tu žádné volné není'}.` : 'Velké zakázky chodí jednou za pár dní. Dáme ti vědět na Domů.'}</p></div>`;
    }
    const seen = id => c.done.find(q => q.kind === id), n = CONVOYS.filter(q => seen(q.id)).length;
    return `<section class="kv-main">${main}</section><section class="kv-album"><h2>Co už jsme převezli</h2><p>${n} z ${CONVOYS.length}</p><div>${CONVOYS.map(q => { const s = seen(q.id); return `<figure class="${s ? 'on' : ''}">${convoyArt(q.id)}<figcaption>${s ? `${q.n}<small>${s.dest}, den ${s.day}</small>` : 'Ještě přijde'}</figcaption></figure>`; }).join('')}</div></section>`;
}
function renderConvoy() { const el = document.getElementById('convoy-box'); if (!el || getActiveTab() !== 'convoy') return; const c = getConvoy(); c.seen = true; c.news = false; putTower(el, getConvoyHtml()); }
// Řádek na Domů: nová nabídka nebo dojezd, dokud se na něj hráč nepodívá
function getConvoyNews() {
    const c = getConvoy(); if (c.news && c.done[0]) return { t: 'Konvoj dojel', s: `${getConvoyKind(c.done[0]).n}, ${c.done[0].dest}`, tab: 'convoy' };
    return c.offer && !c.seen ? { t: 'Velká zakázka pro konvoj', s: `${getConvoyKind(c.offer).n}, ${c.offer.dest}`, tab: 'convoy' } : null;
}
document.getElementById('convoy-box').addEventListener('click', e => {
    const b = e.target.closest('[data-kv]'); if (!b) return; const c = getConvoy(), p = c.offer && getConvoyPick(c.offer);
    ({ all: () => { convoyView.all = !convoyView.all; renderConvoy(); }, car: () => toggleConvoyCar(b.dataset.id), lead: () => { p.lead = b.dataset.id; renderConvoy(); }, go: () => startConvoy(p.team, p.lead), no: refuseConvoy, stop: () => cancelConvoy(), ride: () => { const v = getConvoyTeam().find(isConvoyRide); if (v) goWithCar(v.id); } })[b.dataset.kv]();
});
