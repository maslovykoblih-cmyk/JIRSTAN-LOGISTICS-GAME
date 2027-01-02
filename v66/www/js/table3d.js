// ============================================================
// STŮL S KRAJINOU: modely na 3D mapě
// Postaví jeden stůl (Evropa, Oceán, Amerika): pevninu, moře, silnice, mosty, města a vozy. Nic neví o hře ani o ovládání, to má map3d.js.
// Vozy, lodě a letadla jsou stejné modely jako na základně (BASE_BUILD v base3d.js a models3d.js).
// ============================================================

// lng, lat = výřez světa. k = kolik dílků stolu má jeden stupeň. s, car = velikost domků a vozů. sea = bez silnic a aut. home = kam se kamera dívá na začátku.
const MAP_TABLES = {
    eu: { n: 'Evropa', lng: [-10.5, 27.5], lat: [39.6, 58.4], k: 5, s: 1, car: 1, home: [11, 48.9, 1.75] },
    sea: { n: 'Oceán', lng: [-86, 17], lat: [21.5, 61], k: 1.55, s: 0.7, car: 0.8, sea: true, home: [-34, 41, 1.02] },
    us: { n: 'Amerika', lng: [-126, -65], lat: [23, 50.5], k: 3.1, s: 1.35, car: 1.25, home: [-92, 38.5, 1.12] }
};
Object.values(MAP_TABLES).forEach(r => {
    r.c = [(r.lng[0] + r.lng[1]) / 2, (r.lat[0] + r.lat[1]) / 2]; r.cos = Math.cos(r.c[1] * Math.PI / 180);
    r.w = (r.lng[1] - r.lng[0]) * r.cos * r.k; r.h = (r.lat[1] - r.lat[0]) * r.k;
    r.xz = ([lng, lat]) => [(lng - r.c[0]) * r.cos * r.k, (r.c[1] - lat) * r.k];
    r.has = ([lng, lat], m = 0) => lng > r.lng[0] + m && lng < r.lng[1] - m && lat > r.lat[0] + m && lat < r.lat[1] - m;
});

// [důležitost popisku, stavba]. Město, které tu není, dostane obyčejné domky.
const MAP_TOWNS = {
    'Jirstanov': [9, 'base'], 'Praha': [8, 'praha'], 'Paříž': [8, 'paris'], 'Londýn': [8, 'london'], 'Berlín': [7, 'berlin'], 'Řím': [7, 'rome'], 'Varšava': [7, 'big'], 'Hamburk': [7, 'port'], 'Madrid': [7, 'big'], 'Barcelona': [7, 'sagrada'],
    'Vídeň': [6, 'big'], 'Mnichov': [6, 'big'], 'Budapešť': [6, 'big'], 'Milán': [6, 'dom'], 'Kodaň': [6, 'port'], 'Amsterdam': [6, 'mill'], 'Brusel': [6, 'atomium'], 'Frankfurt': [6, 'ny'], 'Marseille': [6, 'port'], 'Bělehrad': [6, 'big'], 'Bukurešť': [6, 'big'],
    'Brno': [5, 'mid'], 'Bratislava': [5, 'mid'], 'Drážďany': [5, 'mid'], 'Krakov': [5, 'mid'], 'Gdaňsk': [5, 'port'], 'Rotterdam': [5, 'port'], 'Curych': [5, 'mid'], 'Lyon': [5, 'mid'], 'Záhřeb': [5, 'mid'], 'Ostrava': [4, 'mid'], 'Plzeň': [4, 'mid'], 'Košice': [4, 'mid'],
    'Olomouc': [3, 'small'], 'Liberec': [3, 'small'], 'Karlovy Vary': [3, 'small'], 'České Budějovice': [3, 'small'], 'Hradec Králové': [3, 'small'], 'Ústí nad Labem': [3, 'small'], 'Mladá Boleslav': [2, 'small'], 'Kolín': [2, 'small'],
    'New York': [9, 'ny'], 'Los Angeles': [8, 'big'], 'Chicago': [7, 'ny'], 'Miami': [7, 'port'], 'Toronto': [7, 'big']
};
function getMapTown(n) { return MAP_TOWNS[n] || [1, 'small']; }
// [délka, šířka, výška]
const MAP_HILLS = [[6.9, 45.9, 2], [7.8, 46.3, 1.9], [9.9, 46.6, 1.8], [11, 46.9, 1.3], [12.4, 47.05, 1.7], [13.5, 47, 1.4], [6.4, 44.8, 1.6], [14.5, 47.4, 1.1], [0, 42.7, 1.4], [1.2, 42.6, 1.4], [-1, 42.9, 1.1], [20, 49.15, 1.4], [19.3, 49.05, 1], [24.4, 45.55, 1.4], [25.3, 45.5, 1.2], [25, 47.4, 1], [12.9, 43.2, 0.9], [13.6, 42.4, 1.1], [18.7, 43.6, 1.1], [16.6, 44.4, 0.9], [20.3, 42.6, 1.2], [23.4, 42.1, 1.3], [13.4, 50.5, 0.45], [15.75, 50.8, 0.8], [12.9, 49.05, 0.6], [-4.2, 57, 0.9], [-3.1, 54.5, 0.5], [2.8, 45.2, 0.9], [-4.4, 43.1, 1], [-5.4, 40.4, 0.9], [7.5, 58.1, 1],
    [-106.5, 39.5, 2.2], [-105.8, 37.6, 1.9], [-107, 43, 1.9], [-110.5, 44.5, 2.1], [-113.5, 47.5, 2.1], [-111.5, 40.6, 1.9], [-115.5, 44.5, 1.7], [-118.5, 37, 2.2], [-120, 39, 1.8], [-121.8, 46, 1.9], [-121.6, 43.5, 1.6], [-108, 36, 1.2], [-112, 36.4, 1.1], [-114.5, 49.8, 2], [-80.5, 37.5, 1.1], [-82.5, 35.8, 1.2], [-78.5, 40.4, 0.9], [-73.5, 44, 1], [-71.5, 44, 0.9]];

