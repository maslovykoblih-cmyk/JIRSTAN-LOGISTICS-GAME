// ============================================================
// PROVOZ NA ZÁKLADNĚ
// První část jen počítá trasy: z místa na dvoře k rampě, couvání, nakládka, brána, nebo návrat a zaparkování.
// Druhá část (createTraffic3d) podle nich hýbe vozy ve 3D scéně z base3d.js. Stav hry jen čte.
// ============================================================

// Souřadnice v metrech: x doprava k bráně, z dopředu ke krátké řadě. Jezdí se vpravo.
const BASE_ROAD = { out: 25, in: 20.6, swing: 24.6, gate: 44, end: 122, clip: 110 };
const BASE_ROWS = { long: { x: -17.5, step: 4.25, z: 8.4, a: 0 }, short: { x: -20.4, step: 3.1, z: 32.3, a: Math.PI } };
const BASE_DOCKS = [
    { id: 'ramp3', n: 'u rampy 3', to: 'k rampě 3', x: -34.6, z: -0.9 },
    { id: 'ramp2', n: 'u rampy 2', to: 'k rampě 2', x: -38.9, z: -0.9 },
    { id: 'ramp1', n: 'u rampy 1', to: 'k rampě 1', x: -43.1, z: -0.9 },
    { id: 'gravel', n: 'u štěrku', to: 'ke štěrku', x: -29.6, z: -2 },
    { id: 'fuel', n: 'u nádrží', to: 'k nádržím', x: -45, z: 16 }
];
const BASE_LOOP = [[-53.4, 16, 8.2], [-53.4, 34.6, 8.2], [-33, 25, 14]]; // otočka u nádrží
const BASE_LOAD_SECONDS = 9, BASE_GATE_SECONDS = { in: 3.4, out: 2.6 };

// Rozměry od středu vozu: front a rear jsou konce, ref je bod, který jede po čáře (zadní náprava, u tahače točna), tow délka návěsu za točnou
function getBaseRig(v) {
    if (v.type === 'van') return { key: 'van', ref: -1.7, front: 2.5, rear: -2.65, eye: [2.3, 2.1] };
    if (v.type === 'bus') return { key: 'bus', ref: -2.7, front: 4.4, rear: -4.35, eye: [4.2, 2.4] };
    if (v.type === 'solo') return { key: 'solo', ref: -2.95, front: 4.15, rear: -4.3, eye: [4, 2.6] };
    return v.trailer ? { key: 'semi', ref: 2.85, front: 7.35, rear: -8.1, tow: 8.25, nose: 3.7, eye: [7.2, 3] } : { key: 'tractor', ref: 2.85, front: 7.35, rear: 1.3, eye: [7.2, 3] };
}

const baseWrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// Lomená čára se zaoblenými rohy → body po půl metru se směrem jízdy. Bod je [x, z, poloměr].
function traceBaseRoad(points, step = 0.5) {
    const out = [], add = (x, z, a) => out.push({ x, z, a, b: a });
    const len = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]), head = (p, q) => Math.atan2(q[0] - p[0], q[1] - p[1]);
    const line = (p, q) => { const d = len(p, q), n = Math.max(1, Math.ceil(d / step)), a = head(p, q); if (d > 0.01) for (let i = 0; i < n; i++) add(p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n, a); };
    let from = points[0], a = head(points[0], points[1]), used = 0;
    for (let i = 1; i < points.length - 1; i++) {
        const p = points[i], h1 = head(points[i - 1], p), h2 = head(p, points[i + 1]), turn = baseWrap(h2 - h1); a = h2;
        if (Math.abs(turn) < 0.01) { line(from, p); from = p; used = 0; continue; }
        const tan = Math.tan(Math.abs(turn) / 2), room = Math.min(len(points[i - 1], p) - used, len(p, points[i + 1]) * (i < points.length - 2 ? 0.55 : 1)), cut = Math.min((p[2] || 6) * tan, room), r = cut / tan, s = Math.sign(turn);
        const start = [p[0] - Math.sin(h1) * cut, p[1] - Math.cos(h1) * cut], cx = start[0] + Math.cos(h1) * r * s, cz = start[1] - Math.sin(h1) * r * s, n = Math.max(2, Math.ceil(r * Math.abs(turn) / step));
        used = cut;
        line(from, start);
        for (let k = 0; k < n; k++) { const h = h1 + turn * k / n; add(cx - Math.cos(h) * r * s, cz + Math.sin(h) * r * s, h); }
        from = [p[0] + Math.sin(h2) * cut, p[1] + Math.cos(h2) * cut];
    }
    const last = points[points.length - 1];
    line(from, last); add(last[0], last[1], a);
    return out;
}

