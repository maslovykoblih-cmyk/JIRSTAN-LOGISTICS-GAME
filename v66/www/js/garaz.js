// ============================================================
// GARÁŽ JIRSTAN
// Záložka Vozy: vzadu garáž zevnitř i zvenku, vpředu panel se seznamem aut, detailem, barvou, návěsem a řidičem.
// Kdo má seznam místo 3D nebo slabší zařízení, vidí dál velkou kartu vozu a karty pod ní (vozy.js, fleet.js).
// Ceny a pravidla jsou ve fleet.js, workshop.js a today.js, nové je jen přelakování. Halu kreslí garaz3d.js, její tvar je v garaz-hala3d.js. Předloha podklady/garaz.html, vzhled hala.css.
// ============================================================

const PAINT_COST = { van: 15000, solo: 25000, semi: 40000 }, GARAGE_KIND = { van: 'dodávka', solo: 'nákladní auto', semi: 'tahač' };
const TRAILER_NAMES = { 'PLACHTA': 'Plachta', 'RADIMRD PLACHTA': 'Plachta', 'MEGA NÁVĚS': 'Mega návěs', 'KLANICOVÝ (Dřevo)': 'Klanicový na dřevo', 'SKLOPKA (Sypké)': 'Sklopka', 'CHLADÍRNSKÝ (Frigo)': 'Chladírenský', 'AUTOPŘEPRAVNÍK': 'Autopřepravník', 'CISTERNA (ADR)': 'Cisterna', 'HLUBINNÝ PODVALNÍK': 'Hlubinný podvalník', 'NADROZMĚR PRO': 'Nadrozměrný', 'SILNIČNÍ VLAK (AU)': 'Silniční vlak' };
// Postava řidiče v garáži podle jeho portrétu, pořadí jako PORTRAITS v drivers.js
const GARAGE_LOOKS = [['short', 5, 0, '#b8403a'], ['short', 1, 1, '#f0802c', { cap: '#2b3350' }], ['long', 3, 1, '#3a4a72'], ['short', 0, 0, '#4a4f45', { cap: '#33383a' }], ['curly', 4, 1, '#2c6a4a', { glasses: 1 }], ['short', 2, 1, '#3d4664', { vest: '#dff03a' }], ['bald', 5, 1, '#3f6390'], ['curly', 0, 0, '#d9a520'], ['short', 3, 1, '#23252e'], ['short', 4, 1, '#e8792b'],
    ['short', 1, 1, '#5f7a45', { glasses: 1 }], ['long', 5, 1, '#c9b48e'], ['bun', 1, 1, '#8a2f38'], ['short', 4, 1, '#6a3fa0', { hair: '#ec8fae' }], ['long', 2, 1, '#1f7f86'], ['long', 0, 1, '#4a78b8', { cap: '#86b4e0' }]];
// view = all (uvnitř), venku, car (jedno auto), veteran, free (volné místo), spot (místo na prodej); car = id otevřeného auta, tab = záložka detailu
// choose = vybírá se řidič, sell = ptáme se na prodej, paint = barva jen na zkoušku (null = žádná), arrive = přichází se ze základny, cards = hráč chtěl staré karty
const garage = addHall('fleet', {
    box: 'garaz-box', key: 'jirstan_garaz', wait: 'Otevírám garáž…', old: true, view: 'all', car: '', tab: 'info', choose: false, sell: false, paint: null, arrive: false, cards: false,
    render: () => renderGarage(), click: clickGarage, back: backGarage, labels: () => getGarageTags(), fill: fillGarage,
    build: (T, host, o) => createGaraz3d(T, host, o), sign: () => garage.place + (garage.hall ? garage.hall.bays.map(b => (b.now ? b.now.id : '') + (b.next === undefined ? '' : '>')).join() : ''),
    onScene: i => { const { cap, bays } = getGarageBays(); if (i < 0) showGarage('veteran'); else if (i >= cap) showGarage('spot'); else if (!bays[i]) showGarage('free'); else if (garage.view !== 'car' || String(bays[i].id) !== garage.car) openGarageCar(bays[i].id); },
    leave: () => { Object.assign(garage, { arrive: false, book: false, choose: false, sell: false, paint: null }); }
});

