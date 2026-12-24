// ============================================================
// LODĚ, LETADLA A PŘÍSTAVNÍ JEŘÁB
// Loď nebo letadlo bez zakázky stojí na základně. Dostane-li zakázku, odpluje nebo odletí, po návratu se zase vrátí.
// Jeřáb mezitím překládá kontejnery. Stav hry se jen čte, scénu drží base3d.js.
// Všechno jezdí pomalu a po jednom, takže se nikdy nic nepotká.
// ============================================================

const PORT_BERTHS = [{ x: 46.6, z: -20 }, { x: 46.6, z: 4 }, { x: 65.5, z: -14 }]; // dvě místa u mola, třetí loď kotví
const PORT_LANE = 57, PORT_TURN = -61, PORT_CLIP = 88, PORT_ROWS = [5.6, 1.5, -2.6];
const PORT_CRANE = { x: 41.2, up: 7, home: -21.5 };
const AIR_STANDS = [{ x: -12, z: -35.5 }, { x: -24, z: -35.5 }, { x: 0, z: -35.5 }];
const AIR = { go: -48, taxi: -55, west: -72, east: 34, high: 48, touch: -58, scale: 0.78 };

// Jízdní řád: body s časem, mezi kterými se plynule přechází. y výška, p nos nahoru, r náklon.
class FleetRun {
    constructor(x, z, a) { this.pts = [{ t: 0, x, z, y: 0, a, p: 0, r: 0 }]; this.total = 0; this.marks = {}; }
    get end() { return this.pts[this.pts.length - 1]; }
    mark(n) { this.marks[n] = this.total; return this; }
    add(dt, o) { this.total += dt; this.pts.push({ ...this.end, ...o, t: this.total }); return this; }
    wait(s) { return this.add(s, {}); }
    // Plynulý přesun nebo otočení na místě: s je doba, o cílové hodnoty
    ease(s, o) { const q = { ...this.end }, n = Math.ceil(s * 4); for (let i = 1; i <= n; i++) { const k = i / n, e = k * k * (3 - 2 * k), w = {}; for (const f in o) w[f] = q[f] + (o[f] - q[f]) * e; this.add(s / n, w); } return this; }
    // Jízda po čáře se zaoblenými rohy. top = nejvyšší rychlost v místě s, high = výška v místě s, back = pozpátku
    go(points, { top = () => 6, high = null, acc = 1.2, dec = 1.6, bend = 1.5, back = false, start = 0.3, stop = 0.3 } = {}) {
        let list = traceBaseRoad(points, high ? 1.5 : 0.7); if (back) list = list.reverse();
        const d = list.map((p, i) => i ? Math.hypot(p.x - list[i - 1].x, p.z - list[i - 1].z) : 0), S = []; d.reduce((a, x, i) => S[i] = a + x, 0); const L = S[S.length - 1], y = S.map(s => high ? high(s, L) : 0);
        const v = list.map((p, i) => { const q = list[Math.min(i + 1, list.length - 1)], o = list[Math.max(0, i - 1)], c = Math.abs(baseWrap(q.a - o.a)) / Math.max(0.3, Math.hypot(q.x - o.x, q.z - o.z)); return y[i] > 1 ? top(S[i], L) : Math.min(top(S[i], L), Math.sqrt(bend / Math.max(0.001, c))); });
        if (start !== null) v[0] = start; if (stop !== null) v[v.length - 1] = stop;
        for (let i = 1; i < v.length; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 2 * acc * d[i]));
        for (let i = v.length - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * dec * d[i + 1]));
        // Letadlo se do zatáčky nakloní, náklon i sklon se vyhladí, ať sebou neškubne
        const lean = list.map((p, i) => { if (y[i] < 2) return 0; const q = list[Math.min(i + 6, list.length - 1)], o = list[Math.max(0, i - 6)]; return Math.max(-0.42, Math.min(0.42, -baseWrap(q.a - o.a) * 1.9)); });
        const soft = (l, n) => l.map((_, i) => { let a = 0, c = 0; for (let j = Math.max(0, i - n); j <= Math.min(l.length - 1, i + n); j++) { a += l[j]; c++; } return a / c; });
        const roll = high ? soft(lean, 7) : lean, tilt = high ? soft(y.map((h, i) => i ? Math.atan2(h - y[i - 1], Math.max(0.1, d[i])) : 0), 5) : y;
        if (high && !this.total) this.end.y = y[0];
        list.forEach((p, i) => { if (i) this.add(2 * d[i] / (v[i] + v[i - 1]), { x: p.x, z: p.z, a: p.a, y: y[i], p: tilt[i], r: roll[i] }); });
        return this;
    }
    at(t) {
        const p = this.pts; let lo = 0, hi = p.length - 1; if (t <= 0) return p[0]; if (t >= this.total) return p[hi];
        while (hi - lo > 1) { const m = (lo + hi) >> 1; if (p[m].t <= t) lo = m; else hi = m; }
        const A = p[lo], B = p[hi], k = B.t > A.t ? (t - A.t) / (B.t - A.t) : 0, o = {}; for (const f of ['x', 'y', 'z', 'p', 'r']) o[f] = A[f] + (B[f] - A[f]) * k; o.a = A.a + baseWrap(B.a - A.a) * k; return o;
    }
}

