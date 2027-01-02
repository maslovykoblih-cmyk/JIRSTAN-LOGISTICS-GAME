// ============================================================
// PŘEKLADIŠTĚ NA STŮL 3D MAPY VE TŘECH VELIKOSTECH
// DEPOT_BUILD[stupen](k, kde): 1 = malá rampa se stříškou, 2 = hala se dvěma vraty, 3 = velká hala se šesti vraty a dvorem.
// Měřítko je stejné jako u domků v table3d.js (k.base = poloha města × r.s). Jen druhy 'solid' a 'win', žádné textury, vrata míří na +z.
// kde = [x, z] vedle středu města, bez něj se staví na nulu. Zapojení je v prekladiste.patch.
// Načíst za table3d.js.
// ============================================================

const DEPOT_BUILD = (() => {
    const C = { wall: '#fff1d6', navy: '#1f43a6', edge: '#14286a', orange: '#ff7a1c', gold: '#ffc21a', yard: '#5d6787', curb: '#d5dae6', grass: '#63b554', hedge: '#2f8f4a', leaf: '#3fa653', line: '#ffffff', steel: '#a9b6cf', dark: '#262b45', wood: '#d9964a', blue: '#1f86e0', red: '#e0392f', green: '#17a673', pink: '#ff5c9a', aqua: '#14b4d8' };
    // Nářadí jedné stavby: b = kvádr, pr = tvar z profilu. Profil je řez [osa, výška], táhne se dopředu ('z') nebo do strany ('x').
    const tools = (k, kde) => {
        const T = k.T, [X, Z] = kde || [0, 0], b = (kind, color, w, h, d, x, y, z, ...r) => k.box(kind, color, w, h, d, X + x, y, Z + z, ...r);
        const pr = (kind, color, pts, len, x, y, z, axis = 'z') => { const g = new T.ExtrudeGeometry(new T.Shape(pts.map(q => new T.Vector2(...q))), { depth: len, bevelEnabled: false }).translate(0, 0, -len / 2); k.add(kind, color, g, X + x, y, Z + z, 0, axis === 'x' ? -Math.PI / 2 : 0); };
        const cone = (color, r, h, x, y, z, n = 6) => k.add('solid', color, new T.ConeGeometry(r, h, n), X + x, y + h / 2, Z + z), bush = (color, r, x, y, z) => k.add('solid', color, new T.IcosahedronGeometry(r, 0), X + x, y + r * 0.8, Z + z);
        // Pozemek: obrubník, tráva po okraji a asfaltový dvůr
        const ground = (w, d, z, yw, yd, yx, yz) => { b('solid', C.curb, w, 0.035, d, 0, 0, z); b('solid', C.grass, w - 0.05, 0.048, d - 0.05, 0, 0, z); b('solid', C.yard, yw, 0.055, yd, yx, 0, yz); };
        const walls = (w, h, d, x, z) => { b('solid', C.wall, w, h, d, x, 0.05, z); b('solid', C.navy, w + 0.014, 0.07, d + 0.014, x, 0.05, z); b('solid', C.orange, w + 0.02, 0.05, d + 0.02, x, h - 0.02, z); };
        // Vrata: barevný rám, otevřená v noci svítí, zavřená mají lamely, dole gumový doraz
        const gate = (x, z, w, h, color, open) => { b('solid', color, w + 0.06, h + 0.04, 0.03, x, 0.05, z); b(open ? 'win' : 'solid', open ? '#ffffff' : C.steel, w, h, 0.03, x, 0.05, z + 0.012); if (!open) b('solid', '#7f8cab', w, 0.018, 0.034, x, 0.05 + h * 0.55, z + 0.012); b('solid', C.dark, w + 0.04, 0.065, 0.07, x, 0.05, z + 0.05); };
        // Cedule se zlatým J, kolem dokola svítící rám. Stojí svisle, proto na ní nikdy neleží sníh.
        const sign = (s, x, y, z) => { b('win', '#ffffff', s * 1.14, s * 1.14, 0.03, x, y - s * 0.57, z); b('solid', C.navy, s, s, 0.05, x, y - s / 2, z + 0.006); const p = (w, l, dx, dl) => b('solid', C.gold, w * s, l * s, 0.03, x + dx * s, y - (dl + l / 2) * s, z + 0.03); p(0.46, 0.15, 0.06, -0.3); p(0.17, 0.66, 0.1, -0.02); p(0.42, 0.15, -0.025, 0.28); p(0.15, 0.2, -0.16, 0.16); };
        const totem = (x, z, h, s) => { b('solid', C.orange, 0.05, h, 0.04, x, 0.05, z - 0.02); sign(s, x, h + s * 0.35, z); };
        // Souprava zacouvaná k vratům: návěs s barevným pruhem, kabina s oknem, kola
        const truck = (x, z, color, l = 0.34, cab = true) => { b('solid', C.dark, 0.12, 0.05, l * 0.9, x, 0.055, z); b('solid', '#ffffff', 0.14, 0.15, l, x, 0.1, z); b('solid', color, 0.146, 0.06, l + 0.006, x, 0.13, z); if (!cab) return; b('solid', color, 0.135, 0.15, 0.11, x, 0.075, z + l / 2 + 0.075); b('win', '#ffffff', 0.11, 0.055, 0.012, x, 0.15, z + l / 2 + 0.13); b('solid', C.dark, 0.15, 0.045, 0.06, x, 0.055, z + l / 2 + 0.08); };
        const lift = (x, z) => { b('solid', C.gold, 0.07, 0.06, 0.1, x, 0.07, z); b('solid', C.dark, 0.06, 0.02, 0.06, x, 0.17, z - 0.01); b('solid', C.dark, 0.05, 0.14, 0.012, x, 0.06, z + 0.06); b('solid', C.wood, 0.09, 0.08, 0.08, x, 0.085, z + 0.115); }; // ještěrka s bednou
        const lamp = (x, z) => { b('solid', C.steel, 0.018, 0.34, 0.018, x, 0.05, z); b('win', '#ffffff', 0.05, 0.022, 0.1, x, 0.39, z + 0.03); };
        const tree = (x, z, s = 1) => { b('solid', '#8a5a3a', 0.03, 0.1, 0.03, x, 0.04, z); bush(C.leaf, 0.1 * s, x, 0.11, z); };
        const crate = (c, s, x, y, z, ry = 0) => b('solid', c, s, s * 0.85, s, x, y, z, ry), line = (x, z, l) => b('solid', C.line, 0.014, 0.006, l, x, 0.055, z);
        const box = (c, x, y, z, w = 0.34) => { b('solid', c, w, 0.12, 0.14, x, y, z); b('solid', C.line, 0.02, 0.1, 0.146, x + w * 0.3, y + 0.01, z); }; // kontejner
        return { b, pr, cone, bush, ground, walls, gate, sign, totem, truck, lift, lamp, tree, crate, line, box };
    };
    // Oblouk střechy: půlkruh šířky w a výšky h
    const arc = (w, h, n = 8) => Array.from({ length: n + 1 }, (_, i) => [Math.cos(i / n * Math.PI) * w / 2, Math.sin(i / n * Math.PI) * h]);
    return {
        1(k, kde) { // domek se sedlovou střechou, vedle rampa pod pruhovanou markýzou
            const { b, pr, ground, walls, gate, sign, totem, truck, lift, lamp, tree, bush, crate, line } = tools(k, kde);
            ground(1.16, 1.04, 0.1, 1.02, 0.74, 0, 0.22); walls(0.5, 0.34, 0.44, -0.24, -0.1);
            pr('solid', C.wall, [[-0.25, 0], [0.25, 0], [0, 0.2]], 0.44, -0.24, 0.38, -0.1); for (const s of [-1, 1]) b('solid', C.navy, 0.38, 0.04, 0.56, -0.24 + s * 0.14, 0.47, -0.1, 0, 0, -s * 0.675); b('solid', C.orange, 0.07, 0.05, 0.57, -0.24, 0.585, -0.1); // hřeben
            gate(-0.24, 0.12, 0.26, 0.23, C.orange, true); sign(0.17, -0.24, 0.46, 0.16); b('win', '#ffffff', 0.012, 0.09, 0.2, -0.495, 0.19, -0.1);
            b('solid', C.curb, 0.44, 0.11, 0.4, 0.24, 0.05, -0.1); b('solid', C.gold, 0.44, 0.025, 0.02, 0.24, 0.135, 0.1); b('solid', C.wall, 0.44, 0.34, 0.03, 0.24, 0.05, -0.3); // rampa
            for (let i = 0; i < 5; i++) b('solid', i % 2 ? '#ffffff' : C.orange, 0.094, 0.022, 0.44, 0.052 + i * 0.094, 0.36, -0.1, 0, 0.16); for (const x of [0.03, 0.44]) b('solid', C.navy, 0.025, 0.18, 0.025, x, 0.16, 0.07);
            crate(C.wood, 0.12, 0.1, 0.16, -0.14); crate(C.blue, 0.12, 0.25, 0.16, -0.16); crate(C.pink, 0.1, 0.39, 0.16, -0.12, 0.3); crate(C.gold, 0.09, 0.11, 0.262, -0.14, 0.4);
            truck(0.24, 0.3, C.blue, 0.24); lift(-0.02, 0.4); for (const x of [0.1, 0.38]) line(x, 0.34, 0.3); lamp(0.49, 0.1); totem(-0.47, 0.5, 0.3, 0.19); tree(-0.5, -0.34); tree(0.51, -0.34, 1.1); bush(C.hedge, 0.06, 0.34, 0.03, -0.36); bush(C.hedge, 0.06, 0.2, 0.03, -0.37);
        },
        2(k, kde) { // hala s obloukovou střechou, prosklená kancelář, dvůr a ostrůvek se stromy
            const { b, pr, ground, walls, gate, sign, totem, truck, lift, lamp, tree, bush, crate, line } = tools(k, kde);
            ground(1.6, 1.34, 0.16, 1.46, 0.88, 0, 0.36); walls(0.98, 0.36, 0.6, -0.2, -0.14);
            pr('solid', C.wall, arc(0.98, 0.25), 0.6, -0.2, 0.4, -0.14); // štít pod obloukem
            { const o = arc(1.1, 0.33), i = arc(0.98, 0.26).reverse(); pr('solid', C.navy, [...o, ...i], 0.7, -0.2, 0.39, -0.14); pr('solid', C.orange, [...arc(1.13, 0.35), ...arc(0.98, 0.26).reverse()], 0.04, -0.2, 0.39, 0.22); }
            sign(0.24, -0.2, 0.52, 0.2); for (const z of [-0.3, -0.02]) b('win', '#ffffff', 0.3, 0.03, 0.14, -0.2, 0.7, z);
            [[-0.42, C.gold, true], [0.02, C.aqua, false]].forEach(([x, c, o]) => { gate(x, 0.16, 0.28, 0.25, c, o); for (const s of [-0.2, 0.2]) line(x + s, 0.46, 0.44); });
            b('solid', C.wall, 0.4, 0.5, 0.46, 0.52, 0.05, -0.12); for (const y of [0.13, 0.33]) b('win', '#ffffff', 0.414, 0.13, 0.474, 0.52, y, -0.12); b('solid', C.orange, 0.42, 0.03, 0.48, 0.52, 0.275, -0.12); b('solid', C.navy, 0.46, 0.05, 0.52, 0.52, 0.55, -0.12); b('solid', C.navy, 0.1, 0.15, 0.02, 0.52, 0.05, 0.12); b('solid', C.orange, 0.22, 0.02, 0.12, 0.52, 0.24, 0.17); // kancelář s markýzou
            b('solid', C.steel, 0.12, 0.07, 0.1, 0.44, 0.6, -0.2); b('solid', C.steel, 0.014, 0.24, 0.014, 0.64, 0.6, -0.26); b('solid', C.red, 0.1, 0.06, 0.012, 0.69, 0.77, -0.26); // větrání a praporek
            truck(0.02, 0.4, C.orange); truck(-0.42, 0.62, C.green, 0.26); lift(0.3, 0.34); crate(C.wood, 0.12, 0.5, 0.05, 0.32); crate(C.pink, 0.12, 0.64, 0.05, 0.34); crate(C.blue, 0.11, 0.56, 0.15, 0.33, 0.3);
            for (const x of [-0.7, 0.7]) lamp(x, 0.3); totem(0.66, 0.72, 0.36, 0.24); b('solid', C.grass, 0.3, 0.075, 0.16, 0.34, 0, 0.72); tree(0.28, 0.72); tree(0.42, 0.72, 0.8); tree(-0.72, -0.4, 1.2); tree(0.7, -0.42, 1.1); for (const x of [-0.5, -0.36, 0.3]) bush(C.hedge, 0.06, x, 0.03, -0.46);
        },
        3(k, kde) { // velká hala s pilovou střechou, prosklená věž, šest vrat, dvůr s vrátnicí a kontejnery
            const { b, pr, ground, walls, gate, sign, totem, truck, lift, lamp, tree, bush, crate, line, box } = tools(k, kde);
            ground(2, 1.64, 0.2, 1.88, 1.16, 0, 0.42); walls(1.44, 0.44, 0.64, -0.2, -0.24);
            b('solid', C.edge, 1.5, 0.05, 0.7, -0.2, 0.47, -0.24); for (let i = 0; i < 3; i++) { const z = 0.08 - i * 0.215; pr('solid', C.navy, [[0, 0], [-0.215, 0], [0, 0.15]], 1.44, -0.2, 0.51, z, 'x'); for (let j = 0; j < 4; j++) b('win', '#ffffff', 0.3, 0.1, 0.014, -0.74 + j * 0.36, 0.53, z + 0.006); } // zuby se střešními okny
            sign(0.34, -0.2, 0.68, 0.13);
            [[C.gold, 1], [C.aqua, 0], [C.pink, 1], [C.green, 1], [C.orange, 0], [C.blue, 1]].forEach(([c, o], i) => { const x = -0.8 + i * 0.24; gate(x, 0.085, 0.165, 0.25, c, o); line(x + 0.12, 0.38, 0.46); });
            b('solid', C.navy, 1.44, 0.022, 0.13, -0.2, 0.37, 0.14, 0, 0.2);
            b('solid', C.navy, 0.36, 0.92, 0.5, 0.74, 0.05, -0.28); for (let i = 0; i < 4; i++) b('win', '#ffffff', 0.376, 0.13, 0.516, 0.74, 0.13 + i * 0.2, -0.28); for (const x of [0.566, 0.914]) b('solid', C.wall, 0.05, 0.94, 0.53, x, 0.05, -0.28); b('solid', C.orange, 0.44, 0.05, 0.58, 0.74, 0.97, -0.28); b('solid', C.orange, 0.26, 0.022, 0.14, 0.74, 0.26, 0.04); // prosklená věž
            sign(0.26, 0.74, 1.16, -0.1); b('solid', C.steel, 0.14, 0.07, 0.12, 0.68, 1.02, -0.4); b('solid', C.steel, 0.014, 0.3, 0.014, 0.88, 1.02, -0.46);
            truck(-0.8, 0.33, C.orange); truck(-0.32, 0.33, C.blue); truck(0.16, 0.33, C.pink); truck(-0.08, 0.3, C.green, 0.3, false); lift(-0.56, 0.3); lift(0.42, 0.44); crate(C.wood, 0.1, -0.5, 0.055, 0.46); crate(C.blue, 0.1, -0.6, 0.055, 0.5, 0.3);
            box(C.red, 0.74, 0.055, 0.24); box(C.green, 0.74, 0.055, 0.4); box(C.gold, 0.74, 0.175, 0.3); box(C.blue, 0.74, 0.055, 0.56);
            b('solid', C.wall, 0.16, 0.2, 0.16, 0.36, 0.05, 0.86); b('win', '#ffffff', 0.17, 0.08, 0.17, 0.36, 0.14, 0.86); b('solid', C.orange, 0.22, 0.035, 0.22, 0.36, 0.25, 0.86); b('solid', C.red, 0.36, 0.024, 0.024, 0.08, 0.15, 0.93); for (const x of [0, 0.16]) b('solid', C.line, 0.07, 0.026, 0.026, x, 0.149, 0.93); // vrátnice a závora
            for (const x of [-0.93, 0.93]) b('solid', C.hedge, 0.05, 0.1, 0.96, x, 0.04, 0.46); b('solid', C.hedge, 0.72, 0.1, 0.05, -0.56, 0.04, 0.97); b('solid', C.hedge, 0.44, 0.1, 0.05, 0.72, 0.04, 0.97); // živý plot
            for (const x of [-0.92, -0.14, 0.5]) lamp(x, 0.74); totem(0.84, 0.84, 0.4, 0.26); tree(-0.78, 0.86, 1.2); tree(-0.6, 0.88); tree(-0.42, 0.86, 1.1); tree(-0.94, -0.52, 1.3); tree(0.6, 0.86, 1.1); for (const x of [-0.6, -0.3, 0, 0.3]) bush(C.hedge, 0.07, x, 0.02, -0.59);
        }
    };
})();

