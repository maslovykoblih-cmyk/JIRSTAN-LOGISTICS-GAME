// ============================================================
// POVĚST: co se o firmě říká, z čeho je známá a co jí dobré jméno přináší
// Reputace (0 až 200) zůstává, jak byla. Nad ní je deset stupňů jména, prvních pět za reputaci a dalších pět za to, co firma dokázala (povest-cesty.js). Jednou získaný stupeň už nikdy nezmizí, i kdyby reputace klesla.
// Podle toho, jak firma jezdí, je známá pro spolehlivost, pěkná auta nebo dobré srdce. Podle toho se ozývají lidé, kteří o ní slyšeli.
// state.renown = { ok, top, seen, by: { jizdy, auta, srdce }, today: { n, late, nice, good }, log: [{ day, why, d }] }
// Plakáty jsou v promo.js, dveře od laboratoře ve vyzkum-objevy.js. Jejich zakázky navíc dělá také makeKnownOffer().
// ============================================================

// rep = od jaké reputace, offers = kolik zvláštních zakázek se ozve naráz, pay = o kolik víc zaplatí
const RENOWN = [
    { rep: 0, n: 'Neznámá firma', say: 'Zatím tě znají hlavně sousedé.', offers: 0, pay: 0 },
    { rep: 110, n: 'Známá v okolí', say: 'V okolí už si tvoje auta lidé spojí se jménem.', gain: 'Lidé, kteří o tobě slyšeli, si sami řeknou o odvoz.', offers: 1, pay: 0 },
    { rep: 130, n: 'Zavedená firma', say: 'Kdo něco potřebuje odvézt, vzpomene si na tebe.', gain: 'O práci se hlásí i zkušený řidič a zvláštní zakázky platí o 5 % líp.', offers: 1, pay: 0.05 },
    { rep: 160, n: 'Jméno v kraji', say: 'Od hranic k hranicím kraje tě znají na každé pumpě.', gain: 'Jednou za čtrnáct dní přijede do servisu zákazník navíc, zvláštní zakázky jsou dvě a platí o 8 % líp.', offers: 2, pay: 0.08 },
    { rep: 190, n: 'Pojem', say: 'Když se řekne kamion, řekne se Jirstan.', gain: 'Jirstanov kvůli tobě vyvěsil praporky a zvláštní zakázky platí o 10 % líp.', offers: 2, pay: 0.1 },
    { n: 'Jméno v republice', say: 'Ať přijedeš do kteréhokoli města, někdo ti zamává.', gain: 'Zvláštní zakázky na tebe čekají tři.', offers: 3, pay: 0.1 },
    { n: 'Známá za hranicemi', say: 'Na hranicích už tě zdraví jménem.', gain: 'Pořád na tebe čeká i zakázka do ciziny.', offers: 3, pay: 0.1 },
    { n: 'Vzor pro ostatní', say: 'Jiné firmy se jezdí dívat, jak to děláš.', gain: 'Do servisu přijede zákazník navíc každý týden.', offers: 3, pay: 0.1 },
    { n: 'Evropská značka', say: 'Tvoje auta poznají od Londýna po Bukurešť.', gain: 'Zvláštní zakázky platí o 12 % líp.', offers: 3, pay: 0.12 },
    { n: 'Legenda', say: 'Děti si na silnici hrají na Jirstan.', gain: 'O práci se hlásí další zkušený řidič a zvláštní zakázky platí o 15 % líp.', offers: 3, pay: 0.15 }
];
const RENOWN_KEEP = 0.93, RENOWN_LOG = 8, KNOWN_DAYS = 3; // kolik ze včerejška zůstane, kolik změn se pamatuje, kolik dní zvláštní zakázka počká
const SKILLED_LEVEL = 3, GUEST_AT = [12, 14], GUEST_EVERY = 14;             // úroveň zkušeného zájemce o práci a hodiny, kdy přijede zákazník servisu navíc
// Z čeho je firma známá
const RENOWN_BY = {
    jizdy: { n: 'Spolehlivost', c: '#3f8cff', say: 'Roste za jízdy doručené včas.', known: 'Vědí, že přijedeš včas.' },
    auta: { n: 'Pěkná auta', c: '#ff9f1c', say: 'Roste za jízdy čistým a vylepšeným autem.', known: 'Za tvými auty se lidé otáčejí.' },
    srdce: { n: 'Dobré srdce', c: '#ff5d8f', say: 'Roste za splněná přání řidičů i Jirstanova a za dobrou náladu ve firmě.', known: 'Mluví se o tom, jak se staráš o lidi.' }
};
// Kdo se ozve sám. Náklady schválně nejsou zboží z trhu, aby jízda nehýbala cenami. car = jen pro tenhle druh auta, abroad = do ciziny.
const KNOWN = {
    jizdy: { n: 'Spoléhají na tebe', loads: ['Vstupenky na koncert', 'Kulisy pro divadlo', 'Učebnice na první školní den', 'Stany na festival', 'Poháry pro vítěze'] },
    auta: { n: 'Líbí se jim tvoje auta', loads: ['Svatební výzdoba', 'Veterán na výstavu', 'Sochy do galerie', 'Klavír do síně', 'Květiny na ples'] },
    srdce: { n: 'Slyšeli, že pomáháš', loads: ['Hračky do školky', 'Knížky do nemocnice', 'Pelíšky do útulku', 'Lavičky k domovu pro seniory', 'Kola pro dětský tábor'] },
    okoli: { n: 'Viděli tvůj plakát', loads: ['Stěhování babičky', 'Skříň po dědovi', 'Nová kuchyně', 'Dětský pokoj', 'Zahradní altán'] },
    zelena: { n: 'Zelená zakázka', loads: ['Solární panely', 'Sazenice stromků', 'Včelí úly', 'Dřevěné kompostéry'] },
    zahranici: { n: 'Zahraniční zakázka', abroad: true, loads: ['Skleněné ozdoby', 'Loutky na výstavu', 'Křišťálový lustr', 'Harmoniky'] },
    nadmerny: { n: 'Nadměrný náklad', car: 'semi', loads: ['Lopatka větrníku', 'Zvon do věže', 'Kus mostu', 'Plachetnice', 'Kolotoč'] }
};

