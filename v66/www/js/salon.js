// ============================================================
// AUTOSALON
// Celá záložka: vybrané auto ve 3D nebo na fotce, vedle něj co opravdu umí a kolik stojí, pod ním krátký seznam aut stejného druhu podle toho, na co teď firma má.
// Kupuje se dál přes buyCar() a buyUsedCar() z workshop.js. Scénu staví salon3d.js, až když je potřeba.
// ============================================================

const SALON_KEY = 'jirstan_salon'; // '3d' nebo 'photo', bez volby se to řídí zařízením
const SALON_GROUPS = [['van', 'Dodávky'], ['solo', 'Sóla'], ['semi', 'Tahače'], ['used', 'Ojeté']];
const SALON_TYPES = {
    van: { one: 'Dodávka', no: 'Dodávku zatím nemáš', text: 'Vozí zakázky pro dodávky. Stačí jí řidič.' },
    solo: { one: 'Sólo', no: 'Sólo zatím nemáš', text: 'Vozí zakázky pro sóla. Skříň už má, návěs nepotřebuje.' },
    semi: { one: 'Tahač', no: 'Tahač zatím nemáš', text: 'Vozí zakázky pro kamiony. Potřebuje k tomu návěs, ten se kupuje zvlášť.' }
};
// key = 'new:číslo v ceníku' nebo 'used:id z bazaru', bought = klíč auta, které si hráč právě koupil
const salon = { box: null, view: null, loading: false, mode: '', why: '', key: 'new:0', group: 'van', bought: '', trailer: false, color: '', html: {} }; // color = id z CAR_COLORS, prázdné je tovární barva

const getSalonList = group => group === 'used' ? (state.usedCars || []).map(c => ({ key: 'used:' + c.id, used: c, model: String(c.model).replace(' (Ojetina)', ''), type: c.cat, img: c.img, spd: c.spd, price: c.price }))
    : CAR_DB.map((c, i) => ({ key: 'new:' + i, i, model: c.model, type: c.cat, img: c.img, spd: c.spd, price: c.price })).filter(c => c.type === group);
// Ojeté auto se bere v barvě, ve které přijelo
const getSalonColor = c => c.used ? undefined : salon.color || undefined;
function getSalonCar() { return getSalonList(salon.key.startsWith('used') ? 'used' : (CAR_DB[salon.key.slice(4)] || CAR_DB[0]).cat).find(c => c.key === salon.key) || null; }

function getSalonMode() {
    if (!salon.mode) { try { salon.mode = localStorage.getItem(SALON_KEY); } catch (e) { /* prohlížeč úložiště nepovolil */ } }
    return salon.mode = salon.mode === '3d' || salon.mode === 'photo' ? salon.mode : 'auto';
}
function isSalonPhoto() { return getSalonMode() === 'photo' || (getSalonMode() === 'auto' && (!!salon.why || getBaseMode() === 'flat')); }
function setSalonMode(mode) {
    salon.mode = mode; salon.why = '';
    try { localStorage.setItem(SALON_KEY, mode); } catch (e) { /* volba platí jen teď */ }
    renderSalon();
}
function leaveSalon3d(why) { if (salon.view) salon.view.stop(); salon.view = null; salon.mode = 'auto'; salon.why = why; renderSalon(); }

// --- Výběr ---

function chooseSalonCar(key, show) {
    if (key !== salon.key) { salon.bought = ''; salon.key = key; }
    const c = getSalonCar(); if (c) salon.group = c.used ? 'used' : c.type;
    renderSalon();
    if (show && salon.box.getBoundingClientRect().top < document.querySelector('.content').getBoundingClientRect().top) salon.box.scrollIntoView({ block: 'start', behavior: isBaseCalm() ? 'instant' : 'smooth' }); // ze seznamu zpátky k autu
}
function chooseSalonGroup(group) {
    const list = getSalonList(group); salon.group = group; if (list.length) return chooseSalonCar(list[0].key);
    salon.key = 'used:'; salon.bought = ''; renderSalon(); // bazar je prázdný
}
function stepSalon(n) { const list = getSalonList(salon.group), i = list.findIndex(c => c.key === salon.key); if (list.length) chooseSalonCar(list[(i + n + list.length) % list.length].key); }

// --- Co o autě říct ---

const salonDiff = (a, b) => { const p = Math.round((a / b - 1) * 100); return p ? `${p > 0 ? '+' : '−'}${Math.abs(p)}\u00A0%` : 'stejně'; };
// Moje nejlepší auto stejného druhu, se kterým má smysl srovnávat
function getSalonRival(c) { return state.vehicles.filter(v => v.type === c.type).sort((a, b) => getMachineLoad(b) - getMachineLoad(a) || numOr(b.spd, 1) - numOr(a.spd, 1))[0] || null; }

