// ============================================================
// PODOBA NÁVĚSŮ VE 3D
// Deset návěsů z TRAILERS_DB podle jejich fotek. Rozměry drží meze z getBaseRig (z od -8,1 do 4,1, šířka 2,6),
// takže jízdy, couvání k rampě a hlídání srážek se nemění. Neznámý návěs staví dál base3d.js.
// Načíst hned po models3d.js.
// ============================================================

// Klíč návěsu podle názvu. Stačí část názvu, ojetiny mívají přívažek.
function getTrailerKind(name) {
    const t = String(name || '').toUpperCase();
    const map = [['tank', /CISTERNA/], ['tipper', /SKLOPKA/], ['heavy', /NADROZM/], ['low', /PODVAL/], ['cars', /AUTOP/], ['wood', /KLANIC|DŘEVO/], ['train', /VLAK/], ['cold', /FRIGO|CHLAD/], ['mega', /MEGA/], ['curtain', /PLACHTA/]];
    const hit = map.find(m => m[1].test(t)); return hit ? hit[0] : null;
}

// Firemní nápis na boku: šířka, výška, x, y, z (z od středu vozu). null = na tenhle návěs se nápis nedává.
function getTrailerSign(name) {
    const at = { curtain: [7.6, 0.86, 1.3, 1.86, -2.9], mega: [7.6, 0.86, 1.3, 1.86, -2.9], cold: [7.6, 0.86, 1.3, 1.86, -2.9] }[getTrailerKind(name)];
    return at ? { text: 'JIRSTAN LOGISTICS', w: at[0], h: at[1], x: at[2], y: at[3], z: at[4] } : null;
}

