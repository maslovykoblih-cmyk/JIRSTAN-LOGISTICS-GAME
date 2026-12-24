// ============================================================
// SVĚT ZA HROU A OBRAZOVKA DOMŮ
// Za všemi stránkami je naše 3D základna. Scéna je jen jedna: když je otevřená Věž nebo Vrátnice, je v jejich rámečku, jinak leží tady vzadu (base3d.js).
// Slabší zařízení místo ní ukáže fotku styl/firma_1..6.webp podle toho, jak je firma velká. Vzhled ve styl.css.
// ============================================================

const WORLD_PHOTOS = ['styl/firma_1.webp', 'styl/firma_2.webp', 'styl/firma_3.webp', 'styl/firma_4.webp', 'styl/firma_5.webp', 'styl/firma_6.webp'];
const world = { mode: null, slow: false, front: false }; // front = scéna je na obrazovce Domů vpředu a jde na ni klikat

// Procesor kreslí 3D místo grafiky: hra by se trhala celá, ne jen základna
function isSoftwareGl() {
    try { const gl = document.createElement('canvas').getContext('webgl'), x = gl && gl.getExtension('WEBGL_debug_renderer_info'); return !gl || /swiftshader|llvmpipe|software|basic render/i.test(x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); } catch (e) { return true; }
}
function getWorldMode() {
    if (getBaseMode() === 'flat' || world.slow) return 'photo';
    if (!world.mode) {
        let own = null; try { own = localStorage.getItem('jirstan_svet'); } catch (e) { /* bez uložené volby se rozhodne podle zařízení */ }
        world.mode = own === 'live' || own === 'photo' ? own : (navigator.deviceMemory || 8) < 4 || (navigator.hardwareConcurrency || 8) < 4 || isSoftwareGl() ? 'photo' : 'live';
    }
    return world.mode;
}
function setWorldMode(mode) { world.mode = mode; world.slow = false; try { localStorage.setItem('jirstan_svet', mode); } catch (e) { /* volba platí jen teď */ } refreshWorld(); }

// Která fotka odpovídá firmě: v kariéře kapitola, ve volné hře počet aut a pater
function getWorldStage() {
    const k = getChapters(); if (!k.volna) return Math.min(6, k.cislo);
    const cars = state.vehicles.length, floors = state.tower.floors.length;
    return floors >= 5 && (state.ships.length || state.planes.length) ? 6 : floors >= 3 ? 5 : cars >= 8 ? 4 : cars >= 5 ? 3 : cars >= 2 ? 2 : 1;
}
function getActiveTab() { const p = document.querySelector('.tab-pane.active'); return p ? p.id.slice(4) : ''; }