// Volné místo u města: co nejdál od silnic, mimo řadu stojících aut (u města dole), mimo popisky (nad městem), na souši a mimo jiná města.
// r = MAP_TABLES.eu, land(x, z) = je tam souš, haly = [[x, z]] už postavené haly. Vrací [x, z] od středu města, vždy stejné.
function depotMisto(r, mesto, land = () => true, haly = []) {
    const M = r.xz(mapRoutes.at(mesto)), popis = (c, x, z) => Math.abs(x - c[0]) < 1.9 * r.s && z < c[1] && z > c[1] - 4 * r.s, big = getMapTown(mesto)[0] > 5 ? 2.45 : 2.1, near = ([x, z], m) => Math.abs(x - M[0]) < m && Math.abs(z - M[1]) < m;
    const cars = (c, x, z) => x > c[0] - 3.3 * r.car && x < c[0] + 3 * r.car && z > c[1] + 1.1 * r.car && z < c[1] + 4.6 * r.car, towns = Object.keys(CITIES).filter(n => n !== mesto && r.has(mapRoutes.at(n))).map(n => Object.assign(r.xz(mapRoutes.at(n)), { zakladna: getMapTown(n)[1] === 'base' })).filter(p => near(p, 9)), road = [];
    mapRoutes.roads.forEach(l => { for (let d = 0; d <= l.len; d += 0.2 / r.k) { const p = r.xz(mapRoutes.spot(l, d)); if (near(p, 6)) road.push(p); } });
    let best = null, top = -99;
    for (let u = -14; u <= 14; u++) for (let v = -14; v <= 14; v++) { // mřížka po čtvrt dílku, vzdálenost d hlídá, aby hala nebyla v domech ani moc daleko
        const d = Math.hypot(u, v) / 4, x = M[0] + u / 4 * r.s, z = M[1] + v / 4 * r.s; if (d < big || d > big + 1.2) continue;
        let q = -(d - big) * 0.5, gap = 1; for (const p of road) gap = Math.min(gap, Math.hypot(Math.max(0, Math.abs(p[0] - x) - r.s), Math.max(0, z - 0.62 * r.s - p[1], p[1] - z - 1.02 * r.s))); q += Math.min(gap, 0.7) - (gap < 0.36 ? 5 : 0); // od okraje dvora k silnici
        for (const p of towns) { const e = Math.hypot(p[0] - x, p[1] - z); q += Math.min(0, e / r.s - (p.zakladna ? 3.1 : 2)) * 3 - Math.max(0, d + 0.6 - e / r.s); if (cars(p, x, z)) q -= 1.5; if (popis(p, x, z)) q -= 2; } if (cars(M, x, z)) q -= 3; if (popis(M, x, z)) q -= 2;
        for (const p of haly) if (Math.abs(p[0] - x) < 2.15 * r.s && Math.abs(p[1] - z) < 2.3 * r.s) q -= 9;
        for (const [a, b] of [[-1, -0.7], [1, -0.7], [-1, 1], [1, 1], [0, 0]]) if (!land(x + a * r.s, z + b * r.s)) q -= 4;
        if (q > top + 1e-6) { top = q; best = [x - M[0], z - M[1]]; }
    }
    return best;
}
