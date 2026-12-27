// ============================================================
// OKOLÍ ZÁKLADNY: řeka pod hrází přístavu, most, protější břeh, maják a kopec s tunelem
// Je to jen krajina, nic v ní neurčuje pravidla. Silnice leží tam, kudy jezdí vozy (BASE_ROAD v traffic3d.js): y 0, osa z 23.4, auta mizí v tunelu na x 110.
// Staví se jednou se scénou (createGate3d). Barvy trávy, listí a sníh dodá roční období (season3d.js).
// ============================================================

const LAND_ROAD_Z = 23.4, LAND_PORTAL = 100, LAND_WATER = -3.5;
// Obrys protějšího břehu: x, z, poloměr zaoblení. Od přístavní hráze dokola, na konci zátoka s pláží.
const LAND_SHORE = [[73.5, -34, 3], [96, -38, 9], [120, -34, 11], [131, -16, 11], [131, 40, 11], [120, 53, 10], [98, 53, 7], [92, 46, 6], [87.6, 38, 9], [90, 30, 8], [87, 20, 9], [83, 15.6, 5], [73.5, 14.2, 0.5]];
const LAND_HILLS = [[118, 24, 12, 16, 19], [113, -9, 8, 12, 9.5], [118, 45, 7, 7, 6], [96, -27, 9, 7, 3.6]]; // střed x a z, šířka x a z, výška

const landSmooth = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
// Výška kopce. Nad tunelem je hlíny dost, před portálem a vedle silnice nic, ke krajům kopec klesá.
function getLandHeight(x, z) {
    const off = Math.abs(z - LAND_ROAD_Z); let h = LAND_HILLS.reduce((a, [cx, cz, sx, sz, top]) => a + top * Math.exp(-(((x - cx) / sx) ** 2) - ((z - cz) / sz) ** 2), 0);
    h *= landSmooth(131, 123, x) * landSmooth(53, 45, z) * landSmooth(-37, -28, z) * landSmooth(80, 92, x);
    const cut = LAND_PORTAL + 1.6; if (x < cut) h *= landSmooth(7.5, 17, off); else h = Math.max(h, 12 * landSmooth(19, 9, off) * landSmooth(130, 117, x));
    return h;
}
// Zaoblený mnohoúhelník z bodů [x, z, poloměr]
function landOutline(T, points) {
    const s = new T.Shape(), n = points.length, go = (p, q, r) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.min(r, d / 2) / d; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; };
    points.forEach((p, i) => { const a = go(p, points[(i + n - 1) % n], p[2]), b = go(p, points[(i + 1) % n], p[2]); i ? s.lineTo(...a) : s.moveTo(...a); s.quadraticCurveTo(p[0], p[1], ...b); }); s.closePath(); return s;
}

