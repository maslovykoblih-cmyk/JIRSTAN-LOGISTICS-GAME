// ============================================================
// UDÁLOSTI NA CESTĚ VE 3D
// Malá scéna do okna, když řidič zavolá: silnice, krajina a auto, které opravdu jede (model, barva i návěs hráče).
// Osm událostí = osm rekvizit v ROAD_SETS. Krajina, obloha, déšť a sníh jsou společné.
// Potřebuje: base3d.js (stavebnice, BASE_BUILD.truck), models3d.js, navesy3d.js, tahace3d.js, dodavky3d.js, traffic3d.js (getBaseRig), floors3d.js (lidé).
// Stav hry nečte ani nemění, všechno dostává přes show().
// Auto míří na +x a jede v pruhu z 1.85, předek stojí na x 0. Divák je na straně +z.
// ============================================================

const ROAD_LANE = 1.85;
const ROAD_POSES = {
    palec: t => ({ rz: -1.35 + Math.sin(t * 1.5) * 0.09, la: 0.1, hy: -0.6 + Math.sin(t * 0.7) * 0.25 }),
    mava: t => ({ rz: -2.3 + Math.sin(t * 5) * 0.32, la: 0.1, hy: -0.55 }),
    stuj: t => ({ ra: -1.5 + Math.sin(t * 1.1) * 0.04, la: -0.15, hy: Math.sin(t * 0.5) * 0.15 }),
    balik: t => ({ la: -1.15, ra: -1.15, hy: Math.sin(t * 0.6) * 0.25 }),
    klek: t => ({ ra: -1.35 + Math.sin(t * 2.4) * 0.28, la: -1.2, up: 0.22, hx: 0.15, prop: 11, low: 1 })
};

