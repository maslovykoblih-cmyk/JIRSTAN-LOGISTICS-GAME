// ============================================================
// 3D ZÁKLADNA A VĚŽ
// Kreslí jen to, co říká stav hry (getBaseModel), a nic v něm nemění.
// Klepnutí otevírá stejná okna a záložky jako karty pod obrázkem.
// Knihovna three.js se načte až při prvním otevření záložky.
// ============================================================

const BASE_YARD_ROWS = { long: 13, short: 14 }; // kolik vozů se vejde na dvůr, zbytek je jen v popisku
const BASE_FLOOR_H = 3.6, BASE_GROUND_H = 5;
const BASE_COLORS = ['#ffab4a', '#ffd166', '#38bdf8', '#ff8f4a', '#ff6bb5', '#62e08a', '#ffd166', '#6ee7c8', '#b48cff'];
const BASE_PLACE = {
    tower: [-4, -12], garage: [16, -16], workshop: [32.5, -16], fuel_depot: [-44, 9], carwash: [-44, 25], warehouse: [-41, -9],
    gravel: [-26, -2], relax_zone: [-20.5, -15], logistics_center: [31, -34], crypto: [12.5, -34], port_hub: [48, -14], airport_hangar: [-42, -32], bus_terminal: [34, 33]
};

// --- Co je na základně vidět ---

