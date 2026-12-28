// ============================================================
// CENTRUM NÁVĚSŮ: dvůr s točnou ve 3D (navesy-centrum3d.js), karta návěsu, prodejna a moje návěsy
// Kreslí ho renderTrailers() ve fleet.js. Nákup dělá buyTrailer(), připojení hitchTrailer() z garaz.js, ceny a bonusy jsou v TRAILERS_DB.
// Bez 3D zůstane fotka návěsu, karta a seznam fungují stejně.
// ============================================================

// Co se na návěsu vozí, klíč je id v TRAILERS_DB. Krátká jména jsou v TRAILER_NAMES (garaz.js).
const TRAILER_SAYS = {
    plachta: 'Palety a krabice. Plachta jde rozhrnout, takže se nakládá i z boku.', mega: 'Lehké a objemné zboží. Má nižší podlahu a vyšší střechu.', klanicovy: 'Kmeny z lesa na pilu. Drží je červené klanice po stranách.',
    sklopka: 'Písek, štěrk a hlína. Jako jediný návěs nakládá štěrk z vlastní skládky.', frigo: 'Ovoce, maso a mražené zboží. Vepředu má chladicí jednotku.', autoprepravnik: 'Šest nových aut ve dvou patrech.',
    cisterna: 'Paliva a chemie ve třech oddělených komorách.', podval: 'Bagry a těžké stroje. Uprostřed je podlaha nízko u země.', nadrozmer_pro: 'Kotle a díly, které se jinam nevejdou. Jede na osmi nápravách.', road_train: 'Dvě vany hlíny nebo rudy za jedním tahačem.'
};
const TRAILER_SIDE = { curtain: ['Rozhrnout bok', 'Zatáhnout bok'], mega: ['Rozhrnout bok', 'Zatáhnout bok'], cold: ['Ukázat vnitřek', 'Zavřít bok'], tank: ['Ukázat vnitřek', 'Zavřít bok'] };
const TRAILER_MAN_SAYS = ['Naložte si ho, ať vidíte, co se dovnitř vejde.', 'Zkuste ho za svým tahačem. Hned se pozná, jak ladí.', 'Každý návěs přidá peníze k jízdě. Dražší přidá víc.'];
const TRAILER_JOB = 40000; // příklad zakázky, na kterém karta ukazuje, co návěs přinese

// part = shop | mine, type = návěs v prodejně, own = můj návěs, car = za kterým tahačem se zkouší, bought = právě koupený návěs
const trailerYard = { box: null, view: null, busy: false, why: '', part: 'shop', type: 'plachta', own: '', car: null, bought: '', html: {}, scene: '', timer: 0 };

const trailerName = t => TRAILER_NAMES[t.n] || t.n;
const getTrailerModel = t => TRAILERS_DB.find(x => x.n === t.n) || { ...t, id: '', price: 0, img: t.img || '' };
const getTrailerPay = t => t.bonus * getGlobalFx().payTrailer;
const getTrailerOwner = t => state.vehicles.find(v => isSameTrailer(v.trailer, t));
// Všechny návěsy firmy: ze seznamu i ty, které přišly rovnou s autem
function getMyTrailers() { const l = Array.isArray(state.trailers) ? state.trailers.slice() : []; state.vehicles.forEach(v => { if (v.trailer && !l.some(t => isSameTrailer(t, v.trailer))) l.push(v.trailer); }); return l; }
const getTractors = () => state.vehicles.filter(v => v.type === 'semi');
const isTrailersTab = () => document.getElementById('tab-trailers').classList.contains('active') && !getLock('zalozky', 'trailers');
const getOwnTrailer = () => getMyTrailers().find(t => String(t.id) === String(trailerYard.own));