// --- Kdo kde stojí ---
const getHomeFleet = () => (state.vehicles || []).filter(v => !isBranchVehicle(v));
const isCarAway = v => !!v.job || v.handlingUntil > getGameMinute();
const getGarageDriver = v => (state.drivers || []).find(d => String(d.id) === String(v.driverId));
// Každé auto má svoje místo (v.bay) a po prodeji se nic nepřestaví. Nové auto dostane první volné, na koho nezbylo, ten stojí na dvoře.
function getGarageBays() {
    const cap = Math.min(GARAZ.max, state.garageCapacity || 5), bays = Array(cap).fill(null), home = getHomeFleet(), rest = [];
    home.forEach(v => { if (Number.isInteger(v.bay) && v.bay >= 0 && v.bay < cap && !bays[v.bay]) bays[v.bay] = v; else delete v.bay; });
    home.forEach(v => { if (bays.includes(v)) return; const i = bays.indexOf(null); if (i < 0) return rest.push(v); bays[i] = v; v.bay = i; });
    return { cap, bays, rest, list: [...bays.filter(Boolean), ...rest] };
}
const getGarageCar = () => garage.view === 'car' && getHomeFleet().find(v => String(v.id) === garage.car) || null;
function getGarageSay(v) {
    if (v.isBroken) return ['zle', 'Porucha']; if (isCalling(v)) return ['zle', 'Volá'];
    if (v.job) return ['', v.holdUntil > getGameMinute() ? 'Čeká na odjezd' : `Jede, ${v.job.dest}`]; if (isCarAway(v)) return ['', 'Na moři'];
    const x = getServisItem(v, 'truck'); if (x.bad) return ['zle', 'Chce opravit']; if (x.dirty) return ['zle', 'Špinavé'];
    return getGarageDriver(v) ? ['ok', 'Připravené'] : ['', 'Bez řidiče'];
}
function getGaragePlace(b = getGarageBays()) {
    if (garage.view === 'car') { const i = b.bays.findIndex(v => v && String(v.id) === garage.car); return i < 0 ? 'venku' : i; }
    if (garage.view === 'free') return b.bays.indexOf(null); return garage.view === 'spot' ? b.cap < GARAZ.max ? b.cap : 'venku' : garage.view;
}

