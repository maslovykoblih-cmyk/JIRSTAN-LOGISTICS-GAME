// ============================================================
// PODOBA VOZŮ VE 3D
// Každý model z ceníku má barvu, tvar kabiny a masku podle své fotky. Rozměry drží meze z getBaseRig,
// takže jízdy a hlídání srážek se nemění. Neznámý model a návěsy staví dál base3d.js.
// ============================================================

// roof = výška střechy v metrech, face = maska, acc = doplňková barva
const TRUCK_LOOKS = {
    'Fiat Ducato':         { c: '#eef0f3', roof: 2.75, nose: 1.5, plate: 'FIAT' },
    'Ford Transit Custom': { c: '#f6f7f9', roof: 2.3, nose: 1.45, plate: 'FORD' },
    'Renault Master':      { c: '#565c63', roof: 2.6, nose: 1.55, plate: 'RENAULT' },
    'VW Crafter 35':       { c: '#b4bac1', roof: 2.7, nose: 1.5, plate: 'VW' },
    'MB Sprinter 319':     { c: '#15171c', roof: 2.8, nose: 1.3, star: true },

    'Iveco Eurocargo':     { c: '#8fa88c', roof: 3.0, face: 'hex', plate: 'IVECO' },
    'DAF LF 210':          { c: '#2f86c8', roof: 3.0, face: 'chrome', plate: 'DAF' },
    'MAN TGL 12.250':      { c: '#1d5560', roof: 3.0, face: 'lion', plate: 'MAN' },
    'Volvo FL 250':        { c: '#f1f2f4', roof: 3.05, face: 'iron', plate: 'VOLVO' },
    'Mercedes-Benz Atego': { c: '#7d828a', roof: 3.0, face: 'star' },
    'Tatra Phoenix':       { c: '#1f8a86', roof: 3.05, face: 'slats', plate: 'TATRA', tipper: true },

    'Scania R450':         { c: '#f3f4f6', roof: 3.7, face: 'slats', plate: 'SCANIA' },
    'Iveco S-Way':         { c: '#3f7d3a', roof: 3.85, face: 'hex', plate: 'IVECO' },
    'Volvo FH 460':        { c: '#d4202a', roof: 3.85, face: 'iron', plate: 'VOLVO' },
    'Renault T-High':      { c: '#8d929a', roof: 3.95, face: 'diamond', plate: 'RENAULT' },
    'Mercedes Actros MP5': { c: '#9fb3bb', roof: 3.9, face: 'star', cams: true },
    'MAN TGX Individual':  { c: '#22a63a', roof: 3.85, face: 'lion', plate: 'MAN', acc: '#14181c', bar: true },
    'DAF XG+':             { c: '#1d55b8', roof: 4.05, face: 'chrome', plate: 'DAF' },
    'Volvo FH16 750':      { c: '#1466d6', roof: 4.05, face: 'iron', plate: 'FH16', acc: '#c3cad9', bar: true },
    'Scania S770 V8':      { c: '#1a1b20', roof: 4.05, face: 'slats', plate: 'SCANIA', acc: '#b3121f', bar: true },
    'Kenworth W900':       { c: '#a3121c', roof: 3.55, shape: 'bonnet', plate: 'KENWORTH' },
    'Tesla Semi':          { c: '#c4cbd4', roof: 3.8, shape: 'aero', plate: 'TESLA' },
    'Goliath TITAN':       { c: '#b8241c', roof: 3.5, shape: 'heavy', plate: 'TITAN' }
};
// Ojetiny z bazaru mají za názvem přívažek, proto stačí shoda začátku. color = v.color
function getTruckLook(model, color) {
    const k = Object.keys(TRUCK_LOOKS).find(n => String(model).startsWith(n)), own = getCarColor(color);
    return !k ? null : own ? { ...TRUCK_LOOKS[k], c: own.c } : TRUCK_LOOKS[k];
}

