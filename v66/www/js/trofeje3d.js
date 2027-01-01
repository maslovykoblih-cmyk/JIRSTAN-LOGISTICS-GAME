// ============================================================
// SÍŇ SLÁVY VE 3D
// Stěna s výklenky, v každém trofej za jeden úspěch. Získaná se leskne a svítí na ni světlo, ostatní stojí jako šedé odlitky.
// Vybraná trofej vyjede z výklenku a tažením se otáčí. Potřebuje: base3d.js, models3d.js, tahace3d.js, dodavky3d.js, lode3d.js.
// Stav hry nečte ani nemění, dostává ho přes set(). Úspěch bez vlastní trofeje dostane pohár.
// ============================================================

// Trofeje. k = stavebnice, y = 0 je horní plocha podstavce, vejít se do výšky 1,75 a šířky 1,9. raw(kresli, měřítko, [x, y, z, ry]) = vozidlo ulité z kovu
const TROPHIES = {
    first_mil: { bg: '#ffb84d', make(k, X) { // sloupky mincí a velká mince
        const coin = (x, y, z, r = 0.3) => k.cyl('gold', '#fff', r, r, 0.085, x, y, z, 28).cyl('gold2', '#fff', r * 0.72, r * 0.72, 0.092, x, y - 0.002, z, 24);
        for (const [x, z, n] of [[-0.62, -0.1, 6], [0.62, -0.12, 8], [-0.36, 0.42, 3], [0.4, 0.44, 4]]) for (let i = 0; i < n; i++) coin(x + Math.sin(i * 2.4) * 0.025, i * 0.09, z + Math.cos(i * 1.7) * 0.025);
        k.tube('gold', '#fff', 0.72, 0.15, 0, 0.74, 0, 'z', 48).tube('gold2', '#fff', 0.6, 0.17, 0, 0.74, 0, 'z', 48); X.ring(k, 'gold', 0.66, 0.045, 0, 0.74, 0.08); X.ring(k, 'gold', 0.66, 0.045, 0, 0.74, -0.08);
        X.text(k, '1', 0.62, 0, 0.74, 0.1); X.text(k, '1', 0.62, 0, 0.74, -0.1, Math.PI);
    } },
    multi_mil: { bg: '#6fc0ff', make(k, X) { // diamant v objímce
        const T = X.T, d = (kind, r1, r2, h, y) => k.add(kind, '#fff', new T.CylinderGeometry(r1, r2, h, 8, 1).toNonIndexed(), 0, y, 0), flat = g => { g.computeVertexNormals(); return g; };
        k.add('gem', '#fff', flat(new T.CylinderGeometry(0.42, 0.78, 0.3, 8, 1).toNonIndexed()), 0, 1.36, 0).add('gem', '#fff', flat(new T.CylinderGeometry(0.78, 0.02, 0.86, 8, 1).toNonIndexed()), 0, 0.78, 0);
        k.cyl('gold', '#fff', 0.2, 0.42, 0.14, 0, 0, 0, 30).cyl('gold', '#fff', 0.1, 0.16, 0.2, 0, 0.14, 0, 20); X.ring(k, 'gold', 0.5, 0.045, 0, 0.86, 0, Math.PI / 2);
        for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; X.bar(k, 'gold', [Math.sin(a) * 0.08, 0.25, Math.cos(a) * 0.08], [Math.sin(a) * 0.5, 0.86, Math.cos(a) * 0.5], 0.045); k.add('gold', '#fff', new T.SphereGeometry(0.075, 12, 10), Math.sin(a) * 0.52, 0.89, Math.cos(a) * 0.52); }
    } },
    veteran: { bg: '#ff8f86', make(k, X) { // zlatý volant s vavřínem
        const T = X.T, c = 0.94; X.ring(k, 'gold', 0.62, 0.075, 0, c, 0); k.tube('gold2', '#fff', 0.2, 0.12, 0, c, 0, 'z', 30).tube('gold', '#fff', 0.13, 0.16, 0, c, 0, 'z', 26);
        for (const a of [0, Math.PI, -Math.PI / 2]) X.bar(k, 'gold', [Math.cos(a) * 0.16, c + Math.sin(a) * 0.16, 0], [Math.cos(a) * 0.6, c + Math.sin(a) * 0.6, 0], 0.055);
        for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + s * (0.28 + i * 0.27), r = 0.83, g = new T.SphereGeometry(0.14, 10, 8); g.scale(0.42, 1, 0.25); k.add('gold2', '#fff', g, Math.cos(a) * r, c + Math.sin(a) * r, 0, 0, 0, a + (s > 0 ? 0.35 : Math.PI - 0.35)); }
        k.cyl('gold', '#fff', 0.11, 0.36, 0.14, 0, 0, 0, 28);
    } },
    buyout: { bg: '#c08cf5', make(k, X) { // koruna na polštáři
        const T = X.T, cush = new T.SphereGeometry(0.86, 32, 18), p = cush.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = Math.max(Math.abs(x), Math.abs(z)) || 1, m = Math.hypot(x, z) / q; p.setXYZ(i, x * (0.72 + (m - 1) * 0.6), y * 0.3, z * (0.72 + (m - 1) * 0.6)); } cush.computeVertexNormals(); k.add('cloth', '#8e2f8f', cush, 0, 0.26, 0);
        for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.add('gold', '#fff', new T.SphereGeometry(0.075, 12, 10), x * 0.65, 0.26, z * 0.65);
        k.add('gold', '#fff', X.tube(0.55, 0.52, 0.2), 0, 0.6, 0); X.ring(k, 'gold', 0.54, 0.05, 0, 0.51, 0, Math.PI / 2); X.ring(k, 'gold', 0.56, 0.035, 0, 0.7, 0, Math.PI / 2);
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = 0.56, s = new T.Shape([new T.Vector2(-0.2, 0), new T.Vector2(0.2, 0), new T.Vector2(0, i % 2 ? 0.36 : 0.56)]), g = new T.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false }); g.translate(0, 0, -0.025); k.add('gold', '#fff', g, Math.sin(a) * r, 0.68, Math.cos(a) * r, 0, a); k.add('gold', '#fff', new T.SphereGeometry(0.06, 12, 10), Math.sin(a) * r, (i % 2 ? 1.05 : 1.27), Math.cos(a) * r); k.add(i % 2 ? 'ruby' : 'gem', '#fff', new T.SphereGeometry(0.065, 12, 10), Math.sin(a) * (r + 0.02), 0.6, Math.cos(a) * (r + 0.02)); }
    } },
    fleet_boss: { bg: '#6fd896', make(k, X) { X.raw('gold', q => { const v = { type: 'semi', model: 'Volvo FH 460', color: '', trailer: '' }; BASE_BUILD.truck(q, v, 'cab'); }, 0.3, [0, 0.12, 0, 0.62], [0, 0, 4.3]); k.box('stone', '#f4f6fb', 1.02, 0.1, 1.86, 0, 0, 0, 0.62).box('gold', '#fff', 1.05, 0.03, 1.89, 0, 0.1, 0, 0.62); } },
    collector: { bg: '#ffd04a', make(k, X) { // tři vozy na stupních
        const L = [['gold', 0, 0.62, 'solo', 'Iveco Eurocargo'], ['silver', -0.62, 0.36, 'van', 'Fiat Ducato'], ['bronze', 0.62, 0.2, 'van', 'MB Sprinter 319']]; for (const [m, x, h, type, model] of L) { k.box('stone', '#f4f6fb', 0.6, h, 1.5, x, 0, 0).box(m, '#fff', 0.61, 0.05, 1.51, x, h - 0.05, 0); X.raw(m, q => BASE_BUILD.truck(q, { type, model, color: '', trailer: '' }, 'cab'), type === 'solo' ? 0.19 : 0.225, [x, h, 0, 0], [0, 0, type === 'solo' ? 0 : -0.1]); }
        for (const [n, x, h] of [['1', 0, 0.3], ['2', -0.62, 0.17], ['3', 0.62, 0.1]]) X.text(k, n, 0.2 + h * 0.4, x, h, 0.77);
    } },
    tech_guru: { bg: '#56d9c6', make(k, X) { // atom
        const T = X.T, c = 1; k.cyl('gold', '#fff', 0.14, 0.4, 0.12, 0, 0, 0, 30).cyl('gold', '#fff', 0.05, 0.1, 0.34, 0, 0.12, 0, 16); k.add('glow', '#5fe3ff', new T.SphereGeometry(0.24, 26, 18), 0, c, 0);
        for (let i = 0; i < 3; i++) { const g = new T.TorusGeometry(0.72, 0.032, 10, 64); g.scale(1, 0.42, 1); g.rotateZ(i * Math.PI / 3 + 0.5); k.add('gold', '#fff', g, 0, c, 0); const a = i * 2.1 + 0.6, x = Math.cos(a) * 0.72, y = Math.sin(a) * 0.72 * 0.42, r = i * Math.PI / 3 + 0.5; k.add(['ruby', 'gem', 'gold'][i], '#fff', new T.SphereGeometry(0.095, 16, 12), x * Math.cos(r) - y * Math.sin(r), c + x * Math.sin(r) + y * Math.cos(r), 0); }
    } },
    global_empire: { bg: '#5fb0ff', make(k, X) { // glóbus, kolem něj letadlo a loď
        const T = X.T, c = 0.9; k.cyl('gold', '#fff', 0.16, 0.42, 0.12, 0, 0, 0, 30).cyl('gold', '#fff', 0.06, 0.1, 0.24, 0, 0.12, 0, 16); k.add('sea', '#2f86e0', new T.SphereGeometry(0.52, 40, 26), 0, c, 0);
        const land = [[0.3, 0.2, 0.3], [0.75, 0.55, 0.26], [-0.6, 0.45, 0.3], [-1, -0.3, 0.24], [0.35, -0.5, 0.26], [1.9, 0.3, 0.36], [2.6, 0.5, 0.3], [3.3, -0.4, 0.27], [-1.9, 0.1, 0.26], [1.2, 0.85, 0.24], [2.3, 0.95, 0.26]]; for (const [a, e, r] of land) { const g = new T.SphereGeometry(r, 14, 10); g.scale(1, 1, 0.26); g.translate(0, 0, 0.475); g.rotateX(-e); g.rotateY(a); k.add('gold', '#fff', g, 0, c, 0); }
        X.ring(k, 'gold', 0.74, 0.022, 0, c, 0, Math.PI / 2 - 0.32); X.raw('gold', q => BASE_BUILD.plane(q, 0, 'Airbus A330F'), 0.027, [0.3, 1.5, 0.45, 2]); X.raw('gold', q => BASE_BUILD.ship(q, 0, false, 'Střední kontejnerová loď'), 0.026, [-0.3, 0.3, 0.7, -1.35]);
    } }
};
const TROPHY_CUP = { bg: '#a9b4ff', make(k, X) { // pro úspěchy, které svou trofej ještě nemají
    const T = X.T, v = [[0, 0.62], [0.2, 0.64], [0.42, 0.8], [0.56, 1.1], [0.6, 1.5], [0.54, 1.5], [0.5, 1.12], [0.36, 0.86], [0, 0.72]].map(p => new T.Vector2(p[0], p[1])); k.add('gold', '#fff', new T.LatheGeometry(v, 40), 0, 0, 0).cyl('gold', '#fff', 0.12, 0.4, 0.14, 0, 0, 0, 30).cyl('gold', '#fff', 0.08, 0.1, 0.52, 0, 0.14, 0, 18);
    for (const s of [-1, 1]) { const g = new T.TorusGeometry(0.26, 0.045, 10, 26, Math.PI); g.rotateZ(-s * Math.PI / 2); k.add('gold', '#fff', g, s * 0.52, 1.14, 0); }
} };

