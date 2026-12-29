// ============================================================
// MECHANICI V SERVISU
// Tři lidé z portrétů: Klára (mechanik_2), Bohumil (mechanik) a Otakar (mechanik_3). Chodí po hale a pracují na autech.
// Soubor haly se nemění. Stav hry nečte ani nemění, všechno dostává přes hire() a send().
// Potřebuje: base3d.js, floors3d.js (roomPerson), servis3d.js. Pro diagnostiku a lakovnu i servis-vybaveni3d.js.
//
//   const crew = createServisCrew(THREE, hall, { calm });
//   crew.hire({ klara: true, bohumil: true, otakar: false }, true);   // true = hned na místě
//   crew.send('klara', 'kolo', 'van');   // pod | kolo | diag | lak | volno
//   crew.update(dt);   // v onFrame haly, vrátí true, dokud někdo jde nebo stříká
// ============================================================

const SERVIS_CREW = { klara: { n: 'Klára', job: 'učnice', img: 'mechanik_2' }, bohumil: { n: 'Bohumil K.', job: 'šéfmechanik', img: 'mechanik' }, otakar: { n: 'Otakar', job: 'lakýrník', img: 'mechanik_3' } };
const SERVIS_TASKS = { pod: 'Pracuje pod autem', kolo: 'Pracuje u kola', diag: 'Čte diagnostiku', lak: 'Stříká lak', volno: 'Má volno' };