function setWorldPhoto(n) {
    const box = document.getElementById('svet'), src = WORLD_PHOTOS[n - 1]; if (box.dataset.photo === String(n)) return;
    const old = box.querySelectorAll('.sv-photo'), img = document.createElement('img'); img.className = 'sv-photo'; img.alt = ''; img.src = src; box.dataset.photo = n; box.prepend(img);
    old.forEach(o => { img.after(o); o.classList.add('away'); setTimeout(() => o.remove(), 1300); });
}
// Volá se při přepnutí záložky, po překreslení hry a po zavření menu
function refreshWorld() {
    const box = document.getElementById('svet'); if (!box) return; refreshHalls();
    const tab = getActiveTab(), framed = tab === 'tower' || tab === 'gate', live = getWorldMode() === 'live';
    world.front = tab === 'home'; box.classList.toggle('front', world.front); setWorldPhoto(getWorldStage());
    if (world.front) placeWorldCard();
    if (framed || !live) { box.classList.remove('live'); if (!live && base3d.place === 'world' && base3d.view) base3d.view.stop(); return; }
    if (document.readyState === 'loading') return document.addEventListener('DOMContentLoaded', refreshWorld, { once: true }); // při startu ještě nejsou načtené všechny skripty
    renderBase3d(true); // scénu přinese sem dozadu
    // Na mapě a v autosalonu běží jiná 3D scéna, na telefonu stránka základnu zakryje. Vzadu pak zůstane stát poslední obraz.
    const still = ['dispatch', 'dealer'].includes(tab) || isHallTab(tab) || (!world.front && matchMedia('(max-width: 768px)').matches) || !document.getElementById('menu').hidden;
    if (base3d.view && still) setTimeout(() => { if (base3d.place === 'world' && getActiveTab() === tab) base3d.view.stop(); }, 400);
}
// Karta budovy nebo vozu na Domů patří hned pod lištu záložek, ta má podle šířky okna jeden nebo dva řádky
function placeWorldCard() { const bar = document.querySelector('.subbar'); if (bar) document.getElementById('svet').style.setProperty('--pod', Math.round(bar.getBoundingClientRect().bottom + 12) + 'px'); }
addEventListener('resize', () => { if (world.front) placeWorldCard(); });
// Volá základna, když je hotová nebo když se na tomhle zařízení trhá
function worldReady() { if (base3d.place === 'world') document.getElementById('svet').classList.add('live'); }
function worldTooSlow() { world.slow = true; refreshWorld(); }

// Červená tečka u sekce: řidič chce mluvit, je tu nová denní zakázka, někdo sahá na firmu
function refreshDots() {
    const d = state.daily, on = { 'Lidé': !!getRequest(), 'Zakázky': !!d && d.seen !== getToday() && !!getDaily().offer, 'Firma': !!state.raid || getReadyChallenges().length > 0 };
    document.querySelectorAll('.rail-btn').forEach(b => { const x = b.querySelector('b'); if (x) x.hidden = !on[b.dataset.s]; });
}

// ------------------------------------------------------------
// TEHDY A TEĎ: vlevo první den firmy, vpravo dnešek, mezi nimi jezdec
// ------------------------------------------------------------

const growth = { x: 50, timer: 0 };
// Stav nové hry, ať první den vypadá přesně jako doopravdy. Hra se u toho nemění.
function getFirstDayModel() { const now = state; try { state = JSON.parse(JSON.stringify(defaultState)); state.hour = 9; state.weather = 'sun'; state.season = getCalendarSeason(0).id; return getBaseModel(); } finally { state = now; } }
function hideThen() { const box = document.getElementById('svet'), t = box && box.querySelector('.sv-then'); if (t) t.remove(); }
function showThen() {
    hideThen(); const box = document.getElementById('svet'), t = document.createElement('div'); t.className = 'sv-then'; const img = document.createElement('img'); img.alt = ''; img.src = WORLD_PHOTOS[0];
    if (getWorldMode() === 'live' && base3d.view && base3d.place === 'world') try { base3d.view.setView('base'); base3d.view.snap(); const s = base3d.view.shoot(getFirstDayModel()); img.src = s.img; img.className = 'exact'; t.style.background = s.sky; } catch (e) { console.warn('Tehdy a teď:', e); }
    t.append(img); box.append(t); box.style.setProperty('--x', growth.x + '%');
}
function getGrowthToday() {
    const list = [carsText(state.vehicles.length)], f = state.tower.floors.length, n = (k, one, few, many) => k && list.push(`${k} ${k === 1 ? one : k < 5 ? few : many}`);
    n(f, 'patro věže', 'patra věže', 'pater věže'); n(state.ships.length, 'loď', 'lodě', 'lodí'); n(state.planes.length, 'letadlo', 'letadla', 'letadel'); return list.join(', ');
}
function renderGrowth() {
    document.getElementById('growth-box').innerHTML = `<div class="gr-tag glass"><h2>První den</h2><p>Jedna dodávka, prázdný dvůr</p></div><div class="gr-tag glass"><h2>Dnes, den ${getToday()}</h2><p>${getGrowthToday()}</p></div>
        <input type="range" min="0" max="100" value="${growth.x}" aria-label="Posunout mezi prvním dnem a dneškem"><span class="gr-line" aria-hidden="true"><i><svg class="i" viewBox="0 0 24 24"><path d="M9 7l-5 5 5 5M15 7l5 5-5 5"/></svg></i></span>`;
    document.getElementById('growth-box').style.setProperty('--x', growth.x + '%'); showThen();
}
document.getElementById('growth-box').addEventListener('input', e => { growth.x = Number(e.target.value); [document.getElementById('svet'), e.currentTarget].forEach(b => b.style.setProperty('--x', growth.x + '%')); });
window.addEventListener('resize', () => { clearTimeout(growth.timer); growth.timer = setTimeout(() => { if (getActiveTab() === 'growth') showThen(); }, 300); });

