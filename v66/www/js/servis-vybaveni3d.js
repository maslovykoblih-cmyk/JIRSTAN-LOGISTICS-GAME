// ============================================================
// VYBAVENÍ SERVISU PO STUPNÍCH
// Přidá do hotové haly ze servis3d.js nákupy: diagnostiku, velké stání a lakovnu, a umí schovat zvedáky, které hráč ještě nemá.
// Soubor haly se nemění. Stav hry nečte ani nemění, všechno dostává přes equip() a park().
// Potřebuje: base3d.js, tahace3d.js (TRUCK_KIT), navesy3d.js, servis3d.js.
//
//   const gear = createServisGear(THREE, hall, { calm, phone });
//   gear.equip({ vanLift: true, truckBay: true }, true);   // true = hned, bez pohybu
//   gear.park('truckBay', { v: { type: 'semi', model, trailer } });
//   gear.update(dt);   // v onFrame haly, vrátí true, dokud se něco hýbe
// ============================================================

const SERVIS_GEAR = {
    basic: { n: 'Základní nářadí', view: 'van' }, vanLift: { n: 'Zvedák pro dodávky', view: 'van' }, diag: { n: 'Diagnostika', view: 'diag' }, pit: { n: 'Brzdová stolice', view: 'pit' },
    lift: { n: 'Zvedáky pro nákladní auta', view: 'truck' }, truckBay: { n: 'Velké stání', view: 'truckBay' }, paint: { n: 'Lakovna', view: 'paint' }
};