const buildMapTable = (() => {
    const GROUND = 0.9, WATER = 0.34, PAL = { white: '#eef1f7', navy: '#1c2f63', gold: '#ffc21a', orange: '#ff8f3a', dark: '#262b45', roof: '#b5533c', cream: '#e9dfc8', steel: '#98a3bd' };
    const GREENS = ['#6fa86a', '#7ab173', '#67a067', '#82b878'], random = seed => () => ((seed = Math.imul(seed ^ seed >>> 15, 2246822519) + 3266489917 | 0) >>> 0) / 4294967296;

    // --- Obrysy států (lib/mapa.js) ---
    let states = null;
    function getStates() {
        if (states) return states;
        const { arcs, land } = window.JIRSTAN_MAPA, lines = arcs.map(a => { const p = []; for (let i = 0, x = 0, y = 0; i < a.length; i += 2) p.push([(x += a[i]) / 100, (y += a[i + 1]) / 100]); return p; });
        return states = land.map(poly => poly.map(ids => ids.flatMap(i => i < 0 ? lines[~i].slice().reverse() : lines[i])));
    }
    // Ořízne tvar na okraj stolu
    function clip(ring, r, m) {
        let p = ring;
        for (const [k, edge, s] of [[0, r.lng[0] - m, 1], [0, r.lng[1] + m, -1], [1, r.lat[0] - m, 1], [1, r.lat[1] + m, -1]]) {
            const out = [];
            for (let i = 0; i < p.length; i++) {
                const a = p[i], b = p[(i + 1) % p.length], ia = (a[k] - edge) * s >= 0, ib = (b[k] - edge) * s >= 0;
                if (ia) out.push(a);
                if (ia !== ib) { const t = (edge - a[k]) / (b[k] - a[k]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
            }
            p = out; if (!p.length) break;
        }
        return p;
    }
    const cut = (r, m) => getStates().map(poly => poly.map(g => clip(g, r, m)).filter(g => g.length > 2)).filter(p => p.length);

    // --- Malovaný povrch ---
    function paper(r, W) {
        const c = document.createElement('canvas'), S = W / r.w; c.width = W; c.height = Math.round(r.h * S);
        const g = c.getContext('2d', { willReadFrequently: W < 1000 }), X = p => { const [x, z] = r.xz(p); return [(x + r.w / 2) * S, (z + r.h / 2) * S]; };
        g.lineJoin = g.lineCap = 'round';
        return { c, g, S, X, line(p) { p.forEach((q, i) => { const [x, y] = X(q); i ? g.lineTo(x, y) : g.moveTo(x, y); }); } };
    }
    const shape = ({ g, line }, poly) => { g.beginPath(); poly.forEach(q => { line(q); g.closePath(); }); };
    const ownRoads = r => r.sea ? [] : mapRoutes.roads.filter(l => r.has(l.pts[0]) && r.has(l.pts[l.pts.length - 1]));

    function paintLand(r, W) {
        const P = paper(r, W), { c, g, S, line } = P, rnd = random(7), polys = cut(r, 1);
        g.fillStyle = GREENS[0]; g.fillRect(0, 0, c.width, c.height);
        polys.forEach((p, i) => { shape(P, p); g.fillStyle = GREENS[(i * 7 + p[0].length % 5) % 4]; g.fill('evenodd'); });
        const warm = g.createLinearGradient(0, 0, 0, c.height); warm.addColorStop(0, 'rgba(70,130,110,.35)'); warm.addColorStop(0.5, 'rgba(255,255,255,0)'); warm.addColorStop(1, 'rgba(236,196,110,.5)'); g.fillStyle = warm; g.fillRect(0, 0, c.width, c.height);
        for (let i = 0; i < 1400; i++) { const x = rnd() * c.width, y = rnd() * c.height, q = (0.4 + rnd() * 1.9) * S * r.s; g.fillStyle = i % 3 ? 'rgba(38,92,58,.055)' : 'rgba(240,226,150,.06)'; g.beginPath(); g.ellipse(x, y, q, q * (0.4 + rnd() * 0.5), rnd() * 3, 0, 7); g.fill(); }
        g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 0.1 * S; polys.forEach(p => { shape(P, p); g.stroke(); });
        for (const [w, color, dash] of [[0.62, '#d9d4c2'], [0.48, '#50566e'], [0.05, '#f3d98a', 1]]) { g.lineWidth = w * S; g.strokeStyle = color; g.setLineDash(dash ? [0.35 * S, 0.35 * S] : []); ownRoads(r).forEach(l => { g.beginPath(); line(l.pts); g.stroke(); }); }
        return c;
    }
    function paintSea(r) {
        const P = paper(r, 1024), { c, g, S } = P, polys = cut(r, 1);
        g.fillStyle = '#2b69b3'; g.fillRect(0, 0, c.width, c.height);
        for (const [w, a] of [[5, 0.1], [3.4, 0.14], [2, 0.22], [1, 0.35]]) { g.strokeStyle = `rgba(126,214,226,${a})`; g.lineWidth = w * r.s * S; polys.forEach(p => { shape(P, p); g.stroke(); }); }
        return c;
    }
    // Hrubá mapa: kde je souš a kde je volno na stromy
    function survey(r, towns) {
        const P = paper(r, 640), { c, g, S, X, line } = P;
        g.fillStyle = '#fff'; cut(r, 0).forEach(p => { shape(P, p); g.fill('evenodd'); });
        const land = g.getImageData(0, 0, c.width, c.height).data;
        g.strokeStyle = g.fillStyle = '#000'; g.lineWidth = 1.5 * S; ownRoads(r).forEach(l => { g.beginPath(); line(l.pts); g.stroke(); });
        towns.forEach(n => { const [x, y] = X(mapRoutes.at(n)); g.beginPath(); g.arc(x, y, 1.9 * r.s * S, 0, 7); g.fill(); });
        const free = g.getImageData(0, 0, c.width, c.height).data, look = d => (x, z) => { const a = (x + r.w / 2) * S | 0, b = (z + r.h / 2) * S | 0; return a >= 0 && b >= 0 && a < c.width && b < c.height && d[(b * c.width + a) * 4] > 128; };
        return { land: look(land), free: look(free) };
    }

    // --- Města ---
    function town(k, kind, seed) {
        const rnd = random(seed * 97 + 11), cone = (r, h, n) => new k.T.ConeGeometry(r, h, n), turn = Math.PI / 4;
        const house = (x, z, s) => { const h = 0.3 * s + rnd() * 0.14, w = 0.34 * s, a = rnd() < 0.5 ? 0 : Math.PI / 2; k.box('solid', rnd() < 0.5 ? PAL.white : PAL.cream, w, h, 0.46 * s, x, 0, z, a).add('solid', PAL.roof, cone(w * 0.82, 0.24 * s, 4), x, h + 0.12 * s, z, 0, turn + a); };
        const block = (x, z, h, w = 0.42) => { k.box('solid', [PAL.white, '#c9d2e4', PAL.cream, '#aab6d0'][rnd() * 4 | 0], w, h, w, x, 0, z); for (let f = 0.16; f < h - 0.1; f += 0.2) k.box('win', '#ffffff', w + 0.02, 0.075, w + 0.02, x, f, z); };
        const ring = (n, a0, a1, f) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rnd() * 0.5, d = a0 + rnd() * (a1 - a0); f(Math.cos(a) * d, Math.sin(a) * d * 0.8); } };
        const spire = (c, w, h, x, z, tip = 0.4) => k.box('solid', c, w, h, w, x, 0, z).add('solid', '#3b4a63', cone(w * 0.8, tip, 4), x, h + tip / 2, z, 0, turn);
        if (kind === 'base') { // věž a hala jako na 3D základně
            k.cyl('solid', '#474d66', 1.25, 1.35, 0.06, 0, 0, 0, 24);
            for (let i = 0; i < 7; i++) k.box('solid', i % 2 ? PAL.navy : PAL.white, 0.72, 0.26, 0.72, 0, 0.06 + i * 0.3, -0.25).box('win', '#ffffff', 0.74, 0.05, 0.74, 0, 0.31 + i * 0.3, -0.25);
            k.box('solid', PAL.gold, 0.8, 0.12, 0.8, 0, 2.16, -0.25).cyl('solid', PAL.white, 0.015, 0.03, 0.8, 0, 2.25, -0.25, 6).box('solid', PAL.white, 1.05, 0.42, 0.6, 0.1, 0.06, 0.55);
            for (let i = 0; i < 3; i++) k.box('solid', PAL.orange, 0.24, 0.28, 0.04, -0.22 + i * 0.32, 0.06, 0.86);
            return;
        }
        if (kind === 'small') { ring(5, 0.22, 0.62, (a, b) => house(a, b, 0.8)); return spire(PAL.white, 0.16, 0.55, 0, 0, 0.36); }
        if (kind === 'mid') { ring(8, 0.45, 1, (a, b) => house(a, b, 0.85)); block(0, 0, 0.95, 0.36); return block(0.4, 0.12, 0.7, 0.3); }
        ring(11, 0.8, 1.35, (a, b) => house(a, b, 0.9));
        if (kind === 'ny') { for (let i = 0; i < 9; i++) block((i % 3 - 1) * 0.5, ((i / 3 | 0) - 1) * 0.46, 1 + rnd() * 1.9, 0.34); return k.cyl('solid', PAL.steel, 0.01, 0.05, 0.7, 0, 2.7, 0, 6); }
        if (kind === 'praha') { k.box('solid', PAL.cream, 1.05, 0.34, 0.42, 0, 0, 0); for (const [x, h] of [[-0.4, 0.8], [-0.14, 1.1], [0.14, 1.1], [0.42, 0.8]]) k.box('solid', '#d9c9a4', 0.15, h, 0.15, x, 0, 0).add('solid', '#3f6d5f', cone(0.13, 0.5, 4), x, h + 0.25, 0, 0, turn); block(0.55, 0.55, 0.8, 0.3); return block(-0.6, 0.5, 0.7, 0.3); }
        if (kind === 'paris') { for (const a of [-1, 1]) for (const b of [-1, 1]) k.box('solid', '#8a6f52', 0.09, 0.75, 0.09, a * 0.24, 0, b * 0.24, 0, b * -0.24, a * 0.24); k.box('solid', '#8a6f52', 0.5, 0.07, 0.5, 0, 0.66, 0).add('solid', '#8a6f52', cone(0.2, 1.9, 4), 0, 1.65, 0, 0, turn); block(0.75, 0.4, 0.6, 0.34); return block(-0.7, -0.3, 0.6, 0.34); }
        if (kind === 'london') { k.box('solid', PAL.white, 0.29, 0.24, 0.29, 0, 1.2, 0); spire('#d8c08a', 0.26, 1.5, 0, 0, 0.5); k.box('solid', '#d8c08a', 0.9, 0.3, 0.3, -0.55, 0, 0).add('solid', PAL.white, new k.T.TorusGeometry(0.42, 0.035, 6, 20), 0.72, 0.48, 0.25, 0, 0.5); return block(0.3, -0.5, 1, 0.3); }
        if (kind === 'berlin') { k.cyl('solid', PAL.white, 0.05, 0.1, 1.7, 0, 0, 0, 10).ball('solid', PAL.steel, 0.2, 0, 1.75, 0).cyl('solid', '#d6413a', 0.015, 0.03, 0.7, 0, 1.9, 0, 6); block(0.5, 0.15, 0.8, 0.36); return block(-0.5, -0.1, 0.95, 0.36); }
        if (kind === 'rome') { k.add('solid', '#d9b98a', new k.T.CylinderGeometry(0.5, 0.54, 0.42, 18, 1, true), 0, 0.21, 0).cyl('solid', '#c39b68', 0.54, 0.54, 0.02, 0, 0, 0, 18).add('solid', '#c39b68', new k.T.CylinderGeometry(0.36, 0.36, 0.3, 18, 1, true), 0, 0.15, 0); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; k.box('solid', '#6b5236', 0.09, 0.16, 0.04, Math.sin(a) * 0.53, 0.1, Math.cos(a) * 0.53, a); } return; }
        if (kind === 'sagrada') { for (const [x, z, h] of [[-0.24, -0.16, 1.2], [0.24, -0.16, 1.2], [-0.12, 0.16, 1.5], [0.12, 0.16, 1.5]]) k.cyl('solid', '#cfa877', 0.03, 0.1, h, x, 0, z, 8).ball('solid', PAL.gold, 0.05, x, h, z); k.box('solid', '#d9b98a', 0.7, 0.42, 0.5, 0, 0, 0); block(0.75, 0.2, 0.6, 0.32); return block(-0.75, -0.1, 0.7, 0.32); }
        if (kind === 'dom') { k.box('solid', PAL.white, 0.8, 0.5, 0.5, 0, 0, 0); for (let i = 0; i < 5; i++) spire(PAL.white, 0.08, 0.75 + (2 - Math.abs(i - 2)) * 0.14, -0.36 + i * 0.18, 0.24, 0.3); block(0.8, 0.1, 1.2, 0.32); return block(-0.75, -0.2, 0.9, 0.32); }
        if (kind === 'mill') { for (let i = 0; i < 5; i++) { const h = 0.46 + rnd() * 0.22; k.box('solid', ['#b5533c', '#7a4a3a', PAL.cream, '#8d5a44', '#d8b27a'][i], 0.2, h, 0.3, -0.5 + i * 0.22, 0, -0.3).add('solid', '#3b4a63', cone(0.16, 0.2, 4), -0.5 + i * 0.22, h + 0.1, -0.3, 0, turn); } k.cyl('solid', PAL.cream, 0.13, 0.24, 0.8, 0.25, 0, 0.35, 8).add('solid', '#7a4a3a', cone(0.17, 0.2, 8), 0.25, 0.9, 0.35); for (let i = 0; i < 2; i++) k.box('solid', '#f4f6fa', 0.08, 1.1, 0.03, 0.25, 0.25, 0.55, 0, 0, turn + i * Math.PI / 2); return; }
        if (kind === 'atomium') { const p = [[0, 0.85, 0], [0, 1.25, 0], [0, 0.45, 0], [-0.34, 1.02, 0.2], [0.34, 1.02, 0.2], [-0.34, 0.66, -0.2], [0.34, 0.66, -0.2], [0, 0.72, 0.36], [0, 1, -0.36]]; p.forEach(([x, y, z]) => k.ball('solid', '#c7d0e2', 0.13, x, y, z)); k.cyl('solid', PAL.steel, 0.03, 0.03, 1.25, 0, 0, 0, 6).box('solid', PAL.steel, 0.76, 0.03, 0.03, 0, 1, 0.2).box('solid', PAL.steel, 0.76, 0.03, 0.03, 0, 0.65, -0.2); block(0.75, 0.3, 0.7, 0.32); return block(-0.8, 0.2, 0.8, 0.32); }
        if (kind === 'port') { for (const x of [-0.5, 0.35]) k.box('solid', PAL.orange, 0.07, 1.15, 0.07, x - 0.15, 0, -0.1).box('solid', PAL.orange, 0.07, 1.15, 0.07, x + 0.15, 0, -0.1).box('solid', PAL.orange, 0.38, 0.08, 1.3, x, 1.1, -0.3); for (let i = 0; i < 8; i++) k.box('solid', ['#c8452f', '#2f66b8', '#e0a21c', '#2f8f6b'][i % 4], 0.3, 0.15, 0.15, -0.5 + (i % 4) * 0.34, i > 3 ? 0.15 : 0, 0.45); return block(0.1, 0.8, 0.7, 0.3); }
        for (const [x, z, h] of [[0, 0, 1.5], [0.5, 0.15, 1], [-0.5, 0.1, 1.15], [0.1, 0.5, 0.8], [-0.1, -0.5, 0.9]]) block(x, z, h, 0.36);
    }
    const merge = (T, parts) => { // díly jednoho vozu v jedné síti, na stole je drobný a šetří se tím telefon
        const list = Object.values(parts), g = new T.BufferGeometry();
        for (const [to, from] of [['position', 'pos'], ['normal', 'nor'], ['color', 'col']]) { const all = new Float32Array(list.reduce((n, p) => n + p[from].length, 0)); let o = 0; list.forEach(p => { all.set(p[from], o); o += p[from].length; }); g.setAttribute(to, new T.BufferAttribute(all, 3)); }
        return g;
    };

    const table = function (T, name, { phone = false } = {}) {
        const r = MAP_TABLES[name], scene = new T.Scene(), rnd = random(5), trash = [], keep = o => { trash.push(o); return o; };
        const mats = { solid: new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }), town: new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }), win: new T.MeshLambertMaterial({ color: '#6f93c4', emissive: '#ffcf87', emissiveIntensity: 0 }) };
        const seasons = createSeasonPaint(T, { lat: r.c[1], k: r.k }); seasons.paint(mats.town, 'solid');
        const tex = c => { const t = keep(new T.CanvasTexture(c)); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
        const build = (parts, cast = true) => { const g = new T.Group(); for (const k in parts) { const m = new T.Mesh(parts[k], mats[k] || mats.solid); m.castShadow = m.receiveShadow = cast; g.add(m); } scene.add(g); return g; };
        const names = Object.keys(CITIES).filter(n => r.has(mapRoutes.at(n)) && (!r.sea || (getMapTown(n)[0] > 5 && (CITIES[n].isPort || CITIES[n].isAirport))));

        // Pevnina
        const shapes = cut(r, 0).map(([o, ...holes]) => { const flat = p => { const [x, z] = r.xz(p); return new T.Vector2(x, -z); }, s = new T.Shape(o.map(flat)); s.holes = holes.map(h => new T.Path(h.map(flat))); return s; });
        const geo = new T.ExtrudeGeometry(shapes, { depth: GROUND, bevelEnabled: false }), P = geo.attributes.position, U = geo.attributes.uv;
        for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / r.w + 0.5, P.getY(i) / r.h + 0.5);
        geo.rotateX(-Math.PI / 2);
        const ground = new T.Mesh(geo, [seasons.paint(new T.MeshLambertMaterial({ map: tex(paintLand(r, phone || r.sea ? 2048 : 3584)) }), 'land'), new T.MeshLambertMaterial({ color: '#c9b48a' })]);
        ground.castShadow = ground.receiveShadow = true; scene.add(ground);
        const water = new T.Mesh(new T.PlaneGeometry(r.w, r.h).rotateX(-Math.PI / 2), new T.MeshPhongMaterial({ map: tex(paintSea(r)), shininess: 60, specular: '#33507a' }));
        water.position.y = WATER; water.receiveShadow = true; scene.add(water);

        const kit = new BaseKit(T), F = 1.3, map = survey(r, names);
        // Rám stolu
        for (const s of [-1, 1]) kit.box('solid', PAL.navy, r.w + F * 2, 1.9, F, 0, -0.9, s * (r.h + F) / 2).box('solid', PAL.navy, F, 1.9, r.h, s * (r.w + F) / 2, -0.9, 0).box('solid', PAL.gold, r.w + F * 2, 0.1, 0.2, 0, 1, s * (r.h / 2 + 0.25)).box('solid', PAL.gold, 0.2, 0.1, r.h, s * (r.w / 2 + 0.25), 1, 0);
        kit.box('solid', PAL.dark, r.w + F * 2, 0.3, r.h + F * 2, 0, -1.1, 0);
        // Mosty tam, kde silnice vede přes vodu
        let bridges = 0;
        ownRoads(r).forEach(l => {
            const n = Math.ceil(l.len * r.k / 0.55), pts = [];
            for (let i = 0; i <= n; i++) pts.push(r.xz(mapRoutes.spot(l, l.len * i / n)));
            const wet = pts.map(p => !map.land(...p)); let run = 0;
            for (let i = 1; i < pts.length; i++) {
                if (!(wet[i] || wet[i - 1] || wet[i + 1] || wet[i - 2])) { run = 0; continue; }
                const [a, b] = [pts[i - 1], pts[i]], len = Math.hypot(b[0] - a[0], b[1] - a[1]), dir = Math.atan2(b[0] - a[0], b[1] - a[1]), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; run++; bridges++;
                kit.at(x, 0, z, dir).box('solid', '#50566e', 0.6, 0.1, len + 0.08, 0, GROUND - 0.09, 0);
                for (const s of [-1, 1]) kit.box('solid', PAL.white, 0.05, 0.12, len + 0.08, s * 0.31, GROUND - 0.03, 0);
                if (run % 4 === 2 && wet[i]) kit.box('solid', PAL.steel, 0.5, GROUND - 0.05, 0.14, 0, 0, 0);
                kit.at();
            }
        });
        // Města a hory: v zimě na nich leží sníh
        const up = new BaseKit(T); names.forEach((n, i) => { const [x, z] = r.xz(mapRoutes.at(n)); up.base.makeScale(r.s, r.s, r.s).setPosition(x, GROUND, z); town(up, getMapTown(n)[1], i + 1); }); up.at();
        MAP_HILLS.forEach(([lng, lat, h]) => {
            if (!r.has([lng, lat], 0.4)) return;
            const [x, z] = r.xz([lng, lat]), H = h * r.s;
            for (let i = 0; i < 4; i++) { const a = i * 1.9 + lng, d = i ? (0.5 + rnd() * 0.8 * h) * r.s : 0, s = H * (i ? 0.45 + rnd() * 0.35 : 1), px = x + Math.cos(a) * d * 1.3, pz = z + Math.sin(a) * d; if (!map.land(px, pz)) continue; up.add('solid', '#7f8aa0', new T.ConeGeometry(s * 0.92, s * 1.6, 6), px, GROUND + s * 0.8, pz, 0, a); if (s > 0.8 * r.s) up.add('solid', '#f6f8fc', new T.ConeGeometry(s * 0.38, s * 0.64, 6), px, GROUND + s * 1.285, pz, 0, a); }
        });
        build(kit.geometry()); { const { solid, ...rest } = up.geometry(); build({ town: solid, ...rest }); }
        // Lesy
        const spots = [], want = phone ? 650 : 1500;
        for (let i = 0; i < 26000 && spots.length < want; i++) { const x = (rnd() - 0.5) * r.w, z = (rnd() - 0.5) * r.h, wood = Math.sin(x * 0.31 + 1) + Math.cos(z * 0.37 + x * 0.1) + rnd() * 1.6; if (wood > 0.9 && map.free(x, z)) spots.push([x, z, (0.7 + rnd() * 0.6) * r.s]); }
        const tree = new T.InstancedMesh(new T.ConeGeometry(0.24, 0.78, 6).translate(0, 0.42, 0), new T.MeshLambertMaterial({ color: '#ffffff', flatShading: true }), spots.length), o = new T.Object3D(), tint = new T.Color();
        spots.forEach(([x, z, s], i) => { o.position.set(x, GROUND, z); o.scale.setScalar(s); o.updateMatrix(); tree.setMatrixAt(i, o.matrix); tree.setColorAt(i, tint.set('#4b8f58')); });
        tree.castShadow = !phone; tree.receiveShadow = true; scene.add(tree); keep(tree);
        // Mraky
        const clouds = [], fluff = new T.MeshLambertMaterial({ color: '#ffffff', flatShading: true, transparent: true, opacity: 0.8 }), puff = new T.IcosahedronGeometry(1, 1);
        for (let i = 0; i < 6; i++) { const c = new T.Group(); for (let j = 0; j < 4; j++) { const b = new T.Mesh(puff, fluff), s = (0.9 + rnd() * 0.8) * r.s; b.position.set((j * 1.3 - 2) * r.s, rnd() * 0.3, rnd() * 0.9 * r.s); b.scale.set(s, s * 0.5, s); c.add(b); } c.position.set((rnd() - 0.5) * r.w * 0.94, 11 + rnd() * 2.5, (rnd() - 0.5) * r.h); clouds.push(c); scene.add(c); }

        // Světla
        const hemi = new T.HemisphereLight('#e6efff', '#7a7891', 1.75), sun = new T.DirectionalLight('#fff3df', 2.7), half = Math.max(r.w, r.h) * 0.62, size = phone ? 1024 : 2048;
        sun.position.set(-34, 60, 30); sun.castShadow = true; sun.shadow.mapSize.set(size, size); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far: 170 }); scene.add(hemi, sun);
        const glow = document.createElement('canvas'); glow.width = glow.height = 64; { const g = glow.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,205,130,1)'); q.addColorStop(0.45, 'rgba(255,190,105,.38)'); q.addColorStop(1, 'rgba(255,180,90,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }
        const shine = new T.MeshBasicMaterial({ map: tex(glow), transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0 }), disc = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), lamps = new T.Group(); lamps.visible = false; scene.add(lamps);
        names.forEach(n => { const m = new T.Mesh(disc, shine), [x, z] = r.xz(mapRoutes.at(n)), s = (getMapTown(n)[0] > 5 ? 5.4 : 3.4) * r.s; m.position.set(x, GROUND + 0.06, z); m.scale.set(s, 1, s); lamps.add(m); });
        // Listí na mapě: severní lesy zasněží, na jihu zůstanou zelené i v zimě
        const WOODS = { spring: ['#4b8f58', '#63a85c', '#7dbb62', '#f0b3cd'], summer: ['#3f7f52', '#4b8f58', '#356f4c', '#5a9a5c'], autumn: ['#c9772d', '#dda13c', '#a9482f', '#6f8a45'], winter: ['#dfe8f2', '#c4d3d8', '#e9f0f8', '#aac0bd'] }, other = new T.Color();
        function season(look) {
            if (!seasons.set(look)) return false;
            const at = (id, i, z) => id === 'winter' && r.c[1] - z / r.k < 43.5 ? WOODS.summer[i % 4] : WOODS[id][id === 'spring' && i % 12 === 3 ? 3 : i % (id === 'spring' ? 3 : 4)];
            spots.forEach(([, z], i) => tree.setColorAt(i, tint.set(at(look.from, i, z)).lerp(other.set(at(look.to, i, z)), look.t))); tree.instanceColor.needsUpdate = true; return true;
        }
        // Překladiště (prekladiste3d.js): list = [{ mesto, stupen }]. Sníh a světla v oknech dostanou jako domy, stromy pod halou zmizí.
        const halls = { g: null, at: {} };
        function depots(list) {
            if (halls.g) { scene.remove(halls.g); halls.g.traverse(m => m.geometry && m.geometry.dispose()); halls.g = null; } halls.at = {}; const kd = new BaseKit(T);
            list.forEach(({ mesto, stupen }) => {
                if (!names.includes(mesto)) return; const [x, z] = r.xz(mapRoutes.at(mesto)), p = depotMisto(r, mesto, map.land, Object.values(halls.at).map(h => [h.x, h.z])), X = x + p[0], Z = z + p[1];
                kd.base.makeScale(r.s, r.s, r.s).setPosition(X, GROUND, Z); DEPOT_BUILD[stupen](kd); halls.at[mesto] = new T.Vector3(X, GROUND + 0.9 * r.s, Z);
            });
            if (list.length) { const { solid, ...rest } = kd.geometry(); if (solid) halls.g = build({ town: solid, ...rest }); }
            const away = ([x, z]) => Object.values(halls.at).some(h => Math.abs(h.x - x) < 1.25 * r.s && z > h.z - 0.85 * r.s && z < h.z + 1.3 * r.s);
            spots.forEach((q, i) => { o.position.set(q[0], GROUND, q[1]); o.scale.setScalar(away(q) ? 0 : q[2]); o.updateMatrix(); tree.setMatrixAt(i, o.matrix); }); tree.instanceMatrix.needsUpdate = true;
        }
        const depotOf = n => halls.at[n] || null; // kam dát popisek a kam se klepe
        const mix = (a, b, t) => tint.set(a).lerp(new T.Color(b), t);
        function night(t) { // 0 den, 1 noc
            hemi.color.copy(mix('#e6efff', '#6f78d8', t)); hemi.groundColor.copy(mix('#7a7891', '#2c2a55', t)); hemi.intensity = 1.75 - 0.35 * t; sun.color.copy(mix('#fff3df', '#8fa4ff', t)); sun.intensity = 2.7 - 1.7 * t;
            lamps.visible = t > 0.05; shine.opacity = 0.8 * t; mats.win.color.copy(mix('#6f93c4', '#2a2f4d', t)); mats.win.emissiveIntensity = 1.5 * t; fluff.opacity = 0.8 - 0.5 * t;
        }

        // --- Vozy ---
        const forms = {}, UNIT = { van: 0.3, solo: 0.25, semi: 0.18, ship: 0.19, plane: 0.24 };
        function form(v) { // v = { kind, type, model, color, trailer, id }
            const key = v.kind === 'truck' ? [v.type, v.model, v.trailer, v.color, v.convoy].join('|') : [v.kind, baseHash(v.id) % 3, v.model].join('|');
            if (!forms[key]) { const k = new BaseKit(T); if (v.kind === 'ship') BASE_BUILD.ship(k, baseHash(v.id) % 3, false, v.model); else if (v.kind === 'plane') BASE_BUILD.plane(k, baseHash(v.id) % 3, v.model); else { BASE_BUILD.truck(k, v, 'cab'); if (v.trailer) BASE_BUILD.truck(k, v, 'trailer'); } forms[key] = merge(T, k.parts); }
            return forms[key];
        }
        function addCar(v) {
            const g = new T.Group(), m = new T.Mesh(form(v), mats.solid), beam = new T.Mesh(disc, shine), ship = v.kind === 'ship'; m.castShadow = m.receiveShadow = true; g.add(m);
            beam.position.set(0, ship ? 1 : 0.6, ship ? 0 : 13); beam.scale.set(9, 1, ship ? 28 : 16); beam.visible = false; if (v.kind !== 'plane') g.add(beam);
            g.rotation.order = 'YXZ'; scene.add(g);
            return { g, beam, unit: (UNIT[v.type] || UNIT[v.kind] || UNIT.semi) * r.car };
        }
        const dropCar = c => scene.remove(c.g);

        // Billboard s běžící kampaní u Jirstanova (cedule3d.js). x = getRunningPoster() nebo null
        let bill = null, billKey = '';
        function billboard(x, done) {
            const key = x && names.includes('Jirstanov') ? JSON.stringify(x) : ''; if (key === billKey) return false; billKey = key;
            if (bill) { scene.remove(bill); bill.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.map) { o.material.map.dispose(); o.material.dispose(); } }); bill = null; }
            if (!key) return true;
            const k = new BaseKit(T), [a, b] = r.xz(mapRoutes.at('Jirstanov')), s = 0.3 * r.s; SIGN_BUILD.billboard(k, 'win'); bill = build(k.geometry()); const p = posterBoard(T, posterFace(T, x, done)); bill.add(p);
            bill.position.set(a + CEDULE_SPOT.mapa[0] * r.s, GROUND, b + CEDULE_SPOT.mapa[1] * r.s); bill.scale.setScalar(s); return true;
        }
        scene.userData.billboard = billboard;

        // Trasa vybraného vozu
        const trail = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: PAL.gold, transparent: true, opacity: 0.85, side: T.DoubleSide })); trail.visible = false; scene.add(trail);
        function route(pts, sea) {
            trail.visible = !!pts; if (!pts) return;
            const pos = [], w = 0.16 * r.car, y = sea ? WATER + 0.1 : GROUND + 0.06; let a = null;
            pts.forEach(p => { if (!r.has(p, 0.1)) { a = null; return; } const b = r.xz(p); if (a) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L * w, nz = (b[0] - a[0]) / L * w; pos.push(a[0] + nx, y, a[1] + nz, b[0] + nx, y, b[1] + nz, a[0] - nx, y, a[1] - nz, b[0] + nx, y, b[1] + nz, b[0] - nx, y, b[1] - nz, a[0] - nx, y, a[1] - nz); } a = b; });
            trail.geometry.dispose(); trail.geometry = new T.BufferGeometry(); trail.geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        }
        const spotOf = n => { const [x, z] = r.xz(mapRoutes.at(n)), t = getMapTown(n); return new T.Vector3(x, GROUND + (t[1] === 'base' ? 2.7 : t[0] > 5 ? 2.1 : 1.1) * r.s, z); };
        const drift = dt => clouds.forEach((c, i) => { c.position.x += dt * (0.25 + i * 0.03) * r.s; if (c.position.x > r.w / 2 - 2) c.position.x = -r.w / 2 + 2; });
        function dispose() { scene.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material) [].concat(m.material).forEach(x => x.dispose()); }); Object.values(forms).forEach(g => g.dispose()); trash.forEach(t => t.dispose()); if (sun.shadow.map) sun.shadow.map.dispose(); }
        return { r, name, scene, names, night, season, depots, depotOf, addCar, dropCar, route, spotOf, drift, dispose, sun, GROUND, WATER, bridges };
    };
    table.town = town; // stavby měst si půjčuje i benzínka (pumpy3d.js)
    return table;
})();
