// ============================================================
// MAPA JAKO 3D STŮL (záložka Mapa)
// Ukazuje skutečné vozy, lodě a letadla ze stavu hry a nic v něm nemění. Krajinu a modely staví table3d.js, trasy routes.js.
// Původní mapa z map.js zůstává jako druhá volba a jako záloha pro zařízení, která 3D nezvládnou.
// ============================================================

const MAP_MODE_KEY = 'jirstan_mapa3d', MAP_PARKED = 6; // kolik stojících vozů je u jednoho města vidět, zbytek je v kartě
const map3d = { box: null, view: null, mode: null, why: '', big: false, loading: false };

function getMapMode() {
    if (!map3d.mode) { try { map3d.mode = localStorage.getItem(MAP_MODE_KEY); } catch (e) { /* prohlížeč úložiště nepovolil */ } }
    return map3d.mode = map3d.mode === 'flat' || map3d.mode === '3d' ? map3d.mode : 'auto';
}
// Kdo má 3D základnu vypnutou, dostane i mapu bez 3D, dokud si sám nevybere jinak
function isMapFlat() { return getMapMode() === 'flat' || (getMapMode() === 'auto' && (!!map3d.why || getBaseMode() === 'flat')); }
function setMapMode(mode) {
    map3d.mode = mode; map3d.why = '';
    try { localStorage.setItem(MAP_MODE_KEY, mode); } catch (e) { /* volba platí jen teď */ }
    fixMapSize(); renderMap();
}
function leaveMap3d(why) { if (map3d.view) map3d.view.stop(); map3d.view = null; map3d.mode = 'auto'; map3d.why = why; fixMapSize(); renderMap(); }

const loadScriptOnce = (() => { const jobs = {}; return src => jobs[src] = jobs[src] || new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { delete jobs[src]; no(new Error(src)); }; document.head.appendChild(s); }); })();

// Volá fixMapSize(). Vrací true, když mapu obstará 3D stůl.
function showMap3d() {
    const place = document.getElementById('map-box'); if (!place) return false;
    if (!map3d.box) {
        const box = map3d.box = document.createElement('div'); box.className = 'm3';
        box.innerHTML = '<div class="m3-scene"><div class="b3-wait">Stavím krajinu…</div></div><p class="m3-why" role="status" hidden></p><div class="b3-seg b3-mode" role="group" aria-label="Podoba mapy"><button type="button" data-mode="3d">3D stůl</button><button type="button" data-mode="flat">Mapa</button><button type="button" data-do="big" aria-pressed="false">Zvětšit</button></div>';
        box.querySelector('.b3-mode').onclick = e => { const b = e.target.closest('button'); if (b) b.dataset.do === 'big' ? setMapBig(!map3d.big) : setMapMode(b.dataset.mode); };
        place.appendChild(box);
    }
    const { box } = map3d, flat = isMapFlat(), why = box.querySelector('.m3-why');
    place.classList.toggle('is-3d', !flat);
    box.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', (b.dataset.mode === 'flat') === flat));
    why.hidden = !(flat && map3d.why); why.textContent = map3d.why;
    if (flat) { if (map3d.view) map3d.view.stop(); return false; }
    if (!map3d.view && !place.getClientRects().length) return true; // mapa se staví, až když ji hráč otevře, ne při startu hry
    initWeatherOverlay();
    if (map3d.view) { map3d.view.start(); return true; }
    if (map3d.loading) return true;
    map3d.loading = true;
    Promise.all([window.THREE || loadScriptOnce('lib/three.min.js'), window.JIRSTAN_MAPA || loadScriptOnce('lib/mapa.js')]).then(() => new Promise(done => setTimeout(done, 30))).then(() => {
        map3d.loading = false; if (isMapFlat()) return;
        map3d.view = createMap3d(window.THREE, box.querySelector('.m3-scene')); map3d.view.start();
    }).catch(e => { map3d.loading = false; console.warn('3D mapa:', e); leaveMap3d(window.THREE ? 'Tohle zařízení 3D neumí, ukazuju obyčejnou mapu.' : '3D se nepodařilo načíst, ukazuju obyčejnou mapu.'); });
    return true;
}

// Mapa přes celé okno. Okna hry se otevírají nad ní.
function setMapBig(on) {
    const place = document.getElementById('map-box'); if (!place || map3d.big === on) return;
    if (on) { map3d.home = document.createComment('mapa'); place.before(map3d.home); document.body.appendChild(place); } else map3d.home.replaceWith(place);
    map3d.big = on; place.classList.toggle('m3-big', on);
    const b = map3d.box.querySelector('[data-do=big]'); b.textContent = on ? 'Zmenšit' : 'Zvětšit'; b.setAttribute('aria-pressed', on);
    fixMapSize();
}

// Z karty v seznamu jízd rovnou na mapu
function showOnMap(kind, id) {
    if (!document.getElementById('tab-dispatch').classList.contains('active')) return followOnMap(id, false, kind); // odjinud se mapa nejdřív otevře
    if (isMapFlat()) return showOnFlatMap(kind, id);
    if (!map3d.view) return;
    map3d.view.choose({ key: kind + ':' + id }, true);
    const box = document.getElementById('map-box'), r = box.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) box.scrollIntoView({ block: 'center', behavior: isBaseCalm() ? 'instant' : 'smooth' });
}

// --- Co je na mapě ---