// Patra věže odspodu. frame = hrubá stavba pod vyšším hotovým patrem, ghost = zatím jen plán.
function getTowerStack() {
    const t = state.tower || {}, own = t.floors || [], uc = t.underConstruction;
    const top = Math.max(1, ...own, uc ? uc.floorId : 0);
    return [{ id: 0, n: 'Depo a servis', status: 'built', level: 1 }, { id: 1, n: 'Vedení firmy', status: 'built', level: 1 + numOr(state.hq.office, 0) }]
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
function getBaseYard() {
    const home = (state.vehicles || []).filter(v => !v.job && !isBranchVehicle(v) && !(v.handlingUntil > getGameMinute()));
    const yard = [], n = { long: 0, short: 0 };
    home.forEach(v => {
        const row = v.type === 'semi' ? 'long' : 'short';
        if (n[row] < BASE_YARD_ROWS[row]) { n[row]++; yard.push({ id: String(v.id), type: v.type, model: v.model, row, trailer: v.trailer ? String(v.trailer.n || '') : '', broken: !!v.isBroken }); }
    });
    return { yard, parked: home.length };
}

function getBaseModel() {
    const hq = state.hq || {}, w = state.warehouse || {}, stock = w.stock || {}, lvl = id => numOr(hq[id], 0);
    const free = list => (list || []).filter(x => !x.job).length, count = list => (list || []).length;
    const goods = Object.keys(stock).reduce((a, k) => a + (k === 'gravel' ? 0 : numOr(stock[k], 0)), 0);
    const { yard, parked } = getBaseYard();
    const site = [
        { id: 'garage', n: 'Garáž', level: lvl('garage') + 1, note: `${getHomeFleetCount()} / ${state.garageCapacity || 5} míst` },
        { id: 'workshop', n: 'Dílna', level: lvl('workshop') + 1, note: `úroveň ${lvl('workshop')}` },
        { id: 'fuel_depot', n: 'Nádrž', level: lvl('fuel_depot') + 1, note: `${Math.round(numOr(state.fuelTank, 0)).toLocaleString('cs-CZ')} l`, fill: Math.round(numOr(state.fuelTank, 0) / getFuelTankCapacity() * 10) / 10 },
        { id: 'carwash', n: 'Myčka', level: numOr(state.carwash && state.carwash.level, 1), note: `úroveň ${numOr(state.carwash && state.carwash.level, 1)}` },
        { id: 'warehouse', n: 'Velkosklad', level: numOr(w.level, 1), note: `${goods} / ${getWarehouseCapacity()} ks` },
        { id: 'crypto', n: 'Serverovna', level: Math.min(6, getFarmCount()), note: getFarmCount() ? `${getRunningServers()} z ${getFarmCount()} běží` : 'bez serverů' },
        { id: 'relax_zone', n: 'Relax zóna', level: lvl('relax_zone'), note: `úroveň ${lvl('relax_zone')}` },
        { id: 'logistics_center', n: 'Logistické centrum', level: lvl('logistics_center'), note: `úroveň ${lvl('logistics_center')}` },
        { id: 'port_hub', n: 'Přístav', level: lvl('port_hub'), note: `${count(state.ships)} / ${getOverseasCapacity('ship')} lodí`, units: Math.min(3, free(state.ships)) },
        { id: 'airport_hangar', n: 'Hangár', level: lvl('airport_hangar'), note: `${count(state.planes)} / ${getOverseasCapacity('plane')} letadel`, units: Math.min(3, free(state.planes)) },
        { id: 'bus_terminal', n: 'Autobusy', level: lvl('bus_terminal'), note: `${count(state.buses)} / ${lvl('bus_terminal') * 2}`, units: Math.min(4, count(state.buses)) }
    ];
    // Loď nebo letadlo z převzaté firmy má svoje místo, i když hráč přístav nepostavil
    site.forEach(s => { if (s.units && !s.level) s.level = 1; });
    if (hasQuarry() || getGravel() > 0) site.push({ id: 'gravel', n: 'Štěrk', level: Math.ceil(getGravel() / getGravelCapacity() * 5) || 1, note: `${getGravel()} / ${getGravelCapacity()} t` });
    return { floors: getTowerStack(), site, yard, parked, weather: state.weather, night: Math.round(getNightLevel() * 100) / 100, hour: state.hour };
}

function openBaseItem(id) {
    const floor = /^floor(\d)$/.exec(id);
    if (floor) return +floor[1] === 0 ? showGarageModal() : +floor[1] === 1 ? showOfficeModal() : showTowerFloorModal(+floor[1]);
    if (id === 'garage' || id === 'fuel_depot') return showGarageModal();
    if (id === 'crypto') return showCryptoModal();
    const tab = { carwash: 'carwash', warehouse: 'warehouse', gravel: 'machines', yard: 'fleet' }[id];
    tab ? openTab(tab) : showHqModal(id);
}

function getFloorNote(f) {
    return f.status === 'built' ? `úroveň ${f.level}` : f.status === 'building' ? `staví se, ${f.progress} %` : `postavit za ${(f.cost / 1e6).toLocaleString('cs-CZ')} mil. Kč`;
}

// --- Panel v záložce ---

const base3d = { box: null, view: null, loading: false, mode: null };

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

// Volá se z renderTower(). Dokud záložka není otevřená, nedělá nic.
function renderBase3d() {
    const tab = document.getElementById('tab-tower');
    if (!tab || !tab.classList.contains('active')) return;
    if (!base3d.box) {
        const box = document.createElement('section');
        box.className = 'b3';
        box.innerHTML = '<div class="b3-scene"><div class="b3-wait">Stavím základnu…</div></div><div class="b3-flat" hidden></div>';
        tab.insertBefore(box, tab.firstChild);
        // Seznam budov ležel na skryté záložce Sídlo, kam se nedalo dostat
        const grid = document.getElementById('hq-grid'), head = document.createElement('h2');
        head.className = 'b3-head';
        head.textContent = 'Budovy základny';
        if (grid) { grid.removeAttribute('style'); grid.classList.add('b3-buildings'); box.after(head, grid); }
        base3d.box = box;
    }
    renderHQ();
    if (getBaseMode() === 'flat') return showFlatBase();
    base3d.box.querySelector('.b3-flat').hidden = true;
    base3d.box.querySelector('.b3-scene').hidden = false;
    if (base3d.view) return base3d.view.start();
    if (base3d.loading) return;
    base3d.loading = true;
    const run = () => {
        base3d.loading = false;
        try { base3d.view = createBase3d(window.THREE, base3d.box.querySelector('.b3-scene')); base3d.view.start(); }
        catch (e) { console.warn('3D základna:', e); base3d.mode = 'flat'; showFlatBase('Tohle zařízení 3D neumí, ukazuju plochou verzi.'); }
    };
    if (window.THREE) return run();
    const s = document.createElement('script');
    s.src = 'lib/three.min.js';
    s.onload = run;
    s.onerror = () => { base3d.loading = false; showFlatBase('3D se nepodařilo načíst, ukazuju plochou verzi.'); };
    document.head.appendChild(s);
}

// Plochá verze pro slabý telefon: stejná patra jako tlačítka
function showFlatBase(why) {
    const flat = base3d.box.querySelector('.b3-flat');
    base3d.box.querySelector('.b3-scene').hidden = true;
    if (base3d.view) base3d.view.stop();
    if (why) base3d.why = why;
    flat.hidden = false;
    flat.innerHTML = `<div class="b3-tower">${getTowerStack().reverse().map(f => `<button type="button" class="b3-floor ${f.status}" style="--c:${BASE_COLORS[f.id]}" onclick="openBaseItem('floor${f.id}')"><b>${f.id ? f.id + '. patro' : 'Přízemí'} · ${f.n}</b><span>${getFloorNote(f)}</span></button>`).join('')}</div>
        <div class="b3-flat-foot">${base3d.why ? `<span>${base3d.why}</span>` : ''}<button type="button" class="btn btn-sm btn-dark" onclick="base3d.why = ''; setBaseMode('3d')">Zapnout 3D</button></div>`;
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
    tree(k, x, z, s = 1) { k.cyl('solid', '#6b4b34', 0.18 * s, 0.26 * s, 1.1 * s, x, 0, z, 6); k.ball('solid', '#3f8a57', 1.25 * s, x, 2 * s, z); k.ball('solid', '#57a56b', 0.85 * s, x + 0.35 * s, 3 * s, z - 0.2 * s); },
    crate(k, i, x, y, z, ry = 0) { const c = ['#c8452f', '#2f66b8', '#e0a21c', '#2f8f6b', '#dfe4ee', '#7a4fc0'][i % 6]; k.box('solid', c, 2.4, 2.5, 6, x, y, z, ry); },
    // Prázdný pozemek: obrys a plus na zemi
    plot(k, w, d) {
        const c = '#9d8cff';
        for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { k.box('neon', c, w / 6 * 0.6, 0.1, 0.25, -w / 2 + w / 6 * (i + 0.5), 0.05, s * d / 2); k.box('neon', c, 0.25, 0.1, d / 6 * 0.6, s * w / 2, 0.05, -d / 2 + d / 6 * (i + 0.5)); }
        k.box('neon', c, 3, 0.12, 0.6, 0, 0.05, 0).box('neon', c, 0.6, 0.12, 3, 0, 0.06, 0);
    },

    garage(k, s) { this.hall(k, 21, 12, 6.5, Math.min(6, 2 + Math.ceil(s.level / 3)), BASE_PAL.orange); },
    workshop(k, s) {
        this.hall(k, 9, 11, 5 + s.level * 0.3, 2, '#38bdf8');
        k.tube('solid', BASE_PAL.steel, 0.5, 1.2, 2.6, 6.4 + s.level * 0.3, -3, 'x', 8);
        for (let i = 0; i < Math.min(4, s.level); i++) k.tube('solid', '#22252f', 0.55, 0.45, -3.9 + i * 0.75, 0.55, 6.3, 'z', 12); // pneumatiky u vrat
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
        // bagr
        k.at(4.6, 0, -3.4, 0.7); k.box('solid', BASE_PAL.black, 0.7, 0.9, 3.4, -1, 0, 0).box('solid', BASE_PAL.black, 0.7, 0.9, 3.4, 1, 0, 0).box('solid', BASE_PAL.gold, 2.3, 1.3, 2.8, 0, 1, -0.2).box('solid', BASE_PAL.gold, 1.1, 1.5, 1.4, -0.5, 2.2, 0.3).box('glass', BASE_PAL.glass, 1.15, 0.9, 1, -0.5, 2.5, 0.55).box('solid', BASE_PAL.gold, 0.45, 0.45, 3.4, 0.6, 2.8, 2.2, 0, -0.55).box('solid', BASE_PAL.gold, 0.4, 2.6, 0.4, 0.6, 1.3, 4).box('solid', BASE_PAL.steel, 1.1, 0.9, 0.8, 0.6, 0.6, 3.9); k.at();
    },
    relax_zone(k, s) {
        const P = BASE_PAL;
        k.box('solid', '#5fa873', 11, 0.12, 12, 0, 0, 0).cyl('solid', '#cdb58c', 3.1, 3.1, 0.15, 0, 0.05, 1.5, 20).cyl('glass', '#4fb3d9', 2.2, 2.2, 0.22, 0, 0.05, 1.5, 20);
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
        // jeřáb nad hranou mola
        k.at(-6.5, 0, -2); for (const x of [-1.8, 1.8]) for (const z of [-3, 3]) k.box('solid', P.orange, 0.5, 11, 0.5, x, 0, z);
        k.box('solid', P.orange, 0.6, 0.7, 7, -1.8, 10.6, 0).box('solid', P.orange, 0.6, 0.7, 7, 1.8, 10.6, 0).box('solid', P.orange, 17, 0.8, 0.8, 4, 11.3, 0).box('solid', P.white, 2, 1.6, 2, 0, 9, 0).box('solid', P.dark, 0.1, 5, 0.1, 7, 6.4, 0); this.crate(k, 2, 7, 4, 0, 0); k.at();
        for (let i = 0; i < 2 + s.level * 2; i++) this.crate(k, i, -10.6 + Math.floor(i / 3) % 2 * 2.7, (i % 3) * 2.55, 6 + Math.floor(i / 6) * 6.6);
    },
    ship(k, i) {
        const P = BASE_PAL, L = 19, c = ['#b5342c', '#1f4f94', '#2b7a58'][i % 3];
        k.box('solid', c, 5, 2.2, L, 0, -0.9, 0).box('solid', P.white, 5.1, 0.35, L + 0.1, 0, 1.3, 0).add('solid', c, new k.T.ConeGeometry(2.5, 4, 4, 1), 0, 0.3, L / 2 + 0.6, Math.PI / 2, Math.PI / 4, 0);
        for (let r = 0; r < 3; r++) for (let x = 0; x < 2; x++) for (let y = 0; y < 1 + ((r + i) % 2); y++) k.box('solid', ['#c8452f', '#2f66b8', '#e0a21c', '#2f8f6b', '#dfe4ee'][(r * 2 + x + y + i) % 5], 2.1, 1.7, 3.8, -1.15 + x * 2.3, 1.65 + y * 1.75, 5.6 - r * 4.1);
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
    // Předek vozu míří na +z
    truck(k, v) {
        const P = BASE_PAL, c = ['#f4f6fa', '#2456a8', '#d23a2e', '#ffb020', '#2f9e5f', '#2a3040', '#7c9cff', '#e8702a'][baseHash(v.model) % 8];
        const wheels = (...zs) => zs.forEach(z => { k.tube('solid', P.black, 0.52, 2.55, 0, 0.52, z, 'x', 12); });
        const lamps = z => k.box('lit', '#fff3c9', 0.5, 0.25, 0.08, -0.8, 0.85, z).box('lit', '#fff3c9', 0.5, 0.25, 0.08, 0.8, 0.85, z);
        if (v.type === 'van') {
            k.box('solid', c, 2, 1.9, 3.4, 0, 0.45, -0.9).box('solid', c, 2, 1.1, 1.7, 0, 0.45, 1.6).box('glass', '#2b3f63', 1.8, 0.85, 1, 0, 1.45, 1.1, 0, -0.35).box('neon', P.gold, 2.04, 0.12, 3.2, 0, 1.3, -0.9);
            wheels(1.6, -1.7); return lamps(2.47);
        }
        const cab = (z, h) => { k.box('solid', c, 2.4, h, 2.1, 0, 0.6, z).box('glass', '#2b3f63', 2.2, 1.05, 0.12, 0, h - 0.85, z + 1.06).box('glass', '#2b3f63', 2.46, 0.8, 0.9, 0, h - 0.75, z + 0.35).box('solid', '#2a3040', 1.7, 0.8, 0.1, 0, 0.8, z + 1.07); lamps(z + 1.1); };
        if (v.type === 'solo') { cab(3, 2.4); k.box('solid', '#2a3040', 2, 0.3, 8, 0, 0.6, -0.4).box('solid', P.white, 2.5, 2.6, 5.7, 0, 0.95, -1.4).box('solid', P.navy, 2.54, 0.5, 5.74, 0, 1.4, -1.4).box('neon', P.gold, 2.56, 0.1, 5.76, 0, 1.95, -1.4); return wheels(3, -2.4, -3.5); }
        cab(6.2, 2.9);
        k.box('solid', '#2a3040', 1.6, 0.35, 14, 0, 0.75, -0.6); wheels(6.2, 3.4, 2.3, -4.2, -5.4, -6.6);
        const t = v.trailer.toUpperCase();
        if (!t) return;
        if (/CISTERNA/.test(t)) return k.tube('solid', '#dfe5ef', 1.25, 11, 0, 2.4, -2).tube('neon', P.orange, 1.28, 0.25, 0, 2.4, -2);
        if (/SKLOPKA/.test(t)) return k.box('solid', '#c2410c', 2.5, 1.9, 9.6, 0, 1.2, -2.6).box('solid', '#a99b86', 2.2, 0.3, 9.2, 0, 2.95, -2.6);
        if (/PODVAL|NADROZM/.test(t)) return k.box('solid', P.steel, 2.5, 0.35, 11.5, 0, 1, -2).box('solid', P.gold, 2, 1.5, 3.6, 0, 1.35, -3).box('solid', P.gold, 1.2, 1.3, 1.4, 0, 2.8, -3.4).box('solid', P.gold, 0.4, 0.4, 4, 0.6, 2.6, 0, 0, -0.3);
        if (/AUTOP/.test(t)) { k.box('solid', P.steel, 2.5, 0.2, 11.4, 0, 1.1, -2).box('solid', P.steel, 2.5, 0.2, 11.4, 0, 2.9, -2); for (let i = 0; i < 6; i++) k.box('solid', ['#d23a2e', '#7c9cff', '#f4f6fa', '#ffb020', '#2f9e5f', '#2a3040'][i], 1.8, 0.9, 3, 0, i < 3 ? 1.3 : 3.1, 1.8 - (i % 3) * 3.7); return; }
        if (/KLANIC|DŘEVO/.test(t)) { for (let i = 0; i < 6; i++) k.tube('solid', i % 2 ? '#a9713f' : '#8f5c31', 0.5, 10.5, -0.75 + (i % 3) * 0.75, 1.6 + Math.floor(i / 3) * 0.95, -2, 'z', 9); return; }
        const cold = /FRIGO|CHLAD/.test(t);
        k.box('solid', cold ? '#f4f8fc' : P.white, 2.5, 2.9, 11.6, 0, 1.1, -2.2).box('solid', cold ? '#2aa8c9' : P.navy, 2.54, 0.7, 11.64, 0, 1.5, -2.2).box('neon', cold ? '#7fdbe8' : P.gold, 2.56, 0.12, 11.66, 0, 2.3, -2.2);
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
            k.box('solid', P.steel, 4, 3.5, 0.3, 4.2, 0, 7.05);
        }
        if (f.id === 3) k.box('solid', c, 4, 2.4, 2.4, 3.6, 0.6, 7.7).box('glass', '#2b3f63', 3.4, 1.1, 0.1, 3.6, 1.6, 8.92); // jízdní simulátor
        if (f.id === 6) { k.box('solid', '#8a5a3a', 9, 0.3, 3.2, 0, 0.1, 8.6); for (let x = -4.4; x <= 4.4; x += 1.1) k.box('solid', c, 0.1, 1.1, 0.1, x, 0.4, 10.1); k.box('solid', c, 9, 0.12, 0.12, 0, 1.45, 10.1); for (const x of [-2.8, 0, 2.8]) k.cyl('solid', P.white, 0.05, 0.05, 1.9, x, 0.4, 8.7, 5).cyl('solid', c, 0.05, 1, 0.5, x, 2.1, 8.7, 8); }
        if (f.id === 7) for (const z of [-4, 0, 4]) k.cyl('glass', '#6ee7c8', 0.75, 0.75, 2.6, 7.6, 0.5, z, 12).cyl('solid', P.white, 0.9, 0.9, 0.25, 7.6, 3.1, z, 12);
        if (top) k.box('solid', '#8a5a3a', 14, 0.08, 14, 0, 0.42, 0).box('solid', '#4f8f63', 1.2, 0.9, 1.2, -6, 0.45, 6).box('solid', '#4f8f63', 1.2, 0.9, 1.2, 6, 0.45, 6).box('glass', '#4fb3d9', 4.5, 0.15, 1.5, 0, 0.48, 6);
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

const BASE_SKY = { night: ['#090a1f', '#221d52'], dusk: ['#3a2a6b', '#ff9d6b'], day: ['#4f93e0', '#cfe5fa'], rain: ['#4d5877', '#98a4bd'] };

function createBase3d(T, host) {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, phone = matchMedia('(max-width: 768px)').matches;
    host.innerHTML = `<canvas tabindex="0" role="img" aria-label="Základna a věž ve 3D. Šipkami otáčíš, plus a minus přibližuješ. Stejná okna otevřou i tlačítka pod obrázkem."></canvas><div class="b3-labels"></div>
        <div class="b3-info"></div>
        <div class="b3-tools"><div class="b3-seg"><button type="button" data-do="base">Základna</button><button type="button" data-do="tower">Věž</button></div>
        <div class="b3-seg"><button type="button" data-do="in" aria-label="Přiblížit">+</button><button type="button" data-do="out" aria-label="Oddálit">−</button><button type="button" data-do="labels" aria-pressed="true">Popisky</button><button type="button" data-do="flat" title="Plochá verze" aria-label="Plochá verze">2D</button></div></div>`;
    const canvas = host.querySelector('canvas'), labelBox = host.querySelector('.b3-labels'), info = host.querySelector('.b3-info');
    const gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false;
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
    const meshes = geo => { const g = new T.Group(); for (const k in geo) { const m = new T.Mesh(geo[k], mats[k]); m.castShadow = k === 'solid'; m.receiveShadow = k === 'solid' || k === 'glass'; m.renderOrder = k === 'ghostfill' ? 2 : 0; g.add(m); } return g; };
    const make = (name, ...a) => { const k = new BaseKit(T); BASE_BUILD[name](k, ...a); return meshes(k.geometry()); };
    const drop = g => { g.parent && g.parent.remove(g); g.traverse(o => { if (o.geometry && !o.userData.shared) o.geometry.dispose(); }); };

    // Nápisy
    const signs = {};
    function sign(text, w, h, bg, fg) {
        const key = text + bg;
        if (!signs[key]) { const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; let s = c.height * 0.72; do { x.font = `800 ${s}px Inter, Arial, sans-serif`; s -= 2; } while (x.measureText(text).width > 470); x.fillText(text, 256, c.height * 0.53); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; signs[key] = new T.MeshBasicMaterial({ map: t }); }
        return new T.Mesh(new T.PlaneGeometry(w, h), signs[key]);
    }

    // Terén, který se nemění
    (function ground() {
        const P = BASE_PAL, k = new BaseKit(T), sh = new T.Shape(), a = 58, b = 43, r = 7;
        sh.moveTo(-a + r, -b); sh.lineTo(a - r, -b); sh.quadraticCurveTo(a, -b, a, -b + r); sh.lineTo(a, b - r); sh.quadraticCurveTo(a, b, a - r, b); sh.lineTo(-a + r, b); sh.quadraticCurveTo(-a, b, -a, b - r); sh.lineTo(-a, -b + r); sh.quadraticCurveTo(-a, -b, -a + r, -b);
        k.add('solid', '#2c2750', new T.ExtrudeGeometry(sh, { depth: 3, bevelEnabled: true, bevelSize: 0.5, bevelThickness: 0.5, bevelSegments: 2, curveSegments: 8 }), 0, -0.72, 0, Math.PI / 2);
        k.add('solid', P.grass, new T.ShapeGeometry(sh, 8), 0, -0.12, 0, -Math.PI / 2);
        const flat = (c, w, d, x, z, y = -0.1) => k.box('solid', c, w, 0.1, d, x, y, z);
        flat(P.asphalt, 74, 33, 4, 19.5); flat(P.asphalt, 58, 7, 29, 23.5, -0.09); flat(P.asphalt, 26, 30, -45, 17); flat(P.asphalt, 40, 8, 16, -5); flat('#555c78', 46, 9, -17, -35.5); flat('#555c78', 34, 12, -40, -20, -0.11);
        flat(P.concrete, 19, 19, -4, -11, -0.06); flat(P.concrete, 9, 56, 38.5, -14, -0.07);
        for (let x = -36; x < 4; x += 5) flat(P.white, 2.6, 0.3, x, -35.5, 0);
        for (let x = -30; x < 56; x += 5) flat('#dfe5f2', 2.4, 0.25, x, 23.6, -0.03);
        for (let i = 0; i <= 13; i++) flat('#dfe5f2', 0.16, 15, -22 + i * 3.9, 11.6, -0.03);
        for (let i = 0; i <= 14; i++) flat('#dfe5f2', 0.16, 7, -22 + i * 3.1, 31.6, -0.03);
        const sea = new T.Shape(); sea.moveTo(43.1, -14); sea.lineTo(57.7, -14); sea.lineTo(57.7, 35.6); sea.quadraticCurveTo(57.7, 42.7, 50.6, 42.7); sea.lineTo(43.1, 42.7);
        k.add('solid', '#1f6f9e', new T.ShapeGeometry(sea, 8), 0, 0.05, 0, -Math.PI / 2); // voda v přístavu
        for (let i = 0; i < 9; i++) flat('#3a8fbf', 3 + i % 3, 0.2, 46 + (i * 5) % 9, -38 + i * 6, 0.055);
        for (const [x, z, s] of [[-54, -38, 1.2], [-55, -20, 1], [-55, 4, 1.1], [-54, 38, 1.3], [-46, 39, 1], [-30, 39.5, 1.1], [-18, 40, 0.9], [6, 40, 1.2], [18, 40, 0.9], [52, 38, 1.2], [53, 30, 1], [50, 39.5, 0.8], [25, -41, 1], [2, -40.5, 1.1], [-29, -26, 0.9], [-14, -24, 1.1], [-12.5, -28, 0.8], [5.5, -25, 1]]) BASE_BUILD.tree(k, x, z, s);
        for (const [x, z] of [[-24, 27], [-8, 27], [8, 27], [24, 27], [-32, 4], [-32, 34], [29, 2], [6, -6], [43.4, -30], [43.4, -4]]) k.cyl('solid', P.dark, 0.12, 0.18, 7, x, 0, z, 6).box('solid', P.dark, 0.3, 0.2, 2, x, 7, z).box('lit', '#ffe6b0', 0.6, 0.16, 1.2, x, 6.85, z - 0.7);
        k.box('solid', P.navy, 1, 5.4, 1, 44, 0, 18.6).box('solid', P.navy, 1, 5.4, 1, 44, 0, 28.6).box('solid', P.navy, 1.2, 1.6, 11, 44, 5.2, 23.6);
        const g = meshes(k.geometry()); g.children.forEach(m => { if (m.material === mats.solid) m.castShadow = true; }); scene.add(g);
        for (const s of [-1, 1]) { const m = sign('JIRSTAN LOGISTICS', 10.6, 1.3, '#1c2f63', '#ffc21a'); m.position.set(44 + s * 0.62, 6, 23.6); m.rotation.y = s * Math.PI / 2; scene.add(m); }
    })();

    // Kaluže světla pod lampami a hvězdy
    const glowMat = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,214,140,.85)'); g.addColorStop(0.5, 'rgba(255,190,110,.25)'); g.addColorStop(1, 'rgba(255,180,90,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }); })();
    for (const [x, z, s] of [[-24, 26, 17], [-8, 26, 17], [8, 26, 17], [24, 26, 17], [-32, 3, 16], [-32, 33, 16], [29, 1, 16], [6, -7, 13], [-6.6, 0, 16], [43, -31, 14], [43, -5, 14]]) { const m = new T.Mesh(new T.PlaneGeometry(s, s), glowMat); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.09, z); m.renderOrder = 1; scene.add(m); }
    const starMat = new T.PointsMaterial({ color: '#cfd6ff', size: 2, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false });
    { const p = []; for (let i = 0; i < 160; i++) { const a = i * 2.399, e = 0.02 + (i * 0.618 % 1) * 0.9; p.push(Math.cos(a) * 420 * Math.cos(e), Math.sin(e) * 420, Math.sin(a) * 420 * Math.cos(e)); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); scene.add(new T.Points(g, starMat)); }
    // Déšť a sníh
    const drops = new T.Points(new T.BufferGeometry(), new T.PointsMaterial({ color: '#dbe9ff', size: 0.5, transparent: true, opacity: 0.75, depthWrite: false }));
    { const p = []; for (let i = 0; i < 700; i++) p.push(((i * 37.7) % 116) - 58, (i * 13.3) % 50, ((i * 71.3) % 86) - 43); drops.geometry.setAttribute('position', new T.Float32BufferAttribute(p, 3)); drops.visible = false; scene.add(drops); }

    // --- Části závislé na stavu hry ---
    const things = new Map(); // id → { sig, group, spin, born }
    const picks = new T.Group(), pickMat = new T.MeshBasicMaterial({ visible: false }), pickGeo = new T.BoxGeometry(1, 1, 1);
    scene.add(picks);
    const hover = new T.Mesh(pickGeo, new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.16, depthWrite: false })); hover.visible = false; hover.renderOrder = 3; scene.add(hover);
    let model = null, modelText = '', first = true;

    function put(id, sig, builder, place, box) {
        const old = things.get(id);
        if (old && old.sig === sig) { old.seen = true; return old; }
        if (old) { drop(old.group); picks.remove(old.pick); }
        const group = builder(); group.position.set(place[0], place[1], place[2]); scene.add(group);
        const t = { sig, group, seen: true, born: first ? 0 : clock };
        if (box) { t.pick = new T.Mesh(pickGeo, pickMat); t.pick.scale.set(box[0], box[1], box[2]); t.pick.position.set(place[0] + (box[3] || 0), place[1] + box[1] / 2, place[2] + (box[4] || 0)); t.pick.userData = { id, ghost: /ghost/.test(sig) }; t.pick.updateMatrixWorld(); picks.add(t.pick); }
        things.set(id, t);
        gl.shadowMap.needsUpdate = true;
        return t;
    }

    const BOX = { garage: [22, 7.5, 13], workshop: [9.5, 8, 12], fuel_depot: [12, 7, 12], carwash: [7.5, 6, 13], warehouse: [21, 11, 16, 2], gravel: [11, 5, 9], relax_zone: [11, 5, 12], logistics_center: [12, 7, 16, 0, 3], crypto: [10, 5, 7], port_hub: [22, 13, 26, -4, 3], airport_hangar: [24, 9, 14, 4], bus_terminal: [19, 6, 13, 0, 2] };

    function applySite(m) {
        m.site.forEach(s => {
            const [x, z] = BASE_PLACE[s.id], empty = !s.level && s.id !== 'crypto';
            const t = put(s.id, JSON.stringify([s.id, s.level, s.units, s.fill]), () => {
                const g = new T.Group();
                if (empty) { const k = new BaseKit(T), q = BOX[s.id]; if (s.id === 'port_hub') k.at(-9.5, 0, 0); BASE_BUILD.plot(k, s.id === 'port_hub' ? 7 : Math.min(16, q[0] - 2), s.id === 'port_hub' ? 16 : q[2] - 2); g.add(meshes(k.geometry())); return g; }
                g.add(make(s.id, s));
                for (let i = 0; i < (s.units || 0); i++) {
                    const u = make({ port_hub: 'ship', airport_hangar: 'plane', bus_terminal: 'bus' }[s.id], i);
                    if (s.id === 'port_hub') { u.position.set(2.2 + (i % 2) * 6, 0.2, i === 2 ? 14 : -13); u.userData.float = i * 2; }
                    if (s.id === 'airport_hangar') { u.position.set(15 + i * 13.2, 0, -3.5); u.rotation.y = Math.PI / 2; u.scale.setScalar(0.78); }
                    if (s.id === 'bus_terminal') u.position.set(-1 + i * 3.3, 0.1, 3.4);
                    g.add(u);
                }
                if (s.id === 'carwash') for (const sx of [-1, 1]) { const b = make2(k => { for (let a = 0; a < 6; a++) k.box('solid', a % 2 ? '#ff6bb5' : '#38bdf8', 0.35, 3.8, 1.5, Math.cos(a) * 0.4, 0.3, Math.sin(a) * 0.4, a); }); b.position.set(sx * 1.9, 0, 4); b.userData.spin = sx * 2.4; g.add(b); }
                if (s.id === 'warehouse') { const b = sign('VELKOSKLAD', 8, 1.3, '#1c2f63', '#ffffff'); b.position.set(0, Math.min(12, 6 + s.level * 0.7) - 1.7, 7.65); g.add(b); }
                if (s.id === 'garage') { const b = sign('JIRSTAN LOGISTICS', 11, 1.3, '#1c2f63', '#ffc21a'); b.position.set(0, 5.35, 6.14); g.add(b); }
                return g;
            }, [x, 0, z], empty && s.id === 'port_hub' ? [8, 1, 17, -9.5] : empty ? [BOX[s.id][0], 1, BOX[s.id][2]] : BOX[s.id]);
            t.group.rotation.y = s.id === 'carwash' ? Math.PI / 2 : 0;
            t.label = s;
        });
    }
    const make2 = fn => { const k = new BaseKit(T); fn(k); return meshes(k.geometry()); };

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

    // Dvůr: každý vůz drží svoje místo, odjíždí branou a zase se vrací
    const cars = new Map(), carGeo = {}, slots = { long: [], short: [] }, moving = [];
    const slotPos = (row, i) => row === 'long' ? { x: -20 + i * 3.9, z: 11.2, a: 0 } : { x: -20.4 + i * 3.1, z: 31.5, a: Math.PI };
    function carMesh(v) {
        const key = [v.type, v.model, v.trailer].join('|');
        if (!carGeo[key]) { const k = new BaseKit(T); BASE_BUILD.truck(k, v); carGeo[key] = k.geometry(); }
        const g = meshes(carGeo[key]); g.children.forEach(c => { c.userData.shared = true; });
        if (v.broken) { const w = make2(k => k.rock('neon', '#ff4355', 0.9, 1.5, 0, 0, 0, 3)); w.position.y = v.type === 'semi' ? 5.4 : 4.2; w.userData.blink = true; g.add(w); }
        return g;
    }
    function drive(g, from, to, leaving) {
        const lane = 23.5, path = leaving ? [[from.x, from.z, from.a], [from.x + 3, lane, Math.PI / 2], [64, lane, Math.PI / 2]] : [[64, lane, -Math.PI / 2], [to.x + 3, lane, -Math.PI / 2], [to.x, to.z, to.a]];
        moving.push({ g, path, t: 0, leaving });
    }
    function applyYard(m) {
        const here = new Set(m.yard.map(v => v.id));
        cars.forEach((c, id) => { if (here.has(id)) return; cars.delete(id); slots[c.row][c.slot] = null; const i = moving.findIndex(x => x.g === c.g); if (i >= 0) moving.splice(i, 1); if (calm || first) return drop(c.g); drive(c.g, { ...slotPos(c.row, c.slot) }, null, true); });
        m.yard.forEach(v => {
            const sig = JSON.stringify(v), c = cars.get(v.id);
            if (c && c.sig === sig) return;
            let slot = c && c.row === v.row ? c.slot : slots[v.row].findIndex(s => !s);
            if (slot < 0) slot = slots[v.row].length;
            if (c) { drop(c.g); slots[c.row][c.slot] = null; }
            const g = carMesh(v), p = slotPos(v.row, slot); slots[v.row][slot] = v.id; scene.add(g);
            g.position.set(p.x, 0, p.z); g.rotation.y = p.a;
            cars.set(v.id, { g, sig, row: v.row, slot });
            if (!c && !first && !calm) drive(g, null, p, false);
        });
        gl.shadowMap.needsUpdate = true;
        yardLabel.label.note = m.parked > m.yard.length ? `${m.parked} doma, vidíš ${m.yard.length}` : m.parked ? `${m.parked} doma` : 'všichni jezdí';
    }
    const yardLabel = { label: { id: 'yard', n: 'Vozy', level: 1, note: '' } };
    { const p = new T.Mesh(pickGeo, pickMat); p.scale.set(52, 4, 31); p.position.set(3, 2, 19); p.userData = { id: 'yard', ghost: true }; p.updateMatrixWorld(); picks.add(p); yardLabel.pick = p; things.set('yard', yardLabel); }

    // --- Popisky: skutečná tlačítka, takže fungují i klávesnicí ---
    const chips = new Map(); let view = 'base', showLabels = true, dirty = true;
    function chip(id, name, note, cls, color) {
        let c = chips.get(id);
        if (!c) { c = { el: document.createElement('button'), id }; c.el.type = 'button'; c.el.onclick = () => id === 'tower' ? setView('tower') : openBaseItem(id); c.el.onpointerenter = () => mark(id); c.el.onpointerleave = () => mark(null); labelBox.appendChild(c.el); chips.set(id, c); }
        const text = name + '|' + note + '|' + cls;
        if (c.text !== text) { c.text = text; c.el.className = 'b3-chip ' + cls; c.el.style.setProperty('--c', color || '#8fa8ff'); c.el.innerHTML = `<b></b><span></span>`; c.el.firstChild.textContent = name; c.el.lastChild.textContent = note; c.w = 0; }
        c.used = true; return c;
    }
    function applyLabels(m) {
        chips.forEach(c => { c.used = false; });
        if (view === 'base') {
            m.site.concat(yardLabel.label).forEach(s => { const c = chip(s.id, s.n, s.level || s.id === 'crypto' ? s.note : 'postavit', s.level || s.id === 'crypto' ? '' : 'empty', '#ffab4a'), p = s.id === 'yard' ? [3, 24] : BASE_PLACE[s.id], b = BOX[s.id] || [0, 5, 0]; c.at = V(p[0] + (s.level ? 0 : s.id === 'port_hub' ? -9.5 : 0), s.level ? b[1] + 1 : s.id === 'crypto' ? 5 : 1.5, p[1]); c.rank = s.id === 'yard' ? 2 : s.level ? 1 : 3; });
            const done = m.floors.filter(f => f.id > 1 && f.status === 'built').length, uc = m.floors.find(f => f.status === 'building');
            const c = chip('tower', 'Věž', uc ? `staví se ${uc.id}. patro` : `${done} z ${m.floors.length - 2} pater`, 'key', '#ffd166'); c.at = V(BASE_PLACE.tower[0], towerTop + 2, BASE_PLACE.tower[1]); c.rank = 0;
        } else m.floors.forEach(f => { const c = chip('floor' + f.id, f.n, getFloorNote(f), f.status === 'built' ? '' : f.status === 'building' ? 'key' : 'empty', BASE_COLORS[f.id]); c.floorY = things.get('floor' + f.id).floorY; c.rank = 1; });
        chips.forEach((c, id) => { if (!c.used) { c.el.remove(); chips.delete(id); } });
        dirty = true;
    }
    function layoutLabels() {
        const w = host.clientWidth, h = host.clientHeight, taken = [], px = p => { p.project(cam); return [(p.x + 1) / 2 * w, (1 - p.y) / 2 * h]; };
        const show = (c, x, y) => { c.el.style.visibility = 'visible'; c.el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`; };
        const all = [...chips.values()]; all.forEach(c => { if (!c.w) { c.w = c.el.offsetWidth; c.h = c.el.offsetHeight; } if (!showLabels) c.el.style.visibility = 'hidden'; });
        if (!showLabels) return;
        if (view === 'tower') { // sloupec: žádný popisek nechybí, jen se rozestoupí
            const [tx, tz] = BASE_PLACE.tower, side = Math.max(...cube(tx, tz, 15, 15, 0, towerTop).map(p => px(p)[0])) + 10, list = all.map(c => ({ c, y: px(V(tx, c.floorY, tz))[1] - c.h / 2 })).sort((a, b) => a.y - b.y);
            const top = w < 640 ? 50 : 12; let floor = h - 62;
            const tight = list.reduce((a, o) => a + o.c.h + 3, 0) > floor - top; // nízký displej: zbydou jen názvy
            if (tight && !labelBox.classList.contains('tight')) { labelBox.classList.add('tight'); all.forEach(c => { c.w = 0; }); return layoutLabels(); }
            list.forEach((o, i) => { o.y = Math.max(o.y, i ? list[i - 1].y + list[i - 1].c.h + 3 : top); });
            for (let i = list.length - 1; i >= 0; i--) { list[i].y = Math.min(list[i].y, floor - list[i].c.h); floor = list[i].y - 3; }
            return list.forEach(o => show(o.c, Math.max(6, Math.min(side, w - o.c.w - 6)), o.y));
        }
        all.sort((a, b) => a.rank - b.rank).forEach(c => {
            const [ax, ay] = px(c.at.clone()), spot = [[0, 0], [0, -0.7], [-0.45, 0], [0.45, 0], [0, 0.6], [0, -1.4]].map(([i, j]) => [ax + (i - 0.5) * c.w, ay + (j - 1) * c.h])
                .find(([x, y]) => x >= 2 && y >= 2 && x + c.w <= w - 2 && y + c.h <= h - 56 && !taken.some(t => x < t[2] + 3 && x + c.w > t[0] - 3 && y < t[3] + 2 && y + c.h > t[1] - 2));
            if (!spot) { c.el.style.visibility = 'hidden'; return; }
            taken.push([spot[0], spot[1], spot[0] + c.w, spot[1] + c.h]); show(c, ...spot);
        });
    }

    // --- Kamera ---
    const look = { a: 0.62, e: 0.52, zoom: 1, v: 0, px: 0, pz: 0 }, goal = { ...look };
    // Najde nejmenší vzdálenost, ze které jsou vidět všechny body. l, r, t, b = jak velká část obrazu je volná na každou stranu.
    function frameOn(points, dir, right, up, l, r, t, b) {
        const ty = Math.tan(cam.fov * Math.PI / 360), tx = ty * cam.aspect, q = points.map(p => [p.dot(right), p.dot(up), p.dot(dir)]); let lo = 20, hi = 800, c = [0, 0];
        for (let i = 0; i < 26; i++) {
            const R = (lo + hi) / 2; let u0 = -1e9, u1 = 1e9, v0 = -1e9, v1 = 1e9;
            q.forEach(([u, v, d]) => { const s = Math.max(1, R - d); u0 = Math.max(u0, u - s * tx * r); u1 = Math.min(u1, u + s * tx * l); v0 = Math.max(v0, v - s * ty * t); v1 = Math.min(v1, v + s * ty * b); });
            if (u0 <= u1 && v0 <= v1) { hi = R; c = [(u0 + u1) / 2, (v0 + v1) / 2]; } else lo = R;
        }
        return { r: hi, at: right.clone().multiplyScalar(c[0]).addScaledVector(up, c[1]) };
    }
    const cube = (x, z, w, d, y0, y1) => [-1, 1].flatMap(a => [-1, 1].flatMap(b => [V(x + a * w / 2, y0, z + b * d / 2), V(x + a * w / 2, y1, z + b * d / 2)]));
    function setView(v) {
        view = v; labelBox.classList.remove('tight'); chips.forEach(c => { c.w = 0; }); Object.assign(goal, { v: v === 'tower' ? 1 : 0, e: v === 'tower' ? 0.2 : host.clientWidth < 640 ? 0.72 : 0.52, zoom: 1, px: 0, pz: 0 });
        host.querySelectorAll('[data-do=base], [data-do=tower]').forEach(b => b.setAttribute('aria-pressed', b.dataset.do === v));
        if (model) applyLabels(model);
    }
    function moveCam(dt) {
        const s = calm ? 1 : 1 - Math.exp(-dt * 7); let moved = false;
        for (const k in look) { const d = goal[k] - look[k]; if (Math.abs(d) > 0.0004) { look[k] += d * s; moved = true; } }
        if (!moved && !dirty) return false;
        const dir = V(Math.sin(look.a) * Math.cos(look.e), Math.sin(look.e), Math.cos(look.a) * Math.cos(look.e)), right = V(Math.cos(look.a), 0, -Math.sin(look.a)), up = dir.clone().cross(right);
        const w = host.clientWidth, h = host.clientHeight, narrow = w < 640, foot = 1 - 2 * 62 / h, [tx, tz] = BASE_PLACE.tower;
        const size = narrow ? 0.74 : 0.97; // na úzkém telefonu smí kraje pozemku přesahovat, jinak by byly budovy moc malé
        const A = frameOn([...cube(0, 0, 116 * size, 86 * size, -2, 0), ...cube(tx, tz, 14, 14, 0, towerTop + 4)], dir, right, up, 0.98, 0.98, narrow ? 0.8 : 0.95, narrow ? foot : 0.96);
        const B = frameOn(cube(tx, tz, 15, 15, 0, towerTop + 7), dir, right, up, 0.95, 1 - 2 * (narrow ? 166 : 210) / w, 0.92, foot);
        const r = (A.r + (B.r - A.r) * look.v) / look.zoom, t = A.at.lerp(B.at, look.v).add(V(look.px, 0, look.pz));
        cam.position.copy(t).addScaledVector(dir, r); cam.lookAt(t); cam.updateMatrixWorld();
        return true;
    }
    const turn = (dx, dy) => { goal.a -= dx; goal.e = Math.max(0.06, Math.min(1.35, goal.e + dy)); };
    const pan = (dx, dy) => { const f = 0.16 / goal.zoom, c = Math.cos(look.a), s = Math.sin(look.a), lim = n => Math.max(-45, Math.min(45, n)); goal.px = lim(goal.px - (dx * c + dy * s) * f); goal.pz = lim(goal.pz - (dy * c - dx * s) * f); };
    const zoomBy = f => { goal.zoom = Math.max(0.75, Math.min(4, goal.zoom * f)); };

    // --- Ovládání: tah otáčí, dva prsty nebo pravé tlačítko posouvají. Svislý tah prstem dál posouvá stránku. ---
    const fingers = new Map(); let travel = 0, pinch = 0;
    function pickAt(ev) {
        const r = canvas.getBoundingClientRect();
        ray.setFromCamera({ x: (ev.clientX - r.left) / r.width * 2 - 1, y: 1 - (ev.clientY - r.top) / r.height * 2 }, cam);
        const hits = ray.intersectObjects(picks.children).map(h => h.object.userData), solid = hits.find(h => view === 'tower' ? h.id !== 'yard' : !h.ghost) || hits[0]; // z dálky má hotová budova přednost před plánem
        if (!solid) return null;
        return view === 'base' && /^floor/.test(solid.id) ? 'tower' : solid.id;
    }
    let marked = null;
    function mark(id) {
        if (marked === id) return;
        marked = id; dirty = true;
        chips.forEach(c => c.el.classList.toggle('on', c.id === id));
        const t = id && id !== 'tower' && id !== 'yard' && things.get(id);
        hover.visible = !!(t && t.pick);
        if (hover.visible) { hover.position.copy(t.pick.position); hover.scale.copy(t.pick.scale).multiplyScalar(1.01); }
        canvas.style.cursor = id ? 'pointer' : 'grab';
    }
    canvas.addEventListener('pointerdown', e => { fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 1) travel = 0; else travel = 99; pinch = 0; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => {
        const f = fingers.get(e.pointerId);
        if (!f) return e.pointerType === 'mouse' && mark(pickAt(e));
        const dx = e.clientX - f[0], dy = e.clientY - f[1]; f[0] = e.clientX; f[1] = e.clientY; travel += Math.abs(dx) + Math.abs(dy);
        if (fingers.size === 2) { const [p, q] = [...fingers.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pinch) zoomBy(d / pinch); pinch = d; return pan(dx / 2, dy / 2); }
        if (e.buttons === 2 || e.shiftKey) return pan(dx, dy);
        turn(dx * 0.006, e.pointerType === 'mouse' ? dy * 0.005 : 0);
    });
    const up = e => { const one = fingers.size === 1; fingers.delete(e.pointerId); pinch = 0; if (e.type === 'pointerup' && one && travel < 8) { const id = pickAt(e); if (id === 'tower') setView('tower'); else if (id) openBaseItem(id); } };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('pointerleave', () => mark(null));
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); zoomBy(e.deltaY < 0 ? 1.12 : 0.9); }, { passive: false }); // bez Ctrl se dál posouvá stránka
    canvas.addEventListener('keydown', e => { const k = { ArrowLeft: () => turn(0.15, 0), ArrowRight: () => turn(-0.15, 0), ArrowUp: () => turn(0, 0.08), ArrowDown: () => turn(0, -0.08), '+': () => zoomBy(1.2), '-': () => zoomBy(1 / 1.2) }[e.key]; if (k) { e.preventDefault(); k(); } });
    host.querySelector('.b3-tools').addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return; const d = b.dataset.do;
        if (d === 'base' || d === 'tower') setView(d); else if (d === 'in') zoomBy(1.3); else if (d === 'out') zoomBy(1 / 1.3); else if (d === 'flat') setBaseMode('flat');
        else { showLabels = !showLabels; b.setAttribute('aria-pressed', showLabels); dirty = true; }
    });
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); stop(); base3d.view = null; base3d.mode = 'flat'; showFlatBase('Telefon 3D vypnul, ukazuju plochou verzi.'); });

    // --- Denní doba a počasí ---
    let night = -1;
    const mix = (a, b, t) => '#' + new T.Color(a).lerp(new T.Color(b), t).getHexString();
    function applySky(m) {
        const bad = m.weather === 'rain' || m.weather === 'storm' || m.weather === 'snow', dusk = 1 - Math.abs(night - 0.5) * 2;
        const pair = [0, 1].map(i => mix(mix(mix(BASE_SKY.day[i], BASE_SKY.rain[i], bad ? 0.85 : 0), BASE_SKY.night[i], night), BASE_SKY.dusk[i], bad ? dusk * 0.4 : dusk * 0.9));
        host.style.background = `linear-gradient(${pair[0]}, ${pair[1]})`;
        const h = Math.max(6, Math.min(20, m.hour)), arc = (h - 6) / 14 * Math.PI;
        sun.position.set(Math.cos(arc) * 80, 40 + Math.sin(arc) * 60, 62); sun.color.set(mix(mix('#fff3df', '#ffb27a', dusk), '#8fa4ff', night)); sun.intensity = (bad ? 1.3 : 2.5) * (1 - night) + 0.7 * night;
        hemi.color.set(mix('#e6efff', '#6f78d8', night)); hemi.groundColor.set(mix('#7a7891', '#2c2a55', night)); hemi.intensity = (bad ? 1.9 : 1.55) * (1 - night) + 0.95 * night;
        litMat.emissiveIntensity = night * 1.0; litMat.color.set(mix('#5d86b8', '#1d2440', night)); glowMat.opacity = night * 0.75; starMat.opacity = bad ? 0 : night * 0.8;
        drops.visible = bad; drops.material.size = m.weather === 'snow' ? 0.75 : 0.4; drops.userData.v = m.weather === 'snow' ? 7 : 55;
        gl.shadowMap.needsUpdate = true; dirty = true;
        const w = WEATHER_TYPES.find(x => x.id === m.weather) || WEATHER_TYPES[0];
        info.textContent = `Den ${state.day}, ${String(m.hour).padStart(2, '0')} h · ${night > 0.6 && w.id === 'sun' ? '🌙 Jasná noc' : w.n}`;
    }

    function refresh() {
        const m = getBaseModel(), text = JSON.stringify(m);
        if (text === modelText) return;
        const sky = !model || model.weather !== m.weather || model.hour !== m.hour || model.night !== m.night;
        modelText = text; model = m;
        things.forEach(t => { t.seen = t === yardLabel; });
        applySite(m); applyTower(m); applyYard(m);
        things.forEach((t, id) => { if (!t.seen) { drop(t.group); if (t.pick) picks.remove(t.pick); things.delete(id); } });
        if (sky) { night = m.night; applySky(m); }
        applyLabels(m); first = false;
        spinning = []; scene.traverse(o => { const u = o.userData; if (u.spin || u.blink || u.swing || u.hook || u.float !== undefined) spinning.push(o); });
    }

    // --- Smyčka: kreslí jen když je základna na obrazovce ---
    let raf = 0, last = 0, clock = 0, poll = 0, spinning = [], onScreen = true, slow = [], low = false;
    function animate(dt) {
        let busy = false;
        spinning.forEach(o => { const u = o.userData; if (u.spin) o.rotation.y += u.spin * dt; if (u.blink) o.visible = clock % 1.6 < 1; if (u.swing) o.rotation.y = Math.sin(clock * 0.28) * 1.1 - 1.7; if (u.hook) o.position.y = 1.2 + Math.sin(clock * 0.5) * 1.6; if (u.float !== undefined) o.position.y = 0.2 + Math.sin(clock * 1.1 + u.float) * 0.09; });
        things.forEach(t => { if (!t.born || !t.group) return; const k = Math.min(1, (clock - t.born) / 0.7); t.group.scale.y = k < 1 ? 1 - Math.pow(1 - k, 3) * Math.cos(k * 7) : 1; if (k >= 1) t.born = 0; busy = true; });
        for (let i = moving.length - 1; i >= 0; i--) {
            const m = moving[i]; m.t += dt / 5; busy = true;
            const n = m.path.length - 1, f = Math.min(n - 1e-6, m.t * n), s = Math.floor(f), q = f - s, e = q * q * (3 - 2 * q), a = m.path[s], b = m.path[s + 1], da = Math.atan2(Math.sin(b[2] - a[2]), Math.cos(b[2] - a[2]));
            m.g.position.set(a[0] + (b[0] - a[0]) * e, 0, a[1] + (b[1] - a[1]) * e); m.g.rotation.y = a[2] + da * Math.min(1, e * 1.4);
            if (m.t >= 1) { moving.splice(i, 1); if (m.leaving) drop(m.g); }
        }
        if (drops.visible) { const p = drops.geometry.attributes.position; for (let i = 1; i < p.array.length; i += 3) { p.array[i] -= drops.userData.v * dt * (0.8 + (i % 7) * 0.06); if (p.array[i] < 0) p.array[i] += 50; } p.needsUpdate = true; }
        if (busy) gl.shadowMap.needsUpdate = true;
    }
    let size = '';
    function resize() {
        const w = host.clientWidth, h = host.clientHeight, dpr = low ? 1 : Math.min(window.devicePixelRatio || 1, 2); if (!w || !h || size === [w, h, dpr].join()) return;
        size = [w, h, dpr].join(); labelBox.classList.remove('tight'); gl.setPixelRatio(dpr); gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); chips.forEach(c => { c.w = 0; }); dirty = true;
    }
    function draw(dt) {
        if (!calm) animate(dt);
        const moved = moveCam(dt);
        if (moved || dirty) layoutLabels();
        if (calm && !moved && !dirty) return;
        dirty = false; gl.render(scene, cam);
    }
    function frame(now) {
        if (!canvas.offsetParent || document.hidden || !onScreen) { raf = 0; return; }
        raf = requestAnimationFrame(frame);
        const ms = now - last; if (ms < 30) return; // 30 snímků za vteřinu stačí a šetří baterii
        last = now; const dt = Math.min(0.1, ms / 1000); clock += dt; poll += dt;
        if (poll > 1) { poll = 0; refresh(); }
        const t0 = performance.now(); draw(dt); watch(Math.max(ms - 34, performance.now() - t0));
    }
    // Slabý telefon: nejdřív se vypnou stíny a jemné rozlišení, pak se přepne na plochou verzi
    function watch(ms) {
        if (getBaseMode() !== 'auto' || slow === null || clock < 1) return;
        slow.push(ms); if (slow.length < 40) return;
        const mid = slow.sort((a, b) => a - b)[20]; slow = [];
        if (mid < 26) { slow = null; return; }
        if (!low) { low = true; gl.shadowMap.enabled = false; sun.castShadow = false; scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); resize(); }
        else { stop(); base3d.mode = 'flat'; showFlatBase('Na tomhle telefonu se 3D trhalo, ukazuju plochou verzi.'); }
    }
    function start() { resize(); refresh(); if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    function stop() { cancelAnimationFrame(raf); raf = 0; }
    new IntersectionObserver(e => { onScreen = e[0].isIntersecting; if (onScreen && !raf && canvas.offsetParent) start(); }).observe(host);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && !raf && canvas.offsetParent) start(); });
    new ResizeObserver(() => { if (canvas.offsetParent) { resize(); if (calm) draw(0); } }).observe(host);
    setView('base'); Object.assign(look, goal);
    return { start, stop, setView, refresh, pickAt, things, cars, chips, moving, scene, gl, cam, running: () => !!raf, step: dt => { clock += dt; refresh(); draw(dt); }, snap: () => { Object.assign(look, goal); dirty = true; draw(0); } };
}
