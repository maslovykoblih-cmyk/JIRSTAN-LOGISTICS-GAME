// ============================================================
// GARÁŽ JIRSTAN VE 3D
// Dlouhá hala, každé auto má svoje číslované místo a vedle něj stojí řidič. S každým dokoupeným místem se hala prodlouží.
// Zvenku i zevnitř je to jedna budova, model je v garaz-hala3d.js.
// Potřebuje: garaz-hala3d.js, base3d.js, models3d.js, navesy3d.js, tahace3d.js, dodavky3d.js, traffic3d.js, floors3d.js, houses3d.js (veterán), core.js (CAR_COLORS).
// Stav hry nečte ani nemění, všechno dostává přes slots(). Kdo má auto na cestě, má na místě jen čáry.
// ============================================================

function createGaraz3d(T, host, o = {}) {
    const calm = !!o.calm, phone = !!o.phone, soft = window.TRUCK_KIT.soft;
    const canvas = document.createElement('canvas'); canvas.tabIndex = 0; canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'Garáž. Tažením nebo šipkami se rozhlížíš.'); host.append(canvas);
    const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!o.keep });
    gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false; gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.12;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, 1, 160); scene.background = new T.Color('#a9d2f7'); let time = 0;
    const { pitch: PITCH, nose: NOSE, B, F, H, L } = GARAZ;
    const C = { floor: '#8b92a6', line: '#ffc21a', steel: '#aab4c8', dark: '#23283a', navy: '#1c2f63', orange: '#ff8126', red: '#cf3527', blue: '#2466c9', wood: '#b9824e', rubber: '#1b1d24', white: '#f2f4f9', wall: '#33437a', card: '#d2a873' };

    // --- Světlo a materiály ---
    { const s = new T.Scene(), pm = new T.PMREMGenerator(gl), add = (c, p, w, h, d, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.material.color.multiplyScalar(p); m.position.set(x, y, z); s.add(m); };
      add('#7b84a3', 1, 40, 16, 40, 0, 6, 0); for (const z of [-7, 0, 7]) add('#ffffff', 5, 22, 0.2, 1.2, 0, 12, z); add('#bfe0ff', 3, 24, 6, 0.2, 0, 5, -16); add('#ffe6c8', 2, 24, 5, 0.2, 0, 6, 17);
      scene.environment = pm.fromScene(s, 0.03).texture; pm.dispose(); s.traverse(q => { if (q.geometry) { q.geometry.dispose(); q.material.dispose(); } }); }
    const sun = new T.DirectionalLight('#fff3df', 2.1); sun.position.set(-6, 22, 19); sun.target.position.set(5, 0, 0); sun.castShadow = true; sun.shadow.mapSize.set(phone ? 2048 : 4096, phone ? 1024 : 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = 4;
    Object.assign(sun.shadow.camera, { left: -33, right: 33, top: 20, bottom: -20, near: 2, far: 62 }); scene.add(sun, sun.target, new T.HemisphereLight('#f4f8ff', '#8b8494', 0.75));
    const std = q => new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.05, ...q }), basic = q => new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, ...q });
    const M = { solid: std({ envMapIntensity: 0.65 }), metal: std({ roughness: 0.28, metalness: 0.75 }), gloss: std({ roughness: 0.22, envMapIntensity: 1.1 }), glass: std({ roughness: 0.08, metalness: 0.4 }), lit: basic(), neon: basic(), pane: new T.MeshStandardMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.17, roughness: 0.05, depthWrite: false, side: T.DoubleSide }) };
    const dress3 = (m, n) => { m.castShadow = n !== 'pane' && n !== 'lit' && n !== 'neon'; m.receiveShadow = n !== 'pane'; if (n === 'pane') m.renderOrder = 5; return m; };
    const meshes = (geo, mats = M) => { const g = new T.Group(); for (const n in geo) g.add(dress3(new T.Mesh(geo[n], mats[n] || mats.solid), n)); return g; };
    const make = (f, parent = scene) => { const k = new BaseKit(T); f(k); const g = meshes(k.geometry()); parent.add(g); return g; };
    const pics = new Map();
    function text(s, w, h, bg, fg, size = 0.66) { // nápis nakreslený na plátno, stejný se nevyrábí dvakrát
        const id = [s, bg, fg, w, h].join('|'); if (!pics.has(id)) { const c = document.createElement('canvas'), W = c.width = 1024, Q = c.height = Math.max(32, Math.round(1024 * h / w)), x = c.getContext('2d'); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, W, Q); } x.fillStyle = fg; x.font = `700 ${Math.round(Q * size)}px Cedule, Barlow, Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, W / 2, Q * 0.54, W * 0.94); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; pics.set(id, new T.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false })); }
        return new T.Mesh(new T.PlaneGeometry(w, h), pics.get(id));
    }
    const hang = (m, x, y, z, ry = 0, rx = 0, to = scene) => { m.position.set(x, y, z); m.rotation.set(rx, ry, 0); to.add(m); return m; };

    const X = i => i * PITCH;

    // --- Hala podle počtu míst (jedno navíc je to, které jde přikoupit) ---
    let hall = null, roof = null, cap = 0;
    let lift = 0; // 0 = střecha je na místě, 1 = odklopená
    const sklo = new T.MeshStandardMaterial({ color: '#bfe0ff', transparent: true, opacity: 0.3, roughness: 0.06, metalness: 0.2, envMapIntensity: 1.3, depthWrite: false });
    function shell(n) {
        if (hall) { scene.remove(hall); hall.traverse(q => { if (q.geometry) q.geometry.dispose(); }); } hall = new T.Group(); scene.add(hall); cap = n; const R = garazKonec(n), mid = (L + R) / 2, len = R - L;
        make(k => {
            garazStavba(k, n);
            for (let i = 0; i < n; i++) { // stání: barevný koberec, čáry, světla v podlaze a vzadu skříňka a police
                k.box('solid', i % 2 ? '#8d97b3' : '#99a3be', PITCH - 0.16, 0.012, 15.9, X(i), 0, -3.2).box('solid', '#e8edf6', 3, 0.014, 0.14, X(i), 0.004, NOSE + 0.4); for (const s of [-1, 1]) k.box('gloss', '#8fe6ff', 0.08, 0.03, 1.6, X(i) + s * 1.9, 0.004, NOSE - 1.4);
                soft(k, 'gloss', ['#ff8f3a', '#2f9e8f', '#ffc21a', '#e0576f'][i % 4], 1.1, 1.95, 0.42, 0.04, X(i) - 1.25, 1.02, B + 0.32); k.box('solid', '#1f2c5c', 0.02, 1.7, 0.02, X(i) - 1.25, 0.18, B + 0.54).box('metal', '#e8edf6', 0.05, 0.22, 0.05, X(i) - 1.13, 1.0, B + 0.56).box('metal', '#e8edf6', 0.05, 0.22, 0.05, X(i) - 1.37, 1.0, B + 0.56);
                for (const y of [0.5, 1.25]) k.box('solid', C.wood, 1.9, 0.07, 0.44, X(i) + 0.75, y, B + 0.32); for (const x of [-0.15, 1.65]) k.box('solid', '#2a3458', 0.07, 1.32, 0.4, X(i) + x, 0, B + 0.32);
                for (let j = 0; j < 5; j++) { const x = X(i) + 0.1 + (j % 3) * 0.6, y = j < 3 ? 0.57 : 1.32; (i + j) % 3 ? soft(k, 'solid', [C.card, '#5b7fc4', '#d8dde8'][(i * 2 + j) % 3], 0.42, 0.34, 0.32, 0.03, x, y + 0.17, B + 0.32) : k.cyl('gloss', ['#c8452f', '#2f9e5f', '#ffc21a'][(i + j) % 3], 0.13, 0.13, 0.34, x, y, B + 0.32, 14); }
                if (i % 3 === 1) for (let j = 0; j < 2; j++) k.tube('solid', C.rubber, 0.46, 0.26, X(i) + 0.75, 0.14 + j * 0.27, B + 0.95, 'y', 20).tube('metal', '#c4ccda', 0.27, 0.28, X(i) + 0.75, 0.14 + j * 0.27, B + 0.95, 'y', 16);
            }
            for (let i = 0; i <= n; i++) k.box('solid', C.line, 0.13, 0.016, 15.9, X(i) - PITCH / 2, 0.002, -3.2);
            for (let x = L + 1; x < R; x += 2.2) k.box('solid', C.line, 1.1, 0.016, 0.24, x, 0, F - 0.05);
        }, hall);
        roof = new T.Group(); hall.add(roof); make(k => garazStrecha(k, n), roof); roof.add(new T.Mesh(garazSklo(T, n), sklo)); roof.children[roof.children.length - 1].renderOrder = 5;
        for (let i = 0; i < n; i++) { hang(text(String(i + 1), 1.3, 1.3, '', C.line, 0.95), X(i), 0.02, NOSE + 1.75, 0, -Math.PI / 2, hall); hang(text(String(i + 1), 1.25, 1.25, '', '#a9bbf2', 0.95), X(i), 2.55, B + 0.06, 0, 0, hall); hang(text(String(i + 1), 0.8, 0.8, C.line, '#1c2f63', 0.9), X(i), H - 0.32, F + 0.235, 0, 0, roof); }
        hang(text('GARÁŽ JIRSTAN', 7.4, 0.95, '', C.line, 0.86), L + 4.1, H + 1.365, F + 0.24, 0, 0, roof); make(k => k.box('solid', '#1c2f63', 7.8, 1.25, 0.2, L + 4.1, H + 0.74, F + 0.1).box('neon', C.orange, 7.8, 0.09, 0.22, L + 4.1, H + 0.7, F + 0.12), roof);
        hang(text('GARÁŽ JIRSTAN', 4.4, 0.6, '', '#ffffff', 0.86), L + 2.6, 3.35, B + 0.07, 0, 0, hall);
        // Příští místo: kousek dvora za páskou, kam se hala prodlouží
        if (n < GARAZ.max) { const g = new T.Group(); g.position.set(X(n) + 0.35, 0, -0.6); hall.add(g); make(k => { for (const x of [-1.7, 1.7]) for (const z of [-3.6, 5.2]) k.box('solid', C.orange, 0.46, 0.05, 0.46, x, -0.1, z).rock('solid', C.orange, 0.19, 0.8, x, -0.05, z, 16).cyl('solid', C.white, 0.115, 0.145, 0.13, x, 0.24, z, 16); for (const z of [-3.6, 5.2]) for (let i = 0; i < 12; i++) k.box('solid', i % 2 ? C.white : C.red, 0.283, 0.09, 0.015, -1.56 + i * 0.283, 0.58, z); for (const x of [-1.7, 1.7]) for (let i = 0; i < 28; i++) k.box('solid', i % 2 ? C.white : C.red, 0.015, 0.09, 8.8 / 28, x, 0.58, -3.6 + (i + 0.5) * 8.8 / 28); k.box('solid', '#dfe5f0', 2.4, 0.26, 0.26, 0, -0.1, -2).box('solid', '#dfe5f0', 2.4, 0.26, 0.26, 0.1, -0.1, -1.6).box('solid', '#dfe5f0', 2.4, 0.26, 0.26, 0, 0.16, -1.8).cyl('solid', C.orange, 0.3, 0.24, 0.42, 0.9, -0.1, 0.6, 16); }, g); }
    }
    // Koutek vlevo: veterán na pódiu, klíče, lavička
    const vx = L + 2.75; { const k = new BaseKit(T); houseVeteran(k); const m = meshes(k.geometry(), { ...M, solid: std({ roughness: 0.3, envMapIntensity: 1 }) }); m.position.set(vx, 0.2, -0.7); scene.add(m); }
    make(k => {
        soft(k, 'gloss', '#24315f', 3.7, 0.16, 7.8, 0.06, vx, 0.08, -0.7); soft(k, 'solid', '#e6ebf5', 3.4, 0.06, 7.5, 0.03, vx, 0.17, -0.7); for (const s of [-1, 1]) k.box('neon', '#ffd98a', 0.05, 0.05, 7.6, vx + s * 1.88, 0.03, -0.7); k.box('neon', '#ffd98a', 3.7, 0.05, 0.05, vx, 0.03, 3.23);
        k.box('solid', '#22346e', 2.4, 1.35, 0.1, vx - 0.6, 1.3, B + 0.2).box('solid', C.wood, 2.6, 0.1, 0.18, vx - 0.6, 2.65, B + 0.2); for (let i = 0; i < 18; i++) k.box('metal', '#e8d9a0', 0.05, 0.17, 0.03, vx - 1.55 + (i % 6) * 0.38, 2.17 - Math.floor(i / 6) * 0.4, B + 0.28).box('gloss', [C.orange, '#6fe0ff', C.line][i % 3], 0.12, 0.11, 0.04, vx - 1.55 + (i % 6) * 0.38, 2.33 - Math.floor(i / 6) * 0.4, B + 0.28);
        k.box('solid', C.wood, 2.4, 0.08, 0.55, vx - 0.6, 0.45, B + 1.0).box('solid', C.wood, 2.4, 0.4, 0.07, vx - 0.6, 0.68, B + 0.74); for (const s of [-1, 1]) k.box('solid', C.dark, 0.08, 0.45, 0.5, vx - 0.6 + s, 0, B + 1);
        k.cyl('solid', '#e8edf6', 0.26, 0.2, 0.42, vx + 1.6, 0, B + 1, 18); for (let i = 0; i < 9; i++) { const a = i * 2.4; k.add('solid', i % 2 ? '#3f9a5e' : '#56b274', new T.ConeGeometry(0.13, 0.95, 5), vx + 1.6 + Math.sin(a) * 0.2, 0.8, B + 1 + Math.cos(a) * 0.2, Math.cos(a) * 0.45, 0, -Math.sin(a) * 0.45); }
        k.box('solid', C.dark, 0.07, 0.42, 0.07, vx - 0.7, 0, 3.6).box('solid', C.dark, 0.07, 0.42, 0.07, vx + 0.7, 0, 3.6);
    }); hang(text('PRVNÍ VŮZ FIRMY', 2.2, 0.32, C.navy, C.line, 0.72), vx, 0.5, 3.68, 0, -0.5);
    // Okolí haly: skutečné sousední budovy ze základny na svých místech, dvůr, silnice a zeleň
    { const flat = (c, w, d, x, z, y) => { const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshStandardMaterial({ color: c, roughness: 0.95, envMapIntensity: 0.35 })); m.rotation.x = -Math.PI / 2; m.position.set(x - GARAZ.x, y, z - GARAZ.z); m.receiveShadow = true; scene.add(m); };
      flat('#69a87c', 420, 300, 0, 0, -0.16); flat('#5b6380', 116, 58, 0, 9, -0.13);
      make(k => { const at = (x, z, y = 0) => k.at(x - GARAZ.x, y, z - GARAZ.z), lvl = { level: 2, status: 'built', fill: 0.6 };
        at(...BASE_PLACE.tower); BASE_BUILD.floor(k, { id: 0, ...lvl }); at(...BASE_PLACE.tower, BASE_GROUND_H); BASE_BUILD.floor(k, { id: 1, ...lvl }); at(...BASE_PLACE.workshop); BASE_BUILD.workshop(k, lvl); at(...BASE_PLACE.warehouse); BASE_BUILD.warehouse(k, lvl);
        at(0, 0); for (let x = -30; x < 56; x += 5) k.box('solid', '#dfe5f2', 2.4, 0.02, 0.25, x, -0.12, 22.8); for (let i = 0; i <= 14; i++) k.box('solid', '#dfe5f2', 0.16, 0.02, 8, -21.95 + i * 3.1, -0.12, 32.5); for (let i = 0; i <= 12; i++) k.box('solid', '#dfe5f2', 0.16, 0.02, 15.4, GARAZ.x - 2.125 + i * 4.25, -0.12, 8.2);
        for (const [x, z, s] of [[-29, -26, 0.9], [-9, -23.4, 0.9], [21.5, -28, 0.8], [5.5, -25, 1], [-46, 41, 1], [-18, 41, 0.9], [6, 41, 1.2], [26, 41, 0.9], [-54, -30, 1.2], [46, -26, 1.1], [12, -40, 1.2], [-20, -40, 1.3]]) { k.cyl('solid', '#7a5a3f', 0.18 * s, 0.26 * s, 1.1 * s, x, -0.1, z, 8); k.ball('solid', '#4f9a68', 1.3 * s, x, 2 * s, z).ball('solid', '#62b37e', 0.9 * s, x + 0.35 * s, 3 * s, z - 0.2 * s); } k.at(); }); }

    // --- Lidé ---
    const people = new Map(), pm = std({ roughness: 0.8, envMapIntensity: 0.55 });
    function person(id, look, act, x, z, a) { const p = roomPerson(T, look, pm); p.mesh.castShadow = p.mesh.receiveShadow = true; p.mesh.scale.setScalar(0.9); scene.add(p.mesh); const q = { act, x, z, a, i: people.size * 1.7, B: p.bones, mesh: p.mesh }; people.set(id, q); return q; }
    person('Bedřich', roomLook('short', 5, 0, '#ff8f3a', '#2f4a8a', { cap: '#2f4a8a' }), 'talk', vx + 1.5, 4.1, -0.4); person('Jára', roomLook('curly', 1, 1, '#38bdf8', '#2a3350'), 'write', vx - 1.75, 0.7, 1.5);
    function pose(p) { const t = time + p.i * 3.1, g = { la: 0, ra: 0, lz: 0, rz: 0, hx: 0, hy: 0, up: 0, ...ROOM_ACTS[p.act](t) }, b = p.B; b[1].rotation.x = g.up + Math.sin(t * 1.4) * 0.008; b[2].rotation.set(g.hx, g.hy, 0); b[3].rotation.set(g.ra, 0, g.rz); b[4].rotation.set(g.la, 0, g.lz); for (let i = 5; i < 9; i++) b[i].rotation.x = 0; for (let i = 9; i < 13; i++) b[i].scale.setScalar(g.prop === i ? 1 : 0.0001); p.mesh.position.set(p.x, 0, p.z); p.mesh.rotation.y = p.a; }

    // --- Auta ---
    const plate = q => { const m = {}; for (const n of ['solid', 'glass']) { // lak se špínou: hnědé skvrny, dole hustší
        const s = std(n === 'glass' ? { roughness: 0.07, metalness: 0.5, envMapIntensity: 1.4 } : { roughness: 0.36, envMapIntensity: 0.95 }); s.onBeforeCompile = p => { p.uniforms.uDirt = q;
            p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDirt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDirt = position;');
            p.fragmentShader = p.fragmentShader.replace('#include <common>', `#include <common>\n#define DIRT ${n === 'glass' ? '.55' : '1.'}\nvarying vec3 vDirt; uniform float uDirt; float dAmt;
                float dh(vec3 p) { return fract(sin(dot(p, vec3(12.98, 78.23, 37.7))) * 43758.5); }
                float dn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(dh(i), dh(i + vec3(1,0,0)), f.x), mix(dh(i + vec3(0,1,0)), dh(i + vec3(1,1,0)), f.x), f.y), mix(mix(dh(i + vec3(0,0,1)), dh(i + vec3(1,0,1)), f.x), mix(dh(i + vec3(0,1,1)), dh(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
                .replace('#include <color_fragment>', `#include <color_fragment>\nfloat dz = dn(vDirt * 1.7) * .5 + dn(vDirt * 4.3) * .32 + dn(vDirt * 13.) * .18; float low = 1. - smoothstep(.4, 2.9, vDirt.y);
                dAmt = uDirt * DIRT * clamp(smoothstep(.62 - .42 * low, .8 - .2 * low, dz + uDirt * .16) * .92 + low * .3, 0., .95); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.2, .125, .055), vec3(.36, .25, .13), dz), dAmt);`)
                .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .95, dAmt);'); }; m[n] = s; } m.lit = m.neon = M.lit; return m; };

    const geos = new Map(), bays = []; let mist = null;
    const key = c => c ? [c.id, c.v.type, c.v.model, c.v.color, c.v.trailer, c.sign].join('|') : '';
    function bay(i) { if (bays[i]) return bays[i]; const g = new T.Group(), dirt = { value: 0 }; g.position.set(X(i), 0, 0); scene.add(g); const warn = make(k => { for (const a of [0, 1, 2]) k.box('neon', '#ff4b3e', 1.05, 0.13, 0.06, a === 0 ? 0 : (a - 1.5) * 0.52, a === 0 ? 0.12 : 0.52, 0, 0, 0, a === 0 ? 0 : (a === 1 ? 1.047 : -1.047)); k.box('solid', C.dark, 0.9, 0.05, 0.35, 0, 0, 0); }, scene); warn.position.set(X(i) + 0.9, 0, NOSE + 0.75); warn.visible = false; return bays[i] = { g, dirt, mats: plate(dirt), warn, now: null, next: undefined, z: 0, who: null }; }
    function build(b, c) { // c = { id, v: { type, model, color, trailer }, sign, dirt 0–1, broken, driver: { id, look } }
        while (b.g.children.length) b.g.remove(b.g.children[0]); if (!c) return; const v = { trailer: '', ...c.v }, rig = getBaseRig(v), id = [v.type, v.model, v.color, v.trailer].join('|'); if (!geos.has(id)) { const k = new BaseKit(T); BASE_BUILD.truck(k, v, 'cab'); if (v.trailer) BASE_BUILD.truck(k, v, 'trailer'); geos.set(id, k.geometry()); }
        const g = meshes(geos.get(id), b.mats), p = getTruckPlate(v), side = (s, w, h, x, y, z, bg) => { for (const q of [-1, 1]) { const m = text(s, w, h, bg, C.line); m.position.set(q * x, y, z); m.rotation.y = q * Math.PI / 2; g.add(m); } }; g.position.z = NOSE - rig.front; b.g.add(g); b.mid = NOSE - Math.min(8.4, rig.front - rig.rear) / 2; b.tall = v.type === 'van' ? 2.7 : 3.9;
        if (p) { const m = text(p.text, p.w, p.h, p.bg, p.fg); m.position.set(0, p.y, p.z); g.add(m); } const ts = v.trailer && getTrailerSign(v.trailer); if (ts) side(ts.text, ts.w, ts.h, ts.x, ts.y, ts.z, ''); if (c.sign && v.type === 'solo') side(c.sign, 4.8, 0.72, 1.29, 2.7, -1.4, C.navy); if (c.sign && v.type === 'van') side(c.sign, 2.3, 0.42, 1.045, 1.82, -0.95, C.navy);
        b.dirt.value = c.dirt || 0;
    }
    // slots(kapacita, [vůz nebo null na každém místě]). Odjezd a návrat se zahraje sám, přelakování a návěs taky.
    function slots(n, list, now) {
        n = Math.min(n, GARAZ.max); if (n !== cap) shell(n); if (list.length > n) list = list.slice(0, n);
        for (let i = 0; i < Math.max(n, bays.length); i++) { const c = list[i] || null, b = bay(i), had = b.next === undefined ? b.now : b.next; if (key(c) !== key(had)) { if (now || calm || (c && b.now && b.next === undefined && c.id === b.now.id)) { if (b.now && c && !now && !calm) puff(X(i), c); b.now = c; b.next = undefined; b.z = 0; build(b, c); } else b.next = c; } else if (c && b.now && b.next === undefined) { b.now = c; b.dirt.value = c.dirt || 0; }
            b.warn.visible = !!(c && c.broken); const d = c && c.driver, w = d ? d.id : null; if (w !== b.who) { if (b.who !== null) { const p = people.get('r' + b.who); if (p && p.bay === i) p.mesh.visible = false; } b.who = w; if (d) { const p = people.get('r' + w) || person('r' + w, d.look, ['look', 'coffee', 'read', 'call'][i % 4], 0, 0, 0); p.bay = i; p.x = X(i) + 1.68; p.z = NOSE - 0.3; p.a = 0.25; p.mesh.visible = true; } } }
        shadow = 3; wake();
    }
    function puff(x, c) { if (!mist) { const N = 260, g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 3), 3)); mist = new T.Points(g, new T.PointsMaterial({ size: 0.55, transparent: true, depthWrite: false, opacity: 0 })); mist.frustumCulled = false; scene.add(mist); } const own = getCarColor(c.v.color); mist.material.color.set(own ? own.c : '#ffffff'); mist.position.set(x, 0, 0); mist.t = 1; const p = mist.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, (Math.sin(i * 91.7)) * 1.7, 0.3 + (Math.sin(i * 47.3) + 1) * 1.6, NOSE - 3 + Math.sin(i * 13.9) * 3.4); p.needsUpdate = true; }
    function roll(dt) { let busy = false; bays.forEach((b, i) => { if (b.next !== undefined) { busy = true; if (!b.now || b.z > 24) { b.now = b.next; b.next = undefined; build(b, b.now); b.z = b.now ? 24 : 0; } else b.z += Math.min(9, 0.6 + b.z * 1.2) * dt; } else if (b.z > 0) { busy = true; b.z = Math.max(0, b.z - Math.max(0.35, Math.min(7, b.z * 1.3)) * dt); } b.g.position.z = b.z; }); if (mist && mist.t > 0) { busy = true; mist.t -= dt * 0.9; mist.material.opacity = Math.max(0, mist.t) * 0.75; mist.scale.setScalar(1 + (1 - mist.t) * 0.12); } return busy; }

    // --- Kamera ---
    const VIEWS = { all: { x: phone ? 2 : 4.6, y: phone ? 1.5 : 1.9, z: 1, w: phone ? 12.5 : 23, h: phone ? 9 : 10, a: phone ? -0.12 : -0.08, e: phone ? 0.27 : 0.3 }, veteran: { x: vx + 0.5, y: 1.4, z: 0.6, w: 7, h: 5, a: 0.32, e: 0.18 }, venku: {} };
    // Celá budova zvenku, ze stejné strany jako na základně
    const outside = () => { const R = garazKonec(cap); Object.assign(VIEWS.venku, { x: (L + R) / 2 + 1, y: 1.8, z: phone ? -2 : -1, w: (R - L) * 0.98 + 6, h: phone ? 20 : 17, a: 0.42, e: phone ? 0.5 : 0.4 }); };
    // Pohled na místo i: šikmo zepředu, jak se auto fotí
    const spot = i => { const n = 'm' + i, b = bays[i]; if (!VIEWS[n]) VIEWS[n] = {}; return Object.assign(VIEWS[n], { x: X(i) + 0.2, y: 1.75, z: NOSE - 1.2, w: b && b.now && b.now.v.type === 'van' ? 5.8 : 7.2, h: b && b.now && b.now.v.type === 'van' ? 4.4 : 5.6, a: 0.52, e: 0.13 }), n; };
    let view = 'all', inset = { left: 0, bottom: 0, top: 0 }, W = 0, HH = 0, sunX = 1e9, turn = { a: 0, e: 0, x: 0, zoom: 1 }, shadow = 3, raf = 0, last = 0, awake = 3; const now = { ...VIEWS.all }, tv = new T.Vector3();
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
    function step(dt) { time += dt; const a = roll(dt); lift = Math.max(0, Math.min(1, lift + (view === 'all' ? 1 : -1) * dt * 1.5)); for (const p of people.values()) if (p.mesh.visible) pose(p); return a; }
    function draw() { if (calm) lift = view === 'all' ? 1 : 0; roof.visible = lift < 1; roof.position.y = lift * lift * 11; sklo.opacity = 0.3 * (1 - lift); const x = Math.round((view === 'venku' ? (L + garazKonec(cap)) / 2 : now.x) / 4) * 4; if (x !== sunX) { sunX = x; sun.position.x = x - 6; sun.target.position.x = x; gl.shadowMap.needsUpdate = true; } gl.render(scene, cam); if (o.onFrame) o.onFrame(); }
    function tick(t) { // kreslí se jen, když je garáž vidět; v klidném režimu jen po změně
        raf = 0; if (!canvas.isConnected) return; if (last && t - last < 30) { raf = requestAnimationFrame(tick); return; } /* 30 snímků za vteřinu stačí a hala se netrhá */ const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016); last = t; const busy = calm ? false : step(dt) || (lift > 0 && lift < 1), moving = aim(false, dt);
        if (!calm || shadow > 0) { gl.shadowMap.needsUpdate = true; shadow--; } draw(); if (busy || moving) awake = 3; else awake--; if (!document.hidden && (!calm || awake > 0)) raf = requestAnimationFrame(tick); else last = 0;
    }
    // Ovládání: tažení v celé garáži posouvá podél aut, u jednoho auta otáčí; dva prsty nebo kolečko přibližují
    const pts = new Map(); let moved = 0, gap = 0; const clampTurn = () => { turn.a = Math.max(-1.15, Math.min(0.5, turn.a)); turn.x = Math.max(-8 - VIEWS.all.x + (phone ? 0 : 4), Math.min(Math.max(0, X(cap) - VIEWS.all.x - (phone ? 0 : 6)), turn.x)); turn.e = Math.max(-0.1, Math.min(0.6, turn.e)); turn.zoom = Math.max(0.75, Math.min(2.4, turn.zoom)); wake(); };
    canvas.style.touchAction = 'none'; canvas.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; gap = 0; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy); if (pts.size > 1) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) turn.zoom *= d / gap; gap = d; } else { if (view === 'all') turn.x -= dx * (phone ? 0.04 : 0.036); else turn.a -= dx * 0.006; turn.e += dy * 0.003; } clampTurn(); });
    const ray = new T.Raycaster(), box = new T.Box3(), hit = new T.Vector3();
    const up = e => { if (!pts.delete(e.pointerId) || moved > 8 || e.type !== 'pointerup' || !o.onPick) return; const r = canvas.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); let best = null, d = 1e9; for (let i = -1; i <= Math.min(cap, GARAZ.max - 1); i++) { const x = i < 0 ? vx : X(i), b = bays[i]; box.min.set(x - (i < 0 ? 1.8 : 1.6), 0, i < 0 ? -2 : -8); box.max.set(x + (i < 0 ? 1.8 : 1.6), b && b.now ? b.tall : i < 0 ? 2.7 : 0.4, NOSE + 0.5); if (ray.ray.intersectBox(box, hit)) { const q = hit.distanceTo(cam.position); if (q < d) { d = q; best = i; } } } if (best !== null) o.onPick(best); }; // -1 = veterán, kapacita = místo na prodej
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('wheel', e => { e.preventDefault(); if (view === 'all' && Math.abs(e.deltaX) > Math.abs(e.deltaY)) turn.x += e.deltaX * 0.03; else turn.zoom *= e.deltaY < 0 ? 1.1 : 0.9; clampTurn(); }, { passive: false });
    canvas.addEventListener('keydown', e => { const k = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08] }[e.key]; if (k) { if (view === 'all') turn.x += k[0] * 26; else turn.a += k[0]; turn.e += k[1]; e.preventDefault(); } else if (e.key === '+') turn.zoom *= 1.15; else if (e.key === '-') turn.zoom /= 1.15; else return; clampTurn(); });
    const ro = new ResizeObserver(size); ro.observe(host); const seen = () => { if (!document.hidden) wake(); }; document.addEventListener('visibilitychange', seen); shell(5); size(); people.forEach(pose); aim(true);

    return {
        slots, gl, scene, bays, people, VIEWS, get cap() { return cap; },
        look(n, snap) { if (typeof n === 'number') n = spot(n); if (n === 'venku') outside(); if (n !== view) { view = n; turn = { a: 0, e: 0, x: 0, zoom: 1 }; } if (snap) aim(true); wake(); },
        slide(i) { turn.x = X(i) - VIEWS.all.x; clampTurn(); }, // v celé garáži dojede k místu i
        at(i, [x, y, z]) { const b = bays[i]; tv.set(i < 0 ? vx + x : X(i) + x, y, z + (b ? b.z : 0)).project(cam); return [(tv.x + 1) / 2 * W, (1 - tv.y) / 2 * HH, tv.z < 1]; }, // bod u místa i na obrazovce, slouží štítkům
        inset(q) { inset = { left: 0, bottom: 0, top: 0, ...q }; wake(); },
        frame(sec = 0) { for (let i = 0; i < sec * 30; i++) step(1 / 30); people.forEach(pose); aim(true); gl.shadowMap.needsUpdate = true; draw(); }, // jeden snímek do obrázku
        dispose() { cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', seen); scene.traverse(q => { if (q.geometry) q.geometry.dispose(); }); pics.forEach(m => { m.map.dispose(); m.dispose(); }); gl.dispose(); gl.forceContextLoss(); canvas.remove(); }
    };
}