function trailerCarRow(v, on, say, off) {
    const c = v ? (getCarColor(v.color) || {}).c || (getTruckLook(v.model) || {}).c || '#8d929a' : '#fff';
    return `<button type="button" role="radio" data-car="${v ? v.id : ''}" aria-checked="${!!on}" ${off ? 'disabled' : ''}><i style="--c:${c}"></i><span><b>${v ? txt(v.model) : 'Bez tahače'}</b><small>${say}</small></span></button>`;
}
const trailerCarSay = v => v.trailer ? `má: ${txt(trailerName(v.trailer)).toLowerCase()}` : 'nemá návěs';
const trailerFacts = (t, more = '') => `<dl><div><dt>Peníze za každou jízdu</dt><dd>+${pct(getTrailerPay(t) - 1, 0)}</dd></div><div><dt>Zakázka za ${kc(TRAILER_JOB)}</dt><dd>vynese ${kc(TRAILER_JOB * getTrailerPay(t))}</dd></div>${more}</dl>`;

function getTrailerShopCard() {
    const y = trailerYard, t = TRAILERS_DB.find(x => x.id === y.type) || TRAILERS_DB[0], price = getBuyPrice(t.price), mine = getMyTrailers().filter(m => m.n === t.n), free = mine.filter(m => !getTrailerOwner(m)).length, cars = getTractors(), car = cars.find(v => String(v.id) === String(y.car)), novy = y.bought && getMyTrailers().find(m => String(m.id) === String(y.bought)), need = price - state.money, has = car && car.trailer;
    const rides = Math.ceil(price / (TRAILER_JOB * (getTrailerPay(t) - 1)) - 0.001), diff = has && !novy ? t.bonus / has.bonus - 1 : 0, away = car && isCarAway(car);
    const top = novy ? `<p role="status"><b>Návěs je tvůj a stojí na dvoře.</b>${has && !away ? ` Ten, který má ${txt(car.model)} teď, zůstane volný.` : ''}</p>${car && !away ? `<button type="button" class="tr-do" data-do="hitch">Připojit za ${txt(car.model)}</button>` : cars.some(v => !isCarAway(v)) ? '<p>Vyber níž, za který tahač ho připojit.</p>' : `<p>${cars.length ? 'Všechny tahače jsou na cestě. Připojíš ho, až se některý vrátí.' : 'Připojíš ho, až budeš mít tahač.'}</p>`}<button type="button" class="tr-link" data-do="more">Koupit další</button>`
        : `<button type="button" class="tr-do" data-do="buy" ${need > 0 ? 'disabled' : ''}>Koupit za ${kc(price)}</button>${need > 0 ? `<p>Zbývá našetřit ${kc(need)}.</p>` : ''}`;
    const pick = cars.length ? `<div class="tr-cars" role="radiogroup" aria-label="${novy ? 'Za který tahač ho připojit' : 'Vyzkoušet za tahačem'}"><span>${novy ? 'Za který tahač ho připojit' : 'Vyzkoušet za tahačem'}</span>${novy ? '' : trailerCarRow(null, !car, 'jen návěs')}${cars.filter(v => !(novy && isCarAway(v))).map(v => trailerCarRow(v, v === car, isCarAway(v) ? 'je na cestě, tady jen na ukázku' : trailerCarSay(v))).join('')}</div>`
        : '<p>Návěs potřebuje tahač. Zatím žádný nemáš.</p><button type="button" class="tr-link" data-do="dealer">Do autosalonu</button>';
    return `<h2>${txt(trailerName(t))}</h2><p>${TRAILER_SAYS[t.id] || ''}</p>${top}${trailerFacts(t, `<div><dt>Vrátí se asi za</dt><dd>${rides} takových jízd</dd></div><div><dt>Doma máš</dt><dd>${mine.length ? `${mine.length}×${free ? `, volný ${free}×` : ', v provozu'}` : 'zatím žádný'}</dd></div>`)}${pick}${has && !novy ? `<p>${diff === 0 ? `${txt(car.model)} má stejně výdělečný návěs.` : `Proti tomu, co má ${txt(car.model)} teď (${txt(trailerName(has)).toLowerCase()}), vyděláš <b>o ${pct(Math.abs(diff), 0)} ${diff > 0 ? 'víc' : 'míň'}</b>.`}</p>` : ''}`;
}
function getTrailerMineCard() {
    const m = getOwnTrailer(); if (!m) return '<h2>Zatím žádný návěs</h2><p>První si vyber v prodejně.</p><button type="button" class="tr-do" data-do="shop">Do prodejny</button>';
    const who = getTrailerOwner(m), away = who && isCarAway(who), cars = state.vehicles.filter(v => v.type !== 'van'), t = getTrailerModel(m);
    return `<h2>${txt(trailerName(m))}</h2><p>${who ? away ? `Je na cestě za autem <b>${txt(who.model)}</b>. Přepojit ho můžeš, až se vrátí.` : `Jezdí za autem <b>${txt(who.model)}</b>.` : `Stojí volný na dvoře a nic nevydělává. <b>${cars.length ? 'Vyber mu tahač.' : 'Potřebuje tahač.'}</b>`}</p>${trailerFacts(m)}
        ${away || !cars.length ? '' : `<div class="tr-cars" role="radiogroup" aria-label="Za kterým autem jezdí"><span>Za kterým autem jezdí</span>${trailerCarRow(null, !who, 'stojí volný na dvoře')}${cars.map(v => trailerCarRow(v, who === v, isCarAway(v) ? 'je na cestě' : who === v ? 'připojený' : trailerCarSay(v), isCarAway(v))).join('')}</div>`}${t.id ? '<button type="button" class="tr-link" data-do="same">Koupit stejný návěs</button>' : ''}`;
}
function getTrailerList() {
    const y = trailerYard, tile = (k, v, on, t, small) => `<button type="button" data-${k}="${txt(String(v))}" aria-pressed="${on}"><img src="${t.img}" alt="" loading="lazy" onerror="this.style.visibility='hidden'"><span><b>${txt(trailerName(t))}</b>${small.map(s => `<small>${s}</small>`).join('')}</span></button>`, mine = getMyTrailers();
    if (y.part === 'mine') return mine.length ? `<h3>Tvoje návěsy</h3><div class="tr-row">${mine.map(m => { const w = getTrailerOwner(m); return tile('own', m.id, String(m.id) === String(y.own), { ...getTrailerModel(m), n: m.n }, [w ? isCarAway(w) ? `na cestě, ${txt(w.model)}` : `za autem ${txt(w.model)}` : 'volný', `+${pct(getTrailerPay(m) - 1, 0)} za jízdu`]); }).join('')}</div>` : '';
    return [['Na tyhle teď máš', t => getBuyPrice(t.price) <= state.money], ['Na tyhle si našetři', t => getBuyPrice(t.price) > state.money]].map(([n, f]) => { const l = TRAILERS_DB.filter(f); return l.length ? `<h3>${n}</h3><div class="tr-row">${l.map(t => { const c = mine.filter(m => m.n === t.n).length; return tile('type', t.id, t.id === y.type, t, [kc(getBuyPrice(t.price)), `+${pct(getTrailerPay(t) - 1, 0)} za jízdu${c ? `, máš ${c}×` : ''}`]); }).join('')}</div>` : ''; }).join('');
}