// Co na které události stojí. k = stavebnice, who = přidá člověka [vzhled, co dělá, x, z, natočení].
// cam = odkud se kouká, at = kam, side = kolik auto stojí stranou od pruhu
// Pro další scény (udalosti-dalsi3d.js): tick(W, čas, odjezd, klid, dt) = pohyb, clear [x od, x do, z do] = místo bez stromů,
// open [x od, x do] = svodidla a patníky vynechat, mist = mlha
const ROAD_SETS = {
    uzavirka: { cam: [15.6, 5, 14.5], at: [3, 1.5, 0.6], build(W) {
        W.barrier = W.make(k => { for (const x of [-1.5, 1.5]) { k.box('solid', '#2a3042', 0.16, 0.1, 1.3, x, 0, 0).box('solid', '#dfe5f0', 0.1, 1.5, 0.1, x, 0, 0); k.cyl('neon', '#ffb020', 0.16, 0.16, 0.12, x, 1.5, 0, 14); } for (const y of [0.55, 1.05]) W.stripes(k, 3.6, 0.32, 0.07, 0, y, 0); });
        W.barrier.position.set(7.4, 0, ROAD_LANE); W.barrier.rotation.y = Math.PI / 2;
        W.make(k => { for (const [x, z] of [[4.2, 3.95], [5.5, 3.95], [9.2, -0.1], [10.8, 0.1], [12.4, 0.2]]) W.cone(k, x, z); k.at(9.4, 0, -11.5, -0.5); BASE_BUILD.digger(k); k.at(); k.rock('solid', '#8b6a50', 1.9, 1.4, 5.8, 0, -8.6, 9).rock('solid', '#9b7a5e', 1.2, 0.9, 7.3, 0, -7.8, 9); });
        W.sign(3, -6.6, 'OBJÍŽĎKA', '#ff9d1e', '#1f1547', 3.4, 1.05, true); W.who(roomLook('short', 1, 0, '#ff8f3a', '#2f3d66', { vest: '#dfff4f', helmet: '#ffc21a' }), 'mava', 4.6, 1.4, 0).to = [4.9, 5.1];
    } },
    kontrola: { cam: [14.4, 4.3, 14.8], at: [2.6, 1.4, 1.4], side: 1.6, build(W) {
        W.car('police', 6.6, 4.5, 0); W.beacon([6.4, 1.75, 4.5]);
        W.who(roomLook('short', 2, 0, '#1d2f66', '#141c38', { cap: '#1d2f66', badge: 1 }), 'stuj', 2.5, 3.2, -1.2).to = [2.9, 5.7]; W.me = W.who(W.look, 'hold', 1.15, 4.4, 1.5); W.who(roomLook('bun', 1, 1, '#1d2f66', '#141c38', { cap: '#1d2f66', badge: 1 }), 'look', 3.7, 5.5, -0.5);
        W.kit = W.make(k => { k.at(2.6, 1.1, 3.86, -1.2); k.cyl('solid', '#ffffff', 0.03, 0.03, 0.36, 0.28, -0.06, 0.55, 8); k.tube('solid', '#e23a3a', 0.19, 0.04, 0.28, 0.46, 0.55, 'z', 18).tube('lit', '#ffffff', 0.12, 0.05, 0.28, 0.46, 0.55, 'z', 18); k.at(); });
    } },
    pneumatika: { cam: [-11.5, 3.7, 15.5], at: [-3, 1.25, 2.4], side: 2.1, rear: true, tilt: 0.022, build(W) {
        const w = W.wheel, z = ROAD_LANE + 2.1 + 1.3; W.me = W.who(W.look, 'klek', w + 0.15, z + 0.75, Math.PI);
        W.kit = W.make(k => { k.tube('solid', '#1b1d24', 0.5, 0.3, w - 1.5, 0.17, z + 0.95, 'y', 26).tube('solid', '#c9d1de', 0.27, 0.32, w - 1.5, 0.17, z + 0.95, 'y', 18).tube('solid', '#5d6680', 0.1, 0.34, w - 1.5, 0.17, z + 0.95, 'y', 12);
            k.box('solid', '#d8412f', 0.85, 0.34, 0.42, w + 1.6, 0, z + 0.8).box('solid', '#aab4c8', 0.5, 0.05, 0.06, w + 1.6, 0.42, z + 0.8).box('solid', '#aab4c8', 0.05, 0.1, 0.06, w + 1.37, 0.33, z + 0.8).box('solid', '#aab4c8', 0.05, 0.1, 0.06, w + 1.83, 0.33, z + 0.8);
            k.box('solid', '#ffc21a', 0.55, 0.12, 0.4, w - 0.55, 0, z - 0.15).box('solid', '#2a3042', 0.12, 0.42, 0.12, w - 0.55, 0.1, z - 0.15); }); W.triangle(Math.max(W.tail - 2.4, w - 4.6), z + 0.5);
    } },
    stopar: { cam: [13.6, 3.9, 14.6], at: [2.4, 1.6, 1.8], side: 0.5, build(W) {
        W.man = W.who(roomLook('short', 2, 1, '#4d5676', '#3a4160', { shirt: '#ffffff', tie: '#d8412f', glasses: 1 }), 'palec', 4.9, 4.7, 0.15);
        W.bag = W.make(k => { k.box('solid', '#7a4a26', 0.75, 0.5, 0.22, 0, 0, 0).box('solid', '#c79a55', 0.77, 0.06, 0.24, 0, 0.3, 0).box('solid', '#3a2a20', 0.24, 0.05, 0.05, 0, 0.58, 0); }); W.bag.position.set(5.95, 0, 5.3); W.bag.rotation.y = 0.4;
        W.sign(9, 5.5, 'PRAHA 60', '#2466c9', '#ffffff', 2.5, 0.75); W.make(k => { k.box('solid', '#c9cfdd', 0.1, 2.3, 0.1, 7.6, 0, -6.4); k.box('solid', '#b9824e', 2.6, 0.1, 0.6, 5, 0.5, -7.3).box('solid', '#b9824e', 2.6, 0.5, 0.08, 5, 0.75, -7.6); for (const x of [-1, 1]) k.box('solid', '#2a3042', 0.1, 0.5, 0.5, 5 + x, 0, -7.3); });
    } },
    hory: { cam: [13.8, 4.4, 15.4], at: [3.6, 2.6, 0], peaks: true, build(W) {
        W.trail(); W.make(k => { for (const [x, z, r] of [[4.9, -6.2, 0.55], [12.6, -6.4, 0.8], [5.2, -8.4, 0.4], [9.6, -7.4, 0.42], [12, -4.9, 0.4], [8, -5.6, 0.25], [10, -11, 0.5]]) k.add('solid', r > 0.5 ? '#8a90a6' : '#a3a9bb', new k.T.DodecahedronGeometry(r, 0), x, r * 0.5, z, x, z, 0); });
        W.sign(5.6, 5.1, 'PRŮSMYK', '#2f9e5f', '#ffffff', 2.4, 0.75, true); 
    } },
    celnice: { cam: [14.8, 4.6, 16.4], at: [3.4, 2.5, 0.4], build(W) {
        W.make(k => { k.box('solid', '#eef1f7', 2.6, 2.7, 2.2, 5.9, 0, -0.95 - 0.4).box('solid', '#24407f', 2.64, 0.7, 2.24, 5.9, 0, -1.35).box('glass', '#7fb6e6', 1.9, 1, 0.08, 5.9, 1.15, -0.22).box('glass', '#7fb6e6', 0.08, 1, 1.5, 7.23, 1.15, -1.35).box('lit', '#ffe6b0', 0.05, 0.1, 1.4, 7.25, 2.35, -1.35);
            for (const [x, z] of [[4.2, -6.4], [9.4, -6.4], [4.2, -0.2], [9.4, -0.2]]) k.box('solid', '#dfe5f0', 0.3, 5.2, 0.3, x, 0, z); k.box('solid', '#f2f4f9', 6.8, 0.3, 11, 6.8, 5, -1.9).box('solid', '#24407f', 6.9, 1, 11.1, 6.8, 5.3, -1.9).box('neon', '#ffc21a', 6.94, 0.1, 11.14, 6.8, 5.28, -1.9).box('lit', '#fff3d9', 4.6, 0.05, 0.8, 6.8, 4.98, 1.4);
            k.box('solid', '#ffc21a', 0.42, 1.1, 0.42, 3.6, 0, 0.12).box('solid', '#2a3042', 0.46, 0.2, 0.46, 3.6, 1.1, 0.12);
            for (const [x, z, y] of [[1.1, 4.6, 0], [1.9, 4.9, 0], [1.4, 4.7, 0.62]]) k.box('solid', '#d2a873', 0.72, 0.6, 0.6, x, y, z).box('solid', '#e9dcc0', 0.74, 0.62, 0.12, x, y, z); });
        W.hang(W.text('HRANICE', 5, 0.86, '', '#ffffff', 0.9), 6.8, 5.82, 3.68); W.hang(W.text('CELNÍ KONTROLA', 6, 0.7, '', '#ffc21a', 0.84), 10.27, 5.82, -0.6, Math.PI / 2);
        W.arm = W.make(k => { W.stripes(k, 4.2, 0.17, 0.12, 2.1, -0.08, 0); }); W.arm.position.set(3.6, 1.2, 0.16); W.arm.rotation.y = -Math.PI / 2;
        W.who(roomLook('short', 0, 0, '#2f7a55', '#22332c', { cap: '#2f7a55', badge: 1 }), 'hold', 2.6, 4.5, -1.3); W.me = W.who(W.look, 'look', 0.9, 3.6, 0.9);
    } },
    kolega: { cam: [12.4, 4.8, 17.4], at: [4.6, 1.6, 1.4], side: 0, build(W) {
        W.other({ type: 'solo', model: 'Iveco Eurocargo', color: 'blue', trailer: '' }, 15.6, 4.7); W.who(roomLook('curly', 4, 0, '#3aa7a0', '#2a3350'), 'mava', 4.6, 4.7, 0);
        W.make(k => { W.soft(k, 'solid', '#d8412f', 0.42, 0.56, 0.24, 0.05, 5.45, 0.28, 5); k.box('solid', '#a82f22', 0.24, 0.06, 0.06, 5.45, 0.6, 5).cyl('solid', '#1b1d24', 0.05, 0.05, 0.1, 5.6, 0.55, 5, 10); }); W.triangle(2.6, 5);
    } },
    balik: { cam: [14.4, 4.7, 15], at: [2.6, 1.9, 1], build(W) {
        W.make(k => { k.box('solid', '#8b92a6', 17, 0.05, 11, 3, 0, -10); for (const x of [-1.5, 6.5]) k.box('solid', '#dfe5f0', 0.4, 4.4, 0.4, x, 0, -8.2); k.box('solid', '#f2f4f9', 12.5, 0.45, 6, 2.5, 4.4, -8.2).box('solid', '#1c2f63', 12.6, 0.5, 6.1, 2.5, 4.8, -8.2).box('neon', '#ff8126', 12.62, 0.1, 6.12, 2.5, 4.75, -8.2).box('lit', '#fff3d9', 9, 0.05, 1, 2.5, 4.36, -8.2);
            for (const x of [0.4, 4.6]) { k.box('solid', '#c9cfdd', 2, 0.15, 1.2, x, 0, -8.2); W.soft(k, 'solid', '#ff8126', 0.8, 1.7, 0.55, 0.08, x, 1, -8.2); k.box('glass', '#22346e', 0.55, 0.4, 0.05, x, 1.2, -7.9).box('solid', '#1b1d24', 0.1, 0.5, 0.12, x + 0.48, 0.7, -8.1); }
            k.box('solid', '#f3e6cc', 9, 3, 3, 4, 0, -14).box('solid', '#cf3527', 9.3, 0.4, 3.3, 4, 3, -14).box('lit', '#ffe6b0', 6.5, 1.5, 0.06, 4, 0.7, -12.48); });
        W.hang(W.text('BENZÍNKA', 4.6, 0.46, '', '#ffc21a', 0.86), 2.5, 5.06, -5.13);
        W.who(roomLook('bun', 5, 1, '#b36ad0', '#5b4a7a', { glasses: 1 }), 'balik', 3.6, 4.6, -1.15); W.box = W.make(k => { k.box('solid', '#d2a873', 0.62, 0.46, 0.5, 0, 0, 0).box('solid', '#e0406a', 0.1, 0.48, 0.52, 0, -0.005, 0).box('solid', '#e0406a', 0.64, 0.48, 0.09, 0, -0.005, 0).box('solid', '#e0406a', 0.26, 0.1, 0.12, 0, 0.47, 0); }); W.box.position.set(3.02, 0.94, 4.86); W.box.rotation.y = -1.15;
        W.me = W.who(W.look, 'look', 1.3, 4.3, 1.4);
    } }
};

