// ============================================================
// 3D ZÁKLADNA A VĚŽ
// Kreslí jen to, co říká stav hry (getBaseModel), a nic v něm nemění. Vozy hýbe traffic3d.js, bránu gate.js, patra zevnitř má floors3d.js.
// Klepnutí otevírá stejná okna a záložky jako karty pod obrázkem.
// Knihovna three.js se načte až při prvním otevření záložky.
// ============================================================

const BASE_YARD_ROWS = { long: 12, short: 14 }; // kolik vozů se vejde na dvůr, zbytek je jen v popisku
const BASE_FLOOR_H = 3.6, BASE_GROUND_H = 5;
const BASE_COLORS = ['#ffab4a', '#ffd166', '#38bdf8', '#ff8f4a', '#ff6bb5', '#62e08a', '#ffd166', '#6ee7c8', '#b48cff'];
const BASE_PLACE = {
    tower: [-4, -12], garage: [-11.5, 8.2], workshop: [16, -16], fuel_depot: [-51, 8.2], carwash: [-31.5, 35.3], warehouse: [-41, -9],
    gravel: [-21.5, -6.6], relax_zone: [-20.5, -17], logistics_center: [31, -34], crypto: [12.5, -34], port_hub: [48, -14], airport_hangar: [-42, -32], bus_terminal: [34, 33], gate: [44, 23.6]
};

// --- Co je na základně vidět ---

// Patra věže odspodu. frame = hrubá stavba pod vyšším hotovým patrem, ghost = zatím jen plán.
function getTowerStack() {
    const t = state.tower || {}, own = t.floors || [], uc = t.underConstruction;
    const top = Math.max(1, ...own, uc ? uc.floorId : 0);
    return [{ id: 0, n: 'Recepce a řidiči', status: 'built', level: 1 }, { id: 1, n: 'Vedení firmy', status: 'built', level: 1 + numOr(state.hq.office, 0) }]
        .concat(TOWER_FLOORS_DB.map(f => ({
            id: f.id, n: f.name, cost: f.cost, level: (t.levels && t.levels[f.id]) || 1,
            status: own.includes(f.id) ? 'built' : uc && uc.floorId === f.id ? 'building' : f.id < top ? 'frame' : 'ghost',
            progress: uc && uc.floorId === f.id ? Math.floor(uc.progress / 10) * 10 : 0
        })));
}

function getNightLevel(hour = state.hour + state.minute / 60) {
    if (hour >= 21 || hour < 5) return 1;
    if (hour >= 19) return (hour - 19) / 2;
    return hour < 7 ? (7 - hour) / 2 : 0;
}

// Vozy, které teď nejedou. Auta z americké pobočky a na moři na dvoře nestojí.
// home = čísla všech doma, fresh = vozy, které právě dostaly zakázku a teprve vyjíždějí.
function getBaseYard() {
    const own = (state.vehicles || []).filter(v => !isBranchVehicle(v) && !(v.handlingUntil > getGameMinute())), home = own.filter(v => !v.job);
    const inHall = Math.min(GARAZ.max, state.garageCapacity || 5), semis = own.filter(v => v.type === 'semi').length; let small = 0; const seat = new Map(own.map(v => [v.id, v.type === 'semi' || semis + small++ < inHall ? 'long' : 'short'])); // malé vozy stojí v hale, dokud v ní je místo
    const card = v => ({ id: String(v.id), type: v.type, model: v.model, color: v.color, row: seat.get(v.id), trailer: v.trailer ? String(v.trailer.n || '') : '', broken: !!v.isBroken, ...(getConvoyLook(v) ? { convoy: getConvoyLook(v) } : {}), ...(hasTech('aero_design') ? { aero: true } : {}), polep: getWrapPick(v) });
    const yard = [], n = { long: 0, short: 0 };
    home.forEach(v => { const c = card(v); if (n[c.row] < BASE_YARD_ROWS[c.row]) { n[c.row]++; yard.push(c); } });
    const fresh = own.filter(v => v.job && !v.isBroken && isJustStarted(v) && isStartingHome(v)).sort((a, b) => (String(b.id) === base3d.want) - (String(a.id) === base3d.want)).slice(0, 3).map(v => ({ ...card(v), job: getBaseJobKey(v) }));
    return { yard, parked: home.length, home: home.map(v => String(v.id)), fresh };
}

function getBaseModel() {
    const hq = state.hq || {}, w = state.warehouse || {}, stock = w.stock || {}, lvl = id => numOr(hq[id], 0);
    const free = list => (list || []).filter(x => !x.job).length, count = list => (list || []).length;
    const goods = Object.keys(stock).reduce((a, k) => a + (k === 'gravel' ? 0 : numOr(stock[k], 0)), 0);
    const { yard, parked, home, fresh } = getBaseYard();
    const site = [
        { id: 'garage', n: 'Garáž', level: lvl('garage') + 1, note: `${getHomeFleetCount()} / ${state.garageCapacity || 5} míst` },
        { id: 'workshop', n: 'Autoservis', level: lvl('workshop') + 1, note: lvl('workshop') ? `úroveň ${lvl('workshop')}` : 'základní' },
        { id: 'fuel_depot', n: 'Nádrž', level: lvl('fuel_depot') + 1, note: `${Math.round(numOr(state.fuelTank, 0)).toLocaleString('cs-CZ')} l`, fill: Math.round(numOr(state.fuelTank, 0) / getFuelTankCapacity() * 10) / 10 },
        { id: 'carwash', n: 'Myčka', level: numOr(state.carwash && state.carwash.level, 1), note: `úroveň ${numOr(state.carwash && state.carwash.level, 1)}` },
        { id: 'warehouse', n: 'Velkosklad', level: numOr(w.level, 1), note: `${cs(goods)} / ${cs(getWarehouseCapacity())} ks` },
        { id: 'crypto', n: 'Serverovna', level: Math.min(6, getFarmCount()), note: getFarmCount() ? `${getRunningServers()} z ${getFarmCount()} běží` : 'bez serverů' },
        { id: 'relax_zone', n: 'Relax zóna', level: lvl('relax_zone'), note: `úroveň ${lvl('relax_zone')}` },
        { id: 'logistics_center', n: 'Logistické centrum', level: lvl('logistics_center'), note: `úroveň ${lvl('logistics_center')}` },
        { id: 'port_hub', n: 'Přístav', level: lvl('port_hub'), note: `${count(state.ships)} / ${getOverseasCapacity('ship')} lodí`, units: Math.min(3, free(state.ships)) },
        { id: 'airport_hangar', n: 'Letiště', level: lvl('airport_hangar'), note: `${count(state.planes)} / ${getOverseasCapacity('plane')} letadel`, units: Math.min(3, free(state.planes)) },
        { id: 'bus_terminal', n: 'Autobusy', level: lvl('bus_terminal'), note: `${count(state.buses)} / ${lvl('bus_terminal') * 2}`, units: Math.min(4, count(state.buses)) }
    ];
    site.forEach(s => { if (state.hqBuild && state.hqBuild[s.id]) Object.assign(s, { build: true, note: `staví se, ${getBuildEnd(s.id)}` }); });
    // Loď nebo letadlo z převzaté firmy má svoje místo, i když hráč přístav nepostavil
    site.forEach(s => { if (s.units && !s.level) s.level = 1; });
    if (hasQuarry() || getGravel() > 0) site.push({ id: 'gravel', n: 'Štěrk', level: Math.ceil(getGravel() / getGravelCapacity() * 5) || 1, note: `${cs(getGravel())} / ${cs(getGravelCapacity())} t` });
    const near = list => (list || []).filter(x => !x.job).slice(0, 3).map(x => ({ id: String(x.id), n: x.model })); // lodě a letadla, které stojí doma
    return { cedule: getRenownTop(), plakat: getRunningPoster(), extras: getYardExtras(), floors: getTowerStack(), hall: Math.min(GARAZ.max, state.garageCapacity || 5), site, yard, parked, home, fresh, ships: near(state.ships), planes: near(state.planes), weather: state.weather, season: getSeasonLook(), night: Math.round(getNightLevel() * 100) / 100, hour: state.hour };
}

function openBaseItem(id) {
    if (id === 'gate') return openTab('gate');
    if (/^car:/.test(id)) return base3d.view && base3d.view.ride(id.slice(4));
    const floor = /^floor(\d)$/.exec(id);
    if (floor) return +floor[1] === 0 ? showGroundModal() : +floor[1] === 1 ? showOfficeModal() : showTowerFloorModal(+floor[1]);
    if (id === 'crypto') return showCryptoModal();
    if (/^dvur:/.test(id)) return openRooms(); // dvur3d.js
    if (id === 'cedule' || id === 'billboard') return openRenown(id === 'cedule' ? 'jmeno' : 'plakat'); // cedule3d.js
    if (id === 'garage') return openGarageFromBase();
    const tab = { workshop: 'workshop', carwash: 'carwash', warehouse: 'warehouse', gravel: 'machines', yard: 'fleet' }[id];
    tab ? openTab(tab) : showHqModal(id);
}

function getFloorNote(f) {
    return f.status === 'built' ? `úroveň ${f.level}` : f.status === 'building' ? `staví se, ${f.progress} %` : `postavit za ${(f.cost / 1e6).toLocaleString('cs-CZ')} mil. Kč`;
}

// --- Panel v záložce ---

const base3d = { box: null, view: null, loading: false, mode: null, place: '' };

function getBaseMode() {
    if (base3d.mode) return base3d.mode;
    try { base3d.mode = localStorage.getItem('jirstan_base3d'); } catch (e) { /* prohlížeč úložiště nepovolil */ }
    return base3d.mode = base3d.mode === 'flat' || base3d.mode === '3d' ? base3d.mode : 'auto';
}

function setBaseMode(mode) {
    base3d.mode = mode;
    try { localStorage.setItem('jirstan_base3d', mode); } catch (e) { /* volba platí jen teď */ }
    renderBase3d();
}

// Výška obrazu podle volného místa: záložky nad ním se v užším okně lámou a tlačítko pod ním má zůstat vidět
function fitBaseHeight() {
    const box = base3d.box, page = document.querySelector('.content');
    if (!page || base3d.big || base3d.place === 'world' || !box.offsetParent) return;
    let top = 0; for (let e = box; e && e !== page; e = page.contains(e.offsetParent) ? e.offsetParent : null) top += e.offsetTop; // bez posunu, který dělá náběh záložky
    if (getComputedStyle(page).position === 'static') top -= page.offsetTop;
    const down = box.querySelector('.b3-down'), hint = box.querySelector('.b3-hint'); // nápověda se v užším okně láme na dva řádky, i ty mají být vidět celé
    const phone = matchMedia('(max-width: 768px)').matches, under = phone ? (down ? down.offsetHeight : 0) + 4 : Math.max(down ? down.offsetHeight : 28, Math.min(hint.offsetHeight, 50)); // na telefonu je pod obrazem vidět tlačítko k budovám, text až po posunutí
    box.style.setProperty('--b3-h', Math.floor(page.clientHeight - top - under - 16) + 'px');
}

// Volá se z renderTower() a renderGate(). Scéna je jen jedna a stěhuje se mezi oběma záložkami. behind = scéna leží za celou hrou (svet.js).
function renderBase3d(behind) {
    const place = behind === true ? 'world' : ['tower', 'gate'].find(id => { const e = document.getElementById('tab-' + id); return e && e.classList.contains('active'); });
    if (!place) return;
    const tab = document.getElementById(behind === true ? 'svet' : 'tab-' + place);
    if (!base3d.box) {
        const box = document.createElement('section');
        box.className = 'b3';
        box.innerHTML = '<div class="b3-stage"><div class="b3-scene"><div class="b3-wait">Stavím základnu…</div></div><div class="b3-flat" hidden></div><div class="b3-seg b3-views" role="group" aria-label="Kam se dívat"><button type="button" data-do="base">Základna</button><button type="button" data-do="tower">Věž</button><button type="button" data-do="gate">Vrátnice</button></div><div class="b3-seg b3-mode" role="group" aria-label="Zobrazení"><button type="button" data-mode="3d">3D</button><button type="button" data-do="flat" data-mode="flat">2D</button><button type="button" data-do="big" aria-pressed="false">Zvětšit</button></div><button type="button" class="b3-snd">' + SPEAKER + '</button></div><p class="b3-hint"></p>';
        box.querySelector('.b3-snd').onclick = () => setBaseSound(!isBaseHeard());
        box.querySelector('.b3-mode').onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.do === 'big') return setBaseBig(!base3d.big); if (b) { base3d.why = ''; setBaseMode(b.dataset.mode); } };
        box.querySelector('.b3-views').onclick = e => { const b = e.target.closest('button'); if (b) goBaseView(b.dataset.do); };
        mountGateHud(box.querySelector('.b3-stage'));
        base3d.box = box; showSoundState();
        const page = document.querySelector('.content'); if (page && window.ResizeObserver) { const o = new ResizeObserver(fitBaseHeight); o.observe(page); o.observe(box.querySelector('.b3-hint')); }
    }
    const moved = base3d.place !== place;
    if (moved) { base3d.place = place; base3d.box.dataset.place = place; if (!base3d.big) tab.prepend(base3d.box); }
    if (place !== 'world') document.getElementById('svet').classList.remove('live', 'chysta');
    fitBaseHeight();
    if (place === 'tower') renderHQ();
    const flat = getBaseMode() === 'flat';
    base3d.box.querySelectorAll('.b3-mode [data-mode]').forEach(b => b.setAttribute('aria-pressed', (b.dataset.mode === 'flat') === flat));
    if (flat) return showFlatBase();
    const wasFlat = base3d.box.classList.contains('is-flat');
    base3d.box.classList.remove('is-flat'); hidePlocha(); plocha.off = false;
    base3d.box.querySelector('.b3-flat').hidden = true;
    base3d.box.querySelector('.b3-scene').hidden = false;
    if (base3d.view) { if (moved || wasFlat) base3d.view.setView(place === 'gate' ? 'gate' : 'base'); setBaseHint(); worldSoon(); return base3d.view.start(); }
    if (base3d.loading) return;
    base3d.loading = true;
    const run = () => {
        base3d.loading = false;
        try { base3d.view = createBase3d(window.THREE, base3d.box.querySelector('.b3-scene')); if (base3d.place === 'gate') base3d.view.setView('gate'); setBaseHint(); worldSoon(); base3d.view.start(); }
        catch (e) { console.warn('3D základna:', e); base3d.view = null; if (place === 'world') { base3d.place = ''; return worldTooSlow(); } base3d.mode = 'flat'; showFlatBase('Tohle zařízení 3D neumí, ukazuju plochou verzi.'); }
        updateGateHud();
    };
    if (window.THREE) return run();
    const s = document.createElement('script');
    s.src = 'lib/three.min.js';
    s.onload = run;
    s.onerror = () => { base3d.loading = false; if (place === 'world') { base3d.place = ''; return worldTooSlow(); } showFlatBase('3D se nepodařilo načíst, ukazuju plochou verzi.'); };
    document.head.appendChild(s);
}

// Přepínač Základna / Věž / Vrátnice: jeden obraz, tři místa
function goBaseView(v) { const place = v === 'gate' ? 'gate' : 'tower'; if (v === 'tower' || v === 'base') plocha.what = v; if (base3d.place !== place) openTab(place); else if (getBaseMode() === 'flat') showPlocha(); if (base3d.view && getBaseMode() !== 'flat') base3d.view.setView(v === 'bridge' ? 'base' : v); if (v === 'bridge' && base3d.view) base3d.view.lookAtBridge(); if (v === 'base' || v === 'tower') showTowerTab(v === 'tower' ? 'patra' : 'budovy'); } // seznam pod obrazem ukazuje totéž

// Základna přes celé okno. Okna hry a hlášky se otevírají nad ní.
function setBaseBig(on) {
    const { box } = base3d; if (!box || !!base3d.big === on) return;
    base3d.big = on; box.classList.toggle('b3-big', on); on ? document.body.appendChild(box) : document.getElementById('tab-' + base3d.place).prepend(box);
    const b = box.querySelector('[data-do=big]'); b.textContent = on ? 'Zmenšit' : 'Zvětšit'; b.setAttribute('aria-pressed', on);
    if (base3d.view && getBaseMode() !== 'flat') base3d.view.start();
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && base3d.big && !e.defaultPrevented && document.getElementById('modal-overlay').style.display !== 'flex') setBaseBig(false); });

// Volba z úvodního menu má přednost před nastavením zařízení: 1 = hýbat, 0 = nehýbat
function isBaseCalm() { try { const own = localStorage.getItem('jirstan_pohyb'); if (own) return own === '0'; } catch (e) { /* bez uložené volby */ } return matchMedia('(prefers-reduced-motion: reduce)').matches; }
function setBaseHint() {
    const p = base3d.box.querySelector('.b3-hint'), view = base3d.box.querySelector('.b3-scene').dataset.view, mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const house = base3d.view && HOUSES[base3d.view.floors.id];
    if (base3d.box.classList.contains('has-2d')) p.textContent = getPlochaHint();
    else if (isBaseCalm()) p.innerHTML = 'Máš zapnuté omezení pohybu, proto auta i lidé stojí. <button type="button" class="btn btn-sm btn-dark" onclick="turnBaseMotionOn()">Zapnout pohyb</button>';
    else if (view === 'floor') p.textContent = 'Klepni na člověka a něco ti řekne. ' + (house && house.hint || '') + 'Tahem se rozhlédneš, ' + (mouse ? 'kolečkem' : 'dvěma prsty') + ' přiblížíš.';
    else if (view === 'tower') p.textContent = 'Klepni na patro a uvidíš, co se děje uvnitř. Tahem věž otáčíš' + (mouse ? ', kolečkem přiblížíš.' : '.');
    else p.textContent = (base3d.place === 'gate' ? 'Klepni na bránu a otevře se. Klepnout jde i na vrátného a na auta. ' : 'Klepni na budovu nebo na auto. ') + (mouse ? 'Kolečko přibližuje, tahem otáčíš, pravým tlačítkem nebo klávesami W A S D se posouváš.' : 'Tahem otáčíš, dvěma prsty posouváš a přibližuješ.');
    const down = document.createElement('button'); down.type = 'button'; down.className = 'btn btn-sm btn-dark b3-down'; down.textContent = base3d.place === 'gate' ? 'Povídání a vylepšení ↓' : 'Budovy a patra ↓';
    down.onclick = () => { const next = base3d.box.nextElementSibling; if (next) next.scrollIntoView({ block: 'start', behavior: isBaseCalm() ? 'instant' : 'smooth' }); };
    p.prepend(down); // první v řádku, aby ho dlouhý text neodsunul pod okraj
    fitBaseHeight();
}
function turnBaseMotionOn() {
    setCalmMode(false);
}

