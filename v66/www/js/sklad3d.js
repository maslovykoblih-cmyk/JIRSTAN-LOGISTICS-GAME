// ============================================================
// VELKOSKLAD JIRSTAN VE 3D
// Čtyři regály podle zboží (obilí, ocel, elektronika, čerstvé), balení, ještěrka a dvě nakládací rampy.
// Palety v regálech odpovídají zásobám. Auta staví BASE_BUILD.truck, lidi roomPerson, takže vypadají stejně jako na základně.
// Potřebuje: base3d.js, models3d.js, navesy3d.js, tahace3d.js, dodavky3d.js, traffic3d.js, floors3d.js, core.js (CAR_COLORS).
// Stav hry nečte ani nemění, všechno dostává přes stock(), park(), load() a ship(). Řízení ještěrky hráčem spouští play().
// ============================================================

const SKLAD_RACKS = { food: { x: -11.4, n: 'OBILÍ', c: '#e0a62c' }, parts: { x: -5.2, n: 'OCEL', c: '#5b7fb8' }, electronics: { x: 1, n: 'ELEKTRONIKA', c: '#7a5cd6' }, fresh_food: { x: 7.2, n: 'ČERSTVÉ', c: '#2f9e5a' } };

function createSklad3d(T, host, o = {}) {
    const calm = !!o.calm, phone = !!o.phone, soft = window.TRUCK_KIT.soft, goods = Object.keys(SKLAD_RACKS);
    const canvas = document.createElement('canvas'); canvas.tabIndex = 0; canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'Velkosklad. Tažením nebo šipkami se rozhlížíš.'); host.append(canvas);
    const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!o.keep });
    gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false; gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.12;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, 1, 160); scene.background = new T.Color('#a9d2f7'); let time = 0;
    const L = -15, R = 14.5, B = -9, F = 8.5, H = 10, Y = -1.15; // okraje a výška haly, dvůr je o rampu níž
    const C = { floor: '#8b92a6', line: '#ffc21a', steel: '#aab4c8', dark: '#23283a', navy: '#1c2f63', orange: '#ff8126', red: '#cf3527', blue: '#2466c9', wood: '#b9824e', rubber: '#1b1d24', white: '#f2f4f9', wall: '#f3ede3', card: '#d2a873' };

    // --- Světlo a materiály ---
    { const s = new T.Scene(), pm = new T.PMREMGenerator(gl), add = (c, p, w, h, d, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.material.color.multiplyScalar(p); m.position.set(x, y, z); s.add(m); };
      add('#7b84a3', 1, 40, 16, 40, 0, 6, 0); for (const z of [-7, 0, 7]) add('#ffffff', 5, 22, 0.2, 1.2, 0, 12, z); add('#bfe0ff', 3, 24, 6, 0.2, 0, 5, -16); add('#ffe6c8', 2, 24, 5, 0.2, 0, 6, 17);
      scene.environment = pm.fromScene(s, 0.03).texture; pm.dispose(); s.traverse(q => { if (q.geometry) { q.geometry.dispose(); q.material.dispose(); } }); }
    const sun = new T.DirectionalLight('#fff3df', 2.1); sun.position.set(-2, 23, 16); sun.target.position.set(5, 0, 0); sun.castShadow = true; sun.shadow.mapSize.set(phone ? 2048 : 4096, phone ? 1024 : 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = 4;
    Object.assign(sun.shadow.camera, { left: -27, right: 29, top: 17, bottom: -19, near: 2, far: 62 }); scene.add(sun, sun.target, new T.HemisphereLight('#f4f8ff', '#8b8494', 0.75));
    const std = q => new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.05, ...q }), basic = q => new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, ...q });
    const M = { solid: std({ envMapIntensity: 0.65 }), metal: std({ roughness: 0.28, metalness: 0.75 }), gloss: std({ roughness: 0.22, envMapIntensity: 1.1 }), glass: std({ roughness: 0.08, metalness: 0.4 }), lit: basic(), neon: basic(), pane: new T.MeshStandardMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.17, roughness: 0.05, depthWrite: false, side: T.DoubleSide }) };
    const paint = { ...M, solid: std({ roughness: 0.36, envMapIntensity: 0.95 }), glass: std({ roughness: 0.07, metalness: 0.5, envMapIntensity: 1.4 }) };
    const dress3 = (m, n) => { m.castShadow = n !== 'pane' && n !== 'lit' && n !== 'neon'; m.receiveShadow = n !== 'pane'; if (n === 'pane') m.renderOrder = 5; return m; };
    const meshes = (geo, mats = M) => { const g = new T.Group(); for (const n in geo) g.add(dress3(new T.Mesh(geo[n], mats[n] || mats.solid), n)); return g; };
    const make = (f, parent = scene) => { const k = new BaseKit(T); f(k); const g = meshes(k.geometry()); parent.add(g); return g; };
    const pics = new Map();
    function text(s, w, h, bg, fg, size = 0.66) { // nápis nakreslený na plátno, stejný se nevyrábí dvakrát
        const id = [s, bg, fg, w, h].join('|'); if (!pics.has(id)) { const c = document.createElement('canvas'), W = c.width = 1024, Q = c.height = Math.max(32, Math.round(1024 * h / w)), x = c.getContext('2d'); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, W, Q); } x.fillStyle = fg; x.font = `700 ${Math.round(Q * size)}px Cedule, Barlow, Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, W / 2, Q * 0.54, W * 0.94); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; pics.set(id, new T.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false })); }
        return new T.Mesh(new T.PlaneGeometry(w, h), pics.get(id));
    }
    const hang = (m, x, y, z, ry = 0, rx = 0, to = scene) => { m.position.set(x, y, z); m.rotation.set(rx, ry, 0); to.add(m); return m; };

    // --- Hala a dvůr ---
    const DOCK = { firm: -4.6, mine: 3.8 }; let roof;
    (function hall() {
        const plane = (w, h, color, x, y, z, rx, ry, mat = {}) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ color, roughness: 0.75, envMapIntensity: 0.5, ...mat })); m.rotation.set(rx, ry, 0); m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); };
        plane(R - L, F - B, C.floor, (L + R) / 2, 0, (F + B) / 2, -Math.PI / 2, 0, { roughness: 0.34, envMapIntensity: 0.8 }); plane(200, 120, '#737c94', 0, Y, 0, -Math.PI / 2, 0); plane(F - B, H, C.wall, L, H / 2, (F + B) / 2, 0, Math.PI / 2);
        make(k => {
            // Zadní stěna s pásem oken, sokl, betonový základ s hranou rampy
            k.box('solid', C.wall, R - L, H - Y, 0.3, (L + R) / 2, Y, B - 0.15).box('solid', C.navy, R - L, 1.1, 0.04, (L + R) / 2, 0, B + 0.02).box('solid', C.orange, R - L, 0.09, 0.05, (L + R) / 2, 1.1, B + 0.02).box('solid', C.navy, F - B, 1.1, 0.04, L + 0.03, 0, (F + B) / 2, Math.PI / 2);
            k.box('solid', '#b9c0cf', R - L + 0.2, -Y - 0.02, 0.3, (L + R) / 2, Y, F + 0.15).box('solid', '#b9c0cf', 0.3, -Y - 0.02, F - B, R + 0.05, Y, (F + B) / 2); for (let x = L + 0.5; x < R; x += 1.1) k.box('solid', Math.round(x / 1.1) % 2 ? C.rubber : C.line, 1.1, 0.16, 0.05, x, -0.18, F + 0.31);
            for (let i = 0; i < 4; i++) { k.box('solid', '#a9b3c8', 2.4 - i * 0.02, 0.28, 0.42, L + 2.6, Y + i * 0.28, F + 1.5 - i * 0.36); } // schody z dvora
            // Pravá strana: sloupy, nosník a dva průjezdy s těsněním
            for (const z of [B + 0.1, -0.4, F - 0.15]) k.box('gloss', C.navy, 0.3, 5.2, 0.3, R, 0, z); k.box('gloss', C.navy, 0.32, 0.4, F - B, R, 5.0, (F + B) / 2).box('gloss', C.orange, 0.33, 0.1, F - B, R, 5.4, (F + B) / 2);
            for (const z of Object.values(DOCK)) { for (const s of [-1, 1]) { k.box('solid', C.rubber, 0.55, 3.3, 0.36, R + 0.1, 0, z + s * 1.5).box('solid', C.line, 0.57, 0.5, 0.1, R + 0.1, 0.7, z + s * 1.5).box('solid', C.line, 0.3, 0.9, 0.12, R - 0.35, 0, z + s * 1.95); k.box('solid', C.rubber, 0.3, 0.5, 0.3, R + 0.3, Y + 0.4, z + s * 1.0); } k.box('solid', C.rubber, 0.55, 0.5, 3.36, R + 0.1, 3.2, z).box('metal', '#8d97aa', 1.7, 0.05, 2.3, R - 0.2, 0, z).box('gloss', C.dark, 0.2, 0.6, 0.35, R - 0.16, 3.85, z - 1.6);
                for (const s of [-1, 1]) k.box('solid', '#e8edf6', 17, 0.012, 0.12, R + 9.2, Y, z + s * 1.9); for (let i = 0; i < 3; i++) k.box('solid', C.line, 0.7, 0.012, 0.12, R - 2.2 - i * 1.1, 0.002, z - 1.4).box('solid', C.line, 0.7, 0.012, 0.12, R - 2.2 - i * 1.1, 0.002, z + 1.4); }
            for (let i = 0; i < 9; i++) k.box('solid', C.white, 2.5, 0.95, 0.05, -12.6 + i * 3.05, 7.55, B + 0.01).box('glass', '#8cc3f2', 2.3, 0.78, 0.06, -12.6 + i * 3.05, 7.63, B + 0.02); // pás oken
            // Podlaha: jízdní ulička ještěrky a místo na balení
            for (const z of [-5.7, -1.2]) k.box('solid', C.line, 24.6, 0.012, 0.13, -1.8, 0.001, z); for (let x = -13; x < 10; x += 2.4) k.box('solid', '#cdd4e2', 1.0, 0.01, 0.1, x, 0.001, -3.4); for (let x = -12; x < R; x += 5) k.box('solid', '#959eb2', 0.03, 0.006, 9, x, 0, 3.8);
            k.box('solid', '#7683a6', 9.6, 0.008, 5, -2.6, 0, 3.9).box('solid', C.orange, 9.6, 0.012, 0.1, -2.6, 0.002, 1.4).box('solid', C.orange, 9.6, 0.012, 0.1, -2.6, 0.002, 6.4);
            // Dvůr: plot, zeleň, v pozadí sousední hala
            for (let x = L - 12; x < R + 24; x += 1.5) { if (x < L - 1 || x > R + 1) soft(k, 'solid', Math.round(x * 2) % 2 ? '#4f9a68' : '#5aa974', 1.55, 1.2, 1, 0.3, x, Y + 0.5, B - 2); if (x > L - 4) soft(k, 'solid', Math.round(x * 2) % 2 ? '#4f9a68' : '#5aa974', 1.55, 0.8, 0.9, 0.3, x, Y + 0.3, F + 8.5); }
            for (const [x, z, s] of [[-24, B - 5, 1.5], [18, B - 5, 1.4], [24, B - 6, 1.1], [31, B - 5, 1.5], [36, B - 7, 1.2], [-9, F + 10, 0.9], [27, F + 10, 1]]) { k.cyl('solid', '#8a5f3c', 0.14, 0.2, 2 * s, x, Y, z, 10); for (const [a, b, c, q] of [[0, 2.6, 0, 1.3], [0.6, 2.2, 0.3, 0.9], [-0.6, 2.3, -0.2, 0.95], [0.1, 3.4, 0, 0.85]]) k.add('solid', q > 1 ? '#4b9663' : '#62b27d', new T.SphereGeometry(q * s, 12, 9), x + a * s, Y + b * s, z + c * s); }
            k.box('solid', '#cfd7e8', 34, 6, 6, 34, Y, B - 26).box('solid', C.navy, 34, 1, 6.1, 34, Y + 6, B - 26);
        });
        roof = make(k => { for (const z of [-5, 1]) { for (const y of [0, 0.75]) k.box('solid', '#c3ccdd', R - L, 0.12, 0.14, (L + R) / 2, H - 0.75 + y, z); for (let x = L + 0.9, i = 0; x < R; x += 1.5, i++) k.box('solid', '#c3ccdd', 0.07, 1.05, 0.07, x, H - 0.86, z, 0, 0, i % 2 ? 0.8 : -0.8); } for (let x = L + 3; x < R - 1; x += 4.3) k.box('solid', '#dfe5f0', 2.7, 0.1, 0.34, x, H - 0.98, -2).box('lit', '#ffffff', 2.5, 0.05, 0.22, x, H - 1.03, -2); }); roof.traverse(q => { q.castShadow = false; });
        hang(text('VELKOSKLAD JIRSTAN', 13, 1.05, '', C.navy, 0.86), -2, 9.25, B + 0.05); hang(text('1', 1.5, 1.5, '', C.line, 0.95), R - 3.4, 0.02, DOCK.mine, 0, -Math.PI / 2); hang(text('2', 1.5, 1.5, '', C.line, 0.95), R - 3.4, 0.02, DOCK.firm, 0, -Math.PI / 2);
    })();

    // --- Zboží na paletách. Každý druh se pozná i zdálky. ---
    const pallet = k => { for (const x of [-0.52, 0, 0.52]) k.box('solid', '#a67843', 0.12, 0.09, 1.0, x, 0, 0); for (let i = 0; i < 5; i++) k.box('solid', i % 2 ? '#c4935a' : '#b9864e', 1.2, 0.035, 0.17, 0, 0.09, -0.41 + i * 0.205); return k; };
    const LOADS = {
        food(k) { for (let j = 0; j < 3; j++) for (const x of [-0.29, 0.29]) for (const z of [-0.24, 0.24]) { const g = new T.SphereGeometry(0.5, 10, 7); g.scale(0.6, 0.4, 0.52); k.add('solid', ['#ecd3a0', '#e3c68d', '#f1dcb0'][(j + (x > 0) + (z > 0)) % 3], g, x, 0.31 + j * 0.31, z); } for (let j = 0; j < 3; j++) for (const x of [-0.29, 0.29]) k.box('solid', '#d8902a', 0.2, 0.13, 0.02, x, 0.25 + j * 0.31, 0.49); },
        parts(k) { for (const x of [-0.3, 0.3]) { k.add('metal', '#b9c6dc', new T.TorusGeometry(0.34, 0.17, 10, 22), x, 0.63, 0.2).add('metal', '#9fb0cc', new T.TorusGeometry(0.34, 0.17, 10, 22), x, 0.63, -0.2); k.tube('metal', '#8fa2c2', 0.49, 0.42, x, 0.63, 0, 'z', 22).tube('solid', '#2a3350', 0.18, 0.76, x, 0.63, 0, 'z', 16); } for (const z of [-0.12, 0.12]) k.box('solid', C.orange, 1.16, 0.03, 0.05, 0, 1.12, z); },
        electronics(k) { for (let j = 0; j < 2; j++) for (const x of [-0.29, 0.29]) { k.box('solid', (j + (x > 0)) % 2 ? '#f4f5fb' : '#e6e2fb', 0.56, 0.5, 0.94, x, 0.125 + j * 0.51, 0).box('solid', '#6d4fd0', 0.565, 0.09, 0.945, x, 0.16 + j * 0.51, 0).box('solid', '#262b45', 0.3, 0.2, 0.01, x, 0.35 + j * 0.51, 0.475).box('neon', '#5fd4ff', 0.25, 0.15, 0.012, x, 0.375 + j * 0.51, 0.477); } },
        fresh_food(k) { const cs = ['#e2372f', '#ff9d2e', '#7cc242']; for (let j = 0; j < 3; j++) for (const x of [-0.3, 0.3]) { const c = cs[(j + (x > 0) * 2) % 3]; k.box('solid', '#2f8f58', 0.57, 0.17, 0.94, x, 0.125 + j * 0.34, 0).box('solid', '#1f6f42', 0.45, 0.06, 0.95, x, 0.18 + j * 0.34, 0); for (let i = 0; i < 3; i++) for (const z of j === 2 ? [0.32, 0, -0.32] : [0.34]) k.add('gloss', c, new T.SphereGeometry(0.115, 8, 6), x - 0.18 + i * 0.18, 0.34 + j * 0.34, z); } }
    };
    const packs = {}; for (const g of goods) { const k = new BaseKit(T); pallet(k); LOADS[g](k); packs[g] = k.geometry(); }

    // --- Regály ---
    const COLS = 4, PITCH = 1.72, ZR = B + 1.35, MAX = 5, racks = {}, spots = {}; let levels = 0, cooling = -1;
    for (const g of goods) {
        const n = COLS * MAX, inst = Object.keys(packs[g]).map(q => { const m = dress3(new T.InstancedMesh(packs[g][q], M[q], n), q); m.frustumCulled = false; scene.add(m); return m; });
        racks[g] = { inst, now: new Float32Array(n), want: 0, dirty: true }; spots[g] = [SKLAD_RACKS[g].x, 0, ZR];
    }
    const slot = (g, i) => [SKLAD_RACKS[g].x + ((i % COLS) - (COLS - 1) / 2) * 1.37, Math.floor(i / COLS) * PITCH + 0.12, ZR];
    let frame3 = null;
    function shelves() { // konstrukce podle úrovně skladu, u čerstvého chladicí box podle úrovně chlazení
        if (frame3) { scene.remove(frame3); frame3.traverse(q => q.geometry && q.geometry.dispose()); } frame3 = new T.Group(); scene.add(frame3); const top = levels * PITCH, W = COLS * 1.37 + 0.14;
        make(k => { for (const g of goods) { const { x } = SKLAD_RACKS[g];
            for (let i = 0; i <= 2; i++) for (const z of [-0.5, 0.5]) k.box('gloss', '#2456a8', 0.1, top + 0.35, 0.1, x - W / 2 + i * W / 2, 0, ZR + z); for (let i = 0; i <= 2; i++) for (let y = 0.3; y < top; y += 0.86) k.box('solid', '#1d4486', 0.04, 0.04, 1.05, x - W / 2 + i * W / 2, y, ZR, 0, Math.round(y / 0.86) % 2 ? 0.5 : -0.5);
            for (let j = 1; j <= levels; j++) for (const z of [-0.5, 0.52]) k.box('gloss', C.orange, W, 0.12, 0.06, x, j * PITCH - 0.02, ZR + z); for (let i = 0; i <= 2; i++) k.box('solid', C.line, 0.2, 0.5, 0.14, x - W / 2 + i * W / 2, 0, ZR + 0.62); }
            if (cooling > 0) { const x = SKLAD_RACKS.fresh_food.x, w = W + 0.5, h = top + 0.5, z0 = B + 0.1, z1 = B + 2.55, zc = (z0 + z1) / 2; k.box('solid', '#c9ecfb', w, 0.02, z1 - z0, x, 0.002, zc); for (const s of [-1, 0, 1]) k.box('gloss', C.white, 0.12, h, 0.12, x + s * w / 2, 0, z1); k.box('gloss', C.white, w + 0.1, 0.16, z1 - z0, x, h, zc).box('neon', '#7fe3ff', w, 0.07, 0.04, x, h - 0.1, z1 + 0.07).box('neon', '#7fe3ff', w, 0.04, 0.04, x, 0.02, z1 + 0.07).add('pane', '#ffffff', new T.PlaneGeometry(w, h), x, h / 2, z1).add('pane', '#ffffff', new T.PlaneGeometry(z1 - z0, h), x - w / 2, h / 2, zc, 0, Math.PI / 2).add('pane', '#ffffff', new T.PlaneGeometry(z1 - z0, h), x + w / 2, h / 2, zc, 0, Math.PI / 2);
                for (let i = 0; i < cooling; i++) { const cx = x - 1.9 + i * 1.9; k.box('gloss', '#dfe8f4', 1.4, 0.62, 0.9, cx, h + 0.16, zc + 0.5).tube('solid', C.dark, 0.23, 0.05, cx - 0.33, h + 0.47, zc + 0.97, 'z', 18).tube('solid', C.dark, 0.23, 0.05, cx + 0.33, h + 0.47, zc + 0.97, 'z', 18); for (const q of [-0.33, 0.33]) k.box('metal', C.steel, 0.4, 0.05, 0.02, cx + q, h + 0.445, zc + 1.0).box('metal', C.steel, 0.05, 0.4, 0.02, cx + q, h + 0.27, zc + 1.0); } } }, frame3);
        for (const g of goods) { const q = SKLAD_RACKS[g], cold = g === 'fresh_food' && cooling > 0; const y = cold ? top + 0.95 : top + 0.62; if (!cold) hang(text(q.n, 3.2, 0.62, q.c, '#ffffff', 0.78), q.x, y, ZR + 0.58, 0, 0, frame3); else hang(text(q.n, 1.9, 0.42, q.c, '#ffffff', 0.78), q.x, 1.3, B + 2.65, 0, 0, frame3); }
        for (const g of goods) racks[g].dirty = true;
    }
    const mtx = new T.Matrix4(), qt = new T.Quaternion(), ps = new T.Vector3(), sc = new T.Vector3();
    function pallets(dt) { // palety přibývají a ubývají po jedné
        let busy = false; for (const g of goods) { const r = racks[g]; let ch = r.dirty; for (let i = 0; i < r.now.length; i++) { const w = i < r.want ? 1 : 0; if (r.now[i] !== w) { const wait = w && i && r.now[i - 1] < 0.45 && i - 1 < r.want; if (!wait) { r.now[i] = dt < 0 ? w : w ? Math.min(1, r.now[i] + dt * 3.6) : Math.max(0, r.now[i] - dt * 3); ch = busy = true; } else busy = true; } }
            if (ch) { r.dirty = false; for (let i = 0; i < r.now.length; i++) { const s = r.now[i], [x, y, z] = slot(g, i), e = s >= 1 ? 1 : s * (1.7 - 0.7 * s); mtx.compose(ps.set(x, y + (1 - s) * 0.5, z + (1 - s) * 0.7), qt, sc.setScalar(Math.max(0.0001, e))); for (const m of r.inst) m.setMatrixAt(i, mtx); } let top = 0; r.now.forEach((s, i) => { if (s > 0) top = i + 1; }); for (const m of r.inst) { m.count = top; m.instanceMatrix.needsUpdate = true; } } } return busy;
    }
    // stock({ food: 60, … }, kapacita, { level, cold, now }) – plný regál je třetina kapacity
    function stock(s, cap, q = {}) {
        const l = Math.max(3, Math.min(MAX, 2 + (q.level || 1))), c = Math.max(0, Math.min(3, q.cold || 0)); if (l !== levels || c !== cooling) { levels = l; cooling = c; shelves(); }
        const full = COLS * levels; for (const g of goods) racks[g].want = s[g] > 0 ? Math.max(1, Math.min(full, Math.round(s[g] / (cap / 3) * full))) : 0; if (q.now || calm) pallets(-1); shadow = 3; wake();
    }

    // --- Pracoviště ---
    const table = new T.Group(); let sea = null;
    make(k => {
        // Balicí stůl s krabicemi, páskou a váhou
        k.box('solid', C.wood, 3.4, 0.09, 1.1, -4.6, 0.9, 3.6).box('solid', '#3a4668', 3.1, 0.06, 0.9, -4.6, 0.25, 3.6); for (const x of [-1.55, 1.55]) for (const z of [-0.42, 0.42]) k.box('solid', '#2c3654', 0.1, 0.9, 0.1, -4.6 + x, 0, 3.6 + z);
        k.box('solid', C.card, 0.7, 0.5, 0.6, -5.6, 0.99, 3.5).box('solid', '#f4ead2', 0.12, 0.505, 0.605, -5.6, 0.99, 3.5).box('solid', '#c0935c', 0.5, 0.34, 0.5, -4.85, 0.99, 3.4, 0.2).box('solid', '#6d4fd0', 0.42, 0.26, 0.42, -4.85, 1.33, 3.4, 0.1).tube('solid', C.orange, 0.11, 0.08, -4.25, 1.1, 3.75, 'x', 16).box('metal', '#c9d1df', 0.6, 0.09, 0.5, -3.5, 0.99, 3.6).box('solid', C.dark, 0.3, 0.22, 0.05, -3.5, 1.08, 3.32).box('neon', '#7fe3ff', 0.22, 0.12, 0.02, -3.5, 1.13, 3.35);
        for (let i = 0; i < 3; i++) k.box('solid', C.card, 0.05, 0.8, 0.9, -6.6 - i * 0.09, 0, 3.6, 0, 0, 0.12);
        // Prázdné palety, nabíječka ještěrky, hasicí přístroj, kužely
        for (let i = 0; i < 7; i++) k.box('solid', i % 2 ? '#c4935a' : '#a67843', 1.2, 0.1, 1, 4.4, i * 0.125, 5.6, (i % 3 - 1) * 0.03); for (let i = 0; i < 4; i++) k.box('solid', i % 2 ? '#c4935a' : '#a67843', 1.2, 0.1, 1, 5.9, i * 0.125, 5.7, (i % 3 - 1) * 0.04);
        soft(k, 'gloss', C.blue, 0.7, 1.3, 0.5, 0.06, 12.8, 0.65, 7.6); k.box('neon', '#3ddc84', 0.2, 0.14, 0.02, 12.8, 1.0, 7.86); k.cyl('gloss', C.red, 0.12, 0.12, 0.52, -8.3, 1.35, B + 0.2, 16).cyl('gloss', C.red, 0.12, 0.12, 0.52, 11.4, 1.35, B + 0.2, 16);
        for (const [x, z] of [[8.6, 7.2], [R - 1, -0.4]]) k.box('solid', C.orange, 0.46, 0.05, 0.46, x, 0, z).rock('solid', C.orange, 0.19, 0.66, x, 0.05, z, 16).cyl('solid', C.white, 0.115, 0.145, 0.13, x, 0.28, z, 16);
        // Ovinovačka: točna se sloupem a rolí fólie
        k.cyl('solid', C.dark, 1.05, 1.1, 0.1, 0.4, 0, 3.8, 28).box('gloss', C.orange, 0.3, 2.6, 0.3, -1.05, 0, 3.8).box('solid', C.dark, 1.0, 0.12, 0.9, -0.95, 0, 3.8).cyl('pane', '#ffffff', 0.12, 0.12, 0.6, -0.78, 0.9, 3.8, 14).cyl('solid', '#dfe9f7', 0.11, 0.11, 0.55, -0.78, 0.92, 3.8, 14).box('neon', '#3ddc84', 0.08, 0.08, 0.02, -1.05, 2.2, 3.96);
        // Stůl vedoucí skladu s tabulemi
        k.box('solid', '#39508f', 4.4, 0.015, 3.6, -11.9, 0.001, 4).box('solid', C.wood, 2.6, 0.08, 1, -12, 0.78, 4); for (const x of [-1.15, 1.15]) k.box('solid', '#2c3654', 0.1, 0.78, 0.85, -12 + x, 0, 4); for (const x of [-0.55, 0.45]) k.box('solid', C.dark, 0.9, 0.54, 0.05, -12 + x, 1.0, 3.75).box('solid', C.dark, 0.08, 0.16, 0.06, -12 + x, 0.86, 3.75); k.box('solid', C.white, 0.35, 0.02, 0.45, -11.2, 0.86, 4.2, 0.2).cyl('gloss', C.orange, 0.06, 0.05, 0.12, -12.9, 0.86, 4.25, 14);
        k.cyl('gloss', C.white, 0.34, 0.25, 0.55, -14.2, 0, 6.6, 20); for (let i = 0; i < 9; i++) { const a = i * 2.4, g = new T.SphereGeometry(0.34, 8, 6); g.scale(0.35, 1.5, 0.12); k.add('solid', i % 2 ? '#3f9a63' : '#5cb87e', g, -14.2 + Math.cos(a) * 0.17, 0.95 + (i % 3) * 0.14, 6.6 + Math.sin(a) * 0.17, Math.sin(a) * 0.5, -a, -Math.cos(a) * 0.5); }
    });
    scene.add(table); table.position.set(0.4, 0.1, 3.8); { const k = new BaseKit(T); pallet(k); for (let j = 0; j < 2; j++) for (const x of [-0.28, 0.28]) for (const z of [-0.24, 0.24]) k.box('solid', (j + (x > 0) + (z > 0)) % 2 ? C.card : '#c0935c', 0.54, 0.5, 0.46, x, 0.13 + j * 0.51, z); k.add('pane', '#ffffff', new T.BoxGeometry(1.18, 1.0, 1.0), 0, 0.64, 0); table.add(meshes(k.geometry())); }
    // Kontejner z lodě stojí vlevo na dvoře, jen když v něm něco je
    function ship(on) { if (on && !sea) { sea = make(k => { soft(k, 'gloss', '#1f7fc4', 2.45, 2.6, 6.1, 0.05, -18.1, Y + 1.4, 1.2); for (let i = 0; i < 18; i++) for (const s of [-1, 1]) k.box('gloss', '#1a6aa6', 0.06, 2.2, 0.14, -18.1 + s * 1.23, Y + 0.3, -1.5 + i * 0.32); for (const s of [-1, 1]) { k.box('gloss', '#2b8fd6', 1.1, 2.3, 0.05, -18.1 + s * 0.58, Y + 0.25, 4.27); for (const q of [-0.25, 0.25]) k.box('metal', C.steel, 0.05, 2.3, 0.05, -18.1 + s * 0.58 + q, Y + 0.25, 4.32); } }); hang(text('Z LODĚ', 1.9, 0.42, '#ffffff', '#1a6aa6', 0.8), -18.1, Y + 2.15, 4.36, 0, 0, sea); } if (sea) sea.visible = !!on; shadow = 3; wake(); }
    spots.ship = [-18.1, Y, 3]; spots.pack = [-4.6, 0, 3.6]; spots.boss = [-12, 0, 4];

    // --- Lidé ---
    const people = [], pm = std({ roughness: 0.8, envMapIntensity: 0.55 });
    function person(name, look, act, x, z, a, more = {}) { const p = roomPerson(T, look, pm); p.mesh.castShadow = p.mesh.receiveShadow = true; p.mesh.scale.setScalar(0.9); (more.to || scene).add(p.mesh); people.push({ name, act, x, z, a, i: people.length, B: p.bones, mesh: p.mesh, ...more }); }
    const crew = (h, c, s, q) => roomLook(h, c, s, '#2456a8', '#2a3350', { vest: '#ffd166', ...q }), truckAt = {};
    person('Dana', crew('bun', 1, 1, { headset: true }), 'type', -12, 5, Math.PI); person('Ota', crew('bald', 2, 0), 'mix', -5, 4.65, Math.PI); person('Lída', crew('long', 3, 1), 'hold', R - 2.4, DOCK.mine - 2.6, Math.PI * 0.32); person('Mirek', crew('short', 0, 2, { helmet: '#ffffff' }), 'write', -8.3, -5.2, Math.PI);
    person('Řidič', roomLook('short', 4, 0, '#2f9e8a', '#2a3350', { cap: '#1d6b5e' }), 'talk', R - 2.2, DOCK.firm + 2.7, Math.PI * 0.9, { dock: 'firm' });
    // Ještěrka: jezdí podle seznamu kroků, vidle zvedá do regálu
    const fork = new T.Group(), arm = new T.Group(), cargo = {}; scene.add(fork); fork.add(arm);
    make(k => { soft(k, 'gloss', C.line, 1.05, 0.62, 1.35, 0.1, 0, 0.56, -0.35); soft(k, 'gloss', C.line, 1.0, 0.5, 0.5, 0.12, 0, 0.98, -0.82); soft(k, 'solid', C.dark, 0.6, 0.14, 0.55, 0.05, 0, 0.93, -0.3); k.box('solid', C.dark, 1.07, 0.12, 1.3, 0, 0.24, -0.35); for (const s of [-1, 1]) { k.box('gloss', C.dark, 0.07, 1.35, 0.07, s * 0.46, 0.85, -0.95).box('gloss', C.dark, 0.07, 1.4, 0.07, s * 0.46, 0.82, 0.22, 0, -0.08).tube('solid', C.rubber, 0.27, 0.22, s * 0.44, 0.27, 0.32, 'x', 20).tube('solid', C.rubber, 0.23, 0.2, s * 0.44, 0.23, -0.78, 'x', 20).tube('metal', C.steel, 0.13, 0.24, s * 0.44, 0.27, 0.32, 'x', 14).box('metal', '#737d93', 0.09, 2.3, 0.12, s * 0.3, 0.12, 0.62).box('lit', '#fff3c9', 0.14, 0.1, 0.05, s * 0.38, 2.02, 0.18); } k.box('gloss', C.dark, 1.02, 0.07, 1.3, 0, 2.2, -0.37).box('metal', '#737d93', 0.7, 0.1, 0.12, 0, 2.35, 0.62).cyl('neon', '#ff9b2e', 0.07, 0.07, 0.12, 0.3, 2.27, -0.8, 12).add('solid', C.dark, new T.TorusGeometry(0.15, 0.025, 6, 16), 0, 1.22, 0.12, -0.6); }, fork);
    make(k => { k.box('metal', '#8d97aa', 0.8, 0.45, 0.07, 0, 0.08, 0.72); for (const s of [-1, 1]) k.box('metal', '#4a5470', 0.11, 0.05, 1.05, s * 0.26, 0.05, 1.25); for (let i = 0; i < 4; i++) k.box('metal', '#4a5470', 0.04, 0.75, 0.04, -0.33 + i * 0.22, 0.5, 0.72); }, arm);
    for (const g of goods) { const m = meshes(packs[g]); m.position.set(0, 0.08, 1.35); m.visible = false; arm.add(m); cargo[g] = m; }
    person('Standa', crew('short', 5, 1, { cap: '#1c2f63' }), 'drive', 0, -0.32, 0, { to: fork, seat: 0.42 });
    const F0 = { x: 10.2, z: 5.6, a: Math.PI, y: 0 }, fk = { ...F0, ops: [], carry: null, rest: 2, n: 0 }; const jobs = [];
    const rackStop = g => SKLAD_RACKS[g].x + 0.68;
    function trip(g, dock, pick, drop) { // k regálu, naložit, uličkou k rampě, do auta a zpátky
        const x = rackStop(g), cold = g === 'fresh_food' && cooling > 0, z = cold ? -4.35 : -5.1, list = [{ go: [x, -3.4] }, { face: Math.PI }, { lift: PITCH }, { go: [x, z], back: 0 }, { do: () => { fk.carry = g; if (pick) pick(); } }, { go: [x, -3.0], back: 1 }, { lift: 0.12 }];
        if (dock === 'pack') return [...list, { go: [2.6, -2.2] }, { go: [2.6, 1.6] }, { face: 0 }, { lift: 0 }, { do: () => { fk.carry = null; } }, { go: [2.6, -1.6], back: 1 }];
        const dz = DOCK[dock]; return [...list, { go: [R - 4.4, dock === 'mine' ? -2.6 : dz] }, { go: [R - 4.4, dz] }, { face: Math.PI / 2 }, { go: [R - 0.6, dz] }, { do: () => { fk.carry = null; if (drop) drop(); } }, { go: [R - 4.4, dz], back: 1 }];
    }
    // --- Řízení ještěrky hráčem ---
    // play({ out: [zboží k vyložení], load: [zboží k naložení], on(událost, co) }) → { input(x, y), act(), … }. Události: near, pick, put, bump, done.
    let pl = null; const rings = [], waiting = {}; for (const g of goods) { const m = meshes(packs[g]); m.position.set(R - 0.9, 0.05, DOCK.firm); m.rotation.y = Math.PI / 2; m.visible = false; scene.add(m); waiting[g] = m; }
    const SOLID = [[L, 10.6, B, -6.45], [-13.4, -10.6, 3.4, 4.6], [-6.8, -2.8, 3, 4.6], [-1.5, 1.5, 2.75, 4.9], [3.8, 6.6, 5, 6.3], [12.4, 13.2, 7.3, 7.9], [8.35, 8.85, 6.95, 7.45], [R - 1.25, R, -0.7, -0.1], [R - 2.65, R - 2.15, DOCK.mine - 2.85, DOCK.mine - 2.35], [R - 2.45, R - 1.95, DOCK.firm + 2.45, DOCK.firm + 2.95]];
    const stopAt = (g, dock) => dock ? { dock, g, x: R - 3.6, z: DOCK[dock], a: Math.PI / 2 } : { g, x: rackStop(g), z: -3.7, a: Math.PI };
    function aims() { if (!pl || fk.ops.length) return []; if (fk.carry) return [pl.from === 'out' ? stopAt(fk.carry) : stopAt(fk.carry, 'mine')]; return [...(pl.out.length ? [stopAt(pl.out[0], 'firm')] : []), ...[...new Set(pl.load)].filter(g => racks[g].want > 0).map(g => stopAt(g))]; }
    function play(q) {
        if (!rings.length) for (let i = 0; i < 5; i++) { const g = make(k => k.add('neon', '#2fe08a', new T.TorusGeometry(1.05, 0.07, 8, 40), 0, 0.05, 0, Math.PI / 2)), a = make(k => k.add('neon', '#2fe08a', new T.ConeGeometry(0.34, 0.6, 20), 0, 0, 0, Math.PI), g); rings.push({ g, a }); }
        jobs.length = 0; Object.assign(fk, F0, { ops: [], carry: null }); pl = { out: [...q.out], load: [...q.load], on: q.on || (() => {}), ix: 0, iz: 0, v: 0, back: 0, bump: 0, near: null, from: '' }; people.forEach(p => { if (p.name === 'Mirek') { p.x = L + 0.7; p.z = 1; p.a = Math.PI / 2; } }); follow(); wake();
        return { input(x, y) { if (!pl) return; const l = Math.max(1, Math.hypot(x, y)); pl.ix = x / l; pl.iz = -y / l; wake(); }, act, aims, get near() { return pl && pl.near; }, get speed() { return pl ? Math.abs(pl.v) : 0; }, get left() { return pl ? pl.out.length + pl.load.length + (fk.carry ? 1 : 0) : 0; } };
    }
    function stopPlay() { pl = null; Object.assign(fk, F0, { ops: [], carry: null, rest: 3 }); rings.forEach(q => { q.g.visible = false; }); for (const g of goods) waiting[g].visible = false; }
    function act() { // nabrat nebo položit u nejbližšího kruhu, přesné najetí udělá ještěrka sama
        if (!pl || fk.ops.length || !pl.near) return false; const q = pl.near, g = q.g, put = !!fk.carry, end = ev => { pl.on(ev, g); if (!pl.out.length && !pl.load.length && !fk.carry) pl.on('done'); }; pl.v = 0; pl.near = null; pl.on('near', null);
        if (!q.dock) { const z = g === 'fresh_food' && cooling > 0 ? -4.35 : -5.1; fk.ops = [{ go: [q.x, -3.4] }, { face: q.a }, { lift: PITCH }, { go: [q.x, z] }, { do: () => { if (put) { fk.carry = null; racks[g].want = Math.min(COLS * levels, racks[g].want + 1); } else { fk.carry = g; pl.from = 'load'; pl.load.splice(pl.load.indexOf(g), 1); racks[g].want--; } shadow = 3; } }, { go: [q.x, -3.0], back: 1 }, { lift: 0.12 }, { do: () => end(put ? 'put' : 'pick') }]; }
        else fk.ops = [{ go: [q.x, q.z] }, { face: q.a }, { go: [put ? R - 0.6 : R - 2.25, q.z] }, { do: () => { if (put) fk.carry = null; else { fk.carry = g; pl.from = 'out'; pl.out.shift(); } } }, { go: [R - 3.8, q.z], back: 1 }, { do: () => end(put ? 'put' : 'pick') }];
        return true;
    }
    function steer(dt) { // páčka určuje směr jízdy; dozadu chvíli couvá, potom se otočí
        const m = Math.hypot(pl.ix, pl.iz); let want = 0; if (m > 0.12) { let d = baseWrap(Math.atan2(pl.ix, pl.iz) - fk.a); const rev = Math.abs(d) > 1.95 && pl.back < 1.1; pl.back = rev ? pl.back + dt : Math.abs(d) > 1.2 ? pl.back : 0; if (rev) d = baseWrap(d + Math.PI); fk.a += Math.sign(d) * Math.min(Math.abs(d), 2.9 * dt * (0.5 + m / 2)); want = m * (rev ? -2.6 : 4.8 * Math.max(0.12, Math.cos(d))); } else pl.back = 0;
        pl.v += (want - pl.v) * Math.min(1, dt * (want ? 4 : 7)); fk.x += Math.sin(fk.a) * pl.v * dt; fk.z += Math.cos(fk.a) * pl.v * dt; fk.y += (0.12 - fk.y) * Math.min(1, dt * 5); pl.bump -= dt; let hit = 0;
        for (const [ahead, r] of fk.carry ? [[0, 0.72], [1.35, 0.62]] : [[-0.1, 0.72], [1.1, 0.4]]) { const cx = fk.x + Math.sin(fk.a) * ahead, cz = fk.z + Math.cos(fk.a) * ahead; let px = 0, pz = 0; if (cx < L + r) px = L + r - cx; if (cx > R - r) px = R - r - cx; if (cz > F - r) pz = F - r - cz;
            for (const [a, b, c, d] of SOLID) { const nx = Math.max(a, Math.min(b, cx)), nz = Math.max(c, Math.min(d, cz)), dx = cx - nx, dz = cz - nz, l = Math.hypot(dx, dz); if (l >= r) continue; if (l > 0.001) { px += dx / l * (r - l); pz += dz / l * (r - l); } else { const s = [cx - a, b - cx, cz - c, d - cz], i = s.indexOf(Math.min(...s)); if (i < 2) px += (i ? 1 : -1) * (s[i] + r); else pz += (i > 2 ? 1 : -1) * (s[i] + r); } }
            fk.x += px; fk.z += pz; hit = Math.max(hit, Math.hypot(px, pz)); }
        if (hit > 0.004) { if (Math.abs(pl.v) > 2.2 && pl.bump <= 0) { pl.on('bump'); pl.bump = 1.2; } pl.v *= Math.max(0, 1 - dt * 14); }
        let best = null, bd = 2.1; for (const q of aims()) { const d = Math.min(Math.hypot(q.x - fk.x, q.z - fk.z), Math.hypot(q.x - fk.x - Math.sin(fk.a), q.z - fk.z - Math.cos(fk.a)) + 0.3); if (d < bd) { bd = d; best = q; } } const id = q => q ? q.g + (q.dock || '') : ''; if (id(best) !== id(pl.near)) { pl.near = best; pl.on('near', best); }
    }
    function marks() { const l = aims(); rings.forEach(({ g, a }, i) => { const q = l[i]; g.visible = !!q; if (!q) return; const s = 1 + Math.sin(time * 4) * 0.06; g.position.set(q.x, 0, q.z); g.scale.set(s, 1, s); a.position.y = 2.6 + Math.sin(time * 4) * 0.18; }); for (const g of goods) waiting[g].visible = !!pl && pl.out[0] === g; }
    function follow() { Object.assign(VIEWS.play, { x: Math.max(L + 3, Math.min(R + 1, fk.x)), z: Math.max(-4.5, Math.min(5, fk.z - 0.8)) }); }
    function drive(dt) {
        if (pl && !fk.ops.length) { steer(dt); marks(); follow(); return true; } if (pl) { marks(); follow(); }
        if (!fk.ops.length && jobs.length) { const j = jobs[0]; if (docks[j.dock].now && docks[j.dock].x === 0 && docks[j.dock].next === undefined) { const last = j.left === 1; fk.ops = trip(j.item, j.dock, j.left === j.trips ? j.pick : null, () => { j.left--; if (j.tick) j.tick(1 - j.left / j.trips); if (last) { jobs.shift(); if (j.done) j.done(); } }); } }
        if (!fk.ops.length) { if (!jobs.length) { fk.rest -= dt; if (fk.rest < 0) { fk.rest = 5; const have = goods.filter(g => racks[g].want > 0); if (have.length) fk.ops = trip(have[fk.n++ % have.length], 'pack'); } } return jobs.length > 0; }
        let left = dt; const op = fk.ops[0], turn = (a, v) => { const d = Math.atan2(Math.sin(a - fk.a), Math.cos(a - fk.a)); if (Math.abs(d) < 0.03) { fk.a = a; return true; } fk.a += Math.sign(d) * Math.min(Math.abs(d), v * left); return false; };
        if (op.go) { const dx = op.go[0] - fk.x, dz = op.go[1] - fk.z, d = Math.hypot(dx, dz); if (d < 0.02) fk.ops.shift(); else { const a = Math.atan2(dx, dz) + (op.back ? Math.PI : 0); if (turn(a, 3.2)) { const v = Math.min(d, Math.min(5.2, 0.9 + d * 1.6) * left); fk.x += dx / d * v; fk.z += dz / d * v; } } }
        else if (op.face !== undefined) { if (turn(op.face, 3.2)) fk.ops.shift(); } else if (op.lift !== undefined) { const d = op.lift - fk.y; if (Math.abs(d) < 0.01) { fk.y = op.lift; fk.ops.shift(); } else fk.y += Math.sign(d) * Math.min(Math.abs(d), 1.9 * left); } else { fk.ops.shift(); op.do(); } return true;
    }
    const seatFork = () => { fork.position.set(fk.x, 0, fk.z); fork.rotation.y = fk.a; arm.position.y = fk.y; for (const g of goods) cargo[g].visible = fk.carry === g; };
    // Naloží zboží na auto u rampy. pick = zboží opustilo regál, tick(0–1) = kolik je naloženo, done = hotovo.
    function load(dock, item, trips, cb = {}) { if (calm) { if (cb.pick) cb.pick(); if (cb.done) cb.done(); return; } if (!jobs.length && !fk.carry) fk.ops = []; jobs.push({ dock, item, trips, left: trips, ...cb }); wake(); }

    function pose(p, snap) {
        const t = time + p.i * 3.1, s = p.seat ? 1 : 0, g = { la: 0, ra: 0, lz: 0, rz: 0, hx: 0, hy: 0, up: 0, ...ROOM_ACTS[p.act](t) }, b = p.B; if (p.dock) p.mesh.visible = !!docks[p.dock].now && Math.abs(docks[p.dock].x) < 0.1; void snap;
        b[0].position.y = -s * 0.3; b[1].rotation.x = g.up + Math.sin(t * 1.4) * 0.008; b[2].rotation.set(g.hx, g.hy, 0); b[3].rotation.set(g.ra, 0, g.rz); b[4].rotation.set(g.la, 0, g.lz); b[5].rotation.x = b[6].rotation.x = -s * 1.52; b[7].rotation.x = b[8].rotation.x = s * 1.5; for (let i = 9; i < 13; i++) b[i].scale.setScalar(g.prop === i ? 1 : 0.0001);
        p.mesh.position.set(p.x, p.seat || 0, p.z); p.mesh.rotation.y = p.a;
    }

    // --- Auta u ramp ---
    const geos = new Map(), docks = {}; for (const n in DOCK) { const g = new T.Group(); g.position.set(R + 0.5, Y, DOCK[n]); g.rotation.y = Math.PI / 2; scene.add(g); docks[n] = { g, now: null, next: undefined, x: 0, half: 3 }; spots[n] = [R, Y, DOCK[n]]; }
    const key = c => c ? [c.v.type, c.v.model, c.v.color, c.v.trailer, c.sign, c.id].join('|') : '';
    function build(d, c) { // c = { id, v: { type, model, color, trailer }, sign, bg, fg }
        while (d.g.children.length) d.g.remove(d.g.children[0]); if (!c) return; const v = { trailer: '', ...c.v }, rig = getBaseRig(v), id = [v.type, v.model, v.color, v.trailer].join('|'); if (!geos.has(id)) { const k = new BaseKit(T); BASE_BUILD.truck(k, v, 'cab'); if (v.trailer) BASE_BUILD.truck(k, v, 'trailer'); geos.set(id, k.geometry()); }
        const g = meshes(geos.get(id), paint); g.position.z = -rig.rear; d.half = (rig.front - rig.rear) / 2; d.g.add(g); const bg = c.bg || C.navy, fg = c.fg || C.line, side = (s, w, h, x, y, z, b, f) => { for (const q of [-1, 1]) { const m = text(s, w, h, b, f); m.position.set(q * x, y, z); m.rotation.y = q * Math.PI / 2; g.add(m); } };
        const ts = v.trailer && getTrailerSign(v.trailer); if (ts) side(ts.text, ts.w, ts.h, ts.x, ts.y, ts.z, '', ts.fg || C.line); if (c.sign && v.type === 'solo') side(c.sign, 4.8, 0.72, 1.29, 2.7, -1.4, bg, fg); if (c.sign && v.type === 'van') side(c.sign, 2.3, 0.42, 1.045, 1.82, -0.95, bg, fg);
    }
    function park(n, c, now) { const d = docks[n]; if (key(c) === key(d.next === undefined ? d.now : d.next)) return; if (now || calm) { d.now = c; d.next = undefined; d.x = 0; build(d, c); shadow = 3; } else d.next = c; wake(); }
    function roll(dt) { let busy = false; for (const n in docks) { const d = docks[n]; if (d.next !== undefined) { busy = true; if (!d.now || d.x > 30) { d.now = d.next; d.next = undefined; build(d, d.now); d.x = d.now ? 30 : 0; } else d.x += Math.min(10, 0.7 + d.x * 1.3) * dt; } else if (d.x > 0) { busy = true; d.x = Math.max(0, d.x - Math.max(0.35, Math.min(9, d.x * 1.5)) * dt); } d.g.position.x = R + 0.5 + d.x; } return busy; }

    // --- Kamera ---
    const VIEWS = { all: { x: phone ? -5.4 : 4.4, y: phone ? 2.8 : 3.4, z: 0, w: phone ? 20 : 37.5, h: phone ? 13.5 : 15, a: 0.02, e: phone ? 0.33 : 0.42 }, mine: { x: R + 2.4, y: 1.2, z: 3, w: 14, h: 6.6, a: 0.34, e: 0.24 }, firm: { x: R + 1.8, y: 0.6, z: -4.2, w: 13, h: 7, a: 0.06, e: 0.78 }, pack: { x: -2.6, y: 1.4, z: 3.4, w: 9.5, h: 5.4, a: 0.2, e: 0.3 }, ship: { x: -17, y: 0.6, z: 2, w: 9, h: 6, a: 0.45, e: 0.22 }, play: { x: 10, y: 1.2, z: 4, w: phone ? 8.2 : 17, h: phone ? 9.5 : 9.4, a: 0, e: phone ? 0.72 : 0.62 } };
    for (const g of goods) VIEWS[g] = { x: SKLAD_RACKS[g].x, y: 3.5, z: -6, w: 7.4, h: 8.8, a: g === 'food' ? 0.2 : -0.22, e: 0.12 };
    let view = 'all', inset = { left: 0, bottom: 0, top: 0 }, W = 0, HH = 0, turn = { a: 0, e: 0, x: 0, zoom: 1 }, shadow = 3, raf = 0, last = 0, awake = 3; const now = { ...VIEWS.all }, tv = new T.Vector3();
    function aim(snap, dt = 0.016) {
        const g = VIEWS[view], k = snap || calm ? 1 : 1 - Math.exp(-dt * 3.4); let far = 0; for (const q in g) { const want = q === 'x' ? g.x + turn.x : q === 'a' ? g.a + turn.a : q === 'e' ? g.e + turn.e : q === 'w' || q === 'h' ? g[q] / turn.zoom : g[q], d = want - now[q]; now[q] += d * k; far = Math.max(far, Math.abs(d)); }
        const aw = Math.max(80, W - inset.left), ah = Math.max(80, HH - inset.bottom - inset.top), t = Math.tan(cam.fov * Math.PI / 360) * 2, dist = Math.max(now.h / (t * ah / HH), now.w / (t * (W / HH) * aw / W)) + 3;
        tv.set(now.x, now.y, now.z); cam.position.set(tv.x + Math.sin(now.a) * Math.cos(now.e) * dist, Math.max(0.2, tv.y + Math.sin(now.e) * dist), tv.z + Math.cos(now.a) * Math.cos(now.e) * dist); cam.near = Math.max(1, dist - 60); cam.far = dist + 90; cam.lookAt(tv); cam.setViewOffset(W, HH, -inset.left / 2, (inset.bottom - inset.top) / 2, W, HH); return far > 0.004;
    }
    let sized = '';
    // Změna velikosti plátno smaže, proto se hned překreslí. Jinak by hala na okamžik zmizela (na telefonu při každém schování adresního řádku).
    function size() {
        if (sized && !host.clientWidth) return; const w = host.clientWidth || 800, h = host.clientHeight || 600, r = Math.min(o.ratio || devicePixelRatio, phone ? 1.75 : 2), s = [w, h, r].join(); if (s === sized) return wake();
        const again = !!sized; sized = s; W = w; HH = h; gl.setPixelRatio(r); gl.setSize(W, HH, false); cam.aspect = W / HH; cam.updateProjectionMatrix(); if (again) { aim(false, 0); draw(); } wake();
    }
    const wake = () => { awake = 3; if (!raf) raf = requestAnimationFrame(tick); };
    function step(dt) { time += dt; const a = roll(dt), b = pallets(dt), c = drive(dt); seatFork(); table.rotation.y += dt * 0.7; for (const p of people) pose(p); return a || b || c; }
    function draw() { roof.visible = !['all', 'firm', 'play'].includes(view); gl.render(scene, cam); if (o.onFrame) o.onFrame(); }
    function tick(t) { // kreslí se jen, když je sklad vidět; v klidném režimu jen po změně
        raf = 0; if (!canvas.isConnected) return; if (!pl && last && t - last < 30) { raf = requestAnimationFrame(tick); return; } /* 30 snímků za vteřinu stačí a hala se netrhá */ const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016); last = t; const busy = calm ? false : step(dt), moving = aim(false, dt);
        if (!calm || shadow > 0) { gl.shadowMap.needsUpdate = true; shadow--; } draw(); if (busy || moving) awake = 3; else awake--; if (!document.hidden && (!calm || awake > 0)) raf = requestAnimationFrame(tick); else last = 0;
    }
    // Ovládání: tažení otáčí (v celé hale posouvá), dva prsty nebo kolečko přibližují, klepnutí vybere regál nebo auto
    const pts = new Map(); let moved = 0, gap = 0; const clampTurn = () => { turn.a = Math.max(-0.8, Math.min(0.8, turn.a)); turn.x = Math.max(-14, Math.min(24, turn.x)); turn.e = Math.max(-0.1, Math.min(0.5, turn.e)); turn.zoom = Math.max(0.75, Math.min(2.4, turn.zoom)); wake(); };
    canvas.style.touchAction = 'none'; canvas.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; gap = 0; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p || pl) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy); if (pts.size > 1) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) turn.zoom *= d / gap; gap = d; } else { if (view === 'all') turn.x -= dx * 0.05; else turn.a -= dx * 0.005; turn.e += dy * 0.003; } clampTurn(); });
    const ray = new T.Raycaster(), BOX = {}; for (const g of goods) BOX[g] = new T.Box3(new T.Vector3(SKLAD_RACKS[g].x - 2.9, 0, B), new T.Vector3(SKLAD_RACKS[g].x + 2.9, 8, B + 2.6)); for (const n in DOCK) BOX[n] = new T.Box3(new T.Vector3(R, Y, DOCK[n] - 1.6), new T.Vector3(R + 16, 3, DOCK[n] + 1.6)); BOX.pack = new T.Box3(new T.Vector3(-6.6, 0, 2.6), new T.Vector3(1.6, 2.4, 5)); BOX.ship = new T.Box3(new T.Vector3(-19.4, Y, -2), new T.Vector3(-16.8, 1.7, 4.4));
    const up = e => { if (!pts.delete(e.pointerId) || moved > 8 || e.type !== 'pointerup' || !o.onPick) return; const r = canvas.getBoundingClientRect(), h = new T.Vector3(); BOX.fork = new T.Box3(new T.Vector3(fk.x - 0.9, 0, fk.z - 0.9), new T.Vector3(fk.x + 0.9, 2.3, fk.z + 0.9)); ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); let best = null, d = 1e9; for (const n in BOX) if (ray.ray.intersectBox(BOX[n], h)) { const q = h.distanceTo(cam.position); if (q < d) { d = q; best = n; } } if (best) o.onPick(best); };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('wheel', e => { e.preventDefault(); turn.zoom *= e.deltaY < 0 ? 1.1 : 0.9; clampTurn(); }, { passive: false });
    canvas.addEventListener('keydown', e => { if (pl) return; const k = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08] }[e.key]; if (k) { if (view === 'all') turn.x += k[0] * 16; else turn.a += k[0]; turn.e += k[1]; e.preventDefault(); } else if (e.key === '+') turn.zoom *= 1.15; else if (e.key === '-') turn.zoom /= 1.15; else return; clampTurn(); });
    const ro = new ResizeObserver(size); ro.observe(host); const seen = () => { if (!document.hidden) wake(); }; document.addEventListener('visibilitychange', seen); stock({}, 500, { now: true }); size(); seatFork(); people.forEach(p => pose(p)); aim(true);

    return {
        stock, park, load, ship, play, stopPlay, gl, scene, docks, racks, fork: fk, VIEWS, get levels() { return levels; }, get busy() { return jobs.length > 0; },
        look(n, snap) { if (n !== view) { view = n; turn = { a: 0, e: 0, x: 0, zoom: 1 }; } if (snap) aim(true); wake(); },
        // Kde je na obrazovce bod ve skladu. n = regál, rampa (mine, firm), pack, ship nebo fork (ještěrka). Slouží štítkům, na které se dá kliknout.
        at(n, [x, y, z]) { const s = n === 'fork' ? [fk.x, 0, fk.z] : spots[n] || [0, 0, 0], d = docks[n]; tv.set(x + s[0] + (d ? d.x + d.half : 0), y + s[1], z + s[2]).project(cam); return [(tv.x + 1) / 2 * W, (1 - tv.y) / 2 * HH, tv.z < 1]; },
        still: n => !!docks[n].now && docks[n].next === undefined && docks[n].x === 0, // auto stojí u rampy
        inset(q) { inset = { left: 0, bottom: 0, top: 0, ...q }; wake(); },
        frame(sec = 0) { for (let i = 0; i < sec * 30; i++) step(1 / 30); seatFork(); people.forEach(p => pose(p)); aim(true); gl.shadowMap.needsUpdate = true; draw(); }, // jeden snímek do obrázku
        dispose() { cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', seen); scene.traverse(q => { if (q.geometry) q.geometry.dispose(); }); pics.forEach(m => { m.map.dispose(); m.dispose(); }); gl.dispose(); gl.forceContextLoss(); canvas.remove(); }
    };
}
