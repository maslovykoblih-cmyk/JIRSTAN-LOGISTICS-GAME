// Řidiči: tváře, jména a velká karta v záložce Lidé.
// Stejný člověk má všude ve hře stejný obličej (d.img). Starým hrám se chybějící tvář a oblíbené auto doplní samy.

// bios = věty z BIOS / BIOS_W, které k tváři pasují, trait = povaha, která jí sluší nejvíc
const PORTRAITS = [
    { img: 'portrety/ridic_1.jpg', f: false, trait: 'iron', bios: [3, 4, 5, 6] },
    { img: 'portrety/ridic_2.jpg', f: false, trait: 'racer', bios: [1, 2, 7] },
    { img: 'portrety/ridic_3.jpg', f: true, trait: 'eco', bios: [1, 2, 3, 7] },
    { img: 'portrety/ridic_4.jpg', f: false, trait: 'nightowl', bios: [0, 4, 5, 6] },
    { img: 'portrety/ridic_5.jpg', f: true, trait: 'normal', bios: [0, 4, 5, 6] },
    { img: 'portrety/ridic_6.jpg', f: false, trait: 'safe', bios: [1, 3, 7] },
    { img: 'portrety/ridic_7.jpg', f: false, trait: 'safe', bios: [3, 4, 5, 6] },
    { img: 'portrety/ridic_8.jpg', f: true, trait: 'eco', bios: [1, 2, 3, 7] },
    { img: 'portrety/ridic_9.jpg', f: false, trait: 'racer', bios: [0, 1, 2, 7] },
    { img: 'portrety/ridic_10.jpg', f: false, trait: 'beast', bios: [0, 3, 4, 5] },
    { img: 'portrety/ridic_11.jpg', f: false, trait: 'eco', bios: [3, 4, 5] },
    { img: 'portrety/ridic_12.jpg', f: true, trait: 'iron', bios: [3, 5, 6] },
    { img: 'portrety/ridic_13.jpg', f: false, trait: 'normal', bios: [2, 4, 5] },
    { img: 'portrety/ridic_14.jpg', f: true, trait: 'nightowl', bios: [0, 1, 7] },
    { img: 'portrety/ridic_15.jpg', f: true, trait: 'safe', bios: [3, 5, 6] },
    { img: 'portrety/ridic_16.jpg', f: true, trait: 'beast', bios: [2, 6, 7] }
];
const NAMES_W = ['Petra', 'Jana', 'Lucie', 'Tereza', 'Kateřina', 'Martina', 'Veronika', 'Lenka', 'Hana', 'Markéta', 'Eva', 'Barbora'];
const NAMES_LW = ['Zemanová', 'Krejčí', 'Svobodová', 'Nováková', 'Dvořáková', 'Černá', 'Procházková', 'Kučerová', 'Veselá', 'Horáková', 'Němcová'];
const BIOS_W = [
    'Na nočních trasách ji drží při životě hektolitry kávy a hudba.',
    'O přestávkách na odpočívadlech hraje staré strategie na notebooku.',
    'Bývalá sportovkyně, vykládku zvládá rychleji než ještěrka.',
    'Precizní řidička, která si potrpí na čistý štít u nehodovosti.',
    'Nadšená do veteránů a technických inovací.',
    'Pohodářka, kterou nerozhází ani páteční zácpa na D1.',
    'Zkušená řidička, která projede každou vánici.',
    'Mladá dravá řidička s citem pro nízkou spotřebu.'
];
// První čtyři řidiči firmy: číslo tváře a oblíbené auto
const FIRST_FACES = { 1: 0, 2: 1, 3: 3, 4: 5 };
const FIRST_CARS = { 1: 'Fiat Ducato', 2: 'Scania S770 V8', 3: 'Volvo FH 460', 4: 'Tesla Semi (Elektro)' };
const FAV_CARS = CAR_DB.filter(c => c.price < 5000000).map(c => c.model);

const people = { pick: null, talk: 0 }; // koho ukazuje velká karta a kolikrát už se hráč zeptal

const isWoman = d => !!d && d.gender === 'f';
const bySex = (d, man, woman) => isWoman(d) ? woman : man;
const driverWord = d => bySex(d, 'Řidič', 'Řidička');
const pickOne = list => list[Math.floor(Math.random() * list.length)];

