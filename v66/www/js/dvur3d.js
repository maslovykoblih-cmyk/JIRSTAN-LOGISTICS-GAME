// ============================================================
// DVŮR ROSTE SE ZÁZEMÍM (3D základna)
// Co firma pořídí v Zázemí (zazemi.js), to se objeví i venku: pruh trávy u parkoviště, okolí věže a roh u brány.
// Tady je jen seznam, co kde stojí, a stavba z BaseKit. Do scény to dává applyExtras v base3d.js, stav hry se tu nemění.
// Každá věc má tři stupně, vyšší stupeň vždy přidává k nižšímu. Střed je v bodě 0, přední strana míří od dvora ven (+z).
// ============================================================

const YARD_SPOT = { // místo a velikost na klepnutí [x, z, šířka, výška, hloubka]
    kuchyn: [-22.3, 40.2, 5, 3, 4], hry: [-13.6, 40.2, 5.6, 3, 4.2], gauc: [-8, 40.2, 5, 2.6, 4], hudba: [-2.4, 40.2, 5.4, 4, 4], kocour: [2.7, 40.2, 3.8, 2.6, 4],
    nastenka: [9.4, 40.2, 3.6, 3, 3], sprchy: [13.8, 40.2, 4.6, 3, 4], kava: [22, 40.2, 4.6, 4, 4], zelen: [-4, -2.6, 16, 1.6, 1.4], zasedani: [4.6, -6.4, 2, 3, 6], stul: [37.4, 42.2, 6, 8, 1.2], mapa: [54.4, 40.6, 2.6, 4, 2.4],
    dodavka: [47.4, 33.6, 3.6, 3.4, 7], tisic: [51.6, 41.2, 2, 4, 2]
};

// Co je venku vidět: věci ze Zázemí podle stupně a dvě z vitríny
function getYardExtras() {
    const r = getRooms();
    return ROOM_THINGS.filter(x => YARD_SPOT[x.id] && r.have[x.id] > 0).map(x => ({ id: x.id, n: x.n, level: r.have[x.id] }))
        .concat(ROOM_PRIZES.filter(p => YARD_SPOT[p.id] && r.got[p.id] !== undefined).map(p => ({ id: p.id, n: p.n, level: 1 })));
}

const YARD_KIT = {
    wood: '#b9783f', woodDark: '#8a5a3a', white: '#f4f6fa', steel: '#98a3bd', dark: '#262b45', stone: '#b9bfcc',
    ground(k, c, w, d, h = 0.14) { k.box('solid', c, w, h, d, 0, 0, 0); },
    bench(k, x, z, ry = 0) { const s = Math.sin(ry), c = Math.cos(ry), at = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c]; let p = at(0, 0); k.box('solid', this.wood, 1.9, 0.12, 0.55, p[0], 0.5, p[1], ry); p = at(0, -0.3); k.box('solid', this.wood, 1.9, 0.5, 0.1, p[0], 0.72, p[1], ry); for (const e of [-0.75, 0.75]) { p = at(e, 0); k.box('solid', this.dark, 0.12, 0.5, 0.45, p[0], 0, p[1], ry); } },
    picnic(k, x, z) { k.box('solid', this.wood, 2.2, 0.12, 0.95, x, 0.85, z); for (const s of [-0.85, 0.85]) k.box('solid', this.wood, 2.2, 0.1, 0.36, x, 0.48, z + s); for (const s of [-0.75, 0.75]) k.box('solid', this.woodDark, 0.14, 0.85, 1.7, x + s, 0, z); },
    parasol(k, x, z, a, b = '#ffffff', r = 1.3) { const T = k.T; k.cyl('solid', this.white, 0.05, 0.05, 2.5, x, 0, z, 6); for (let i = 0; i < 8; i++) k.add('solid', i % 2 ? b : a, new T.ConeGeometry(r, 0.55, 4, 1, true, i * Math.PI / 4, Math.PI / 4), x, 2.55, z); },
    flowers(k, x, z, w, d, n = 6) { const c = ['#ff5c8a', '#ffd166', '#ffffff', '#b48cff', '#ff8f4a']; k.box('solid', this.woodDark, w, 0.4, d, x, 0, z).box('leaf', '#4fa55f', w - 0.16, 0.16, d - 0.16, x, 0.38, z); for (let i = 0; i < n; i++) k.cyl('bare', c[(i * 3 + n) % 5], 0.17, 0.07, 0.2, x - w / 2 + w / n * (i + 0.5), 0.54, z + (i % 2 ? 0.12 : -0.12) * d, 6); },
    lights(k, x1, x2, z, y, n = 7) { const c = ['#ffd166', '#ff6bb5', '#6ee7c8', '#ff8f4a']; for (const x of [x1, x2]) k.cyl('solid', this.dark, 0.05, 0.07, y + 0.1, x, 0, z, 6); for (let i = 0; i < n; i++) { const q = (i + 0.5) / n; k.ball('neon', c[i % 4], 0.11, x1 + (x2 - x1) * q, y - Math.sin(q * Math.PI) * 0.45, z); } }
};