// --- Panel ---
const garageFace = d => `<img src="${txt(getDriverPortrait(d))}" alt="">`;
const garageSeg = (name, list, on) => `<div class="sv-tabs" role="tablist">${list.map(([k, n]) => `<button type="button" role="tab" aria-selected="${on === k}" data-k="${name}-${k}">${n}</button>`).join('')}</div>`;
const garageRow = (k, icon, c, n, say, right, cls = '', more = '') => `<button type="button" class="sv-row" data-k="${k}" ${c ? `style="--c:${c}"` : ''} ${more}>${icon}<span><b>${n}</b><small>${say}</small></span><em class="${cls}">${right}</em></button>`;
function renderGarageList({ bays, list }) {
    const away = list.filter(isCarAway).length, usa = state.vehicles.length - list.length;
    return `${garageSeg('view', [['venku', 'Zvenku'], ['all', 'Uvnitř']], garage.view)}<h2>Garáž</h2><p class="sv-sub">${carsText(list.length)} na ${state.garageCapacity || 5} místech, ${away ? `${away} na cestě` : list.length > 1 ? 'všechna doma' : 'doma'}</p><div class="sv-rows">
        ${sortByNet(list).map(v => { const d = getGarageDriver(v), net = carSort.on && getCarBook(v), [cls, say] = net ? [net.net < 0 ? 'zle' : 'ok', kc(net.net)] : getGarageSay(v); return garageRow('car-' + v.id, d ? garageFace(d) : hallIcon('lide'), d ? '' : '#ffffffa8', txt(v.model), d ? txt(d.name) : 'zatím bez řidiče', txt(say), cls); }).join('')}
        ${bays.includes(null) ? garageRow('view-free', hallIcon('plus'), '#bdeed6', 'Volné místo', 'vyber nové auto v autosalonu', '') : ''}${garageRow('view-spot', hallIcon('stavba'), '#ffe08a', 'Přikoupit místo', bays.length < GARAZ.max ? 'garáž se prodlouží' : 'auto bude stát na dvoře', kc(getGarageSlotCost()))}</div>
        ${list.length > 1 ? getSortKey() : ''}<button type="button" class="sv-more" data-k="cards">${usa ? `Karty všech aut, i ${carsText(usa)} v Americe` : 'Karty všech aut'}</button>`;
}
function renderGarageDriver(v) {
    const now = getGarageDriver(v), rows = (state.drivers || []).map(d => {
        const other = state.vehicles.find(x => x !== v && String(x.driverId) === String(d.id)), busy = other && isCarAway(other), trait = TRAITS.find(t => t.id === d.trait);
        return garageRow('who-' + d.id, garageFace(d), '', txt(d.name), other ? busy ? 'je na cestě' : `teď jezdí s ${txt(other.model)}${now ? ', auta si vymění' : ''}` : numOr(d.energy, 100) < 20 ? 'potřebuje si odpočinout' : trait ? getTraitName(trait, d).toLowerCase() : '', isFavCar(v, d) ? 'oblíbené auto' : '', 'ok', `role="radio" aria-checked="${d === now}" ${busy ? 'disabled' : ''}`);
    }).join('');
    return `${hallBack(txt(v.model))}<h2>Kdo bude řídit?</h2>${rows ? `<div class="sv-rows" role="radiogroup" aria-label="Kdo bude řídit">${rows}${now ? garageRow('who-', hallIcon('lide'), '#ffffffa8', 'Nikdo', 'auto zůstane doma', '', '', 'role="radio" aria-checked="false"') : ''}</div>` : '<p class="sv-sub">Ve firmě zatím nikdo řídit nemůže.</p><div class="sv-keys"><button type="button" class="sv-main" data-k="go-hr">Najmout řidiče</button></div>'}`;
}
// Co stojí barva a jak se tlačítko jmenuje. Nátěry za denní zakázky (today.js) jsou zdarma, i cesta zpátky na barvu pod nimi.
function getPaintOffer(v, id) {
    const now = v.color || '', cost = PAINT_COST[v.type] || PAINT_COST.solo; if (id === now) return { say: 'Tuhle barvu už má', off: true };
    if (SEASON_PAINTS[id]) return { say: 'Nalakovat zdarma', free: id }; if (SEASON_PAINTS[now] && id === (v.colorBefore || '')) return { say: 'Vrátit zpátky zdarma', free: now };
    return state.money < cost ? { say: `Chybí ${kc(cost - state.money)}`, off: true, cost } : { say: `Nalakovat za ${kc(cost)}`, cost };
}
function renderGaragePaint(v) {
    if (v.color === 'gold') return '<div class="sv-say">Zlatá zůstane zlatá.<small>Je to odměna za dokončenou kariéru, proto se nepřelakuje.</small></div>';
    const id = garage.paint === null ? v.color || '' : garage.paint, o = getPaintOffer(v, id), won = (state.daily && state.daily.paints || []).map(p => ({ id: p, ...SEASON_PAINTS[p] })), look = getTruckLook(v.model, '');
    const dot = x => `<button type="button" role="radio" aria-checked="${x.id === id}" data-k="paint-${x.id}"><i style="--c:${x.c}"></i>${x.n}</button>`;
    return `<div class="ga-paints" role="radiogroup" aria-label="Barva auta">${[{ id: '', n: 'Tovární', c: look && look.c || '#c3ccdc' }, ...CAR_COLORS].map(dot).join('')}</div>${won.length ? `<h3>Tvoje nátěry</h3><div class="ga-paints" role="radiogroup" aria-label="Nátěry za denní zakázky">${won.map(dot).join('')}</div>` : ''}
        <div class="sv-keys sk-down"><button type="button" class="sv-main" data-k="repaint" ${o.off ? 'disabled' : ''}>${o.say}</button><button type="button" data-k="polep">Polep</button></div>`;
}
const isSameTrailer = (a, b) => !!a && !!b && String(a.id) === String(b.id);
function getGarageTrailers(v) { const own = state.trailers || []; return v.trailer && !own.some(t => isSameTrailer(t, v.trailer)) ? [v.trailer, ...own] : own; }
function renderGarageTrailers(v) {
    const list = getGarageTrailers(v), row = t => {
        const other = state.vehicles.find(x => x !== v && isSameTrailer(x.trailer, t)), busy = other && isCarAway(other);
        return garageRow('trailer-' + t.id, hallIcon('krabice'), '#bcdcff', txt(TRAILER_NAMES[t.n] || t.n), other ? busy ? 'je na cestě' : `má ho ${txt(other.model)}` : isSameTrailer(v.trailer, t) ? 'připojený' : 'volný', `+${Math.round((t.bonus - 1) * 100)} % odměna`, 'ok', `role="radio" aria-checked="${isSameTrailer(v.trailer, t)}" ${busy ? 'disabled' : ''}`);
    };
    return `<div class="sv-rows" role="radiogroup" aria-label="Návěs">${garageRow('trailer-', hallIcon('auto'), '#dfe4ee', 'Bez návěsu', 'jen tahač', '', '', `role="radio" aria-checked="${!v.trailer}"`)}${list.map(row).join('')}</div>${list.length ? '' : '<p class="sv-sub">Zatím žádný návěs nemáš.</p>'}<button type="button" class="sv-more" data-k="go-trailers">Koupit další návěs</button>`;
}
function renderGarageInfo(v) {
    const d = getGarageDriver(v), x = getServisItem(v, 'truck'), away = isCarAway(v), fixed = away || v.isBroken, wash = getWashPrice(), trait = d && TRAITS.find(t => t.id === d.trait), pct = n => Math.round(Math.max(0, Math.min(100, numOr(n, 100))));
    const bar = (n, val) => `<div><div>${n}<span class="cislo">${val} %</span></div><div class="silnice small"><i style="--p:${val}%;background:${val > 65 ? '#22b07d' : val > 35 ? '#f0a030' : '#e0446a'}"></i></div></div>`;
    const who = `<button type="button" class="ga-who" data-k="${fixed && d ? 'driver' : 'who'}" ${fixed && !d ? 'disabled' : ''}>${d ? garageFace(d) : hallIcon('lide')}<span><b>${d ? txt(d.name) : 'Bez řidiče'}</b><small>${d ? isFavCar(v, d) ? `<i aria-hidden="true">♥</i>${bySex(d, 'Jeho', 'Její')} oblíbené auto` : trait ? getTraitName(trait, d).toLowerCase() : '' : 'Vyber, kdo bude jezdit'}</small></span>${fixed ? d ? '<span>Ukázat</span>' : '' : `<span class="ga-pill">${d ? 'Vyměnit' : 'Vybrat'}</span>`}</button>`;
    const bars = `<div class="sv-bars ga-bars">${bar('Stav', pct(Math.min(x.cond, 100 - x.wear)))}${bar('Palivo', pct(v.fuel))}${bar('Čistota', pct(v.cleanliness))}</div>`, main = (k, n, off) => `<button type="button" class="sv-main" data-k="${k}" ${off ? 'disabled' : ''}>${n}</button>`, side = (k, n, off) => `<button type="button" class="sv-side" data-k="${k}" ${off ? 'disabled' : ''}>${n}</button>`;
    if (garage.sell) return `${who}${bars}<div class="sv-say"><b>Opravdu prodat ${txt(v.model)}?</b><small>Dostaneš ${kc(getVehicleSellPrice(v))}.${d || v.trailer ? ` ${[d && (d.gender === 'f' ? 'Řidička' : 'Řidič'), v.trailer && 'návěs'].filter(Boolean).join(' i ')} ti ${d && v.trailer ? 'zůstanou' : 'zůstane'}.` : ''}</small></div><div class="sv-keys">${main('sell-yes', 'Prodat')}${side('sell-no', 'Nechat si ho')}</div>`;
    const stay = inConvoy(v) ? `<div class="ga-who">${hallIcon('lide')}<span><b>Jede v konvoji</b><small>${v.job && v.job.convoy ? 'Ostatní auta jedou s ním.' : 'Doma počká na ostatní a vyrazí s nimi.'}</small></span></div>` : `<button type="button" class="ga-who" data-k="stay">${hallIcon('lide')}<span><b>${v.stayHome ? v.job ? 'Po návratu zůstane doma' : 'Čeká doma na tebe' : 'Vyměnit řidiče nebo prodat'}</b><small>${v.stayHome ? v.job ? 'Pak půjde vyměnit řidič i prodat.' : 'Vyměň řidiče, prodej ho, nebo ho pošli do práce.' : 'Jde to, až když stojí doma. Klepni a po návratu počká.'}</small></span><span>${v.stayHome ? v.job ? 'Zrušit' : 'Do práce' : 'Nechat doma'}</span></button>`;
    // Na cestě jsou tlačítka taky vidět: okno řekne, že to půjde po návratu, a umí auto nechat doma (sprava.js)
    const keys = `<div class="sv-keys"><button type="button" class="sv-side" data-k="manage">Vyměnit řidiče</button><button type="button" class="sv-side" data-k="manage-sell">Prodat auto</button></div>`;
    if (v.job) return `${who}${inConvoy(v) || v.stayHome ? stay : keys}${bars}<div class="ga-road">${getRoad(Math.max(0, Math.min(100, numOr(v.progress, 0))) / 100)}</div><div class="sv-keys">${v.isBroken ? main('tow', state.money < getTowPrice() ? `Na odtah chybí ${kc(getTowPrice() - state.money)}` : `Odtáhnout domů za ${kc(getTowPrice())}`, state.money < getTowPrice()) + side('go-service', 'Opravit na místě') : main('ride', 'Jet s ním') + side('map', 'Ukázat na mapě')}</div>`;
    if (away) return who + bars;
    const no = v.isBroken ? 'Porouchané auto prodat nejde' : getSellBlockReason(v);
    const cab = getCabKit(v), kit = `<button type="button" class="ga-who" data-k="cab">${hallIcon('pohodli')}<span><b>Pohodlí v kabině</b><small>${cab.say}</small></span><span>${cab.own.length < cab.all.length ? 'Vybavit' : 'Ukázat'}</span></button>`;
    return `${who}<button type="button" class="ga-sell" data-k="sell" ${no ? 'disabled' : ''}>${no || `Prodat auto za ${kc(getVehicleSellPrice(v))}`}</button>${bars}<div class="sv-keys">${v.isBroken ? main('go-service', 'Do autoservisu') : d ? main('go-auction', 'Najít zakázku') : main('who', 'Vybrat řidiče')}${x.bad && !v.isBroken ? side('go-service', 'Do servisu') : pct(v.cleanliness) < 95 ? side('wash', wash ? `Umýt, ${kc(wash)}` : 'Umýt zdarma', state.money < wash) : v.isBroken ? '' : side('go-service', 'Do servisu')}</div>${v.stayHome ? stay : ''}${kit}`;
}
function renderGarageCar(v, b) {
    if (garage.choose) return renderGarageDriver(v); if (garage.book) return renderCarBook(v); const i = b.bays.indexOf(v), [cls, say] = getGarageSay(v), tabs = [['info', 'Přehled'], ...(isCarAway(v) ? [] : [['paint', 'Barva'], ...(v.type === 'semi' ? [['trailer', 'Návěs']] : [])])]; if (!tabs.some(t => t[0] === garage.tab)) garage.tab = 'info';
    return `<div class="ga-top">${hallBack('Celá garáž')}${b.list.length > 1 ? '<button type="button" class="ga-step" data-k="step--1" aria-label="Předchozí auto"></button><button type="button" class="ga-step next" data-k="step-1" aria-label="Další auto"></button>' : ''}</div><h2>${txt(v.model)}</h2><p class="sv-sub">${i < 0 ? 'Na dvoře' : `Místo ${i + 1}`}, ${GARAGE_KIND[v.type] || 'auto'}. <b class="${cls}">${txt(say)}</b></p>
        ${tabs.length > 1 ? garageSeg('tab', tabs, garage.tab) : ''}${({ paint: renderGaragePaint, trailer: renderGarageTrailers }[garage.tab] || renderGarageInfo)(v)}${garage.tab === 'info' && !garage.sell ? getBookRow(v) : ''}`;
}
function renderGarageSpot({ cap }) {
    const cost = getGarageSlotCost(), poor = state.money < cost;
    return `${hallBack('Celá garáž')}<h2>Místo ${(state.garageCapacity || 5) + 1}</h2><p class="sv-sub">${cap < GARAZ.max ? 'Hala se prodlouží, zvenku i uvnitř.' : 'Hala je plná. Další auto bude stát na dvoře před ní.'} Každé další místo je o něco dražší.</p><div class="sv-keys"><button type="button" class="sv-main" data-k="buy" ${poor ? 'disabled' : ''}>${poor ? `Chybí ${kc(cost - state.money)}` : `Koupit za ${kc(cost)}`}</button></div>`;
}
const renderGarageFree = () => `${hallBack('Celá garáž')}<h2>Volné místo</h2><p class="sv-sub">Sem se vejde další auto.</p><div class="sv-keys"><button type="button" class="sv-main" data-k="go-dealer">Do autosalonu</button><button type="button" class="sv-side" data-k="go-bazaar">Do bazaru</button></div>`;
const renderGarageOldtimer = () => `${hallBack('Celá garáž')}<h2>První auto firmy</h2><p class="sv-sub">S tímhle vozem to celé začalo. Pořád jezdí a Jára ho každý den leští.</p><div class="sv-say">„Každé auto má u nás svoje místo.“<small>Bedřich, garážmistr</small></div>`;
function renderGarage() {
    if (getActiveTab() !== 'fleet') return; const flat = isHallFlat(garage); document.getElementById('tab-fleet').classList.toggle('hall', !flat); if (flat) return drawHall(garage);
    const b = getGarageBays(), v = getGarageCar(); if (garage.view === 'car' && !v || garage.view === 'free' && !b.bays.includes(null)) garage.view = 'all'; if (garage.view !== 'car' || v && isCarAway(v)) Object.assign(garage, { choose: false, sell: false, paint: null }); garage.place = getGaragePlace(b);
    putHallPanel(garage, garage.view === 'car' ? renderGarageCar(v, b) : ({ free: renderGarageFree, spot: renderGarageSpot, veteran: renderGarageOldtimer }[garage.view] || renderGarageList)(b)); drawHall(garage);
}