// Tvář, kterou má ve firmě zatím nejmíň lidí. Při shodě vyhraje ta, které sluší povaha.
function getFreePortrait(trait, woman, others, skip = []) {
    const used = p => others.filter(d => d.img === p.img).length, list = PORTRAITS.filter(p => (woman === undefined || p.f === woman) && !skip.includes(p.img)), min = Math.min(...list.map(used)), free = list.filter(p => used(p) === min);
    return free.find(p => p.trait === trait) || pickOne(free);
}
// Zakladatelé firmy. Druhé jméno měli ve starších hrách, při načtení se samo vymění. Jméno, které si hráč dal jinak, zůstane.
const FOUNDERS = { 1: ['Stanislav Srnka', 'Radim Hradil'], 2: ['Jirka Silák', 'Vojtěch Lipan'] };
const isFounder = (d, n) => String(d.id) === String(n) || FOUNDERS[n].includes(d.name);
function renameFounder(d) { for (const [now, old] of Object.values(FOUNDERS)) if (d.name === old) d.name = now; }
function getDriverPortrait(d) {
    if (!d) return 'staff_dispatcher.jpg';
    if (!d.img) d.img = (!isWoman(d) && PORTRAITS[FIRST_FACES[d.id]] || getFreePortrait(d.trait, isWoman(d), state.drivers || [])).img;
    return d.img;
}
function getFavCar(d) {
    if (!d.fav) d.fav = FIRST_CARS[d.id] || FAV_CARS[Math.abs(Math.floor(numOr(Number(d.id), 0))) % FAV_CARS.length];
    return d.fav;
}
const getDriverFrom = d => d.age ? `<b>${d.age} let, ${txt(d.from)}.</b> ` : '';
function isFavCar(v, d) { return !!v && !!d && getFavCar(d) === v.model; }

function createDriver(others = state.drivers, skip) {
    state.drivers.forEach(getDriverPortrait); // ať se ví, které tváře už ve firmě jsou
    const p = getFreePortrait('', undefined, others, skip), [first, last] = p.f ? [NAMES_W, NAMES_LW] : [NAMES_F, NAMES_L]; // povaha i životopis patří k tváři
    let name = '', tries = 0; do name = `${pickOne(first)} ${pickOne(last)}`; while (others.some(d => d.name === name) && ++tries < 20);
    return { id: 0, name, gender: p.f ? 'f' : 'm', img: p.img, fav: pickOne(FAV_CARS), level: 1, xp: 0, req: 100, skills: { spd: 0 }, energy: 100, morale: 100, tacho: 0, restUntil: 0, lic: ['express', 'stehovani'], trait: p.trait, deliveries: 0, ...getNewLife(p, others) };
}
// Tři zájemci o práci. Druhý den přijdou noví, zavření okna je nemění.
function getApplicants() {
    const a = state.applicants = state.applicants && Array.isArray(state.applicants.list) ? state.applicants : { day: state.day, list: [] };
    if (a.day !== state.day) { a.day = state.day; a.list = []; a.skilled = a.hired = 0; }
    while (a.list.length < getApplicantCount(a)) { // různé tváře
        const d = createDriver([...state.drivers, ...a.list], a.list.map(d => d.img));
        if (numOr(a.skilled, 0) < getSkilledCount()) { a.skilled = numOr(a.skilled, 0) + 1; Object.assign(d, { level: SKILLED_LEVEL, req: Math.round(100 * 1.5 ** (SKILLED_LEVEL - 1)), skills: { spd: SKILLED_LEVEL - 1 } }); } // přišel za jménem firmy (povest.js)
        a.list.push(d);
    }
    return a.list;
}