// Návěs se za tahačem natáčí zpožděně. Couvání je tatáž jízda přehraná pozpátku, proto vypadá správně.
function towBaseTrailer(list, tow, b) {
    list.forEach((p, i) => { if (i) { const q = list[i - 1]; b = baseWrap(b + Math.sin(baseWrap(p.a - b)) * Math.hypot(p.x - q.x, p.z - q.z) / tow); } p.b = b; });
    return list;
}

// Skládá trasu z úseků a hlídá rychlost: v zatáčce pomalu, na konci úseku zastaví
class BaseRoute {
    constructor(kind, rig) { this.kind = kind; this.rig = rig; this.pts = []; this.phases = []; this.stops = []; this.total = 0; this.free = 0; this.dock = null; }
    say(n) { this.phases.push({ t: this.total, n }); return this; }
    leg(points, { reverse = false, top = 9, rollIn = false, rollOut = false } = {}) {
        const { tow } = this.rig, last = this.pts[this.pts.length - 1]; let list = traceBaseRoad(points);
        if (reverse) {
            if (tow) towBaseTrailer(list, tow, list[0].a);
            list.reverse(); top = 3;
            if (tow && last) { const off = baseWrap(last.b - list[0].b), n = Math.min(24, list.length * 0.6); list.forEach((p, i) => { const k = Math.min(1, i / n); p.b += off * (1 - k * k * (3 - 2 * k)); }); }
        } else if (tow) towBaseTrailer(list, tow, last ? last.b : list[0].a);
        const ds = list.map((p, i) => i ? Math.hypot(p.x - list[i - 1].x, p.z - list[i - 1].z) : 0);
        const v = list.map((p, i) => { const q = list[Math.min(i + 1, list.length - 1)], o = list[Math.max(0, i - 1)], bend = Math.abs(baseWrap(q.a - o.a)) / Math.max(0.2, Math.hypot(q.x - o.x, q.z - o.z)); return Math.min(p.x > 60 && !reverse ? top + 4 : top, Math.sqrt(3.4 / Math.max(0.01, bend))); });
        if (!rollIn) v[0] = 0.35;
        if (!rollOut) v[v.length - 1] = 0.35;
        for (let i = 1; i < v.length; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 2 * 2.4 * ds[i]));
        for (let i = v.length - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * 3 * ds[i + 1]));
        list.forEach((p, i) => { if (i) this.total += 2 * ds[i] / (v[i] + v[i - 1]); if (i || !last) this.pts.push({ t: this.total, x: p.x, z: p.z, a: p.a, b: p.b, back: reverse }); });
        return this;
    }
    wait(seconds) { const p = this.pts[this.pts.length - 1]; this.total += seconds; this.pts.push({ ...p, t: this.total }); return this; }
    // Zastávka u brány. passed = kdy je celý vůz venku z jejího prostoru.
    gate(way) { const from = this.total; this.wait(BASE_GATE_SECONDS[way]); this.stops.push({ way, from, to: this.total, passed: Infinity }); return this; }
    done() {
        const { rig, pts } = this, tail = rig.ref - rig.rear;
        this.stops.forEach(s => { const p = pts.find(q => q.t > s.to && (s.way === 'in' ? q.x + tail < BASE_ROAD.gate - 2.5 : q.x - tail > BASE_ROAD.gate + 2.5)); s.passed = p ? p.t : this.total; });
        const s0 = pts[0], gone = pts.find(p => Math.hypot(p.x - s0.x, p.z - s0.z) > tail + 9);
        this.free = gone ? gone.t : this.total;
        this.bend = Math.max(...pts.map(p => Math.abs(baseWrap(p.a - p.b)))); // největší zlomení soupravy
        return this;
    }
    at(t) {
        const p = this.pts; let lo = 0, hi = p.length - 1;
        if (t <= 0) return p[0];
        if (t >= this.total) return p[hi];
        while (hi - lo > 1) { const m = (lo + hi) >> 1; if (p[m].t <= t) lo = m; else hi = m; }
        const A = p[lo], B = p[hi], k = B.t > A.t ? (t - A.t) / (B.t - A.t) : 0;
        return { x: A.x + (B.x - A.x) * k, z: A.z + (B.z - A.z) * k, a: A.a + baseWrap(B.a - A.a) * k, b: A.b + baseWrap(B.b - A.b) * k, back: B.back, still: Math.abs(B.x - A.x) + Math.abs(B.z - A.z) < 0.001 };
    }
    phase(t) { let n = ''; for (const p of this.phases) if (p.t <= t + 1e-6) n = p.n; return n; }
    // Půdorys po krocích, na kterém se hlídají srážky
    track() { if (!this.boxes) { this.boxes = []; for (let t = 0; t <= this.total; t += BASE_TRACK_STEP) { const p = this.at(t); this.boxes.push({ x: p.x, z: p.z, b: getBaseBoxes(this.rig, p, 0.3) }); } } return this.boxes; }
}
const BASE_TRACK_STEP = 0.35;

