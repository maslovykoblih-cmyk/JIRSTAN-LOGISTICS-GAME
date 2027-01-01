// ============================================================
// DNES: jedna zvláštní zakázka na každý den, týden na jeden pohled a nátěry podle ročního období
// Vynechaný den nic nestojí a nic netiká. Rozepsaná zakázka se dá dovézt i zítra. Všechno je v state.daily, předloha podklady/styl-hry.html#dnes.
// ============================================================

const DAILY_PAY = 2, DAILY_GOAL = 5, DAILY_REP = 3; // dvojnásobek běžné jízdy, kolik dní v týdnu stačí na nátěr, reputace, když už má hráč všechny čtyři
const WEEK_DAYS = ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'];
const DAILY_JOBS = {
    spring: ['Sazenice do botanické zahrady', 'Tulipány na náměstí', 'Ptačí budky do školky', 'Houpačky na hřiště', 'Kola do půjčovny', 'Stromky do parku'],
    summer: ['Bazény na koupaliště', 'Zmrzlina na festival', 'Stany na dětský tábor', 'Pódium na koncert', 'Loďky na přehradu', 'Slunečníky na pláž'],
    autumn: ['Dýně na slavnost', 'Jablka do moštárny', 'Draci na drakiádu', 'Knihy do knihovny', 'Seno do zoo', 'Lavice do školy'],
    winter: ['Vánoční strom na náměstí', 'Dárky na besídku', 'Lyže do půjčovny', 'Kluziště na náměstí', 'Betlém do muzea', 'Krmítka do parku']
};
// Nátěry se nedají koupit. V barvě auta je jméno období, barvu a jméno čte getCarColor v core.js.
const SEASON_PAINTS = {
    spring: { id: 'spring', n: 'Jarní růžová', c: '#ff9fc4' }, summer: { id: 'summer', n: 'Letní žlutá', c: '#ffd23d' },
    autumn: { id: 'autumn', n: 'Podzimní oranžová', c: '#e8702a' }, winter: { id: 'winter', n: 'Zimní ledová', c: '#a9dcff' }
};
const SEASON_CARDS = { spring: ['styl/obdobi_jaro.webp', '#ffb3d1'], summer: ['styl/obdobi_leto.webp', '#ffd84a'], autumn: ['styl/obdobi_podzim.webp', '#ff9d52'], winter: ['styl/obdobi_zima.webp', '#a9dcff'] };

const getToday = () => Math.max(1, Math.floor(numOr(state.day, 1)));
const getWeekStart = day => day - (day - 1) % 7; // den 1 je pondělí
const isWeekDone = start => state.daily.done.filter(d => getWeekStart(d) === start).length >= DAILY_GOAL;
// Losuje se z čísla dne, ne náhodou: stejný den nabídne po načtení hry to samé
const dailyPick = (list, salt) => list[baseHash(`${salt} ${getToday()} ${state.currentSaveSlot || 1}`) % list.length];

function makeDaily() {
    const types = ['van', 'solo', 'semi'].filter(t => state.vehicles.some(v => v.type === t && !isBranchVehicle(v))); if (!types.length) return null;
    ensureCityPrices();
    const day = getToday(), type = dailyPick(types, 'auto'), towns = Object.keys(CITIES).filter(c => c !== 'Jirstanov' && !CITIES[c].isOverseas && (type === 'semi' || CZ_CITIES.includes(c)));
    const season = getSeason().id, jobs = DAILY_JOBS[season], cargo = jobs[(baseHash('týden ' + getWeekStart(day)) + day) % jobs.length], dest = dailyPick(towns, 'město'), dist = getRouteKm('Jirstanov', dest), why = [['daily', DAILY_PAY - 1]];
    return { id: `den${day}`, daily: day, season, type, dest, dist, cargo, why, pay: Math.floor(priceRide(getRidePay(type, dist) * DAILY_PAY, type, dist, cargo, dest, why)) };
}
// Doplní chybějící záznam (stará hra) a ráno připraví novou zakázku. Volá se po načtení a každý den (simulation.js).
function prepareDaily() {
    const old = state.daily && typeof state.daily === 'object' ? state.daily : {}, day = getToday();
    state.daily = { day: 0, offer: null, seen: 0, ...old, done: Array.isArray(old.done) ? old.done.filter(Number.isFinite).slice(-14) : [], paints: Array.isArray(old.paints) ? old.paints.filter(p => SEASON_PAINTS[p]) : [] };
    const o = state.daily.offer; if (state.daily.day !== day || !o && state.vehicles.length || o && !CITIES[o.dest]) { state.daily.day = day; state.daily.offer = makeDaily(); }
}
const getDailyRide = () => getRides(j => j.daily === getToday())[0];
// Dnešní stav: nabídka, auto na cestě, nebo hotovo
function getDaily() {
    if (!state.daily || state.daily.day !== getToday()) prepareDaily();
    const ride = getDailyRide(), done = state.daily.done.includes(getToday()), o = state.daily.offer; return { ride, done, offer: ride || done ? null : o };
}
const getDailyOffers = () => { const o = state.daily && getDaily().offer; return o ? [o] : []; }; // pro findOffer (freight.js)