const getRenownLevel = rep => RENOWN.reduce((a, x, i) => x.rep !== undefined && rep >= x.rep ? i : a, 0); // jen stupně za reputaci
// Srovná uložený stav, i starý nebo poškozený. Firma ze starší hry dostane svůj stupeň rovnou a bez oznámení.
function getRenown() {
    let r = state.renown; if (r && r.ok === 1 && r.by && r.today && Array.isArray(r.log)) return r; r = r && typeof r === 'object' ? r : {};
    const part = (x, def) => Math.max(0, Math.min(100, numOr(x, def))), by = r.by || {}, t = r.today || {}, n = x => Math.max(0, numOr(x, 0)), top = Math.max(getRenownLevel(numOr(state.reputation, 100)), Math.min(RENOWN.length - 1, Math.floor(n(r.top))));
    return state.renown = { ok: 1, top, seen: Math.min(top, numOr(r.seen, top)), by: { jizdy: part(by.jizdy, 50), auta: part(by.auta, 30), srdce: part(by.srdce, 30) }, today: { n: n(t.n), late: n(t.late), nice: n(t.nice), good: n(t.good) }, log: (Array.isArray(r.log) ? r.log : []).filter(x => x && typeof x.why === 'string' && Number.isFinite(x.d)).slice(-RENOWN_LOG) };
}
const getRenownTop = () => getRenown().top;
const getRenownStep = () => RENOWN[getRenownTop()];