function getBaseSlot(row, i) { const r = BASE_ROWS[row]; return { x: r.x + i * r.step, z: r.z, a: r.a }; }
function getBaseSlotPose(rig, row, i) { const s = getBaseSlot(row, i); return { x: s.x, z: s.z + rig.ref * Math.cos(s.a), a: s.a, b: s.a }; }

// Obdélníky vozu při pohledu shora: { x, z, a, l, w } (střed, směr, polovina délky a šířky)
function getBaseBoxes(rig, p, pad = 0) {
    const box = (from, to, a, w) => { const m = (from + to) / 2 - rig.ref; return { x: p.x + Math.sin(a) * m, z: p.z + Math.cos(a) * m, a, l: Math.abs(to - from) / 2 + pad, w: w + pad }; };
    return rig.tow ? [box(1.3, rig.front, p.a, 1.25), box(rig.rear, rig.nose, p.b, 1.27)] : [box(rig.rear, rig.front, p.a, rig.key === 'van' ? 1.05 : 1.27)];
}
function doBaseBoxesTouch(p, q) {
    const dx = q.x - p.x, dz = q.z - p.z, reach = Math.hypot(p.l, p.w) + Math.hypot(q.l, q.w);
    if (dx * dx + dz * dz > reach * reach) return false;
    for (const a of [p.a, p.a + Math.PI / 2, q.a, q.a + Math.PI / 2]) {
        const s = Math.sin(a), c = Math.cos(a), half = o => o.l * Math.abs(Math.sin(o.a) * s + Math.cos(o.a) * c) + o.w * Math.abs(Math.cos(o.a) * s - Math.sin(o.a) * c);
        if (Math.abs(dx * s + dz * c) > half(p) + half(q)) return false;
    }
    return true;
}
const doBaseShapesTouch = (a, b) => a.some(p => b.some(q => doBaseBoxesTouch(p, q)));

// --- Trasy ---

function planBaseExit(r) {
    const { rig } = r, R = BASE_ROAD, stop = R.gate - 4.5 - (rig.front - rig.ref);
    return { stop, gate: () => r.say('Čeká u brány').gate('out').say('Odjíždí na cestu').leg([[stop, R.out], [R.end, R.out]], { rollOut: true, top: 10 }).done() };
}