// --- Trasy lodí: bokem od mola, plavební dráhou na sever a skalní bránou na moře. Zpátky se loď otočí a k molu couvá. ---
function planShipLeave(b) { return new FleetRun(b.x, b.z, Math.PI).wait(1.5).mark('go').ease(9, { x: PORT_LANE }).go([[PORT_LANE, b.z], [PORT_LANE, -(PORT_CLIP + 16)]], { top: () => 6.5, acc: 0.7, stop: null }); }
function planShipCome(b) { return new FleetRun(PORT_LANE, -(PORT_CLIP + 16), 0).go([[PORT_LANE, -(PORT_CLIP + 16)], [PORT_LANE, PORT_TURN]], { top: () => 6, dec: 0.8, start: 5 }).ease(11, { a: Math.PI }).go([[PORT_LANE, b.z], [PORT_LANE, PORT_TURN]], { top: () => 5, acc: 0.7, dec: 0.7, back: true }).ease(9, { x: b.x }); }

// --- Trasy letadel. Vzlétá se k východu, přistává od západu, pojíždí se po severním okraji dráhy. ---
const airClimb = s => { const k = Math.max(0, Math.min(1, s / 190)); return AIR.high * k * k * (3 - 2 * k); };
function planPlanePush(run, b) { return run.go([[b.x + 16, AIR.taxi], [b.x, AIR.taxi, 12], [b.x, b.z]], { top: () => 2.6, back: true, acc: 0.8, dec: 0.8 }).mark('pushed').wait(4.5); }
function planPlaneTaxi(run, b) { return run.go([[b.x + 16, AIR.taxi], [AIR.west, AIR.taxi, 3.5], [AIR.west, AIR.go, 3.5], [AIR.west + 6, AIR.go]], { top: () => 7 }).wait(2.5).mark('takeoff'); }
function planPlaneHome(run, b) { return run.go([[AIR.touch + 78, AIR.go], [AIR.east, AIR.go, 3.5], [AIR.east, AIR.taxi, 3.5], [b.x, AIR.taxi, 12], [b.x, b.z]], { top: () => 6, start: 5 }); }
const AIR_LIFT = 58; // metry rozjezdu
const airSpeed = s => 6 + Math.min(20, s * 0.34);
// Přistání: L − s je vzdálenost do konce úseku, 78 metrů před ním se kola dotknou dráhy
const airLand = (s, L) => { const k = Math.max(0, Math.min(1, (L - s - 78) / 190)); return AIR.high * k * k * (3 - 2 * k); };
const airBrake = (s, L) => { const left = L - s; return left > 78 ? 17 + Math.min(9, (left - 78) * 0.05) : 5 + left * 0.155; };
function planPlaneLeave(b, tug) { const r = planPlaneTaxi(planPlanePush(new FleetRun(b.x, b.z, 0).wait(tug), b), b); return r.go([[AIR.west + 6, AIR.go], [120, AIR.go, 120], [360, -190]], { high: s => airClimb(s - AIR_LIFT), top: airSpeed, acc: 3.4, stop: null }); }
function planPlaneCome(b) { return planPlaneHome(new FleetRun(-330, AIR.go, Math.PI / 2).mark('air').go([[-330, AIR.go], [AIR.touch + 78, AIR.go]], { high: airLand, top: airBrake, dec: 3, start: null, stop: 5 }).mark('down'), b); }
// Vyhlídkový let: velké kolečko okolo základny a zpátky na svoje místo
function planPlaneTour(b, tug) {
    const r = planPlaneTaxi(planPlanePush(new FleetRun(b.x, b.z, 0).wait(tug), b), b);
    return planPlaneHome(r.go([[AIR.west + 6, AIR.go], [128, AIR.go, 60], [128, 160, 60], [-160, 160, 60], [-160, AIR.go, 60], [AIR.touch + 78, AIR.go]], { high: (s, L) => Math.min(airClimb(s - AIR_LIFT), airLand(s, L)), top: (s, L) => Math.min(airSpeed(s), s > 330 ? 21 : 26, airBrake(s, L)), acc: 3.4, dec: 3, stop: 5 }).mark('down'), b);
}