function getSalonDeal(c) {
    const price = getBuyPrice(c.price), used = getHomeFleetCount(), room = state.garageCapacity || 5, slot = getGarageSlotCost(), lock = getLock('vozy', c.type);
    if (lock) return { price, garage: `${used} z ${room}`, act: 'lock', label: `Koupit za ${kc(price)}`, off: true, note: `${getLockText(lock)}.` };
    if (used >= room) return { price, garage: `${used} z ${room}`, act: 'slot', label: `Přikoupit stání za ${kc(slot)}`, off: state.money < slot, note: `Garáž je plná. ${state.money < slot ? `Na další stání zbývá našetřit ${kc(slot - state.money)}.` : 'S dalším stáním se sem auto vejde.'}` };
    return { price, garage: `${used} z ${room}`, act: 'buy', label: `Koupit za ${kc(price)}`, off: state.money < price, note: state.money < price ? `Zbývá našetřit ${kc(price - state.money)}.` : '' };
}

// --- Seznam aut jednoho druhu ---

// Kam auto v seznamu patří podle toho, na co teď firma má
const SALON_AIMS = [
    ['mam', () => 'Na tyhle teď máš'],
    ['splatky', () => `Na splátky, hned zaplatíš ${pct(LOAN_DOWN)}`],
    ['setrit', () => 'Na tyhle si našetři'],
    ['zamek', c => `${getLockText(getLock('vozy', c.type))}`]
];
function getSalonAim(c) {
    if (getLock('vozy', c.type)) return 'zamek';
    const price = getBuyPrice(c.price);
    return state.money >= price ? 'mam' : !c.used && !getCarOffer(price).why ? 'splatky' : 'setrit';
}
const getSalonCond = c => Math.round(c.used.estimatedCond !== undefined ? c.used.estimatedCond : c.used.cond);
function getSalonRow(c, aim) {
    const price = getBuyPrice(c.price), load = getMachineLoad(c), own = state.vehicles.filter(v => v.model === c.model).length;
    const facts = [c.used ? `stav asi ${getSalonCond(c)}\u00A0%` : '', load > 1 ? `+${Math.round((load - 1) * 100)}\u00A0% za zakázku` : '', `rychlost ×\u00A0${numOr(c.spd, 1).toLocaleString('cs-CZ', { maximumFractionDigits: 2 })}`].filter(Boolean).join(', ');
    const note = [c.used && c.used.superDiscount ? 'Výprodej' : '', aim === 'splatky' ? `hned ${kc(getCarOffer(price).down)}` : aim === 'setrit' ? `chybí ${kc(price - state.money)}` : '', own ? `máš ${own}×` : ''].filter(Boolean).join(', ');
    return `<button type="button" data-key="${c.key}" aria-pressed="${c.key === salon.key}"><img src="${txt(c.img)}" alt="" onerror="imgFallback(this)"><span><b>${txt(c.model)}</b><strong>${kc(price)}</strong>${note ? `<em>${note}</em>` : ''}<small>${facts}</small></span></button>`;
}
function getSalonRows(group) {
    const list = getSalonList(group).map(c => ({ c, aim: getSalonAim(c) })), tip = group === 'used' && list.length ? '<p class="sa-tip">Nabídka se mění každé tři dny. Ojetiny jsou levnější, ale mají slabší motor a hned potřebují servis.</p>' : '';
    return tip + SALON_AIMS.map(([aim, title]) => { const part = list.filter(x => x.aim === aim); return part.length ? `<h3>${title(part[0].c)}</h3><div class="sa-rows">${part.map(x => getSalonRow(x.c, aim)).join('')}</div>` : ''; }).join('');
}

// Výběr barvy. Hned po koupi zmizí, jinak by to vypadalo, že se přebarvuje už koupené auto.
function getSalonColors(c, bought) {
    if (c.used) return '<p class="sa-text">Ojeté auto má tovární barvu.</p>';
    if (bought) return '';
    const own = getCarColor(salon.color), look = getTruckLook(c.model), dot = (id, n, hex) => `<button type="button" data-color="${id}" style="--c:${hex}" title="${n}" aria-label="${n}" aria-pressed="${salon.color === id}"></button>`;
    return `<div class="sa-colors"><p><span>Barva: <b>${own ? own.n : 'Tovární'}</b></span><span>v ceně auta</span></p><div role="group" aria-label="Barva auta">${dot('', 'Tovární', look ? look.c : '#8d929a')}${CAR_COLORS.map(x => dot(x.id, x.n, x.c)).join('')}</div>${own && isSalonPhoto() ? '<p class="sa-text">Na fotce zůstává tovární barva, auto přijede ve vybrané.</p>' : ''}</div>`;
}