// Z místa na dvoře (nebo bez nakládky) ven
function planBaseLeave(rig, row, slot, dock) {
    const R = BASE_ROAD, s = getBaseSlotPose(rig, row, slot), r = new BaseRoute('leave', rig), exit = planBaseExit(r); r.dock = dock ? dock.id : null;
    if (!dock) { r.say('Odjíždí').leg([[s.x, s.z], [s.x, R.out, row === 'long' ? 6 : 5], [Math.max(exit.stop, s.x + 7), R.out]]); return exit.gate(); }
    const first = row === 'long' ? [[s.x, s.z], [s.x, R.swing]] : [[s.x, s.z], [s.x, R.in, 5]];
    r.say('Jede ' + dock.to);
    if (dock.id === 'fuel') {
        r.leg([[s.x, s.z], [s.x, 22.6], [-32, 22, 14], [-37, dock.z, 14], [dock.x, dock.z]]).say('Tankuje náklad ' + dock.n); r.loading = [r.total, r.total + BASE_LOAD_SECONDS]; r.wait(BASE_LOAD_SECONDS);
        r.say('Míří k bráně').leg([[dock.x, dock.z], ...BASE_LOOP, [exit.stop, R.out]]);
        return exit.gate();
    }
    // K rampě: vůz si nadjede šikmo doleva a pak zacouvá
    const home = dock.z - rig.rear + rig.ref, turn = [dock.x, 19.2, 8], stage = [dock.x - 8.4, 26.2], joinX = dock.x - 2.4;
    r.leg([...first, ...(s.x - 14 > joinX + 8 ? [[s.x - 14, R.in, 14]] : []), [joinX, R.in, 8], stage]).wait(0.6);
    r.say('Couvá ' + dock.to).leg([[dock.x, home], turn, stage], { reverse: true });
    r.say('Nakládá ' + dock.n); r.loading = [r.total, r.total + BASE_LOAD_SECONDS]; r.wait(BASE_LOAD_SECONDS);
    r.say('Míří k bráně').leg([[dock.x, home], [dock.x, R.out, 6.5], [exit.stop, R.out]]);
    return exit.gate();
}

function planBaseArrival(r, onward) {
    const { rig } = r, R = BASE_ROAD, stop = R.gate + 8.6 + (rig.front - rig.ref);
    r.say('Přijíždí k bráně').leg([[R.end, R.in], [stop, R.in]], { rollIn: true, top: 10 }).say('Volá na vrátnici').gate('in');
    return onward([stop, R.in]);
}

// Bránou dovnitř a couváním na svoje místo
function planBaseReturn(rig, row, slot) {
    const R = BASE_ROAD, s = getBaseSlotPose(rig, row, slot), r = new BaseRoute('arrive', rig);
    return planBaseArrival(r, from => {
        const out = row === 'long' ? [[s.x, s.z], [s.x, R.swing], [s.x - 16, R.swing]] : [[s.x, s.z], [s.x, R.in, 5], [s.x - 11, R.in]];
        r.say('Vrací se na základnu').leg(row === 'long' ? [from, [s.x + 8, R.in, 14], [s.x - 4, R.swing, 14], out[2]] : [from, out[2]]).wait(0.5);
        return r.say('Couvá na svoje místo').leg(out, { reverse: true }).done();
    });
}

// Návštěva: přijede bránou, chvíli postojí u nádrží a zase odjede
function planBaseVisit(rig) {
    const R = BASE_ROAD, r = new BaseRoute('visit', rig), exit = planBaseExit(r), d = BASE_DOCKS.find(x => x.id === 'fuel');
    return planBaseArrival(r, from => {
        r.say('Je na návštěvě').leg([from, [-23, R.in, 14], [-32, d.z, 14], [d.x, d.z]], { top: 11 }).wait(2.5);
        r.leg([[d.x, d.z], ...BASE_LOOP, [exit.stop, R.out]], { top: 11 });
        return exit.gate();
    });
}

// Kdy smí vůz vyrazit, aby se cestou s nikým nepotkal. Ostatní trasy jsou dané, takže stačí najít volný čas.
function fitBaseRoute(route, others, now, limit = 150) {
    const mine = route.track(), n = mine.length, S = BASE_TRACK_STEP;
    const busy = others.map(o => ({ track: o.route.track(), off: Math.round((o.begin - now) / S) }));
    for (let d = 0; d * S <= limit; d += 4) {
        if (!busy.some(o => { const from = Math.max(d, o.off), to = Math.min(d + n, o.off + o.track.length); for (let i = from; i < to; i++) { const a = mine[i - d], b = o.track[i - o.off]; if (Math.abs(a.x - b.x) < 24 && Math.abs(a.z - b.z) < 24 && doBaseShapesTouch(a.b, b.b)) return true; } return false; })) return d * S;
    }
    return -1;
}

