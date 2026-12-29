// ============================================================
// PRÁCE NA AUTĚ ZBLÍZKA
// Brzdy, pneumatiky, olej a baterie, každá na čtyři klepnutí. Kreslí se do hotové haly z servis3d.js, halu nemění.
// Kolo se vyřízne přímo z modelu auta, takže se sundá opravdové kolo daného vozu. Po close() je auto zase celé.
// Potřebuje: base3d.js (BaseKit), tahace3d.js (TRUCK_KIT). Stav hry nečte ani nemění.
//
//   const work = createServisWork(THREE, hall.scene, { calm, phone });
//   work.open('brzdy', 'van', hall.bays.van);  // třetí je stání z haly, nebo { x, y, z, car }
//   hall.VIEWS.work = work.view(); hall.look('work');
//   work.step(0, done);  work.spot();  work.update(dt);  work.close();
// ============================================================

const SERVIS_WORK = {
    brzdy: ['Povolit šrouby', 'Sundat kolo', 'Vyměnit destičky', 'Nasadit kolo'],
    gumy: ['Povolit šrouby', 'Sundat kolo', 'Nová pneumatika', 'Nasadit kolo'],
    olej: ['Podsunout vanu', 'Vypustit olej', 'Vyměnit filtr', 'Nalít nový olej'],
    baterie: ['Odpojit svorky', 'Vyndat starou', 'Vložit novou', 'Připojit svorky']
};
// Jak vysoko má auto při práci být (v metrech), podle stání. Co tu není, zůstane ve výšce, kterou určila hala.
const SERVIS_WORK_LIFT = { brzdy: { van: 0.9, truck: 0.45, pit: 0.3, truckBay: 0.45 }, gumy: { van: 0.9, truck: 0.45, pit: 0.3, truckBay: 0.45 }, olej: { van: 2.15, truck: 1.35, pit: 0.7, truckBay: 1.2 }, baterie: { van: 0, truck: 0, pit: 0, truckBay: 0 } };
// Stání bez zvedáku (hráč ho ještě nekoupil) a kanál: auto stojí na stojanech
const SERVIS_WORK_STANDS = { brzdy: 0.3, gumy: 0.3, olej: 0.7, baterie: 0 };
const servisWorkLift = (fault, bay) => bay && bay.n !== 'pit' && bay.gear && !bay.gear.visible ? SERVIS_WORK_STANDS[fault] : SERVIS_WORK_LIFT[fault][bay && bay.n];

// Čím hráč krok dělá: toc = točit, tahni = táhnout, drz = držet, drhni = přejíždět, klep = klepnout. Tlačítko udělá krok vždycky samo.
const SERVIS_HANDS = { brzdy: ['toc', 'tahni', 'tahni', 'tahni'], gumy: ['toc', 'tahni', 'klep', 'tahni'], olej: ['tahni', 'drz', 'toc', 'drz'], baterie: ['klep', 'tahni', 'tahni', 'klep'] };
const SERVIS_SCENES = {}; // další závady přidává servis-opravy3d.js