// --- Hala a štítky ---
function getGarageLook(d) { const [h, c, s, t, o] = GARAGE_LOOKS[Math.max(0, PORTRAITS.findIndex(p => p.img === getDriverPortrait(d)))]; return roomLook(h, c, s, t, '#2a3350', o); }
function fillGarage(now) {
    if (!isHallOn(garage)) return; const { cap, bays } = getGarageBays();
    garage.hall.slots(cap, bays.map(v => {
        if (!v || isCarAway(v)) return null; const d = getGarageDriver(v), test = garage.paint !== null && garage.view === 'car' && String(v.id) === garage.car;
        return { id: String(v.id), v: { type: v.type, model: v.model, color: (test ? garage.paint : v.color) || '', trailer: v.type === 'semi' && v.trailer ? String(v.trailer.n || '') : '' }, sign: v.type === 'van' ? 'JIRSTAN' : 'JIRSTAN LOGISTICS', dirt: Math.max(0, Math.min(1, (70 - numOr(v.cleanliness, 100)) / 56)), broken: !!v.isBroken, driver: d ? { id: d.id, look: getGarageLook(d) } : null };
    }), now);
    if (garage.arrive) { garage.arrive = false; setTimeout(() => { if (garage.view === 'venku' && isHallOn(garage)) showGarage('all'); }, isBaseCalm() ? 0 : 1800); } // ze základny se jde dovnitř
}
function getGarageTags() {
    const { cap, bays } = getGarageBays(), out = [], add = (...a) => out.push(hallTag(...a)), v = getGarageCar();
    if (garage.view === 'all') {
        bays.forEach((x, i) => {
            if (!x) return i === bays.indexOf(null) ? add(i, [0, 1.2, 4], 'plus', 'Volné', () => showGarage('free'), { c: '#bdeed6', say: 'Volné místo' }) : 0;
            const d = getGarageDriver(x), [cls] = getGarageSay(x), s = getServisItem(x, 'truck'), t = x.isBroken ? 'Porucha' : isCalling(x) ? 'Volá' : isCarAway(x) ? 'Jede' : s.bad ? 'Opravit' : s.dirty ? 'Špinavé' : '', b = garage.hall.bays[i];
            add(i, [0, isCarAway(x) ? 1.2 : b && b.tall ? b.tall : 3, 4], 'auto', t, () => openGarageCar(x.id), { cls: `${t ? '' : 'jen '}${cls === 'zle' ? 'zle' : ''}`, c: cls === 'zle' ? '' : '#bcdcff', img: d && getDriverPortrait(d), say: `${x.model}${t ? ', ' + t.toLowerCase() : ''}` });
        });
        if (cap < GARAZ.max) add(cap, [0, 1.6, 4], 'plus', `Místo<small>${kc(getGarageSlotCost())}</small>`, () => showGarage('spot'), { c: '#ffe08a' }); add(-1, [0, 2.9, 0], 'vosk', 'První auto', () => showGarage('veteran'), { c: '#ffe08a' });
    }
    if (v && typeof garage.place === 'number') {
        const d = getGarageDriver(v), trait = d && TRAITS.find(t => t.id === d.trait);
        if (isCarAway(v)) add(garage.place, [0, 1.2, 2], 'auto', `${txt(v.model)}<small>${v.job ? `jede do města ${txt(v.job.dest)}` : 'je na moři'}</small>`, null, { c: '#bcdcff' });
        else if (d) add(garage.place, [1.72, 1.95, 4.3], 'lide', `${txt(d.name.split(' ')[0])}<small>${isFavCar(v, d) ? 'má ho nejradši' : trait ? getTraitName(trait, d).toLowerCase() : ''}</small>`, v.isBroken ? null : () => { garage.choose = true; renderGarage(); }, { img: getDriverPortrait(d) });
    }
    return out;
}