// --- Pohyb ve scéně ---

// X = pomůcky ze scény (createBase3d). gate = brána z gate.js, může vozy zdržet.
function createTraffic3d(X) {
    const { T, scene, picks, meshes, drop, make2, sign, glowMat, pickGeo, pickMat, gate } = X;
    const cars = new Map(), slots = { long: [], short: [] }, geos = {}, known = new Set(), shown = new Map();
    let road = 0, guests = 0, busy = false, awaited = '', wrap = null;

    // Dopravní světla u ramp a vozík, který k nim vozí palety
    const lamp = { free: new T.MeshBasicMaterial({ color: '#3ddc84' }), busy: new T.MeshBasicMaterial({ color: '#ff5c6c' }) }, lampGeo = new T.BoxGeometry(0.4, 0.4, 0.2);
    const lamps = BASE_DOCKS.filter(d => /ramp/.test(d.id)).map(d => { const m = new T.Mesh(lampGeo, lamp.free); m.position.set(d.x + 2.1, 2.7, -1.3); m.userData.dock = d.id; scene.add(m); return m; });
    const P = BASE_PAL, lift = make2(k => k.box('solid', P.gold, 1.1, 0.8, 1.7, 0, 0.25, -0.2).box('solid', P.black, 0.1, 1.5, 0.1, -0.45, 1, 0.5).box('solid', P.black, 0.1, 1.5, 0.1, 0.45, 1, 0.5).box('solid', P.black, 0.1, 1.5, 0.1, -0.45, 1, -0.8).box('solid', P.black, 0.1, 1.5, 0.1, 0.45, 1, -0.8).box('solid', P.gold, 1.1, 0.1, 1.5, 0, 2.5, -0.15)
        .box('solid', P.steel, 0.12, 2.3, 0.12, -0.3, 0.1, 0.8).box('solid', P.steel, 0.12, 2.3, 0.12, 0.3, 0.1, 0.8).box('solid', P.black, 0.12, 0.07, 1.1, -0.3, 0.15, 1.35).box('solid', P.black, 0.12, 0.07, 1.1, 0.3, 0.15, 1.35).box('solid', '#2456a8', 0.5, 0.7, 0.35, 0, 1, -0.3).ball('solid', '#e8b58c', 0.2, 0, 1.95, -0.3).tube('solid', P.black, 0.28, 1.2, 0, 0.28, 0.45, 'x', 10).tube('solid', P.black, 0.28, 1.2, 0, 0.28, -0.75, 'x', 10));
    const pallet = make2(k => k.box('solid', '#a67843', 1.1, 0.14, 1.1, 0, 0.18, 1.45).box('solid', '#c99a5f', 1, 0.8, 1, 0, 0.32, 1.45)); lift.add(pallet); scene.add(lift);
    const LIFT = [[-29.6, -8], [-31.6, -4.2], [-31.9, 0]]; let liftAt = 0, liftWay = 1, liftRest = 0;
    function stepLift(dt) {
        const w = X.things.get('warehouse'), shown = !w || w.group.visible && w.group.position.y < 0.1; lamps.forEach(m => { m.visible = shown; }); // když je sklad otevřený, nesvítí světla ve vzduchu
        if (liftRest > 0) { liftRest -= dt; return; }
        liftAt += liftWay * dt * 0.28; const end = liftAt >= 2 || liftAt <= 0; liftAt = Math.max(0, Math.min(2, liftAt));
        const i = Math.min(1, Math.floor(liftAt)), f = liftAt - i, a = LIFT[i], b = LIFT[i + 1];
        lift.position.set(a[0] + (b[0] - a[0]) * f, 0, a[1] + (b[1] - a[1]) * f);
        const dir = Math.atan2(LIFT[2][0] - LIFT[0][0], LIFT[2][1] - LIFT[0][1]); lift.rotation.y = liftWay > 0 ? dir : dir + Math.PI;
        if (end) { liftWay = -liftWay; pallet.visible = liftWay > 0; liftRest = 1.6; }
    }
    stepLift(0.001);

    // --- Vozy ---
    function carGeo(v) {
        const key = [v.type, v.model, v.trailer, v.paint, v.color, v.convoy, v.aero].join('|');
        if (!geos[key]) {
            const rig = getBaseRig(v), part = p => { const k = new BaseKit(T); v.type === 'bus' ? BASE_BUILD.bus(k, v.paint || 0) : BASE_BUILD.truck(k, v, p); if (v.aero && p === 'cab') SIGN_BUILD.spojler(k, v); return k.geometry(); };
            geos[key] = { rig, cab: part('cab'), tail: rig.tow ? part('trailer') : null };
            if (rig.tow) Object.values(geos[key].tail).forEach(g => g.translate(0, 0, -rig.ref));
        }
        return geos[key];
    }
    function dress(c) {
        const geo = carGeo(c.v), group = g => { const m = meshes(g, true); m.children.forEach(x => { x.userData.shared = true; }); return m; };
        if (c.g) drop(c.g);
        c.rig = geo.rig; c.g = group(geo.cab); c.tail = null; c.beam = null;
        if (geo.tail) { c.tail = group(geo.tail); c.tail.position.z = geo.rig.ref; c.g.add(c.tail); }
        if (!c.guest && canWrap()) { // polep na bocích (cedule3d.js)
            wrap = wrap || wrapMaterials(T, { clip: X.edge, done: X.wake }); for (const [g, part, dz] of [[c.g, 'cab', 0], [c.tail, 'trailer', -c.rig.ref]]) { const m = g && companyWrap(T, c.v, part, wrap, dz); if (m) g.add(m); }
        } else if (!c.guest) { // firemní nápis na bocích
            const load = !!c.v.convoy; // plošina s nákladem nemá boky na nápis
            const ts = !load && c.tail && getTrailerSign(c.v.trailer); if (ts) c.tail.add(X.sideSign(ts.text, ts.w, ts.h, ts.x, ts.y, ts.z - c.rig.ref));
            if (c.v.type === 'solo' && !load) c.g.add(X.sideSign('JIRSTAN LOGISTICS', 4.8, 0.72, 1.29, 2.7, -1.4));
            if (c.v.type === 'van') c.g.add(X.sideSign('JIRSTAN', 2.2, 0.5, 1.04, 1.82, -0.9));
        }
        const plate = !c.guest && getTruckPlate(c.v); // značka na masce podle modelu (models3d.js)
        if (plate) { const m = sign(plate.text, plate.w, plate.h, plate.bg, plate.fg, new T.PlaneGeometry(plate.w, plate.h)); m.position.set(0, plate.y, plate.z); c.g.add(m); }
        if (c.v.broken) { const w = make2(k => k.rock('neon', '#ff4355', 0.9, 1.5, 0, 0, 0, 3)); w.position.y = c.v.type === 'semi' ? 5.4 : 4.2; w.userData.blink = true; c.g.add(w); }
        if (!c.pick) { c.pick = new T.Mesh(pickGeo, pickMat); c.pick.userData = { id: 'car:' + c.id, car: true }; picks.add(c.pick); }
        c.pick.scale.set(2.8, 4, c.rig.front - c.rig.rear);
        scene.add(c.g); c.g.visible = c.at !== 'out';
        if (c.pose) pose(c, c.pose);
    }
    function pose(c, p) {
        const { rig } = c; c.pose = p;
        c.g.position.set(p.x - Math.sin(p.a) * rig.ref, 0, p.z - Math.cos(p.a) * rig.ref); c.g.rotation.y = p.a;
        if (c.tail) c.tail.rotation.y = baseWrap(p.b - p.a);
        const m = (rig.front + rig.rear) / 2 - rig.ref; c.pick.position.set(p.x + Math.sin(p.b) * m, 2, p.z + Math.cos(p.b) * m); c.pick.rotation.y = p.b; c.pick.updateMatrixWorld();
    }
    function park(c) { c.at = 'slot'; c.route = null; pose(c, getBaseSlotPose(c.rig, c.row, c.slot)); c.g.visible = true; if (c.beam) c.beam.visible = false; busy = true; }
    function remove(c) { if (c.slot >= 0) slots[c.row][c.slot] = null; drop(c.g); picks.remove(c.pick); cars.delete(c.id); busy = true; }
    const freeSlot = row => { for (let i = 0; i < BASE_YARD_ROWS[row]; i++) if (!slots[row][i]) return i; return -1; };
    function add(v, at) {
        const c = { id: String(v.id), v, sig: JSON.stringify(v), row: v.row, slot: -1, at, home: true, tries: 0, retry: 0 };
        if (at === 'slot') { c.slot = freeSlot(c.row); if (c.slot < 0) return null; slots[c.row][c.slot] = c.id; }
        cars.set(c.id, c); dress(c); if (at === 'slot') park(c);
        return c;
    }

    // Porovná dvůr se stavem hry. jump = scéna mezitím stála, takže se jen srovná (rozjedou se nejvýš právě odjíždějící vozy).
    function apply(m, { jump, still }) {
        const home = new Set(m.home), fresh = new Map(m.fresh.map(v => [v.id, v]));
        cars.forEach(c => {
            if (c.guest) return;
            c.home = home.has(c.id);
            if (!c.home && !c.route && c.at === 'slot' && (still || (jump && !fresh.has(c.id)))) remove(c);
            else if (!c.home && c.at === 'out' && !c.route) remove(c);
        });
        m.yard.forEach(v => {
            const c = cars.get(v.id), sig = JSON.stringify(v);
            if (c) { if (c.sig !== sig && !c.route) { c.v = v; c.sig = sig; dress(c); busy = true; } return; }
            add(v, v.id === awaited && !still ? 'out' : jump || still || known.has(v.id) ? 'slot' : 'out');
        });
        awaited = '';
        if (jump && !still) m.fresh.forEach(v => { if (!cars.has(v.id) && shown.get(v.id) !== v.job) { const c = add(v, 'slot'); if (c) c.home = false; } });
        known.clear(); m.home.forEach(id => known.add(id));
        busy = true;
    }

    // Najde trase volný čas. Vrací true, když vůz vyjede (i později).
    const others = () => [...cars.values()].filter(o => o.route);
    function send(c, routes) {
        let best = null; const rest = others();
        routes.forEach(([r, extra]) => { if (r.bend > 1.45) return; if (best && best.cost <= extra) return; const w = fitBaseRoute(r, rest, road); if (w >= 0 && (!best || w + extra < best.cost)) best = { r, w, cost: w + extra }; });
        if (!best) { c.tries++; c.retry = road + 4; return false; }
        c.route = best.r; c.begin = road + best.w; c.tries = 0; return true;
    }
    function pickDocks(v) {
        const t = v.trailer.toUpperCase(), ids = /SKLOPKA/.test(t) && X.hasGravel() ? ['gravel'] : /CISTERNA/.test(t) ? ['fuel'] : ['ramp3', 'ramp2', 'ramp1'];
        return BASE_DOCKS.filter(d => ids.includes(d.id));
    }
    // Nejvýš jeden nový plán za snímek, ať se obraz nezasekne
    function settle() {
        for (const c of cars.values()) {
            if (c.route || c.retry > road) continue;
            if (c.guest) { if (c.at === 'out') { send(c, [[planBaseVisit(c.rig), 0]]); return; } continue; }
            if (c.at === 'slot' && !c.home) {
                const v = (state.vehicles || []).find(x => String(x.id) === c.id), leave = d => planBaseLeave(c.rig, c.row, c.slot, d), load = getConvoyLook(v);
                if (load !== (c.v.convoy || '')) { c.v = { ...c.v, convoy: load }; dress(c); } // konvoj vyjíždí už s nákladem
                shown.set(c.id, getBaseJobKey(v));
                // prodané auto jede rovnou pryč, ostatní naloží (když je dlouhá fronta, některá vyrazí bez nakládky)
                if (!send(c, v && c.v.type ? [...pickDocks(c.v).map((d, i) => [leave(d), i]), [leave(null), 40]] : [[leave(null), 0]]) && c.tries > 8) remove(c);
                return;
            }
            if (c.at === 'out' && c.home) {
                if (c.slot < 0) { c.slot = freeSlot(c.row); if (c.slot < 0) { c.retry = road + 2; continue; } slots[c.row][c.slot] = c.id; }
                if (!send(c, [[planBaseReturn(c.rig, c.row, c.slot), 0]]) && c.tries > 8) park(c);
                return;
            }
        }
    }

    // Vůz, který právě stojí v prostoru brány, nebo do něj vjíždí
    const gateStop = (c, t) => c.route.stops.find(s => t >= s.from && t < s.passed);
    function step(dt) {
        busy = false; stepLift(dt);
        // U zavřené brány se čeká, a s čekajícím vozem počká celý provoz
        let wait = false;
        cars.forEach(c => { if (!c.route) return; const t = road - c.begin; c.route.stops.forEach(s => { if (t < s.to && t + dt >= s.to && !gate.isOpen()) wait = true; }); });
        if (!wait) road += dt;
        settle();
        const docks = new Set(), near = [];
        cars.forEach(c => {
            if (!c.route) return;
            const t = road - c.begin, r = c.route;
            if (t < 0) { c.phase = c.at === 'slot' ? 'Čeká, až bude volno' : 'Je na cestě sem'; return; }
            busy = busy || !wait;
            c.at = 'road'; c.g.visible = true; c.phase = r.phase(t);
            const p = r.at(t); c.moving = !p.still && !wait; pose(c, p);
            if (!c.beam) { c.beam = new T.Mesh(beamGeo, glowMat); c.beam.rotation.x = -Math.PI / 2; c.beam.position.set(0, 0.13, c.rig.front + 5.5); c.beam.renderOrder = 1; c.beam.userData.shared = true; c.g.add(c.beam); }
            c.beam.visible = !p.back;
            if (r.loading && t >= r.loading[0] - 7 && t < r.loading[1]) docks.add(r.dock);
            c.loading = r.loading && t >= r.loading[0] && t < r.loading[1] ? (t - r.loading[0]) / (r.loading[1] - r.loading[0]) : 0;
            const s = gateStop(c, t);
            if (s) { if (c.called !== s) { c.called = s; gate.onCall(c, s.way); } near.push({ c, s, t, inside: t >= s.to }); }
            if (c.slot >= 0 && r.kind === 'leave' && t > r.free) { slots[c.row][c.slot] = null; c.slot = -1; }
            if (t < r.total) return;
            c.route = null; c.called = null; c.phase = '';
            if (r.kind === 'arrive') return park(c);
            c.at = 'out'; c.g.visible = false; gate.onGone(c);
            if (c.guest || !c.home) remove(c);
        });
        gate.traffic(near);
        lamps.forEach(l => { l.material = docks.has(l.userData.dock) ? lamp.busy : lamp.free; });
        return { busy, digging: docks.has('gravel') };
    }
    const beamGeo = new T.PlaneGeometry(6, 13);

    // Návštěva na zavolání. Se stavem hry nemá nic společného.
    function invite(v) {
        if ([...cars.values()].filter(c => c.guest).length >= 4) return false;
        const c = { id: 'host' + ++guests, v: { trailer: '', ...v }, row: 'short', slot: -1, at: 'out', home: true, guest: true, tries: 0, retry: 0 };
        cars.set(c.id, c); dress(c); return true;
    }
    // Na tenhle vůz hráč čeká u brány, ať tedy přijede před jeho očima, i když už jinak stojí doma
    function expect(id) {
        const c = cars.get(id); if (!c) { awaited = id; return; }
        if (c.at !== 'slot' || c.route || !c.home) return;
        slots[c.row][c.slot] = null; c.slot = -1; c.at = 'out'; c.g.visible = false; c.tries = c.retry = 0; busy = true;
    }
    // Vůz s touhle zakázkou už bránou projel
    const hasLeft = v => { const c = cars.get(String(v.id)); return (!c || c.at === 'out') && shown.get(String(v.id)) === getBaseJobKey(v); };
    return { apply, step, invite, expect, hasLeft, cars, moving: () => others(), clock: () => road };
}

// Která zakázka to je, ať vůz jednu a tutéž neodjíždí dvakrát
function getBaseJobKey(v) { return v && v.job ? String(v.job.id || v.job.dest || 'job') : ''; }