function buildBaseLand(X) {
    const { T, scene, outdoor, sign } = X, P = BASE_PAL, R = LAND_ROAD_Z, group = new T.Group(), tint = (a, b, t) => '#' + new T.Color(a).lerp(new T.Color(b), t).getHexString();
    const DEEP = '#2c2750', SEA = '#1f6f9e', SAND = '#e2cd9c', STONE = '#c9cfdd', ROCK = '#7b8099';
    const slab = (k, kind, color, shape, top, depth) => k.add(kind, color, new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 5 }), 0, top, 0, Math.PI / 2);
    // Trojúhelníky rovnou podle bodů [x, y, z]
    const faces = (k, kind, color, list) => { if (!list.length) return; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(list.flat(), 3)); g.computeVertexNormals(); k.add(kind, color, g, 0, 0, 0); };
    const quad = (a, b, c, d) => [a, b, c, a, c, d];
    // Pás mezi dvěma čarami stejně dlouhými, a je vlevo při pohledu po směru
    const ribbon = (a, b, ya, yb) => a.slice(1).flatMap((p, i) => quad([a[i].x, ya, a[i].y], [p.x, ya, p.y], [b[i + 1].x, yb, b[i + 1].y], [b[i].x, yb, b[i].y]));
    const pine = (k, x, y, z, s) => { k.cyl('solid', '#6b4b34', 0.16 * s, 0.22 * s, 0.9 * s, x, y - 0.2, z, 5); for (const [r, h, up] of [[1.25, 1.9, 0.6], [1, 1.7, 1.7], [0.7, 1.5, 2.7]]) k.rock('solid', up > 2 ? '#3f8a64' : '#357a59', r * s, h * s, x, y + up * s, z, 7); };

    // --- Řeka, břehy a hráz ---
    group.add(outdoor(X.make2(k => {
        const shore = landOutline(T, LAND_SHORE), line = shore.getPoints(5), river = landOutline(T, [[58, 13.6, 0.2], [90, 13.6, 0.2], [96, 34, 2], [97, 49, 2], [84, 50, 5], [66, 47, 6], [57, 41.5, 2]]);
        slab(k, 'solid', DEEP, shore, -0.5, 7); slab(k, 'grass', P.grass, shore, -0.13, 0.37);
        slab(k, 'bare', SEA, river, LAND_WATER, 0.5); slab(k, 'solid', DEEP, river, LAND_WATER - 0.5, 3.5);
        // Pláž: od trávy pozvolna pod hladinu
        const from = line.findIndex(p => p.x < 99 && p.y > 50), beach = line.slice(from).filter(p => p.x < 99 && p.x > 82.5 && p.y > 14.5), out = beach.map((p, i) => { const a = beach[Math.max(0, i - 1)], b = beach[Math.min(beach.length - 1, i + 1)], d = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = (b.y - a.y) / d, nz = -(b.x - a.x) / d, w = 0.6 + 4 * landSmooth(14, 20, p.y); return { dry: { x: p.x - nx * 1.7, y: p.y - nz * 1.7 }, wet: { x: p.x + nx * w, y: p.y + nz * w } }; });
        X.landBeach = { beach, out };
        // Hráz přístavu s přepady: voda z přístavu stéká do řeky
        k.box('solid', '#8d93a8', 15.2, 4.4, 0.9, 65.8, -4, 14.05); for (const x of [59, 63.6, 67.9, 72.4]) k.box('solid', STONE, 0.9, 4.9, 1.7, x, -4, 14.5);
        for (const x of [65.75, 70.15]) { k.box('bare', '#2f86b5', 3.4, 0.06, 1.2, x, 0.5, 13.75).box('bare', '#4f9fc9', 3.4, 4.05, 0.16, x, -3.55, 14.62); for (let i = 0; i < 6; i++) k.box('bare', i % 2 ? '#8cc8e4' : '#6cb3d8', 0.2, 3.5 - (i % 3) * 0.7, 0.06, x - 1.35 + i * 0.54, -3.5, 14.72); for (let i = 0; i < 5; i++) k.ball('bare', '#eefaff', 0.5 + (i % 2) * 0.16, x - 1.4 + i * 0.7, LAND_WATER, 15.25 + (i % 2) * 0.3); }
        for (let i = 0; i < 22; i++) k.box('bare', '#3a8fbf', 1.6 + i % 3, 0.03, 0.16, 63 + (i * 7.3) % 20, LAND_WATER + 0.02, 18 + (i * 5.1) % 27);
        // Náš břeh: kameny a stráň pod dvorem
        faces(k, 'grass', '#4a8a5e', quad([58.3, -0.45, 14.6], [61.6, LAND_WATER - 0.2, 14.6], [62.6, LAND_WATER - 0.2, 41.6], [57.6, -0.45, 40]).slice().reverse());
        for (const [z, d, r] of [[31, 0.4, 1.1], [32.4, 1.3, 0.6], [35.2, 0, 0.8], [38.6, 0.6, 1.3], [40, 1.8, 0.7], [16.4, 0.6, 0.8]]) k.rock('solid', d > 0.5 ? ROCK : '#8d92ab', r, r * 1.2, 62 + d, LAND_WATER - 0.15, z, 6);
    })));

    // --- Most: nízké kamenné oblouky pod vozovkou, nad ní ocelový oblouk se závěsy ---
    group.add(outdoor(X.make2(k => {
        k.box('bare', P.asphalt, 44, 0.9, 11.4, 79.6, -1, R); for (let x = 60; x < 100; x += 5) k.box('bare', '#dfe5f2', 2.4, 0.06, 0.25, x, -0.09, 22.8);
        // Dřevěná plošina mezi mostem a hrází, stojí na ní věci podle ročního období
        for (let i = 0; i < 8; i++) k.box('solid', i % 2 ? '#a5723f' : '#b27d48', 0.58, 0.2, 3.3, 58.45 + i * 0.6, -0.26, 15.85); for (const x of [58.6, 62.4]) for (const z of [14.9, 17]) k.cyl('solid', '#6b4b34', 0.16, 0.16, 4, x, -4.2, z, 7);
        for (const z of [17.9, 28.9]) { k.box('solid', '#d5dbe8', 44, 0.16, 0.2, 79.6, 0.95, z).box('solid', '#d5dbe8', 44, 0.35, 0.4, 79.6, -0.1, z).box('solid', '#d5dbe8', 44, 0.08, 0.1, 79.6, 0.45, z); for (let x = 58.5; x < 102; x += 3.6) k.box('solid', P.steel, 0.18, 1.05, 0.18, x, -0.1, z); }
        const spans = [[58.6, 66], [68, 78], [80, 89]], side = new T.Shape(); side.moveTo(57.8, -0.1); side.lineTo(90.5, -0.1); side.lineTo(90.5, -4); side.lineTo(89, -4);
        for (const [a, b] of [...spans].reverse()) { for (let i = 0; i <= 12; i++) { const t = i / 12, x = b + (a - b) * t; side.lineTo(x, -4 + 2.9 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2))); } } side.lineTo(57.8, -4); side.closePath();
        for (const z of [17.5, 28.9]) k.add('solid', STONE, new T.ExtrudeGeometry(side, { depth: 0.4, bevelEnabled: false }), 0, 0, z);
        for (const x of [67, 79]) k.box('solid', '#aab1c4', 2, 3.6, 12.6, x, -4.6, R).box('solid', STONE, 2.6, 0.58, 13.4, x, -4, R); // pilíře, hlava kousek nad hladinou
        const A = 61.5, B = 92.5, top = x => 7.4 * (1 - ((x - (A + B) / 2) / ((B - A) / 2)) ** 2), N = 16, W = '#f3f6fb';
        for (const z of [17.3, 29.5]) {
            for (let i = 0; i < N; i++) { const x = A + (B - A) * i / N, q = A + (B - A) * (i + 1) / N, d = Math.hypot(q - x, top(q) - top(x)); k.box('solid', W, d + 0.14, 0.52, 0.46, (x + q) / 2, (top(x) + top(q)) / 2 - 0.2, z, 0, 0, Math.atan2(top(q) - top(x), q - x)); if (i) k.cyl('solid', '#dbe2ee', 0.05, 0.05, top(x), x, 0, z, 5); }
            for (const x of [A, B]) k.box('solid', STONE, 1.8, 1.5, 1, x, -0.6, z);
        }
        for (const x of [73.1, 77, 80.9]) k.box('solid', W, 0.3, 0.34, 12.2, x, top(x) - 0.1, R); // příčky vysoko nad kamiony
        for (const [x, z, s] of [[63, 17.3, 1], [91, 29.5, -1], [95.4, 17.2, 1], [95.4, 29.6, -1]]) k.cyl('solid', P.dark, 0.1, 0.14, 5.6, x, 0, z, 6).box('solid', P.dark, 0.18, 0.16, 1.5, x, 5.6, z + s * 0.6).box('lit', '#ffe6b0', 0.5, 0.14, 0.9, x, 5.48, z + s * 1.1);
    })));

    // --- Kopec s tunelem ---
    group.add(outdoor(X.make2(k => {
        const cut = LAND_PORTAL + 1.5, xs = [78, 82, 86, 89, 92, 95, 98, cut, cut + 1, 105, 108, 111, 114, 117, 120, 123, 126, 128.6], zs = []; for (let z = -36; z <= 52; z += 2.8) zs.push(z + R - 23.6);
        const edge = (x, z) => x > 90 && x < 128.7 && z > -33 && z < 50.6, wob = (x, z) => ((baseHash(x.toFixed(1) + z.toFixed(1)) % 100) / 100 - 0.5), at = (x, z) => { const h = getLandHeight(x, z), k = landSmooth(0.6, 3, h); return [x + wob(x, z) * k * (Math.abs(x - cut) < 1.1 ? 0 : 1.3), h > 0.05 ? h + wob(z, x) * k * 1.1 - 0.1 : -0.3, z + wob(x + 1, z) * k * (Math.abs(z - R) < 16 ? 0.3 : 1.2)]; }, bag = {};
        const put = (a, b, c) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], up = n[1] / (Math.hypot(...n) || 1), high = (a[1] + b[1] + c[1]) / 3; if (high < -0.2) return;
            const kind = up < 0.56 ? 'solid' : 'grass', tone = baseHash(a.map(q => q.toFixed(1)).join()) % 3, color = kind === 'solid' ? ['#7b8099', '#868ba3', '#71768f'][tone] : ['#4f8f63', '#55966a', '#498860'][tone]; (bag[kind + color] = bag[kind + color] || { kind, color, list: [] }).list.push(a, b, c); };
        for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
            const x0 = xs[i], x1 = xs[i + 1], z0 = zs[j], z1 = zs[j + 1], mid = Math.abs((z0 + z1) / 2 - R); if (!edge(x1, z0) || !edge(x0 + 3, z1)) continue; if (x0 === cut && mid < 9.6) continue; // tady stojí portál
            const a = at(x0, z0), b = at(x0, z1), c = at(x1, z1), d = at(x1, z0); (i + j) % 2 ? (put(a, b, c), put(a, c, d)) : (put(a, b, d), put(b, c, d));
        }
        // Za čelem portálu svah navazuje kolmou skálou, aby pod kopcem neprosvítalo nebe
        const rock = []; for (let j = 0; j < zs.length - 1; j++) { const mid = Math.abs((zs[j] + zs[j + 1]) / 2 - R), x = mid < 9.6 ? cut + 1 : cut, foot = mid < 9.6 ? 7.6 : -0.3; if (mid > 19) continue; const a = at(x, zs[j]), b = at(x, zs[j + 1]); rock.push(...quad([a[0], foot, a[2]], [b[0], foot, b[2]], b, a)); } faces(k, 'solid', '#7b8099', rock);
        for (const q of Object.values(bag)) faces(k, q.kind, q.color, q.list);
        // Portál: kamenné čelo s obloukem, boční zídky a římsa
        const arch = (s, r, y, h) => { s.moveTo(r, 0); s.lineTo(r, y); for (let i = 1; i <= 14; i++) { const a = i / 14 * Math.PI; s.lineTo(Math.cos(a) * r, y + Math.sin(a) * h); } s.lineTo(-r, 0); return s; };
        const front = new T.Shape(); front.moveTo(-11, 0); front.lineTo(-11, 8.6); front.lineTo(-6.5, 11); front.lineTo(6.5, 11); front.lineTo(11, 8.6); front.lineTo(11, 0); front.closePath(); front.holes.push(arch(new T.Path(), 5.9, 3.4, 4)); const lay = (kind, c, shape, depth, x, y = -0.4) => k.add(kind, c, new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false }), x + depth, y, R, 0, -Math.PI / 2);
        lay('solid', '#b3bace', front, 3, LAND_PORTAL); const ring = arch(new T.Shape(), 6.7, 3.4, 4.8); ring.closePath(); ring.holes.push(arch(new T.Path(), 5.9, 3.4, 4)); lay('solid', '#eef1f7', ring, 0.45, LAND_PORTAL - 0.4);
        k.box('solid', '#d5dbe8', 3.3, 0.4, 13.4, LAND_PORTAL + 1.3, 10.5, R); for (const s of [-1, 1]) { k.box('solid', '#d5dbe8', 3.3, 0.38, 5.2, LAND_PORTAL + 1.3, 9.35, R + s * 8.85, 0, s * 0.49); for (let i = 0; i < 4; i++) k.box('solid', i % 2 ? '#a7aec3' : '#b3bace', 1, 7.4 - i * 1.9, 2.5, LAND_PORTAL + 0.6 - i * 0.5, -0.4, R + s * (12.1 + i * 2.3), s * 0.2); }
        // Vnitřek: světlá klenba, která do hloubky tmavne, a řada teplých světel
        const E = 110.4, C = 7, G = 14, pts = Array.from({ length: G + 1 }, (_, i) => { const a = i / G * Math.PI; return [Math.cos(a) * 5.9, i === 0 || i === G ? -0.4 : 3 + Math.sin(a) * 4]; });
        for (let i = 0; i < C; i++) { const x0 = LAND_PORTAL + 2.8 + (E - LAND_PORTAL - 2.8) * i / C, x1 = LAND_PORTAL + 2.8 + (E - LAND_PORTAL - 2.8) * (i + 1) / C, list = []; for (let j = 0; j < G; j++) { const [u, y] = pts[j], [w, q] = pts[j + 1]; list.push(...quad([x0, y, R + u], [x1, y, R + u], [x1, q, R + w], [x0, q, R + w]), ...quad([x0, y, R + u], [x0, q, R + w], [x1, q, R + w], [x1, y, R + u])); } faces(k, 'neon', tint('#8d8378', '#0b0a17', Math.min(1, i / (C - 1.5))), list); }
        k.box('neon', '#07060f', 0.2, 8, 12, E + 0.1, -0.5, R).box('bare', P.asphalt, 12, 0.5, 11.8, 106, -0.6, R); for (let i = 0; i < 4; i++) { const t = i / 4, c = tint('#ffe9bd', '#6b4f22', t); for (const z of [-2.9, 2.9]) k.box('neon', c, 1.1, 0.12, 0.4, 103.6 + i * 1.8, 6.25, R + z); for (const z of [-5.75, 5.75]) k.box('neon', c, 1.2, 0.22, 0.1, 103.6 + i * 1.8, 2.1, R + z); }
        for (const s of [-1, 1]) k.box('solid', P.dark, 0.4, 0.7, 0.4, LAND_PORTAL - 0.3, 4.6, R + s * 7.6).box('neon', '#ffe3a1', 0.34, 0.44, 0.34, LAND_PORTAL - 0.4, 4.7, R + s * 7.6);
        // Silnice na protějším břehu má štěrkový okraj
        for (const s of [-1, 1]) k.box('bare', '#a9a08c', 12, 0.08, 1.4, 94.4, -0.16, R + s * 6.3);
    })));
    const name = sign('TUNEL JIRSTAN', 9, 1.15, P.navy, '#ffc21a'); name.position.set(LAND_PORTAL - 0.05, 9.1, R); name.rotation.y = -Math.PI / 2; group.add(name);

    // --- Pláž, stromy, maják a loďka ---
    group.add(outdoor(X.make2(k => {
        const { beach, out } = X.landBeach; const wet = out.map(o => o.wet), dry = out.map(o => o.dry); faces(k, 'solid', SAND, ribbon(beach, wet, -0.1, LAND_WATER - 0.15)); // pláž pod mostem pokračuje, nahoře ji přeruší silnice
        [0, 1].forEach(n => { const a = beach.map((p, i) => ({ p, q: dry[i] })).filter(o => n ? o.p.y < R - 5.6 : o.p.y > R + 5.6); faces(k, 'solid', SAND, ribbon(a.map(o => o.q), a.map(o => o.p), -0.08, -0.08)); });
        for (const [x, z, s] of [[95, 13, 1.2], [99, 8, 1], [92.5, 9.5, 0.9], [87, 6, 1.1], [80, 8, 1], [77.5, 2.5, 0.85], [84, -2, 1.2], [90, -6, 1], [79, -24, 1], [86, -29, 1.1], [97, 36.5, 1.1], [100, 41, 1.2], [95.5, 43, 0.9], [105, 49, 1], [99.5, 48, 0.9], [104, -17, 1]]) BASE_BUILD.tree(k, x, z, s);
        for (const [x, z, s] of [[106, 10, 1.1], [109, 4, 1.3], [104, 2, 0.9], [112, 12, 1.2], [118, 14, 1.4], [122, 22, 1.2], [116, 30, 1.3], [110, 36, 1.2], [107, 40, 1], [120, 34, 1.1], [113, 22, 1.1], [108, 31, 1], [109, 17, 1], [113, -4, 1.3], [118, -8, 1.1], [109, -12, 1.2], [116, -16, 1.2], [122, -2, 1], [104, -7, 1], [100, -14, 1.1], [97, -25, 1], [92, -20, 0.9], [118, 44, 1.1], [112, 46, 0.9]]) pine(k, x, Math.max(-0.1, getLandHeight(x, z)), z, s);
        for (let i = 0; i < 12; i++) k.rock('solid', i % 2 ? ROCK : '#8d92ab', 0.6 + (i * 31 % 9) / 10, 0.9 + (i * 17 % 7) / 6, 74.4 + i * 0.95, LAND_WATER - 0.2, 15.4 + (i * 23 % 8) / 10 + i * 0.12, 6);
        for (const [x, z, r] of [[91, 17, 1], [96.6, 32.6, 1.2], [98.4, 13.6, 1.4], [89, -14, 1.3], [101.5, 38, 0.9]]) k.rock('solid', ROCK, r, r * 1.1, x, -0.2, z, 6);
        // Maják na výspě vedle přístavu
        const x = 79, z = -14; k.cyl('solid', STONE, 3, 3.4, 0.9, x, -0.2, z, 14); for (let i = 0; i < 5; i++) k.cyl('solid', i % 2 ? '#e0483f' : '#f6f8fc', 1.5 - i * 0.14, 1.64 - i * 0.14, 2, x, 0.7 + i * 2, z, 14);
        k.cyl('solid', P.dark, 1.5, 1.2, 0.3, x, 10.7, z, 14).cyl('lit', '#ffeab0', 0.75, 0.75, 1.3, x, 11, z, 10).add('solid', '#e0483f', new T.ConeGeometry(1.2, 1.1, 12), x, 12.85, z).box('solid', '#8a5a3a', 0.9, 1.6, 0.2, x, 0.7, z + 1.6); for (const y of [4, 7]) k.box('lit', P.warm, 0.5, 0.7, 0.2, x, y, z + 1.42 - (y > 5 ? 0.18 : 0));
        // Molo s loďkou u pláže
        for (let i = 0; i < 7; i++) k.box('solid', i % 2 ? '#a5723f' : '#b27d48', 0.66, 0.16, 1.6, 87.6 - i * 0.7, -2.5, 38); for (const q of [87, 83.6]) for (const s of [-0.7, 0.7]) k.cyl('solid', '#6b4b34', 0.1, 0.1, 2, q, -4, 38 + s, 6);
        k.box('solid', '#e0483f', 3, 0.55, 1.2, 84, LAND_WATER - 0.1, 40.2).box('solid', '#f6f8fc', 3.2, 0.14, 1.35, 84, LAND_WATER + 0.42, 40.2).rock('solid', '#e0483f', 0.62, 1, 82.1, LAND_WATER - 0.35, 40.2, 5).box('solid', '#8a5a3a', 0.5, 0.12, 1.1, 84.4, LAND_WATER + 0.6, 40.2);
    })));
    delete X.landBeach;
    // Kaluže světla na mostě a před tunelem
    for (const [x, z, s] of [[63, 21, 13], [91, 26, 13], [97.5, R, 17]]) { const m = new T.Mesh(new T.PlaneGeometry(s, s), X.glowMat); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.09, z); m.renderOrder = 1; group.add(m); }
    scene.add(group); return group;
}