// Volá addReputation (effects.js) po každé změně. Stejný důvod ve stejný den se sčítá do jednoho řádku.
function noteRenown(d, why) {
    if (!state || !d) return; const r = getRenown();
    if (why) { const i = r.log.findIndex(x => x.day === state.day && x.why === why && x.d > 0 === d > 0), old = i < 0 ? null : r.log.splice(i, 1)[0]; r.log.push({ day: state.day, why, d: Math.round((d + (old ? old.d : 0)) * 100) / 100 }); if (r.log.length > RENOWN_LOG) r.log.shift(); }
    const l = getRenownLevel(state.reputation); if (l > r.top) raiseRenown(l);
}
function raiseRenown(l) {
    getRenown().top = l; addKnownOffers();
    notify('DOBRÉ JMÉNO', `${RENOWN[l].n}! ${RENOWN[l].gain}`, 'gold'); pushToTicker(`<b>DOBRÉ JMÉNO:</b> JIRSTAN je teď ${RENOWN[l].n.toLowerCase()}.`, 'success');
}
// Každá doručená jízda autem (engine.js)
function noteRide(v, late) { const t = getRenown().today; t.n++; if (late) t.late++; noteWayRide(v, late); if (numOr(v.cleanliness, 100) >= 70) t.nice += (v.upgrades || []).length >= 2 || v.color ? 1 : 0.5; }
function addGoodDeed(n = 1) { getRenown().today.good += n; }
// Každé ráno (simulation.js). Počítají se podíly, ne počty, takže malá firma může být známá stejně jako velká. Den bez jízd nic nezhorší.
function renownDaily() {
    const r = getRenown(), t = r.today, mood = state.drivers.length ? state.drivers.reduce((s, d) => s + numOr(d.morale, 100), 0) / state.drivers.length : 0, way = {}, move = (k, part) => { way[k] = part; r.by[k] = Math.max(0, Math.min(100, r.by[k] * RENOWN_KEEP + 100 * (1 - RENOWN_KEEP) * part)); };
    if (t.n) { move('jizdy', 1 - t.late / t.n); move('auta', t.nice / t.n); } if (t.n || t.good) move('srdce', Math.min(1, t.good * 0.6 + (mood >= 80 ? 0.5 : 0)));
    r.today = { n: 0, late: 0, nice: 0, good: 0 }; wayDaily(way); addKnownOffers(true); promoDaily(); renderRenown();
}
const getRenownBy = () => Object.keys(RENOWN_BY).sort((a, b) => getRenown().by[b] - getRenown().by[a])[0];