// Auto, které řidič právě řídí. Když jich má napsaných víc, platí to na cestě.
function getDriverCar(d) { const all = (state.vehicles || []).filter(v => String(v.driverId) === String(d.id)); return all.find(v => v.job) || all[0]; }
function getDriverState(d) {
    const v = getDriverCar(d), rest = numOr(d.restUntil, 0) - getGameMinute();
    if (v && v.isBroken) return { id: 'broken', long: 'Auto má poruchu', short: 'Porucha' };
    if (v && v.job && isCalling(v)) return { id: 'call', long: 'Volá, potřebuje poradit', short: 'Volá' };
    if (isOnCourse(d)) return { id: 'course', long: `Na kurzu, ještě ${getCourseLeft(d)} h`, short: 'Na kurzu' };
    if (rest > 0) return { id: 'rest', long: `Odpočívá, ještě ${Math.ceil(rest / 60)} h`, short: 'Odpočívá' };
    if (v && v.job && v.holdUntil > getGameMinute()) return { id: 'hold', long: `Stojí, pojede za ${roadTime(v.holdUntil - getGameMinute())}`, short: 'Stojí' };
    if (v && v.job) return numOr(v.dayKm, 0) >= 800 ? { id: 'rest', long: 'Na dnes má najeto, pokračuje ráno', short: 'Jede ráno' } : { id: 'road', long: `Na cestě, ${Math.floor(numOr(v.progress, 0))} %`, short: 'Na cestě' };
    return v ? { id: 'free', long: 'Má volno', short: 'Volno' } : { id: 'nocar', long: 'Nemá auto', short: 'Bez auta' };
}
// Co řidič řekne. Věty jsou bez rodu, ať sedí každému.
function getDriverWords(d) {
    const v = getDriverCar(d), s = getDriverState(d).id, say = [];
    if (s === 'road') say.push(`Jedu do města ${v.job.dest}. Cesta pěkně ubíhá.`, v.job.cargo ? `V autě mám náklad: ${v.job.cargo}.` : 'Náklad drží, všechno v pořádku.', numOr(v.progress, 0) > 50 ? 'Za mnou už je víc než půlka cesty.' : 'Rádio hraje a silnice je volná.');
    if (s === 'rest') say.push('Potřebuju si odpočinout. Pak zase vyrazím.', 'Pauza patří k práci.');
    if (s === 'broken') say.push('Auto má poruchu. Čekám na odtah do dílny.');
    if (s === 'call') say.push('Haló? Potřebuju s něčím poradit.');
    if (s === 'hold') say.push('Chvilku to tu zabere, pak pojedu dál.');
    if (d.road && ROAD_EVENTS[d.road.id] && state.day - d.road.day <= 2 && (s === 'road' || s === 'free')) say.push(ROAD_EVENTS[d.road.id].after);
    if (s === 'free') say.push('Auto je připravené. Stačí říct, kam pojedu.', 'Zatím si dám kafe a počkám na zakázku.');
    if (isOnPoster(d)) say.push('U pumpy mě dneska poznali. Prý z plakátu!');
    const room = s === 'free' || s === 'nocar' || s === 'rest' ? getRoomSay(d) : ''; if (room) say.push(room); // zazemi.js
    if (d.says && (s === 'free' || s === 'road' || s === 'nocar')) say.push(d.says);
    if (s === 'nocar') say.push('Zatím nemám auto. Do kterého si můžu sednout?', 'Těším se, až zase pojedu.');
    if (s !== 'rest' && numOr(d.energy, 100) < 30) say.unshift('Síly docházejí. Hodil by se odpočinek nebo káva.');
    if (numOr(d.morale, 100) < 40) say.push('Dneska to nějak nejde. Trocha pohody by pomohla.');
    if (v && s !== 'broken') { const cab = getCabKit(v); if (!hasUpgrade(v, 'inverter')) say.push('Kdyby byl v autě měnič, dalo by se uvařit kafe i na parkovišti.'); else if (cab.own.length === cab.all.length) say.push('V kabině mám všechno, co potřebuju. Jako doma.'); }
    if (isFavCar(v, d) && s !== 'broken') say.push(`${v.model} je moje oblíbené auto. V tom se jezdí samo.`);
    return say;
}
// Co řidič firmě přináší. Čísla se berou ze stejných míst, ze kterých počítá jízda.
function getDriverPerks(d) {
    const t = TRAITS.find(x => x.id === d.trait) || TRAITS[0], speed = getDriverSpeedBonus(d), pay = (d.level >= 10 ? 1.03 : 1) * (d.level >= 20 ? 1.05 : 1) - 1, g = getGift(d), list = [`${getTraitName(t, d)}: ${t.desc}`, `${g.n}: ${g.say}${g.why ? ` ${g.why[0].toUpperCase() + g.why.slice(1)}.` : ''}`];
    if (speed > 0) list.push('Praxe: ' + fxText({ speed }));
    if (pay > 0) list.push('Zkušený profík: ' + fxText({ pay }));
    if (d.id === 1) list.push(`Ředitel: ${getCeoSay(d.level)}`);
    list.push(`Na základně má nejradši: ${getRoomFav(d).fan}`);
    if (d.likes) list.push(`Má ${bySex(d, 'rád', 'ráda')}: ${d.likes}`);
    if (d.id === 2) list.push(`Šéf provozu: ruční opravy −${pct(getCooDiscount(d.level))}`);
    list.push(isOwner(d) ? 'Výplata: jako zakladatel si ji nebere' : `Výplata: ${shareText(d.level)} z toho, co odveze`);
    return list;
}