// o: calm, phone, keep, hand, onPick(id), onPlace(seznam) = kde na obrazovce jsou výklenky
function createTrophies3d(T, host, o = {}) {
    const calm = !!o.calm, phone = !!o.phone, soft = window.TRUCK_KIT.soft, CW = 2.75, CH = 3.5, OH = 2.53, DEEP = 1.9;
    const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true'); host.append(canvas);
    const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!o.keep }); const warm = createWarmUp(gl); gl.shadowMap.enabled = getQuality() !== 'nizka'; gl.shadowMap.type = T.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false; gl.toneMapping = T.NeutralToneMapping || T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.02;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(18, 1, 1, 120); scene.background = new T.Color('#e9ecfa');
    // Odrazy: světlá místnost s okny a tmavším dolním okrajem, ať má zlato kresbu
    { const s = new T.Scene(), pm = new T.PMREMGenerator(gl), add = (c, p, w, h, d, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.material.color.multiplyScalar(p); m.position.set(x, y, z); s.add(m); };
      add('#a8a4c8', 1, 30, 20, 30, 0, 4, 0); add('#4a4470', 1, 30, 0.4, 30, 0, -5.5, 0); for (const x of [-9, 0, 9]) add('#ffffff', 6, 3, 9, 0.2, x, 5, 14.5); add('#fff2d8', 5, 18, 0.2, 6, 0, 13.5, 3); add('#bcd4ff', 3, 0.2, 8, 8, -14.5, 4, 4); add('#ffd9c2', 3, 0.2, 8, 8, 14.5, 4, 4);
      scene.environment = pm.fromScene(s, 0.02).texture; pm.dispose(); s.traverse(q => { if (q.geometry) { q.geometry.dispose(); q.material.dispose(); } }); }
    const sun = new T.DirectionalLight('#fff1dc', 1.7); sun.castShadow = true; sun.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 2048 : 1024); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 5; scene.add(sun, sun.target, new T.HemisphereLight('#ffffff', '#cfc6ee', 1.15));
    const metal = (color, rough = 0.2) => new T.MeshStandardMaterial({ color, metalness: 1, roughness: rough, envMapIntensity: 1.25 }), std = q => new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, envMapIntensity: 0.5, ...q });
    const M = { solid: std(), stone: std({ roughness: 0.35, envMapIntensity: 0.8 }), cloth: std({ roughness: 0.95 }), sea: std({ roughness: 0.18, envMapIntensity: 1.1 }), gold: metal('#ffc13d'), gold2: metal('#f2a51f', 0.42), silver: metal('#dfe5f2', 0.24), bronze: metal('#d98a55', 0.28), gem: new T.MeshStandardMaterial({ color: '#8fdcff', roughness: 0.03, metalness: 0.35, envMapIntensity: 2.4, transparent: true, opacity: 0.86 }), ruby: new T.MeshStandardMaterial({ color: '#ff4d7a', roughness: 0.08, metalness: 0.2, envMapIntensity: 1.8 }), glow: new T.MeshStandardMaterial({ color: '#38cfff', emissive: '#16a5ee', emissiveIntensity: 0.55, roughness: 0.12 }) };
    const ghost = new T.MeshStandardMaterial({ color: '#b4b9cd', roughness: 0.85, envMapIntensity: 0.45 });
    const mesh = (g, m, cast = true) => { const q = new T.Mesh(g, m); q.castShadow = cast; q.receiveShadow = true; return q; };

    // --- Díly pro trofeje ---
    const LOOK = { '1': [[0.14, 0.5, 0, -0.5], [0.14, 0.5, -0.17, 0.3], [-0.2, -0.5, 0.26, -0.5]], '2': [[-0.25, 0.32, -0.08, 0.5], [-0.08, 0.5, 0.14, 0.5], [0.14, 0.5, 0.25, 0.28], [0.25, 0.28, -0.25, -0.5], [-0.25, -0.5, 0.27, -0.5]], '3': [[-0.22, 0.5, 0.24, 0.5], [0.24, 0.5, 0, 0.08], [0, 0.08, 0.25, -0.12], [0.25, -0.12, 0.2, -0.42], [0.2, -0.42, -0.02, -0.52], [-0.02, -0.52, -0.25, -0.38]] };
    LOOK['1'][0] = [0.03, 0.5, 0.03, -0.5]; LOOK['1'][1] = [0.03, 0.5, -0.17, 0.32];
    function kit(list) {
        const k = new BaseKit(T), X = { T,
            ring(k, kind, R, r, x, y, z, rx = 0) { k.add(kind, '#fff', new T.TorusGeometry(R, r, 12, 56), x, y, z, rx); },
            tube(r1, r2, h) { const g = new T.CylinderGeometry(r1, r2, h, 44, 1, true).toNonIndexed(), b = new T.CylinderGeometry(r1 - 0.04, r2 - 0.04, h, 44, 1, true).toNonIndexed(), p = b.attributes.position.array, n = b.attributes.normal.array; for (let i = 0; i < p.length; i += 9) for (let j = 0; j < 3; j++) { [p[i + j], p[i + 3 + j]] = [p[i + 3 + j], p[i + j]]; [n[i + j], n[i + 3 + j]] = [n[i + 3 + j], n[i + j]]; } for (let i = 0; i < n.length; i++) n[i] *= -1; const q = new T.BufferGeometry(); for (const a of ['position', 'normal']) q.setAttribute(a, new T.Float32BufferAttribute([...g.attributes[a].array, ...b.attributes[a].array], 3)); return q; },
            bar(k, kind, a, b, r) { const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), g = new T.CylinderGeometry(r, r, d.length(), 12); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); A.add(B).multiplyScalar(0.5); k.add(kind, '#fff', g, A.x, A.y, A.z); },
            text(k, t, h, x, y, z, ry = 0) { const c = Math.cos(ry); for (const [a, b, d, e] of LOOK[t]) X.bar(k, 'gold', [x + a * h * c, y + b * h, z], [x + d * h * c, y + e * h, z], h * 0.075); },
            raw(kind, draw, s, [x, y, z, ry], mid = [0, 0, 0]) { const q = new BaseKit(T); draw(q); const m = new T.Matrix4().makeRotationY(ry).setPosition(x, y, z).multiply(new T.Matrix4().makeScale(s, s, s)).multiply(new T.Matrix4().makeTranslation(-mid[0], -mid[1], -mid[2])); for (const n in q.parts) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(q.parts[n].pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(q.parts[n].nor, 3)); g.applyMatrix4(m); k.add(n === 'glass' && kind === 'gold' ? 'gold2' : kind, '#fff', g, 0, 0, 0); } }
        }; list(k, X); return k.geometry();
    }

    // --- Stěna s výklenky ---
    const wall = new T.Group(), slots = []; scene.add(wall); let cols = 4, rows = 2, items = [], picked = '', dirty = true, clock = 0;
    const halo = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 56, 4, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.45, 'rgba(255,252,235,.45)'); g.addColorStop(1, 'rgba(255,250,225,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
    const wipe = g => { g.traverse(q => { if (q.geometry) q.geometry.dispose(); if (q.material && q.material.own) q.material.dispose(); }); g.clear(); };
    function layout(list, n) {
        wipe(wall); slots.length = 0; items = list; cols = n; rows = Math.ceil(list.length / n); const W = cols * CW, H = rows * CH, OW = CW - 0.42;
        const face = new T.Shape(); face.moveTo(-W / 2 - 3, -H / 2 - 3); face.lineTo(W / 2 + 3, -H / 2 - 3); face.lineTo(W / 2 + 3, H / 2 + 3); face.lineTo(-W / 2 - 3, H / 2 + 3);
        list.forEach((a, i) => {
            const x = (i % cols - (cols - 1) / 2) * CW, y = ((rows - 1) / 2 - Math.floor(i / cols)) * CH, l = x - OW / 2, b = y - OH / 2 + 0.36, t = b + OH, q = OW / 2;
            const arc = p => { p.moveTo(l, b); p.lineTo(l + OW, b); p.lineTo(l + OW, t - 0.7); p.bezierCurveTo(l + OW, t - 0.2, x + q * 0.55, t, x, t); p.bezierCurveTo(x - q * 0.55, t, l, t - 0.2, l, t - 0.7); p.lineTo(l, b); return p; }; face.holes.push(arc(new T.Path()));
            const look = TROPHIES[a.id] || TROPHY_CUP, has = a.has, g = new T.Group(); g.position.set(x, b, 0); wall.add(g);
            const tone = new T.Color(look.bg), back = tone.clone().lerp(new T.Color('#c9cddd'), has ? 0 : 0.84), in3 = new T.MeshStandardMaterial({ color: back, emissive: back, emissiveIntensity: has ? 0.42 : 0.2, roughness: 0.9, envMapIntensity: 0.55, side: T.BackSide }); in3.own = true;
            const pts = arc(new T.Shape()).getPoints(14), tun = new T.ExtrudeGeometry(new T.Shape(pts.map(p => new T.Vector2(p.x - x, p.y - b))), { depth: DEEP, bevelEnabled: false }); tun.clearGroups(); { const p = tun.toNonIndexed ? tun.attributes.position : null, n = tun.attributes.normal, a = [], c = []; for (let i = 0; i < p.count; i += 3) if (n.getZ(i) < 0.9) for (let j = i; j < i + 3; j++) { a.push(p.getX(j), p.getY(j), p.getZ(j)); c.push(n.getX(j), n.getY(j), n.getZ(j)); } tun.deleteAttribute('uv'); tun.setAttribute('position', new T.Float32BufferAttribute(a, 3)); tun.setAttribute('normal', new T.Float32BufferAttribute(c, 3)); } in3.shadowSide = T.FrontSide; const box = mesh(tun, in3); box.position.z = -DEEP; g.add(box); // dutina: zadní stěna, boky i oblouk jedním tvarem zevnitř
            const lamp = new T.Mesh(new T.PlaneGeometry(2.5, 2.7), new T.MeshBasicMaterial({ map: halo, transparent: true, opacity: has ? 0.95 : 0, depthWrite: false })); lamp.material.own = true; lamp.position.set(0, 1.25, -DEEP + 0.03); g.add(lamp);
            const k = new BaseKit(T); k.box('stone', has ? '#ffffff' : '#d9dce8', OW + 0.18, 0.15, 0.34, 0, -0.13, 0.17).box(has ? 'gold' : 'solid', '#c4c9da', OW + 0.2, 0.035, 0.36, 0, -0.16, 0.17); const s = k.geometry(); for (const n in s) g.add(mesh(s[n], M[n]));
            const rig = new T.Group(), turn = new T.Group(), base = new T.Group(); rig.add(turn); g.add(rig); rig.position.z = -1; turn.add(base);
            const kb = new BaseKit(T); kb.cyl('stone', has ? '#3a3566' : '#a5abc2', 0.92, 1, 0.13, 0, 0, 0, 48).cyl(has ? 'gold' : 'solid', '#c0c5d6', 0.93, 0.93, 0.035, 0, 0.13, 0, 48).cyl('stone', has ? '#4a4480' : '#b1b7cc', 0.86, 0.9, 0.14, 0, 0.165, 0, 48); const bg = kb.geometry(); for (const n in bg) base.add(mesh(bg[n], M[n]));
            const geo = kit(look.make), body = new T.Group(); body.position.y = 0.305; for (const n in geo) { const m = mesh(geo[n], has ? M[n] || M.solid : ghost, n !== 'glow'); m.userData.k = n; body.add(m); } turn.add(body);
            slots.push({ a, g, rig, turn, lamp, x, y: b, out: 0, spin: 0, a0: -0.18, sparks: null, born: 0, w: OW, h: OH });
        });
        const wg = new T.ExtrudeGeometry(face, { depth: 0.14, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 14 }), wm = new T.MeshStandardMaterial({ color: '#f6f4ff', emissive: '#f0eeff', emissiveIntensity: 0.24, roughness: 0.8, envMapIntensity: 0.55 }); wm.own = true; const f = mesh(wg, wm); f.position.z = -0.19; wall.add(f);
        sun.position.set(-W * 0.25 - 2, H / 2 + 5, 19); sun.target.position.set(0, 0, 0); Object.assign(sun.shadow.camera, { left: -W / 2 - 2, right: W / 2 + 2, top: H / 2 + 3, bottom: -H / 2 - 3, near: 1, far: 40 }); sun.shadow.camera.updateProjectionMatrix(); fit(); dirty = true;
    }
    // Konfety nad právě získanou trofejí
    function party(s) {
        if (calm) return; const n = 70, g = new T.InstancedMesh(new T.PlaneGeometry(0.075, 0.12), new T.MeshBasicMaterial({ side: T.DoubleSide, toneMapped: false }), n), c = new T.Color(); g.material.own = true; g.frustumCulled = false; const v = []; for (let i = 0; i < n; i++) { const a = i * 2.4; v.push([Math.cos(a) * (0.6 + i % 5 * 0.28), 2.6 + i % 7 * 0.35, Math.sin(a) * 0.5 + 0.5, i]); g.setColorAt(i, c.set(['#ffc21a', '#ff5f8f', '#4fc3f7', '#6fd08a', '#a58bff'][i % 5])); } g.position.set(0, 0.9, 0.3); s.g.add(g); s.sparks = { g, v, t: 0 };
    }
    // list = [{ id, has }], n = kolik výklenků vedle sebe
    function set(list, n) { const old = new Map(slots.map(s => [s.a.id, s])), was = slots.map(s => s.a.id + !!s.a.has).join(), now = list.map(a => a.id + !!a.has).join(); if (was === now && n === cols && slots.length) return; layout(list, n); slots.forEach(s => { const q = old.get(s.a.id); if (!q) return; s.out = q.out; s.spin = q.spin; if (s.a.has && !q.a.has && old.size) { s.born = 1; party(s); } }); wake(); }
    function pick(id) { if (id === picked) return; picked = id; slots.forEach(s => { if (s.a.id === id) s.spin = 0; }); if (calm) slots.forEach(s => { s.out = s.a.id === id ? 1 : 0; }); dirty = true; wake(); }

    let W0 = 0, H0 = 0, lean = 0;
    function fit() { if (!W0) return; const tan = Math.tan(cam.fov * Math.PI / 360), w = cols * CW + 0.24, h = rows * CH + 0.12; cam.aspect = W0 / H0; cam.position.set(0, 0, Math.max(h / 2 / tan, w / 2 / tan / cam.aspect)); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); if (o.onPlace && slots.length) { const p = new T.Vector3(), at = (x, y) => { p.set(x, y, 0.2).project(cam); return [(p.x + 1) / 2 * W0, (1 - p.y) / 2 * H0]; }; o.onPlace(slots.map(s => { const a = at(s.x - CW / 2 + 0.12, s.y + OH), b = at(s.x + CW / 2 - 0.12, s.y - 0.92); return { id: s.a.id, x: a[0], y: a[1], w: b[0] - a[0], h: b[1] - a[1], sill: at(s.x, s.y - 0.2)[1] - a[1] }; })); } }
    // Poměr stran, při kterém stěna vyplní obraz přesně
    const ratio = (n, c) => (c * CW + 0.24) / (Math.ceil(n / c) * CH + 0.12);
    function size() { const w = host.clientWidth, h = host.clientHeight; if (!w || !h || w === W0 && h === H0) return; W0 = w; H0 = h; gl.setPixelRatio(o.ratio || getSharpness(phone ? 1.75 : 2)); gl.setSize(w, h, false); fit(); dirty = true; }
    const ease = t => t * t * (3 - 2 * t), M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), one = new T.Vector3(1, 1, 1), P = new T.Vector3();
    function frame(dt) {
        if (!slots.length || !W0) return; clock += dt; let live = dirty;
        for (const s of slots) {
            const to = s.a.id === picked ? 1 : 0; if (s.out !== to) { s.out = to > s.out ? Math.min(1, s.out + dt / 0.55) : Math.max(0, s.out - dt / 0.4); live = true; } const u = ease(s.out);
            if (to && !calm && !held) { s.spin += dt * 0.45; live = true; } else if (!to && s.spin) { s.spin -= s.spin * Math.min(1, dt * 6); if (Math.abs(s.spin) < 0.002) s.spin = 0; live = true; }
            if (s.born) { s.born = Math.max(0, s.born - dt / 0.8); live = true; } const pop = 1 + Math.sin(s.born * Math.PI) * 0.16;
            s.rig.position.set(-s.x * 0.05 * u, 0.02 * u, -1 + u * 1.45); s.rig.scale.setScalar((1 + u * 0.1) * pop); s.turn.rotation.y = s.a0 + s.spin; s.lamp.material.opacity = s.a.has ? 0.95 : u * 0.35;
            if (s.sparks) { const q = s.sparks; q.t += dt; live = true; if (q.t > 2.6) { s.g.remove(q.g); q.g.geometry.dispose(); q.g.material.dispose(); s.sparks = null; } else { for (const [x, y, z, i] of q.v) { E.set(q.t * 5 + i, i, q.t * 4); P.set(x + Math.sin(q.t * 3 + i) * 0.12, y - q.t * (1.3 + i % 4 * 0.2), z); M4.compose(P, Q.setFromEuler(E), one); q.g.setMatrixAt(i, M4); } q.g.instanceMatrix.needsUpdate = true; } }
        }
        if (!live) return false; dirty = false; gl.shadowMap.needsUpdate = true; gl.render(scene, cam); return true;
    }
    let raf = 0, last = 0, seenNow = true, held = false, gone = false; const on = () => !gone && host.isConnected && !document.hidden && seenNow && !o.hand;
    const again = () => { if (!raf) raf = requestAnimationFrame(loop); }; // probudit se umí i samo kreslení, dvě smyčky najednou ale běžet nesmí
    function loop(t) { raf = 0; if (!on()) return; size(); if (!warm(scene, cam)) { last = t; return again(); } if (t - last < 30) return again(); const dt = Math.min(0.05, (t - last) / 1000 || 0); /* 30 snímků za vteřinu stačí i na rychlém monitoru */ last = t; if (frame(dt) || held) again(); } // když se nic nehýbe, nekreslí se
    function wake() { if (!raf && on()) { last = performance.now(); raf = requestAnimationFrame(loop); } }
    function twist(d) { const s = slots.find(q => q.a.id === picked); if (!s) return; s.spin += d; dirty = true; wake(); }
    const hold = v => { held = v; dirty = true; wake(); };
    const seen = () => wake(), ro = new ResizeObserver(() => { size(); dirty = true; if (!raf && warm(scene, cam)) frame(0); }), io = new IntersectionObserver(e => { seenNow = e[e.length - 1].isIntersecting; wake(); }); document.addEventListener('visibilitychange', seen); ro.observe(host); io.observe(host); size();
    function dispose() { cancelAnimationFrame(raf); raf = 0; o.hand = true; gone = true; ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', seen); wipe(wall); slots.length = 0; for (const m of [...Object.values(M), ghost]) m.dispose(); halo.dispose(); scene.environment.dispose(); gl.dispose(); gl.forceContextLoss(); canvas.remove(); }
    return { set, pick, twist, hold, frame, size, ratio, dispose, gl, scene, cam, slots, wake, get running() { return !!raf; } };
}