function createFleet3d(X) {
    const { T, scene, picks, pickGeo, pickMat, drop, mats, meshes } = X, P = BASE_PAL, CAN = ['#c8452f', '#2f66b8', '#e0a21c', '#2f8f6b', '#dfe4ee', '#7a4fc0'];
    const box = new T.Group(); scene.add(box);
    const build = fn => { const k = new BaseKit(T); fn(k); return meshes(k.geometry()); };

    // --- Moře, plavební dráha a skalní brána. Lodě mají vlastní materiály, které za bránou končí. ---
    const edge = [new T.Plane(new T.Vector3(0, 0, 1), PORT_CLIP)], wet = {}; for (const k of ['solid', 'glass', 'lit', 'neon']) { wet[k] = mats[k].clone(); wet[k].onBeforeCompile = mats[k].onBeforeCompile; wet[k].clippingPlanes = edge; }
    box.add(X.outdoor(build(k => {
        const rim = '#8d93a8', deep = '#2c2750', sea = '#1f6f9e';
        k.box('solid', deep, 15.4, 3.4, 58, 65.6, -3.75, -15).box('solid', deep, 31, 3.4, 44, 57.8, -3.75, -66);
        const s = new T.Shape(); s.moveTo(43.1, -13.9); s.lineTo(72.6, -13.9); s.lineTo(72.6, 87); s.lineTo(43.1, 87); k.add('bare', sea, new T.ShapeGeometry(s), 0, 0.06, 0, -Math.PI / 2);
        k.box('solid', rim, 0.8, 0.9, 102, 72.9, -0.4, -37).box('solid', rim, 15, 0.9, 0.8, 65.6, -0.4, 13.7).box('solid', rim, 0.8, 0.9, 44, 42.8, -0.4, -65.4);
        for (let i = 0; i < 16; i++) k.box('bare', '#3a8fbf', 2.4 + i % 3, 0.03, 0.18, 46 + (i * 7) % 24, 0.07, -74 + i * 5.3);
        // Skalní brána: vpředu otvor, vzadu plná stěna, lodě mizí uvnitř
        const hill = hole => { const o = new T.Shape(); [[42.4, -1], [42.8, 5], [45, 8.6], [47.4, 11.6], [50.6, 13], [54, 15.4], [58, 16.2], [62, 14.6], [65.6, 13.2], [68.6, 9.6], [71.6, 7.4], [73.2, 3], [73.3, -1]].forEach((q, n) => n ? o.lineTo(...q) : o.moveTo(...q)); if (hole) { const h = new T.Path(); h.moveTo(50.4, -0.9); h.lineTo(50.4, 6.4); h.absarc(PORT_LANE, 6.4, 6.6, Math.PI, 0, true); h.lineTo(63.6, -0.9); o.holes.push(h); } return new T.ExtrudeGeometry(o, { depth: hole ? 7 : 2, bevelEnabled: false, curveSegments: 10 }).toNonIndexed(); };
        k.add('solid', '#6f7390', hill(true), 0, 0, -87).add('solid', '#5d6180', hill(false), 0, 0, -89.2).box('solid', '#1a2140', 13.4, 13, 0.1, PORT_LANE, -0.5, -87.1);
        for (const [x, z, r, h] of [[45.4, -80, 3.4, 5], [48.2, -82, 2.4, 9], [68.6, -80.4, 3.6, 6], [66, -82, 2.2, 9.5], [45, -90, 4.6, 9], [69.6, -90, 4.4, 8], [57, -91, 6, 14]]) k.rock('solid', '#777c9a', r, h, x, -1, z, 6);
        for (const [x, z] of [[51.5, -76], [62.5, -76], [71.4, -44], [71.4, -8]]) k.cyl('solid', x < 60 ? '#2f9e5f' : '#d9342b', 0.5, 0.7, 1, x, 0, z, 10).cyl('lit', '#fff3c9', 0.18, 0.18, 0.35, x, 1, z, 8); // bóje
        for (const x of [PORT_CRANE.x - 1.8, PORT_CRANE.x + 1.8]) k.box('bare', '#5b6380', 0.22, 0.06, 41, x, 0, -9.4); // kolej jeřábu
    })));

    // --- Kontejnery: všechny v jedné síti, ať to stihne i telefon ---
    const MAX = 60, canGeo = (() => { const k = new BaseKit(T); k.box('solid', '#ffffff', 2.1, 1.66, 3.8, 0, 0, 0); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) k.box('solid', '#d4d8e4', 0.06, 1.4, 0.16, s * 1.05, 0.12, -1.5 + i * 0.75); k.box('solid', '#c3cad9', 1.7, 1.3, 0.06, 0, 0.16, 1.9); return k.geometry().solid; })();
    const cans = new T.InstancedMesh(canGeo, wet.solid, MAX), hide = new T.Matrix4().makeScale(0, 0, 0), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), U = new T.Vector3(), ONE = new T.Vector3(1, 1, 1); cans.castShadow = true; cans.receiveShadow = true; cans.frustumCulled = false;
    const free = []; for (let i = MAX - 1; i >= 0; i--) { cans.setMatrixAt(i, hide); cans.setColorAt(i, new T.Color('#ffffff')); free.push(i); } box.add(cans);
    let mix = 5; const newCan = () => { const i = free.pop(); mix = (mix * 7 + 3) % 31; cans.setColorAt(i, new T.Color(CAN[mix % 6])); cans.instanceColor.needsUpdate = true; return i; }, dropCan = i => { cans.setMatrixAt(i, hide); cans.instanceMatrix.needsUpdate = true; free.push(i); };
    const putCan = (i, x, y, z, a = 0) => { cans.setMatrixAt(i, M.compose(U.set(x, y, z), Q.setFromEuler(E.set(0, a, 0)), ONE)); cans.instanceMatrix.needsUpdate = true; };
    // Místo číslo i na lodi (šest dole, šest nahoře) a na molu (tři dole, tři nahoře)
    const shipSpot = (s, i) => { const lx = -1.15 + (i % 2) * 2.3, lz = PORT_ROWS[Math.floor(i % 6 / 2)], c = Math.cos(s.at.a), n = Math.sin(s.at.a); return [s.at.x + lx * c + lz * n, s.at.y + 1.65 + Math.floor(i / 6) * 1.72, s.at.z - lx * n + lz * c]; };
    const quaySpot = (b, i) => [PORT_CRANE.x, Math.floor(i / 3) * 1.72, PORT_BERTHS[b].z - PORT_ROWS[i % 3]];
    const quay = [[], []];

    // --- Jeřáb ---
    const crane = { z: PORT_CRANE.home, x: 0, y: PORT_CRANE.up, job: null, rest: 3, out: true, side: 0, count: 0 }, gantry = new T.Group(), trolley = new T.Group(), rope = new T.Mesh(new T.BoxGeometry(0.1, 1, 0.1), new T.MeshLambertMaterial({ color: '#262b45' })), grab = build(k => k.box('solid', P.gold, 2.2, 0.22, 3.9, 0, 0, 0).box('solid', P.dark, 0.8, 0.5, 0.8, 0, 0.2, 0));
    gantry.add(build(k => { for (const x of [-1.8, 1.8]) for (const z of [-3, 3]) k.box('solid', P.orange, 0.5, 11, 0.5, x, 0.3, z).box('solid', P.dark, 0.7, 0.4, 1.3, x, 0.05, z); k.box('solid', P.orange, 0.6, 0.7, 7, -1.8, 10.6, 0).box('solid', P.orange, 0.6, 0.7, 7, 1.8, 10.6, 0).box('solid', P.orange, 17, 0.8, 0.8, 4, 11.3, 0).box('solid', P.orange, 0.5, 3.4, 0.5, -1.8, 12, 0).box('solid', P.steel, 9.6, 0.12, 0.12, 2.9, 13.6, 0, 0, 0, -0.32); }));
    trolley.add(build(k => k.box('solid', P.white, 1.5, 1.3, 1.6, 0, 9.9, 1.2).box('glass', P.glass, 1.52, 0.6, 0.8, 0, 10.1, 1.65).box('solid', P.dark, 1.2, 0.4, 1.2, 0, 11, 0)), rope, grab); gantry.add(trolley); gantry.visible = false; box.add(gantry);
    function placeCrane() { gantry.position.set(PORT_CRANE.x, 0, crane.z); trolley.position.x = crane.x; const top = crane.y + 1.7; grab.position.y = top; rope.position.y = (top + 11) / 2; rope.scale.y = 11 - top; if (crane.can !== undefined) putCan(crane.can, PORT_CRANE.x + crane.x, crane.y, crane.z); }
    const near = (v, to, max, dt) => { const d = to - v, s = Math.min(max, Math.abs(d) * 2.2 + 0.12) * dt; return Math.abs(d) <= s ? to : v + Math.sign(d) * s; };
    function nextLoad() {
        const berth = [crane.side, 1 - crane.side].find(b => ships.some(s => s.box && s.berth === b && s.state === 'dock' && !s.leave)); if (berth === undefined) return null;
        const s = ships.find(q => q.berth === berth && q.state === 'dock' && !q.leave), q = quay[berth];
        if (q.length >= 6 || s.cans.length <= 3) crane.out = false; if (!q.length || s.cans.length >= 11) crane.out = true; if ((crane.out ? s.cans.length : q.length) < 1) return null;
        if (++crane.count > 5) { crane.count = 0; crane.side = 1 - berth; }
        return { ship: s, berth, out: crane.out, step: 0 };
    }
    function stepCrane(dt) {
        const c = crane; if (!c.job) { if ((c.rest -= dt) > 0) return false; c.job = nextLoad(); if (!c.job) { c.rest = 2; return false; } }
        const j = c.job, s = j.ship, q = quay[j.berth], from = () => j.out ? shipSpot(s, s.cans.length - 1) : quaySpot(j.berth, q.length - 1), to = () => j.out ? quaySpot(j.berth, q.length) : shipSpot(s, s.cans.length);
        const over = p => { c.z = near(c.z, p[2], 2.4, dt); c.x = near(c.x, p[0] - PORT_CRANE.x, 2.8, dt); return Math.abs(c.z - p[2]) < 0.01 && Math.abs(c.x + PORT_CRANE.x - p[0]) < 0.01; }, hook = y => (c.y = near(c.y, y, 2.6, dt)) === y;
        if (j.step === 0 && over(from())) j.step = 1; else if (j.step === 1 && hook(from()[1])) { c.can = (j.out ? s.cans : q).pop(); j.step = 2; j.t = 0.5; } else if (j.step === 2 && (j.t -= dt) < 0 && hook(PORT_CRANE.up)) j.step = 3;
        else if (j.step === 3 && over(to())) j.step = 4; else if (j.step === 4 && hook(to()[1])) { const p = to(); (j.out ? q : s.cans).push(c.can); putCan(c.can, ...p, 0); c.can = undefined; j.step = 5; j.t = 0.5; } else if (j.step === 5 && (j.t -= dt) < 0 && hook(PORT_CRANE.up)) { c.job = null; c.rest = 1.6; }
        placeCrane(); return true;
    }

    // --- Lodě ---
    const ships = [], planes = [], hulls = {}, wings = {};
    const hull = (i, n) => hulls[i + '|' + n] || (hulls[i + '|' + n] = (() => { const k = new BaseKit(T); BASE_BUILD.ship(k, i, true, n); return k.geometry(); })()), wing = (i, n) => wings[i + '|' + n] || (wings[i + '|' + n] = (() => { const k = new BaseKit(T); BASE_BUILD.plane(k, i, n); return k.geometry(); })());
    const body = (geo, m) => { const g = new T.Group(); for (const k in geo) { const o = new T.Mesh(geo[k], m[k]); o.castShadow = k === 'solid'; o.receiveShadow = k === 'solid'; o.userData.shared = true; g.add(o); } return g; };
    const foamMat = new T.MeshBasicMaterial({ color: '#dff2ff', transparent: true, opacity: 0.5, depthWrite: false, clippingPlanes: edge }), foamGeo = new T.PlaneGeometry(0.7, 7).rotateX(-Math.PI / 2);
    const addPick = (o, id, size) => { o.pick = new T.Mesh(pickGeo, pickMat); o.pick.scale.set(...size); o.pick.userData = { id }; picks.add(o.pick); };
    const bob = s => 0.18 + Math.sin(clock * 1.1 + s.berth * 2) * 0.08;
    let clock = 0, sea = null, air = null, still = false, seaRest = 0, airRest = 0, wantS = [], wantP = [], nextTour = 90, star = null, puffs = [];

    function newShip(v, berth) {
        const h = baseHash(v.id), s = { id: v.id, n: v.n, berth, state: 'dock', cans: [], at: { x: PORT_BERTHS[berth].x, y: 0.18, z: PORT_BERTHS[berth].z, a: Math.PI }, box: shipHasCans(v.n), g: body(hull(h % 3, v.n), wet) };
        if (s.box) for (let i = 0; i < 5 + h % 5; i++) s.cans.push(newCan()); s.foam = [-1, 1].map(q => { const m = new T.Mesh(foamGeo, foamMat); m.userData.shared = true; m.position.set(q * 2.4, -0.06, -10.5); m.rotation.y = q * -0.2; m.visible = false; m.renderOrder = 2; s.g.add(m); return m; });
        addPick(s, 'ship:' + s.id, [5.4, 6.5, 23]); box.add(s.g); ships.push(s); if (berth < 2 && !quay[berth].length) for (let i = 0; i < 3; i++) { const c = newCan(); quay[berth].push(c); putCan(c, ...quaySpot(berth, i)); }
        placeShip(s); return s;
    }
    function placeShip(s, speed = 0) { const p = s.at; s.g.position.set(p.x, p.y, p.z); s.g.rotation.y = p.a; s.pick.position.set(p.x, 3, p.z); s.pick.rotation.y = p.a; s.pick.updateMatrixWorld(); s.foam.forEach(m => { m.visible = Math.abs(speed) > 1; m.position.z = speed < 0 ? 11 : -10.5; }); s.cans.forEach((c, i) => { const [x, y, z] = shipSpot(s, i); putCan(c, x, y, z, p.a); }); }
    function sinkShip(s) { s.cans.forEach(dropCan); picks.remove(s.pick); box.remove(s.g); ships.splice(ships.indexOf(s), 1); if (sea === s) sea = null; }

    // --- Letadla, tahač a dráha ---
    const strip = build(k => {
        const W = P.white; k.box('solid', '#2c2750', 124, 3.4, 19.4, -20, -3.7, -52.2).box('solid', '#555c78', 122.6, 0.1, 18.6, -20, -0.13, -52.2).box('solid', '#4a5069', 121, 0.1, 9, -20, -0.1, AIR.go).box('solid', '#555c78', 50, 0.1, 16, -14.5, -0.09, -36);
        for (let x = -70; x < 34; x += 7) k.box('solid', W, 3.6, 0.03, 0.4, x, 0.01, AIR.go); for (const x of [-77, 37]) for (let i = 0; i < 5; i++) k.box('solid', W, 4, 0.03, 0.7, x, 0.01, AIR.go - 3.2 + i * 1.6);
        k.box('solid', '#ffd166', 112, 0.03, 0.2, -18, 0.02, AIR.taxi); for (const s of AIR_STANDS) k.box('solid', '#ffd166', 0.2, 0.03, 13, s.x, 0.02, -36).box('solid', '#ffd166', 3, 0.03, 0.3, s.x, 0.02, -29.4);
        for (let x = -79; x < 41; x += 8) for (const z of [-42.9, -61.2]) k.box('lit', z > -50 ? '#fff3c9' : '#9fd0ff', 0.3, 0.3, 0.3, x, 0, z);
        k.cyl('solid', W, 0.1, 0.12, 4.4, -50, 0, -44, 8); for (const [x, z, c] of [[-31, -29.5, '#c8452f'], [-30, -28.6, '#2f66b8'], [5.4, -29.6, '#e0a21c']]) k.box('solid', c, 1.5, 0.9, 0.9, x, 0.1, z).tube('solid', P.black, 0.18, 1, x, 0.18, z, 'z', 8);
    }); strip.visible = false; box.add(strip);
    const sock = build(k => { for (let i = 0; i < 4; i++) k.add('solid', i % 2 ? '#ffffff' : '#ff7a2f', new T.CylinderGeometry(0.46 - i * 0.08, 0.38 - i * 0.08, 0.6, 10), 0, 0, 0.4 + i * 0.6, -Math.PI / 2 + 0.14, 0, 0); }); sock.position.set(-50, 4.1, -44); strip.add(sock);
    const tug = build(k => k.box('solid', P.gold, 1.7, 0.75, 2.8, 0, 0.35, 0).box('solid', P.gold, 1.5, 0.8, 1, 0, 1.1, -0.6).box('glass', P.glass, 1.52, 0.5, 0.7, 0, 1.3, -0.5).box('solid', P.dark, 0.3, 0.16, 1.4, 0, 0.45, 1.9).box('neon', '#ffb020', 0.3, 0.16, 0.3, 0, 1.9, -0.6).tube('solid', P.black, 0.36, 1.8, 0, 0.36, 0.9, 'x', 10).tube('solid', P.black, 0.36, 1.8, 0, 0.36, -0.9, 'x', 10)), TUG = { x: -18, z: -30.4, a: 0 }; strip.add(tug);
    let tugRun = null;
    const placeTug = p => { tug.position.set(p.x, 0, p.z); tug.rotation.y = p.a; }; placeTug(TUG);
    // Tahač dojede před nos, vytlačí letadlo na dráhu a vrátí se stejnou cestou
    function planTug(b, plane) {
        const nose = b.z + 7.9, r = new FleetRun(TUG.x, TUG.z, TUG.a).go([[TUG.x, TUG.z], [TUG.x, -27.2, 1.2], [b.x, -27.2]], { top: () => 3.4 }).ease(1.4, { a: Math.PI }).ease(1, { z: nose }), came = r.pts.slice(); r.wait(1);
        const from = r.total, push = plane(from), n = push.marks.pushed; for (let t = from; t <= n; t += 0.4) { const p = push.at(t); r.add(0.4, { x: p.x + Math.sin(p.a) * 7.9, z: p.z + Math.cos(p.a) * 7.9, a: p.a + Math.PI }); }
        const back = r.pts.slice(came.length); r.wait(0.8); for (let i = back.length - 1; i > 0; i--) r.add((back[i].t - back[i - 1].t) * 0.8, { x: back[i - 1].x, z: back[i - 1].z, a: back[i - 1].a }); for (let i = came.length - 1; i > 0; i--) r.add(came[i].t - came[i - 1].t, { x: came[i - 1].x, z: came[i - 1].z, a: came[i - 1].a });
        return [push, r];
    }
    function newPlane(v, stand) {
        const p = { id: v.id, n: v.n, stand, state: 'dock', at: { ...AIR_STANDS[stand], y: 0, a: 0, p: 0, r: 0 }, g: body(wing(baseHash(v.id) % 3, v.n), mats) }; p.g.scale.setScalar(AIR.scale); p.g.rotation.order = 'YXZ'; addPick(p, 'plane:' + p.id, [10, 4, 12]); box.add(p.g); planes.push(p); placePlane(p); return p;
    }
    // Letadlo nikdy neproletí těsně před očima, radši se na chvíli schová
    function placePlane(p) { const q = p.at, by = p === star ? 99 : X.cam.position.distanceTo(U.set(q.x, q.y, q.z)), far = Math.max(0, Math.min(1, Math.min((q.x + 330) / 60, (350 - q.x) / 70, (by - 20) / 25))); p.g.position.set(q.x, q.y, q.z); p.g.rotation.set(-q.p, q.a, q.r); p.g.scale.setScalar(AIR.scale * Math.max(0.001, far)); p.g.visible = far > 0.01; p.pick.position.set(q.x, q.y + 2, q.z); p.pick.rotation.y = q.a; p.pick.updateMatrixWorld(); }
    function dropPlane(p) { picks.remove(p.pick); box.remove(p.g); planes.splice(planes.indexOf(p), 1); if (air === p) air = null; if (star === p) star = null; }

    // --- Kdo má kde být ---
    const spare = (list, key, n) => { for (let i = 0; i < n; i++) if (!list.some(o => o[key] === i)) return i; return -1; };
    function apply(m, { jump, calm }) {
        still = calm; const port = m.site.find(s => s.id === 'port_hub'), field = m.site.find(s => s.id === 'airport_hangar'); gantry.visible = !!(port && port.level); strip.visible = !!(field && field.level); wantS = m.ships; wantP = m.planes;
        ships.forEach(s => { s.leave = !wantS.some(v => v.id === s.id); }); planes.forEach(p => { p.leave = !wantP.some(v => v.id === p.id); });
        if (!jump && !still) return;
        [...ships].forEach(s => { if (s.leave || s.state !== 'dock') sinkShip(s); }); [...planes].forEach(p => { if (p.leave || p.state !== 'dock') dropPlane(p); }); sea = air = star = tugRun = null; placeTug(TUG);
        if (crane.job) { if (crane.can !== undefined) { dropCan(crane.can); crane.can = undefined; } Object.assign(crane, { job: null, x: 0, y: PORT_CRANE.up }); }
        wantS.forEach(v => { if (!ships.some(s => s.id === v.id)) newShip(v, spare(ships, 'berth', 3)); }); wantP.forEach(v => { if (!planes.some(p => p.id === v.id)) newPlane(v, spare(planes, 'stand', 3)); }); placeCrane(); X.touch();
    }
    function sendShip(s) { s.state = 'out'; s.run = planShipLeave(PORT_BERTHS[s.berth]); s.t = 0; sea = s; }
    function sendPlane(p, tour) { const b = AIR_STANDS[p.stand]; [p.run, tugRun] = planTug(b, wait => tour ? planPlaneTour(b, wait) : planPlaneLeave(b, wait)); tugRun.t = 0; p.state = tour ? 'tour' : 'out'; p.t = 0; air = p; if (tour) nextTour = 200; }
    function plan(dt) {
        if (!sea && (seaRest -= dt) < 0) {
            const go = ships.find(s => s.leave && s.state === 'dock' && !(crane.job && crane.job.ship === s)), come = wantS.find(v => !ships.some(s => s.id === v.id)), b = spare(ships, 'berth', 3);
            if (go) sendShip(go); else if (come && b >= 0) { const s = newShip(come, b); s.state = 'in'; s.run = planShipCome(PORT_BERTHS[b]); s.t = 0; s.at = { ...s.run.at(0), y: 0.18 }; placeShip(s); sea = s; }
        }
        if (!air && !tugRun && (airRest -= dt) < 0) {
            const go = planes.find(p => p.leave), come = wantP.find(v => !planes.some(p => p.id === v.id)), b = spare(planes, 'stand', 3);
            if (go) sendPlane(go); else if (come && b >= 0) { const p = newPlane(come, b); p.state = 'in'; p.run = planPlaneCome(AIR_STANDS[b]); p.t = 0; p.at = p.run.at(0); placePlane(p); air = p; } else if (planes.length && (nextTour -= dt) < 0) sendPlane(planes[Math.floor(clock) % planes.length], true);
        }
    }

    // --- Co může spustit hráč ---
    function horn(id) {
        const s = ships.find(q => q.id === id) || ships.find(q => q.state === 'dock') || ships[0]; if (!s) return null; X.sound('ship');
        if (!still && !puffs.length) puffs = [0, 1, 2, 3].map(i => { const m = new T.Mesh(new T.IcosahedronGeometry(0.7, 1), new T.MeshLambertMaterial({ color: '#f2f4fa', transparent: true, opacity: 0, depthWrite: false })); m.visible = false; box.add(m); return { m, t: -i * 0.45, s }; });
        return s;
    }
    // Vyhlídkový let. Vrací letadlo, nebo null, když zrovna nejde.
    function flight(id) { const p = !still && !air && !tugRun && (planes.find(q => q.id === id && !q.leave) || planes.find(q => !q.leave)); if (!p) return null; sendPlane(p, true); star = p; return p; }

    function step(dt) {
        clock += dt; if (still) return { busy: false, slow: false }; plan(dt); let busy = false, slow = false;
        if (sea) {
            const s = sea, was = s.at; s.t += dt; s.at = { ...s.run.at(s.t), y: bob(s) }; const f = (s.at.x - was.x) * Math.sin(was.a) + (s.at.z - was.z) * Math.cos(was.a); placeShip(s, dt ? f / dt : 0); busy = true;
            if (s.t >= s.run.total) { if (s.state === 'out') sinkShip(s); else { s.state = 'dock'; s.at = { ...PORT_BERTHS[s.berth], y: bob(s), a: Math.PI }; placeShip(s); } sea = null; seaRest = 3; }
        }
        ships.forEach(s => { if (s.state === 'dock') { s.at.y = bob(s); placeShip(s); } });
        if (gantry.visible && stepCrane(dt)) slow = true;
        if (air) {
            const p = air, was = p.t; p.t += dt; if (p === star && was < p.run.marks.takeoff && p.t >= p.run.marks.takeoff) X.sound('plane'); p.at = p.run.at(p.t); placePlane(p); if (p.at.y < 30) busy = true;
            if (p.t >= p.run.total) { if (p.state === 'out') dropPlane(p); else { p.state = 'dock'; p.at = { ...AIR_STANDS[p.stand], y: 0, a: 0, p: 0, r: 0 }; placePlane(p); if (star === p) star = null; } air = null; airRest = 4; }
        }
        if (tugRun) { tugRun.t += dt; placeTug(tugRun.at(tugRun.t)); if (tugRun.t >= tugRun.total) { tugRun = null; placeTug(TUG); } }
        if (strip.visible) { sock.rotation.y = 1.9 + Math.sin(clock * 0.4) * 0.35; sock.rotation.x = Math.sin(clock * 0.9) * 0.08; }
        if (puffs.length) { let on = false; puffs.forEach(q => { q.t += dt; const k = q.t / 2.6; q.m.visible = k > 0 && k < 1; if (k < 1) on = true; if (!q.m.visible) return; const a = q.s.at; q.m.position.set(a.x - Math.sin(a.a) * 8, 8.6 + k * 5, a.z - Math.cos(a.a) * 8 + k * 1.4); q.m.scale.setScalar(0.6 + k * 1.7); q.m.material.opacity = 0.75 * (1 - k); }); if (!on) { puffs.forEach(q => { box.remove(q.m); q.m.geometry.dispose(); q.m.material.dispose(); }); puffs = []; } }
        return { busy, slow };
    }
    // V noci svítí okna lodí stejně jako okna domů
    const sky = () => { wet.lit.emissiveIntensity = mats.lit.emissiveIntensity; wet.lit.color.copy(mats.lit.color); };
    const what = () => air ? { out: 'odlétá na zakázku', in: 'vrací se domů', tour: 'letí na vyhlídku' }[air.state] : '';
    return { apply, step, sky, horn, flight, ships, planes, crane, quay, get air() { return air; }, get sea() { return sea; }, get star() { return star; }, set star(p) { star = p; }, get tugAway() { return !!tugRun; }, what, plan: { planShipLeave, planShipCome, planPlaneLeave, planPlaneCome, planPlaneTour }, freeCans: () => free.length, tour: n => { nextTour = n; } };
}