// Poznámky na kartě: bez čísel, která jsou vedle v rámečcích (skoleni.js)
function getDriverNotes(d) {
    const g = getGift(d), list = [`${g.n}: ${g.say}${g.why ? ` ${g.why[0].toUpperCase() + g.why.slice(1)}.` : ''}`];
    if (d.id === 1) list.push(`Ředitel: ${getCeoSay(d.level)}`);
    if (d.id === 2) list.push(`Šéf provozu: ruční opravy −${pct(getCooDiscount(d.level))}`);
    if (d.likes) list.push(`Má ${bySex(d, 'rád', 'ráda')}: ${d.likes}`);
    list.push(isOwner(d) ? 'Výplata: jako zakladatel si ji nebere' : `Výplata: ${shareText(d.level)} z toho, co odveze`);
    if (d.deliveries > 0) list.push(`Doručené zakázky: ${d.deliveries}`);
    return list;
}
// Co by se do auta tohohle řidiče hodilo nejvíc. Povaha rozhodne, co má přednost, mezi stejnými vyhraje levnější díl. Kabina má vlastní řádek.
function getCarTip(v, d) {
    const want = { racer: 'speed', beast: 'speed', eco: 'fuel', safe: 'fuel', iron: 'fatigue', nightowl: 'fatigue' }[d && d.trait] || 'fuel', all = getUpgradesFor(v);
    return all.filter(u => u.part !== SERVIS_CAB && !hasUpgrade(v, u.id) && (!u.requires || hasUpgrade(v, u.requires)) && !all.some(o => o.replaces === u.id && hasUpgrade(v, o.id))).sort((a, b) => !!(b.fx || {})[want] - !!(a.fx || {})[want] || a.cost - b.cost)[0];
}
function openCarTip(id) { const v = state.vehicles.find(x => String(x.id) === String(id)), u = v && getCarTip(v, state.drivers.find(x => String(x.id) === String(v.driverId))); if (!v) return; openServisCar(v.id); if (u && servis.part !== u.part) showServisPart(u.part); }
function getCarTipRow(v, d) {
    const u = getCarTip(v, d); if (!u) return '';
    return `<button type="button" class="pe-tip" data-do="tip"><span><small>Vylepšit auto</small><b>${txt(u.n)}</b>${u.fx ? fxText(u.fx) : ''}</span><em>${kc(u.cost)}</em></button>`;
}

// --- Velká karta a řada tváří ---

const txt = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const getCarPhoto = model => (CAR_DB.find(c => c.model === model) || LUXURY_AUCTION_VEHICLES.find(c => c.model === model) || {}).img || 'fleet_base.jpg';
// Fotka konkrétního auta: vlastní, podle modelu, a u neznámého modelu první auto stejného druhu. Používají ji všechny seznamy aut.
const getCarImage = v => v.img || (CAR_DB.find(c => c.model === v.model) || LUXURY_AUCTION_VEHICLES.find(c => c.model === v.model) || CAR_DB.find(c => c.cat === v.type) || {}).img || 'fleet_base.jpg';
const getPeoplePick = () => state.drivers.find(d => String(d.id) === String(people.pick)) || state.drivers[0];

