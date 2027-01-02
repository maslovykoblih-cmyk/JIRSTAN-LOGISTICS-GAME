// ============================================================
// PŘEKLADIŠTĚ NA STŮL 3D MAPY VE TŘECH VELIKOSTECH
// DEPOT_BUILD[stupen](k, kde): 1 = malá rampa se stříškou, 2 = hala se dvěma vraty, 3 = velká hala se šesti vraty a dvorem.
// Měřítko je stejné jako u domků v table3d.js (k.base = poloha města × r.s). Jen druhy 'solid' a 'win', žádné textury, vrata míří na +z.
// kde = [x, z] vedle středu města, bez něj se staví na nulu. Zapojení je v prekladiste.patch.
// Načíst za table3d.js.
// ============================================================

const DEPOT_BUILD = (() => {
    const C = { wall: '#fff3dc', navy: '#1d3a8f', edge: '#14286a', orange: '#ff7a1c', gold: '#ffc21a', yard: '#5d6787', curb: '#c9cfdd', line: '#ffffff', steel: '#a9b6cf', dark: '#262b45', wood: '#d9964a', blue: '#1f86e0', red: '#e0392f', green: '#2fa35c' };
    const at = (k, kde) => { const [X, Z] = kde || [0, 0]; return (kind, color, w, h, d, x, y, z, ...r) => k.box(kind, color, w, h, d, X + x, y, Z + z, ...r); };
    // Dvůr s obrubníkem, y = 0.05 je jeho povrch
    const yard = (b, w, d, z) => { b('solid', C.curb, w + 0.08, 0.035, d + 0.08, 0, 0, z); b('solid', C.yard, w, 0.05, d, 0, 0, z); };
    // Hala: stěny, oranžový pruh dokola a tmavě modrá střecha s okrajem
    const hall = (b, w, h, d, x, z) => { b('solid', C.wall, w, h, d, x, 0.05, z); b('solid', C.orange, w + 0.02, 0.055, d + 0.02, x, h - 0.06, z); b('solid', C.edge, w + 0.1, 0.07, d + 0.1, x, h + 0.05, z); b('solid', C.navy, w + 0.02, 0.03, d + 0.02, x, h + 0.115, z); };
    // Vrata s rampou: otevřená v noci svítí
    const gate = (b, x, z, w, h, open) => { b('solid', C.orange, w + 0.05, h + 0.03, 0.03, x, 0.05, z); b(open ? 'win' : 'solid', open ? '#ffffff' : C.steel, w, h, 0.03, x, 0.05, z + 0.012); b('solid', C.dark, w + 0.03, 0.07, 0.08, x, 0.05, z + 0.05); };
    // Firemní J naležato na střeše nebo nastojato na ceduli
    const jay = (b, s, x, y, z, flat = true) => { const p = (w, l, dx, dl) => flat ? b('solid', C.gold, w * s, 0.07, l * s, x + dx * s, y, z + dl * s) : b('solid', C.gold, w * s, l * s, 0.03, x + dx * s, y - (dl + l / 2) * s, z); p(0.62, 0.2, 0.05, -0.4); p(0.22, 0.8, 0.12, 0); p(0.56, 0.2, -0.05, 0.4); p(0.2, 0.24, -0.23, 0.2); };
    const crates = (b, list) => list.forEach(([x, y, z, c, s = 0.1]) => b('solid', c, s, s * 0.85, s, x, y, z));
    // Odstavený návěs k rampě
    const trailer = (b, x, z, color, l = 0.34) => { b('solid', C.dark, 0.11, 0.05, l * 0.9, x, 0.05, z); b('solid', color, 0.13, 0.14, l, x, 0.09, z); b('solid', '#ffffff', 0.134, 0.03, l + 0.004, x, 0.13, z); };
    const totem = (b, x, z, h = 0.52) => { b('solid', C.steel, 0.03, h, 0.03, x, 0.05, z); b('solid', C.navy, 0.24, 0.24, 0.05, x, h - 0.02, z); b('win', '#ffffff', 0.29, 0.29, 0.03, x, h - 0.045, z); jay(b, 0.17, x, h + 0.11, z + 0.02, false); };
    return {
        1(k, kde) { // rampa pod stříškou, malý sklad a pár beden
            const b = at(k, kde);
            yard(b, 0.96, 0.84, 0.06); hall(b, 0.46, 0.34, 0.4, -0.2, -0.1); gate(b, -0.2, 0.1, 0.24, 0.22, true); b('win', '#ffffff', 0.012, 0.08, 0.2, -0.436, 0.2, -0.1);
            b('solid', C.curb, 0.4, 0.1, 0.4, 0.22, 0.05, -0.1); b('solid', C.gold, 0.4, 0.025, 0.02, 0.22, 0.125, 0.1); // rampa se žlutou hranou
            for (const z of [-0.24, 0.06]) b('solid', C.orange, 0.03, 0.19, 0.03, 0.39, 0.15, z); b('solid', C.edge, 0.48, 0.035, 0.48, 0.24, 0.35, -0.09, 0, 0, -0.1); b('solid', C.navy, 0.44, 0.03, 0.44, 0.24, 0.375, -0.09, 0, 0, -0.1);
            crates(b, [[0.14, 0.15, -0.14, C.wood, 0.13], [0.3, 0.15, -0.16, C.blue, 0.13], [0.24, 0.15, 0, C.wood], [0.14, 0.26, -0.14, C.red]]);
            for (const x of [-0.06, 0.16]) b('solid', C.line, 0.018, 0.008, 0.2, x, 0.05, 0.34); totem(b, -0.38, 0.38, 0.42); jay(b, 0.24, -0.2, 0.48, -0.1);
        },
        2(k, kde) { // hala se dvěma vraty, kancelář a dvůr
            const b = at(k, kde);
            yard(b, 1.3, 1.12, 0.12); hall(b, 0.92, 0.42, 0.52, -0.08, -0.14);
            for (const i of [0, 1]) { const x = -0.3 + i * 0.4; gate(b, x, 0.12, 0.27, 0.26, !i); b('solid', C.navy, 0.34, 0.025, 0.14, x, 0.34, 0.18, 0, 0.14); for (const s of [-0.19, 0.19]) b('solid', C.line, 0.018, 0.008, 0.34, x + s, 0.05, 0.42); }
            hall(b, 0.26, 0.28, 0.4, 0.5, -0.08); for (const z of [-0.18, 0.02]) b('win', '#ffffff', 0.012, 0.09, 0.13, 0.634, 0.14, z); b('win', '#ffffff', 0.16, 0.09, 0.012, 0.5, 0.14, 0.122);
            for (const x of [-0.36, 0.2]) b('win', '#ffffff', 0.2, 0.025, 0.3, x, 0.56, -0.14); jay(b, 0.34, -0.08, 0.565, -0.14);
            trailer(b, 0.1, 0.38, C.blue); crates(b, [[0.42, 0.05, 0.3, C.wood, 0.12], [0.55, 0.05, 0.32, C.green, 0.12], [0.46, 0.152, 0.3, C.wood]]); totem(b, -0.54, 0.56);
        },
        3(k, kde) { // velká hala, šest vrat, dvůr s návěsy, kontejnery a vrátnice
            const b = at(k, kde);
            yard(b, 1.9, 1.56, 0.2); hall(b, 1.5, 0.5, 0.62, -0.14, -0.24);
            for (let i = 0; i < 6; i++) { const x = -0.74 + i * 0.24; gate(b, x, 0.07, 0.17, 0.27, i % 3 !== 1); if (i % 2) b('solid', C.line, 0.014, 0.008, 0.42, x + 0.12, 0.05, 0.36); }
            b('solid', C.navy, 1.46, 0.025, 0.15, -0.14, 0.37, 0.13, 0, 0.14);
            hall(b, 0.34, 0.74, 0.5, 0.74, -0.22); for (const y of [0.16, 0.36, 0.53]) { b('win', '#ffffff', 0.26, 0.08, 0.012, 0.74, y, 0.032); b('win', '#ffffff', 0.012, 0.08, 0.4, 0.912, y, -0.22); } jay(b, 0.26, 0.74, 0.885, -0.22);
            for (const x of [-0.68, -0.42, 0.14, 0.4]) b('win', '#ffffff', 0.14, 0.025, 0.4, x, 0.64, -0.24); jay(b, 0.46, -0.14, 0.645, -0.24);
            trailer(b, -0.5, 0.33, C.orange); trailer(b, -0.02, 0.33, C.blue); 
            [[C.red, 0, 0], [C.blue, 0, 1], [C.gold, 1, 0]].forEach(([c, y, i]) => b('solid', c, 0.34, 0.13, 0.14, 0.74, 0.05 + y * 0.13, 0.26 + i * 0.16 + y * 0.06)); // kontejnery
            b('solid', C.wall, 0.16, 0.2, 0.16, 0.36, 0.05, 0.84); b('win', '#ffffff', 0.17, 0.07, 0.12, 0.36, 0.14, 0.84); b('solid', C.navy, 0.22, 0.035, 0.22, 0.36, 0.25, 0.84); // vrátnice a závora
            b('solid', C.red, 0.36, 0.022, 0.022, 0.1, 0.15, 0.92); b('solid', C.line, 0.1, 0.024, 0.024, 0.1, 0.149, 0.92);
            for (const s of [-1, 1]) b('solid', C.orange, 0.03, 0.09, 1.1, s * 0.93, 0.05, 0.4); b('solid', C.orange, 0.74, 0.09, 0.03, -0.52, 0.05, 0.95); b('solid', C.orange, 0.44, 0.09, 0.03, 0.7, 0.05, 0.95); totem(b, -0.78, 0.78, 0.6);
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
    for (const d of [big, big + 0.35, big + 0.7, big + 1.05]) for (let i = 0; i < 32; i++) {
        const a = i / 32 * 6.2832, x = M[0] + Math.cos(a) * d * r.s, z = M[1] + Math.sin(a) * d * r.s; let q = 2 - (d - big) * 0.4; const top0 = q;
        for (const p of road) { const h = Math.hypot(Math.max(0, Math.abs(p[0] - x) - r.s), Math.max(0, z - 0.62 * r.s - p[1], p[1] - z - 1.02 * r.s)); q = Math.min(q, top0 - 2 + h * 2 - (h < 0.36 ? 2.5 : 0)); } // vzdálenost silnice od okraje dvora
        for (const p of towns) { q = Math.min(q, Math.hypot(p[0] - x, p[1] - z) - (p.zakladna ? 2.6 : 1)); if (cars(p, x, z)) q -= 1.5; if (popis(p, x, z)) q -= 1; } if (cars(M, x, z)) q -= 3; if (popis(M, x, z)) q -= 1;
        for (const p of towns) q -= Math.max(0, d * r.s + r.s - Math.hypot(p[0] - x, p[1] - z)); // u cizího města ne
        for (const p of haly) if (Math.abs(p[0] - x) < 2.15 * r.s && Math.abs(p[1] - z) < 2.3 * r.s) q -= 6;
        for (const [u, v] of [[-1, -0.7], [1, -0.7], [-1, 1], [1, 1], [0, 0]]) if (!land(x + u * r.s, z + v * r.s)) q -= 4;
        if (q > top + 0.05) { top = q; best = [x - M[0], z - M[1]]; }
    }
    return best;
}