// Nápis značky na masce: kde má být a jak velký. null = model ho nemá (hvězda, neznámý).
function getTruckPlate(v) {
    const s = getTruckLook(v.model, v.color);
    if (!s || !s.plate || v.paint) return null;
    const light = parseInt(s.c.slice(1, 3), 16) + parseInt(s.c.slice(3, 5), 16) + parseInt(s.c.slice(5), 16) > 520;
    const at = v.type === 'van' ? { w: 0.9, h: 0.22, y: 0.98, z: 2.56 }
        : s.shape === 'bonnet' ? { w: 1, h: 0.18, y: 2.02, z: 7.37 }
        : s.shape === 'aero' ? { w: 0.9, h: 0.22, y: 1.55, z: 7.38 }
        : { w: 1.3, h: 0.3, y: s.shape === 'heavy' ? 2.3 : 2.02, z: (v.type === 'solo' ? 4.05 : 7.25) + (s.shape === 'heavy' ? 0.08 : 0.13) };
    return { text: s.plate, bg: light ? '#20232b' : '#e8ecf3', fg: light ? '#f4f6fa' : '#15171f', ...at };
}

// Boční profil [z, y] vytažený do šířky: šikmé čelo, kapota i aerodynamická špička
function baseProfile(k, kind, color, points, width) {
    const T = k.T, shape = new T.Shape(points.map(p => new T.Vector2(p[0], p[1])));
    const g = new T.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false });
    g.translate(0, 0, -width / 2); g.rotateY(-Math.PI / 2);
    return k.add(kind, color, g, 0, 0, 0);
}