function renderPeople() {
    const box = document.getElementById('people'); if (!box) return;
    // Každá část se přepíše jen při změně, ať obrázky neblikají. Klávesnice zůstane na stejném tlačítku.
    const put = (s, html) => {
        const e = box.querySelector(s); if (e.dataset.key === html) return;
        const on = e.contains(document.activeElement) ? document.activeElement.dataset : null, key = on && Object.keys(on)[0], left = e.scrollLeft;
        e.innerHTML = html; e.dataset.key = html; e.scrollLeft = left;
        if (key) (e.querySelector(`[data-${key}="${on[key]}"]`) || e.querySelector('button') || document.body).focus({ preventScroll: true });
    };
    const d = getPeoplePick(), ask = getRequest(); box.querySelector('.pe-card').hidden = !d;
    put('.pe-row', state.drivers.map(x => { const s = getDriverState(x); return `<button type="button" data-who="${x.id}" aria-pressed="${x === d}"><img src="${txt(getCutout(x))}" style="--c:${getFaceColor(x)}" alt="" onerror="imgFallback(this)">${ask && ask.driver === x ? '<em aria-label="chce mluvit">!</em>' : ''}<b>${txt(x.name)}</b><span class="${s.id}">${s.short}</span></button>`; }).join('')
        + `<button type="button" class="pe-new" data-do="hire"><i>+</i><b>Najmout řidiče</b></button>`);
    renderSchool(); // skoleni.js
    if (!d) return;

    const v = getDriverCar(d), s = getDriverState(d), fav = getFavCar(d), inFav = isFavCar(v, d), hasFav = state.vehicles.some(x => x.model === fav), him = bySex(d, 'ho', 'ji'), to = bySex(d, 'mu', 'jí'), say = getDriverWords(d), full = x => Math.round(Math.max(0, Math.min(100, numOr(x, 100))));
    const next = Math.max(1, Math.ceil((numOr(d.req, 100) - numOr(d.xp, 0)) / getDeliveryXp())), jobs = n => `${n} ${n === 1 ? 'zakázka' : n < 5 ? 'zakázky' : 'zakázek'}`;
    put('.pe-face', `<button type="button" data-do="talk" aria-label="${txt(d.name)}, zeptat se, co je nového"><img src="${txt(getCutout(d))}" style="--c:${getFaceColor(d)}" alt="" onerror="imgFallback(this)"></button>`);
    const bars = [['Energie', full(d.energy), full(d.energy) + ' %', d.energy < 30 ? 'var(--red)' : 'var(--teal)'], ['Nálada', full(d.morale), full(d.morale) + ' %', d.morale < 40 ? 'var(--red)' : 'var(--gold)'], [`Úroveň ${d.level}`, Math.round(Math.max(0, Math.min(1, numOr(d.xp, 0) / Math.max(1, numOr(d.req, 100)))) * 100), next <= 99 ? `další za ${jobs(next)}` : 'další časem', 'var(--blue)']];
    put('.pe-head', `<span class="pe-state ${s.id}">${s.long}</span> <span class="pe-state pe-trait">${getTraitName(TRAITS.find(x => x.id === d.trait) || TRAITS[0], d)}</span><h2>${txt(d.name)}</h2><p class="pe-bio">${getDriverFrom(d)}${txt(d.bio || '')}</p>`);
    const mine = ask && ask.driver === d, said = people.said && String(people.said.id) === String(d.id) && !people.talk;
    put('.pe-say', mine ? `„${txt(ask.text)}“` : txt(said ? people.said.t : say[(state.day + people.talk) % say.length]));
    put('.pe-ask', mine ? ask.options.map((o, i) => `<button type="button" data-ask="${i}">${txt(o.t)}<span class="${o.m >= 0 ? 'plus' : 'minus'}">${getAskEffect(o)}</span></button>`).join('') : ''); box.querySelector('.pe-card').classList.toggle('asks', !!mine);
    put('.pe-info', `<div class="pe-bars">${bars.map(([n, x, t, c]) => `<span>${n}</span><i style="--v:${x}%;--c:${c}"></i><b>${t}</b>`).join('')}</div>
        ${getNumbersHtml(d)}<ul class="pe-perks">${getDriverNotes(d).map(t => `<li>${txt(t)}</li>`).join('')}</ul>`);

    const main = { call: ['answer', 'Zvednout telefon'], hold: ['map', 'Ukázat na mapě'], road: ['ride', `Jet s ${bySex(d, 'ním', 'ní')}`], free: ['job', 'Najít zakázku'], nocar: ['seat', 'Posadit do auta'], broken: ['tow', `Odtáhnout do dílny (${kc(getTowPrice())})`], rest: v && v.job ? ['map', 'Ukázat na mapě'] : null }[s.id];
    const keys = [main, s.id !== 'rest' && s.id !== 'course' && ['rest', `Odpočinek (${getSleepHours(8, v)} h)`], d.energy < 100 && ['coffee', `Káva (${kc(5000)})`], ['school', 'Školení'], v && !v.job && !v.isBroken && ['seat', 'Jiné auto'], ['fire', 'Propustit']].filter(Boolean);
    put('.pe-keys', keys.map(([id, t], i) => `<button type="button" class="${i === 0 && main ? 'big' : id === 'fire' ? 'quiet' : ''}" data-do="${id}">${t}</button>`).join(''));
    put('.pe-side', `<div class="pe-car"><img src="${txt(v ? getCarImage(v) : 'fleet_base.jpg')}" alt="" onerror="imgFallback(this)"><div><small>${v ? 'Jezdí s autem' : 'Auto'}</small><b>${v ? jit('auto', v.id, v.model) : 'Zatím žádné'}</b><span>${!v ? `Vyber ${to} ho tlačítkem Posadit do auta.` : v.job ? `${txt(v.job.cargo || 'Náklad')} → ${jit('jizda', v.id, v.job.dest)}` : `Stojí: ${txt(v.loc || 'Jirstanov')}`}</span></div>${v ? getCarTipRow(v, d) + getCabRow(v) : ''}</div>
        ${getDreamHtml(d, mine && ask.kind === 'dream')}
        ${inFav ? `<div class="pe-fav on"><b>♥ Oblíbené auto</b><span>Za jízdy ${to} v něm roste nálada o ${fxNumber(FAV_MORALE * 60).slice(1)} % za hodinu.</span></div>` : `<div class="pe-car pe-fav"><img src="${txt(getCarPhoto(fav))}" alt="" onerror="imgFallback(this)"><div><small>♥ Oblíbené auto</small><b>${txt(fav)}</b><span>${hasFav ? `Firma ho má. Když ${him} do něj posadíš, poroste ${to} za jízdy nálada.` : `Firma ho zatím nemá. Nálada by ${to} v něm za jízdy rostla.`}</span></div></div>`}`);
}