function createServisCrew(T, hall, o = {}) {
    const calm = !!o.calm, scene = hall.scene, S = 0.9, AISLE = 7.3, mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, envMapIntensity: 0.55 }), owned = [];
    const mist = new T.MeshBasicMaterial({ color: '#ff8126', transparent: true, opacity: 0.34, depthWrite: false, side: T.DoubleSide }), root = new T.Group(); scene.add(root);
    const make = (f, to) => { const k = new BaseKit(T); f(k); const q = k.geometry(), g = new T.Group(); for (const n in q) { owned.push(q[n]); const m = new T.Mesh(q[n], mat); m.castShadow = m.receiveShadow = true; g.add(m); } to.add(g); return g; };
    const BLUE = '#26407c', ORANGE = '#ff8126', DARK = '#23283a', WHITE = '#eef1f7';
    const LOOK = {
        klara: { h: 'short', hair: '#b8492a', skin: '#f3c9a8', top: BLUE, pants: BLUE },
        bohumil: { h: 'short', hair: '#22232b', skin: '#e2b08c', top: BLUE, pants: BLUE },
        otakar: { h: 'short', hair: '#8d929c', skin: '#e6b795', top: WHITE, pants: WHITE }
    };
    // Místo, kde kdo stojí, když nemá práci
    const HOME = { klara: [-9.9, 5.5, 0.35, 'look'], bohumil: [-11.3, 6.3, 0.6, 'coffee'], otakar: [34.9, 6.9, -0.35, 'read'] };

    // Kosti: 0 boky, 1 trup, 2 hlava, 3 a 4 ruce, 5 a 6 stehna, 7 a 8 lýtka. Doplňky se kreslí v míře stojící postavy.
    const BONE = [[0, 0, 0], [0, 0.84, 0], [0, 1.6, 0], [-0.39, 1.48, 0], [0.39, 1.48, 0]], P = {};
    for (const id in SERVIS_CREW) {
        const g = new T.Group(), body = roomPerson(T, LOOK[id], mat), on = (i, f) => { const h = new T.Group(); h.position.set(-BONE[i][0], -BONE[i][1], -BONE[i][2]); body.bones[i].add(h); return make(f, h); };
        body.mesh.castShadow = body.mesh.receiveShadow = true; g.scale.setScalar(S); g.add(body.mesh); root.add(g); g.visible = false; const painter = id === 'otakar';
        on(1, k => {
            if (!painter) { k.box('solid', '#31508f', 0.4, 0.36, 0.02, 0, 1.02, 0.17); for (const s of [-1, 1]) k.box('solid', ORANGE, 0.018, 0.36, 0.024, s * 0.2, 1.02, 0.172).box('solid', ORANGE, 0.05, 0.2, 0.02, s * 0.2, 1.37, 0.17).box('solid', ORANGE, 0.05, 0.62, 0.02, s * 0.17, 0.95, -0.172); k.box('solid', ORANGE, 0.4, 0.018, 0.024, 0, 1.38, 0.172).box('solid', ORANGE, 0.555, 0.03, 0.335, 0, 0.94, 0).box('solid', DARK, 0.15, 0.12, 0.02, 0.06, 1.14, 0.185); }
            else { k.box('solid', '#c9d1df', 0.025, 0.6, 0.02, 0, 0.95, 0.167).box('solid', '#c9d1df', 0.555, 0.04, 0.335, 0, 0.94, 0); [['#ff8126', -0.16, 1.2, 0.07], ['#2466c9', 0.14, 1.05, 0.055], ['#ffc21a', -0.08, 1.02, 0.045], ['#cf3527', 0.2, 1.4, 0.05], ['#2fae66', 0.09, 1.28, 0.04]].forEach(([c, x, y, r]) => k.box('solid', c, r, r, 0.012, x, y, 0.172));
                k.box('solid', '#5b6478', 0.2, 0.15, 0.13, 0, 1.47, 0.2); for (const s of [-1, 1]) k.tube('solid', '#e58fb0', 0.055, 0.05, s * 0.12, 1.53, 0.23, 'x', 12).box('solid', DARK, 0.03, 0.05, 0.24, s * 0.13, 1.54, 0.08); }
        });
        on(2, k => {
            if (id === 'klara') { k.add('solid', LOOK.klara.hair, new T.SphereGeometry(0.1, 12, 8), 0.12, 2.06, 0.2); k.add('solid', LOOK.klara.hair, new T.SphereGeometry(0.1, 12, 8), -0.05, 2.09, 0.21); for (const s of [-1, 1]) { k.add('solid', LOOK.klara.hair, new T.SphereGeometry(0.11, 12, 8).scale(0.6, 1.25, 1.15), s * 0.225, 1.84, -0.03); for (const [x, y] of [[0.12, 1.785], [0.17, 1.8], [0.15, 1.765]]) k.box('solid', '#cf8a62', 0.018, 0.018, 0.012, s * x, y, 0.238 - (x - 0.12) * 0.7); } }
            if (id === 'bohumil') { for (const s of [-1, 1]) k.box('solid', '#9aa0aa', 0.035, 0.15, 0.13, s * 0.268, 1.92, 0.05); k.box('solid', '#4b4744', 0.05, 0.03, 0.02, 0.13, 1.79, 0.245); }
            if (painter) { k.box('solid', '#9aa0aa', 0.2, 0.05, 0.05, 0, 1.755, 0.255); for (const s of [-1, 1]) k.box('solid', '#9aa0aa', 0.05, 0.075, 0.05, s * 0.115, 1.74, 0.245).box('solid', '#7e848f', 0.1, 0.025, 0.02, s * 0.1, 1.93, 0.255); }
        });
        for (const [i, s] of [[3, -1], [4, 1]]) on(i, k => k.box('solid', painter ? '#7fb2e6' : id === 'klara' ? ORANGE : DARK, 0.145, 0.19, 0.155, s * 0.4, 0.77, 0));
        const p = P[id] = { id, g, mesh: body.mesh, B: body.bones, on: false, task: 'volno', bay: '', x: HOME[id][0], z: HOME[id][1], a: HOME[id][2], ph: 0, way: [], i: Object.keys(P).length, low: 0 };
        // Lehátko pod auto
        p.bed = make(k => { k.box('solid', '#2466c9', 0.6, 0.07, 1.35, 0, 0.1, -1.25).box('solid', DARK, 0.36, 0.07, 0.24, 0, 0.17, -1.82); for (const q of [-1, 1]) for (const d of [-0.7, -1.25, -1.8]) k.tube('solid', '#1b1d24', 0.055, 0.04, q * 0.27, 0.055, d, 'x', 10); }, g); p.bed.visible = false;
        if (painter) { // stříkací pistole míří po ruce dolů, zvednutá ruka ji namíří dopředu
            p.gun = on(3, k => k.tube('solid', '#dfe6f2', 0.035, 0.3, -0.4, 0.6, 0.05, 'z', 10).cyl('solid', '#dfe6f2', 0.03, 0.03, 0.26, -0.4, 0.44, 0.1, 10).cyl('solid', ORANGE, 0.02, 0.045, 0.06, -0.4, 0.39, 0.1, 10).tube('solid', ORANGE, 0.075, 0.13, -0.4, 0.58, 0.24, 'z', 14));
            const c = new T.ConeGeometry(0.34, 0.85, 20, 1, true); owned.push(c); p.fan = new T.Mesh(c, mist); p.fan.scale.z = 0.45; p.fan.position.set(-0.4, -0.04, 0.1); p.gun.parent.add(p.fan); p.fan.renderOrder = 6;
        }
    }

    // --- Kam si stoupnout ---
    const bayOf = n => hall.bays[n], ready = b => !!(b && b.now && b.next === undefined && Math.abs(b.z) < 0.05), wheels = new Map(), v = new T.Vector3();
    // Levé přední kolo: nejvzdálenější místo vpředu, kde se model dotýká země
    function wheel(b) {
        const q = b.now.v, id = [q.type, q.model, q.trailer].join('|'); if (wheels.has(id)) return wheels.get(id); const low = [];
        b.car.traverse(m => { const c = m.isMesh && m.geometry.attributes.color; if (!c) return; const p = m.geometry.attributes.position, z = m.parent.position.z, x = m.parent.position.x; for (let i = 0; i < p.count; i++) if (p.getX(i) < -0.4 && p.getY(i) < 0.02) low.push([p.getX(i) + x, p.getZ(i) + z]); });
        const top = Math.max(...low.map(w => w[1])), near = low.filter(w => top - w[1] < 0.5), r = low.length ? [Math.min(...near.map(w => w[0])), (top + Math.min(...near.map(w => w[1]))) / 2] : [-1.03, 1.7]; wheels.set(id, r); return r;
    }
    // Vrátí [x, z, natočení, póza, výška]. Bez auta na stání mechanik čeká na svém místě.
    function spot(p) {
        const b = bayOf(p.bay), X = b && b.g.position.x; let t = p.task; const idle = [...HOME[p.id], 0]; if (t === 'volno') return idle;
        if (t === 'diag') return hall.VIEWS.diag ? [-16.2, 6.3, 2.15, 'diag', 0] : idle; if (!ready(b)) return idle;
        if (t === 'lak') { if (p.bay !== 'paint') return idle; const n = b.car.children[0] ? b.car.children[0].position.x : 0; return [X + n + 1.95, 0.2, -Math.PI / 2, 'lak', 0]; }
        const [wx, wz] = wheel(b);
        if (t === 'kolo') { const wide = p.bay === 'truck' || p.bay === 'truckBay'; return wide ? [X + wx - 0.35, wz + 1.35, Math.PI - 0.45, b.y > 1.6 ? 'nad' : b.y > 0.55 ? 'kolo' : 'klek', 0] : [X + wx - 0.72, wz + 0.12, Math.PI / 2 + 0.1, b.y > 1.6 ? 'nad' : b.y > 0.55 ? 'kolo' : 'klek', 0]; }
        if (p.bay === 'pit' || (p.bay === 'van' && p.jama && b.y < 0.1)) return [X, 3.75, Math.PI, 'nad', -0.8];
        return b.y > 1.7 ? [X + 0.35, 0.55, Math.PI * 0.86, 'nad', 0] : [X - 2.35, p.bay === 'van' ? 0.92 : 0.25, -Math.PI / 2, 'lez', 0];
    }

    // --- Pózy: ruce (r, l), ruce do stran (rz, lz), hlava (hx, hy), předklon (up), stehna a lýtka (t1, t2, s1, s2), pokles boků (dy), prop jako v ROOM_ACTS ---
    const ACT = {
        klek: t => ({ dy: -0.42, t1: -1.5, s1: 1.5, t2: 0.12, s2: 1.42, up: 0.22, ra: -1.35 + Math.sin(t * 2.1) * 0.2, la: -1.25, hx: 0.1, prop: 11 }),
        kolo: t => ({ up: 0.14, ra: -1.45 + Math.sin(t * 2.1) * 0.2, la: -1.35, hx: 0.12, prop: 11 }),
        nad: t => ({ ra: -2.55 + Math.sin(t * 1.9) * 0.14, la: -2.4, hx: -0.4, prop: 11 }),
        lez: t => ({ flat: 1, t1: -0.8, s1: 1.75, t2: -0.55, s2: 1.35, ra: -1.5 + Math.sin(t * 1.9) * 0.16, la: -1.35, prop: 11 }),
        diag: t => { const k = Math.max(0, Math.sin(t * 0.7)); return { la: -1.15, lz: -0.1, ra: -1.2 - k * 0.45, rz: 0.1, hx: 0.05 - k * 0.1, hy: Math.sin(t * 0.35) * 0.08, up: 0.06 }; },
        lak: t => ({ ra: -1.42 + Math.sin(t * 0.8) * 0.26, la: -0.5, hx: 0.12, up: 0.05, t1: -0.12, t2: 0.12 })
    };
    let time = 0;
    function pose(p, dt) {
        const [x, z, a, act, y] = spot(p), key = [x.toFixed(2), z.toFixed(2)].join(); let turn = a, walk = false;
        if (calm || dt === null) { p.x = x; p.z = z; p.way = []; p.key = key; } else {
            if (p.key !== key) { p.key = key; const over = (Math.min(p.x, x) < 20 && Math.max(p.x, x) > 26) ? 9.1 : AISLE, near = Math.hypot(x - p.x, z - p.z) < 1.4; p.way = near ? [[x, z]] : [[p.x, over], [x, over], [x, z]]; if (p.act === 'lez') p.way.unshift([p.x - 0.55, p.z]); }
            const w = p.way[0]; if (w) { const dx = w[0] - p.x, dz = w[1] - p.z, d = Math.hypot(dx, dz), s = Math.min(d, 1.7 * dt); if (d > 0.02) { p.x += dx / d * s; p.z += dz / d * s; turn = Math.atan2(dx, dz); walk = true; p.ph += dt * 6.4; } else p.way.shift(); if (p.way.length) walk = true; }
        }
        p.act = walk ? 'walk' : act; const k = calm || dt === null ? 1 : 1 - Math.exp(-dt * 7), t = (calm ? 0.6 : time) + p.i * 2.7; p.a += Math.atan2(Math.sin(turn - p.a), Math.cos(turn - p.a)) * k;
        const sw = walk ? Math.sin(p.ph) * 0.5 : 0, q = { la: 0, ra: 0, lz: 0, rz: 0, hx: 0, hy: 0, up: 0, dy: 0, t1: 0, t2: 0, s1: 0, s2: 0, flat: 0, ...(walk ? { la: sw, ra: -sw, t1: sw, t2: -sw, s1: Math.max(0, -sw) * 0.9, s2: Math.max(0, sw) * 0.9 } : (ACT[act] || ROOM_ACTS[act])(t)) }, B = p.B;
        const cur = p.cur || (p.cur = { ...q }); for (const n in q) if (n !== 'prop') cur[n] = cur[n] === undefined ? q[n] : cur[n] + (q[n] - cur[n]) * k; // z pózy do pózy plynule
        B[0].position.y = cur.dy; B[1].rotation.x = cur.up; B[2].rotation.set(cur.hx, cur.hy, 0); B[3].rotation.set(cur.ra, 0, cur.rz); B[4].rotation.set(cur.la, 0, cur.lz); B[5].rotation.x = cur.t1; B[6].rotation.x = cur.t2; B[7].rotation.x = cur.s1; B[8].rotation.x = cur.s2; for (let i = 9; i < 13; i++) B[i].scale.setScalar(q.prop === i ? 1 : 0.0001);
        p.low += ((walk ? 0 : y) - p.low) * k; if (Math.abs(p.low) < 0.002) p.low = 0; const flat = cur.flat, drift = act === 'lak' && !walk && !calm ? Math.sin(time * 0.32) * 1.5 : 0; p.drift = (p.drift || 0) + (drift - (p.drift || 0)) * k;
        p.mesh.rotation.x = -flat * Math.PI / 2; p.mesh.position.y = flat * 0.33; p.bed.visible = flat > 0.5; p.g.position.set(p.x, p.low + (p.x < -18.7 ? 0.05 : 0), p.z + p.drift); p.g.rotation.y = p.a;
        if (p.fan) { p.fan.visible = act === 'lak' && !walk; p.gun.visible = p.task === 'lak'; if (p.fan.visible) { const b = bayOf('paint'), c = b.now.v.color, hue = typeof CAR_COLORS !== 'undefined' && CAR_COLORS.find(e => e.id === c); mist.color.set(hue ? hue.c : '#eef1f7'); } }
        return walk || q.flat !== Math.round(flat * 1000) / 1000;
    }

    // --- Kdo je v hale vidět ---
    // Bohumila z původní haly nahradí ten z portrétu. Ostatní ustoupí jen ze stání, kde právě pracuje někdo z téhle trojice.
    function others() { const busy = new Set(Object.values(P).filter(p => p.on && p.bay && p.task !== 'volno' && p.task !== 'diag').map(p => p.bay)); for (const h of hall.people || []) { if (h.name === 'Bohumil' || (h.bay && busy.has(h.bay))) h.mesh.layers.disableAll(); else h.mesh.layers.set(0); } }
    function wake() { hall.inset(hall.pad || o.pad || {}); }
    function settle(p) { pose(p, null); }
    function hire(who, now) { for (const id in who) { const p = P[id]; if (!p) continue; const was = p.on; p.on = p.g.visible = !!who[id]; if (!p.on) { p.task = 'volno'; p.bay = ''; } if (p.on && (!was || now)) settle(p); } others(); hall.gl.shadowMap.needsUpdate = true; wake(); }
    // jama: true = na prvním stání je montážní jáma, práce pod autem se dělá z ní
    function send(id, task, bay = '', q = {}) { const p = P[id]; if (!p || !p.on || !SERVIS_TASKS[task]) return false; p.task = task; p.bay = task === 'lak' ? 'paint' : task === 'diag' ? 'van' : bay; p.jama = !!q.jama; if (q.now || calm) settle(p); others(); hall.gl.shadowMap.needsUpdate = true; wake(); return true; }
    function update(dt = 0) { time += dt; let busy = false; for (const id in P) if (P[id].on && pose(P[id], dt)) busy = true; if (busy) hall.gl.shadowMap.needsUpdate = true; return busy; }
    others();
    return {
        hire, send, update, people: P,
        still: id => P[id].on && !P[id].way.length,
        // Bod nad hlavou pro štítek: hall.at('', crew.head('klara'))
        head(id) { const p = P[id]; return p.act === 'lez' ? [p.x + 0.3, 1.0, p.z] : [p.x, p.low + (p.act === 'klek' ? 1.75 : 2.15), p.z + (p.drift || 0)]; },
        dispose() { for (const h of hall.people || []) h.mesh.layers.set(0); for (const id in P) { P[id].mesh.geometry.dispose(); P[id].mesh.skeleton.dispose(); } scene.remove(root); owned.forEach(g => g.dispose()); mat.dispose(); mist.dispose(); }
    };
}
