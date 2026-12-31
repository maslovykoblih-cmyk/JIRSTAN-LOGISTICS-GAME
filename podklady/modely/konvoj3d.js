// ============================================================
// NÁKLADY PRO KONVOJ VE 3D
// Jedna velká věc jede po částech na několika autech. Sólo a návěs dostanou místo skříně otevřenou plošinu,
// dodávka střešní nosič. Kabina, kola a barvy auta zůstávají, jak jsou.
// Potřebuje: base3d.js (BaseKit, BASE_BUILD), models3d.js, navesy3d.js, tahace3d.js, dodavky3d.js. Načíst až za nimi.
//
// BASE_BUILD.truck(k, { type, model, color, trailer, convoy: 'dino:0:1' }, 'cab' | 'trailer')
//   convoy = 'druh:část' nebo 'druh:část:1' pro první auto s praporkem. Bez convoy se staví přesně to, co dřív.
// CONVOY_LOADS[druh][část](k, typ) = jen náklad. Bod 0, 0, 0 je střed ložné plochy, předek míří na +z.
// Stav hry nečte ani nemění. Bez textur a bez pohybu.
// ============================================================

// Ložná plocha: šířka, délka, střed v ose auta, výška podlahy. U dodávky se výška měří podle střechy.
const CONVOY_DECK = {
    semi: { w: 2.5, l: 11.4, z: -2.3, y: 1.26 },
    solo: { w: 2.5, l: 5.7, z: -1.33, y: 1.24 },
    van: { w: 1.9, l: 3.1, z: -1.0, y: 2.6 }
};
const CONVOY_LOADS = {};
const hasConvoyLoad = (kind, part) => !!(CONVOY_LOADS[kind] && CONVOY_LOADS[kind][part]);