function getCabRow(v) { const c = getCabKit(v); return `<button type="button" class="pe-cab" data-do="cab"><span><b>Pohodlí v kabině</b>${c.say}${c.fx ? ', ' + c.fx.replace('řidičů ', '') : ''}</span><em>${c.own.length < c.all.length ? 'Vybavit' : 'Ukázat'}</em></button>`; }

function openDriver(id) {
    const d = state.drivers.find(x => String(x.id) === String(id)); if (!d) return;
    people.pick = d.id; people.talk = 0; openTab('hr'); renderPeople(); showPeopleCard();
}
// Když je velká karta mimo obraz, posune se k ní
function showPeopleCard() {
    const box = document.getElementById('people'), row = box.querySelector('.pe-row'), one = row.querySelector('[aria-pressed=true]');
    if (one && row.scrollWidth > row.clientWidth) row.scrollLeft = one.offsetLeft - (row.clientWidth - one.offsetWidth) / 2;
    const top = box.closest('.content').getBoundingClientRect().top; if (box.querySelector('.pe-card').getBoundingClientRect().top < top - 8) box.scrollIntoView({ block: 'start' });
}

document.getElementById('people').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.dataset.jit) return;
    if (b.dataset.who) { people.pick = b.dataset.who; people.talk = 0; renderPeople(); return showPeopleCard(); }
    if (b.dataset.ask) return answerRequest(Number(b.dataset.ask));
    const d = getPeoplePick(), v = d && getDriverCar(d);
    ({
        hire: openHireModal, answer: openRoadEvent, talk: () => { people.talk++; renderPeople(); }, seat: () => openSeatModal(d.id), ride: () => goWithCar(v.id), map: () => showOnMap('truck', String(v.id)),
        job: () => { openTab('auction'); showMyOffers(v && v.type); }, tow: () => { towToZajezd(v.id); renderHR(); }, rest: () => forceRest(d.id), coffee: () => giveCoffee(d.id), school: () => openTrainingCenter(d.id), fire: () => fireDriver(d.id), cab: () => openServisCab(v.id), tip: () => openCarTip(v.id), dream: () => fulfilFromCard(d.id)
    })[b.dataset.do]();
});