// --- Kdo se ozve sám ---
// Zakázka na běžné burze za běžnou cenu, jen náklad je zajímavější a lidé počkají
function makeKnownOffer(kind) {
    const k = KNOWN[kind], own = [...new Set(state.vehicles.filter(v => !isBranchVehicle(v)).map(v => v.type))].filter(t => LOAD_PIECES[t] && (!k.car || t === k.car)); if (!own.length) return null;
    const type = pickOne(own), near = Object.keys(CITIES).filter(c => c !== 'Jirstanov' && !CITIES[c].isOverseas && (CITIES[c].continent === 'Europe' || CITIES[c].region === 'Europe') && CZ_CITIES.includes(c) !== !!k.abroad); if (!near.length) return null;
    let dest = pickOne(near); if (k.abroad) for (let i = 0; i < 2; i++) { const o = pickOne(near); if (getRouteKm('Jirstanov', o) < getRouteKm('Jirstanov', dest)) dest = o; }
    const dist = getRouteKm('Jirstanov', dest), pay = RENOWN_BY[kind] ? getRenownStep().pay + (kind === 'auta' ? getWayFx('auta', 'pay') : 0) : 0, loads = kind === 'auta' && getWayFx('auta', 'offers') > 1 ? [...k.loads, ...FILM_LOADS] : k.loads, why = pay ? [['known', pay]] : [], used = state.offers.map(o => o.cargo), cargo = pickOne(loads.filter(c => !used.includes(c)).length ? loads.filter(c => !used.includes(c)) : loads);
    return { id: newRideId(), type, dest, dist, cargo, reqLic: null, isBlackMarket: false, isVIP: false, factionId: null, known: kind, until: state.day + KNOWN_DAYS, why, pay: priceRide(Math.floor(getRidePay(type, dist) * (1 + pay)), type, dist, cargo, dest, why) };
}
const getKnownOffers = () => (state.offers || []).filter(o => o && KNOWN[o.known] && numOr(o.until, 0) >= state.day);
// Kolik kterých zakázek teď má čekat: za jméno firmy, za plakát a za výzkum
function getKnownPlan() { const by = getRenownBy(), plan = { [by]: getRenownStep().offers }; for (const k in WAYS) plan[k] = numOr(plan[k], 0) + getWayFx(k, 'offers'); if (isPromoOn('paper')) plan.okoli = 2; if (getRenownTop() >= 6) plan.zahranici = 1; const lab = getLabOffers(); for (const k in lab) plan[k] = Math.max(numOr(plan[k], 0), lab[k]); return plan; }
function addKnownOffers(tidy) {
    if (!Array.isArray(state.offers)) return; if (tidy) state.offers = state.offers.filter(o => !o.known || numOr(o.until, 0) >= state.day);
    const plan = getKnownPlan(), names = Object.keys(RENOWN_BY), count = f => state.offers.filter(o => f(o.known)).length; let room = names.reduce((a, k) => a + plan[k], 0) - count(k => names.includes(k)); // zakázky všech tří cest mají dohromady svůj počet, i když se změní, čím je firma nejznámější
    for (const kind in plan) { const mine = names.includes(kind), have = Math.max(count(k => k === kind), mine ? plan[kind] - room : 0); for (let i = have; i < plan[kind]; i++) { const o = makeKnownOffer(kind); if (o) { state.offers.unshift(o); if (mine) room--; } } }
    if (getActiveTab() === 'auction') renderAuction();
}

// --- Co jméno přináší jinde ---
const getServiceGuests = () => (getRenownTop() >= 3 && state.day % (getRenownTop() >= 7 ? GUEST_EVERY / 2 : GUEST_EVERY) === 0 ? 1 : 0) + (isPromoOn('social') ? 1 : 0);                                   // servis-jmeno.js
const getSkilledCount = () => (getRenownTop() >= 2 ? 1 : 0) + (getRenownTop() >= 9 ? 1 : 0) + getWayFx('srdce', 'hire') + (isPromoOn('radio') ? 1 : 0);                                    // drivers.js
const getApplicantCount = () => 3 + (state.tech.includes('recruit') ? 1 : 0) + (isPromoOn('radio') ? 1 : 0);
const hasTownFlags = () => getRenownTop() >= 4 || isPromoOn('esport');                                                         // mestecko-obraz.js
// Cedule u základny na mapě: běžící plakát, nebo jak je firma známá
function getMapSign() { const p = getRunningPoster(); return p ? `„${p.say}“` : getRenownTop() ? RENOWN[getRenownTop()].n : ''; }
// Řádek na Domů, dokud se hráč nepodívá
function getRenownNews() { const r = getRenown(); return r.top > r.seen ? { t: `Nový stupeň: ${RENOWN[r.top].n.toLowerCase()}`, s: RENOWN[r.top].gain, tab: 'povest' } : null; }