function getSalonPanel(c) {
    if (!c) return '<h3>Bazar je teď prázdný</h3><p class="sa-text">Další ojetá auta přijedou nejpozději za tři dny. Zatím si můžeš prohlédnout nová.</p>';
    const t = SALON_TYPES[c.type], load = getMachineLoad(c), spd = numOr(c.spd, 1), mine = getSalonRival(c), d = getSalonDeal(c), free = (state.trailers || []).filter(x => !state.vehicles.some(v => v.trailer && String(v.trailer.id) === String(x.id))).length;
    const row = (n, v) => `<div><dt>${n}</dt><dd>${v}</dd></div>`, est = c.used && getSalonCond(c);
    const loan = d.act === 'buy' && !c.used; // na splátky jen nová auta
    const same = mine && mine.model === c.model, bought = salon.bought === c.key;
    return `<small>${t.one}${c.used ? ', ojetá z bazaru' : ''}</small><h3>${txt(c.model)}</h3><p class="sa-text">${t.text}</p>
        ${getSalonColors(c, bought)}
        <div class="sa-buy">${bought ? '<p role="status"><b>Auto je tvoje a stojí v garáži.</b> Teď mu vyber řidiče.</p><button type="button" class="btn btn-green" data-sa="fleet">Vybrat řidiče</button><button type="button" class="sa-link" data-sa="more">Koupit další</button>'
        : `${d.note ? `<p>${d.note}${loan ? getCarLoanNote(d.price) : ''}</p>` : ''}<div><button type="button" class="btn btn-green" data-sa="${d.act}" ${d.off ? 'disabled' : ''}>${d.label}</button>${loan ? getCarLoanKey(d.price) : ''}</div>${getGoalKey(c, d.price)}`}</div>
        <dl>${row('Peníze za zakázku', load > 1 ? '+' + Math.round((load - 1) * 100) + '\u00A0%' : 'základní')}${row('Rychlost', '×\u00A0' + spd.toLocaleString('cs-CZ', { maximumFractionDigits: 2 }))}${row('Zboží ze skladu', getLoadPieces(c) + '\u00A0kusů')}${row('Spotřeba', FUEL_USE[c.type] + '\u00A0l/100\u00A0km')}${c.used ? row('Odhad stavu', `${est}\u00A0% (±\u00A0${c.used.deviation})`) : ''}${row('Garáž', d.garage)}</dl>
        <p class="sa-text">${bought ? '' : !mine ? `${t.no}, tohle by ${c.type === 'semi' || c.type === 'solo' ? 'bylo první' : 'byla první'}.` : same ? 'Stejný model už máš, umí to samé.' : `Proti tvému ${txt(mine.model)}: peníze <b>${salonDiff(load, getMachineLoad(mine))}</b>, rychlost <b>${salonDiff(spd, numOr(mine.spd, 1))}</b>.`}</p>
        ${c.type === 'semi' ? `<p class="sa-row"><label><input type="checkbox" data-sa="trailer" ${salon.trailer ? 'checked' : ''}> Ukázat s návěsem</label><button type="button" data-sa="trailers">${free ? `Volné návěsy: ${free}` : 'Koupit návěs'}</button></p>` : ''}`;
}

function buySalonCar(loan) { // loan = na splátky
    const c = getSalonCar(), n = state.vehicles.length; if (!c) return;
    if (c.used) buyUsedCar(c.used.id); else if (loan) buyCarOnLoan(c.i, salon.color); else buyCar(c.i, salon.color);
    if (state.vehicles.length === n) return renderSalon();
    if (c.used) { salon.color = ''; salon.key = 'new:' + CAR_DB.findIndex(x => x.model === c.model); salon.group = c.type; } // z bazaru zmizelo, dál se ukazuje jako stejný model z ceníku
    salon.bought = salon.key; renderSalon();
    if (salon.view) salon.view.greet();
}

// --- Vykreslení ---