// Plochá verze pro slabý telefon: stejná patra jako tlačítka, na vrátnici kreslená brána
function showFlatBase(why) {
    const flat = base3d.box.querySelector('.b3-flat');
    setBaseBig(false); base3d.box.classList.add('is-flat');
    base3d.box.querySelector('.b3-scene').hidden = true;
    base3d.box.querySelector('.b3-hint').textContent = '';
    base3d.box.querySelectorAll('.b3-mode [data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === 'flat'));
    if (base3d.view) base3d.view.stop();
    if (why) base3d.why = why;
    flat.hidden = false;
    if (why && !base3d.view) { plocha.off = true; hidePlocha(); } // 3D tu nejde, fotit není z čeho
    if (base3d.place === 'gate') { updateGateHud(); renderFlatGate(flat); return showPlocha(); }
    flat.innerHTML = `<div class="b3-tower">${getTowerStack().reverse().map(f => `<button type="button" class="b3-floor ${f.status}" style="--c:${BASE_COLORS[f.id]}" onclick="openBaseItem('floor${f.id}')"><b>${f.id ? f.id + '. patro' : 'Přízemí'} · ${f.n}</b><span>${getFloorNote(f)}</span></button>`).join('')}</div>
        <div class="b3-flat-foot">${base3d.why ? `<span>${base3d.why}</span>` : ''}<button type="button" class="btn btn-sm btn-dark" onclick="base3d.why = ''; setBaseMode('3d')">Zapnout 3D</button></div>`;
    showPlocha(); // obraz vyfocený ze 3D, tabulka výš je záloha
}

// --- Stavebnice: tvary se skládají do jedné sítě na budovu, ať to stihne i telefon ---

class BaseKit {
    constructor(T) { this.T = T; this.parts = {}; this.base = new T.Matrix4(); }
    at(x = 0, y = 0, z = 0, ry = 0) { this.base.makeRotationY(ry).setPosition(x, y, z); return this; }
    add(kind, color, geo, x, y, z, rx = 0, ry = 0, rz = 0) {
        const T = this.T, g = geo.index ? geo.toNonIndexed() : geo, m = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz)).setPosition(x, y, z).premultiply(this.base);
        g.applyMatrix4(m);
        const p = this.parts[kind] = this.parts[kind] || { pos: [], nor: [], col: [] }, c = new T.Color(color), pos = g.attributes.position.array, nor = g.attributes.normal.array;
        for (let i = 0; i < pos.length; i += 3) { p.pos.push(pos[i], pos[i + 1], pos[i + 2]); p.nor.push(nor[i], nor[i + 1], nor[i + 2]); p.col.push(c.r, c.g, c.b); }
        return this;
    }
    // y je vždy spodní hrana
    box(kind, color, w, h, d, x, y, z, ry = 0, rx = 0, rz = 0) { return this.add(kind, color, new this.T.BoxGeometry(w, h, d), x, y + h / 2, z, rx, ry, rz); }
    cyl(kind, color, r1, r2, h, x, y, z, seg = 14) { return this.add(kind, color, new this.T.CylinderGeometry(r1, r2, h, seg), x, y + h / 2, z); }
    tube(kind, color, r, len, x, y, z, axis = 'z', seg = 14) { return this.add(kind, color, new this.T.CylinderGeometry(r, r, len, seg), x, y, z, axis === 'z' ? Math.PI / 2 : 0, 0, axis === 'x' ? Math.PI / 2 : 0); }
    ball(kind, color, r, x, y, z) { return this.add(kind, color, new this.T.IcosahedronGeometry(r, 1), x, y, z); }
    rock(kind, color, r, h, x, y, z, seg = 7) { return this.add(kind, color, new this.T.ConeGeometry(r, h, seg), x, y + h / 2, z); }
    geometry() {
        const T = this.T, r = {};
        for (const k in this.parts) { const g = new T.BufferGeometry(), p = this.parts[k]; g.setAttribute('position', new T.Float32BufferAttribute(p.pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(p.nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(p.col, 3)); r[k] = g; }
        return r;
    }
}

const BASE_PAL = { white: '#eef1f7', wall: '#d5dbe8', navy: '#1c2f63', dark: '#262b45', roof: '#39436b', steel: '#98a3bd', concrete: '#9aa0b3', gold: '#ffc21a', orange: '#ff8f3a', black: '#15171f', glass: '#3f6ea8', warm: '#ffd998', grass: '#4f8f63', asphalt: '#474d66' };
// Barvy návštěv, které jde pozvat na vrátnici
const BASE_GUEST_LOOK = { fire: { cab: '#d9342b' }, bins: { cab: '#ff8f3a' }, garden: { cab: '#4fae62' }, ice: { cab: '#ffd3e2' }, farm: { cab: '#3f8a57' }, plow: { cab: '#ff8f3a' } };
// Stejné auto má vždy stejnou barvu
function baseHash(s) { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }

const BASE_BUILD = {
    // Hala s rolovacími vraty dopředu
    hall(k, w, d, h, doors, trim, lit = 0.6) {
        const P = BASE_PAL;
        k.box('solid', P.wall, w, h, d, 0, 0, 0).box('solid', P.navy, w + 0.15, 0.9, d + 0.15, 0, 0, 0).box('solid', P.roof, w + 0.8, 0.5, d + 0.8, 0, h, 0).box('neon', trim, w + 0.2, 0.22, 0.12, 0, h - 0.75, d / 2 + 0.05);
        const step = w / doors;
        for (let i = 0; i < doors; i++) {
            const x = -w / 2 + step * (i + 0.5), dw = Math.min(3.4, step * 0.76);
            k.box('solid', P.steel, dw, h * 0.62, 0.2, x, 0, d / 2 + 0.05).box('solid', P.dark, dw + 0.4, 0.25, 0.3, x, h * 0.62, d / 2 + 0.05);
            for (let r = 1; r < 5; r++) k.box('solid', '#7f8aa6', dw, 0.06, 0.05, x, h * 0.62 * r / 5, d / 2 + 0.17);
            k.box('lit', P.warm, dw * 0.55, 0.28, 0.1, x, h * 0.68, d / 2 + 0.1);
        }
        for (let i = 0; i < Math.floor(w / 4); i++) k.box(i % 2 ? 'glass' : 'lit', i % 2 ? P.glass : P.warm, 2.2, 0.25, d * 0.5, -w / 2 + 2.6 + i * 4, h + 0.45, 0);
        for (let z = -d / 2 + 2; z < d / 2 - 1; z += 3) for (const s of [-1, 1]) k.box(((z * 7 + s) & 3) / 4 < lit ? 'lit' : 'glass', ((z * 7 + s) & 3) / 4 < lit ? P.warm : P.glass, 0.1, 0.9, 1.8, s * (w / 2 + 0.03), h * 0.6, z);
    },
    // Barvu listí dává roční období. more = kolik má strom výrazné barvy (květy, červené listí), jinak si ho každý určí podle místa.
    tree(k, x, z, s = 1, more = baseHash(x + ':' + z) % 5 / 4) { const leaf = tone => new k.T.Color(tone, more * (0.6 + tone * 0.4), 0); k.cyl('solid', '#6b4b34', 0.18 * s, 0.26 * s, 1.1 * s, x, 0, z, 6); k.ball('leaf', leaf(0), 1.25 * s, x, 2 * s, z); k.ball('leaf', leaf(1), 0.85 * s, x + 0.35 * s, 3 * s, z - 0.2 * s); },
    crate(k, i, x, y, z, ry = 0) { const c = ['#c8452f', '#2f66b8', '#e0a21c', '#2f8f6b', '#dfe4ee', '#7a4fc0'][i % 6]; k.box('solid', c, 2.4, 2.5, 6, x, y, z, ry); },
    // Prázdný pozemek: obrys a plus na zemi
    plot(k, w, d) {
        const c = '#9d8cff';
        for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { k.box('neon', c, w / 6 * 0.6, 0.1, 0.25, -w / 2 + w / 6 * (i + 0.5), 0.05, s * d / 2); k.box('neon', c, 0.25, 0.1, d / 6 * 0.6, s * w / 2, 0.05, -d / 2 + d / 6 * (i + 0.5)); }
        k.box('neon', c, 3, 0.12, 0.6, 0, 0.05, 0).box('neon', c, 0.6, 0.12, 3, 0, 0.06, 0);
    },

    // Lešení po stranách budovy, kousek přesahuje dopředu. q = [šířka, výška, hloubka, posun x, z], sides = strany, site = holý pozemek, tam jsou vidět i základy
    scaffold(k, q, site, sides = [-1, 1]) {
        const P = BASE_PAL, [w, top, d, ox = 0, oz = 0] = q, h = Math.min(8, Math.max(4, top - 1.2)), levels = Math.floor(h / 2), deck = '#c99a62';
        for (const sx of sides) {
            const x = ox + sx * (w / 2 + 0.9), n = Math.max(2, Math.round(d / 3)), step = d / n;
            for (let i = 0; i <= n; i++) for (const e of [-0.6, 0.6]) k.box('solid', P.steel, 0.14, h + 0.9, 0.14, x + e, 0, oz - d / 2 + i * step);
            for (let l = 1; l <= levels; l++) { k.box('solid', deck, 1.3, 0.14, d + 0.4, x, l * 2, oz).box('solid', P.orange, 0.1, 0.12, d + 0.2, x + sx * 0.62, l * 2 + 0.85, oz); }
            const f = Math.min(w * 0.28, 3.4), fx = x - sx * (f / 2 + 0.6), z = oz + d / 2 + 0.9; // rameno vpředu nechá vrata volná
            for (let l = 1; l <= levels; l++) k.box('solid', deck, f + 1.2, 0.14, 1.3, fx, l * 2, z).box('solid', P.orange, f + 1.2, 0.12, 0.1, fx, l * 2 + 0.85, z + 0.62);
            for (const e of [0, f + 0.4]) k.box('solid', P.steel, 0.14, h + 0.9, 0.14, x - sx * e, 0, z + 0.6);
        }
        k.box('solid', deck, 1.8, 0.7, 1.2, ox - w / 2 - 0.4, 0, oz + d / 2 + 3).box('solid', '#c8452f', 1.4, 0.6, 1, ox - w / 2 + 1.7, 0, oz + d / 2 + 3.2);
        if (site) { k.box('solid', P.concrete, w * 0.72, 0.5, d * 0.66, ox, 0, oz); for (const a of [-1, 1]) for (const b of [-1, 0, 1]) k.box('solid', P.steel, 0.4, h * 0.7, 0.4, ox + a * w * 0.32, 0, oz + b * d * 0.28); for (const a of [-1, 1]) k.box('solid', P.steel, 0.35, 0.35, d * 0.6, ox + a * w * 0.32, h * 0.7, oz); }
    },
    workshop(k, s) {
        const P = BASE_PAL; this.hall(k, 21, 12, 6.5, 5, '#38bdf8');
        for (let i = 0; i < 1 + Math.min(3, Math.floor(s.level / 2)); i++) k.tube('solid', P.steel, 0.5, 1.2, 8 - i * 5, 7.6, -3, 'x', 8); // odtah výfukových plynů
        for (let i = 0; i < Math.min(5, s.level); i++) for (let j = 0; j < 2 + i % 3; j++) k.cyl('solid', j % 2 ? '#22252f' : '#2c303c', 0.55, 0.55, 0.32, 11.9 + (i % 2) * 1.25, j * 0.34, 4.6 - Math.floor(i / 2) * 1.3, 14); // pneumatiky vedle vrat
        if (s.level > 5) k.box('solid', P.wall, 5, 4, 7, 14.2, 0, -2.4).box('solid', P.navy, 5.1, 0.9, 7.1, 14.2, 0, -2.4).box('solid', P.roof, 5.4, 0.4, 7.4, 14.2, 4, -2.4).box('solid', P.steel, 2.8, 2.7, 0.2, 14.2, 0, 1.15).box('neon', '#38bdf8', 5.1, 0.16, 0.1, 14.2, 3.5, 1.15); // sklad náhradních dílů
    },
    fuel_depot(k, s) {
        const P = BASE_PAL, n = Math.min(3, 1 + Math.floor(s.level / 2)), h = 4.5 + s.level * 0.4;
        k.box('solid', P.concrete, 12, 0.5, 9, 0, 0, -1.5);
        for (let i = 0; i < n; i++) {
            const x = (i - (n - 1) / 2) * 3.8;
            k.cyl('solid', P.white, 1.7, 1.7, h, x, 0.5, -2.5, 20).cyl('solid', P.steel, 0.4, 1.75, 0.6, x, h + 0.5, -2.5, 20).cyl('solid', P.orange, 1.74, 1.74, 0.5, x, h - 0.9, -2.5, 20);
            // sloupec vpředu ukazuje, kolik je v nádrži nafty
            k.box('solid', P.black, 0.5, h - 1.6, 0.1, x, 0.9, -0.78);
            if (s.fill > 0) k.box('neon', s.fill > 0.25 ? '#62e08a' : '#ff5c6c', 0.36, (h - 1.7) * s.fill, 0.14, x, 0.95, -0.76);
        }
        k.box('solid', P.navy, 8, 0.4, 3.4, 0, 4, 4).box('neon', P.gold, 8.1, 0.14, 3.5, 0, 3.9, 4).box('solid', P.steel, 0.3, 4, 0.3, -3.2, 0, 4).box('solid', P.steel, 0.3, 4, 0.3, 3.2, 0, 4);
        for (const x of [-1.3, 1.3]) k.box('solid', P.orange, 0.8, 1.7, 0.6, x, 0, 4).box('lit', '#bfe6ff', 0.5, 0.4, 0.1, x, 1.1, 4.31);
    },
    carwash(k, s) {
        const P = BASE_PAL, l = 9 + s.level * 0.6;
        k.box('solid', P.wall, 0.5, 5, l, -3, 0, 0).box('solid', P.wall, 0.5, 5, l, 3, 0, 0).box('solid', '#2aa8c9', 7, 0.5, l + 0.6, 0, 5, 0).box('neon', '#7fdbe8', 7.1, 0.2, 0.15, 0, 4.7, l / 2 + 0.3).box('solid', '#7fb9d6', 5.6, 0.06, l, 0, 0.05, 0);
        for (const x of [-3.03, 3.03]) for (let z = -l / 2 + 1.6; z < l / 2 - 1; z += 2.6) k.box('glass', '#79c6e6', 0.6, 2.4, 1.7, x, 1.4, z);
    },
    warehouse(k, s) {
        this.hall(k, 17, 15, Math.min(12, 6 + s.level * 0.7), 4, BASE_PAL.gold);
        for (let i = 0; i < Math.min(9, s.level + 1); i++) k.box('solid', '#b98a55', 1.5, 1.2, 1.5, 10.2 + (i % 2) * 1.8, Math.floor(i / 4) * 1.25, -5 + (Math.floor(i / 2) % 2) * 1.9 + (i > 7 ? 1 : 0));
    },
    gravel(k, s) {
        const r = 1.8 + s.level * 0.75;
        k.rock('solid', '#a99b86', r, r * 0.75, 0, 0, 0, 9).rock('solid', '#93866f', r * 0.7, r * 0.5, r * 0.75, 0, r * 0.4, 7).rock('solid', '#b9ac97', r * 0.55, r * 0.4, -r * 0.7, 0, r * 0.5, 7);
        k.at(-5.8, 0, 0.6); k.box('solid', BASE_PAL.black, 0.7, 0.9, 3.2, -0.9, 0, 0).box('solid', BASE_PAL.black, 0.7, 0.9, 3.2, 0.9, 0, 0); k.at(); // pásy bagru
    },
    // Otočná část bagru. Nakládá, když pod ním stojí sklopka.
    digger(k) {
        k.box('solid', BASE_PAL.gold, 2.3, 1.3, 2.8, 0, 1, -0.2).box('solid', BASE_PAL.gold, 1.1, 1.5, 1.4, -0.5, 2.2, 0.3).box('glass', BASE_PAL.glass, 1.15, 0.9, 1, -0.5, 2.5, 0.55).box('solid', BASE_PAL.gold, 0.45, 0.45, 3.4, 0.6, 2.8, 2.2, 0, -0.55).box('solid', BASE_PAL.gold, 0.4, 2.6, 0.4, 0.6, 1.3, 4).box('solid', BASE_PAL.steel, 1.1, 0.9, 0.8, 0.6, 0.6, 3.9);
    },
    relax_zone(k, s) {
        const P = BASE_PAL;
        k.box('grass', '#5fa873', 11, 0.12, 12, 0, 0, 0).cyl('solid', '#cdb58c', 3.1, 3.1, 0.15, 0, 0.05, 1.5, 20).cyl('glass', '#4fb3d9', 2.2, 2.2, 0.22, 0, 0.05, 1.5, 20);
        k.box('solid', '#8a5a3a', 5, 0.25, 3.6, 0, 3, -3.6); for (const x of [-2.2, 2.2]) for (const z of [-5, -2.2]) k.box('solid', '#8a5a3a', 0.25, 3, 0.25, x, 0, z);
        k.box('lit', P.warm, 3.6, 0.12, 0.2, 0, 2.85, -2.2);
        const spots = [[-4.4, 4.6], [4.4, 4.4], [-4.5, -0.6], [4.6, -1], [-4.3, -5], [4.2, -5], [0, 5.2]];
        spots.slice(0, 2 + s.level).forEach(([x, z], i) => this.tree(k, x, z, 1 + (i % 3) * 0.18));
        for (let i = 0; i < s.level; i++) { const a = i / 5 * Math.PI * 2; k.cyl('solid', ['#ff6bb5', '#ffd166', '#6ee7c8', '#ff8f4a', '#8fa8ff'][i], 0.1, 0.9, 0.5, Math.cos(a) * 3.7, 1.6, 1.5 + Math.sin(a) * 3.2, 8).cyl('solid', P.white, 0.05, 0.05, 1.6, Math.cos(a) * 3.7, 0, 1.5 + Math.sin(a) * 3.2, 5); }
    },
    logistics_center(k, s) {
        this.hall(k, 11, 8, 5.5, 3, '#6ee7c8');
        for (let i = 0; i < s.level * 3; i++) this.crate(k, i * 5 + 1, -4.4 + (i % 4) * 2.9, Math.floor(i / 4) * 2.55, 8.2);
    },
    crypto(k, s) {
        const P = BASE_PAL;
        k.box('solid', '#2c2550', 10, 3.6, 7, 0, 0, 0).box('neon', '#b48cff', 10.1, 0.18, 7.1, 0, 2.9, 0);
        for (let i = 0; i < 4; i++) k.cyl('solid', P.steel, 0.85, 0.85, 0.7, -3.6 + i * 2.4, 3.6, -1.5, 12).cyl(i < s.level ? 'neon' : 'solid', i < s.level ? '#7fdbe8' : P.dark, 0.55, 0.55, 0.1, -3.6 + i * 2.4, 4.3, -1.5, 12);
        for (let i = 0; i < 6; i++) k.box(i < s.level ? 'neon' : 'solid', i < s.level ? '#7fdbe8' : P.dark, 0.9, 1.5, 0.1, -3.9 + i * 1.55, 0.7, 3.52);
    },
    port_hub(k, s) {
        const P = BASE_PAL;
        // Stojící kontejnery. Jeřáb a kontejnery, které překládá, má fleet3d.js.
        for (let i = 0; i < Math.min(10, 2 + s.level * 2); i++) { const [x, z, y] = i < 6 ? [i < 3 ? -10.15 : -12.85, 13.5, i % 3] : [i < 8 ? -10.15 : -12.85, 7, i % 2]; this.crate(k, i, x, y * 2.55, z); }
        for (let z = -27; z < 27; z += 6) k.cyl('solid', P.dark, 0.22, 0.28, 0.55, -4.95, 0, z, 10); // pacholata
        k.box('solid', '#2f6f8f', 2.4, 2.6, 3.6, -12.6, 0, 20.4).box('lit', P.warm, 0.06, 0.9, 2.2, -11.38, 1.1, 20.4).box('solid', P.white, 2.7, 0.2, 3.9, -12.6, 2.6, 20.4); // kancelář mola
    },
    ship(k, i, bare) { // bare = bez kontejnerů, ty mu dá jeřáb
        const P = BASE_PAL, L = 19, c = ['#b5342c', '#1f4f94', '#2b7a58'][i % 3];
        k.box('solid', c, 5, 2.2, L, 0, -0.9, 0).box('solid', P.white, 5.1, 0.35, L + 0.1, 0, 1.3, 0).add('solid', c, new k.T.ConeGeometry(2.5, 4, 4, 1), 0, 0.3, L / 2 + 0.6, Math.PI / 2, Math.PI / 4, 0);
        if (!bare) for (let r = 0; r < 3; r++) for (let x = 0; x < 2; x++) for (let y = 0; y < 1 + ((r + i) % 2); y++) k.box('solid', ['#c8452f', '#2f66b8', '#e0a21c', '#2f8f6b', '#dfe4ee'][(r * 2 + x + y + i) % 5], 2.1, 1.7, 3.8, -1.15 + x * 2.3, 1.65 + y * 1.75, 5.6 - r * 4.1);
        k.box('solid', P.white, 4.2, 4.2, 2.8, 0, 1.6, -7.4).box('lit', P.warm, 4.3, 0.7, 2.9, 0, 4.4, -7.4).cyl('solid', c, 0.6, 0.7, 2, 0, 5.8, -8, 10);
    },
    airport_hangar(k, s) {
        const P = BASE_PAL, w = 14;
        k.add('solid', '#b9c3d8', new k.T.CylinderGeometry(w / 2, w / 2, 13, 22, 1, false, -Math.PI / 2, Math.PI), 0, 0, 0, Math.PI / 2, 0, 0); // půlválec
        k.add('solid', P.navy, new k.T.CylinderGeometry(w / 2 + 0.25, w / 2 + 0.25, 0.8, 22, 1, false, -Math.PI / 2, Math.PI), 0, 0, 6.3, Math.PI / 2, 0, 0);
        k.box('solid', P.dark, 9.5, 4.6, 0.3, 0, 0, 6.6).box('lit', P.warm, 8.6, 0.5, 0.1, 0, 3.7, 6.8).box('neon', '#8fa8ff', 9.8, 0.2, 0.15, 0, 4.7, 6.75);
        k.cyl('solid', P.white, 1, 1.3, 5 + s.level * 1.4, 10.5, 0, 2, 12).cyl('lit', P.warm, 1.9, 1.5, 1.4, 10.5, 5 + s.level * 1.4, 2, 12).cyl('solid', P.navy, 0.4, 2, 0.5, 10.5, 6.4 + s.level * 1.4, 2, 12); // věž řízení
    },
    plane(k, i) {
        const P = BASE_PAL, c = ['#1c2f63', '#ff8f3a', '#2aa8c9'][i % 3];
        k.tube('solid', P.white, 1.15, 11, 0, 2.2, 0).add('solid', P.white, new k.T.ConeGeometry(1.15, 2.2, 14), 0, 2.2, 6.5, Math.PI / 2, 0, 0).add('solid', P.white, new k.T.ConeGeometry(1.15, 3.4, 14), 0, 2.4, -7, -Math.PI / 2, 0, 0);
        k.box('solid', '#cfd6e6', 13, 0.25, 2.2, 0, 1.8, 0.3).box('solid', '#cfd6e6', 5, 0.2, 1.3, 0, 2.7, -7.2).box('solid', c, 0.25, 3, 1.9, 0, 2.7, -7.1).box('solid', c, 2.34, 0.3, 10, 0, 2.05, 0).box('glass', P.glass, 1.4, 0.5, 0.8, 0, 2.7, 5.5);
        for (const x of [-3.4, 3.4]) k.tube('solid', c, 0.5, 1.7, x, 1.4, 0.9, 'z', 10);
        for (const [x, z] of [[0, 4.6], [-1, -0.6], [1, -0.6]]) k.box('solid', P.black, 0.3, 0.8, 0.6, x, 0, z);
    },
    bus_terminal(k, s) {
        const P = BASE_PAL;
        k.box('solid', P.concrete, 18, 0.2, 9, 0, 0, 0).box('solid', P.navy, 18, 0.45, 5, 0, 4.4, -1.6).box('neon', '#62e08a', 18.1, 0.16, 0.12, 0, 4.4, 0.95);
        for (let x = -7.5; x <= 7.5; x += 5) k.box('solid', P.white, 0.35, 4.4, 0.35, x, 0, -1.6);
        k.box('solid', P.wall, 5, 3.2, 2.4, -5.5, 0.2, -2.8).box('lit', P.warm, 4.4, 1.5, 0.1, -5.5, 1, -1.55);
    },
    bus(k, i) {
        const P = BASE_PAL, c = ['#2f9e5f', '#ffb020', '#2f66b8', '#d9342b'][i % 4];
        k.box('solid', c, 2.5, 2.6, 8.6, 0, 0.5, 0).box('glass', P.glass, 2.56, 1, 7.4, 0, 1.7, -0.1).box('glass', '#2b3f63', 2.2, 1.6, 0.1, 0, 1.2, 4.32).box('lit', '#fff3c9', 1.8, 0.25, 0.1, 0, 0.7, 4.34).box('solid', P.white, 2.52, 0.25, 8.62, 0, 1.2, 0);
        for (const z of [2.7, -2.7]) k.tube('solid', P.black, 0.5, 2.6, 0, 0.5, z, 'x', 12);
    },
    // Předek vozu míří na +z. part: 'cab' je tahač, 'trailer' návěs, který se za ním natáčí. Dodávka a sólo jsou jen 'cab'.
    truck(k, v, part = 'cab') {
        const P = BASE_PAL, look = BASE_GUEST_LOOK[v.paint], own = getCarColor(v.color), c = look ? look.cab : own ? own.c : ['#f4f6fa', '#2456a8', '#d23a2e', '#ffb020', '#2f9e5f', '#2a3040', '#7c9cff', '#e8702a'][baseHash(v.model) % 8], dark = '#2a3040', win = '#2b3f63';
        const wheels = (...zs) => zs.forEach(z => { for (const s of [-1, 1]) k.tube('solid', P.black, 0.52, 0.5, s * 1, 0.52, z, 'x', 14).tube('solid', '#c3cad9', 0.27, 0.54, s * 1, 0.52, z, 'x', 8); });
        const lamps = (z, y = 0.85) => k.box('lit', '#fff3c9', 0.5, 0.25, 0.08, -0.8, y, z).box('lit', '#fff3c9', 0.5, 0.25, 0.08, 0.8, y, z);
        const tails = (z, y = 0.75) => k.box('neon', '#e0303f', 0.45, 0.2, 0.06, -0.95, y, z).box('neon', '#e0303f', 0.45, 0.2, 0.06, 0.95, y, z);
        if (v.type === 'van') {
            k.box('solid', c, 2, 1.9, 3.4, 0, 0.45, -0.9).box('solid', c, 2, 1.1, 1.7, 0, 0.45, 1.6).box('glass', win, 1.8, 0.85, 1, 0, 1.45, 1.1, 0, -0.35).box('neon', P.gold, 2.04, 0.12, 3.2, 0, 1.3, -0.9);
            k.box('glass', win, 2.04, 0.55, 0.8, 0, 1.55, 0.55).box('solid', dark, 1.7, 0.35, 0.08, 0, 0.55, 2.46).box('solid', dark, 2.06, 0.18, 5, 0, 0.42, 0).box('solid', '#aab2c5', 0.04, 1.7, 0.05, 0, 0.55, -2.62);
            for (const s of [-1, 1]) k.box('solid', dark, 0.22, 0.32, 0.12, s * 1.13, 1.45, 1.35);
            for (const z of [1.6, -1.7]) for (const s of [-1, 1]) k.tube('solid', P.black, 0.44, 0.34, s * 0.88, 0.44, z, 'x', 14).tube('solid', '#c3cad9', 0.22, 0.38, s * 0.88, 0.44, z, 'x', 8);
            if (v.paint === 'garden') { k.box('solid', '#8a5a3a', 1.7, 0.3, 2.6, 0, 2.35, -0.9); for (let i = 0; i < 6; i++) { const x = i % 2 ? 0.45 : -0.45, z = -1.8 + Math.floor(i / 2) * 0.9; k.ball('solid', i % 3 ? '#57a56b' : '#3f8a57', 0.42, x, 2.85, z).ball('solid', ['#ff5c8a', '#ffd166', '#b48cff'][i % 3], 0.2, x, 3.2, z); } }
            if (v.paint === 'ice') { k.box('solid', '#ffffff', 2.04, 0.5, 3.42, 0, 1.75, -0.9).add('solid', '#d99a52', new k.T.ConeGeometry(0.5, 1.2, 12), 0, 2.95, -0.7, Math.PI).ball('solid', '#ff9bbd', 0.52, 0, 3.6, -0.7).ball('solid', '#fff3d6', 0.42, 0, 4.15, -0.7).ball('solid', '#d9342b', 0.14, 0, 4.62, -0.7); }
            tails(-2.62, 1.2); return lamps(2.47);
        }
        const cab = (z, h) => {
            k.box('solid', c, 2.4, h, 2.1, 0, 0.6, z).box('glass', win, 2.2, 1.05, 0.12, 0, h - 0.85, z + 1.06).box('glass', win, 2.46, 0.8, 0.9, 0, h - 0.75, z + 0.35).box('solid', dark, 1.7, 0.8, 0.1, 0, 0.8, z + 1.07);
            for (let i = 0; i < 3; i++) k.box('solid', P.steel, 1.6, 0.07, 0.06, 0, 0.95 + i * 0.24, z + 1.12); // maska
            k.box('solid', dark, 2.46, 0.3, 0.35, 0, 0.42, z + 0.98).box('solid', c, 2.3, 0.12, 0.4, 0, h + 0.28, z + 1.15).box('solid', '#c3cad9', 0.04, 1.2, 0.04, 1.22, 0.9, z + 0.85);
            for (const s of [-1, 1]) k.box('solid', dark, 0.16, 0.75, 0.3, s * 1.4, h - 0.7, z + 0.95).box('solid', dark, 0.3, 0.06, 0.06, s * 1.28, h - 0.1, z + 0.95).box('solid', dark, 0.4, 0.12, 0.6, s * 1.08, 0.45, z - 0.4);
            lamps(z + 1.12, 0.62);
        };
        if (v.type === 'solo') {
            cab(3, 2.4); k.box('solid', dark, 2, 0.3, 8, 0, 0.6, -0.4); wheels(3, -2.4, -3.5); tails(-4.28);
            if (v.paint === 'fire') { k.box('solid', c, 2.45, 1.9, 5.7, 0, 0.95, -1.4).box('solid', P.white, 2.5, 0.3, 5.74, 0, 1.5, -1.4).box('solid', P.steel, 0.5, 0.25, 6.4, 0, 3, -1); for (let i = 0; i < 6; i++) k.box('solid', P.white, 0.9, 0.1, 0.12, 0, 3.25, -3.8 + i * 1.05); for (const s of [-1, 1]) k.box('solid', P.steel, 0.08, 1.2, 3.8, s * 1.24, 1.2, -1.6); return k.box('neon', '#4f8dff', 1.6, 0.22, 0.35, 0, 3.02, 3.1); }
            if (v.paint === 'bins') { k.box('solid', P.white, 2.45, 2.4, 4.4, 0, 0.95, -0.8).box('solid', c, 2.5, 0.6, 4.44, 0, 1.6, -0.8).box('solid', c, 2.4, 2, 1.3, 0, 0.75, -3.6).box('solid', dark, 1.9, 1, 0.1, 0, 1, -4.26); return k.box('neon', '#ffb020', 0.5, 0.2, 0.3, 0, 3.02, 3.1); }
            if (v.paint === 'farm') { k.box('solid', '#a5723f', 2.5, 0.2, 5.7, 0, 0.95, -1.4); for (const s of [-1, 1]) k.box('solid', '#8a5a3a', 0.12, 0.9, 5.7, s * 1.2, 1.1, -1.4).box('solid', '#8a5a3a', 2.4, 0.9, 0.12, 0, 1.1, -1.4 + s * 2.8); for (let i = 0; i < 21; i++) k.ball('solid', ['#ee8a2c', '#e07a1f', '#f2a03d'][i % 3], 0.5, -0.8 + (i % 3) * 0.8, 1.65 + (i % 2) * 0.3, -3.7 + Math.floor(i / 3) * 0.76); return; }
            if (v.paint === 'plow') { k.box('solid', c, 2.3, 1.2, 4.6, 0, 1.3, -1.2).box('solid', '#dfe5ef', 1.9, 0.35, 4.2, 0, 2.4, -1.2).box('solid', P.steel, 1.2, 0.7, 0.6, 0, 0.6, -4.1).box('solid', '#ffc21a', 3, 0.95, 0.16, 0, 0.12, 4.55, 0, -0.25).box('solid', dark, 3, 0.14, 0.2, 0, 0.06, 4.5); return k.box('neon', '#ffb020', 0.5, 0.2, 0.3, 0, 3.02, 3.1); }
            k.box('solid', P.white, 2.5, 2.6, 5.7, 0, 0.95, -1.4).box('solid', P.navy, 2.54, 0.5, 5.74, 0, 1.4, -1.4).box('neon', P.gold, 2.56, 0.1, 5.76, 0, 1.95, -1.4);
            return k.box('solid', c, 2.2, 0.55, 1.2, 0, 3, 2.8, 0, 0.25);
        }
        if (part === 'cab') {
            cab(6.2, 2.9); k.box('solid', c, 2.2, 0.75, 1.5, 0, 3.45, 5.9, 0, 0.22).box('solid', '#2a3040', 1, 0.35, 5, 0, 0.75, 4).box('solid', dark, 2.3, 0.1, 1.9, 0, 1.12, 2.85); wheels(6.2, 3.4, 2.3); tails(1.45, 0.8);
            for (const s of [-1, 1]) k.tube('solid', '#c3cad9', 0.36, 1.1, s * 0.95, 0.72, 4.55, 'z', 12); // nádrže
            return k.box('solid', '#c3cad9', 0.18, 2.6, 0.18, 1, 0.9, 4.95);
        }
        k.box('solid', '#2a3040', 1.3, 0.3, 10.6, 0, 0.8, -2.5); wheels(-4.2, -5.4, -6.6); tails(-8.05, 0.72);
        k.box('solid', dark, 2.4, 0.16, 0.12, 0, 0.45, -8).box('solid', dark, 0.14, 0.85, 0.14, -0.8, 0.1, 0.6).box('solid', dark, 0.14, 0.85, 0.14, 0.8, 0.1, 0.6);
        const t = v.trailer.toUpperCase();
        if (/CISTERNA/.test(t)) return k.tube('solid', '#dfe5ef', 1.25, 11, 0, 2.4, -2, 'z', 20).tube('neon', P.orange, 1.28, 0.25, 0, 2.4, -2, 'z', 20).box('solid', P.steel, 0.8, 0.12, 8, 0, 3.62, -2);
        if (/SKLOPKA/.test(t)) return k.box('solid', '#c2410c', 2.5, 1.9, 9.6, 0, 1.2, -2.6).box('solid', '#9a3412', 2.56, 0.16, 9.7, 0, 2.6, -2.6).box('solid', '#a99b86', 2.2, 0.3, 9.2, 0, 2.95, -2.6);
        if (/PODVAL|NADROZM/.test(t)) return k.box('solid', P.steel, 2.5, 0.35, 11.5, 0, 1, -2).box('solid', P.gold, 2, 1.5, 3.6, 0, 1.35, -3).box('solid', P.gold, 1.2, 1.3, 1.4, 0, 2.8, -3.4).box('solid', P.gold, 0.4, 0.4, 4, 0.6, 2.6, 0, 0, -0.3);
        if (/AUTOP/.test(t)) { k.box('solid', P.steel, 2.5, 0.2, 11.4, 0, 1.1, -2).box('solid', P.steel, 2.5, 0.2, 11.4, 0, 2.9, -2); for (let i = 0; i < 6; i++) { const y = i < 3 ? 1.3 : 3.1, z = 1.8 - (i % 3) * 3.7; k.box('solid', ['#d23a2e', '#7c9cff', '#f4f6fa', '#ffb020', '#2f9e5f', '#2a3040'][i], 1.8, 0.55, 3, 0, y + 0.1, z).box('glass', win, 1.5, 0.45, 1.5, 0, y + 0.62, z - 0.2); } return; }
        if (/KLANIC|DŘEVO/.test(t)) { for (let i = 0; i < 6; i++) k.tube('solid', i % 2 ? '#a9713f' : '#8f5c31', 0.5, 10.5, -0.75 + (i % 3) * 0.75, 1.6 + Math.floor(i / 3) * 0.95, -2, 'z', 9); for (const z of [2, -2, -6]) for (const s of [-1, 1]) k.box('solid', dark, 0.12, 2, 0.16, s * 1.25, 1.1, z); return; }
        const cold = /FRIGO|CHLAD/.test(t);
        k.box('solid', cold ? '#f4f8fc' : P.white, 2.5, 2.9, 11.6, 0, 1.1, -2.2).box('solid', cold ? '#2aa8c9' : P.navy, 2.54, 0.7, 11.64, 0, 1.5, -2.2).box('neon', cold ? '#7fdbe8' : P.gold, 2.56, 0.12, 11.66, 0, 2.3, -2.2);
        k.box('solid', '#aab2c5', 0.05, 2.5, 0.05, 0, 1.3, -8.03).box('solid', '#aab2c5', 2.2, 0.45, 0.06, 0, 0.62, 1.8);
        for (const s of [-1, 1]) k.box('solid', '#aab2c5', 0.05, 0.5, 3.6, s * 1.2, 0.6, -1.6);
        if (cold) k.box('solid', P.steel, 2, 1.2, 0.5, 0, 2.6, 3.8);
    },

    // --- Věž ---
    floor(k, f) {
        const P = BASE_PAL, c = BASE_COLORS[f.id], h = f.id ? BASE_FLOOR_H : BASE_GROUND_H, W = 14;
        const frame = () => { k.box('solid', P.concrete, W, 0.4, W, 0, 0, 0); for (const x of [-6, 0, 6]) for (const z of [-6, 0, 6]) k.box('solid', '#868ca1', 0.6, h - 0.4, 0.6, x, 0.4, z); };
        if (f.status === 'ghost') {
            for (const a of [-1, 1]) for (const b of [-1, 1]) k.box('ghost', c, 0.14, h, 0.14, a * W / 2, 0, b * W / 2);
            for (const s of [-1, 1]) k.box('ghost', c, W, 0.14, 0.14, 0, h - 0.07, s * W / 2).box('ghost', c, 0.14, 0.14, W, s * W / 2, h - 0.07, 0);
            return k.box('ghostfill', c, W, h - 0.2, W, 0, 0.1, 0);
        }
        if (f.status === 'frame') { frame(); for (const s of [-1, 1]) k.box('solid', P.gold, W, 0.12, 0.12, 0, 1.5, s * 6.9).box('solid', P.gold, 0.12, 0.12, W, s * 6.9, 1.5, 0); return; }
        if (f.status === 'building') {
            frame();
            for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const p = -7.5 + i * 3; k.box('solid', '#d8a34a', 0.14, h, 0.14, p, 0, s * 7.8).box('solid', '#d8a34a', 0.14, h, 0.14, s * 7.8, 0, p); }
            for (const y of [0.1, h / 2]) for (const s of [-1, 1]) k.box('solid', '#c58d3a', 15.8, 0.14, 0.9, 0, y, s * 7.7).box('solid', '#c58d3a', 0.9, 0.14, 15.8, s * 7.7, y, 0);
            const done = Math.floor(f.progress / 100 * 24);
            for (let i = 0; i < done; i++) this.pane(k, 'glass', P.glass, i, h);
            return;
        }
        const top = f.id === 8, w = top ? 10 : W;
        k.box('solid', P.white, 14.7, 0.42, 14.7, 0, 0, 0).box('solid', '#24345f', w - 0.9, h - 0.4, w - 0.9, 0, 0.4, 0).box('neon', c, w + 0.36, 0.16, w + 0.36, 0, h - 0.22, 0);
        const tint = f.id === 2 ? '#8fdcff' : f.id === 4 ? '#ffb3dc' : f.id === 7 ? '#b6ffe9' : P.warm;
        for (let i = 0; i < 24; i++) this.pane(k, (i * 7 + f.id * 5) % 11 < 3 + f.level * 1.4 ? 'lit' : 'glass', (i * 7 + f.id * 5) % 11 < 3 + f.level * 1.4 ? tint : P.glass, i, h, w);
        for (const a of [-1, 1]) for (const b of [-1, 1]) k.box('solid', P.white, 0.7, h - 0.4, 0.7, a * (w / 2 - 0.2), 0.4, b * (w / 2 - 0.2));
        if (f.id === 0) {
            k.box('solid', P.dark, 6.4, 3.6, 0.4, -2.6, 0, 7).box('lit', P.warm, 2.8, 2.9, 0.15, -4.2, 0.2, 7.2).box('lit', P.warm, 2.8, 2.9, 0.15, -1, 0.2, 7.2).box('solid', P.navy, 8, 0.35, 3, -2.6, 3.7, 8.2).box('neon', P.gold, 8.1, 0.12, 3.1, -2.6, 3.65, 8.2);
            k.box('solid', P.navy, 4.4, 3.4, 0.24, 4.2, 0, 7.02).box('lit', P.warm, 1.9, 2.4, 0.1, 3.2, 0.6, 7.12).box('lit', P.warm, 1.9, 2.4, 0.1, 5.2, 0.6, 7.12); // okna recepce
        }
        if (f.id === 3) k.box('solid', c, 4, 2.4, 2.4, 3.6, 0.6, 7.7).box('glass', '#2b3f63', 3.4, 1.1, 0.1, 3.6, 1.6, 8.92); // jízdní simulátor
        this.terrace(k, f.id);
        if (f.id === 7) for (const z of [-4, 0, 4]) k.cyl('glass', '#6ee7c8', 0.75, 0.75, 2.6, 7.6, 0.5, z, 12).cyl('solid', P.white, 0.9, 0.9, 0.25, 7.6, 3.1, z, 12);
    },
    // Terasy klubu a penthousu jsou vidět zvenku i u otevřeného patra
    terrace(k, id) {
        const P = BASE_PAL, c = BASE_COLORS[id];
        if (id === 6) { k.box('solid', '#8a5a3a', 9, 0.3, 3.2, 0, 0.1, 8.6); for (let x = -4.4; x <= 4.4; x += 1.1) k.box('solid', c, 0.1, 1.1, 0.1, x, 0.4, 10.1); k.box('solid', c, 9, 0.12, 0.12, 0, 1.45, 10.1); for (const x of [-2.8, 0, 2.8]) k.cyl('solid', P.white, 0.05, 0.05, 1.9, x, 0.4, 8.7, 5).cyl('solid', c, 0.05, 1, 0.5, x, 2.1, 8.7, 8); }
        if (id === 8) k.box('solid', '#8a5a3a', 14, 0.08, 14, 0, 0.42, 0).box('solid', '#4f8f63', 1.2, 0.9, 1.2, -6, 0.45, 6).box('solid', '#4f8f63', 1.2, 0.9, 1.2, 6, 0.45, 6).box('glass', '#4fb3d9', 4.5, 0.15, 1.5, 0, 0.48, 6);
    },
    // Okno číslo i: 6 na každé ze 4 stran
    pane(k, kind, c, i, h, w = 14) { const a = Math.floor(i / 6) * Math.PI / 2, st = (w - 1.6) / 6, p = (i % 6 - 2.5) * st, d = w / 2 - 0.42; k.box(kind, c, st * 0.86, h - 1.25, 0.12, Math.cos(a) * p + Math.sin(a) * d, 0.62, -Math.sin(a) * p + Math.cos(a) * d, a); },
    roof(k, floors) {
        const P = BASE_PAL, heli = floors.some(f => f.id === 8 && f.status === 'built'), w = heli ? 10.4 : 14.4;
        k.box('solid', P.white, w, 0.45, w, 0, 0, 0);
        if (heli) { k.cyl('solid', P.dark, 4.4, 4.4, 0.25, 0, 0.45, 0, 28).cyl('neon', P.gold, 4.45, 4.45, 0.08, 0, 0.45, 0, 28); k.box('solid', P.white, 0.5, 0.05, 3, -1, 0.7, 0).box('solid', P.white, 0.5, 0.05, 3, 1, 0.7, 0).box('solid', P.white, 1.6, 0.05, 0.5, 0, 0.7, 0); }
        else k.box('solid', P.steel, 3.4, 1.6, 2.6, -3.4, 0.45, -3).box('solid', P.steel, 2.2, 1.2, 2.2, 3.6, 0.45, -3.6).cyl('solid', P.white, 0.12, 0.2, 5.5, 4.6, 0.45, 3.4, 6);
    },
    heli(k) { const c = '#1c2f63'; k.ball('solid', c, 1.35, 0, 1.5, 0.4).box('solid', c, 0.45, 0.45, 4, 0, 1.9, -2.6).box('solid', BASE_PAL.gold, 0.15, 1.4, 0.8, 0, 1.9, -4.5).ball('glass', '#4a7ab8', 1, 0, 1.75, 0.95).box('solid', '#2a3040', 0.12, 0.12, 3, -0.9, 0.05, 0.2).box('solid', '#2a3040', 0.12, 0.12, 3, 0.9, 0.05, 0.2).box('solid', '#2a3040', 0.15, 0.6, 0.15, 0, 2.8, 0.2); }
};

