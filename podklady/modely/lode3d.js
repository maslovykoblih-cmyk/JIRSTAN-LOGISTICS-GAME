// ============================================================
// PODOBA LODÍ A LETADEL VE 3D
// Čtyři lodě ze SHIP_DB a čtyři letadla z PLANE_DB podle jejich fotek, i s nápisem firmy (nápis je ze síťoviny, svítí i na mapě).
// Volá se BASE_BUILD.ship(k, i, bare, model) a BASE_BUILD.plane(k, i, model). Bez jména modelu se staví dál jako dřív.
// Příď i nos míří na +z. Lodě drží délku a šířku původní lodi, letadla špičku nosu a místo na stání.
// Načíst po dodavky3d.js (z tahace3d.js bere TRUCK_KIT).
// ============================================================

(function () {
    const { Shell, side, soft } = window.TRUCK_KIT;
    const white = '#f1f3f7', off = '#d9dfea', wingGrey = '#c6cedd', win = '#22324f', dark = '#1b1f28', coal = '#0f1218', steel = '#98a3bd', chrome = '#d3d9e6', blue = '#1d66b8', navy = '#1b2f7a', sky = '#2a93d6', red = '#b5402f', green = '#2f9e4f', gold = '#ffc21a', cream = '#efe3c8', warm = '#ffd998';
    const both = f => { f(-1); f(1); }, clamp = v => Math.max(0, Math.min(1, v));
    const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

    // --- Stavebnice ---
    function mesh(k, kind, color, pos, idx) { const g = new k.T.BufferGeometry(); g.setAttribute('position', new k.T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); k.add(kind, color, g, 0, 0, 0); }
    // Plocha z bodů fn(u, v). Otočí se sama podle flip
    function grid(k, kind, color, fn, us, vs, flip) {
        const pos = [], idx = [], n = us.length; vs.forEach(v => us.forEach(u => pos.push(...fn(u, v))));
        for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; if (flip) idx.push(a, d, b, a, c, d); else idx.push(a, b, d, a, d, c); }
        mesh(k, kind, color, pos, idx);
    }
    // Půdorys se zaoblenou přídí (rf) a zádí (rb) vytažený do výšky
    function house(k, kind, color, w, z0, z1, y, h, rf = 0.8, rb = 0.2) {
        const s = new k.T.Shape(), a = w / 2; s.moveTo(-a, -z0 - rb); s.quadraticCurveTo(-a, -z0, -a + Math.min(rb, a), -z0); s.lineTo(a - Math.min(rb, a), -z0); s.quadraticCurveTo(a, -z0, a, -z0 - rb); s.lineTo(a, -z1 + rf); s.quadraticCurveTo(a, -z1, a - Math.min(rf, a), -z1); s.lineTo(-a + Math.min(rf, a), -z1); s.quadraticCurveTo(-a, -z1, -a, -z1 + rf);
        const g = new k.T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 6 }); g.rotateX(-Math.PI / 2); return k.add(kind, color, g, 0, y, 0);
    }
    // Písmena jako čáry, promítnuté na bok trupu. X(z, y) = půlka šířky v tom místě
    const ABC = { J: [0.6, [[0.6, 1], [0.6, 0], [0, 0], [0, 0.3]]], I: [0, [[0, 1], [0, 0]]], R: [0.6, [[0, 0], [0, 1], [0.6, 1], [0.6, 0.48], [0, 0.48]], [[0.25, 0.48], [0.6, 0]]], S: [0.6, [[0.6, 1], [0, 1], [0, 0.5], [0.6, 0.5], [0.6, 0], [0, 0]]], T: [0.7, [[0, 1], [0.7, 1]], [[0.35, 1], [0.35, 0]]], A: [0.74, [[0, 0], [0.37, 1], [0.74, 0]], [[0.14, 0.3], [0.6, 0.3]]], N: [0.6, [[0, 0], [0, 1], [0.6, 0], [0.6, 1]]], L: [0.55, [[0, 1], [0, 0], [0.55, 0]]], O: [0.6, [[0, 0], [0, 1], [0.6, 1], [0.6, 0], [0, 0]]], G: [0.6, [[0.6, 1], [0, 1], [0, 0], [0.6, 0], [0.6, 0.45], [0.32, 0.45]]], C: [0.6, [[0.6, 1], [0, 1], [0, 0], [0.6, 0]]] };
    const wide = t => [...t].reduce((a, c) => a + (c === ' ' ? 0.5 : ABC[c][0] + 0.44), -0.24);
    // zc = střed nápisu, parts = [[text, barva], …]
    function word(k, kind, parts, zc, y, h, X, out = 0.03) {
        const all = parts.reduce((a, p) => a + wide(p[0]) + 0.24, -0.24) * h;
        both(q => {
            let at = -all / 2 + 0.1 * h;
            for (const [text, color] of parts) {
                const pos = [], idx = [];
                for (const c of text) {
                    if (c === ' ') { at += 0.5 * h; continue; }
                    for (const line of ABC[c].slice(1)) for (let i = 0; i < line.length - 1; i++) {
                        let [ax, ay] = line[i], [bx, by] = line[i + 1]; const L = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / L, dy = (by - ay) / L, t = 0.1, n = Math.max(1, Math.round(L * 3)), o = pos.length / 3; ax -= dx * t; ay -= dy * t; bx += dx * t; by += dy * t;
                        for (let j = 0; j <= n; j++) for (const s of [-1, 1]) { const x = ax + (bx - ax) * j / n - dy * t * s, yy = ay + (by - ay) * j / n + dx * t * s, z = zc - q * (at + x * h), Y = y + yy * h; pos.push(q * (X(z, Y) + out), Y, z); }
                        for (let j = 0; j < n; j++) { const a = o + j * 2; idx.push(a, a + 2, a + 3, a, a + 3, a + 1); }
                    }
                    at += (ABC[c][0] + 0.44) * h;
                }
                mesh(k, kind, color, pos, idx);
            }
        });
    }

    // --- Trup lodi: u od zádi k přídi, v ode dna k palubě ---
    class Hull {
        constructor(k, o) { this.k = k; Object.assign(this, { x: 0, zs: -9.5, zb: 12, w: 2.5, y0: -0.9, y1: 1.6, sheer: 0.8, rake: 1.8, flare: 0.12, u1: 0.62, p: 2, q: 0.8 }, o); this.us = [0, 0.05, 0.12, ...steps(0.25, this.u1, 4), ...steps(this.u1, 1, 12).slice(1)]; }
        top(u) { return this.y1 + this.sheer * Math.pow(clamp((u - 0.7) / 0.3), 1.6); }
        half(u, v) { const t = clamp((u - this.u1) / (1 - this.u1)), s = clamp((0.12 - u) / 0.12); return this.w * Math.pow(Math.max(0, 1 - Math.pow(t, this.p)), this.q) * (1 - this.flare * Math.pow(1 - v, 2) * (1 + 3 * t)) * (1 - 0.1 * s * s); }
        z(u, v) { return this.zs + (this.zb - this.rake * (1 - v) - this.zs) * u; }
        X(z, y) { let u = 0.5, v = 0.5; for (let i = 0; i < 4; i++) { v = clamp((y - this.y0) / (this.top(u) - this.y0)); u = clamp((z - this.zs) / (this.zb - this.rake * (1 - v) - this.zs)); } return this.half(u, v); }
        // Pás boku mezi výškami. Čísla do 1 jsou podíl výšky, out o kolik vystupuje
        band(kind, color, v0, v1, out = 0, us = this.us) {
            const f = q => (u, v) => [this.x + q * (this.half(u, v) + out), this.y0 + (this.top(u) - this.y0) * v, this.z(u, v) + (u > 0.99 ? out : 0)], n = Math.max(1, Math.round((v1 - v0) * 5));
            both(q => grid(this.k, kind, color, f(q), us, steps(v0, v1, n), q > 0)); if (us[0] === 0) grid(this.k, kind, color, (s, v) => [this.x + s * (this.half(0, v) + out), f(1)(0, v)[1], this.zs - out], [-1, 1], steps(v0, v1, n), true); return this;
        }
        // Paluba s obrubou: rim výška zábradlí nad palubou
        deck(color, rim, railColor, inner = railColor) {
            const k = this.k, d = 0.09, at = (q, u, cut, dy) => [this.x + q * Math.max(0, this.half(u, 1) - cut), this.top(u) - dy, this.z(u, 1) - (u > 0.9 ? cut * (u - 0.9) * 10 : 0)];
            grid(k, 'solid', color, (u, s) => { const p = at(1, u, d, rim); return [this.x + s * (p[0] - this.x), p[1], p[2]]; }, this.us, [-1, 1], false);
            both(q => { grid(k, 'solid', inner, (u, v) => at(q, u, d, rim * (1 - v)), this.us, [0, 1], q < 0); grid(k, 'solid', railColor, (u, v) => at(q, u, d * v, 0), this.us, [0, 1], q > 0); }); return this;
        }
    }
    // Stožár s radarem
    function mast(k, x, y, z, h, color = white) { k.cyl('solid', color, 0.06, 0.12, h, x, y, z, 8).box('solid', color, 1.1, 0.06, 0.1, x, y + h * 0.62, z).box('solid', color, 0.7, 0.05, 0.08, x, y + h * 0.82, z).box('solid', off, 0.75, 0.1, 0.14, x, y + h * 0.5, z + 0.2).ball('solid', white, 0.14, x + 0.42, y + h * 0.62 + 0.18, z).ball('neon', '#ff5a4d', 0.07, x, y + h + 0.04, z); }
    // Zábradlí: sloupky a madlo podél boků
    function rail(k, x, y, z0, z1, h = 0.32, color = off) { const n = Math.max(1, Math.round((z1 - z0) / 1.1)); both(q => { for (let i = 0; i <= n; i++) k.box('solid', color, 0.04, h, 0.04, q * x, y, z0 + (z1 - z0) * i / n); k.box('solid', color, 0.05, 0.04, z1 - z0, q * x, y + h, (z0 + z1) / 2); }); }
    // Řada oken nebo pruh skla po bocích
    const strip = (k, kind, color, x, z0, z1, y, h, rake = 0) => side(k, kind, color, [[z0, y], [z1, y], [z1 - rake, y + h], [z0, y + h]], x, 0.02);
    const NAME = (a, b, c) => [['JIR', a], ['STAN', b], [' LOGISTIC', c]];

    const SHIPS = {
        // Katamaran: dva bílé trupy, zelený pruh, tmavá okna, černá nástavba
        ferry(k) {
            for (const x of [-1.75, 1.75]) { const h = new Hull(k, { x, zs: -9.5, zb: 11.6, w: 0.86, y1: 1.75, sheer: 0.25, rake: 0.9, u1: 0.55, p: 1.8, q: 0.9, flare: 0.25 }); h.band('solid', '#9b3b32', 0, 0.3).band('solid', white, 0.3, 0.93).band('solid', green, 0.93, 1.0, 0.03).deck('#59627a', 0.03, green); k.box('solid', coal, 0.9, 0.5, 0.06, x, 0.4, -9.51).box('solid', '#59627a', 1.2, 0.08, 0.9, x, 0.2, -9.9); }
            const cut = (y, f, w, z, r = 0.7, b = 0.22) => ({ y, f, w, z, r, b, rr: 0.1 });
            new Shell(k, [cut(0.75, 7.9, 2.3, -8.3), cut(1.1, 8.7, 2.45, -8.3), cut(1.78, 9.1, 2.5, -8.3)]).body(white); k.box('solid', '#59627a', 4.8, 0.06, 6, 0, 1.76, -5.3);
            const h = new Shell(k, [cut(1.78, 9.05, 2.5, -4.6), cut(2.3, 8.75, 2.5, -4.6), cut(3.5, 7.35, 2.42, -4.6), cut(3.8, 6.9, 2.38, -4.6)]).body(white); h.fine = true;
            strip(k, 'glass', win, 2.44, -4.2, 7.3, 2.45, 0.95, 0.95); both(q => { for (let z = -3; z < 6; z += 1.1) k.box('solid', dark, 0.05, 0.95, 0.07, q * 2.46, 2.45, z); }); h.bar('glass', win, 2.0, 1.95, 2.45, 3.4, 0.04, 0.04); for (const x of [-1.2, -0.4, 0.4, 1.2]) h.panel('solid', dark, [[x - 0.03, 2.45], [x + 0.03, 2.45], [x + 0.03, 3.4], [x - 0.03, 3.4]], 0.055, 0.02);
            side(k, 'solid', green, [[-8.3, 1.86], [8.2, 1.86], [8.2, 1.98], [-8.3, 1.98]], 2.5, 0.02);
            new Shell(k, [cut(3.8, 7.0, 2.5, -8.5), cut(4.02, 6.9, 2.55, -8.7), cut(4.2, 6.3, 2.45, -8.4)]).body(white); both(q => k.box('solid', white, 0.3, 2.1, 0.5, q * 2.2, 1.75, -7.9)); k.box('solid', coal, 4.2, 1.7, 0.05, 0, 1.8, -4.63).box('lit', warm, 3.4, 0.12, 0.05, 0, 3.45, -4.67);
            [['#c8452f', -1.25, -6], ['#2f66b8', 0, -6.2], ['#e0a21c', 1.25, -5.9]].forEach(([c, x, z]) => { soft(k, 'solid', c, 0.85, 0.5, 1.8, 0.14, x, 2.12, z); soft(k, 'glass', win, 0.75, 0.36, 1.0, 0.12, x, 2.5, z - 0.1); for (const s of [-0.55, 0.55]) k.tube('solid', coal, 0.17, 0.88, x, 1.95, z + s, 'x', 10); k.box('neon', '#e0303f', 0.7, 0.08, 0.03, x, 2.18, z - 0.91); });
            // Černá horní paluba s můstkem
            new Shell(k, [cut(4.2, 5.6, 2.1, -6.6, 0.8), cut(4.42, 5.2, 2.0, -6.4, 0.8), cut(4.52, 4.7, 1.8, -6.1, 0.8)]).body('#2a303d'); const m = new Shell(k, [cut(4.5, 4.5, 1.5, 0.4, 0.6), cut(5.35, 3.6, 1.35, 0.7, 0.6), cut(5.5, 3.4, 1.25, 0.8, 0.6)]).body('#2a303d'); m.fine = true; m.bar('glass', '#4f79a8', 1.25, 1.15, 4.72, 5.25, 0.04, 0.03); strip(k, 'glass', '#4f79a8', 1.42, 0.8, 3.7, 4.75, 0.45, 0.4);
            both(q => { k.tube('solid', '#e8752a', 0.22, 1.5, q * 1.95, 4.72, -1.2, 'z', 10).box('solid', white, 0.5, 0.6, 1.3, q * 1.3, 4.5, -4.9).cyl('solid', coal, 0.13, 0.13, 0.35, q * 1.3, 5.1, -4.9, 8); }); mast(k, 0, 5.5, 1.6, 2.0); rail(k, 2.35, 4.2, -8.2, -6.7);
            const outer = new Hull(k, { x: 0, zs: -9.5, zb: 11.6, w: 0.86, y1: 1.75, sheer: 0.25, rake: 0.9, u1: 0.55, p: 1.8, q: 0.9, flare: 0.25 }); word(k, 'solid', NAME(sky, dark, dark), -1.6, 0.35, 0.8, (z, y) => 1.75 + outer.X(z, y));
        },
        // Kontejnerová loď: modrý trup, červené mezistěny, bílé kontejnery
        container(k, bare) {
            const h = new Hull(k, { y1: 1.6, sheer: 1.1, rake: 2.0, u1: 0.68, p: 2.2, flare: 0.1 }); h.band('solid', red, 0, 0.32).band('solid', blue, 0.32, 0.95).band('solid', white, 0.95, 1, 0.02).deck('#7d4a45', 0.06, red);
            k.box('solid', '#8f3a30', 4.5, 0.06, 12.6, 0, 1.58, 1.5); for (const z of [7.72, 3.55, -0.55, -4.7]) { both(q => k.box('solid', '#c4513f', 0.16, 2.3, 0.14, q * 2.32, 1.6, z).box('solid', '#c4513f', 0.12, 1.9, 0.12, q * 0.03, 1.6, z)); k.box('solid', '#c4513f', 4.7, 0.12, 0.14, 0, 2.5, z).box('solid', '#c4513f', 4.7, 0.12, 0.14, 0, 3.8, z); }
            if (!bare) for (let r = 0; r < 3; r++) for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) { const X = -1.15 + x * 2.3, Y = 1.65 + y * 1.72, Z = 5.6 - r * 4.1; k.box('solid', y ? white : off, 2.1, 1.66, 3.8, X, Y, Z).box('solid', sky, 2.13, 0.3, 1.2, X, Y + 0.85, Z + 0.9).box('solid', '#aeb7c9', 2.12, 0.05, 3.82, X, Y + 1.6, Z); }
            // Nástavba s můstkem přes celou šířku
            house(k, 'solid', white, 4.2, -7.1, -5.1, 1.55, 4.1, 0.15, 0.15); for (let i = 0; i < 4; i++) { const y = 2.2 + i * 0.85; k.box('solid', off, 4.4, 0.08, 2.2, 0, y - 0.24, -6.1); for (const x of [-1.5, -0.75, 0, 0.75, 1.5]) k.box('lit', warm, 0.34, 0.3, 0.04, x, y, -5.09).box('lit', warm, 0.34, 0.3, 0.04, x, y, -7.11); both(q => { for (const z of [-6.6, -5.6]) k.box('lit', warm, 0.04, 0.3, 0.34, q * 2.11, y, z); }); }
            house(k, 'solid', white, 5.2, -6.9, -5, 5.65, 0.9, 0.2, 0.2); k.box('glass', win, 4.9, 0.42, 0.05, 0, 5.95, -4.98); both(q => k.box('glass', win, 0.05, 0.42, 1.4, q * 2.61, 5.95, -5.8)); house(k, 'solid', off, 5.3, -7, -4.85, 6.55, 0.1, 0.2, 0.2); mast(k, 0, 6.65, -6.1, 1.7);
            house(k, 'solid', blue, 1.7, -8.9, -7.4, 1.55, 4.4, 0.4, 0.4); house(k, 'solid', white, 1.74, -8.92, -7.38, 4.6, 0.5, 0.4, 0.4); for (const x of [-0.35, 0.35]) k.cyl('solid', coal, 0.17, 0.17, 0.5, x, 5.95, -8.1, 8);
            both(q => { soft(k, 'solid', '#ff7a2f', 0.5, 0.5, 1.5, 0.2, q * 2.15, 3.1, -8.1); k.box('solid', steel, 0.1, 1.3, 0.1, q * 1.95, 1.6, -8.1); }); k.box('solid', off, 0.8, 0.5, 0.7, 0, 1.7, 9.2).cyl('solid', off, 0.05, 0.08, 2, 0, 1.9, 10.2, 8); both(q => k.tube('solid', steel, 0.2, 0.5, q * 0.7, 1.95, 9.1, 'x', 10)); both(q => k.box('solid', coal, 0.2, 0.5, 0.35, q * 0.95, 1.5, 9.9)); rail(k, 2.35, 1.6, -9.3, -7.5);
            word(k, 'solid', NAME('#7cc4ff', '#8be07a', white), 0.6, 0.35, 0.78, (z, y) => h.X(z, y));
        },
        // Tanker: dlouhá paluba s potrubím, bílá nástavba s křídly můstku
        tanker(k) {
            const h = new Hull(k, { y1: 1.75, sheer: 0.55, rake: 0.7, u1: 0.7, p: 2.6, q: 0.62, flare: 0.06, w: 2.55 }); h.band('solid', '#b4512f', 0, 0.34).band('solid', blue, 0.34, 0.97).band('solid', off, 0.97, 1, 0.02).deck('#c7ad85', 0.05, off); k.ball('solid', '#b4512f', 0.7, 0, -0.55, 11.2);
            const D = 1.72, pipe = '#a8957a', bright = '#e3d6b8';
            for (const x of [-0.42, -0.14, 0.14, 0.42]) k.tube('solid', x < -0.3 ? '#b5674a' : bright, 0.08, 13.4, x, D + 0.5, 2.1, 'z', 6); for (let z = -4; z < 8.6; z += 1.5) k.box('solid', pipe, 1.3, 0.08, 0.12, 0, D + 0.34, z).box('solid', pipe, 0.08, 0.36, 0.1, -0.58, D, z).box('solid', pipe, 0.08, 0.36, 0.1, 0.58, D, z); k.box('solid', '#8d7c62', 0.5, 0.05, 13, 0, D + 0.66, 2.1);
            for (let i = 0; i < 4; i++) { const z = 1.1 + i * 0.36; k.tube('solid', i % 2 ? '#b5674a' : bright, 0.075, 4.5, 0, D + 0.42, z, 'x', 6); both(q => k.tube('solid', steel, 0.13, 0.1, q * 2.25, D + 0.42, z, 'x', 8)); }
            both(q => { for (const z of [-3.2, -1.2, 3.8, 5.8, 7.4]) k.cyl('solid', bright, 0.27, 0.3, 0.22, q * 1.45, D, z, 10).cyl('solid', '#8d7c62', 0.2, 0.2, 0.06, q * 1.45, D + 0.22, z, 10); for (const z of [-2.2, 4.8]) k.box('solid', steel, 0.5, 0.25, 0.4, q * 1.9, D, z).tube('solid', '#7d8598', 0.16, 0.36, q * 1.9, D + 0.28, z, 'x', 8); });
            both(q => k.cyl('solid', bright, 0.11, 0.14, 1.7, q * 1.0, D, 0.5, 8).box('solid', bright, 0.13, 0.13, 2.1, q * 1.0, D + 1.75, 1.35, 0, -0.18)); k.cyl('solid', '#3f8f5f', 0.95, 0.95, 0.04, 1.45, D, 2.6 + 0, 20).cyl('solid', bright, 0.62, 0.62, 0.05, 1.45, D, 2.6, 20).cyl('solid', '#3f8f5f', 0.5, 0.5, 0.06, 1.45, D, 2.6, 20);
            k.cyl('solid', bright, 0.1, 0.16, 2.7, 0, D + 0.1, 9.4, 8).box('solid', bright, 0.9, 0.1, 0.5, 0, D + 2.3, 9.4).box('solid', white, 0.8, 0.6, 0.8, 0, D + 0.1, 8.7).ball('lit', '#fff3c9', 0.12, 0, D + 2.95, 9.4); both(q => k.tube('solid', '#9a6a45', 0.26, 0.55, q * 0.95, D + 0.45, 9.2, 'x', 10).box('solid', '#e8902a', 0.25, 0.7, 0.35, q * 1.5, 0.9, 10.3)); rail(k, 2.42, D, -4.6, 6.4, 0.34);
            house(k, 'solid', white, 4.3, -7.3, -5.1, D, 1.7, 0.15, 0.15); house(k, 'solid', white, 3.3, -7.2, -5.2, D + 1.7, 1.7, 0.15, 0.15); for (const [y, w, xs] of [[D + 0.35, 2.15, [-1.6, -0.8, 0, 0.8, 1.6]], [D + 1.1, 2.15, [-1.6, -0.8, 0, 0.8, 1.6]], [D + 2, 1.65, [-1.1, -0.37, 0.37, 1.1]], [D + 2.75, 1.65, [-1.1, -0.37, 0.37, 1.1]]]) { for (const x of xs) k.box('lit', warm, 0.36, 0.3, 0.04, x, y, -5.09 - (w < 2 ? 0.1 : 0)); both(q => { for (const z of [-6.7, -5.7]) k.box('lit', warm, 0.04, 0.3, 0.36, q * w, y, z); }); } k.box('solid', off, 4.5, 0.08, 2.4, 0, D + 1.7, -6.2);
            house(k, 'solid', white, 3.5, -7.2, -4.95, D + 3.4, 0.95, 0.35, 0.2); k.box('solid', white, 5.7, 0.3, 0.9, 0, D + 3.35, -5.6); both(q => k.box('solid', white, 0.1, 0.4, 0.9, q * 2.8, D + 3.6, -5.6).add('solid', white, new k.T.BoxGeometry(1.6, 0.12, 0.3), q * 2.15, D + 2.8, -5.6, 0, 0, q * 0.65)); k.box('glass', win, 2.9, 0.42, 0.05, 0, D + 3.72, -4.94); both(q => k.box('glass', win, 0.05, 0.42, 1.5, q * 1.76, D + 3.72, -6)); house(k, 'solid', off, 3.7, -7.3, -4.8, D + 4.35, 0.1, 0.35, 0.2); mast(k, 0, D + 4.45, -5.9, 1.5, bright);
            house(k, 'solid', blue, 1.6, -9, -7.6, D, 3.9, 0.4, 0.4); house(k, 'solid', white, 1.64, -9.02, -7.58, D + 2.6, 0.45, 0.4, 0.4); for (const x of [-0.35, 0.35]) k.cyl('solid', coal, 0.17, 0.17, 0.45, x, D + 3.9, -8.3, 8); both(q => soft(k, 'solid', '#ff7a2f', 0.5, 0.5, 1.5, 0.2, q * 2, D + 0.9, -8.4)); rail(k, 2.3, D, -9.3, -7.4);
            word(k, 'solid', [['JIRSTAN', white], [' LOGISTIC', white]], -0.6, 0.45, 0.8, (z, y) => h.X(z, y));
            both(q => { const p = [], X = (z, y) => q * (h.X(z, y) + 0.035); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 0.34 : 0.62, P = (b, R) => { const z = 6.6 + Math.sin(b) * R, y = 0.83 + Math.cos(b) * R; return [X(z, y), y, z]; }, t = [P(a - 0.4, 0.17), P(a, r), P(a + 0.4, 0.17)], c = [X(6.6, 0.83), 0.83, 6.6]; if (q > 0) t.reverse(); p.push(...c, ...t[2], ...t[1], ...c, ...t[1], ...t[0]); } mesh(k, 'solid', white, p, p.map((_, i) => i).slice(0, p.length / 3)); }); // kompas
        },
        // Leviathan: tmavá jachta, terasy s teplými okny, tyrkysové světlo u vody
        leviathan(k) {
            const h = new Hull(k, { zs: -9.4, zb: 12.1, y1: 1.7, sheer: 0.75, rake: 2.6, u1: 0.42, p: 1.9, q: 0.95, flare: 0.16, w: 2.5 }), body = '#17403f', teak = '#b98a5c';
            h.band('solid', '#0f2b2c', 0, 0.36).band('neon', '#2df0d8', 0.36, 0.41, 0.03).band('solid', body, 0.41, 0.95).band('solid', gold, 0.95, 1, 0.02).deck(teak, 0.16, gold, cream);
            h.band('lit', warm, 0.66, 0.76, 0.02, steps(0.14, 0.24, 2)).band('lit', warm, 0.66, 0.76, 0.02, steps(0.74, 0.86, 3));
            k.box('solid', teak, 4.1, 0.12, 1.3, 0, 0.12, -9.8).box('neon', '#2df0d8', 4.2, 0.06, 1.34, 0, 0.05, -9.8); both(q => { for (let i = 0; i < 5; i++) k.box('solid', cream, 0.8, 0.24, 0.24, q * 1.4, 0.24 + i * 0.27, -9.55 + i * 0.12); });
            // Terasy: světlé stěny z oken, nad nimi vždy přesah střechy
            const lay = (w, z0, z1, y, ht, f, over) => { house(k, 'solid', cream, w, z0, z1, y, 0.22, f, 0.5); house(k, 'lit', warm, w - 0.06, z0 + 0.03, z1 - 0.03, y + 0.2, ht - 0.35, f, 0.5); for (let z = z0 + 0.6; z < z1 - f; z += 0.85) both(q => k.box('solid', '#234b4a', 0.05, ht - 0.35, 0.16, q * (w / 2 - 0.02), y + 0.2, z)); house(k, 'solid', '#234b4a', w - 0.02, z1 - f * 0.9, z1 - 0.005, y + ht * 0.42, 0.06, f * 0.9, 0.05); house(k, 'solid', white, w + 0.3, z0 - over, z1 + 0.35, y + ht - 0.16, 0.12, f + 0.2, 0.8); house(k, 'solid', gold, w + 0.33, z0 - over - 0.015, z1 + 0.365, y + ht - 0.1, 0.03, f + 0.2, 0.8); };
            lay(4.2, -5.6, 5.4, 1.6, 1.15, 1.8, 1.9); lay(3.6, -4.4, 3.9, 2.75, 1.05, 1.6, 1.8); lay(2.9, -3.2, 2.4, 3.8, 1.0, 1.3, 1.5); lay(2.0, -2.1, 0.9, 4.8, 0.85, 0.9, 0.9);
            k.box('neon', '#35d6f0', 1.7, 0.05, 1.3, 0, 1.6, -8).box('solid', cream, 2, 0.08, 1.6, 0, 1.52, -8); both(q => { k.box('solid', white, 0.45, 0.14, 0.9, q * 1.5, 1.56, -7.9).box('solid', '#c8452f', 0.4, 0.1, 0.8, q * 1.25, 2.87, -5.5); }); rail(k, 1.9, 2.72, -7, -4.8, 0.26, gold); rail(k, 1.6, 3.77, -5.8, -3.5, 0.26, gold);
            k.cyl('solid', '#2a4a52', 1.0, 1.0, 0.05, 0, 1.68, 7.5, 22).cyl('solid', gold, 0.85, 0.85, 0.06, 0, 1.68, 7.5, 22).cyl('solid', '#2a4a52', 0.76, 0.76, 0.07, 0, 1.68, 7.5, 22).box('solid', white, 0.1, 0.08, 0.7, -0.22, 1.68, 7.5).box('solid', white, 0.1, 0.08, 0.7, 0.22, 1.68, 7.5).box('solid', white, 0.4, 0.08, 0.1, 0, 1.68, 7.5);
            k.add('solid', '#234b4a', new k.T.CylinderGeometry(0.16, 0.4, 1.5, 4), 0, 6.3, -0.9, -0.2, 0, 0); k.box('solid', '#234b4a', 1.8, 0.1, 0.3, 0, 6.3, -1).box('solid', '#234b4a', 1.1, 0.08, 0.24, 0, 6.8, -1.1); both(q => k.ball('solid', white, 0.27, q * 0.75, 6.62, -1).ball('solid', white, 0.17, q * 0.42, 7.02, -1.1)); k.box('solid', off, 0.9, 0.08, 0.12, 0, 6.1, -0.45).ball('neon', '#ff5a4d', 0.08, 0, 7.2, -1.1);
            word(k, 'lit', [['JIRSTAN', '#ffe9b8']], 0.4, 0.62, 0.68, (z, y) => h.X(z, y));
        }
    };

    // --- Trup letadla: řezy [z, půlka šířky, vršek, spodek]. e < 1 hranatější průřez ---
    class Tube {
        constructor(k, cuts, e = 1) { this.k = k; this.c = cuts; this.e = e; this.z0 = cuts[0][0]; this.z1 = cuts[cuts.length - 1][0]; }
        at(z) {
            const c = this.c; let i = 0; while (i < c.length - 2 && c[i + 1][0] < z) i++; const a = c[Math.max(0, i - 1)], b = c[i], d = c[i + 1], f = c[Math.min(c.length - 1, i + 2)], t = clamp((z - b[0]) / (d[0] - b[0])), h = d[0] - b[0];
            return [1, 2, 3].map(n => { const s = (d[n] - b[n]) / h, sl = (p, q, r) => { const m0 = q[0] - p[0] ? (q[n] - p[n]) / (q[0] - p[0]) : 0, m1 = r[0] - q[0] ? (r[n] - q[n]) / (r[0] - q[0]) : 0; return m0 * m1 <= 0 ? 0 : 2 * m0 * m1 / (m0 + m1); }, m0 = i ? sl(a, b, d) : s, m1 = i < c.length - 2 ? sl(b, d, f) : s, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b[n] + (t3 - 2 * t2 + t) * h * m0 + (3 * t2 - 2 * t3) * d[n] + (t3 - t2) * h * m1; });
        }
        // a: 0 bok, 90 hřbet, −90 břicho (pravá strana)
        p(z, a, q, out = 0) { const [w, t, b] = this.at(z), r = a * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), f = v => Math.sign(v) * Math.pow(Math.abs(v), this.e); return [q * (w + out) * Math.max(0, f(c)), (t + b) / 2 + ((t - b) / 2 + out) * f(s), z]; }
        X(z, y) { const [w, t, b] = this.at(z), s = Math.min(1, Math.abs((y - (t + b) / 2) / ((t - b) / 2))); return w * Math.pow(Math.max(0, 1 - Math.pow(s, 2 / this.e)), this.e / 2); }
        // Kus pláště. a0 a a1 můžou být funkce z
        skin(kind, color, z0, z1, a0, a1, out = 0, nz = 0, na = 0) {
            const A = typeof a0 === 'function' ? a0 : () => a0, B = typeof a1 === 'function' ? a1 : () => a1, n = nz || Math.max(2, Math.round((z1 - z0) / 0.5)), m = na || Math.max(1, Math.round(Math.abs(B(z0) - A(z0)) / 18));
            both(q => grid(this.k, kind, color, (z, v) => this.p(z, A(z) + (B(z) - A(z)) * v, q, out), steps(z0, z1, n), steps(0, 1, m), q > 0)); return this;
        }
        body(top, belly, split = -30) {
            const c = this.c, zs = []; for (let i = 0; i < c.length - 1; i++) zs.push(...steps(c[i][0], c[i + 1][0], Math.max(2, Math.min(5, Math.round((c[i + 1][0] - c[i][0]) / 0.4)))).slice(0, -1)); zs.push(this.z1);
            for (const [col, a, b, m] of [[belly, -90, split, 4], [top, split, 90, 8]]) both(q => grid(this.k, 'solid', col, (z, v) => this.p(z, v, q), zs, steps(a, b, m), q > 0)); return this;
        }
        windows(z0, z1, step, a, size = 0.16) { for (let z = z0; z <= z1; z += step) this.skin('glass', win, z, z + size, a, a + 11, 0.012, 1, 1); return this; }
    }
    // Křídlo mezi dvěma řezy [x, y, náběžná hrana z, hloubka, tloušťka]. up = svislá plocha (kýl)
    const FOIL = [[0, 0], [0.05, 0.55], [0.28, 1], [0.65, 0.65], [1, 0.03], [0.65, -0.4], [0.28, -0.6], [0.05, -0.4]];
    function foil(k, color, a, b, up = false, mirror = true) {
        const run = q => { const P = s => FOIL.map(([f, t]) => up ? [s[0] * q + t * s[4], s[1], s[2] - f * s[3]] : [q * s[0], s[1] + t * s[4], s[2] - f * s[3]]), A = P(a), B = P(b), pos = [], idx = [], mid = [0, 1, 2].map(i => (A[0][i] + A[4][i] + B[0][i] + B[4][i]) / 4), tri = (x, y, z) => { const e = y.map((v, i) => v - x[i]), g = z.map((v, i) => v - x[i]), n = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]], flip = n.reduce((t, v, i) => t + v * ((x[i] + y[i] + z[i]) / 3 - mid[i]), 0) < 0, o = pos.length / 3; pos.push(...x, ...(flip ? z : y), ...(flip ? y : z)); idx.push(o, o + 1, o + 2); };
            for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; tri(A[i], B[j], B[i]); tri(A[i], A[j], B[j]); } for (let i = 1; i < 7; i++) { tri(B[0], B[i], B[i + 1]); tri(A[0], A[i + 1], A[i]); } mesh(k, 'solid', color, pos, idx); };
        if (mirror) both(run); else run(1);
    }
    // Kresba na kýlu: obrys [z, y] z obou stran
    function plate(k, color, pts, x, th = 0.17) { const g = new k.T.ExtrudeGeometry(new k.T.Shape(pts.map(p => new k.T.Vector2(p[0], p[1]))), { depth: th, bevelEnabled: false }); g.rotateY(-Math.PI / 2); k.add('solid', color, g, x + th / 2, 0, 0); }
    // Proudový motor s pylonem, z = střed gondoly
    function engine(k, x, y, z, r, len, color, ring = chrome, py = 0.4) {
        both(q => {
            const lathe = (kind, col, pts) => { const g = new k.T.LatheGeometry(pts.map(p => new k.T.Vector2(p[0] * r, p[1] * len)), 16); g.rotateX(Math.PI / 2); k.add(kind, col, g, q * x, y, z); };
            lathe('solid', color, [[0.62, -0.5], [0.86, -0.25], [1, 0.1], [1, 0.38]]); lathe('solid', ring, [[1, 0.38], [0.97, 0.47], [0.9, 0.5], [0.8, 0.46], [0.78, 0.3]]); k.tube('solid', dark, r * 0.8, 0.04, q * x, y, z + len * 0.3, 'z', 16);
            for (let i = 0; i < 8; i++) k.add('solid', '#4a5368', new k.T.BoxGeometry(r * 0.1, r * 1.45, 0.02), q * x, y, z + len * 0.3 + 0.03, 0, 0, i * Math.PI / 8); k.add('solid', white, new k.T.ConeGeometry(r * 0.24, r * 0.5, 10), q * x, y, z + len * 0.3 + r * 0.25, Math.PI / 2);
            k.tube('solid', '#59627a', r * 0.52, len * 0.3, q * x, y, z - len * 0.55, 'z', 12).add('solid', dark, new k.T.ConeGeometry(r * 0.36, len * 0.35, 10), q * x, y, z - len * 0.8, -Math.PI / 2); k.box('solid', color, 0.14, py, len * 0.8, q * x, y + r * 0.75, z - len * 0.25);
        });
    }
    // Podvozek: x může být 0, kola [z…]
    function gear(k, x, y, zs, r, w, twin = 0.17) { const one = q => { for (const z of zs) { for (const s of twin ? [-1, 1] : [0]) k.tube('solid', coal, r, w, q * x + s * twin, r, z, 'x', 12).tube('solid', steel, r * 0.5, w + 0.02, q * x + s * twin, r, z, 'x', 8); } const c = (zs[0] + zs[zs.length - 1]) / 2; k.box('solid', off, 0.14, y - r, 0.16, q * x, r, c); if (zs.length > 1) k.box('solid', steel, 0.1, 0.1, Math.abs(zs[0] - zs[zs.length - 1]), q * x, r - 0.05, c); }; if (x) both(one); else one(1); }
    // Světla na koncích křídel, ocas, maják
    function lights(k, x, y, z, ty, tz, top) { k.box('neon', '#e0303f', 0.12, 0.1, 0.18, x, y, z).box('neon', '#2fd46a', 0.12, 0.1, 0.18, -x, y, z).box('lit', '#ffffff', 0.1, 0.1, 0.12, 0, ty, tz).ball('neon', '#ff5a4d', 0.08, 0, top, 0.5); }
    const LINER = { a330: [[-8.6, 0.1, 3.0, 2.78], [-7.4, 0.36, 3.12, 2.28], [-5.6, 0.72, 3.14, 1.66], [-3.4, 0.93, 3.14, 1.27], [-1.5, 0.95, 3.14, 1.24], [5.2, 0.95, 3.14, 1.24], [6.2, 0.86, 3.0, 1.32], [6.95, 0.64, 2.68, 1.5], [7.4, 0.38, 2.32, 1.72], [7.6, 0.05, 2.03, 1.97]],
        b747: [[-8.6, 0.1, 3.12, 2.88], [-7.4, 0.4, 3.24, 2.34], [-5.6, 0.8, 3.26, 1.7], [-3.4, 1.0, 3.26, 1.28], [-0.6, 1.02, 3.28, 1.24], [1.6, 1.02, 3.72, 1.24], [5.4, 1.0, 3.8, 1.24], [6.3, 0.88, 3.46, 1.34], [7.0, 0.64, 2.82, 1.52], [7.42, 0.36, 2.36, 1.74], [7.6, 0.05, 2.07, 1.99]] };

    const PLANES = {
        cessna(k) {
            const f = new Tube(k, [[-6.6, 0.12, 2.75, 2.42], [-4.6, 0.36, 2.86, 1.96], [-2.4, 0.72, 3.05, 1.4], [0.2, 0.84, 3.2, 1.28], [2.4, 0.84, 3.2, 1.28], [3.3, 0.8, 2.98, 1.3], [4.3, 0.7, 2.45, 1.32], [5.6, 0.6, 2.32, 1.38], [6.5, 0.46, 2.22, 1.5], [6.75, 0.34, 2.12, 1.6]], 0.72).body(white, navy, -28);
            const wave = z => -26 + 30 * Math.pow(clamp((1 - z) / 6), 1.5); f.skin('solid', '#c9a24a', -6, 6.5, z => wave(z), z => wave(z) + 7, 0.014).skin('solid', navy, -6, 1, -30, z => wave(z), 0.01);
            f.skin('glass', win, 3.0, 4.15, 20, 84, 0.02, 5, 4).skin('glass', win, 2.0, 2.85, 14, 46, 0.02, 2, 2); for (const z of [-1.9, -0.95, 0, 0.95]) f.skin('glass', win, z, z + 0.6, 16, 46, 0.02, 1, 2);
            f.skin('solid', '#c3cad9', -2.5, -2.46, -20, 48, 0.02, 1, 4).skin('solid', '#c3cad9', -0.42, -0.38, -20, 48, 0.02, 1, 4); // nákladní dveře
            soft(k, 'solid', navy, 1.25, 0.62, 5.4, 0.25, 0, 1.12, 0.6); k.box('solid', '#152563', 1.27, 0.04, 5.0, 0, 1.12, 0.6);
            // Vrtule, kužel, výfuk
            k.tube('solid', coal, 0.3, 0.2, 0, 1.86, 6.8, 'z', 14).add('solid', chrome, new k.T.ConeGeometry(0.3, 0.75, 14), 0, 1.86, 7.22, Math.PI / 2); for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3 + 0.5; k.add('solid', '#3a4152', new k.T.BoxGeometry(0.24, 1.45, 0.06), Math.sin(-a) * 0.8, 1.86 + Math.cos(a) * 0.8, 7.0, 0, 0, a).add('solid', gold, new k.T.BoxGeometry(0.24, 0.16, 0.07), Math.sin(-a) * 1.45, 1.86 + Math.cos(a) * 1.45, 7.0, 0, 0, a); } both(q => k.tube('solid', steel, 0.12, 0.7, q * 0.62, 1.55, 5.7, 'z', 8).box('solid', coal, 0.05, 0.26, 0.5, q * 0.56, 1.6, 6.3));
            foil(k, white, [0, 3.2, 2.5, 2.3, 0.2], [3, 3.28, 2.5, 2.2, 0.17]); foil(k, white, [3, 3.28, 2.5, 2.2, 0.17], [5.9, 3.38, 2.22, 1.5, 0.12]); foil(k, navy, [5.9, 3.38, 2.3, 1.65, 0.16], [6.55, 3.42, 2.0, 1.15, 0.09]); both(q => { k.add('solid', white, new k.T.BoxGeometry(0.1, 2.85, 0.28), q * 1.95, 2.35, 1.4, 0, 0, -q * 0.93); k.box('solid', '#aeb7c9', 3.2, 0.03, 0.05, q * 4.2, 3.39, 0.75); });
            foil(k, navy, [0, 2.7, -4.6, 2.0, 0.09], [0, 5.3, -6.05, 1.0, 0.06], true, false); plate(k, '#c9a24a', [[-6.0, 3.6], [-5.25, 3.9], [-5.35, 4.1], [-6.15, 3.8]], 0, 0.2); foil(k, white, [0, 2.85, -5.2, 1.3, 0.08], [2.5, 2.85, -5.45, 0.9, 0.06]);
            both(q => { k.add('solid', off, new k.T.BoxGeometry(0.2, 1.3, 0.24), q * 1.0, 0.85, 1.0, 0, 0, q * 0.7); k.tube('solid', coal, 0.42, 0.3, q * 1.45, 0.42, 1.0, 'x', 14).tube('solid', steel, 0.2, 0.32, q * 1.45, 0.42, 1.0, 'x', 10); }); k.box('solid', chrome, 0.13, 1.1, 0.13, 0, 0.4, 5.3).tube('solid', coal, 0.36, 0.26, 0, 0.36, 5.3, 'x', 14).tube('solid', steel, 0.17, 0.28, 0, 0.36, 5.3, 'x', 10); lights(k, 6.55, 3.38, 1.6, 2.6, -6.65, 3.5); for (const z of [0.2, -1.6]) k.box('solid', off, 0.04, 0.4, 0.14, 0, 3.05, z);
            word(k, 'solid', [['JIRSTAN', sky]], 4.75, 1.72, 0.3, (z, y) => f.X(z, y), 0.03);
        },
        a330(k) {
            const f = new Tube(k, LINER.a330).body(white, off, -40), T = z => 20 + 70 * clamp((z + 8.2) / 3.2);
            f.skin('solid', navy, -8.55, -5.3, z => -90 + 180 * Math.pow(clamp((z + 7.9) / 2.6), 1.2), 90, 0.035, 18, 14);
            f.skin('glass', win, 6.35, 6.85, 32, 82, 0.015, 3, 4); f.skin('solid', '#c3cad9', 2.2, 2.25, -8, 52, 0.012, 1, 5).skin('solid', '#c3cad9', 4.2, 4.25, -8, 52, 0.012, 1, 5).skin('solid', '#c3cad9', 2.2, 4.25, -10, -7, 0.012, 3, 1); for (const z of [5.45, -4.7]) f.skin('solid', '#aeb7c9', z, z + 0.32, -4, 34, 0.012, 1, 3);
            foil(k, wingGrey, [0.5, 1.62, 2.7, 3.6, 0.24], [2.5, 1.76, 1.25, 2.3, 0.17]); foil(k, wingGrey, [2.5, 1.76, 1.25, 2.3, 0.17], [6.7, 2.1, -1.75, 0.8, 0.07]); foil(k, navy, [6.7, 2.1, -1.75, 0.8, 0.06], [7.0, 2.85, -2.35, 0.4, 0.03]); soft(k, 'solid', off, 1.8, 0.7, 4.4, 0.3, 0, 1.32, 0.7);
            engine(k, 2.75, 1.02, 1.55, 0.5, 1.7, white, chrome, 0.28); both(q => { for (const [x, z, y] of [[1.9, -0.9, 1.6], [3.7, -1.5, 1.74], [5, -1.95, 1.86]]) k.box('solid', off, 0.14, 0.16, 1, q * x, y - 0.08, z); });
            foil(k, navy, [0, 3.0, -5.3, 2.7, 0.12], [0, 5.65, -7.75, 1.05, 0.06], true, false); for (let i = 0; i < 3; i++) plate(k, ['#8fd0ff', sky, white][i], [[-7.75 - i * 0.12, 3.55 + i * 0.5], [-6.35 - i * 0.36, 3.95 + i * 0.5], [-6.5 - i * 0.36, 4.12 + i * 0.5], [-7.85 - i * 0.12, 3.75 + i * 0.5]], 0, 0.22 - i * 0.03); foil(k, wingGrey, [0.2, 2.85, -6.4, 1.6, 0.1], [2.7, 3.05, -7.9, 0.75, 0.05]);
            gear(k, 0, 1.5, [5.4], 0.27, 0.14, 0.14); gear(k, 0.95, 1.6, [0.35, -0.35], 0.33, 0.2, 0.18); lights(k, 6.75, 2.1, -2, 2.9, -8.6, 3.2); word(k, 'solid', [['JIRSTAN', sky]], 2.9, 2.16, 0.42, (z, y) => f.X(z, y)); word(k, 'solid', [['LOGISTIC', navy]], 2.9, 1.86, 0.2, (z, y) => f.X(z, y));
        },
        b747(k) {
            const f = new Tube(k, LINER.b747).body(white, off, -48); f.skin('solid', sky, -7.6, 7.2, z => -19 + 26 * Math.pow(clamp((-3 - z) / 5), 1.4), z => -13 + 26 * Math.pow(clamp((-3 - z) / 5), 1.4), 0.013, 30, 1).skin('solid', blue, -8.5, -6.1, z => -90 + 160 * clamp((z + 8) / 1.9), 90, 0.035, 16, 14);
            f.skin('glass', win, 5.92, 6.3, 46, 86, 0.016, 3, 3); for (const z of [3.9, 4.35, 4.8]) f.skin('glass', win, z, z + 0.2, 44, 53, 0.014, 1, 1); for (const z of [5.0, -4.6]) f.skin('solid', '#aeb7c9', z, z + 0.32, -10, 22, 0.012, 1, 3); f.skin('solid', '#c3cad9', 6.0, 6.03, -80, 40, 0.012, 1, 8); // zvedací příď
            foil(k, wingGrey, [0.5, 1.6, 2.9, 4.0, 0.26], [2.6, 1.76, 1.25, 2.4, 0.18]); foil(k, wingGrey, [2.6, 1.76, 1.25, 2.4, 0.18], [6.9, 2.15, -2.2, 0.75, 0.07]); foil(k, wingGrey, [6.9, 2.15, -2.2, 0.75, 0.06], [7.25, 2.24, -2.8, 0.25, 0.03]); soft(k, 'solid', off, 1.9, 0.72, 4.8, 0.3, 0, 1.33, 0.7);
            engine(k, 2.5, 1.02, 1.75, 0.44, 1.5, white, chrome, 0.28); engine(k, 4.55, 1.2, 0.05, 0.44, 1.5, white, chrome, 0.28); both(q => { for (const [x, z, y] of [[1.7, -1.1, 1.6], [3.5, -1.5, 1.76], [5.4, -2.2, 1.94]]) k.box('solid', off, 0.14, 0.16, 1, q * x, y - 0.08, z); });
            foil(k, blue, [0, 3.1, -5.2, 2.9, 0.12], [0, 5.65, -7.7, 1.15, 0.06], true, false); for (const [i, c] of [[0, '#8fd0ff'], [1, white], [2, '#8fd0ff']]) plate(k, c, [[-7.85, 3.7 + i * 0.42], [-6.75 - i * 0.12, 3.85 + i * 0.42], [-6.5 - i * 0.24, 4.2 + i * 0.42], [-7.1 - i * 0.1, 4.0 + i * 0.42]], 0, 0.22 - i * 0.03); foil(k, wingGrey, [0.2, 2.95, -6.3, 1.7, 0.1], [2.8, 3.15, -7.9, 0.75, 0.05]);
            gear(k, 0, 1.5, [5.3], 0.27, 0.14, 0.14); gear(k, 1.15, 1.6, [0.1, -0.55], 0.32, 0.18, 0.17); gear(k, 0.45, 1.5, [-0.75, -1.4], 0.32, 0.18, 0.17); lights(k, 6.95, 2.18, -2.5, 3.0, -8.6, 3.55); word(k, 'solid', [['JIRSTAN', sky]], 2.6, 2.6, 0.46, (z, y) => f.X(z, y)); word(k, 'solid', [['LOGISTIC', navy]], 2.6, 2.29, 0.2, (z, y) => f.X(z, y));
        },
        antonov(k) {
            const f = new Tube(k, [[-8.4, 0.12, 2.98, 2.72], [-7, 0.52, 3.12, 2.1], [-5.2, 0.95, 3.2, 1.25], [-3.4, 1.18, 3.22, 0.72], [-1.5, 1.22, 3.24, 0.62], [4.6, 1.22, 3.24, 0.62], [5.8, 1.12, 3.14, 0.7], [6.7, 0.86, 2.72, 0.92], [7.3, 0.5, 2.2, 1.22], [7.6, 0.06, 1.75, 1.62]], 0.9).body(white, '#aab4c8', -42);
            const b = z => -28 + 34 * Math.pow(clamp((-2 - z) / 6), 1.3) + 16 * clamp((z - 5.2) / 2); f.skin('solid', blue, -8, 7.0, z => b(z) - 12, b, 0.03, 44, 1).skin('solid', gold, -8, 7.0, b, z => b(z) + 12, 0.03, 44, 1);
            f.skin('glass', win, 6.1, 6.55, 48, 84, 0.018, 3, 3); for (const z of [5.35, -4.6]) f.skin('solid', '#aeb7c9', z, z + 0.32, 0, 26, 0.012, 1, 3); f.skin('solid', '#c3cad9', 5.62, 5.65, -88, 60, 0.02, 1, 9);
            soft(k, 'solid', white, 1.9, 0.5, 5, 0.22, 0, 3.2, 0.3); foil(k, wingGrey, [0.4, 3.24, 2.6, 3.7, 0.28], [2.9, 3.16, 1.1, 2.5, 0.2]); foil(k, wingGrey, [2.9, 3.16, 1.1, 2.5, 0.2], [7.3, 2.72, -1.75, 0.95, 0.09]);
            engine(k, 2.35, 2.42, 1.85, 0.4, 1.35, white, chrome, 0.42); engine(k, 3.95, 2.26, 0.75, 0.4, 1.35, white, chrome, 0.42); engine(k, 5.55, 2.1, -0.3, 0.4, 1.35, white, chrome, 0.42); both(q => { for (const [x, z, y] of [[1.7, -1.1, 3.02], [3.2, -1.35, 2.94], [4.8, -1.8, 2.8], [6.2, -2.3, 2.7]]) k.box('solid', off, 0.14, 0.16, 1, q * x, y - 0.1, z); });
            // Dvojitý ocas
            foil(k, wingGrey, [0.2, 3.05, -6.2, 1.9, 0.13], [3.3, 3.2, -6.95, 1.3, 0.1]); both(q => { foil(k, white, [q * 3.3, 2.5, -6.7, 1.7, 0.09], [q * 3.3, 5.1, -7.4, 1.1, 0.05], true, false); plate(k, blue, [[-8.38, 4.1], [-7.2, 4.1], [-7.26, 4.35], [-8.4, 4.35]], q * 3.3, 0.16); plate(k, gold, [[-8.4, 4.35], [-7.27, 4.35], [-7.33, 4.6], [-8.42, 4.6]], q * 3.3, 0.15); });
            for (const x of [0.28]) gear(k, x, 0.9, [5.1, 4.7], 0.2, 0.12, 0.09); both(q => { soft(k, 'solid', off, 0.5, 0.7, 4.4, 0.2, q * 1.15, 0.95, -0.4); for (let i = 0; i < 7; i++) { const z = 1.35 - i * 0.55; k.tube('solid', coal, 0.25, 0.4, q * 1.1, 0.25, z, 'x', 10).tube('solid', steel, 0.12, 0.42, q * 1.1, 0.25, z, 'x', 6).box('solid', off, 0.1, 0.5, 0.12, q * 1.1, 0.25, z); } }); lights(k, 7.35, 2.72, -2.1, 2.85, -8.42, 3.55);
            word(k, 'solid', [['JIRSTAN', sky]], 3.75, 2.24, 0.42, (z, y) => f.X(z, y)); word(k, 'solid', [['LOGISTIC', navy]], 3.75, 1.95, 0.18, (z, y) => f.X(z, y));
        }
    };

    const SHIP_KEY = { 'Pobřežní trajekt': 'ferry', 'Střední kontejnerová loď': 'container', 'Oceánský ropný tanker': 'tanker', 'Giga-Třída Jirstan Leviathan': 'leviathan' };
    const PLANE_KEY = { 'Cessna 208 Caravan': 'cessna', 'Airbus A330F': 'a330', 'Boeing 747-8 Freighter': 'b747', 'Antonov An-225 Mriya II': 'antonov' };
    // Vozí loď kontejnery, které překládá jeřáb? Neznámá loď ano, jako dřív.
    window.shipHasCans = model => !SHIP_KEY[model] || SHIP_KEY[model] === 'container';
    const ship = BASE_BUILD.ship, plane = BASE_BUILD.plane;
    BASE_BUILD.ship = function (k, i, bare, model) { const f = SHIPS[SHIP_KEY[model]]; return f ? f(k, bare) : ship.call(this, k, i, bare); };
    BASE_BUILD.plane = function (k, i, model) { const f = PLANES[PLANE_KEY[model]]; return f ? f(k) : plane.call(this, k, i); };
})();
