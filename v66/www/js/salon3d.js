// ============================================================
// AUTOSALON VE 3D
// Kruhová hala s točnou. Tah otáčí autem na točně, kamera zůstává, takže pozadí nikdy nezakryje výhled.
// Auta jsou stejná jako na základně (BASE_BUILD.truck z base3d.js a models3d.js), jen mají lesklejší lak a odrazy.
// ============================================================

function createSalon3d(T, host) {
    const phone = matchMedia('(max-width: 768px)').matches, ROOM = 20, TOP = 0.32; // poloměr haly a výška točny
    host.innerHTML = `<canvas tabindex="0" role="img"></canvas><p class="sa-say" role="status" hidden></p>
        <div class="sa-tools"><div class="b3-seg"><button type="button" data-do="cab">Do kabiny</button><button type="button" data-do="lamps" aria-pressed="false">Světla</button><button type="button" data-do="horn">Zatroubit</button><button type="button" data-do="spin" aria-pressed="true">Točit</button></div>
        <div class="b3-seg sa-zoom"><button type="button" data-do="in" aria-label="Přiblížit">+</button><button type="button" data-do="out" aria-label="Oddálit">−</button></div></div>`;
    const canvas = host.querySelector('canvas'), said = host.querySelector('.sa-say'), key = d => host.querySelector(`[data-do=${d}]`);
    const gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, stencil: true, powerPreference: 'high-performance' });
    gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false; const warm = createWarmUp(gl, host, 'Rozsvěcím salon…');
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 1, 90);
    let calm = isBaseCalm(), low = false, dirty = true, raf = 0, last = 0, clock = 0, poll = 0, onScreen = true, slow = [], sky = -1, size = '';
    let car = null, sig = '', roll = 0, inCab = false, spin = !calm, lampsOn = false, lamp = 0, sayAt = 0;
    const goal = { a: -0.7, e: 0.17, zoom: 1 }, look = { a: -0.7, e: 0.17, zoom: 1, dist: 0, y: 1.3 }, peek = { a: 0, e: 0 };

    // --- Světlo a materiály ---
    // Lak odráží jednoduchou místnost se světelnými panely. Vyrobí se jednou při startu.
    { const s = new T.Scene(), pm = new T.PMREMGenerator(gl), add = (c, w, h, d, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.material.color.multiplyScalar(w === 30 ? 1 : 5); m.position.set(x, y, z); s.add(m); };
      add('#5a5678', 30, 14, 30, 0, 5, 0); add('#ffffff', 16, 0.2, 3, 0, 11, 0); add('#ffffff', 16, 0.2, 2, 0, 11, 7); add('#ffe2c0', 0.2, 7, 6, -14, 5, 3); add('#cfdcff', 0.2, 7, 6, 14, 5, 3); add('#ffffff', 9, 4, 0.2, 0, 7, 14);
      scene.environment = pm.fromScene(s, 0.03).texture; pm.dispose(); s.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } }); }
    const hemi = new T.HemisphereLight('#f6f4ff', '#5a5470', 0.8), sun = new T.DirectionalLight('#fff4e4', 1.9);
    sun.position.set(-7, 16, 11); sun.castShadow = true; sun.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.05; sun.shadow.radius = 5;
    Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 2, far: 40 }); scene.add(hemi, sun);
    const std = (o = {}) => new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.05, ...o });
    const room = { solid: std({ roughness: 0.75, envMapIntensity: 0.45 }), glass: std({ roughness: 0.1, metalness: 0.4 }), lit: new T.MeshBasicMaterial({ vertexColors: true }), neon: new T.MeshBasicMaterial({ vertexColors: true }) };
    const paint = { solid: std(), glass: std({ roughness: 0.06, metalness: 0.55, envMapIntensity: 1.5 }), lit: new T.MeshBasicMaterial({ vertexColors: true }), neon: new T.MeshBasicMaterial({ vertexColors: true }) };
    const others = { ...paint, solid: std(), lit: new T.MeshBasicMaterial({ vertexColors: true, color: '#9e9e9e' }) }; // sousední auta zůstávají lesklá a zhasnutá
    const meshes = (geo, mats) => { const g = new T.Group(); for (const k in geo) { const m = new T.Mesh(geo[k], mats[k]); m.castShadow = k === 'solid'; m.receiveShadow = k === 'solid'; g.add(m); } return g; };
    const make = f => { const k = new BaseKit(T); f(k); return k.geometry(); };
    const glow = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,244,214,1)'); g.addColorStop(0.35, 'rgba(255,232,180,.35)'); g.addColorStop(1, 'rgba(255,220,150,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
    const signs = {};
    function sign(text, w, h, bg, fg) {
        const id = [text, bg, fg, (w / h).toFixed(2)].join('|');
        if (!signs[id]) { const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const x = c.getContext('2d'); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); } x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; let s = c.height * 0.74; do { x.font = `800 ${s}px Inter, Arial, sans-serif`; s -= 3; } while (x.measureText(text).width > 950); x.fillText(text, 512, c.height * 0.54); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; signs[id] = new T.MeshBasicMaterial({ map: t, transparent: !bg }); }
        return new T.Mesh(new T.PlaneGeometry(w, h), signs[id]);
    }

    // --- Hala. Stěna, strop i světla mají líc jen dovnitř, kamera zvenku se dívá skrz ně. ---
    const panes = new T.MeshBasicMaterial({ color: '#9fcbf5' });
    (function hall() {
        const flat = (geo, m, y) => { const f = new T.Mesh(geo, m); f.rotation.x = -Math.PI / 2; f.position.y = y; f.receiveShadow = true; scene.add(f); return f; };
        flat(new T.CircleGeometry(ROOM, 72), new T.MeshStandardMaterial({ color: '#343056', roughness: 0.32, metalness: 0.1, envMapIntensity: 0.55, stencilWrite: true, stencilFunc: T.NotEqualStencilFunc, stencilRef: 1 }), 0); // pod točnou podlaha není, je tam vidět odraz
        flat(new T.CircleGeometry(60, 24), new T.MeshBasicMaterial({ color: '#2b2650' }), -14);
        const wall = new T.Mesh(new T.CylinderGeometry(ROOM, ROOM, 9, 72, 1, true), new T.MeshStandardMaterial({ color: '#443d78', roughness: 0.9, side: T.BackSide, envMapIntensity: 0.4 })); wall.position.y = 4.5; scene.add(wall);
        const roof = new T.Mesh(new T.CircleGeometry(ROOM, 72), new T.MeshBasicMaterial({ color: '#2a2552' })); roof.rotation.x = Math.PI / 2; roof.position.y = 9; scene.add(roof);
        const inside = (m, a, y, r = ROOM - 0.12) => { m.position.set(Math.sin(a) * r, y, Math.cos(a) * r); m.rotation.y = a + Math.PI; scene.add(m); return m; };
        const warm = new T.MeshBasicMaterial({ color: '#ffcf9a' }), cool = new T.MeshBasicMaterial({ color: '#a99cff' });
        for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; if (i % 3 === 0 && i !== 12) for (const s of [-1, 1]) inside(new T.Mesh(new T.PlaneGeometry(2.3, 4.6), panes), a + s * 0.062, 3.4); else if (i !== 11 && i !== 13 && i !== 12) inside(new T.Mesh(new T.PlaneGeometry(0.14, 6.2), i % 3 === 1 ? warm : cool), a, 4); }
        // Na telefonu je nápis menší, aby ho nezakryl přepínač 3D a Fotka
        for (const [a, y] of [[Math.PI, 5], [0, 7.2]]) { const n = inside(sign('JIRSTAN AUTOSALON', 10, 1.35, '', '#ffd9b0'), a, y, ROOM - 1); n.name = 'napis'; if (phone) n.scale.setScalar(0.74); }
        for (const r of [6, 11.5]) { const ring = new T.Mesh(new T.RingGeometry(r, r + 0.35, 72), warm); ring.rotation.x = Math.PI / 2; ring.position.y = 8.7; scene.add(ring); }
        const k = new BaseKit(T), pot = (x, z, s) => { k.cyl('solid', '#e9e4f5', 0.5 * s, 0.38 * s, 0.75 * s, x, 0, z, 18); for (let i = 0; i < 7; i++) { const a = i * 0.9; k.add('solid', i % 2 ? '#3f8f63' : '#57ab78', new T.SphereGeometry(0.42 * s, 10, 8), x + Math.sin(a) * 0.32 * s, (1.1 + (i % 3) * 0.38) * s, z + Math.cos(a) * 0.32 * s); } };
        pot(-16.8, -8, 1.25); pot(16.8, -8, 1.25); pot(-5.6, -17.2, 1.1); pot(5.6, -17.2, 1.1); pot(-13, 12, 1.1); pot(13, 12, 1.1);
        k.box('solid', '#e9e4f5', 3.4, 1.05, 0.9, 0, 0, -16.6).box('solid', '#8a5a3a', 3.7, 0.1, 1.15, 0, 1.05, -16.6).box('neon', '#ffa463', 3.42, 0.07, 0.92, 0, 0.16, -16.6).box('solid', '#1d212b', 0.7, 0.45, 0.06, 0.9, 1.2, -16.7); // pult
        scene.add(meshes(k.geometry(), room));
    })();
    // Prodavač stojí vedle točny, ať je vidět, jak je auto velké
    const seller = meshes(make(k => k.box('solid', '#20263d', 0.44, 0.86, 0.28, 0, 0, 0).box('solid', '#f4f6fa', 0.56, 0.66, 0.34, 0, 0.86, 0).box('solid', '#ff9d5c', 0.1, 0.42, 0.03, 0, 1.06, 0.18).box('solid', '#f4f6fa', 0.15, 0.6, 0.18, -0.36, 0.9, 0).box('solid', '#f4f6fa', 0.15, 0.6, 0.18, 0.36, 0.9, 0).box('solid', '#e8b58c', 0.13, 0.13, 0.15, -0.36, 0.78, 0).box('solid', '#e8b58c', 0.13, 0.13, 0.15, 0.36, 0.78, 0)
        .cyl('solid', '#e8b58c', 0.08, 0.08, 0.1, 0, 1.5, 0, 8).add('solid', '#e8b58c', new T.SphereGeometry(0.17, 14, 10), 0, 1.71, 0).add('solid', '#4a3426', new T.SphereGeometry(0.18, 14, 10, 0, Math.PI * 2, 0, 1.5), 0, 1.74, -0.025).box('solid', '#1b1b22', 0.03, 0.04, 0.02, -0.06, 1.7, 0.16).box('solid', '#1b1b22', 0.03, 0.04, 0.02, 0.06, 1.7, 0.16).box('solid', '#a8443c', 0.09, 0.022, 0.02, 0, 1.625, 0.155)), room); scene.add(seller);

    // Točna: deska je trochu průhledná a pod ní je auto podruhé vzhůru nohama, vypadá to jako odraz na leštěné podlaze
    const stand = new T.Group(), disc = new T.Group(), topMat = new T.MeshStandardMaterial({ color: '#57508a', roughness: 0.25, metalness: 0.15, transparent: true, opacity: 0.8, envMapIntensity: 0.6 });
    { const top = new T.Mesh(new T.CircleGeometry(1, 96), topMat), mask = new T.Mesh(top.geometry, new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilZPass: T.ReplaceStencilOp })), side = new T.Mesh(new T.CylinderGeometry(1, 1.012, TOP, 96, 1, true), new T.MeshStandardMaterial({ color: '#2a2549', roughness: 0.5 })), edge = new T.Mesh(new T.RingGeometry(0.985, 1, 96), new T.MeshBasicMaterial({ color: '#ffa463' }));
      top.rotation.x = edge.rotation.x = mask.rotation.x = -Math.PI / 2; top.position.y = mask.position.y = TOP; mask.renderOrder = -9; top.receiveShadow = true; top.renderOrder = 2; side.position.y = TOP / 2; edge.position.y = TOP + 0.012; edge.renderOrder = 3;
      disc.add(mask, top, side, edge); scene.add(disc, stand); stand.position.y = TOP; }
    const mirror = {}; for (const k in paint) mirror[k] = paint[k].clone();

    // Vnitřek kabiny pro pohled ze sedadla řidiče. Počátek je v očích, dopředu je -z, stojí v autě a hlava se v něm otáčí.
    const inside = new T.Group(); inside.visible = false; inside.rotation.y = Math.PI; stand.add(inside);
    function buildCabin(v, ex) {
        inside.children.slice().forEach(m => { inside.remove(m); m.traverse(o => { if (o.geometry) o.geometry.dispose(); }); });
        const half = v.type === 'van' ? 0.96 : 1.14, L = ex - half, Q = ex + half, mid = (L + Q) / 2, dark = '#232838', soft = '#343b52';
        inside.add(meshes(make(k => {
            k.box('solid', dark, Q - L, 0.6, 0.34, mid, -0.96, -0.62).box('solid', soft, Q - L, 0.03, 0.36, mid, -0.37, -0.62).box('neon', '#ffa463', Q - L, 0.012, 0.01, mid, -0.4, -0.445); // palubní deska
            k.box('solid', dark, 0.5, 0.13, 0.14, 0, -0.38, -0.6); for (const x of [-0.11, 0.11]) k.tube('neon', '#dfe6ff', 0.055, 0.012, x, -0.318, -0.528, 'z', 24).tube('solid', '#151827', 0.047, 0.014, x, -0.318, -0.526, 'z', 24).box('neon', '#ffa463', 0.008, 0.04, 0.004, x, -0.32, -0.516, 0, 0, 0.7); // budíky
            k.box('solid', '#151827', 0.3, 0.16, 0.018, mid, -0.375, -0.505); // displej
            for (const x of [L, Q]) k.box('solid', dark, 0.07, 0.75, 1.25, x, -1.05, 0.1).box('solid', soft, 0.09, 0.04, 1.25, x, -0.31, 0.1).box('solid', dark, 0.08, 1.2, 0.1, x, -0.35, -0.58, 0, 0.12).box('solid', dark, 0.08, 1.2, 0.14, x, -0.35, 0.72); // dveře a sloupky
            k.box('solid', '#4a5068', Q - L, 0.05, 1.3, mid, 0.78, 0.1).box('solid', dark, Q - L, 0.1, 0.1, mid, 0.7, -0.52); // strop
        }), room));
        const screen = sign(v.model.replace(/ \(.*/, ''), 0.27, 0.13, '#12324a', '#a5ecff'); screen.position.set(mid, -0.295, -0.494); inside.add(screen);
        const wheel = meshes(make(k => k.add('solid', '#10121b', new T.TorusGeometry(0.18, 0.017, 10, 40), 0, 0, 0).box('solid', '#3a415a', 0.33, 0.035, 0.02, 0, -0.0175, 0).box('solid', '#3a415a', 0.035, 0.17, 0.02, 0, -0.17, 0).tube('solid', '#ffc21a', 0.036, 0.03, 0, 0, 0, 'z', 18)), room);
        wheel.position.set(0, -0.37, -0.42); wheel.rotation.x = -0.5; inside.add(wheel); inside.traverse(o => { o.castShadow = o.receiveShadow = false; });
    }

    // --- Auto ---
    const geos = new Map(); let turnNo = 0; // u tvaru je číslo výměny, při které byl naposledy vidět
    function geoOf(v, part) { const k = [v.type, v.model, v.color, part].join('|'), g = geos.get(k) || { g: make(k => BASE_BUILD.truck(k, v, part)) }; g.at = turnNo; geos.set(k, g); return g.g; }
    // Aut krát barev je přes dvě stě, proto se dávno nepoužité tvary uvolňují
    function tidy() { if (geos.size > 36) geos.forEach((x, k) => { if (x.at < turnNo) { Object.values(x.g).forEach(g => g.dispose()); geos.delete(k); } }); }
    const asCar = c => ({ type: c.type, model: c.model, color: getSalonColor(c), trailer: c.type === 'semi' && salon.trailer ? 'PLACHTA' : '' });
    function sideSigns(g, text, w, h, x, y, z) { for (const s of [-1, 1]) { const m = sign(text, w, h, BASE_PAL.navy, '#ffc21a'); m.position.set(s * x, y, z); m.rotation.y = s * Math.PI / 2; g.add(m); } }
    let wrap = null; // polep aut (cedule3d.js)
    function build(v, mats, own) {
        const g = meshes(geoOf(v, 'cab'), mats), p = getTruckPlate(v);
        const pol = canWrap(); if (pol) for (const part of ['cab', v.trailer && 'trailer']) { const m = part && (own || part === 'trailer') && companyWrap(T, v, part, wrap = wrap || wrapMaterials(T, { lesk: true, done: () => { dirty = true; } })); if (m) g.add(m); }
        if (v.trailer) { g.add(meshes(geoOf(v, 'trailer'), mats)); const ts = getTrailerSign(v.trailer); if (ts && !pol) sideSigns(g, ts.text, ts.w, ts.h, ts.x, ts.y, ts.z); }
        if (own && !pol && v.type === 'solo') sideSigns(g, 'JIRSTAN LOGISTICS', 4.8, 0.72, 1.29, 2.7, -1.4);
        if (own && !pol && v.type === 'van') sideSigns(g, 'JIRSTAN', 2.2, 0.5, 1.04, 1.82, -0.9);
        if (p) { const m = sign(p.text, p.w, p.h, p.bg, p.fg); m.position.set(0, p.y, p.z); g.add(m); }
        return g;
    }
    const drop = g => { if (g && g.parent) g.parent.remove(g); if (g) g.traverse(o => { if (o.geometry && o.geometry.type === 'PlaneGeometry') o.geometry.dispose(); }); };
    // Kde svítí reflektory: střed světlých ploch na čele, vlevo a vpravo zvlášť
    function findLamps(v, front) {
        const p = (geoOf(v, 'cab').lit || { attributes: { position: { array: [] } } }).attributes.position.array, sum = { 1: [0, 0, 0, 0], '-1': [0, 0, 0, 0] };
        for (let i = 0; i < p.length; i += 3) if (p[i + 2] > front - 0.7 && p[i + 1] < 1.8) { const s = sum[p[i] > 0 ? 1 : -1]; s[0] += p[i]; s[1] += p[i + 1]; s[2] = Math.max(s[2], p[i + 2]); s[3]++; }
        return [1, -1].map(k => sum[k]).filter(s => s[3]).map(s => [s[0] / s[3], s[1] / s[3], s[2] + 0.05]);
    }
    const beamMat = new T.MeshBasicMaterial({ map: glow, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending }), haloMat = new T.SpriteMaterial({ map: glow, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending });
    const sides = [new T.Group(), new T.Group()]; sides.forEach(g => scene.add(g));
    const hitGeo = new T.BoxGeometry(1, 1, 1), hitMat = new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }); // na vedlejší auto se dá klepnout kamkoli, i do mezery za kabinou
    // Sedadlo řidiče [x, y, z]: půl metru za čelním sklem, u kapoty je vidět i kapota
    function getEye(v, rig) {
        const s = getTruckLook(v.model) || { roof: 3 };
        if (v.type === 'van') return [0.42, 1.98, (s.nose || 1.5) - 0.5];
        if (s.shape === 'bonnet') return [0.42, 2.82, 5.5]; if (s.shape === 'aero') return [0, 2.62, 6.2]; if (s.shape === 'heavy') return [0.42, 2.85, 6.25];
        return [0.42, Math.min(2.15, s.roof - 1) + 0.45, rig.front - 0.6];
    }
    function show(c) {
        const own = c && salon.bought === c.key, next = c ? [c.key, c.model, getSalonColor(c), salon.trailer && c.type === 'semi', own].join('|') : '';
        if (next === sig) return; turnNo++; const fresh = !c || !sig.startsWith(c.key + '|'); sig = next;
        if (car) { drop(car.g); drop(car.shade); } car = null; sides.forEach(g => { while (g.children.length) drop(g.children[0]); });
        if (inCab && fresh) sit(false);
        canvas.setAttribute('aria-label', c ? `${c.model}${getCarColor(getSalonColor(c)) ? `, ${getCarColor(getSalonColor(c)).n.toLowerCase()} barva,` : ''} na točně. Šipkami vlevo a vpravo autem otáčíš, nahoru a dolů měníš výšku pohledu, plus a minus přibližuješ.` : 'Prázdná točna');
        dirty = true; gl.shadowMap.needsUpdate = true; if (!c) return;
        const v = asCar(c), rig = getBaseRig(v), wear = c.used ? (100 - numOr(c.used.estimatedCond, 60)) / 100 : 0;
        paint.solid.color.set('#ffffff').lerp(new T.Color('#a08f78'), wear * 0.75); paint.solid.roughness = 0.42 + wear * 0.45; mirror.solid.color.copy(paint.solid.color); mirror.solid.roughness = paint.solid.roughness;
        const g = build(v, paint, own), mid = (rig.front + rig.rear) / 2, H = v.trailer ? 4.1 : (getTruckLook(v.model) || { roof: 3.4 }).roof + (v.type === 'solo' ? 0.55 : 0), half = (rig.front - rig.rear) / 2;
        g.position.z = -mid; stand.add(g);
        const shade = build(v, mirror, own); shade.scale.y = -1; shade.position.z = -mid; shade.traverse(o => { o.castShadow = o.receiveShadow = false; o.renderOrder = -5; }); shade.visible = !low; stand.add(shade);
        car = { v, rig, g, shade, mid, H, R: Math.hypot(half, 1.45), eye: getEye(v, rig), key: c.key }; buildCabin(v, car.eye[0]);
        for (const p of findLamps(v, rig.front)) { const h = new T.Sprite(haloMat); h.scale.setScalar(1.5); h.position.set(p[0], p[1], p[2] + 0.08); g.add(h); }
        const beam = new T.Mesh(new T.PlaneGeometry(3.6, 6.4), beamMat); beam.rotation.x = -Math.PI / 2; beam.position.set(0, 0.03, rig.front + 2.2); beam.renderOrder = 4; g.add(beam);
        disc.scale.set(car.R + 0.75, 1, car.R + 0.75);
        const r = car.R + 1.6; seller.position.set(r * 0.84, 0, -r * 0.54); seller.rotation.y = -0.4;
        // Vedle stojí předchozí a další auto ze stejného výběru
        const list = getSalonList(salon.group), i = list.findIndex(x => x.key === c.key);
        if (!phone && !v.trailer && list.length > 2) sides.forEach((s, n) => { const x = list[(i + (n ? 1 : -1) + list.length) % list.length], w = { ...asCar(x), trailer: '' }, q = getBaseRig(w), m = build(w, others), hit = new T.Mesh(hitGeo, hitMat); hit.scale.set(2.6, 3.6, q.front - q.rear); hit.position.set(0, 1.8, (q.front + q.rear) / 2); m.add(hit); m.position.z = -(q.front + q.rear) / 2; s.add(m); s.position.set(n ? 10 : -10, 0, -10.5); s.rotation.y = n ? -0.75 : 0.75; });
        tidy(); fit(); if (fresh) { roll = calm || !look.dist ? 0 : 1; goal.zoom = 1; } if (!look.dist) look.dist = car.dist;
        if (inCab) sit(true); // stejné auto s návěsem nebo bez něj: hráč zůstává sedět
    }
    // Vzdálenost, ze které se auto vejde do obrazu v každém natočení
    function fit() {
        if (!car || !cam.aspect) return; const tan = Math.tan(cam.fov * Math.PI / 360), side = Math.atan(tan * cam.aspect);
        car.dist = Math.max((car.R + 0.35) / Math.sin(side), car.R * 0.8 * Math.cos(goal.e) + (car.H / 2 * Math.cos(goal.e) + car.R * Math.sin(goal.e) + 0.4) / tan);
    }

    // --- Ovládání ---
    const say = t => { said.textContent = t; said.hidden = !t; sayAt = clock + 5; };
    function setSpin(on) { spin = on && !calm; key('spin').setAttribute('aria-pressed', spin); }
    function turn(dx, dy) {
        dirty = true; if (inCab) { peek.a = Math.max(-1.5, Math.min(1.5, peek.a + dx)); peek.e = Math.max(-0.45, Math.min(0.5, peek.e + dy)); return; }
        setSpin(false); goal.a += dx; goal.e = Math.max(0.03, Math.min(1.05, goal.e + dy)); if (dy) fit();
    }
    function zoom(f) { if (inCab) return; goal.zoom = Math.max(1, Math.min(2.8, goal.zoom * f)); dirty = true; }
    function sit(on) {
        inCab = !!(on && car); inside.visible = inCab; if (car) car.g.traverse(o => { if (o.material === paint.glass) o.visible = !inCab; }); peek.a = peek.e = 0; host.classList.toggle('in-cab', inCab); key('cab').textContent = inCab ? 'Ven z auta' : 'Do kabiny'; if (inCab) setSpin(false);
        cam.fov = inCab ? (host.clientWidth < 640 ? 74 : 62) : 30; cam.near = inCab ? 0.1 : 1; cam.updateProjectionMatrix(); fit(); gl.shadowMap.needsUpdate = dirty = true;
    }
    function setLamps(on) { lampsOn = on; key('lamps').setAttribute('aria-pressed', on); if (calm) lamp = on ? 1 : 0; dirty = true; }
    function honk() {
        if (!getVolume()) return say('Hlasitost je na nule. Přidáš ji v nabídce v Nastavení.');
        if (!isBaseSoundOn()) return say('Zvuky základny jsou vypnuté. Zapneš je na Vrátnici.');
        if (!getSettings().cars) return say('Zvuky aut jsou vypnuté. Zapneš je v nabídce v Nastavení.');
        if (car) baseSound(car.v.type === 'van' ? 'beep' : 'horn');
    }
    host.querySelector('.sa-tools').addEventListener('click', e => {
        const b = e.target.closest('button'), d = b && b.dataset.do; if (!d) return;
        if (d === 'in' || d === 'out') zoom(d === 'in' ? 1.3 : 1 / 1.3); else if (d === 'cab') sit(!inCab); else if (d === 'lamps') setLamps(!lampsOn); else if (d === 'horn') honk();
        else if (calm) say('Máš zapnuté Méně pohybu, proto se točna sama netočí. Tahem ji otočíš.'); else { if (inCab) sit(false); setSpin(!spin); }
    });
    // Klepnutí: vedlejší auto přijede na točnu, prodavač něco řekne
    const ray = new T.Raycaster(); let lineNo = 0;
    function hitAt(e) {
        if (inCab) return ''; const r = canvas.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: 1 - (e.clientY - r.top) / r.height * 2 }, cam);
        const own = o => { while (o && o !== scene) { if (o === seller) return 'seller'; if (o === sides[0]) return 'prev'; if (o === sides[1]) return 'next'; if (o === stand) return 'car'; o = o.parent; } return ''; };
        const h = ray.intersectObjects([seller, stand, ...sides], true).find(x => x.object.visible && !x.object.isSprite && x.object.material !== beamMat); return h ? own(h.object) : '';
    }
    function talk() {
        const v = car && car.v, lines = ['Dobrý den! Kupovat nemusíte, klidně se jen dívejte.', 'Zkuste si sednout do kabiny, dveře jsou otevřené.'];
        if (v) lines.push(`Ze skladu uveze ${getLoadPieces(v)} kusů zboží.`, v.type === 'semi' ? 'K tahači budete potřebovat i návěs. Zaškrtněte vedle, jak spolu vypadají.' : v.type === 'solo' ? 'Skříň je součástí auta, návěs k němu nekupujete.' : 'S dodávkou se dobře začíná. Stačí jí řidič.', 'Zkuste rozsvítit světla, hned vypadá jinak.'); if (v && salon.key.startsWith('new')) lines.push('Barvu si vyberte, jakou chcete. Všechny jsou v ceně.');
        say('Prodavač: ' + lines[lineNo++ % lines.length]);
    }
    function tap(e) { const h = hitAt(e); if (h === 'seller') talk(); else if (h === 'prev' || h === 'next') stepSalon(h === 'next' ? 1 : -1); }
    const fingers = new Map(); let pinch = 0, travel = 0;
    canvas.addEventListener('pointerdown', e => { fingers.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; travel = fingers.size > 1 ? 99 : 0; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => {
        const f = fingers.get(e.pointerId); if (!f) { if (e.pointerType === 'mouse') canvas.style.cursor = /seller|prev|next/.test(hitAt(e)) ? 'pointer' : ''; return; } const dx = e.clientX - f[0], dy = e.clientY - f[1]; travel += Math.abs(dx) + Math.abs(dy); if (travel < 6) return; f[0] = e.clientX; f[1] = e.clientY;
        if (fingers.size === 2) { const [p, q] = [...fingers.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pinch) zoom(d / pinch); pinch = d; }
        turn(dx * (inCab ? 0.005 : 0.009), e.pointerType === 'mouse' || fingers.size === 2 ? dy * 0.005 : 0);
    });
    for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { const one = fingers.size === 1; fingers.delete(e.pointerId); pinch = 0; if (n === 'pointerup' && one && travel < 6 && !e.button) tap(e); });
    canvas.addEventListener('keydown', e => { const m = { ArrowLeft: () => turn(-0.18, 0), ArrowRight: () => turn(0.18, 0), ArrowUp: () => turn(0, 0.08), ArrowDown: () => turn(0, -0.08), '+': () => zoom(1.2), '=': () => zoom(1.2), '-': () => zoom(1 / 1.2), Escape: inCab ? () => sit(false) : null }[e.key]; if (m) { e.preventDefault(); m(); } });
    // Kolečko nad scénou jen přibližuje, stránku nikdy neposune
    host.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-Math.max(-160, Math.min(160, e.deltaY * (e.deltaMode ? 33 : 1))) * 0.0018)); }, { passive: false });
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (salon.view) leaveSalon3d('Zařízení 3D vypnulo, ukazuju fotku.'); });

    // --- Smyčka ---
    function resize() {
        const w = host.clientWidth, h = host.clientHeight, dpr = low ? 1 : getSharpness(); if (!w || !h || size === [w, h, dpr].join()) return;
        size = [w, h, dpr].join(); gl.setPixelRatio(dpr); gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (inCab) sit(true); else { fit(); if (car) look.dist = car.dist; } dirty = true;
    }
    const at = new T.Vector3(), dir = new T.Euler(0, 0, 0, 'YXZ');
    function draw(dt) {
        const k = calm ? 1 : 1 - Math.exp(-dt * 7), was = look.a + look.e * 3 + look.zoom * 5 + look.dist * 7 + look.y * 11;
        if (spin && !inCab) goal.a += dt * 0.13;
        for (const n of ['a', 'e', 'zoom']) look[n] += (goal[n] - look[n]) * k;
        if (car) { look.dist += (car.dist - look.dist) * k; look.y += (car.H * 0.46 + TOP - look.y) * k; }
        const moved = Math.abs(look.a + look.e * 3 + look.zoom * 5 + look.dist * 7 + look.y * 11 - was) > 0.0004;
        if (roll > 0) { roll = Math.max(0, roll - dt / 0.9); dirty = true; }
        if (Math.abs(lamp - (lampsOn ? 1 : 0)) > 0.001) { lamp += Math.sign((lampsOn ? 1 : 0) - lamp) * Math.min(dt / 0.45, Math.abs((lampsOn ? 1 : 0) - lamp)); dirty = true; }
        if (!said.hidden && clock > sayAt) said.hidden = true;
        if (!moved && !dirty) return; dirty = false;
        paint.lit.color.setScalar(0.62 + lamp * 0.38); mirror.lit.color.copy(paint.lit.color); beamMat.opacity = lamp * 0.75; haloMat.opacity = lamp * 0.9;
        stand.rotation.y = disc.rotation.y = look.a;
        if (car) { const z = -car.mid - roll * roll * roll * 3.2; car.g.position.z = car.shade.position.z = z; } // nové auto popojede na své místo
        gl.shadowMap.needsUpdate = true;
        if (inCab) {
            inside.position.set(car.eye[0], car.eye[1], car.eye[2] - car.mid);
            at.copy(inside.position).applyAxisAngle(cam.up, look.a); cam.position.set(at.x, at.y + TOP, at.z);
            dir.set(peek.e - 0.05, look.a + Math.PI + peek.a, 0); cam.quaternion.setFromEuler(dir);
        } else {
            const d = look.dist / look.zoom, y = look.y; cam.position.set(0, y + Math.sin(look.e) * d, Math.cos(look.e) * d); cam.lookAt(0, y, 0);
        }
        gl.render(scene, cam);
    }
    function light() { const n = getNightLevel(); if (n === sky) return; sky = n; panes.color.set('#a9d2f7').lerp(new T.Color('#1b1f4d'), n); hemi.intensity = 0.75 - n * 0.12; dirty = true; }
    function frame(now) {
        if (!canvas.offsetParent || document.hidden || !onScreen) { raf = 0; return; }
        raf = requestAnimationFrame(frame); if (!warm(scene, cam)) { last = now; return; } const ms = now - last; if (ms < 30) return;
        last = now; const dt = Math.min(0.1, ms / 1000); clock += dt; poll += dt; if (poll > 1) { poll = 0; light(); }
        const t0 = performance.now(); draw(dt); watch(Math.max(ms - 34, performance.now() - t0));
    }
    function setFine(on) { low = !on; gl.shadowMap.enabled = sun.castShadow = on; topMat.opacity = on ? 0.8 : 1; if (car) car.shade.visible = on; scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); }); gl.shadowMap.needsUpdate = dirty = true; resize(); }
    // Slabé zařízení: nejdřív bez stínů a odrazu, pak fotka
    function watch(ms) {
        if (getSalonMode() !== 'auto' || !slow || clock < 1) return;
        slow.push(ms); if (slow.length < 40) return;
        const mid = slow.sort((a, b) => a - b)[20]; slow = []; if (mid < 26) { slow = null; return; }
        if (!low) setFine(false); else leaveSalon3d('Na tomhle zařízení se 3D trhalo, ukazuju fotku.');
    }
    function start() { resize(); light(); dirty = true; if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    function stop() { cancelAnimationFrame(raf); raf = 0; }
    const wake = () => { if (salon.view && !raf && !isSalonPhoto() && !isMenuOpen() && canvas.offsetParent) start(); };
    new IntersectionObserver(e => { onScreen = e[e.length - 1].isIntersecting; if (onScreen) wake(); }).observe(host);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
    new ResizeObserver(() => { if (canvas.offsetParent) { const was = size; resize(); if (size !== was && raf && warm(scene, cam)) draw(0); wake(); } }).observe(host);

    setSpin(spin); if (!getSettings().fine3d) setFine(false);
    return { start, stop, warm, show, setFine, wake, turn, zoom, sit, setLamps, goal, look, gl, scene, cam, draw, hitAt, sides, seller,
        greet() { setLamps(true); if (inCab) sit(false); dirty = true; }, // po koupi se auto rozsvítí a dostane firemní nápis
        setCalm(on) { calm = on; setSpin(!on); dirty = true; }, get car() { return car; }, get inCab() { return inCab; }, get spin() { return spin; }, get lamps() { return lampsOn; }, get running() { return !!raf; }, get fine() { return !low; }, get said() { return said.hidden ? '' : said.textContent; } };
}