// Všechny vozy, lodě a letadla: na cestě i ta, co stojí. Auta na lodi do Ameriky a zpátky na mapě nejsou.
function getMapFleet() {
    const now = getGameMinute(), out = [], add = (list, kind) => (list || []).forEach(v => {
        if (!v || (kind === 'truck' && !v.job && v.handlingUntil > now)) return;
        const from = getTripStart(v, kind), to = v.job && CITIES[v.job.dest] ? v.job.dest : null;
        out.push({ key: kind + ':' + v.id, kind, id: String(v.id), type: v.type, model: v.model, color: v.color, trailer: kind === 'truck' && v.trailer ? String(v.trailer.n || ' ') : '', convoy: kind === 'truck' ? getConvoyLook(v) : '', from, to, p: Math.max(0, Math.min(100, numOr(v.progress, 0))) / 100, broken: !!v.isBroken, vip: !!(v.job && v.job.isVIP), v });
    });
    add(state.vehicles, 'truck'); add(state.ships, 'ship'); add(state.planes, 'plane');
    return out;
}
const getTripMark = v => v.lastTrip ? v.lastTrip.to + v.lastTrip.at : ''; // podle toho se pozná nové doručení
const hoursLeft = until => { const h = Math.max(1, Math.ceil((until - getGameMinute()) / 60)); return h + ' h'; };
function getMapStatus(c) {
    const { v, kind } = c, now = getGameMinute();
    if (v.isBroken) return 'Stojí, má poruchu.';
    if (!v.job) return v.handlingUntil > now ? `Vykládá a chystá se na další cestu, ještě ${hoursLeft(v.handlingUntil)}.` : c.from === 'Jirstanov' ? 'Stojí na základně a čeká na zakázku.' : 'Stojí tady a čeká na zakázku.';
    if (v.awaitingUnload) return 'Kotví v přístavu a čeká, co s nákladem.';
    const pct = Math.floor(c.p * 100) + ' % cesty', note = kind === 'truck' ? getRoadNote(v) : '';
    if (note) return `${note.slice(0, -1)} (${pct}).`;
    if (kind === 'truck') {
        const d = state.drivers.find(x => String(x.id) === String(v.driverId));
        if (!d) return `Stojí, nemá řidiče (${pct}).`;
        if (d.restUntil > now) return `Řidič spí, pojede za ${hoursLeft(d.restUntil)} (${pct}).`;
        if (numOr(v.dayKm, 0) >= 800) return `Dnes už najel 800 km, dál pojede ráno (${pct}).`;
    }
    const left = v.job.deadline ? v.job.deadline - now : 0, eta = getArrival(v, kind); // v kolik dojede, umí až satelity (vyzkum-objevy.js)
    return pct + (eta && left >= 0 ? `, ${eta}.` : left > 0 ? `, doručit do ${hoursLeft(v.job.deadline)}.` : left < 0 ? ', jede po termínu.' : '.');
}
function getMapCrew(c) {
    if (c.kind === 'ship') return 'Lodní posádka';
    if (c.kind === 'plane') return 'Piloti';
    const d = state.drivers.find(x => String(x.id) === String(c.v.driverId)); return d ? driverWord(d) + ' ' + d.name : 'Bez řidiče';
}

// --- Scéna a ovládání ---