// ------------------------------------------------------------
// DOMŮ: co teď a co na tebe čeká
// ------------------------------------------------------------

const HOME_ROWS = 4;
const HOME_ICONS = {
    auto: '<path d="M2 6h12v11H2zM14 10h4l4 4v3h-8z"/><circle cx="7" cy="18" r="2"/><circle cx="17.500" cy="18" r="2"/>', klic: '<path d="M14.500 6.500a4.500 4.500 0 0 1 5.700-1.200l-3 3 .5 2 2 .5 2-2a4.500 4.500 0 0 1-6 5.200L8 21.500 3.500 17l7.500-7.500"/>',
    banka: '<path d="M3 9l9-5 9 5zM5 9v9M10 9v9M14 9v9M19 9v9M3 20h18"/>', clovek: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.600-4.400 3.800-6.500 8-6.500s7.400 2.100 8 6.500"/>',
    obchod: '<path d="M4 9l1.500-5h13L20 9M4 9v11h16V9M4 9a2.700 2.700 0 0 0 5.300 0 2.700 2.700 0 0 0 5.400 0A2.700 2.700 0 0 0 20 9M10 20v-5h4v5"/>', bedna: '<path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"/>',
    den: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8 3v4M16 3v4M9 15l2 2 4-4"/>', voda: '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>', stit: '<path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z"/>',
    kladivo: '<path d="M13 5l6 6-3 3-6-6zM10.500 10.500L3 18l3 3 7.500-7.500M12 21h9"/>', nafta: '<path d="M5 20V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v15M3 20h14M8 7h4M15 9h2a2 2 0 0 1 2 2v5a1.500 1.500 0 0 0 3 0V9l-3-3"/>', lod: '<path d="M4 14h16l-2 5H6zM7 14V8h10v6M12 8V4"/>'
};
// Kam řádek vede, takovou má ikonu a barvu
const HOME_LOOK = { workshop: ['klic', '#ffb07a'], bank: ['banka', '#ffd27a'], hr: ['clovek', '#ffa9c6'], trailers: ['auto', '#8fd3ff'], auction: ['bedna', '#7fe3bf'], customers: ['obchod', '#5fdcb0'], today: ['den', '#ffd27a'], carwash: ['voda', '#8fd3ff'], competition: ['stit', '#ffa9c6'], bazaar: ['kladivo', '#ffd27a'], gas: ['nafta', '#ffb07a'], overseas: ['lod', '#8fd3ff'] };
const homeIcon = id => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${HOME_ICONS[id]}</svg>`;

// Jedna velká věta, silnice k ní a jedno hlavní tlačítko
function getHomeGoal() {
    const step = START_STEPS[getStartStep()], career = !getChapters().volna;
    if (step) { const n = getStart().done.length; return { t: step.n, part: n / START_STEPS.length, s: `${step.t} Hotovo je ${n} z ${START_STEPS.length} prvních kroků, za tenhle dostaneš ${kc(step.pay)}.`, b: step.b, go: step.go, first: true }; }
    const g = getNextGoal(), rides = state.vehicles.filter(v => v.job).length, all = state.vehicles.length;
    if (g) return { t: g.veta, part: Math.min(1, g.ma / g.cil), s: `Kapitola ${getChapters().cislo}: ${CHAPTERS[getChapters().cislo - 1].n}. ${getGoalCount(g)}.`, b: CAREER_GO[g.kam] || 'Ukázat', go: () => openTab(g.kam) };
    return { t: rides ? `Na cestě ${rides === 1 ? 'je jedno auto' : rides < 5 ? `jsou ${rides} auta` : `je ${rides} aut`}` : 'Všechna auta stojí doma', part: all ? rides / all : 0, s: rides === all && all ? 'Pracuje celá firma. Můžeš v klidu sledovat, jak jezdí.' : `Ještě ${carsText(all - rides)} ${all - rides === 1 ? 'má' : all - rides < 5 ? 'mají' : 'má'} volno.`, b: 'Vybrat zakázku', go: () => { openTab('auction'); showMyOffers(); }, career };
}
// Kdo chce mluvit, denní zakázka a co čeká ve firmě
function getHomeNews() {
    const list = [], ask = getRequest(), day = getDaily();
    if (ask) list.push({ img: getCutout(ask.driver), c: getFaceColor(ask.driver), t: `${ask.driver.name.split(' ')[0]} s tebou chce mluvit`, s: ask.short, tab: 'hr', who: ask.driver.id });
    if (day.offer) list.push({ t: 'Denní zakázka', s: `${day.offer.cargo}, ${day.offer.dest}`, tab: 'today' });
    return [...list, ...getWaiting()];
}
function renderHome() {
    const box = document.getElementById('home-box'); if (!box || getActiveTab() !== 'home') return;
    const g = getHomeGoal(), news = getHomeNews(), more = news.length - HOME_ROWS;
    const html = `<section class="hm-goal glass"><h2>${g.t}</h2>${getRoad(g.part)}<p>${g.s}</p><div class="hm-keys"><button type="button" class="btn btn-green" data-h="go">${g.b}</button>${getChapters().volna ? '<button type="button" class="btn" data-h="cars">Moje auta</button>' : '<button type="button" class="btn" data-h="career">Celá cesta</button>'}${g.first ? '<button type="button" class="hm-hide" data-h="hide">Nechci radit</button>' : ''}</div></section>
        <section class="hm-news glass" aria-label="Co na tebe čeká">${news.length ? news.slice(0, HOME_ROWS).map((x, i) => { const [icon, c] = HOME_LOOK[x.tab] || ['bedna', '#7fe3bf']; return `<button type="button" data-n="${i}">${x.img ? `<img src="${x.img}" alt="" style="--c:${x.c}">` : `<i class="ikona" style="--c:${c}">${homeIcon(icon)}</i>`}<span><b>${txt(x.t)}</b><small>${txt(x.s)}</small></span></button>`; }).join('') : '<p><b>Všechno běží.</b> Teď na tebe nic nečeká.</p>'}${more > 0 ? `<button type="button" class="hm-more" data-h="more">Další (${more})</button>` : ''}</section>`;
    if (box.dataset.html === html) return;
    const on = box.contains(document.activeElement) ? document.activeElement.dataset : null; box.dataset.html = html; box.innerHTML = html;
    if (on) { const b = on.h ? box.querySelector(`[data-h="${on.h}"]`) : box.querySelector(`[data-n="${on.n}"]`); if (b) b.focus({ preventScroll: true }); }
}
document.getElementById('home-box').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.n) { const x = getHomeNews()[b.dataset.n]; return x.who ? openDriver(x.who) : openWaiting(x.tab, x.view, x.car); }
    ({ go: () => getHomeGoal().go(), career: () => openTab('career'), cars: () => openTab('fleet'), hide: () => { hideStartSteps(); renderHome(); renderGoal(); }, more: () => openTab('dispatch') })[b.dataset.h]();
});