(function () {
    const wood = '#b98350', plank = '#8a5a34', frame = '#2a3040', dark = '#1d212b', steel = '#98a3bd', white = '#f4f6fa', orange = '#ff8f3a', red = '#f0483c', yellow = '#ffc93c', green = '#2fcf9b', blue = '#4d9fe0', violet = '#7a5ae0', pink = '#ff8fc0';
    const both = f => { f(-1); f(1); }, pick = (typ, semi, solo, van) => typ === 'semi' ? semi : typ === 'solo' ? solo : van;

    // --- Stavební kousky ---
    // Postaví f posunuté, natočené a zmenšené. Dá se vnořovat.
    function put(k, x, y, z, f, s = 1, ry = 0, rx = 0, rz = 0) {
        const T = k.T, old = k.base.clone();
        k.base = old.clone().multiply(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(s, s, s)));
        f(k); k.base = old;
    }
    // Vajíčko a, b, c = poloměry. Malé kousky mají míň hran, na dálku to není poznat.
    function egg(k, color, x, y, z, a, b, c, seg = 14, rx = 0, ry = 0, rz = 0, kind = 'solid') { seg = edges(seg); const m = Math.max(a, b, c), n = Math.min(seg, 7), g = m < 0.12 ? new k.T.IcosahedronGeometry(1, 0) : m < 0.3 ? new k.T.SphereGeometry(1, n, 4) : new k.T.SphereGeometry(1, seg, Math.max(4, Math.round(seg * 0.5))); g.scale(a, b, c); k.add(kind, color, g, x, y, z, rx, ry, rz); }
    function ring(k, color, r, t, x, y, z, axis = 'x', seg = 24) { k.add('solid', color, new k.T.TorusGeometry(r, t, 4, edges(seg)), x, y, z, axis === 'y' ? Math.PI / 2 : 0, axis === 'x' ? Math.PI / 2 : 0); }
    // Tyčka mezi dvěma body
    function rod(k, color, a, b, r = 0.04, seg = 6) {
        const T = k.T, p = new T.Vector3(...a), q = new T.Vector3(...b), d = q.clone().sub(p), g = new T.CylinderGeometry(r, r, d.length(), seg, 1, open);
        g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); p.add(q).multiplyScalar(0.5); k.add('solid', color, g, p.x, p.y, p.z);
    }
    // Hadice podél bodů, v každém bodě jiná tloušťka: [x, y, z, r]
    function snake(k, color, pts, n = 12, seg = 11) {
        const T = k.T, c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], p[2]))), g = new T.TubeGeometry(c, n, 1, seg), a = g.attributes.position, o = new T.Vector3(), m = pts.length - 1;
        for (let i = 0; i <= n; i++) {
            const t = c.getUtoTmapping(i / n), u = t * m, j = Math.min(m - 1, Math.floor(u)), r = pts[j][3] + (pts[j + 1][3] - pts[j][3]) * (u - j); c.getPoint(t, o);
            for (let q = 0; q <= seg; q++) { const e = i * (seg + 1) + q; a.setXYZ(e, o.x + (a.getX(e) - o.x) * r, o.y + (a.getY(e) - o.y) * r, o.z + (a.getZ(e) - o.z) * r); }
        }
        k.add('solid', color, g, 0, 0, 0);
    }
    // Těleso z oválných průřezů podél z: [z, šířka, výška, x, y]
    function loft(k, color, rings, seg = 12) {
        const T = k.T, pos = [], idx = [], n = rings.length;
        for (const [z, w, h, x = 0, y = 0] of rings) for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2; pos.push(x + Math.cos(a) * w / 2, y + Math.sin(a) * h / 2, z); }
        for (let r = 0; r < n - 1; r++) for (let i = 0; i < seg; i++) { const a = r * seg + i, b = r * seg + (i + 1) % seg, c = a + seg, d = b + seg; idx.push(a, b, d, a, d, c); }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); k.add('solid', color, g, 0, 0, 0);
        for (const [e, back] of [[rings[0], 1], [rings[n - 1], 0]]) { const c = new T.CircleGeometry(0.5, seg); c.scale(e[1], e[2], 1); k.add('solid', color, c, e[3] || 0, e[4] || 0, e[0], 0, back ? Math.PI : 0); }
    }
    // Popruh přes náklad: body [x, y] v jedné rovině z
    function strap(k, z, pts, color = orange) { for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, d] = pts[i]; k.box('solid', color, Math.hypot(c - a, d - b) + 0.03, 0.03, 0.11, (a + c) / 2, (b + d) / 2 - 0.015, z, 0, 0, Math.atan2(d - b, c - a)); } }
    const hoop = (w, h, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n; return [Math.cos(a) * w, Math.max(0, Math.sin(a) * h)]; });
    // Dřevěné lůžko pod kulatým nákladem
    function cradle(k, z, w, h = 0.34) { k.box('solid', plank, w, 0.16, 0.34, 0, 0, z); both(s => k.box('solid', wood, 0.5, h, 0.3, s * (w / 2 - 0.27), 0.06, z, 0, 0, s * 0.42)); }
    function crate(k, x, z, w, h, d, color = wood) { k.box('solid', color, w, h, d, x, 0, z); for (const y of [0.03, h - 0.13]) k.box('solid', plank, w + 0.05, 0.1, d + 0.05, x, y, z); }

    // --- Dinosaurus: hodný dlouhokrký, zelený se žlutými skvrnami ---
    const skin = '#4fae6b', deep = '#3d9158', belly = '#a9dc9a', spots = (k, list, r) => list.forEach(([x, y, z, q = 1]) => egg(k, yellow, x, y, z, r * q, r * q, r * q, 8));
    // Hlava míří na +z, bod 0 je v týlu
    function dinoHead(k, small) {
        egg(k, skin, 0, 0.06, 0.12, 0.6, 0.56, 0.72, small ? 10 : 14); egg(k, skin, 0, -0.1, 0.82, 0.5, 0.36, 0.66, small ? 9 : 14); egg(k, belly, 0, -0.27, 0.72, 0.44, 0.24, 0.62, small ? 8 : 12);
        both(s => { egg(k, '#ffffff', s * 0.42, 0.32, 0.42, 0.2, 0.24, 0.2, 7); egg(k, '#1b1238', s * 0.54, 0.33, 0.52, 0.11, 0.15, 0.11, 6); if (!small) egg(k, deep, s * 0.16, 0.08, 1.4, 0.06, 0.05, 0.06); });
        const smile = Array.from({ length: 7 }, (_, i) => { const a = (i - 3) * 0.52; return [Math.sin(a) * 0.49, -0.19, 0.82 + Math.cos(a) * 0.64]; }); for (let i = 1; i < smile.length; i++) rod(k, '#1b1238', smile[i - 1], smile[i], 0.024, 3);
        for (const [r, h, y, z, t] of [[0.13, 0.42, 0.72, -0.05, -0.35], [0.11, 0.34, 0.6, -0.42, -0.8]]) k.add('solid', yellow, new k.T.ConeGeometry(r, h, 6), 0, y, z, t);
    }
    CONVOY_LOADS.dino = [
        (k, typ) => { // hlava s krkem
            const s = pick(typ, 1.36, 1, 0.66), back = pick(typ, -5.2, -2.5, -1.35), front = pick(typ, 2.3, 0.75, 0.55), top = pick(typ, 2.0, 1.72, 0.86), r = 0.5 * s, y0 = r * 1.35 + 0.05;
            snake(k, skin, [[0, y0, back, r * 1.35], [0, y0 * 1.02, back + (front - back) * 0.38, r * 1.15], [0, y0 + (top - y0) * 0.55, back + (front - back) * 0.72, r * 0.95], [0, top, front, r * 0.86]], 11, 12);
            k.tube('solid', '#f3d9b0', r * 1.33, 0.05, 0, y0, back - 0.01, 'z', 14).tube('solid', belly, r * 0.7, 0.07, 0, y0, back - 0.02, 'z', 12); // rovný řez, kde se připojí trup
            put(k, 0, top + 0.05 * s, front - 0.02, k => dinoHead(k), s);
            const L = front - back; spots(k, [[0, y0 + r * 1.2, back + L * 0.14], [r * 0.95, y0 + r * 0.65, back + L * 0.27, 0.8], [-r * 0.95, y0 + r * 0.65, back + L * 0.27, 0.8], [0, y0 + r * 1.12, back + L * 0.42]], 0.24 * s);
            cradle(k, back + L * 0.14, r * 3.1); cradle(k, back + L * 0.42, r * 2.9); strap(k, back + L * 0.21, hoop(r * 1.36, y0 + r * 1.33, 7));
            k.box('solid', wood, 0.7 * s, Math.max(0.2, top - 0.62 * s), 0.55 * s, 0, 0, front + 0.35 * s).box('solid', '#ff8fa8', 1.0 * s, 0.14 * s, 0.9 * s, 0, Math.max(0.2, top - 0.62 * s) - 0.02, front + 0.42 * s); // polštář pod bradou
        },
        (k, typ) => { // trup
            const s = pick(typ, 1, 0.86, 0.56), L = pick(typ, 3.9, 2.45, 1.4), h = 1.42 * s, w = pick(typ, 1.52, 1.45, 0.98), y = h + 0.12;
            egg(k, skin, 0, y, 0, w, h, L, 18); egg(k, belly, 0, y - h * 0.24, 0, w * 0.93, h * 0.8, L * 0.9, 14);
            both(q => { k.tube('solid', '#f3d9b0', 0.52 * s, 0.05, 0, y + q * -0.05, q * L * 0.93, 'z', 12); for (const z of [-0.5, 0.5]) { k.tube('solid', skin, 0.46 * s, w * 0.5, q * w * 0.72, y - h * 0.28, z * L, 'x', 10); k.tube('solid', '#f3d9b0', 0.38 * s, 0.04, q * (w * 0.97 + 0.02), y - h * 0.28, z * L, 'x', 10); } });
            for (let i = 0; i < 7; i++) { const t = (i - 3) / 3.6; k.add('solid', yellow, new k.T.ConeGeometry(0.2 * s, 0.5 * s, 6), 0, y + h * Math.sqrt(1 - t * t) + 0.14 * s, t * L); }
            both(q => spots(k, [[q * w * 0.72, y + h * 0.62, -0.18 * L], [q * w * 0.62, y + h * 0.66, 0.34 * L, 0.8], [q * w * 0.8, y + h * 0.5, 0.1 * L, 0.7]], 0.28 * s));
            cradle(k, -L * 0.42, w * 1.9); cradle(k, L * 0.42, w * 1.9); both(q => strap(k, q * L * 0.24, hoop(w * 0.985, y + h * 0.985, 7)));
        },
        (k, typ) => { // ocas
            const L = pick(typ, 11, 5.6, 3.3), a = -L / 2, r = pick(typ, 0.95, 0.74, 0.44), b = pick(typ, 0.45, 0.42, 0.3), P = [[0, r + 0.08, -a, r], [b * 0.6, r * 0.86 + 0.08, -a - L * 0.25, r * 0.84], [-b, r * 0.62 + 0.08, -a - L * 0.52, r * 0.6], [b * 0.7, r * 0.42 + 0.1, -a - L * 0.78, r * 0.34], [0, r * 0.95, a, r * 0.07]];
            snake(k, skin, P, 16, 12); k.tube('solid', '#f3d9b0', r * 0.97, 0.05, 0, r + 0.08, -a + 0.01, 'z', 14);
            for (let i = 0; i < 9; i++) { const u = i / 9 * 3.7, j = Math.floor(u), f = u - j, m = q => P[j][q] + (P[j + 1][q] - P[j][q]) * f; k.add('solid', yellow, new k.T.ConeGeometry(0.2 * r + 0.05, (0.52 - i * 0.03) * r + 0.1, 7), m(0), m(1) + m(3) * 1.02 + 0.12 * r, m(2) - 0.1); }
            for (const [z, w] of [[0.42, 2.1], [0.14, 1.9], [-0.2, 1.5]]) cradle(k, z * L, w * r); strap(k, 0.33 * L, hoop(r * 1.04, r * 2.02).map(p => [p[0] + b * 0.25, p[1]])); strap(k, 0.0, hoop(r * 0.78, r * 1.42).map(p => [p[0] - b * 0.86, p[1]]));
        },
        (k, typ) => { // čtyři nohy
            const s = pick(typ, 1, 0.84, 0.5), spot = pick(typ, [[0, 3.9], [0, 1.3], [0, -1.3], [0, -3.9]], [[-0.62, 1.35], [0.62, 1.35], [-0.62, -1.35], [0.62, -1.35]], [[-0.45, 0.8], [0.45, 0.8], [-0.45, -0.75], [0.45, -0.75]]), fat = pick(typ, 1.35, 0.9, 1.2);
            spot.forEach(([x, z], i) => put(k, x, 0.1, z, k => {
                snake(k, skin, [[0, 0.06, 0.06, 0.5 * fat], [0, 0.55, 0.1, 0.42 * fat], [0, 1.15, 0.12, 0.45 * fat], [0, 1.75, -0.02, 0.6 * fat], [0, 2.4, -0.12, 0.7 * fat]], 5, 10); k.cyl('solid', '#f3d9b0', 0.62 * fat, 0.62 * fat, 0.05, 0, 2.38, -0.12, 10);
                for (const q of [-1, 0, 1]) egg(k, yellow, q * 0.3 * fat, 0.14, 0.52 * fat - Math.abs(q) * 0.1, 0.16 * fat, 0.16, 0.17 * fat, 6);
                for (const [a, y, r] of [[0.5, 1.8, 0.2], [2.7, 1.9, 0.11]]) egg(k, yellow, Math.cos(a + i) * 0.55 * fat, y, Math.sin(a + i) * 0.55 * fat, r, r, r, 7);
            }, s));
            const w = pick(typ, 1.0, 1.24, 0.86), h = 1.55 * s, L = pick(typ, 5.2, 2.5, 1.5); both(q => { k.box('solid', wood, 0.09, 0.16, L * 2, q * w, h, 0); for (const z of [-1, 0, 1]) k.box('solid', plank, 0.12, h, 0.14, q * w, 0, z * L * 0.96); }); both(q => k.box('solid', wood, w * 2, 0.16, 0.1, 0, h, q * L));
        },
        (k, typ) => { // vejce a kapradiny
            const fern = (x, z, s, n = 7) => put(k, x, 0, z, k => { k.cyl('solid', '#d9825b', 0.36, 0.26, 0.5, 0, 0, 0, 6); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; put(k, 0, 0.45, 0, k => { const g = new k.T.ConeGeometry(0.2, 1.35, 4); g.scale(1, 1, 0.28); k.add('solid', i % 2 ? '#3f9a57' : '#66bd6c', g, 0, 0.55, 0.42, 0.72); }, 1, a); } }, s);
            const shell = (x, y, z, s, c, d) => { egg(k, c, x, y + 0.62 * s, z, 0.5 * s, 0.66 * s, 0.5 * s, 10); for (const [a, b] of [[0.4, 0.75], [3.1, 0.8], [1.6, 0.4], [4.9, 0.95]]) egg(k, d, x + Math.cos(a) * 0.43 * s, y + b * s, z + Math.sin(a) * 0.43 * s, 0.1 * s, 0.11 * s, 0.1 * s); };
            const nest = (z, s) => put(k, 0, 0, z, k => {
                ring(k, '#c9974f', 0.98, 0.24, 0, 0.26, 0, 'y', 12); ring(k, '#e0b56a', 0.92, 0.2, 0, 0.5, 0, 'y', 10); k.cyl('solid', '#a87a3c', 0.9, 0.9, 0.2, 0, 0.1, 0, 8);
                shell(-0.42, 0.22, 0.38, 0.95, '#fff3d8', '#ff9f7a'); shell(0.42, 0.22, 0.4, 0.85, '#d6f1ff', '#4d9fe0');
                k.add('solid', '#ffe6ee', new k.T.SphereGeometry(0.52, 10, 3, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 0, 0.8, -0.42); put(k, 0, 1.12, -0.5, k => dinoHead(k, true), 0.62); // jedno už se vyklubalo
            }, s);
            if (typ === 'semi') { nest(0.3, 1.24); fern(0, 4.2, 1.6, 5); fern(-0.2, -2.3, 1.3, 5); crate(k, 0, -4.4, 1.9, 0.6, 1.8); shell(0, 0.5, -4.4, 1.7, '#e9dcff', '#7a5ae0'); }
            else if (typ === 'solo') { nest(0.35, 1.16); fern(0.55, 2.0, 1.05, 5); fern(-0.6, -1.6, 1.15, 5); shell(0.55, 0, -1.9, 1.3, '#e9dcff', '#7a5ae0'); }
            else { nest(-0.1, 0.72); fern(0, 1.05, 0.7, 6); fern(0, -1.02, 0.66, 6); }
        }
    ];

    // --- Pouť ---
    const CANDY = [red, yellow, green, blue, pink, violet, orange, '#7fd8f2'];
    // Kabinka ruského kola visí pod bodem 0
    function gondola(k, x, y, z, color, s = 1) { put(k, x, y, z, k => { k.cyl('solid', color, 0.36, 0.22, 0.32, 0, -0.62, 0, 6).cyl('solid', color, 0.03, 0.4, 0.2, 0, -0.08, 0, 6).box('solid', white, 0.62, 0.05, 0.05, 0, -0.32, 0).box('solid', white, 0.05, 0.3, 0.05, 0, -0.32, 0); }, s); }
    // Dílek kužele nebo kruhu po barvách
    function tent(k, r, h, y, a, b, n = 12, tip = 0.02) { for (let i = 0; i < n; i++) k.add('solid', i % 2 ? a : b, new k.T.CylinderGeometry(tip, r, h, 1, 1, false, i / n * Math.PI * 2, Math.PI * 2 / n), 0, y + h / 2, 0); }
    function awning(k, w, d, x, y, z, a, b, n, tilt) { for (let i = 0; i < n; i++) k.box('solid', i % 2 ? a : b, w, 0.07, d / n, x, y, z - d / 2 + (i + 0.5) * d / n, 0, 0, tilt); }
    const bulbs = (k, pts, r = 0.07) => pts.forEach((p, i) => k.box('lit', ['#fff0b0', '#ffd37a'][i % 2], r * 1.5, r * 1.5, r * 1.5, p[0], p[1] - r * 0.75, p[2]));
    function teddy(k, x, y, z, s, c, ry = 0) { put(k, x, y, z, k => { egg(k, c, 0, 0.3, 0, 0.28, 0.32, 0.24, 7); egg(k, c, 0, 0.74, 0, 0.26, 0.24, 0.23, 7); both(q => { egg(k, c, q * 0.19, 0.94, 0, 0.1, 0.1, 0.06); k.box('solid', '#1b1238', 0.05, 0.07, 0.03, q * 0.09, 0.76, 0.2); }); egg(k, '#fff3d8', 0, 0.67, 0.19, 0.1, 0.08, 0.08); }, s, ry); }
    CONVOY_LOADS.pout = [
        (k, typ) => { // ruské kolo stojí na výšku podél auta
            const R = pick(typ, 1.46, 1.34, 0.86), n = 8, y = R + pick(typ, 0.38, 0.36, 0.24), z0 = pick(typ, 0.4, 0, 0), t = pick(typ, 0.075, 0.065, 0.045);
            both(q => { ring(k, violet, R, t, q * 0.3, y, z0, 'x', 20); for (let i = 0; i < n / 2; i++) k.box('solid', '#a88cf5', 0.045, R * 2, 0.06, q * 0.3, y - R, z0, 0, (i + 0.5) * Math.PI / (n / 2)); });
            k.tube('solid', yellow, 0.24 * R, 0.86, 0, y, z0, 'x', 10).tube('solid', red, 0.11 * R, 0.94, 0, y, z0, 'x', 8);
            for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, gy = y + Math.sin(a) * R, gz = z0 + Math.cos(a) * R; k.box('solid', white, 0.64, 0.06, 0.06, 0, gy - 0.03, gz); gondola(k, 0, gy + (Math.sin(a) < -0.9 ? 0.2 : 0.06) * R, gz, CANDY[i], pick(typ, 0.8, 0.7, 0.46)); }
            both(q => { both(e => rod(k, orange, [q * 0.52, y, z0], [q * 0.66, 0.05, z0 + e * R * 0.78], pick(typ, 0.08, 0.07, 0.05), 5)); k.box('solid', frame, 0.2, 0.12, R * 2.1, q * 0.66, 0, z0); });
            if (typ === 'semi') { // další díly, z kterých se kolo složí do plné velikosti
                for (const [z, c] of [[4.1, 0]]) { both(q => gondola(k, q * 0.62, 0.93, z, CANDY[(c + (q > 0 ? 1 : 0)) % 8], 1.35)); } k.box('solid', wood, 2.3, 0.1, 1.5, 0, 0, 4.1);
                for (let i = 0; i < 4; i++) k.box('solid', i % 2 ? violet : '#a88cf5', 0.22, 0.2, 3.7, -0.9 + i * 0.6, 0.1, -3.7); for (const z of [-5.0, -2.5]) k.box('solid', plank, 2.3, 0.1, 0.2, 0, 0, z);
            }
        },
        (k, typ) => { // řetízkový kolotoč
            const s = pick(typ, 1, 0.94, 0.56), z0 = pick(typ, 0.4, 0, 0);
            put(k, 0, 0, z0, k => {
                k.cyl('solid', violet, 0.95, 1.05, 0.22, 0, 0, 0, 14).cyl('solid', white, 0.42, 0.56, 2.0, 0, 0.2, 0, 12); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; k.box('solid', CANDY[i], 0.3, 1.1, 0.06, Math.cos(a) * 0.5, 0.6, Math.sin(a) * 0.5, -a + Math.PI / 2); }
                tent(k, 1.62, 0.36, 2.2, red, white, 16, 1.0); tent(k, 1.02, 0.52, 2.54, white, red, 8); k.cyl('solid', yellow, 1.64, 1.64, 0.1, 0, 2.12, 0, 20); egg(k, yellow, 0, 3.12, 0, 0.13, 0.13, 0.13, 8);
                bulbs(k, Array.from({ length: 12 }, (_, i) => [Math.cos(i * Math.PI / 6 + 0.26) * 1.66, 2.17, Math.sin(i * Math.PI / 6 + 0.26) * 1.66]));
                for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.39, x = Math.cos(a) * 1.36, z = Math.sin(a) * 1.36; put(k, x, 0, z, k => { both(q => k.box('solid', steel, 0.03, 1.32, 0.03, q * 0.15, 0.82, 0)); k.box('solid', CANDY[i], 0.4, 0.07, 0.34, 0, 0.78, 0).box('solid', CANDY[i], 0.4, 0.34, 0.06, 0, 0.82, -0.15); }, 1, -a); }
            }, s);
            if (typ === 'semi') { for (const [z, h] of [[4.3, 1.1], [-3.0, 1.25], [-4.7, 0.9]]) crate(k, 0, z, 1.9, h, 1.4, z > 0 ? yellow : z < -4 ? green : pink); for (let i = 0; i < 3; i++) k.box('solid', CANDY[i + 1], 0.42, 0.36, 0.4, -0.6 + i * 0.6, 0.9, -4.7); }
        },
        (k, typ) => { // autíčka z autodromu
            const spots = pick(typ, [-4.1, -1.4, 1.4, 4.1], [-1.95, 0, 1.95], [-0.78, 0.82]), s = pick(typ, 1.2, 1.0, 0.86), two = typ !== 'van';
            const car = (x, z, c, i) => put(k, x, 0, z, k => {
                const g = new k.T.CylinderGeometry(0.5, 0.5, 0.2, 10); g.scale(1, 1, 1.5); k.add('solid', dark, g, 0, 0.2, 0); const b = new k.T.CylinderGeometry(0.36, 0.45, 0.34, 10); b.scale(1, 1, 1.42); k.add('solid', c, b, 0, 0.44, 0);
                k.box('solid', dark, 0.5, 0.05, 0.5, 0, 0.6, -0.12).box('solid', white, 0.56, 0.44, 0.14, 0, 0.56, -0.46).box('solid', white, 0.13, 0.02, 0.42, 0, 0.61, 0.38).box('solid', white, 0.24, 0.05, 0.05, 0, 0.72, 0.16);
                both(q => k.box('lit', '#fff3c9', 0.13, 0.1, 0.06, q * 0.19, 0.4, 0.62)); k.box('solid', steel, 0.04, 1.5, 0.04, 0, 0.5, -0.56).box('solid', c, 0.04, 0.2, 0.36, 0, 1.78, -0.74);
            }, s);
            spots.forEach((z, i) => two ? both(q => car(q * 0.6, z, CANDY[(i * 2 + (q > 0 ? 1 : 0)) % 8], i)) : car(0, z, CANDY[i], i));
            const w = pick(typ, 1.2, 1.2, 0.72), L = pick(typ, 11.2, 5.5, 3.0); both(q => k.box('solid', yellow, 0.07, 0.22, L, q * w, 0, 0)); both(q => k.box('solid', yellow, w * 2, 0.22, 0.07, 0, 0, q * L / 2));
        },
        (k, typ) => { // střelnice, otevřená na obě strany
            const s = pick(typ, 1, 0.9, 0.56), L = pick(typ, 5.4, 5.0, 4.6), z0 = pick(typ, 2.2, 0, 0);
            put(k, 0, 0, z0, k => {
                k.box('solid', '#5a3fb8', 2.1, 0.16, L, 0, 0, 0).box('solid', '#7a5ae0', 0.12, 2.0, L - 0.1, 0, 0.16, 0); both(e => k.box('solid', violet, 2.0, 2.1, 0.12, 0, 0.1, e * (L / 2 - 0.06)));
                both(q => {
                    k.box('solid', yellow, 0.36, 0.12, L - 0.2, q * 0.94, 0.86, 0).box('solid', red, 0.08, 0.76, L - 0.24, q * 0.98, 0.14, 0); awning(k, 1.5, L + 0.1, q * 0.72, 2.32, 0, q > 0 ? red : white, q > 0 ? white : red, 7, -q * 0.28);
                    k.box('solid', '#ffe6b0', 0.36, 0.06, L - 0.3, q * 0.24, 1.36, 0); both(e => { const z = e * L * 0.33; k.tube('solid', white, 0.36, 0.05, q * 0.1, 1.72, z, 'x', 10).tube('solid', red, 0.24, 0.07, q * 0.1, 1.72, z, 'x', 8).box('solid', yellow, 0.09, 0.16, 0.16, q * 0.1, 1.64, z); });
                });
                both(q => [['#c98a56', 0.42], [q > 0 ? pink : '#7fd8f2', -0.42]].forEach(([c, z]) => teddy(k, q * 0.3, 1.41, z, 0.8, c, q * Math.PI / 2)));
            }, s);
            if (typ === 'semi') { crate(k, 0, -3.0, 1.9, 0.8, 2.6, yellow); teddy(k, 0, 0.8, -3.0, 1.7, '#c98a56', Math.PI / 2); }
        },
        (k, typ) => { // cukrová vata
            const puff = (x, y, z, s, c) => put(k, x, y, z, k => { k.add('solid', white, new k.T.CylinderGeometry(0.13, 0.03, 1.1, 6), 0, 0.56, 0); (s > 0.96 || s < 0.8 ? [[0, 1.45, 0, 0.62], [0.32, 1.2, 0.16, 0.42], [-0.34, 1.22, -0.1, 0.42], [0.04, 1.16, -0.36, 0.4], [-0.06, 1.95, 0.04, 0.42]] : [[0, 1.4, 0, 0.6], [0.08, 1.95, 0.04, 0.4]]).forEach(([a, b, d, r]) => egg(k, c, a, b, d, r, r * 0.88, r, 8)); }, s);
            const s = pick(typ, 1, 0.9, 0.56), z0 = pick(typ, 0, -0.55, -0.4);
            put(k, 0, 0, z0, k => { // stánek
                k.box('solid', pink, 2.1, 1.0, 2.3, 0, 0, 0).box('solid', white, 2.2, 0.1, 2.4, 0, 1.0, 0); for (let i = 0; i < 4; i++) both(q => k.box('solid', '#ffd0e4', 0.04, 0.96, 0.28, q * 1.06, 0.02, -0.86 + i * 0.57)); both(q => both(e => k.box('solid', white, 0.09, 1.0, 0.09, q * 0.98, 1.05, e * 1.08)));
                both(q => awning(k, 1.32, 2.5, q * 0.6, 2.16, 0, q > 0 ? pink : white, q > 0 ? white : pink, 6, -q * 0.24)); k.cyl('solid', steel, 0.52, 0.42, 0.24, 0, 1.1, 0, 10).cyl('solid', '#ffe3ef', 0.4, 0.4, 0.05, 0, 1.31, 0, 8);
            }, s);
            if (typ === 'semi') { puff(0, 0, 3.4, 1.5, '#ff9ccb'); puff(0, 0, -3.3, 1.5, '#9fd8ff'); both(q => { puff(q * 0.55, 0, 5.0, 0.95, q > 0 ? '#fff0a8' : '#c9b4ff'); puff(q * 0.55, 0, -5.0, 0.95, q > 0 ? '#ff9ccb' : '#b6f0cf'); }); for (const z of [3.4, -3.3]) k.cyl('solid', plank, 0.5, 0.6, 0.3, 0, 0, z, 10); }
            else if (typ === 'solo') { puff(0, 0, 1.75, 1.42, '#ff9ccb'); k.cyl('solid', plank, 0.5, 0.6, 0.3, 0, 0, 1.75, 10); }
            else { puff(0, 0, 0.95, 0.74, '#ff9ccb'); k.cyl('solid', plank, 0.3, 0.36, 0.2, 0, 0, 0.95, 10); }
        }
    ];

    // --- Větrná elektrárna ---
    // List míří špičkou na +z, na výšku. Počet oranžových pruhů říká, kolikátý je.
    function blade(k, L, s, stripes) {
        const at = t => { const c = t < 0.05 ? 0.78 : t < 0.24 ? 0.78 + (t - 0.05) / 0.19 * 0.72 : 1.5 - (t - 0.24) / 0.76 * 1.22, th = t < 0.05 ? 0.78 : Math.max(0.1, 0.78 - t * 2.1 + t * t * 1.55), y = t < 0.24 ? (t - 0.05) * 0.5 : 0.1 - (t - 0.24) * 0.28; return [(t - 0.5) * L, th * s, c * s, 0, (t < 0.05 ? 0 : y) * s]; };
        const cut = (a, b, n, c) => loft(k, c, Array.from({ length: n + 1 }, (_, i) => at(a + (b - a) * i / n)), 14), w = 0.055, gap = 0.045, marks = Array.from({ length: stripes }, (_, i) => 0.9 - i * (w + gap)); let to = 1;
        for (const m of marks) { cut(m, to, 1, white); cut(m - w, m, 1, orange); to = m - w; } cut(0.05, to, 8, white); cut(0, 0.05, 1, white);
        k.tube('solid', steel, 0.43 * s, 0.12, 0, 0, -L / 2 - 0.05, 'z', 16).tube('solid', dark, 0.3 * s, 0.14, 0, 0, -L / 2 - 0.05, 'z', 12);
    }
    const bladeLoad = n => (k, typ) => {
        if (typ === 'semi') { put(k, 0, 0.98, 0, k => blade(k, 11.3, 1.2, n)); for (const [z, h, w] of [[-5.1, 0.5, 1.2], [-1.6, 0.32, 1.1], [3.2, 0.62, 0.9]]) { k.box('solid', frame, w + 0.5, 0.14, 0.4, 0, 0, z).box('solid', blue, w, h, 0.3, 0, 0, z); both(q => k.box('solid', blue, 0.14, 1.7 - (z > 2 ? 0.35 : 0), 0.26, q * (w / 2 + 0.05), 0.06, z)); } for (const z of [-1.6, 3.2]) k.box('solid', orange, z > 0 ? 1.04 : 1.24, 0.05, 0.13, 0, z > 0 ? 1.4 : 1.74, z); }
        // Na sólu stoupá list přes kabinu
        else if (typ === 'solo') { put(k, 0, 2.06, 1.0, k => blade(k, 7.8, 0.88, n), 1, 0, -0.335); for (const [z, h] of [[-2.25, 0.5], [1.9, 1.95]]) { k.box('solid', frame, 1.7, 0.14, 0.4, 0, 0, z).box('solid', blue, 1.0, h - 0.1, 0.3, 0, 0, z); both(q => k.box('solid', blue, 0.14, h + 0.5, 0.26, q * 0.56, 0.06, z)); } }
        else { put(k, 0, 0.4, 0.95, k => blade(k, 4.75, 0.66, n)); for (const z of [-1.1, 0.6]) { k.box('solid', blue, 0.9, 0.12, 0.2, 0, 0, z); both(q => k.box('solid', blue, 0.09, 0.62, 0.16, q * 0.42, 0, z)); } }
    };
    CONVOY_LOADS.vrtule = [bladeLoad(1), bladeLoad(2), bladeLoad(3),
        (k, typ) => { // hlava: oranžový nos a tři objímky pro listy
            const s = pick(typ, 1.12, 1.05, 0.62), hub = k => {
                k.add('solid', orange, new k.T.SphereGeometry(0.98, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2), 0, 1.3, 0.28, Math.PI / 2).tube('solid', white, 0.98, 0.9, 0, 1.3, -0.17, 'z', 18).tube('solid', steel, 0.7, 0.3, 0, 1.3, -0.72, 'z', 14).tube('solid', dark, 0.45, 0.32, 0, 1.3, -0.73, 'z', 12);
                for (let i = 0; i < 3; i++) put(k, 0, 1.3, -0.15, k => { k.cyl('solid', white, 0.44, 0.48, 0.42, 0, 0.82, 0, 14).cyl('solid', steel, 0.5, 0.5, 0.1, 0, 1.2, 0, 14).cyl('solid', dark, 0.34, 0.34, 0.03, 0, 1.29, 0, 12); }, 1, 0, 0, Math.PI / 3 + i * Math.PI * 2 / 3 + Math.PI);
            };
            const stand = (z, w, l) => { k.box('solid', wood, w, 0.14, l, 0, 0, z); both(q => k.box('solid', blue, 0.2, 0.5 * s, l * 0.8, q * w * 0.3, 0.1, z, 0, 0, q * 0.4)); };
            const box = (z, l, s) => put(k, 0, 0, z, k => { window.TRUCK_KIT.soft(k, 'solid', white, 2.1, 2.0, l, 0.3, 0, 1.3, 0); both(q => { k.box('solid', orange, 0.03, 0.34, l - 0.7, q * 1.05, 1.1, 0); for (let i = 0; i < 4; i++) k.box('solid', '#8fa0bd', 0.03, 0.5, 0.09, q * 1.055, 1.62, -l * 0.3 + i * 0.2); }); k.box('solid', steel, 0.05, 0.6, 0.05, 0.4, 2.3, -l * 0.34).box('neon', '#ff4a3f', 0.16, 0.16, 0.16, -0.4, 2.32, -l * 0.34).tube('solid', steel, 0.6, 0.16, 0, 1.3, l / 2 + 0.02, 'z', 14); }, s);
            const h = pick(typ, 3.9, 1.4, 0.35); stand(h - 0.05, pick(typ, 2.2, 2.2, 1.5), pick(typ, 2.0, 1.9, 1.3)); put(k, 0, 0.08, h, hub, s);
            if (typ === 'semi') { box(-1.9, 5.6, 1.1); k.box('solid', wood, 2.2, 0.18, 5.6, 0, 0, -1.9); for (const z of [-3.6, -0.3]) strap(k, z, [[-1.18, 0.1], [-1.18, 2.56], [1.18, 2.56], [1.18, 0.1]]); } else if (typ === 'solo') { box(-1.35, 2.5, 1); k.box('solid', wood, 2.1, 0.2, 2.5, 0, 0, -1.35); }
        },
        (k, typ) => { // věž: díl roury s dvířky a žebříkem
            const tower = (L, r, y, x = 0, n = typ === 'van' ? 12 : 20) => {
                loft(k, white, [[-L / 2, r * 2, r * 2, x, y], [L * 0.02, r * 1.9, r * 1.9, x, y], [L / 2, r * 1.78, r * 1.78, x, y]], n); loft(k, orange, [[L * 0.2, r * 1.865, r * 1.865, x, y], [L * 0.28, r * 1.845, r * 1.845, x, y]], n);
                for (const [z, q] of [[-L / 2, 1], [L / 2, 0.9]]) k.tube('solid', steel, r * q * 1.05, 0.14, x, y, z, 'z', n).tube('solid', '#3b4766', r * q * 0.84, 0.17, x, y, z, 'z', n - 2).tube('solid', '#222a40', r * q * 0.6, 0.19, x, y, z, 'z', n - 4);
            };
            const L = pick(typ, 11, 5.4, 3.2), r = pick(typ, 1.22, 1.14, 0.4), y = r + 0.2;
            if (typ === 'van') { both(q => tower(L, r, y, q * 0.44)); tower(L * 0.8, r * 0.86, y + r * 1.62); strap(k, 0.35, [[-0.92, 0], [-0.86, y + 0.12], [-0.34, y + r * 2.55], [0.34, y + r * 2.55], [0.86, y + 0.12], [0.92, 0]], blue); return; }
            tower(L, r, y); both(q => { const z = -L * 0.33; k.box('solid', blue, 0.08, r * 0.72, r * 1.25, q * (r * 0.985), y - r * 0.36, z).box('solid', yellow, 0.1, 0.08, 0.2, q * (r * 0.99), y - 0.02, z + r * 0.42); });
            for (const z of [-0.4, -0.12, 0.4]) cradle(k, z * L, r * 2); for (const z of [-0.18, 0.1, 0.36]) strap(k, z * L, hoop(r * 0.99, y + r * 0.97, 9), blue);
            both(q => k.box('solid', steel, 0.05, 0.05, L * 0.5, q * 0.2, y + r * 0.985, L * 0.12)); for (let i = 0; i < 7; i++) k.box('solid', steel, 0.4, 0.04, 0.06, 0, y + r * 0.99, L * (-0.1 + i * 0.075));
        }
    ];

    // Hlavní věc v jedné velikosti f(k, s) a doplňky extra(k), které se vejdou jen na dlouhý návěs
    const main = (sizes, f, extra, z0 = [0, 0, 0]) => (k, typ) => { const i = pick(typ, 0, 1, 2); put(k, 0, 0, z0[i], q => f(q, typ), sizes[i]); if (typ === 'semi' && extra) extra(k); };
    // Úspora: oblé kusy s menším počtem hran (q pro návěs, sólo, dodávku) a tenká kolečka na bocích jen jako plochý terč
    let fine = 1, open = false; const edges = n => Math.max(Math.min(n, 6), Math.round(n * fine));
    const lite = (qs, f) => (k, typ) => {
        const { cyl, tube } = k; fine = pick(typ, ...qs); open = true;
        k.cyl = function (kind, c, r0, r1, h, x, y, z, seg = 14) { return cyl.call(this, kind, c, r0, r1, h, x, y, z, edges(seg)); };
        k.tube = function (kind, c, r, l, x, y, z, axis = 'z', seg = 14) { if (axis !== 'x' || l > 0.08 || !x) return tube.call(this, kind, c, r, l, x, y, z, axis, edges(seg)); const q = Math.sign(x); return this.add(kind, c, new this.T.CircleGeometry(r, edges(seg)), x + q * l / 2, y, z, 0, q * Math.PI / 2, 0); };
        const from = {}, floor = k.base.elements[13] + 0.3; for (const n in k.parts) from[n] = k.parts[n].pos.length;
        try { f(k, typ); } finally { delete k.cyl; delete k.tube; fine = 1; open = false; }
        for (const n in k.parts) { // spodky věcí, které leží na podlaze, není nikdy vidět
            const p = k.parts[n], out = { pos: p.pos.slice(0, from[n] || 0), nor: p.nor.slice(0, from[n] || 0), col: p.col.slice(0, from[n] || 0) };
            for (let i = from[n] || 0; i < p.pos.length; i += 9) if (!(p.nor[i + 1] < -0.98 && p.nor[i + 4] < -0.98 && p.nor[i + 7] < -0.98 && p.pos[i + 1] < floor)) for (const q of ['pos', 'nor', 'col']) for (let j = 0; j < 9; j++) out[q].push(p[q][i + j]);
            k.parts[n] = out;
        }
    };
    // Trojúhelníky podle bodů, vidět jsou z obou stran
    function sheet(k, color, tris) { const g = new k.T.BufferGeometry(); g.setAttribute('position', new k.T.Float32BufferAttribute(tris.flatMap(([a, b, c]) => [...a, ...b, ...c, ...a, ...c, ...b]), 3)); g.computeVertexNormals(); k.add('solid', color, g, 0, 0, 0); }
    // Hvězda jako placka, kouká do osy x
    function star(k, color, x, y, z, r, t = 0.06, kind = 'solid') { const s = new k.T.Shape(), flat = t < 0.08 && x, side = Math.sign(x); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, q = i % 2 ? r * 0.45 : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } if (flat) return k.add(kind, color, new k.T.ShapeGeometry(s), x + side * t / 2, y, z, 0, side * Math.PI / 2, 0); const g = new k.T.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }); g.translate(0, 0, -t / 2); k.add(kind, color, g, x, y, z, 0, Math.PI / 2, 0); }
    // Srolovaný koberec nebo mapa podél auta
    function roll(k, color, r, l, x, y, z, end = yellow, seg = 10) { k.tube('solid', color, r, l, x, y, z, 'z', seg); both(q => k.add('solid', end, new k.T.CircleGeometry(r * 0.62, 8), x, y, z + q * (l / 2 + 0.01), 0, q > 0 ? 0 : Math.PI)); }
    function pennant(k, x, y, z, h, color) { k.cyl('solid', white, 0.03, 0.04, h, x, y, z, 5); sheet(k, color, [[[x, y + h, z], [x, y + h - 0.36, z], [x + 0.02, y + h - 0.18, z - 0.62]]]); }

    // --- Cirkus ---
    // Šapitó: oválný stan s pruhy, nahoře hřeben místo jedné špičky
    function bigTop(k, rx, rz, h, top, ridge, n) {
        const A = [], B = [], at = i => { const a = (i + 0.5) / n * Math.PI * 2; return [Math.cos(a) * rx, Math.sin(a) * rz]; }, tip = z => Math.max(-ridge, Math.min(ridge, z * 0.6));
        for (let i = 0; i < n; i++) { const [x, z] = at(i), [u, v] = at(i + 1), L = i % 2 ? A : B, p = [x, 0.06, z], q = [u, 0.06, v], P = [x, h, z], Q = [u, h, v], e = [x * 1.09, h, z * 1.04], f = [u * 1.09, h, v * 1.04], m = [x * 0.42, h + (top - h) * 0.42, z * 0.62 + tip(z) * 0.3], o = [u * 0.42, h + (top - h) * 0.42, v * 0.62 + tip(v) * 0.3], t = [0, top, tip(z)], w = [0, top, tip(v)]; L.push([p, P, Q], [p, Q, q], [e, m, o], [e, o, f], [m, t, w], [m, w, o]); rod(k, yellow, [e[0], h, e[2]], [f[0], h, f[2]], 0.055, 4); }
        sheet(k, red, A); sheet(k, white, B);
    }
    function clownHat(k, x, y, z, s) { put(k, x, y, z, k => { k.cyl('solid', violet, 0.5, 0.5, 0.06, 0, 0, 0, 14).cyl('solid', violet, 0.3, 0.33, 0.42, 0, 0.05, 0, 12).cyl('solid', yellow, 0.34, 0.34, 0.1, 0, 0.08, 0, 12); rod(k, green, [0.22, 0.4, 0], [0.34, 0.8, 0], 0.025, 4); for (let i = 0; i < 5; i++) egg(k, red, 0.35 + Math.cos(i * 1.257) * 0.11, 0.86 + Math.sin(i * 1.257) * 0.11, 0, 0.08, 0.08, 0.05); egg(k, yellow, 0.35, 0.86, 0.03, 0.06, 0.06, 0.05); }, s); }
    CONVOY_LOADS.cirkus = [
        lite([1.0, 1.0, 1.0], (k, typ) => { // šapitó
            const [rx, rz, h, top, ridge] = pick(typ, [1.42, 5.1, 1.35, 3.0, 2.6], [1.42, 2.6, 1.35, 3.0, 0.9], [0.92, 1.45, 0.72, 1.62, 0.4]), s = pick(typ, 1, 1, 0.55);
            bigTop(k, rx, rz, h, top, ridge, pick(typ, 24, 18, 14)); k.box('solid', wood, rx * 1.5, 0.1, rz * 1.7, 0, 0, 0);
            both(q => { pennant(k, 0, top - 0.05, q * ridge * 0.98, 0.55 * s, q > 0 ? yellow : blue); both(e => { if (typ !== 'semi' && e < 0) return; const z = typ === 'semi' ? e * 2.2 : 0, x = q * rx * (typ === 'semi' ? 0.97 : 1); k.box('solid', '#3a2a66', 0.1, 0.8 * s, 0.8 * s, x, 0.08, z).add('solid', '#3a2a66', new k.T.CylinderGeometry(0.4 * s, 0.4 * s, 0.1, 12), x, 0.88 * s, z, 0, 0, Math.PI / 2); star(k, yellow, x + q * 0.09, 1.5 * s, z, 0.24 * s); }); });
        }),
        lite([0.9, 1.0, 1.0], main([1, 0.95, 0.6], k => { // manéž: kulatá obruba s hvězdami, podstavec s míčem, koberce
            ring(k, red, 1.36, 0.2, 0, 0.2, 0.75, 'y', 18); k.cyl('solid', '#f2cf8a', 1.32, 1.32, 0.12, 0, 0, 0.75, 18); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.39; egg(k, yellow, Math.cos(a) * 1.5, 0.26, 0.75 + Math.sin(a) * 1.5, 0.1, 0.1, 0.1); }
            k.cyl('solid', blue, 0.52, 0.74, 0.62, 0, 0.12, 0.75, 14).cyl('solid', yellow, 0.56, 0.56, 0.09, 0, 0.72, 0.75, 14); both(q => star(k, white, q * 0.64, 0.42, 0.75, 0.2)); const y = 1.34; egg(k, white, 0, y, 0.75, 0.55, 0.55, 0.55, 12); for (let i = 0; i < 3; i++) k.add('solid', [red, blue, green][i], new k.T.SphereGeometry(0.565, 3, 7, i * Math.PI * 2 / 3, Math.PI / 3), 0, y, 0.75);
            [[-0.62, 0.3, red], [0, 0.3, blue], [0.62, 0.3, violet], [-0.31, 0.82, violet], [0.31, 0.82, red], [0, 1.34, blue]].forEach(([x, q, c]) => roll(k, c, 0.29, 1.7, x, q, -1.78));
        }, k => { for (const [z, c, d] of [[-3.7, red, white], [-5, blue, yellow]]) { k.cyl('solid', c, 0.44, 0.62, 0.8, 0, 0, z, 12).cyl('solid', d, 0.47, 0.47, 0.08, 0, 0.8, z, 12); both(q => star(k, d, q * 0.55, 0.42, z, 0.2)); } both(q => [0, 1, 2].forEach(i => roll(k, [red, violet, blue][i], 0.27, 1.7, q * 0.56, 0.28 + i * 0.52, 3.2 + 1.3))); }, [0.9, -0.05, 0])),
        lite([1.0, 1.0, 1.0], main([1, 0.95, 0.56], k => { // hrazda s houpačkami a reflektory
            both(e => { both(q => { rod(k, yellow, [q * 1.05, 0.05, e * 2.35], [q * 0.12, 2.75, e * 2.1], 0.07, 6); }); k.box('solid', yellow, 1.5, 0.08, 0.08, 0, 1.0, e * 2.25).box('solid', plank, 0.9, 0.08, 0.6, 0, 1.9, e * 1.95).box('solid', frame, 2.4, 0.1, 0.3, 0, 0, e * 2.35); });
            for (const y of [2.7, 3.02]) k.tube('solid', y > 3 ? red : yellow, 0.06, 4.5, 0, y, 0, 'z', 6); for (let i = 0; i < 8; i++) rod(k, white, [0, i % 2 ? 2.72 : 3, -2.1 + i * 0.525], [0, i % 2 ? 3 : 2.72, -1.575 + i * 0.525], 0.03, 4);
            for (const [z, y, c] of [[-0.95, 1.45, blue], [0, 1.2, red], [0.95, 1.45, green]]) { both(q => rod(k, white, [q * 0.3, y, z], [q * 0.06, 2.7, z], 0.022, 4)); k.tube('solid', c, 0.06, 0.8, 0, y, z, 'x', 6); }
            both(q => { for (const z of [-1.4, -0.45, 0.45, 1.4]) { k.add('solid', dark, new k.T.CylinderGeometry(0.1, 0.19, 0.32, 8), q * 0.3, 2.62, z, 0, 0, q * 0.6).add('lit', '#fff0b0', new k.T.CylinderGeometry(0.17, 0.17, 0.05, 8), q * 0.4, 2.47, z, 0, 0, q * 0.6); } });
            k.box('solid', '#7fd8f2', 2.1, 0.1, 3.3, 0, 0.46, 0); for (let i = 0; i < 6; i++) k.box('solid', white, 2.14, 0.03, 0.05, 0, 0.55, -1.5 + i * 0.6); for (const x of [-1, 0, 1]) k.box('solid', x ? orange : white, 0.05, x ? 0.14 : 0.03, 3.34, x * 1.04, x ? 0.44 : 0.55, 0); // síť
        }, k => { for (const z of [4.5, -4.5]) both(q => { k.cyl('solid', dark, 0.36, 0.42, 0.14, q * 0.6, 0, z, 10).cyl('solid', steel, 0.05, 0.05, 1, q * 0.6, 0.1, z, 6).add('solid', q > 0 ? red : blue, new k.T.CylinderGeometry(0.26, 0.42, 0.62, 10), q * 0.66, 1.35, z, 0, 0, q * 1.1).add('lit', '#fff0b0', new k.T.CylinderGeometry(0.37, 0.37, 0.05, 10), q * 0.94, 1.21, z, 0, 0, q * 1.1); }); })),
        lite([0.6, 0.8, 0.8], main([1, 0.95, 0.57], k => { // maringotka
            k.box('solid', '#2f9bd6', 1.9, 1.35, 3.7, 0, 0.72, 0).box('solid', yellow, 2.0, 0.12, 3.8, 0, 0.68, 0).box('solid', yellow, 2.0, 0.1, 3.8, 0, 2.02, 0); for (const z of [-1.7, -0.5, 0.5, 1.7]) both(q => k.box('solid', '#54b8ea', 0.04, 1.2, 0.26, q * 0.955, 0.8, z));
            { const g = new k.T.CylinderGeometry(1.08, 1.08, 4.1, 14, 1, false, Math.PI / 2, Math.PI); g.rotateX(Math.PI / 2); g.scale(1, 0.55, 1); k.add('solid', red, g, 0, 2.1, 0); } k.box('solid', red, 2.16, 0.06, 4.1, 0, 2.08, 0);
            both(q => { for (const z of [-1.05, 1.05]) { k.tube('solid', dark, 0.48, 0.2, q * 0.92, 0.48, z, 'x', 14).tube('solid', yellow, 0.38, 0.22, q * 0.92, 0.48, z, 'x', 12).tube('solid', red, 0.13, 0.26, q * 0.92, 0.48, z, 'x', 8); k.box('solid', white, 0.08, 0.66, 0.76, q * 0.97, 1.16, z).box('lit', '#ffe6b0', 0.08, 0.5, 0.6, q * 0.99, 1.24, z); both(e => k.box('solid', red, 0.07, 0.7, 0.2, q * 0.99, 1.14, z + e * 0.5)); }
                put(k, q * 1.0, 1.42, 0, k => { k.tube('solid', '#ffe3cf', 0.36, 0.08, 0, 0, 0, 'x', 14); egg(k, red, q * 0.08, -0.02, 0, 0.1, 0.1, 0.1, 6); both(e => { egg(k, orange, 0, 0.14, e * 0.36, 0.1, 0.17, 0.15, 7); k.box('solid', '#1b1238', 0.1, 0.12, 0.06, 0, 0.06, e * 0.13); }); k.box('solid', red, 0.1, 0.07, 0.3, 0, -0.2, 0); }); });
            k.cyl('solid', dark, 0.09, 0.09, 0.6, 0.5, 2.5, -1.4, 8).cyl('solid', dark, 0.16, 0.16, 0.07, 0.5, 3.08, -1.4, 8); clownHat(k, 0, 2.66, 0.7, 0.85);
        }, k => { [[4.2, red], [-4.2, green]].forEach(([z, c]) => { if (z < 0) return crate(k, 0, z, 1.7, 1.0, 2.0, green); egg(k, c, 0, 0.62, z, 0.62, 0.62, 0.62, 12); k.add('solid', yellow, new k.T.TorusGeometry(0.62, 0.06, 3, 12), 0, 0.62, z, Math.PI / 2, 0, 0); crate(k, 0, z > 0 ? z - 1.35 : z + 1.3, 1.5, 0.5, 0.8, z > 0 ? blue : pink); }); })),
        lite([0.6, 1.0, 1.0], (k, typ) => { // popcorn a limonády
            const tub = (x, z, s) => put(k, x, 0, z, k => { for (let i = 0; i < 12; i++) k.add('solid', i % 2 ? red : white, new k.T.CylinderGeometry(0.82, 0.6, 1.5, 1, 1, false, i * Math.PI / 6, Math.PI / 6), 0, 0.75, 0); for (let i = 0; i < 17; i++) { const r = i < 1 ? 0 : i < 6 ? 0.34 : 0.68, a = i * 2.4; egg(k, i % 3 ? '#fff3cf' : '#ffd977', Math.cos(a) * r, 1.95 - r * 0.7, Math.sin(a) * r, 0.29, 0.26, 0.29, 6); } both(q => star(k, yellow, q * 0.74, 0.78, 0, 0.27)); }, s);
            const drink = (x, z, s, c) => put(k, x, 0, z, k => { k.cyl('solid', c, 0.42, 0.32, 1.1, 0, 0, 0, 12).cyl('solid', white, 0.46, 0.46, 0.08, 0, 1.1, 0, 12); rod(k, red, [0.05, 1.1, 0], [0.24, 1.75, 0.12], 0.045, 6); both(q => { k.tube('solid', yellow, 0.22, 0.05, q * 0.38, 0.6, 0, 'x', 10).tube('solid', '#fff3b8', 0.15, 0.06, q * 0.385, 0.6, 0, 'x', 8); }); }, s);
            if (typ === 'semi') { tub(0, 0.2, 1.42); both(q => { drink(q * 0.55, 3, 1.15, q > 0 ? '#ffd84d' : '#ff9ccb'); drink(q * 0.55, 4.6, 1.15, q > 0 ? '#8ee07a' : '#ffb04d'); }); k.box('solid', red, 2.1, 0.9, 2.4, 0, 0.35, -3.4).box('solid', yellow, 2.2, 0.1, 2.5, 0, 1.25, -3.4); awning(k, 2.4, 2.7, 0, 2.55, -3.4, red, white, 8, 0); both(q => { both(e => k.box('solid', white, 0.08, 1.25, 0.08, q * 0.95, 1.3, -3.4 + e * 1.1)); for (const z of [-4.2, -2.6]) k.tube('solid', dark, 0.38, 0.12, q * 1.08, 0.4, z, 'x', 12).tube('solid', yellow, 0.24, 0.15, q * 1.08, 0.4, z, 'x', 10); }); for (const z of [-3.85, -2.95]) egg(k, '#fff3cf', 0, 1.42, z, 0.65, 0.38, 0.55, 8); }
            else if (typ === 'solo') { tub(0, 1.1, 1.4); both(q => { drink(q * 0.55, -0.8, 1.1, q > 0 ? '#ffd84d' : '#ff9ccb'); drink(q * 0.55, -2.05, 1.1, q > 0 ? '#8ee07a' : '#ffb04d'); }); }
            else { tub(0, 0.5, 0.86); both(q => drink(q * 0.4, -0.85, 0.72, q > 0 ? '#ffd84d' : '#ff9ccb')); }
        })
    ];

    // --- Koncert ---
    const night = '#2a1f52', stage = '#5a4b94', SPOT = ['#ff8fc6', '#7fe3ff', '#ffe08a', '#9df0b8'];
    function speaker(k, x, y, z, w, h, d) { k.box('solid', '#2d2459', w, h, d, x, y, z); both(q => { const u = x + q * (w / 2 + 0.01); k.tube('solid', stage, h * 0.25, 0.05, u, y + h * 0.32, z, 'x', 12).tube('solid', '#c9c0ee', h * 0.11, 0.08, u, y + h * 0.32, z, 'x', 8).tube('solid', stage, h * 0.14, 0.05, u, y + h * 0.76, z, 'x', 10).tube('solid', yellow, h * 0.05, 0.08, u, y + h * 0.76, z, 'x', 6); }); }
    // Příhradový nosník podél auta
    function truss(k, y, z, l, w = 0.3) { both(q => { for (const e of [0, 1]) k.box('solid', steel, 0.06, 0.06, l, q * w / 2, y + e * w, z); const n = Math.round(l / 0.8); for (let i = 0; i < n; i++) { const a = z - l / 2 + i * l / n; rod(k, white, [q * w / 2, y + (i % 2) * w + 0.03, a], [q * w / 2, y + (1 - i % 2) * w + 0.03, a + l / n], 0.022, 3); } }); }
    function spotlight(k, x, y, z, side, c, s = 1) { const g = new k.T.ConeGeometry(0.22 * s, 0.07, 8, 1, true); g.rotateX(Math.PI); k.add('solid', dark, new k.T.CylinderGeometry(0.13 * s, 0.24 * s, 0.4 * s, 8), x, y, z, 0, 0, side * 0.75).add('neon', c, g, x + side * 0.15 * s, y - 0.17 * s, z, 0, 0, side * 0.75); }
    // Konfeta: natočený čtvereček
    function chip(k, c, x, y, z, s, i) { const a = i * 1.9, u = [Math.cos(a) * s, Math.sin(i) * s * 0.5, Math.sin(a) * s], v = [-u[2], Math.cos(i * 2) * s * 0.5, u[0]], P = (p, q) => [x + u[0] * p + v[0] * q, y + u[1] * p + v[1] * q, z + u[2] * p + v[2] * q]; sheet(k, c, [[P(-1, -1), P(1, -1), P(1, 1)], [P(-1, -1), P(1, 1), P(-1, 1)]]); }
    function guitar(k, x, y, z, s, c) { put(k, x, y, z, k => { egg(k, c, 0, 0.42, 0, 0.12, 0.4, 0.42, 12); egg(k, c, 0, 0.88, 0, 0.115, 0.3, 0.31, 10); k.box('solid', plank, 0.1, 1.3, 0.13, 0, 0.95, 0).box('solid', dark, 0.12, 0.3, 0.2, 0, 2.2, 0); both(q => { k.tube('solid', dark, 0.13, 0.03, q * 0.115, 0.72, 0, 'x', 8).box('solid', white, 0.03, 0.06, 0.3, q * 0.12, 0.32, 0); for (const e of [-0.13, 0.13]) for (const h of [2.26, 2.4]) k.box('solid', yellow, 0.06, 0.05, 0.07, 0, h, e); }); }, s); }
    CONVOY_LOADS.koncert = [
        lite([1.0, 1.0, 1.0], main([1, 0.96, 0.57], (k, typ) => { // pódium se střechou
            const L = typ === 'semi' ? 7.2 : 5; k.box('solid', '#8a5a3a', 2.4, 0.5, L, 0, 0, 0).box('solid', '#b27d48', 2.44, 0.08, L + 0.04, 0, 0.48, 0); both(q => { for (let i = 0; i < 7; i++) k.box('neon', SPOT[i % 4], 0.05, 0.13, 0.22, q * 1.22, 0.2, (i - 3) * L / 7.4); });
            both(q => both(e => { k.box('solid', steel, 0.16, 2.25, 0.16, q * 1.08, 0.55, e * (L / 2 - 0.12)); })); k.box('solid', violet, 2.5, 0.16, L + 0.1, 0, 2.86, 0).box('solid', stage, 2.0, 0.14, L - 0.3, 0, 3.0, 0); both(q => { k.box('solid', yellow, 0.05, 0.08, L + 0.1, q * 1.26, 2.82, 0); for (let i = 0; i < 6; i++) spotlight(k, q * 0.75, 2.68, (i - 2.5) * L / 6.6, q, SPOT[i % 4], 0.8); });
            k.box('solid', night, 0.1, 2.2, L - 0.5, 0, 0.56, 0); both(q => { star(k, yellow, q * 0.09, 1.72, 0, 0.72, 0.06); for (const z of [-1.7, 1.7]) star(k, z > 0 ? pink : '#7fe3ff', q * 0.09, 1.95, z, 0.36); speaker(k, q * 0.72, 0.56, L / 2 - 0.62, 0.5, 1.1, 0.6); });
        }, k => { for (const z of [4.7, -4.7]) { crate(k, 0, z, 1.9, 0.75, 1.3, night); k.box('solid', steel, 1.95, 0.05, 1.35, 0, 0.36, z); for (let i = 0; i < 3; i++) k.tube('solid', steel, 0.09, 1.3, -0.4 + i * 0.4, 0.86, z, 'z', 6); } })),
        lite([1.0, 1.0, 1.0], (k, typ) => { // reproduktory ve věžích
            const one = (z, s, n) => { for (let i = 0; i < n; i++) speaker(k, 0, i * 1.05 * s, z, 1.7 * s, 1 * s, 1.2 * s); }, w = pick(typ, 1, 1, 0.62);
            if (typ === 'van') { one(0.75, 0.86, 2); one(-0.4, 0.86, 1); k.box('solid', stage, 1.2, 0.4, 0.6, 0, 0, -1.2); } else { const zs = typ === 'semi' ? [-4.5, -2.9, -0.8, 0.8, 2.9, 4.5] : [-1.95, 0, 1.95]; zs.forEach((z, i) => one(z, 1.12, [2, 3, 3, 3, 3, 2][typ === 'semi' ? i : [0, 1, 0][i]])); }
            strap(k, pick(typ, 0.8, 0, 0.75), typ === 'van' ? [[-0.76, 0], [-0.76, 1.82], [0.76, 1.82], [0.76, 0]] : [[-1.02, 0], [-1.02, 3.5], [1.02, 3.5], [1.02, 0]]); if (typ === 'semi') strap(k, -0.8, [[-1.02, 0], [-1.02, 3.5], [1.02, 3.5], [1.02, 0]]); both(q => k.box('neon', pink, 0.05, 0.07, pick(typ, 11, 5.4, 2.9), q * w * 1.12, 0.02, 0));
        }),
        lite([1.0, 1.0, 1.0], main([1, 0.96, 0.58], (k, typ) => { // světla na konstrukci a zrcadlová koule
            const L = typ === 'semi' ? 8.4 : 4.8, n = typ === 'semi' ? 7 : 5; truss(k, 2.75, 0, L); both(e => { both(q => rod(k, steel, [q * 1.0, 0.05, e * (L / 2 - 0.1)], [q * 0.14, 2.8, e * (L / 2 - 0.25)], 0.06, 6)); k.box('solid', frame, 2.3, 0.1, 0.35, 0, 0, e * (L / 2 - 0.1)); });
            for (let i = 0; i < n; i++) both(q => spotlight(k, q * 0.32, 2.5, (i - (n - 1) / 2) * (L - 1.1) / (n - 1), q, SPOT[(i + (q > 0 ? 1 : 0)) % 4], 1.1));
            rod(k, steel, [0, 1.9, 0], [0, 2.8, 0], 0.03, 4); k.add('glass', '#dfe8ff', new k.T.IcosahedronGeometry(0.72, 1), 0, 1.3, 0); for (let i = 0; i < 12; i++) { const a = i * 2.4, y = -0.8 + i * 0.145, r = Math.sqrt(1 - y * y); k.box('neon', [...SPOT, white][i % 5], 0.14, 0.14, 0.14, Math.cos(a) * r * 0.66, 1.23 + y * 0.66, Math.sin(a) * r * 0.66); }
            both(e => { crate(k, 0, e * 1.45, 1.7, 0.6, 1.0, night); both(q => spotlight(k, q * 0.45, 0.88, e * 1.45, q, SPOT[q > 0 ? 0 : 1], 1.3)); });
        }, k => { for (const z of [5, -5]) k.box('solid', night, 1.8, 0.7, 0.9, 0, 0, z).box('solid', steel, 1.84, 0.05, 0.94, 0, 0.36, z); })),
        lite([0.7, 0.9, 1.0], (k, typ) => { // bubny, kytary a klávesy
            const drums = (z, s) => put(k, 0, 0, z, k => { k.cyl('solid', violet, 1.3, 1.3, 0.1, 0, 0, 0, 16); both(q => k.tube('solid', white, 0.6, 0.06, q * 0.42, 0.75, 0, 'x', 16).tube('solid', yellow, 0.66, 0.08, q * 0.37, 0.75, 0, 'x', 16)); k.tube('solid', red, 0.62, 0.74, 0, 0.75, 0, 'x', 16); both(q => star(k, red, q * 0.47, 0.75, 0, 0.34)); both(e => { k.cyl('solid', red, 0.34, 0.34, 0.34, 0, 1.4, e * 0.38, 12).cyl('solid', white, 0.32, 0.32, 0.03, 0, 1.73, e * 0.38, 12).cyl('solid', red, 0.42, 0.42, 0.5, 0, 0.42, e * 0.98, 12).cyl('solid', white, 0.4, 0.4, 0.03, 0, 0.92, e * 0.98, 12); rod(k, steel, [0, 0.1, e * 0.85], [0, 2.1, e * 1.0], 0.03, 4); k.add('solid', yellow, new k.T.ConeGeometry(0.46, 0.1, 14), 0, 2.12, e * 1.0, e * 0.2, 0, 0); }); }, s);
            const keys = (z, s) => put(k, 0, 0, z, k => { both(e => { rod(k, dark, [-0.3, 0.05, e * 0.8], [0.3, 1, -e * 0.2], 0.05, 5); }); k.box('solid', dark, 0.6, 0.16, 1.9, 0, 1, 0).box('solid', white, 0.5, 0.04, 1.75, 0, 1.15, 0); for (let i = 0; i < 9; i++) k.box('solid', '#1b1238', 0.28, 0.06, 0.09, 0, 1.17, -0.75 + i * 0.187); }, s);
            if (typ === 'semi') { drums(0, 1.28); keys(-3.2, 1.3); [[3.0, orange], [4.0, blue], [5.0, green]].forEach(([z, c]) => guitar(k, 0, 0.1, z, 1.15, c)); k.box('solid', night, 0.9, 0.35, 3.1, 0, 0, 4); speaker(k, 0, 0, -5.1, 1.6, 1.3, 0.9); }
            else if (typ === 'solo') { drums(-0.35, 1.25); guitar(k, 0, 0.1, 1.75, 1.15, orange); guitar(k, 0, 0.1, 2.4, 1.05, blue); k.box('solid', night, 0.8, 0.3, 1.3, 0, 0, 2.05); keys(-2.35, 0.55); }
            else { drums(-0.35, 0.72); guitar(k, 0, 0.05, 1.05, 0.72, orange); k.box('solid', night, 0.5, 0.2, 0.6, 0, 0, 1.05); }
        }),
        lite([0.6, 1.0, 1.0], (k, typ) => { // děla na konfety a balonky
            const cannon = (x, z, s, c, d) => put(k, x, 0, z, k => { both(q => k.tube('solid', dark, 0.34, 0.1, q * 0.44, 0.34, -0.1, 'x', 12).tube('solid', yellow, 0.2, 0.13, q * 0.44, 0.34, -0.1, 'x', 8)); k.add('solid', c, new k.T.CylinderGeometry(0.42, 0.3, 1.5, 12), 0, 0.85, 0.1, 0.7).add('solid', d, new k.T.CylinderGeometry(0.47, 0.47, 0.14, 12), 0, 1.41, 0.58, 0.7); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.1 + (i % 3) * 0.13; chip(k, CANDY[i % 8], Math.cos(a) * r, 1.54 + (i % 4) * 0.09, 0.66 + Math.sin(a) * r, 0.13, i); } }, s);
            const balloons = (x, z, s, n) => put(k, x, 0, z, k => { k.box('solid', violet, 0.5, 0.35, 0.5, 0, 0, 0); for (let i = 0; i < n; i++) { const a = i * 2.4, r = i ? 0.46 : 0, y = 1.75 + (i % 3) * 0.32; rod(k, white, [0, 0.3, 0], [Math.cos(a) * r, y - 0.3, Math.sin(a) * r], 0.013, 3); egg(k, CANDY[i % 8], Math.cos(a) * r, y, Math.sin(a) * r, 0.3, 0.37, 0.3, 8); } }, s);
            const box = (z, s) => put(k, 0, 0, z, k => { k.box('solid', blue, 1.9, 0.75, 1.3, 0, 0, 0).box('solid', yellow, 1.96, 0.1, 1.36, 0, 0.68, 0); for (let i = 0; i < 20; i++) chip(k, CANDY[i * 3 % 8], -0.75 + (i * 0.37) % 1.5, 0.82 + (i % 4) * 0.07, -0.5 + (i * 0.23) % 1, 0.17, i); both(q => star(k, yellow, q * 0.97, 0.36, 0, 0.26)); }, s);
            if (typ === 'semi') { both(q => { cannon(q * 0.58, 3.7, 1.15, q > 0 ? red : violet, yellow); cannon(q * 0.58, 1.6, 1.15, q > 0 ? green : orange, white); }); balloons(0, -0.6, 1.25, 7); box(-2.6, 1.15); box(-4.5, 1.15); }
            else if (typ === 'solo') { both(q => cannon(q * 0.58, 1.5, 1.15, q > 0 ? red : violet, yellow)); balloons(0, -0.3, 1.2, 7); box(-1.9, 1.05); }
            else { cannon(0, 0.7, 0.8, red, yellow); balloons(0, -0.15, 0.72, 5); box(-1.02, 0.66); }
        })
    ];

    // --- Hvězdárna ---
    const pale = '#e6ebf8', tin = '#aab8dc', sky = '#1d2358';
    // Dalekohled míří na +z a trochu vzhůru
    function scope(k, s = 1) { put(k, 0, 0, 0, k => { k.tube('solid', orange, 0.36, 1.7, 0, 0, 0.5, 'z', 14).tube('solid', white, 0.4, 0.2, 0, 0, 1.38, 'z', 14).tube('glass', '#7fd8f2', 0.31, 0.03, 0, 0, 1.49, 'z', 12).tube('solid', white, 0.4, 0.14, 0, 0, 0.35, 'z', 14).tube('solid', '#e07a24', 0.25, 0.9, 0, 0, -0.75, 'z', 12).tube('solid', dark, 0.16, 0.4, 0, 0, -1.35, 'z', 10).tube('solid', dark, 0.07, 0.9, 0.05, 0.47, 0.2, 'z', 8); for (const z of [-0.05, 0.4]) k.box('solid', dark, 0.06, 0.2, 0.08, 0.05, 0.3, z); }, s, 0, -0.42); }
    CONVOY_LOADS.hvezdarna = [
        lite([1.0, 1.0, 1.0], main([1.1, 1.06, 0.68], k => { // kopule s otevřenou štěrbinou
            const R = 1.42, T = k.T; k.cyl('solid', tin, R + 0.06, R + 0.06, 0.3, 0, 0.1, 0, 28).cyl('solid', white, R + 0.12, R + 0.12, 0.08, 0, 0.38, 0, 28).box('solid', wood, 2.3, 0.12, 2.6, 0, 0, 0);
            const cut = 0.27, g = new T.SphereGeometry(R, 24, 9, Math.PI / 2 + cut, Math.PI * 2 - cut * 2, 0, Math.PI / 2); k.add('solid', pale, g, 0, 0.44, 0); k.add('solid', sky, new T.SphereGeometry(R * 0.93, 12, 7, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0.44, 0);
            for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + cut + (i + 0.5) * (Math.PI * 2 - cut * 2) / 5; for (let j = 0; j < 5; j++) { const u = j * 0.29, v = u + 0.29, P = t => [-Math.cos(a) * Math.cos(t) * R * 1.004, 0.44 + Math.sin(t) * R * 1.004, Math.sin(a) * Math.cos(t) * R * 1.004]; rod(k, tin, P(u), P(v), 0.035, 3); } }
            put(k, 0, 1.12, 0.62, k => scope(k, 0.72));
        }, k => { for (const z of [3.6, -3.7]) { k.box('solid', wood, 2.1, 0.12, 2.9, 0, 0, z); for (let i = 0; i < 3; i++) { const g = new k.T.CylinderGeometry(1.2, 1.2, 0.3, 12, 1, true, -0.9, 1.8); k.add('solid', i % 2 ? tin : pale, g, 0, 0.35 + i * 0.32, z - 1.2, 0, 0, 0); } both(q => k.box('solid', white, 0.4, 0.5, 1.2, q * 0.6, 0.12, z + 0.75)); } })),
        lite([1.0, 1.0, 1.0], main([1.08, 1.06, 0.64], k => { // zrcadlo na výšku, vidět z obou boků
            const R = 1.36, y = R + 0.32; k.tube('solid', pale, R, 0.3, 0, y, 0, 'x', 30); ring(k, orange, R, 0.12, 0, y, 0, 'x', 28); both(q => { k.tube('glass', '#bfe9ff', R - 0.1, 0.04, q * 0.17, y, 0, 'x', 30).tube('solid', sky, 0.2, 0.05, q * 0.18, y, 0, 'x', 12); for (const [a, l, t] of [[0.5, 1.2, 0.13], [0.24, 0.7, 0.07]]) k.box('solid', white, 0.02, l, t, q * 0.2, y - l / 2 + 0.3, -a, 0, 0.7); });
            both(q => both(e => rod(k, blue, [q * 0.95, 0.1, e * 1.25], [q * 0.2, y + 0.1, e * 1.36], 0.08, 6))); both(q => k.box('solid', blue, 0.22, 0.16, 3.0, q * 0.95, 0, 0)); both(e => k.box('solid', wood, 1.9, 0.3, 0.4, 0, 0.05, e * 0.7)); k.box('solid', wood, 0.9, 0.26, 1, 0, 0.04, 0);
        }, k => { for (const z of [3.9, -3.9]) { crate(k, 0, z, 2, 1.5, 2.6); both(q => { k.tube('solid', white, 0.42, 0.05, q * 1.02, 0.78, z, 'x', 14).tube('solid', blue, 0.32, 0.07, q * 1.02, 0.78, z, 'x', 14); star(k, yellow, q * 1.05, 0.78, z, 0.22); }); } })),
        lite([1.0, 1.0, 1.0], main([1.3, 1.24, 0.72], k => { // dalekohled na stojanu
            k.cyl('solid', sky, 0.85, 0.95, 0.24, 0, 0, 0, 18).cyl('solid', white, 0.32, 0.5, 0.8, 0, 0.22, 0, 14).cyl('solid', yellow, 0.36, 0.36, 0.1, 0, 0.98, 0, 14); both(q => { k.box('solid', white, 0.14, 0.75, 0.42, q * 0.5, 0.96, 0).tube('solid', yellow, 0.2, 0.14, q * 0.56, 1.62, 0, 'x', 12); star(k, yellow, q * 0.86, 0.13, 0, 0.1); }); k.box('solid', white, 1.1, 0.14, 0.42, 0, 0.9, 0); put(k, 0, 1.62, 0, k => scope(k));
        }, k => { crate(k, 0, 3.9, 1.9, 1.1, 2.0, blue); both(q => star(k, yellow, q * 0.98, 0.55, 3.9, 0.34)); k.tube('solid', orange, 0.5, 2.6, 0, 0.6, -3.9, 'z', 16).tube('solid', white, 0.56, 0.2, 0, 0.6, -2.7, 'z', 16).tube('solid', white, 0.56, 0.2, 0, 0.6, -5.1, 'z', 16); for (const z of [-3.2, -4.6]) cradle(k, z, 1.3, 0.3); })),
        lite([1.0, 1.0, 1.0], (k, typ) => { // točité schodiště, na návěsu dvě
            const stairs = (z, s, n, c) => put(k, 0, 0, z, k => { k.cyl('solid', c, 1.2, 1.2, 0.1, 0, 0, 0, 18).cyl('solid', white, 0.13, 0.13, n * 0.2 + 0.75, 0, 0.1, 0, 10); egg(k, yellow, 0, n * 0.2 + 0.95, 0, 0.18, 0.18, 0.18, 8); let last = null; for (let i = 0; i < n; i++) { const a = i * 0.48, y = 0.2 + i * 0.2, x = Math.cos(a), w = -Math.sin(a), top = [x * 1.12, y + 0.78, w * 1.12]; k.box('solid', i % 2 ? '#c98d4f' : wood, 1.1, 0.08, 0.42, x * 0.6, y, w * 0.6, a); rod(k, steel, [x * 1.12, y + 0.04, w * 1.12], top, 0.025, 4); if (last) rod(k, c, last, top, 0.045, 5); last = top; } }, s);
            if (typ === 'semi') { stairs(1.9, 1.05, 11, violet); stairs(-1.5, 1.05, 11, blue); crate(k, 0, 4.4, 1.9, 0.7, 1.5); for (let i = 0; i < 5; i++) k.box('solid', i % 2 ? '#c98d4f' : wood, 1.8, 0.09, 0.5, 0, 0.72 + i * 0.1, 4.4); for (let i = 0; i < 6; i++) { k.box('solid', '#c98d4f', 1.8, 0.1, 0.4, 0, 0.18 + i * 0.22, -5.2 + i * 0.38); } both(q => rod(k, violet, [q * 0.95, 0.15, -5.35], [q * 0.95, 1.45, -3.15], 0.09, 5)); }
            else stairs(0, pick(typ, 1, 1.1, 0.66), pick(typ, 11, 11, 9), violet);
            if (typ === 'solo') both(e => k.box('solid', wood, 1.8, 0.4, 0.9, 0, 0, e * 2.1).box('solid', '#c98d4f', 1.8, 0.1, 0.5, 0, 0.4, e * 2.1));
        }),
        lite([0.9, 1.0, 1.0], (k, typ) => { // hvězdné mapy: globus, role a Měsíc
            const globe = (z, s) => put(k, 0, 0, z, k => { k.cyl('solid', plank, 0.6, 0.7, 0.16, 0, 0, 0, 14).cyl('solid', wood, 0.12, 0.2, 0.4, 0, 0.14, 0, 8); egg(k, sky, 0, 1.4, 0, 0.92, 0.92, 0.92, 18); ring(k, yellow, 1.03, 0.05, 0, 1.4, 0, 'x', 24); const D = [[0.9, 0.3], [0.2, 0.5], [-0.5, 0.1], [0.5, -0.35], [2.7, 0.35], [3.4, -0.2], [3.9, 0.55], [2.2, -0.1], [1.5, 0.8], [4.7, 0.1], [5.4, -0.3]].map(([a, b]) => [Math.cos(a) * Math.cos(b) * 0.93, 1.4 + Math.sin(b) * 0.93, Math.sin(a) * Math.cos(b) * 0.93]); D.forEach((p, i) => egg(k, i % 3 ? white : yellow, ...p, 0.08, 0.08, 0.08)); for (const [a, b] of [[0, 1], [0, 3], [4, 7], [4, 5], [6, 4]]) rod(k, '#a9cbf7', D[a], D[b], 0.035, 3); }, s);
            const rolls = (z, s, l) => put(k, 0, 0, z, k => { k.box('solid', plank, 1.9, 0.12, l * 0.9, 0, 0, 0); both(q => k.box('solid', plank, 0.1, 1.15, l * 0.7, q * 0.95, 0, 0)); [[-0.62, 0.36], [0, 0.36], [0.62, 0.36], [-0.31, 0.82], [0.31, 0.82], [0, 1.28]].forEach(([x, y], i) => { roll(k, '#f6e7c1', 0.26, l, x, y, 0, ['#b98350', sky][i % 2], 9); k.tube('solid', [red, blue, violet][i % 3], 0.275, 0.16, x, y, 0, 'z', 9); }); }, s);
            const moon = (z, s) => put(k, 0, 0, z, k => { const c = new k.T.Shape(); c.absarc(0, 0, 0.95, 0.9, Math.PI * 2 - 0.9, false); c.absarc(0.62, 0, 0.745, Math.PI * 2 - 1.62, 1.62, true); const g = new k.T.ExtrudeGeometry(c, { depth: 0.34, bevelEnabled: false, curveSegments: 12 }); g.translate(0, 0, -0.17); k.add('solid', '#ffe9a8', g, 0, 1.1, 0, 0, Math.PI / 2, 0).box('solid', blue, 0.9, 0.24, 1.0, 0, 0, 0.3); both(q => { k.box('solid', '#1b1238', 0.04, 0.12, 0.09, q * 0.18, 1.3, 0.55); }); star(k, white, 0, 1.1, -0.42, 0.3, 0.1); }, s);
            if (typ === 'semi') { globe(0.3, 1.4); rolls(-3.4, 1.15, 2.9); moon(3.8, 1.3); } else if (typ === 'solo') { globe(1.05, 1.35); rolls(-1.45, 1.05, 2.2); } else { globe(0.6, 0.72); rolls(-0.85, 0.72, 1.7); }
        })
    ];

    // --- Akvárium ---
    const water = '#38b0e4', deepWater = '#1f86c4', sand = '#f6dfa8', coral = ['#ff7fa8', '#ff9f4d', '#a779f0', '#ffd34d', '#ff6b5c'];
    // Klaun očkatý, plave na +z. side = přilepený na sklo, oko má jen venku.
    function clown(k, x, y, z, s, ry = 0, side = 0) { put(k, x, y, z, k => { egg(k, '#ff8a2b', 0, 0, 0, 0.24, 0.36, 0.6, 8); for (const [p, r] of [[0.24, 0.95], [-0.18, 0.98]]) { const g = new k.T.CylinderGeometry(1, 1, 0.13, 8, 1, true); g.scale(0.25 * r, 1, 0.37 * r); k.add('solid', white, g, 0, 0, p, Math.PI / 2); } sheet(k, '#ff8a2b', [[[0, 0, -0.5], [0, 0.32, -0.92], [0, -0.32, -0.92]], [[0, 0.28, 0.2], [0, 0.62, -0.12], [0, 0.24, -0.36]], [[0, -0.28, 0.1], [0, -0.52, -0.12], [0, -0.24, -0.3]]]); both(q => { if (side && q !== side) return; egg(k, white, q * 0.18, 0.1, 0.42, 0.07, 0.1, 0.09); k.box('solid', '#1b1238', 0.05, 0.11, 0.08, q * 0.235, 0.05, 0.45); sheet(k, '#e8701c', [[[q * 0.22, 0, 0.06], [q * 0.46, -0.12, -0.2], [q * 0.22, -0.14, -0.12]]]); }); }, s, ry); }
    // Malý korál na sklo
    function twig(k, x, y, z, s, c) { put(k, x, y, z, k => { rod(k, c, [0, 0, 0], [0, 0.9, 0], 0.11, 4); both(q => { rod(k, c, [0, 0.35, 0], [0, 0.62, q * 0.38], 0.08, 3); rod(k, c, [0, 0.6, q * 0.36], [0, 0.98, q * 0.42], 0.08, 3); }); }, s); }
    function branch(k, x, y, z, s, c) { put(k, x, y, z, k => { rod(k, c, [0, 0, 0], [0, 0.8, 0], 0.12, 6); for (const [a, h, l] of [[0.3, 0.35, 0.7], [2.4, 0.5, 0.62], [4.4, 0.42, 0.66]]) { const e = [Math.cos(a) * 0.42, h + l * 0.4, Math.sin(a) * 0.42]; rod(k, c, [0, h, 0], e, 0.09, 5); rod(k, c, e, [e[0] * 1.08, e[1] + l * 0.55, e[2] * 1.08], 0.08, 5); egg(k, c, e[0] * 1.08, e[1] + l * 0.6, e[2] * 1.08, 0.13, 0.13, 0.13); } egg(k, c, 0, 0.85, 0, 0.16, 0.16, 0.16); }, s); }
    // Nádrž: voda, písek, rám. Rybky a rostliny se lepí zvenku na sklo.
    function tank(k, w, h, l, z) { k.box('solid', '#2b3a5c', w + 0.12, 0.2, l + 0.12, 0, 0, z).box('glass', water, w, h * 0.86, l, 0, 0.2, z).box('solid', sand, w + 0.02, h * 0.13, l + 0.02, 0, 0.2, z).box('solid', '#a5e6fb', w - 0.06, 0.05, l - 0.06, 0, 0.2 + h * 0.86, z); both(q => both(e => k.box('solid', '#2b3a5c', 0.09, h + 0.1, 0.09, q * w / 2, 0.15, z + e * l / 2))); both(q => k.box('solid', '#2b3a5c', 0.12, 0.12, l + 0.1, q * w / 2, h + 0.16, z)); both(e => k.box('solid', '#2b3a5c', w + 0.1, 0.12, 0.12, 0, h + 0.16, z + e * l / 2)); }
    CONVOY_LOADS.akvarium = [
        lite([1.0, 1.0, 1.0], (k, typ) => { // velké akvárium
            const [w, h, l, s] = pick(typ, [2.2, 2.3, 9.4, 1], [2.2, 2.3, 4.9, 1], [1.5, 1.25, 2.7, 0.56]), n = typ === 'semi' ? 4 : 2; tank(k, w, h, l, 0);
            both(q => { const x = q * (w / 2 + 0.02); for (let i = 0; i < n; i++) { const z = (i - (n - 1) / 2) * l / n; if (i % 2) { clown(k, x, h * (0.55 + (i % 3) * 0.08), z, 0.95 * s, q * 0.12, q); } else { put(k, x, h * 0.66, z, k => { egg(k, yellow, 0, 0, 0, 0.12, 0.42, 0.42, 10); sheet(k, blue, [[[0, 0, -0.32], [0, 0.34, -0.72], [0, -0.34, -0.72]]]); egg(k, '#1b1238', -q * 0.11, 0.08, 0.24, 0.04, 0.07, 0.06); }, s, Math.PI); } twig(k, x, h * 0.2, z + l / n * 0.42, 0.75 * s, coral[i % 5]); for (let j = 0; j < 3; j++) k.tube('solid', '#dff6ff', 0.075 * s, 0.05, x, h * (0.6 + j * 0.12), z + l / n * (0.3 + (j % 2) * 0.05), 'x', 8); } });
        }),
        lite([0.6, 0.9, 0.9], (k, typ) => { // želva v bazénku na polštáři
            const s = pick(typ, 1.32, 1.24, 0.74), z0 = pick(typ, 0.3, -0.1, -0.05);
            put(k, 0, 0, z0, k => {
                const g = new k.T.CylinderGeometry(1, 1, 0.42, 22); g.scale(0.98, 1, 1.75); k.add('solid', '#ff8fa8', g, 0, 0.21, 0); const w = new k.T.CylinderGeometry(1, 1, 0.05, 22); w.scale(0.86, 1, 1.6); k.add('solid', water, w, 0, 0.43, 0);
                egg(k, '#e8d38f', 0, 0.62, -0.1, 0.72, 0.28, 0.92, 14); k.add('solid', '#3f9a57', new k.T.SphereGeometry(1, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.82, 0.86, 1.04), 0, 0.62, -0.1); const rim = new k.T.TorusGeometry(1, 0.08, 5, 20); rim.rotateX(Math.PI / 2); rim.scale(0.82, 1, 1.04); k.add('solid', '#2f7a4c', rim, 0, 0.64, -0.1);
                for (const [a, b, r] of [[0, 1.57, 0.24], [0.5, 0.85, 0.19], [1.57, 0.85, 0.2], [2.64, 0.85, 0.19], [3.64, 0.85, 0.19], [4.71, 0.85, 0.2], [5.78, 0.85, 0.19]]) egg(k, '#8fd36a', Math.cos(a) * Math.cos(b) * 0.8, 0.62 + Math.sin(b) * 0.82, -0.1 + Math.sin(a) * Math.cos(b) * 1.0, r, 0.09, r, 7);
                egg(k, '#7fcf86', 0, 0.98, 1.1, 0.36, 0.34, 0.42, 12); rod(k, '#7fcf86', [0, 0.62, 0.7], [0, 0.88, 1.0], 0.2, 8); both(q => { egg(k, white, q * 0.22, 1.12, 1.32, 0.11, 0.13, 0.1, 7); egg(k, '#1b1238', q * 0.27, 1.13, 1.38, 0.06, 0.085, 0.06); put(k, q * 0.78, 0.55, 0.5, k => egg(k, '#7fcf86', 0, 0, 0, 0.42, 0.08, 0.2, 9), 1, q * 0.5, 0, q * -0.2); egg(k, '#7fcf86', q * 0.6, 0.52, -0.95, 0.25, 0.08, 0.2, 7); });
                rod(k, '#1b1238', [-0.14, 0.86, 1.49], [0, 0.82, 1.52], 0.018, 3); rod(k, '#1b1238', [0, 0.82, 1.52], [0.14, 0.86, 1.49], 0.018, 3); k.cyl('solid', yellow, 0.2, 0.24, 0.16, 0, 1.28, 1.05, 8); for (let i = 0; i < 5; i++) k.add('solid', yellow, new k.T.ConeGeometry(0.07, 0.16, 4), Math.cos(i * 1.257) * 0.17, 1.5, 1.05 + Math.sin(i * 1.257) * 0.17);
            }, s);
            if (typ === 'semi') { for (const z of [4.2, -4.1]) { crate(k, 0, z, 1.9, 0.8, 2.0, blue); for (let i = 0; i < (z > 0 ? 4 : 0); i++) { const a = i * 1.57, x = Math.cos(a) * 0.5, q = z + Math.sin(a) * 0.5; egg(k, i % 2 ? '#8ee07a' : '#56b35f', x, 0.92, q, 0.48, 0.26, 0.48, 7); } } }
        }),
        lite([1.0, 1.0, 1.0], (k, typ) => { // korály na písku
            const L = pick(typ, 10.8, 5.3, 2.9), w = pick(typ, 2.2, 2.2, 1.6), s = pick(typ, 1.45, 1.4, 0.82); k.box('solid', '#2b3a5c', w + 0.1, 0.36, L + 0.1, 0, 0, 0).box('solid', sand, w - 0.04, 0.06, L - 0.04, 0, 0.35, 0);
            const n = pick(typ, 5, 4, 3); for (let i = 0; i < n; i++) { const z = (i - (n - 1) / 2) * L / n, x = (i % 2 - 0.5) * w * 0.36; if (i % 3 === 0) branch(k, x, 0.36, z, s, coral[i * 2 % 5]); else if (i % 3 === 1) { egg(k, coral[i * 2 % 5], x, 0.36 + 0.4 * s, z, 0.55 * s, 0.5 * s, 0.55 * s, 12); for (let j = 0; j < 4; j++) k.add('solid', '#ffffff', new k.T.TorusGeometry(0.48 * s, 0.03 * s, 3, 6, Math.PI), x, 0.42 + 0.42 * s, z, 0, j * Math.PI / 4, 0); } else for (let j = 0; j < 5; j++) { const a = j * 1.257; k.cyl('solid', coral[i * 2 % 5], 0.19 * s, 0.12 * s, (0.7 + (j % 3) * 0.24) * s, x + Math.cos(a) * 0.25 * s, 0.36, z + Math.sin(a) * 0.25 * s, 7).cyl('solid', '#5a2a5c', 0.11 * s, 0.11 * s, 0.03, x + Math.cos(a) * 0.25 * s, 0.36 + (0.7 + (j % 3) * 0.24) * s, z + Math.sin(a) * 0.25 * s, 6); }
                put(k, -x * 1.5, 0.4, z + 0.3 * s, k => star(k, i % 2 ? red : orange, 0, 0.09, 0, 0.3, 0.12), s, 0, 0, Math.PI / 2); }
        }),
        lite([0.9, 1.0, 1.0], (k, typ) => { // mořská voda v cisterně
            const L = pick(typ, 9.8, 4.9, 1.4), r = pick(typ, 1.1, 1.1, 0.42), y = r + 0.28, one = (x, z, L, y) => { k.tube('solid', water, r, L, x, y, z, 'z', 20); both(e => { const g = new k.T.SphereGeometry(r, edges(20), 3, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1, 0.32, 1); k.add('solid', water, g, x, y, z + e * L / 2, e * Math.PI / 2); }); for (const e of [-0.44, 0.44]) k.tube('solid', white, r * 1.02, 0.12, x, y, z + e * L, 'z', 20); };
            if (typ === 'van') { both(q => one(q * 0.45, 0, 2.2, y)); one(0, 0, 2.0, y + 0.72); strap(k, 0.5, [[-0.9, 0], [-0.88, 0.75], [-0.4, 1.86], [0.4, 1.86], [0.88, 0.75], [0.9, 0]]); return; }
            one(0, 0, L, y); for (const z of [-0.36, 0.36]) cradle(k, z * L, r * 1.9); both(q => { const m = Math.round(L / 0.7); for (let i = 0; i < m; i++) { const g = new k.T.CircleGeometry(1, 8); g.scale(0.36, 0.1, 1); k.add('solid', white, g, q * (r + 0.015), y - 0.12 + (i % 2) * 0.16, (i - (m - 1) / 2) * 0.62, 0, q * Math.PI / 2, 0); } for (const z of typ === 'semi' ? [-2.6, 0, 2.6] : [0]) { put(k, q * r * 0.93, y + 0.42, z, k => { egg(k, white, 0, 0, 0, 0.14, 0.3, 0.28, 10); k.add('solid', white, new k.T.ConeGeometry(0.22, 0.42, 10), -q * 0.06, 0.36, 0, 0, 0, q * 0.3); }); } });
            k.cyl('solid', steel, 0.36, 0.36, 0.2, 0, y + r - 0.05, 0, 12).cyl('solid', orange, 0.4, 0.4, 0.07, 0, y + r + 0.15, 0, 12).tube('solid', steel, 0.12, 0.3, 0, 0.62, -L / 2 - 0.3, 'z', 8); ring(k, red, 0.2, 0.04, 0, 0.62, -L / 2 - 0.44, 'z', 10);
        }),
        lite([0.6, 1.0, 1.0], (k, typ) => { // hejno klaunů v kulatých akváriích
            const wall = (k, c, r, h, y) => k.add('solid', c, new k.T.CylinderGeometry(r, r, h, 14, 1, true), 0, y + h / 2, 0);
            const bowl = (x, z, s, a, few) => put(k, x, 0, z, k => { k.cyl('solid', '#ff7fa8', 0.92, 0.98, 0.26, 0, 0, 0, 14); wall(k, sand, 0.87, 0.2, 0.25); wall(k, water, 0.85, 1.55, 0.42); k.cyl('solid', '#a5e6fb', 0.7, 0.7, 0.04, 0, 2.12, 0, 12).cyl('solid', '#ff7fa8', 0.92, 0.92, 0.14, 0, 1.97, 0, 14); both(q => { clown(k, q * 0.86, 1.5, a % 2 ? 0.12 : -0.12, 0.85, q * 0.08, q); if (!few || (a + q) % 4 === 1) clown(k, q * 0.8, 0.86, a % 2 ? -0.3 : 0.3, 0.62, q * 0.3, q); twig(k, q * 0.78, 0.42, a % 2 ? 0.42 : -0.42, 0.55, coral[a]); }); }, s);
            if (typ === 'semi') { for (const [z, a] of [[-3.6, 0], [0, 1], [3.6, 2]]) bowl(0, z, 1.36, a, true); } else if (typ === 'solo') both(e => bowl(0, e * 1.38, 1.32, e + 1)); else both(e => bowl(0, e * 0.76, 0.76, e + 1));
        })
    ];

    // --- Hřiště ---
    const hullC = '#a8693c', hullD = '#8a5230';
    CONVOY_LOADS.hriste = [
        lite([1.0, 1.0, 1.0], main([1.24, 1.02, 0.6], k => { // pirátská loď
            const S = [[-2.5, 1.5, 1.12, 0.38], [-1.6, 1.86, 0.95, 0.12], [-0.4, 2.0, 0.86, 0.04], [0.8, 1.86, 0.88, 0.1], [1.7, 1.3, 1.0, 0.26], [2.5, 0.1, 1.24, 0.72]], A = [], B = [], C = []; S.slice(1).forEach(([z, w, t, b], i) => { const [Z, W, U, D] = S[i], m = 0.62, M = (w, t, b) => [w / 2 * 0.93, b + (t - b) * m]; both(q => { const [x, y] = M(w, t, b), [X, Y] = M(W, U, D); A.push([[q * W * 0.27, D, Z], [q * X, Y, Z], [q * x, y, z]], [[q * W * 0.27, D, Z], [q * x, y, z], [q * w * 0.27, b, z]]); B.push([[q * X, Y, Z], [q * W / 2, U, Z], [q * w / 2, t, z]], [[q * X, Y, Z], [q * w / 2, t, z], [q * x, y, z]]); rod(k, yellow, [q * W / 2, U, Z], [q * w / 2, t, z], 0.045, 4); }); C.push([[-W / 2, U - 0.12, Z], [W / 2, U - 0.12, Z], [w / 2, t - 0.12, z]], [[-W / 2, U - 0.12, Z], [w / 2, t - 0.12, z], [-w / 2, t - 0.12, z]]); });
            sheet(k, hullD, A); sheet(k, hullC, B); sheet(k, '#c98d4f', C); k.box('solid', hullC, 1.5, 0.95, 0.1, 0, 0.42, -2.5).box('solid', hullC, 1.5, 0.62, 0.9, 0, 0.95, -2.05).box('solid', yellow, 1.56, 0.07, 0.96, 0, 1.55, -2.05); both(q => { k.box('lit', '#ffe6b0', 0.05, 0.28, 0.28, q * 0.76, 1.12, -2.05); for (const z of [-1.1, -0.35, 0.4, 1.1]) k.tube('solid', yellow, 0.14, 0.05, q * (0.99 - Math.abs(z + 0.3) * 0.045), 0.7, z, 'x', 8).tube('solid', '#1b1238', 0.09, 0.08, q * (0.99 - Math.abs(z + 0.3) * 0.045), 0.7, z, 'x', 8); });
            const sail = (z, w, y, h) => { const t = []; for (let i = 0; i < 4; i++) { const f = u => [Math.sin(u * Math.PI) * 0.32, y + u * h], [a, b] = f(i / 4), [c, d] = f((i + 1) / 4); t.push([[a, b, z - w / 2], [a, b, z + w / 2], [c, d, z + w / 2]], [[a, b, z - w / 2], [c, d, z + w / 2], [c, d, z - w / 2]]); } sheet(k, white, t); for (const u of [0.02, 0.98]) k.tube('solid', plank, 0.045, w + 0.2, 0, y + u * h, z, 'z', 6); };
            rod(k, plank, [0, 0.6, 0.1], [0, 2.95, 0.1], 0.08, 7); sail(0.1, 2.0, 1.45, 1.1); star(k, red, 0.33, 2.0, 0.1, 0.32, 0.09); k.cyl('solid', hullC, 0.24, 0.18, 0.2, 0, 2.6, 0.1, 9); rod(k, plank, [0, 1.15, 2.3], [0, 1.6, 2.95], 0.055, 5); sheet(k, '#1b1238', [[[0, 3.0, 0.1], [0, 2.7, 0.1], [0, 2.85, -0.7]]]);
            for (const z of [-1.3, 0.9]) { k.box('solid', plank, 1.8, 0.12, 0.3, 0, 0, z); both(q => rod(k, wood, [q * 0.85, 0.05, z], [q * 0.72, 0.5, z], 0.08, 5)); }
        }, k => { k.box('solid', hullC, 1.7, 0.7, 1.1, 0, 0, -4.8).add('solid', hullD, new k.T.CylinderGeometry(0.55, 0.55, 1.7, 12, 1, false, 0, Math.PI), 0, 0.7, -4.8, 0, 0, Math.PI / 2); for (const x of [-0.6, 0, 0.6]) k.box('solid', yellow, 0.12, 0.72, 1.14, x, 0, -4.8); both(q => k.tube('solid', yellow, 0.1, 0.05, q * 0.86, 0.7, -4.8, 'x', 8)); for (const x of [-0.5, 0.5]) k.cyl('solid', wood, 0.4, 0.4, 1.0, x, 0, 4.9, 10).cyl('solid', steel, 0.43, 0.43, 0.08, x, 0.2, 4.9, 10).cyl('solid', steel, 0.43, 0.43, 0.08, x, 0.72, 4.9, 10); })),
        lite([1.0, 1.0, 1.0], (k, typ) => { // skluzavka podél auta, vlní se
            const L = pick(typ, 10.4, 5.3, 3.1), H = pick(typ, 2.6, 2.4, 1.35), w = pick(typ, 1.1, 1.05, 0.72), a = L / 2 - pick(typ, 1.1, 0.95, 0.55), n = typ === 'semi' ? 18 : 12, at = u => { const e = 1 - u; return [0, 0.22 + (H - 0.22) * (e * e * (3 - 2 * e)) + Math.sin(u * Math.PI * (typ === 'semi' ? 4 : 2)) * 0.1 * H * Math.sin(u * Math.PI), a - u * (a + L / 2 - 0.1)]; };
            for (let i = 0; i < n; i++) { const p = at(i / n), q = at((i + 1) / n), l = Math.hypot(q[1] - p[1], q[2] - p[2]) + 0.04, t = Math.atan2(q[1] - p[1], p[2] - q[2]); k.box('solid', i % 2 ? red : '#ff6a5c', w, 0.07, l, 0, (p[1] + q[1]) / 2 - 0.035, (p[2] + q[2]) / 2, 0, t); both(s => k.box('solid', yellow, 0.09, 0.3, l, s * w / 2, (p[1] + q[1]) / 2 - 0.04, (p[2] + q[2]) / 2, 0, t)); }
            k.box('solid', wood, w + 0.2, 0.1, 0.7, 0, H - 0.05, a + 0.32); both(q => { for (const z of [a + 0.02, a + 0.62]) k.box('solid', blue, 0.12, H + (z > a + 0.3 ? 0.75 : 0.75), 0.12, q * (w / 2 + 0.06), 0, z); k.box('solid', blue, 0.1, 0.09, 0.7, q * (w / 2 + 0.06), H + 0.68, a + 0.32); rod(k, green, [q * w * 0.42, 0, L / 2 - 0.06], [q * w * 0.42, H + 0.45, a + 0.7], 0.06, 6); }); const m = Math.round(H / 0.33); for (let i = 1; i < m; i++) { const u = i / m; k.tube('solid', white, 0.045, w * 0.84, 0, u * H, L / 2 - 0.06 + (a + 0.7 - L / 2 + 0.06) * (u * H / (H + 0.45)), 'x', 5); }
            for (const u of typ === 'semi' ? [0.3, 0.55, 0.8] : [0.35]) { const p = at(u); both(q => k.box('solid', blue, 0.1, p[1], 0.1, q * w * 0.42, 0, p[2])); } pennant(k, w / 2 + 0.06, H + 0.7, a + 0.62, 0.42 * pick(typ, 1, 1, 0.7), green);
        }),
        lite([0.7, 1.0, 1.0], main([1, 0.98, 0.57], (k, typ) => { // prolézačka: domeček na nohách, síť, tunel
            const twr = (z, roof, wall) => { both(q => both(e => k.box('solid', '#5a4b94', 0.15, 2.4, 0.15, q * 0.85, 0, z + e * 0.72))); k.box('solid', wood, 1.85, 0.12, 1.6, 0, 1.15, z).add('solid', roof, new k.T.ConeGeometry(1.5, 0.95, 4), 0, 2.85, z, 0, Math.PI / 4); both(q => { k.box('solid', wall, 0.08, 0.6, 1.3, q * 0.86, 1.27, z).tube('solid', '#1b1238', 0.2, 0.1, q * 0.87, 1.58, z, 'x', 12); }); egg(k, yellow, 0, 3.34, z, 0.13, 0.13, 0.13, 7); };
            twr(1.5, red, yellow); twr(-1.5, blue, green); const g = new k.T.CylinderGeometry(0.56, 0.56, 1.5, 14, 1, true); k.add('solid', orange, g, 0, 1.78, 0, Math.PI / 2).tube('solid', '#1b1238', 0.5, 1.46, 0, 1.78, 0, 'z', 12); both(e => ring(k, white, 0.56, 0.06, 0, 1.78, e * 0.66, 'z', 14));
            both(q => { for (let i = 0; i < 5; i++) rod(k, white, [q * 0.9, 0.05, -0.62 + i * 0.31], [q * 0.62, 1.4, -0.5 + i * 0.25], 0.025, 3); for (let i = 1; i < 5; i++) k.box('solid', white, 0.045, 0.045, 1.24 - i * 0.05, q * (0.9 - i * 0.055), i * 0.28, 0); for (let i = 0; i < 4; i++) { k.tube('solid', i % 2 ? red : yellow, 0.05, 1.45, q * 0.85, 0.22 + i * 0.24, 1.5, 'z', 5).tube('solid', i % 2 ? green : pink, 0.05, 1.45, q * 0.85, 0.22 + i * 0.24, -1.5, 'z', 5); } });
        }, k => { for (const [z, c] of [[4.1, green], [-4.1, violet]]) for (let j = 0; j < 3; j++) k.add('solid', [c, white][j % 2], new k.T.TorusGeometry(0.85, 0.12, 4, 9, Math.PI), 0, 0.05, z + (j - 1) * 0.55); })),
        lite([1.0, 1.0, 1.0], main([1, 0.96, 0.57], (k, typ) => { // houpačky
            const L = typ === 'semi' ? 8.6 : 4.7, n = typ === 'semi' ? 5 : 3; k.tube('solid', yellow, 0.09, L, 0, 2.8, 0, 'z', 10); const legs = typ === 'semi' ? [-1, 0, 1] : [-1, 1]; for (const e of legs) both(q => { rod(k, e ? blue : violet, [q * 1.08, 0.05, e * (L / 2 - 0.12)], [0, 2.8, e * (L / 2 - 0.12)], 0.085, 7); }); for (const e of legs) k.box('solid', frame, 2.4, 0.1, 0.3, 0, 0, e * (L / 2 - 0.12)).box('solid', white, 1.0, 0.08, 0.08, 0, 1.4, e * (L / 2 - 0.12));
            const seats = typ === 'semi' ? [-3.1, -1.7, 1.7, 3.1] : [-1.2, 0, 1.2]; seats.forEach((z, i) => { const c = CANDY[(i * 3) % 8]; if (i % 3 === 1) { const g = new k.T.TorusGeometry(0.42, 0.15, 7, 14); g.rotateX(Math.PI / 2); k.add('solid', dark, g, 0, 0.75, z); for (let j = 0; j < 3; j++) { const a = j * 2.094; rod(k, steel, [Math.cos(a) * 0.42, 0.8, z + Math.sin(a) * 0.42], [0, 2.75, z], 0.022, 3); } } else { k.box('solid', c, 0.36, 0.09, 0.8, 0, 0.7, z).box('solid', c, 0.07, 0.4, 0.8, -0.16, 0.74, z); both(q => rod(k, steel, [0, 0.72, z + q * 0.36], [0, 2.75, z + q * 0.36], 0.022, 3)); } });
        }, k => both(e => put(k, 0, 0, e * 4.95, k => { k.cyl('solid', plank, 0.4, 0.45, 0.12, 0, 0, 0, 10); for (let i = 0; i < 4; i++) k.cyl('solid', steel, 0.2, 0.2, 0.05, 0, 0.14 + i * 0.1, 0, 8); egg(k, e > 0 ? red : green, 0, 0.8, 0, 0.3, 0.32, 0.45, 10); k.box('solid', white, 0.4, 0.08, 0.3, 0, 1.08, -0.08); both(q => { k.tube('solid', yellow, 0.05, 0.3, q * 0.25, 1.02, 0.25, 'x', 5); egg(k, '#1b1238', q * 0.17, 0.9, 0.36, 0.05, 0.06, 0.05); }); }, 1.15)))),
        lite([0.9, 1.0, 1.0], (k, typ) => { // písek, kyblík, hrad
            const L = pick(typ, 10.8, 5.3, 2.9), w = pick(typ, 2.3, 2.3, 1.7), h = pick(typ, 0.7, 0.62, 0.36), s = pick(typ, 1.3, 1.18, 0.68), gold = '#f2cf7d', dim = '#e2b95f'; both(q => k.box('solid', q > 0 ? blue : blue, 0.1, h, L, q * w / 2, 0, 0)); both(e => k.box('solid', red, w + 0.1, h, 0.1, 0, 0, e * L / 2)); k.box('solid', gold, w - 0.08, h - 0.08, L - 0.08, 0, 0, 0); both(q => { for (let i = 0; i < Math.round(L); i += 2) egg(k, yellow, q * (w / 2 + 0.05), h * 0.5, i - Math.round(L) / 2 + 1, 0.04, h * 0.28, h * 0.28, 7); });
            const heap = (z, r, t) => { k.add('solid', gold, new k.T.ConeGeometry(r, t, 9), 0, h - 0.1 + t / 2, z).add('solid', dim, new k.T.ConeGeometry(r * 0.62, t * 0.7, 7), r * 0.3, h - 0.1 + t * 0.35, z + r * 0.4); };
            const castle = z => put(k, 0, h - 0.1, z, k => { k.box('solid', gold, 1.1, 0.5, 1.1, 0, 0, 0); both(q => both(e => { k.cyl('solid', dim, 0.24, 0.29, 0.85, q * 0.55, 0, e * 0.55, 9).add('solid', gold, new k.T.ConeGeometry(0.31, 0.36, 9), q * 0.55, 1.03, e * 0.55); })); k.cyl('solid', gold, 0.3, 0.36, 1.2, 0, 0, 0, 10).cyl('solid', dim, 0.36, 0.36, 0.12, 0, 1.14, 0, 10); both(q => k.box('solid', '#7a5a2a', 0.06, 0.34, 0.3, q * 0.55, 0.02, 0)); pennant(k, 0, 1.2, 0, 0.6, red); }, s);
            const bucket = (x, z, c) => put(k, x, h - 0.12, z, k => { k.cyl('solid', c, 0.42, 0.3, 0.7, 0, 0, 0, 12).cyl('solid', white, 0.45, 0.45, 0.08, 0, 0.66, 0, 12).cyl('solid', gold, 0.38, 0.38, 0.05, 0, 0.72, 0, 10); k.add('solid', white, new k.T.TorusGeometry(0.42, 0.03, 4, 12, Math.PI), 0, 0.72, 0, 0, 0.8, 0); }, s);
            const spade = (x, z, c) => put(k, x, h - 0.05, z, k => { rod(k, wood, [0, 0.2, 0], [0.12, 1.3, -0.12], 0.045, 6); k.box('solid', c, 0.32, 0.5, 0.06, 0, -0.1, 0, 0, -0.1, -0.1).box('solid', c, 0.3, 0.08, 0.08, 0.12, 1.28, -0.12); }, s);
            if (typ === 'semi') { castle(0.2); heap(3.6, 1.0, 1.35); heap(-4.0, 1.0, 1.1); bucket(0.45, 1.9, red); bucket(-0.4, -1.8, green); spade(-0.5, 2.2, blue); spade(0.5, -2.4, violet); } else if (typ === 'solo') { castle(1.1); heap(-1.6, 0.95, 1.2); bucket(0.5, -0.45, red); spade(-0.5, -0.5, violet); } else { castle(0.6); bucket(0.3, -0.45, red); spade(-0.35, -0.55, violet); heap(-1.0, 0.42, 0.45); }
        })
    ];

    // --- Plošiny ---
    function boards(k, w, l, y, z) { k.box('solid', wood, w - 0.1, 0.08, l, 0, y - 0.08, z); for (let i = 1; i < 6; i++) k.box('solid', plank, 0.03, 0.015, l - 0.05, (i / 6 - 0.5) * (w - 0.1), y, z); both(s => { k.box('solid', orange, 0.09, 0.17, l + 0.06, s * (w / 2 - 0.04), y - 0.17, z); for (let q = -l / 2 + 0.5; q < l / 2; q += 1.55) k.box('neon', '#ffb020', 0.04, 0.07, 0.15, s * (w / 2 + 0.01), y - 0.12, z + q); }); }
    function wide(k, y, z) { for (let i = 0; i < 8; i++) k.box('solid', i % 2 ? white : '#d6231c', 0.29, 0.24, 0.05, -1.015 + i * 0.29, y, z); } // výstražná deska
    function board(k, w, y, z, h) { k.box('solid', orange, w, 0.1, 0.09, 0, y + h - 0.1, z).box('solid', steel, w - 0.16, h * 0.5, 0.05, 0, y, z); for (const x of [-0.5, -0.17, 0.17, 0.5]) k.box('solid', orange, 0.09, h, 0.09, x * (w - 0.1), y, z); }
    const FLOOR = {
        semi(k, d) {
            both(s => k.box('solid', frame, 0.16, 0.3, 11.2, s * 0.5, 0.78, d.z)); for (let z = -7.6; z < 3.3; z += 1.8) k.box('solid', frame, 2.3, 0.1, 0.1, 0, 0.98, z); k.box('solid', dark, 1.5, 0.08, 1.5, 0, 0.75, 2.6); boards(k, d.w, d.l, d.y, d.z);
            for (const z of [-4.2, -5.4, -6.6]) { both(s => k.tube('solid', '#15171f', 0.5, 0.48, s, 0.5, z, 'x', 16).tube('solid', '#d3d9e6', 0.28, 0.52, s, 0.5, z, 'x', 10).tube('solid', dark, 0.1, 0.58, s, 0.5, z, 'x', 8)); k.tube('solid', frame, 0.09, 1.6, 0, 0.5, z, 'x', 6); }
            both(s => { k.box('solid', steel, 0.15, 0.78, 0.15, s * 0.82, 0.16, 0.7).box('solid', dark, 0.36, 0.07, 0.36, s * 0.82, 0.1, 0.7); for (const y of [0.5, 0.78]) k.box('solid', steel, 0.05, 0.12, 3.5, s * 1.18, y, -1.7); k.box('neon', '#e0303f', 0.42, 0.17, 0.05, s * 0.98, 0.52, -8.03).box('neon', '#ff9f2e', 0.14, 0.17, 0.05, s * 0.66, 0.52, -8.03); });
            k.box('solid', dark, 2.46, 0.2, 0.12, 0, 0.5, -7.95); wide(k, 0.79, -8.03); board(k, 2.4, d.y, d.z + d.l / 2 + 0.02, 0.75);
        },
        solo(k, d) { both(s => k.box('solid', frame, 0.14, 0.2, d.l, s * 0.42, 0.92, d.z)); boards(k, d.w, d.l, d.y, d.z); wide(k, 0.86, d.z - d.l / 2 - 0.03); board(k, 2.4, d.y, d.z + d.l / 2 + 0.05, 0.75); },
        van(k, d) {
            both(s => { k.box('solid', dark, 0.07, 0.07, d.l, s * 0.86, d.y - 0.07, d.z); for (const q of [-0.42, 0, 0.42]) k.box('solid', dark, 0.09, 0.17, 0.14, s * 0.76, d.y - 0.22, d.z + q * d.l); });
            for (let i = 0; i < 6; i++) k.box('solid', i % 5 ? steel : dark, 1.76, 0.05, 0.1, 0, d.y - 0.05, d.z + (i / 5 - 0.5) * (d.l - 0.1));
        }
    };

    // Pryč se skříní nebo korbou sóla. Kabina, podvozek a kola zůstávají.
    function openSolo(k) {
        const tall = () => { for (const n in k.parts) { const p = k.parts[n].pos; for (let i = 0; i < p.length; i += 3) if (p[i + 2] < 1.2 && p[i + 1] > 1.15 && p[i + 1] < 1.3) return true; } return false; };
        const tipper = tall();
        for (const n in k.parts) {
            const p = k.parts[n], out = { pos: [], nor: [], col: [] };
            for (let i = 0; i < p.pos.length; i += 9) {
                const y = Math.min(p.pos[i + 1], p.pos[i + 4], p.pos[i + 7]), z = Math.max(p.pos[i + 2], p.pos[i + 5], p.pos[i + 8]), x = Math.max(Math.abs(p.pos[i]), Math.abs(p.pos[i + 3]), Math.abs(p.pos[i + 6]));
                if (y >= 0.94 && z <= 1.6 || tipper && (y >= 1.1 && z <= 1.8 && x < 0.2 || y >= 3.29 && z <= 1.96)) continue;
                for (const q of ['pos', 'nor', 'col']) for (let j = 0; j < 9; j++) out[q].push(p[q][i + j]);
            }
            k.parts[n] = out;
        }
    }
    // Nejvyšší bod auta v daném místě
    function topAt(k, x0, x1, z0, z1) { let y = 0; for (const n in k.parts) { const p = k.parts[n].pos; for (let i = 0; i < p.length; i += 3) if (p[i] >= x0 && p[i] <= x1 && p[i + 2] >= z0 && p[i + 2] <= z1) y = Math.max(y, p[i + 1]); } return y; }

    // Praporek konvoje. Stejný pro všechna auta, bod 0 je pata tyčky.
    window.addConvoyFlag = function (k, x, y, z, h = 1.25) {
        const T = k.T, g = new T.BufferGeometry(), a = [0, 0, 0], b = [0.03, -0.21, -0.98], c = [0, -0.44, 0]; // trojúhelník vlaje dozadu
        g.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...b], 3)); g.computeVertexNormals();
        k.cyl('solid', dark, 0.1, 0.12, 0.08, x, y - 0.02, z, 8).cyl('solid', white, 0.028, 0.034, h, x, y, z, 6).ball('solid', yellow, 0.065, x, y + h + 0.03, z).add('solid', orange, g, x, y + h - 0.05, z - 0.02);
    };

    const FLAG = { van: [0.86, 0.5], solo: [0.78, 2.5], semi: [0.8, 5.7] };
    const stock = BASE_BUILD.truck;
    BASE_BUILD.truck = function (k, v, part = 'cab') {
        const [kind, n, lead] = String(v.convoy || '').split(':'), load = !v.paint && CONVOY_DECK[v.type] && hasConvoyLoad(kind, n) && CONVOY_LOADS[kind][n];
        if (!load) return stock.call(this, k, v, part);
        const semi = v.type === 'semi', car = new BaseKit(k.T), d = { ...CONVOY_DECK[v.type] };
        if (part === 'cab') stock.call(this, car, v, part);
        if (v.type === 'van') d.y = topAt(car, -0.7, 0.7, -2.4, 0) + 0.2;
        if (part === 'cab' && lead === '1') { const [x, z] = FLAG[v.type], y = v.type === 'van' ? d.y : topAt(car, x - 0.2, x + 0.2, z - 0.3, z + 0.3); addConvoyFlag(car, x, y, z, Math.max(0.6, Math.min(1.25, 4.9 - y))); } // brána je vysoká 5,2 m
        if (v.type === 'solo') openSolo(car);
        if (semi ? part === 'trailer' : part === 'cab') { FLOOR[v.type](car, d); put(car, 0, d.y, d.z, q => load(q, v.type)); }
        // Hotové auto se přenese na místo, kde ho volající chce mít
        const at = k.base, N = new k.T.Matrix3().getNormalMatrix(at), t = new k.T.Vector3();
        for (const m in car.parts) {
            const p = car.parts[m], to = k.parts[m] = k.parts[m] || { pos: [], nor: [], col: [] };
            for (let i = 0; i < p.pos.length; i += 3) { t.fromArray(p.pos, i).applyMatrix4(at); to.pos.push(t.x, t.y, t.z); t.fromArray(p.nor, i).applyMatrix3(N).normalize(); to.nor.push(t.x, t.y, t.z); to.col.push(p.col[i], p.col[i + 1], p.col[i + 2]); }
        }
    };
})();