// Auto dorazilo. Den se počítá podle toho, kdy zakázka platila, ne kdy dojela.
function dailyDelivered(job) {
    if (!state.daily) prepareDaily();
    const s = state.daily, week = getWeekStart(job.daily); if (s.done.includes(job.daily)) return;
    const before = isWeekDone(week); s.done.push(job.daily); const left = DAILY_GOAL - s.done.filter(d => getWeekStart(d) === week).length;
    if (before || left > 0) notify('DENNÍ ZAKÁZKA', `${job.cargo}: doručeno.${left > 0 ? ` Do nátěru ${left === 1 ? 'zbývá 1 den' : `zbývají ${left} dny`}.` : ''}`, 'success');
    else {
        const p = [job.season, ...Object.keys(SEASON_PAINTS)].find(x => SEASON_PAINTS[x] && !s.paints.includes(x));
        if (p) { s.paints.push(p); notify('NOVÝ NÁTĚR', `${SEASON_PAINTS[p].n} je tvoje. Natřít s ní můžeš kterékoli auto v Zakázkách na záložce Dnes.`, 'success'); }
        else { addReputation(DAILY_REP, 'pět denních zakázek za týden'); notify('DENNÍ ZAKÁZKA', `Pět dní za týden. Lidé o firmě mluví, reputace +${DAILY_REP}.`, 'success'); }
    }
    renderToday();
}
// Klepnutí natře, druhé klepnutí vrátí původní barvu
function paintCar(id, paint) {
    const v = state.vehicles.find(x => String(x.id) === String(id)); if (!v || !state.daily.paints.includes(paint) || v.color === 'gold') return;
    if (v.color === paint) { if (v.colorBefore) v.color = v.colorBefore; else delete v.color; delete v.colorBefore; }
    else { if (!SEASON_PAINTS[v.color]) v.colorBefore = v.color || ''; v.color = paint; }
    saveGame(); renderToday(); renderFleet();
}