function buildSalon() {
    const box = salon.box = document.createElement('section'); box.className = 'sa'; box.setAttribute('aria-label', 'Prohlídka auta');
    box.innerHTML = `<div class="sa-groups b3-seg" role="group" aria-label="Druh auta"></div>
        <div class="sa-stage"><div class="sa-scene"><div class="b3-wait">Rozsvěcím salon…</div></div><img class="sa-photo" alt="" hidden>
            <div class="b3-seg sa-mode" role="group" aria-label="Jak auto ukázat"><button type="button" data-mode="3d">3D</button><button type="button" data-mode="photo">Fotka</button></div>
            <button type="button" class="sa-step" data-step="-1" aria-label="Předchozí auto">‹</button><button type="button" class="sa-step" data-step="1" aria-label="Další auto">›</button>
            <p class="sa-why" role="status" hidden></p></div>
        <div class="sa-panel"></div><div class="sa-strip" role="group" aria-label="Všechna auta tohoto druhu"></div>`;
    // Chrome na dotyku připíše klepnutí na malé tlačítko raději velké scéně pod ním. Platí to, na co prst opravdu dosedl.
    let touched = null; box.addEventListener('pointerdown', e => { touched = e.pointerType === 'touch' ? e.target.closest('button') : null; }, true);
    box.addEventListener('click', e => { const key = touched; touched = null; if (!key || key.contains(e.target) || !box.contains(key)) return; e.stopPropagation(); e.preventDefault(); key.click(); }, true);
    box.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
        if (d.mode) return setSalonMode(d.mode);
        if (d.step) return stepSalon(Number(d.step));
        if (d.group) return chooseSalonGroup(d.group);
        if (d.key) return chooseSalonCar(d.key, true);
        if (d.color !== undefined) { salon.color = d.color; return renderSalon(); }
        if (d.sa === 'buy') return buySalonCar();
        if (d.sa === 'loan') { const c = getSalonCar(); return openCarLoan(c.i, salon.color); }
        if (d.sa === 'goal') { const c = getSalonCar(); return c && setGoal(c.model); }
        if (d.sa === 'slot') { buyGarageSlot(); return renderSalon(); }
        if (d.sa === 'more') { salon.bought = ''; return renderSalon(); }
        if (d.sa === 'fleet' || d.sa === 'trailers') return openTab(d.sa);
    });
    box.addEventListener('change', e => { if (e.target.dataset.sa === 'trailer') { salon.trailer = e.target.checked; renderSalon(); } });
    document.getElementById('dealer-list').before(box);
}
// Přepíše jen to, co se změnilo, ať pod myší nic neposkočí a výběr z klávesnice zůstane na místě
function putSalon(sel, html) {
    if (salon.html[sel] === html) return false;
    const el = salon.box.querySelector(sel), on = el.contains(document.activeElement) && document.activeElement, key = on && [...el.querySelectorAll('button, input')].indexOf(on);
    salon.html[sel] = html; el.innerHTML = html;
    if (on) { const next = el.querySelectorAll('button, input')[key]; if (next) next.focus({ preventScroll: true }); }
    return true;
}
function isSalonTab() { return document.getElementById('tab-dealer').classList.contains('active'); }

// Volá renderDealer() a updateUI(), když je autosalon otevřený
function renderSalon() {
    if (!isSalonTab()) return;
    if (!salon.box) buildSalon();
    let c = getSalonCar(); if (!c && salon.group === 'used') { const first = getSalonList('used')[0]; if (first) { salon.key = first.key; c = first; } }
    const { box } = salon, photo = isSalonPhoto(), img = box.querySelector('.sa-photo'), why = box.querySelector('.sa-why');
    putSalon('.sa-groups', SALON_GROUPS.map(([id, n]) => `<button type="button" data-group="${id}" aria-pressed="${salon.group === id}">${n}${getLock('vozy', id) ? CAREER_LOCK : ''}</button>`).join(''));
    putSalon('.sa-strip', getSalonRows(salon.group));
    putSalon('.sa-panel', getSalonPanel(c));
    box.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', (b.dataset.mode === 'photo') === photo));
    box.classList.toggle('is-photo', photo); box.querySelector('.sa-scene').hidden = photo; img.hidden = !photo || !c;
    if (photo && c && img.getAttribute('src') !== c.img) { img.onerror = () => imgFallback(img); img.src = c.img; img.alt = c.model; }
    why.hidden = !(photo && salon.why); why.textContent = salon.why;
    if (photo) { if (salon.view) salon.view.stop(); return; }
    if (salon.view) { salon.view.show(c); if (!isMenuOpen()) salon.view.start(); return; }
    if (salon.loading) return;
    salon.loading = true;
    Promise.resolve(window.THREE || loadScriptOnce('lib/three.min.js')).then(() => new Promise(done => setTimeout(done, 30))).then(() => {
        salon.loading = false; if (isSalonPhoto()) return;
        salon.view = createSalon3d(window.THREE, box.querySelector('.sa-scene')); salon.view.show(getSalonCar()); if (isSalonTab() && !isMenuOpen()) salon.view.start();
    }).catch(e => { salon.loading = false; console.warn('3D autosalon:', e); leaveSalon3d(window.THREE ? 'Tohle zařízení 3D neumí, ukazuju fotku.' : '3D se nepodařilo načíst, ukazuju fotku.'); });
}
