// ============================================================
// HLEDÁNÍ ZÁVADY NA AUTĚ
// Hráč vidí na autě čtyři místa. Klepne, kamera tam dojede, posvítí si a hned ví: fajfka, nebo kosočtverec „tady to je“.
// Na správném místě je závada opravdu vidět (kouř, louže, vyfouklá guma…). Po každém špatném místě je znamení výraznější.
// Nikde není napsané, co je rozbité. Stav hry se tu nečte ani nemění.
//
// const find = createServisFind(THREE, hall, { calm, phone });
// find.open(hall.bays.van, 'van', ['motor', 'kola', 'brzdy', 'kabina'], 'kola');
// v každém snímku find.update(dt), true = něco se hýbe
// find.spot('motor')          bod ve scéně pro štítek, na obrazovku ho převede hall.at('', bod)
// find.view('motor')          pohled pro hall.VIEWS, find.view() je celé auto
// find.peek('motor', good => …)  posvítí si na místo (0,9 s) a řekne, jestli tam závada je
// find.hint(n)                0 až 3, jak výrazné je znamení (počet špatných míst)
// find.close()
// ============================================================

function createServisFind(T, hall, { calm = false, phone = false } = {}) {
    const root = new T.Group(), own = [], PI = Math.PI; root.visible = false; hall.scene.add(root);
    const std = (o = {}) => new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, ...o }), M = { solid: std(), metal: std({ roughness: 0.3, metalness: 0.5 }), wet: std({ roughness: 0.12, transparent: true, opacity: 0.88 }) };
    const pic = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
    const PUFF = pic(128, 128, x => { const g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.55, 'rgba(255,255,255,.78)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
    const LENS = pic(256, 256, x => { x.lineWidth = 20; x.strokeStyle = '#1c2f63'; x.beginPath(); x.arc(108, 108, 82, 0, 7); x.stroke(); x.lineWidth = 9; x.strokeStyle = '#fff'; x.beginPath(); x.arc(108, 108, 82, 0, 7); x.stroke(); x.fillStyle = 'rgba(255,240,180,.28)'; x.fill(); x.lineCap = 'round'; x.strokeStyle = '#1c2f63'; x.lineWidth = 34; x.beginPath(); x.moveTo(176, 176); x.lineTo(228, 228); x.stroke(); x.strokeStyle = '#ff8126'; x.lineWidth = 20; x.stroke(); });
    const lens = new T.Sprite(new T.SpriteMaterial({ map: LENS, transparent: true, depthTest: false, toneMapped: false })); lens.center.set(108 / 256, 1 - 108 / 256); lens.renderOrder = 30; lens.visible = false; hall.scene.add(lens);
    const beam = new T.Mesh(new T.ConeGeometry(1, 1, 28, 1, true).translate(0, -0.5, 0).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: '#ffe9a3', transparent: true, opacity: 0.26, depthWrite: false, side: T.DoubleSide, toneMapped: false })); beam.renderOrder = 6; beam.visible = false; hall.scene.add(beam);
    const make = (draw, to = root) => { const k = new BaseKit(T), g = new T.Group(); draw(k); const q = k.geometry(); for (const n in q) { own.push(q[n]); const m = new T.Mesh(q[n], M[n] || M.solid); m.castShadow = n !== 'wet'; m.receiveShadow = true; g.add(m); } to.add(g); return g; };
    const puff = (color, s) => { const m = new T.SpriteMaterial({ map: PUFF, color, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), q = new T.Sprite(m); own.push(m); q.scale.setScalar(s); q.renderOrder = 5; root.add(q); return q; };
    const patch = (w, h, p, ry, draw) => { const t = pic(Math.round(300 * w), Math.round(300 * h), draw), g = new T.PlaneGeometry(w, h), m = new T.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }), q = new T.Mesh(g, m); own.push(t, g, m); q.position.set(...p); q.rotation.y = ry; q.renderOrder = 3; root.add(q); return m; };

    let job = null, run = null, clock = 0, strength = 0, y = 0; const ray = new T.Raycaster();
    const hit = (from, dir, miss) => { ray.set(new T.Vector3(from[0] + job.x, from[1] + y, from[2] + job.z), new T.Vector3(...dir)); ray.near = 0; ray.far = 6; const h = ray.intersectObjects(job.list, false)[0]; return h ? h.distance : miss; };
    const front = (py, xs) => 5.2 - Math.min(...xs.map(x => hit([x, py, 5.2], [0, 0, -1], 4))), side = (py, z) => -4 + Math.min(...[-0.15, 0, 0.15].map(d => hit([-4, py, z + d], [1, 0, 0], 3)));

    // Kam se klepe a odkud se kouká. Čísla vycházejí ze skutečného tvaru auta.
    function layout(type) {
        const van = type === 'van', w = job.wheels, f = w[0] || { x0: -1, r: 0.4, z: 1.75 }, r = w.slice(1, 3).pop() || { x0: -1, r: 0.4, z: -1.8 }, P = {}, my = van ? 0.98 : 1.6, ly = 0.86, lx = van ? -0.62 : -0.85, cy = van ? 1.5 : 2.3, cz = van ? 0.62 : type === 'solo' ? 3.1 : 1.95, [ky, kz] = van ? [1.15, -1.0] : type === 'solo' ? [2.05, -1.2] : [1.75, 1.75], uz = van ? 0.55 : f.z - 2.15;
        const put = (n, p, v) => { P[n] = { p, v: { w: 2.4, h: 1.7, front: 2.4, ...v, x: p[0], y: p[1], z: p[2] } }; };
        put('motor', [0.2, my, front(my, [0, 0.2, 0.4])], { a: -0.28, e: 0.36, w: 2.8, h: 2 }); put('elektrika', [lx, ly, front(ly, [lx - 0.1, lx, lx + 0.1])], { a: -0.5, e: 0.2 }); put('chlazeni', [0.62, 0.42, front(0.42, [0.5, 0.62, 0.7])], { a: 0.1, e: 0.4, w: 2.8, h: 2 });
        put('kabina', [side(cy, cz), cy, cz], { a: -1.05, e: 0.16 }); put('brzdy', [f.x0, f.r, f.z], { a: -0.95, e: 0.18 }); put('kola', [r.x0, r.r, r.z], { a: van ? -1.95 : -1.0, e: 0.16 }); put('podvozek', [-0.95, 0.24, uz], { a: -0.95, e: 0.06 }); put('karoserie', [side(ky, kz), ky, kz], { a: van ? -1.95 : -1.0, e: 0.16 });
        P.f = f; P.r = r; return P;
    }
    // Znamení závady. Vrací funkci (síla 0–1, čas), která ho nakreslí.
    const SIGN = {
        motor(q) { const c = [...Array(7)].map((_, i) => puff('#4a5062', 0.4)); return (s, t) => c.forEach((m, i) => { const u = calm ? (i + 0.6) / 7 : (t * 0.22 + i / 7) % 1; m.position.set(q[0] - 0.25 + Math.sin(i * 2.3) * 0.35 + u * 0.1, q[1] + 0.12 + u * 1.15, q[2] + 0.22 - u * 0.12); m.scale.setScalar(0.34 + u * 0.7); m.material.opacity = Math.pow(Math.sin(u * PI), 0.6) * (0.55 + s * 0.35); }); },
        brzdy(q, P) { const dirt = patch(P.f.r * 1.5, P.f.r * 1.5, [q[0] - 0.012, q[1], q[2]], -PI / 2, (x, W) => { for (let i = 0; i < 260; i++) { const a = i * 2.4, R = Math.sqrt(i / 260) * W * 0.47; x.fillStyle = `rgba(${i % 3 ? '92,48,20' : '40,24,16'},.5)`; x.beginPath(); x.arc(W / 2 + Math.cos(a) * R, W / 2 + Math.sin(a) * R, 5 + i % 7, 0, 7); x.fill(); } }), c = [0, 1, 2, 3].map(() => puff('#59351f', 0.3)); return (s, t) => { dirt.opacity = 0.65 + s * 0.35; c.forEach((m, i) => { const u = calm ? (i + 0.5) / 4 : (t * 0.25 + i / 4) % 1; m.position.set(q[0] - 0.12 - u * 0.12, q[1] + 0.1 + u * 0.7, q[2] + Math.sin(i * 2) * 0.2); m.scale.setScalar(0.2 + u * 0.45); m.material.opacity = Math.sin(u * PI) * (0.35 + s * 0.5); }); }; },
        kola(q, P) { const R = P.r.r, g = make(k => { k.add('solid', '#14161d', new T.SphereGeometry(1, 24, 14).scale(0.16, R * 0.2, R * 0.78), q[0] + 0.1, R * 0.13, q[2]); k.tube('metal', '#ffc21a', 0.035, 0.03, q[0] - 0.05, R * 0.42, q[2] + R * 0.62, 'x', 14).tube('metal', '#dfe6f2', 0.012, 0.1, q[0] - 0.02, R * 0.42, q[2] + R * 0.62, 'x', 8); for (let i = 0; i < 5; i++) k.box('solid', '#2b2f3c', 0.05 + i % 2 * 0.03, 0.012, 0.09, q[0] - 0.2 - i % 3 * 0.09, 0.003, q[2] - 0.35 + i * 0.17, i); }), c = [0, 1, 2].map(() => puff('#dfe8f5', 0.2)); return (s, t) => { g.scale.set(1, 1 + s * 0.35, 1); c.forEach((m, i) => { const u = calm ? (i + 0.5) / 3 : (t * 0.6 + i / 3) % 1; m.position.set(q[0] - 0.1 - u * 0.3, R * 0.42 + u * 0.06, q[2] + R * 0.62 + u * 0.12); m.scale.setScalar(0.08 + u * 0.2); m.material.opacity = (1 - u) * (0.35 + s * 0.5); }); }; },
        elektrika(q) { const g = new T.ConeGeometry(0.42, 1.5, 24, 1, true).translate(0, -0.75, 0).rotateX(-PI / 2), m = new T.MeshBasicMaterial({ color: '#ffd062', transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false }), b = new T.Mesh(g, m), h = puff('#ffb13d', 0.6); own.push(g, m); b.position.set(...q); b.rotation.x = 0.08; b.renderOrder = 5; root.add(b); h.position.set(q[0], q[1], q[2] + 0.06); return (s, t) => { const u = calm ? 0.5 : 0.5 + 0.5 * Math.sin(t * 1.7); m.opacity = 0.05 + u * (0.16 + s * 0.2); h.material.opacity = 0.2 + u * (0.45 + s * 0.3); }; }, // světlo pomalu slábne a sílí, nebliká
        chlazeni(q) { const g = make(k => { for (const [x, z, a, b] of [[0, 0, 0.42, 0.3], [0.3, 0.12, 0.26, 0.2], [-0.32, 0.1, 0.24, 0.16], [0.05, 0.28, 0.2, 0.14]]) k.add('wet', '#22b573', new T.SphereGeometry(1, 26, 10).scale(a, 0.018, b), x, 0.012, z); }), c = [0, 1].map(() => make(k => k.ball('wet', '#22b573', 0.028, 0, 0, 0))); g.position.set(q[0], 0, q[2] + 0.12); return (s, t) => { g.scale.set(0.75 + s * 0.7, 1, 0.75 + s * 0.7); c.forEach((m, i) => { const u = calm ? 0.3 + i * 0.35 : (t * 0.7 + i / 2) % 1; m.position.set(q[0] + i * 0.05, (q[1] - 0.1) * (1 - u * u), q[2] + 0.05); }); }; },
        kabina(q) { const m = patch(0.95, 0.62, [q[0] - 0.02, q[1], q[2]], -PI / 2, (x, W, H) => { const g = x.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W * 0.52); g.addColorStop(0, 'rgba(232,242,252,.95)'); g.addColorStop(0.7, 'rgba(214,230,246,.7)'); g.addColorStop(1, 'rgba(214,230,246,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(40,64,110,.75)'; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); x.arc(W / 2, H / 2, 34, 0, 7); x.stroke(); x.beginPath(); x.arc(W / 2, H / 2 + 24, 15, PI * 1.15, PI * 1.85); x.stroke(); for (const s of [-1, 1]) { x.beginPath(); x.arc(W / 2 + s * 13, H / 2 - 8, 1, 0, 7); x.stroke(); } }); return s => { m.opacity = 0.75 + s * 0.25; }; }, // na zamlženém okně je prstem nakreslený smutný obličej
        podvozek(q) { const g = make(k => { k.tube('metal', '#8a5a38', 0.05, 0.8, 0, 0, 0, 'z', 16).add('metal', '#6d4426', new T.CapsuleGeometry(0.1, 0.24, 6, 18), 0, 0, 0.12, PI / 2, 0, 0); k.box('solid', '#1b1d24', 0.03, 0.2, 0.03, 0, 0.02, -0.34); }), d = make(k => { for (let i = 0; i < 6; i++) k.add('solid', i % 2 ? '#6d4426' : '#2a2320', new T.SphereGeometry(1, 14, 8).scale(0.05 + i % 3 * 0.03, 0.01, 0.04 + i % 2 * 0.03), Math.sin(i * 2.1) * 0.18, 0.006, 0.25 + Math.cos(i * 1.7) * 0.2); }); g.position.set(q[0] - 0.08, 0.27, q[2]); d.position.set(q[0] - 0.12, 0, q[2]); return (s, t) => { g.rotation.x = 0.2 + s * 0.14 + (calm ? 0 : Math.sin(t * 2) * 0.03); d.scale.setScalar(0.8 + s * 0.8); }; },
        karoserie(q) { const m = patch(0.9, 0.6, [q[0] - 0.015, q[1], q[2]], -PI / 2, (x, W, H) => { const g = x.createRadialGradient(W * 0.46, H * 0.42, 6, W / 2, H / 2, 82); g.addColorStop(0, 'rgba(30,36,54,.85)'); g.addColorStop(0.6, 'rgba(60,70,94,.45)'); g.addColorStop(1, 'rgba(60,70,94,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.lineCap = 'round'; for (let i = 0; i < 6; i++) { x.strokeStyle = i % 2 ? '#59617a' : '#dfe6f2'; x.lineWidth = 4 + i % 3 * 2; x.beginPath(); x.moveTo(24 + i * 9, 44 + i * 17); x.quadraticCurveTo(W / 2, 20 + i * 24, W - 30 - i * 11, 58 + i * 13); x.stroke(); } }); return s => { m.opacity = 0.7 + s * 0.3; }; }
    };

    // Výhled: co stojí mezi kamerou a autem (vozík, kolo, sloup), se nekreslí. Lidé, kteří by stáli před místem, poodejdou.
    const under = new T.Mesh(new T.PlaneGeometry(160, 160).rotateX(-PI / 2), new T.MeshStandardMaterial({ color: '#8b92a6', roughness: 0.6, envMapIntensity: 0.65 })); under.position.y = -4; under.visible = false; hall.scene.add(under); // dosvítí podlahu tam, kde ji průhled uřízl
    let now = '', front2 = 9, eye = null, folk = [], before = null; const tmp = new T.Vector3(), dir2 = new T.Vector3();
    function clear(gl, sc, cam) { if (before) before.call(hall.scene, gl, sc, cam); if (!job || !cam.isPerspectiveCamera) return; if (!eye) eye = { cam, near: cam.near }; const v = view(now); cam.getWorldDirection(dir2); const far = tmp.set(v.x, v.y, v.z).sub(cam.position).dot(dir2), want = now ? 2.1 : 3.7; front2 += (want - front2) * (calm ? 1 : 0.08); cam.near = Math.max(1, far - front2); cam.updateProjectionMatrix(); }
    function giveWay() { const ps = job.places.map(n => world(job.P[n].p)); folk.forEach(m => { m.visible = !ps.some(p => Math.abs(m.position.x - p[0]) < 1.9 && Math.abs(m.position.z - p[2]) < 2.1); }); }

    function open(bay, type, places, right) {
        close(); const g = bay.g.position; job = { bay, x: g.x, z: g.z + (bay.z || 0), list: [], places, right }; y = bay.y || 0; bay.car.updateMatrixWorld(true); bay.car.traverse(m => { if (m.isMesh && m.visible && m.geometry.attributes.position && !(m.material.transparent && m.material.map)) job.list.push(m); });
        job.wheels = find3(job.list); job.P = layout(type); root.position.set(job.x, y, job.z); root.visible = true; job.draw = SIGN[right](job.P[right].p, job.P); strength = 0; now = ''; front2 = 9; folk = []; hall.scene.traverse(q => { if (q.isSkinnedMesh) folk.push(q); }); giveWay(); under.visible = true; before = hall.scene.onBeforeRender; hall.scene.onBeforeRender = clear; job.draw(0, clock); hall.gl.shadowMap.needsUpdate = true; return true;
    }
    // Kola podle vršků sítě: černá guma tvoří kruh, který se dotýká země
    function find3(list) {
        const pts = []; const v = new T.Vector3(); for (const m of list) { const p = m.geometry.attributes.position, c = m.geometry.attributes.color; if (!c) continue; for (let i = 0; i < p.count; i += 1) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); if (v.y - y < 0.03 && v.x - job.x < -0.4 && c.getX(i) + c.getY(i) + c.getZ(i) < 0.12) pts.push([v.x - job.x, v.z - job.z]); } }
        pts.sort((a, b) => b[1] - a[1]); const out = []; for (const p of pts) { const w = out[out.length - 1]; if (w && w.a - p[1] < 0.55) { w.b = p[1]; w.x0 = Math.min(w.x0, p[0]); } else out.push({ a: p[1], b: p[1], x0: p[0] }); }
        return out.map(w => { const z = (w.a + w.b) / 2; let r = 0; for (const m of list) { const p = m.geometry.attributes.position, c = m.geometry.attributes.color; if (!c) continue; for (let i = 0; i < p.count; i += 3) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); if (Math.abs(v.z - job.z - z) < 0.12 && v.x - job.x < w.x0 + 0.12 && v.y - y < 1.15 && v.y - y > 0.55 && c.getX(i) + c.getY(i) + c.getZ(i) < 0.12) r = Math.max(r, v.y - y); } } return { z, r: Math.min(0.56, Math.max(0.36, r / 2 || 0.45)), x0: w.x0 }; });
    }
    const world = p => [p[0] + job.x, p[1] + y, p[2] + job.z];
    function view(n) {
        if (!job) return null; if (!n) { const b = job.bay, all = job.places.map(q => job.P[q].p), zs = all.map(p => p[2]), z = (Math.max(...zs, 1.6) + Math.min(...zs, 0)) / 2, van = b.n === 'van'; return { x: job.x - 0.3, y: y + (van ? 1.15 : 1.5), z: job.z + z, w: phone ? 5.2 : 6.2, h: van ? 3.9 : 4.6, a: -0.72, e: 0.2 }; }
        const v = job.P[n].v, p = world([v.x, v.y, v.z]); return { ...v, x: p[0], y: p[1], z: p[2], w: v.w * (phone ? 0.9 : 1) };
    }
    function peek(n, done) { if (!job || run || !job.P[n]) return false; run = { n, t: 0, done }; now = n; if (calm) end(); return true; }
    function end() { const r = run; run = null; lens.visible = beam.visible = false; if (r.done) r.done(r.n === job.right); }
    function update(dt = 0) {
        if (!job) return false; clock += dt; giveWay(); job.draw(strength, clock);
        if (run) { run.t += dt / 1.1; if (run.t >= 1) end(); else { const q = world(job.P[run.n].p), v = job.P[run.n].v, u = Math.max(0, run.t - 0.3) / 0.7, dir = new T.Vector3(Math.sin(v.a) * Math.cos(v.e), Math.sin(v.e), Math.cos(v.a) * Math.cos(v.e)), sx = Math.cos(v.a), sz = -Math.sin(v.a), o = Math.sin(u * PI * 2) * 0.24 * (1 - u); // baterka i lupa projedou místo a zastaví se na něm
            lens.visible = beam.visible = run.t > 0.3; lens.position.set(q[0] + sx * o, q[1] + Math.cos(u * PI * 2) * 0.1 * (1 - u), q[2] + sz * o).addScaledVector(dir, 0.15); lens.scale.setScalar(phone ? 0.95 : 0.85); beam.position.copy(lens.position).addScaledVector(dir, 1.6).add(new T.Vector3(sx * 0.7, 0.5, sz * 0.7)); beam.lookAt(2 * beam.position.x - lens.position.x, 2 * beam.position.y - lens.position.y, 2 * beam.position.z - lens.position.z); beam.rotateY(PI); beam.scale.set(0.32, 0.32, beam.position.distanceTo(lens.position)); } }
        return true;
    }
    function close() { if (!job) return; run = null; lens.visible = beam.visible = false; while (root.children.length) root.remove(root.children[0]); own.splice(0).forEach(q => q.dispose()); root.visible = under.visible = false; hall.scene.onBeforeRender = before; if (eye) { eye.cam.near = eye.near; eye.cam.updateProjectionMatrix(); eye = null; } folk.forEach(m => { m.visible = true; }); job = null; hall.gl.shadowMap.needsUpdate = true; }
    return { open, close, update, peek,
        view(n) { if (job && !run) now = n || ''; return view(n); },
        spot: n => job ? world(job.P[n].p) : null, hint(n) { strength = Math.max(0, Math.min(1, n / 3)); }, get running() { return !!run; }, get wheels() { return job && job.wheels; },
        debug(n, t) { now = n; run = { n, t }; update(0); }, // jen pro náhledy
        dispose() { close(); hall.scene.remove(root, lens, beam, under); for (const k in M) M[k].dispose(); for (const m of [lens.material, beam.material, beam.geometry, under.geometry, under.material, PUFF, LENS]) m.dispose(); } };
}