const today = { paint: '', all: false }, PAINT_CARS = 6; // kolik aut je v nátěrech vidět hned
const TODAY_OK = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>';
function getPaintPanel() {
    const own = state.daily.paints; if (!own.length) return '';
    const p = own.includes(today.paint) ? today.paint : own[own.length - 1], cars = state.vehicles.filter(v => v.color !== 'gold'), more = cars.length - PAINT_CARS, shown = today.all ? cars : cars.slice(0, PAINT_CARS);
    const who = v => { const d = state.drivers.find(x => String(x.id) === String(v.driverId)); return d ? d.name : 'bez řidiče'; };
    return `<section class="td-paint glass"><h3>Tvoje nátěry</h3><div class="td-dots" role="group" aria-label="Nátěr">${own.map(x => `<button type="button" data-paint="${x}" aria-pressed="${x === p}"><i style="--c:${SEASON_PAINTS[x].c}"></i>${SEASON_PAINTS[x].n}</button>`).join('')}</div>
        <div class="td-cars${today.all ? ' all' : ''}" role="group" aria-label="Které auto natřít">${shown.map(v => `<button type="button" data-car="${txt(v.id)}" data-with="${p}" aria-pressed="${v.color === p}" style="--c:${SEASON_PAINTS[p].c}"><img src="${txt(getCarPhoto(v.model))}" alt="" onerror="imgFallback(this)"><span>${txt(v.model)}<small>${txt(who(v))}</small></span></button>`).join('')}</div>${more > 0 ? `<button type="button" class="td-more" data-t="cars">${today.all ? 'Ukázat jen první' : `Ukázat všechna auta (${cars.length})`}</button>` : ''}</section>`;
}
function renderToday() {
    const box = document.getElementById('today-box'); if (!box || !document.getElementById('tab-today').classList.contains('active')) return;
    const { ride, done, offer } = getDaily(), day = getToday(), start = getWeekStart(day), n = state.daily.done.filter(d => getWeekStart(d) === start).length, o = offer || ride && ride.j, now = getSeason().id;
    const head = o ? `<h2>${txt(o.cargo)},<br>${txt(o.dest)}</h2><strong>${kc(o.pay)}</strong><p>${ride ? `Veze ji ${txt(ride.v.model)}.` : `Dvojnásobek běžné jízdy, ${cs(o.dist)} km. ${{ van: 'Stačí dodávka', solo: 'Pojede sólo náklaďák', semi: 'Pojede kamion' }[o.type]}. Platí celý dnešek a dovézt ji můžeš i zítra.`}</p>`
        : done ? '<h2>Dnešní zakázka<br>je doručená</h2><p>Další přijde zítra ráno.</p>' : '<h2>Zítra ráno přijde<br>nová zakázka</h2><p>Potřebuješ k ní auto doma v Evropě.</p>';
    const key = offer ? '<button type="button" class="btn btn-green" data-t="take">Vzít zakázku</button>' : ride ? '<button type="button" class="btn btn-green" data-t="map">Ukázat na mapě</button>' : '';
    const prize = n >= DAILY_GOAL ? 'Tenhle týden máš splněno.' : `Za ${DAILY_GOAL} splněných dní v týdnu dostaneš nátěr na auta. Když nějaký vynecháš, o nic nepřijdeš.`;
    const html = `<section class="td-job glass">${head}<div class="td-week" role="img" aria-label="Splněné dny tohoto týdne: ${n}">${WEEK_DAYS.map((d, i) => { const ok = state.daily.done.includes(start + i); return `<div class="${ok ? 'on' : ''}${start + i === day ? ' now' : ''}"><i>${ok ? TODAY_OK : ''}</i>${d}</div>`; }).join('')}</div><p>${prize}</p>${key ? `<div class="hm-keys">${key}</div>` : ''}</section>
        <div class="td-side"><div class="td-year" role="group" aria-label="Roční období">${SEASONS.map(s => `<button type="button" data-t="season" aria-pressed="${s.id === now}" style="--b:${SEASON_CARDS[s.id][1]}"><img src="${SEASON_CARDS[s.id][0]}" alt=""><span>${s.n}<small>${s.goods[0]}, ${s.goods[1].toLowerCase()}</small></span></button>`).join('')}</div>${getPaintPanel()}</div>`;
    if (box.dataset.html === html) return;
    const on = box.contains(document.activeElement) ? document.activeElement.dataset : null; box.dataset.html = html; box.innerHTML = html;
    if (on) { const b = [...box.querySelectorAll('button')].find(x => Object.keys(on).length && Object.keys(on).every(k => k === 'with' || x.dataset[k] === on[k])); if (b) b.focus({ preventScroll: true }); }
}
function openToday() { if (!state.daily) prepareDaily(); state.daily.seen = getToday(); renderToday(); refreshDots(); }
document.getElementById('today-box').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.paint) { today.paint = d.paint; renderToday(); } else if (d.car) paintCar(d.car, d.with);
    else if (d.t === 'cars') { today.all = !today.all; renderToday(); } else if (d.t === 'season') openSeasons(); else if (d.t === 'map') { const r = getDailyRide(); if (r) showOnMap('truck', String(r.v.id)); } else takeJobModal(state.daily.offer.id);
});
