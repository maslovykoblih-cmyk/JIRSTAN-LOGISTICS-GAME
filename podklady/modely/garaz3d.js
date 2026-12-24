// ============================================================
// GARÁŽ JIRSTAN VE 3D
// Dlouhá hala, každé auto má svoje číslované místo a vedle něj stojí řidič. S každým dokoupeným místem se hala prodlouží.
// Potřebuje: base3d.js, models3d.js, navesy3d.js, tahace3d.js, dodavky3d.js, traffic3d.js, floors3d.js, houses3d.js (veterán), core.js (CAR_COLORS).
// Stav hry nečte ani nemění, všechno dostává přes slots(). Kdo má auto na cestě, má na místě jen čáry.
// ============================================================

function createGaraz3d(T, host, o = {}) {
    const calm = !!o.calm, phone = !!o.phone, soft = window.TRUCK_KIT.soft;
    const canvas = document.createElement('canvas'); canvas.tabIndex = 0; canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'Garáž. Tažením nebo šipkami se rozhlížíš.'); host.append(canvas);
    const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!o.keep });
    gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false; gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.12;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, 1, 160); scene.background = new T.Color('#a9d2f7'); let time = 0;
    const PITCH = 4.6, NOSE = 4.6, B = -12.5, F = 9, H = 7.4, L = -11.5; // rozteč stání, čára pro předky vozů, zadní stěna, přední hrana, výška, levý okraj
    const C = { floor: '#8b92a6', line: '#ffc21a', steel: '#aab4c8', dark: '#23283a', navy: '#1c2f63', orange: '#ff8126', red: '#cf3527', blue: '#2466c9', wood: '#b9824e', rubber: '#1b1d24', white: '#f2f4f9', wall: '#33437a', card: '#d2a873' };

    // --- Světlo a materiály ---
    { const s = new T.Scene(), pm = new T.PMREMGenerator(gl), add = (c, p, w, h, d, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.material.color.multiplyScalar(p); m.position.set(x, y, z); s.add(m); };
      add('#7b84a3', 1, 40, 16, 40, 0, 6, 0); for (const z of [-7, 0, 7]) add('#ffffff', 5, 22, 0.2, 1.2, 0, 12, z); add('#bfe0ff', 3, 24, 6, 0.2, 0, 5, -16); add('#ffe6c8', 2, 24, 5, 0.2, 0, 6, 17);
      scene.environment = pm.fromScene(s, 0.03).texture; pm.dispose(); s.traverse(q => { if (q.geometry) { q.geometry.dispose(); q.material.dispose(); } }); }
    const sun = new T.DirectionalLight('#fff3df', 2.1); sun.position.set(-6, 22, 19); sun.target.position.set(5, 0, 0); sun.castShadow = true; sun.shadow.mapSize.set(phone ? 2048 : 4096, phone ? 1024 : 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = 4;
    Object.assign(sun.shadow.camera, { left: -25, right: 25, top: 17, bottom: -17, near: 2, far: 62 }); scene.add(sun, sun.target, new T.HemisphereLight('#f4f8ff', '#8b8494', 0.75));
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
    function shell(n) {
        if (hall) { scene.remove(hall); hall.traverse(q => { if (q.geometry) q.geometry.dispose(); }); } hall = new T.Group(); scene.add(hall); cap = n; const R = X(n) + PITCH * 0.75, mid = (L + R) / 2, len = R - L;
        const plane = (w, h, color, x, y, z, rx, ry, mat = {}) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ color, roughness: 0.75, envMapIntensity: 0.5, ...mat })); m.rotation.set(rx, ry, 0); m.position.set(x, y, z); m.receiveShadow = true; hall.add(m); };
        plane(len, F - B, '#8d95ab', mid, 0, (F + B) / 2, -Math.PI / 2, 0, { roughness: 0.22, envMapIntensity: 1 }); plane(len + 160, 120, '#737c94', mid, -0.12, 0, -Math.PI / 2, 0); plane(F - B, H, '#7f93d6', L, H / 2, (F + B) / 2, 0, Math.PI / 2); plane(F - B, H, '#7f93d6', R, H / 2, (F + B) / 2, 0, -Math.PI / 2);
        make(k => {
            k.box('solid', C.wall, len, H, 0.3, mid, 0, B - 0.15).box('solid', '#e9edf6', len, 1.5, 0.05, mid, H - 1.5, B + 0.02).box('solid', C.orange, len, 0.14, 0.06, mid, H - 1.66, B + 0.03).box('solid', '#24315f', len, 1.0, 0.06, mid, 0, B + 0.03);
            for (let x = L + 0.7; x < R - 1; x += 2.3) k.box('glass', '#8cc3f2', 1.9, 0.9, 0.06, x + 0.9, H - 1.25, B + 0.03);
            for (let i = 0; i <= n; i++) { const x = X(i) - PITCH / 2; k.box('solid', C.line, 0.14, 0.012, 14.4, x, 0, -2.4); if (i % 2 === 0) k.box('solid', '#4a5a92', 0.42, H - 1.7, 0.36, x, 0, B + 0.18).box('solid', C.line, 0.44, 0.9, 0.38, x, 0.2, B + 0.18); }
            k.box('solid', C.line, 0.14, 0.012, 14.4, X(n) + PITCH / 2, 0, -2.4); for (let i = 0; i < n; i++) { k.box('solid', '#e8edf6', 3.2, 0.012, 0.14, X(i), 0, NOSE + 0.45); for (const s of [-1, 1]) k.box('gloss', '#6fe0ff', 0.09, 0.03, 1.6, X(i) + s * 2.0, 0.001, NOSE - 1.4); }
            // Jízdní pruh před vozy se šipkami a hrana haly
            for (let x = L + 3; x < R - 1; x += 6.2) { k.box('solid', '#e8edf6', 1.7, 0.012, 0.16, x, 0, 7).box('solid', '#e8edf6', 0.7, 0.012, 0.16, x + 0.7, 0, 6.78, -0.7).box('solid', '#e8edf6', 0.7, 0.012, 0.16, x + 0.7, 0, 7.22, 0.7); } k.box('solid', C.dark, len, 0.13, 0.25, mid, -0.12, F + 0.12); for (let x = L + 1; x < R; x += 2.2) k.box('solid', C.line, 1.1, 0.02, 0.26, x, 0, F + 0.12);
            // Venku živý plot
            for (let x = L - 8; x < R + 9; x += 1.5) soft(k, 'solid', Math.round(x * 2) % 2 ? '#4f9a68' : '#5aa974', 1.55, 0.9, 0.9, 0.3, x, 0.3, F + 8.5);
        }, hall);
        roof = make(k => { for (const z of [-7, 0.6]) { for (const y of [0, 0.7]) k.box('solid', '#c3ccdd', len, 0.12, 0.14, mid, H - 0.75 + y, z); for (let x = L + 0.9, i = 0; x < R; x += 1.5, i++) k.box('solid', '#c3ccdd', 0.07, 1.0, 0.07, x, H - 0.84, z, 0, 0, i % 2 ? 0.8 : -0.8); } for (let i = 0; i < n; i++) for (const s of [-1, 1]) k.box('lit', '#ffffff', 0.16, 0.05, 8, X(i) + s * 1.5, H - 0.95, -2.5); }, hall); roof.traverse(q => { q.castShadow = false; });
        for (let i = 0; i < n; i++) { hang(text(String(i + 1), 1.5, 1.5, '', C.line, 0.95), X(i), 0.02, 5.95, 0, -Math.PI / 2, hall); hang(text(String(i + 1), 2.1, 2.1, '', '#5d71b4', 0.95), X(i), 3.6, B + 0.06, 0, 0, hall); }
        hang(text('GARÁŽ JIRSTAN', 8.6, 1.0, '', '#ffffff', 0.86), -6.6, 4.6, B + 0.07, 0, 0, hall);
        // Volné místo na prodej: páska a kužely
        const g = new T.Group(); g.position.set(X(n), 0, -1.2); hall.add(g); make(k => { for (const x of [-1.8, 1.8]) for (const z of [-3.6, 5.2]) k.box('solid', C.orange, 0.46, 0.05, 0.46, x, 0, z).rock('solid', C.orange, 0.19, 0.8, x, 0.05, z, 16).cyl('solid', C.white, 0.115, 0.145, 0.13, x, 0.32, z, 16); for (const z of [-3.6, 5.2]) for (let i = 0; i < 12; i++) k.box('solid', i % 2 ? C.white : C.red, 0.3, 0.09, 0.015, -1.65 + i * 0.3, 0.66, z); for (const x of [-1.8, 1.8]) for (let i = 0; i < 28; i++) k.box('solid', i % 2 ? C.white : C.red, 0.015, 0.09, 8.8 / 28, x, 0.66, -3.6 + (i + 0.5) * 8.8 / 28); k.box('solid', '#b9c0cf', 2.2, 0.5, 1.2, 0, 0, -1.6).box('solid', '#a6aec0', 1.8, 0.4, 1, 0.1, 0.5, -1.6).cyl('solid', C.orange, 0.3, 0.24, 0.42, 0.9, 0, 0.6, 16); }, g);
    }
    // Koutek vlevo: veterán na točně, klíče, pneumatiky, lavička
    const turnT = new T.Group(); turnT.position.set(-7, 0.16, 1.2); scene.add(turnT); { const k = new BaseKit(T); houseVeteran(k); const m = meshes(k.geometry(), { ...M, solid: std({ roughness: 0.3, envMapIntensity: 1 }) }); m.position.z = -0.1; turnT.add(m); }
    make(k => {
        k.cyl('gloss', C.navy, 3.55, 3.65, 0.12, -7, 0, 1.2, 56).cyl('solid', '#d9dfec', 3.35, 3.35, 0.14, -7, 0.01, 1.2, 56).add('neon', '#ffd98a', new T.TorusGeometry(3.45, 0.04, 6, 72), -7, 0.14, 1.2, Math.PI / 2);
        for (const a of [-2.3, -0.7, 0.8, 2.4]) k.cyl('metal', '#e0b64a', 0.05, 0.05, 0.9, -7 + Math.sin(a) * 4.05, 0, 1.2 + Math.cos(a) * 4.05, 10).ball('metal', '#e0b64a', 0.09, -7 + Math.sin(a) * 4.05, 0.95, 1.2 + Math.cos(a) * 4.05);
        k.box('solid', '#24315f', 2.6, 1.7, 0.12, -9.2, 1.3, B + 0.3).box('solid', C.wood, 2.8, 0.1, 0.2, -9.2, 3.0, B + 0.3); for (let i = 0; i < 18; i++) k.box('metal', '#e8d9a0', 0.05, 0.2, 0.03, -10.2 + (i % 6) * 0.4, 2.45 - Math.floor(i / 6) * 0.48, B + 0.4).box('gloss', [C.orange, '#6fe0ff', C.line][i % 3], 0.12, 0.12, 0.04, -10.2 + (i % 6) * 0.4, 2.62 - Math.floor(i / 6) * 0.48, B + 0.4);
        for (let c = 0; c < 3; c++) for (let j = 0; j < 4 - c; j++) k.tube('solid', C.rubber, 0.52, 0.3, -5.6 + c * 1.15, 0.16 + j * 0.31, B + 1, 'y', 22).tube('metal', '#c4ccda', 0.3, 0.32, -5.6 + c * 1.15, 0.16 + j * 0.31, B + 1, 'y', 18);
        soft(k, 'gloss', C.red, 1.2, 1.0, 0.62, 0.05, -10.6, 0.6, -6); for (let i = 0; i < 5; i++) k.box('metal', '#e8edf6', 0.7, 0.03, 0.03, -10.6, 0.3 + i * 0.16, -5.67);
        k.box('solid', C.wood, 2.4, 0.1, 0.5, -10.2, 0.46, 7.4).box('solid', C.dark, 0.1, 0.46, 0.4, -11.1, 0, 7.4).box('solid', C.dark, 0.1, 0.46, 0.4, -9.3, 0, 7.4);
    }); hang(text('PRVNÍ VŮZ FIRMY', 2.4, 0.34, C.navy, C.line, 0.72), -7, 0.62, 5.62, 0, -0.5); make(k => k.box('solid', C.dark, 0.08, 0.5, 0.08, -7.6, 0, 5.5).box('solid', C.dark, 0.08, 0.5, 0.08, -6.4, 0, 5.5));

    // --- Lidé ---
    const people = new Map(), pm = std({ roughness: 0.8, envMapIntensity: 0.55 });
    function person(id, look, act, x, z, a) { const p = roomPerson(T, look, pm); p.mesh.castShadow = p.mesh.receiveShadow = true; p.mesh.scale.setScalar(0.9); scene.add(p.mesh); const q = { act, x, z, a, i: people.size * 1.7, B: p.bones, mesh: p.mesh }; people.set(id, q); return q; }
    person('Bedřich', roomLook('short', 5, 0, '#ff8f3a', '#2f4a8a', { cap: '#2f4a8a' }), 'talk', -3.7, 4.5, -0.5); person('Jára', roomLook('curly', 1, 1, '#38bdf8', '#2a3350'), 'write', -9.6, 3.6, 2.4);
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
    function bay(i) { if (bays[i]) return bays[i]; const g = new T.Group(), dirt = { value: 0 }; g.position.set(X(i), 0, 0); scene.add(g); const warn = make(k => { for (const a of [0, 1, 2]) k.box('neon', '#ff4b3e', 1.05, 0.13, 0.06, a === 0 ? 0 : (a - 1.5) * 0.52, a === 0 ? 0.12 : 0.52, 0, 0, 0, a === 0 ? 0 : (a === 1 ? 1.047 : -1.047)); k.box('solid', C.dark, 0.9, 0.05, 0.35, 0, 0, 0); }, scene); warn.position.set(X(i) + 1.25, 0, NOSE + 0.75); warn.visible = false; return bays[i] = { g, dirt, mats: plate(dirt), warn, now: null, next: undefined, z: 0, who: null }; }
    function build(b, c) { // c = { id, v: { type, model, color, trailer }, sign, dirt 0–1, broken, driver: { id, look } }
        while (b.g.children.length) b.g.remove(b.g.children[0]); if (!c) return; const v = { trailer: '', ...c.v }, rig = getBaseRig(v), id = [v.type, v.model, v.color, v.trailer].join('|'); if (!geos.has(id)) { const k = new BaseKit(T); BASE_BUILD.truck(k, v, 'cab'); if (v.trailer) BASE_BUILD.truck(k, v, 'trailer'); geos.set(id, k.geometry()); }
        const g = meshes(geos.get(id), b.mats), p = getTruckPlate(v), side = (s, w, h, x, y, z, bg) => { for (const q of [-1, 1]) { const m = text(s, w, h, bg, C.line); m.position.set(q * x, y, z); m.rotation.y = q * Math.PI / 2; g.add(m); } }; g.position.z = NOSE - rig.front; b.g.add(g); b.mid = NOSE - Math.min(8.4, rig.front - rig.rear) / 2; b.tall = v.type === 'van' ? 2.7 : 3.9;
        if (p) { const m = text(p.text, p.w, p.h, p.bg, p.fg); m.position.set(0, p.y, p.z); g.add(m); } const ts = v.trailer && getTrailerSign(v.trailer); if (ts) side(ts.text, ts.w, ts.h, ts.x, ts.y, ts.z, ''); if (c.sign && v.type === 'solo') side(c.sign, 4.8, 0.72, 1.29, 2.7, -1.4, C.navy); if (c.sign && v.type === 'van') side(c.sign, 2.3, 0.42, 1.045, 1.82, -0.95, C.navy);
        b.dirt.value = c.dirt || 0;
    }
    // slots(kapacita, [vůz nebo null na každém místě]). Odjezd a návrat se zahraje sám, přelakování a návěs taky.
    function slots(n, list, now) {
        if (n !== cap) shell(n); if (list.length > n) list = list.slice(0, n);
        for (let i = 0; i < Math.max(n, bays.length); i++) { const c = list[i] || null, b = bay(i), had = b.next === undefined ? b.now : b.next; if (key(c) !== key(had)) { if (now || calm || (c && b.now && b.next === undefined && c.id === b.now.id)) { if (b.now && c && !now && !calm) puff(X(i), c); b.now = c; b.next = undefined; b.z = 0; build(b, c); } else b.next = c; } else if (c && b.now && b.next === undefined) { b.now = c; b.dirt.value = c.dirt || 0; }
            b.warn.visible = !!(c && c.broken); const d = c && c.driver, w = d ? d.id : null; if (w !== b.who) { if (b.who !== null) { const p = people.get('r' + b.who); if (p && p.bay === i) p.mesh.visible = false; } b.who = w; if (d) { const p = people.get('r' + w) || person('r' + w, d.look, ['look', 'coffee', 'read', 'call'][i % 4], 0, 0, 0); p.bay = i; p.x = X(i) + 1.72; p.z = NOSE - 0.3; p.a = 0.25; p.mesh.visible = true; } } }
        shadow = 3; wake();
    }
    function puff(x, c) { if (!mist) { const N = 260, g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 3), 3)); mist = new T.Points(g, new T.PointsMaterial({ size: 0.55, transparent: true, depthWrite: false, opacity: 0 })); mist.frustumCulled = false; scene.add(mist); } const own = getCarColor(c.v.color); mist.material.color.set(own ? own.c : '#ffffff'); mist.position.set(x, 0, 0); mist.t = 1; const p = mist.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, (Math.sin(i * 91.7)) * 1.7, 0.3 + (Math.sin(i * 47.3) + 1) * 1.6, NOSE - 3 + Math.sin(i * 13.9) * 3.4); p.needsUpdate = true; }
    function roll(dt) { let busy = false; bays.forEach((b, i) => { if (b.next !== undefined) { busy = true; if (!b.now || b.z > 24) { b.now = b.next; b.next = undefined; build(b, b.now); b.z = b.now ? 24 : 0; } else b.z += Math.min(9, 0.6 + b.z * 1.2) * dt; } else if (b.z > 0) { busy = true; b.z = Math.max(0, b.z - Math.max(0.35, Math.min(7, b.z * 1.3)) * dt); } b.g.position.z = b.z; }); if (mist && mist.t > 0) { busy = true; mist.t -= dt * 0.9; mist.material.opacity = Math.max(0, mist.t) * 0.75; mist.scale.setScalar(1 + (1 - mist.t) * 0.12); } return busy; }

    // --- Kamera ---
    const VIEWS = { all: { x: phone ? 2 : 3.6, y: phone ? 1.6 : 2.3, z: 2, w: phone ? 13.5 : 25, h: phone ? 9.5 : 11, a: phone ? -0.12 : -0.08, e: phone ? 0.27 : 0.3 }, veteran: { x: -7, y: 1.4, z: 1.2, w: 8.6, h: 5.4, a: 0.25, e: 0.2 } };
    // Pohled na místo i: šikmo zepředu, jak se auto fotí
    const spot = i => { const n = 'm' + i, b = bays[i]; if (!VIEWS[n]) VIEWS[n] = {}; return Object.assign(VIEWS[n], { x: X(i) + 0.2, y: 1.75, z: NOSE - 1.2, w: b && b.now && b.now.v.type === 'van' ? 5.8 : 7.2, h: b && b.now && b.now.v.type === 'van' ? 4.4 : 5.6, a: 0.52, e: 0.14 }), n; };
    let view = 'all', inset = { left: 0, bottom: 0, top: 0 }, W = 0, HH = 0, sunX = 1e9, turn = { a: 0, e: 0, x: 0, zoom: 1 }, shadow = 3, raf = 0, last = 0, awake = 3; const now = { ...VIEWS.all }, tv = new T.Vector3();
    function aim(snap, dt = 0.016) {
        const g = VIEWS[view], k = snap || calm ? 1 : 1 - Math.exp(-dt * 3.4); let far = 0; for (const q in g) { const want = q === 'x' ? g.x + turn.x : q === 'a' ? g.a + turn.a : q === 'e' ? g.e + turn.e : q === 'w' || q === 'h' ? g[q] / turn.zoom : g[q], d = want - now[q]; now[q] += d * k; far = Math.max(far, Math.abs(d)); }
        const aw = Math.max(80, W - inset.left), ah = Math.max(80, HH - inset.bottom - inset.top), t = Math.tan(cam.fov * Math.PI / 360) * 2, dist = Math.max(now.h / (t * ah / HH), now.w / (t * (W / HH) * aw / W)) + 3;
        tv.set(now.x, now.y, now.z); cam.position.set(tv.x + Math.sin(now.a) * Math.cos(now.e) * dist, Math.max(0.2, tv.y + Math.sin(now.e) * dist), tv.z + Math.cos(now.a) * Math.cos(now.e) * dist); cam.far = dist + 90; cam.lookAt(tv); cam.setViewOffset(W, HH, -inset.left / 2, (inset.bottom - inset.top) / 2, W, HH); return far > 0.004;
    }
    function size() { W = host.clientWidth || 800; HH = host.clientHeight || 600; gl.setPixelRatio(Math.min(o.ratio || devicePixelRatio, phone ? 1.75 : 2)); gl.setSize(W, HH, false); cam.aspect = W / HH; cam.updateProjectionMatrix(); wake(); }
    const wake = () => { awake = 3; if (!raf) raf = requestAnimationFrame(tick); };
    function step(dt) { time += dt; const a = roll(dt); turnT.rotation.y += dt * 0.22; for (const p of people.values()) if (p.mesh.visible) pose(p); return a; }
    function draw() { roof.visible = view !== 'all'; const x = Math.round(now.x / 4) * 4; if (x !== sunX) { sunX = x; sun.position.x = x - 6; sun.target.position.x = x; gl.shadowMap.needsUpdate = true; } gl.render(scene, cam); if (o.onFrame) o.onFrame(); }
    function tick(t) { // kreslí se jen, když je garáž vidět; v klidném režimu jen po změně
        raf = 0; if (!canvas.isConnected) return; const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016); last = t; const busy = calm ? false : step(dt), moving = aim(false, dt);
        if (!calm || shadow > 0) { gl.shadowMap.needsUpdate = true; shadow--; } draw(); if (busy || moving) awake = 3; else awake--; if (!document.hidden && (!calm || awake > 0)) raf = requestAnimationFrame(tick); else last = 0;
    }
    // Ovládání: tažení v celé garáži posouvá podél aut, u jednoho auta otáčí; dva prsty nebo kolečko přibližují
    const pts = new Map(); let moved = 0, gap = 0; const clampTurn = () => { turn.a = Math.max(-1.15, Math.min(0.5, turn.a)); turn.x = Math.max(-8 - VIEWS.all.x + (phone ? 0 : 4), Math.min(Math.max(0, X(cap) - VIEWS.all.x - (phone ? 0 : 7)), turn.x)); turn.e = Math.max(-0.1, Math.min(0.6, turn.e)); turn.zoom = Math.max(0.75, Math.min(2.4, turn.zoom)); wake(); };
    canvas.style.touchAction = 'none'; canvas.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; gap = 0; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy); if (pts.size > 1) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) turn.zoom *= d / gap; gap = d; } else { if (view === 'all') turn.x -= dx * (phone ? 0.04 : 0.036); else turn.a -= dx * 0.006; turn.e += dy * 0.003; } clampTurn(); });
    const ray = new T.Raycaster(), box = new T.Box3(), hit = new T.Vector3();
    const up = e => { if (!pts.delete(e.pointerId) || moved > 8 || e.type !== 'pointerup' || !o.onPick) return; const r = canvas.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); let best = null, d = 1e9; for (let i = -1; i <= cap; i++) { const x = i < 0 ? -7 : X(i), b = bays[i]; box.min.set(x - (i < 0 ? 3 : 1.6), 0, i < 0 ? -2 : -8); box.max.set(x + (i < 0 ? 3 : 1.6), b && b.now ? b.tall : i < 0 ? 2.7 : 0.4, NOSE + 0.5); if (ray.ray.intersectBox(box, hit)) { const q = hit.distanceTo(cam.position); if (q < d) { d = q; best = i; } } } if (best !== null) o.onPick(best); }; // -1 = veterán, kapacita = místo na prodej
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('wheel', e => { e.preventDefault(); if (view === 'all' && Math.abs(e.deltaX) > Math.abs(e.deltaY)) turn.x += e.deltaX * 0.03; else turn.zoom *= e.deltaY < 0 ? 1.1 : 0.9; clampTurn(); }, { passive: false });
    canvas.addEventListener('keydown', e => { const k = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08] }[e.key]; if (k) { if (view === 'all') turn.x += k[0] * 26; else turn.a += k[0]; turn.e += k[1]; e.preventDefault(); } else if (e.key === '+') turn.zoom *= 1.15; else if (e.key === '-') turn.zoom /= 1.15; else return; clampTurn(); });
    const ro = new ResizeObserver(size); ro.observe(host); const seen = () => { if (!document.hidden) wake(); }; document.addEventListener('visibilitychange', seen); shell(5); size(); people.forEach(pose); aim(true);

    return {
        slots, gl, scene, bays, people, VIEWS, get cap() { return cap; },
        look(n, snap) { if (typeof n === 'number') n = spot(n); if (n !== view) { view = n; turn = { a: 0, e: 0, x: 0, zoom: 1 }; } if (snap) aim(true); wake(); },
        slide(i) { turn.x = X(i) - VIEWS.all.x; clampTurn(); }, // v celé garáži dojede k místu i
        at(i, [x, y, z]) { const b = bays[i]; tv.set(i < 0 ? -7 + x : X(i) + x, y, z + (b ? b.z : 0)).project(cam); return [(tv.x + 1) / 2 * W, (1 - tv.y) / 2 * HH, tv.z < 1]; }, // bod u místa i na obrazovce, slouží štítkům
        inset(q) { inset = { left: 0, bottom: 0, top: 0, ...q }; wake(); },
        frame(sec = 0) { for (let i = 0; i < sec * 30; i++) step(1 / 30); people.forEach(pose); aim(true); gl.shadowMap.needsUpdate = true; draw(); }, // jeden snímek do obrázku
        dispose() { cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', seen); scene.traverse(q => { if (q.geometry) q.geometry.dispose(); }); pics.forEach(m => { m.map.dispose(); m.dispose(); }); gl.dispose(); canvas.remove(); }
    };
}
