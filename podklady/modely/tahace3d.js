// ============================================================
// PODOBA TAHAČŮ VE 3D
// Dvanáct tahačů z CAR_DB podle jejich fotek: oblé kabiny, prohnuté čelní sklo, vlastní masky a světla.
// Barvy a výšky střech bere z TRUCK_LOOKS (models3d.js). Rozměry drží meze z getBaseRig (z od 1,3 do 7,35),
// takže jízdy a hlídání srážek se nemění. Dodávky, sóla a hosté se staví dál jako dřív.
// Načíst po models3d.js.
// ============================================================

(function () {
    const win = '#22324f', dark = '#1b1f28', coal = '#0f1218', frame = '#2a3040', steel = '#98a3bd', chrome = '#d3d9e6', lamp = '#fff6d8', amber = '#ffb020', red = '#e0303f', white = '#f1f3f7';
    const both = f => { f(-1); f(1); };
    const mix = (a, b, t) => a + (b - a) * t;

    // --- Oblá karoserie: vodorovné řezy nad sebou, každý se zaoblenými předními rohy ---
    // řez: y výška, f přední hrana, w půlka šířky, r poloměr rohu, b vyklenutí čela, z zadní hrana, rr poloměr zadních rohů (nepovinný)
    class Shell {
        constructor(k, cuts) { this.k = k; this.cuts = cuts.map(c => ({ w: 1.2, r: 0.28, b: 0.06, z: 5.08, ...c })); }
        at(y) {
            const c = this.cuts; let i = 0; while (i < c.length - 2 && c[i + 1].y < y) i++;
            const a = c[i], b = c[i + 1], t = Math.max(0, Math.min(1, (y - a.y) / (b.y - a.y))), o = {};
            for (const n of ['f', 'w', 'r', 'b', 'z']) o[n] = mix(a[n], b[n], t); return o;
        }
        // Kde je čelo v místě x, y
        front(x, y) {
            const c = this.at(y), ax = Math.min(Math.abs(x), c.w), flat = c.w - c.r, base = c.f - c.b * Math.pow(Math.min(ax, flat) / flat, 2);
            return ax <= flat ? base : base - c.r + Math.sqrt(Math.max(0, c.r * c.r - (ax - flat) * (ax - flat)));
        }
        ring(c) {
            const back = []; if (c.rr) for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI / 2; back.push([-c.w + c.rr - Math.sin(a) * c.rr, c.z + c.rr - Math.cos(a) * c.rr]); }
            const p = [...back, [-c.w, c.z + (c.rr || 0)]], flat = c.w - c.r, edge = c.f - c.b, N = 6;
            for (let i = 0; i <= N; i++) { const a = Math.PI - i / N * Math.PI / 2; p.push([-flat + Math.cos(a) * c.r, edge - c.r + Math.sin(a) * c.r]); }
            for (const t of [-0.5, 0, 0.5]) p.push([flat * t, c.f - c.b * t * t]);
            for (let i = 0; i <= N; i++) { const a = Math.PI / 2 - i / N * Math.PI / 2; p.push([flat + Math.cos(a) * c.r, edge - c.r + Math.sin(a) * c.r]); }
            p.push([c.w, c.z + (c.rr || 0)], ...back.reverse().map(q => [-q[0], q[1]])); return p;
        }
        body(color, kind = 'solid') {
            const T = this.k.T, pos = [], idx = [], rings = this.cuts.map(c => this.ring(c)), n = rings[0].length;
            rings.forEach((r, j) => r.forEach(p => pos.push(p[0], this.cuts[j].y, p[1])));
            for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, u = a + n; idx.push(a, a + 1, u + 1, a, u + 1, u); }
            this.mesh(kind, color, pos, idx);
            const flat = [], fi = []; rings.forEach((r, j) => flat.push(r[n - 1][0], this.cuts[j].y, r[n - 1][1], r[0][0], this.cuts[j].y, r[0][1])); // záda
            for (let j = 0; j < rings.length - 1; j++) { const a = j * 2; fi.push(a, a + 1, a + 3, a, a + 3, a + 2); }
            this.mesh(kind, color, flat, fi);
            const top = rings[rings.length - 1], y = this.cuts[this.cuts.length - 1].y, tp = [], ti = []; top.forEach(p => tp.push(p[0], y, p[1])); // střecha
            for (let i = 1; i < n - 1; i++) ti.push(0, i, i + 1); this.mesh(kind, color, tp, ti);
            return this;
        }
        mesh(kind, color, pos, idx) { const g = new this.k.T.BufferGeometry(); g.setAttribute('position', new this.k.T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); this.k.add(kind, color, g, 0, 0, 0); }
        // Díl přiložený na čelo. q = čtyři rohy [x, y] zleva dole proti směru hodin, off = o kolik vystupuje
        panel(kind, color, q, off = 0.03, thick = 0.06) {
            const [a, b, c, d] = this.lift ? q.map(p => [p[0], this.lift(p[1])]) : q, span = Math.max(Math.abs(b[0] - a[0]), Math.abs(c[0] - d[0])), rise = Math.max(Math.abs(d[1] - a[1]), Math.abs(c[1] - b[1]));
            const nx = Math.max(1, Math.min(this.fine ? 18 : 12, Math.round(span / (this.fine ? 0.09 : 0.17)))), ny = Math.max(1, Math.min(12, Math.round(rise / (this.fine ? 0.06 : 0.2)))), pos = [], idx = [];
            for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny, x = mix(mix(a[0], b[0], u), mix(d[0], c[0], u), v), y = mix(mix(a[1], b[1], u), mix(d[1], c[1], u), v); pos.push(x, y, this.front(x, y) + off); }
            const n = nx + 1; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const p = j * n + i; idx.push(p, p + 1, p + n + 1, p, p + n + 1, p + n); }
            this.mesh(kind, color, pos, idx);
            const rim = []; for (let i = 0; i < nx; i++) rim.push(i); for (let j = 0; j < ny; j++) rim.push(j * n + nx); for (let i = nx; i > 0; i--) rim.push(ny * n + i); for (let j = ny; j > 0; j--) rim.push(j * n);
            const ep = [], ei = []; rim.forEach((p, i) => { const s = rim[(i + 1) % rim.length], P = pos.slice(p * 3, p * 3 + 3), Q = pos.slice(s * 3, s * 3 + 3), o = ep.length / 3; ep.push(...P, ...Q, P[0], P[1], P[2] - thick, Q[0], Q[1], Q[2] - thick); ei.push(o, o + 2, o + 3, o, o + 3, o + 1); });
            this.mesh(kind, color, ep, ei); return this;
        }
        bar(kind, color, w0, w1, y0, y1, off, thick) { return this.panel(kind, color, [[-w0, y0], [w0, y0], [w1, y1], [-w1, y1]], off, thick); }
        // Stejný díl vlevo i vpravo, zadává se pravá strana
        pair(kind, color, q, off, thick) { this.panel(kind, color, q, off, thick); return this.panel(kind, color, [q[1], q[0], q[3], q[2]].map(p => [-p[0], p[1]]), off, thick); }
    }

    // --- Společné díly ---
    // Bok: obrys [z, y] přiložený na obě strany
    function side(k, kind, color, pts, x, d = 0.03) {
        const T = k.T; both(s => { const g = new T.ExtrudeGeometry(new T.Shape(pts.map(p => new T.Vector2(p[0], p[1]))), { depth: d, bevelEnabled: false }); g.rotateY(-Math.PI / 2); k.add(kind, color, g, s > 0 ? x + d : -x, 0, 0); });
    }
    // Zaoblený kvádr, y je střed
    function soft(k, kind, color, w, h, d, r, x, y, z, ry = 0) {
        const T = k.T, a = w / 2, b = h / 2, s = new T.Shape(); s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b);
        const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 3 }); g.translate(0, 0, -d / 2); return k.add(kind, color, g, x, y, z, 0, ry, 0);
    }
    // Oblouk nad kolem
    function arch(k, color, z, y, r0, r1, w, x, a0 = 0, a1 = Math.PI) {
        const T = k.T; both(s => { const p = new T.Shape(); p.absarc(0, 0, r1, a0, a1, false); p.absarc(0, 0, r0, a1, a0, true); const g = new T.ExtrudeGeometry(p, { depth: w, bevelEnabled: false, curveSegments: 10 }); g.translate(0, 0, -w / 2); g.rotateY(-Math.PI / 2); k.add('solid', color, g, s * x, y, z); });
    }
    function wheels(k, zs, r = 0.52, x = 1, w = 0.5, rim = chrome) {
        for (const z of zs) {
            both(s => {
                k.tube('solid', '#15171f', r, w, s * x, r, z, 'x', 20).tube('solid', rim, r * 0.6, w + 0.03, s * x, r, z, 'x', 16).tube('solid', '#59617a', r * 0.46, w + 0.05, s * x, r, z, 'x', 12).tube('solid', rim, r * 0.2, w + 0.12, s * x, r, z, 'x', 10);
                for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; k.tube('solid', rim, r * 0.07, w + 0.09, s * x, r + Math.sin(a) * r * 0.33, z + Math.cos(a) * r * 0.33, 'x', 5); }
            });
            k.tube('solid', frame, 0.09, 1.6, 0, r, z, 'x', 6);
        }
    }
    function star(k, y, z, r) {
        k.add('solid', chrome, new k.T.TorusGeometry(r, r * 0.09, 6, 26), 0, y, z);
        for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3; k.add('solid', chrome, new k.T.BoxGeometry(r * 0.12, r, 0.04), -Math.sin(a) * r / 2, y + Math.cos(a) * r / 2, z, 0, 0, a); }
    }
    // Podvozek za kabinou: rám, točna, blatníky, zadní světla
    function rearEnd(k, s, axles, end) {
        both(q => k.box('solid', frame, 0.14, 0.28, 5.2 - end, q * 0.45, 0.78, (5.2 + end) / 2)); for (let z = end + 0.1; z < 5; z += 1.1) k.box('solid', frame, 1, 0.14, 0.12, 0, 0.84, z);
        k.cyl('solid', dark, 0.55, 0.6, 0.12, 0, 1.06, 2.85, 18).box('solid', dark, 0.9, 0.08, 0.5, 0, 1.08, 2.45); // točna
        for (const z of axles) arch(k, dark, z, 0.52, 0.57, 0.62, 0.56, 1, 0.12, Math.PI - 0.12);
        both(q => { k.box('solid', dark, 0.56, 0.42, 0.04, q, 0.3, axles[axles.length - 1] - 0.66).box('solid', dark, 0.5, 0.2, 0.07, q * 0.85, 0.62, end); k.box('neon', red, 0.24, 0.14, 0.04, q * 0.92, 0.65, end - 0.05).box('neon', '#ff9f2e', 0.12, 0.14, 0.04, q * 0.7, 0.65, end - 0.05); });
    }
    // Bok mezi koly: hladký kryt v barvě vozu, nebo chromová nádrž
    function flank(k, s, z0, z1) {
        const L = z1 - z0, m = (z0 + z1) / 2;
        if (s.tank) both(q => { k.tube('solid', chrome, 0.36, L - 0.1, q * 0.9, 0.72, m, 'z', 18); for (const z of [z0 + 0.25, z1 - 0.25]) k.tube('solid', dark, 0.37, 0.06, q * 0.9, 0.72, z, 'z', 18); k.box('solid', dark, 0.5, 0.05, L - 0.2, q * 0.92, 1.08, m); });
        else side(k, 'solid', s.c, [[z0, 0.42], [z1, 0.36], [z1, 1.06], [z0 + 0.12, 1.06], [z0, 0.95]], 1.14, 0.06), both(q => k.box('solid', dark, 0.5, 0.6, L - 0.1, q * 0.9, 0.42, m).box('solid', steel, 0.46, 0.05, L - 0.1, q * 0.92, 1.03, m)), side(k, 'solid', dark, [[z0 + 0.1, 0.36], [z1, 0.3], [z1, 0.42], [z0 + 0.1, 0.48]], 1.15, 0.06);
    }

    // --- Evropská kabina ---
    // sb/st = spodek a vršek čelního skla, zbytek podle střechy
    function euro(k, s) {
        const top = s.roof, sb = 2.2, st = Math.min(3.14, top - 0.5), slope = 0.26, f = 7.2, zb = 5.08, x = 1.2;
        const h = new Shell(k, [{ y: 0.36, f: f - 0.06, r: 0.34 }, { y: 0.62, f }, { y: 1.5, f: f + 0.01 }, { y: sb, f: f - 0.03 }, { y: st, f: f - slope, r: 0.3 }, { y: mix(st, top, 0.55), f: f - slope - 0.16, r: 0.34, w: 1.18 }, { y: top - 0.13, f: f - slope - 0.42, r: 0.42, w: 1.12 }, { y: top - 0.03, f: f - slope - 0.62, r: 0.45, w: 1.03, z: zb + 0.05 }, { y: top, f: f - slope - 0.8, r: 0.45, w: 0.92, z: zb + 0.14 }]);
        h.body(s.c);
        // Sklo, stěrače, clona
        h.bar('solid', coal, 1.12, 1.1, sb - 0.05, st + 0.05, 0.008, 0.02).bar('glass', win, 1.07, 1.05, sb + 0.03, st, 0.02, 0.02);
        h.panel('solid', coal, [[-0.85, sb + 0.02], [-0.05, sb + 0.08], [-0.05, sb + 0.115], [-0.85, sb + 0.055]], 0.05, 0.02).panel('solid', coal, [[0.05, sb + 0.02], [0.85, sb + 0.08], [0.85, sb + 0.115], [0.05, sb + 0.055]], 0.05, 0.02);
        h.bar(s.visor ? 'solid' : 'glass', s.visor || '#141a26', 1.08, 1.04, st - 0.04, st + 0.17, 0.17, 0.2);
        // Boční okno, dveře, madla, schůdky
        const wz = f - 0.42;
        side(k, 'solid', coal, [[wz - 1.12, sb + 0.02], [wz + 0.02, sb - 0.14], [wz - 0.16, st - 0.02], [wz - 1.12, st - 0.02]], x - 0.012, 0.02); side(k, 'glass', win, [[wz - 1.07, sb + 0.07], [wz - 0.04, sb - 0.08], [wz - 0.2, st - 0.07], [wz - 1.07, st - 0.07]], x - 0.002, 0.02);
        both(q => {
            k.box('solid', dark, 0.015, st - 1.18, 0.025, q * x, 1.18, wz - 1.17).box('solid', dark, 0.015, 0.025, 1.16, q * x, st + 0.02, wz - 0.59).box('solid', chrome, 0.04, 0.05, 0.24, q * (x + 0.01), sb - 0.2, wz - 0.98);
            k.box('neon', '#ff9f2e', 0.03, 0.07, 0.14, q * (x + 0.005), 1.28, 5.35);
        });
        // Podběh a kolo pod kabinou
        arch(k, coal, 6.1, 0.55, 0.01, 0.64, 0.05, 1.19); k.box('solid', coal, 2.42, 0.25, 1.26, 0, 0.32, 6.1); arch(k, s.arch || dark, 6.1, 0.55, 0.62, 0.7, 0.07, 1.2, -0.1, Math.PI + 0.1);
        both(q => { for (let i = 0; i < 2; i++) k.box('solid', dark, 0.06, 0.09, 0.3, q * 1.18, 0.5 + i * 0.3, 6.95 - i * 0.03); });
        side(k, 'solid', s.c, [[4.66, 0.75], [5.1, 0.75], [5.1, top - 0.24], [4.82, top - 0.3], [4.66, 2.4]], x - 0.05, 0.05); // spojler na boku
        k.box('solid', s.c, 1.9, 0.06, 0.5, 0, top - 0.02, 5.42, 0, 0.14);
        // Zrcátka, nebo kamery
        const mz = wz + 0.12;
        if (s.cams) both(q => { k.box('solid', dark, 0.26, 0.06, 0.1, q * 1.28, st - 0.02, mz - 0.25); soft(k, 'solid', s.c, 0.15, 0.13, 0.36, 0.05, q * 1.42, st - 0.02, mz - 0.22); });
        else both(q => { for (const y of [sb + 0.02, sb + 0.76]) k.box('solid', dark, 0.24, 0.05, 0.06, q * 1.28, y, mz); soft(k, 'solid', s.mirror || dark, 0.2, 0.52, 0.15, 0.07, q * 1.4, sb + 0.52, mz); soft(k, 'solid', s.mirror || dark, 0.2, 0.26, 0.15, 0.07, q * 1.4, sb + 0.1, mz); k.box('glass', '#a9bdd6', 0.15, 0.44, 0.01, q * 1.4, sb + 0.3, mz - 0.082); });
        FACE[s.face](k, h, s, { sb, st, top });
        h.bar('solid', s.lip || dark, 1.0, 1.04, 0.35, 0.46, 0.03, 0.12); k.box('solid', white, 0.56, 0.13, 0.02, 0, 0.5, h.front(0, 0.56) + 0.075).box('solid', '#2a5bd0', 0.06, 0.13, 0.022, -0.25, 0.5, h.front(0, 0.56) + 0.076); // SPZ
        // Horní pozičky, případně rampa s dálkovými světly
        h.pair('lit', lamp, [[0.72, st + 0.28], [0.98, st + 0.25], [0.95, st + 0.33], [0.72, st + 0.36]], 0.02, 0.03);
        if (s.bar) { const z = h.front(0, top - 0.12) + 0.06; k.tube('solid', chrome, 0.035, 2.0, 0, top + 0.04, z, 'x', 8); for (const b of [-0.72, -0.24, 0.24, 0.72]) k.tube('solid', chrome, 0.13, 0.1, b, top + 0.12, z + 0.02, 'z', 14).tube('lit', lamp, 0.105, 0.02, b, top + 0.12, z + 0.08, 'z', 14); both(q => k.tube('solid', chrome, 0.03, 0.2, q * 0.95, top - 0.04, z - 0.05, 'y', 6)); }
        if (s.beacon) k.box('solid', dark, 1.5, 0.05, 0.26, 0, top, 6.0).box('neon', amber, 1.44, 0.1, 0.2, 0, top + 0.05, 6.0);
        if (s.horns) both(q => k.tube('solid', chrome, 0.05, 0.7, q * 0.45, top + 0.06, 5.75, 'z', 10));
        // Náprava jedna, nebo dvě
        const ax = s.axles || [2.85], end = ax.length > 1 ? 1.45 : 1.75; wheels(k, [6.1], 0.52); wheels(k, ax, 0.52); rearEnd(k, s, ax, end); flank(k, s, ax[0] + 0.7, 5.36);
        return h;
    }

    // --- Masky podle značek ---
    const FACE = {
        // Scania: černé čelo pod sklem a pět širokých lamel
        slats(k, h, s) {
            h.bar('solid', coal, 0.84, 1.02, 0.86, 2.12, 0.02);
            const c = s.slat || chrome; for (let i = 0; i < 5; i++) { const w = 0.8 + i * 0.035; h.bar('solid', c, w, w + 0.02, 0.93 + i * 0.19, 1.03 + i * 0.19, 0.07, 0.08); }
            h.pair('solid', coal, [[0.8, 0.72], [1.13, 0.76], [1.16, 1.12], [0.86, 1.02]], 0.03).pair('lit', lamp, [[0.86, 0.8], [1.09, 0.83], [1.12, 0.98], [0.9, 0.93]], 0.05).pair('neon', '#ff9f2e', [[0.92, 0.98], [1.12, 1.03], [1.13, 1.08], [0.94, 1.02]], 0.05);
            h.bar('solid', dark, 0.62, 0.72, 0.5, 0.72, 0.03);
            if (s.v8) { h.bar('neon', s.acc, 0.84, 0.84, 0.83, 0.87, 0.08); side(k, 'solid', s.acc, [[5.2, 1.3], [5.42, 1.3], [6.1, 2.0], [5.88, 2.0]], 1.2, 0.012); side(k, 'solid', s.acc, [[5.5, 1.3], [5.6, 1.3], [6.28, 2.0], [6.18, 2.0]], 1.2, 0.012); }
        },
        // Volvo: tmavý pás pod sklem, šikmá příčka a svislá světla do V
        iron(k, h, s) {
            h.bar('solid', dark, 1.04, 1.1, 1.86, 2.13, 0.02);
            const big = !!s.mesh, y1 = big ? 1.84 : 1.5;
            h.bar('solid', coal, 0.7, big ? 0.86 : 0.8, 0.7, y1, 0.03); for (let y = 0.78, i = 0; y < y1 - 0.06; y += 0.14, i++) h.bar('solid', big ? s.mesh : '#3a4152', 0.66 + i * 0.012, 0.67 + i * 0.012, y, y + (big ? 0.085 : 0.05), 0.065, 0.05);
            if (!big) h.bar('solid', s.c, 0.76, 0.77, 1.06, 1.16, 0.07);
            const m = big ? 1.62 : 1.99, d = big ? 0.13 : 0.09; k.tube('solid', chrome, d, 0.05, 0, m, h.front(0, m) + 0.08, 'z', 18).tube('solid', dark, d * 0.68, 0.06, 0, m, h.front(0, m) + 0.08, 'z', 18);
            h.pair('solid', coal, [[0.84, 0.72], [1.1, 0.76], [1.17, 1.62], [1.08, 1.66]], 0.03).pair('lit', lamp, [[1.0, 0.98], [1.07, 0.99], [1.14, 1.58], [1.09, 1.58]], 0.05).pair('lit', lamp, [[0.88, 0.78], [1.07, 0.81], [1.07, 0.93], [0.94, 0.91]], 0.05);
            if (big) side(k, 'solid', s.acc, [[5.2, 1.5], [6.6, 1.78], [6.6, 1.84], [5.2, 1.6]], 1.2, 0.012), side(k, 'solid', s.acc, [[5.2, 1.32], [6.6, 1.68], [6.6, 1.72], [5.2, 1.4]], 1.2, 0.012);
        },
        // DAF: chromový rám do lichoběžníku, jméno na černém pruhu
        chrome(k, h, s) {
            h.bar('solid', chrome, 0.66, 1.0, 0.68, 1.7, 0.03).bar('solid', coal, 0.61, 0.94, 0.74, 1.64, 0.05); for (let i = 0; i < 5; i++) h.bar('solid', chrome, 0.64 + i * 0.06, 0.66 + i * 0.06, 0.82 + i * 0.165, 0.87 + i * 0.165, 0.085, 0.06);
            h.bar('solid', coal, 1.0, 1.02, 1.72, 2.02, 0.04).bar('solid', chrome, 1.0, 1.0, 1.7, 1.735, 0.06);
            h.pair('solid', coal, [[0.76, 0.66], [1.1, 0.72], [1.16, 1.28], [0.92, 1.14]], 0.03).pair('lit', lamp, [[0.84, 0.76], [1.07, 0.8], [1.11, 1.05], [0.92, 0.98]], 0.05).pair('lit', lamp, [[0.94, 1.05], [1.12, 1.13], [1.13, 1.18], [0.94, 1.09]], 0.05);
        },
        // MAN: černé pole se jménem, pod ním lamely a trojitá světla
        lion(k, h, s) {
            h.bar('solid', coal, 0.96, 1.04, 1.6, 2.13, 0.03).bar('solid', chrome, 0.95, 0.95, 1.56, 1.61, 0.06).bar('solid', coal, 0.78, 0.92, 0.82, 1.55, 0.03); for (let i = 0; i < 4; i++) h.bar('solid', i % 2 ? '#59617a' : chrome, 0.76 + i * 0.035, 0.77 + i * 0.035, 0.92 + i * 0.16, 0.97 + i * 0.16, 0.075, 0.07);
            h.pair('solid', coal, [[0.84, 0.7], [1.12, 0.74], [1.17, 1.3], [0.96, 1.2]], 0.03); for (let i = 0; i < 3; i++) h.pair('lit', lamp, [[0.9 + i * 0.03, 0.78 + i * 0.15], [1.1 + i * 0.02, 0.81 + i * 0.16], [1.11 + i * 0.02, 0.89 + i * 0.16], [0.92 + i * 0.03, 0.86 + i * 0.15]], 0.05);
            h.bar('solid', chrome, 0.95, 0.95, 0.46, 0.5, 0.16, 0.05); for (const z of [5.2, 5.5, 5.72]) side(k, 'solid', coal, [[z, 1.25], [z + (z > 5.6 ? 0.06 : 0.18), 1.25], [z + (z > 5.6 ? 0.5 : 0.62), 2.0], [z + 0.44, 2.0]], 1.2, 0.012);
        },
        // Mercedes: hladké čelo s hvězdou, maska dole pod chromovým obloukem
        star(k, h, s) {
            h.bar('solid', '#b9cbd2', 0.98, 1.06, 1.3, 2.12, 0.02); star(k, 1.75, h.front(0, 1.75) + 0.07, 0.24);
            h.bar('solid', chrome, 0.9, 0.98, 0.98, 1.12, 0.05).bar('solid', coal, 0.72, 0.92, 0.56, 1.02, 0.07); for (let i = 0; i < 3; i++) h.bar('solid', '#59617a', 0.7 + i * 0.05, 0.71 + i * 0.05, 0.64 + i * 0.12, 0.675 + i * 0.12, 0.1, 0.05);
            h.pair('solid', coal, [[0.88, 0.66], [1.14, 0.7], [1.17, 1.02], [0.98, 1.0]], 0.05).pair('lit', lamp, [[0.96, 0.76], [1.11, 0.78], [1.13, 0.9], [0.98, 0.89]], 0.075).pair('lit', lamp, [[1.0, 0.94], [1.14, 0.95], [1.14, 0.98], [1.0, 0.97]], 0.075);
        },
        // Iveco: velká černá maska do šestiúhelníku s lamelami do V
        hex(k, h, s) {
            h.bar('solid', coal, 0.5, 0.86, 0.6, 1.36, 0.03).bar('solid', coal, 0.86, 0.68, 1.36, 1.92, 0.03);
            for (let i = 0; i < 6; i++) { const y = 0.82 + i * 0.17, w = i < 4 ? 0.52 + i * 0.09 : 0.82 - (i - 4) * 0.07; h.pair('solid', '#3b4353', [[0.0, y - 0.05], [w, y + 0.05], [w, y + 0.11], [0.0, y + 0.02]], 0.075, 0.06); }
            h.pair('solid', coal, [[0.82, 0.92], [1.1, 0.98], [1.18, 1.42], [0.94, 1.26]], 0.03).pair('lit', lamp, [[0.9, 1.0], [1.09, 1.04], [1.11, 1.14], [0.93, 1.1]], 0.05).pair('lit', lamp, [[0.96, 1.19], [1.13, 1.27], [1.15, 1.34], [0.98, 1.23]], 0.05);
            h.bar('solid', dark, 0.45, 0.48, 0.47, 0.6, 0.05);
        },
        // Renault: světlý kosočtverec na čele, černá tlama dole a rampa čtyř světel
        diamond(k, h, s) {
            h.bar('solid', coal, 1.02, 0.9, 1.12, 1.44, 0.04).bar('solid', coal, 0.72, 0.94, 0.56, 1.12, 0.03).bar('solid', chrome, 0.9, 0.9, 1.1, 1.135, 0.08); for (let i = 0; i < 3; i++) h.bar('solid', '#59617a', 0.7 + i * 0.06, 0.71 + i * 0.06, 0.66 + i * 0.14, 0.7 + i * 0.14, 0.07, 0.05);
            const z = h.front(0, 1.72) + 0.05; k.add('solid', chrome, new k.T.CylinderGeometry(0.2, 0.2, 0.06, 4), 0, 1.72, z, Math.PI / 2, 0, 0).add('solid', s.c, new k.T.CylinderGeometry(0.1, 0.1, 0.07, 4), 0, 1.72, z, Math.PI / 2, 0, 0);
            h.pair('solid', coal, [[0.88, 0.86], [1.1, 0.92], [1.18, 1.46], [1.02, 1.42]], 0.05).pair('lit', lamp, [[0.96, 0.96], [1.09, 0.99], [1.12, 1.16], [1.0, 1.14]], 0.075).pair('lit', lamp, [[1.04, 1.24], [1.13, 1.25], [1.15, 1.38], [1.08, 1.37]], 0.075);
            for (const x of [-0.45, -0.15, 0.15, 0.45]) k.tube('solid', chrome, 0.1, 0.06, x, 1.28, h.front(x, 1.28) + 0.07, 'z', 14).tube('lit', lamp, 0.08, 0.02, x, 1.28, h.front(x, 1.28) + 0.11, 'z', 14);
        }
    };

    // --- Americký tahač s dlouhou kapotou ---
    function bonnet(k, s) {
        const top = s.roof;
        new Shell(k, [{ y: 0.85, f: 6.0, r: 0.1, b: 0.02, w: 1.1, z: 4.62 }, { y: 2.3, f: 6.0, r: 0.12, b: 0.02, w: 1.12, z: 4.62 }, { y: 2.98, f: 5.82, r: 0.16, b: 0.03, w: 1.1, z: 4.62 }, { y: top - 0.12, f: 5.55, r: 0.3, w: 1.04, z: 4.62 }, { y: top, f: 5.3, r: 0.35, w: 0.9, z: 4.72 }]).body(s.c)
            .bar('solid', coal, 1.0, 0.98, 2.3, 2.94, 0.01, 0.02).panel('glass', win, [[-0.96, 2.35], [-0.03, 2.35], [-0.03, 2.89], [-0.94, 2.89]], 0.025, 0.02).panel('glass', win, [[0.03, 2.35], [0.96, 2.35], [0.94, 2.89], [0.03, 2.89]], 0.025, 0.02).bar('solid', chrome, 1.08, 1.06, 2.9, 3.04, 0.22, 0.22);
        const h = new Shell(k, [{ y: 0.9, f: 7.16, r: 0.08, b: 0.02, w: 0.66, z: 5.9 }, { y: 2.0, f: 7.16, r: 0.12, b: 0.03, w: 0.68, z: 5.9 }, { y: 2.2, f: 7.13, r: 0.2, b: 0.03, w: 0.6, z: 5.9 }, { y: 2.3, f: 7.04, r: 0.24, b: 0.03, w: 0.44, z: 5.9 }]).body(s.c);
        // Vysoká chromová maska se svislými pruty
        h.bar('solid', chrome, 0.58, 0.56, 0.84, 2.18, 0.05, 0.1).bar('solid', coal, 0.51, 0.49, 0.92, 2.06, 0.06, 0.02); for (let i = 0; i < 13; i++) { const x = -0.45 + i * 0.075; k.box('solid', chrome, 0.028, 1.14, 0.03, x, 0.92, 7.23); }
        side(k, 'solid', chrome, [[5.95, 1.55], [7.0, 1.55], [7.0, 1.58], [5.95, 1.58]], 0.675, 0.015); side(k, 'glass', win, [[5.0, 2.32], [5.72, 2.32], [5.62, 2.86], [5.0, 2.86]], 1.11, 0.02);
        soft(k, 'solid', chrome, 2.44, 0.44, 0.14, 0.12, 0, 0.62, 7.27); k.box('solid', coal, 0.5, 0.1, 0.02, 0, 0.58, 7.35); // nárazník
        arch(k, s.c, 6.5, 0.54, 0.6, 0.7, 0.54, 0.95, 0.1, Math.PI + 0.1); both(q => {
            k.box('solid', s.c, 0.54, 0.12, 0.62, q * 0.95, 1.08, 6.9, 0, 0.42);
            soft(k, 'solid', chrome, 0.4, 0.24, 0.3, 0.08, q * 0.94, 1.36, 6.98); k.box('lit', lamp, 0.16, 0.14, 0.02, q * 0.85, 1.29, 7.14).box('lit', lamp, 0.16, 0.14, 0.02, q * 1.03, 1.29, 7.14).tube('neon', amber, 0.05, 0.1, q * 1.14, 1.55, 6.9, 'y', 8);
            k.tube('solid', chrome, 0.2, 0.8, q * 0.98, 2.0, 6.12, 'y', 18).tube('solid', s.c, 0.205, 0.1, q * 0.98, 1.95, 6.12, 'y', 18).tube('solid', chrome, 0.1, 0.3, q * 0.98, 2.5, 6.12, 'y', 10); // vzduchové filtry
            k.tube('solid', chrome, 0.1, 3.1, q * 1.14, 2.45, 4.5, 'y', 14).tube('solid', steel, 0.14, 1.2, q * 1.14, 1.9, 4.5, 'y', 14).tube('solid', chrome, 0.1, 0.22, q * 1.14, 4.06, 4.44, 'y', 14); // komíny
            for (const y of [2.35, 2.95]) k.box('solid', chrome, 0.24, 0.03, 0.04, q * 1.24, y, 5.88); k.box('solid', chrome, 0.16, 0.62, 0.08, q * 1.38, 2.34, 5.88);
            k.box('solid', chrome, 0.03, 0.05, 0.2, q * 1.13, 2.02, 5.05).box('solid', dark, 0.012, 1.7, 0.02, q * 1.115, 1.0, 4.95).tube('solid', chrome, 0.045, 0.6, q * 0.4, top + 0.05, 5.15, 'z', 10);
        });
        side(k, 'solid', '#e8c9a0', [[4.66, 1.62], [5.95, 1.62], [5.95, 1.66], [4.66, 1.66]], 1.115, 0.01);
        for (const x of [-0.6, -0.3, 0, 0.3, 0.6]) k.box('neon', amber, 0.12, 0.07, 0.1, x, top - 0.1, 5.5);
        k.tube('solid', chrome, 0.05, 0.12, 0, 2.36, 7.0, 'y', 8);
        wheels(k, [6.5], 0.54, 0.97); wheels(k, [3.3, 2.15], 0.54); rearEnd(k, s, [3.3, 2.15], 1.42);
        both(q => { k.tube('solid', chrome, 0.36, 1.5, q * 0.9, 0.72, 4.85, 'z', 20); for (const z of [4.3, 5.4]) k.tube('solid', dark, 0.367, 0.05, q * 0.9, 0.72, z, 'z', 20); k.box('solid', steel, 0.22, 0.05, 0.6, q * 1.14, 0.5, 4.85).box('solid', steel, 0.22, 0.05, 0.6, q * 1.12, 0.86, 4.85); });
    }

    // --- Elektrický tahač s kapkovitou špičkou ---
    function aero(k, s) {
        const top = s.roof, zb = 4.7;
        const h = new Shell(k, [{ y: 0.34, f: 7.02, r: 0.6, b: 0.1, z: zb }, { y: 0.6, f: 7.2, r: 0.62, b: 0.1, z: zb }, { y: 1.05, f: 7.22, r: 0.64, b: 0.1, z: zb }, { y: 1.5, f: 7.06, r: 0.66, b: 0.1, z: zb }, { y: 2.1, f: 6.72, r: 0.7, b: 0.1, z: zb }, { y: 2.75, f: 6.26, r: 0.74, b: 0.1, z: zb }, { y: 3.25, f: 5.82, r: 0.78, b: 0.1, w: 1.18, z: zb }, { y: 3.6, f: 5.4, r: 0.6, b: 0.08, w: 1.12, z: zb }, { y: top, f: 5.0, r: 0.25, b: 0.04, w: 0.98, z: zb }]).body(s.c);
        h.bar('solid', '#141d30', 1.02, 0.92, 1.52, 2.95, 0.03, 0.05);
        side(k, 'glass', '#10182a', [[5.55, 1.78], [6.46, 1.6], [6.02, 2.18], [5.66, 2.62], [5.55, 2.62]], 1.192, 0.02);
        h.pair('lit', '#ffffff', [[0.56, 1.0], [1.1, 1.08], [1.12, 1.13], [0.56, 1.05]], 0.025, 0.03).pair('solid', coal, [[0.7, 0.56], [1.08, 0.6], [1.08, 0.78], [0.78, 0.74]], 0.045, 0.06).bar('solid', dark, 0.9, 0.98, 0.33, 0.46, 0.02, 0.08);
        arch(k, coal, 6.0, 0.55, 0.01, 0.64, 0.05, 1.19); k.box('solid', coal, 2.42, 0.25, 1.26, 0, 0.32, 6.0);
        side(k, 'solid', s.c, [[3.95, 0.36], [5.36, 0.36], [5.36, 1.15], [3.95, 1.15]], 1.13, 0.07); side(k, 'solid', s.c, [[4.5, 1.15], [4.75, 1.15], [4.75, top - 0.12], [4.62, top - 0.18], [4.5, 2.6]], 1.14, 0.05);
        both(q => { k.box('solid', dark, 0.9, 0.7, 1.3, q * 0.65, 0.4, 4.65).box('solid', dark, 0.012, 1.55, 0.02, q * 1.2, 0.95, 5.3).box('solid', dark, 0.012, 1.55, 0.02, q * 1.2, 0.95, 4.78).box('solid', coal, 0.03, 0.04, 0.2, q * 1.205, 1.45, 5.15); k.box('solid', s.c, 0.18, 0.05, 0.1, q * 1.26, 1.95, 6.05); soft(k, 'solid', coal, 0.13, 0.12, 0.26, 0.05, q * 1.38, 1.98, 6.02); });
        k.box('neon', '#e0303f', 1.5, 0.05, 0.03, 0, top - 0.3, zb - 0.02);
        wheels(k, [6.0], 0.52, 1, 0.5, '#6d7690'); wheels(k, [3.4, 2.3], 0.52, 1, 0.5, '#6d7690'); rearEnd(k, s, [3.4, 2.3], 1.45);
    }

    // --- Těžký tahač 8x8 ---
    function heavy(k, s) {
        const top = s.roof;
        const h = new Shell(k, [{ y: 1.0, f: 6.42, r: 0.14, z: 4.98 }, { y: 2.15, f: 6.42, r: 0.14, z: 4.98 }, { y: top - 0.42, f: 6.16, r: 0.18, z: 4.98 }, { y: top - 0.1, f: 6.02, r: 0.25, w: 1.16, z: 4.98 }, { y: top, f: 5.86, r: 0.3, w: 1.04, z: 5.06 }]).body(s.c);
        h.bar('solid', coal, 1.1, 1.06, 2.14, top - 0.34, 0.01, 0.02).bar('glass', win, 1.04, 1.01, 2.2, top - 0.4, 0.025, 0.02).bar('glass', '#141a26', 1.08, 1.06, top - 0.38, top - 0.2, 0.2, 0.2);
        side(k, 'glass', win, [[5.2, 2.22], [6.12, 2.16], [6.0, top - 0.45], [5.2, top - 0.45]], 1.195, 0.02);
        const n = new Shell(k, [{ y: 0.86, f: 7.08, r: 0.12, w: 1.14, z: 6.35 }, { y: 1.85, f: 7.08, r: 0.14, w: 1.14, z: 6.35 }, { y: 2.06, f: 6.98, r: 0.2, w: 1.1, z: 6.35 }, { y: 2.12, f: 6.82, r: 0.2, w: 1.0, z: 6.35 }]).body(s.c);
        n.bar('solid', coal, 0.72, 0.72, 1.12, 1.92, 0.03); for (let i = 0; i < 6; i++) n.bar('solid', '#59617a', 0.68, 0.68, 1.18 + i * 0.12, 1.22 + i * 0.12, 0.07, 0.05);
        k.box('solid', white, 2.46, 0.46, 0.2, 0, 0.5, 7.14); for (let i = 0; i < 5; i++) both(q => { const x0 = 0.42 + i * 0.17; const T = k.T, g = new T.ExtrudeGeometry(new T.Shape([[x0, 0.5], [x0 + 0.085, 0.5], [Math.min(1.23, x0 + 0.205), 0.96], [Math.min(1.23, x0 + 0.12), 0.96]].map(p => new T.Vector2(q * p[0], p[1]))), { depth: 0.012, bevelEnabled: false }); k.add('solid', '#d6231c', g, 0, 0, 7.236); });
        both(q => {
            k.tube('solid', chrome, 0.14, 0.08, q * 0.92, 1.28, 7.1, 'z', 16).tube('lit', lamp, 0.11, 0.02, q * 0.92, 1.28, 7.15, 'z', 16).tube('lit', lamp, 0.07, 0.02, q * 0.92, 1.56, 7.12, 'z', 12);
            k.tube('solid', dark, 0.15, 0.08, q * 1.03, 0.73, 7.27, 'z', 16).tube('lit', lamp, 0.115, 0.03, q * 1.03, 0.73, 7.315, 'z', 16); // světlomety v nárazníku
            k.tube('solid', dark, 0.025, 1.0, q * 1.2, 1.45, 7.05, 'y', 6).box('solid', dark, 0.2, 0.3, 0.06, q * 1.3, 1.9, 7.05); // zrcátka na tyčích vpředu
            for (const y of [2.3, 2.9]) k.box('solid', dark, 0.22, 0.05, 0.05, q * 1.28, y, 6.15); soft(k, 'solid', dark, 0.2, 0.7, 0.14, 0.06, q * 1.38, 2.62, 6.15);
            for (let i = 0; i < 3; i++) k.box('solid', dark, 0.12, 0.05, 0.4, q * 1.18, 0.55 + i * 0.28, 5.88);
            k.tube('neon', amber, 0.09, 0.16, q * 0.9, top + 0.08, 5.35, 'y', 12);
        });
        arch(k, dark, 6.6, 0.64, 0.67, 0.73, 0.5, 1.0, 0.25, Math.PI - 0.1); arch(k, dark, 5.15, 0.64, 0.67, 0.73, 0.5, 1.0, 0.1, Math.PI - 0.25);
        k.box('solid', dark, 1.5, 0.05, 0.3, 0, top + 0.02, 5.75).box('neon', amber, 1.44, 0.12, 0.22, 0, top + 0.07, 5.75); // rampa majáků
        k.box('solid', frame, 1.1, 0.36, 5.4, 0, 0.72, 4.2).box('solid', dark, 2.2, 0.1, 1.9, 0, 1.34, 2.6); // rám a plošina
        k.box('solid', s.c, 2.3, 0.95, 0.5, 0, 1.1, 4.62).box('solid', white, 2.32, 0.16, 0.52, 0, 1.5, 4.62); for (const x of [-0.6, 0, 0.6]) k.box('solid', dark, 0.4, 0.5, 0.02, x, 1.3, 4.36);
        k.tube('solid', chrome, 0.13, 2.1, -0.95, 2.75, 4.66, 'y', 14).tube('solid', steel, 0.18, 0.9, -0.95, 2.4, 4.66, 'y', 14);
        k.cyl('solid', dark, 0.6, 0.64, 0.1, 0, 1.42, 2.6, 18);
        wheels(k, [6.6, 5.15, 3.25, 1.95], 0.64, 1.0, 0.54); for (const z of [3.25, 1.95]) arch(k, dark, z, 0.64, 0.68, 0.73, 0.56, 1, 0.2, Math.PI - 0.2);
        both(q => k.box('neon', red, 0.4, 0.16, 0.05, q * 0.95, 0.95, 1.33).box('solid', dark, 0.5, 0.24, 0.08, q * 0.95, 0.9, 1.38));
    }

    // Stejnou stavebnici používá dodavky3d.js
    window.TRUCK_KIT = { Shell, side, soft, arch, wheels, star };

    // Odchylky modelů od TRUCK_LOOKS: počet náprav, nádrže, doplňky
    const EXTRA = {
        'Scania R450': { mirror: '#d9dde4' },
        'Iveco S-Way': { mirror: '#2f6330' },
        'Volvo FH 460': { tank: true, mirror: '#a81820' },
        'Renault T-High': { visor: '#a5abb3', bar: true, mirror: '#7b8189' },
        'Mercedes Actros MP5': {},
        'MAN TGX Individual': { lip: '#22a63a', horns: true, mirror: '#1c8a30' },
        'DAF XG+': { visor: '#173f92', mirror: '#173f92' },
        'Volvo FH16 750': { mesh: '#c3cad9', horns: true, mirror: '#e4e8ef' },
        'Scania S770 V8': { v8: true, slat: '#454c5c', bar: false, beacon: true, axles: [3.4, 2.3], arch: '#0f1218' }
    };
    const PLATE = {
        slats: { w: 1.15, h: 0.21, y: 1.99, off: 0.05 }, iron: { w: 0.72, h: 0.18, y: 1.69, off: 0.03 }, chrome: { w: 0.8, h: 0.25, y: 1.87, off: 0.07 }, lion: { w: 1.0, h: 0.32, y: 1.87, off: 0.06 },
        hex: { w: 0.85, h: 0.19, y: 2.04, off: 0.02 }, diamond: { w: 0.95, h: 0.17, y: 2.05, off: 0.02 }
    };
    const extra = model => EXTRA[Object.keys(EXTRA).find(n => String(model).startsWith(n))] || {};

    const stock = BASE_BUILD.truck;
    BASE_BUILD.truck = function (k, v, part = 'cab') {
        const look = v.type === 'semi' && part === 'cab' && !v.paint && getTruckLook(v.model, v.color);
        if (!look) return stock.call(this, k, v, part);
        const s = { ...look, ...extra(v.model) };
        s.shape === 'bonnet' ? bonnet(k, s) : s.shape === 'aero' ? aero(k, s) : s.shape === 'heavy' ? heavy(k, s) : euro(k, s);
    };

    // Jméno značky sedí na nové masce. Vrací stejný tvar jako getTruckPlate v models3d.js, volající se nemění.
    const stockPlate = window.getTruckPlate;
    window.getTruckPlate = function (v) {
        const p = stockPlate(v), s = p && v.type === 'semi' && { ...getTruckLook(v.model, v.color), ...extra(v.model) };
        if (!s) return p;
        if (s.shape === 'bonnet') return { ...p, w: 0.56, h: 0.13, y: 2.11, z: 7.24, bg: v.color ? '#0f1218' : '#7d0d15', fg: '#f4f6fa' };
        if (s.shape === 'aero') return null; // Tesla má čisté čelo
        if (s.shape === 'heavy') return { ...p, w: 0.76, h: 0.24, y: 0.73, z: 7.25, bg: '#f1f3f7', fg: '#b8241c' };
        const a = PLATE[s.face]; if (!a) return null;
        return { ...p, w: a.w, h: a.h, y: s.mesh ? 1.36 : a.y, z: 7.2 + a.off + (s.mesh ? 0.09 : 0.045), bg: '#0f1218', fg: '#f1f3f7' };
    };
})();
