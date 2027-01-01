// ============================================================
// VRÁTNICE 3D, nová podoba: brána, zařízená budka, vrátný, Brok, okolí, dokoupitelné věci a kamery
// Náhrada za createGate3d(X) z gate.js. Vrací totéž rozhraní (step, build, level, isOpen, settle, traffic, onCall, onGone) a navíc `kamera`.
// Stav hry jen čte přes funkce v `api` (výchozí jsou ty z gate.js) a nic v něm nemění. Popis je v podklady/PREDANI.md.
// Potřebuje: BaseKit, BASE_PAL, SEASON_BUILD, buildBaseLand, roomPerson.
// ============================================================

// Nová vylepšení, připojí se za GATE_UP_DB. Ceny jsou návrh.
const GATE_UP_DALSI = [
    { id: 'coffee', n: 'Automat na kávu', i: '☕', c: 14000, d: 'Stojí u budky. Po klepnutí uvaří kávu.' },
    { id: 'stop', n: 'Zastávka', i: '🚏', c: 22000, d: 'Přístřešek s lavičkou pro lidi, co jedou autobusem.' },
    { id: 'parking', n: 'Parkoviště pro návštěvy', i: '🅿️', c: 28000, d: 'Dvě místa hned za bránou a stojan na kola.' },
    { id: 'fountain', n: 'Kašna', i: '⛲', c: 32000, d: 'Tiše šumí vedle zastávky. V zimě má ledovou čepici.' },
    { id: 'scale', n: 'Silniční váha', i: '⚖️', c: 45000, d: 'Zváží každé auto, které přijede, a ukáže tuny na tabuli.' }
];
// Kamera místo jednoho pohledu shora: pět záběrů. at = kde visí, to = kam kouká. Záběr auto sleduje vůz, který zrovna jede.
const GATE_KAMERY = [
    { id: 'brana', n: 'Brána', at: [45, 6.7, 22.2], to: [54, 0.6, 23.2], fov: 62 },
    { id: 'dvur', n: 'Dvůr', at: [42, 9.5, 27], to: [4, 0, 17], fov: 52 },
    { id: 'rampy', n: 'Rampy', at: [-27, 8.5, 15], to: [-40, 0.8, -3], fov: 58 },
    { id: 'most', n: 'Most', at: [57.4, 6.4, 31.4], to: [86, 0.6, 22.6], fov: 50 },
    { id: 'auto', n: 'Sledovat auto', fov: 46 }
];
// Pohledy pro GATE_SPOTS: okolí je nové, ostatní zůstávají, jen budka má trochu větší záběr
const GATE_POHLEDY = {
    guard: { x: [46.6, 52], y: [1, 4.7], z: [15.4, 18.6], a: 0.5, e: 0.2 },
    around: { x: [45.6, 57], y: [0, 3], z: [29.6, 36.6], a: 1.75, e: 0.5 }
};

