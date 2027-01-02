// ============================================================
// AUTOSERVIS JIRSTAN VE 3D
// Hala roste s firmou: na začátku příjem a jedno stání, vedle volný pozemek. Co je za hranou haly, uřízne rovina `cut` (equip).
// Celá má čtyři stání: zvedák pro dodávky, sloupové zvedáky pro nákladní vozy, montážní kanál s brzdovou stolicí a myčka.
// Vlevo je příjem zákazníků. Auta staví BASE_BUILD.truck, lidi roomPerson, takže vypadají stejně jako na základně.
// Potřebuje: base3d.js, models3d.js, tahace3d.js, dodavky3d.js, traffic3d.js, floors3d.js, core.js (CAR_COLORS).
// Stav hry nečte ani nemění, všechno dostává přes park(), lift(), wash() a equip().
// ============================================================

const SERVIS_BAYS = { van: { x: -12.4, up: 2.15 }, truck: { x: -3.8, up: 1.35 }, pit: { x: 4.8, up: 0 }, wash: { x: 13, up: 0 } };

function createServis3d(T, host, o = {}) {
    const calm = !!o.calm, phone = !!o.phone, soft = window.TRUCK_KIT.soft;
    const canvas = document.createElement('canvas'); canvas.tabIndex = 0; canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'Hala autoservisu. Tažením nebo šipkami se rozhlížíš.'); host.append(canvas);
    const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!o.keep });
    gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false; gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.12;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, 1, 160), clock = { t: 0 }; scene.background = new T.Color('#a9d2f7');
    const L = -25, R = 18, B = -9, F = 8.5, H = 7.6; // okraje a výška haly
    const EDGES = [-6.2, 2.45, 10.6, R + 1], cut = new T.Plane(new T.Vector3(-1, 0, 0), R + 1), clip = { clippingPlanes: [cut], clipShadows: true }; gl.localClippingEnabled = true; // kde končí hala s jedním až čtyřmi stáními
    const C = { floor: '#8b92a6', line: '#ffc21a', steel: '#aab4c8', dark: '#23283a', navy: '#1c2f63', orange: '#ff8126', red: '#cf3527', blue: '#2466c9', wood: '#b9824e', rubber: '#1b1d24', white: '#f2f4f9', wall: '#f3ede3' };

    // --- Světlo a materiály ---
    { const s = new T.Scene(), pm = new T.PMREMGenerator(gl), add = (c, p, w, h, d, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.material.color.multiplyScalar(p); m.position.set(x, y, z); s.add(m); };
      add('#7b84a3', 1, 40, 16, 40, 0, 6, 0); for (const z of [-7, 0, 7]) add('#ffffff', 5, 22, 0.2, 1.2, 0, 12, z); add('#bfe0ff', 3, 24, 6, 0.2, 0, 5, -16); add('#ffe6c8', 2, 24, 5, 0.2, 0, 6, 17);
      scene.environment = pm.fromScene(s, 0.03).texture; pm.dispose(); s.traverse(q => { if (q.geometry) { q.geometry.dispose(); q.material.dispose(); } }); }
    const sun = new T.DirectionalLight('#fff3df', 2.1); sun.position.set(-9, 22, 15); sun.target.position.set(-3, 0, 0); sun.castShadow = true; sun.shadow.mapSize.set(phone ? 2048 : 4096, phone ? 1024 : 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = 4;
    Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 17, bottom: -21, near: 2, far: 60 }); scene.add(sun, sun.target, new T.HemisphereLight('#f4f8ff', '#8b8494', 0.75));
    const std = q => new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.05, ...q }), basic = q => new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, ...q });
    const M = { solid: std({ envMapIntensity: 0.65 }), metal: std({ roughness: 0.28, metalness: 0.75 }), gloss: std({ roughness: 0.22, envMapIntensity: 1.1 }), glass: std({ roughness: 0.08, metalness: 0.4 }), lit: basic(), neon: basic(), pane: new T.MeshStandardMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.2, roughness: 0.05, depthWrite: false, side: T.DoubleSide }) }, OUT = {};
    for (const n in M) { OUT[n] = M[n].clone(); Object.assign(M[n], clip); } // OUT = co stojí venku a neuřezává se
    const meshes = (geo, mats = M) => { const g = new T.Group(); for (const n in geo) { const m = new T.Mesh(geo[n], mats[n] || mats.solid); m.castShadow = n !== 'pane' && n !== 'lit' && n !== 'neon'; m.receiveShadow = n !== 'pane'; if (n === 'pane') m.renderOrder = 5; g.add(m); } return g; };
    const make = (f, parent = scene, mats = M) => { const k = new BaseKit(T); f(k); const g = meshes(k.geometry(), mats); parent.add(g); return g; };
    const pics = new Map();
    function picture(id, w, h, draw) { // obrázek nakreslený na plátno, stejný se nevyrábí dvakrát
        if (!pics.has(id)) { const c = document.createElement('canvas'); c.width = 1024; c.height = Math.max(32, Math.round(1024 * h / w)); draw(c.getContext('2d'), c.width, c.height); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; pics.set(id, new T.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, ...clip })); }
        return new T.Mesh(new T.PlaneGeometry(w, h), pics.get(id));
    }
    const text = (s, w, h, bg, fg, size = 0.66) => picture([s, bg, fg, w, h].join('|'), w, h, (x, W, HH) => { if (bg) { x.fillStyle = bg; x.fillRect(0, 0, W, HH); } x.fillStyle = fg; x.font = `700 ${Math.round(HH * size)}px Cedule, Barlow, Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, W / 2, HH * 0.54, W * 0.94); });
    const hang = (m, x, y, z, ry = 0, rx = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, 0); scene.add(m); return m; };

    // --- Hala ---
    const yard = new T.Group(), doors = {}, bays = {}, names = Object.keys(SERVIS_BAYS), DW = 4.7, DH = 5.1;
    let roof;
    (function hall() {
        const plane = (w, h, color, x, y, z, rx, ry, mat = {}) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ color, roughness: 0.75, envMapIntensity: 0.5, ...mat })); m.rotation.set(rx, ry, 0); m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); return m; };
        plane(R - L, F - B, C.floor, (L + R) / 2, 0, (F + B) / 2, -Math.PI / 2, 0, { roughness: 0.34, envMapIntensity: 0.8, ...clip });
        plane(180, 90, '#7d8798', 0, -0.06, B - 30, -Math.PI / 2, 0); plane(180, 60, '#737c94', 0, -0.12, F + 29, -Math.PI / 2, 0); // dvůr za vraty a před halou
        plane(F - B, H, C.wall, L, H / 2, (F + B) / 2, 0, Math.PI / 2); plane(F - B, H, '#d6ebfb', R, H / 2, (F + B) / 2, 0, -Math.PI / 2, clip);
        make(k => {
            // Zadní stěna kolem vrat
            const xs = names.map(n => SERVIS_BAYS[n].x); let from = L;
            for (const x of [...xs, null]) { const to = x === null ? R : x - DW / 2; k.box('solid', C.wall, to - from, H, 0.3, (from + to) / 2, 0, B - 0.15).box('solid', C.navy, to - from, 1.1, 0.04, (from + to) / 2, 0, B + 0.02).box('solid', C.orange, to - from, 0.09, 0.05, (from + to) / 2, 1.1, B + 0.02); if (x !== null) { k.box('solid', C.wall, DW, H - DH, 0.3, x, DH, B - 0.15); from = x + DW / 2; } }
            for (const x of xs) for (const s of [-1, 1]) { k.box('metal', C.steel, 0.14, DH, 0.16, x + s * (DW / 2 + 0.03), 0, B + 0.08); for (let i = 0; i < 6; i++) k.box('solid', i % 2 ? C.rubber : C.line, 0.2, 0.2, 0.18, x + s * (DW / 2 + 0.03), i * 0.2, B + 0.09); }
            for (const x of xs) k.box('metal', C.steel, DW + 0.5, 0.42, 0.5, x, DH, B + 0.2).box('solid', C.dark, 0.3, 0.42, 0.26, x + DW / 2 + 0.55, 1.3, B + 0.12).box('neon', '#3ddc84', 0.08, 0.08, 0.04, x + DW / 2 + 0.55, 1.56, B + 0.26).box('neon', '#ff5a4d', 0.08, 0.08, 0.04, x + DW / 2 + 0.55, 1.42, B + 0.26);
            k.box('solid', C.navy, F - B, 1.1, 0.04, L + 0.03, 0, (F + B) / 2, Math.PI / 2); // sokl vlevo
            // Podlaha: žluté čáry kolem stání, odtokové rošty, spáry
            for (const x of [-16.9, -8.1, 0.5, 9.1]) k.box('solid', C.line, 0.14, 0.012, 13.4, x, 0, -0.6);
            k.box('solid', C.dark, R - L, 0.13, 0.25, (L + R) / 2, -0.12, F + 0.12); for (let x = L + 1; x < R; x += 2.2) k.box('solid', C.line, 1.1, 0.02, 0.26, x, 0, F + 0.12); for (const n of names) k.box('solid', '#dfe5f0', 0.1, 0.01, 9, SERVIS_BAYS[n].x - 2.4, -0.11, F + 5.5).box('solid', '#dfe5f0', 0.1, 0.01, 9, SERVIS_BAYS[n].x + 2.4, -0.11, F + 5.5);
            for (const x of [-8.1, 0.5]) for (let i = 0; i < 9; i++) k.box('solid', '#8f98ac', 0.05, 0.008, 0.5, x, 0.001, 7.2);
            for (let z = -6; z < 8; z += 4.5) k.box('solid', '#959eb2', 26, 0.006, 0.03, -3.9, 0, z);
        });
        roof = make(k => { // strop je zvlášť: nevrhá stín a při pohledu na celou halu se schová
            // Příhradové nosníky, zářivky, vzduchotechnika a jeřábová dráha
            for (const z of [-6.6, -1]) { for (const y of [0, 0.75]) k.box('solid', '#c3ccdd', R - L, 0.12, 0.14, (L + R) / 2, H - 0.75 + y, z); for (let x = L + 0.9, i = 0; x < R; x += 1.5, i++) k.box('solid', '#c3ccdd', 0.07, 1.05, 0.07, x, H - 0.86, z, 0, 0, i % 2 ? 0.8 : -0.8); }
            for (const z of [-3.8, 1.8]) for (let x = L + 3; x < R - 1; x += 4.3) k.box('solid', '#dfe5f0', 2.7, 0.1, 0.34, x, H - 0.98, z).box('lit', '#ffffff', 2.5, 0.05, 0.22, x, H - 1.03, z);
            k.tube('metal', '#cdd6e6', 0.32, R - L - 9, 1, H - 0.35, -7.7, 'x', 18); for (let x = -15; x < R; x += 4) k.tube('metal', '#aeb9cd', 0.345, 0.12, x, H - 0.35, -7.7, 'x', 18).box('solid', C.dark, 0.7, 0.05, 0.36, x + 2, H - 0.7, -7.6);
            for (const [c, y] of [[C.red, 6.05], [C.blue, 5.88], [C.line, 5.71]]) k.tube('solid', c, 0.045, 25, 5.3, y, B + 0.14, 'x', 8); // rozvody vzduchu, vody a oleje
        }); roof.traverse(q => { q.castShadow = false; });
        for (const n of names) { // rolovací vrata s okny
            const d = make(k => { for (let i = 0; i < 9; i++) { const y = i * DH / 9; k.box(i === 5 || i === 6 ? 'glass' : 'solid', i === 5 || i === 6 ? '#8cc3f2' : i % 2 ? '#c9d3e6' : '#d5deee', DW - 0.1, DH / 9 - 0.03, 0.09, 0, y, 0); if (i === 5 || i === 6) for (let j = 0; j < 5; j++) k.box('solid', '#c9d3e6', 0.12, DH / 9 - 0.03, 0.11, -DW / 2 + 0.1 + j * (DW - 0.2) / 4, y, 0); } k.box('solid', C.rubber, DW - 0.1, 0.08, 0.12, 0, 0, 0); });
            d.position.set(SERVIS_BAYS[n].x, 0, B + 0.02); doors[n] = { g: d, open: 0, want: 0 };
        }
        // Co je vidět vraty: zeleň a sousední hala
        make(k => { k.box('solid', '#cfd7e8', 60, 6, 6, 0, 0, B - 34).box('solid', C.navy, 60.1, 1.05, 6.1, 0, 5, B - 34); for (let i = 0; i < 16; i++) k.ball('solid', i % 2 ? '#5fa874' : '#4d9465', 1.7 + (i % 3) * 0.4, -30 + i * 4, 1.4, B - 28 - (i % 4)); }, scene, OUT);
    })();

    // --- Vybavení po stěnách ---
    const tire = (k, x, y, z, r = 0.44, w = 0.28, ax = 'x') => k.tube('solid', C.rubber, r, w, x, y, z, ax, 22).tube('metal', '#c4ccda', r * 0.58, w + 0.02, x, y, z, ax, 18).tube('solid', '#3a4152', r * 0.2, w + 0.05, x, y, z, ax, 10);
    const cabinet = (k, x, z, c, w = 1.15, wheels = true) => { soft(k, 'gloss', c, w, 1.0, 0.62, 0.05, x, 0.65, z); for (let i = 0; i < 6; i++) k.box('solid', '#00000022'.slice(0, 7), w - 0.1, 0.012, 0.01, x, 0.26 + i * 0.15, z + 0.312).box('metal', '#e8edf6', w * 0.55, 0.025, 0.035, x, 0.33 + i * 0.145, z + 0.325); k.box('solid', C.rubber, w + 0.02, 0.05, 0.66, x, 1.15, z); if (wheels) for (const a of [-1, 1]) for (const b of [-1, 1]) k.tube('solid', C.rubber, 0.08, 0.06, x + a * (w / 2 - 0.14), 0.08, z + b * 0.2, 'x', 12); };
    const barrel = (k, x, z, c, y = 0) => { k.cyl('gloss', c, 0.32, 0.32, 0.92, x, y, z, 20); for (const h of [0.28, 0.6, 0.89]) k.cyl('gloss', c, 0.34, 0.34, 0.05, x, y + h, z, 20); k.cyl('metal', C.steel, 0.05, 0.05, 0.04, x + 0.17, y + 0.93, z, 10); };
    const vise = (k, x, y, z) => k.cyl('solid', C.blue, 0.14, 0.17, 0.12, x, y, z, 14).box('gloss', C.blue, 0.2, 0.17, 0.4, x, y + 0.12, z).box('metal', C.steel, 0.22, 0.09, 0.05, x, y + 0.24, z + 0.12).box('metal', C.steel, 0.22, 0.09, 0.05, x, y + 0.24, z + 0.22).tube('metal', C.steel, 0.02, 0.34, x, y + 0.18, z + 0.34, 'x', 8);
    function bench(k, x, w, seed) { // ponk s nářadím na děrované stěně
        const z = B + 0.62; k.box('solid', '#3a4668', w, 0.08, 0.72, x, 0.18, z).box('solid', C.wood, w + 0.1, 0.09, 0.86, x, 0.88, z); for (const s of [-1, 1]) for (const d of [-0.3, 0.3]) k.box('solid', '#2c3654', 0.09, 0.88, 0.09, x + s * (w / 2 - 0.08), 0, z + d);
        k.box('solid', '#31406a', w, 1.75, 0.06, x, 1.45, B + 0.08); for (let i = 0; i < w * 5; i++) for (let j = 0; j < 5; j++) if ((i * 7 + j * 3 + seed) % 4 === 0) k.box('solid', '#22305a', 0.05, 0.05, 0.01, x - w / 2 + 0.15 + i * 0.2, 1.55 + j * 0.33, B + 0.115);
        const n = Math.floor(w / 0.23), zz = B + 0.15; // klíče podle velikosti, kladiva, šroubováky, kleště
        for (let i = 0; i < n; i++) { const px = x - w / 2 + 0.16 + i * 0.23, l = 0.26 + (i / n) * 0.42; k.box('metal', '#dfe6f2', 0.045, l, 0.025, px, 2.35, zz).tube('metal', '#dfe6f2', 0.055, 0.03, px, 2.35, zz, 'z', 10).box('metal', '#dfe6f2', 0.11, 0.09, 0.028, px, 2.35 + l, zz); }
        for (let i = 0; i < n; i++) { const px = x - w / 2 + 0.16 + i * 0.23, q = (i + seed) % 4; if (q === 0) k.box('solid', C.wood, 0.045, 0.42, 0.04, px, 1.62, zz).box('metal', '#7d879c', 0.2, 0.1, 0.09, px, 2.02, zz); else if (q === 1) k.box('gloss', C.red, 0.06, 0.18, 0.05, px, 1.85, zz).box('metal', '#dfe6f2', 0.025, 0.24, 0.025, px, 1.62, zz); else if (q === 2) k.box('gloss', C.orange, 0.04, 0.3, 0.035, px - 0.04, 1.62, zz, 0, 0, 0.12).box('gloss', C.orange, 0.04, 0.3, 0.035, px + 0.04, 1.62, zz, 0, 0, -0.12).box('metal', '#8a93a8', 0.09, 0.13, 0.04, px, 1.9, zz); else k.box('gloss', C.line, 0.06, 0.18, 0.05, px, 1.85, zz).box('metal', '#dfe6f2', 0.025, 0.24, 0.025, px, 1.62, zz); }
        vise(k, x - w / 2 + 0.35, 0.97, z + 0.08); soft(k, 'gloss', C.red, 0.55, 0.26, 0.28, 0.03, x + 0.2, 1.1, z).box('metal', C.steel, 0.3, 0.03, 0.03, x + 0.2, 1.25, z);
        for (let i = 0; i < 4; i++) k.cyl('gloss', [C.blue, C.line, '#2f9e5a', C.orange][i], 0.055, 0.055, 0.24, x + w / 2 - 0.2 - i * 0.14, 0.97, z - 0.2 + (i % 2) * 0.12, 12); k.box('solid', C.white, 0.3, 0.02, 0.4, x - 0.35, 0.97, z + 0.1, 0.3);
        for (const [i, c] of [C.blue, C.orange, C.blue].entries()) k.box('gloss', c, w / 3 - 0.08, 0.34, 0.5, x - w / 3 + i * w / 3, 0.26, z);
    }
    make(k => {
        bench(k, -8.1, 3.4, 0); bench(k, 0.5, 3.5, 2);
        // Regál s pneumatikami za dodávkovým stáním a u vrat myčky
        for (const [x, w] of [[-16.6, 2.9]]) { for (const s of [-1, 1]) for (const d of [0, 0.75]) k.box('solid', C.blue, 0.09, 4.6, 0.09, x + s * w / 2, 0, B + 0.3 + d); for (let j = 0; j < 4; j++) { k.box('solid', C.orange, w, 0.1, 0.08, x, 0.35 + j * 1.1, B + 0.32).box('solid', C.orange, w, 0.1, 0.08, x, 0.35 + j * 1.1, B + 1.04); for (let i = 0; i < 8; i++) if ((i * 5 + j * 3) % 11) tire(k, x - w / 2 + 0.28 + i * 0.335, 0.9 + j * 1.1, B + 0.68, 0.43, 0.27); } }
        // Police s díly
        for (const x of [8.95]) { for (const s of [-1, 1]) for (const d of [0, 0.6]) k.box('solid', C.dark, 0.07, 3.5, 0.07, x + s * 1.25, 0, B + 0.3 + d); for (let j = 0; j < 5; j++) { k.box('metal', '#c4cddd', 2.55, 0.05, 0.68, x, 0.2 + j * 0.78, B + 0.6); for (let i = 0; i < 6; i++) { const q = (i * 3 + j * 5) % 6, h = 0.26 + (q % 3) * 0.12; q === 5 ? tire(k, x - 1.03 + i * 0.41, 0.42 + j * 0.78, B + 0.6, 0.17, 0.12, 'z') : k.box(q < 3 ? 'gloss' : 'solid', ['#2f7fd0', C.orange, '#3fa36a', '#d9b98c', '#cfa871'][q], 0.34, h, 0.44, x - 1.03 + i * 0.41, 0.25 + j * 0.78, B + 0.6).box('solid', C.white, 0.2, 0.09, 0.01, x - 1.03 + i * 0.41, 0.33 + j * 0.78, B + 0.825); } } }
        // Sudy s olejem a výdejní pistole, kompresor
        k.box('solid', '#d8a53a', 2.0, 0.16, 0.9, -16.7, 0, -6.3); barrel(k, -17.3, -6.3, C.blue, 0.16); barrel(k, -16.6, -6.3, C.red, 0.16); barrel(k, -15.95, -6.3, '#2f9e5a', 0.16); for (const x of [-17.3, -16.6]) k.cyl('metal', C.steel, 0.045, 0.045, 0.5, x, 1.08, -6.3, 10).box('gloss', C.dark, 0.16, 0.2, 0.16, x, 1.5, -6.3);
        k.tube('gloss', C.blue, 0.36, 1.6, 0.4, 0.68, -6.6, 'x', 22).ball('gloss', C.blue, 0.36, -0.4, 0.68, -6.6).ball('gloss', C.blue, 0.36, 1.2, 0.68, -6.6); soft(k, 'solid', C.dark, 0.6, 0.44, 0.5, 0.05, 0.1, 1.28, -6.6); k.tube('metal', C.steel, 0.24, 0.12, 0.75, 1.3, -6.42, 'z', 20).tube('solid', C.rubber, 0.08, 0.14, 0.75, 1.3, -6.4, 'z', 12); for (const x of [-0.15, 0.95]) for (const s of [-1, 1]) k.box('solid', C.dark, 0.08, 0.36, 0.08, x, 0, -6.6 + s * 0.22);
        // Zouvačka a vyvažovačka pneumatik
        soft(k, 'gloss', C.red, 1.1, 0.75, 0.95, 0.06, -17.6, 0.4, 0.2); k.cyl('metal', C.steel, 0.42, 0.42, 0.08, -17.5, 0.78, 0.3, 24).box('gloss', C.red, 0.2, 1.7, 0.24, -18.0, 0.7, -0.15).box('metal', C.steel, 0.9, 0.12, 0.12, -17.65, 2.3, -0.1).box('metal', C.steel, 0.09, 1.1, 0.09, -17.3, 1.25, -0.05); k.tube('solid', C.rubber, 0.42, 0.27, -17.5, 1.02, 0.3, 'y', 22).cyl('solid', C.rubber, 0.43, 0.43, 0.26, -17.5, 0.87, 0.3, 24).cyl('metal', '#c4ccda', 0.25, 0.25, 0.27, -17.5, 0.87, 0.3, 18);
        soft(k, 'gloss', C.blue, 0.75, 1.0, 1.05, 0.06, -17.7, 0.5, 2.8); tire(k, -17.05, 0.92, 2.8, 0.4, 0.24); k.box('solid', C.dark, 0.1, 0.5, 0.75, -17.85, 1.25, 2.8, 0, 0, 0.1).box('neon', '#7fe3ff', 0.02, 0.36, 0.6, -17.785, 1.32, 2.8, 0, 0, 0.1); tire(k, -17.2, 0.42, 4.2, 0.42, 0.26); tire(k, -17.2, 0.42, 4.75, 0.42, 0.26); tire(k, -17.2, 1.12, 4.47, 0.42, 0.26);
        // Pojízdné skříňky, zvedák na převodovky, vana na olej, servisní židle, kužely, hasicí přístroj
        cabinet(k, -9.4, -4.4, C.red); cabinet(k, 1.6, 3.4, C.blue, 1.0); cabinet(k, -8.2, 4.0, C.orange, 1.0);
        for (const [x, z] of [[-8.35, 6.9], [0.35, 6.9]]) k.box('solid', C.orange, 0.46, 0.05, 0.46, x, 0, z).rock('solid', C.orange, 0.19, 0.66, x, 0.05, z, 16).cyl('solid', C.white, 0.115, 0.145, 0.13, x, 0.28, z, 16);
        for (const x of [-5.95, 2.72]) k.cyl('gloss', C.red, 0.12, 0.12, 0.52, x, 1.35, B + 0.2, 16).cyl('solid', C.dark, 0.05, 0.07, 0.12, x, 1.87, B + 0.2, 10).box('solid', C.red, 0.4, 0.4, 0.02, x, 2.3, B + 0.02); k.box('gloss', C.white, 0.55, 0.42, 0.16, 6.95 + 0.55, 1.6, B + 0.1).box('gloss', '#2f9e5a', 0.28, 0.08, 0.02, 7.5, 1.77, B + 0.19).box('gloss', '#2f9e5a', 0.08, 0.28, 0.02, 7.5, 1.67, B + 0.19);
        // Navijáky hadic pod stropem
        for (const [x, c] of [[-9.4, C.red], [-6.7, C.blue], [1.9, C.red], [7.6, C.blue]]) k.tube('gloss', c, 0.3, 0.2, x, H - 1.35, -1, 'x', 22).tube('solid', C.dark, 0.23, 0.24, x, H - 1.35, -1, 'x', 18).box('solid', C.dark, 0.08, 0.5, 0.08, x, H - 1.2, -1).cyl('solid', c, 0.025, 0.025, 2.9, x, 3.05, -0.75, 6).cyl('metal', C.steel, 0.045, 0.03, 0.24, x, 2.84, -0.75, 10);
        // Dílenský jeřábek s motorem
        const ex = 0.75, ez = 0.2; for (const s of [-1, 1]) k.box('gloss', C.orange, 0.11, 0.11, 1.9, ex + s * 0.45, 0.1, ez, s * 0.12); k.box('gloss', C.orange, 1.05, 0.12, 0.12, ex, 0.1, ez - 0.9).box('gloss', C.orange, 0.15, 1.95, 0.15, ex, 0.15, ez - 0.85).box('gloss', C.orange, 0.13, 0.13, 1.55, ex, 2.0, ez - 0.15, 0, -0.12).tube('metal', C.steel, 0.05, 0.9, ex, 1.55, ez - 0.55, 'z', 10).cyl('metal', C.steel, 0.02, 0.02, 0.5, ex, 1.62, ez + 0.5, 6);
        soft(k, 'metal', '#8d97aa', 0.62, 0.5, 0.8, 0.05, ex, 1.0, ez + 0.5); for (const s of [-1, 1]) { k.box('gloss', C.dark, 0.24, 0.18, 0.76, ex + s * 0.24, 1.22, ez + 0.5, 0, 0, -s * 0.5); for (let i = 0; i < 4; i++) k.tube('metal', '#c98a4a', 0.045, 0.2, ex + s * 0.42, 1.1, ez + 0.22 + i * 0.19, 'x', 8); } k.box('solid', '#3a4152', 0.5, 0.18, 0.7, ex, 0.62, ez + 0.5).tube('solid', C.dark, 0.17, 0.08, ex, 0.95, ez + 0.95, 'z', 18).tube('solid', C.dark, 0.09, 0.08, ex + 0.22, 1.12, ez + 0.95, 'z', 14).tube('gloss', C.line, 0.05, 0.2, ex, 1.38, ez + 0.5, 'z', 10);
    });
    const outside = new T.Group(); scene.add(outside); // je vidět jen při pohledu na celou halu
    make(k => { // před halou: živý plot, stromy, lampy a sloup s nápisem
        for (let x = L - 6; x < R + 8; x += 1.5) soft(k, 'solid', Math.round(x * 2) % 2 ? '#4f9a68' : '#5aa974', 1.55, 1.0, 1.0, 0.3, x, 0.35, F + 13.2);
        for (const [x, s] of [[-28, 1.3], [-20, 1], [-8.2, 1.1], [8.9, 1], [21, 1.35], [24, 1]]) { k.cyl('solid', '#8a5f3c', 0.14, 0.2, 2 * s, x, -0.1, F + 15.5, 10); for (const [a, b, c, q] of [[0, 2.6, 0, 1.3], [0.6, 2.2, 0.3, 0.9], [-0.6, 2.3, -0.2, 0.95], [0.1, 3.4, 0, 0.85]]) k.add('solid', q > 1 ? '#4b9663' : '#62b27d', new T.SphereGeometry(q * s, 12, 9), x + a * s, b * s, F + 15.5 + c * s); }
        k.box('gloss', C.navy, 2.6, 4.6, 0.4, -20.6, -0.1, F + 5).box('gloss', C.orange, 2.62, 0.4, 0.42, -20.6, 3.3, F + 5);
    }, outside, OUT); for (const m of [hang(text('SERVIS', 2.3, 0.75, '', '#ffffff', 0.8), -20.6, 3.95, F + 5.21), hang(text('JIRSTAN', 2.3, 0.6, '', '#ffc21a', 0.8), -20.6, 2.75, F + 5.21)]) outside.add(m);
    // Nápisy, čísla stání, hodiny a plakáty
    const sign = hang(text('AUTOSERVIS JIRSTAN', 13, 1.15, '', C.navy, 0.86), 0.5, 6.62, B + 0.05); const marks = []; names.forEach((n, i) => { marks[i] = hang(text(String(i + 1), 1.5, 1.5, '', '#ffc21a', 0.95), SERVIS_BAYS[n].x - 2.9, 0.02, 6.6, 0, -Math.PI / 2); hang(text(String(i + 1), 0.8, 0.8, C.orange, '#ffffff', 0.8), SERVIS_BAYS[n].x + DW / 2 + 0.6, 4.3, B + 0.03); });
    hang(picture('hodiny', 0.9, 0.9, (x, W) => { x.translate(W / 2, W / 2); x.fillStyle = '#1c2f63'; x.beginPath(); x.arc(0, 0, W * 0.49, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, W * 0.43, 0, 7); x.fill(); x.strokeStyle = '#23283a'; x.lineCap = 'round'; for (let i = 0; i < 12; i++) { x.lineWidth = 22; x.beginPath(); x.moveTo(0, -W * 0.38); x.lineTo(0, -W * 0.33); x.stroke(); x.rotate(Math.PI / 6); } x.lineWidth = 34; x.rotate(5.58); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -W * 0.22); x.stroke(); x.rotate(-5.58 + 4.19); x.lineWidth = 24; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -W * 0.33); x.stroke(); }), -8.1, 4.4, B + 0.05);

    // --- Příjem zákazníků vlevo za sklem ---
    make(k => {
        const x0 = L + 0.1, x1 = -18.7, cx = (x0 + x1) / 2, w = x1 - x0, z1 = 5.6;
        for (let i = 0; i < 12; i++) k.box('solid', i % 2 ? '#c79a68' : '#bd8f5d', w / 12, 0.05, z1 - B, x0 + (i + 0.5) * w / 12, 0, (B + z1) / 2);
        // skleněná stěna k hale s rámem
        for (let i = 0; i <= 6; i++) k.box('solid', C.dark, 0.1, 3.3, 0.1, x1, 0, B + 0.1 + i * (z1 - B) / 6 - (i === 6 ? 0.1 : 0)); k.box('solid', C.dark, 0.12, 0.14, z1 - B, x1, 3.3, (B + z1) / 2).box('solid', C.orange, 0.13, 0.35, z1 - B, x1, 3.44, (B + z1) / 2).box('solid', C.dark, 0.1, 0.1, z1 - B, x1, 0.02, (B + z1) / 2).add('pane', '#ffffff', new T.PlaneGeometry(z1 - B, 3.2), x1, 1.7, (B + z1) / 2, 0, Math.PI / 2);
        // pult, dva monitory, zvonek, květina
        soft(k, 'gloss', C.white, 3.3, 1.05, 0.7, 0.08, cx, 0.58, -4.4); k.box('solid', C.wood, 3.5, 0.08, 0.95, cx, 1.1, -4.4).box('neon', C.orange, 3.32, 0.06, 0.03, cx, 0.2, -4.04); for (const x of [-0.8, 0.8]) k.box('solid', C.dark, 0.7, 0.44, 0.05, cx + x, 1.32, -4.55).box('solid', C.dark, 0.08, 0.16, 0.06, cx + x, 1.17, -4.55); k.cyl('metal', '#f0c44d', 0.02, 0.09, 0.07, cx, 1.18, -4.15, 14);
        // regál s oleji a autobateriemi za pultem
        for (let j = 0; j < 4; j++) { k.box('solid', C.wood, 4.6, 0.07, 0.42, cx, 0.6 + j * 0.72, B + 0.3); for (let i = 0; i < 13; i++) { const q = (i + j * 2) % 5; q < 3 ? k.box('gloss', [C.blue, C.orange, C.line][q], 0.24, 0.36, 0.18, cx - 2.1 + i * 0.35, 0.67 + j * 0.72, B + 0.32).cyl('solid', C.dark, 0.04, 0.04, 0.07, cx - 2.16 + i * 0.35, 1.03 + j * 0.72, B + 0.32, 8) : k.box('solid', q === 3 ? C.dark : '#e8ebf2', 0.28, 0.26, 0.24, cx - 2.1 + i * 0.35, 0.67 + j * 0.72, B + 0.32); } }
        // čekárna: pohovka, stolek s časopisy, kávovar, koberec
        k.box('solid', '#39508f', 3.9, 0.02, 3.3, cx - 0.3, 0.05, 2.3).box('solid', '#4a64ac', 3.6, 0.02, 3.0, cx - 0.3, 0.065, 2.3); soft(k, 'solid', C.orange, 0.95, 0.42, 2.7, 0.12, x0 + 0.75, 0.32, 2.3); soft(k, 'solid', C.orange, 0.3, 0.75, 2.7, 0.12, x0 + 0.34, 0.72, 2.3); for (const s of [-1, 1]) soft(k, 'solid', '#e86f18', 0.95, 0.62, 0.26, 0.1, x0 + 0.75, 0.42, 2.3 + s * 1.35);
        k.cyl('solid', C.wood, 0.5, 0.5, 0.06, cx + 0.2, 0.46, 2.3, 24).cyl('metal', C.steel, 0.05, 0.22, 0.42, cx + 0.2, 0.05, 2.3, 14).box('solid', C.blue, 0.24, 0.02, 0.32, cx + 0.08, 0.52, 2.35, 0.4).box('solid', C.red, 0.24, 0.02, 0.32, cx + 0.3, 0.52, 2.2, -0.3);
        k.box('solid', C.dark, 0.7, 0.95, 0.7, x0 + 0.5, 0.05, -1.6); soft(k, 'metal', '#c9d1df', 0.5, 0.6, 0.5, 0.05, x0 + 0.5, 1.32, -1.6); k.box('neon', '#ff9b4a', 0.02, 0.1, 0.24, x0 + 0.76, 1.45, -1.6);
        for (const [x, z, s] of [[x1 - 0.6, 4.9, 1.1], [x0 + 0.6, 4.9, 1], [x1 - 0.6, -7.4, 1.2]]) { k.cyl('gloss', C.white, 0.34 * s, 0.25 * s, 0.55 * s, x, 0.05, z, 20); for (let i = 0; i < 9; i++) { const a = i * 2.4, g = new T.SphereGeometry(0.34 * s, 8, 6); g.scale(0.35, 1.5, 0.12); k.add('solid', i % 2 ? '#3f9a63' : '#5cb87e', g, x + Math.cos(a) * 0.17 * s, (0.95 + (i % 3) * 0.14) * s, z + Math.sin(a) * 0.17 * s, Math.sin(a) * 0.5, -a, -Math.cos(a) * 0.5); } }
    });
    hang(text('PŘÍJEM', 2.6, 0.5, C.orange, '#ffffff', 0.72), (L - 18.7) / 2, 4.1, B + 0.03);

    // --- Stání ---
    const plate = q => { const m = {}; for (const n of ['solid', 'glass']) { // lak se špínou: hnědé skvrny, dole hustší
        const s = std(n === 'glass' ? { roughness: 0.07, metalness: 0.5, envMapIntensity: 1.4 } : { roughness: 0.36, envMapIntensity: 0.95 }); s.onBeforeCompile = p => { p.uniforms.uDirt = q;
            p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDirt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDirt = position;');
            p.fragmentShader = p.fragmentShader.replace('#include <common>', `#include <common>\n#define DIRT ${n === 'glass' ? '.55' : '1.'}\nvarying vec3 vDirt; uniform float uDirt; float dAmt;
                float dh(vec3 p) { return fract(sin(dot(p, vec3(12.98, 78.23, 37.7))) * 43758.5); }
                float dn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(dh(i), dh(i + vec3(1,0,0)), f.x), mix(dh(i + vec3(0,1,0)), dh(i + vec3(1,1,0)), f.x), f.y), mix(mix(dh(i + vec3(0,0,1)), dh(i + vec3(1,0,1)), f.x), mix(dh(i + vec3(0,1,1)), dh(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
                .replace('#include <color_fragment>', `#include <color_fragment>\nfloat dz = dn(vDirt * 1.7) * .5 + dn(vDirt * 4.3) * .32 + dn(vDirt * 13.) * .18; float low = 1. - smoothstep(.4, 2.9, vDirt.y);
                dAmt = uDirt * DIRT * clamp(smoothstep(.62 - .42 * low, .8 - .2 * low, dz + uDirt * .16) * .92 + low * .3, 0., .95); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.2, .125, .055), vec3(.36, .25, .13), dz), dAmt);`)
                .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .95, dAmt);'); }; m[n] = s; } m.lit = m.neon = M.lit; return m; };
    for (const n of names) { const g = new T.Group(), car = new T.Group(), gear = new T.Group(); g.position.x = SERVIS_BAYS[n].x; g.add(gear, car); scene.add(g); const dirt = { value: 0 }; bays[n] = { n, g, car, gear, dirt, mats: plate(dirt), have: true, now: null, next: undefined, z: 0, y: 0, up: 0, moving: [] }; }
    const part = (n, f, y = 0) => { const m = make(f, bays[n].gear); m.position.y = y; return m; };

    // 1: dvousloupový zvedák s rameny
    { const S = 1.78; part('van', k => { k.box('solid', '#8a93a8', 4.6, 0.02, 1.4, 0, 0, 0); for (const s of [-1, 1]) { k.box('gloss', C.orange, 0.42, 4.3, 0.12, s * S, 0, -0.22).box('gloss', C.orange, 0.1, 4.3, 0.5, s * (S + 0.18), 0, 0).box('gloss', C.orange, 0.42, 4.3, 0.08, s * S, 0, 0.24).box('solid', C.dark, 0.95, 0.1, 1.15, s * (S + 0.05), 0, 0).box('solid', C.dark, 0.5, 0.14, 0.62, s * S, 4.3, 0); for (const z of [-0.45, 0.45]) k.cyl('metal', C.steel, 0.05, 0.05, 0.1, s * (S + 0.05) + 0.3, 0.1, z, 8); } k.box('solid', C.dark, S * 2, 0.16, 0.36, 0, 4.4, 0).box('gloss', C.dark, 0.3, 0.55, 0.3, S + 0.42, 1.3, 0.1).box('neon', '#3ddc84', 0.03, 0.08, 0.08, S + 0.58, 1.6, 0.05).box('neon', '#ff5a4d', 0.03, 0.08, 0.08, S + 0.58, 1.6, 0.18).cyl('metal', C.steel, 0.12, 0.12, 0.4, S + 0.42, 1.85, 0.1, 16); });
      for (const s of [-1, 1]) { const sg = hang(text('JIRSTAN', 1.5, 0.3, '', '#ffffff', 0.9), 0, 0, 0); sg.rotation.set(0, 0, Math.PI / 2); sg.position.set(s * S, 2.6, 0.285); bays.van.gear.add(sg); }
      bays.van.moving.push(part('van', k => { for (const s of [-1, 1]) { k.box('metal', '#8d97aa', 0.34, 0.7, 0.3, s * S, 0.12, 0); for (const z of [-1, 1]) { const a = Math.atan2(1.25, 0.95) * z; k.box('gloss', C.dark, 1.55, 0.11, 0.15, s * (S - 0.52), 0.14, z * 0.72, s * a).cyl('solid', C.rubber, 0.13, 0.13, 0.12, s * (S - 1.0), 0.24, z * 1.38, 16).cyl('metal', C.steel, 0.09, 0.09, 0.1, s * (S - 1.0), 0.15, z * 1.38, 14); } } })); }
    // 1 levněji: jáma v podlaze. Mechanik v ní stojí a auto zůstane na zemi.
    const channel = make(k => { k.box('solid', '#2b3145', 1.0, 0.012, 8.6, 0, 0.002, 0.2).box('lit', '#ffe9b8', 0.06, 0.02, 7.6, -0.42, 0.004, 0.2).box('lit', '#ffe9b8', 0.06, 0.02, 7.6, 0.42, 0.004, 0.2); for (let i = 0; i < 4; i++) k.box('solid', '#4a5470', 0.86, 0.016, 0.24, 0, 0.005, -3.9 + i * 0.32); for (const s of [-1, 1]) k.box('solid', C.line, 0.12, 0.05, 8.8, s * 0.58, 0, 0.2); for (const z of [-4.2, 4.6]) k.box('solid', C.line, 1.28, 0.05, 0.12, 0, 0, z); }, bays.van.g); channel.visible = false;
    // 2: čtyři pojízdné sloupy, vidlice drží kola. Rozteč se nastaví podle vozu.
    { const col = [], S = 1.62; for (const s of [-1, 1]) for (const e of [0, 1]) { const g = new T.Group(); bays.truck.gear.add(g); make(k => { k.box('gloss', C.blue, 0.4, 2.75, 0.34, s * 0.42, 0.12, 0).box('gloss', '#1b4f9f', 0.12, 2.6, 0.2, s * 0.2, 0.14, 0).box('gloss', C.orange, 0.42, 0.18, 0.36, s * 0.42, 2.7, 0); for (const z of [-0.42, 0.42]) k.box('solid', C.dark, 0.95, 0.12, 0.14, s * 0.2, 0.05, z).tube('solid', C.rubber, 0.09, 0.08, s * 0.62, 0.09, z, 'x', 12); k.box('solid', C.dark, 0.26, 0.34, 0.06, s * 0.42, 1.35, 0.2).box('neon', '#7fe3ff', 0.18, 0.1, 0.02, s * 0.42, 1.52, 0.235).cyl('neon', '#ff5a4d', 0.03, 0.03, 0.04, s * 0.42, 1.4, 0.23, 10); for (let i = 0; i < 5; i++) k.box('solid', i % 2 ? C.dark : C.line, 0.405, 0.07, 0.345, s * 0.42, 0.14 + i * 0.07, 0); }, g); const fork = make(k => { k.box('metal', '#8d97aa', 0.12, 0.5, 0.5, s * 0.13, 0.06, 0); for (const z of [-0.36, 0.36]) k.box('metal', '#8d97aa', 0.62, 0.12, 0.13, -s * 0.18, 0.05, z); }, g); bays.truck.moving.push(fork); col.push({ g, e, s }); }
      bays.truck.fit = v => { const z = v && v.type === 'semi' ? [1.55, -1.65] : v && v.type === 'solo' ? [2.62, -2.88] : [2.6, -2.6]; col.forEach(c => c.g.position.set(c.s * S, 0, z[c.e])); }; bays.truck.fit(); }
    // 3: montážní kanál, válcová zkušebna brzd, displej
    part('pit', k => { k.box('solid', '#2b3145', 1.0, 0.012, 8.6, 0, 0.002, -1.2).box('lit', '#ffe9b8', 0.06, 0.02, 7.6, -0.42, 0.004, -1.2).box('lit', '#ffe9b8', 0.06, 0.02, 7.6, 0.42, 0.004, -1.2); for (let i = 0; i < 5; i++) k.box('solid', '#4a5470', 0.86, 0.016, 0.28, 0, 0.005, 1.6 + i * 0.36); for (const s of [-1, 1]) { k.box('solid', C.line, 0.12, 0.03, 8.8, s * 0.58, 0, -1.2).box('solid', C.dark, 1.15, 0.05, 1.1, s * 1.2, 0, 4.6); for (const z of [-0.24, 0.24]) k.tube('metal', C.steel, 0.12, 0.95, s * 1.2, 0.06, 4.6 + z, 'x', 16); }
        k.box('gloss', C.orange, 0.2, 2.2, 0.2, 2.75, 0, 2.6).box('solid', C.dark, 1.5, 0.95, 0.14, 2.75, 2.1, 2.6); });
    { const m = picture('brzdy', 1.36, 0.82, (x, W, HH) => { x.fillStyle = '#10203d'; x.fillRect(0, 0, W, HH); for (const s of [0, 1]) { const cx = W * (0.28 + s * 0.44), cy = HH * 0.6, r = W * 0.17; x.lineWidth = 38; x.strokeStyle = '#2b4470'; x.beginPath(); x.arc(cx, cy, r, Math.PI, 0); x.stroke(); x.strokeStyle = s ? '#3ddc84' : '#ffc21a'; x.beginPath(); x.arc(cx, cy, r, Math.PI, Math.PI * (s ? 1.78 : 1.7)); x.stroke(); x.fillStyle = '#fff'; x.font = '700 92px Cedule, Arial'; x.textAlign = 'center'; x.fillText(s ? '14,2' : '13,6', cx, cy); x.font = '500 46px Barlow, Arial'; x.fillText(s ? 'pravé kN' : 'levé kN', cx, cy + 74); } }); m.position.set(2.75, 2.575, 2.68); bays.pit.gear.add(m); }
    // 4: myčka, portál s kartáči jezdí nad vozem
    part('wash', k => { k.box('solid', '#7fb6e6', 7.4, 0.012, 13.2, 0.3, 0.001, -0.4).box('solid', '#4a5a78', 0.5, 0.02, 12.6, 0, 0.004, -0.4); for (let i = 0; i < 42; i++) k.box('solid', '#8fa3c4', 0.5, 0.024, 0.07, 0, 0.004, -6.5 + i * 0.3); for (const s of [-1, 1]) k.box('metal', C.steel, 0.12, 0.09, 12, s * 2.35, 0, -0.4); for (let z = -6.6; z < 6; z += 2.1) k.box('solid', C.blue, 0.1, 4, 0.1, -3.35, 0, z); k.box('solid', C.blue, 0.1, 0.14, 12.7, -3.35, 4, -0.3).add('pane', '#ffffff', new T.PlaneGeometry(12.6, 3.9), -3.35, 2, -0.3, 0, Math.PI / 2);
        for (let i = 0; i < 3; i++) barrel(k, 4.2, -5.6 + i * 0.85, ['#4fc3f7', '#ff7eb6', '#8ee07a'][i]); });
    const stripes = (k, r, len, ax, x, y, z) => { const n = Math.round(len / 0.24); for (let i = 0; i < n; i++) { const p = -len / 2 + (i + 0.5) * len / n, c = i % 2 ? '#ffffff' : '#1f5fd0'; for (let j = 0; j < 2; j++) { const g = new T.CylinderGeometry(r, r * 0.95, len / n / 2, 14, 1); if (ax === 'x') k.add('solid', c, g, x + p + (j - 0.5) * len / n / 2, y, z, 0, 0, Math.PI / 2); else k.add('solid', c, g, x, y + p + (j - 0.5) * len / n / 2, z); } for (let j = 0; j < 7; j++) { const a = j * Math.PI * 2 / 7 + i * 0.5, q = r * 1.02; ax === 'x' ? k.box('solid', c, len / n, 0.1, 0.1, x + p, y + Math.sin(a) * q - 0.05, z + Math.cos(a) * q, 0, a) : k.box('solid', c, 0.1, len / n, 0.1, x + Math.sin(a) * q, y + p - len / n / 2, z + Math.cos(a) * q, a); } } };
    const portal = new T.Group(); bays.wash.gear.add(portal); portal.position.z = -5.6;
    make(k => { for (const s of [-1, 1]) k.box('gloss', C.white, 0.34, 4.6, 0.9, s * 2.35, 0.08, 0).box('gloss', C.blue, 0.36, 0.5, 0.92, s * 2.35, 0.5, 0).box('gloss', C.line, 0.36, 0.12, 0.92, s * 2.35, 1.05, 0).box('solid', C.dark, 0.4, 0.14, 1.1, s * 2.35, 0, 0); k.box('gloss', C.white, 5.05, 0.6, 0.9, 0, 4.65, 0).box('gloss', C.blue, 5.07, 0.12, 0.92, 0, 4.65, 0).box('neon', '#7fe3ff', 4.2, 0.06, 0.06, 0, 4.58, 0.4).tube('metal', C.steel, 0.045, 4.2, 0, 4.5, 0.52, 'x', 8); }, portal);
    { const m = text('MYČKA JIRSTAN', 3.6, 0.42, '', '#1f5fd0', 0.85); m.position.set(0, 4.99, 0.47); portal.add(m); }
    const brushes = [-1, 1].map(s => { const g = make(k => stripes(k, 0.42, 2.9, 'y', 0, 1.6, 0), portal); g.position.x = s * 1.72; return g; }), topBrush = make(k => stripes(k, 0.42, 2.5, 'x', 0, 0, 0), portal); topBrush.position.y = 3.95;
    const N = phone ? 260 : 460, drops = new T.BufferGeometry(), dp = new Float32Array(N * 3), seed = Array.from({ length: N }, (_, i) => [Math.sin(i * 91.7) * 0.5 + 0.5, Math.sin(i * 47.3 + 1) * 0.5 + 0.5, Math.sin(i * 13.9 + 2) * 0.5 + 0.5]); drops.setAttribute('position', new T.BufferAttribute(dp, 3));
    const spray = new T.Points(drops, new T.PointsMaterial({ color: '#f3fbff', size: 0.085, transparent: true, opacity: 0.85, depthWrite: false })); spray.visible = false; spray.frustumCulled = false; portal.add(spray);

    // Zatím nekoupené vybavení: zapáskované místo s kužely
    for (const n of names) bays[n].empty = (() => { const g = make(k => { for (const x of [-1.9, 1.9]) for (const z of [-3, 3]) k.box('solid', C.orange, 0.46, 0.05, 0.46, x, 0, z).rock('solid', C.orange, 0.19, 0.8, x, 0.05, z, 16).cyl('solid', C.white, 0.115, 0.145, 0.13, x, 0.32, z, 16); for (const z of [-3, 3]) for (let i = 0; i < 12; i++) k.box('solid', i % 2 ? C.white : C.red, 3.8 / 12, 0.09, 0.015, -1.9 + (i + 0.5) * 3.8 / 12, 0.66, z); for (const x of [-1.9, 1.9]) for (let i = 0; i < 18; i++) k.box('solid', i % 2 ? C.white : C.red, 0.015, 0.09, 6 / 18, x, 0.66, -3 + (i + 0.5) * 6 / 18);
        k.box('solid', '#d8a53a', 1.5, 0.15, 1.2, 0, 0, 0).box('solid', '#d2a873', 1.25, 0.95, 1.0, 0, 0.15, 0).box('solid', '#c0935c', 0.16, 0.96, 1.01, 0, 0.15, 0); }, bays[n].g); g.visible = false; return g; })();
    // Pravá stěna malé haly a pozemek, kam servis poroste
    const side = make(k => { k.box('solid', '#d6ebfb', 0.24, H, F - B, 0, 0, (F + B) / 2).box('solid', C.navy, 0.28, 1.1, F - B, 0, 0, (F + B) / 2).box('solid', C.orange, 0.3, 0.09, F - B, 0, 1.1, (F + B) / 2).box('solid', C.steel, 0.4, 0.2, F - B + 0.2, 0, H, (F + B) / 2); }, scene, OUT);
    const land = make(k => { k.box('solid', '#7dbb84', 34, 0.08, F - B - 1, 18.2, -0.06, (F + B) / 2); for (let i = 0; i < 9; i++) k.box('solid', C.wood, 0.12, 0.8, 0.12, 2 + i * 4, 0, F - 0.8); for (const y of [0.3, 0.6]) k.box('solid', C.wood, 32.2, 0.1, 0.06, 18, y, F - 0.8);
        for (const [x, z, s] of [[5, -5, 1.1], [11, -6.4, 1.3], [17, -3.5, 1], [24, -5.5, 1.3]]) { k.cyl('solid', '#8a5f3c', 0.14, 0.2, 2 * s, x, 0, z, 10); for (const [a, b, c, q] of [[0, 2.6, 0, 1.3], [0.6, 2.2, 0.3, 0.9], [-0.6, 2.3, -0.2, 0.95]]) k.ball('solid', q > 1 ? '#4b9663' : '#62b27d', q * s, x + a * s, b * s, z + c * s); } }, scene, OUT);
    side.visible = land.visible = false;

    // --- Lidé ---
    const people = [], pm = std({ roughness: 0.8, envMapIntensity: 0.55 });
    function person(name, look, act, x, z, a, more = {}) { const p = roomPerson(T, look, pm); p.mesh.castShadow = true; p.mesh.receiveShadow = true; p.mesh.scale.setScalar(0.9); scene.add(p.mesh); people.push({ name, act, x, z, a, y: 0, i: people.length, B: p.bones, mesh: p.mesh, ...more }); }
    const crew = q => roomLook(q.h, q.c, q.s, '#e8741c', '#26407c', q), vx = SERVIS_BAYS.van.x, tx = SERVIS_BAYS.truck.x;
    person('Bohumil', crew({ h: 'bald', c: 5, s: 0, cap: '#1c2f63' }), 'fix', vx + 0.35, 0.55, Math.PI * 0.86, { bay: 'van', low: ['look', vx + 2.75, 2.3, -Math.PI * 0.7], deep: ['fix', vx, 3.75, Math.PI] }); // pod dodávkou, dole stojí vedle
    person('Klára', crew({ h: 'bun', c: 3, s: 0 }), 'fix', vx + 0.35, 0.55, Math.PI * 0.86, { bay: 'van', low: ['look', vx + 2.75, 2.3, -Math.PI * 0.7], deep: ['fix', vx, 3.75, Math.PI] }); // u dodávek je vždycky jen jeden z nich
    let boss = true; const showCrew = () => people.forEach(p => { p.mesh.visible = (!p.bay || names.indexOf(p.bay) < rooms) && !(p.name === 'Bohumil' && !boss) && !(p.name === 'Klára' && boss); });
    person('Marek', crew({ h: 'short', c: 0, s: 1 }), 'wrench', tx + 0.55, 4.05, Math.PI * 1.03, { bay: 'truck' });
    person('Jitka', crew({ h: 'bun', c: 1, s: 0 }), 'wrench', -7.5, B + 1.55, Math.PI); person('Honza', crew({ h: 'curly', c: 3, s: 1 }), 'mix', -16.75, 0.5, -Math.PI / 2 - 0.1);
    person('Pavel', crew({ h: 'short', c: 2, s: 2, helmet: '#ffd166' }), 'hold', 7.0, 3.6, -Math.PI * 0.62, { bay: 'pit' });
    person('Eva', roomLook('long', 4, 1, '#24407f', '#20263d', { shirt: '#ffffff', badge: 1 }), 'type', -21.8, -5.2, 0); person('Zákaznice', roomLook('long', 2, 0, '#c0456f', '#3a3040'), 'talk', -21.2, -3.1, Math.PI * 0.95); person('Zákazník', roomLook('short', 5, 0, '#4d9465', '#2a3040', { glasses: 1 }), 'coffee', L + 0.95, 2.3, Math.PI / 2, { sit: 1 });
    function pose(p, snap) {
        const b = bays[p.bay], down = b && p.low && b.y < 1.7, gone = b && (!b.have || (p.bay !== 'pit' && (!b.now || Math.abs(b.z) > 0.4))), t = clock.t + p.i * 3.1; let act = p.act, x = p.x, z = p.z, a = p.a; if (down) [act, x, z, a] = p.low; if (gone) { act = 'look'; if (p.low) [, x, z, a] = p.low; else { x += 2.3; } }
        const deep = p.deep && channel.visible && b.now && Math.abs(b.z) < 0.4; if (deep) [act, x, z, a] = p.deep;
        const f = Math.min(3, clock.f || 1), k = snap ? 1 : 1 - Math.pow(0.88, f); /* f = kolik šedesátin vteřiny uběhlo, ať lidé chodí všude stejně rychle */ if (p.cx === undefined || snap) { p.cx = x; p.cz = z; p.ca = a; } const dx = x - p.cx, dz = z - p.cz, d = Math.hypot(dx, dz), walk = d > 0.06; if (walk) { const v = Math.min(d, 0.032 * f); p.cx += dx / d * v; p.cz += dz / d * v; a = Math.atan2(dx, dz); p.ph = (p.ph || 0) + 0.11 * f; }
        p.ca += Math.atan2(Math.sin(a - p.ca), Math.cos(a - p.ca)) * k; const g = { la: 0, ra: 0, lz: 0, rz: 0, hx: 0, hy: 0, up: 0, ...ROOM_ACTS[walk ? 'walk' : act](t) }, w = walk ? Math.sin(p.ph) * 0.55 : 0, s = p.sit ? 1 : 0, B = p.B; if (walk) { g.la = w; g.ra = -w; }
        B[0].position.y = -s * 0.3; B[1].rotation.x = g.up + Math.sin(t * 1.4) * 0.008; B[2].rotation.set(g.hx, g.hy, 0); B[3].rotation.set(g.ra, 0, g.rz); B[4].rotation.set(g.la, 0, g.lz); B[5].rotation.x = -s * 1.52 + w; B[6].rotation.x = -s * 1.52 - w; B[7].rotation.x = s * 1.5 + Math.max(0, -w) * 0.9; B[8].rotation.x = s * 1.5 + Math.max(0, w) * 0.9; for (let i = 9; i < 13; i++) B[i].scale.setScalar(g.prop === i ? 1 : 0.0001);
        p.mesh.position.set(p.cx, deep && !walk ? -0.8 : p.cx < -18.7 ? 0.05 : 0, p.cz); p.mesh.rotation.y = p.ca; return walk;
    }

    // --- Auta ---
    const geos = new Map();
    // c = { v: { type, model, color }, sign, bg, fg, dirt }. Auto se postaví do skupiny `to` středem na nulu.
    function dress(c, mats, to) {
        const v = { trailer: '', ...c.v }, id = [v.type, v.model, v.color].join('|'); if (!geos.has(id)) { const k = new BaseKit(T); if (v.host) HOSTE[v.host].make(k); else BASE_BUILD.truck(k, v, 'cab'); geos.set(id, k.geometry()); }
        const rig = getBaseRig(v), mid = (rig.front + rig.rear) / 2, g = meshes(geos.get(id), mats), p = getTruckPlate(v); g.position.z = -mid; to.add(g);
        const side = (s, w, h, x, y, z, bg, fg) => { for (const q of [-1, 1]) { const m = text(s, w, h, bg, fg); m.position.set(q * x, y, z); m.rotation.y = q * Math.PI / 2; g.add(m); } }, bg = c.bg || C.navy, fg = c.fg || '#ffc21a';
        if (c.sign && v.type === 'solo') side(c.sign, 4.8, 0.72, 1.29, 2.7, -1.4, bg, fg); if (c.sign && v.type === 'van') side(c.sign, 2.3, 0.42, 1.045, 1.82, -0.95, bg, fg);
        if (v.host) for (const [s, w, h, x, y, z, col, kde, sklon = 0, under = ''] of HOSTE[v.host].napisy) { if (kde === 'bok') side(s, w, h, x, y, z, under, col); else { const m = text(s, w, h, under, col); m.position.set(x, y, z); m.rotation.set(sklon, kde === 'zad' ? Math.PI : 0, 0); g.add(m); } }
        if (p && !v.host) { const m = text(p.text, p.w, p.h, p.bg, p.fg); m.position.set(0, p.y, p.z); g.add(m); }
        return v;
    }
    function build(b, c) { while (b.car.children.length) b.car.remove(b.car.children[0]); cones(); if (!c) return; const v = dress(c, b.mats, b.car); b.dirt.value = c.dirt || 0; if (b.fit) b.fit(v); }
    // Parkoviště před halou: auta zákazníků, kteří čekají. at() je najde jako 'yard0', 'yard1'…
    const lot = plate({ value: 0.12 }), YARD_X = [-12.4, -3.8, 4.8, 13], YARD_Z = F + 6.2; let parked = '';
    scene.add(yard); YARD_X.forEach((x, i) => { const g = new T.Group(); g.position.set(x, -0.1, YARD_Z); g.rotation.y = Math.PI; yard.add(g); bays['yard' + i] = { g, y: 0, z: 0 }; });
    function wait(list) { const s = list.map(key).join('/'); if (s === parked) return; parked = s; YARD_X.forEach((x, i) => { const g = bays['yard' + i].g; while (g.children.length) g.remove(g.children[0]); if (list[i]) dress(list[i], lot, g); }); shadow = 3; wake(); }
    const key = c => c ? [c.v.type, c.v.model, c.v.color, c.sign, c.id].join('|') : '';
    let wash = 0, washed = null;
    // Zaparkuje vůz na stání (null = odjede). Bez animace, když je now = true.
    function park(n, c, now) { const b = bays[n]; if (key(c) === key(b.next === undefined ? b.now : b.next)) { if (c && b.now && b.next === undefined && !(n === 'wash' && wash)) b.dirt.value = c.dirt || 0; wake(); return; } if (now || calm) { b.now = c; b.next = undefined; build(b, c); b.z = 0; b.y = b.up; shadow = 3; } else b.next = c; wake(); }
    const lift = (n, on, now) => { const b = bays[n]; b.up = on ? SERVIS_BAYS[n].up : 0; if (now || calm) b.y = b.up; wake(); };
    function washIt(done) { washed = done || null; if (calm) { bays.wash.dirt.value = 0; if (washed) washed(); washed = null; wake(); return; } wash = 0.0001; wake(); }
    // have = co které stání má, jama = jáma místo zvedáku, rooms = kolik stání hala má (1 až 4)
    let rooms = 4;
    const equip = ({ jama, rooms: n4, ...have }) => { for (const n in have) { bays[n].have = !!have[n]; bays[n].gear.visible = bays[n].have; } if (jama !== undefined) { channel.visible = !!jama && !bays.van.have; } if (n4) grow(n4); cones(); shadow = 3; wake(); };
    function cones() { for (const n of names) bays[n].empty.visible = !bays[n].have && !bays[n].now && !(n === 'van' && (channel.visible || rooms === 1)); } // když na stání bez vybavení stojí auto, kužely zmizí

    function grow(n) {
        rooms = n; const small = n < 4, E = EDGES[n - 1]; cut.constant = E; side.visible = land.visible = small; side.position.x = land.position.x = E; sign.position.x = small ? (E - 18.5) / 2 : 0.5; sign.scale.setScalar(Math.min(1, (E + 18.5) / 13.6));
        names.forEach((q, i) => { bays[q].g.visible = marks[i].visible = i < n; }); showCrew();
        YARD_X.forEach((x, i) => { bays['yard' + i].g.position.x = small ? -15.5 + i * 4.3 : x; });
        Object.assign(VIEWS.all, small ? { x: phone ? Math.min(-8.5, E - 7.4) : (L + E) / 2 + 2.2, w: phone ? 18 + n : 21 + n * 4, h: phone ? 12 : 14 + n } : { x: phone ? -8.5 : -3.2, w: phone ? 21 : 36, h: phone ? 12 : 17 });
    }

    // --- Kamera ---
    const VIEWS = { all: { x: phone ? -8.5 : -3.2, y: 1, z: 3.5, w: phone ? 21 : 36, h: phone ? 12 : 17, a: 0.02, e: 0.36 }, desk: { x: -21.6, y: 1.5, z: -1.6, w: 8.6, h: 6.2, a: -0.12, e: 0.3 } }; for (const n of names) VIEWS[n] = { x: SERVIS_BAYS[n].x, y: n === 'van' ? 2.35 : 2.1, z: 0, w: 7.6, h: n === 'van' || n === 'wash' ? 6.4 : 5.8, a: n === 'wash' ? 0.42 : n === 'van' ? -0.42 : -0.36, e: 0.17 };
    let view = 'all', inset = { left: 0, bottom: 0, top: 0 }, W = 0, HH = 0, turn = { a: 0, e: 0, x: 0, zoom: 1 }, shadow = 3, raf = 0, last = 0, awake = 3; const now = { ...VIEWS.all }, tv = new T.Vector3();
    function aim(snap, dt = 0.016) {
        const g = VIEWS[view], k = snap || calm ? 1 : 1 - Math.exp(-dt * 3.4); let far = 0; for (const q in g) { const want = q === 'x' ? g.x + turn.x : q === 'a' ? g.a + turn.a : q === 'e' ? g.e + turn.e : q === 'w' || q === 'h' ? g[q] / turn.zoom : g[q], d = want - now[q]; now[q] += d * k; far = Math.max(far, Math.abs(d)); }
        const aw = Math.max(80, W - inset.left), ah = Math.max(80, HH - inset.bottom - inset.top), t = Math.tan(cam.fov * Math.PI / 360) * 2, dist = Math.max(now.h / (t * ah / HH), now.w / (t * (W / HH) * aw / W)) + 3;
        tv.set(now.x, now.y, now.z); cam.position.set(tv.x + Math.sin(now.a) * Math.cos(now.e) * dist, Math.max(0.6, tv.y + Math.sin(now.e) * dist), tv.z + Math.cos(now.a) * Math.cos(now.e) * dist); cam.near = Math.max(1, dist - 60); cam.far = dist + 90; cam.lookAt(tv); cam.setViewOffset(W, HH, -inset.left / 2, (inset.bottom - inset.top) / 2, W, HH); return far > 0.004;
    }
    let sized = '';
    // Změna velikosti plátno smaže, proto se hned překreslí. Jinak by hala na okamžik zmizela (na telefonu při každém schování adresního řádku).
    function size() {
        if (sized && !host.clientWidth) return; const w = host.clientWidth || 800, h = host.clientHeight || 600, r = Math.min(o.ratio || devicePixelRatio, phone ? 1.75 : 2), s = [w, h, r].join(); if (s === sized) return wake();
        const again = !!sized; sized = s; W = w; HH = h; gl.setPixelRatio(r); gl.setSize(W, HH, false); cam.aspect = W / HH; cam.updateProjectionMatrix(); if (again) { aim(false, 0); paint(); } wake();
    }
    const wake = () => { awake = 3; if (!raf) raf = requestAnimationFrame(tick); };

    function step(dt) {
        clock.t += dt; clock.f = dt * 60; let busy = false; const go = (a, b, v) => a < b ? Math.min(b, a + v * dt) : Math.max(b, a - v * dt);
        for (const n of names) {
            const b = bays[n], d = doors[n]; let y = b.up; // pořadí: spustit dolů, otevřít vrata, vyjet, přijet, zavřít, zvednout
            if (b.next !== undefined || Math.abs(b.z) > 0.01) y = 0;
            if (Math.abs(b.y - y) > 0.001 && b.now) { b.y = go(b.y, y, 0.85); busy = true; } if (!b.now && b.y) { b.y = go(b.y, 0, 1.2); busy = true; }
            d.want = b.next !== undefined || Math.abs(b.z) > 1.5 ? 1 : 0; if (d.open !== d.want) { d.open = go(d.open, d.want, 1.1); d.g.scale.y = 1 - d.open * 0.93; d.g.position.y = DH * d.open * 0.93; busy = true; }
            if (b.next !== undefined && b.y < 0.01) { busy = true; if (!b.now || b.z < -16) { b.now = b.next; b.next = undefined; build(b, b.now); b.z = b.now ? -16.5 : 0; } else if (d.open > 0.9) b.z = b.z - Math.min(9, 1.4 + Math.abs(b.z) * 1.6) * dt; }
            else if (b.next === undefined && b.z < 0 && d.open > 0.9 | b.z > -9 ? b.z < 0 : false) { b.z = Math.min(0, b.z + Math.max(0.35, Math.min(9, Math.abs(b.z) * 1.7)) * dt); busy = true; }
            b.car.position.set(0, b.y, b.z); for (const m of b.moving) m.position.y = b.y;
        }
        const B4 = bays.wash; if (wash && B4.now && B4.next === undefined && B4.z === 0) { // portál přejede dozadu a zpět
            wash += dt / 6.5; const q = Math.min(1, wash), p = (1 - Math.cos(q * Math.PI * 2)) / 2; portal.position.z = -5.6 + p * 9.6; brushes.forEach((g, i) => { g.rotation.y += dt * (i ? -7 : 7); g.position.x = (i ? 1 : -1) * (1.72 - Math.min(0.32, p * 2)); }); topBrush.rotation.x += dt * 7; topBrush.position.y = 3.95 - Math.min(0.55, p * 2); B4.dirt.value = Math.max(0, (B4.now.dirt || 0) * (1 - q * 1.15)); spray.visible = true;
            for (let i = 0; i < N; i++) { const [a, b, c] = seed[i], f = (clock.t * (0.9 + c * 0.5) + b * 7) % 1; dp[i * 3] = (a - 0.5) * 4.4; dp[i * 3 + 1] = 4.4 - f * 4.3; dp[i * 3 + 2] = (c - 0.5) * 1.5 + (b - 0.5) * f * 2.6; } drops.attributes.position.needsUpdate = true; if (wash >= 1) { wash = 0; spray.visible = false; B4.dirt.value = B4.now.dirt = 0; const f = washed; washed = null; if (f) f(); } busy = true;
        }
        for (const p of people) if (pose(p)) busy = true; return busy;
    }
    function paint() { roof.visible = view !== 'all'; outside.visible = yard.visible = !roof.visible; gl.render(scene, cam); if (o.onFrame) o.onFrame(); }
    function tick(t) { // hala se kreslí jen, když je vidět; bez pohybu zůstává stát
        raf = 0; if (!canvas.isConnected) return; if (last && t - last < 30) { raf = requestAnimationFrame(tick); return; } /* 30 snímků za vteřinu stačí a hala se netrhá */ const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016); last = t; const busy = step(calm ? 0 : dt), moving = aim(false, dt);
        if (busy || shadow > 0) { gl.shadowMap.needsUpdate = true; shadow--; } paint(); if (busy || moving) awake = 3; else awake--;
        if (!document.hidden && (!calm || awake > 0)) raf = requestAnimationFrame(tick); else last = 0;
    }
    // Ovládání: tažení otáčí, dva prsty nebo kolečko přibližují, klepnutí vybere stání
    const pts = new Map(); let moved = 0, gap = 0; const clampTurn = () => { turn.a = Math.max(-0.95, Math.min(0.95, turn.a)); turn.x = Math.max(-13, Math.min(18, turn.x)); turn.e = Math.max(-0.14, Math.min(0.5, turn.e)); turn.zoom = Math.max(0.75, Math.min(2.4, turn.zoom)); wake(); };
    canvas.style.touchAction = 'none'; canvas.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; gap = 0; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy); if (pts.size > 1) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) turn.zoom *= d / gap; gap = d; } else { if (view === 'all') turn.x -= dx * 0.045; else turn.a -= dx * 0.005; turn.e += dy * 0.003; } clampTurn(); });
    const ray = new T.Raycaster(), floor = new T.Plane(new T.Vector3(0, 1, 0), -1.2), hit = new T.Vector3();
    const up = e => { if (!pts.delete(e.pointerId) || moved > 8 || e.type !== 'pointerup' || !o.onPick) return; const r = canvas.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); if (!ray.ray.intersectPlane(floor, hit)) return; const n = names.find(q => bays[q].g.visible && Math.abs(SERVIS_BAYS[q].x - hit.x) < 4.2); if (n) o.onPick(n); };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('wheel', e => { e.preventDefault(); turn.zoom *= e.deltaY < 0 ? 1.1 : 0.9; clampTurn(); }, { passive: false });
    canvas.addEventListener('keydown', e => { const k = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08] }[e.key]; if (k) { if (view === 'all') turn.x += k[0] * 16; else turn.a += k[0]; turn.e += k[1]; e.preventDefault(); } else if (e.key === '+') turn.zoom *= 1.15; else if (e.key === '-') turn.zoom /= 1.15; else return; clampTurn(); });
    const ro = new ResizeObserver(size); ro.observe(host); const seen = () => { if (!document.hidden) wake(); }; document.addEventListener('visibilitychange', seen); size(); people.forEach(p => pose(p, true)); aim(true);

    return {
        crew(b) { if (b !== boss) { boss = b; showCrew(); shadow = 3; wake(); } }, edge: () => EDGES[rooms - 1], park, lift, equip, yard: wait, wash: washIt, gl, scene, bays, people, VIEWS,
        look(n, snap) { if (n !== view) { view = n; turn = { a: 0, e: 0, x: 0, zoom: 1 }; } if (snap) aim(true); wake(); },
        // Kde je na obrazovce bod v hale. car = bod na voze, zvedá se a jezdí s ním. Slouží štítkům, na které se dá kliknout.
        at(n, [x, y, z], car) { const b = bays[n]; tv.set(x + (b ? b.g.position.x : 0), y + (b && car ? b.y : 0), z + (b && car ? b.z : 0)).project(cam); return [(tv.x + 1) / 2 * W, (1 - tv.y) / 2 * HH, tv.z < 1]; },
        still: n => !!bays[n].now && bays[n].next === undefined && bays[n].z === 0, // vůz už stojí na místě
        inset(q) { inset = { left: 0, bottom: 0, top: 0, ...q }; wake(); },
        frame(sec = 0) { for (let i = 0; i < sec * 30; i++) step(1 / 30); people.forEach(p => pose(p, true)); aim(true); gl.shadowMap.needsUpdate = true; roof.visible = view !== 'all'; outside.visible = yard.visible = !roof.visible; if (o.onFrame) o.onFrame(); gl.render(scene, cam); }, // jeden snímek do obrázku
        dispose() { cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', seen); scene.traverse(q => { if (q.geometry) q.geometry.dispose(); }); pics.forEach(m => { m.map.dispose(); m.dispose(); }); gl.dispose(); gl.forceContextLoss(); canvas.remove(); }
    };
}
