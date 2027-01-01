// ============================================================
// BENZÍNKA JIRSTAN VE 3D
// Jedna stanice na kousku země: střecha s pumpami, totem s cenou, obchod, motorest a bistro. Vzadu je silueta města, vepředu řez zemí a v něm nádrž s naftou.
// Co ještě není koupené, stojí jen jako čárkovaný obrys. Scéna je pro všechna města jedna, při přepnutí se vymění město a cedule.
// Potřebuje: base3d.js (stavebnice, auta), models3d.js, tahace3d.js, dodavky3d.js, navesy3d.js, traffic3d.js, floors3d.js (lidé), table3d.js (stavby měst).
// Stav hry nečte ani nemění, všechno dostává přes show().
// ============================================================

const PUMPY = { shop: [-1, -11.5, 15, 6], diner: [15.5, -9.5, 11, 8.5], bistro: [-15.5, -9, 9, 7.5], land: 27, front: 20 }; // [x, z, šířka, hloubka]

function createPumpy3d(T, host, o = {}) {
    const calm = !!o.calm, phone = !!o.phone, soft = window.TRUCK_KIT.soft;
    const canvas = document.createElement('canvas'); canvas.tabIndex = 0; canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'Benzínka. Tažením nebo šipkami se rozhlížíš.'); host.append(canvas);
    const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!o.keep });
    gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false; gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 0.98;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, 1, 260); scene.background = new T.Color('#a9d2f7'); scene.fog = new T.Fog('#bcdcf8', 95, 210); let time = 0;
    const C = { white: '#f2f4f9', navy: '#1c2f63', orange: '#ff8126', gold: '#ffc21a', dark: '#23283a', steel: '#aab4c8', glass: '#7fb6e6', wood: '#b9824e', red: '#d8412f', cream: '#f3e6cc', mint: '#5dbfa4', ground: '#8990a6', road: '#454b62', soil: '#6d4f42', deep: '#4e3a35' };

    // --- Světlo a materiály ---
    { const s = new T.Scene(), pm = new T.PMREMGenerator(gl), add = (c, p, w, h, d, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.material.color.multiplyScalar(p); m.position.set(x, y, z); s.add(m); };
      add('#8ea6cc', 1, 40, 20, 40, 0, 8, 0); add('#ffffff', 4, 24, 0.2, 14, 0, 16, 0); add('#ffe6c8', 2, 24, 6, 0.2, 0, 6, 18); scene.environment = pm.fromScene(s, 0.03).texture; pm.dispose(); s.traverse(q => { if (q.geometry) { q.geometry.dispose(); q.material.dispose(); } }); }
    const sun = new T.DirectionalLight('#fff0d6', 2.3); sun.position.set(-20, 34, 26); sun.castShadow = true; sun.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.06; sun.shadow.radius = 4;
    Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 26, bottom: -24, near: 4, far: 90 }); scene.add(sun, sun.target, new T.HemisphereLight('#f4f8ff', '#8b8494', 0.35));
    const std = q => new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, metalness: 0.04, envMapIntensity: 0.5, ...q }), basic = q => new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, ...q });
    const M = { solid: std(), gloss: std({ roughness: 0.28, envMapIntensity: 1 }), glass: std({ roughness: 0.08, metalness: 0.4, envMapIntensity: 1.3 }), lit: basic(), neon: basic(), win: basic({ color: '#7f9cc4' }), pane: std({ transparent: true, opacity: 0.25, roughness: 0.05, depthWrite: false }), plan: basic({ transparent: true, opacity: 0.9 }) };
    const flat = /^(lit|neon|pane|plan|win)$/, meshes = geo => { const g = new T.Group(); for (const n in geo) { const m = new T.Mesh(geo[n], M[n] || M.solid); m.castShadow = !flat.test(n); m.receiveShadow = !flat.test(n); if (n === 'pane') m.renderOrder = 5; g.add(m); } return g; };
    const make = (f, parent = scene) => { const k = new BaseKit(T); f(k); const g = meshes(k.geometry()); parent.add(g); return g; };
    const wipe = g => { g.traverse(q => { if (q.geometry) q.geometry.dispose(); }); g.removeFromParent(); };
    const pics = new Map();
    function text(s, w, h, bg, fg, size = 0.66) {
        const id = [s, bg, fg, w, h].join('|'); if (!pics.has(id)) { const c = document.createElement('canvas'), W = c.width = 1024, Q = c.height = Math.max(32, Math.round(1024 * h / w)), x = c.getContext('2d'); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, W, Q); } x.fillStyle = fg; x.font = `700 ${Math.round(Q * size)}px Cedule, Barlow, Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, W / 2, Q * 0.54, W * 0.94); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; pics.set(id, new T.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false })); }
        return new T.Mesh(new T.PlaneGeometry(w, h), pics.get(id));
    }
    const hang = (m, x, y, z, ry = 0, to = scene) => { m.position.set(x, y, z); m.rotation.y = ry; to.add(m); return m; };
    const tree = (k, x, z, s) => { k.cyl('solid', '#7a5a3f', 0.18 * s, 0.26 * s, 1.1 * s, x, 0, z, 8); k.ball('solid', '#4f9a68', 1.3 * s, x, 2 * s, z).ball('solid', '#62b37e', 0.9 * s, x + 0.35 * s, 3 * s, z - 0.2 * s); };

    // --- Země: tráva, dlažba, silnice a vepředu řez s vrstvami ---
    const E = PUMPY.land, F = PUMPY.front, TANK = { x: -4, y: -2.75, z: F - 0.1, r: 1.75, len: 15 };
    make(k => {
        k.box('solid', '#74b985', E * 2, 0.5, F + 30, 0, -0.52, (F - 30) / 2).box('solid', C.soil, E * 2, 1.9, F + 30, 0, -2.42, (F - 30) / 2).box('solid', C.deep, E * 2, 2.9, F + 30, 0, -5.3, (F - 30) / 2);
        for (let i = 0; i < 26; i++) if (Math.abs(-E + 1.6 + i * 2.03 - TANK.x) > TANK.len / 2 + 1) k.rock('solid', i % 2 ? '#8a6a58' : '#7c5c4c', 0.22 + (i % 4) * 0.09, 0.4, -E + 1.6 + i * 2.03, -1.6 - (i * 37 % 30) / 10, F - 0.05, 5);
        k.box('solid', C.ground, 45, 0.06, 21.4, 0, -0.03, -1.9).box('solid', C.road, E * 2, 0.06, 7.6, 0, -0.03, 14.6).box('solid', '#d8dee9', E * 2, 0.12, 0.3, 0, -0.03, 18.5);
        for (let x = -E + 1.5; x < E; x += 4) k.box('solid', '#f4f6fa', 2, 0.03, 0.16, x, 0.03, 14.6);
        for (const [x, w] of [[-20.5, 6], [0, 15], [20.5, 6]]) k.box('solid', '#d8dee9', w, 0.16, 0.5, x, 0, 10.4).box('solid', '#74b985', w - 0.4, 0.14, 1.1, x, 0, 9.6);
        for (const x of [-12.2, 12.2]) k.box('solid', C.road, 8.6, 0.05, 4.6, x, -0.01, 10.2);
        for (const [x, z, s] of [[-24.6, -3, 1], [-23.5, -14.5, 1.2], [24.8, 2, 0.9], [24, -17, 1.2], [-9, -17.5, 1.1], [9, -17.8, 1.2], [-25, 7, 0.8], [0, -19, 0.9]]) tree(k, x, z, s);
        for (let i = 0; i < 9; i++) k.ball('solid', ['#ff8f3a', '#ffd166', '#f2f4f9'][i % 3], 0.2, -5.6 + i * 1.4, 0.2, 9.6);
    });

    // --- Střecha s pumpami ---
    const LANES = [5.6, -1.1], ISLES = [[-5.5, 2.25], [3.5, 2.25]];
    make(k => {
        soft(k, 'gloss', C.white, 19, 0.95, 12, 0.3, -1, 5.75, 2.25); k.box('gloss', C.navy, 19.1, 0.42, 12.1, -1, 5.32, 2.25).box('neon', C.orange, 19.14, 0.12, 12.14, -1, 5.72, 2.25).box('solid', '#dfe5f0', 18.4, 0.05, 11.4, -1, 5.27, 2.25);
        for (const x of [-7.5, -3, 1.5, 6]) for (const z of LANES) k.box('lit', '#fff6df', 1.8, 0.04, 0.9, x, 5.22, z);
        for (const [x, z] of ISLES) {
            soft(k, 'solid', '#e3e8f1', 6.4, 0.24, 1.5, 0.12, x, 0.12, z); k.cyl('gloss', C.white, 0.27, 0.27, 5.2, x, 0.2, z, 16).cyl('gloss', C.navy, 0.31, 0.31, 0.7, x, 0.24, z, 16);
            for (const s of [-1.75, 1.75]) {
                soft(k, 'gloss', C.navy, 1.05, 1.95, 0.66, 0.1, x + s, 1.2, z); soft(k, 'gloss', C.orange, 1.07, 0.34, 0.68, 0.08, x + s, 2.3, z); k.box('solid', C.white, 0.86, 0.72, 0.7, x + s, 1.32, z).box('neon', '#bfe8ff', 0.6, 0.26, 0.72, x + s, 1.66, z);
                for (const q of [-1, 1]) for (const [a, c] of [[-0.25, '#2f9e5f'], [0.05, C.dark], [0.32, C.gold]]) k.box('gloss', c, 0.13, 0.36, 0.12, x + s + a, 0.82, z + q * 0.37).cyl('solid', C.dark, 0.025, 0.025, 0.62, x + s + a, 0.24, z + q * 0.4, 6);
            }
            for (const s of [-2.95, 2.95]) k.cyl('gloss', C.gold, 0.09, 0.09, 0.9, x + s, 0.2, z, 10);
        }
    });
    hang(text('JIRSTAN', 6.2, 1.06, '', C.gold, 0.9), -1, 6.42, 8.33); make(k => k.box('gloss', C.navy, 7, 1.3, 0.16, -1, 5.78, 8.22));
    hang(text('JIRSTAN', 3.4, 0.6, '', C.navy, 0.9), -10.56, 6.28, 2.25, -Math.PI / 2);

    // --- Totem s cenou a nádrž v řezu ---
    const TOTEM = [-19.2, 8.6]; make(k => { soft(k, 'gloss', C.navy, 3.3, 7.6, 0.6, 0.14, TOTEM[0], 3.9, TOTEM[1]); k.box('neon', C.orange, 3.36, 0.14, 0.66, TOTEM[0], 5.72, TOTEM[1]).box('solid', '#d8dee9', 4, 0.3, 1.3, TOTEM[0], 0, TOTEM[1]).box('solid', '#101a3c', 2.7, 1.12, 0.62, TOTEM[0], 3.7, TOTEM[1]).box('solid', '#101a3c', 2.7, 1.12, 0.62, TOTEM[0], 1.95, TOTEM[1]); });
    hang(text('JIRSTAN', 2.8, 0.62, '', C.gold, 0.92), TOTEM[0], 6.75, TOTEM[1] + 0.32); hang(text('NAFTA', 1.6, 0.36, '', '#ffffff', 0.9), TOTEM[0], 5.12, TOTEM[1] + 0.32);
    const board = new T.Group(); scene.add(board);
    const tankFrame = make(k => {
        const { x, y, z, r, len } = TANK; k.box('solid', '#2e2322', len + 1.1, r * 2 + 0.9, 0.1, x, y - r - 0.45, F).tube('solid', '#d3d9e6', r + 0.12, 0.3, x - len / 2, y, z, 'x', 28).tube('solid', '#d3d9e6', r + 0.12, 0.3, x + len / 2, y, z, 'x', 28);
         k.cyl('gloss', C.steel, 0.16, 0.16, 1.2, x + 5, y + r, z, 10).cyl('gloss', C.orange, 0.36, 0.36, 0.16, x + 5, 0.02, z - 0.6, 14);
        for (let i = 1; i < 5; i++) k.box('neon', '#ffffff', 0.3, 0.05, 0.05, x + len / 2 - 0.5, y - r + r * 2 * i / 5, z + r + 0.02);
    });
    { const g = new T.CylinderGeometry(TANK.r, TANK.r, TANK.len, 28, 1, true); g.rotateZ(Math.PI / 2); const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: '#dcecff', transparent: true, opacity: 0.08, roughness: 0.05, metalness: 0.2, depthWrite: false })); m.position.set(TANK.x, TANK.y, TANK.z); m.renderOrder = 6; tankFrame.add(m); }
    // Hladina: válec uříznutý ve výšce podle zásoby
    const oil = new T.Mesh(new T.BufferGeometry(), new T.MeshStandardMaterial({ color: '#e07f0a', roughness: 0.22, emissive: '#a85a04', emissiveIntensity: 0.3, envMapIntensity: 0.4 })); scene.add(oil); let level = -1, want = 0;
    function setLevel(v) {
        v = Math.max(0.02, Math.min(1, v)); if (Math.abs(v - level) < 0.0008) return; level = v; const r = TANK.r - 0.08, y = -r + 2 * r * v, a = Math.asin(Math.max(-1, Math.min(1, y / r))), s = new T.Shape();
        for (let i = 0; i <= 26; i++) { const q = Math.PI - a + (Math.PI + 2 * a) * i / 26; i ? s.lineTo(Math.cos(q) * r, Math.sin(q) * r) : s.moveTo(Math.cos(q) * r, Math.sin(q) * r); }
        oil.geometry.dispose(); oil.geometry = new T.ExtrudeGeometry(s, { depth: TANK.len - 0.3, bevelEnabled: false }); oil.geometry.rotateY(Math.PI / 2); oil.position.set(TANK.x - TANK.len / 2 + 0.15, TANK.y, TANK.z);
    }

    // --- Obchod, motorest a bistro ---
    const outline = (k, [x, z, w, d]) => { for (const q of [-1, 1]) { for (let i = 0; i < w - 0.6; i += 1.5) k.box('plan', '#ffffff', 0.9, 0.05, 0.16, x - w / 2 + 0.6 + i, 0.05, z + q * d / 2); for (let i = 0; i < d - 0.6; i += 1.5) k.box('plan', '#ffffff', 0.16, 0.05, 0.9, x + q * w / 2, 0.05, z - d / 2 + 0.6 + i); } k.box('plan', C.orange, 1.7, 0.07, 0.42, x, 0.05, z).box('plan', C.orange, 0.42, 0.07, 1.7, x, 0.05, z); };
    const front = (k, x, z, w, h, n, c = C.white) => { k.box('glass', C.glass, w, h, 0.1, x, 0.5, z); for (let i = 0; i <= n; i++) k.box('solid', c, 0.14, h, 0.2, x - w / 2 + w * i / n, 0.5, z); k.box('solid', c, w + 0.14, 0.14, 0.22, x, 0.5 + h, z); };
    const table = (k, x, z, c) => { k.cyl('solid', C.white, 0.62, 0.62, 0.08, x, 0.8, z, 16).cyl('solid', C.steel, 0.07, 0.07, 0.8, x, 0, z, 8).cyl('solid', '#8f98ad', 0.05, 0.05, 2.6, x, 0.8, z, 8); for (let i = 0; i < 8; i++) { const g = new T.ConeGeometry(1.55, 0.62, 2, 1, false, i * Math.PI / 4, Math.PI / 4); k.add('solid', i % 2 ? '#ffffff' : c, g, x, 3.2, z); } for (const a of [0.4, 2.5, 4.6]) k.cyl('solid', c, 0.27, 0.27, 0.46, x + Math.cos(a) * 1.05, 0, z + Math.sin(a) * 1.05, 12); };
    const KIDS = { // malý kiosek stojí vždycky, obchod z něj udělá prodejnu
        kiosk(k) { const x = -1, z = -12; soft(k, 'solid', C.white, 5.4, 3.3, 4.6, 0.12, x, 1.65, z); k.box('gloss', C.navy, 5.9, 0.5, 5.2, x, 3.2, z).box('neon', C.orange, 5.94, 0.1, 5.24, x, 3.15, z); front(k, x - 0.6, z + 2.32, 3.4, 1.9, 3); k.box('gloss', C.orange, 0.95, 2.2, 0.12, x + 2, 0.1, z + 2.32); },
        shop(k) {
            const [x, z, w, d] = PUMPY.shop; soft(k, 'solid', C.white, w, 4, d, 0.12, x, 2, z); k.box('gloss', C.navy, w + 0.6, 0.9, d + 1, x, 3.6, z + 0.3).box('neon', C.orange, w + 0.64, 0.12, d + 1.04, x, 3.56, z + 0.3).box('solid', '#dfe5f0', 3, 0.8, 2, x - 4, 4.5, z - 0.8).box('solid', '#c3cbdb', 2, 0.6, 1.6, x + 3.5, 4.5, z - 1);
            k.box('lit', '#fff1cf', w - 1.6, 2.4, 0.06, x, 0.6, z + d / 2 - 0.02); for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) for (let q = 0; q < 4; q++) if (i !== 3) k.box('solid', ['#d8412f', '#2f9e5f', '#ffc21a', '#2466c9', '#ff8f3a', '#7a4fc0'][(i * 5 + j * 3 + q) % 6], 0.3, 0.42, 0.08, x - 6 + i * 2.2 + q * 0.42, 0.75 + j * 0.72, z + d / 2 + 0.04);
            for (let i = 0; i <= 6; i++) if (i !== 4) k.box('solid', C.white, 0.14, 2.7, 0.24, x - 6.75 + i * 2.25, 0.4, z + d / 2 + 0.06); k.box('pane', '#cfe8ff', w - 1.4, 2.6, 0.05, x, 0.5, z + d / 2 + 0.14).box('gloss', C.orange, 0.12, 2.6, 0.3, x + 0.5, 0.1, z + d / 2 + 0.1).box('gloss', C.orange, 0.12, 2.6, 0.3, x + 2.4, 0.1, z + d / 2 + 0.1).box('solid', '#3a4668', 2.2, 0.05, 1, x + 1.45, 0.03, z + d / 2 + 0.7);
            for (let i = 0; i < 3; i++) k.box('solid', '#2f9e5f', 0.9, 0.5, 0.7, x - 6 + i * 1.1, 0, z + d / 2 + 0.7).ball('solid', ['#ff6b5a', '#ffd166', '#ffffff'][i], 0.42, x - 6 + i * 1.1, 0.7, z + d / 2 + 0.7); k.box('gloss', '#e8edf6', 1.5, 1.5, 0.8, x + 5.7, 0, z + d / 2 + 0.6).box('neon', '#8fdcff', 1.3, 0.3, 0.82, x + 5.7, 1.05, z + d / 2 + 0.6);
        },
        diner(k) {
            const [x, z, w, d] = PUMPY.diner; soft(k, 'gloss', C.red, w, 1.2, d, 0.2, x, 0.6, z); soft(k, 'solid', C.cream, w, 2.6, d, 0.2, x, 2.4, z); soft(k, 'gloss', '#e8edf6', w + 0.9, 0.7, d + 0.9, 0.3, x, 3.95, z); k.box('neon', '#ff6b5a', w + 0.94, 0.12, d + 0.94, x, 3.9, z);
            for (let i = 0; i < 4; i++) k.box('lit', '#ffe2ae', 2, 1.5, 0.08, x - 3.7 + i * 2.35, 1.35, z + d / 2 + 0.01).box('solid', C.white, 0.12, 1.5, 0.2, x - 2.55 + i * 2.35, 1.35, z + d / 2 + 0.02).box('solid', C.red, 1.7, 0.5, 0.1, x - 3.7 + i * 2.35, 1.35, z + d / 2 + 0.03); for (let i = 0; i < 3; i++) k.box('lit', '#ffe2ae', 0.08, 1.5, 1.8, x - w / 2 - 0.01, 1.35, z - 2.6 + i * 2.5);
            k.box('gloss', C.red, 1.2, 2.3, 0.14, x + 4.7, 0.05, z + d / 2 + 0.02).box('solid', C.navy, 7.4, 1.5, 0.3, x, 4.3, z + 2.6); for (let i = 0; i < 16; i++) k.ball('lit', '#ffeab0', 0.09, x - 3.6 + i * 0.48, 4.32, z + 2.8).ball('lit', '#ffeab0', 0.09, x - 3.6 + i * 0.48, 5.78, z + 2.8);
            k.tube('gloss', C.dark, 0.95, 0.24, x + 4.1, 5.4, z, 'z', 24).tube('gloss', C.cream, 0.5, 0.26, x + 4.1, 5.4, z, 'z', 18); for (const a of [0.52, 2.62, 4.71]) k.box('gloss', C.dark, 0.95, 0.14, 0.28, x + 4.1 + Math.cos(a) * 0.42, 5.33 + Math.sin(a) * 0.42, z, 0, 0, a); // volant na střeše
            table(k, x - 2.4, z + 7, C.red); table(k, x + 2.2, z + 7.3, C.red); k.cyl('solid', '#9aa4b8', 0.3, 0.34, 1.6, x + 1.5, 4.2, z - 2.4, 12);
        },
        bistro(k) {
            const [x, z, w, d] = PUMPY.bistro; soft(k, 'solid', '#f7efe0', w, 3.4, d, 0.16, x, 1.7, z); k.box('solid', '#7a5238', w + 0.7, 0.35, d + 0.7, x, 3.4, z).box('solid', '#6cb58a', w - 0.6, 0.12, d - 0.6, x, 3.75, z).box('lit', '#ffe7bd', 4.6, 1.8, 0.06, x - 1.4, 0.8, z + d / 2 + 0.01); for (let i = 0; i <= 3; i++) k.box('solid', '#7a5238', 0.12, 1.9, 0.18, x - 3.7 + i * 1.53, 0.75, z + d / 2 + 0.03);
            k.box('solid', '#7a5238', 1.3, 2.3, 0.14, x + 2.6, 0.05, z + d / 2 + 0.02).box('lit', '#ffe7bd', 0.8, 1.1, 0.16, x + 2.6, 1, z + d / 2 + 0.03); for (let i = 0; i < 8; i++) k.box('solid', i % 2 ? '#ffffff' : C.mint, 0.98, 0.08, 1.5, x - 3.45 + i * 0.98, 2.82, z + d / 2 + 0.68, 0, 0.42);
            k.box('solid', '#7a5238', 4, 1.05, 0.2, x - 1.9, 3.75, z + d / 2 + 0.2); for (let i = 0; i < 5; i++) k.ball('solid', i % 2 ? '#ff9bbd' : '#4f9a68', 0.4, x - 3.6 + i * 1.8, 4, z - 1 + (i % 2)); table(k, x - 2.2, z + 6.6, C.mint); table(k, x + 2, z + 7, C.mint);
            k.cyl('gloss', C.white, 0.75, 0.55, 1.1, x + 2.6, 3.85, z + 1.6, 20).add('gloss', C.white, new T.TorusGeometry(0.34, 0.1, 8, 18), x + 3.45, 4.45, z + 1.6).cyl('solid', '#6b3f28', 0.66, 0.66, 0.05, x + 2.6, 4.92, z + 1.6, 20); // hrnek na střeše
        }
    };
    const parts = {}, have = {}; // co zrovna stojí
    const signs = { shop: g => hang(text('OBCHOD', 5, 0.8, '', '#ffffff', 0.9), -1, 4.05, -7.68, 0, g), kiosk: g => hang(text('POKLADNA', 3.4, 0.42, '', '#ffffff', 0.95), -1, 3.46, -9.38, 0, g), diner: g => { hang(text('MOTOREST', 5.6, 0.66, '', C.gold, 0.95), 15.5, 5.36, -6.73, 0, g); hang(text('U VOLANTU', 4.6, 0.46, '', '#ffffff', 0.95), 15.5, 4.74, -6.73, 0, g); }, bistro: g => hang(text('BISTRO', 3.4, 0.82, '', '#ffffff', 0.95), -17.4, 4.32, -4.93, 0, g) };
    const pop = {}; // nově koupená budova vyroste
    function setHouse(id, on, now) {
        const kind = on ? id : id === 'shop' ? 'kiosk' : ''; if (have[id] === kind) return; const fresh = have[id] !== undefined && on; have[id] = kind; if (parts[id]) wipe(parts[id]); const g = parts[id] = new T.Group(); scene.add(g);
        if (kind) { make(KIDS[kind], g); signs[kind](g); } if (!on) make(k => outline(k, PUMPY[id]), g); if (fresh && !now && !calm) { pop[id] = 0; g.scale.y = 0.02; }
    }

    // --- Město vzadu ---
    let back = null, cityName = null;
    function setCity(c) {
        if (cityName === (c && c.name)) return; cityName = c && c.name; if (back) wipe(back); back = new T.Group(); scene.add(back); if (!c) return;
        const g = make(k => { k.at(0, 0, 0); buildMapTable.town(k, c.kind, baseHash(c.name) % 40); }, back); g.scale.setScalar(/^(small|mid)$/.test(c.kind) ? 9 : 8); g.position.set(phone ? 3 : 5, -0.2, -36);
        make(k => { const r = n => baseHash(c.name + n) % 100 / 100; k.cyl('solid', '#7dbd8b', 30, 32, 1.4, 5, -1.62, -36, 40); for (let i = 0; i < 9; i++) k.add('solid', i % 2 ? '#7fbd90' : '#6fae84', new T.SphereGeometry(1, 14, 7, 0, 6.2832, 0, 1.5708).scale(17 + r(i) * 9, 6 + r(i + 20) * 8, 15), -58 + i * 15, -2.5, -68 - r(i + 40) * 14); for (let i = 0; i < 10; i++) tree(k, (i % 2 ? 1 : -1) * (14 + r(i + 60) * 11) + 5, -26 - r(i + 70) * 16, 1.1 + r(i + 80) * 0.6); }, back);
        // Cedule s názvem města u silnice
        make(k => k.cyl('solid', C.steel, 0.07, 0.07, 2, 17, 0, 9.3, 8).cyl('solid', C.steel, 0.07, 0.07, 2, 20.8, 0, 9.3, 8).box('solid', '#ffffff', 4.8, 1.3, 0.1, 18.9, 1.6, 9.4).box('solid', C.dark, 4.66, 1.16, 0.11, 18.9, 1.67, 9.4), back); hang(text(c.name, 4.5, 1.02, '#ffffff', '#1a2036', c.name.length > 11 ? 0.42 : 0.62), 18.9, 2.25, 9.465, 0, back);
        while (board.children.length) wipe(board.children[0]); hang(text(c.price, 2.5, 0.92, '#101a3c', '#ffd94a', 0.9), TOTEM[0], 4.26, TOTEM[1] + 0.33, 0, board); hang(text('Kč / l', 2.5, 0.62, '#101a3c', '#ffffff', 0.8), TOTEM[0], 2.5, TOTEM[1] + 0.33, 0, board); board.userData.price = c.price;
    }

    // --- Lidé ---
    const people = [], pm = std({ roughness: 0.8, envMapIntensity: 0.55 });
    function person(look, act, x, z, a, need) { const p = roomPerson(T, look, pm); p.mesh.castShadow = p.mesh.receiveShadow = true; p.mesh.scale.setScalar(0.95); p.mesh.position.set(x, 0, z); p.mesh.rotation.y = a; scene.add(p.mesh); people.push({ act, need, i: people.length * 1.7, B: p.bones, mesh: p.mesh }); }
    person(roomLook('short', 1, 1, '#ff8126', '#1c2f63', { cap: '#1c2f63' }), 'write', -8.9, 3.4, 0.7); person(roomLook('curly', 4, 2, '#38bdf8', '#2a3350'), 'look', 5.4, -6.6, 0.3, 'shop'); person(roomLook('long', 3, 0, '#e0576f', '#2a3350'), 'coffee', -12.4, -1.7, -1.2, 'bistro'); person(roomLook('short', 5, 1, '#2f9e8f', '#2a3350'), 'talk', -14.7, -1.5, 1.2, 'bistro'); person(roomLook('short', 2, 0, '#3d4664', '#23283a', { vest: '#dff03a' }), 'coffee', 11.8, -1.6, 0.9, 'diner'); person(roomLook('short', 0, 1, '#b8403a', '#2a3350', { cap: '#33383a' }), 'talk', 19, -1.4, -1.1, 'diner');
    function pose(p) { const t = time + p.i * 3.1, g = { la: 0, ra: 0, lz: 0, rz: 0, hx: 0, hy: 0, up: 0, ...ROOM_ACTS[p.act](t) }, b = p.B; b[1].rotation.x = g.up + Math.sin(t * 1.4) * 0.008; b[2].rotation.set(g.hx, g.hy, 0); b[3].rotation.set(g.ra, 0, g.rz); b[4].rotation.set(g.la, 0, g.lz); for (let i = 5; i < 9; i++) b[i].rotation.x = 0; for (let i = 9; i < 13; i++) b[i].scale.setScalar(g.prop === i ? 1 : 0.0001); }

    // --- Auta: přijedou po silnici, zastaví u pumpy a zase odjedou. Cisterna jede jen rovně po silnici. ---
    const geos = new Map(), curve = z => new T.CatmullRomCurve3([[-46, 16.4], [-30, 16.4], [-20, 15.6], [-14.2, 11.6], [-11, z + 1.2], [-6, z], [0, z], [6, z], [10.5, z + 1.2], [14, 11.4], [20, 15.6], [30, 16.4], [46, 16.4]].map(([x, y]) => new T.Vector3(x, 0, y)), false, 'centripetal');
    const ways = LANES.map(z => { const c = curve(z), len = c.getLength(); let stop = 0; for (let i = 0; i < 400; i++) if (Math.abs(c.getPointAt(i / 400).x - 2.2) < Math.abs(c.getPointAt(stop).x - 2.2)) stop = i / 400; return { c, len, stop: stop * len }; }); // zastaví předkem u druhého ostrůvku
    function carBody(v) { const id = [v.type, v.model, v.color, v.trailer, v.paint].join('|'); if (!geos.has(id)) { const k = new BaseKit(T); BASE_BUILD.truck(k, v, 'cab'); if (v.trailer) BASE_BUILD.truck(k, v, 'trailer'); geos.set(id, k.geometry()); } const g = meshes(geos.get(id)), inner = new T.Group(), rig = getBaseRig(v); g.position.z = -(rig.front + rig.rear) / 2; inner.add(g); scene.add(inner); return inner; }
    const HOSTS = [{ type: 'van', model: 'Host 1', paint: 'garden' }, { type: 'van', model: 'Host 3' }, { type: 'solo', model: 'Host 2' }, { type: 'van', model: 'Host 5', paint: 'ice' }, { type: 'van', model: 'Host 6' }].map(v => ({ trailer: '', ...v })); let own = [], turnNo = 0; const cars = [], v3 = new T.Vector3();
    const nextCar = () => { const n = turnNo++; return own.length && n % 2 === 0 ? { v: own[(n / 2) % own.length], own: true } : { v: HOSTS[n % HOSTS.length] }; };
    function place(c) { const w = ways[c.lane], u = Math.max(0, Math.min(1, c.s / w.len)), p = w.c.getPointAt(u, v3); c.g.position.set(p.x, 0, p.z); const t = w.c.getTangentAt(u); c.g.rotation.y = Math.atan2(t.x, t.z); }
    function addCar(lane, s, wait) { const q = nextCar(), c = { ...q, lane, s, wait, g: carBody(q.v) }; cars.push(c); place(c); return c; }
    function fillCars() { cars.splice(0).forEach(c => c.g.removeFromParent()); turnNo = 0; if (!cityName) return; addCar(0, ways[0].stop, 5); addCar(1, calm ? ways[1].stop : 2, 8); }
    let tanker = null; // { g, x, t, on, go }: počká, až je silnice volná, přijede, stojí nad nádrží a odjede
    const haulOn = () => !!tanker && tanker.on;
    function drive(dt) {
        for (const c of cars) {
            const w = ways[c.lane], left = w.stop - c.s; if (haulOn() && (c.s < 3 || Math.abs(left) < 0.01)) { c.still = true; continue; } c.still = false; // cisterně se uhne: kdo stojí, počká
            if (left > 0) c.s += Math.min(left, Math.max(0.25, Math.min(8, left * 0.9)) * dt); else if (c.wait > 0) { c.wait -= dt; continue; } else c.s += Math.min(8, 0.8 + (c.s - w.stop) * 0.7) * dt;
            if (left > 0 && left < 0.02) c.s = w.stop + 1e-6; if (c.s >= w.len) { const q = nextCar(); c.g.removeFromParent(); Object.assign(c, q, { s: 0, wait: 7 + (turnNo * 37 % 5), g: carBody(q.v) }); } place(c);
        }
    }
    function fuelTruck() { if (calm) return; if (!tanker) tanker = { g: carBody({ type: 'semi', model: 'DAF XG+', color: '', trailer: 'CISTERNA (ADR)' }) }; tanker.g.visible = false; tanker.on = true; tanker.go = false; tanker.g.rotation.y = -Math.PI / 2; tanker.x = 44; tanker.t = 4.5; }
    function haul(dt) { if (!haulOn()) return; if (!tanker.go) { if (!cars.every(c => c.still)) return; tanker.go = tanker.g.visible = true; } const stop = TANK.x + 1; if (tanker.x > stop + 0.05) tanker.x -= Math.max(0.4, Math.min(12, (tanker.x - stop) * 1.1)) * dt; else if (tanker.t > 0) tanker.t -= dt; else tanker.x -= Math.min(10, 0.8 + (stop - tanker.x)) * dt; tanker.g.position.set(tanker.x, 0, 12.8); if (tanker.x < -46) tanker.g.visible = tanker.on = false; }
    const filling = () => !haulOn() || tanker.go && tanker.x <= TANK.x + 1.1; // hladina stoupá, až když cisterna stojí

    // --- Kamera ---
    const VIEWS = { all: { x: 0, y: 1.2, z: 1, w: phone ? 37 : 47, h: phone ? 25 : 23, a: phone ? -0.26 : -0.3, e: phone ? 0.36 : 0.3 }, pump: { x: -1, y: phone ? -0.4 : 1.4, z: 7, w: phone ? 23 : 28, h: phone ? 15 : 16, a: -0.24, e: 0.2 }, tank: { x: -4, y: -0.6, z: 15, w: 21, h: 12, a: -0.16, e: 0.16 }, shop: { x: -1, y: 1.9, z: -8, w: 20, h: 9, a: -0.12, e: 0.05 }, diner: { x: 15.5, y: 2.4, z: -5, w: 16, h: 10, a: 0.1, e: 0.16 }, bistro: { x: -15.4, y: 2, z: -4, w: 14, h: 9, a: 0.04, e: 0.16 } };
    let view = 'all', inset = { left: 0, bottom: 0, top: 0 }, W = 0, HH = 0, turn = { a: 0, e: 0, zoom: 1 }, shadow = 3, raf = 0, last = 0, awake = 3; const now = { ...VIEWS.all }, tv = new T.Vector3();
    function aim(snap, dt = 0.016) {
        const g = VIEWS[view], k = snap || calm ? 1 : 1 - Math.exp(-dt * 3.4); let far = 0; for (const q in g) { const to = q === 'a' ? g.a + turn.a : q === 'e' ? g.e + turn.e : q === 'w' || q === 'h' ? g[q] / turn.zoom : g[q], d = to - now[q]; now[q] += d * k; far = Math.max(far, Math.abs(d)); }
        const aw = Math.max(80, W - inset.left), ah = Math.max(80, HH - inset.bottom - inset.top), t = Math.tan(cam.fov * Math.PI / 360) * 2, dist = Math.max(now.h / (t * ah / HH), now.w / (t * (W / HH) * aw / W)) + 3;
        tv.set(now.x, now.y, now.z); cam.position.set(tv.x + Math.sin(now.a) * Math.cos(now.e) * dist, Math.max(0.6, tv.y + Math.sin(now.e) * dist), tv.z + Math.cos(now.a) * Math.cos(now.e) * dist); cam.near = Math.max(1, dist - 80); cam.far = dist + 200; scene.fog.near = dist + 45; scene.fog.far = dist + 230; cam.lookAt(tv); cam.setViewOffset(W, HH, -inset.left / 2, (inset.bottom - inset.top) / 2, W, HH); return far > 0.004;
    }
    let sized = '';
    // Změna velikosti plátno smaže, proto se hned překreslí. Jinak by hala na okamžik zmizela (na telefonu při každém schování adresního řádku).
    function size() {
        if (sized && !host.clientWidth) return; const w = host.clientWidth || 800, h = host.clientHeight || 600, r = Math.min(o.ratio || devicePixelRatio, phone ? 1.75 : 2), s = [w, h, r].join(); if (s === sized) return wake();
        const again = !!sized; sized = s; W = w; HH = h; gl.setPixelRatio(r); gl.setSize(W, HH, false); cam.aspect = W / HH; cam.updateProjectionMatrix(); if (again) { aim(false, 0); draw(); } wake();
    }
    const wake = () => { awake = 3; if (!raf) raf = requestAnimationFrame(tick); };
    function step(dt) { time += dt; drive(dt); haul(dt); if (filling()) setLevel(level + Math.max(-dt * 0.25, Math.min(dt * 0.25, want - level))); for (const id in pop) { pop[id] += dt * 1.4; const p = Math.min(1, pop[id]); parts[id].scale.y = 1 - (1 - p) ** 3; if (p === 1) delete pop[id]; } people.forEach(p => { if (p.mesh.visible) pose(p); }); }
    function draw() { gl.render(scene, cam); if (o.onFrame) o.onFrame(); }
    function tick(t) { // kreslí se jen, když je benzínka vidět; v klidném režimu jen po změně
        raf = 0; if (!canvas.isConnected) return; if (last && t - last < 30) { raf = requestAnimationFrame(tick); return; } /* 30 snímků za vteřinu stačí a hala se netrhá */ const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016); last = t; if (!calm) step(dt); const moving = aim(false, dt);
        if (!calm || shadow > 0) { gl.shadowMap.needsUpdate = true; shadow--; } draw(); if (moving) awake = 3; else awake--; if (!document.hidden && (!calm || awake > 0)) raf = requestAnimationFrame(tick); else last = 0;
    }
    const pts = new Map(); let moved = 0, gap = 0; const clampTurn = () => { turn.a = Math.max(-0.75, Math.min(1.15, turn.a)); turn.e = Math.max(-0.12, Math.min(0.7, turn.e)); turn.zoom = Math.max(0.8, Math.min(2.6, turn.zoom)); wake(); };
    canvas.style.touchAction = 'none'; canvas.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; gap = 0; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy); if (pts.size > 1) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) turn.zoom *= d / gap; gap = d; } else { turn.a -= dx * 0.005; turn.e += dy * 0.003; } clampTurn(); });
    const ray = new T.Raycaster(), box = new T.Box3(), hit = new T.Vector3(), SPOTS = { tank: [[-12, -4.6, 17.5], [4, -0.6, 21.6]], pump: [[-10.5, 0, -3.8], [8.5, 6.8, 8.4]], ...Object.fromEntries(['shop', 'diner', 'bistro'].map(id => { const [x, z, w, d] = PUMPY[id]; return [id, [[x - w / 2, 0, z - d / 2], [x + w / 2, 4.4, z + d / 2]]]; })) };
    const up = e => { if (!pts.delete(e.pointerId) || moved > 8 || e.type !== 'pointerup' || !o.onPick) return; const r = canvas.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); let best = null, d = 1e9; for (const id in SPOTS) { box.min.set(...SPOTS[id][0]); box.max.set(...SPOTS[id][1]); if (ray.ray.intersectBox(box, hit)) { const q = hit.distanceTo(cam.position); if (q < d) { d = q; best = id; } } } if (best) o.onPick(best); };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('wheel', e => { e.preventDefault(); turn.zoom *= e.deltaY < 0 ? 1.1 : 0.9; clampTurn(); }, { passive: false });
    canvas.addEventListener('keydown', e => { const k = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08] }[e.key]; if (k) { turn.a += k[0]; turn.e += k[1]; e.preventDefault(); } else if (e.key === '+') turn.zoom *= 1.15; else if (e.key === '-') turn.zoom /= 1.15; else return; clampTurn(); });
    const ro = new ResizeObserver(size); ro.observe(host); const seen = () => { if (!document.hidden) wake(); }; document.addEventListener('visibilitychange', seen); setLevel(0.02); size(); aim(true);

    return {
        gl, scene, cars, people, parts, VIEWS, get level() { return level; }, get target() { return want; }, get tanker() { return tanker; },
        // s = { city: { name, kind, price }, fill 0–1, shop, diner, bistro, own: [auta firmy] }
        show(s, fast) {
            const other = cityName !== s.city.name || board.userData.price !== s.city.price; if (other) { const same = cityName === s.city.name; cityName = undefined; own = s.own || []; setCity(s.city); if (!same) { fillCars(); fast = true; } } else own = s.own || [];
            for (const id of ['shop', 'diner', 'bistro']) setHouse(id, !!s[id], fast); people.forEach(p => { p.mesh.visible = !p.need || !!s[p.need]; }); want = Math.max(0.02, s.fill); if (fast || calm) setLevel(want); people.forEach(pose); shadow = 3; wake();
        },
        fuelTruck, look(n, snap) { if (!VIEWS[n]) n = 'all'; if (n !== view) { view = n; turn = { a: 0, e: 0, zoom: 1 }; } if (snap) aim(true); wake(); },
        at(n, [x, y, z]) { tv.set(x, y, z).project(cam); return [(tv.x + 1) / 2 * W, (1 - tv.y) / 2 * HH, tv.z < 1]; },
        inset(q) { inset = { left: 0, bottom: 0, top: 0, ...q }; wake(); },
        step, // posune čas bez kreslení
        frame(sec = 0) { for (let i = 0; i < sec * 30; i++) step(1 / 30); people.forEach(pose); aim(true); gl.shadowMap.needsUpdate = true; draw(); }, // jeden snímek do obrázku
        dispose() { cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', seen); scene.traverse(q => { if (q.geometry) q.geometry.dispose(); }); geos.forEach(g => Object.values(g).forEach(x => x.dispose())); pics.forEach(m => { m.map.dispose(); m.dispose(); }); gl.dispose(); gl.forceContextLoss(); canvas.remove(); }
    };
}
