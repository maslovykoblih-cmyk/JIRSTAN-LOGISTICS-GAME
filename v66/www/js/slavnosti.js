// ============================================================
// SLAVNOSTI V JIRSTANOVĚ: v každém ročním období jedna, každý rok jiná
// Týden předem městečko řekne, co by potřebovalo dovézt. Jde to po jednom autě, konvojem, nebo vůbec: pak slavnost proběhne menší a nic se neděje.
// Jízdy se platí jako každá jiná. V den slavnosti stoupne řidičům nálada, obrázek města ožije a fotka zůstane v příběhu firmy (O korporaci).
// state.town.fest = { id, day, from, got, seen, on, full } nebo null, state.town.photos = [{ id, day, full }]. Obrázek kreslí mestecko-obraz.js, zimní vrstvy a místa jsou v mestecko-zima.js.
// ============================================================

const FEST_AT = 6, FEST_NEED = 3, FEST_MOOD = 8, FEST_MOOD_SMALL = 3, FEST_PHOTOS = 40; // kolikátý den období slavnost je, kolik věcí je potřeba, nálada po velké a po menší slavnosti, kolik fotek zůstane
// parts = co se vozí. V názvech nesmí být zboží z trhu ani sezónní zboží, jinak by jízda hýbala cenami.
const FESTS = {
    pout: { n: 'Jarní pouť', when: 'spring', img: 'slavnost_pout', c: '#ff9ec4', parts: ['Kolotoč', 'Pouťové stánky', 'Cukrová vata'], say: 'Na kopci by se točil kolotoč, jen ho sem musí někdo dovézt.', end: 'Kolotoč se točil do večera a všude voněla cukrová vata.' },
    velikonoce: { n: 'Velikonoce', when: 'spring', img: 'slavnost_velikonoce', c: '#ffe27a', parts: ['Malovaná vajíčka', 'Kytky na náměstí', 'Upečení beránci'], say: 'Náměstí chce být plné kytek a malovaných vajíček.', end: 'Děti našly všechna vajíčka kromě jednoho. Hledá se dál.' },
    carodejnice: { n: 'Čarodějnice a májka', when: 'spring', img: 'slavnost_carodejnice', c: '#ffb07a', parts: ['Dřevo na oheň', 'Májka', 'Buřty'], say: 'Chybí dřevo na oheň a májka, která bude vidět až z dálnice.', end: 'Májka stojí rovně a u ohně se zpívalo.' },
    dendeti: { n: 'Den dětí', when: 'spring', img: 'slavnost_dendeti', c: '#8fd3ff', parts: ['Skákací hrad', 'Zmrzlinový stánek', 'Balonky'], say: 'Děti si přejí skákací hrad. Dospělí taky, ale neřeknou to.', end: 'Ve skákacím hradu nakonec skákala i paní starostka.' },
    kino: { n: 'Letní kino', when: 'summer', img: 'slavnost_kino', c: '#c5a6ff', parts: ['Plátno a promítačka', 'Lehátka pro diváky', 'Popcorn'], say: 'Film pod širým nebem. Louka už je, chybí plátno.', end: 'Na konci filmu se tleskalo a nikdo nechtěl domů.' },
    sraz: { n: 'Sraz kamionů', when: 'summer', img: 'slavnost_sraz', c: '#7fd9e8', parts: ['Pódium', 'Aparatura', 'Občerstvení'], say: 'Přijedou kamiony z celého kraje a budou hrát kapely.', end: 'Nejvíc lidí se fotilo u vašich aut.' },
    hasici: { n: 'Hasičská soutěž', when: 'summer', img: 'slavnost_hasici', c: '#ff8f80', parts: ['Soutěžní hadice', 'Čerpadlo', 'Lavice pro diváky'], say: 'Týmy jsou přihlášené, teď ještě hadice a čerpadlo.', end: 'Místní byli druzí, jako vždycky, a slavili nejvíc ze všech.' },
    dozinky: { n: 'Dožínky', when: 'autumn', img: 'slavnost_dozinky', c: '#ffcf6b', parts: ['Dožínkové věnce', 'Stoly a lavice', 'Koláče'], say: 'Sklizeň je doma a slaví se celé odpoledne.', end: 'Koláče zmizely dřív, než dohrála první písnička.' },
    dyne: { n: 'Dýňová slavnost', when: 'autumn', img: 'slavnost_dyne', c: '#ffae5c', parts: ['Vyřezávané dýně', 'Lampiony', 'Svíčky'], say: 'Večer má svítit celé náměstí.', end: 'Největší dýně vypadala trochu jako Jirka.' },
    vanoce: { n: 'Vánoční trh', when: 'winter', img: 'slavnost_vanoce', c: '#7fdcae', parts: ['Vánoční strom', 'Stánky na trh', 'Světýlka'], say: 'Náměstí čeká na strom a na první světýlka.', end: 'Strom svítil a u stánků voněl svařák i čaj pro řidiče.' },
    masopust: { n: 'Masopust', when: 'winter', img: 'slavnost_masopust', c: '#ffa6d8', parts: ['Koblihy', 'Masky', 'Nástroje kapely'], say: 'Průvod masek je připravený, jen ty masky ještě nejsou.', end: 'V průvodu šel medvěd, kominík a jeden kamion z papíru.' }
};
const getFestDay = () => getSeasonDate() + (FEST_AT - getSeasonDay() + SEASON_DAYS) % SEASON_DAYS + 1; // den nejbližší slavnosti
// Která slavnost je na řadě: první rok první v seznamu, další rok další. Když si hráč drží jedno období, střídají se po týdnech.
function getFestFor(day) {
    const week = Math.floor((day - 1) / SEASON_DAYS), when = isSeasonFixed() ? state.season : getCalendarSeason(day - 1).id, list = Object.keys(FESTS).filter(id => FESTS[id].when === when); return list[(isSeasonFixed() ? week : Math.floor(week / SEASONS.length)) % list.length];
}
// Uložená slavnost a fotky, i z poškozené hry
function getFest() {
    const t = getTown(), f = t.fest; if (!Array.isArray(t.photos)) t.photos = []; if (t.photos.some(p => !p || !FESTS[p.id])) t.photos = t.photos.filter(p => p && FESTS[p.id]);
    if (f && FESTS[f.id] && Number.isFinite(f.day) && CITIES[f.from]) { f.got = Math.min(FEST_NEED, townNum(f.got)); return f; } return t.fest = null;
}
const getFestToday = () => { const f = state.town ? getFest() : null; return f && f.on && f.day === state.day ? f : null; };
const getFestKey = f => f.id + '-' + f.day;
const getFestCars = f => getRides(j => j.fest === getFestKey(f));
// Další jízda, dokud něco chybí a slavnost ještě nezačala. Auto a cenu doplní getOfferFor (freight.js).
function getFestRides() {
    const f = state.town ? getFest() : null; if (!f || f.on || f.day <= state.day) return []; const k = f.got + getFestCars(f).length; if (k >= FEST_NEED) return [];
    const dist = getRouteKm(HOME_TOWN, f.from), goods = getCommonCargo();
    return [{ id: 'slavnost-' + getFestKey(f) + '-' + k, any: true, fest: getFestKey(f), from: f.from, dest: HOME_TOWN, dist, cargo: FESTS[f.id].parts[k], reqLic: null, lead: { festLead: getFestKey(f), dest: f.from, dist, cargo: goods[Math.floor(rollDay('slavnost' + f.id + k) * goods.length)], reqLic: null } }];
}
// Auta, která můžou vyrazit hned a společně
const getFestTeam = () => state.vehicles.filter(v => canConvoy(v) && !v.job && !(v.queue || []).length && v.loc === HOME_TOWN && !inConvoy(v) && !v.stayHome);
function sendFestTeam() {
    const sent = []; for (const v of getFestTeam()) { const r = getFestRides()[0]; if (!r) break; const o = getOfferFor(r, v); if (!getEligibility(v, o).eligible) continue; loadRide(v, o); sent.push(v); }
    if (!sent.length) return false; notify('JIRSTANOV', `${carsText(sent.length)} ${plural(sent.length, 'jede', 'jedou', 'jede')} společně pro věci na slavnost.`, 'success'); saveGame(); updateUI(); renderTown(); renderOverview(); return true;
}
// Auto přivezlo věc na slavnost (engine.js)
function festDelivered(job) {
    const f = getFest(); addGoodDeed(); if (!f || job.fest !== getFestKey(f) || f.day < state.day) return notify('JIRSTANOV', `${job.cargo}: slavnost už byla. Schovají si to na příště a děkují.`, 'info');
    f.got = Math.min(FEST_NEED, f.got + 1); notify('JIRSTANOV', `${job.cargo}: je to na místě. ${f.got < FEST_NEED ? `Na slavnost se hodí ještě ${FEST_NEED - f.got} ${plural(FEST_NEED - f.got, 'věc', 'věci', 'věcí')}.` : 'Na slavnost je všechno.'}`, 'success');
    if (f.on && f.got >= FEST_NEED && !f.full) makeFestFull(f, FEST_MOOD - FEST_MOOD_SMALL); renderTown(); // poslední věc přijela až v den slavnosti
}
const cheerAll = n => state.drivers.forEach(d => { d.morale = Math.min(100, numOr(d.morale, 100) + n); });
function makeFestFull(f, mood) { f.full = 1; cheerAll(mood); addReputation(1, 'slavnost v Jirstanově'); const p = getTown().photos.find(x => x.id === f.id && x.day === f.day); if (p) p.full = 1; }
// Každé ráno (townDaily): ohlásit další slavnost, nebo ji zahájit
function festDaily() {
    const t = getTown(); let f = getFest(); if (f && f.day < state.day) f = t.fest = null;
    if (!f) { const day = getFestDay(); if (day <= state.day || getDeliveries() < TOWN_FROM) return; t.fest = { id: getFestFor(day), day, from: getTownSource(), got: 0 }; return; }
    if (f.day !== state.day || f.on) return; const q = FESTS[f.id]; f.on = 1; f.seen = 0; t.photos.unshift({ id: f.id, day: f.day }); t.photos.length = Math.min(t.photos.length, FEST_PHOTOS);
    if (f.got >= FEST_NEED) makeFestFull(f, FEST_MOOD); else cheerAll(FEST_MOOD_SMALL);
    notify('JIRSTANOV', `Dnes je ${q.n.charAt(0).toLowerCase() + q.n.slice(1)}. Řidiči mají lepší náladu.`, 'success'); pushToTicker(`<b>JIRSTANOV:</b> ${q.n}. Slaví celé městečko.`, 'success');
}
// Domů: jedna zmínka o chystané a jedna o dnešní slavnosti
function getFestNews() {
    const f = getFest(); if (!f || f.seen || f.day < state.day) return null; const q = FESTS[f.id];
    return f.on ? { t: `Dnes je ${q.n.charAt(0).toLowerCase() + q.n.slice(1)}`, s: 'Podívej se, jak Jirstanov slaví.', tab: 'town' } : { t: `${q.n} ${getSeasonIn(f.day - state.day)}`, s: 'Městečko by potřebovalo něco dovézt.', tab: 'town' };
}
// Karta na stránce Jirstanov
function getFestHtml() {
    const f = getFest(); if (!f || f.day < state.day) return ''; const q = FESTS[f.id], cars = getFestCars(f).length, ride = getFestRides()[0], left = FEST_NEED - f.got - cars, team = ride ? Math.min(left, getFestTeam().length) : 0, ready = f.got >= FEST_NEED;
    const head = `<img src="styl/${q.img}.webp" alt=""><div><h2>${q.n}</h2>`;
    if (f.on) return `<section class="sl-karta" style="--c:${q.c}">${head}<p>${f.full ? q.end : 'Letos je menší, ale hezká. Řidiči si ji užili.'}</p></div></section>`;
    return `<section class="sl-karta pred" style="--c:${q.c}">${head}<p><b>${getSeasonIn(f.day - state.day).replace(/^./, c => c.toUpperCase())}.</b> ${ready ? 'Všechno je na místě, můžeme se těšit.' : q.say}</p>
        ${ready ? '' : `<ul>${q.parts.map((p, i) => `<li class="${i < f.got ? 'on' : i < f.got + cars ? 'jede' : ''}">${p}<small>${i < f.got ? 'je tady' : i < f.got + cars ? 'na cestě' : ''}</small></li>`).join('')}</ul>`}
        ${ride ? `<p>Nakládá se ve městě ${f.from}, ${cs(getRouteKm(HOME_TOWN, f.from))} km. Platí se to jako každá jiná jízda. Co nepřivezeme, bez toho se obejdou.</p><div class="mz-do"><button type="button" class="btn btn-green" data-mt="fest" data-id="${ride.id}">Poslat auto</button>${team > 1 ? `<button type="button" class="btn btn-dark" data-mt="team">Poslat konvoj (${carsText(team)})</button>` : ''}</div>` : ''}</div></section>`;
}
// Fotky v příběhu firmy (záložka O korporaci)
function renderFestPhotos() {
    const el = document.getElementById('slav-pribeh'); if (!el) return; const list = state.town ? (getFest(), getTown().photos) : []; el.hidden = !list.length;
    putTower(el, list.length ? `<h2>Slavnosti v Jirstanově</h2><div>${list.map(p => `<figure><img src="styl/${FESTS[p.id].img}.webp" alt="" loading="lazy"><figcaption><b>${FESTS[p.id].n}, den ${p.day}</b><span>${p.full ? FESTS[p.id].end : 'Menší slavnost mezi svými.'}</span></figcaption></figure>`).join('')}</div>` : '');
}
// Tichá písnička, když se hráč v den slavnosti přijde podívat. Zahraje jednou a řídí se nastavením zvuku.
const FEST_TUNE = { winter: [523, 523, 587, 523, 698, 659, 0, 523, 523, 587, 523, 784, 698], other: [523, 659, 784, 659, 698, 880, 784, 0, 587, 698, 659, 587, 523] };
let festPlayed = '';
function playFest(f) { const key = getFestKey(f); if (festPlayed === key || !canPlayNews()) return; festPlayed = key; playKit(k => (FESTS[f.id].when === 'winter' ? FEST_TUNE.winter : FEST_TUNE.other).forEach((h, i) => h && k.tone('sine', h, 0.3 + i * 0.34, 0.5, 0.022, { up: 0.04 }).tone('triangle', h / 2, 0.3 + i * 0.34, 0.5, 0.01, { up: 0.05 }))); }