function createServisWork(T, scene, o = {}) {
    const calm = !!o.calm, phone = !!o.phone, STEP = 1.15, soft = window.TRUCK_KIT.soft;
    const C = { orange: '#ff8126', dark: '#23283a', steel: '#b4bdd0', chrome: '#dfe6f2', blue: '#2466c9', red: '#cf3527', rubber: '#1b1d24', gold: '#ffc21a', green: '#2fae66', white: '#f2f4f9', brown: '#6b5442', old: '#2a1608' };
    const std = q => new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.05, side: T.DoubleSide, ...q });
    const M = { solid: std({}), metal: std({ roughness: 0.3, metalness: 0.7 }), gloss: std({ roughness: 0.25 }), glass: std({ roughness: 0.1, metalness: 0.4 }), oil: std({ roughness: 0.3, envMapIntensity: 0.35 }), lit: new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }) }; M.neon = M.lit;
    const root = new T.Group(), car = new T.Group(), floor = new T.Group(); root.add(car, floor); root.visible = false; scene.add(root); // car jezdí s autem nahoru a dolů, floor stojí na zemi
    const own = []; // co se má na konci uvolnit z paměti
    const make = (f, to = car, shade = true) => { const k = new BaseKit(T), g = new T.Group(); f(k); const q = k.geometry(); for (const n in q) { const m = new T.Mesh(q[n], M[n] || M.solid); m.castShadow = shade && n !== 'lit' && n !== 'neon'; m.receiveShadow = true; g.add(m); own.push(q[n]); } to.add(g); return g; };
    const at = (g, x, y, z) => { g.position.set(x, y, z); return g; };
    const seg = (t, a, b) => { const q = Math.max(0, Math.min(1, (t - a) / (b - a))); return q * q * (3 - 2 * q); }, mix = (a, b, q) => a + (b - a) * q;
    const fly = (g, a, b, q, hop = 0) => g.position.set(mix(a[0], b[0], q), mix(a[1], b[1], q) + Math.sin(q * Math.PI) * hop, mix(a[2], b[2], q));
    let job = null, y = 0;

    // --- Kolo vyříznuté z modelu ---
    const carMeshes = b => { const r = []; if (b && b.car) b.car.traverse(q => { if (q.isMesh && q.geometry.attributes.color && !q.geometry.index) r.push(q); }); return r; };
    // Najde kola na levé straně: kde se model dotýká země. Poloměr je ten, na jehož kružnici leží nejvíc bodů.
    function findWheels(list) {
        const low = [], v = new T.Vector3(); let pts = [];
        for (const m of list) { const p = m.geometry.attributes.position, off = m.parent.position.z; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (v.x < -0.4 && v.y < 1.4) { pts.push([v.x, v.y, v.z + off]); if (v.y < 0.02) low.push(v.z + off); } } }
        const groups = []; low.sort((a, b) => b - a).forEach(z => { const g = groups[groups.length - 1]; if (g && g[g.length - 1] - z < 0.3) g.push(z); else groups.push([z]); });
        return groups.map(g => { const z = (g[0] + g[g.length - 1]) / 2; let best = [0, 0.5]; for (let r = 0.36; r < 0.7; r += 0.01) { let n = 0; for (const q of pts) if (Math.abs(Math.hypot(q[1] - r, q[2] - z) - r) < 0.003) n++; if (n > best[0]) best = [n, r]; } const r = best[1]; let a = 9, b = -9; for (const q of pts) if (Math.abs(Math.hypot(q[1] - r, q[2] - z) - r) < 0.003) { a = Math.min(a, q[0]); b = Math.max(b, q[0]); } return { z, r, x0: a, x1: b, n: best[0] }; }).filter(w => w.n > 20);
    }
    // Rozdělí trojúhelníky auta: co patří ke kolu, jde do vlastních dílů, zbytek zůstane na autě
    function cutWheel(list, w) {
        const parts = { tire: [], rim: [], nut: [] }, back = [];
        for (const m of list) {
            const g = m.geometry, p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, off = m.parent.position.z, keep = [], hit = { tire: [], rim: [], nut: [] };
            for (let i = 0; i < p.count; i += 3) {
                let far = 0, inside = true, nut = true;
                for (let j = i; j < i + 3 && inside; j++) { const x = p.getX(j), dy = p.getY(j) - w.r, dz = p.getZ(j) + off - w.z, d = Math.hypot(dy, dz); far = Math.max(far, d); if (d > w.r + 0.006 || x < w.x0 - 0.1 || x > w.x1 + 0.1) inside = false; if (Math.abs(d - w.r * 0.33) > w.r * 0.085) nut = false; else { const a = Math.atan2(dy, dz) / (Math.PI / 3); if (Math.abs(a - Math.round(a)) * 0.35 > 0.085) nut = false; } }
                if (inside) hit[nut ? 'nut' : far < w.r * 0.66 ? 'rim' : 'tire'].push(i); else keep.push(i);
            }
            const take = (ids, dy = 0, dz = 0, dx = 0) => { const G = new T.BufferGeometry(); for (const [name, src, d] of [['position', p, [dx, dy, dz]], ['normal', n, null], ['color', c, null]]) { const a = new Float32Array(ids.length * 9); let q = 0; for (const i of ids) for (let j = 0; j < 9; j++) a[q++] = src.array[i * 3 + j] + (d ? d[j % 3] : 0); G.setAttribute(name, new T.BufferAttribute(a, 3)); } own.push(G); return G; };
            if (keep.length * 3 === p.count) continue;
            back.push([m, g]); for (const k in hit) if (hit[k].length) parts[k].push([take(hit[k], -w.r, off - w.z, -w.xc), m.material]); m.geometry = take(keep);
        }
        return { parts, restore: () => back.forEach(([m, g]) => { m.geometry = g; }) };
    }
    // První plocha auta z daného směru: na bok se přikládá skříň baterie, na čelo nálevka
    function surface(list, from, dir, miss) { const r = new T.Raycaster(new T.Vector3(...from), new T.Vector3(...dir), 0, 6); list.forEach(m => m.updateWorldMatrix(true, false)); const h = r.intersectObjects(list, false)[0]; return h ? h.distance : miss; }

    // --- Nářadí a díly ---
    const cart = (x, z, top = '#e8edf6') => at(make(k => { // vozík s odkládací plochou
        soft(k, 'gloss', C.red, 0.95, 0.46, 0.55, 0.05, 0, 0.42, 0); for (let i = 0; i < 3; i++) k.box('metal', C.chrome, 0.5, 0.025, 0.03, 0, 0.3 + i * 0.13, 0.285); k.box('solid', C.rubber, 1.0, 0.04, 0.6, 0, 0.65, 0).box('metal', top, 0.92, 0.012, 0.52, 0, 0.69, 0);
        for (const s of [-1, 1]) { k.box('metal', C.steel, 1.0, 0.06, 0.02, 0, 0.69, s * 0.29).box('metal', C.steel, 0.02, 0.06, 0.6, s * 0.49, 0.69, 0); for (const d of [-0.2, 0.2]) k.tube('solid', C.rubber, 0.08, 0.05, s * 0.36, 0.08, d, 'x', 14).box('metal', C.steel, 0.05, 0.12, 0.08, s * 0.36, 0.1, d); } k.tube('metal', C.steel, 0.02, 0.6, -0.6, 0.62, 0, 'z', 8);
    }, floor), x, 0, z);
    const gun = () => make(k => k.tube('metal', C.chrome, 0.045, 0.16, 0.08, 0, 0, 'x', 6).tube('metal', '#7d879c', 0.075, 0.1, -0.04, 0, 0, 'x', 14).tube('gloss', C.orange, 0.095, 0.24, -0.2, 0, 0, 'x', 16).tube('solid', C.dark, 0.1, 0.05, -0.34, 0, 0, 'x', 16).box('gloss', C.dark, 0.09, 0.26, 0.075, -0.22, -0.32, 0, 0, 0, -0.15).box('solid', C.orange, 0.03, 0.06, 0.04, -0.15, -0.16, 0).box('gloss', C.orange, 0.15, 0.08, 0.1, -0.24, -0.4, 0));
    const stand = (x, z, h) => at(make(k => { for (const a of [0, 1, 2, 3]) { const q = a * Math.PI / 2 + Math.PI / 4; k.box('gloss', C.gold, 0.05, h * 0.75, 0.05, Math.cos(q) * 0.13, 0.02, Math.sin(q) * 0.13, 0, Math.sin(q) * -0.22 * Math.min(1, 0.6 / h), Math.cos(q) * 0.22 * Math.min(1, 0.6 / h)); } k.box('gloss', C.gold, 0.42, 0.03, 0.42, 0, 0, 0).cyl('metal', C.steel, 0.045, 0.045, h - 0.06, 0, 0.02, 0, 12).box('metal', C.steel, 0.2, 0.05, 0.14, 0, h - 0.06, 0); }, floor), x, 0, z);
    const stream = (color, r = 0.028) => { const g = make(k => k.cyl('oil', color, r, r * 0.8, 1, 0, -1, 0, 10), car, false); g.visible = false; g.run = (x, top, z, len, q) => { g.visible = q > 0.02 && len > 0.02; g.position.set(x, top, z); g.scale.set(1, Math.max(0.001, len * q), 1); }; return g; };

    // Kolo, šrouby a brzda. Společné pro brzdy i pneumatiky.
    function wheelSet(b, list, type, q = {}) { // q.last = poslední kolo, q.bare = bez kotouče
        const all = findWheels(list), found = q.last ? all.slice(-1) : all, w = found[0] || { z: type === 'van' ? 1.7 : type === 'solo' ? 3.07 : 1.77, r: type === 'van' ? 0.4 : 0.52, x0: type === 'van' ? -1.03 : -1.25, x1: -0.73 }; w.xc = (w.x0 + w.x1) / 2; w.w = w.x1 - w.x0;
        const cut = found[0] ? cutWheel(list, w) : null, wheel = new T.Group(), tire = new T.Group(), rim = new T.Group(), fresh = new T.Group(), s = w.r / 0.45, nutR = w.r * 0.33, face = -w.w / 2 - 0.045; car.add(wheel); wheel.add(tire, rim, fresh);
        const put = (to, a) => a.forEach(([g, mat]) => { const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; to.add(m); });
        if (cut) { put(tire, cut.parts.tire); put(rim, cut.parts.rim); } else { make(k => k.tube('solid', C.rubber, w.r, w.w, 0, 0, 0, 'x', 24), tire); make(k => k.tube('metal', C.chrome, w.r * 0.6, w.w + 0.03, 0, 0, 0, 'x', 18), rim); }
        make(k => k.tube('solid', '#0c0d12', w.r * 0.12, 0.012, face + 0.012, 0, 0, 'x', 12), rim); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; make(k => k.tube('solid', '#1a1e2a', w.r * 0.075, 0.012, face + 0.028, Math.sin(a) * nutR, Math.cos(a) * nutR, 'x', 12), rim); } // otvory po šroubech
        make(k => { k.tube('solid', '#22252f', w.r + 0.001, w.w + 0.002, 0, 0, 0, 'x', 28); const n = 26; for (let i = 0; i < n; i++) for (const q of [-1, 0, 1]) { const a = (i + (q ? 0.5 : 0)) * Math.PI * 2 / n; k.box('solid', '#2d313d', w.w * 0.26, 0.022, w.r * 0.14, q * w.w * 0.33, 0, 0); const p = k.parts.solid.pos, m = new T.Matrix4().makeRotationX(a).multiply(new T.Matrix4().makeTranslation(0, w.r - 0.008, 0)), v = new T.Vector3(); for (let j = p.length - 108; j < p.length; j += 3) { v.set(p[j], p[j + 1], p[j + 2]).applyMatrix4(m); p[j] = v.x; p[j + 1] = v.y; p[j + 2] = v.z; } } // vzorek nové pneumatiky
            k.add('solid', C.gold, new T.TorusGeometry(w.r * 0.8, 0.011, 6, 36), -w.w / 2 - 0.004, 0, 0, 0, Math.PI / 2); }, fresh); fresh.visible = false;
        // Náboj, kotouč, třmen a destičky
        const hub = at(new T.Group(), w.xc, w.r, w.z); car.add(hub); const R = w.r * 0.64, wide = [0, 1, 2, 3, 4, 5].map(i => surface(list, [car.position.x - 4, y + w.r + Math.sin(i * 1.05) * R, car.position.z + w.z + Math.cos(i * 1.05) * R], [1, 0, 0], 4 + w.x1)), dx = cut ? Math.max(-w.w * 0.4, Math.min(0.02, Math.min(...wide) - 4 - w.xc - 0.13)) : -w.w * 0.4; // kotouč patří před blatník, ale dovnitř kola
        make(k => { k.tube('solid', '#1a1d28', w.r * 1.02, 0.03, Math.max(dx + 0.12, w.w * 0.62), 0, 0, 'x', 24).tube('solid', '#3a4152', R * 1.06, 0.02, dx + 0.1, 0, 0, 'x', 24).tube('metal', '#8d97aa', w.r * 0.42, 0.1, dx - 0.04, 0, 0, 'x', 24).tube('metal', '#7d879c', w.r * 0.17, 0.2, dx - 0.07, 0, 0, 'x', 16).tube('solid', C.dark, w.r * 0.16, w.w + 0.3, w.w / 2 + 0.1, 0, 0, 'x', 12);
            if (!q.bare) k.tube('metal', '#c9d0de', R, 0.026, dx + 0.028, 0, 0, 'x', 36).tube('metal', '#c9d0de', R, 0.026, dx - 0.028, 0, 0, 'x', 36).tube('metal', '#6f7890', R * 0.93, 0.04, dx, 0, 0, 'x', 28);
            if (!q.bare) for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7; k.tube('solid', '#59617a', 0.012 * s, 0.09, dx, Math.sin(a) * R * 0.86, Math.cos(a) * R * 0.86, 'x', 8); } for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; k.tube('metal', C.chrome, 0.013 * s, 0.14, dx - 0.14, Math.sin(a) * nutR, Math.cos(a) * nutR, 'x', 8); } }, hub);
        const cal = new T.Group(), old = new T.Group(), neu = new T.Group(), arm = new T.Group(); hub.add(arm); arm.rotation.x = -0.75; arm.add(cal, old, neu); // rameno míří šikmo dopředu nahoru
        make(k => { soft(k, 'gloss', C.orange, 0.09 * s, 0.24 * s, 0.34 * s, 0.03, dx - 0.13 * s, R * 0.86, 0); soft(k, 'gloss', C.orange, 0.09 * s, 0.24 * s, 0.34 * s, 0.03, dx + 0.11 * s, R * 0.86, 0); k.box('gloss', C.orange, 0.32 * s, 0.07 * s, 0.24 * s, dx - 0.01, R * 1.08, 0); for (const q of [-1, 1]) k.tube('metal', C.chrome, 0.026 * s, 0.04, dx - 0.19 * s, R * 0.86, q * 0.1 * s, 'x', 6); }, cal);
        const pad = (g, c, th) => make(k => { for (const q of [-1, 1]) { k.box('metal', '#707a90', 0.014, 0.19 * s, 0.27 * s, dx + q * (0.052 + th), R * 0.74, 0); k.box('solid', c, th, 0.16 * s, 0.24 * s, dx + q * (0.045 + th / 2), R * 0.76, 0); } }, g); pad(old, '#5a4a40', 0.01); pad(neu, C.green, 0.032);
        const nuts = [...Array(6)].map((_, i) => { const g = make(k => k.tube('metal', '#eef2f9', w.r * 0.085, 0.055, 0, 0, 0, 'x', 6).tube('metal', '#c3cbdb', w.r * 0.11, 0.015, 0.022, 0, 0, 'x', 14)), a = i * Math.PI / 3; g.home = [w.xc + face, w.r + Math.sin(a) * nutR, w.z + Math.cos(a) * nutR]; return g; });
        const cx = w.x0 - 1.15, cz = w.z - 0.95, tool = gun(), tray = i => [cx - 0.3 + (i % 3) * 0.13, 0.725 - y, cz - 0.12 + Math.floor(i / 3) * 0.14]; cart(cx, cz);
        if (!b || b.n !== 'van' || !b.gear.visible) { const h = lifted() + w.r * 0.5 + 0.16; stand(-0.62, w.z - w.r - 0.42, h); }
        const lean = [w.x0 - 0.75, w.z + 0.95]; // sem se kolo postaví
        const S = {
            w, cut, hub, R, dx, wheel, arm, tire, rim, fresh, nuts, tool, cal, old, neu, cx, cz, lean, s,
            rest() { arm.visible = false; fly(wheel, [w.xc, w.r, w.z], [0, 0, 0], 0); wheel.rotation.set(0, 0, 0); nuts.forEach(n => { n.position.set(...n.home); n.rotation.x = 0; }); tool.position.set(cx + 0.15, 0.82 - y, cz + 0.1); tool.rotation.set(Math.PI / 2, 0, 0); neu.visible = false; old.visible = true; old.position.set(0, 0, 0); cal.position.set(0, 0, 0); },
            // Utahovák objede šrouby. dir 1 povoluje, -1 utahuje.
            bolts(t, dir) { const from = [cx + 0.15, 0.82 - y, cz + 0.1], n = Math.min(5, Math.max(0, Math.floor((t - 0.14) / 0.72 * 6))), order = [0, 3, 1, 4, 2, 5];
                order.forEach((id, i) => { const g = nuts[id], q = seg(t, 0.14 + i * 0.12, 0.3 + i * 0.12), out = dir > 0 ? q : 1 - q; fly(g, g.home, tray(id), out, 0.22); g.rotation.x = out * 7; });
                const h = nuts[order[n]].home, a = seg(t, 0, 0.12), z = seg(t, 0.88, 1), p = (t - 0.14) / 0.12 - n, prev = nuts[order[Math.max(0, n - 1)]].home, m = Math.min(1, Math.max(0, p * 2.5)), aim = [mix(prev[0], h[0], m) - 0.16 - Math.sin(Math.min(1, Math.max(0, p)) * Math.PI) * 0.05, mix(prev[1], h[1], m), mix(prev[2], h[2], m)], q = a * (1 - z); fly(tool, from, aim, q, 0.1); tool.rotation.set(Math.PI / 2 * (1 - q), 0, 0); },
            // Kolo z náboje na zem a zpátky, q = 0 na autě, 1 stojí vedle
            off(q) { const a = seg(q, 0, 0.35), b2 = seg(q, 0.3, 0.72), c = seg(q, 0.55, 1), ground = w.r - y; wheel.position.set(mix(mix(w.xc, w.x0 - 0.42, a), lean[0], c), mix(w.r, ground, b2), mix(w.z, lean[1], c)); wheel.rotation.set(c * 2.2, 0, 0); arm.visible = q > 0.12; }
        };
        S.rest(); return S;
    }
    const lifted = () => { const b = job && job.bay, l = job && servisWorkLift(job.fault, b); return b && l !== undefined ? l : y; };

    // --- Čtyři opravy: f(i, t) nastaví krok i na průběh t (0 až 1), spot(i) = kam klepnout, view(i) = kam se dívá kamera ---
    const BUILD = {
        brzdy(b, list, type) {
            const S = wheelSet(b, list, type), w = S.w, box = [S.cx + 0.22, 0.72 - y, S.cz - 0.12], hubAt = [w.xc, w.r, w.z];
            const spare = make(k => { for (const q of [-1, 1]) k.box('metal', '#707a90', 0.02, 0.19 * S.s, 0.27 * S.s, q * 0.05, 0, 0).box('solid', C.green, 0.035, 0.16 * S.s, 0.24 * S.s, q * 0.022, 0.015, 0); });
            return { S, cut: S.cut, f(i, t) {
                if (i === 0) S.bolts(t, 1); if (i === 1) S.off(t);
                if (i === 2) { const out = seg(t, 0, 0.2) - seg(t, 0.8, 1), a = seg(t, 0.18, 0.46), c = seg(t, 0.48, 0.8); S.cal.position.set(-0.34 * out, 0.16 * out, 0.1 * out); S.old.position.set(-0.75 * a, -0.15 * a, 0); S.old.visible = a < 0.98; S.old.scale.setScalar(1 - 0.5 * seg(t, 0.36, 0.46)); S.wheel.visible = true; spare.visible = c < 0.99 && t < 1; fly(spare, [box[0], 0.74 - y, box[2]], [hubAt[0], hubAt[1] + w.r * 0.36, hubAt[2] + w.r * 0.34], c, 0.25); spare.rotation.set(-0.75 * c, 0, 0); S.neu.visible = c >= 0.99; }
                else spare.visible = i < 2, spare.position.set(box[0], 0.74 - y, box[2]);
                if (i === 3) { S.off(1 - seg(t, 0, 0.5)); S.bolts(Math.max(0, (t - 0.45) / 0.55), -1); } },
            spot: i => i === 2 ? [w.xc - 0.15, w.r + w.r * 0.42, w.z + w.r * 0.4] : i === 3 ? [w.xc - 0.1, w.r, w.z] : [w.x0, w.r, w.z],
            view: i => i === 2 ? { x: w.x0, y: w.r, z: w.z, w: 1.7, h: 1.35, a: -1.08, e: 0.14, front: 1.75 } : { x: w.x0 - 0.35, y: w.r - 0.12, z: w.z + 0.05, w: 3.2, h: 2.1, a: -0.85, e: 0.18, front: 1.75 } };
        },
        gumy(b, list, type, q) {
            const S = wheelSet(b, list, type, q), w = S.w, mx = w.x0 - 1.15, mz = w.z + 1.0, my = 1.0; // vyvažovačka stojí vedle předního kola
            const mach = at(make(k => { soft(k, 'gloss', C.blue, 0.62, 0.82, 0.5, 0.05, 0.05, 0.5, 0); k.box('solid', C.dark, 0.66, 0.08, 0.54, 0.05, 0, 0).box('solid', C.rubber, 0.62, 0.03, 0.5, 0.05, 0.91, 0).box('gloss', C.blue, 0.2, 0.3, 0.24, 0.2, 0.9, 0).tube('metal', C.chrome, 0.035, 0.62, -0.18, my, 0, 'x', 12).tube('metal', C.steel, 0.11, 0.05, 0.08, my, 0, 'x', 18).box('solid', C.dark, 0.06, 0.34, 0.46, 0.27, 1.28, 0).box('neon', '#123a63', 0.01, 0.28, 0.4, 0.235, 1.31, 0); }, floor), mx + 0.55, 0, mz);
            const ok = make(k => { for (let i = 0; i < 5; i++) k.box('neon', '#5fe39a', 0.012, 0.05 + i * 0.035, 0.05, 0.226, 1.34, -0.13 + i * 0.065); }, mach); ok.visible = false;
            const on = [mx + 0.25, my - y, mz], pile = [w.x0 - 0.55, w.r - y, w.z - 0.05], store = [w.x0 - 1.6, w.r - y, w.z + 1.6], dump = [w.x0 - 0.35, w.r - y, w.z + 1.95], worn = new T.Group(); S.wheel.remove(S.tire); car.add(worn); worn.add(S.tire); make(k => { k.box('metal', '#e8edf6', 0.03, 0.035, 0.035, -w.w * 0.2, w.r - 0.005, 0).tube('solid', '#6d5a48', w.r + 0.002, w.w * 0.3, 0, 0, 0, 'x', 28); }, S.tire); // sjetá guma: prošlapaný pruh a hřebík
            S.wheel.remove(S.fresh); const nova = new T.Group(); car.add(nova); nova.add(S.fresh); S.fresh.visible = true;
            const follow = g => { g.position.copy(S.wheel.position); g.rotation.copy(S.wheel.rotation); };
            return { S, tyre: nova, cut: S.cut, f(i, t) {
                if (i === 0) { S.bolts(t, 1); follow(worn); nova.position.set(...store); }
                if (i === 1) { S.off(seg(t, 0, 0.8) * 0.72 + 0.001); const q = seg(t, 0.55, 1), p = S.wheel.position.clone(); S.wheel.position.set(mix(p.x, on[0], q), mix(p.y, on[1], q) + Math.sin(q * Math.PI) * 0.12, mix(p.z, on[2], q)); S.wheel.rotation.x = mix(S.wheel.rotation.x, 0, q); follow(worn); nova.position.set(...store); }
                if (i === 2) { S.wheel.position.set(...on); const a = seg(t, 0, 0.32), c = seg(t, 0.28, 0.62), r = seg(t, 0.62, 1) * Math.PI * 4; const p = [on[0] - 0.55, on[1], on[2]]; a < 1 ? (a < 0.5 ? fly(worn, on, p, a * 2) : fly(worn, p, dump, a * 2 - 1, 0.1)) : worn.position.set(...dump); worn.rotation.set(a * 2, 0, 0); c < 0.6 ? fly(nova, store, p, c / 0.6, 0.15) : fly(nova, p, on, (c - 0.6) / 0.4); S.wheel.rotation.x = nova.rotation.x = r; ok.visible = t > 0.95; }
                if (i === 3) { const q = seg(t, 0, 0.5); S.arm.visible = q < 0.9; S.wheel.rotation.x = 0; const m = [w.x0 - 0.45, w.r, w.z]; q < 0.65 ? fly(S.wheel, on, m, q / 0.65, 0.12) : fly(S.wheel, m, [w.xc, w.r, w.z], (q - 0.65) / 0.35); follow(nova); S.bolts(Math.max(0, (t - 0.45) / 0.55), -1); }
            }, spot: i => i === 2 ? [on[0] - w.w / 2, on[1], on[2]] : i === 3 ? [w.xc - 0.1, w.r, w.z] : [w.x0, w.r, w.z],
            view: i => i === 2 ? { x: mx, y: 0.85 - y, z: mz - 0.25, w: 3.3, h: 2.1, a: -0.7, e: 0.18, front: 1.65 } : { x: w.x0 - 0.45, y: w.r - 0.12, z: w.z + 0.3, w: 3.6, h: 2.2, a: -0.76, e: 0.18 } };
        },
        olej(b, list, type) {
            const w = findWheels(list)[0] || { z: type === 'solo' ? 3.07 : 1.75, r: 0.5 }, z = w.z + (type === 'van' ? 0.28 : 0.5), x = -0.15, low = type === 'van' ? 0.06 : 0.22, ty = lifted(), h = Math.max(0.35, ty + low - 0.55), front = w.z + (type === 'van' ? 0.95 : type === 'solo' ? 1.2 : 1.3);
            if (b && b.gear && (b.n === 'pit' || !b.gear.visible)) for (const s of [-1, 1]) for (const e of [z - (type === 'van' ? 0.75 : 1.15), z - (type === 'van' ? 3.1 : 3.3)]) stand(s * (b.n === 'pit' ? 0.82 : 0.68), e, ty + (type === 'van' ? 0.3 : 0.62)); // bez zvedáku drží auto stojany
            // Spodek motoru: vana s žebry, výpustný šroub, místo pro filtr
            make(k => { soft(k, 'metal', '#8d97aa', 0.72, 0.24, 0.62, 0.06, x, low + 0.15, z); k.box('metal', '#7a849a', 0.82, 0.05, 0.72, x, low + 0.26, z).box('solid', C.dark, 1.15, 0.35, 0.85, x, low + 0.3, z); for (let i = 0; i < 6; i++) k.box('metal', '#a9b3c7', 0.62, 0.02, 0.025, x, low + 0.018, z - 0.24 + i * 0.096); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) k.cyl('metal', C.chrome, 0.018, 0.018, 0.03, x - 0.36 + i * 0.18, low + 0.235, z + s * 0.335, 6); k.tube('metal', '#6d768c', 0.075, 0.06, x - 0.1, low + 0.05, z + 0.32, 'z', 12); k.cyl('metal', '#7a849a', 0.13, 0.13, 0.06, x - 0.58, low + 0.24, z + 0.08, 18).box('metal', '#7a849a', 0.3, 0.1, 0.16, x - 0.42, low + 0.27, z + 0.08); });
            const plugAt = [x - 0.1, low + 0.05, z + 0.37], plug = make(k => k.tube('metal', C.gold, 0.05, 0.05, 0, 0, 0, 'z', 6).tube('metal', C.chrome, 0.028, 0.06, 0, 0, -0.04, 'z', 10)), key = make(k => k.box('metal', C.chrome, 0.045, 0.42, 0.03, 0, -0.42, 0).tube('metal', C.chrome, 0.075, 0.04, 0, 0, 0, 'z', 14).tube('solid', C.dark, 0.05, 0.045, 0, 0, 0, 'z', 6).box('gloss', C.red, 0.06, 0.18, 0.045, 0, -0.5, 0));
            const filtr = (c, band) => make(k => { k.cyl('gloss', c, 0.12, 0.12, 0.24, 0, -0.24, 0, 20).cyl('gloss', c, 0.095, 0.12, 0.03, 0, -0.27, 0, 20).cyl('solid', band, 0.122, 0.122, 0.08, 0, -0.17, 0, 20); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; k.box('solid', c, 0.02, 0.05, 0.02, Math.cos(a) * 0.115, -0.265, Math.sin(a) * 0.115); } }), fAt = [x - 0.58, low + 0.24, z + 0.08], starý = filtr('#4a443f', '#6b5a48'), nový = filtr(C.orange, C.white);
            // Vana na kolečkách s trychtýřem a hladinou
            const pan = new T.Group(); floor.add(pan); make(k => { k.cyl('gloss', C.blue, 0.3, 0.34, Math.min(0.5, h * 0.6), 0, 0.1, 0, 24).cyl('metal', C.steel, 0.05, 0.05, h - 0.1, 0, 0.1, 0, 12); const g = new T.CylinderGeometry(0.46, 0.12, 0.22, 28, 1, true); k.add('gloss', C.orange, g, 0, h - 0.01, 0); k.add('metal', C.steel, new T.TorusGeometry(0.46, 0.018, 8, 32), 0, h + 0.1, 0, Math.PI / 2); k.cyl('solid', '#30364a', 0.13, 0.13, 0.02, 0, h - 0.11, 0, 18); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.7; k.box('metal', C.steel, 0.34, 0.04, 0.05, Math.cos(a) * 0.25, 0.09, Math.sin(a) * 0.25, -a).tube('solid', C.rubber, 0.06, 0.045, Math.cos(a) * 0.4, 0.06, Math.sin(a) * 0.4, 'x', 12); } }, pan);
            const level = make(k => k.cyl('oil', C.old, 1, 1, 0.012, 0, 0, 0, 28), pan, false), dark = stream(C.old, 0.034), gold = stream('#e2a21a', 0.026);
            // Vpředu servisní klapka s nálevkou a kanystr nového oleje
            const wx = car.position.x, wz = car.position.z, fx = -0.42, fy = type === 'van' ? 0.92 : 1.3, nose = front + 0.8 - surface(list, [wx + fx, y + fy, wz + front + 0.8], [0, 0, -1], 0.85), fill = new T.Group(); car.add(fill); fill.position.set(fx, fy, nose);
            make(k => { k.tube('solid', '#0d0f15', 0.12, 0.02, 0, 0, 0.012, 'z', 22).tube('metal', C.steel, 0.075, 0.05, 0, 0, 0.03, 'z', 18).tube('metal', C.steel, 0.045, 0.14, 0, 0.02, 0.1, 'z', 12); k.add('gloss', C.white, new T.CylinderGeometry(0.17, 0.05, 0.18, 24, 1, true), 0, 0.17, 0.17); k.cyl('gloss', C.white, 0.04, 0.045, 0.08, 0, 0.02, 0.17, 14).add('metal', C.steel, new T.TorusGeometry(0.17, 0.01, 6, 28), 0, 0.26, 0.17, Math.PI / 2); }, fill); const cap = make(k => k.tube('gloss', C.gold, 0.09, 0.05, 0, 0, 0, 'z', 18).box('gloss', C.gold, 0.15, 0.03, 0.06, 0, -0.015, 0.03), fill), inFun = at(make(k => k.cyl('oil', '#e2a21a', 1, 1, 0.01, 0, 0, 0, 24), fill, false), 0, 0.18, 0.17);
            const can = make(k => { soft(k, 'gloss', C.gold, 0.4, 0.46, 0.22, 0.05, 0, 0, 0); k.box('solid', C.white, 0.28, 0.2, 0.235, 0, -0.14, 0).box('solid', C.orange, 0.28, 0.05, 0.24, 0, -0.02, 0); k.add('solid', C.old, new T.SphereGeometry(0.045, 12, 8), 0, -0.07, 0.118); k.rock('solid', C.old, 0.034, 0.06, 0, -0.055, 0.118, 12); k.tube('gloss', C.gold, 0.03, 0.2, -0.05, 0.3, 0, 'x', 10).cyl('gloss', C.gold, 0.025, 0.025, 0.08, -0.14, 0.22, 0, 8).cyl('gloss', C.gold, 0.025, 0.025, 0.08, 0.04, 0.22, 0, 8).cyl('solid', C.dark, 0.045, 0.055, 0.12, 0.15, 0.22, 0, 12); }, fill);
            fill.visible = false;
            return { f(i, t) {
                if (i === 0) { const q = seg(t, 0, 0.85); pan.position.set(mix(x - 2.1, x - 0.1, q), 0, mix(z + 1.5, z + 0.42, q)); pan.rotation.y = q * 1.2; plug.position.set(...plugAt); starý.position.set(...fAt); }
                nový.visible = i > 2 || i === 2 && t > 0.44; plug.visible = true; starý.visible = i < 2 || i === 2 && t < 0.5; key.visible = i === 1 && t < 0.5; level.visible = i > 1 || i === 1 && t > 0.42;
                if (i === 1) { const a = seg(t, 0, 0.14), r = seg(t, 0.1, 0.34); fly(key, [plugAt[0] - 0.4, plugAt[1] - 0.4, plugAt[2] + 0.7], [plugAt[0], plugAt[1], plugAt[2] + 0.03], a - seg(t, 0.36, 0.5)); key.rotation.z = -r * 1.9; plug.rotation.z = -r * 6; const d = seg(t, 0.32, 0.46); fly(plug, [plugAt[0], plugAt[1], plugAt[2] + r * 0.03], [plugAt[0] + 0.42, h - y + 0.02, plugAt[2] + 0.2], d, 0.05); }
                if (i > 1) { const d = i === 2 ? 1 - seg(t, 0, 0.3) : 0; fly(plug, plugAt, [plugAt[0] + 0.42, h - y + 0.02, plugAt[2] + 0.2], d, 0.05); plug.rotation.z = d * -6; } // šroub se vrátí na místo
                 const flow = i === 1 ? seg(t, 0.38, 0.5) : 0, L = plugAt[1] - (h - y) + 0.02; dark.run(plugAt[0], plugAt[1], plugAt[2] + 0.02, L, flow); const lv = i > 1 ? 1 : i === 1 ? seg(t, 0.42, 1) : 0; level.scale.set(0.13 + lv * 0.24, 1, 0.13 + lv * 0.24); level.position.y = h - 0.1 + lv * 0.15;
                if (i === 2) { const a = seg(t, 0, 0.45), c = seg(t, 0.45, 1); dark.visible = false; starý.position.set(fAt[0] - seg(t, 0.25, 0.48) * 0.6, fAt[1] - a * 0.32, fAt[2] + seg(t, 0.25, 0.48) * 0.4); starý.rotation.y = a * 7; starý.scale.setScalar(1 - 0.7 * seg(t, 0.38, 0.5)); const k = Math.min(1, c / 0.6); fly(nový, [fAt[0] - 0.9, fAt[1] - 0.55, fAt[2] + 0.6], [fAt[0], fAt[1] - 0.18, fAt[2]], k); if (c > 0.6) nový.position.y = fAt[1] - 0.18 * (1 - (c - 0.6) / 0.4); nový.rotation.y = -c * 8; } if (i > 2) nový.position.set(...fAt);
                fill.visible = i === 3; if (i === 3) { const a = seg(t, 0, 0.28), tilt = seg(t, 0.25, 0.42) - seg(t, 0.8, 0.92), run = seg(t, 0.4, 0.48) * (1 - seg(t, 0.74, 0.8)); const end = seg(t, 0.86, 1); fill.visible = t < 1; fill.scale.setScalar(1 - end * 0.96); cap.position.set(0.24 * seg(t, 0, 0.1), -0.02, 0.05 + 0.03 * seg(t, 0, 0.1)); fly(can, [-0.85, 0.35, 0.65], [-0.34, 0.62, 0.17], a); can.rotation.z = -tilt * 1.35; can.updateMatrix(); const mouth = new T.Vector3(0.15, 0.34, 0).applyMatrix4(can.matrix), lv2 = run * 0.7 + 0.15 * seg(t, 0.4, 0.5); gold.visible = false; gold.run(fx + mouth.x, fy + mouth.y, nose + mouth.z, mouth.y - 0.2, run); inFun.visible = lv2 > 0.05; inFun.scale.set(0.06 + lv2 * 0.1, 1, 0.06 + lv2 * 0.1); inFun.position.y = 0.14 + lv2 * 0.09; } else gold.visible = false;
            }, spot: i => i === 0 ? [x - 0.1, low, z + 0.3] : i === 1 ? plugAt : i === 2 ? [fAt[0], fAt[1] - 0.12, fAt[2]] : [fx, fy + 0.15, nose + 0.2],
            view: i => i === 3 ? { x: fx - 0.12, y: fy + 0.25, z: nose, w: 2.1, h: 1.7, a: -0.42, e: 0.16 } : { x: x - 0.15, y: low - 0.22, z, w: 2.7, h: 1.9, a: -0.5, e: -0.1, front: 3.4 } };
        },
        baterie(b, list, type) {
            const w = findWheels(list)[0] || { z: 1.7, r: 0.45 }, two = type !== 'van', L = two ? 1.05 : 0.72, H = 0.5, z = w.z - w.r - (two ? 0.95 : 0.62), cy = two ? 0.72 : 0.62, wx = car.position.x, wz = car.position.z, near = [-0.3, 0, 0.3].map(q => surface(list, [wx - 4, y + cy, wz + z + q * L], [1, 0, 0], 3)), x = -4 + Math.min(...near) - 0.012, inAt = x + 0.34, out = x - 0.3;
            make(k => { k.box('solid', '#0b0d13', 0.02, H, L, x, cy - H / 2, z); for (const s of [-1, 1]) k.box('metal', '#59617a', 0.035, 0.035, L + 0.07, x - 0.012, cy - 0.0175 + s * (H / 2 + 0.017), z).box('metal', '#59617a', 0.035, H + 0.07, 0.035, x - 0.012, cy - H / 2 - 0.035, z + s * (L / 2 + 0.017)); }); // otvor ve skříni
            const lid = new T.Group(); car.add(lid); lid.position.set(x - 0.03, cy - H / 2, z); make(k => { k.box('gloss', '#343b50', 0.03, H, L, 0, 0, 0); for (let i = 0; i < 3; i++) k.box('solid', '#272d3f', 0.012, 0.03, L * 0.8, -0.018, 0.12 + i * 0.1, 0); k.box('metal', C.chrome, 0.03, 0.04, 0.16, -0.025, H - 0.08, 0); k.rock('neon', C.gold, 0.055, 0.09, -0.01, 0.03, L * 0.36, 3); }, lid);
            const tray = new T.Group(); car.add(tray); tray.position.set(inAt, cy - H / 2 + 0.03, z); make(k => { k.box('metal', C.steel, 0.5, 0.03, L * 0.92, 0, 0, 0).box('metal', C.steel, 0.03, 0.09, L * 0.92, -0.25, 0, 0); for (const s of [-1, 1]) k.box('metal', '#7d879c', 0.75, 0.035, 0.03, 0.12, 0, s * L * 0.45); }, tray);
            const n = two ? 2 : 1, bz = i => two ? (i - 0.5) * 0.47 : 0, bat = fresh => { const g = new T.Group(); car.add(g); make(k => { for (let i = 0; i < n; i++) { const q = bz(i), body = fresh ? '#20263a' : '#4a453f'; soft(k, 'gloss', body, 0.3, 0.26, 0.42, 0.025, 0, 0.14, q); k.box('gloss', fresh ? C.orange : '#8a7a66', 0.31, 0.045, 0.43, 0, 0.25, q).box('solid', fresh ? C.white : '#a2947f', 0.006, 0.12, 0.28, -0.153, 0.08, q).box('solid', fresh ? C.green : '#85786a', 0.008, 0.04, 0.28, -0.154, 0.14, q); for (let j = 0; j < 3; j++) k.cyl('solid', fresh ? '#343b50' : '#5e564c', 0.026, 0.026, 0.012, 0.04, 0.295, q - 0.11 + j * 0.11, 10);
                for (const s of [-1, 1]) { k.cyl('metal', fresh ? C.chrome : '#9d9a86', 0.028, 0.032, 0.06, -0.07, 0.295, q + s * 0.14, 12).box('solid', s > 0 ? C.red : C.dark, 0.09, 0.01, 0.09, -0.07, 0.293, q + s * 0.14); if (!fresh) for (let j = 0; j < 5; j++) k.ball('solid', '#dfeee6', 0.016 + (j % 3) * 0.006, -0.07 + Math.cos(j * 1.3) * 0.045, 0.31, q + s * 0.14 + Math.sin(j * 1.3) * 0.045); }
                k.add('solid', C.dark, new T.TorusGeometry(0.11, 0.013, 6, 16, Math.PI), 0.02, 0.29, q, 0, Math.PI / 2); } if (fresh) for (let i = 0; i < n; i++) k.cyl('neon', '#5fe39a', 0.018, 0.018, 0.008, 0.09, 0.296, bz(i), 12); }, g); return g; };
            const stará = bat(false), nová = bat(true), cab = new T.Group(); car.add(cab); // kabely se svorkami
            make(k => { for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const c = s > 0 ? C.red : '#14161e', q = bz(i) + s * 0.14, curve = new T.CatmullRomCurve3([new T.Vector3(-0.07, 0.36, q), new T.Vector3(0.06, 0.45, q), new T.Vector3(0.24, 0.4, q), new T.Vector3(0.42, 0.24, q * 0.9)]); k.add('solid', c, new T.TubeGeometry(curve, 16, 0.02, 8), 0, 0, 0); k.box('gloss', c, 0.1, 0.06, 0.075, -0.07, 0.31, q).cyl('metal', C.chrome, 0.018, 0.018, 0.03, -0.1, 0.37, q, 8); } }, cab);
            const cz = z - 0.15, cx = x - 1.6, shelf = [cx - 0.0, 0.7 - y, cz], wait = [cx, 0.7 - y, cz], trolley = cart(cx, cz), lay = [cx + 0.1, 0.02 - y, cz + 1.0]; trolley.rotation.y = Math.PI / 2;
            const lamp = at(make(k => k.ball('neon', '#5fe39a', 0.04, 0, 0, 0), car, false), x - 0.03, cy + H / 2 + 0.1, z);
            return { f(i, t) {
                const open = i === 0 ? seg(t, 0, 0.35) : i === 3 ? 1 - seg(t, 0.68, 1) : 1, slide = i === 0 ? seg(t, 0.3, 0.68) : i === 3 ? 1 - seg(t, 0.36, 0.72) : 1, clamp = i === 0 ? seg(t, 0.66, 1) : i === 3 ? 1 - seg(t, 0, 0.34) : 1;
                lid.rotation.z = open * 1.85; tray.position.x = mix(inAt, out, slide); const base = [tray.position.x, tray.position.y + 0.03, z]; cab.position.set(base[0] + clamp * 0.16, base[1] + clamp * 0.2, z); cab.rotation.z = -clamp * 0.25;
                const a = i === 1 ? seg(t, 0, 1) : i > 1 ? 1 : 0, c = i === 2 ? seg(t, 0, 1) : i > 2 ? 1 : 0; a < 1 ? fly(stará, base, lay, a, 0.55) : stará.position.set(...lay); c < 1 ? fly(nová, shelf, base, c, 0.4) : nová.position.set(...base); lamp.visible = i === 3 && t > 0.96;
            }, spot: i => i === 0 ? [x - 0.04, cy, z] : i === 2 ? [out, cy - 0.05, z] : i === 1 ? [out - 0.1, cy, z] : [out, cy + 0.2, z],
            view: i => ({ x: x - 0.45, y: cy - 0.1, z: z + 0.05, w: 3.0, h: 1.75, a: -0.98, e: 0.36 }) };
        }
    };

    // Pomůcky pro další scény. y = výška auta, pro kterou se scéna staví.
    const kit = { T, C, M, car, floor, make, at, seg, mix, fly, cart, stand, stream, soft, surface, findWheels, wheelSet, carMeshes, own, BUILD, calm, phone, lifted, get y() { return y; }, get job() { return job; } };

    let aim = null; const view = () => { if (!job) return null; const v = aim || job.now.view(Math.min(3, next)), up = job.bay ? job.bay.up : y, p = [v.x + job.x, v.y + up, v.z + job.z]; return { ...v, x: p[0], y: p[1], z: p[2], w: v.w * (phone ? 0.86 : 1) }; };

    // --- Značky: „tady to je“ má tvar kosočtverce s vykřičníkem, „v pořádku“ kruh s fajfkou, „klepni sem“ prstenec ---
    const icon = draw => { const c = document.createElement('canvas'); c.width = c.height = 128; draw(c.getContext('2d')); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const m = new T.SpriteMaterial({ map: t, depthTest: false, toneMapped: false, sizeAttenuation: true }); return m; };
    const line = (x, w, c, p) => { x.lineWidth = w; x.strokeStyle = c; x.lineCap = x.lineJoin = 'round'; x.beginPath(); p.forEach((q, i) => i ? x.lineTo(...q) : x.moveTo(...q)); x.stroke(); };
    const ICON = {
        ok: icon(x => { x.fillStyle = '#fff'; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fill(); x.fillStyle = '#1f9d5a'; x.beginPath(); x.arc(64, 64, 49, 0, 7); x.fill(); line(x, 13, '#fff', [[40, 66], [57, 83], [89, 47]]); }),
        found: icon(x => { x.translate(64, 64); x.rotate(Math.PI / 4); x.fillStyle = '#fff'; x.beginPath(); x.roundRect(-44, -44, 88, 88, 16); x.fill(); x.fillStyle = '#f0651d'; x.beginPath(); x.roundRect(-36, -36, 72, 72, 11); x.fill(); x.rotate(-Math.PI / 4); line(x, 13, '#fff', [[0, -24], [0, 6]]); x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 25, 7.5, 0, 7); x.fill(); }),
        tap: icon(x => { x.lineWidth = 15; x.strokeStyle = 'rgba(20,24,40,.55)'; x.beginPath(); x.arc(64, 64, 47, 0, 7); x.stroke(); x.lineWidth = 9; x.strokeStyle = '#fff'; x.beginPath(); x.arc(64, 64, 47, 0, 7); x.stroke(); x.fillStyle = '#ffc21a'; x.beginPath(); x.arc(64, 64, 13, 0, 7); x.fill(); })
    };
    const MARK = phone ? 0.78 : 0.55, marks = [], ring = new T.Sprite(ICON.tap); ring.renderOrder = 20; ring.visible = false; scene.add(ring);
    function mark(p, good) { const s = new T.Sprite(good ? ICON.ok : ICON.found); s.renderOrder = 21; s.position.set(...p); s.age = calm ? 1 : 0; s.scale.setScalar(calm ? MARK : 0.001); scene.add(s); marks.push(s); return s; }
    function clearMarks() { marks.splice(0).forEach(s => scene.remove(s)); }

    // --- Výhled: co stojí mezi kamerou a prací (kytka, regál, sloup), se nekreslí. Mechanik, který by stál v práci, si odskočí. ---
    let eye = null, cutIn = 0, folk = [], before = null; const tmp = new T.Vector3(), dir = new T.Vector3();
    function clear(gl, sc, cam) { if (before) before.call(scene, gl, sc, cam); if (!job || !cam.isPerspectiveCamera) return; if (!eye) eye = { cam, near: cam.near }; const v = view(); cam.getWorldDirection(dir); const want = Math.max(1, tmp.set(v.x, v.y, v.z).sub(cam.position).dot(dir) - (v.front || 2.4)); under.visible = cutIn > 0.02; cam.near = 1 + (want - 1) * cutIn; cam.updateProjectionMatrix(); }
    // Kde je podlaha haly uříznutá, dosvítí ji tahle plocha hluboko pod ní
    const under = new T.Mesh(new T.PlaneGeometry(160, 160).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#8b92a6', roughness: 0.6, envMapIntensity: 0.65 })); under.position.y = -4; under.visible = false; root.add(under);
    const giveWay = ps => folk.forEach(m => { m.visible = !ps.some(p => Math.abs(m.position.x - p[0]) < 1.45 && Math.abs(m.position.z - p[2]) < 1.45); });

    // --- Ovládání ---
    let next = 0, run = null, clock = 0; const world = p => [p[0] + car.position.x, p[1] + car.position.y, p[2] + car.position.z];
    function sync() { const b = job.bay; y = b ? b.y || 0 : job.y; car.position.set(job.x, y, job.z); floor.position.set(job.x, 0, job.z); }
    function apply(i, t) { job.now.f(i, t); }
    // Znovu projde všechny hotové kroky, takže auto vypadá stejně, ať se k němu hráč dostal jakkoli
    function redo() { for (let i = 0; i < next; i++) apply(i, 1); if (next < 4) apply(next, 0); }
    function open(fault, carType, position, from = 0) {
        close(); const build = BUILD[fault] || SERVIS_SCENES[fault] && ((...a) => SERVIS_SCENES[fault](kit, ...a)); if (!build) return false; const p = position || {}, bay = p.g && p.car ? p : null, g = bay ? bay.g.position : p; job = { fault, type: carType, bay, x: g.x || 0, z: g.z || 0, y: bay ? bay.y : p.y || 0, had: bay && bay.up, hid: [] };
        const l = servisWorkLift(fault, bay); if (bay && l !== undefined) { bay.up = l; if (calm) { bay.y = l; bay.car.position.y = l; bay.moving.forEach(m => { m.position.y = l; }); } }
        // Díly se staví pro výslednou výšku auta, během zvedání jen jedou s ním
        const real = y = bay && l !== undefined ? l : job.y; car.position.set(job.x, bay ? bay.y : real, job.z); floor.position.set(job.x, 0, job.z); root.visible = true; const list = carMeshes(bay || p), rayY = y; y = car.position.y; if (bay) bay.car.updateMatrixWorld(true); y = rayY;
        const dy = car.position.y - rayY; if (dy && bay) { bay.car.position.y = rayY; bay.car.updateMatrixWorld(true); } job.now = build(bay || p, list, carType); if (dy && bay) { bay.car.position.y = car.position.y; bay.car.updateMatrixWorld(true); }
        if (bay && (bay.n === 'truck' || bay.n === 'truckBay')) for (const q of bay.gear.children) if (q.position.x < -1 && q.visible && Math.abs(q.position.z) > 1 && (fault === 'baterie' || (job.now.back ? Math.abs(q.position.z - job.now.back) < 2.6 : q.position.z > 0))) { q.visible = false; job.hid.push(q); } // sloup by stál přímo před kolem, auto zatím drží podstavec
        folk = []; scene.traverse(q => { if (q.isSkinnedMesh) folk.push(q); }); cutIn = calm ? 1 : 0; before = scene.onBeforeRender; scene.onBeforeRender = clear;
        next = Math.max(0, Math.min(4, from)); redo(); ring.visible = next < 4; place(); return true;
    }
    function place() { if (!job) return; giveWay([0, 1, 2, 3].map(i => world(job.now.spot(i)))); if (job.bay) { car.position.y = job.bay.y; y = job.bay.y; } if (next < 4) { ring.position.set(...world(job.now.spot(next))); const s = (phone ? 0.3 : 0.24) * job.now.view(next).w / 3; ring.scale.setScalar(s * (calm ? 1 : 1 + Math.sin(clock * 2.2) * 0.07)); } }
    function finish() { const r = run; if (!r) return; run = null; apply(r.i, 1); next = r.i + 1; if (next < 4) apply(next, 0); ring.visible = next < 4; place(); if (r.done) r.done(); }
    function step(i, done) {
        if (!job) return false; if (run) finish(); if (i === undefined) i = next; if (i !== next || i > 3) return false; if (job.bay && Math.abs(job.bay.y - job.bay.up) > 0.02 && !calm) return false; // auto se ještě zvedá
        run = { i, t: 0, done }; held = 0; ring.visible = false; if (calm) finish(); return true;
    }
    // Ovládání prstem: hold(t) drží rozdělaný krok na místě t (0 až 1), drop(done, true) ho dodělá, drop(null, false) ho vrátí na začátek
    let held = 0; const ready = () => !!job && !run && (!job.bay || Math.abs(job.bay.y - job.bay.up) < 0.02);
    function hold(t) { if (!ready() || next > 3) return false; held = Math.max(0, Math.min(1, t)); apply(next, held); ring.visible = false; return true; }
    function drop(done, go = true) { if (!ready() || next > 3) return false; run = { i: next, t: held, done, back: !go }; if (calm) { if (go) finish(); else { run = null; held = 0; apply(next, 0); ring.visible = true; } } return true; }
    function close() {
        if (!job) return; run = null; if (job.now && job.now.cut) job.now.cut.restore(); job.hid.forEach(q => { q.visible = true; }); if (job.bay) { job.bay.up = job.had; if (calm) { job.bay.y = job.had; job.bay.car.position.y = job.had; job.bay.moving.forEach(m => { m.position.y = job.had; }); } }
        scene.onBeforeRender = before; if (eye) { eye.cam.near = eye.near; eye.cam.updateProjectionMatrix(); eye = null; } folk.forEach(m => { m.visible = true; });
        for (const g of [car, floor]) while (g.children.length) g.remove(g.children[0]); own.splice(0).forEach(g => g.dispose()); root.visible = false; ring.visible = false; clearMarks(); job = null; next = 0; aim = null;
    }
    function update(dt = 0) {
        let busy = false; clock += dt; for (const s of marks) if (s.age < 1) { s.age = Math.min(1, s.age + dt * 3.2); s.scale.setScalar(MARK * seg(s.age, 0, 1) + 0.001); busy = true; }
        if (!job) return busy; if (cutIn < 1) { cutIn = Math.min(1, cutIn + dt * 1.6); busy = true; } const b = job.bay; if (b) { const want = servisWorkLift(job.fault, b); if (want !== undefined) b.up = want; if (Math.abs(b.y - b.up) > 0.002) busy = true; }
        if (run && run.back) { run.t -= dt * 2.5; busy = true; apply(run.i, Math.max(0, run.t)); if (run.t <= 0) { run = null; held = 0; ring.visible = true; } } else if (run) { run.t += dt / STEP; busy = true; if (run.t >= 1) finish(); else apply(run.i, run.t); } place(); return busy;
    }
    return {
        open, step, hold, drop, close, update, kit, get fault() { return job ? job.fault : ''; },
        get hand() { return job && next < 4 ? (SERVIS_HANDS[job.fault] || [])[next] || 'klep' : ''; }, // čím se dělá krok, který je na řadě
        mark, clearMarks, world,
        get now() { return job && job.now; }, set aim(v) { aim = v; }, // popis scény a vlastní pohled pro servis-pohyby3d.js
        spot: () => job && next < 4 ? world(job.now.spot(next)) : null, // bod ve scéně, na obrazovku ho převede hall.at('', bod)
        view, // pohled pro hall.VIEWS
        get next() { return next; }, get running() { return !!run; }, get ready() { return ready(); },
        debug(i, t) { next = Math.min(4, i); redo(); if (i < 4) apply(i, t); ring.visible = next < 4 && t === 0; place(); }, // zastaví práci v libovolné chvíli, jen pro náhledy
        dispose() { close(); scene.remove(root, ring); under.geometry.dispose(); under.material.dispose(); for (const k in M) M[k].dispose(); for (const k in ICON) { ICON[k].map.dispose(); ICON[k].dispose(); } }
    };
}