// --- Scéna ---

const BASE_SKY = { night: ['#090a1f', '#221d52'], dusk: ['#3a2a6b', '#ff9d6b'], day: ['#4585cd', '#a9cbea'], rain: ['#4d5877', '#98a4bd'] };

function createBase3d(T, host) {
    let calm = isBaseCalm(); const phone = matchMedia('(max-width: 768px)').matches;
    host.innerHTML = `<canvas tabindex="0" role="img" aria-label="Základna a věž ve 3D. Šipkami nebo Q a E otáčíš, klávesami W A S D posouváš, plus a minus přibližuješ. Stejná okna otevřou i tlačítka pod obrázkem."></canvas><div class="b3-labels"></div>
        <button type="button" class="b3-info" title="Kalendář ročních období"></button>
        <div class="b3-tools"><div class="b3-seg b3-drag" role="group" aria-label="Co dělá tah myší"><button type="button" data-do="turn" aria-pressed="true">Otáčet</button><button type="button" data-do="move" aria-pressed="false">Posouvat</button></div>
        <div class="b3-seg"><button type="button" data-do="in" aria-label="Přiblížit">+</button><button type="button" data-do="out" aria-label="Oddálit">−</button><button type="button" data-do="labels" aria-pressed="true">Popisky</button></div></div>
        <div class="b3-ride" hidden><img class="driver-face" alt="" hidden><div><b></b><span class="now"></span><span class="more"></span></div><div class="b3-ride-keys"><button type="button" data-r="prev" aria-label="Předchozí vůz">‹</button><button type="button" data-r="cab">Z kabiny</button><button type="button" data-r="next" aria-label="Další vůz">›</button><button type="button" data-r="go"></button><button type="button" data-r="end">Zpět</button></div></div>`;
    const canvas = host.querySelector('canvas'), labelBox = host.querySelector('.b3-labels'), info = host.querySelector('.b3-info'), card = host.querySelector('.b3-ride');
    info.onclick = () => openSeasons();
    // Chrome na dotyku připíše klepnutí na malé tlačítko raději velké scéně pod ním (a naopak). Platí to, na co prst opravdu dosedl.
    let touched = null; const over = host.closest('.b3') || host;
    over.addEventListener('pointerdown', e => { touched = e.pointerType === 'touch' ? e.target : null; }, true);
    over.addEventListener('click', e => {
        const on = touched, key = on && on.closest('button'); touched = null; if (!on || (key ? key.contains(e.target) : on !== canvas || e.target === canvas)) return;
        e.stopPropagation(); e.preventDefault(); if (key) key.click();
    }, true);
    const gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false; gl.localClippingEnabled = true; const warm = createWarmUp(gl, host, 'Stavím základnu…');
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 5, 900), ray = new T.Raycaster(), V = (x, y, z) => new T.Vector3(x, y, z);

    // Světla
    const hemi = new T.HemisphereLight('#dce9ff', '#6b6a86', 1.6), sun = new T.DirectionalLight('#fff1d6', 2.6);
    sun.castShadow = true; sun.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.08;
    Object.assign(sun.shadow.camera, { left: -64, right: 64, top: 58, bottom: -52, near: 10, far: 260 });
    scene.add(hemi, sun, sun.target);

    // Okna: ve dne modré sklo, v noci svítí barvou z geometrie
    const litMat = new T.MeshLambertMaterial({ color: '#5d86b8', vertexColors: true, emissive: '#ffffff', emissiveIntensity: 0 });
    litMat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor;'); };
    const mats = {
        solid: new T.MeshLambertMaterial({ vertexColors: true }), glass: new T.MeshPhongMaterial({ vertexColors: true, shininess: 80, specular: '#9fc4ff' }), lit: litMat,
        neon: new T.MeshBasicMaterial({ vertexColors: true }), ghost: new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.5 }), ghostfill: new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.05, depthWrite: false })
    };
    // Co stojí venku, mění se s ročním obdobím (season3d.js). bare = i venku bez sněhu: odklizené cesty a věci pod střechou.
    const seasons = createSeasonPaint(T), snowy = seasons.paint(mats.solid.clone(), 'solid'), outdoor = g => { g.traverse(o => { if (o.material === mats.solid && !o.userData.bare) o.material = snowy; }); return g; };
    mats.bare = mats.solid; for (const k of ['grass', 'leaf']) mats[k] = seasons.paint(mats.solid.clone(), k);
    const LAND = /^(solid|bare|grass|leaf)$/;
    // Vozy mají vlastní materiály, které končí v tunelu za mostem, takže auto v něm plynule zmizí
    const edge = [new T.Plane(new T.Vector3(-1, 0, 0), BASE_ROAD.clip)], carMats = {};
    for (const k of ['solid', 'glass', 'lit', 'neon']) { carMats[k] = mats[k].clone(); carMats[k].onBeforeCompile = mats[k].onBeforeCompile; carMats[k].clippingPlanes = edge; }
    const meshes = (geo, car) => { const g = new T.Group(); for (const k in geo) { const m = new T.Mesh(geo[k], (car && carMats[k]) || mats[k]); m.castShadow = LAND.test(k); m.receiveShadow = m.castShadow || k === 'glass'; m.renderOrder = k === 'ghostfill' ? 2 : 0; if (k === 'bare') m.userData.bare = true; g.add(m); } return g; };
    const make = (name, ...a) => { const k = new BaseKit(T); BASE_BUILD[name](k, ...a); return meshes(k.geometry()); };
    const drop = g => { g.parent && g.parent.remove(g); g.traverse(o => { if (o.geometry && !o.userData.shared) o.geometry.dispose(); }); };

    // Nápisy
    const signs = {};
    function sign(text, w, h, bg, fg, soft) {
        const key = [text, bg, fg, soft, (w / h).toFixed(2)].join('|');
        if (!signs[key]) { const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; let s = c.height * 0.72; do { x.font = `800 ${s}px Inter, Arial, sans-serif`; s -= 2; } while (x.measureText(text).width > 470); x.fillText(text, 256, c.height * 0.53); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; signs[key] = soft ? new T.MeshLambertMaterial({ map: t, clippingPlanes: edge }) : new T.MeshBasicMaterial({ map: t }); }
        return new T.Mesh(soft || new T.PlaneGeometry(w, h), signs[key]);
    }
    // Nápis na oba boky vozu najednou
    const sides = {};
    function sideSign(text, w, h, x, y, z) {
        const key = [w, h, x, y, z].join();
        if (!sides[key]) { const a = new T.PlaneGeometry(w, h).toNonIndexed(), b = a.clone(), g = new T.BufferGeometry(); a.rotateY(Math.PI / 2).translate(x, y, z); b.rotateY(-Math.PI / 2).translate(-x, y, z); for (const n of ['position', 'normal', 'uv']) g.setAttribute(n, new T.Float32BufferAttribute([...a.attributes[n].array, ...b.attributes[n].array], n === 'uv' ? 2 : 3)); sides[key] = g; }
        const m = sign(text, w, h, BASE_PAL.navy, '#ffc21a', sides[key]); m.userData.shared = true; return m;
    }

    // Terén, který se nemění
    (function ground() {
        const P = BASE_PAL, k = new BaseKit(T), sh = new T.Shape(), a = 58, b = 43, r = 7;
        sh.moveTo(-a + r, -b); sh.lineTo(a - r, -b); sh.quadraticCurveTo(a, -b, a, -b + r); sh.lineTo(a, b - r); sh.quadraticCurveTo(a, b, a - r, b); sh.lineTo(-a + r, b); sh.quadraticCurveTo(-a, b, -a, b - r); sh.lineTo(-a, -b + r); sh.quadraticCurveTo(-a, -b, -a + r, -b);
        k.add('solid', '#2c2750', new T.ExtrudeGeometry(sh, { depth: 3, bevelEnabled: true, bevelSize: 0.5, bevelThickness: 0.5, bevelSegments: 2, curveSegments: 8 }), 0, -0.72, 0, Math.PI / 2);
        k.add('grass', P.grass, new T.ShapeGeometry(sh, 8), 0, -0.12, 0, -Math.PI / 2);
        const flat = (c, w, d, x, z, y = -0.1) => k.box('bare', c, w, 0.1, d, x, y, z);
        flat(P.asphalt, 74, 37.4, 4, 18.4); flat(P.asphalt, 58, 10.6, 29, 23.4, -0.09); flat(P.asphalt, 26, 42, -45, 19.4); flat(P.asphalt, 40, 9, 16, -4.6); flat('#5d6072', 17, 11, -24.8, -5.4, -0.09); flat('#555c78', 46, 9, -17, -35.5); flat('#555c78', 34, 12, -40, -20, -0.11);
        flat(P.concrete, 19, 19, -4, -11, -0.06); flat(P.concrete, 9, 56, 38.5, -14, -0.07);
        for (let x = -30; x < 56; x += 5) flat('#dfe5f2', 2.4, 0.25, x, 22.8, -0.03);
        for (let i = 0; i <= 12; i++) flat('#dfe5f2', 0.16, 15.4, -19.625 + i * 4.25, 8.4, -0.03);
        for (let i = 0; i <= 14; i++) flat('#dfe5f2', 0.16, 8, -21.95 + i * 3.1, 32.5, -0.03);
        for (const d of BASE_DOCKS) if (/ramp/.test(d.id)) for (const s of [-1.9, 1.9]) flat('#ffd166', 0.16, 13, d.x + s, 5, -0.03);
        for (const [x, z, s] of [[-54, -38, 1.2], [-55, -20, 1], [-55.5, -4, 1.1], [-54.8, 39.6, 1.2], [-46, 41, 1], [-41, 40.8, 0.9], [-18, 40, 0.9], [6, 40, 1.2], [18, 40, 0.9], [52, 38, 1.2], [54.5, 37, 0.9], [50, 39.5, 0.8], [25, -41, 1], [12, -41, 1], [-29, -26, 0.9], [-9, -23.4, 0.9], [21.5, -28, 0.8], [5.5, -25, 1]]) BASE_BUILD.tree(k, x, z, s);
        for (const [x, z] of [[-22, 37.3], [-6.5, 37.3], [9, 37.3], [24.4, 37.3], [-32.1, 4.6], [33, 2], [6, -6], [43.6, -34], [43.6, 12.8]]) k.cyl('solid', P.dark, 0.12, 0.18, 7, x, 0, z, 6).box('solid', P.dark, 0.3, 0.2, 2, x, 7, z).box('lit', '#ffe6b0', 0.6, 0.16, 1.2, x, 6.85, z - 0.7);
        scene.add(outdoor(meshes(k.geometry())));
    })();

    // Kaluže světla pod lampami a hvězdy
    const glowMat = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,214,140,.85)'); g.addColorStop(0.5, 'rgba(255,190,110,.25)'); g.addColorStop(1, 'rgba(255,180,90,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }); })();
    for (const [x, z, s] of [[-22, 33, 19], [-6.5, 33, 19], [9, 33, 19], [24.4, 33, 19], [-32, 5, 17], [47, 22, 22], [33, 1, 16], [6, -7, 13], [-6.6, 0, 16], [43, -35, 14], [43, 11.8, 14]]) { const m = new T.Mesh(new T.PlaneGeometry(s, s), glowMat); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.09, z); m.renderOrder = 1; scene.add(m); }
    const carGlow = glowMat.clone(); carGlow.clippingPlanes = edge;
    const starMat = new T.PointsMaterial({ color: '#cfd6ff', size: 2, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false });
    { const p = []; for (let i = 0; i < 160; i++) { const a = i * 2.399, e = 0.02 + (i * 0.618 % 1) * 0.9; p.push(Math.cos(a) * 420 * Math.cos(e), Math.sin(e) * 420, Math.sin(a) * 420 * Math.cos(e)); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); scene.add(new T.Points(g, starMat)); }
    // Déšť a sníh
    const drops = new T.Points(new T.BufferGeometry(), new T.PointsMaterial({ color: '#dbe9ff', size: 0.5, transparent: true, opacity: 0.75, depthWrite: false }));
    { const p = []; for (let i = 0; i < 700; i++) p.push(((i * 37.7) % 116) - 58, (i * 13.3) % 50, ((i * 71.3) % 86) - 43); drops.geometry.setAttribute('position', new T.Float32BufferAttribute(p, 3)); drops.visible = false; scene.add(drops); }
    // Co poletuje vzduchem za hezkého počasí: na jaře okvětní lístky, na podzim listí, za letní noci světlušky, ty se drží hlavně u vrátnice
    const blob = (w, h, turn) => { const e = document.createElement('canvas'), c = e.getContext('2d'); e.width = e.height = 32; c.fillStyle = '#fff'; c.translate(16, 16); c.rotate(turn); c.beginPath(); c.ellipse(0, 0, w, h, 0, 0, 7); c.fill(); return new T.CanvasTexture(e); }, petal = blob(14, 9, 0.7), rainDrop = blob(3.2, 15, 0); drops.material.map = rainDrop;
    const drift = new T.Points(new T.BufferGeometry(), new T.PointsMaterial({ map: petal, size: 0.55, transparent: true, opacity: 0.95, depthWrite: false })), DRIFT = phone ? 40 : 70;
    { const p = []; for (let i = 0; i < DRIFT; i++) p.push(((i * 41.3) % 112) - 56, (i * 7.7) % 18, ((i * 67.9) % 82) - 41); drift.geometry.setAttribute('position', new T.Float32BufferAttribute(p, 3)); drift.userData.at = i => drift.userData.flies && i % 2 ? [54 + (i * 7.3) % 20 - 10, 24 + (i * 11.9) % 26 - 13] : [((i * 41.3) % 112) - 56, ((i * 67.9) % 82) - 41]; drift.visible = false; drift.frustumCulled = false; scene.add(drift); }

    // --- Části závislé na stavu hry ---
    const things = new Map(); // id → { sig, group, spin, born }
    const picks = new T.Group(), pickMat = new T.MeshBasicMaterial({ visible: false }), pickGeo = new T.BoxGeometry(1, 1, 1);
    scene.add(picks);
    const hover = new T.Mesh(pickGeo, new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.16, depthWrite: false })); hover.visible = false; hover.renderOrder = 3; scene.add(hover);
    let model = null, modelText = '', first = true, view = 'base', dirty = true;

    function put(id, sig, builder, place, box) {
        const old = things.get(id);
        if (old && old.sig === sig) { old.seen = true; return old; }
        if (old) { drop(old.group); picks.remove(old.pick); }
        const group = outdoor(builder()); group.position.set(place[0], place[1], place[2]); scene.add(group);
        const t = { sig, group, y0: place[1], seen: true, born: first ? 0 : clock };
        if (box) { t.pick = new T.Mesh(pickGeo, pickMat); t.pick.scale.set(box[0], box[1], box[2]); t.pick.position.set(place[0] + (box[3] || 0), place[1] + box[1] / 2, place[2] + (box[4] || 0)); t.pick.userData = { id, ghost: /ghost/.test(sig) }; t.pick.updateMatrixWorld(); picks.add(t.pick); }
        things.set(id, t);
        gl.shadowMap.needsUpdate = true;
        return t;
    }

    // Hala garáže nad řadou dlouhých stání, model je společný s pohledem dovnitř (garaz-hala3d.js)
    const roofGlass = new T.MeshPhongMaterial({ color: '#bfe0ff', transparent: true, opacity: 0.24, shininess: 90, specular: '#ffffff', depthWrite: false });
    function applyHall(m) {
        const n = m.hall, R = garazKonec(n), w = R - GARAZ.L, mid = (R + GARAZ.L) / 2, deep = GARAZ.F - GARAZ.B, s = m.site.find(x => x.id === 'garage');
        put('garage', 'h' + n + (s.build ? ' staví se' : ''), () => {
            const g = make2(k => { garazStavba(k, n, 0.03); garazStrecha(k, n); k.box('solid', '#1c2f63', 7.8, 1.25, 0.2, GARAZ.L + 4.1, GARAZ.H + 0.74, GARAZ.F + 0.1); }), b = sign('GARÁŽ JIRSTAN', 7.6, 1.1, '#1c2f63', '#ffc21a'), glass = new T.Mesh(garazSklo(T, n), roofGlass); glass.renderOrder = 2; b.position.set(GARAZ.L + 4.1, GARAZ.H + 1.365, GARAZ.F + 0.22); g.add(b, glass);
            if (s.build) g.add(make2(k => BASE_BUILD.scaffold(k, [w, GARAZ.H, deep, mid, (GARAZ.F + GARAZ.B) / 2], false, [-1]))); // jen vlevo, vpravo stojí další auta
            for (let i = 0; i < n; i++) { const c = sign(String(i + 1), 0.8, 0.8, '#ffc21a', '#1c2f63'); c.position.set(i * GARAZ.pitch, GARAZ.H - 0.32, GARAZ.F + 0.235); g.add(c); }
            return g;
        }, [GARAZ.x, 0, GARAZ.z], [w, 1.2, deep, mid, (GARAZ.F + GARAZ.B) / 2]);
        things.get('garage').label = s; things.get('garage').pick.position.y = GARAZ.H; // klepnutí na střechu otevře garáž, klepnutí na auto pod ní dál auto
    }

    const BOX = { garage: [27, 6, 17], workshop: [22, 7.5, 13], fuel_depot: [12, 7, 12], carwash: [7.5, 6, 13], warehouse: [21, 11, 16, 2], gravel: [14, 5, 12, -1], relax_zone: [11, 5, 12], logistics_center: [12, 7, 16, 0, 3], crypto: [10, 5, 7], port_hub: [18, 9, 38, -2, 6], airport_hangar: [24, 9, 14, 4], bus_terminal: [19, 6, 13, 0, 2] };

    function applySite(m) {
        m.site.forEach(s => {
            if (s.id === 'garage') return; // staví ji applyHall
            const [x, z] = BASE_PLACE[s.id], empty = !s.level && s.id !== 'crypto';
            const t = put(s.id, JSON.stringify([s.id, s.level, s.id === 'bus_terminal' ? s.units : 0, s.fill, s.build ? 1 : 0]), () => {
                const g = new T.Group();
                if (empty) { const k = new BaseKit(T), q = BOX[s.id]; if (s.id === 'port_hub') k.at(-9.5, 0, 0); BASE_BUILD.plot(k, s.id === 'port_hub' ? 7 : Math.min(16, q[0] - 2), s.id === 'port_hub' ? 16 : q[2] - 2); if (s.build) BASE_BUILD.scaffold(k, s.id === 'port_hub' ? [7, 6, 15, -9.5] : q, true); g.add(meshes(k.geometry())); return g; }
                g.add(make(s.id, s)); if (s.build) g.add(make2(k => BASE_BUILD.scaffold(k, s.id === 'port_hub' ? [7, 6, 9, -11.5, 17] : BOX[s.id])));
                if (s.id === 'bus_terminal') for (let i = 0; i < (s.units || 0); i++) { const u = make('bus', i); u.position.set(-1 + i * 3.3, 0.1, 3.4); g.add(u); }
                if (s.id === 'airport_hangar') { const d = make2(k => k.box('solid', BASE_PAL.white, 2.6, 1.1, 0.16, 0, 0.5, 0.2, 0, -0.2).box('solid', BASE_PAL.steel, 0.2, 0.7, 0.2, 0, 0, 0)); d.position.set(10.5, 6.9 + s.level * 1.4, 2); d.userData.spin = 0.9; g.add(d); } // radar na řídicí věži
                if (s.id === 'carwash') for (const sx of [-1, 1]) { const b = make2(k => { for (let a = 0; a < 6; a++) k.box('solid', a % 2 ? '#ff6bb5' : '#38bdf8', 0.35, 3.8, 1.5, Math.cos(a) * 0.4, 0.3, Math.sin(a) * 0.4, a); }); b.position.set(sx * 1.9, 0, 4); b.userData.spin = sx * 2.4; g.add(b); }
                if (s.id === 'gravel') { const d = make('digger'); d.position.set(-5.8, 0, 0.6); d.userData.dig = true; d.rotation.y = 1.3; g.add(d); }
                if (s.id === 'warehouse') { const b = sign('VELKOSKLAD', 8, 1.3, '#1c2f63', '#ffffff'); b.position.set(0, Math.min(12, 6 + s.level * 0.7) - 1.7, 7.65); g.add(b); }
                if (s.id === 'workshop') { const b = sign('AUTOSERVIS JIRSTAN', 13, 1.3, '#1c2f63', '#ffc21a'); b.position.set(0, 5.35, 6.14); g.add(b); }
                return g;
            }, [x, 0, z], empty && s.id === 'port_hub' ? [8, 1, 17, -9.5] : empty ? [BOX[s.id][0], 1, BOX[s.id][2]] : BOX[s.id]);
            t.group.rotation.y = s.id === 'carwash' ? Math.PI / 2 : 0;
            t.label = s;
        });
    }
    const make2 = fn => { const k = new BaseKit(T); fn(k); return meshes(k.geometry()); };

    // Vybavení ze Zázemí, které je vidět i venku (dvur3d.js)
    function applyExtras(m) {
        (m.extras || []).forEach(s => {
            const [x, z, w, h, d] = YARD_SPOT[s.id];
            put('dvur:' + s.id, 'dvur' + s.level, () => {
                const g = make2(k => YARD_BUILD[s.id](k, s.level));
                if (s.id === 'dodavka') { const v = make('truck', { type: 'van', model: 'Fiat Ducato', color: '', trailer: '' }, 'cab'); v.position.y = 0.66; g.add(v); }
                return g;
            }, [x, 0, z], [w, h, d]).label = s;
        });
    }

    // Firemní cedule u brány podle stupně jména firmy a billboard s běžící kampaní (cedule3d.js)
    let ceduleMat = null;
    function applySigns(m) {
        if (m.cedule) put('cedule', 'cedule' + m.cedule, () => { const g = make2(k => SIGN_BUILD.cedule(k, m.cedule)); g.add(canWrap() ? signNames(T, m.cedule, ceduleMat = ceduleMat || wrapMaterial(T, { glow: true, done: () => { dirty = true; } })) : (b => { const [w, h, y, z] = SIGN_FACE.cedule[m.cedule]; b.position.set(0, y, z); return b; })(sign('JIRSTAN', ...SIGN_FACE.cedule[m.cedule].slice(0, 2), '#1c2f63', '#ffc21a'))); return g; }, CEDULE_SPOT.cedule, [7, 4 + m.cedule, 3]).label = { id: 'cedule', n: 'Cedule' };
        const x = m.plakat; if (x) put('billboard', 'billboard' + JSON.stringify(x), () => { const g = make2(k => SIGN_BUILD.billboard(k)), b = posterBoard(T, posterFace(T, x, () => { dirty = true; })); g.add(b); return g; }, CEDULE_SPOT.billboard, [5.2, 6, 1.5]).label = { id: 'billboard', n: 'Billboard' };
    }

    let towerTop = 0;
    function applyTower(m) {
        const [x, z] = BASE_PLACE.tower; let y = 0, roofY = 0, crane = 0;
        m.floors.forEach(f => {
            const h = f.id ? BASE_FLOOR_H : BASE_GROUND_H;
            const t = put('floor' + f.id, JSON.stringify([f.status, f.level, f.progress]), () => {
                const g = make('floor', f);
                if (f.status !== 'built') return g;
                if (f.id === 0) { const b = sign('JIRSTAN', 5.4, 1, '#1c2f63', '#ffc21a'); b.position.set(-2.6, 4.45, 7.1); g.add(b); }
                if (f.id === 2) for (const s of [-1, 1]) { const d = make2(k => k.box('solid', BASE_PAL.steel, 1.4, 0.2, 0.2, 0, 0.7, 0).add('solid', BASE_PAL.white, new T.ConeGeometry(1.1, 0.7, 16, 1, true), 0.9, 1.1, 0, 0, 0, 2)); d.position.set(7.3, 1, s * 4); g.add(d); }
                if (f.id === 4) { const b = sign('JIRSTAN LOGISTICS', 9.5, 2.3, '#ff4fa3', '#ffffff'); b.position.set(0, 1.85, 7.35); g.add(b); }
                if (f.id === 5) { const d = make2(k => k.cyl('solid', BASE_PAL.white, 0.25, 0.35, 1.2, 0, 0, 0, 8).box('solid', '#62e08a', 3.6, 0.9, 0.25, 0, 1.2, 0)); d.position.set(8.2, 1, 0); d.userData.spin = 1.1; g.add(d); g.add(make2(k => k.box('solid', BASE_PAL.steel, 2.6, 0.3, 1.6, 8, 0.7, 0))); }
                return g;
            }, [x, y, z], [15, h, 15]);
            t.label = f; t.floorY = y + h / 2;
            y += h;
            if (f.status !== 'ghost') roofY = y;
            if (f.status === 'building') crane = y;
        });
        const heli = m.floors.some(f => f.id === 8 && f.status === 'built'), low = !crane;
        if (low) put('roof', 'roof' + heli + roofY, () => {
            const g = make('roof', m.floors);
            if (heli) { const c = make('heli'); c.position.y = 0.7; const r = make2(k => k.box('solid', '#2a3040', 7.6, 0.06, 0.35, 0, 0, 0).box('solid', '#2a3040', 0.35, 0.06, 7.6, 0, 0, 0)); r.position.set(0, 3.35, 0.2); r.userData.spin = 5; c.add(r); c.rotation.y = 2.5; g.add(c); }
            else { const b = make2(k => k.ball('neon', '#ff4355', 0.28, 0, 0, 0)); b.position.set(4.6, 6.1, 3.4); b.userData.blink = true; g.add(b); }
            for (let i = 0; i < 4; i++) { const b = sign('JIRSTAN', heli ? 6.4 : 8.6, 1.9, '#1c2f63', '#ffc21a'), a = i * Math.PI / 2, d = heli ? 5.25 : 7.25; b.position.set(Math.sin(a) * d, heli ? -1.3 : 1.35, Math.cos(a) * d); b.rotation.y = a; if (!heli) { b.position.y = 1.4; g.add(b); } }
            return g;
        }, [x, roofY, z]);
        if (crane) put('crane', 'crane' + crane, () => {
            const g = new T.Group(), H = crane + 9, Y = BASE_PAL.gold;
            g.add(make2(k => { for (const a of [-0.7, 0.7]) for (const b of [-0.7, 0.7]) k.box('solid', Y, 0.22, H, 0.22, a, 0, b); for (let i = 0; i < H / 1.6; i++) k.box('solid', Y, 1.5, 0.14, 0.14, 0, i * 1.6, 0.7, 0, 0, i % 2 ? 0.7 : -0.7).box('solid', Y, 0.14, 0.14, 1.5, 0.7, i * 1.6, 0, 0, i % 2 ? 0.7 : -0.7); k.box('solid', BASE_PAL.concrete, 3.4, 0.8, 3.4, 0, 0, 0); }));
            const jib = make2(k => { k.box('solid', Y, 1, 1.6, 1, 0, 0, 0).box('glass', BASE_PAL.glass, 1.2, 1.4, 1.2, 0.9, -0.6, 0.6).box('solid', Y, 0.25, 4, 0.25, 0, 1.4, 0); k.box('solid', Y, 0.5, 0.5, 19, 0, 1.2, 9).box('solid', Y, 0.5, 0.5, 6, 0, 1.2, -3.4).box('solid', BASE_PAL.concrete, 1.4, 1.8, 1.6, 0, -0.2, -5.6).box('solid', BASE_PAL.steel, 0.08, 0.08, 13, 0, 3.4, 6.2, 0, 0.27).box('neon', '#ff4355', 0.4, 0.4, 0.4, 0, 1.7, 18.4); });
            const hook = make2(k => k.box('solid', BASE_PAL.dark, 0.07, 7, 0.07, 0, -7, 0).box('solid', BASE_PAL.concrete, 3, 0.4, 2, 0, -7.4, 0)); hook.position.set(0, 1.2, 12); hook.userData.hook = true; jib.add(hook);
            jib.position.y = H; jib.userData.swing = true; g.add(jib);
            return g;
        }, [x + 10.5, 0, z - 4.5]);
        towerTop = Math.max(roofY, y);
    }

    // Brána a dvůr. Vozy drží svoje místo, jezdí k rampám a branou ven a zase se vracejí.
    const X = { T, scene, picks, mats, meshes, outdoor, sound: k => baseSound(k), site: id => model && model.site.find(s => s.id === id), drop, make2, sign, sideSign, edge, glowMat: carGlow, pickGeo, pickMat, touch: () => { gl.shadowMap.needsUpdate = true; respin = true; dirty = true; }, riding: () => !!riding, onGone, hasGravel: () => things.has('gravel'), host, cam, gl, things, angle: () => look.a, night: () => Math.max(0, night), steer: (a, e, dt) => { if (turned) return; const k = Math.min(1, dt * 0.9); goal.a += baseWrap(a - goal.a) * k; goal.e += (e - goal.e) * k; }, wake: () => { dirty = true; }, openFloor: id => openFloor(id), setView: v => setView(v), zoomBy: f => zoomBy(f) };
    let respin = true, riding = null, busy = false, digging = false;
    const gate = createVratnice3d(X, { phone, calm, onPass: addGatePass }); X.gate = gate;
    const traffic = createTraffic3d(X), cars = traffic.cars, fleet = createFleet3d(X); X.fleet = fleet; const floors = createFloors3d(X);
    function applyYard(m, jump) {
        traffic.apply(m, { jump, still: calm }); fleet.apply(m, { jump, calm });
        gl.shadowMap.needsUpdate = true;
        const out = m.parked - Math.min(m.hall, m.yard.filter(c => c.row === 'long').length); yardLabel.label.level = out > 0 ? 1 : 0; // popisek jen pro auta mimo garáž, ta v garáži už počítá její popisek
        yardLabel.label.note = m.parked > m.yard.length ? `${out} venku, vidíš ${out - m.parked + m.yard.length}` : `${out} mimo garáž`;
    }
    const yardLabel = { label: { id: 'yard', n: 'Auta na dvoře', level: 1, note: '' } };
    { const p = new T.Mesh(pickGeo, pickMat); p.scale.set(56, 1, 38); p.position.set(3, 0.5, 18.5); p.userData = { id: 'yard', ghost: true }; p.updateMatrixWorld(); picks.add(p); yardLabel.pick = p; things.set('yard', yardLabel); }

    // --- Popisky: skutečná tlačítka, takže fungují i klávesnicí ---
    const chips = new Map(); let showLabels = true;
    function chip(id, name, note, cls, color) {
        let c = chips.get(id);
        if (!c) { c = { el: document.createElement('button'), id }; c.el.type = 'button'; c.el.onclick = () => { if (performance.now() - tapAt > 500) openPick(id); }; // myš a prst vyřídí press(), tohle je pro klávesnici
            c.car = /^car:/.test(id) && id.slice(4); c.el.onpointerenter = () => mark(id); c.el.onpointerleave = () => mark(null); labelBox.appendChild(c.el); chips.set(id, c); }
        const text = name + '|' + note + '|' + cls;
        if (c.text !== text) { c.text = text; c.el.className = 'b3-chip ' + cls; c.el.style.setProperty('--c', color || '#8fa8ff'); c.el.innerHTML = `<b></b><span></span>`; c.el.firstChild.textContent = name; c.el.lastChild.textContent = note; c.w = 0; }
        c.used = true; return c;
    }
    function applyLabels(m) {
        chips.forEach(c => { c.used = false; });
        labelBox.hidden = view === 'gate' || view === 'floor' || !!riding;
        if (view === 'base') {
            m.site.concat(yardLabel.label.level ? yardLabel.label : []).forEach(s => { const c = chip(s.id, s.n, s.level || s.build || s.id === 'crypto' ? s.note : 'postavit', s.build ? 'key' : s.level || s.id === 'crypto' ? '' : 'empty', '#ffab4a'), p = s.id === 'yard' ? [3, 24] : BASE_PLACE[s.id], b = BOX[s.id] || [0, 5, 0]; c.at = V(p[0] + (s.level ? 0 : s.id === 'port_hub' ? -9.5 : 0), s.level ? b[1] + 1 : s.id === 'crypto' ? 5 : 1.5, p[1]); c.rank = s.id === 'yard' ? 2 : s.level ? 1 : 3; });
            { const c = chip('gate', 'Vrátnice', getGate().open ? 'brána otevřená' : 'brána zavřená', '', '#ffc21a'); c.at = V(46, 8.4, 23.6); c.rank = 2; }
            carsOnRoad().slice(0, 4).forEach(c => { const x = chip('car:' + c.id, c.v.model, c.phase, 'car', '#62e08a'); x.at = V(0, 0, 0); x.rank = 9; });
            const done = m.floors.filter(f => f.id > 1 && f.status === 'built').length, uc = m.floors.find(f => f.status === 'building');
            const c = chip('tower', 'Věž', uc ? `staví se ${uc.id}. patro` : `${done} z ${m.floors.length - 2} pater`, 'key', '#ffd166'); c.at = V(BASE_PLACE.tower[0], towerTop + 2, BASE_PLACE.tower[1]); c.rank = 0;
        } else if (view === 'tower') m.floors.forEach(f => { const c = chip('floor' + f.id, f.n, getFloorNote(f), f.status === 'built' ? '' : f.status === 'building' ? 'key' : 'empty', BASE_COLORS[f.id]); c.floorY = things.get('floor' + f.id).floorY; c.rank = 1; });
        chips.forEach((c, id) => { if (!c.used) { c.el.remove(); chips.delete(id); } });
        dirty = true;
    }
    const carsOnRoad = () => [...cars.values()].filter(c => c.route && c.phase && c.g.visible);
    let labelLate = false; // některý popisek čeká, až se smí vrátit
    function layoutLabels() {
        if (labelBox.hidden) return;
        const w = host.clientWidth, h = host.clientHeight, taken = [[w - (w < 640 ? 170 : 210), 0, w, 54], [0, 0, 236, 44]], px = p => { p.project(cam); return [(p.x + 1) / 2 * w, (1 - p.y) / 2 * h]; };
        const show = (c, x, y) => { c.el.style.visibility = 'visible'; c.el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`; };
        const all = [...chips.values()]; all.forEach(c => { if (!c.w) { c.w = c.el.offsetWidth; c.h = c.el.offsetHeight; } if (!showLabels) c.el.style.visibility = 'hidden'; });
        if (!showLabels) return;
        if (view === 'tower') { // sloupec: žádný popisek nechybí, jen se rozestoupí
            const [tx, tz] = BASE_PLACE.tower, side = Math.max(...cube(tx, tz, 15, 15, 0, towerTop).map(p => px(p)[0])) + 10, list = all.map(c => ({ c, y: px(V(tx, c.floorY, tz))[1] - c.h / 2 })).sort((a, b) => a.y - b.y);
            const top = 58; let floor = h - 62;
            const tight = list.reduce((a, o) => a + o.c.h + 3, 0) > floor - top; // nízký displej: zbydou jen názvy
            if (tight && !labelBox.classList.contains('tight')) { labelBox.classList.add('tight'); all.forEach(c => { c.w = 0; }); return layoutLabels(); }
            list.forEach((o, i) => { o.y = Math.max(o.y, i ? list[i - 1].y + list[i - 1].c.h + 3 : top); });
            for (let i = list.length - 1; i >= 0; i--) { list[i].y = Math.min(list[i].y, floor - list[i].c.h); floor = list[i].y - 3; }
            return list.forEach(o => show(o.c, Math.max(6, Math.min(side, w - o.c.w - 6)), o.y));
        }
        all.sort((a, b) => a.rank - b.rank).forEach(c => {
            if (c.car) { const o = cars.get(c.car); if (!o) { c.el.style.visibility = 'hidden'; return; } c.at.set(o.pick.position.x, 5.2, o.pick.position.z); }
            // Popisek drží místo, dokud je volné, a po schování chvíli počká. Vedle jedoucího auta by jinak přeskakoval a problikával.
            if (!calm && c.hid !== undefined && clock - c.hid < 0.8) { labelLate = true; return; }
            const [ax, ay] = px(c.at.clone()), spot = (c.car ? [[0, 0], [0, -0.7], [-0.6, 0.4], [0.6, 0.4], [0, 1.9], [0, -1.4]] : [[0, 0], [0, -0.7], [-0.45, 0], [0.45, 0], [0, 0.6], [0, -1.4]]).map(([i, j], n) => [ax + (i - 0.5) * c.w, ay + (j - 1) * c.h, n]).sort((a, b) => !calm && clock - c.since < 1.5 ? (b[2] === c.spot) - (a[2] === c.spot) : 0)
                .find(([x, y]) => x >= 2 && y >= 2 && x + c.w <= w - 2 && y + c.h <= h - 56 && !taken.some(t => x < t[2] + 3 && x + c.w > t[0] - 3 && y < t[3] + 2 && y + c.h > t[1] - 2));
            if (!spot) { if (c.el.style.visibility === 'visible') c.hid = clock; c.el.style.visibility = 'hidden'; return; }
            if (c.spot !== spot[2]) { c.spot = spot[2]; c.since = clock; }
            taken.push([spot[0], spot[1], spot[0] + c.w, spot[1] + c.h]); show(c, spot[0], spot[1]);
        });
    }

    // --- Kamera ---
    // v = věž, g = brána, n = otevřené patro, f = jízda s vozem (0 až 1, přechází se plynule)
    const look = { a: 0.62, e: 0.52, zoom: 1, v: 0, g: 0, n: 0, f: 0, px: 0, py: 0, pz: 0 }, goal = { ...look }, aim = V(0, 2, 0), peek = { a: 0, e: 0 }; let inCab = false, cabTurn = 0, ownTilt = false, camR = 200, dragMoves = false; const home = V(0, 0, 0);
    // Najde nejmenší vzdálenost, ze které jsou vidět všechny body. l, r, t, b = jak velká část obrazu je volná na každou stranu.
    function frameOn(points, dir, right, up, l, r, t, b) {
        const ty = Math.tan(cam.fov * Math.PI / 360), tx = ty * cam.aspect, q = points.map(p => [p.dot(right), p.dot(up), p.dot(dir)]), mid = q.reduce((a, p) => a + p[2], 0) / q.length; let lo = Math.max(...q.map(p => p[2])) + 2, hi = 800, c = [0, 0];
        for (let i = 0; i < 26; i++) {
            const R = (lo + hi) / 2; let u0 = -1e9, u1 = 1e9, v0 = -1e9, v1 = 1e9;
            q.forEach(([u, v, d]) => { const s = Math.max(1, R - d); u0 = Math.max(u0, u - s * tx * r); u1 = Math.min(u1, u + s * tx * l); v0 = Math.max(v0, v - s * ty * t); v1 = Math.min(v1, v + s * ty * b); });
            if (u0 <= u1 && v0 <= v1) { hi = R; c = [(u0 + u1) / 2, (v0 + v1) / 2]; } else lo = R;
        }
        return { r: hi - mid, at: right.clone().multiplyScalar(c[0]).addScaledVector(up, c[1]).addScaledVector(dir, mid) }; // r je vzdálenost od středu, takže přibližování míří na něj
    }
    const cube = (x, z, w, d, y0, y1) => [-1, 1].flatMap(a => [-1, 1].flatMap(b => [V(x + a * w / 2, y0, z + b * d / 2), V(x + a * w / 2, y1, z + b * d / 2)]));
    const gateBox = s => { const o = GATE_SPOTS[s], p = []; for (const x of o.x) for (const y of o.y) for (const z of o.z) p.push(V(x, y, z)); return p; };
    const isWide = () => host.clientWidth > Math.max(900, host.clientHeight * 1.7); // na širokém monitoru je základna víc zepředu, ať obraz vyplní
    function setView(v) {
        if (riding) endRide(true); turned = false;
        if (v !== 'floor') floors.close();
        view = v; showDrift(); setLens(); host.dataset.view = v; labelBox.classList.remove('tight'); chips.forEach(c => { c.w = 0; });
        const o = GATE_SPOTS[gateLive.spot] || GATE_SPOTS.gate;
        Object.assign(goal, { v: v === 'tower' ? 1 : 0, g: v === 'gate' ? 1 : 0, n: v === 'floor' ? 1 : 0, f: 0, e: v === 'gate' ? o.e : v === 'floor' ? 0.56 : v === 'tower' ? 0.2 : host.clientWidth < 640 ? 0.72 : isWide() ? 0.46 : 0.52, zoom: 1, px: 0, py: 0, pz: 0 });
        if (v === 'base') { look.a = baseWrap(look.a); goal.a = isWide() ? 0.35 : 0.62; } // Základna vždycky vrátí obraz tam, kde začínal
        if (v === 'gate') { look.a = baseWrap(look.a); goal.a = o.a; spotAt = null; }
        base3d.box.querySelectorAll('.b3-views button').forEach(b => b.setAttribute('aria-pressed', b.dataset.do === v));
        if (model) applyLabels(model);
        if (base3d.view) setBaseHint();
        dirty = true;
    }
    // Most a tunel: pořád pohled na základnu, jen posunutý k řece. Otáčet, přibližovat i jezdit jde dál stejně.
    function lookAtBridge() { const narrow = host.clientWidth < 640; Object.assign(goal, { a: narrow ? -0.72 : -0.55, e: narrow ? 0.36 : 0.32, zoom: narrow ? 1.75 : 1.7, px: narrow ? 72 : 64, py: 0, pz: narrow ? 14 : 10 }); base3d.box.querySelectorAll('.b3-views button').forEach(b => b.setAttribute('aria-pressed', b.dataset.do === 'bridge')); dirty = true; }
    // Přiblíží jednu budovu na dvoře, třeba když se staví
    function lookAtSite(id) { const [x, z] = BASE_PLACE[id]; setView('base'); Object.assign(goal, { zoom: host.clientWidth < 640 ? 3 : 2.6, px: x + (id === 'port_hub' ? -9 : 0), py: 2, pz: z + (id === 'port_hub' ? 8 : 0) }); }
    // Hotové patro se otevře a je vidět dovnitř, u ostatních se nabídne stavba
    // Hotová budova se otevře zblízka, prázdný pozemek rovnou nabídne stavbu
    function openHouse(id) { return floors.canOpen(id) ? openFloor(id) : openBaseItem(id); }
    function openFloor(id) {
        if (!floors.canOpen(id)) return openBaseItem(HOUSES[id] ? id : 'floor' + id);
        const keys = labelBox.contains(document.activeElement); if (view !== 'floor') { look.a = baseWrap(look.a); goal.a = 0.42; }
        mark(null); floors.open(id); setView('floor'); if (HOUSES[id]) { const [a, e] = HOUSES[id].view || [0.35, 0.62]; goal.a = look.a + baseWrap(a - look.a); goal.e = e; } else if (id === 0) { goal.a = look.a + baseWrap(0.8 - look.a); goal.e = 0.86; } /* recepci by zepředu zakryla střecha garáže */ if (keys) host.querySelector('.b3-room [data-p=hi]').focus({ preventScroll: true });
    }
    let spotAt = null;
    // Pohled z kabiny má širší záběr a vidí i zblízka. Palubní deska končí těsně nad kartou vozu.
    function setLens() { cam.fov = inCab ? (host.clientWidth < 640 ? 74 : 62) : 30; wheel.position.x = host.clientWidth < 640 ? -0.2 : -0.42; if (inCab) dash.position.y = Math.tan(cam.fov * Math.PI / 360) * (2 * card.offsetHeight / host.clientHeight - 0.86) + 0.53; cam.near = getNear(); cam.updateProjectionMatrix(); dash.visible = inCab; }
    // Blízká rovina co nejdál od kamery: čáry na asfaltu a tenké věci pak z dálky neblikají
    const getNear = () => inCab ? 0.25 : view === 'gate' || view === 'floor' ? 1 : riding || look.f > 0.001 || look.g > 0.001 || look.n > 0.001 ? 5 : Math.max(5, camR - 180);
    const dash = make2(k => { const d = '#1d2130'; k.box('solid', d, 3.4, 0.5, 0.6, 0, -1.02, -1).box('solid', '#2c3247', 3.4, 0.05, 0.62, 0, -0.53, -1); });
    const wheel = make2(k => k.add('solid', '#10121b', new T.TorusGeometry(0.25, 0.028, 8, 28), 0, 0, 0).box('solid', '#3a415a', 0.46, 0.05, 0.03, 0, -0.025, 0).box('solid', '#3a415a', 0.05, 0.24, 0.03, 0, -0.24, 0).cyl('solid', '#ffc21a', 0.05, 0.05, 0.04, 0, -0.02, 0)); wheel.position.set(-0.42, -0.5, -0.72); wheel.rotation.x = -0.45; wheel.rotation.order = 'XYZ'; const rim = wheel.children[0]; dash.add(wheel); dash.visible = false; dash.traverse(o => { o.castShadow = o.receiveShadow = false; }); cam.add(dash); scene.add(cam);
    function moveCam(dt) {
        const s = calm ? 1 : 1 - Math.exp(-dt * (view === 'gate' ? 3.5 : 7)); let moved = false;
        for (const k in look) { const d = goal[k] - look[k]; if (Math.abs(d) > 0.0004) { look[k] += d * s; moved = true; } else look[k] = goal[k]; }
        if (riding && riding.route) moved = true;
        // Mezi myčkou a zaparkovanými vozy se kamera zvedne, ať je na auto vidět
        if (riding && !ownTilt) goal.e = riding.pick.position.x < -16 && riding.pick.position.z > 15 ? 0.7 : 0.5;
        if (!moved && !dirty) return false;
        if (inCab && riding) {
            const p = riding.pose, r = riding.rig, d = r.eye[0] + 0.35 - r.ref, turnBy = baseWrap(p.a - cabTurn); cabTurn = p.a; if (dt) wheel.rotation.z += (Math.max(-2.4, Math.min(2.4, turnBy / dt * 3)) * (p.back ? -1 : 1) - wheel.rotation.z) * Math.min(1, dt * 5);
            cam.position.set(p.x + Math.sin(p.a) * d, r.eye[1], p.z + Math.cos(p.a) * d); cam.rotation.set(peek.e - 0.05, p.a + Math.PI + peek.a, 0, 'YXZ'); cam.updateMatrixWorld();
            return true;
        }
        const dir = V(Math.sin(look.a) * Math.cos(look.e), Math.sin(look.e), Math.cos(look.a) * Math.cos(look.e)), right = V(Math.cos(look.a), 0, -Math.sin(look.a)), up = dir.clone().cross(right);
        const w = host.clientWidth, h = host.clientHeight, narrow = w < 640, foot = 1 - 2 * 62 / h, [tx, tz] = BASE_PLACE.tower;
        const size = narrow ? 0.74 : 0.97; // na úzkém telefonu smí kraje pozemku přesahovat, jinak by byly budovy moc malé
        const A = frameOn([...cube(0, 0, 116 * size, 86 * size, -2, 0), ...(narrow && model && model.site.find(q => q.id === 'port_hub').level ? cube(51, -8, 14, 30, 0, 5) : []), ...cube(tx, tz, 14, 14, 0, towerTop + 4)], dir, right, up, 0.98, 0.98, narrow ? 0.8 : 0.95, narrow ? foot : 0.96);
        let r = A.r; const t = A.at;
        if (look.v > 0.001) { const B = frameOn(cube(tx, tz, 15, 15, 0, towerTop + 7), dir, right, up, 0.95, 1 - 2 * (narrow ? 166 : 210) / w, 0.92, foot); r += (B.r - r) * look.v; t.lerp(B.at, look.v); }
        if (look.g > 0.001) {
            const shop = gateLive.shop, G = frameOn(gateBox(gateLive.spot), dir, right, up, 0.96, narrow ? 0.96 : shop ? 1 - 2 * 384 / w : 0.9, narrow && !shop ? 0.62 : 0.8, narrow && shop ? 1 - 2 * 0.56 : foot); // vedle obchodu zůstane brána vidět
            // přepnutí mezi pohledy vrátnice taky plynule
            if (!spotAt || calm) spotAt = { r: G.r, at: G.at.clone() }; else { spotAt.r += (G.r - spotAt.r) * s; spotAt.at.lerp(G.at, s); if (Math.abs(G.r - spotAt.r) > 0.02) dirty = true; }
            r += (spotAt.r - r) * look.g; t.lerp(spotAt.at, look.g);
        }
        if (look.n > 0.001) {
            const q = floors.box(s), wide = narrow ? 0.92 : 1, N = frameOn(cube(q.x, q.z, q.w * wide, q.d * wide, q.y + 0.4, q.y + q.h * 0.72), dir, right, up, 0.98, 0.98, 1 - 2 * 30 / h, 1 - 2 * (q.foot + 14) / h);
            r += (N.r - r) * look.n; t.lerp(N.at, look.n); if (q.moving) dirty = true;
        }
        r /= look.zoom; home.copy(t); t.add(V(look.px, look.py, look.pz)); camR = r;
        const near = getNear(); if (Math.abs(near - cam.near) > near * 0.05) { cam.near = near; cam.updateProjectionMatrix(); }
        if (look.f > 0.001) { if (riding) aim.lerp(V(riding.pick.position.x, 1.6, riding.pick.position.z), calm ? 1 : 1 - Math.exp(-dt * 8)); r += ((narrow ? 46 : 36) / look.zoom - r) * look.f; t.lerp(aim, look.f); }
        cam.position.copy(t).addScaledVector(dir, r); cam.lookAt(t); cam.updateMatrixWorld();
        return true;
    }

    // --- Jízda s vozem ---
    function ride(id) {
        const c = cars.get(id); if (!c || !c.g.visible) return;
        if (!riding) { aim.set(c.pick.position.x, 1.6, c.pick.position.z); look.a = goal.a = baseWrap(goal.a); if (Math.cos(goal.a) < 0.25) goal.a = 0.62; goal.zoom = 1; goal.px = goal.py = goal.pz = 0; ownTilt = false; }
        riding = c; cabTurn = c.pose.a; peek.a = peek.e = 0; goal.f = 1; host.classList.add('riding'); base3d.box.classList.add('riding'); mark(null);
        fillCard(); applyLabels(model); dirty = true;
    }
    function endRide(quiet) {
        riding = null; inCab = false; setLens(); goal.f = 0; host.classList.remove('riding'); base3d.box.classList.remove('riding'); card.hidden = true; dirty = true;
        if (!quiet) setView(view);
    }
    function nextRide(step) { const all = [...cars.values()].filter(c => c.g.visible), i = all.indexOf(riding); if (all.length) ride(all[(i + step + all.length) % all.length].id); }
    // Vůz odjel tunelem: kamera se vrátí a karta řekne, kam jede
    function onGone(c) {
        const v = getBaseCar(c.id);
        if (riding !== c) { if (v && v.job && !c.guest && view === 'gate') gateSay('guard', `${c.v.model} je na cestě do města ${v.job.dest}.`, { text: 'Jet s ním', run: () => followOnMap(c.id, true) }); return; }
        endRide(); if (c.guest) return;
        if (v && v.job && document.getElementById('modal-overlay').style.display !== 'flex') return followOnMap(c.id, true); // za bránou se jede dál po mapě
        goneId = c.id; card.hidden = false; host.classList.add('gone'); card.querySelector('b').textContent = c.v.model; card.querySelector('.now').textContent = v && v.job ? `Je na cestě: ${v.job.dest}` : v && v.lastTrip ? `Už doručeno: ${v.lastTrip.to}` : 'Odjelo'; card.querySelector('.more').textContent = v && !v.job && v.lastTrip ? `+${numOr(v.lastTrip.pay, 0).toLocaleString('cs-CZ')} Kč · za chvilku je zpátky` : '';
        card.querySelector('[data-r=go]').textContent = v && !v.job ? 'Najít zakázku' : 'Sledovat na mapě'; clearTimeout(goneTimer); goneTimer = setTimeout(() => { host.classList.remove('gone'); if (!riding) card.hidden = true; }, 9000);
    }
    let goneTimer = 0, goneId = '';
    const getBaseCar = id => (state.vehicles || []).find(v => String(v.id) === id);
    function fillCard() {
        const c = riding, v = getBaseCar(c.id), d = v && (state.drivers || []).find(x => String(x.id) === String(v.driverId)), put = (s, text) => { const e = card.querySelector(s); if (e.textContent !== text) e.textContent = text; };
        host.classList.remove('gone'); card.hidden = false; put('b', c.v.model);
        put('.now', (c.phase || (c.v.broken ? 'Má poruchu, čeká na opravu' : 'Stojí na dvoře')) + (v && v.job && /brán|cestu/.test(c.phase) ? ' · pak pokračuje na mapě' : ''));
        put('.more', !v ? 'Přijeli na návštěvu' : v.job ? `${d ? d.name + ' · ' : ''}${v.job.cargo || 'Náklad'} → ${v.job.dest}` : `${d ? d.name : 'Bez řidiče'} · palivo ${Math.round(numOr(v.fuel, 100))} % · technický stav ${Math.round(100 - numOr(v.wear, 0))} %`);
        const face = card.querySelector('.driver-face'), src = d ? getDriverPortrait(d) : ''; face.hidden = !src; if (src && face.getAttribute('src') !== src) face.src = src;
        put('[data-r=cab]', inCab ? 'Zvenku' : 'Z kabiny'); put('[data-r=go]', !v ? '' : v.job ? 'Na mapu' : c.v.broken ? 'Do servisu' : 'Najít zakázku'); card.querySelector('[data-r=go]').hidden = !v;
    }
    card.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return; const r = b.dataset.r;
        if (r === 'go') { const id = riding ? riding.id : goneId, v = getBaseCar(id); if (v && v.job) return followOnMap(id); return openTab(!v || v.job ? 'dispatch' : riding && riding.v.broken ? 'workshop' : 'auction'); }
        if (r === 'end') { host.classList.remove('gone'); return riding ? endRide() : void (card.hidden = true); }
        if (r === 'cab') { inCab = !inCab; cabTurn = riding.pose.a; peek.a = peek.e = 0; fillCard(); setLens(); dirty = true; return; }
        nextRide(r === 'next' ? 1 : -1);
    });
    const turn = (dx, dy) => { if (inCab) { peek.a = Math.max(-2.2, Math.min(2.2, peek.a + dx)); peek.e = Math.max(-0.5, Math.min(0.6, peek.e + dy)); dirty = true; return; } if (dy) ownTilt = true; turned = true; goal.a -= dx; goal.e = Math.max(0.06, Math.min(1.35, goal.e + dy)); };
    // Posun drží krok s prstem i myší. Z malé výšky (věž) tah nahoru a dolů posouvá do výšky, jinak po zemi.
    const holdPan = () => { const m = view === 'floor' ? floors.reach() : 26 + 44 * Math.min(1, Math.max(0, goal.zoom - 1)), lim = (n, k) => Math.max(-k, Math.min(k, n)); goal.px = lim(goal.px, m); goal.pz = lim(goal.pz, m); goal.py = Math.max(-6, Math.min(view === 'floor' ? 3 : 46, goal.py)); };
    const isHigh = () => view === 'tower' || look.e < 0.3;
    function pan(dx, dy) {
        if (riding) return; const u = 2 * camR * Math.tan(cam.fov * Math.PI / 360) / host.clientHeight, c = Math.cos(look.a), s = Math.sin(look.a), high = isHigh(), g = high ? 0 : dy * u / Math.sin(look.e), was = [goal.px, goal.py, goal.pz];
        goal.px -= dx * u * c + g * s; goal.pz -= g * c - dx * u * s; if (high) goal.py += dy * u / Math.cos(look.e); follow(was);
    }
    function follow(was) { holdPan(); look.px += goal.px - was[0]; look.py += goal.py - was[1]; look.pz += goal.pz - was[2]; dirty = true; }
    // Myš chytí místo a drží ho: kamera se posune přesně tak, aby paprsek z myši zase mířil na něj
    let grabbed = null;
    function dragTo(ev, dx, dy) {
        const r = canvas.getBoundingClientRect(); ray.setFromCamera({ x: (ev.clientX - r.left) / r.width * 2 - 1, y: 1 - (ev.clientY - r.top) / r.height * 2 }, cam);
        const g = grabbed, D = ray.ray.direction, L = g.p.clone().sub(g.c), n = V(Math.sin(look.a), 0, Math.cos(look.a)), k = isHigh() ? L.dot(n) / D.dot(n) : L.y / D.y; if (!(k > 0 && k < L.length() * 2.5)) return pan(dx, dy);
        const was = [goal.px, goal.py, goal.pz]; L.addScaledVector(D, -k); goal.px = g.at[0] + L.x; goal.py = g.at[1] + L.y; goal.pz = g.at[2] + L.z; follow(was);
    }
    const zoomMin = () => riding ? 0.75 : view === 'gate' ? 0.35 : view === 'floor' ? 0.75 : 0.7;
    const zoomBy = f => { const was = goal.zoom; goal.zoom = Math.max(zoomMin(), Math.min(6, was * f)); if (goal.zoom < was) { const k = Math.max(0, Math.min(1, (goal.zoom - 0.9) / Math.max(0.1, was - 0.9))); goal.px *= k; goal.py *= k; goal.pz *= k; } holdPan(); }; // při oddálení se základna vrací doprostřed
    // Místo pod myší: na budově, na zemi, a když míří do nebe, tak v rovině obrazu
    function spotUnder(ev, G) {
        const r = canvas.getBoundingClientRect(), p = V(0, 0, 0); ray.setFromCamera({ x: (ev.clientX - r.left) / r.width * 2 - 1, y: 1 - (ev.clientY - r.top) / r.height * 2 }, cam);
        const hit = ray.intersectObjects(picks.children).find(h => !h.object.userData.ghost); if (hit) return hit.point;
        if (ray.ray.intersectPlane(new T.Plane(V(0, 1, 0), 0), p) && p.distanceTo(cam.position) < camR * 1.8) return p;
        return ray.ray.intersectPlane(new T.Plane().setFromNormalAndCoplanarPoint(cam.position.clone().sub(G).normalize(), G), p);
    }
    // Kolečko přibližuje k místu pod myší, takže to místo zůstane, kde je
    function zoomAt(f, ev) {
        const was = goal.zoom; if (f < 1 || riding) return zoomBy(f); goal.zoom = Math.min(6, was * f); if (goal.zoom === was) return;
        const G = home.clone().add(V(goal.px, goal.py, goal.pz)), far = spotUnder(ev, G), k = 1 - was / goal.zoom; if (!far) return;
        goal.px += (far.x - G.x) * k; goal.py += (far.y - G.y) * k; goal.pz += (far.z - G.z) * k; holdPan();
    }

    // --- Ovládání: tah otáčí, dva prsty nebo pravé tlačítko posouvají. Svislý tah prstem dál posouvá stránku. ---
    const fingers = new Map(); let travel = 0, pinch = 0, pressed = null, tapAt = -1e9, mouseAt = null;
    function pickAt(ev) {
        const r = canvas.getBoundingClientRect();
        ray.setFromCamera({ x: (ev.clientX - r.left) / r.width * 2 - 1, y: 1 - (ev.clientY - r.top) / r.height * 2 }, cam);
        const all = ray.intersectObjects(picks.children).map(h => h.object.userData).filter(h => !h.car || cars.get(h.id.slice(4)).g.visible);
        if (view === 'floor') { const h = all.find(h => /^(who|ship|plane):/.test(h.id)); return h ? h.id : null; }
        const own = h => view === 'gate' ? h.car || /^gate/.test(h.id) && (!/^gate:(dog|coffee|fountain|scale)$/.test(h.id) || hasGateUp(h.id.slice(5))) : view === 'tower' ? /^floor/.test(h.id) : !/^(gate|who):/.test(h.id);
        const hits = all.filter(own), solid = hits.find(h => view !== 'base' || !h.ghost) || hits[0] || (view === 'tower' ? all.find(h => h.id !== 'yard' && !h.car) : null); // z dálky má hotová budova přednost před plánem
        if (!solid) return null;
        // Na malé obrazovce jsou auta drobná, tak stačí klepnout vedle
        if (solid.id === 'yard') { const p = V(0, 0, 0); let best = 26; let near = null; cars.forEach(c => { if (!c.g.visible) return; p.copy(c.pick.position).project(cam); const d = Math.hypot((p.x + 1) / 2 * r.width - (ev.clientX - r.left), (1 - p.y) / 2 * r.height - (ev.clientY - r.top)); if (d < best) { best = d; near = c; } }); if (near) return 'car:' + near.id; }
        return view === 'base' && /^floor/.test(solid.id) ? 'tower' : solid.id;
    }
    function openPick(id) {
        if (view === 'gate' && id === 'gate') return toggleGate();
        if (id === 'gate:guard') return callGate();
        if (id === 'gate:dog') return petGateDog();
        if (id === 'gate:season') return tapSeasonCorner();
        if (/^gate:/.test(id)) return gate.tap(id);
        if (id === 'tower') return setView('tower');
        if (/^who:/.test(id)) return floors.talk(id === 'who:dog' ? 'dog' : +id.slice(4));
        if (/^floor/.test(id)) return openFloor(+id.slice(5));
        const sea = /^ship:/.test(id), air = /^plane:/.test(id);
        if (sea || air) return view === 'floor' ? floors[sea ? 'horn' : 'flight'](id.slice(id.indexOf(':') + 1)) : openHouse(sea ? 'port_hub' : 'airport_hangar');
        if (HOUSES[id]) return isHallHouse(id) ? openBaseItem(id) : openHouse(id); // autoservis a sklad mají vlastní halu, malá místnost je pro slabší zařízení
        if (id) openBaseItem(id);
    }
    let marked = null, slowNo = 0, hoverNo = 0, turned = false; // turned = hráč si obraz otočil sám, kamera mu do toho nemluví
    function mark(id) {
        if (marked === id) return;
        marked = id; dirty = true;
        chips.forEach(c => c.el.classList.toggle('on', c.id === id));
        const t = id && id !== 'tower' && id !== 'yard' && (/^car:/.test(id) ? cars.get(id.slice(4)) : /^(ship|plane):/.test(id) ? fleet[id[0] === 's' ? 'ships' : 'planes'].find(o => o.pick.userData.id === id) : things.get(id));
        hover.visible = !!(t && t.pick);
        if (hover.visible) { hover.position.copy(t.pick.position); hover.scale.copy(t.pick.scale).multiplyScalar(1.01); hover.rotation.y = t.pick.rotation.y; }
        canvas.style.cursor = id ? 'pointer' : dragMoves ? 'move' : 'grab';
    }
    // Otevře se to, co bylo pod myší při stisku. chip = tah začal na popisku, i za něj jde základnou otáčet.
    function press(e, chip) {
        fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 1) travel = 0; else travel = 99; pinch = 0; pressed = { x: e.clientX, y: e.clientY, id: chip || pickAt(e) };
        grabbed = null; if (e.pointerType === 'mouse' && !riding) { const p = spotUnder(e, home.clone().add(V(goal.px, goal.py, goal.pz))); if (p) grabbed = { p: p.clone(), c: cam.position.clone(), at: [goal.px, goal.py, goal.pz] }; } canvas.setPointerCapture(e.pointerId);
    }
    canvas.addEventListener('pointerdown', e => press(e, null));
    labelBox.addEventListener('pointerdown', e => { const b = e.target.closest('.b3-chip'), c = b && [...chips.values()].find(q => q.el === b); if (c) press(e, c.id); });
    canvas.addEventListener('pointermove', e => {
        const f = fingers.get(e.pointerId); mouseAt = e.pointerType === 'mouse' && !e.buttons ? { clientX: e.clientX, clientY: e.clientY } : null;
        if (!f) return e.pointerType === 'mouse' && mark(pickAt(e));
        const dx = e.clientX - f[0], dy = e.clientY - f[1]; f[0] = e.clientX; f[1] = e.clientY; if (pressed) travel = Math.max(travel, Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y));
        if (fingers.size === 2) { const [p, q] = [...fingers.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pinch) zoomBy(d / pinch); pinch = d; return pan(dx / 2, dy / 2); }
        if (e.pointerType === 'mouse' && (e.buttons === 4 || (e.buttons === 2 || e.shiftKey) !== dragMoves) && !riding) return grabbed ? dragTo(e, dx, dy) : pan(dx, dy); // pravé tlačítko dělá vždy to druhé
        turn(dx * 0.006, e.pointerType === 'mouse' ? dy * 0.005 : 0);
    });
    const up = e => { const one = fingers.size === 1; fingers.delete(e.pointerId); pinch = 0; if (e.type === 'pointerup' && one && travel < 7 && !e.button && pressed) { tapAt = performance.now(); openPick(pressed.id); } };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('pointerleave', () => { mouseAt = null; mark(null); });
    host.addEventListener('contextmenu', e => e.preventDefault());
    // Kolečko nad obrazem jen přibližuje a oddaluje, stránku nikdy neposune. Dolů vede tlačítko pod obrazem.
    host.parentElement.addEventListener('wheel', e => {
        if (host.hidden || e.target.closest('.gate-shop ul')) return;
        const px = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1); e.preventDefault();
        if (!px || (px > 0 && !base3d.big && !riding && !e.ctrlKey && goal.zoom <= 1.001)) return;
        const f = Math.exp(-Math.max(-160, Math.min(160, px)) * (e.ctrlKey ? 0.008 : 0.0018)); zoomAt(px > 0 && !base3d.big && !riding && !e.ctrlKey ? Math.max(f, 1 / goal.zoom) : f, e);
    }, { passive: false });
    canvas.addEventListener('keydown', e => { const k = { ArrowLeft: () => turn(0.15, 0), ArrowRight: () => turn(-0.15, 0), ArrowUp: () => turn(0, 0.08), ArrowDown: () => turn(0, -0.08), '+': () => zoomBy(1.2), '-': () => zoomBy(1 / 1.2), Escape: view === 'floor' ? floors.leave : null }[e.key]; if (k) { e.preventDefault(); k(); } });
    // W A S D posouvá a Q E otáčí, plynule po celou dobu držení. Při psaní do políčka a pod otevřeným oknem nedělají nic.
    const held = new Set(), WALK = { KeyW: [0, 1, 0], KeyS: [0, -1, 0], KeyA: [1, 0, 0], KeyD: [-1, 0, 0], KeyQ: [0, 0, 1], KeyE: [0, 0, -1] };
    document.addEventListener('keydown', e => { if (!WALK[e.code] || !raf || !canvas.offsetParent || base3d.place === 'world' && !world.front || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || document.getElementById('modal-overlay').style.display === 'flex') return; held.add(e.code); });
    document.addEventListener('keyup', e => held.delete(e.code)); window.addEventListener('blur', () => held.clear());
    function walk(dt) { const m = [0, 0, 0]; held.forEach(k => WALK[k].forEach((n, i) => { m[i] += n; })); if (m[0] || m[1]) pan(m[0] * 620 * dt, m[1] * 620 * dt); if (m[2]) turn(m[2] * 1.3 * dt, 0); }
    host.querySelector('.b3-tools').addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return; const d = b.dataset.do;
        if (d === 'turn' || d === 'move') { dragMoves = d === 'move'; host.querySelectorAll('.b3-drag button').forEach(q => q.setAttribute('aria-pressed', q === b)); canvas.style.cursor = dragMoves ? 'move' : 'grab'; } else if (d === 'in') zoomBy(1.3); else if (d === 'out') zoomBy(1 / 1.3);
        else { showLabels = !showLabels; b.setAttribute('aria-pressed', showLabels); dirty = true; }
    });
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); stop(); base3d.view = null; if (base3d.place === 'world') { base3d.place = ''; return worldTooSlow(); } base3d.mode = 'flat'; showFlatBase('Telefon 3D vypnul, ukazuju plochou verzi.'); });

    // --- Denní doba a počasí ---
    let night = -1;
    const mix = (a, b, t) => '#' + new T.Color(a).lerp(new T.Color(b), t).getHexString();
    function applySky(m) {
        const bad = m.weather === 'rain' || m.weather === 'storm' || m.weather === 'snow', dusk = 1 - Math.abs(night - 0.5) * 2;
        const pair = [0, 1].map(i => mix(mix(mix(BASE_SKY.day[i], BASE_SKY.rain[i], bad ? 0.85 : 0), BASE_SKY.night[i], night), BASE_SKY.dusk[i], bad ? dusk * 0.4 : dusk * 0.9));
        host.style.background = `linear-gradient(${pair[0]}, ${pair[1]})`;
        const h = Math.max(6, Math.min(20, m.hour)), arc = (h - 6) / 14 * Math.PI;
        sun.position.set(Math.cos(arc) * 80, 40 + Math.sin(arc) * 60, 62); sun.color.set(mix(mix('#fff3df', '#ffb27a', dusk), '#8fa4ff', night)); sun.intensity = (bad ? 1.1 : 1.9) * (1 - night) + 0.7 * night;
        hemi.color.set(mix('#e6efff', '#6f78d8', night)); hemi.groundColor.set(mix('#7a7891', '#2c2a55', night)); hemi.intensity = (bad ? 1.5 : 1.2) * (1 - night) + 0.95 * night;
        litMat.emissiveIntensity = night * 1.0; litMat.color.set(mix('#5d86b8', '#1d2440', night)); carMats.lit.emissiveIntensity = Math.max(0.25, night); carMats.lit.color.set(mix('#c9d3e6', '#1d2440', night)); glowMat.opacity = night * 0.75; carGlow.opacity = night * 0.9; starMat.opacity = bad ? 0 : night * 0.8;
        drops.visible = bad; drops.material.map = m.weather === 'snow' ? petal : rainDrop; drops.material.size = m.weather === 'snow' ? 0.8 : 1.7; drops.userData.v = m.weather === 'snow' ? 7 : 55;
        gl.shadowMap.needsUpdate = true; dirty = true;
        info.textContent = `Den ${state.day}, ${String(m.hour).padStart(2, '0')} h · ${getSeason().n} · ${getWeatherName()}`;
    }
    const showDrift = () => { drift.visible = !!drift.userData.on && view !== 'floor'; }; // v otevřené místnosti nic nepoletuje
    function applySeason(m) {
        const s = SEASONS.find(x => x.id === m.season.to), flies = s.id === 'summer'; if (seasons.set(m.season)) dirty = true;
        drift.userData.on = !calm && m.weather === 'sun' && (flies ? night > 0.6 : s.id !== 'winter' && night < 0.6); drift.userData.flies = flies; drift.material.color.set(s.look.fall); drift.material.size = flies ? 0.6 : 0.7; showDrift();
    }

    let jump = true;
    // Jeden snímek jiného stavu firmy ze stejného místa (srovnání Tehdy a teď ve svet.js). Scéna se hned vrátí k dnešku.
    function shoot(m) {
        jump = true; refresh(m); const hidden = [...cars.values()].filter(c => c.g.visible && !m.home.includes(c.id)).map(c => c.g); hidden.forEach(g => { g.visible = false; }); // auta zrovna na cestě things.forEach(t => { if (t.group) t.group.scale.y = 1; t.born = 0; });
        gl.shadowMap.needsUpdate = true; gl.render(scene, cam); const img = canvas.toDataURL('image/webp', 0.9), sky = host.style.background;
        hidden.forEach(g => { g.visible = true; }); jump = true; refresh(); gl.shadowMap.needsUpdate = dirty = true; return { img, sky };
    }
    function refresh(other) {
        const m = other || getBaseModel(), text = JSON.stringify(m), skip = jump; jump = false;
        if (riding) fillCard();
        if (text === modelText) return;
        const sky = !model || model.weather !== m.weather || model.season.to !== m.season.to || model.hour !== m.hour || model.night !== m.night;
        modelText = text; model = m;
        things.forEach(t => { t.seen = t === yardLabel; });
        applySite(m); applyExtras(m); applySigns(m); applyHall(m); applyTower(m); applyYard(m, skip);
        things.forEach((t, id) => { if (!t.seen) { drop(t.group); if (t.pick) picks.remove(t.pick); things.delete(id); } });
        if (sky) { night = m.night; applySky(m); fleet.sky(); }
        applySeason(m);
        applyLabels(m); first = false; respin = true;
    }
    function findSpinning() {
        respin = false; spinning = []; scene.traverse(o => { const u = o.userData; if (u.spin || u.blink || u.swing || u.hook || u.dig || u.float !== undefined) spinning.push(o); });
    }

    // --- Smyčka: kreslí jen když je základna na obrazovce ---
    let raf = 0, last = 0, clock = 0, poll = 0, spinning = [], onScreen = true, slow = [], low = false, tested = false;
    let frameNo = 0, phases = '', pace = 33; // pace = kolik milisekund trvá jeden snímek
    function animate(dt) {
        if (respin) findSpinning();
        const go = traffic.step(dt), swings = gate.step(dt), sail = fleet.step(dt); busy = go.busy || swings || sail.busy; digging = go.digging || floors.id === 'gravel'; if (sail.slow && !busy && ++slowNo % (phone ? 8 : 3) === 0) gl.shadowMap.needsUpdate = true;
        const now = carsOnRoad().map(c => c.id + c.phase).join(); if (now !== phases) { phases = now; if (model) applyLabels(model); if (riding) fillCard(); }
        if (now && !labelBox.hidden) dirty = true;
        if (hover.visible && /^car:/.test(marked)) { const c = cars.get(marked.slice(4)); if (c) { hover.position.copy(c.pick.position); hover.rotation.y = c.pick.rotation.y; } else hover.visible = false; }
        spinning.forEach(o => { const u = o.userData; if (u.spin) o.rotation.y += u.spin * dt; if (u.blink) o.visible = clock % 1.6 < 1; if (u.swing) o.rotation.y = Math.sin(clock * 0.28) * 1.1 - 1.7; if (u.dig && digging) o.rotation.y = 0.6 + Math.sin(clock * 1.1) * 1.06; if (u.hook) o.position.y = 1.2 + Math.sin(clock * 0.5) * 1.6; if (u.float !== undefined) o.position.y = 0.2 + Math.sin(clock * 1.1 + u.float) * 0.09; });
        things.forEach(t => { if (!t.born || !t.group) return; const k = Math.min(1, (clock - t.born) / 0.7); t.group.scale.y = k < 1 ? 1 - Math.pow(1 - k, 3) * Math.cos(k * 7) : 1; if (k >= 1) t.born = 0; busy = true; });
        if (drops.visible) { const p = drops.geometry.attributes.position; for (let i = 1; i < p.array.length; i += 3) { p.array[i] -= drops.userData.v * dt * (0.8 + (i % 7) * 0.06); if (p.array[i] < 0) p.array[i] += 50; } p.needsUpdate = true; }
        if (drift.visible) { const p = drift.geometry.attributes.position, a = p.array, { at, flies } = drift.userData; for (let i = 0; i < DRIFT; i++) { const j = i * 3, q = at(i); a[j] = q[0] + Math.sin(clock * (0.35 + i % 5 * 0.06) + i) * 2.2; a[j + 2] = q[1]; if (flies) a[j + 1] = 1.4 + i % 4 * 0.7 + Math.sin(clock * 0.6 + i * 1.7) * 0.8; else { a[j + 1] -= dt * (0.8 + i % 7 * 0.08); if (a[j + 1] < 0) a[j + 1] += 18; } } p.needsUpdate = true; dirty = true; }
        if (busy && (!phone || pace < 38 || ++frameNo % 2)) gl.shadowMap.needsUpdate = true; // když telefon nestíhá, stačí stíny v každém druhém snímku. Jinak jedou s autem, ať za ním necukají.
    }
    let size = '';
    function resize() {
        const w = host.clientWidth, h = host.clientHeight, dpr = low ? 1 : getSharpness(); if (!w || !h || size === [w, h, dpr].join()) return;
        size = [w, h, dpr].join(); labelBox.classList.remove('tight'); gl.setPixelRatio(dpr); gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); chips.forEach(c => { c.w = 0; }); dirty = true;
    }
    function draw(dt) {
        if (!calm) animate(dt); else { gate.build(); if ((gate.level() > 0.5) !== getGate().open) { gate.settle(); gl.shadowMap.needsUpdate = dirty = true; } }
        if (floors.step(dt, calm)) dirty = true;
        if (!host.clientHeight) return; // schovaná záložka nemá rozměr, kamera by z něj počítala nesmysly
        if (held.size) walk(dt);
        const moved = moveCam(dt);
        if (moved || dirty) layoutLabels();
        if (moved && mouseAt && !fingers.size && ++hoverNo % 4 === 0) mark(pickAt(mouseAt)); // obraz se pod myší hýbe, zvýrazněné je pořád to, na co se klikne
        floors.place();
        if (calm && !moved && !dirty) return;
        dirty = labelLate; labelLate = false; gl.render(scene, cam);
    }
    function frame(now) {
        if (!canvas.offsetParent || document.hidden || !onScreen) { raf = 0; return; }
        raf = requestAnimationFrame(frame);
        if (!warm(scene, cam)) { last = now; return; } // grafika se ještě chystá, hra zatím běží dál
        const behind = base3d.place === 'world' && !world.front, ms = now - last; if (ms < (behind ? getWorldPace() : 30)) return; // 30 snímků za vteřinu stačí a šetří baterii, za panely stačí dvanáct a pod velkým panelem pět
        last = now; let dt = Math.min(behind ? 0.25 : 0.1, ms / 1000); if (!calm) for (; dt > 0.1; dt -= 0.1) { clock += 0.1; poll += 0.1; animate(0.1); } clock += dt; poll += dt; pace += (Math.min(200, ms) - pace) * 0.05;
        if (poll > 1) { poll = 0; refresh(); }
        const t0 = performance.now(); draw(dt); watch(behind ? performance.now() - t0 : Math.max(ms - 34, performance.now() - t0));
    }
    // Vysoká kvalita = stíny a jemné rozlišení
    function setFine(on) { low = !on; gl.shadowMap.enabled = sun.castShadow = on; scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); }); gl.shadowMap.needsUpdate = true; resize(); dirty = true; }
    // Slabý telefon: nejdřív se vypnou stíny a jemné rozlišení, pak se přepne na plochou verzi
    function watch(ms) {
        if (getBaseMode() !== 'auto' || slow === null || clock < 1) return;
        slow.push(ms); if (slow.length < 40) return;
        const mid = slow.sort((a, b) => a - b)[20]; slow = [];
        if (mid < 26) { tested = true; if (busy) slow = null; return; } // znovu se změří, až se rozjedou auta
        if (low && tested) { slow = null; return; }
        if (!low) setFine(false);
        else if (base3d.place === 'world') { stop(); slow = null; worldTooSlow(); } // za hrou ji zastoupí fotka, ve Věži se 3D zkusí znovu
        else { stop(); base3d.mode = 'flat'; showFlatBase('Na tomhle telefonu se 3D trhalo, ukazuju plochou verzi.'); }
    }
    function start() { if (road.view) return; /* za oknem události scéna stojí */ if (!raf && last && performance.now() - last > 4000) jump = true; resize(); refresh(); if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    function stop() { cancelAnimationFrame(raf); raf = 0; held.clear(); }
    new IntersectionObserver(e => { onScreen = e[0].isIntersecting; if (onScreen && !raf && canvas.offsetParent) start(); }).observe(host);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && !raf && canvas.offsetParent) start(); });
    new ResizeObserver(() => { if (canvas.offsetParent) { const was = size; resize(); if ((calm || size !== was) && warm(scene, cam)) draw(0); } }).observe(host);
    warm.after(() => { dirty = true; draw(0); }); // první obraz hned, i kdyby hráč mezitím přešel jinam a základna už stála
    setView('base'); Object.assign(look, goal); if (!getSettings().fine3d) setFine(false);
    const expect = id => { traffic.expect(id); modelText = ''; refresh(); };
    return { start, stop, shoot, warm, setFine, get fine() { return !low; }, kamera: gate.kamera, lookAtBridge, lookAtSite, setView, refresh, expect, pickAt, openPick, ride, endRide, nextRide, zoomBy, invite: v => !calm && traffic.invite(v), setCalm: v => { calm = v; modelText = ''; dirty = true; }, fleet, wake: () => { dirty = true; }, goal, openHouse: id => openHouse(id), riding: () => riding, cabin: () => inCab, traffic, gate, floors, drift, openFloor, things, cars, chips, get moving() { return traffic.moving(); }, scene, gl, cam, running: () => !!raf, step: dt => { clock += dt; refresh(); draw(dt); }, snap: () => { Object.assign(look, goal); spotAt = null; floors.reset(); dirty = true; draw(0); } };
}