function putYard(sel, html) { // překreslí jen to, co se změnilo, a klávesnice zůstane, kde byla
    const y = trailerYard; if (y.html[sel] === html) return; const el = y.box.querySelector(sel), on = el.contains(document.activeElement) && document.activeElement, key = on && ['car', 'type', 'own', 'do', 'part'].find(k => on.dataset[k] !== undefined), id = key && on.dataset[key];
    y.html[sel] = el.innerHTML = html; if (key) { const n = [...el.querySelectorAll(`[data-${key}]`)].find(b => b.dataset[key] === id); if (n) n.focus({ preventScroll: true }); }
}
function sayYard(s) { const el = trailerYard.box && trailerYard.box.querySelector('.tr-say'); if (!el) return; clearTimeout(trailerYard.timer); el.textContent = s; el.hidden = !s; if (s) trailerYard.timer = setTimeout(() => { el.hidden = true; }, 4200); }
function getYardTrailer() { const y = trailerYard, m = y.part === 'mine' && getOwnTrailer(); return m ? getTrailerModel(m) : TRAILERS_DB.find(t => t.id === y.type) || TRAILERS_DB[0]; }
function renderYardTools() {
    const y = trailerYard, v = y.view, side = TRAILER_SIDE[getTrailerKind(getYardTrailer().n)], q = s => y.box.querySelector(s); y.box.querySelector('.tr-tools').hidden = !v; if (!v) return;
    q('[data-do=load]').textContent = v.loaded ? 'Vyložit' : 'Naložit'; q('[data-do=side]').hidden = !side; if (side) q('[data-do=side]').textContent = side[v.opened ? 1 : 0]; q('[data-do=spin]').textContent = v.spin ? 'Zastavit' : 'Točit'; q('[data-do=spin]').setAttribute('aria-pressed', !!v.spin);
}