// --- Nábor: hráč si vybere ze tří lidí ---

function openHireModal() {
    const price = getHirePrice(), broke = state.money < price;
    showModal(`<div class="pe-modal"><h2>Kdo přijde do firmy?</h2><p>Nábor stojí ${kc(price)}. Zítra přijdou další zájemci.${broke ? ' <b>Na nábor teď v pokladně není dost peněz.</b>' : ''}</p>
        <div class="pe-hire">${getApplicants().map((a, i) => { const t = TRAITS.find(x => x.id === a.trait), g = getGift(a); return `<article><img src="${txt(a.img)}" alt="" onerror="imgFallback(this)"><div><h3>${txt(a.name)}${a.level > 1 ? ` · úroveň ${a.level}` : ''}</h3><p>${getDriverFrom(a)}${txt(a.bio)}</p><p><b>${getTraitName(t, a)}</b>: ${t.desc}</p><p><b>${g.n}</b>: ${g.say}</p><p>♥ ${txt(a.fav)}</p></div><button type="button" class="btn btn-green" onclick="hireApplicant(${i})" ${broke ? 'disabled' : ''}>Najmout</button></article>`; }).join('')}</div>
        <button type="button" class="btn btn-dark" onclick="closeModal()">Zavřít</button></div>`);
}
function hireApplicant(i) {
    const who = getApplicants()[i]; if (!who || !hireNewDriver(who)) return;
    state.applicants.list.splice(i, 1); closeModal(); openDriver(who.id); saveGame();
}

// --- Kdo v čem jezdí ---

function openSeatModal(did) {
    const d = state.drivers.find(x => String(x.id) === String(did)); if (!d) return; const mine = getDriverCar(d);
    const rows = state.vehicles.filter(v => v !== mine).map(v => {
        const who = state.drivers.find(x => String(x.id) === String(v.driverId)), no = v.isBroken ? 'Má poruchu' : v.job ? 'Je na cestě' : '';
        return { v, no, html: `<button type="button" onclick="seatDriver('${d.id}', '${v.id}')" ${no ? 'disabled' : ''}><img src="${txt(getCarImage(v))}" alt="" onerror="imgFallback(this)"><span><b>${isFavCar(v, d) ? '♥ ' : ''}${txt(v.model)}</b><small>${no || (who ? `Teď v něm jezdí ${txt(who.name)}${mine ? ', auta si vymění' : ', zůstane bez auta'}` : 'Volné, nikdo v něm nejezdí')}</small></span></button>` };
    }).sort((a, b) => !!a.no - !!b.no || !!a.v.driverId - !!b.v.driverId || isFavCar(b.v, d) - isFavCar(a.v, d));
    showModal(`<div class="pe-modal"><h2>Do kterého auta? ${txt(d.name)}</h2>${rows.some(r => !r.no) ? '' : '<p>Zrovna tu žádné volné auto není. Počkej, až se některé vrátí, nebo kup další.</p>'}<div class="pe-seats">${rows.map(r => r.html).join('')}</div>
        <button type="button" class="btn btn-green" onclick="closeModal(); openTab('dealer')">Koupit další auto</button> <button type="button" class="btn btn-dark" onclick="closeModal()">Zavřít</button></div>`);
}
// Posadí řidiče do auta. Kdo v něm jezdil, dostane auto po něm. Do vozu na cestě se nepřesedá.
function seatDriver(did, vid) {
    const d = state.drivers.find(x => String(x.id) === String(did)), v = state.vehicles.find(x => String(x.id) === String(vid)); if (!d || !v) return;
    const mine = getDriverCar(d); if (v.job || v.isBroken || (mine && mine.job)) return notify('ŘIDIČI', 'Přesednout jde, až když auto stojí na místě.', 'info');
    if (mine && mine !== v) mine.driverId = v.driverId || null;
    v.driverId = d.id; delete v.stayHome; closeModal(); notify('ŘIDIČI', `${d.name} teď jezdí s autem ${v.model}.`, 'success');
    renderHR(); renderOverview(); renderFleet(); saveGame();
}
