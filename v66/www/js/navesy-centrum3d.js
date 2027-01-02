// ============================================================
// CENTRUM NÁVĚSŮ VE 3D
// Dvůr s točnou: návěs stojí sám nebo za tahačem, tahač k němu couvne, náklad se naloží kus po kuse a u zavřených návěsů jde rozhrnout bok.
// Potřebuje: base3d.js, models3d.js, navesy3d.js (verzi s k.cargo a k.open), tahace3d.js, floors3d.js (postava).
// Stav hry nečte ani nemění. Co se má ukázat, dostane přes show().
// ============================================================

// Jak se náklad dostane na návěs: side = bokem, back = zezadu, drop = shora, rise = sype se nebo teče
const TRAILER_LOADING = { curtain: 'side', mega: 'side', cold: 'side', wood: 'drop', tipper: 'rise', cars: 'back', tank: 'fill', low: 'back', heavy: 'drop', train: 'rise' };
const canOpenTrailer = name => ['curtain', 'mega', 'cold', 'tank'].includes(getTrailerKind(name));

function createNavesy3d(T, host, o = {}) {
    const calm = !!o.calm, phone = !!o.phone, soft = window.TRUCK_KIT.soft, FACE = -1.12, FAR = 17; // FACE = natočení, při kterém je vidět otevřený bok
    const canvas = document.createElement('canvas'); canvas.tabIndex = 0; canvas.setAttribute('role', 'img'); host.append(canvas);
    const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!o.keep });
    const warm = createWarmUp(gl); gl.shadowMap.enabled = getQuality() !== 'nizka'; gl.shadowMap.type = T.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false; gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.1; gl.localClippingEnabled = true;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, 1, 260); scene.fog = new T.Fog('#d8eefc', 60, 190);
    { const s = new T.Scene(), pm = new T.PMREMGenerator(gl), add = (c, p, w, h, d, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.material.color.multiplyScalar(p); m.position.set(x, y, z); s.add(m); };
      add('#93a9cd', 1, 40, 20, 40, 0, 8, 0); add('#ffffff', 4, 24, 0.2, 14, 0, 16, 0); add('#ffe6c8', 2, 24, 6, 0.2, 0, 6, 18); scene.environment = pm.fromScene(s, 0.03).texture; pm.dispose(); s.traverse(q => { if (q.geometry) { q.geometry.dispose(); q.material.dispose(); } }); }
    const sun = new T.DirectionalLight('#fff0d6', 2.4), sky = new T.HemisphereLight('#f4f8ff', '#8b8494', 0.6), lamps = [-1, 1].map(s => { const l = new T.PointLight('#ffd9a0', 0, 34, 1.3); l.position.set(s * 10, 6.6, 3); return l; });
    sun.position.set(-8, 19, 15); sun.castShadow = true; sun.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.05; sun.shadow.radius = 4;
    Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 14, bottom: -14, near: 2, far: 60 }); scene.add(sun, sky, ...lamps);
    const std = q => new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.02, envMapIntensity: 0.55, ...q }), basic = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    const M = { solid: std(), glass: std({ roughness: 0.08, metalness: 0.45, envMapIntensity: 1.3 }), lit: basic, neon: basic, far: std({ roughness: 1, envMapIntensity: 0.3 }) }, CAR = { solid: std({ roughness: 0.38, envMapIntensity: 0.95 }), glass: M.glass, lit: basic, neon: basic };
    const level = new T.Plane(new T.Vector3(0, -1, 0), 9), liquid = std({ roughness: 0.15, envMapIntensity: 1, side: T.DoubleSide, clippingPlanes: [level] }), skin = std({ roughness: 0.8 });
    const meshes = (geo, mats = M) => { const g = new T.Group(); for (const n in geo) { const m = new T.Mesh(geo[n], mats[n] || mats.solid); m.castShadow = !/^(lit|neon|far)$/.test(n); m.receiveShadow = !/^(lit|neon)$/.test(n); g.add(m); } return g; };
    const make = (f, to = scene, mats) => { const k = new BaseKit(T); f(k); const g = meshes(k.geometry(), mats); to.add(g); return g; }, pics = new Map(), cabs = new Map();
    function text(s, w, h, bg, fg, size = 0.66) {
        const id = [s, bg, fg, w, h].join('|'); if (!pics.has(id)) { const c = document.createElement('canvas'), A = c.width = 1024, Q = c.height = Math.max(32, Math.round(1024 * h / w)), x = c.getContext('2d'); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, A, Q); } x.fillStyle = fg; x.font = `700 ${Math.round(Q * size)}px Cedule, Barlow, Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, A / 2, Q * 0.54, A * 0.92); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; pics.set(id, new T.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.6 })); }
        return new T.Mesh(new T.PlaneGeometry(w, h), pics.get(id));
    }
    const hang = (m, x, y, z, ry = 0, to = scene) => { m.position.set(x, y, z); m.rotation.y = ry; to.add(m); return m; };

    // --- Dvůr ---
    const ground = [], flat = (geo, c, y, q = {}) => { const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color: c, roughness: 0.95, envMapIntensity: 0.4, ...q })); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; scene.add(m); ground.push(m.material); return m; };
    flat(new T.PlaneGeometry(420, 420), '#74b866', -0.08); flat(new T.PlaneGeometry(74, 58), '#7d86a3', -0.04).position.z = 0;
    flat(new T.CircleGeometry(9.7, 72), '#5f6990', 0); flat(new T.RingGeometry(9.7, 10, 72), '#ffc21a', 0.012);
    const stand = new T.Group(); scene.add(stand);
    { const top = new T.Mesh(new T.CircleGeometry(9.1, 72), new T.MeshStandardMaterial({ color: '#8f9abb', roughness: 0.55, envMapIntensity: 0.6 })); top.rotation.x = -Math.PI / 2; top.position.y = 0.02; top.receiveShadow = true; stand.add(top); ground.push(top.material);
      make(k => { for (const s of [-1, 1]) k.box('solid', '#dfe6f2', 0.1, 0.012, 15.6, s * 1.75, 0.022, 0); for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; k.box('solid', i % 2 ? '#ffc21a' : '#3d4668', 0.24, 0.012, 1.1, Math.sin(a) * 8.72, 0.024, Math.cos(a) * 8.72, a + Math.PI / 2); } }, stand); }
    const HALL = -25, tree = (k, x, z, s, c) => { k.cyl('far', '#6b4b34', 0.2 * s, 0.28 * s, 1.5 * s, x, 0, z, 6); k.add('far', c, new T.IcosahedronGeometry(1.5 * s, 1), x, 2.6 * s, z).add('far', c, new T.IcosahedronGeometry(1.05 * s, 1), x + 0.8 * s, 3.3 * s, z - 0.3); };
    make(k => {
        k.box('solid', '#eef1f7', 46, 7.2, 9, 0, 0, HALL - 4.5).box('solid', '#1c2f63', 46.3, 1.7, 9.3, 0, 6.2, HALL - 4.5).box('neon', '#ff8126', 46.4, 0.16, 9.4, 0, 6.05, HALL - 4.5).box('solid', '#33437a', 46.2, 0.7, 9.2, 0, 0, HALL - 4.5);
        for (let i = 0; i < 6; i++) { const x = -18.75 + i * 7.5; k.box('solid', '#1c2f63', 5, 4.9, 0.16, x, 0, HALL + 0.02).box('solid', ['#ff9d5c', '#7fc3f0', '#ffc94d', '#8bd3a2', '#f29ab4', '#b9a5f2'][i], 4.5, 4.5, 0.2, x, 0, HALL + 0.05).box('glass', '#4d79b5', 3.7, 0.55, 0.06, x, 2.9, HALL + 0.15); for (let y = 0.75; y < 4.4; y += 0.75) k.box('solid', '#1f1547', 4.5, 0.025, 0.02, x, y, HALL + 0.155); }
        for (const x of [-11.6, 11.6]) { k.cyl('solid', '#3d4668', 0.13, 0.17, 7, x, 0, -7.5, 10).box('solid', '#3d4668', 1.7, 0.13, 0.4, x, 7, -7.4).box('lit', '#fff0c8', 1.4, 0.06, 0.32, x, 6.94, -7.4); }
        for (const [x, c] of [[-8.4, '#ff8126'], [8.4, '#1f7fe0'], [-14.6, '#ffc21a'], [14.6, '#2f9e8f']]) k.cyl('solid', '#dfe5f0', 0.06, 0.08, 8.6, x, 0, -17.5, 8).box('solid', c, 2, 1.25, 0.05, x + 1.06, 7.2, -17.5);
        for (let i = 0; i < 7; i++) { const x = -30 + i * 10; k.box('solid', '#dfe5f0', 0.12, 1.1, 0.12, x, 0, 28); }
        let n = 0; for (const [x, z, s] of [[-29, -20, 1.5], [-33, -13, 1.8], [-41, -22, 2.3], [-30, -36, 2.2], [-18, -38, 2.1], [-6, -40, 2.5], [8, -39, 2.2], [20, -38, 2.4], [31, -34, 2.1], [29, -19, 1.6], [34, -12, 1.8], [43, -24, 2.4], [-52, -34, 3], [54, -36, 3], [-31, -4, 1.3], [32, -3, 1.4]]) tree(k, x, z, s, ['#4f9a55', '#5fae5b', '#3f8a52', '#7cbf66'][n++ % 4]);
        for (const s of [-1, 1]) { soft(k, 'solid', '#f2f4f9', 3.6, 0.7, 1.1, 0.12, s * 15.5, 0.35, -9); for (let i = 0; i < 6; i++) k.ball('solid', ['#5fae5b', '#ff7f9f', '#4f9a55', '#ffd05c'][i % 4], 0.36, s * 15.5 - 1.35 + i * 0.54, 0.86, -9 + (i % 2) * 0.2); }
        for (const [x, z, r] of [[-70, -120, 34], [-20, -140, 40], [40, -130, 36], [95, -120, 34]]) k.add('far', '#8fc39a', new T.SphereGeometry(r, 18, 10), x, -r * 0.62, z);
    });
    hang(text('CENTRUM NÁVĚSŮ', 14, 1.45, '', '#ffffff', 0.86), 0, 7.05, HALL + 0.18);
    // Zákazník pozná velikost podle člověka
    const man = roomPerson(T, roomLook('short', 1, 0, '#ff8f3a', '#2f3d66', { vest: '#dfff4f', helmet: '#ffc21a' }), skin); man.mesh.castShadow = true; man.mesh.position.set(7.1, 0, -7.7); man.mesh.rotation.y = -0.75; scene.add(man.mesh); let wave = 0;

    // --- Souprava na točně ---
    const rig = new T.Group(), body = new T.Group(), load = new T.Group(), truck = new T.Group(), prop = make(k => { // opěry pro návěsy, které vlastní nohy nemají
        for (const s of [-1, 1]) k.box('solid', '#ff8126', 0.16, 0.95, 0.16, s * 0.8, 0.02, 2.6).box('solid', '#3d4668', 0.5, 0.08, 0.7, s * 0.8, 0.02, 2.6); k.box('solid', '#ff8126', 1.9, 0.14, 0.2, 0, 0.96, 2.6); }, rig);
    const feet = make(k => { for (const s of [-1, 1]) k.box('solid', '#98a3bd', 0.13, 0.12, 0.13, s * 0.82, 0.03, 0).box('solid', '#1d212b', 0.42, 0.05, 0.42, s * 0.82, 0.02, 0); }, rig);
    rig.add(body, load, truck); stand.add(rig);
    const wipe = g => { g.traverse(q => { if (q.geometry && !q.geometry.keep) q.geometry.dispose(); }); g.clear(); };
    let now = null, items = [], filled = 0, want = 0, opened = false, cab = null, cabWant = null, cabAt = 1, jolt = 0, roll = 0;
    const goal = { a: -0.7, e: 0.2, zoom: 1 }, look = { a: -0.7, e: 0.2, zoom: 1, dist: 0, y: 1.7, mid: -2 }; let spin = !calm, dirty = true, clock = 0, night = -1;
    const cabId = v => v ? [v.model, v.color].join('|') : '';
    function sideSign(g, ts, sides) { for (const s of sides) hang(text(ts.text, ts.w, ts.h, '', '#ffc21a'), s * ts.x, ts.y, ts.z, s * Math.PI / 2, g); }
    let wrap = null; // polep návěsů (cedule3d.js)
    function build(name, open, cargo) {
        const k = new BaseKit(T); k.cargo = []; k.open = open; BASE_BUILD.truck(k, { type: 'semi', model: '', trailer: name }, 'trailer'); const g = meshes(k.geometry(), CAR), sides = open ? [-1] : [-1, 1], ts = getTrailerSign(name), pol = canWrap() && companyWrap(T, { type: 'semi', model: '', trailer: name }, 'trailer', wrap = wrap || wrapMaterials(T, { lesk: true, done: () => { dirty = true; } }), 0, sides); if (pol) { pol.geometry.keep = true; g.add(pol); } else if (ts) sideSign(g, ts, sides); return [g, k.cargo];
    }
    function putTrailer() {
        const kind = getTrailerKind(now.trailer), [g, list] = build(now.trailer, opened); wipe(body); wipe(load); body.add(g);
        const mats = kind === 'tank' ? { ...CAR, glass: liquid } : CAR; items = list.map((q, i) => { const m = meshes(q.geometry(), mats); m.userData.i = i; load.add(m); return m; });
        prop.visible = kind === 'heavy' || kind === 'low'; feet.position.z = { mega: 0.75, cars: 1.6, train: 1.35 }[kind] || 0.7; placeLoad(); dirty = true;
    }
    function putCab() {
        wipe(truck); cab = cabWant; if (!cab) return; const id = cabId(cab), v = { type: 'semi', model: cab.model, color: cab.color, trailer: '' };
        if (!cabs.has(id)) { const k = new BaseKit(T); BASE_BUILD.truck(k, v, 'cab'); const q = k.geometry(); for (const n in q) q[n].keep = true; cabs.set(id, q); if (cabs.size > 8) { const [old, geo] = cabs.entries().next().value; cabs.delete(old); for (const n in geo) geo[n].dispose(); } }
        truck.add(meshes(cabs.get(id), CAR)); const p = getTruckPlate(v); if (p) hang(text(p.text, p.w, p.h, p.bg, p.fg), 0, p.y, p.z, 0, truck);
    }
    const ease = t => 1 - (1 - t) ** 3, soft2 = t => t * t * (3 - 2 * t);
    function placeLoad() {
        const how = now && TRAILER_LOADING[getTrailerKind(now.trailer)], n = items.length || 1, step = 1 / (n + 1.4);
        items.forEach((m, i) => {
            const t = Math.max(0, Math.min(1, (filled - i * step) / (1 - (n - 1) * step))), u = ease(t); m.visible = t > 0; m.position.set(0, 0, 0); m.rotation.x = 0;
            if (how === 'side') m.position.x = (1 - u) * 5; else if (how === 'drop') m.position.y = (1 - u) * 5; else if (how === 'back') { m.position.z = (1 - u) * -10; m.position.y = Math.sin(Math.PI * Math.min(1, u)) * (u < 1 ? 0.5 : 0); } else if (how === 'rise') m.position.y = (1 - u) * -1.15;
        });
        level.constant = how === 'fill' ? 1.25 + filled * 2 : 9;
    }
    // Natočí soupravu nejkratší cestou tak, aby bylo vidět, co se děje
    function face(a = FACE) { spin = false; const d = Math.atan2(Math.sin(a - goal.a), Math.cos(a - goal.a)); goal.a += d; if (o.onSpin) o.onSpin(false); }

    // Co ukázat: { trailer: jméno z TRAILERS_DB, truck: { model, color } nebo null, label }
    function show(q) {
        const fresh = !now || now.trailer !== q.trailer, first = !now; now = { ...q }; canvas.setAttribute('aria-label', (q.label || q.trailer) + '. Tažením nebo šipkami návěsem otáčíš, plus a minus přibližuješ.');
        if (fresh) { opened = false; filled = want = q.loaded ? 1 : 0; roll = calm || first ? 0 : 1; goal.zoom = 1; putTrailer(); neighbours(); }
        cabWant = q.truck || null; if (cabId(cabWant) !== cabId(cab)) { if (first || calm || fresh) { putCab(); cabAt = cab ? 0 : 1; } else face(); }
        fit(); if (!look.dist) look.dist = goal.dist; look.mid = first ? goal.mid : look.mid; dirty = true; wake();
    }
    function setLoad(on) { want = on ? 1 : 0; if (on && now && canOpenTrailer(now.trailer) && !opened) setOpen(true); if (calm) { filled = want; placeLoad(); } else if (on) face(); dirty = true; wake(); }
    function setOpen(on) { if (!now || !canOpenTrailer(now.trailer) || on === opened) return; opened = on; putTrailer(); if (on) { if (calm) { spin = false; look.a = goal.a = FACE; } else face(); } dirty = true; wake(); }
    function setSpin(on) { spin = on && !calm; if (o.onSpin) o.onSpin(spin); wake(); }

    // Vedle čeká předchozí a další návěs z nabídky, klepnutím přijede na točnu
    const sides = [new T.Group(), new T.Group()]; sides.forEach((g, i) => { g.position.set(i ? 11.5 : -11.5, 0, -15.5); g.rotation.y = i ? -1.05 : 1.05; scene.add(g); });
    function neighbours() { if (phone || !now.next) return; sides.forEach((g, i) => { wipe(g); const n = [now.prev, now.next][i]; if (!n) return; const [m, list] = build(n, false); for (const q of list) if (!canOpenTrailer(n)) m.add(meshes(q.geometry(), CAR)); m.position.z = 2; g.add(m); }); }

    // --- Kamera ---
    const TALL = 4.1;
    function fit() {
        if (!cam.aspect) return; const R = cabWant || cab ? 7.95 : 6.35, tan = Math.tan(cam.fov * Math.PI / 360), side = Math.atan(tan * cam.aspect); goal.mid = cabWant || cab ? -0.4 : -2;
        goal.dist = Math.max((R + 0.3) / Math.sin(side), R * 0.8 * Math.cos(goal.e) + (TALL / 2 * Math.cos(goal.e) + R * Math.sin(goal.e) + 0.5) / tan);
    }
    let W0 = 0, H0 = 0;
    function size() { const w = host.clientWidth, h = host.clientHeight; if (!w || !h || w === W0 && h === H0) return; W0 = w; H0 = h; gl.setPixelRatio(o.ratio || getSharpness(phone ? 1.75 : 2)); gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); fit(); look.dist = goal.dist; dirty = true; }
    function turn(dx, dy) { if (spin) setSpin(false); goal.a += dx; if (dy) { goal.e = Math.max(0.05, Math.min(0.95, goal.e + dy)); fit(); } dirty = true; wake(); }
    function zoom(f) { goal.zoom = Math.max(1, Math.min(2.6, goal.zoom * f)); dirty = true; wake(); }
    function setNight(n) {
        if (n === night) return; night = n; const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t), pick = (a, b, c) => n < 0.5 ? mix(a, b, n * 2) : mix(b, c, n * 2 - 1), top = pick('#4f9be8', '#4b4a90', '#0d1230'), low = pick('#d8eefc', '#ffb27e', '#37417c');
        const c = document.createElement('canvas'); c.width = 8; c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#' + top.getHexString()); g.addColorStop(0.6, '#' + low.getHexString()); x.fillStyle = g; x.fillRect(0, 0, 8, 256); if (scene.background) scene.background.dispose(); scene.background = new T.CanvasTexture(c); scene.background.colorSpace = T.SRGBColorSpace;
        scene.fog.color.copy(low); sun.color.copy(pick('#fff0d6', '#ffb070', '#93a8ff')); sun.intensity = 2.4 * (1 - n * 0.86); sky.intensity = 0.6 - n * 0.42; ground.forEach(m => { m.envMapIntensity = 0.45 * (1 - n * 0.8); }); for (const m of [M.solid, CAR.solid, M.glass, M.far]) m.envMapIntensity = { [M.solid.uuid]: 0.55, [CAR.solid.uuid]: 0.95, [M.glass.uuid]: 1.3, [M.far.uuid]: 0.3 }[m.uuid] * (1 - n * 0.78); lamps.forEach(l => { l.intensity = n * 60; }); dirty = true; wake();
    }

    function pose() { const t = clock, g = { la: 0, ra: 0, lz: 0, rz: 0, hx: 0, hy: 0, ...(wave > 0 ? { rz: -2.3 + Math.sin(t * 5) * 0.32, la: 0.1, hy: -0.3 } : ROOM_ACTS.look(t)) }, b = man.bones; b[1].rotation.x = Math.sin(t * 1.4) * 0.008; b[2].rotation.set(g.hx, g.hy, 0); b[3].rotation.set(g.ra, 0, g.rz); b[4].rotation.set(g.la, 0, g.lz); }
    function frame(dt) {
        if (!now) return; clock += dt; if (o.night) setNight(o.night()); if (night < 0) setNight(0);
        const k = calm ? 1 : 1 - Math.exp(-dt * 6); if (spin) goal.a += dt * 0.16;
        // Tahač: starý odjede, nový přicouvá a zaklapne
        if (cabId(cabWant) !== cabId(cab)) { if (cab) { cabAt = Math.min(1, cabAt + dt / 1.1); if (cabAt >= 1) { putCab(); fit(); } } else { putCab(); cabAt = 1; } }
        else if (cab && cabAt > 0) { cabAt = Math.max(0, cabAt - dt / 1.9); wave = 1.2; if (!cabAt) { jolt = 1; if (o.onHitch) o.onHitch(); } }
        truck.visible = !!cab && cabAt < 1; truck.position.z = soft2(cabAt) * FAR; const off = !cab || cabAt > 0; prop.scale.y = 1; prop.position.y = off ? 0 : -9; feet.visible = off && !prop.visible;
        jolt = Math.max(0, jolt - dt * 2.2); body.position.z = load.position.z = -Math.sin(jolt * Math.PI) * 0.09; wave = Math.max(0, wave - dt);
        if (filled !== want) { const len = 0.7 + Math.min(items.length, 9) * 0.22; filled = want ? Math.min(1, filled + dt / len) : Math.max(0, filled - dt / len * 1.5); placeLoad(); if (filled === want && o.onLoad) o.onLoad(!!want); }
        if (roll) roll = Math.max(0, roll - dt / 0.8);
        fit(); for (const n of ['a', 'e', 'zoom', 'dist', 'mid']) look[n] += (goal[n] - look[n]) * k; rig.position.z = -look.mid - roll ** 3 * 3; stand.rotation.y = look.a; pose();
        const d = look.dist / look.zoom, y = TALL * 0.46; cam.position.set(0, y + Math.sin(look.e) * d, Math.cos(look.e) * d); cam.lookAt(0, y, 0); gl.shadowMap.needsUpdate = true; gl.render(scene, cam); dirty = false;
    }
    let raf = 0, last = 0, seenNow = true, gone = false; const on = () => !gone && host.isConnected && !document.hidden && seenNow;
    const again = () => { if (!raf) raf = requestAnimationFrame(loop); }; // probudit se umí i samo kreslení, dvě smyčky najednou ale běžet nesmí
    function loop(t) { raf = 0; if (!on()) return; size(); if (!warm(scene, cam)) { last = t; return again(); } if (t - last < 30) return again(); const dt = Math.min(0.05, (t - last) / 1000 || 0); /* 30 snímků za vteřinu stačí i na rychlém monitoru */ last = t; frame(dt); if (!calm || dirty) again(); }
    function wake() { if (!raf && on() && !o.hand) { last = performance.now(); raf = requestAnimationFrame(loop); } }

    // --- Prsty, myš, klávesnice ---
    const ray = new T.Raycaster(), fingers = new Map(); let pinch = 0, travel = 0;
    function hit(e) { const r = canvas.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: 1 - (e.clientY - r.top) / r.height * 2 }, cam); const h = ray.intersectObjects([man.mesh, stand, ...sides], true).find(x => x.object.visible); let q = h && h.object; while (q && q !== scene) { if (q === man.mesh) return 'man'; if (q === sides[0]) return 'prev'; if (q === sides[1]) return 'next'; q = q.parent; } return ''; }
    canvas.addEventListener('pointerdown', e => { fingers.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; travel = fingers.size > 1 ? 99 : 0; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => {
        const f = fingers.get(e.pointerId); if (!f) return; const dx = e.clientX - f[0], dy = e.clientY - f[1]; travel += Math.abs(dx) + Math.abs(dy); if (travel < 6) return; f[0] = e.clientX; f[1] = e.clientY;
        if (fingers.size === 2) { const [p, q] = [...fingers.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pinch) zoom(d / pinch); pinch = d; } turn(dx * 0.009, e.pointerType === 'mouse' || fingers.size === 2 ? dy * 0.005 : 0);
    });
    for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { const one = fingers.size === 1; fingers.delete(e.pointerId); pinch = 0; if (n === 'pointerup' && one && travel < 6 && !e.button) { const h = hit(e); if (h === 'man') { wave = 2.4; wake(); } if (h && o.onTap) o.onTap(h); } });
    canvas.addEventListener('keydown', e => { const m = { ArrowLeft: () => turn(-0.18, 0), ArrowRight: () => turn(0.18, 0), ArrowUp: () => turn(0, 0.08), ArrowDown: () => turn(0, -0.08), '+': () => zoom(1.2), '=': () => zoom(1.2), '-': () => zoom(1 / 1.2) }[e.key]; if (m) { e.preventDefault(); m(); } });
    canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-Math.max(-160, Math.min(160, e.deltaY * (e.deltaMode ? 33 : 1))) * 0.0018)); }, { passive: false });
    const seen = () => wake(), ro = new ResizeObserver(() => { size(); if (!raf) frame(0); }), io = new IntersectionObserver(e => { seenNow = e[e.length - 1].isIntersecting; wake(); }); document.addEventListener('visibilitychange', seen); ro.observe(host); io.observe(host);
    function dispose() { cancelAnimationFrame(raf); raf = 0; o.hand = true; gone = true; now = null; ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', seen); scene.traverse(q => { if (q.geometry) q.geometry.dispose(); if (q.isSkinnedMesh) q.skeleton.dispose(); }); for (const g of cabs.values()) for (const n in g) g[n].dispose(); pics.forEach(m => { m.map.dispose(); m.dispose(); }); if (scene.background) scene.background.dispose(); scene.environment.dispose(); gl.dispose(); gl.forceContextLoss(); canvas.remove(); }
    return { show, setLoad, setOpen, setSpin, turn, zoom, face, frame, dispose, gl, scene, cam, goal, look, wake, hit, stop: () => { cancelAnimationFrame(raf); raf = 0; }, get loaded() { return !!want; }, get opened() { return opened; }, get spin() { return spin; }, get busy() { return filled !== want || cabId(cabWant) !== cabId(cab) || !!cab && cabAt > 0; } };
}