(function () {
    const dark = '#1d212b', frame = '#2a3040', steel = '#98a3bd', chrome = '#d3d9e6', white = '#eef1f7', navy = '#1c2f63', gold = '#ffc21a', red = '#d6231c', win = '#2b3f63', blue = '#1f7fe0';
    const both = f => { f(-1); f(1); };

    // --- Společné díly ---
    function wheels(k, zs, r = 0.52, x = 1, w = 0.5) {
        for (const z of zs) {
            both(s => k.tube('solid', '#15171f', r, w, s * x, r, z, 'x', 16).tube('solid', chrome, r * 0.54, w + 0.04, s * x, r, z, 'x', 10).tube('solid', dark, r * 0.2, w + 0.1, s * x, r, z, 'x', 8));
            k.tube('solid', frame, 0.09, 1.6, 0, r, z, 'x', 6);
        }
    }
    function guards(k, zs, r = 0.52) { for (const z of zs) both(s => k.box('solid', dark, 0.56, 0.06, r * 2 + 0.08, s, r * 2 + 0.05, z)); } // blatníky
    function rear(k, z = -7.95, y = 0.66) { // zadní nárazník, světla a výstražné desky
        k.box('solid', dark, 2.46, 0.2, 0.12, 0, y - 0.16, z);
        both(s => {
            k.box('neon', '#e0303f', 0.42, 0.17, 0.05, s * 0.98, y - 0.14, z - 0.08).box('neon', '#ff9f2e', 0.14, 0.17, 0.05, s * 0.66, y - 0.14, z - 0.08);
            for (let i = 0; i < 3; i++) k.box('solid', i % 2 ? white : red, 0.17, 0.2, 0.03, s * (0.2 + i * 0.17), y - 0.16, z - 0.07);
        });
    }
    function legs(k, z = 0.7) { both(s => k.box('solid', steel, 0.15, 0.78, 0.15, s * 0.82, 0.16, z).box('solid', dark, 0.36, 0.07, 0.36, s * 0.82, 0.1, z)); k.tube('solid', steel, 0.04, 1.6, 0, 0.55, z, 'x', 6); }
    function chassis(k, z0 = -7.9, z1 = 3.55, y = 0.86) { both(s => k.box('solid', frame, 0.16, 0.3, z1 - z0, s * 0.5, y, (z0 + z1) / 2)); for (let z = z0 + 0.5; z < z1; z += 1.45) k.box('solid', frame, 2.3, 0.1, 0.1, 0, y + 0.16, z); k.box('solid', dark, 1.5, 0.08, 1.5, 0, y - 0.03, 2.85); }
    function sideRails(k, z0 = -3.45, z1 = 0.2) { both(s => { for (const y of [0.5, 0.78]) k.box('solid', steel, 0.05, 0.12, z1 - z0, s * 1.2, y, (z0 + z1) / 2); }); }
    function markers(k, z0, z1, y) { both(s => { for (let z = z0; z <= z1; z += 2.1) k.box('neon', '#ff9f2e', 0.04, 0.08, 0.16, s * 1.27, y, z); }); }
    function beacon(k, x, y, z) { k.cyl('neon', '#ffb020', 0.12, 0.14, 0.2, x, y, z, 10); }
    // Průřez (x, y) vytažený podél vozu
    function prism(k, kind, color, pts, z0, z1) {
        const T = k.T, g = new T.ExtrudeGeometry(new T.Shape(pts.map(p => new T.Vector2(p[0], p[1]))), { depth: z1 - z0, bevelEnabled: false });
        return k.add(kind, color, g, 0, 0, z0);
    }
    // Znak firmy: zeměkoule v kruhu
    function globe(k, x, y, z, r = 0.5) {
        both(s => {
            k.tube('solid', white, r * 1.14, 0.03, s * x, y, z, 'x', 24).tube('solid', blue, r, 0.05, s * x, y, z, 'x', 24);
            for (const q of [0.45, 1]) { const g = new k.T.TorusGeometry(r * 0.9, r * 0.05, 5, 24); g.scale(q, 1, 1); k.add('solid', white, g, s * (x + 0.03), y, z, 0, Math.PI / 2); } // poledníky
            k.box('solid', white, 0.03, r * 1.8, r * 0.09, s * (x + 0.03), y - r * 0.9, z); for (const [d, w] of [[-0.45, 1.6], [0, 1.8], [0.45, 1.6]]) k.box('solid', white, 0.03, r * 0.09, r * w, s * (x + 0.03), y + d * r - r * 0.045, z);
        });
    }
    // Zadní vrata se zámkovými tyčemi
    function doors(k, color, y0, y1, z = -8.0) {
        const h = y1 - y0; k.box('solid', color, 2.5, h, 0.05, 0, y0, z).box('solid', dark, 0.04, h, 0.03, 0, y0, z - 0.04);
        both(s => { for (const x of [0.32, 0.86]) { k.tube('solid', chrome, 0.03, h - 0.14, s * x, (y0 + y1) / 2, z - 0.06, 'y', 6); k.box('solid', dark, 0.3, 0.07, 0.05, s * x, y0 + h * 0.36, z - 0.08); } for (let i = 0; i < 4; i++) k.box('solid', steel, 0.14, 0.09, 0.05, s * 1.18, y0 + 0.2 + i * (h - 0.5) / 3, z - 0.04); });
    }
    // Malé osobní auto, předek míří na +z
    function car(k, color, y, z, tilt = 0, back = 1) {
        const T = k.T, m = k.base.clone(), low = new T.Shape([[-1.7, 0.2], [1.7, 0.2], [1.72, 0.5], [1.55, 0.66], [0.75, 0.76], [-1.6, 0.8], [-1.72, 0.6]].map(p => new T.Vector2(p[0], p[1]))), top = new T.Shape([[-1.35, 0.76], [0.85, 0.74], [0.2, 1.2], [-0.85, 1.22]].map(p => new T.Vector2(p[0], p[1])));
        k.base = m.clone().multiply(new T.Matrix4().makeTranslation(0, y, z)).multiply(new T.Matrix4().makeRotationX(tilt)).multiply(new T.Matrix4().makeRotationY(back > 0 ? 0 : Math.PI));
        const side = (kind, c, shape, w) => { const g = new T.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(-Math.PI / 2); k.add(kind, c, g, 0, 0, 0); };
        side('solid', color, low, 1.66); side('glass', win, top, 1.42); k.box('solid', color, 1.44, 0.05, 1.02, 0, 1.2, -0.33);
        both(s => { for (const q of [-1.05, 1.08]) k.tube('solid', '#15171f', 0.29, 0.2, s * 0.76, 0.27, q, 'x', 12).tube('solid', chrome, 0.16, 0.23, s * 0.76, 0.27, q, 'x', 8); k.box('lit', '#fff3c9', 0.34, 0.1, 0.05, s * 0.58, 0.5, 1.7).box('neon', '#e0303f', 0.34, 0.1, 0.05, s * 0.58, 0.6, -1.69); });
        k.base = m;
    }

    // --- Návěsy ---
    const AXLES = [-4.2, -5.4, -6.6];
    // Skříň s plachtou: svislé popruhy s přezkami a jemné sklady
    function curtain(k, { y0, y1, cloth, fold, band, trim, z0 = -7.95, z1 = 3.65 }) {
        const L = z1 - z0, m = (z0 + z1) / 2;
        k.box('solid', cloth, 2.46, y1 - y0, L, 0, y0, m).box('solid', white, 2.52, 0.14, L + 0.04, 0, y1 - 0.02, m).box('solid', steel, 2.54, 0.12, L + 0.04, 0, y0 - 0.06, m);
        k.box('solid', band, 2.5, 0.96, L - 0.1, 0, 1.38, m).box('neon', trim, 2.52, 0.07, L - 0.1, 0, 2.36, m);
        both(s => {
            for (let i = 0, n = 20; i <= n; i++) { const z = z0 + 0.25 + i * (L - 0.5) / n; k.box('solid', fold, 0.05, y1 - 2.5, 0.07, s * 1.225, 2.44, z); if (i % 2 === 0) k.box('solid', dark, 0.03, 0.34, 0.05, s * 1.265, y0 - 0.08, z).box('solid', chrome, 0.05, 0.09, 0.1, s * 1.27, y0 + 0.12, z); }
            for (const z of [z0 + 0.06, z1 - 0.06]) k.box('solid', white, 0.09, y1 - y0, 0.14, s * 1.24, y0, z);
        });
        doors(k, white, y0, y1 - 0.02); globe(k, 1.255, 1.86, 2.6, 0.62);
    }
    const BUILD = {
        curtain(k) { chassis(k); curtain(k, { y0: 1.16, y1: 3.95, cloth: '#d9dee7', fold: '#bcc4d1', band: navy, trim: gold }); sideRails(k); legs(k); wheels(k, AXLES); rear(k); markers(k, -7, 3, 1.0); },
        // Nižší podlaha, menší kola a vyšší střecha: poznáš ho podle objemu
        mega(k) {
            chassis(k, -7.9, 3.55, 0.62); curtain(k, { y0: 0.9, y1: 4.0, cloth: '#2f6fd0', fold: '#255bb0', band: navy, trim: '#7fdbe8' });
            both(s => k.box('solid', navy, 0.06, 0.42, 3.5, s * 1.2, 0.36, -1.5)); k.box('solid', '#7fdbe8', 2.53, 0.1, 11.62, 0, 3.72, -2.15);
            legs(k, 0.75); wheels(k, AXLES, 0.42); rear(k); markers(k, -7, 3, 0.74);
        },
        cold(k) {
            const z0 = -7.95, z1 = 3.55, L = z1 - z0, m = (z0 + z1) / 2; chassis(k);
            k.box('solid', '#f7fafd', 2.5, 2.82, L, 0, 1.14, m).box('solid', chrome, 2.54, 0.1, L + 0.03, 0, 1.1, m).box('solid', chrome, 2.54, 0.08, L + 0.03, 0, 3.92, m).box('solid', navy, 2.52, 0.96, L - 0.12, 0, 1.38, m);
            both(s => { // ledové pruhy směrem dozadu
                [['#2aa8c9', 0], ['#7fdbe8', 0.5], ['#bfeffa', 0.95]].forEach(([c, d]) => k.box('solid', c, 0.03, 1.72, 0.3, s * 1.262, 2.26, -5.4 - d, 0, 0.45));
                k.box('solid', '#e4eaf2', 0.06, 0.6, 4.6, s * 1.22, 0.48, -1.35).box('solid', '#2aa8c9', 0.07, 0.07, 4.6, s * 1.225, 0.98, -1.35); // hladký bok pod skříní
                k.box('solid', steel, 0.04, 1.0, 0.5, s * 0.86, 2.55, 3.88);
            });
            k.box('solid', white, 2.05, 1.5, 0.5, 0, 2.3, 3.8).box('solid', dark, 1.8, 0.52, 0.06, 0, 3.12, 4.05); // chladicí jednotka s větráky
            both(s => { k.tube('solid', '#0f1218', 0.36, 0.05, s * 0.46, 2.72, 4.06, 'z', 18).tube('solid', steel, 0.1, 0.08, s * 0.46, 2.72, 4.07, 'z', 8); for (let i = 0; i < 2; i++) k.box('solid', steel, 0.62, 0.05, 0.04, s * 0.46, 2.695, 4.08, 0, 0, i * Math.PI / 2 + 0.4); });
            k.box('neon', '#7fdbe8', 0.7, 0.06, 0.05, 0, 3.67, 4.06);
            doors(k, '#e3e8f0', 1.18, 3.9); globe(k, 1.265, 1.86, 2.6, 0.62); legs(k); wheels(k, AXLES); guards(k, AXLES); rear(k); markers(k, -7, 3, 1.0);
        },
        wood(k) {
            chassis(k); k.box('solid', dark, 2.4, 0.12, 11.4, 0, 1.14, -2.2); legs(k); wheels(k, AXLES); guards(k, AXLES); rear(k);
            k.box('solid', dark, 2.45, 2.35, 0.16, 0, 1.2, 3.45); for (let i = 0; i < 5; i++) k.box('solid', steel, 2.3, 0.05, 0.05, 0, 1.55 + i * 0.4, 3.55);
            for (const z of [2.5, 0.9, -1.1, -2.9, -4.9, -6.9]) { k.box('solid', dark, 2.5, 0.16, 0.22, 0, 1.24, z); both(s => k.box('solid', '#e23b2a', 0.12, 2.35, 0.16, s * 1.2, 1.3, z).box('solid', white, 0.13, 0.16, 0.17, s * 1.2, 3.3, z)); }
            const bark = ['#8a5a34', '#9c6a3e', '#7a4e2c'], rows = [[4, 0.29, 1.69], [4, 0.27, 2.19], [3, 0.3, 2.68], [2, 0.29, 3.18]]; let n = 0;
            for (const [count, r, y] of rows) for (let i = 0; i < count; i++) {
                const x = (i - (count - 1) / 2) * 0.565, short = (n * 7 % 5) * 0.14, z = -2.25 + (n * 3 % 5 - 2) * 0.07; n++;
                k.tube('solid', bark[n % 3], r, 10.6 - short, x, y, z, 'z', 9).tube('solid', '#e6bd84', r * 0.86, 10.66 - short, x, y, z, 'z', 9).tube('solid', '#c08e52', r * 0.36, 10.7 - short, x, y, z, 'z', 7);
            }
        },
        tipper(k) {
            const z0 = -7.75, z1 = 3.3, body = '#2b3038', rib = '#404752';
            chassis(k); legs(k); wheels(k, AXLES); guards(k, AXLES); rear(k);
            prism(k, 'solid', body, [[-0.85, 1.2], [0.85, 1.2], [1.24, 1.62], [1.24, 3.1], [-1.24, 3.1], [-1.24, 1.62]], z0, z1);
            both(s => { for (let i = 0; i < 9; i++) k.box('solid', rib, 0.08, 1.46, 0.16, s * 1.25, 1.62, z0 + 0.55 + i * 1.24); k.box('solid', gold, 0.12, 0.12, z1 - z0 + 0.1, s * 1.24, 3.06, (z0 + z1) / 2); });
            for (const z of [z0, z1]) k.box('solid', gold, 2.6, 0.12, 0.12, 0, 3.06, z);
            const heap = [[-1.18, 3.05], [1.18, 3.05], [0.7, 3.36], [0.1, 3.5], [-0.55, 3.38]]; prism(k, 'solid', '#b3a48c', heap, z0 + 0.3, z1 - 0.3); // náklad štěrku
            for (let i = 0; i < 16; i++) k.ball('solid', ['#c4b69e', '#998a71', '#ab9c84'][i % 3], 0.26 + (i % 4) * 0.05, Math.sin(i * 2.3) * 0.6, 3.22, z0 + 0.8 + i * 0.63);
            k.box('solid', '#383f4a', 2.3, 1.75, 0.08, 0, 1.3, z0 - 0.06); both(s => { k.box('solid', '#ff8f3a', 0.14, 1.2, 0.05, s * 0.95, 1.5, z0 - 0.12).box('solid', steel, 0.05, 1.6, 0.06, s * 0.35, 1.36, z0 - 0.12); });
            k.tube('solid', chrome, 0.16, 1.9, 0, 2.15, 3.62, 'y', 12).tube('solid', gold, 0.2, 0.6, 0, 1.45, 3.62, 'y', 12); globe(k, 1.3, 2.36, -2.23, 0.52); // píst a znak
        },
        cars(k) {
            const r = '#d2262b', slope = 0.035;
            both(s => {
                k.box('solid', r, 0.14, 0.34, 11.2, s * 1.17, 0.78, -2.3).box('solid', r, 0.12, 0.2, 11.4, s * 1.17, 2.52, -2.2, 0, slope);
                for (const z of [3.2, 0.5, -2.7, -7.2]) k.box('solid', r, 0.14, 1.75 - (z + 7.2) * slope * 0.9 + 0.1, 0.18, s * 1.17, 0.9, z);
                for (const [z, a] of [[1.85, 0.75], [-1.1, -0.75], [-4.9, 0.5]]) k.box('solid', r, 0.08, 0.1, 2.5, s * 1.17, 1.72, z, 0, a);
                k.box('solid', '#565e70', 0.62, 0.08, 11.2, s * 0.72, 1.02, -2.3).box('solid', '#565e70', 0.62, 0.08, 11.4, s * 0.72, 2.68, -2.2, 0, slope);
                for (let i = 0; i < 6; i++) k.box('solid', gold, 0.03, 0.42, 0.04, s * 1.2, 2.85 - (2.8 - i * 2) * slope, 2.8 - i * 2);
                k.box('solid', gold, 0.04, 0.04, 11, s * 1.2, 3.24, -2.2, 0, slope);
            });
            for (let z = 3; z > -8; z -= 1.8) k.box('solid', frame, 2.3, 0.08, 0.12, 0, 0.9, z);
            wheels(k, [-3.9, -5.0], 0.42, 1.02, 0.42); rear(k, -7.95, 0.74); legs(k, 1.6);
            const deck = z => 2.76 - (z + 2.2) * Math.tan(slope);
            [['#f4f6fa', 1.6], ['#3a7be0', -2.2], ['#eceff5', -6.0]].forEach(([c, z]) => car(k, c, deck(z), z, slope));
            [['#2f9e5f', 1.55], ['#ffb020', -2.25], ['#ff6a1f', -6.05]].forEach(([c, z]) => car(k, c, 1.1, z));
        },
        tank(k) {
            const y = 2.42, r = 1.2, z0 = -7.2, z1 = 3.1, L = z1 - z0, m = (z0 + z1) / 2, sh = '#c6cedb';
            chassis(k); legs(k); wheels(k, AXLES); guards(k, AXLES); rear(k);
            k.tube('glass', sh, r, L, 0, y, m, 'z', 28);
            for (const [z, d] of [[z0, -1], [z1, 1]]) { const g = new k.T.SphereGeometry(r, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1, 0.36, 1); k.add('glass', '#b4bdcc', g, 0, y, z, d * Math.PI / 2); }
            for (let i = 0; i < 7; i++) k.tube('glass', i === 0 || i === 6 ? '#8b95a8' : '#e2e7ef', r + 0.035, 0.12, 0, y, z0 + 0.1 + i * (L - 0.2) / 6, 'z', 28);
            for (const z of [z0 + 0.95, z1 - 0.95]) k.tube('solid', blue, r + 0.02, 0.36, 0, y, z, 'z', 28);
            for (const z of [2.4, -0.4, -3.4, -6.2]) k.box('solid', frame, 1.9, 0.42, 0.24, 0, 1.12, z); // sedla
            k.box('solid', dark, 0.95, 0.06, L - 0.5, 0, y + r + 0.02, m); // lávka se zábradlím a poklopy
            both(s => { k.box('solid', chrome, 0.04, 0.04, L - 0.6, s * 0.5, 4.02, m); for (let i = 0; i < 6; i++) k.box('solid', chrome, 0.04, 0.4, 0.04, s * 0.5, 3.64, z0 + 0.5 + i * (L - 1) / 5); });
            for (const z of [1.5, -2, -5.4]) k.cyl('solid', steel, 0.27, 0.3, 0.2, 0, 3.66, z, 14).cyl('solid', red, 0.09, 0.09, 0.08, 0, 3.86, z, 8);
            both(s => k.tube('solid', '#e8ecf3', 0.13, 6.2, s * 1.1, 1.3, -0.4, 'z', 10)); // hadice
            for (let i = 0; i < 7; i++) k.box('solid', chrome, 0.5, 0.04, 0.05, -0.75, 1.0 + i * 0.4, -7.72); // žebřík
            for (const x of [-1.0, -0.5]) k.box('solid', chrome, 0.05, 2.7, 0.05, x, 0.95, -7.72);
            k.box('solid', '#ff8a1f', 0.72, 0.5, 0.04, 0.72, 1.0, -7.92).box('solid', dark, 0.62, 0.05, 0.05, 0.72, 1.23, -7.93); both(s => k.box('solid', '#ff8a1f', 0.04, 0.44, 0.66, s * 1.2, 0.5, -1.4)); // výstražné tabulky
            globe(k, r, y, -2.05, 0.66);
        },
        low(k) {
            const y = '#f2b418', red2 = '#c9252b';
            k.box('solid', red2, 2.2, 0.42, 2.7, 0, 1.12, 2.45).box('solid', red2, 2.3, 0.3, 1.5, 0, 0.74, 0.72, 0, -0.62).box('solid', red2, 2.5, 0.24, 6.1, 0, 0.42, -2.65).box('solid', '#6b4b34', 2.36, 0.06, 6, 0, 0.66, -2.65).box('solid', red2, 2.4, 0.3, 2.9, 0, 0.88, -6.5);
            wheels(k, [-5.3, -6.15, -7.0, -7.65].map(z => z + 0.05), 0.38, 1.0, 0.46); rear(k, -8.0, 0.96);
            both(s => { k.box('solid', dark, 0.5, 0.09, 1.3, s * 0.75, 1.2, -7.35, 0, -0.2); for (let i = 0; i < 4; i++) k.box('solid', i % 2 ? white : red, 0.04, 0.24, 0.3, s * 1.27, 0.42, -0.1 - i * 0.3); beacon(k, s * 1.05, 1.54, 3.5); });
            // Pásový bagr
            both(s => { k.box('solid', dark, 0.5, 0.6, 3.5, s * 0.88, 0.78, -2.9); for (const z of [-1.15, -4.65]) k.tube('solid', dark, 0.3, 0.5, s * 0.88, 1.08, z, 'x', 14); for (let i = 0; i < 5; i++) k.tube('solid', steel, 0.14, 0.54, s * 0.88, 0.98, -1.6 - i * 0.65, 'x', 8); });
            k.cyl('solid', frame, 0.7, 0.8, 0.3, 0, 1.3, -2.9, 16).box('solid', y, 2.2, 0.95, 2.9, 0, 1.6, -3.3).box('solid', dark, 2.24, 0.75, 0.6, 0, 1.6, -4.7).box('solid', '#d99c0c', 1.1, 0.12, 1.7, 0.5, 2.55, -3.9);
            k.box('solid', y, 0.95, 1.5, 1.35, -0.6, 1.6, -2.1).box('glass', win, 0.99, 0.85, 1.05, -0.6, 2.1, -2.05).box('glass', win, 0.8, 1.0, 0.06, -0.6, 1.95, -1.41).box('solid', y, 1.0, 0.1, 1.45, -0.6, 3.1, -2.1); beacon(k, -0.6, 3.2, -2.4);
            k.box('solid', y, 0.36, 0.5, 2.7, 0.45, 2.75, -1.1, 0, -0.42).box('solid', y, 0.34, 0.42, 2.1, 0.45, 2.75, 1.0, 0, 0.42).tube('solid', chrome, 0.07, 1.8, 0.45, 2.7, -0.9, 'z', 8);
            k.box('solid', '#d99c0c', 0.28, 0.32, 1.5, 0.45, 1.95, 2.05, 0, 0.95).box('solid', steel, 0.95, 0.5, 0.6, 0.45, 1.56, 2.35); both(s => k.box('solid', dark, 0.12, 0.2, 0.12, 0.45 + s * 0.35, 1.5, 2.72));
        },
        heavy(k) {
            const c = '#2f8c86', y = 2.55, r = 1.3, z0 = -7.1, z1 = 2.1, m = (z0 + z1) / 2;
            k.box('solid', gold, 2.3, 0.55, 2.6, 0, 1.1, 2.5).box('solid', dark, 2.5, 0.4, 9.2, 0, 0.78, -3.4).box('solid', gold, 2.54, 0.14, 9.2, 0, 1.04, -3.4);
            wheels(k, [0.2, -0.85, -1.9, -2.95, -4.0, -5.05, -6.1, -7.15], 0.4, 1.02, 0.46); rear(k, -8.0, 0.84);
            k.tube('glass', c, r, z1 - z0, 0, y, m, 'z', 28); for (const [z, d] of [[z0, -1], [z1, 1]]) { const g = new k.T.SphereGeometry(r, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1, 0.42, 1); k.add('glass', '#246f6a', g, 0, y, z, d * Math.PI / 2); }
            for (const z of [-6.4, -2.5, 1.4]) k.tube('solid', '#1f625e', r + 0.06, 0.22, 0, y, z, 'z', 28);
            for (const z of [-5.3, -0.4]) { k.box('solid', '#8a5a3a', 2.4, 0.42, 0.5, 0, 1.15, z); k.tube('solid', gold, r + 0.03, 0.09, 0, y, z, 'z', 28); } // dřevěná lůžka a kurty
            for (const [z, h] of [[-4.2, 0.26], [0.5, 0.26]]) k.cyl('solid', steel, 0.34, 0.34, h, 0, y + r - 0.08, z, 14).cyl('solid', dark, 0.42, 0.42, 0.07, 0, y + r + h - 0.1, z, 14);
            both(s => { k.tube('solid', chrome, 0.08, 5.5, s * 0.62, y + 1.24, -2, 'z', 8); beacon(k, s * 1.05, 1.66, 3.5); k.box('solid', gold, 0.1, 0.9, 0.1, s * 1.18, 0.9, -7.8).box('neon', '#ffb020', 0.16, 0.16, 0.16, s * 1.18, 1.8, -7.8); });
            for (let i = 0; i < 8; i++) k.box('solid', i % 2 ? red : white, 0.31, 0.32, 0.05, -1.085 + i * 0.31, 1.12, -8.04); // výstražná deska NADROZMĚR
        },
        // Dvě žluté vany za sebou, mezi nimi oj s vlastními nápravami
        train(k) {
            const c = '#f0a91b', rib = '#d18e0c';
            [[-1.75, 3.6], [-8.0, -2.65]].forEach(([z0, z1], n) => {
                const L = z1 - z0, m = (z0 + z1) / 2;
                both(s => k.box('solid', frame, 0.16, 0.26, L, s * 0.5, 0.94, m)); k.box('solid', dark, 2.4, 0.1, L, 0, 1.18, m);
                prism(k, 'solid', c, [[-1.0, 1.26], [1.0, 1.26], [1.24, 1.6], [1.24, 3.05], [-1.24, 3.05], [-1.24, 1.6]], z0 + 0.05, z1 - 0.05);
                both(s => { for (let i = 0; i < 6; i++) k.box('solid', rib, 0.08, 1.46, 0.13, s * 1.25, 1.58, z0 + 0.3 + i * (L - 0.6) / 5); k.box('solid', '#c0261f', 0.1, 0.18, L, s * 1.24, 1.22, m); }); globe(k, 1.31, 2.3, m, 0.48);
                k.box('solid', rib, 2.56, 0.1, L, 0, 3.02, m); prism(k, 'solid', '#5a4a3a', [[-1.12, 3.1], [1.12, 3.1], [0.4, 3.5], [-0.4, 3.5]], z0 + 0.3, z1 - 0.3);
                for (let i = 0; i < 6; i++) k.ball('solid', i % 2 ? '#6b5945' : '#4a3c2e', 0.34, Math.sin(i * 2.1) * 0.45, 3.24, z0 + 0.7 + i * (L - 1.4) / 5);
                if (n) k.box('solid', c, 2.4, 1.7, 0.05, 0, 1.3, z0);
            });
            k.box('solid', dark, 0.2, 0.16, 1.5, 0, 0.8, -2.2).box('solid', frame, 1.9, 0.18, 1.6, 0, 1.0, -3.4); // oj
            wheels(k, [0.35, -0.75, -3.3, -4.35, -6.2, -7.25], 0.48); rear(k, -8.0); legs(k, 1.35); markers(k, -7.4, 3, 1.06);
        }
    };

    const stock = BASE_BUILD.truck;
    BASE_BUILD.truck = function (k, v, part = 'cab') {
        const kind = part === 'trailer' && getTrailerKind(v.trailer);
        return kind ? void BUILD[kind](k) : stock.call(this, k, v, part);
    };
})();
