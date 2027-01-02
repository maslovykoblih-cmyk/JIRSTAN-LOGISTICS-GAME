// ============================================================
// DISPEČER: pomocník, který s firmou roste. Přijde po deseti zakázkách, začne se dvěma auty a s každou úrovní zvládne další.
// Běžné jízdy rozdělí sám. Lepší zakázky nechá na burze hráči, dokud mu hráč neřekne jinak.
// ============================================================
const DISPATCH_FROM = 10, DISPATCH_CARS = 2, DISPATCH_XP = 15; // po kolika zakázkách přijde, kolik aut zvládne na první úrovni a kolik zkušeností má za jízdu
const DISPATCH_KEEP = 4, DISPATCH_HOURS = 24;                  // kolik lepších zakázek pohlídá, když se burza mění, a jak dlouho

function getDispatcher() { return state.staff.dispatcher; }
function isDispatcherOn() { return !!(state.staff && state.staff.dispatcher && state.staff.dispatcher.active); }
// Proč ještě nejde najmout (prázdný text = jde)
function getDispatcherLock() {
    const left = DISPATCH_FROM - getDeliveries(), lock = getLock('veci', 'dispecer');
    return left > 0 ? `Přijde, až doručíš ${DISPATCH_FROM} zakázek. Ještě ${left}.` : lock ? getLockText(lock) + '.' : '';
}

// --- Která auta řídí ---
// cars = kolik aut měl na starosti ve starší uložené hře, o ta nikdo nepřijde
function getDispatcherLimit() { const d = getDispatcher(); return Math.max(numOr(d.cars, 0), DISPATCH_CARS - 1 + Math.max(1, numOr(d.level, 1))) + getAiCars(); }
function getDispatchedCars() { return isDispatcherOn() ? state.vehicles.filter(v => v.driverId && v.autoDispatch !== false && !v.depot).slice(0, getDispatcherLimit()) : []; }
function isDispatched(v) { return getDispatchedCars().includes(v); }
// Starší hra: dispečer si nechá všechna auta, která už řídil
function prepareDispatcher() { const d = getDispatcher(); if (d.cars === undefined) d.cars = d.active || d.level > 1 ? state.vehicles.filter(v => v.driverId && v.autoDispatch !== false).length : 0; }
function setDispatched(id, on) {
    const v = state.vehicles.find(x => String(x.id) === String(id)); if (!v || !isDispatcherOn()) return false;
    const now = getDispatchedCars(); if (now.includes(v) === on) return true;
    if (on && !v.driverId) { notify('DISPEČER', `${v.model} ještě nemá řidiče.`, 'info'); return false; }
    if (on && now.length >= getDispatcherLimit()) { notify('DISPEČER', `Teď zvládne ${carsText(getDispatcherLimit())}. Nejdřív si jedno vezmi zpátky.`, 'info'); return false; }
    state.vehicles.forEach(x => { if (x.driverId) x.autoDispatch = now.includes(x); }); // ať místo po tomhle autě nezabere jiné samo
    v.autoDispatch = on; saveGame(); return true;
}

// --- Lepší zakázky ---
function isBestOffer(o) { return !!(o.special || o.isVIP || o.known || o.series > 1); }
function getSavedOffers() { return isDispatcherOn() && !getDispatcher().best ? state.offers.filter(o => isBestOffer(o) && !o.known && !o.isBlackMarket && canTakeOffer(o)).sort((a, b) => b.pay - a.pay) : []; }
// Nová nabídka na burze, ale lepší zakázky na ní ještě den počkají
function renewOffers() {
    const now = getGameMinute(), keep = getSavedOffers().filter(o => !o.keptTo || o.keptTo > now).slice(0, DISPATCH_KEEP).map(o => ({ ...o, id: o.keptTo ? o.id : newRideId(), keptTo: o.keptTo || now + DISPATCH_HOURS * 60 }));
    genOffers(true); if (keep.length) { state.offers.unshift(...keep); renderAuction(); }
}
// Co z burzy si dispečer vezme a v jakém pořadí
function getDispatcherOffers() {
    const d = getDispatcher(), list = state.offers.filter(o => d.best || !isBestOffer(o));
    return list.sort(d.near ? (a, b) => (a.dist || 0) - (b.dist || 0) : (a, b) => getRideRate(b) - getRideRate(a));
}