// --- Klepnutí ---
function showGarage(view) { const from = getGarageCar(); Object.assign(garage, { view, choose: false, book: false, sell: false, paint: null, arrive: false, tab: view === 'car' ? garage.tab : 'info' }); renderGarage(); if (garage.hall && view === 'all' && from && Number.isInteger(from.bay)) garage.hall.slide(from.bay); if (!isHallFlat(garage)) getHallPanel(garage).scrollTop = 0; }
function openGarageCar(id) { garage.car = String(id); vyberAuto((getHomeFleet().find(v => String(v.id) === garage.car) || {}).id); showGarage('car'); }
function backGarage() {
    if (garage.choose || garage.sell || garage.book) { const k = garage.choose ? 'who' : garage.book ? 'book' : 'sell'; garage.choose = garage.sell = garage.book = false; renderGarage(); const b = getHallKey(garage, k); if (b) b.focus({ preventScroll: true, focusVisible: false }); return; }
    if (['all', 'venku'].includes(garage.view)) return; const id = garage.view === 'car' ? 'car-' + garage.car : 'view-' + garage.view; showGarage('all'); const b = getHallKey(garage, id); if (b) { b.scrollIntoView({ block: 'nearest', behavior: 'instant' }); b.focus({ preventScroll: true, focusVisible: false }); }
}
// Klepnutí na halu garáže na základně: nejdřív celá budova, potom se střecha odklopí
function openGarageFromBase() { Object.assign(garage, { view: 'venku', cards: false, arrive: true }); openTab('fleet'); }
function clickGarage(k) {
    const v = getGarageCar(), [a, ...rest] = k.split('-'), id = rest.join('-'); garage.arrive = false;
    if (a === 'view') return showGarage(id); if (a === 'car') return openGarageCar(id); if (k === 'cards') { garage.cards = true; return renderGarage(); }
    if (k === 'sort') { carSort.on = !carSort.on; renderFleet(); return renderGarage(); }
    if (k === 'book') { garage.book = true; renderGarage(); getHallPanel(garage).scrollTop = 0; return; }
    if (k === 'cab') return openServisCab(v.id);
    if (a === 'go') { if (id === 'service') return openServisCar(v.id); return openTab(id); }
    if (k === 'buy') { const n = state.garageCapacity || 5; buyGarageSlot(); if ((state.garageCapacity || 5) > n) { showGarage('all'); if (garage.hall) garage.hall.slide(Math.min(n + 1, GARAZ.max) - 1); } return; }
    if (!v) return;
    if (k === 'stay') return setStayHome(v.id, !v.stayHome);
    if (k === 'manage' || k === 'manage-sell') return openCarManage(v.id, k === 'manage-sell');
    if (k === 'driver') return v.driverId && openDriver(v.driverId); if (k === 'map') return showOnMap('truck', String(v.id));
    if (a === 'step') { const list = getGarageBays().list, tab = garage.tab; openGarageCar(list[(list.indexOf(v) + Number(id) + list.length) % list.length].id); garage.tab = tab; return renderGarage(); }
    if (a === 'tab') { Object.assign(garage, { tab: id, sell: false, paint: null }); return renderGarage(); }
    if (a === 'paint') { garage.paint = id; return renderGarage(); }
    if (k === 'polep') return openPolep(v.id);
    if (k === 'repaint') return repaintCar(v.id, garage.paint);
    if (a === 'trailer') return hitchTrailer(v.id, id);
    if (k === 'who') { garage.choose = true; renderGarage(); getHallPanel(garage).scrollTop = 0; return; }
    if (a === 'who') { garage.choose = false; if (!isCarAway(v)) id ? seatDriver(id, v.id) : assignDriver(v.id, ''); return renderGarage(); }
    if (k === 'wash') return manualWashVehicle(v.id, 'truck', getWashPrice()), renderFleet();
    if (k === 'tow') return towToZajezd(v.id), renderFleet(); if (k === 'ride') return goWithCar(v.id);
    if (k === 'sell' || k === 'sell-no') { garage.sell = k === 'sell'; renderGarage(); const b = getHallKey(garage, garage.sell ? 'sell-no' : 'sell'); if (b) b.focus({ preventScroll: true, focusVisible: false }); return; }
    if (k === 'sell-yes') { sellCar(v.id); if (!state.vehicles.includes(v)) { garage.view = 'all'; fillGarage(true); } garage.sell = false; renderGarage(); }
}
// Připojí návěs, prázdné id ho odpojí. Návěs z převzaté firmy nemusí být v seznamu návěsů, proto se tam nejdřív zapíše, ať se neztratí.
function hitchTrailer(carId, trailerId) {
    const v = state.vehicles.find(x => String(x.id) === String(carId)); if (!v || isCarAway(v)) return; if (!Array.isArray(state.trailers)) state.trailers = [];
    if (v.trailer && !state.trailers.some(t => isSameTrailer(t, v.trailer))) state.trailers.push(v.trailer);
    const i = state.trailers.findIndex(t => String(t.id) === String(trailerId || v.trailer && v.trailer.id)); if (i < 0 || trailerId && isSameTrailer(v.trailer, state.trailers[i])) return;
    if (state.vehicles.some(x => x !== v && isCarAway(x) && isSameTrailer(x.trailer, state.trailers[i]))) return;
    assignTrailer(i, trailerId ? v.id : ''); renderFleet();
}
// Přelakování změní jen barvu, na nic jiného vliv nemá
function repaintCar(carId, color) {
    const v = state.vehicles.find(x => String(x.id) === String(carId)); if (!v || color === null || v.color === 'gold' || isCarAway(v)) return; const o = getPaintOffer(v, color); if (o.off) return; garage.paint = null;
    if (o.free) return paintCar(v.id, o.free); if (color && !CAR_COLORS.some(c => c.id === color)) return;
    addMoney(-o.cost); if (color) v.color = color; else delete v.color; delete v.colorBefore; notify('LAKOVNA', `${v.model}: ${color ? getCarColor(color).n.toLowerCase() : 'tovární'} barva je hotová.`, 'success'); saveGame(); renderFleet();
}
{ const cards = window.renderFleet; window.renderFleet = function () { cards.apply(this, arguments); renderGarage(); }; }