function buildTrailerCenter() {
    const y = trailerYard, box = y.box = document.getElementById('trailer-center');
    box.innerHTML = '<header class="tr-head"><h1>Centrum návěsů</h1><div class="tr-parts" role="group" aria-label="Co ukázat"></div></header><section class="tr-stage" aria-label="Návěs na točně"><div class="tr-scene"></div><img class="tr-photo" alt="" hidden><button type="button" class="tr-step" data-step="-1" aria-label="Předchozí návěs"></button><button type="button" class="tr-step next" data-step="1" aria-label="Další návěs"></button><p class="tr-say" role="status" hidden></p><div class="tr-tools" hidden><button type="button" class="hl" data-do="load">Naložit</button><button type="button" data-do="side">Rozhrnout bok</button><button type="button" data-do="spin">Točit</button></div></section><section class="tr-card" aria-label="O návěsu"></section><section class="tr-list"></section>';
    box.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return; const d = b.dataset, v = y.view;
        if (d.step) return stepYard(+d.step);
        if (d.part) { y.part = d.part; y.bought = ''; if (d.part === 'mine') { const l = getMyTrailers(), m = l.find(t => t.n === getYardTrailer().n) || getOwnTrailer(); if (m) y.own = m.id; } sayYard(''); return renderTrailerCenter(); }
        if (d.type || d.own) { if (d.type) y.type = d.type; else y.own = d.own; y.bought = ''; sayYard(''); renderTrailerCenter(); const s = box.querySelector('.tr-stage'), c = box.closest('.content'); if (c && s.getBoundingClientRect().top < c.getBoundingClientRect().top) s.scrollIntoView({ block: 'start', behavior: isBaseCalm() ? 'auto' : 'smooth' }); return; }
        if (d.car !== undefined) { if (y.part === 'mine') { moveTrailer(getOwnTrailer(), d.car); if (!d.car) sayYard('Návěs zůstal volný na dvoře.'); } else y.car = d.car || ''; return renderTrailerCenter(); }
        if (!v && ['load', 'side', 'spin'].includes(d.do)) return; // 3D ještě neběží
        if (d.do === 'load') { v.setLoad(!v.loaded); return renderYardTools(); } if (d.do === 'side') { v.setOpen(!v.opened); return renderYardTools(); }
        if (d.do === 'spin') { if (isBaseCalm()) return sayYard('Máš zapnuté Méně pohybu. Návěs otočíš tažením.'); return v.setSpin(!v.spin); }
        if (d.do === 'buy') { const n = state.trailers.length; buyTrailer(TRAILERS_DB.findIndex(t => t.id === y.type)); if (state.trailers.length > n) { y.bought = state.trailers[state.trailers.length - 1].id; const car = state.vehicles.find(x => String(x.id) === String(y.car)); if (car && isCarAway(car)) y.car = ''; } return renderTrailerCenter(); }
        if (d.do === 'hitch') { const m = getMyTrailers().find(t => String(t.id) === String(y.bought)); moveTrailer(m, y.car); y.own = m.id; y.part = 'mine'; y.bought = ''; sayYard('Připojeno, může vyrazit.'); return renderTrailerCenter(); }
        if (d.do === 'more') { y.bought = ''; return renderTrailerCenter(); } if (d.do === 'same') { y.type = getYardTrailer().id; y.part = 'shop'; return renderTrailerCenter(); } if (d.do === 'shop') { y.part = 'shop'; return renderTrailerCenter(); } if (d.do === 'dealer') openTab('dealer');
    });
}
function stepYard(d) {
    const y = trailerYard; y.bought = ''; sayYard('');
    if (y.part === 'mine') { const l = getMyTrailers(); if (l.length) y.own = l[(l.findIndex(t => String(t.id) === String(y.own)) + d + l.length) % l.length].id; } else y.type = TRAILERS_DB[(TRAILERS_DB.findIndex(t => t.id === y.type) + d + TRAILERS_DB.length) % TRAILERS_DB.length].id;
    renderTrailerCenter();
}
// Připojí návěs za auto, prázdné carId ho odpojí. Auta na cestě hlídá hitchTrailer().
function moveTrailer(t, carId) {
    if (!t) return; if (!state.trailers.some(x => isSameTrailer(x, t))) state.trailers.push(t); const who = getTrailerOwner(t);
    if (carId) hitchTrailer(carId, t.id); else if (who) hitchTrailer(who.id, '');
}

