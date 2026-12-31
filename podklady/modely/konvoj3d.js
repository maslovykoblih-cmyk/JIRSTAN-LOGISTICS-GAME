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
    function egg(k, color, x, y, z, a, b, c, seg = 14, rx = 0, ry = 0, rz = 0, kind = 'solid') { const m = Math.max(a, b, c), n = Math.min(seg, 7), g = m < 0.12 ? new k.T.IcosahedronGeometry(1, 0) : m < 0.3 ? new k.T.SphereGeometry(1, n, 4) : new k.T.SphereGeometry(1, seg, Math.max(4, Math.round(seg * 0.5))); g.scale(a, b, c); k.add(kind, color, g, x, y, z, rx, ry, rz); }
    function ring(k, color, r, t, x, y, z, axis = 'x', seg = 24) { k.add('solid', color, new k.T.TorusGeometry(r, t, 4, seg), x, y, z, axis === 'y' ? Math.PI / 2 : 0, axis === 'x' ? Math.PI / 2 : 0); }
    // Tyčka mezi dvěma body
    function rod(k, color, a, b, r = 0.04, seg = 6) {
        const T = k.T, p = new T.Vector3(...a), q = new T.Vector3(...b), d = q.clone().sub(p), g = new T.CylinderGeometry(r, r, d.length(), seg, 1);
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