const YARD_BUILD = {
    // Piknik: stůl, gril, pergola se světýlky
    kuchyn(k, l) {
        const Y = YARD_KIT; Y.ground(k, '#cdb58c', 4.8, 3.6); Y.picnic(k, -0.9, 0.4);
        if (l > 1) { k.box('solid', '#a5523a', 1.1, 1, 0.9, 1.6, 0, -0.8).box('solid', '#22252f', 1, 0.1, 0.8, 1.6, 1, -0.8).box('neon', '#ff8f3a', 0.7, 0.04, 0.5, 1.6, 1.1, -0.8).box('solid', '#a5523a', 0.4, 1, 0.3, 1.6, 1.1, -1.15); }
        if (l > 2) { for (const x of [-2.2, 2.2]) for (const z of [-1.6, 1.6]) k.box('solid', Y.woodDark, 0.18, 2.6, 0.18, x, 0, z); for (const z of [-1.6, 1.6]) k.box('solid', Y.woodDark, 4.8, 0.18, 0.18, 0, 2.6, z); for (let i = 0; i < 6; i++) k.box('solid', Y.wood, 0.14, 0.12, 3.8, -2 + i * 0.8, 2.78, 0); Y.lights(k, -2.2, 2.2, 1.72, 2.5); }
    },
    // Hřiště: stolní tenis, koš, velké šachy
    hry(k, l) {
        const Y = YARD_KIT; Y.ground(k, '#2f9e78', 5.4, 3.8); k.box('solid', Y.white, 5, 0.02, 0.08, 0, 0.14, 1.6).box('solid', Y.white, 5, 0.02, 0.08, 0, 0.14, -1.6);
        k.box('solid', '#2f66b8', 2.4, 0.1, 1.3, -1.1, 0.82, 0.3).box('solid', Y.white, 0.05, 0.28, 1.4, -1.1, 0.92, 0.3); for (const x of [-2, -0.2]) k.box('solid', Y.dark, 0.1, 0.82, 1, x, 0, 0.3);
        if (l > 1) { k.cyl('solid', Y.steel, 0.07, 0.09, 3, 1.9, 0, -1.5, 8).box('solid', Y.white, 1.3, 0.9, 0.08, 1.9, 2.5, -1.35).box('solid', '#ff5c3a', 0.5, 0.36, 0.04, 1.9, 2.62, -1.3).add('solid', '#ff5c3a', new k.T.TorusGeometry(0.28, 0.04, 6, 16), 1.9, 2.55, -1, Math.PI / 2).ball('bare', '#ff8f3a', 0.24, 1.2, 0.38, -0.7); }
        if (l > 2) { for (let i = 0; i < 16; i++) k.box('solid', (i + (i >> 2)) % 2 ? '#f4f6fa' : '#39436b', 0.44, 0.05, 0.44, 1.2 + (i % 4) * 0.44, 0.14, 0.1 + (i >> 2) * 0.44); [[1.2, 0.1, 0], [1.64, 0.1, 0], [2.52, 1.42, 1], [2.08, 0.98, 1]].forEach(([x, z, w]) => k.cyl('bare', w ? '#ffffff' : '#1b1d2b', 0.07, 0.16, 0.5, x, 0.19, z, 8).ball('bare', w ? '#ffffff' : '#1b1d2b', 0.11, x, 0.75, z)); }
    },
    // Odpočinek: lehátka, houpací síť, stinná plachta
    gauc(k, l) {
        const Y = YARD_KIT; Y.ground(k, '#c98d4f', 4.8, 3.6); ['#ff6bb5', '#38bdf8'].forEach((c, i) => { const x = -1.7 + i * 1.2; k.box('solid', c, 0.8, 0.12, 1.4, x, 0.42, 0.7).box('solid', c, 0.8, 0.12, 0.95, x, 0.68, -0.3, 0, 0.6); for (const z of [0.1, 1.2]) k.box('solid', Y.white, 0.7, 0.42, 0.08, x, 0, z); });
        if (l > 1) { for (const x of [0.5, 2.2]) k.cyl('solid', Y.woodDark, 0.09, 0.11, 1.9, x, 0, -0.9, 8); [[0.75, 1.35], [1.05, 1.05], [1.35, 0.95], [1.65, 1.05], [1.95, 1.35]].forEach(([x, y], i) => k.box('solid', i % 2 ? '#ffffff' : '#ff8f4a', 0.32, 0.08, 1, x, y, -0.9, 0, 0, (i - 2) * 0.35)); }
        if (l > 2) { for (const [x, z] of [[-2.2, -1.6], [2.2, -1.6], [-2.2, 1.6], [2.2, 1.6]]) k.cyl('solid', Y.white, 0.06, 0.07, z < 0 ? 2.9 : 2.3, x, 0, z, 6); k.box('solid', '#ffd166', 4.6, 0.07, 3.35, 0, 2.55, 0, 0, 0.185); }
    },
    // Hudba: lavička s rádiem, kytara a bedna, pódium
    hudba(k, l) {
        const Y = YARD_KIT; if (l < 3) { Y.ground(k, '#9aa0b3', 4.6, 3.2); }
        const y = l > 2 ? 0.55 : 0.14; if (l > 2) k.box('solid', Y.woodDark, 5.2, 0.5, 3.4, 0, 0, 0).box('solid', Y.wood, 5.3, 0.08, 3.5, 0, 0.48, 0).box('neon', '#ff6bb5', 5.2, 0.08, 0.06, 0, 0.3, 1.76);
        k.box('solid', '#c8452f', 0.9, 0.5, 0.4, -1.6, y + 0.5, 0).box('solid', Y.wood, 1.3, 0.5, 0.6, -1.6, y, 0).ball('bare', '#ffd166', 0.14, -1.8, y + 0.76, 0.16).cyl('solid', Y.steel, 0.02, 0.02, 0.7, -1.25, y + 1, 0, 4);
        if (l > 1) { k.box('solid', '#22252f', 0.9, 1.2, 0.7, 1.9, y, -0.5).ball('bare', '#5d6072', 0.26, 1.9, y + 0.4, -0.2).ball('bare', '#5d6072', 0.18, 1.9, y + 0.9, -0.2); k.cyl('solid', Y.steel, 0.03, 0.03, 1.5, 0.2, y, 0.6, 6).ball('bare', '#22252f', 0.11, 0.2, y + 1.55, 0.6).box('solid', '#e0a21c', 0.5, 0.6, 0.14, 0.9, y + 0.1, -0.2, 0, -0.2).box('solid', Y.woodDark, 0.1, 0.9, 0.08, 0.9, y + 0.65, -0.33, 0, -0.2); }
        if (l > 2) { for (const x of [-2.5, 2.5]) k.box('solid', Y.dark, 0.16, 3.1, 0.16, x, 0.5, -1.5); k.box('solid', '#7a4fc0', 5.1, 2, 0.08, 0, 1.1, -1.55).box('solid', Y.dark, 5.4, 0.2, 0.3, 0, 3.5, -1.5); for (let i = 0; i < 5; i++) k.ball('neon', ['#ffd166', '#6ee7c8', '#ff6bb5'][i % 3], 0.16, -2 + i, 3.4, -1.25); }
    },
    // Kocour: pelíšek, škrabadlo, domeček. Kocour je u toho vždycky.
    kocour(k, l) {
        const Y = YARD_KIT, O = '#f08a3c', cat = (x, y, z) => k.box('bare', O, 0.42, 0.5, 0.6, x, y, z).ball('bare', O, 0.27, x, y + 0.72, z + 0.2).box('bare', '#ffffff', 0.24, 0.28, 0.06, x, y + 0.06, z + 0.31).add('bare', O, new k.T.ConeGeometry(0.1, 0.2, 4), x - 0.14, y + 1, z + 0.2).add('bare', O, new k.T.ConeGeometry(0.1, 0.2, 4), x + 0.14, y + 1, z + 0.2).box('bare', O, 0.1, 0.6, 0.1, x + 0.1, y + 0.1, z - 0.42, 0, -0.5).ball('bare', '#1b1b22', 0.045, x - 0.1, y + 0.77, z + 0.45).ball('bare', '#1b1b22', 0.045, x + 0.1, y + 0.77, z + 0.45);
        k.cyl('solid', '#7a4fc0', 0.75, 0.8, 0.26, -0.9, 0, 0.8, 16).cyl('solid', '#ffd3e2', 0.55, 0.55, 0.06, -0.9, 0.24, 0.8, 16); cat(-0.9, 0.28, 0.75);
        if (l > 1) { k.box('solid', '#39436b', 1, 0.14, 1, 1, 0, 0.9).cyl('solid', '#d9c39a', 0.16, 0.16, 1.5, 1, 0.14, 0.9, 10).box('solid', '#6ee7c8', 0.95, 0.12, 0.8, 1, 1.6, 0.9).ball('bare', '#ff5c8a', 0.13, 1.35, 1.2, 1.25); }
        if (l > 2) { k.box('solid', '#ff8fb5', 1.9, 1.2, 1.3, 0, 0, -0.9).box('bare', '#22252f', 0.6, 0.72, 0.06, 0, 0, -0.23).box('solid', '#c8452f', 2.2, 0.12, 1, 0, 1.45, -0.5, 0, 0.6).box('solid', '#c8452f', 2.2, 0.12, 1, 0, 1.45, -1.3, 0, -0.6).box('neon', '#ffd166', 0.5, 0.16, 0.06, 0, 0.88, -0.23); }
    },
    // Nástěnka: tabule, pohledy pod stříškou, mapa cest s vlaječkami
    nastenka(k, l) {
        const Y = YARD_KIT, C = ['#38bdf8', '#ff6bb5', '#ffd166', '#62e08a', '#ff8f4a', '#ffffff']; Y.ground(k, '#b9bfcc', 3.2, 2);
        for (const x of [-1.25, 1.25]) k.box('solid', Y.woodDark, 0.16, 2.4, 0.16, x, 0, 0); k.box('solid', '#d3a063', 2.4, 1.3, 0.1, 0, 0.95, 0);
        for (let i = 0; i < (l > 1 ? 8 : 3); i++) k.box('bare', C[i % 6], 0.42, 0.3, 0.04, -0.85 + (i % 4) * 0.56, 1.75 - (i >> 2) * 0.5, 0.07, 0, 0, (i % 3 - 1) * 0.1);
        if (l > 1) k.box('solid', '#c8452f', 3, 0.1, 0.75, 0, 2.5, 0.3, 0, 0.45).box('solid', '#c8452f', 3, 0.1, 0.75, 0, 2.5, -0.3, 0, -0.45);
        if (l > 2) { k.box('solid', '#3a86c8', 2.8, 0.08, 1.1, 0, 0.5, 1.35, 0, 0.5).box('bare', '#62b06a', 1.3, 0.1, 0.6, -0.3, 0.52, 1.35, 0, 0.5); for (const x of [-1.2, 1.2]) k.box('solid', Y.woodDark, 0.12, 0.6, 0.12, x, 0, 1.3); [[-0.7, 0.3], [-0.2, 0], [0.3, 0.2]].forEach(([x, z], i) => k.cyl('bare', Y.white, 0.02, 0.02, 0.5, x, 0.55, 1.35 + z, 4).box('bare', C[i], 0.24, 0.16, 0.03, x + 0.12, 0.92, 1.35 + z)); }
    },
    // Šatna venku: šňůra s ručníky, venkovní sprcha, sauna
    sprchy(k, l) {
        const Y = YARD_KIT; for (const x of [-2, 1.9]) k.cyl('solid', Y.white, 0.06, 0.07, 2, x, 0, 1.2, 6); k.box('solid', Y.white, 3.9, 0.03, 0.03, -0.05, 1.9, 1.2);
        ['#ff6bb5', '#38bdf8', '#ffd166', '#62e08a'].forEach((c, i) => k.box('solid', c, 0.62, 0.95, 0.04, -1.45 + i * 0.9, 0.95, 1.2, 0, 0, i % 2 ? 0.03 : -0.03));
        if (l > 1) k.box('solid', '#d9e6f2', 1.1, 0.1, 1.1, 1.5, 0, -0.9).box('solid', '#38bdf8', 1.1, 2, 0.08, 1.5, 0.1, -1.4).box('solid', '#38bdf8', 0.08, 2, 1.1, 2.05, 0.1, -0.9).cyl('solid', Y.steel, 0.04, 0.04, 2.3, 1.5, 0, -1.3, 6).cyl('solid', Y.steel, 0.2, 0.2, 0.06, 1.5, 2.25, -1.05, 10);
        if (l > 2) { k.tube('solid', Y.wood, 1.05, 2.5, -0.7, 1.05, -0.8, 'x', 14); for (const x of [-1.6, -0.7, 0.2]) k.tube('solid', Y.dark, 1.08, 0.08, x, 1.05, -0.8, 'x', 14); k.cyl('solid', Y.dark, 0.1, 0.1, 0.9, -1.4, 1.9, -0.8, 8).box('lit', '#ffd998', 0.06, 0.6, 0.6, 0.58, 0.9, -0.8).box('solid', Y.woodDark, 2, 0.2, 1.4, -0.7, 0, -0.8); }
    },
    // Káva: stánek na kole, slunečníky, celá kavárnička
    kava(k, l) {
        const Y = YARD_KIT; Y.ground(k, '#cdb58c', 4.4, 3.6); const big = l > 2;
        if (!big) { k.box('solid', '#7a4b2f', 1.7, 1, 0.9, -0.9, 0.35, -0.8).box('solid', '#ffd998', 1.8, 0.08, 1, -0.9, 1.35, -0.8).tube('solid', Y.dark, 0.34, 0.1, -1.4, 0.34, -0.3, 'z', 14).tube('solid', Y.dark, 0.34, 0.1, -0.4, 0.34, -0.3, 'z', 14).box('solid', Y.steel, 0.5, 0.45, 0.4, -0.9, 1.43, -0.8); Y.parasol(k, -0.1, -0.9, '#c8452f'); }
        else { k.box('solid', '#7a4b2f', 3.6, 2.3, 1.6, 0, 0.1, -0.95).box('bare', '#2a1a12', 2.4, 0.95, 0.06, 0, 1.1, -0.13).box('lit', '#ffd998', 2.2, 0.16, 0.08, 0, 1.85, -0.1).box('solid', '#ffd998', 2.7, 0.1, 0.5, 0, 1, 0.05).box('solid', '#4a2d1d', 3.9, 0.16, 1.9, 0, 2.4, -0.95); for (let i = 0; i < 7; i++) k.box('solid', i % 2 ? '#ffffff' : '#c8452f', 0.52, 0.06, 0.9, -1.56 + i * 0.52, 2.15, 0.2, 0, 0.35); k.cyl('solid', Y.white, 0.34, 0.24, 0.5, 0, 2.56, -0.9, 14).cyl('bare', '#4a2d1d', 0.28, 0.28, 0.04, 0, 3.04, -0.9, 14); }
        if (l > 1) for (const x of big ? [-1.4, 1.4] : [1.3]) { k.cyl('solid', Y.white, 0.42, 0.42, 0.06, x, 0.75, 1.05, 14).cyl('solid', Y.dark, 0.04, 0.04, 0.75, x, 0, 1.05, 6); Y.parasol(k, x, 1.05, '#35c98a', '#ffffff', 1); for (const s of [-0.65, 0.65]) k.cyl('solid', Y.wood, 0.2, 0.2, 0.46, x + s, 0, 1.15, 10); }
    },
    // Zeleň: truhlíky podél věže, stromky v květináčích, záhony kolem stromů u parkoviště
    zelen(k, l) {
        const Y = YARD_KIT; for (const x of [-5.6, -2.6, 2.6, 5.6]) Y.flowers(k, x, 0, 2.4, 0.9);
        if (l > 1) for (const x of [-7.4, 7.4]) k.cyl('solid', '#ffffff', 0.5, 0.36, 0.7, x, 0, 0, 12).cyl('solid', '#6b4b34', 0.07, 0.07, 0.8, x, 0.7, 0, 6).ball('leaf', '#4fa55f', 0.55, x, 1.9, 0);
        if (l > 2) { const c = ['#ff5c8a', '#ffd166', '#ffffff', '#b48cff', '#ff8f4a']; for (const x of [-18, 6, 18]) for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; k.cyl('bare', c[i % 5], 0.22, 0.1, 0.24, x + 4 + Math.cos(a) * 1.15, 0.16, 42.6 + Math.sin(a) * 1.15, 6).box('leaf', '#4fa55f', 0.5, 0.16, 0.5, x + 4 + Math.cos(a) * 1.15, 0, 42.6 + Math.sin(a) * 1.15, a); } }
    },
    // Porada venku: stolky u věže
    zasedani(k, l) { const Y = YARD_KIT; for (let i = 0; i < l; i++) { const z = 2 - i * 2.2; k.cyl('solid', Y.white, 0.42, 0.42, 0.06, 0, 0.75, z, 14).cyl('solid', Y.dark, 0.04, 0.04, 0.75, 0, 0, z, 6); Y.parasol(k, 0, z, ['#5b8cff', '#ff8f4a', '#35c98a'][i], '#ffffff', 0.95); for (const s of [-0.6, 0.6]) k.cyl('solid', Y.wood, 0.17, 0.17, 0.45, 0, 0, z + s, 8); } },
    // Firemní vlajky u silnice
    stul(k, l) { const C = ['#1c2f63', '#ffc21a', '#ff6bb5']; for (let i = 0; i < l; i++) { const x = -2 + i * 2; k.cyl('solid', '#b9bfcc', 0.4, 0.5, 0.3, x, 0, 0, 10).cyl('solid', '#f4f6fa', 0.06, 0.09, 7.4, x, 0, 0, 8).ball('bare', '#ffc21a', 0.16, x, 7.5, 0); for (let j = 0; j < 3; j++) { const z = [0.07, 0, 0.07][j], a = [-0.24, 0.24, -0.24][j]; k.box('bare', C[i], 0.56, 1.2, 0.05, x + 0.34 + j * 0.53, 6, z, a).box('bare', C[(i + 1) % 3], 0.57, 0.26, 0.08, x + 0.34 + j * 0.53, 6.47, z, a); } } },
    // Rozcestník, pak mapa na desce, nakonec velký glóbus
    mapa(k, l) {
        const Y = YARD_KIT; k.cyl('solid', Y.woodDark, 0.09, 0.11, 3, -0.7, 0, 0.5, 8); [['#ffc21a', 2.5, 0.3], ['#38bdf8', 2.05, -0.5], ['#ff6bb5', 1.6, 0.9]].forEach(([c, y, a]) => k.box('solid', c, 1.3, 0.32, 0.08, -0.7 + Math.cos(a) * 0.45, y, 0.5 - Math.sin(a) * 0.45, a));
        if (l === 2) k.box('solid', '#3a86c8', 1.4, 0.95, 0.08, 0.6, 0.9, -0.3).box('bare', '#62b06a', 0.8, 0.5, 0.05, 0.5, 1.15, -0.24).box('solid', Y.dark, 0.1, 0.9, 0.1, 0.6, 0, -0.3);
        if (l > 2) { k.cyl('solid', Y.stone, 0.6, 0.75, 0.8, 0.5, 0, -0.4, 14).add('solid', '#ffc21a', new k.T.TorusGeometry(1.02, 0.05, 6, 24), 0.5, 1.95, -0.4, 0, 0, 0.4).add('bare', '#3a86c8', new k.T.SphereGeometry(0.9, 18, 14), 0.5, 1.95, -0.4); [[0.5, 0.3, 0.45], [-0.2, 0.6, 0.4], [1.7, 0.1, 0.42], [3, 0.4, 0.5], [4.2, -0.3, 0.4], [0.9, -0.5, 0.35]].forEach(([a, e, r]) => k.ball('bare', '#62b06a', r, 0.5 + Math.sin(a) * Math.cos(e) * 0.56, 1.95 + Math.sin(e) * 0.56, -0.4 + Math.cos(a) * Math.cos(e) * 0.56)); }
    },
    // Z vitríny: první dodávka na podstavci (auto přidá scéna) a zlatý volant
    dodavka(k) { k.box('solid', '#b9bfcc', 3.4, 0.5, 6.8, 0, 0, 0).box('solid', '#1c2f63', 3.5, 0.16, 6.9, 0, 0.5, 0).box('neon', '#ffc21a', 1.6, 0.3, 0.06, 0, 0.12, 3.43); },
    tisic(k) { const G = '#ffc21a'; k.cyl('solid', '#1c2f63', 0.7, 0.85, 0.9, 0, 0, 0, 14).cyl('solid', G, 0.1, 0.14, 0.7, 0, 0.9, 0, 8).add('bare', G, new k.T.TorusGeometry(0.85, 0.11, 8, 28), 0, 2.4, 0).cyl('bare', G, 0.2, 0.2, 0.2, 0, 2.3, 0, 12); for (const a of [Math.PI / 2, Math.PI * 7 / 6, Math.PI * 11 / 6]) k.box('bare', G, 0.85, 0.12, 0.1, Math.cos(a) * 0.42, 2.34 + Math.sin(a) * 0.42, 0, 0, 0, a); }
};