function renderTrailerCenter() {
    const y = trailerYard; if (!isTrailersTab()) return; if (!y.box) buildTrailerCenter();
    const mine = getMyTrailers(); if (y.part === 'mine' && !getOwnTrailer()) y.own = mine.length ? mine[0].id : ''; if (y.car === null) { const c = getTractors().find(v => !v.trailer) || getTractors()[0]; y.car = c ? c.id : null; }
    putYard('.tr-parts', [['shop', 'Prodejna'], ['mine', `Moje návěsy ${mine.length}`]].map(([p, n]) => `<button type="button" data-part="${p}" aria-pressed="${y.part === p}">${n}</button>`).join('')); putYard('.tr-card', y.part === 'mine' ? getTrailerMineCard() : getTrailerShopCard()); putYard('.tr-list', getTrailerList());
    const t = getYardTrailer(), own = y.part === 'mine' && getOwnTrailer(), who = own ? getTrailerOwner(own) : y.part === 'shop' && getTractors().find(v => String(v.id) === String(y.car)), i = TRAILERS_DB.findIndex(x => x.n === t.n), n = TRAILERS_DB.length, img = y.box.querySelector('.tr-photo');
    img.hidden = !y.why; if (y.why && img.getAttribute('src') !== t.img) { img.src = t.img; img.alt = trailerName(t); }
    if (y.view) {
        const truck = who && who.type === 'semi' ? { model: who.model, color: who.color } : null, key = [t.n, truck && truck.model, truck && truck.color].join('|');
        if (y.scene !== key) { y.scene = key; y.view.show({ trailer: t.n, truck, label: trailerName(t) + (truck ? ' za tahačem ' + truck.model : ''), prev: TRAILERS_DB[(i + n - 1) % n].n, next: TRAILERS_DB[(i + 1) % n].n }); }
    } else if (!y.busy && !y.why) {
        y.busy = true; Promise.resolve(window.THREE || loadScriptOnce('lib/three.min.js')).then(() => new Promise(done => setTimeout(done, 30))).then(() => {
            y.busy = false; if (!isTrailersTab()) return;
            y.view = createNavesy3d(window.THREE, y.box.querySelector('.tr-scene'), { calm: isBaseCalm(), phone: window.innerWidth < 821, night: getNightLevel, onSpin: renderYardTools, onLoad: renderYardTools, onHitch: () => { if (y.part === 'mine') sayYard('Zaklaplo to. Souprava je spojená.'); }, onTap: h => { if (h === 'prev') stepYard(-1); else if (h === 'next') stepYard(1); else if (h === 'man') sayYard(pickOne(TRAILER_MAN_SAYS)); } });
            renderTrailerCenter();
        }).catch(e => { y.busy = false; y.view = null; y.why = 'bez3d'; console.warn('3D centrum návěsů:', e); renderTrailerCenter(); });
    }
    renderYardTools();
}
// Při odchodu ze záložky se 3D uvolní, výběr zůstane
function closeTrailerCenter() { const y = trailerYard; if (y.view) { y.view.dispose(); y.view = null; } y.scene = ''; y.bought = ''; if (y.box) { sayYard(''); } }