function createServisGear(T, hall, o = {}) {
    const calm = !!o.calm, phone = !!o.phone, scene = hall.scene, kit = window.TRUCK_KIT, soft = kit.soft, F = 8.5, B = -9, H = 7.6, BX = 22.98, PX = 32.66; // F a B = přední a zadní okraj haly
    const C = { floor: '#8b92a6', gold: '#ffc21a', steel: '#aab4c8', chrome: '#dfe6f2', dark: '#23283a', navy: '#1c2f63', orange: '#ff8126', red: '#cf3527', blue: '#2466c9', rubber: '#1b1d24', white: '#f2f4f9', wall: '#f3ede3', green: '#2fae66' };
    const std = q => new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, envMapIntensity: 0.65, ...q });
    const M = { solid: std(), metal: std({ roughness: 0.28, metalness: 0.75 }), gloss: std({ roughness: 0.22 }), glass: std({ roughness: 0.07, metalness: 0.5, envMapIntensity: 1.4 }), pane: std({ transparent: true, opacity: 0.24, depthWrite: false, roughness: 0.05, side: T.DoubleSide }), lit: new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }) }; M.neon = M.lit;
    const CAR = { ...M, solid: std({ roughness: 0.36, envMapIntensity: 0.95 }) }, owned = [], pics = [];
    const meshes = (geo, mats = M) => { const g = new T.Group(); for (const n in geo) { const m = new T.Mesh(geo[n], mats[n] || mats.solid); m.castShadow = n !== 'pane' && n !== 'lit' && n !== 'neon'; m.receiveShadow = n !== 'pane'; if (n === 'pane') m.renderOrder = 5; g.add(m); } return g; };
    const make = (f, to) => { const k = new BaseKit(T); f(k); const q = k.geometry(); for (const n in q) owned.push(q[n]); const g = meshes(q); to.add(g); return g; };
    const group = to => { const g = new T.Group(); to.add(g); return g; };
    const pic = (w, h, draw) => { const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); draw(c.getContext('2d'), c.width, c.height); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const m = new T.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.7 }), g = new T.PlaneGeometry(w, h); pics.push(m); owned.push(g); return new T.Mesh(g, m); };
    const text = (s, w, h, bg, fg, size = 0.66) => pic(w, h, (x, W, Y) => { if (bg) { x.fillStyle = bg; x.fillRect(0, 0, W, Y); } x.fillStyle = fg; x.font = `700 ${Math.round(Y * size)}px Cedule, Barlow, Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, W / 2, Y * 0.54, W * 0.94); });
    const put = (m, to, x, y, z, rx = 0, ry = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, 0); to.add(m); return m; };
    const go = (a, b, v) => a < b ? Math.min(b, a + v) : Math.max(b, a - v);

    // Kusy: on = koupené, off = co je vidět předtím. q jede od 0 do 1, když se kupuje.
    const items = {}, have = { basic: true, vanLift: true, diag: false, pit: true, lift: true, truckBay: false, paint: false };
    const item = (k, on, off, lids) => { items[k] = { on: [].concat(on), off: [].concat(off || []), lids, q: have[k] ? 1 : 0 }; };

    // --- Společné díly ---
    const tick = (k, i, x, y, z, w, d) => k.box('solid', i % 2 ? C.dark : C.gold, w, 0.07, d, x, y, z);
    const lines = (k, x0, x1, z0, z1) => { // přerušované čáry volného místa
        for (const x of [x0, x1]) for (let z = z0; z < z1; z += 0.7) k.box('solid', C.gold, 0.1, 0.012, 0.42, x, 0.002, z + 0.21); for (const z of [z0, z1]) for (let x = x0; x < x1 - 0.2; x += 0.7) k.box('solid', C.gold, 0.42, 0.012, 0.1, x + 0.26, 0.002, z); };
    function jackStand(k, x, z, h = 0.5) { for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; k.box('gloss', C.gold, 0.045, h * 0.8, 0.045, x + Math.cos(a) * 0.12, 0.02, z + Math.sin(a) * 0.12, 0, Math.sin(a) * -0.2, Math.cos(a) * 0.2); } k.box('gloss', C.gold, 0.36, 0.03, 0.36, x, 0, z).cyl('metal', C.steel, 0.04, 0.04, h, x, 0.05, z, 12).box('metal', C.steel, 0.17, 0.05, 0.12, x, h + 0.03, z); }
    function cabinet(k, x, z, color) { soft(k, 'gloss', color, 0.95, 0.95, 0.6, 0.04, x, 0.62, z); k.box('solid', C.rubber, 1.0, 0.06, 0.64, x, 1.09, z); for (let i = 0; i < 6; i++) k.box('solid', C.dark, 0.86, 0.015, 0.02, x, 0.25 + i * 0.14, z + 0.3).box('metal', C.chrome, 0.5, 0.025, 0.03, x, 0.3 + i * 0.14, z + 0.315); for (const s of [-1, 1]) for (const d of [-0.2, 0.2]) k.tube('solid', C.rubber, 0.08, 0.05, x + s * 0.36, 0.08, z + d, 'x', 12); }

    // --- Základ: pojízdný hever, stojany, lehátko pod auto ---
    const root = group(scene), basic = group(root);
    make(k => { const x = -8.75, z = 1.1; for (const s of [-1, 1]) k.box('gloss', C.red, 0.07, 0.14, 1.15, x + s * 0.17, 0.09, z).tube('metal', C.steel, 0.09, 0.07, x + s * 0.2, 0.09, z + 0.5, 'x', 14).tube('metal', C.steel, 0.07, 0.05, x + s * 0.2, 0.07, z - 0.5, 'x', 12); k.box('gloss', C.red, 0.4, 0.05, 0.5, x, 0.2, z - 0.25).box('gloss', C.red, 0.2, 0.1, 0.75, x, 0.2, z + 0.22, 0, -0.16).cyl('metal', C.steel, 0.12, 0.09, 0.06, x, 0.33, z + 0.52, 16).cyl('solid', C.rubber, 0.11, 0.11, 0.03, x, 0.39, z + 0.52, 16).tube('metal', C.chrome, 0.06, 0.4, x, 0.27, z - 0.2, 'z', 12);
        k.cyl('gloss', C.red, 0.025, 0.025, 1.15, x, 0.25, z - 0.75, 8).tube('solid', C.rubber, 0.035, 0.4, x, 1.4, z - 0.75, 'x', 8);
        for (let i = 0; i < 4; i++) jackStand(k, -8.95 + (i % 2) * 0.5, -1.25 - Math.floor(i / 2) * 0.55);
        soft(k, 'gloss', C.blue, 0.55, 0.06, 1.2, 0.02, -8.7, 0.14, -2.85); k.box('solid', C.dark, 0.36, 0.07, 0.22, -8.7, 0.17, -3.25); for (const s of [-1, 1]) for (const d of [-0.5, 0, 0.5]) k.tube('solid', C.rubber, 0.05, 0.03, -8.7 + s * 0.24, 0.05, -2.85 + d, 'x', 10); }, basic);
    item('basic', basic);

    // --- Volná místa, než přijdou zvedáky. Samotné zvedáky už v hale jsou. ---
    const flat = [SERVIS_BAYS.van, SERVIS_BAYS.truck].map((b, i) => { const g = group(root); make(k => { const w = i ? 1.95 : 1.7, l = i ? 4.6 : 3.1; lines(k, b.x - w, b.x + w, -l, l); for (const s of [-1, 1]) for (const z of [-1, 1]) k.box('solid', C.dark, 0.32, 0.1, 0.16, b.x + s * (i ? 1.05 : 0.9), 0, z * (i ? 5.0 : 3.35)).box('solid', C.gold, 0.33, 0.05, 0.1, b.x + s * (i ? 1.05 : 0.9), 0.1, z * (i ? 5.0 : 3.35)); }, g); return g; });
    item('vanLift', hall.bays.van.gear, flat[0]); item('lift', hall.bays.truck.gear, flat[1]);

    // --- Diagnostika: vozík s obrazovkou, kabel vede do auta na prvním stání ---
    const DX = -15.35, DZ = 5.5, diag = group(root), corner = group(root), cart = group(diag); cart.position.set(DX, 0, DZ); cart.rotation.y = 0.45;
    make(k => { soft(k, 'gloss', C.orange, 0.8, 0.12, 0.6, 0.04, 0, 0.24, 0); soft(k, 'gloss', C.navy, 0.72, 0.42, 0.52, 0.04, 0, 0.52, 0); k.box('metal', C.chrome, 0.4, 0.025, 0.03, 0, 0.6, 0.275).box('metal', C.chrome, 0.4, 0.025, 0.03, 0, 0.43, 0.275); for (const s of [-1, 1]) { k.box('metal', C.steel, 0.05, 1.1, 0.05, s * 0.36, 0.3, -0.24); for (const d of [-0.22, 0.22]) k.tube('solid', C.rubber, 0.085, 0.05, s * 0.33, 0.085, d, 'x', 14); }
        k.box('solid', C.rubber, 0.8, 0.04, 0.56, 0, 0.98, 0).box('metal', C.steel, 0.09, 0.42, 0.06, 0, 1.0, -0.2); soft(k, 'gloss', C.dark, 1.06, 0.72, 0.08, 0.04, 0, 1.72, -0.16); k.box('solid', '#3a4152', 0.44, 0.03, 0.17, -0.08, 1.02, 0.1, 0, -0.1).box('solid', C.gold, 0.1, 0.035, 0.07, 0.27, 1.02, 0.12);
        k.box('gloss', C.orange, 0.22, 0.3, 0.12, 0.47, 0.55, 0); for (let i = 0; i < 3; i++) k.add('solid', C.rubber, new T.TorusGeometry(0.15 - i * 0.02, 0.018, 6, 20), 0.55 + i * 0.03, 0.68, 0.02, 0, Math.PI / 2); }, cart);
    const scr = pic(0.98, 0.62, (x, W, Y) => { x.fillStyle = '#0f2142'; x.fillRect(0, 0, W, Y); x.fillStyle = '#17315f'; x.beginPath(); x.roundRect(34, 34, 470, Y - 68, 24); x.fill(); x.strokeStyle = '#7fe3ff'; x.lineWidth = 12; x.lineJoin = 'round'; x.beginPath(); x.moveTo(90, 400); x.lineTo(90, 270); x.lineTo(260, 240); x.lineTo(330, 330); x.lineTo(440, 350); x.lineTo(450, 440); x.lineTo(90, 440); x.closePath(); x.stroke(); for (const c of [160, 370]) { x.fillStyle = '#0f2142'; x.beginPath(); x.arc(c, 440, 42, 0, 7); x.fill(); x.stroke(); }
        x.font = '700 54px Cedule, Barlow, Arial'; ['Motor', 'Brzdy', 'Baterie', 'Olej'].forEach((s, i) => { const y = 96 + i * 142; x.fillStyle = '#17315f'; x.beginPath(); x.roundRect(536, y - 58, 454, 116, 22); x.fill(); x.fillStyle = '#fff'; x.fillText(s, 566, y + 18); x.lineWidth = 13; if (i === 1) { x.fillStyle = '#ff8126'; x.beginPath(); x.moveTo(930, y - 36); x.lineTo(970, y + 34); x.lineTo(890, y + 34); x.closePath(); x.fill(); x.fillStyle = '#0f2142'; x.fillRect(925, y - 12, 10, 24); x.fillRect(925, y + 17, 10, 10); } else { x.strokeStyle = '#3ddc84'; x.beginPath(); x.moveTo(896, y); x.lineTo(922, y + 26); x.lineTo(966, y - 26); x.stroke(); } }); }); scr.material.emissive = new T.Color('#ffffff'); scr.material.emissiveMap = scr.material.map; scr.material.emissiveIntensity = 0.65; put(scr, cart, 0, 1.72, -0.115);
    make(k => { for (const [x, z, a, b] of [[-0.75, -0.7, 1, 1], [0.75, -0.7, -1, 1], [-0.75, 0.7, 1, -1], [0.75, 0.7, -1, -1]]) k.box('solid', C.gold, 0.4, 0.012, 0.09, DX + x + a * 0.2, 0.002, DZ + z).box('solid', C.gold, 0.09, 0.012, 0.4, DX + x, 0.002, DZ + z + b * 0.2); }, corner);
    const cable = new T.Mesh(new T.BufferGeometry(), M.gloss); cable.castShadow = true; diag.add(cable); let cableAt = null, plugged = true; const probe = new T.Raycaster();
    // Kabel visí od vozíku k přednímu blatníku. Přepočítá se, jen když se auto pohne.
    function wire() {
        const b = hall.bays.van, on = plugged && b.now && b.next === undefined && b.z === 0, id = on ? b.y.toFixed(2) + b.now.v.model : ''; if (id === cableAt) return; cableAt = id; cable.visible = !!on; if (!on) return;
        b.car.updateMatrixWorld(true); b.car.position.y = b.y; b.car.updateMatrixWorld(true); probe.set(new T.Vector3(DX - 1, b.y + 1.0, 1.05), new T.Vector3(1, 0, 0)); const hit = probe.intersectObjects(b.car.children, true)[0], to = new T.Vector3(hit ? hit.point.x : b.g.position.x - 1, b.y + 1.0, 1.05), from = new T.Vector3(0.6, 0.68, 0.02).applyAxisAngle(new T.Vector3(0, 1, 0), 0.45).add(cart.position), low = b.y > 0.8 ? 0.45 : 0.05;
        const c = new T.CatmullRomCurve3([from, from.clone().add(new T.Vector3(0.25, -0.5, -0.4)), new T.Vector3((from.x + to.x) / 2, low, (from.z + to.z) / 2 + 0.3), new T.Vector3(to.x - 0.5, Math.max(low, to.y - 0.55), to.z + 0.45), new T.Vector3(to.x - 0.12, to.y, to.z + 0.02), to]), k = new BaseKit(T); k.add('gloss', '#1f2433', new T.TubeGeometry(c, 44, 0.022, 7), 0, 0, 0); k.box('gloss', C.orange, 0.16, 0.11, 0.13, to.x - 0.06, to.y - 0.055, to.z); cable.geometry.dispose(); cable.geometry = k.geometry().gloss;
    }
    item('diag', diag, corner);

    // --- Přístavba vpravo za myčkou ---
    const wing = group(root), roof = group(wing), inside = (w, x) => { const p = (a, b, color, X, Y, Z, rx, ry, q = {}) => { const g = new T.PlaneGeometry(a, b), m = new T.Mesh(g, new T.MeshStandardMaterial({ color, roughness: 0.75, envMapIntensity: 0.5, ...q })); owned.push(g); pics.push(m.material); m.rotation.set(rx, ry, 0); m.position.set(X, Y, Z); m.receiveShadow = true; wing.add(m); }; p(w, F - B, C.floor, x, 0, (F + B) / 2, -Math.PI / 2, 0, { roughness: 0.34, envMapIntensity: 0.8 }); if (x === PX) p(F - B, H, C.wall, x + w / 2, H / 2, (F + B) / 2, 0, -Math.PI / 2); };
    inside(9.96, BX); inside(9.4, PX);
    const DW = 4.9, DH = 5.2, doorG = {};
    make(k => { const hole = (x, w, d) => { const s = (w - d) / 2; for (const q of [-1, 1]) k.box('solid', C.wall, s, H, 0.24, x + q * (d + s) / 2, 0, B - 0.12).box('solid', C.navy, s, 1.3, 0.05, x + q * (d + s) / 2, 0, B + 0.03).box('solid', C.orange, s, 0.1, 0.06, x + q * (d + s) / 2, 1.3, B + 0.03).box('metal', C.steel, 0.16, DH, 0.3, x + q * (d / 2 + 0.05), 0, B); k.box('solid', C.wall, d, H - DH, 0.24, x, DH, B - 0.12).box('gloss', C.steel, d + 0.5, 0.42, 0.46, x, DH, B + 0.12); };
        hole(BX, 9.96, DW); hole(PX, 9.4, DW); k.box('solid', C.navy, 0.12, 1.3, F - B, PX + 4.64, 0, (F + B) / 2).box('solid', C.orange, 0.13, 0.1, F - B, PX + 4.64, 1.3, (F + B) / 2);
        for (let x = 18.4; x < PX + 4.6; x += 0.8) k.box('solid', Math.round((x - 18.4) / 0.8) % 2 ? C.dark : C.gold, 0.8, 0.02, 0.32, x, 0.001, F - 0.16); k.box('solid', C.gold, 0.12, 0.012, 13.5, 27.9, 0.002, -0.6); }, wing);
    for (const [n, x] of [['truckBay', BX], ['paint', PX]]) { const g = group(wing); g.position.set(x, 0, B + 0.02); make(k => { for (let i = 0; i < 10; i++) k.box('solid', i % 2 ? '#d5dbe7' : '#e6ebf4', DW, DH / 10 + 0.002, 0.07, 0, i * DH / 10, 0); for (let i = 0; i < 4; i++) k.box('glass', '#8fb8dc', 0.95, 0.42, 0.03, -1.62 + i * 1.08, 3.2, 0.04); }, g); doorG[n] = { g, open: 0 }; }
    make(k => { for (const z of [-4.4, 1.2]) { for (const y of [H - 0.7, H - 0.15]) k.box('metal', C.steel, 19.3, 0.1, 0.1, 27.65, y, z); for (let i = 0; i < 16; i++) k.box('metal', C.steel, 0.05, 0.78, 0.05, 18.6 + i * 1.22, H - 0.72, z, 0, 0, i % 2 ? 0.75 : -0.75); } for (const x of [20.3, 25.7, 30.2, 35.1]) for (const z of [-5.6, -1.6, 2.6]) k.box('lit', '#fffdf2', 0.22, 0.05, 2.4, x, H - 0.85, z).box('solid', C.steel, 0.3, 0.05, 2.5, x, H - 0.8, z); }, roof); roof.traverse(q => { q.castShadow = false; }); roof.visible = false;

    // Velké stání: zvedáky pod šesti koly, lávky, mostový jeřáb
    const bg = group(scene), bcar = group(bg), bgear = group(bg), bay = hall.bays.truckBay = { n: 'truckBay', g: bg, car: bcar, gear: bgear, moving: [], have: false, now: null, next: undefined, z: 0, y: 0, up: 0 }; bg.position.x = BX;
    const cols = []; for (const s of [-1, 1]) for (let e = 0; e < 3; e++) { const g = group(bgear), S = 1.62; g.position.set(s * S, 0, [6, 2.8, -5.3][e]); make(k => { k.box('gloss', C.blue, 0.4, 2.75, 0.34, s * 0.42, 0.12, 0).box('gloss', '#1b4f9f', 0.12, 2.6, 0.2, s * 0.2, 0.14, 0).box('gloss', C.orange, 0.42, 0.18, 0.36, s * 0.42, 2.7, 0); for (const z of [-0.42, 0.42]) k.box('solid', C.dark, 0.95, 0.12, 0.14, s * 0.2, 0.05, z).tube('solid', C.rubber, 0.09, 0.08, s * 0.62, 0.09, z, 'x', 12); k.box('solid', C.dark, 0.26, 0.34, 0.06, s * 0.42, 1.35, 0.2).box('neon', '#7fe3ff', 0.18, 0.1, 0.02, s * 0.42, 1.52, 0.235); for (let i = 0; i < 5; i++) tick(k, i, s * 0.42, 0.14 + i * 0.07, 0, 0.405, 0.345); }, g); bay.moving.push(make(k => { k.box('metal', '#8d97aa', 0.12, 0.5, 0.5, s * 0.13, 0.06, 0); for (const z of [-0.36, 0.36]) k.box('metal', '#8d97aa', 0.62, 0.12, 0.13, -s * 0.18, 0.05, z); }, g)); cols.push(g); }
    make(k => { for (const s of [-1, 1]) { const x = s * 3.72, z0 = -7.3, z1 = 1.5, L = z1 - z0; k.box('solid', C.gold, 0.12, 0.012, 15.4, s * 2.55, 0.002, -0.35).box('metal', C.steel, 0.95, 0.09, L, x, 2.45, (z0 + z1) / 2).box('gloss', C.navy, 0.06, 0.2, L, x - s * 0.47, 2.36, (z0 + z1) / 2);
            for (let i = 0; i < 26; i++) k.box('solid', '#8792a8', 0.9, 0.012, 0.03, x, 2.542, z0 + 0.2 + i * 0.335); for (let i = 0; i < 4; i++) for (const q of [-1, 1]) k.box('gloss', C.navy, 0.1, 2.45, 0.1, x + q * 0.38, 0, z0 + 0.3 + i * 2.72); for (const y of [3.0, 3.5]) k.tube('gloss', C.gold, 0.032, L, x + s * 0.44, y, (z0 + z1) / 2, 'z', 8); for (let i = 0; i < 6; i++) k.box('gloss', C.gold, 0.05, 1.03, 0.05, x + s * 0.44, 2.5, z0 + 0.05 + i * (L - 0.1) / 5);
            for (let i = 0; i < 7; i++) k.box('metal', C.steel, 0.86, 0.05, 0.27, x, 2.17 - i * 0.31, z1 + 0.18 + i * 0.27); for (const q of [-1, 1]) k.box('gloss', C.navy, 0.05, 0.16, 3.15, x + q * 0.44, 1.12, z1 + 1.0, 0, 0.855); k.tube('gloss', C.gold, 0.032, 0.0 + 1.0, x + s * 0.44, 3.0, z1 + 0.1, 'z', 8);
            k.box('gloss', C.navy, 0.3, 0.38, 11.4, s * 4.72, 5.75, -2.9).box('solid', C.gold, 0.1, 0.05, 11.4, s * 4.72, 6.13, -2.9); for (const z of [-8.2, -2.9, 2.4]) k.box('gloss', C.navy, 0.24, 5.75, 0.24, s * 4.76, 0, z).box('solid', C.dark, 0.44, 0.06, 0.44, s * 4.7, 0, z); }
        k.box('gloss', C.orange, 9.7, 0.5, 0.36, 0, 6.15, -2.4).box('solid', C.dark, 9.7, 0.06, 0.42, 0, 6.1, -2.4); for (const s of [-1, 1]) k.box('gloss', C.dark, 0.3, 0.3, 1.1, s * 4.7, 6.15, -2.4); k.box('gloss', C.dark, 0.7, 0.42, 0.62, -1.7, 5.68, -2.4).cyl('metal', C.steel, 0.025, 0.025, 0.85, -1.78, 4.85, -2.4, 6).cyl('metal', C.steel, 0.025, 0.025, 0.85, -1.62, 4.85, -2.4, 6); soft(k, 'gloss', C.gold, 0.3, 0.32, 0.22, 0.05, -1.7, 4.74, -2.4); k.add('metal', C.steel, new T.TorusGeometry(0.12, 0.035, 8, 18, Math.PI * 1.5), -1.7, 4.44, -2.4, 0, 0, Math.PI * 0.75);
        cabinet(k, 3.9, 6.6, C.blue); }, bgear);
    const crane = text('JIRSTAN', 2.6, 0.36, '', '#24130a', 0.82); put(crane, bgear, 1.7, 6.4, -2.21); put(text('5', 1.2, 1.2, '', C.gold, 0.9), bgear, -3.55, 0.012, 7.35, -Math.PI / 2); put(text('5', 0.75, 0.75, C.orange, '#fff', 0.7), wing, BX - 3.3, 4.75, B + 0.02); put(text('VELKÉ STÁNÍ', 3.6, 0.6, '', C.navy, 0.8), wing, BX, 6.45, B + 0.02);
    // Před koupí: čelní stěna s modrým závěsem
    const face = (x, w, d, title) => { const g = group(wing), lid = group(g); g.position.x = x; make(k => { const s = (w - d) / 2; for (const q of [-1, 1]) k.box('solid', C.wall, s, 4.9, 0.26, q * (d + s) / 2, 0, F - 0.14).box('solid', C.navy, s, 1.0, 0.28, q * (d + s) / 2, 0, F - 0.14); k.box('solid', C.wall, w, 1.5, 0.26, 0, 4.9, F - 0.14).box('gloss', C.navy, w, 0.34, 0.36, 0, 6.4, F - 0.14); }, g); put(text(title, 5.4, 0.82, '', C.navy, 0.8), g, 0, 5.66, F + 0.005); return [g, lid]; };
    const [f1, l1] = face(BX, 9.96, 8.9, 'VELKÉ STÁNÍ'); make(k => { const n = phone ? 24 : 34, w = 8.9 / n; for (let i = 0; i < n; i++) k.box('gloss', i % 2 ? '#2f74d6' : C.blue, w * 1.08, 4.78, 0.09, -4.45 + (i + 0.5) * w, 0.07, F - 0.2 + (i % 2) * 0.08); k.box('gloss', C.navy, 8.9, 0.22, 0.2, 0, 0.05, F - 0.15); }, l1); make(k => k.box('metal', C.steel, 9.0, 0.1, 0.24, 0, 4.82, F - 0.02), f1);
    item('truckBay', bgear, f1, l1);

    // Lakovna: prosvětlená kabina, stojan na díly, míchárna barev
    const pg = group(scene), pcar = group(pg), pgear = group(pg), CX = -1.25, CZ = -2.7, CL = 9.4, CW = 5.7, CH = 4.5, booth = hall.bays.paint = { n: 'paint', g: pg, car: pcar, gear: pgear, moving: [], have: false, now: null, next: undefined, z: 0, y: 0, up: 0 }; pg.position.x = PX;
    make(k => { const z0 = CZ - CL / 2, z1 = CZ + CL / 2, xl = CX - CW / 2, xr = CX + CW / 2; k.box('solid', '#dfe5ef', CW, 0.03, CL, CX, 0, CZ); for (let i = 0; i < 2; i++) { k.box('metal', '#8b95a9', 0.85, 0.02, CL - 0.8, CX + (i ? 1 : -1) * 1.35, 0.025, CZ); for (let j = 0; j < 22; j++) k.box('solid', '#4c566c', 0.85, 0.006, 0.09, CX + (i ? 1 : -1) * 1.35, 0.045, z0 + 0.6 + j * 0.4); }
        k.box('solid', '#f4f7fb', 0.14, CH, CL, xl, 0, CZ).box('solid', '#f4f7fb', 0.6, CH, 0.14, xl + 0.3, 0, z0).box('solid', '#f4f7fb', 0.6, CH, 0.14, xr - 0.3, 0, z0).box('solid', '#f4f7fb', CW, 0.18, CL, CX, CH, CZ).box('solid', '#f4f7fb', 0.14, 1.0, CL, xr, 0, CZ).box('solid', '#f4f7fb', 0.14, 0.7, CL, xr, CH - 0.7, CZ).box('gloss', C.orange, 0.16, 0.1, CL, xr, 1.0, CZ); for (let i = 0; i < 6; i++) k.box('solid', '#f4f7fb', 0.16, CH, 0.14, xr, 0, z0 + i * CL / 5); k.box('pane', '#e8f4ff', 0.04, CH - 1.8, CL, xr, 1.1, CZ);
        for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.box('lit', '#fffbea', 0.55, 0.04, 1.7, CX + s * 1.75, CH - 0.05, z0 + 1.3 + i * 2.25); for (let i = 0; i < 4; i++) k.box('solid', C.steel, 0.05, 2.5, 0.62, xl + 0.09, 1.1, z0 + 1.3 + i * 2.25).box('lit', '#fffbea', 0.04, 2.3, 0.44, xl + 0.12, 1.2, z0 + 1.3 + i * 2.25); for (let i = 0; i < 6; i++) k.box('solid', '#e6ecf5', 1.5, 0.05, 1.35, CX, CH - 0.06, z0 + 0.95 + i * 1.5); // filtry ve stropě
        k.box('gloss', C.orange, CW + 0.3, 0.55, 0.22, CX, CH - 0.2, z1 + 0.04); soft(k, 'metal', C.steel, 1.7, 0.85, 2.3, 0.06, CX - 1.1, CH + 0.62, CZ - 0.8); k.cyl('metal', C.chrome, 0.42, 0.42, H - CH - 0.3, CX + 1.4, CH + 0.18, CZ - 2.6, 22).cyl('metal', C.steel, 0.55, 0.42, 0.22, CX + 1.4, H - 0.3, CZ - 2.6, 22);
        for (const s of [-1, 1]) { const x = CX + s * (CW / 2 + 0.06), a = s * 0.12; k.box('solid', '#f4f7fb', 0.09, 1.1, 1.9, x + s * 0.12, 0.04, z1 + 1.05, a).box('solid', '#f4f7fb', 0.09, 0.8, 1.9, x + s * 0.12, CH - 1.05, z1 + 1.05, a).box('pane', '#e8f4ff', 0.04, CH - 2.2, 1.9, x + s * 0.12, 1.14, z1 + 1.05, a); for (const q of [0.13, 1.97]) k.box('solid', '#f4f7fb', 0.1, CH - 0.3, 0.1, x + s * (0.12 + (q - 1.05) * 0.12), 0.04, z1 + q); k.box('gloss', C.orange, 0.06, 0.5, 0.06, x - s * 0.02 + s * 0.24, 1.6, z1 + 1.78); }
        // Stříkací pistole na hadici u boku kabiny
        k.box('metal', C.steel, 0.12, 0.3, 0.3, xr + 0.13, 2.2, 1.0); k.add('solid', C.red, new T.TorusGeometry(0.3, 0.03, 8, 24), xr + 0.2, 1.75, 1.0, 0, Math.PI / 2); k.add('solid', C.red, new T.TorusGeometry(0.24, 0.03, 8, 24), xr + 0.24, 1.78, 1.0, 0, Math.PI / 2); k.box('metal', C.chrome, 0.07, 0.2, 0.08, xr + 0.25, 1.98, 1.0).tube('metal', C.chrome, 0.035, 0.24, xr + 0.25, 2.18, 1.08, 'z', 10).cyl('gloss', C.orange, 0.09, 0.05, 0.17, xr + 0.25, 2.22, 1.02, 14);
        // Stojan s lakovanými díly
        const sx = 3.15, sz = 5.0; for (const s of [-1, 1]) k.box('metal', C.steel, 0.07, 2.05, 0.07, sx + s * 1.05, 0.08, sz).box('metal', C.steel, 0.07, 0.07, 0.95, sx + s * 1.05, 0.1, sz).tube('solid', C.rubber, 0.08, 0.05, sx + s * 1.05, 0.08, sz + 0.42, 'x', 12).tube('solid', C.rubber, 0.08, 0.05, sx + s * 1.05, 0.08, sz - 0.42, 'x', 12); k.box('metal', C.steel, 2.17, 0.07, 0.07, sx, 2.1, sz).box('metal', C.steel, 2.17, 0.06, 0.06, sx, 0.35, sz);
        soft(k, 'gloss', C.orange, 0.92, 1.0, 0.06, 0.12, sx - 0.5, 1.42, sz + 0.05); soft(k, 'glass', '#2b3f63', 0.66, 0.36, 0.07, 0.07, sx - 0.5, 1.68, sz + 0.055); k.box('solid', C.dark, 0.16, 0.035, 0.03, sx - 0.24, 1.3, sz + 0.095); soft(k, 'gloss', C.blue, 0.85, 0.62, 0.06, 0.1, sx + 0.5, 1.62, sz + 0.05); k.box('gloss', '#1b4f9f', 0.5, 0.03, 0.02, sx + 0.5, 1.62, sz + 0.09); soft(k, 'gloss', C.white, 0.85, 0.3, 0.12, 0.08, sx + 0.5, 0.85, sz + 0.06); for (const x of [-0.8, -0.2, 0.2, 0.8]) k.cyl('metal', C.steel, 0.012, 0.012, 0.2, sx + x, 1.92, sz + 0.03, 6);
        // Míchárna: stůl s váhou a regál plechovek
        const mx = 3.4, mz = B + 0.45; for (const s of [-1, 1]) for (const d of [-0.2, 0.2]) k.box('metal', C.steel, 0.05, 3.2, 0.05, mx + s * 1.05, 0, mz + d); const hues = [C.orange, C.blue, C.red, C.green, C.gold, '#8a5fd6', C.white, '#33b6c4']; for (let r = 0; r < 4; r++) { k.box('gloss', C.navy, 2.15, 0.06, 0.48, mx, 0.55 + r * 0.72, mz); for (let i = 0; i < 6; i++) { const c = hues[(i + r * 3) % 8], x = mx - 0.85 + i * 0.34; k.cyl('metal', C.steel, 0.13, 0.13, 0.34, x, 0.61 + r * 0.72, mz, 14).cyl('gloss', c, 0.133, 0.133, 0.2, x, 0.67 + r * 0.72, mz, 14).cyl('metal', C.chrome, 0.115, 0.13, 0.03, x, 0.95 + r * 0.72, mz, 14); } }
        soft(k, 'gloss', C.navy, 0.75, 0.85, 1.7, 0.04, 4.15, 0.45, -5.6); k.box('metal', C.chrome, 0.8, 0.04, 1.75, 4.15, 0.88, -5.6).box('gloss', C.dark, 0.36, 0.08, 0.36, 4.1, 0.92, -5.1).cyl('metal', C.steel, 0.12, 0.12, 0.24, 4.1, 1.0, -5.1, 16).cyl('gloss', C.orange, 0.1, 0.1, 0.012, 4.1, 1.235, -5.1, 16); hues.slice(0, 4).forEach((c, i) => k.cyl('gloss', c, 0.08, 0.065, 0.14, 4.0 + (i % 2) * 0.24, 0.92, -6.1 + Math.floor(i / 2) * 0.24, 12)); }, pgear);
    put(text('LAKOVNA', 3.4, 0.46, '', '#24130a', 0.86), pgear, CX, CH + 0.08, CZ + CL / 2 + 0.16); put(text('LAKOVNA', 2.7, 0.6, '', C.navy, 0.8), wing, PX, 6.45, B + 0.02);
    // Vzorník barev na pravé stěně
    put(pic(2.6, 1.5, (x, W, Y) => { x.fillStyle = '#fffdf9'; x.beginPath(); x.roundRect(0, 0, W, Y, 40); x.fill(); ['#ff8126', '#ffc21a', '#cf3527', '#8a5fd6', '#2466c9', '#33b6c4', '#2fae66', '#f2f4f9', '#aab4c8', '#23283a'].forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.roundRect(50 + (i % 5) * 188, 50 + Math.floor(i / 5) * 250, 168, 226, 26); x.fill(); x.strokeStyle = '#00000022'; x.lineWidth = 4; x.stroke(); }); }), pgear, 4.68, 2.9, 0.4, 0, -Math.PI / 2);
    const [f2, l2] = face(PX, 9.4, 6.2, 'LAKOVNA'); make(k => { for (let i = 0; i < 10; i++) k.box('solid', i % 2 ? '#d5dbe7' : '#e6ebf4', 6.2, 0.482, 0.1, 0, i * 0.48, F - 0.16); for (let i = 0; i < 4; i++) k.box('glass', '#8fb8dc', 1.15, 0.36, 0.04, -2.2 + i * 1.47, 3.42, F - 0.1); }, l2); make(k => k.box('gloss', C.steel, 6.6, 0.36, 0.42, 0, 4.72, F + 0.02).box('gloss', C.dark, 0.3, 0.44, 0.1, 3.85, 1.35, F + 0.03).cyl('neon', '#ff5a4d', 0.045, 0.045, 0.03, 3.85, 1.62, F + 0.09, 12), f2);
    item('paint', pgear, f2, l2);

    // --- Auta ve velkém stání a v lakovně ---
    const geos = new Map(), key = c => c ? [c.v.type, c.v.model, c.v.color, c.v.trailer, c.sign, c.id].join('|') : '';
    function dress(b, c) {
        while (b.car.children.length) b.car.remove(b.car.children[0]); if (!c) return; const v = { trailer: '', ...c.v }, whole = v.type === 'semi' && v.trailer, id = [v.type, v.model, v.color, v.trailer].join('|');
        if (!geos.has(id)) { const k = new BaseKit(T); if (v.host) HOSTE[v.host].make(k); else BASE_BUILD.truck(k, v, 'cab'); if (whole) BASE_BUILD.truck(k, v, 'trailer'); geos.set(id, k.geometry()); if (geos.size > 6) { const old = geos.keys().next().value; for (const n in geos.get(old)) geos.get(old)[n].dispose(); geos.delete(old); } }
        const rig = getBaseRig(v), g = meshes(geos.get(id), CAR), p = getTruckPlate(v), side = (t, w, h, x, y, z, bg, fg) => { for (const q of [-1, 1]) put(text(t, w, h, bg, fg), g, q * x, y, z, 0, q * Math.PI / 2); }; g.position.z = -(rig.front + rig.rear) / 2 + (b.n === 'paint' ? CZ : whole ? -0.25 : 0); if (b.n === 'paint') g.position.x = CX; b.car.add(g);
        if (p && !v.host) put(text(p.text, p.w, p.h, p.bg, p.fg), g, 0, p.y, p.z); const ts = whole && getTrailerSign(v.trailer); if (ts) side(ts.text, ts.w, ts.h, ts.x, ts.y, ts.z, ts.bg, ts.fg); if (c.sign && v.type === 'van') side(c.sign, 2.3, 0.42, 1.045, 1.82, -0.95, c.bg || C.navy, c.fg || C.gold); if (c.sign && v.type === 'solo') side(c.sign, 4.8, 0.72, 1.29, 2.7, -1.4, c.bg || C.navy, c.fg || C.gold);
        if (b === bay) cols.forEach((m, i) => { const e = i % 3, z = v.type === 'semi' ? [6, 2.8, -5.3] : v.type === 'solo' ? [2.62, -2.88, -7.2] : [2.6, -2.6, -7.2]; m.position.z = whole || e === 2 ? z[e] : v.type === 'semi' ? [1.55, -1.65][e] : z[e]; });
    }
    const two = { truckBay: bay, paint: booth }; let dirty = true;
    function park(n, c, now) { const b = two[n]; if (!b) return hall.park(n, c, now); if (key(c) === key(b.next === undefined ? b.now : b.next)) return; if (now || calm) { b.now = c; b.next = undefined; dress(b, c); b.z = 0; b.y = b.up; doorG[n].open = 0; } else b.next = c; dirty = true; wake(); }
    function lift(n, on, now) { const b = two[n]; if (!b) return hall.lift(n, on, now); b.up = on && n === 'truckBay' ? 1.2 : 0; if (now || calm) b.y = b.up; dirty = true; wake(); }
    const still = n => two[n] ? !!two[n].now && two[n].next === undefined && two[n].z === 0 : hall.still(n);

    // --- Nákup ---
    const base = hall.equip; let jama = false; const UP = { van: SERVIS_BAYS.van.up, truck: SERVIS_BAYS.truck.up }, OWNER = { vanLift: 'van', lift: 'truck' };
    function pose(k) { const it = items[k], q = it.q, e = q * q * (3 - 2 * q); it.on.forEach(g => { g.visible = q > 0; g.scale.y = it.lids ? 1 : Math.max(0.001, e); }); it.off.forEach(g => { g.visible = q < 1; }); if (it.lids) { it.lids.scale.y = Math.max(0.03, 1 - e); it.lids.position.y = 4.8 * (1 - it.lids.scale.y); } }
    // want = { klíč: true/false }, neuvedené zůstane. Bez zvedáku auto na stání stojí na zemi, hall.lift s ním nehne.
    function equip(want, now) {
        for (const k in want) { if (!(k in have)) continue; const had = have[k]; have[k] = !!want[k]; if (k === 'pit') { base({ pit: have.pit }); continue; } const n = OWNER[k]; if (n) { const b = hall.bays[n]; base({ [n]: have[k] }); SERVIS_BAYS[n].up = have[k] ? UP[n] : 0; if (!have[k]) { b.up = 0; if (now || calm) b.y = 0; } } if (two[k]) two[k].have = have[k]; if (now || calm || had === have[k] && items[k].q === (have[k] ? 1 : 0)) items[k].q = have[k] ? 1 : 0; pose(k); }
        const rest = {}; for (const k of ['jama', 'rooms', 'wash']) if (k in want) rest[k] = want[k]; if ('jama' in want) jama = !!want.jama; if (Object.keys(rest).length) base(rest); grown(); views(); dirty = true; wake();
    }
    // Hra volá hall.equip({ van, jama, truck, pit, rooms }) dál. Názvy se převedou, takže obě cesty dají stejný výsledek.
    hall.equip = q => { const w = {}, name = { van: 'vanLift', truck: 'lift' }; for (const k in q) w[name[k] || k] = q[k]; equip(w); };
    // Přístavba a místa patří jen k tak velké hale, jaká právě je
    function grown() {
        const E = hall.edge ? hall.edge() : 18, full = E >= 18; wing.visible = bg.visible = pg.visible = full; items.vanLift.off[0].visible = !have.vanLift && !jama; items.lift.off[0].visible = !have.lift && E > SERVIS_BAYS.truck.x + 2;
        if (!phone && full) Object.assign(V.all, { x: 6.6, y: 1, z: 2, w: 63, h: 17, a: 0.02, e: 0.38 });
    }
    function wake() { hall.inset(hall.pad || {}); } // hala se překreslí sama, jen potřebuje pobídnout

    // --- Pohledy ---
    const V = hall.VIEWS, wasAll = V.all, look = hall.look, inset = hall.inset; V.all = { ...wasAll }; if (phone) V.wing = { x: 27.6, y: 1, z: 3.5, w: 20, h: 12, a: 0.02, e: 0.36 };
    // Zavřená přístavba se ukazuje zepředu a z větší dálky
    const views = () => { V.truckBay = have.truckBay ? { x: BX, y: 2.7, z: 1.2, w: 11.5, h: 8.2, a: 0.3, e: 0.24 } : { x: BX, y: 3.2, z: F, w: 13, h: 9, a: 0.16, e: 0.14 }; V.paint = have.paint ? { x: PX + 0.1, y: 2.3, z: 1.2, w: 9.8, h: 6.8, a: 0.24, e: 0.17 } : { x: PX, y: 3.2, z: F, w: 13, h: 9, a: 0.16, e: 0.14 }; }; views(); V.diag = { x: DX + 0.75, y: 1.15, z: DZ - 1.0, w: 4.6, h: 3.1, a: 0.12, e: 0.2 };
    hall.look = (n, snap) => { roof.visible = n !== 'all' && n !== 'wing'; look(n, snap); }; hall.inset = q => { hall.pad = q; inset(q); };
    let sun = null; scene.traverse(q => { if (q.isDirectionalLight && q.castShadow) sun = q; }); const cam = sun && sun.shadow.camera, edge = cam && cam.right; if (cam) { cam.right = 41; cam.updateProjectionMatrix(); } // ať má stíny i přístavba
    for (const k in items) pose(k); grown(); hall.gl.shadowMap.needsUpdate = true;

    function update(dt = 0) {
        let busy = false; for (const k in items) { const it = items[k], w = have[k] ? 1 : 0; if (it.q !== w) { it.q = calm ? w : go(it.q, w, dt / 0.9); pose(k); grown(); busy = true; } }
        for (const n in two) { const b = two[n], d = doorG[n]; let y = b.up; if (b.next !== undefined || Math.abs(b.z) > 0.01) y = 0; if (b.y !== y) { b.y = go(b.y, y, 0.85 * dt); busy = true; } const want = b.next !== undefined || b.z < -0.5 ? 1 : 0; if (d.open !== want) { d.open = go(d.open, want, 1.1 * dt); busy = true; } d.g.scale.y = 1 - d.open * 0.93; d.g.position.y = DH * d.open * 0.93;
            if (b.next !== undefined && b.y < 0.01) { busy = true; if (!b.now || b.z < -21) { b.now = b.next; b.next = undefined; dress(b, b.now); b.z = b.now ? -21.5 : 0; } else if (d.open > 0.9) b.z -= Math.min(9, 1.4 + Math.abs(b.z) * 1.6) * dt; } else if (b.next === undefined && b.z < 0) { if (d.open > 0.9 || b.z > -9) b.z = Math.min(0, b.z + Math.max(0.35, Math.min(9, Math.abs(b.z) * 1.7)) * dt); busy = true; }
            b.car.position.set(0, b.y, b.z); b.moving.forEach(m => { m.position.y = b.y; }); b.car.visible = b.have && (!!b.now); }
        if (diag.visible) wire(); if (busy || dirty) { hall.gl.shadowMap.needsUpdate = true; dirty = false; } if (busy) wake(); return busy;
    }
    update(0);
    return { equip, have, park,
        plug(on) { plugged = on !== false; cableAt = null; wake(); }, // plug(false) odpojí kabel od auta, ať nepřekáží při práci zblízka
        lift, still, update, wing, views: ['truckBay', 'paint', 'diag'],
        dispose() { hall.look = look; hall.inset = inset; hall.equip = base; V.all = wasAll; for (const n of ['truckBay', 'paint', 'diag', 'wing']) delete V[n]; for (const n in two) { scene.remove(two[n].g); delete hall.bays[n]; } for (const n in UP) SERVIS_BAYS[n].up = UP[n]; scene.remove(root); if (cam) { cam.right = edge; cam.updateProjectionMatrix(); } owned.forEach(g => g.dispose()); geos.forEach(q => { for (const n in q) q[n].dispose(); }); cable.geometry.dispose(); pics.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); for (const n in M) M[n].dispose(); CAR.solid.dispose(); } };
}