function createVratnice3d(X, api = {}) {
    const { T, scene, picks, meshes, drop, make2, sign, pickGeo, pickMat, outdoor } = X, P = BASE_PAL, CORNER = [59, 15.8];
    const A = {
        gate: () => getGate(), color: i => GATE_COLORS[i][1], season: () => getSeason().id, mine: () => isGateMine(), live: typeof gateLive === 'undefined' ? {} : gateLive,
        hud: () => updateGateHud(), sound: k => gateSound(k), call: (c, way) => onGateCall(c.v.model && !c.guest ? c.v.model : GATE_GUESTS[c.v.guest] ? GATE_GUESTS[c.v.guest].n : 'auto', way, c.guest ? c.v.guest : -1),
        name: c => c.guest ? (GATE_GUESTS[c.v.guest] || {}).n || 'Návštěva' : c.v.model || 'Auto', weight: null, onPass: null, phone: false, calm: false, land: true, ...api
    }, live = A.live;
    const WHITE = '#f4f6fa', STEEL = '#c3cad9', SLAB = '#aeb4c6', WOOD = '#a5723f', DARK = '#1b2036';
    const mix = (a, b, t) => '#' + new T.Color(a).lerp(new T.Color(b), t).getHexString();
    let group = null, sig = '', p = 0, target = 0, near = [], leaves = [], arms = [], beacons = [], flags = [], eye = null, clock = 0, movingSound = false, brew = 0, brewCup = null, jets = [], board = null, up = {}, first = true;
    const cars = new Map(); // vozy u brány: co už kamera a váha zapsaly
    const pick = (id, w, h, d, x, y, z) => { const m = new T.Mesh(pickGeo, pickMat); m.scale.set(w, h, d); m.position.set(x, y + h / 2, z); m.userData = { id }; m.updateMatrixWorld(); picks.add(m); return m; };
    pick('gate', 1.6, 7, 10.5, 44.4, 0, 23.6); pick('gate:guard', 4.4, 5.4, 4.4, 49.1, 0, 16.3); const dogPick = pick('gate:dog', 2.4, 2, 2.4, 53.4, 0, 17.8); pick('gate:season', 7, 4, 3.4, CORNER[0], 0, CORNER[1]);
    const more = { coffee: pick('gate:coffee', 1.2, 2.5, 1, 46.4, 0, 17.65), fountain: pick('gate:fountain', 3, 2.6, 3, 55, 0, 34.9), scale: pick('gate:scale', 1.6, 2.8, 0.8, 57, 0, 18.35) };
    if (A.land) buildBaseLand(X);

    // Průhledné sklo: ostatní skla ve hře jsou plná, tady je potřeba vidět dovnitř
    const paneMat = new T.MeshPhongMaterial({ color: '#cfeaff', transparent: true, opacity: 0.17, shininess: 90, specular: '#ffffff', depthWrite: false }), skinMat = X.mats.solid.clone(), roomMat = X.mats.solid.clone(), clothMat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    // Lidé a vybavení budky v noci nezhasnou: k barvě se přičte kousek jí samé podle toho, jak je venku tma
    const warm = { value: 0 }; for (const m of [skinMat, roomMat]) m.onBeforeCompile = s => { s.uniforms.warm = warm; s.fragmentShader = 'uniform float warm;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor * vec3(1.0, 0.86, 0.66) * warm;'); };
    X.mats.room = roomMat;
    const waterMat = new T.MeshPhongMaterial({ color: '#bfeaff', transparent: true, opacity: 0.6, shininess: 100, depthWrite: false });

    // --- Cedulky, které umí jen kreslené plátno ---
    const canvasMat = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; draw(x, w, h); const m = new T.MeshBasicMaterial({ map: t }); m.redo = d => { d(x, w, h); t.needsUpdate = true; }; return m; };
    const FONT = 'Barlow, Inter, Arial, sans-serif', round = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
    const busSign = canvasMat(128, 160, (x, w, h) => { x.fillStyle = '#1d5fae'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; round(x, 16, 14, 96, 84, 12); x.fill(); x.fillStyle = '#1d5fae'; round(x, 26, 24, 76, 34, 6); x.fill(); for (const a of [36, 80]) { round(x, a, 72, 14, 10, 4); x.fill(); } x.fillStyle = '#fff'; for (const a of [28, 84]) { round(x, a, 94, 16, 14, 4); x.fill(); } x.font = `800 25px ${FONT}`; x.textAlign = 'center'; x.fillText('ZASTÁVKA', 64, 142, 116); });
    const parkSign = canvasMat(128, 128, (x, w, h) => { x.fillStyle = '#1d5fae'; x.fillRect(0, 0, w, h); x.strokeStyle = '#fff'; x.lineWidth = 6; round(x, 7, 7, 114, 114, 14); x.stroke(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `800 78px ${FONT}`; x.fillText('P', 64, 82); x.font = `800 21px ${FONT}`; x.fillText('NÁVŠTĚVY', 64, 108); });
    const mapSign = canvasMat(256, 160, (x, w, h) => { x.fillStyle = '#e9e2cc'; x.fillRect(0, 0, w, h); x.fillStyle = '#9cc7a4'; round(x, 12, 12, 232, 136, 10); x.fill(); x.fillStyle = '#5c6178'; round(x, 22, 60, 150, 46, 6); x.fill(); x.fillStyle = '#6db5da'; x.fillRect(178, 12, 34, 136); x.fillStyle = '#5c6178'; x.fillRect(160, 76, 84, 13); x.fillStyle = '#1c2f63'; for (const [a, b, c, d] of [[34, 26, 26, 24], [74, 22, 34, 28], [122, 28, 32, 22], [40, 114, 44, 20]]) x.fillRect(a, b, c, d); x.fillStyle = '#e0303f'; x.beginPath(); x.arc(160, 70, 9, 0, 7); x.fill(); });
    const boardMat = canvasMat(320, 160, () => {});
    function writeBoard(kg, name) {
        boardMat.redo((x, w, h) => { x.fillStyle = '#12141d'; x.fillRect(0, 0, w, h); x.fillStyle = '#8a93ad'; x.font = `700 26px ${FONT}`; x.textAlign = 'left'; x.fillText(kg ? name : 'VÁHA', 18, 38, 284); x.fillStyle = kg ? '#ffc857' : '#4b5268'; x.textAlign = 'right'; x.font = `800 84px ${FONT}`; x.fillText(kg ? (kg / 1000).toFixed(1).replace('.', ',') : '0,0', 246, 126); x.font = `800 48px ${FONT}`; x.fillText('t', 296, 126); });
    }
    writeBoard(0);

    // --- Kamery ---
    const eyeCam = new T.PerspectiveCamera(60, 1.6, 0.5, 420), small = A.phone ? [192, 120] : [320, 200];
    let screenRT = null, shotRT = null, screenAt = -99, screenNo = 0, lastCar = null;
    const newRT = ([w, h]) => new T.WebGLRenderTarget(w, h, { samples: 2 });
    const wall = new T.MeshBasicMaterial({ color: '#ffffff' });
    const sky = () => mix('#8cc4ee', '#141a38', Math.min(1, X.night ? X.night() : 0));
    function aimCam(id, size) {
        const c = GATE_KAMERY.find(k => k.id === id) || GATE_KAMERY[0]; let at = c.at, to = c.to;
        if (!at) { // sleduje vůz zepředu z boku, bez vozu se dívá na bránu
            const g = lastCar && lastCar.g; if (!g || !g.visible) return aimCam('brana', size);
            const a = g.rotation.y, side = Math.cos(a) > 0.4 ? -1 : 1, dx = Math.sin(a), dz = Math.cos(a); at = [g.position.x + dx * 15 + dz * 6 * side, 5.4, g.position.z + dz * 15 - dx * 6 * side]; to = [g.position.x + dx * 1.5, 1.5, g.position.z + dz * 1.5];
            const nose = g.position.x + dx * (lastCar.rig ? lastCar.rig.front : 5); if (Math.abs(dx) > 0.8 && (nose - 44) * (at[0] - 44) < 0 && p < 0.9) { at = dx < 0 ? [45.5, 3.1, 27.4] : [43.2, 3.1, 19.8]; to = [nose - dx * 1.6, 1.5, g.position.z]; } // mezi kamerou a vozem je zavřená brána, tak ho vyfotí od ní
        }
        eyeCam.fov = at[1] === 3.1 ? 64 : c.fov; eyeCam.aspect = size[0] / size[1]; eyeCam.position.set(...at); eyeCam.lookAt(...to); eyeCam.updateProjectionMatrix();
    }
    const oldClear = new T.Color();
    function renderCam(rt) { // nakreslí scénu do paměti a všechno vrátí, jak bylo
        const gl = X.gl, was = gl.getRenderTarget(), a = gl.getClearAlpha(), hid = []; gl.getClearColor(oldClear); gl.setClearColor(sky(), 1); for (const o of [eye, screen]) if (o && o.visible) { o.visible = false; hid.push(o); }
        gl.setRenderTarget(rt); gl.clear(); gl.render(scene, eyeCam); gl.setRenderTarget(was); gl.setClearColor(oldClear, a); hid.forEach(o => { o.visible = true; });
    }
    const GAMMA = new Uint8ClampedArray(256).map((_, i) => { const v = i / 255; return 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055); });
    const kamera = {
        list: GATE_KAMERY, has: () => !!up.camera, car: () => lastCar && lastCar.g.visible ? A.name(lastCar) : '',
        // Nakreslí živý záběr do plátna v panelu. Stačí volat 2× až 8× za vteřinu, na telefonu 1× až 2×.
        draw(canvas, id) {
            if (!X.gl) return false; const [w, h] = small; if (!shotRT) shotRT = newRT(small); if (canvas.width !== w) { canvas.width = w; canvas.height = h; }
            aimCam(id, small); renderCam(shotRT); const buf = kamera.buf = kamera.buf || new Uint8Array(w * h * 4); X.gl.readRenderTargetPixels(shotRT, 0, 0, w, h, buf);
            const x = canvas.getContext('2d'), img = x.createImageData(w, h), d = img.data; for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) { const s = ((h - 1 - y) * w + i) * 4, q = (y * w + i) * 4; d[q] = GAMMA[buf[s]]; d[q + 1] = GAMMA[buf[s + 1]]; d[q + 2] = GAMMA[buf[s + 2]]; d[q + 3] = 255; }
            x.putImageData(img, 0, 0); return true;
        },
        photo(c) { const keep = lastCar, k = document.createElement('canvas'); lastCar = c; const ok = kamera.draw(k, 'auto'); lastCar = keep; return ok ? k.toDataURL('image/jpeg', 0.8) : ''; }
    };

    // --- Lidé a Brok: stojí pořád, při koupi vylepšení se nestaví znovu ---
    const people = [];
    function person(look, x, y, z, a, scale, extra) {
        const b = roomPerson(T, look, skinMat), o = { ...b, pose: { la: 0, ra: 0, lz: 0, rz: 0, hx: 0, hy: 0, up: 0, sit: 0 }, x, y, z, a, go: 0, ph: 0 };
        b.mesh.castShadow = true; b.mesh.scale.setScalar(scale); b.mesh.position.set(x, y, z); b.mesh.rotation.y = a; if (extra) b.bones[2].add(extra); scene.add(b.mesh); people.push(o); return o;
    }
    function applyPose(o, g, k, prop = 0) {
        const q = o.pose, B = o.bones; for (const n in q) q[n] += ((g[n] || 0) - q[n]) * k; const s = q.sit, w = Math.sin(o.ph) * 0.5 * o.go;
        B[0].position.y = -s * 0.38 + Math.abs(Math.cos(o.ph)) * 0.03 * o.go; B[1].rotation.x = q.up + Math.sin(clock * 1.4 + o.x) * 0.008; B[2].rotation.set(q.hx, q.hy, 0); B[3].rotation.set(q.ra - w * 0.7, 0, q.rz); B[4].rotation.set(q.la + w * 0.7, 0, q.lz);
        B[5].rotation.x = -s * 1.52 + w; B[6].rotation.x = -s * 1.52 - w; B[7].rotation.x = s * 1.5 + Math.max(0, -w) * 0.9; B[8].rotation.x = s * 1.5 + Math.max(0, w) * 0.9; for (let i = 9; i < 13; i++) B[i].scale.setScalar(prop === i ? 1 : 0.0001); B[12].rotation.x = -q.ra - 0.5;
        o.mesh.position.set(o.x, o.y, o.z); o.mesh.rotation.y = o.a;
    }
    const face = make2(k => { // knír, odznak na čepici a lesklý kšilt patří na hlavu
        for (const s of [-1, 1]) k.add('solid', '#8b8f9d', new T.SphereGeometry(0.075, 10, 6).scale(1.25, 0.55, 0.6), s * 0.065, 0.158, 0.262, 0, 0, s * -0.3);
        k.box('solid', '#15171f', 0.4, 0.035, 0.24, 0, 0.383, 0.31).box('solid', P.gold, 0.6, 0.04, 0.02, 0, 0.42, 0.29).cyl('solid', '#1c2f63', 0.35, 0.29, 0.1, 0, 0.53, -0.01, 18).add('solid', P.gold, new T.CylinderGeometry(0.06, 0.06, 0.03, 8), 0, 0.5, 0.3, Math.PI / 2);
    });
    const HOME = [49.75, 16.75, 0.45], DESK = [49.25, 15.55, Math.PI];
    const guard = person({ h: 'short', hair: '#8b8f9d', skin: '#e8b58c', top: '#24407f', pants: '#20263d', shirt: WHITE, tie: P.gold, badge: true, cap: '#1c2f63' }, HOME[0], 1.12, HOME[1], HOME[2], 1.1, face);
    const waiting = person({ h: 'long', hair: '#7a4a2c', skin: '#f0c4a0', top: '#3fa06a', pants: '#39436b' }, 55.5, 0.16, 31.86, Math.PI, 1, null);
    guard.act = 'look'; guard.left = 6; guard.to = HOME;

    const dog = new T.Group(), D = (fn, par = dog, x = 0, y = 0, z = 0) => { const m = make2(fn); m.position.set(x, y, z); par.add(m); return m; }, egg = (k, c, r, sx, sy, sz, x, y, z, rx = 0) => k.add('solid', c, new T.SphereGeometry(r, 12, 9).scale(sx, sy, sz), x, y, z, rx);
    const FUR = '#b5763f', CREAM = '#f1dcc0', EAR = '#7a4a26';
    D(k => { egg(k, FUR, 0.3, 0.86, 0.92, 1.05, 0, 0.62, 0.24); egg(k, FUR, 0.27, 0.86, 0.9, 1.15, 0, 0.6, -0.24); egg(k, CREAM, 0.24, 0.8, 0.95, 0.7, 0, 0.57, 0.4); for (const [x, z] of [[-0.15, 0.32], [0.15, 0.32], [-0.15, -0.36], [0.15, -0.36]]) { k.cyl('solid', FUR, 0.075, 0.06, 0.42, x, 0.06, z, 8); egg(k, CREAM, 0.085, 1, 0.6, 1.3, x, 0.05, z + 0.03); } });
    const dogHead = D(k => { egg(k, FUR, 0.27, 0.95, 0.92, 0.95, 0, 0.1, 0.08); egg(k, CREAM, 0.15, 0.95, 0.72, 1.25, 0, 0.02, 0.3); egg(k, '#1b1b22', 0.055, 1.2, 0.85, 0.8, 0, 0.09, 0.47); for (const s of [-1, 1]) { k.ball('solid', '#1b1b22', 0.04, s * 0.1, 0.17, 0.305); egg(k, EAR, 0.12, 0.5, 1.45, 0.95, s * 0.25, 0.04, 0.04); k.box('solid', '#1b1b22', 0.05, 0.015, 0.02, s * 0.03, -0.035, 0.475); } k.add('solid', '#e0303f', new T.TorusGeometry(0.2, 0.04, 6, 16), 0, -0.15, -0.02, 1.25).ball('solid', P.gold, 0.055, 0, -0.24, 0.2); }, dog, 0, 0.98, 0.42);
    const dogTail = D(k => { k.add('solid', FUR, new T.CapsuleGeometry(0.055, 0.36, 3, 7), 0, 0.2, -0.05, -0.35).ball('solid', CREAM, 0.07, 0, 0.42, -0.13); }, dog, 0, 0.72, -0.48);
    dog.scale.setScalar(1.12); dog.position.set(53.4, 0, 17.9); dog.rotation.y = 0.5; scene.add(dog);

    // Živý obraz na zdi v budce
    const screen = new T.Mesh(new T.PlaneGeometry(1.36, 0.85), wall); screen.position.set(49.55, 3.12, 14.53); scene.add(screen);
    const idle = canvasMat(256, 160, (x, w, h) => { x.fillStyle = '#17223f'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffc21a'; x.textAlign = 'center'; x.font = `800 30px ${FONT}`; x.fillText('VRÁTNICE', w / 2, 74); x.fillStyle = '#8fb4e8'; x.font = `700 17px ${FONT}`; x.fillText('Dobrý den', w / 2, 104); });

    // --- Části stavby ---
    function buildGate(k, c) {
        const light = mix(c, '#ffffff', 0.16), deep = mix(c, '#0b1020', 0.35);
        for (const z of [18.6, 28.6]) {
            k.box('bare', P.concrete, 1.4, 0.55, 1.4, 44, 0, z).box('bare', '#c5cad8', 1.24, 0.12, 1.24, 44, 0.55, z).box('solid', c, 1, 4.6, 1, 44, 0.6, z);
            for (const s of [-1, 1]) k.box('solid', light, 0.06, 3.6, 0.62, 44 + s * 0.5, 1.05, z).box('bare', deep, 0.05, 0.05, 0.5, 44 + s * 0.54, 1.5, z);
            k.box('solid', WHITE, 1.16, 0.16, 1.16, 44, 5.04, z); // svítidla na sloupcích
            for (const s of [-1, 1]) k.box('bare', DARK, 0.16, 0.1, 0.34, 44 + s * 0.6, 4.02, z).box('neon', '#ffe3a1', 0.13, 0.42, 0.26, 44 + s * 0.6, 3.6, z).box('bare', DARK, 0.16, 0.08, 0.34, 44 + s * 0.6, 3.52, z);
        }
        k.box('solid', c, 1.16, 1.62, 11.3, 44, 5.2, 23.6).box('solid', deep, 1.3, 0.16, 11.5, 44, 6.82, 23.6).box('solid', WHITE, 1.36, 0.08, 11.56, 44, 6.98, 23.6);
        for (const s of [-1, 1]) { k.box('neon', P.gold, 0.05, 0.07, 10.7, 44 + s * 0.6, 5.27, 23.6).box('neon', P.gold, 0.05, 0.07, 10.7, 44 + s * 0.6, 6.69, 23.6); for (const z of [-5.32, 5.32]) k.box('neon', P.gold, 0.05, 1.49, 0.07, 44 + s * 0.6, 5.27, 23.6 + z); }
        // kolejnice, po které křídla jezdí, a nízký plot vedle brány
        k.box('bare', '#6c7389', 0.16, 0.05, 18.6, 44.85, 0, 23.6);
        for (const [a, b] of [[14.1, 17.7], [29.5, 37]]) { const n = Math.round((b - a) / 1.8), w = (b - a) / n; k.box('bare', SLAB, 0.4, 0.42, b - a, 44, 0, (a + b) / 2); for (let i = 0; i <= n; i++) k.box('solid', c, 0.2, 1.5, 0.2, 44, 0.3, a + i * w); for (const y of [0.62, 1.55]) k.box('solid', c, 0.08, 0.09, b - a, 44, y, (a + b) / 2); for (let i = 0; i < (b - a) / 0.3; i++) k.box('solid', '#dfe5f2', 0.05, 0.95, 0.05, 44, 0.62, a + 0.15 + i * 0.3); }
    }
    function leaf(k, c, s) { // střed křídla je v nule, hrana u středu brány je na -s
        const e = -s * 2.32, L = 4.66; for (const y of [0.2, 1, 2.95]) k.box('solid', c, 0.15, 0.18, L, 0, y, 0); for (const z of [-2.24, 2.24]) k.box('solid', c, 0.17, 3.05, 0.18, 0, 0.18, z);
        k.box('solid', mix(c, '#ffffff', 0.12), 0.07, 0.64, L - 0.3, 0, 0.37, 0); for (let i = 1; i < 14; i++) k.cyl('solid', '#e4e9f4', 0.045, 0.045, 1.8, 0, 1.15, -2.24 + i * 0.32, 6);
        k.add('solid', P.gold, new T.TorusGeometry(0.72, 0.075, 6, 14, Math.PI), 0, 2.05, e, 0, Math.PI / 2, s * Math.PI / 2).add('solid', c, new T.CylinderGeometry(0.66, 0.66, 0.11, 14, 1, false, s > 0 ? Math.PI : 0, Math.PI), 0, 2.05, e, 0, 0, Math.PI / 2);
        for (const z of [-1.8, 1.8]) k.tube('bare', DARK, 0.12, 0.12, 0, 0.12, z, 'x', 10); k.box('neon', '#ff5a4a', 0.19, 0.09, 0.16, 0, 3.25, -s * 2.24);
    }
    function buildBooth(k, c, big) {
        const B = 1.1, light = mix(c, '#ffffff', 0.16);
        // chodníček, sokl a schody
        k.box('bare', '#b9bfcf', 7.3, 0.1, 4.7, 49.2, -0.04, 16.15); for (let i = 0; i < 5; i++) k.box('bare', '#a3aabd', 0.05, 0.02, 4.7, 46.7 + i * 1.3, 0.055, 16.15);
        k.box('bare', P.concrete, 4.3, B, 4.2, 49.1, 0, 16.2).box('bare', '#c5cad8', 4.42, 0.12, 4.32, 49.1, B - 0.1, 16.2); for (let i = 0; i < 6; i++) k.box('bare', '#868da2', 0.05, 0.66, 0.04, 47.4 + i * 0.68, 0.18, 18.31);
        for (let i = 0; i < 3; i++) k.box('bare', '#b6bbcb', 0.42, 0.35 * (i + 1), 1.5, 45.85 + i * 0.4, 0, 15.5); k.box('solid', WHITE, 0.07, 0.95, 0.07, 45.75, 0.35, 16.18).box('solid', WHITE, 1.3, 0.07, 0.07, 46.35, 1.62, 16.18, 0, 0, 0.62).box('solid', WHITE, 0.07, 0.95, 0.07, 46.9, 1.1, 16.18);
        // stěny: vepředu a k cestě okna, vzadu a u brány plné, se světlým vnitřkem
        k.box('solid', WHITE, 3.8, 0.9, 0.16, 49.1, B, 18.06).box('solid', WHITE, 0.16, 0.9, 3.8, 50.96, B, 16.2).box('solid', WHITE, 3.8, 2.95, 0.16, 49.1, B, 14.34).box('solid', WHITE, 0.16, 2.95, 1.6, 47.24, B, 17.3).box('solid', WHITE, 0.16, 0.6, 2.2, 47.24, 3.45, 15.4).box('bare', '#5d3d28', 0.1, 2.3, 1.05, 47.24, B, 15.4).box('solid', WHITE, 0.16, 2.95, 0.55, 47.24, B, 14.6).box('bare', P.gold, 0.14, 0.05, 0.2, 47.2, 2.2, 15.75);
        k.box('neon', '#f0d5a4', 3.5, 2.8, 0.03, 49.1, B + 0.04, 14.45).box('neon', '#e2c08a', 0.03, 2.8, 3.5, 47.36, B + 0.04, 16.2).box('room', '#8a5f3c', 3.6, 0.04, 3.6, 49.1, B, 16.2); for (let i = 0; i < 6; i++) k.box('bare', '#7a5233', 0.03, 0.012, 3.6, 47.7 + i * 0.6, B + 0.04, 16.2);
        k.box('solid', c, 3.96, 0.34, 0.06, 49.1, 1.32, 18.16).box('solid', c, 0.06, 0.34, 3.96, 51.06, 1.32, 16.2).box('neon', P.gold, 3.96, 0.05, 0.07, 49.1, 1.68, 18.16).box('neon', P.gold, 0.07, 0.05, 3.96, 51.06, 1.68, 16.2);
        for (const [x, z] of [[47.28, 18.02], [50.94, 18.02], [50.94, 14.38]]) k.box('solid', WHITE, 0.22, 2.95, 0.22, x, B, z); k.box('solid', WHITE, 0.08, 2, 0.1, 48.7, 2, 18.04).box('solid', WHITE, 0.1, 2, 0.08, 50.95, 2, 16.1).box('bare', '#d7dcea', 4, 0.08, 0.2, 49.1, 1.99, 18.07).box('bare', '#d7dcea', 0.2, 0.08, 4, 50.97, 1.99, 16.2);
        // pult: ovládání brány se zeleným a červeným tlačítkem, telefon, sešit, lampička, hrnek
        k.box('room', '#7d5434', 3.4, 0.09, 0.72, 49.1, 2.02, 17.6).box('room', '#6b4529', 0.66, 0.09, 2.6, 50.56, 2.02, 15.95).box('room', '#efe7d8', 0.5, 0.03, 0.36, 49.95, 2.11, 17.55, 0.2).box('room', '#3b7fd1', 0.3, 0.02, 0.03, 50, 2.14, 17.5, 0.6);
        k.box('room', '#2b3252', 0.72, 0.16, 0.42, 48.55, 2.11, 17.6).cyl('neon', '#4fdc7a', 0.09, 0.09, 0.08, 48.38, 2.26, 17.62, 12).cyl('neon', '#ff5a4a', 0.09, 0.09, 0.08, 48.7, 2.26, 17.62, 12);
        k.box('room', '#d9342b', 0.36, 0.12, 0.28, 50.55, 2.11, 17.2).box('room', '#a8231c', 0.42, 0.08, 0.1, 50.55, 2.25, 17.2).cyl('room', '#ff8f3a', 0.08, 0.07, 0.17, 49.35, 2.11, 17.45, 10).cyl('room', DARK, 0.12, 0.13, 0.04, 47.75, 2.11, 17.5, 10).cyl('room', DARK, 0.02, 0.02, 0.5, 47.75, 2.13, 17.5, 5).add('room', P.gold, new T.ConeGeometry(0.17, 0.2, 12, 1, true), 47.82, 2.66, 17.5, 0, 0, 0.35).ball('neon', '#fff0c4', 0.07, 47.84, 2.6, 17.5);
        k.box('room', DARK, 0.05, 0.36, 0.5, 50.62, 2.18, 15.7).box('neon', '#8fdcff', 0.02, 0.29, 0.43, 50.585, 2.215, 15.7).box('room', DARK, 0.14, 0.09, 0.14, 50.64, 2.1, 15.7).box('room', '#39436b', 0.18, 0.03, 0.42, 50.35, 2.11, 15.7); // počítač
        k.box('room', '#4f8f63', 0.24, 0.02, 0.24, 50.6, 2.11, 14.95).cyl('room', '#e6ebf5', 0.12, 0.09, 0.2, 50.6, 2.11, 14.95, 10); for (let i = 0; i < 7; i++) k.add('room', i % 2 ? '#4f9f66' : '#3f8a57', new T.ConeGeometry(0.06, 0.42, 5), 50.6 + Math.cos(i * 0.9) * 0.1, 2.48, 14.95 + Math.sin(i * 0.9) * 0.1, Math.sin(i * 0.9) * 0.45, 0, -Math.cos(i * 0.9) * 0.45);
        // zadní stěna: obrazovka kamer, police se šanony, skříňka s kávovarem, klíče
        k.box('room', DARK, 1.5, 0.99, 0.07, 49.55, 2.625, 14.48).box('room', WOOD, 1.7, 0.75, 0.42, 49.2, B + 0.04, 14.68).box('room', '#c98d4f', 1.76, 0.06, 0.48, 49.2, 1.89, 14.7).box('room', '#8a5a34', 0.03, 0.55, 0.02, 49.2, 1.24, 14.9).box('room', DARK, 0.3, 0.42, 0.28, 48.62, 1.95, 14.68).box('neon', '#7be08f', 0.05, 0.05, 0.02, 48.72, 2.25, 14.83).cyl('room', '#6b3f25', 0.08, 0.08, 0.13, 48.62, 1.98, 14.86, 8).cyl('room', WHITE, 0.05, 0.045, 0.1, 48.98, 1.95, 14.78, 8).cyl('room', '#7fc4ff', 0.05, 0.045, 0.1, 49.14, 1.95, 14.74, 8);
        k.box('room', '#c98d4f', 0.78, 0.62, 0.05, 50.62, 2.86, 14.48); for (let i = 0; i < 12; i++) { const x = 50.35 + (i % 4) * 0.18, y = 3.3 - Math.floor(i / 4) * 0.18; k.box('room', '#8d93a8', 0.02, 0.05, 0.05, x, y, 14.53).box('room', ['#ff5c6c', '#ffc21a', '#38bdf8', '#4fdc7a'][i * 5 % 4], 0.055, 0.075, 0.02, x, y - 0.09, 14.55); }
        if (!big) { k.box('room', '#8a5a34', 0.24, 0.05, 1.5, 47.5, 3, 16.75); for (let i = 0; i < 8; i++) k.box('room', ['#3b7fd1', '#e0303f', '#4fae62', '#ffc21a'][i % 4], 0.2, 0.36, 0.13, 47.5, 3.05, 16.15 + i * 0.16); }
        k.tube('room', DARK, 0.2, 0.05, 48.4, 3.55, 14.47, 'z', 18).tube('room', WHITE, 0.17, 0.05, 48.4, 3.55, 14.48, 'z', 18).box('room', DARK, 0.02, 0.12, 0.02, 48.4, 3.55, 14.51).box('room', DARK, 0.09, 0.02, 0.02, 48.445, 3.54, 14.51);
        k.cyl('room', DARK, 0.24, 0.24, 0.05, 49.75, B + 0.04, 16.1, 10).cyl('room', '#8d93a8', 0.04, 0.04, 0.5, 49.95, B + 0.05, 16.05, 6).cyl('room', c, 0.24, 0.24, 0.09, 49.95, 1.62, 16.05, 14).box('neon', '#fff0c4', 1.5, 0.06, 0.36, 49.1, 3.96, 16.2); // stolička a světlo
        // střecha
        k.box('solid', c, 4.7, 0.34, 4.6, 49.1, 4.05, 16.2).box('neon', P.gold, 4.74, 0.08, 4.64, 49.1, 4.05, 16.2).box('solid', light, 4.5, 0.06, 4.4, 49.1, 4.37, 16.2);
        if (!big) k.box('solid', '#dfe5f2', 1, 0.5, 0.8, 48.2, 4.4, 15.2).tube('bare', DARK, 0.26, 0.04, 48.2, 4.65, 15.62, 'z', 14).cyl('solid', WHITE, 0.04, 0.05, 1.7, 50.7, 4.4, 14.6, 6).ball('neon', '#ff5a4a', 0.08, 50.7, 6.12, 14.6);
        else buildUpper(k, c, light);
    }
    // Druhé patro: odpočinková místnost, ochoz vepředu a terasa na východ
    function buildUpper(k, c, light) {
        const F = 4.42; k.box('solid', c, 1.75, 0.34, 4.6, 52.1, 4.05, 16.2).box('neon', P.gold, 1.78, 0.08, 4.64, 52.12, 4.05, 16.2); for (const z of [14.2, 18.2]) k.box('solid', WHITE, 0.2, 4.05, 0.2, 52.8, 0, z).box('bare', P.concrete, 0.4, 0.3, 0.4, 52.8, 0, z);
        for (let i = 0; i < 14; i++) k.box('bare', i % 2 ? '#b27d48' : '#a5723f', 0.44, 0.05, 4.5, 47 + i * 0.45, F - 0.02, 16.2); // prkna
        const z1 = 16.75, x0 = 47.1, x1 = 50.7, zm = (14.2 + z1) / 2, d = z1 - 14.2, xm = (x0 + x1) / 2;
        k.box('solid', WHITE, 3.6, 2.35, 0.14, xm, F, 14.2).box('solid', WHITE, 0.14, 2.35, d, x0, F, zm).box('neon', '#f0d5a4', 3.45, 2.25, 0.03, xm, F + 0.03, 14.29).box('neon', '#e2c08a', 0.03, 2.25, d - 0.15, x0 + 0.09, F + 0.03, zm);
        k.box('solid', WHITE, 2.35, 0.5, 0.12, x0 + 1.2, F, z1).box('solid', WHITE, 0.12, 0.5, d, x1, F, zm); for (const [x, z] of [[x0, z1], [x0 + 1.2, z1], [x0 + 2.4, z1], [x1, z1], [x1, 14.2], [x1, zm]]) k.box('solid', WHITE, 0.13, 2.35, 0.13, x, F, z); k.box('solid', WHITE, 3.7, 0.24, 0.14, xm, F + 2.11, z1).box('solid', WHITE, 0.14, 0.24, d, x1, F + 2.11, zm);
        // pohovka, stolek, lampa, police, obraz
        k.box('room', '#3b7fd1', 1.7, 0.4, 0.72, 48.25, F + 0.1, 14.75).box('room', '#3372bd', 1.7, 0.55, 0.22, 48.25, F + 0.42, 14.46).box('room', '#3372bd', 0.2, 0.62, 0.74, 47.42, F + 0.1, 14.75).box('room', '#3372bd', 0.2, 0.62, 0.74, 49.08, F + 0.1, 14.75).box('room', P.gold, 0.4, 0.34, 0.14, 47.8, F + 0.52, 14.68, 0.1, -0.25);
        k.cyl('room', '#c98d4f', 0.36, 0.36, 0.06, 48.3, F + 0.42, 15.65, 16).cyl('room', DARK, 0.04, 0.04, 0.42, 48.3, F, 15.65, 6).cyl('room', WHITE, 0.06, 0.05, 0.1, 48.2, F + 0.48, 15.6, 8).box('room', '#ff8f4a', 0.2, 0.03, 0.26, 48.42, F + 0.48, 15.7, 0.4).cyl('room', DARK, 0.03, 0.03, 1.4, 49.5, F, 14.6, 6).add('neon', '#ffe3a1', new T.CylinderGeometry(0.14, 0.24, 0.3, 12), 49.5, F + 1.5, 14.6);
        k.box('room', '#8a5a34', 0.72, 1.5, 0.3, 50.2, F, 14.46); for (let i = 0; i < 12; i++) k.box('room', ['#e0303f', '#38bdf8', '#ffc21a', '#4fae62', '#b48cff'][i % 5], 0.09, 0.3, 0.05, 49.93 + (i % 6) * 0.11, F + 0.3 + Math.floor(i / 6) * 0.55, 14.63);
        // střecha s přesahem nad ochoz
        k.box('solid', c, 4.5, 0.3, 4.55, 49.1, 6.77, 16.2).box('neon', P.gold, 4.54, 0.08, 4.59, 49.1, 6.77, 16.2).box('solid', light, 4.3, 0.06, 4.35, 49.1, 7.06, 16.2).cyl('solid', WHITE, 0.04, 0.06, 2.1, 50.5, 7.1, 14.8, 6).ball('neon', '#ff5a4a', 0.08, 50.5, 9.2, 14.8);
        for (const [x, z] of [[47.1, 18.3], [51.1, 18.3]]) k.box('solid', WHITE, 0.1, 2.4, 0.1, x, F, z);
        // zábradlí
        const rail = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 0.95), h = ax === bx; for (let i = 0; i <= n; i++) k.box('solid', c, 0.07, 1, 0.07, ax + (bx - ax) * i / n, F, az + (bz - az) * i / n); for (const y of [0.98, 0.12]) k.box('solid', y > 0.5 ? WHITE : c, h ? 0.1 : L, 0.07, h ? L : 0.1, (ax + bx) / 2, F + y, (az + bz) / 2); };
        rail(46.95, 18.42, 52.85, 18.42); rail(52.85, 14.05, 52.85, 18.42); rail(50.8, 14.05, 52.85, 14.05); rail(46.95, 16.85, 46.95, 18.42);
        // dalekohled na terase, květináč a slunečník
        k.cyl('bare', '#8d93a8', 0.05, 0.05, 0.95, 52.3, F, 17.8, 6).add('bare', DARK, new T.CylinderGeometry(0.1, 0.13, 0.62, 12), 52.36, F + 1.08, 17.86, Math.PI / 2 - 0.12, 0.7, 0, 0).add('bare', P.gold, new T.CylinderGeometry(0.135, 0.135, 0.05, 12), 52.52, F + 1.12, 18.08, Math.PI / 2, 0.7, 0);
        k.cyl('bare', '#e07a4a', 0.24, 0.17, 0.36, 51.1, F, 14.55, 10).add('bare', '#4f9f66', new T.IcosahedronGeometry(0.34, 1), 51.1, F + 0.62, 14.55);
        k.cyl('bare', WHITE, 0.04, 0.04, 2.2, 51.85, F, 15.7, 6); for (let i = 0; i < 8; i++) k.add('solid', i % 2 ? WHITE : '#ff6b5c', new T.ConeGeometry(1.05, 0.42, 2, 1, true, i * Math.PI / 4, Math.PI / 4), 51.85, F + 2.2, 15.7); k.cyl('bare', '#c98d4f', 0.38, 0.38, 0.05, 51.85, F + 0.62, 15.7, 16).cyl('bare', WHITE, 0.05, 0.04, 0.1, 51.7, F + 0.67, 15.75, 8);
    }
    const flower = (k, x, y, z, i) => { const f = ['#ff6bb5', '#ffd166', '#ff5c6c', '#ffffff', '#b48cff'][i % 5], h = 0.36 + (i * 7 % 3) * 0.05; k.cyl('bare', '#3f8a57', 0.025, 0.03, h, x, y, z, 4); for (const s of [-1, 1]) k.add('bare', '#4f9f66', new T.ConeGeometry(0.05, 0.24, 4), x + s * 0.06, y + 0.13, z, 0, 0, -s * 0.5); i % 3 ? k.add('bare', f, new T.SphereGeometry(0.15, 7, 5).scale(1, 0.75, 1), x, y + h + 0.06, z).ball('bare', '#ffb52e', 0.06, x, y + h + 0.17, z) : k.add('bare', f, new T.CylinderGeometry(0.15, 0.08, 0.2, 6), x, y + h + 0.08, z); };
    function buildAround(k, c, winter) {
        // chodník podél cesty s obrubníkem, dvě lampy a lavička patří k základu
        const cut = up.parking ? [[45.3, 46.3], [51.5, 57]] : [[45.3, 57]]; for (const [a, b] of cut) { k.box('bare', '#b9bfcf', b - a, 0.16, 1.75, (a + b) / 2, -0.06, 30.2).box('bare', '#e3e7f0', b - a, 0.2, 0.16, (a + b) / 2, -0.06, 29.28); for (let x = a + 0.9; x < b - 0.2; x += 0.9) k.box('bare', '#a3aabd', 0.04, 0.02, 1.7, x, 0.095, 30.2); }
        const lamp = (x, z, s) => { k.cyl('solid', DARK, 0.17, 0.22, 0.35, x, 0, z, 10).cyl('solid', DARK, 0.06, 0.09, 4.4, x, 0.3, z, 8).box('solid', DARK, 0.1, 0.1, 1, x, 4.62, z + s * 0.4).box('solid', DARK, 0.42, 0.1, 0.62, x, 4.58, z + s * 0.75).box('lit', '#ffe6b0', 0.34, 0.06, 0.52, x, 4.53, z + s * 0.75); }; lamp(45.7, 30.5, -1); lamp(57, 30.6, -1);
        const bench = (x, z, ry) => { k.at(x, 0, z, ry); for (const s of [-1, 1]) k.box('solid', DARK, 0.08, 0.45, 0.46, s * 0.75, 0, 0).box('solid', DARK, 0.08, 0.6, 0.07, s * 0.75, 0.42, -0.24, 0, -0.16); for (let i = 0; i < 3; i++) k.box('solid', WOOD, 1.8, 0.06, 0.13, 0, 0.45, 0.16 - i * 0.16); for (let i = 0; i < 2; i++) k.box('solid', WOOD, 1.8, 0.13, 0.05, 0, 0.62 + i * 0.2, -0.25 - i * 0.03, 0, -0.16); k.at(); };
        if (up.fountain) bench(52.95, 34.6, 0.95); else bench(54.4, 34.2, 0.3); k.cyl('solid', c, 0.24, 0.2, 0.72, 52.25, 0.02, up.stop ? 32.7 : 33.4, 10).cyl('solid', DARK, 0.27, 0.27, 0.08, 52.25, 0.74, up.stop ? 32.7 : 33.4, 10);
        if (up.flowers) {
            const bed = (x, z, n, sx, sz) => { const long = sx > sz; k.box('solid', '#8a5a3a', sx, 0.34, sz, x, 0, z).box('solid', '#a5723f', sx + 0.08, 0.08, sz + 0.08, x, 0.28, z).box('bare', '#4a3324', sx - 0.12, 0.03, sz - 0.12, x, 0.345, z); for (let i = 0; i < n; i++) { const t = (i / (n - 1) - 0.5) * ((long ? sx : sz) - 0.4), w = (i % 2 - 0.5) * 0.18; flower(k, x + (long ? t : w), 0.35, z + (long ? w : t), i); } };
            bed(49.1, 18.6, 13, 4, 0.42); bed(51.75, 16.2, 11, 0.55, 3.4); bed(48.8, 37, 17, 6, 0.7);
            for (const x of [46, 52.2, 57]) { const z = x === 57 ? 32 : 31.45; k.cyl('solid', '#e07a4a', 0.42, 0.3, 0.55, x, 0, z, 12).cyl('bare', '#4a3324', 0.36, 0.36, 0.03, x, 0.54, z, 12); for (let i = 0; i < 6; i++) flower(k, x + Math.cos(i * 1.05) * 0.22, 0.55, z + Math.sin(i * 1.05) * 0.22, i + 1); }
        }
        if (up.dog) { // bouda, miska a kost
            const x = 54.6, z = 15.7; k.box('solid', '#b5723f', 1.7, 1.15, 1.5, x, 0.12, z).box('bare', '#8a5429', 1.9, 0.14, 1.7, x, 0, z); for (let i = 0; i < 3; i++) k.box('bare', '#99602f', 1.72, 0.03, 1.52, x, 0.4 + i * 0.28, z); const gable = new T.Shape(); gable.moveTo(-0.85, 0); gable.lineTo(0.85, 0); gable.lineTo(0, 0.8); gable.closePath(); k.add('solid', '#b5723f', new T.ExtrudeGeometry(gable, { depth: 1.5, bevelEnabled: false }), x, 1.27, z - 0.75);
            for (const s of [-1, 1]) k.box('solid', c, 1.36, 0.12, 1.9, x + s * 0.5, 1.6, z, 0, 0, -s * 0.756); k.box('bare', '#1b1b22', 0.66, 0.62, 0.04, x, 0.14, z + 0.76).add('bare', '#1b1b22', new T.CylinderGeometry(0.33, 0.33, 0.04, 14), x, 0.76, z + 0.76, Math.PI / 2).cyl('solid', '#38a3d9', 0.2, 0.25, 0.13, 53.2, 0.06, 16.4, 12).cyl('bare', '#8fd4f2', 0.17, 0.17, 0.02, 53.2, 0.18, 16.4, 12).tube('bare', WHITE, 0.035, 0.3, 54, 0.1, 17, 'x', 6); for (const s of [-1, 1]) for (const q of [-1, 1]) k.ball('bare', WHITE, 0.055, 54 + s * 0.15, 0.1, 17 + q * 0.05);
        }
        if (up.coffee) { // automat vedle budky
            const x = 46.4, z = 17.55; k.box('solid', '#5a3524', 0.98, 2.1, 0.7, x, 0.06, z).box('solid', c, 1.04, 0.2, 0.76, x, 2.12, z).box('neon', '#ffcf8a', 0.82, 0.42, 0.03, x, 1.62, z + 0.35).box('bare', '#2a1a12', 0.42, 0.5, 0.05, x - 0.17, 0.85, z + 0.34).box('neon', '#fff0c4', 0.38, 0.05, 0.03, x - 0.17, 1.28, z + 0.365).box('bare', STEEL, 0.38, 0.04, 0.16, x - 0.17, 0.87, z + 0.4); for (let i = 0; i < 4; i++) k.box('neon', ['#ff8f3a', '#ffd166', '#c98d4f', '#8fdcff'][i], 0.14, 0.09, 0.03, x + 0.26, 1.36 - i * 0.14, z + 0.36);
            k.cyl('bare', WHITE, 0.17, 0.12, 0.2, x - 0.02, 1.7, z + 0.37, 12).cyl('bare', '#6b3f25', 0.14, 0.14, 0.02, x - 0.02, 1.89, z + 0.37, 12);
        }
        if (up.parking) {
            k.box('bare', '#565c76', 5.2, 0.1, 7.3, 48.9, -0.06, 32.85); for (const x of [46.35, 48.9, 51.45]) k.box('bare', WHITE, 0.12, 0.02, 4.8, x, 0.04, 33.9); for (const x of [47.62, 50.18]) k.box('bare', P.gold, 1.6, 0.14, 0.2, x, 0.04, 36.1);
            k.box('solid', DARK, 0.09, 2.5, 0.09, 45.75, 0, 32).box('solid', DARK, 1, 1, 0.06, 45.75, 2.1, 31.97); const car = '#e8604c', gl = '#2c3f63', x = 47.62, z = 33.85; // malé auto návštěvy
            k.box('solid', car, 1.66, 0.5, 3.5, x, 0.32, z).add('solid', car, new T.CylinderGeometry(0.72, 1.1, 0.62, 4, 1).rotateY(Math.PI / 4).scale(1.02, 1, 1.32), x, 1.12, z + 0.15).box('glass', gl, 1.2, 0.36, 0.05, x, 0.94, z - 0.88, 0, 0.42).box('glass', gl, 1.2, 0.36, 0.05, x, 0.94, z + 1.18, 0, -0.42).box('solid', car, 1.02, 0.06, 1.3, x, 1.41, z + 0.15).box('bare', DARK, 1.72, 0.16, 3.56, x, 0.26, z); for (const s of [-1, 1]) { k.box('glass', gl, 0.05, 0.34, 1.55, x + s * 0.7, 0.95, z + 0.15, 0, 0, s * 0.42); for (const q of [-1.1, 1.1]) k.tube('bare', '#191c28', 0.33, 0.22, x + s * 0.75, 0.33, z + q, 'x', 14).tube('bare', STEEL, 0.17, 0.24, x + s * 0.75, 0.33, z + q, 'x', 10); k.box('bare', '#ff5a4a', 0.3, 0.13, 0.05, x + s * 0.62, 0.6, z - 1.74).box('lit', '#fff0c4', 0.3, 0.14, 0.05, x + s * 0.6, 0.58, z + 1.74); } k.box('bare', WHITE, 0.42, 0.12, 0.03, x, 0.46, z - 1.79);
            for (let i = 0; i < 3; i++) k.add('solid', STEEL, new T.TorusGeometry(0.34, 0.035, 5, 10, Math.PI), 50 + i * 0.55, 0.38, 35.5, 0, Math.PI / 2, 0).box('solid', STEEL, 0.07, 0.38, 0.07, 50 + i * 0.55, 0, 35.84).box('solid', STEEL, 0.07, 0.38, 0.07, 50 + i * 0.55, 0, 35.16); bike(k, 50.28, 35.3);
        }
        if (up.stop) {
            k.box('bare', '#b9bfcf', 5, 0.16, 1.5, 54.5, -0.06, 31.75); for (const x of [53.3, 56.5]) for (const z of [31.05, 32.35]) k.box('solid', c, 0.1, 2.6, 0.1, x, 0.08, z); k.box('solid', c, 3.6, 0.14, 1.75, 54.9, 2.66, 31.7).box('neon', P.gold, 3.64, 0.06, 1.79, 54.9, 2.64, 31.7).box('solid', c, 3.2, 0.08, 0.06, 54.9, 0.35, 32.38).box('solid', c, 3.2, 0.08, 0.06, 54.9, 2.4, 32.38).box('neon', '#fff0c4', 2, 0.05, 0.16, 54.9, 2.6, 31.7);
            for (let i = 0; i < 3; i++) k.box('bare', WOOD, 2.5, 0.06, 0.13, 54.9, 0.52, 32.1 - i * 0.16); for (const x of [53.9, 55.9]) k.box('bare', DARK, 0.07, 0.46, 0.4, x, 0.08, 31.95); k.cyl('solid', DARK, 0.05, 0.05, 2.7, 52.75, 0, 29.75, 8);
        }
        if (up.fountain) {
            const x = 55, z = 34.9; k.cyl('bare', '#b9bfcf', 2, 2, 0.08, x, -0.02, z, 28).cyl('solid', '#cfd5e2', 1.4, 1.5, 0.5, x, 0.04, z, 24).add('solid', '#eef1f7', new T.TorusGeometry(1.36, 0.11, 6, 28), x, 0.56, z, Math.PI / 2).cyl('bare', winter ? '#d8f0fb' : '#4fb4dc', 1.28, 1.28, 0.03, x, 0.52, z, 24).cyl('solid', '#cfd5e2', 0.2, 0.34, 1.05, x, 0.5, z, 12).cyl('solid', '#dfe4ee', 0.72, 0.2, 0.26, x, 1.42, z, 20).cyl('bare', winter ? '#e6f6ff' : '#7fd0ee', 0.64, 0.64, 0.03, x, 1.66, z, 20).cyl('solid', '#dfe4ee', 0.09, 0.14, 0.36, x, 1.66, z, 10);
            if (winter) { k.add('bare', '#eef8ff', new T.SphereGeometry(0.4, 12, 7, 0, 6.3, 0, 1.6), x, 1.9, z); for (let i = 0; i < 14; i++) { const a = i * 0.449; k.add('bare', '#cdeeff', new T.ConeGeometry(0.06, 0.4 + (i % 3) * 0.14, 5), x + Math.cos(a) * 0.68, 1.3, z + Math.sin(a) * 0.68, Math.PI); } }
        }
        if (up.scale) { // deska v příjezdovém pruhu, v rovině s vozovkou, a tabule u cesty
            k.box('bare', '#6d758d', 10.9, 0.05, 3.5, 51.6, -0.025, 20.7).box('bare', '#8b93aa', 10.5, 0.02, 3.1, 51.6, 0.02, 20.7); for (let i = 0; i < 5; i++) k.box('bare', '#6d758d', 0.06, 0.012, 3.1, 47.5 + i * 2.05, 0.036, 20.7); for (const z of [18.98, 22.42]) for (let i = 0; i < 11; i++) k.box('bare', i % 2 ? DARK : P.gold, 0.99, 0.014, 0.12, 46.64 + i * 0.99, 0.036, z);
            k.box('solid', DARK, 0.12, 1.8, 0.12, 57, 0, 18.3).box('solid', DARK, 0.16, 0.86, 1.6, 57, 1.7, 18.2, -1.0).box('solid', c, 0.22, 0.08, 1.66, 57, 2.56, 18.2, -1.0);
        }
    }
    function bike(k, x, z) { const fr = '#38a3d9'; for (const q of [-0.42, 0.42]) k.add('solid', '#191c28', new T.TorusGeometry(0.3, 0.035, 5, 14), x, 0.32, z + q, 0, Math.PI / 2, 0); const rod = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); k.add('solid', fr, new T.CylinderGeometry(0.028, 0.028, l, 5), x, (a[0] + b[0]) / 2, z + (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0]), 0, 0); }; rod([0.32, 0.42], [0.72, 0.2]); rod([0.72, 0.2], [0.34, -0.05]); rod([0.34, -0.05], [0.7, -0.2]); rod([0.7, -0.2], [0.72, 0.2]); rod([0.32, -0.42], [0.7, -0.2]); rod([0.32, -0.42], [0.34, -0.05]); k.box('solid', '#191c28', 0.13, 0.06, 0.26, x, 0.78, z - 0.22).box('solid', STEEL, 0.44, 0.035, 0.035, x, 0.88, z + 0.24); }

    function build() {
        const g = A.gate(), c = A.color(g.color), season = A.season(), text = JSON.stringify([g.color, g.sign, g.up, season]);
        if (text === sig) return; sig = text; up = g.up; const big = !!up.booth;
        if (group) drop(group);
        group = new T.Group(); group.name = 'vratnice'; leaves = []; arms = []; beacons = []; flags = []; jets = []; eye = null; board = null; brewCup = null;
        const add = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); group.add(m); return m; }, plane = (w, h, mat, x, y, z, ry = 0) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), mat); m.rotation.y = ry; return add(m, x, y, z); };
        add(outdoor(make2(k => {
            buildGate(k, c); buildBooth(k, c, big); buildAround(k, c, season === 'winter');
            const top = big ? 7.1 : 4.4;
            if (up.horn) for (const z of [15.5, 16.5]) k.box('bare', DARK, 0.1, 0.35, 0.1, 50.3, top, z).add('solid', STEEL, new T.CylinderGeometry(0.06, 0.09, 0.9, 10), 50.3, top + 0.42, z, 0, 0, Math.PI / 2).add('solid', P.gold, new T.CylinderGeometry(0.34, 0.08, 0.45, 14, 1, true), 50.95, top + 0.42, z, 0, 0, -Math.PI / 2).add('bare', '#8a6a12', new T.CircleGeometry(0.3, 14), 51.08, top + 0.42, z, 0, Math.PI / 2, 0);
            if (up.lights) for (const s of [-1, 1]) { for (let i = 0; i < 15; i++) { const y = 5.15 - (i % 2) * 0.05; k.ball('neon', ['#ffe3a1', '#ffcf70', '#fff4d6'][i % 3], 0.13, 44 + s * 0.68, y, 19.2 + i * 0.63).box('bare', DARK, 0.07, 0.08, 0.07, 44 + s * 0.68, y + 0.1, 19.2 + i * 0.63); } for (let i = 0; i < 9; i++) k.ball('neon', i % 2 ? '#ffe3a1' : '#ffcf70', 0.09, 47.2 + i * 0.47, 3.98, 18.52); }
            if (up.camera) k.box('solid', STEEL, 0.1, 0.62, 0.1, 43.62, 7.05, 21.4).cyl('solid', WHITE, 0.2, 0.2, 0.1, 43.62, 7.05, 21.4, 12).box('solid', STEEL, 0.4, 0.08, 0.08, 57, 4.2, 30.8).box('solid', WHITE, 0.5, 0.26, 0.26, 57.3, 4.1, 30.9);
            if (up.barrier) for (const z of [18.75, 28.45]) k.box('solid', P.gold, 0.6, 1.1, 0.6, 42.2, 0, z).box('solid', DARK, 0.66, 0.12, 0.66, 42.2, 0, z).box('solid', WHITE, 0.64, 0.1, 0.64, 42.2, 1.1, z).box('neon', '#ff5a4a', 0.12, 0.14, 0.12, 42.2, 1.2, z);
        })));
        add(outdoor(make2(k => SEASON_BUILD[season](k))), CORNER[0], 0, CORNER[1]);
        // sklo v oknech
        { const boxes = [[0.03, 1.95, 1.62, 50.97, 3.02, 15.24], [1.32, 1.95, 0.03, 48.02, 3.02, 18.06]]; if (big) boxes.push([1.1, 1.6, 0.03, 47.7, 5.75, 16.75], [1.1, 1.6, 0.03, 48.9, 5.75, 16.75], [0.03, 1.6, 2.4, 50.7, 5.75, 15.5], [5.8, 0.8, 0.02, 49.9, 4.97, 18.42], [0.02, 0.8, 4.3, 52.85, 4.97, 16.24]); if (up.stop) boxes.push([3.1, 2, 0.03, 54.9, 1.4, 32.38], [0.03, 2, 1.2, 56.5, 1.4, 31.7]);
            const k = new BaseKit(T); for (const [w, h, d, x, y, z] of boxes) k.box('solid', '#ffffff', w, h, d, x, y - h / 2, z); const m = new T.Mesh(k.geometry().solid, paneMat); m.renderOrder = 2; group.add(m); }
        for (const s of [-1, 1]) add(sign(g.sign, 10.4, 1.27, c, '#ffc21a'), 44 + s * 0.6, 6, 23.6).rotation.y = s * Math.PI / 2;
        const ny = big ? 7.5 : 4.8, nx = up.horn ? 48.7 : 49.1; add(sign('VRÁTNICE', 3.4, 0.68, c, '#ffffff'), nx, ny, 18.36); add(make2(k => k.box('solid', c, 3.5, 0.78, 0.1, 0, -0.39, 0)), nx, ny, 18.29); if (!up.horn) { add(sign('VRÁTNICE', 3.4, 0.68, c, '#ffffff'), 51.32, ny, 16.2).rotation.y = Math.PI / 2; add(make2(k => k.box('solid', c, 0.1, 0.78, 3.5, 0, -0.39, 0)), 51.25, ny, 16.2); }
        plane(1.05, 0.66, mapSign, 47.385, 3.1, 17.2, Math.PI / 2).visible = big; if (up.dog) add(sign('BROK', 0.7, 0.22, '#8a5429', '#fff0c4'), 54.6, 1.5, 16.62);
        if (up.stop) { plane(0.62, 0.78, busSign, 52.75, 2.6, 29.82); plane(0.62, 0.78, busSign, 52.75, 2.6, 29.68, Math.PI); } if (up.parking) plane(0.92, 0.92, parkSign, 45.75, 2.6, 32.01); if (up.scale) { board = plane(1.46, 0.73, boardMat, 57 + 0.09 * Math.cos(1), 2.13, 18.2 + 0.09 * Math.sin(1), Math.PI / 2 - 1.0); }
        for (const s of [-1, 1]) { const m = make2(k => leaf(k, c, s)); m.userData.side = s; leaves.push(add(m, 44.85, 0, 23.6 + s * 2.35)); }
        if (up.barrier) for (const [z, s] of [[18.9, 1], [28.3, -1]]) { const m = make2(k => { for (let i = 0; i < 8; i++) k.box('solid', i % 2 ? WHITE : '#e0303f', 0.12, 0.2 - i * 0.008, 0.52, 0, -0.1, s * (0.25 + i * 0.52)); k.box('solid', DARK, 0.3, 0.34, 0.5, 0, -0.17, -s * 0.2); }); m.userData.side = s; arms.push(add(m, 42.2, 1.02, z)); }
        if (up.beacon) for (const z of [18.6, 28.6]) { add(make2(k => k.cyl('solid', DARK, 0.27, 0.3, 0.14, 0, 0, 0, 14)), 44, 7.06, z); beacons.push(add(make2(k => k.box('neon', '#ffb347', 0.4, 0.34, 0.13, 0, 0, 0).box('neon', '#e07a1f', 0.13, 0.34, 0.36, 0, 0, 0)), 44, 7.2, z)); }
        if (up.flags) [['#ffc21a', 19.6], ['#e0303f', 23.6], ['#38bdf8', 27.6]].forEach(([col, z], i) => { add(make2(k => k.cyl('solid', WHITE, 0.04, 0.06, 2.7, 0, 0, 0, 8).ball('solid', P.gold, 0.11, 0, 2.75, 0)), 44, 7.05, z); const q = new T.PlaneGeometry(1.9, 1.12, 9, 2).translate(0.98, 0, 0), n = q.attributes.position.count, a = new Float32Array(n * 3), C = new T.Color(); for (let j = 0; j < n; j++) { C.set(col); a.set([C.r, C.g, C.b], j * 3); } q.setAttribute('color', new T.BufferAttribute(a, 3)); const f = new T.Mesh(q, clothMat); f.userData.i = i; f.rotation.y = -0.35; flags.push(add(f, 44, 9.05, z)); });
        if (up.fountain && season !== 'winter') for (let r = 0; r < 2; r++) { const n = r ? 10 : 6, m = new T.InstancedMesh(new T.SphereGeometry(0.055, 6, 5), waterMat, n * 7); m.userData = { n, r }; m.frustumCulled = false; jets.push(add(m, 55, r ? 1.6 : 1.98, 34.9)); }
        if (up.coffee) { brewCup = add(make2(k => k.cyl('bare', WHITE, 0.085, 0.065, 0.17, 0, 0, 0, 10).cyl('neon', '#8a5230', 0.03, 0.03, 0.24, 0, 0.12, 0, 6)), 46.23, 0.92, 17.95); brewCup.visible = brew > 0; }
        if (up.camera) eye = add(make2(k => k.box('solid', WHITE, 0.34, 0.34, 0.8, 0, -0.17, 0).box('solid', c, 0.4, 0.06, 0.95, 0, 0.17, 0.05).tube('bare', DARK, 0.13, 0.12, 0, 0, 0.42, 'z', 14).box('neon', '#4fdc7a', 0.05, 0.05, 0.03, 0.11, 0.08, 0.41)), 43.62, 7.85, 21.4);
        dogPick.visible = !!up.dog; dog.visible = !!up.dog; waiting.mesh.visible = !!up.stop; for (const id in more) more[id].visible = !!up[id]; wall.map = idle.map; wall.needsUpdate = true; screen.material = wall; screenAt = -99;
        if (X.glowMat) for (const [x, z, s, y] of [[45.7, 29.2, 7, 0.13], [57, 29.4, 7, 0.13], [49.1, 19.6, 8, 0.13]]) { const m = new T.Mesh(new T.PlaneGeometry(s, s), X.glowMat); m.rotation.x = -Math.PI / 2; m.renderOrder = 1; add(m, x, y, z); }
        scene.add(group); wave(); water(); tick(1); X.touch(); if (first) { first = false; }
    }

    // --- Pohyb ---
    const M4 = new T.Matrix4();
    function wave() { flags.forEach(f => { const a = f.geometry.attributes.position, i = f.userData.i; for (let j = 0; j < a.count; j++) { const x = a.getX(j); a.setZ(j, Math.sin(x * 2.6 - clock * 2.4 + i) * 0.13 * Math.min(1, x)); } a.needsUpdate = true; }); }
    function water() { jets.forEach(m => { const { n, r } = m.userData; for (let i = 0; i < n; i++) for (let j = 0; j < 7; j++) { const t = (j / 7 + clock * 0.42 + i * 0.13) % 1, a = i / n * 6.283, d = r ? 0.68 + t * 0.34 : t * 0.5, y = r ? -t * t * 1.05 : 0.75 * t - 1.0 * t * t; M4.makeScale(1, r ? 1.5 : 1, 1).setPosition(Math.cos(a) * d, y, Math.sin(a) * d); m.setMatrixAt(i * 7 + j, M4); } m.instanceMatrix.needsUpdate = true; }); }
    const kg = (c, way) => { if (A.weight) return A.weight(c, way); const e = { van: 2300, solo: 9400, semi: 17800, tractor: 7900, bus: 11200 }[c.rig.key] || 9000, l = { van: 900, solo: 5200, semi: 16500, tractor: 200, bus: 2600 }[c.rig.key] || 0; return Math.round((e + l * (0.35 + baseHash(A.name(c) + way) % 60 / 100)) / 100) * 100; };
    const ACTS = {
        look: t => ({ la: -0.72, ra: -0.72, hy: Math.sin(t * 0.45) * 0.55, up: 0.05 }), write: t => ({ ra: -1.12 + Math.sin(t * 5) * 0.04, rz: 0.1 + Math.sin(t * 2.1) * 0.05, la: -0.9, hx: 0.3, up: 0.1 }),
        coffee: t => { const s = Math.max(0, Math.sin(t * 0.9)); return { ra: -1.1 - s * s * 0.95, rz: -s * s * 0.2, hx: -s * s * 0.12, la: 0.05, prop: 9 }; }, watch: t => ({ ra: -0.9, la: -0.15, hx: -0.14, hy: Math.sin(t * 0.4) * 0.25 })
    };
    const NEXT = ['write', 'coffee', 'look', 'watch', 'look', 'write', 'watch', 'coffee']; let turn = 0;
    const lane = () => { const n = near.find(n => n.c.g); return n && n.c.g.position; };
    function tick(dt) {
        const k = dt >= 1 ? 1 : 1 - Math.exp(-dt * 7), talk = live.wave > 0, busy = near.length > 0 || talk;
        // vrátný: když někdo jede nebo volá, je u okna, jinak popíjí, zapisuje a kouká na kamery
        guard.left -= dt; if (busy) { guard.act = 'look'; guard.left = 4; guard.to = HOME; } else if (guard.left < 0) { guard.act = NEXT[turn++ % NEXT.length]; guard.left = 9 + turn % 4 * 2; guard.to = guard.act === 'watch' ? DESK : HOME; }
        const dx = guard.to[0] - guard.x, dz = guard.to[1] - guard.z, far = Math.hypot(dx, dz), going = far > 0.05 && dt < 1; let a = guard.to[2];
        if (going) { const s = Math.min(far, dt * 0.95); guard.x += dx / far * s; guard.z += dz / far * s; guard.ph += dt * 7; a = Math.atan2(dx, dz); } else if (busy && !talk) { const at = lane(); if (at) a = Math.max(-0.35, Math.min(1.5, Math.atan2(at.x - guard.x, at.z - guard.z))); }
        guard.go += ((going ? 1 : 0) - guard.go) * k; guard.a += baseWrap(a - guard.a) * k; const pose = going ? {} : ACTS[guard.act](clock); let prop = pose.prop || 0;
        if (near.length && !going) { pose.ra = 0; pose.rz = -2.5 + Math.sin(clock * 5) * 0.28; prop = 0; } if (talk) { pose.la = -2.45; pose.lz = -0.25; prop = 10; }
        applyPose(guard, pose, k, prop);
        if (waiting.mesh.visible) applyPose(waiting, { sit: 1, ra: -0.95, la: -0.95, hx: 0.22, hy: Math.sin(clock * 0.3) * 0.35, prop: 0 }, k, 12);
        if (dog.visible) { const b = live.bark > 0; dogTail.rotation.z = Math.sin(clock * (b ? 14 : 5)) * 0.5; dogHead.rotation.set(b ? -0.25 + Math.abs(Math.sin(clock * 9)) * 0.2 : Math.sin(clock * 0.5) * 0.12, Math.sin(clock * 0.37) * 0.5, Math.max(0, Math.sin(clock * 0.21) - 0.8) * 1.4); dog.position.y = b ? Math.abs(Math.sin(clock * 9)) * 0.16 : 0; }
    }

    const ease = t => t * t * (3 - 2 * t);
    function step(dt) {
        clock += dt; build(); warm.value = X.night ? X.night() * 0.55 : 0;
        const g = A.gate(), auto = !A.mine(), mine = !auto && !(X.riding && X.riding());
        live.busy = near.some(n => n.inside); const asks = near.some(n => !n.inside && n.t - n.s.from > 1);
        // Brána se nikdy nezavře na auto. S kamerou pozná vrátný firemní vozy a pustí je sám, i když si hráč otevírá bránu ručně.
        const known = up.camera && near.some(n => !n.inside && !n.c.guest && n.t - n.s.from > 1); target = g.open || live.busy || known || (asks && !mine) ? 1 : 0;
        const waits = mine && !g.open && near.some(n => !n.inside && !(up.camera && !n.c.guest)); if (waits !== live.waiting) { live.waiting = waits; A.hud(); }
        const move = target !== p; if (move && !movingSound) A.sound(target ? 'gate' : 'gateShut'); movingSound = move;
        if (move) p = target > p ? Math.min(1, p + dt / 2) : Math.max(0, p - dt / 2); const q = ease(p);
        leaves.forEach(m => { m.position.z = 23.6 + m.userData.side * (2.35 + q * 4.5); }); arms.forEach(m => { m.rotation.x = -m.userData.side * q * 1.45; }); if (move) beacons.forEach(m => { m.rotation.y += dt * 1.6; });
        if (eye) eye.rotation.set(0.28, 1.2 + Math.sin(clock * 0.35) * 0.7, 0, 'YXZ'); live.wave = Math.max(0, live.wave - dt); live.bark = Math.max(0, live.bark - dt);
        if (brew > 0) { brew = Math.max(0, brew - dt); } if (brewCup) brewCup.visible = brew > 0;
        for (const n of near) { // záznam průjezdu: jednou za cestu
            const old = cars.get(n.c); lastCar = n.c; if (old && old.s === n.s) { if (!old.done && n.t - n.s.from > 0.8) { old.done = true; if (A.onPass && (up.camera || up.scale)) A.onPass({ name: A.name(n.c), way: n.s.way, guest: !!n.c.guest, kg: up.scale && n.s.way === 'in' ? old.kg : 0, img: up.camera ? kamera.photo(n.c) : '' }); if (up.scale && n.s.way === 'in') { writeBoard(old.kg, A.name(n.c)); board.userData.off = clock + 12; A.sound('weigh'); } } } else cars.set(n.c, { s: n.s, kg: kg(n.c, n.s.way), done: false });
        }
        cars.forEach((v, c) => { if (!c.route && !near.some(n => n.c === c)) cars.delete(c); }); if (board && board.userData.off < clock) { board.userData.off = 1 / 0; writeBoard(0); }
        wave(); water(); tick(dt);
        // obrazovka v budce: záběr se mění po osmi vteřinách, kreslí se jen zblízka
        if (up.camera && X.gl && live.spot === 'guard' && clock - screenAt > (A.phone ? 2 : 0.5)) { screenAt = clock; if (!screenRT) screenRT = newRT(A.phone ? [160, 100] : [272, 170]); screenNo = Math.floor(clock / 8) % 4; aimCam(GATE_KAMERY[screenNo].id, [1.6, 1]); renderCam(screenRT); wall.map = screenRT.texture; wall.needsUpdate = true; }
        return move;
    }
    build();
    return {
        step, build, kamera, level: () => p, isOpen: () => p > 0.92, settle: () => { p = target = A.gate().open ? 1 : 0; step(0.001); },
        traffic: list => { near = list; }, onCall: A.call,
        onGone: c => { if (up.horn) A.sound('horn'); if (X.onGone) X.onGone(c); },
        // klepnutí na nové věci: gate:coffee, gate:fountain, gate:scale
        tap: id => { if (id === 'gate:coffee' && !brew) { brew = 6; A.sound('coffee'); return true; } if (id === 'gate:fountain') { A.sound('fountain'); return true; } if (id === 'gate:scale') { A.sound('weigh'); return true; } return false; },
        guard, dog
    };
}
if (typeof window !== 'undefined') Object.assign(window, { createVratnice3d, GATE_UP_DALSI, GATE_KAMERY, GATE_POHLEDY });

// Zapojení: nová vylepšení do obchodu a nové pohledy k těm z gate.js
GATE_UP_DB.push(...GATE_UP_DALSI); Object.assign(GATE_SPOTS, GATE_POHLEDY);