function createEvent3d(T, host, o = {}) {
    const calm = !!o.calm, phone = !!o.phone, soft = window.TRUCK_KIT.soft;
    const canvas = document.createElement('canvas'); canvas.setAttribute('role', 'img'); host.append(canvas);
    const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!o.keep });
    const warm = createWarmUp(gl); gl.shadowMap.enabled = getQuality() !== 'nizka'; gl.shadowMap.type = T.PCFSoftShadowMap; gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.08;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(27, 1, 0.5, 260); scene.fog = new T.Fog('#ffffff', 40, 170);
    { const s = new T.Scene(), pm = new T.PMREMGenerator(gl), add = (c, p, w, h, d, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.material.color.multiplyScalar(p); m.position.set(x, y, z); s.add(m); };
      add('#8ea6cc', 1, 40, 20, 40, 0, 8, 0); add('#ffffff', 4, 24, 0.2, 14, 0, 16, 0); add('#ffe6c8', 2, 24, 6, 0.2, 0, 6, 18); scene.environment = pm.fromScene(s, 0.03).texture; pm.dispose(); s.traverse(q => { if (q.geometry) { q.geometry.dispose(); q.material.dispose(); } }); }
    const sun = new T.DirectionalLight('#fff0d6', 2.4), sky = new T.HemisphereLight('#f4f8ff', '#8b8494', 0.5), lamp = new T.SpotLight('#ffe9b8', 0, 34, 0.5, 0.7, 1.2), blue = new T.PointLight('#3f7bff', 0, 16, 1.4);
    sun.castShadow = true; sun.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.05; sun.shadow.radius = 4; Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 16, bottom: -16, near: 2, far: 80 });
    scene.add(sun, sun.target, sky, lamp, lamp.target, blue);
    const std = q => new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.02, envMapIntensity: 0.55, ...q }), basic = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    const M = { solid: std(), glass: std({ roughness: 0.08, metalness: 0.45, envMapIntensity: 1.3 }), lit: basic, neon: basic, far: std({ envMapIntensity: 0.3, roughness: 1 }) }, CAR = { solid: std({ roughness: 0.36, envMapIntensity: 0.95 }), glass: M.glass, lit: basic, neon: basic }, skin = std({ roughness: 0.8 });
    const wipe = g => { g.traverse(q => { if (q.geometry && !q.geometry.keep) q.geometry.dispose(); if (q.isSkinnedMesh) q.skeleton.dispose(); }); g.clear(); };
    const meshes = (geo, mats = M) => { const g = new T.Group(); for (const n in geo) { const m = new T.Mesh(geo[n], mats[n] || mats.solid); m.castShadow = !/^(lit|neon|far)$/.test(n); m.receiveShadow = !/^(lit|neon)$/.test(n); g.add(m); } return g; };
    const world = new T.Group(), truck = new T.Group(), people = []; scene.add(world, truck);
    const make = (f, to = world, mats) => { const k = new BaseKit(T); f(k); const g = meshes(k.geometry(), mats); to.add(g); return g; }, pics = new Map(), geos = new Map();
    function text(s, w, h, bg, fg, size = 0.66) {
        const id = [s, bg, fg, w, h].join('|'); if (!pics.has(id)) { const c = document.createElement('canvas'), A = c.width = 1024, Q = c.height = Math.max(32, Math.round(1024 * h / w)), x = c.getContext('2d'); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, A, Q); } x.fillStyle = fg; x.font = `700 ${Math.round(Q * size)}px Cedule, Barlow, Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, A / 2, Q * 0.54, A * 0.92); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; pics.set(id, new T.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.6 })); }
        return new T.Mesh(new T.PlaneGeometry(w, h), pics.get(id));
    }
    const hang = (m, x, y, z, ry = 0, to = world) => { m.position.set(x, y, z); m.rotation.y = ry; to.add(m); return m; };

    // --- Díly, ze kterých se skládají události ---
    const W = { make, text, hang, soft,
        stripes(k, w, h, d, x, y, z, n = Math.round(w / 0.42)) { for (let i = 0; i < n; i++) k.box('solid', i % 2 ? '#f7f8fb' : '#e23a3a', w / n, h, d, x - w / 2 + (i + 0.5) * w / n, y, z); },
        cone(k, x, z) { k.box('solid', '#e8601c', 0.5, 0.06, 0.5, x, 0, z).add('solid', '#ff7a2a', new T.CylinderGeometry(0.05, 0.2, 0.72, 18), x, 0.42, z).add('solid', '#ffffff', new T.CylinderGeometry(0.106, 0.146, 0.19, 18), x, 0.44, z); },
        // Cedule na sloupku, natočená k divákovi. arrow = šipka doprava
        sign(x, z, s, bg, fg, w, h, arrow) { const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = 0.55; world.add(g); make(k => { for (const q of [-0.32, 0.32]) k.box('solid', '#aab4c8', 0.08, 2.3, 0.08, q * w, 0, -0.06); soft(k, 'solid', '#ffffff', w + 0.14, h + 0.14, 0.07, 0.03, 0, 2.1, 0); soft(k, 'solid', bg, w, h, 0.09, 0.03, 0, 2.1, 0); if (arrow) k.box('solid', fg, 0.3, 0.09, 0.03, w / 2 - 0.36, 2.055, 0.045).box('solid', fg, 0.2, 0.08, 0.03, w / 2 - 0.27, 2.11, 0.045, 0, 0, -0.75).box('solid', fg, 0.2, 0.08, 0.03, w / 2 - 0.27, 2.01, 0.045, 0, 0, 0.75); }, g); hang(text(s, w - (arrow ? 0.7 : 0.16), h * 0.72, '', fg, 0.72), arrow ? -0.24 : 0, 2.1, 0.056, 0, g); return g; },
        triangle(x, z, s = 1) { const g = make(k => { const tri = (c, r, d, y) => k.add(c === '#ffffff' ? 'solid' : 'neon', c, new T.CylinderGeometry(r, r, d, 3), 0, y, 0, -Math.PI / 2, 0, 0); tri('#ff3b30', 0.54, 0.05, 0.34); tri('#ffffff', 0.31, 0.07, 0.34); k.box('solid', '#2a3042', 0.7, 0.06, 0.3, 0, 0, 0); }); g.position.set(x, 0, z); g.rotation.y = W.rear ? -0.5 : 0.6; g.scale.setScalar(s); return g; },
        car(kind, x, z, ry) { const color = kind === 'police' ? '#f4f6fa' : kind; const g = make(k => {
            const side = (n, c, pts, w, b) => { const s = new T.Shape(pts.map(p => new T.Vector2(...p))), q = new T.ExtrudeGeometry(s, { depth: w - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 3 }); q.translate(0, 0, -w / 2 + b); k.add(n, c, q, 0, 0, 0); };
            side('solid', color, [[-2.05, 0.36], [2.05, 0.36], [2.12, 0.62], [1.95, 0.84], [0.95, 0.96], [-2, 0.98], [-2.12, 0.7]], 1.84, 0.07); side('glass', '#22324f', [[-1.75, 0.98], [0.9, 0.96], [0.2, 1.44], [-1.2, 1.46]], 1.62, 0.05); k.box('solid', color, 1.25, 0.06, 1.44, -0.5, 1.49, 0);
            for (const s of [-1, 1]) { for (const q of [-1.3, 1.3]) k.tube('solid', '#15171f', 0.36, 0.24, q, 0.36, s * 0.84, 'z', 20).tube('solid', '#c9d1de', 0.21, 0.27, q, 0.36, s * 0.84, 'z', 16); k.box('solid', color, 0.16, 0.13, 0.2, 0.62, 1, s * 0.98).box('solid', '#c3cad9', 0.02, 0.5, 0.02, -0.35, 0.42, s * 0.925).box('lit', '#fff6da', 0.08, 0.13, 0.42, 2.1, 0.62, s * 0.62).box('neon', '#e0303f', 0.08, 0.14, 0.4, -2.12, 0.7, s * 0.62); }
            if (kind === 'police') { k.box('solid', '#1f56c4', 3.9, 0.24, 1.9, -0.05, 0.56, 0).box('solid', '#dfff4f', 3.9, 0.07, 1.91, -0.05, 0.8, 0).box('solid', '#1f2a44', 0.34, 0.1, 1.2, -0.4, 1.54, 0).box('neon', '#4f8dff', 0.3, 0.16, 0.5, -0.4, 1.6, 0.34).box('neon', '#4f8dff', 0.3, 0.16, 0.5, -0.4, 1.6, -0.34); } }, world, CAR);
            g.position.set(x, 0, z); g.rotation.y = ry; if (kind === 'police') for (const s of [-1, 1]) { hang(text('POLICIE', 1.5, 0.25, '', '#ffffff', 0.9), 0, 0.685, s * 0.957, s > 0 ? 0 : Math.PI, g); } return g; },
        beacon(p) { W.flash = [0, 1].map(i => make(k => k.box('neon', '#d9e8ff', 0.36, 0.2, 0.54, 0, 0, 0))); W.flash.forEach((m, i) => m.position.set(p[0] - 0.2, 1.58, p[2] + (i ? 0.34 : -0.34))); blue.position.set(p[0], 2.3, p[2]); },
        other(v, x, z) { const g = truckOf(v); g.position.set(x - getBaseRig(v).front, 0, z); g.rotation.y = Math.PI / 2; world.add(g); W.hazard = make(k => { for (const s of [-1, 1]) k.box('neon', '#ffb020', 0.12, 0.2, 0.3, 0, 0, s * 1.05); }); W.hazard.position.set(x - getBaseRig(v).front + getBaseRig(v).rear - 0.05, 0.95, z); return g; },
        who(look, act, x, z, a) { const p = roomPerson(T, look, skin), q = { act, x, z, a, B: p.bones, mesh: p.mesh, i: people.length * 1.7 }; p.mesh.castShadow = p.mesh.receiveShadow = true; p.mesh.scale.setScalar(0.92); world.add(p.mesh); people.push(q); return q; },
        trail() { const g = new T.PlaneGeometry(1, 1, 24, 1), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const t = a.getX(i) + 0.5, s = a.getY(i) * (5.4 - t * 1.6); const bend = Math.sin(t * 5.4) * 5 * t; a.setXYZ(i, 8.6 + bend - t * 5 + s, 0.015, -3.9 - t * 40); } g.setIndex(g.index.array.length ? [...g.index.array] : null); g.computeVertexNormals(); const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: W.snow ? '#cfd6e2' : '#b79f7f', roughness: 1, side: T.DoubleSide })); m.receiveShadow = true; world.add(m); }
    };

    // --- Auto hráče ---
    function truckOf(v, sign) {
        const id = [v.type, v.model, v.color, v.trailer].join('|'); if (!geos.has(id)) { const k = new BaseKit(T); BASE_BUILD.truck(k, v, 'cab'); if (v.trailer) BASE_BUILD.truck(k, v, 'trailer'); const q = k.geometry(); for (const n in q) q[n].keep = true; geos.set(id, q); }
        const g = meshes(geos.get(id), CAR), p = getTruckPlate(v), side = (s, w, h, x, y, z, bg) => { for (const q of [-1, 1]) { const m = text(s, w, h, bg, '#ffc21a'); m.position.set(q * x, y, z); m.rotation.y = q * Math.PI / 2; g.add(m); } };
        if (p) hang(text(p.text, p.w, p.h, p.bg, p.fg), 0, p.y, p.z, 0, g); const ts = v.trailer && getTrailerSign(v.trailer); if (ts) side(ts.text, ts.w, ts.h, ts.x, ts.y, ts.z, ''); if (sign && v.type === 'solo') side(sign, 4.8, 0.72, 1.29, 2.7, -1.4, '#1c2f63'); if (sign && v.type === 'van') side(sign, 2.3, 0.42, 1.045, 1.82, -0.95, '#1c2f63'); return g;
    }

    // --- Krajina podle roku, hodiny a počasí ---
    const rnd = s => { let a = s; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }, mix = (a, b, t) => '#' + new T.Color(a).lerp(new T.Color(b), t).getHexString();
    let drops = null, wind = [0, 0], skyMap = null, now = null, time = 0, ride = 1, leave = -1, gone = false;
    function land(e, q) {
        const r = rnd(11), snow = q.weather === 'snow' || q.season === 'winter', wet = q.weather === 'rain' || q.weather === 'storm', n = q.night, L = { spring: ['#79bd68', '#6cb163', '#f4a9cb'], summer: ['#6fb35c', '#4f9a55', '#7cbf66'], autumn: ['#b6b05f', '#cf7a2c', '#e8a93c'], winter: ['#e9eef6', '#7d9a94', '#a3bdbe'] }[q.season] || ['#6fb35c', '#4f9a55', '#7cbf66'], grass = snow ? '#e6ecf5' : L[0];
        const day = wet ? ['#6d7f9f', '#c3cddd'] : q.weather === 'snow' ? ['#93a7c8', '#e6ecf5'] : ['#4f9be8', '#d8eefc'], dusk = wet || q.weather === 'snow' ? ['#4d5180', '#b9a9b4'] : ['#4b4a90', '#ffb27e'], dark = ['#0d1230', '#37417c'], clean = i => n < 0.5 ? mix(day[i], dusk[i], n * 2) : mix(dusk[i], dark[i], n * 2 - 1), pick = i => e.mist ? mix(clean(i), n > 0.6 ? '#3a4468' : n > 0.2 ? '#c9b7bd' : '#dde4ec', 0.86) : clean(i), off = x => e.open && x > e.open[0] && x < e.open[1], bare = (x, z) => e.clear && x > e.clear[0] && x < e.clear[1] && z > e.clear[2];
        const c = document.createElement('canvas'); c.width = 8; c.height = 256; const x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, pick(0)); gr.addColorStop(0.62, pick(1)); x.fillStyle = gr; x.fillRect(0, 0, 8, 256); if (skyMap) skyMap.dispose(); skyMap = new T.CanvasTexture(c); skyMap.colorSpace = T.SRGBColorSpace; scene.background = skyMap; scene.fog.color.set(pick(1)); scene.fog.near = wet || q.weather === 'snow' ? 26 : 45; scene.fog.far = wet || q.weather === 'snow' ? 110 : 190; if (e.mist) { scene.fog.near = 12; scene.fog.far = 48; }
        sun.color.set(n < 0.5 ? mix('#fff0d6', '#ffb070', n * 2) : mix('#ffb070', '#93a8ff', n * 2 - 1)); sun.intensity = (wet || q.weather === 'snow' ? 1.3 : 2.5) * (1 - n * 0.72); sky.intensity = 0.5 - n * 0.2; sky.color.set(n > 0.5 ? '#8ea2f2' : '#f4f8ff'); for (const m of [M.solid, M.far]) m.envMapIntensity = 0.5 - n * 0.33; CAR.solid.envMapIntensity = 0.95 - n * 0.55; M.glass.envMapIntensity = 1.3 - n * 0.7; skin.envMapIntensity = 0.55 - n * 0.3; lamp.intensity = n > 0.3 ? 60 * n : 0;
        const side = e.rear ? -1 : 1; sun.position.set(12 * side, 20 - n * 6, 19); sun.target.position.set(0, 0, 0);
        const plane = (col, w, d, px, py, pz, rough = 0.95) => { const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshStandardMaterial({ color: col, roughness: rough, envMapIntensity: 0.35 - n * 0.2 })); m.rotation.x = -Math.PI / 2; m.position.set(px, py, pz); m.receiveShadow = true; world.add(m); };
        plane(grass, 420, 260, 0, -0.06, -40); plane(snow ? '#8f98ad' : wet ? '#4a526b' : '#5f6884', 420, 11.2, 0, -0.02, 1.1, wet ? 0.35 : 0.95);
        make(k => {
            for (const z of [-3.75, 3.75]) k.box('solid', '#f4f6fb', 160, 0.012, 0.14, 0, -0.015, z); for (let i = -20; i < 20; i++) k.box('solid', '#f4f6fb', 2.2, 0.012, 0.15, i * 4.4, -0.015, 0);
            for (let i = -16; i < 17; i++) if ((!e.peaks || i < 2) && !off(i * 3.2)) k.box('solid', '#c3cad9', 0.09, 0.75, 0.12, i * 3.2, 0, -5.2); if (e.open) for (const [a, b] of [[-52, e.open[0]], [e.open[1], 52]]) k.box('solid', '#dfe5f0', b - a, 0.3, 0.08, (a + b) / 2, 0.5, -5.12); else k.box('solid', '#dfe5f0', e.peaks ? 54 : 104, 0.3, 0.08, e.peaks ? -23.5 : 0, 0.5, -5.12);
            const hill = (hx, hz, a, h, d, col) => { const g = new T.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(a, h, d); k.add('far', col, g, hx, -0.4, hz); };
            const far = snow ? '#d3dcea' : mix(grass, '#7fa7c9', 0.45), mid = snow ? '#dde5f0' : mix(grass, '#3f8a57', 0.35); for (const [hx, hz, a, h, d] of [[-70, -95, 46, 15, 20], [-18, -105, 40, 12, 20], [34, -100, 48, 16, 22], [88, -92, 40, 12, 20]]) hill(hx, hz, a, h, d, far); for (const [hx, hz, a, h, d] of [[-46, -56, 30, 7.5, 16], [10, -66, 34, 6.5, 16], [58, -52, 28, 8, 15]]) if (!e.peaks || hx < 0) hill(hx, hz, a, h, d, mid);
            if (e.peaks) for (const [hx, hz, a, h, s] of [[-10, -60, 17, 21, 1], [9, -66, 21, 30, 2], [30, -62, 18, 23, 3], [-32, -70, 17, 18, 4]]) { const col = mix('#7d88ab', '#aab6d0', s * 0.12), g = new T.ConeGeometry(a, h, 7, 1), cap = new T.ConeGeometry(a * 0.36, h * 0.36, 7, 1); g.rotateY(s); cap.rotateY(s); k.add('far', col, g, hx, h / 2 - 1, hz); k.add('far', '#ffffff', cap, hx, h - 1 - h * 0.18 + 0.05, hz); }
            const tree = (tx, tz, s) => { const leaf = L[r() < 0.62 ? 1 : 2], pine = e.peaks || r() < 0.25; if (pine) { k.cyl('solid', '#6b4b34', 0.16 * s, 0.22 * s, 0.9 * s, tx, 0, tz, 8); for (const [rr, h, up] of [[1.2, 1.9, 0.6], [0.95, 1.7, 1.7], [0.65, 1.5, 2.7]]) k.rock('solid', snow && up > 1 ? '#dfe8f2' : up > 2 ? '#4a9a6e' : '#3a825e', rr * s, h * s, tx, up * s, tz, 9); return; }
                k.cyl('solid', '#6b4b34', 0.17 * s, 0.25 * s, 1.3 * s, tx, 0, tz, 8); for (const [bx, by, bz, br, c2] of [[0, 2.1, 0, 1.2, leaf], [0.5, 2.9, -0.15, 0.85, snow ? '#f2f6fb' : mix(leaf, '#d8f06a', 0.3)], [-0.55, 2.7, 0.2, 0.72, mix(leaf, '#1f5a3c', 0.12)]]) k.add('solid', c2, new T.IcosahedronGeometry(br * s, 2), tx + bx * s, by * s, tz + bz * s); };
            for (let i = 0; i < 30; i++) { const tx = -44 + i * 3.4 + r() * 2.4, tz = -9 - r() * 26; if (e.balik && tx > -7 && tx < 13 && tz > -18 || q.id === 'uzavirka' && tx > 0 && tx < 14 && tz > -16 || e.peaks && tx > -3 && tx < 16 || bare(tx, tz)) continue; tree(tx, tz, 0.85 + r() * 0.65); }
            for (let i = 0; i < 26; i++) { const tx = -40 + r() * 80, tz = -7 - r() * 8; if (e.balik && tx > -7 && tx < 13 || e.peaks && tx > -1 || bare(tx, tz)) continue; k.add('solid', snow ? '#d5deea' : mix(grass, '#3f8a57', 0.25 + r() * 0.3), new T.IcosahedronGeometry(0.3 + r() * 0.35, 1), tx, 0.12, tz); if (q.season === 'spring' || q.season === 'summer') for (let j = 0; j < 3; j++) k.add('solid', ['#ff8fb4', '#ffd23d', '#ffffff'][j], new T.IcosahedronGeometry(0.09, 0), tx + r() * 1.6 - 0.8, 0.22, tz + r() * 1.2); }
            for (let i = -3; i < 6; i++) if (!off(i * 9 - 5)) k.box('solid', '#f7f8fb', 0.13, 0.85, 0.08, i * 9 - 5, 0, 7).box('neon', '#ff8126', 0.14, 0.14, 0.09, i * 9 - 5, 0.62, 7);
        });
        if (n < 0.75 && !e.mist) make(k => { const col = mix(wet ? '#c4cddd' : '#ffffff', pick(1), 0.15 + n * 0.5); for (const [cx, cy, cz, s] of [[-34, 25, -88, 1.2], [2, 31, -96, 1.5], [36, 24, -84, 1.1], [66, 32, -95, 1.4]]) for (const [bx, by, br] of [[0, 0, 3], [3.2, -0.4, 2.3], [-3.2, -0.5, 2.2], [1.4, 1.3, 2.2]]) { const g = new T.IcosahedronGeometry(br * s, 2); g.scale(1.25, 0.72, 0.8); k.add('neon', col, g, cx + bx * s, cy + by * s, cz); } });
        else if (!e.mist) { const g = new T.BufferGeometry(), p = []; for (let i = 0; i < 160; i++) p.push(-110 + r() * 220, 14 + r() * 60, -120); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); world.add(new T.Points(g, new T.PointsMaterial({ color: '#dfe6ff', size: 0.55, fog: false, toneMapped: false }))); make(k => k.add('neon', '#fff3cf', new T.SphereGeometry(3, 20, 14), -8, 33, -110)); }
        if (!e.mist) world.children[world.children.length - 1].traverse(m => { if (m.isMesh && m.material === basic) { m.material = basic.clone(); m.material.fog = false; } });
        drops = null; if (wet || q.weather === 'snow') { const N = wet ? 700 : 520, p = new Float32Array(N * (wet ? 6 : 3)), g = new T.BufferGeometry(); for (let i = 0; i < N; i++) { const dx = -18 + r() * 38, dy = r() * 14, dz = -14 + r() * 27; if (wet) p.set([dx, dy, dz, dx - 0.09, dy + 0.62, dz], i * 6); else p.set([dx, dy, dz], i * 3); } g.setAttribute('position', new T.BufferAttribute(p, 3)); drops = wet ? new T.LineSegments(g, new T.LineBasicMaterial({ color: '#dbe8ff', transparent: true, opacity: 0.5 })) : new T.Points(g, new T.PointsMaterial({ color: '#ffffff', size: 0.17, transparent: true, opacity: 0.95 })); drops.frustumCulled = false; world.add(drops); wind = wet ? [-2, -17] : [-0.7, -1.7]; }
    }

    // q = { id, v: { type, model, color, trailer }, look (vzhled řidiče), sign, night 0–1, weather, season }
    function show(q, arrive = true) {
        for (const k in W) if (!KEEP.has(k)) delete W[k]; wipe(world); wipe(truck); people.length = 0; const e = ROAD_SETS[q.id] || ROAD_SETS.uzavirka, v = { trailer: '', ...q.v }, rig = getBaseRig(v); now = { ...q, e, v, rig }; leave = -1; gone = false; W.rear = !!e.rear;
        const tow = v.type === 'semi', wheel = v.type === 'van' ? -1.7 : v.type === 'solo' ? -2.95 : v.trailer ? -5.4 : 2.85, shift = e.rear ? -(rig.front + rig.rear) / 2 - (v.trailer ? 1.2 : 0) : -rig.front;
        W.look = q.look || roomLook('short', 1, 0, '#b8403a'); W.snow = q.weather === 'snow' || q.season === 'winter'; W.wheel = wheel + shift; W.tail = rig.rear + shift;
        land({ ...e, balik: q.id === 'balik' }, { night: 0, weather: 'sun', season: 'summer', ...q }); e.build(W); if (!W.flash) blue.intensity = 0;
        const g = truckOf(v, q.sign); g.position.z = shift; truck.add(g); truck.rotation.set(0, Math.PI / 2, 0); if (e.tilt) g.rotation.z = -e.tilt; truck.position.set(0, 0, ROAD_LANE + (e.side || 0)); W.tow = tow;
        ride = calm || e.rear || !arrive ? 1 : 0; canvas.setAttribute('aria-label', q.label || 'Auto stojí u silnice'); size(); frame(0); wake();
    }
    // Odjezd po rozhodnutí. take = stopař nasedl
    function go(take) { if (!now || leave >= 0) return; ride = 1; if (take && W.man) { W.man.mesh.visible = false; W.bag.visible = false; } if (W.me) W.me.mesh.visible = false; if (W.kit) W.kit.visible = false; if (calm) { if (now.e.tick) leave = 1.3; return frame(0); } leave = 0; wake(); } // v klidu rovnou uvolněná silnice

    const ease = t => 1 - (1 - t) ** 3, ease2 = t => t * t * (3 - 2 * t);
    function pose(p) {
        const t = time + p.i * 3.1, g = { la: 0, ra: 0, lz: 0, rz: 0, hx: 0, hy: 0, up: 0, ...(ROAD_POSES[p.act] || ROOM_ACTS[p.act])(t) }, b = p.B;
        b[1].rotation.x = g.up + Math.sin(t * 1.4) * 0.008; b[2].rotation.set(g.hx, g.hy, 0); b[3].rotation.set(g.ra, 0, g.rz); b[4].rotation.set(g.la, 0, g.lz); for (const i of [5, 6]) b[i].rotation.x = g.legs ? g.legs[i - 5] : g.low ? (i === 5 ? -1.45 : 0.1) : 0; for (const i of [7, 8]) b[i].rotation.x = g.legs ? g.legs[i - 5] : g.low ? (i === 7 ? 1.45 : 1.5) : 0; for (let i = 9; i < 13; i++) b[i].scale.setScalar(g.prop === i ? 1 : 0.0001);
        const s = p.to && leave > 0 ? ease2(Math.min(1, leave / 0.8)) : 0; p.mesh.position.set(p.x + (s && (p.to[0] - p.x) * s), (p.y || 0) + (g.low ? -0.36 : 0), p.z + (s && (p.to[1] - p.z) * s)); p.mesh.rotation.y = p.a;
    }
    let W0 = 0, H0 = 0; const at = new T.Vector3();
    function size() { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; if (w !== W0 || h !== H0) { W0 = w; H0 = h; gl.setPixelRatio(o.ratio || getSharpness(phone ? 1.75 : 2)); gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } }
    function frame(dt) {
        if (!now) return; const e = now.e; time += dt; ride = Math.min(1, ride + dt / 1.7); if (leave >= 0) leave += dt;
        let near2 = 0; const go2 = Math.max(0, leave - 0.9), out = leave >= 0 ? go2 * go2 * 2.6 : 0; near2 = ease2(Math.min(1, out / 3.6)); truck.position.x = -(1 - ease(ride)) * 17 + out; truck.position.z = ROAD_LANE + (e.side || 0) * (1 - near2); truck.rotation.y = Math.PI / 2 + (e.side || 0) * 0.05 * Math.sin(Math.PI * near2); truck.position.y = ride < 1 || out ? Math.abs(Math.sin(time * 19)) * 0.012 : 0; if (out > 34 && !gone) { gone = true; truck.visible = false; } if (leave < 0) truck.visible = true;
        const open = leave >= 0 ? ease(Math.min(1, leave / 0.9)) : 0; if (W.arm) W.arm.rotation.set(0, -Math.PI / 2, open * 1.5); if (W.barrier) W.barrier.position.z = ROAD_LANE + open * 4.6;
        const f = Math.floor(time * 5) % 4; if (W.flash) { W.flash[0].visible = !calm && f === 0; W.flash[1].visible = !calm && f === 2; blue.intensity = (calm ? 6 : f === 0 || f === 2 ? 14 : 2) * (0.35 + (now.night || 0)); } if (W.hazard) W.hazard.visible = calm || Math.floor(time * 1.6) % 2 === 0;
        if (e.tick) e.tick(W, time, leave, calm, dt); people.forEach(pose); if (W.box) W.box.position.y = 0.94;
        if (drops && dt) { const p = drops.geometry.attributes.position, a = p.array, n = drops.isLineSegments ? 6 : 3; for (let i = 0; i < a.length; i += n) { const down = a[i + 1] + wind[1] * dt < 0; for (let j = 0; j < n; j += 3) { a[i + j] += wind[0] * dt; a[i + j + 1] += wind[1] * dt + (down ? 14 : 0); } if (a[i] < -18) for (let j = 0; j < n; j += 3) a[i + j] += 38; } p.needsUpdate = true; }
        lamp.position.set(truck.position.x + 0.2, 1.1, truck.position.z); lamp.target.position.set(truck.position.x + 14, 0.2, truck.position.z);
        const tall = Math.max(1, 1.62 / cam.aspect), s = calm ? 0 : Math.sin(time * 0.28) * 0.05, dx = e.cam[0] - e.at[0], dz = e.cam[2] - e.at[2], near = now.v.type === 'van' && now.id !== 'celnice' ? 0.84 : 1; at.set(...e.at); if (near < 1) at.y -= 0.15; cam.position.set(at.x + (dx * Math.cos(s) - dz * Math.sin(s)) * tall * near, at.y + (e.cam[1] - e.at[1]) * tall * near, at.z + (dz * Math.cos(s) + dx * Math.sin(s)) * tall * near); cam.lookAt(at); gl.render(scene, cam);
    }
    let raf = 0, last = 0, shut = false; const on = () => !shut && host.isConnected && !document.hidden;
    const again = () => { if (!raf) raf = requestAnimationFrame(loop); }; // probudit se umí i samo kreslení, dvě smyčky najednou ale běžet nesmí
    function loop(t) { raf = 0; if (!on()) return; size(); if (!warm(scene, cam)) { last = t; return again(); } if (t - last < 30) return again(); const dt = Math.min(0.05, (t - last) / 1000 || 0); /* 30 snímků za vteřinu stačí i na rychlém monitoru */ last = t; frame(dt); if (!calm) again(); }
    function wake() { if (!raf && on() && !o.hand) { last = performance.now(); raf = requestAnimationFrame(loop); } }
    const seen = () => wake(); document.addEventListener('visibilitychange', seen); const ro = new ResizeObserver(() => { size(); if (now && warm(scene, cam)) frame(0); }); ro.observe(host); warm.after(() => frame(0));
    const KEEP = new Set(Object.keys(W));
    function dispose() { cancelAnimationFrame(raf); raf = 0; o.hand = true; shut = true; now = null; ro.disconnect(); document.removeEventListener('visibilitychange', seen); wipe(world); wipe(truck); for (const g of geos.values()) for (const n in g) g[n].dispose(); pics.forEach(m => { m.map.dispose(); m.dispose(); }); if (skyMap) skyMap.dispose(); scene.environment.dispose(); gl.dispose(); gl.forceContextLoss(); canvas.remove(); }
    return { show, go, frame, dispose, warm, gl, scene, cam, wake, stop: () => { cancelAnimationFrame(raf); raf = 0; } };
}