// --- Okno dispečera ---
function getDispatcherHtml() {
    const d = getDispatcher(), kc = n => Math.floor(n).toLocaleString('cs-CZ') + '\u00A0Kč', lock = getDispatcherLock(), close = '<button type="button" class="btn btn-dark" data-dp="close">Zavřít</button>';
    if (!d.active) return `<div class="dp"><h2>Dispečer</h2><p class="dp-lead">Rozdělí běžné jízdy za tebe. Začne se dvěma auty a s každou úrovní zvládne další. Lepší zakázky nechá tobě.</p>${lock ? `<p class="dp-lock">${lock}</p>` : `<p>Stojí ${kc(STAFF_DEFS.dispatcher.cost)} na 7 dní.</p>`}<div class="ms-keys">${lock ? '' : `<button type="button" class="btn btn-green" data-dp="hire" ${state.money < STAFF_DEFS.dispatcher.cost ? 'disabled' : ''}>Najmout</button>`}${close}</div></div>`;
    const cars = getDispatchedCars(), limit = getDispatcherLimit(), next = DISPATCH_CARS + d.level + getAiCars(), rides = Math.max(1, Math.ceil((d.level * 100 - numOr(d.xp, 0)) / DISPATCH_XP));
    const pick = (key, name, on, a, b) => `<div class="dp-pick"><b>${name}</b><div class="sv-tabs" role="group" aria-label="${name}"><button type="button" data-dp="${key}-0" aria-pressed="${!on}">${a}</button><button type="button" data-dp="${key}-1" aria-pressed="${on}">${b}</button></div></div>`;
    const row = v => { const r = state.drivers.find(x => String(x.id) === String(v.driverId)), on = cars.includes(v); return `<div class="dp-car"><img src="${txt(getCarImage(v))}" alt="" onerror="imgFallback(this)"><span><b>${txt(v.model)}</b><small>${r ? txt(r.name) : 'zatím bez řidiče'}</small></span><div class="sv-tabs" role="group" aria-label="Kdo řídí ${txt(v.model)}"><button type="button" data-dp="on-${v.id}" aria-pressed="${on}" ${r ? '' : 'disabled'}>Dispečer</button><button type="button" data-dp="off-${v.id}" aria-pressed="${!on}">Já</button></div></div>`; };
    return `<div class="dp"><h2>Dispečer, úroveň ${d.level}</h2><p class="dp-lead">Řídí ${cars.length} z ${limit} aut, která teď zvládne. ${next > limit ? `Za ${ridesText(rides)} přibere další.` : ''}</p>
        ${pick('best', 'Lepší zakázky', !!d.best, 'Nech je mně', 'Ber je sám')}${pick('near', 'Vybírá', !!d.near, 'Co nejvíc vydělá', 'Krátké cesty')}<p class="dp-say">${d.near ? 'Bere nejbližší cesty, auta jsou brzy zpátky.' : 'Bere jízdy, které vydělají nejvíc za čas na cestě. Dlouhá jízda platí víc, ale auto je kvůli ní pryč i několik dní.'} Každému autu plánuje nejvýš ${DISPATCH_QUEUE} jízdy.${state.town && getTown().have.length ? ' Přání z Jirstanova patří mezi lepší zakázky.' : ''}</p>
        <h3>Kdo vybírá zakázky</h3><div class="dp-cars">${state.vehicles.map(row).join('')}</div><div class="ms-keys">${close}</div></div>`;
}
function openDispatcher() { showModal(getDispatcherHtml()); const box = document.querySelector('.modal-box'); if (box) box.scrollTop = 0; }
function renderDispatcherPages() { if (document.getElementById('tab-overview')?.classList.contains('active')) renderOverview(); renderStaffHire(); updateUI(); }
document.getElementById('modal-content').addEventListener('click', e => {
    const b = e.target.closest('[data-dp]'); if (!b) return;
    const key = b.dataset.dp, cut = key.indexOf('-'), what = cut < 0 ? key : key.slice(0, cut), id = key.slice(cut + 1), box = document.querySelector('.modal-box'), top = box ? box.scrollTop : 0;
    if (what === 'close') return closeModal();
    if (what === 'hire') hireStaff('dispatcher');
    else if (what === 'best' || what === 'near') { getDispatcher()[what] = id === '1'; saveGame(); }
    else setDispatched(id, what === 'on');
    document.getElementById('modal-content').innerHTML = getDispatcherHtml(); if (box) box.scrollTop = top;
    const same = document.querySelector(`[data-dp="${key}"]`); if (same) same.focus({ preventScroll: true });
    renderDispatcherPages();
});