(function () {
    const win = '#2b3f63', dark = '#1d212b', steel = '#98a3bd', chrome = '#d3d9e6';
    const wheel = (k, s, z, r, x = 1, w = 0.5) => k.tube('solid', BASE_PAL.black, r, w, s * x, r, z, 'x', 16).tube('solid', chrome, r * 0.52, w + 0.04, s * x, r, z, 'x', 10).tube('solid', dark, r * 0.18, w + 0.08, s * x, r, z, 'x', 8);
    const wheels = (k, zs, r = 0.52, x = 1, w = 0.5) => zs.forEach(z => { for (const s of [-1, 1]) wheel(k, s, z, r, x, w); });
    const lamps = (k, z, y, x = 0.85) => { for (const s of [-1, 1]) k.box('lit', '#fff3c9', 0.45, 0.24, 0.08, s * x, y, z); };
    const tails = (k, z, y) => { for (const s of [-1, 1]) k.box('neon', '#e0303f', 0.45, 0.2, 0.06, s * 0.95, y, z); };
    const star = (k, y, z, r) => {
        k.add('solid', chrome, new k.T.TorusGeometry(r, r * 0.11, 6, 22), 0, y, z);
        for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3; k.add('solid', chrome, new k.T.BoxGeometry(r * 0.13, r, 0.04), -Math.sin(a) * r / 2, y + Math.cos(a) * r / 2, z, 0, 0, a); }
    };

    // Maska na čele kabiny. z = rovina čela.
    function face(k, s, z) {
        const f = s.face, box = (color, w, h, x, y, d = 0.07) => k.box('solid', color, w, h, d, x, y, z + 0.02);
        if (f === 'slats') { box(dark, 1.9, 1.05, 0, 0.9); for (let i = 0; i < 5; i++) box(steel, 1.8 - (i === 0 ? 0.35 : 0), 0.07, 0, 0.99 + i * 0.19, 0.11); }
        if (f === 'iron') { box(dark, 1.5, 1.15, 0, 0.85); for (let i = 0; i < 6; i++) box(steel, 1.42, 0.04, 0, 0.94 + i * 0.18, 0.1); k.box('solid', chrome, 0.09, 1.55, 0.14, 0, 0.66, z + 0.03, 0, 0, -0.72); }
        if (f === 'chrome') { baseBand(k, chrome, z, [1.5, 1.75, 2.0], 0.9); for (let i = 0; i < 3; i++) box(dark, 1.45, 0.08, 0, 1.02 + i * 0.27, 0.13); }
        if (f === 'lion') { box(dark, 1.95, 0.95, 0, 0.95); box(chrome, 1.75, 0.11, 0, 1.68, 0.12); for (let i = 0; i < 3; i++) box(steel, 1.5 - i * 0.18, 0.05, 0, 1.42 - i * 0.18, 0.1); }
        if (f === 'star') { box(dark, 1.9, 1.15, 0, 0.88); for (let i = 0; i < 4; i++) box(steel, 1.8, 0.05, 0, 1.0 + i * 0.27, 0.09); star(k, 1.46, z + 0.13, 0.42); }
        if (f === 'hex') { baseBand(k, dark, z, [1.35, 1.95, 1.2], 0.85); for (let i = 0; i < 4; i++) box('#4a5060', 1.45, 0.07, 0, 1.0 + i * 0.22, 0.12); }
        if (f === 'diamond') { box(dark, 1.8, 0.85, 0, 0.95); for (let i = 0; i < 3; i++) box(steel, 1.7, 0.05, 0, 1.07 + i * 0.23, 0.09); k.box('solid', chrome, 0.36, 0.36, 0.1, 0, 1.6, z + 0.07, 0, 0, Math.PI / 4); }
    }
    // Lichoběžníkové vrstvy masky (šířky zdola nahoru)
    function baseBand(k, color, z, widths, y) { widths.forEach((w, i) => k.box('solid', color, w, 0.34, 0.07, 0, y + i * 0.34, z + 0.02)); }

    // Kabina nad motorem (evropské kamiony), sólo i tahač
    function cabOver(k, s, zb, zf) {
        const top = s.roof, wy = Math.min(2.15, top - 1.0), wt = Math.min(wy + 1.0, top - 0.25), acc = s.acc || dark;
        baseProfile(k, 'solid', s.c, [[zb, 0.6], [zf, 0.6], [zf, wy], [zf - 0.22, wt], [zf - 0.7, top], [zb, top]], 2.4);
        k.box('glass', win, 2.22, Math.hypot(0.22, wt - wy) - 0.08, 0.06, 0, wy + 0.04, zf - 0.09, 0, -Math.atan2(0.22, wt - wy));
        for (const x of [-1.205, 1.205]) {
            k.box('glass', win, 0.04, 0.85, 0.95, x, wy, zf - 0.8).box('solid', dark, 0.02, wy - 0.75, 0.04, x, 0.7, zf - 1.35); // okno a spára dveří
            k.box('solid', chrome, 0.05, 0.07, 0.28, x, wy - 0.2, zf - 1.15);
        }
        k.box('solid', acc, 2.46, 0.38, 0.36, 0, 0.4, zf - 0.08).box('solid', acc, 2.34, 0.14, 0.42, 0, wt + 0.02, zf - 0.02); // nárazník a clona
        for (const x of [-1.2, 1.2]) k.box('solid', dark, 0.42, 0.14, 0.62, x * 0.9, 0.45, zb + 0.35);
        if (s.cams) for (const x of [-1.34, 1.34]) k.box('solid', s.c, 0.22, 0.12, 0.3, x, wt - 0.15, zf - 0.55);
        else for (const x of [-1, 1]) k.box('solid', dark, 0.16, 0.75, 0.28, x * 1.4, wy - 0.1, zf - 0.2).box('solid', dark, 0.3, 0.06, 0.06, x * 1.27, wy + 0.55, zf - 0.2);
        if (s.bar) { k.box('solid', chrome, 2.1, 0.07, 0.07, 0, top + 0.2, zf - 0.75); for (const x of [-0.75, -0.25, 0.25, 0.75]) k.box('lit', '#fff3c9', 0.2, 0.18, 0.12, x, top + 0.02, zf - 0.72); k.box('neon', s.acc === '#b3121f' ? '#e0303f' : '#ffc21a', 2.0, 0.06, 0.05, 0, 0.47, zf + 0.11); }
        face(k, s, zf); lamps(k, zf + 0.12, 0.5, 0.92);
    }

    // Americký kamion s kapotou a komíny
    function bonnet(k, s) {
        const top = s.roof;
        baseProfile(k, 'solid', s.c, [[4.7, 0.9], [6.05, 0.9], [6.05, 2.25], [5.75, top - 0.2], [5.45, top], [4.7, top]], 2.3);
        baseProfile(k, 'solid', s.c, [[6.0, 0.9], [7.28, 0.9], [7.28, 2.28], [6.0, 2.45]], 1.45);
        k.box('glass', win, 2.05, 0.7, 0.06, 0, 2.45, 5.95, 0, -0.24);
        for (const x of [-1.155, 1.155]) k.box('glass', win, 0.04, 0.7, 0.7, x, 2.35, 5.35);
        k.box('solid', chrome, 1.15, 1.2, 0.08, 0, 0.95, 7.3); for (let i = 0; i < 7; i++) k.box('solid', dark, 0.05, 1.05, 0.02, -0.45 + i * 0.15, 1.02, 7.35);
        k.box('solid', chrome, 2.45, 0.36, 0.3, 0, 0.45, 7.2);
        for (const x of [-1, 1]) {
            k.box('solid', s.c, 0.55, 0.16, 1.5, x * 0.98, 1.16, 6.55).box('solid', chrome, 0.3, 0.3, 0.25, x * 0.95, 1.32, 6.9);
            k.tube('solid', chrome, 0.11, 3.4, x * 1.12, 2.55, 4.55, 'y', 10);
        }
        lamps(k, 7.05, 1.4, 0.95);
    }

    // Elektrický tahač se zkosenou špičkou a kabinou uprostřed
    function aero(k, s) {
        const top = s.roof;
        baseProfile(k, 'solid', s.c, [[4.9, 0.55], [7.2, 0.55], [7.35, 1.2], [7.12, 2.0], [6.35, 3.25], [5.8, top], [4.9, top]], 2.4);
        k.box('glass', '#141c2e', 2.1, 1.38, 0.06, 0, 2.02, 6.76, 0, -0.55);
        for (const x of [-1.205, 1.205]) k.box('glass', '#141c2e', 0.04, 0.8, 1.0, x, 2.1, 5.65).box('solid', s.c, 0.03, 0.9, 1.6, x, 0.6, 5.6);
        k.box('neon', '#e8f6ff', 1.9, 0.07, 0.06, 0, 1.12, 7.36).box('solid', dark, 2.3, 0.25, 0.25, 0, 0.42, 7.12);
    }

    // Těžký tahač 8x8: čumák, pruhovaný nárazník, komín a maják
    function heavy(k, s) {
        cabOver(k, { ...s, face: 'slats' }, 5.0, 6.75);
        k.box('solid', s.c, 2.0, 1.25, 0.62, 0, 0.75, 7.0).box('solid', dark, 1.6, 0.85, 0.05, 0, 0.95, 7.32);
        for (let i = 0; i < 8; i++) k.box('solid', i % 2 ? '#f4f6fa' : '#d6231c', 0.33, 0.32, 0.12, -1.155 + i * 0.33, 0.42, 7.29);
        lamps(k, 7.32, 0.76, 0.78);
        k.box('solid', '#f4f6fa', 2.3, 0.5, 1.5, 0, 0.95, 3.0).box('neon', '#ffb020', 1.0, 0.16, 0.3, 0, s.roof + 0.02, 5.9);
        k.tube('solid', chrome, 0.14, 2.9, -0.95, 2.4, 4.6, 'y', 10);
    }

    function tractor(k, s) {
        if (s.shape === 'bonnet') bonnet(k, s);
        else if (s.shape === 'aero') aero(k, s);
        else if (s.shape === 'heavy') heavy(k, s);
        else { cabOver(k, s, 5.15, 7.25); k.box('solid', s.c, 2.2, 0.16, 0.9, 0, s.roof, 5.6); }
        const front = s.shape === 'bonnet' ? 6.6 : 6.2;
        k.box('solid', '#2a3040', 1, 0.35, 5, 0, 0.75, 4).box('solid', dark, 2.3, 0.1, 1.9, 0, 1.12, 2.85);
        if (s.shape === 'heavy') wheels(k, [6.6, 5.15, 3.25, 1.95], 0.64, 1.02, 0.56); else wheels(k, [front, 3.4, 2.3]);
        tails(k, 1.45, 0.8);
        for (const x of [-1, 1]) k.tube('solid', chrome, 0.36, 1.1, x * 0.95, 0.72, 4.55, 'z', 12); // nádrže
    }

    function solo(k, s) {
        cabOver(k, s, 1.95, 4.05);
        k.box('solid', dark, 2, 0.3, 8, 0, 0.6, -0.4); tails(k, -4.28, 0.75);
        if (s.tipper) { // hliníková korba se svislými žebry, čtyři nápravy
            k.box('solid', '#c9d0dc', 2.46, 2.25, 5.7, 0, 1.05, -1.4).box('solid', dark, 2.54, 0.14, 5.76, 0, 3.3, -1.4);
            for (let i = 0; i < 9; i++) for (const x of [-1.25, 1.25]) k.box('solid', '#8f99ab', 0.05, 2.2, 0.14, x, 1.08, -4.0 + i * 0.65);
            return wheels(k, [3, -1.55, -2.7, -3.75], 0.56);
        }
        k.box('solid', BASE_PAL.white, 2.5, 2.6, 5.7, 0, 0.95, -1.4).box('solid', BASE_PAL.navy, 2.54, 0.5, 5.74, 0, 1.4, -1.4).box('neon', BASE_PAL.gold, 2.56, 0.1, 5.76, 0, 1.95, -1.4);
        if (s.roof < 3.3) k.box('solid', s.c, 2.2, 0.5, 1.0, 0, s.roof - 0.05, 2.7, 0, 0.25); // spojler před skříní
        wheels(k, [3, -2.4, -3.5]);
    }

    function van(k, s) {
        const r = s.roof, n = s.nose; // n = kde začíná čelní sklo
        baseProfile(k, 'solid', s.c, [[-2.62, 0.45], [2.45, 0.45], [2.5, 1.05], [2.25, 1.28], [n, 1.45], [n - 0.75, r], [-2.62, r]], 2);
        k.box('glass', win, 1.82, Math.hypot(0.75, r - 1.45) - 0.14, 0.05, 0, 1.51, n - 0.36, 0, -Math.atan2(0.75, r - 1.45));
        for (const x of [-1.005, 1.005]) {
            k.box('glass', win, 0.03, Math.min(0.75, r - 1.6), 0.85, x, 1.45, n - 1.15);
            k.box('solid', dark, 0.02, 1.0, 0.03, x, 0.55, n - 1.65).box('solid', dark, 0.02, 0.04, 2.2, x, 1.4, -1.2); // posuvné dveře
        }
        k.box('solid', dark, 2.04, 0.3, 0.2, 0, 0.4, 2.42).box('solid', dark, 1.3, 0.38, 0.06, 0, 0.82, 2.48).box('solid', dark, 2.06, 0.16, 5, 0, 0.42, 0);
        k.box('solid', steel, 0.04, r - 0.6, 0.05, 0, 0.5, -2.64);
        for (const x of [-1, 1]) k.box('solid', dark, 0.2, 0.34, 0.14, x * 1.12, 1.45, n - 0.35);
        if (s.star) star(k, 1.02, 2.54, 0.2);
        for (const z of [1.6, -1.7]) for (const x of [-1, 1]) wheel(k, x, z, 0.44, 0.88, 0.34);
        tails(k, -2.63, 1.2); lamps(k, 2.47, 0.95, 0.74);
    }

    const stock = BASE_BUILD.truck;
    BASE_BUILD.truck = function (k, v, part = 'cab') {
        const s = !v.paint && part === 'cab' && getTruckLook(v.model, v.color);
        if (!s) return stock.call(this, k, v, part);
        return v.type === 'van' ? van(k, s) : v.type === 'solo' ? solo(k, s) : tractor(k, s);
    };
})();