function createMap3d(T, host) {
    const phone = matchMedia('(max-width:768px), (pointer:coarse)').matches, el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; if (tag === 'button') e.type = 'button'; return e; };
    host.innerHTML = `<canvas tabindex="0" role="img" aria-label="3D mapa s vozy. Šipkami se posouváš, plus a minus přibližují. Stejné jízdy jsou i v seznamu vedle mapy."></canvas><div class="b3-labels m3-labels" aria-hidden="true"></div><button type="button" class="b3-info" title="Kalendář ročních období"></button>
        <section class="m3-card" aria-live="polite" hidden></section>
        <div class="b3-seg m3-places" role="group" aria-label="Která část světa">${Object.entries(MAP_TABLES).map(([id, r]) => `<button type="button" data-t="${id}">${r.n}</button>`).join('')}</div>
        <div class="b3-seg m3-zoom"><button type="button" data-z="turn" aria-label="Otočit">↻</button><button type="button" data-z="out" aria-label="Oddálit">−</button><button type="button" data-z="in" aria-label="Přiblížit">+</button></div>`;
    const canvas = host.querySelector('canvas'), box = host.querySelector('.m3-labels'), info = host.querySelector('.b3-info'), cardBox = host.querySelector('.m3-card'), places = host.querySelector('.m3-places');
    info.onclick = () => openSeasons();
    // Chrome na dotyku připíše klepnutí na malé tlačítko raději velké scéně pod ním. Platí to, na co prst opravdu dosedl.
    let touched = null;
    host.addEventListener('pointerdown', e => { touched = e.pointerType === 'touch' ? e.target : null; }, true);
    host.addEventListener('click', e => { const key = touched && touched.closest('button'); touched = null; if (!key || key.contains(e.target)) return; e.stopPropagation(); e.preventDefault(); key.click(); }, true);

    const gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false; const warm = createWarmUp(gl, host, 'Stavím krajinu…');
    const cam = new T.PerspectiveCamera(32, 1, 1, 600), tmp = new T.Vector3(), tables = {}, fleet = new Map(), MAX = 6;
    let name = 'eu', calm = isBaseCalm(), pick = null, follow = false, dirty = true, W = 0, H = 0, raf = 0, last = 0, clock = 0, poll = 9, dark = -1, shade = 9, onScreen = true, low = false, slow = [], cities = {}, lift = 0;
    const look = {}, goal = {}; for (const [id, r] of Object.entries(MAP_TABLES)) { const [x, z] = r.xz(r.home); look[id] = { x, z, zoom: r.home[2], yaw: 0 }; goal[id] = { ...look[id] }; }

    function table(id = name) {
        if (!tables[id]) {
            if (phone) for (const k in tables) dropTable(k); // telefon drží v paměti jen jeden stůl
            tables[id] = buildMapTable(T, id, { phone }); tables[id].cars = new Map(); if (low) tables[id].sun.castShadow = false; dark = -1; shade = 9;
        }
        return tables[id];
    }
    function dropTable(id) { tables[id].dispose(); delete tables[id]; }
    function goTable(id) { if (id === name && tables[id]) return; name = id; table(); dirty = true; poll = 9; labels.forEach(t => t.e.remove()); labels.clear(); places.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === id)); route(); }

    // --- Vozy: mezi dvěma minutami hry se posouvají plynule ---
    function refresh() {
        const now = performance.now(), seen = new Set(), groups = {}; let again = false; cities = {};
        getMapFleet().forEach(n => {
            seen.add(n.key); let c = fleet.get(n.key); const trip = n.to ? n.from + '>' + n.to + '>' + (n.v.job.id || '') : n.from;
            // Vůz, na který se hráč dívá, dojede až do cíle a chvíli tam počká. Teprve pak ho mapa ukáže tam, kde ho má hra.
            if (c && !c.end && c.path && c.trip !== trip && pick === c && getTripMark(n.v) !== c.mark && n.v.lastTrip && n.v.lastTrip.to === c.to) { const took = calm ? 1 : Math.max(600, (1 - c.shown) * 3000); Object.assign(c, { end: { ...n.v.lastTrip, until: now + took + 5000 }, start: c.shown, target: 1, p: 1, at: now, took }); }
            if (c && c.end) {
                if (pick === c && (!n.to || now < c.end.until)) { c.v = n.v; c.end.next = n.to; c.ahead = null; const x = cities[c.to] = cities[c.to] || { here: [], coming: [] }; x.here.push(c); return; }
                c.end = null; c.trip = ''; c.shown = 0; c.onward = pick === c && !!n.to;
            }
            if (!c || c.trip !== trip) { const fresh = !c, p = c && c.onward ? 0 : n.p; c = c || { shown: 0 }; Object.assign(c, { trip, mark: getTripMark(n.v), path: n.to ? mapRoutes.path(n.kind, n.from, n.to) : null, start: p, target: n.p, shown: p, at: now, took: c.onward ? 2500 : 1, onward: false }); fleet.set(n.key, c); if (!fresh) dirty = true; if (pick === c) again = true; }
            else if (n.p !== c.target) { const far = Math.abs(n.p - c.shown) > 0.2; c.took = far ? pick === c ? 2500 : 1 : Math.min(3500, Math.max(300, now - c.at)); c.start = far && pick !== c ? n.p : c.shown; c.target = n.p; c.at = now; }
            Object.assign(c, n);
            if (n.to) { const k = c.path.key; (groups[k] = groups[k] || []).push(c); (cities[n.to] = cities[n.to] || { here: [], coming: [] }).coming.push(c); }
            else (cities[n.from] = cities[n.from] || { here: [], coming: [] }).here.push(c);
        });
        fleet.forEach((c, k) => { if (!seen.has(k)) { fleet.delete(k); dirty = true; if (pick && pick.key === k) choose(null); } });
        if (again) { cardKeys = ''; if (follow && !homeOf(pick)) follow = false; route(); }
        // Víc vozů na stejné cestě jede za sebou, ne v sobě
        Object.values(groups).forEach(g => { g.sort((a, b) => isConvoyRide(a.v) && isConvoyRide(b.v) ? a.v.job.order - b.v.job.order : b.p - a.p); g.forEach((c, i) => { c.rank = i; c.ahead = g[i - 1]; }); });
        Object.values(cities).forEach(x => ['truck', 'ship', 'plane'].forEach(kind => x.here.filter(c => c.kind === kind).forEach((c, i) => { c.slot = i; })));
        const night = getNightLevel(); if (Math.abs(night - dark) > 0.01) { dark = night; table().night(night); host.style.background = `linear-gradient(${mix('#4f93e0', '#090a1f', night)}, ${mix('#cfe5fa', '#221d52', night)})`; dirty = true; }
        if (table().season(getSeasonLook())) dirty = true;
        if (table().scene.userData.billboard(getRunningPoster(), () => { dirty = true; shade = 9; })) { dirty = true; shade = 9; }
        const text = `Den ${state.day}, ${String(state.hour).padStart(2, '0')} h · ${getSeason().n} · ${getWeatherName()}`; if (info.textContent !== text) info.textContent = text;
        card(); showDepots(); marks();
    }
    const mix = (a, b, t) => '#' + new T.Color(a).lerp(new T.Color(b), t).getHexString();
    // Kde vůz je: [délka, šířka] a kousek před a za ním kvůli směru
    function where(c, now) {
        if (!c.path) return { p: mapRoutes.at(c.from) };
        c.shown = calm ? c.target : c.start + (c.target - c.start) * Math.min(1, (now - c.at) / c.took);
        const r = MAP_TABLES[name], gap = (c.kind === 'ship' ? 4.6 : c.kind === 'plane' ? 3.8 : c.type === 'semi' ? 3.3 : 2.4) * r.car / r.k; let d = c.shown * c.path.len;
        if (c.ahead && c.ahead.d !== undefined && c.ahead.d - d < gap) d = c.ahead.d - gap;
        c.d = d; if (d < -gap / 2 && pick !== c) return null; // ještě čeká ve městě, až se cesta uvolní
        d = Math.max(0, d); const e = 0.24 * (r.sea ? 3 : 1);
        return { p: mapRoutes.spot(c.path, d), f: mapRoutes.spot(c.path, d + e), b: mapRoutes.spot(c.path, d - e) };
    }
    function move(now) {
        const t = table(), { r, cars } = t, zoom = look[name].zoom, big = Math.max(1, Math.min(1.5, 2.7 / zoom)), night = dark > 0.35;
        fleet.forEach((c, key) => {
            let o = cars.get(key); const land = c.kind === 'truck', form = [c.type, c.model, c.trailer, c.color, c.convoy].join('|');
            const off = (land && r.sea) || (!c.path && c.slot >= MAP_PARKED), q = off ? null : where(c, now);
            c.on = !!q && r.has(q.p, 0.5); if (!c.on) { if (o) o.g.visible = false; return; }
            if (o && o.form !== form) { t.dropCar(o); o = null; }
            if (!o) { o = t.addCar(c); o.form = form; cars.set(key, o); shade = 9; }
            let [x, z] = r.xz(q.p), y = land ? t.GROUND + 0.02 : t.WATER + 0.02, turn = o.g.rotation.y, edge = Math.min(1, Math.min(q.p[0] - r.lng[0], r.lng[1] - q.p[0], q.p[1] - r.lat[0], r.lat[1] - q.p[1]) - 0.4);
            if (c.path) {
                const [fx, fz] = r.xz(q.f), [bx, bz] = r.xz(q.b), L = Math.hypot(fx - bx, fz - bz); if (L > 0.001) { turn = Math.atan2(fx - bx, fz - bz); if (land) { x -= (fz - bz) / L * 0.14; z += (fx - bx) / L * 0.14; } } // jede vpravo
                if (c.kind === 'plane') y = t.GROUND + 0.8 + Math.min(1, Math.min(c.shown, 1 - c.shown) * 12) * (r.sea ? 3 : 4.6);
            } else { // stojí u města
                const s = r.car; edge = 1;
                if (land) { x += (c.slot * 0.85 - 1.9) * s; z += 3.1 * s; turn = 0.5; } // vedle sebe jako na parkovišti
                else if (c.kind === 'ship') { [x, z] = r.xz(mapRoutes.port(c.from)); x += (c.slot % 3) * 1.5 * s - 1.2 * s; z += Math.floor(c.slot / 3) * 4.6 * s; turn = 0.35; }
                else { x += (0.4 + (c.slot % 3) * 2.8) * s; z -= (3 + Math.floor(c.slot / 3) * 2.8) * s; y = t.GROUND + 0.02; turn = 0.6; }
            }
            if (c.kind === 'ship') y += calm ? 0 : Math.sin(clock * 0.9 + baseHash(key) % 9) * 0.035;
            o.g.visible = true; o.g.position.set(x, y, z); o.g.rotation.y = turn; o.g.scale.setScalar(o.unit * (c.kind === 'plane' ? 0.8 + big * 0.3 : big) * Math.max(0.05, Math.min(1, edge))); o.beam.visible = night && !!c.path;
        });
        cars.forEach((o, key) => { if (!fleet.has(key)) { t.dropCar(o); cars.delete(key); shade = 9; } });
    }

    // --- Kamera ---
    function hold(q) { const r = MAP_TABLES[name]; q.zoom = Math.max(1, Math.min(MAX, q.zoom)); const k = Math.min(1, (q.zoom - 1) * 0.75) / 2; q.x = Math.max(-r.w * k, Math.min(r.w * k, q.x)); q.z = Math.max(-r.h * k, Math.min(r.h * k, q.z)); }
    function place() {
        const v = look[name], r = MAP_TABLES[name], d = Math.max(r.h * 1.28, r.w * 1.04 / Math.max(0.9, cam.aspect)) * 1.42 / v.zoom, tilt = 1.02 - Math.min(0.42, (v.zoom - 1) * 0.13);
        const near = Math.max(1, d * 0.4); if (Math.abs(near - cam.near) > near * 0.05) { cam.near = near; cam.updateProjectionMatrix(); } // blízká rovina co nejdál, ať silnice a stíny z dálky neblikají
        cam.position.set(v.x + Math.sin(v.yaw) * Math.cos(tilt) * d, Math.sin(tilt) * d, v.z + Math.cos(v.yaw) * Math.cos(tilt) * d); cam.lookAt(v.x, 0.9, v.z); cam.updateMatrixWorld();
        // Na telefonu je karta dole, proto se obraz posune nad ni
        const want = pick && cardBox.offsetWidth > W * 0.8 ? Math.round(cardBox.offsetHeight / 2) : 0; if (want !== lift) { lift = want; dirty = true; lift ? cam.setViewOffset(W, H, 0, lift, W, H) : cam.clearViewOffset(); }
    }
    const screen = p => { tmp.copy(p).project(cam); return tmp.z > 1 ? null : [(tmp.x + 1) / 2 * W, (1 - tmp.y) / 2 * H]; };
    const carAt = c => { const o = c.on && table().cars.get(c.key); return o && o.g.visible ? screen(o.g.position) : null; };
    function glide(dt) {
        const k = calm ? 1 : 1 - Math.exp(-dt * 7), v = look[name], q = goal[name]; let far = 0;
        if (follow && pick) { const o = pick.on && table().cars.get(pick.key); if (o) { q.x = o.g.position.x; q.z = o.g.position.z; } }
        hold(q); for (const n of ['x', 'z', 'zoom', 'yaw']) { const d = q[n] - v[n]; far = Math.max(far, Math.abs(d)); v[n] = Math.abs(d) < 1e-4 ? q[n] : v[n] + d * k; }
        return far > 1e-4;
    }

    // --- Popisky: důležitější má přednost, nikdy se nepřekrývají ---
    const labels = new Map(); let special = [];
    // Hvězda u města, kam je VIP nabídka, a popisek u vozu, který něco potřebuje
    // Překladiště (prekladiste.js): haly se staví jen při změně, hledání místa něco trvá
    function showDepots() { const list = state.depots ? getDepots().map(d => ({ mesto: d.mesto, stupen: d.stupen })) : [], t = table(), now = list.map(d => d.mesto + d.stupen).join(); if ((t.halls || '') === now) return; t.halls = now; t.depots(list); dirty = true; gl.shadowMap.needsUpdate = true; }
    function marks() {
        const stars = new Set((state.offers || []).filter(o => o && o.isVIP).map(o => o.dest)), list = [];
        fleet.forEach(c => { if (c.v.isBroken) list.push([c, 'Porucha', 'bad']); else if (c.v.awaitingUnload) list.push([c, 'Čeká na vyložení', 'ask']); else if (c.kind === 'truck' && isCalling(c.v)) list.push([c, 'Volá', 'ask']); else if (c.path && !c.end && isConvoyRide(c.v) && c.v.job.order === 0) list.push([c, 'Konvoj', 'vip']); else if (c.vip && c.path) list.push([c, '★ VIP', 'vip']); });
        const sign = getMapSign(), now = sign + '|' + [...stars].join() + '|' + list.map(x => x[0].key + x[1]).join(); if (now === marks.was) return; marks.was = now; marks.sign = sign; marks.stars = stars; special = list; dirty = true; labels.forEach(t => t.e.remove()); labels.clear();
    }
    marks.stars = new Set(); marks.sign = '';
    function layout() {
        // Místo pod tlačítky a kartou je obsazené, popisky se jim vyhnou
        const h = host.getBoundingClientRect(), taken = [...host.parentElement.querySelectorAll('.b3-seg, .b3-info, .m3-card')].map(e => e.getBoundingClientRect()).filter(b => b.width).map(b => [b.left - h.left, b.top - h.top, b.right - h.left, b.bottom - h.top]);
        const show = new Set(), put = (id, text, cls, p, w8) => {
            if (!p) return; let t = labels.get(id); if (!t) { const e = el('span', text, cls); box.append(e); t = { e, w: e.offsetWidth || 70, h: e.offsetHeight || 24 }; labels.set(id, t); }
            const x = Math.round(p[0] - t.w / 2), y = Math.round(p[1] - t.h - w8), R = [x - 3, y - 2, x + t.w + 3, y + t.h + 2];
            if (R[2] < 0 || R[0] > W || R[3] < 0 || R[1] > H || taken.some(o => o[0] < R[2] && o[2] > R[0] && o[1] < R[3] && o[3] > R[1])) return;
            taken.push(R); show.add(id); t.at = R; t.e.style.transform = `translate(${x}px,${y}px)`;
        };
        special.forEach(([c, text, cls]) => put(c.key, text, cls, carAt(c), 14));
        if (marks.sign) put('cedule', marks.sign, 'cedule', screen(table().spotOf('Jirstanov')), 34); // plakát nebo jméno firmy nad základnou (povest.js)
        if (state.depots) getDepots().forEach(d => put('hala:' + d.mesto, 'Překladiště', 'home', screen(table().depotOf(d.mesto)), 4));
        const rank = n => (pick && pick.key && pick.to === n ? 40 : 0) + (n === 'Jirstanov' ? 20 : 0) + (marks.stars.has(n) ? 10 : 0) + getMapTown(n)[0];
        table().names.slice().sort((a, b) => rank(b) - rank(a)).forEach(n => put('city:' + n, n === 'Jirstanov' ? 'Jirstanov · základna' : (marks.stars.has(n) ? '★ ' : '') + n, n === 'Jirstanov' ? 'home' : marks.stars.has(n) ? 'vip' : '', screen(table().spotOf(n)), 4));
        labels.forEach((t, id) => { const on = show.has(id); t.on = on; t.e.style.visibility = on ? 'visible' : 'hidden'; });
    }

    // --- Karta vozu a města ---
    let cardKeys = '';
    const button = (text, run, cls) => { const b = el('button', text, cls); b.onclick = run; return b; };
    // Text, ve kterém jde na jméno auta nebo řidiče kliknout (prokliky.js)
    const link = (tag, where, text, part = text) => { const e = el(tag, text); if (where && text.includes(part)) { const b = el('button', part, 'jit'); b.type = 'button'; b.dataset.jit = where; const [a, ...z] = text.split(part); e.replaceChildren(a, b, z.join(part)); } return e; };
    const shut = () => { const b = button('×', () => choose(null), 'shut'); b.setAttribute('aria-label', 'Zavřít kartu'); return b; };
    function route() { const c = pick && pick.key && fleet.get(pick.key), t = table(); t.route(c && c.path && !(c.kind === 'truck' && t.r.sea) ? c.path.pts : null, c && c.kind === 'ship'); }
    // Na kterém stole vůz právě je. Loď na otevřeném moři jen na Oceánu.
    function homeOf(c) { const p = c.path ? mapRoutes.spot(c.path, c.target * c.path.len) : mapRoutes.at(c.from), fit = id => MAP_TABLES[id].has(p, 0.6) && !(id === 'sea' && c.kind === 'truck'); return fit(name) ? name : ['eu', 'us', 'sea'].find(fit) || null; }
    function choose(what, go = false) {
        if (what && what.sign) { setMapBig(false); return openRenown(getRunningPoster() ? 'plakat' : 'jmeno'); }
        pick = what && (what.key ? fleet.get(what.key) || null : what); follow = !!(pick && pick.key && go); cardKeys = ''; dirty = true;
        if (pick && pick.key) { const at = homeOf(pick); if (at && at !== name) goTable(at); if (follow && !at) follow = false; if (follow) near(); }
        route(); card();
    }
    // Právě projel bránou: obraz začne u základny a vůz od ní plynule dojede tam, kde ho má hra
    function depart() {
        const c = pick; if (!c || !c.path || c.end || calm) return;
        Object.assign(c, { start: 0, shown: 0, at: performance.now(), took: 4000 }); move(c.at);
        const o = c.on && table().cars.get(c.key); if (o) Object.assign(look[name], { x: o.g.position.x, z: o.g.position.z, zoom: 5.5 });
        dirty = true;
    }
    function near() { goal[name].zoom = Math.max(goal[name].zoom, name === 'sea' ? 2.6 : 3.6); }
    function card() {
        host.classList.toggle('has-card', !!pick); cardBox.hidden = !pick; if (!pick) return;
        if (pick.key && pick.end) return endCard(pick);
        if (pick.key) {
            const c = pick, trip = c.to ? `${c.from} → ${c.to}` : c.from, place = c.path && !homeOf(c), rows = [c.model, `${getMapCrew(c)} · ${trip}`, c.v.job ? `Náklad: ${getCustomerName(c.v.job)}${c.v.job.cargo || 'zboží'}` : '', getMapStatus(c) + (place ? ' Zrovna je mimo stoly.' : '')], away = c.kind === 'truck' && canSeeDeparture(c.v), now = rows.join('|') + follow + away + Math.floor(c.p * 100) + name; if (now === cardKeys) return; cardKeys = now;
            const bar = el('div', '', 'm3-bar'), keys = el('div', '', 'm3-keys'); bar.append(el('i')); bar.firstChild.style.width = c.p * 100 + '%';
            if (c.kind === 'truck' && isCalling(c.v)) keys.append(button('Zvednout telefon', openRoadEvent, 'big rd-answer'));
            if (!place) { const ride = button(c.path ? c.kind === 'truck' ? 'Jet s ním' : c.kind === 'ship' ? 'Plout s ní' : 'Letět s ním' : 'Přiblížit', () => { follow = !follow; if (follow) near(); cardKeys = ''; card(); }, c.kind === 'truck' && isCalling(c.v) ? '' : 'big'); ride.setAttribute('aria-pressed', follow); keys.append(ride); }
            if (follow && c.path && !c.v.isBroken && !c.v.awaitingUnload) keys.append(button('O hodinu dál', () => { skipTime(1); refresh(); }));
            if (away) keys.append(button('Odjezd ze základny', () => goWithCar(c.id)));
            if (c.v.isBroken) keys.append(button(`Odtáhnout do dílny (${getTowPrice().toLocaleString('cs-CZ')} Kč)`, () => { towToZajezd(c.v.id); refresh(); }));
            if (c.v.awaitingUnload) keys.append(button('Rozhodnout o nákladu', () => showShipUnloadModal(c.v.id)));
            if (!c.v.job && !c.v.isBroken) keys.append(button('Najít zakázku', () => { setMapBig(false); openTab('auction'); }));
            const x = shut();
            const had = cardBox.contains(document.activeElement) ? [...cardBox.querySelectorAll('button')].indexOf(document.activeElement) : -1;
            const who = c.kind === 'truck' && state.drivers.find(d => String(d.id) === String(c.v.driverId)), face = who && el('img', '', 'driver-face'); if (face) { face.src = getDriverPortrait(who); face.alt = ''; }
            cardBox.replaceChildren(x, ...(face ? [face] : []), link('b', c.kind === 'truck' && 'auto:' + c.id, rows[0]), link('p', who && 'ridic:' + who.id, rows[1], who && who.name), ...(rows[2] ? [el('p', rows[2])] : []), ...(c.path ? [bar] : []), el('span', rows[3]), keys); if (had >= 0) (cardBox.querySelectorAll('button')[had] || canvas).focus({ preventScroll: true });
            return;
        }
        const n = pick.city, q = CITIES[n], x = cities[n] || { here: [], coming: [] }, wish = getDemand().find(d => d.city === n), offers = [...getOpenOrders().filter(o => o.dest === n), ...getTownOrders().filter(o => o.dest === n), ...(state.offers || []).filter(o => o && o.dest === n).sort((a, b) => !!b.isVIP - !!a.isVIP || b.pay - a.pay).slice(0, 3)], now = [n, x.here.map(c => c.key), x.coming.map(c => c.key), offers.map(o => o.id), wish && [wish.qty, state.warehouse.stock[wish.item]], getDepotNote(n)].join('|'); if (now === cardKeys) return; cardKeys = now;
        const list = g => g.slice(0, 4).map(c => c.model).join(', ') + (g.length > 4 ? ` a další (${g.length - 4})` : ''), keys = el('div', '', 'm3-keys'), rows = [];
        const sort = [q.isPort && 'přístav', q.isAirport && 'letiště', getStations().some(s => s.city === n) && 'tvoje čerpací stanice'].filter(Boolean).join(', '); if (sort) rows.push(sort[0].toUpperCase() + sort.slice(1));
        if (wish) { rows.push(`Shání ${GOODS[wish.item].koho}, ${cs(wish.qty)} ks po ${wish.price.toLocaleString('cs-CZ')} Kč`); keys.append(button(state.warehouse.stock[wish.item] > 0 ? 'Poslat ze skladu' : 'Dokoupit ve skladu', () => { if (state.warehouse.stock[wish.item] > 0) openLoadCommodityModal(wish.item, wish.id); else { setMapBig(false); openTab('warehouse'); } }, 'offer')); }
        const hall = getDepotNote(n); if (hall) { rows.push(hall); keys.append(button('Do překladiště', () => { setMapBig(false); openTab('depots'); }, 'big')); }
        if (n === 'Jirstanov') rows.push('Tady je tvoje základna i dílna. Porouchané stroje se odtahují sem.');
        if (x.coming.length) rows.push('Míří sem: ' + list(x.coming)); if (x.here.length) rows.push('Stojí tu: ' + list(x.here)); if (!x.coming.length && !x.here.length && !wish) rows.push('Zrovna sem nikdo nejede.');
        offers.forEach(o => keys.append(button(`${getCustomerName(o)}${String(o.cargo || 'Zakázka').replace('⭐ VIP ', '★ VIP ')} · ${numOr(o.pay, 0).toLocaleString('cs-CZ')}\u00A0Kč`, () => takeJobModal(o.id), o.isVIP ? 'offer vip' : 'offer')));
        if (n === 'Jirstanov') keys.append(button('Na základnu', () => { setMapBig(false); openTab('tower'); }, 'big'), button('Do městečka', () => { setMapBig(false); openTab('town'); }), button('Do autoservisu', () => { setMapBig(false); openTab('workshop'); }));
        cardBox.replaceChildren(shut(), el('b', n === 'Jirstanov' ? 'Jirstanov · základna JIRSTAN' : n), ...rows.map(t => el('p', t)), ...(offers.length ? [el('span', 'Zakázky, které sem vedou:')] : []), keys);
    }

    // Dojel do cíle: co přivezl, kolik dostal a co bude dál
    function endCard(c) {
        const { to, pay, cargo, next } = c.end, now = ['cíl', c.key, to, next].join('|'); if (now === cardKeys) return; cardKeys = now;
        const keys = el('div', '', 'm3-keys'), land = c.kind === 'truck', home = land && !next && !isBranchVehicle(c.v);
        if (home && isBaseMoving()) keys.append(button('Počkat na něj u brány', () => { const id = c.id; choose(null); waitAtGate(id); }, 'big'));
        if (!next) keys.append(button('Najít zakázku', () => { setMapBig(false); openTab('auction'); }));
        cardBox.replaceChildren(shut(), el('b', `Doručeno: ${to}`), el('p', `${c.model}${cargo ? ' · ' + cargo : ''}`), el('span', `+${numOr(pay, 0).toLocaleString('cs-CZ')} Kč`), el('p', next ? `Za chvilku jede rovnou dál do města ${next}.` : home ? 'Teď se vrací domů na základnu.' : 'Čeká na další zakázku.'), keys);
    }

    // --- Smyčka ---
    function resize() { const w = host.clientWidth, h = host.clientHeight, d = low ? 1 : getSharpness(phone ? 1.75 : 2); if (!w || !h || (w === W && h === H && gl.getPixelRatio() === d)) return; W = w; H = h; gl.setPixelRatio(d); gl.setSize(W, H, false); cam.aspect = W / H; cam.clearViewOffset(); lift = 0; cam.updateProjectionMatrix(); dirty = true; }
    function draw(dt, now = performance.now()) {
        resize(); if (!W) return; if (!calm) { clock += dt; table().drift(dt); }
        move(now); const moved = glide(dt); place(); shade += dt; if (shade > 0.4 || dirty) { shade = 0; gl.shadowMap.needsUpdate = true; } // vozy se hýbou pomalu, stíny stačí párkrát za vteřinu
        gl.render(table().scene, cam); if (moved || dirty || special.length) layout(); dirty = false;
    }
    function frame(now) {
        if (!canvas.offsetParent || document.hidden || !onScreen) { raf = 0; return; }
        raf = requestAnimationFrame(frame); if (!warm(table().scene, cam)) { last = now; return; } const ms = now - last; if (ms < 30) return;
        last = now; const dt = Math.min(0.1, ms / 1000); poll += dt; if (poll > 0.5) { poll = 0; refresh(); }
        const t0 = performance.now(); draw(dt, t0); watch(Math.max(ms - 34, performance.now() - t0));
    }
    // Vysoká kvalita = stíny a jemné rozlišení
    function setFine(on) { low = !on; gl.shadowMap.enabled = on; Object.values(tables).forEach(t => { t.sun.castShadow = on; t.scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); }); }); shade = 9; dirty = true; resize(); }
    // Slabé zařízení: nejdřív se vypnou stíny a jemné rozlišení, pak se přepne na obyčejnou mapu
    function watch(ms) {
        if (getMapMode() !== 'auto' || !slow || clock < 1) return;
        slow.push(ms); if (slow.length < 40) return;
        const mid = slow.sort((a, b) => a - b)[20]; slow = []; if (mid < 26) { slow = null; return; }
        if (!low) setFine(false);
        else leaveMap3d('Na tomhle zařízení se 3D trhalo, ukazuju obyčejnou mapu.');
    }
    function start() { if (road.view) return; /* za oknem události scéna stojí */ calm = isBaseCalm(); resize(); refresh(); if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    function stop() { cancelAnimationFrame(raf); raf = 0; }
    const wake = () => { if (map3d.view && !raf && !isMapFlat() && canvas.offsetParent) start(); };
    new IntersectionObserver(e => { onScreen = e[e.length - 1].isIntersecting; if (onScreen) wake(); }).observe(host);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
    new ResizeObserver(() => { if (!canvas.offsetParent) return; const was = [W, H].join(); resize(); if ([W, H].join() !== was && raf && warm(table().scene, cam)) draw(0); }).observe(host); // změna velikosti plátno smaže, hned se překreslí

    // --- Myš, prsty, klávesy ---
    const fingers = new Map(); let travel = 0, press = null, pinch = null;
    const at = e => { const r = host.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const unit = () => { const v = goal[name]; return W / (cam.position.distanceTo(tmp.set(v.x, 0, v.z)) * 2 * Math.tan(cam.fov * Math.PI / 360) * cam.aspect); };
    function pan(dx, dy) { const v = goal[name], s = unit(), c = Math.cos(look[name].yaw), n = Math.sin(look[name].yaw), dz = dy * 1.2; v.x -= (dx * c + dz * n) / s; v.z -= (-dx * n + dz * c) / s; hold(v); }
    function zoom(f, p) {
        const v = goal[name], was = v.zoom; v.zoom = Math.max(1, Math.min(MAX, was * f));
        if (p && !follow && f > 1 && v.zoom !== was) { const k = 1 - was / v.zoom, s = unit(), dx = (p[0] - W / 2) / s * k, dz = (p[1] - H / 2) / s * k * 1.2, c = Math.cos(v.yaw), n = Math.sin(v.yaw); v.x += dx * c + dz * n; v.z += -dx * n + dz * c; } // přibližuje se k místu pod myší
        hold(v);
    }
    // Co je pod prstem: vůz má přednost, pak popisek, pak město
    function hit([x, y]) {
        let best = null, d = phone ? 30 : 24;
        fleet.forEach(c => { const p = carAt(c); if (!p) return; const q = Math.hypot(p[0] - x, p[1] - y); if (q < d) { d = q; best = { key: c.key }; } }); if (best) return best;
        for (const [id, t] of labels) if (t.on && x >= t.at[0] && x <= t.at[2] && y >= t.at[1] && y <= t.at[3]) return id === 'cedule' ? { sign: 1 } : id.startsWith('city:') || id.startsWith('hala:') ? { city: id.slice(5) } : { key: id };
        d = 32; table().names.forEach(n => { const p = screen(table().spotOf(n)); if (!p) return; const q = Math.hypot(p[0] - x, p[1] + 6 - y); if (q < d) { d = q; best = { city: n }; } }); return best;
    }
    const letGo = () => { if (follow) { follow = false; cardKeys = ''; card(); } };
    canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, at(e)); travel = fingers.size > 1 ? 99 : 0; press = fingers.size === 1 && !e.button ? { at: at(e), what: hit(at(e)) } : null; pinch = null; });
    canvas.addEventListener('pointermove', e => {
        const f = fingers.get(e.pointerId), p = at(e); if (!f) { if (e.pointerType === 'mouse') canvas.style.cursor = hit(p) ? 'pointer' : ''; return; }
        const dx = p[0] - f[0], dy = p[1] - f[1]; if (press) travel = Math.max(travel, Math.hypot(p[0] - press.at[0], p[1] - press.at[1])); if (travel < 6) return; fingers.set(e.pointerId, p);
        const turn = e.buttons & 6 || e.shiftKey; if (fingers.size === 1 && !turn) letGo();
        if (fingers.size === 2) { const [a, b] = [...fingers.values()], q = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), a: Math.atan2(b[1] - a[1], b[0] - a[0]) }; if (pinch) { zoom(q.d / pinch.d); goal[name].yaw += baseWrap(q.a - pinch.a); } pinch = q; return pan(dx / 2, dy / 2); }
        if (turn) goal[name].yaw -= dx * 0.006; else pan(dx, dy);
    });
    const up = e => { const one = fingers.size === 1; fingers.delete(e.pointerId); pinch = null; if (e.type === 'pointerup' && one && travel < 8 && press) { if (press.what) choose(press.what); else if (pick) choose(null); } press = null; };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener('keydown', e => { const m = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key]; if (m) { letGo(); pan(...m); } else if (e.key === '+' || e.key === '=') zoom(1.3); else if (e.key === '-') zoom(0.77); else if (e.key === 'Escape') { if (pick) choose(null); else if (map3d.big) setMapBig(false); } else return; e.preventDefault(); });
    host.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-Math.max(-160, Math.min(160, e.deltaY * (e.deltaMode ? 33 : 1))) * 0.0022), at(e)); }, { passive: false });
    host.querySelector('.m3-zoom').onclick = e => { const b = e.target.closest('button'); if (b) b.dataset.z === 'turn' ? goal[name].yaw += Math.PI / 4 : zoom(b.dataset.z === 'in' ? 1.45 : 0.69); };
    places.onclick = e => { const b = e.target.closest('button'); if (b) { choose(null); goTable(b.dataset.t); refresh(); } };

    goTable('eu'); if (!getSettings().fine3d) setFine(false);
    return { start, stop, warm, setFine, refresh, draw, choose, depart, goTable, hit, zoom, carAt, screen, fleet, tables, goal, look, labels, gl, snap() { for (const id in goal) Object.assign(look[id], goal[id]); dirty = true; }, get table() { return table(); }, get name() { return name; }, get pick() { return pick; }, get follow() { return follow; }, get running() { return !!raf; } };
}