// --- Stránka ---
const renownView = { part: 'jmeno' };
function openRenown(part = 'jmeno') { renownView.part = part; openTab('povest'); }
function getRenownHtml() {
    const r = getRenown(), now = RENOWN[r.top], next = RENOWN[r.top + 1], best = getRenownBy(), rep = next && next.rep !== undefined, left = rep ? Math.max(1, Math.ceil(next.rep - numOr(state.reputation, 100))) : 0, low = numOr(state.reputation, 100) < 100;
    return `<section class="pv-jmeno"><h1>${now.n}</h1><p>${now.say} ${RENOWN_BY[best].known}</p>
            <ol class="pv-cesta">${RENOWN.map((x, i) => `<li class="${i <= r.top ? 'je' : ''}${i === r.top ? ' tady' : ''}${i < r.top - 1 || i > r.top + 2 ? ' dal' : ''}"><i></i><b>${x.n}</b></li>`).join('')}</ol>
            <p class="pv-dal">${!next ? 'Výš už to nejde. ' : rep ? `Do dalšího stupně chybí <b>${left} ${plural(left, 'bod', 'body', 'bodů')} reputace</b>. ` : `Na stupeň ${next.n} stačí <b>dvě z těchto tří věcí</b>, nový stupeň přijde ráno. `}Jednou získané jméno ti zůstane napořád.</p>${next && !rep ? getGoalsHtml(r.top + 1) : ''}
            ${low ? `<button type="button" class="btn" data-pv="crisis">Krizový management za ${kc(CAMPAIGNS.crisis.cost)}, reputace zpátky na 100</button>` : ''}</section>
        ${getWaysHtml()}
        <section class="pv-blok"><h2>Co ti jméno přináší</h2><ul class="pv-dava">${RENOWN.slice(1, r.top + 2).map((x, i) => `<li class="${i < r.top ? 'je' : ''}"><b>${x.n}</b><span>${x.gain}</span></li>`).reverse().join('')}</ul></section>
        <section class="pv-blok"><h2>Co se o tobě povídalo</h2>${r.log.length ? `<ul class="pv-log">${[...r.log].reverse().map(x => { const ago = state.day - x.day; return `<li><span>${txt(x.why[0].toUpperCase() + x.why.slice(1))}<small>${ago <= 0 ? 'dnes' : ago === 1 ? 'včera' : `před ${ago} dny`}</small></span><b class="${x.d > 0 ? 'plus' : 'minus'}">${fxNumber(x.d, false)}</b></li>`; }).join('')}</ul>` : '<p>Zatím nic. Stačí poslat auto a doručit včas.</p>'}</section>`;
}
function renderRenown() {
    const el = document.getElementById('povest-box'); if (!el || getActiveTab() !== 'povest') return; const r = getRenown(), promo = renownView.part === 'plakat', polep = renownView.part === 'polep'; r.seen = r.top;
    if (!el.firstChild) el.innerHTML = '<div class="pv-tabs"></div><div class="pv-telo"></div>';
    putTower(el.firstChild, `<div class="sv-tabs" role="group" aria-label="Pověst">${[['jmeno', 'Jméno firmy'], ['plakat', 'Plakáty'], ['polep', 'Polep aut']].map(([k, n]) => `<button type="button" data-pv="part-${k}" data-ve="part-${k}" aria-pressed="${renownView.part === k}">${n}</button>`).join('')}</div>`);
    el.lastChild.className = 'pv-telo ' + renownView.part;
    const box = el.lastChild, typing = document.activeElement && document.activeElement.id === 'pm-say', at = typing && document.activeElement.selectionStart, row = box.querySelector('.pm-kdo'), x = row ? row.scrollLeft : 0;
    putTower(box, polep ? getPolepHtml() : promo ? getPromoHtml() : getRenownHtml()); if (polep) drawPolep(box); const again = box.querySelector('.pm-kdo'); if (again) again.scrollLeft = x; if (typing) { const i = document.getElementById('pm-say'); if (i) { i.focus({ preventScroll: true }); i.setSelectionRange(at, at); } }
}
document.getElementById('povest-box').addEventListener('click', e => {
    const b = e.target.closest('[data-pv]'); if (!b) return; const k = b.dataset.pv;
    if (k.startsWith('part-')) renownView.part = k.slice(5); else if (k.startsWith('way-')) pickWay(k.slice(4)); else if (k === 'crisis') buyMarketing('crisis'); else if (!clickPolep(k) && !clickPromo(k)) return;
    renderRenown();
});
