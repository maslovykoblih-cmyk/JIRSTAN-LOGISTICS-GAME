// ============================================================
// MYČKA JIRSTAN ZVENKU: budova ve třech velikostech, fronta na tři auta a vybavení ke koupi
// Používá ji mycka3d.js jako pohled look('venku'). Auta stojí podél myčky, vybrané zajede do vrat.
// Domek pro základnu je zvlášť v mycka-domek3d.js.
// Načíst před mycka3d.js.
// ============================================================

const MYCKA_VYBAVENI = { svetla: 'Světla', vysavace: 'Vysavače', kavovar: 'Kávovar', radio: 'Rádio' };
const MYCKA_VELIKOSTI = { 1: 'Jedno stání', 2: 'Portál', 3: 'Velká linka' };

function postavVenek(T, c) {
    const { make, soft, text, M, C } = c, V3 = T.Vector3, PI = Math.PI, GX = -9, PRUH = 6.3, CELO = -4.4, big = new T.Group(); big.visible = false; c.scene.add(big);
    const A = { aqua: '#12b5dc', pink: '#ff4f9f', yellow: '#ffc21a', dlazba: '#39b9e0' };
    let velikost = 2, on = false, dum = null, vyb = {}, doplnky = {}, rada = [], jede = null, lidi = [], noty = [], postaveno = false, barva = null, kartace = [];

    const uklid = g => g.traverse(q => { if (q.geometry) q.geometry.dispose(); if (q.material && !Object.values(M).includes(q.material) && !q.material.map) q.material.dispose(); });

    // --- Auta ve frontě: každé má svou sadu laku, stín vrhá jednoduchý obrys ---
    const plna = () => { const t = new T.Data3DTexture(new Uint8Array([255, 0, 0, 0]), 1, 1, 1); t.format = T.RGBAFormat; t.needsUpdate = true; return t; }, mapa = plna(), stinMat = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    const sady = []; const sada = () => { let s = sady.find(q => q.volna); if (!s) { const U = { uMask: { value: mapa }, uMin: { value: new V3() }, uSize: { value: new V3(1, 1, 1) }, uDirt: { value: 0.85 }, uKind: { value: 0 }, uFoam: { value: new T.Color('#ffffff') }, uSweep: { value: -99 }, uFlek: { value: 0 }, uT: c.uT }; s = { U, mats: c.lak(U), volna: true }; sady.push(s); } s.volna = false; return s; };
    function postavAuto(z) { // z = zadání jako pro car(); návěs se ukáže až v lince
        const s = sada(), v = { ...z.v, trailer: '' }, k = new BaseKit(T), rig = c.auto(k, v), geo = k.geometry(), g = new T.Group(), telo = c.meshes(geo, s.mats), box = new T.Box3(), mid = (rig.front + rig.rear) / 2, d = rig.front - rig.rear; for (const n in geo) { geo[n].computeBoundingBox(); box.union(geo[n].boundingBox); }
        telo.traverse(q => { q.castShadow = q.receiveShadow = false; }); c.polep(telo, { ...z, v }, v, s.mats.solid); telo.traverse(q => { q.receiveShadow = false; }); telo.position.z = -mid; g.add(telo); box.expandByScalar(0.08); s.U.uMin.value.copy(box.min); s.U.uSize.value.copy(box.max).sub(box.min); s.U.uDirt.value = z.dirt === undefined ? 0.85 : z.dirt; s.U.uKind.value = Math.max(0, MYCKA_SPINA.indexOf(z.spina || 'blato'));
        const n = 18, h = new Float32Array(n), w = new Float32Array(n), l = box.max.z - box.min.z; for (const m in geo) { const p = geo[m].attributes.position.array; for (let i = 0; i < p.length; i += 9) { const za = Math.min(p[i + 2], p[i + 5], p[i + 8]), zb = Math.max(p[i + 2], p[i + 5], p[i + 8]), y = Math.max(p[i + 1], p[i + 4], p[i + 7]), x = Math.max(Math.abs(p[i]), Math.abs(p[i + 3]), Math.abs(p[i + 6])); for (let j = Math.max(0, Math.floor((za - box.min.z) / l * n)); j <= Math.min(n - 1, Math.floor((zb - box.min.z) / l * n)); j++) { if (y > h[j]) h[j] = y; if (x > w[j]) w[j] = x; } } }
        const q = new BaseKit(T); for (let j = 0; j < n; j++) if (h[j] > 0.2) q.box('solid', '#000000', w[j] * 1.9, h[j] - 0.25, l / n + 0.01, 0, 0.2, box.min.z + (j + 0.5) * l / n - mid); const st = new T.Mesh(q.geometry().solid, stinMat); st.castShadow = true; g.add(st); big.add(g); c.stin(2);
        return { g, telo, s, z, d, vyska: box.max.y, x: 0 };
    }
    function zahod(a) { big.remove(a.g); a.g.traverse(q => { if (q.geometry) q.geometry.dispose(); if (q.isLabel) { q.material.map.dispose(); q.material.dispose(); } }); a.s.volna = true; }
    const mista = () => { let x = CELO; rada.forEach(a => { a.cil = x + a.d / 2; x += a.d + 2.1; }); }, postav = a => { a.g.position.set(a.x, 0, PRUH); a.g.rotation.y = -PI / 2; };

    // --- Okolí: trávník, silnice, chodník, záhony, domky městečka ---
    function postavOkoli() {
        const strom = (k, x, z, s = 1, j) => { k.cyl('solid', '#8a5f3c', 0.16 * s, 0.25 * s, 1.9 * s, x, 0, z, 7); for (const [b, h, e, q] of [[0, 2.7, 0, 1.45], [0.8, 2.2, 0.4, 1.0], [-0.8, 2.4, -0.3, 1.05]]) k.ball('solid', j ? (q > 1.2 ? '#ff9f2e' : '#ffc04a') : q > 1.2 ? '#2f9e4c' : '#55bf5c', q * s, x + b * s, h * s, z + e * s); };
        const kvetiny = (k, x, z, w, d, n) => { soft(k, 'solid', '#c9d6e4', w, 0.22, d, 0.05, x, 0.11, z); k.box('solid', '#6b4a32', w - 0.2, 0.04, d - 0.2, x, 0.21, z); for (let i = 0; i < n; i++) { const a = x - w / 2 + 0.3 + (i * 0.618 % 1) * (w - 0.6), b = z - d / 2 + 0.25 + (i * 0.382 % 1) * (d - 0.5); k.add('solid', '#2f9e4c', new T.IcosahedronGeometry(0.19, 0), a, 0.32, b).add('solid', [A.pink, A.yellow, '#ffffff', '#ff7a1c'][i % 4], new T.IcosahedronGeometry(0.13, 0), a, 0.5, b); } };
        make(k => {
            k.box('solid', '#62bd5a', 320, 0.1, 220, 0, -0.16, -20); for (let i = 0; i < 9; i++) k.box('solid', '#73cb66', 5, 0.02, 130, -58 + i * 14, -0.06, -50);
            k.box('solid', '#65748a', 320, 0.06, 9.4, 0, -0.06, 19.5); for (let i = -14; i < 15; i++) k.box('solid', '#f2f6fb', 2.4, 0.02, 0.16, i * 5, 0.01, 19.5); // silnice do městečka
            k.box('solid', '#8190a6', 46, 0.08, 14.9, 5, -0.05, 7.05).box('solid', '#8190a6', 7, 0.08, 6, 22.5, -0.06, 14).box('solid', '#8190a6', 7, 0.08, 6, -13.5, -0.06, 14); // dvůr myčky a sjezdy
            for (const z of [3.9, 8.7]) k.box('solid', A.yellow, 29.5, 0.02, 0.13, 9.9, 0.032, z); for (let i = 0; i < 9; i++) k.box('solid', '#ffffff', 1.2, 0.02, 0.12, -2 + i * 3, 0.032, 11.6);
            for (const x of [-5, 6.2, 17]) { const g = new T.Shape(); g.moveTo(-0.9, 0); g.lineTo(0, 0.75); g.lineTo(0, 0.28); g.lineTo(0.95, 0.28); g.lineTo(0.95, -0.28); g.lineTo(0, -0.28); g.lineTo(0, -0.75); k.add('solid', '#ffffff', new T.ShapeGeometry(g), x, 0.036, 10.2, -PI / 2); }
            k.box('solid', '#dfe7f0', 31, 0.14, 2.1, 12, -0.02, 2.0); for (let i = 0; i < 15; i++) k.box('solid', '#c3d0de', 0.05, 0.145, 2.1, -2.5 + i * 2.07, -0.02, 2.0); // chodník před čekárnou
            kvetiny(k, 24, 5.6, 2.2, 6.4, 16); kvetiny(k, -17.2, 4.6, 1.8, 7, 15); kvetiny(k, 8.2, 14.0, 17, 1.3, 30);
            for (const [x, z, s, j] of [[-20, -3, 1.5], [-22, -12, 1.8, 1], [-19, -21, 1.6], [26, -5, 1.5, 1], [24, -14, 1.8], [30, 2, 1.3], [12, -16, 1.6], [5, -21, 1.9, 1], [18, -22, 1.5], [-25, 2, 1.3]]) strom(k, x, z, s, j);
            for (let i = 0; i < 24; i++) { const x = -78 + i * 6.8 + (i * 7 % 3), z = -46 - (i * 5 % 4) * 4, h = 4 + (i * 3 % 4) * 1.1; k.box('solid', ['#ffd88a', '#ff9f8a', '#9fdcf5', '#fff1d6', '#b6e59a'][i % 5], 5, h, 5, x, 0, z).add('solid', ['#e2503a', '#d9622b', '#3f6fb8'][i % 3], new T.ConeGeometry(4.1, 2.6, 4).rotateY(PI / 4), x, h + 1.3, z).box('solid', '#4f7fb0', 0.9, 1.1, 0.1, x - 1.2, h * 0.5, z + 2.52).box('solid', '#4f7fb0', 0.9, 1.1, 0.1, x + 1.2, h * 0.5, z + 2.52); } // Jirstanov v dálce
            for (const [x, z, r, h] of [[-60, -95, 42, 13], [10, -105, 58, 17], [75, -92, 44, 12]]) { const g = new T.SphereGeometry(r, 18, 8, 0, 2 * PI, 0, PI / 2); g.scale(1, h / r, 0.6); k.add('solid', '#5aa95f', g, x, -1, z); }
            // totem s cenou u silnice
            soft(k, 'gloss', C.navy, 2.3, 5.6, 0.42, 0.18, -20.2, 2.9, 11.5).box('gloss', C.orange, 2.34, 0.2, 0.46, -20.2, 4.2, 11.5); k.tube('gloss', A.aqua, 0.72, 0.5, -20.2, 5.0, 11.5, 'z', 24); { const s = new T.Shape(); s.moveTo(0, 0.5); s.bezierCurveTo(0.5, -0.1, 0.4, -0.45, 0, -0.45); s.bezierCurveTo(-0.4, -0.45, -0.5, -0.1, 0, 0.5); k.add('solid', '#ffffff', new T.ShapeGeometry(s, 8), -20.2, 5.0, 11.77); }
        }, big);
        const cedule = (s, w, h, x, y, z, bg = '', fg = '#ffffff') => { const m = text(s, w, h, bg, fg, 0.8); m.position.set(x, y, z); big.add(m); }; cedule('MYČKA', 1.9, 0.56, -20.2, 3.72, 11.73); cedule('JIRSTAN', 1.9, 0.5, -20.2, 3.16, 11.73, '', A.yellow); cedule('OTEVŘENO', 1.7, 0.36, -20.2, 2.2, 11.73, '', '#8ff0c0');
    }

    // --- Budova: 1 jedno stání pod stříškou, 2 hala s portálem, 3 velká linka ---
    const nula = -0.02;
    function cekarna(k, x0, w, h, hl) { // prosklená čekárna vpravo od haly
        const x = x0 + w / 2, z = -hl / 2 - 0.6; k.box('solid', '#f7fafd', w, h, hl, x, 0, z).box('solid', C.navy, w + 0.06, 0.5, hl + 0.06, x, 0, z).box('gloss', C.orange, w + 0.5, 0.34, hl + 0.7, x, h, z).box('solid', '#ffffff', w + 0.2, 0.12, hl + 0.4, x, h + 0.34, z);
        const f = -0.6, n = Math.max(1, Math.round((w - 1.9) / 1.8)), s = (w - 2.0) / n; for (let i = 0; i < n; i++) { const q = x0 + 0.3 + s * (i + 0.5); k.box('solid', '#ffffff', s - 0.06, h - 1.0, 0.1, q, 0.62, f).box('solid', '#ffdf9e', s - 0.24, h - 1.18, 0.04, q, 0.71, f + 0.06).box('solid', '#f2b36b', s - 0.24, 0.5, 0.05, q, 0.71, f + 0.065); k.box('solid', [A.aqua, A.pink, A.yellow][i % 3], 0.44, 0.5, 0.06, q - 0.2, 0.95, f + 0.08).ball('solid', ['#6b4023', '#e2a13a', '#2b2530'][i % 3], 0.17, q - 0.2, 1.62, f + 0.1); } // za sklem sedí zákazníci
        soft(k, 'gloss', C.navy, 3.3, 0.78, 0.2, 0.12, x, h + 0.82, -0.14);
        const d = x0 + w - 0.9; k.box('gloss', C.blue, 1.3, 2.45, 0.14, d, 0.06, f).box('solid', '#bfe9fb', 0.98, 1.9, 0.06, d, 0.42, f + 0.07).box('metal', '#e9eef6', 0.06, 0.6, 0.1, d - 0.5, 1.05, f + 0.1); for (let i = 0; i < Math.round(w / 0.5); i++) { const g = new T.BoxGeometry(0.5, 0.06, 1.0); g.rotateX(0.42); k.add('solid', i % 2 ? '#ffffff' : A.aqua, g, x0 + 0.25 + i * 0.5, h - 0.24, 0.0); } // markýza
    }
    function bublinky(k, x0, x1, y, z, n, r = 0.3) { for (let i = 0; i < n; i++) { const s = Math.sin(i * 12.9) * 0.5 + 0.5; k.add('gloss', ['#ffffff', '#ffc9e2', '#c4efff', '#fff0ae'][i % 4], new T.IcosahedronGeometry(r * (0.6 + s * 0.65), 2), x0 + (x1 - x0) * i / (n - 1), y + s * r * 0.5, z + Math.cos(i * 2.1) * r * 0.6); } }
    function valec(k, r, h, x, y, z) { for (let i = 0; i < 6; i++) k.cyl('solid', i % 2 ? '#ffffff' : C.blue, r, r, h / 6, x, y + i * h / 6, z, 16); }
    function postavDum(v) {
        if (dum) { big.remove(dum); uklid(dum); } dum = new T.Group(); big.add(dum); kartace = []; const S = v === 1 ? { w: 3.3, h: 4.5, l: 9 } : v === 2 ? { w: 5.6, h: 5.7, l: 14 } : { w: 5.9, h: 6.7, l: 24 }, { w, h, l } = S, z0 = -l, DW = 4.5, DH = 4.75, cedule = (s, a, b, x, y, z, fg = '#ffffff', ry = 0) => { const m = text(s, a, b, '', fg, 0.86); m.position.set(x, y, z); m.rotation.y = ry; dum.add(m); };
        make(k => { // vnitřek, kam je vidět vraty
            k.box('solid', '#1f7fb0', 2 * w - 0.2, 0.05, l, GX, 0, z0 / 2).box('solid', '#1a3350', 0.6, 0.02, l - 0.6, GX, 0.05, z0 / 2); for (const s of [-1, 1]) k.box('solid', A.yellow, 0.12, 0.02, l - 1, GX + s * 1.75, 0.05, z0 / 2);
            if (v > 1) for (const s of [-1, 1]) { const x = GX + s * (w - 0.12); k.box('solid', A.dlazba, 0.24, h, l, x, 0, z0 / 2).box('solid', C.navy, 0.28, 0.9, l + 0.02, x, 0, z0 / 2).box('solid', C.orange, 0.29, 0.14, l + 0.03, x, 0.9, z0 / 2); for (let i = 0; i < l / 3 - 1; i++) { const z = -1.8 - i * 3; k.box('solid', '#ffffff', 0.06, 2.3, 2.3, x + s * 0.13, 1.7, z).box('glass', '#8fdcf8', 0.05, 2.1, 2.1, x + s * 0.155, 1.8, z); } }
        }, dum);
        make(k => {
            if (v === 1) { // přístřešek se zády z kachliček a otočným ramenem
                for (const s of [-1, 1]) { k.box('solid', A.dlazba, 0.22, 3.1, l - 1, GX + s * w, 0, z0 / 2).box('solid', C.navy, 0.26, 0.8, l - 0.98, GX + s * w, 0, z0 / 2).box('solid', C.orange, 0.27, 0.12, l - 0.97, GX + s * w, 0.8, z0 / 2).box('solid', '#ffffff', 0.27, 0.16, l - 0.97, GX + s * w, 2.5, z0 / 2); for (const z of [-0.5, z0 + 0.5]) k.cyl('gloss', '#ffffff', 0.14, 0.14, h, GX + s * w, 0, z, 14).cyl('gloss', C.orange, 0.2, 0.22, 0.6, GX + s * w, 0, z, 14); }
                soft(k, 'gloss', C.blue, 2 * w + 1.4, 0.66, l + 0.8, 0.14, GX, h + 0.25, z0 / 2); k.box('gloss', A.yellow, 2 * w + 1.46, 0.12, l + 0.86, GX, h - 0.06, z0 / 2).box('solid', '#eaf7fd', 2 * w + 1, 0.05, l + 0.4, GX, h - 0.1, z0 / 2); soft(k, 'gloss', C.navy, 6.2, 1.15, 0.3, 0.16, GX, h + 1.0, 0.3); bublinky(k, GX - 2.9, GX + 2.9, h + 1.56, 0.3, 13, 0.24);
                k.cyl('metal', C.steel, 0.1, 0.1, 0.5, GX, h - 0.6, -3.6, 12).tube('gloss', C.orange, 0.06, 2.3, GX - 1.1, h - 0.62, -3.6, 'x', 10).cyl('solid', C.rubber, 0.035, 0.035, 2.3, GX - 2.2, h - 2.95, -3.6, 8); soft(k, 'gloss', C.orange, 0.5, 1.3, 1.1, 0.08, GX - w + 0.45, 0.72, -5.2); [A.pink, '#22a7ee', A.yellow].forEach((q, i) => k.cyl('gloss', q, 0.28, 0.28, 0.85, GX - w + 0.5, 0.05, -3.8 + i * 0.66, 16));
                cekarna(k, GX + w + 0.5, 4.2, 2.9, 4.6);
            } else {
                const top = v === 3 ? 1.0 : 0.8; for (const s of [-1, 1]) { // čelo: velká okna vedle vrat
                    const a = w - DW / 2, x = GX + s * (DW / 2 + a / 2); k.box('solid', '#f7fafd', a, h, 0.3, x, 0, 0).box('solid', C.navy, a + 0.04, 0.9, 0.36, x, 0, 0).box('solid', C.orange, a + 0.04, 0.14, 0.38, x, 0.9, 0); const ww = a - 0.9; k.box('solid', C.blue, ww + 0.16, h - 2.1, 0.34, x, 1.34, 0.01).box('glass', '#7fd4f6', ww, h - 2.26, 0.34, x, 1.42, 0.03); for (let i = 0; i < 5; i++) k.ball('solid', '#e4f8ff', 0.1 + i * 0.035, x - ww * 0.3 + (i * 0.37 % 1) * ww * 0.7, 1.9 + i * (h - 3.3) / 5, 0.19);
                    for (const z of [0, z0]) { k.box('gloss', '#ffffff', 0.24, DH, 0.5, GX + s * (DW / 2 + 0.06), 0, z); for (let i = 0; i < 6; i++) k.box('solid', i % 2 ? C.navy : C.orange, 0.27, 0.25, 0.53, GX + s * (DW / 2 + 0.06), i * 0.25, z); } k.box('solid', A.dlazba, a, h, 0.3, x, 0, z0); }
                for (const z of [0, z0]) k.box('solid', z ? A.dlazba : '#f7fafd', DW, h - DH, 0.3, GX, DH, z).box('metal', '#dbe4f0', DW, 0.5, 0.5, GX, DH - 0.46, z);
                soft(k, 'gloss', C.blue, 2 * w + 0.7, top, l + 0.9, 0.16, GX, h + top / 2, z0 / 2); k.box('gloss', A.yellow, 2 * w + 0.76, 0.16, l + 0.96, GX, h + 0.02, z0 / 2);
                cekarna(k, GX + w + 0.02, v === 3 ? 8.6 : 7, v === 3 ? 3.5 : 3.2, 6.6);
                if (v === 2) { soft(k, 'gloss', C.navy, 7.6, 1.4, 0.36, 0.2, GX, h + 1.15, 0.5); bublinky(k, GX - 3.6, GX + 3.6, h + 1.86, 0.5, 17, 0.27); for (const s of [-1, 1]) { k.box('gloss', '#ffffff', 0.5, 4.3, 0.9, GX + s * 2.05, 0.05, -4.4).box('gloss', A.yellow, 0.52, 0.12, 0.92, GX + s * 2.05, 1.3, -4.4); } soft(k, 'gloss', '#ffffff', 4.9, 0.75, 1.0, 0.14, GX, 4.4, -4.4); }
                else { // dva barevné oblouky před vraty, střecha se světlíky, věž s kartáčem
                    for (const [z, q, a] of [[1.3, A.pink, 0], [0.55, C.orange, 0.34]]) { const b = DW / 2 + 0.5 + a; for (const s of [-1, 1]) soft(k, 'gloss', q, 0.46, 5.2 + a, 0.6, 0.12, GX + s * b, 2.6 + a / 2, z); soft(k, 'gloss', q, 2 * b + 0.46, 0.66, 0.6, 0.2, GX, 5.25 + a, z); } bublinky(k, GX - 2.9, GX + 2.9, 5.66, 1.3, 15, 0.27);
                    soft(k, 'gloss', C.navy, 9.6, 1.7, 0.4, 0.24, GX, h + 1.55, 0.5); for (let i = 0; i < 6; i++) k.box('solid', '#ffffff', 2 * w - 2, 0.3, 2.4, GX, h + 1, -3 - i * 3.5).box('glass', '#8fdcf8', 2 * w - 2.3, 0.1, 2.1, GX, h + 1.28, -3 - i * 3.5);
                    k.box('gloss', '#ffffff', 2.5, 8.6, 2.5, GX - w - 1.2, 0, -1.6).box('gloss', C.orange, 2.56, 0.3, 2.56, GX - w - 1.2, 6.6, -1.6).box('solid', C.navy, 2.56, 0.9, 2.56, GX - w - 1.2, 0, -1.6).cyl('gloss', C.navy, 1.0, 1.0, 0.2, GX - w - 1.2, 8.6, -1.6, 24);
                    [['#1f6fe0', -5], [A.pink, -7.5], ['#18307a', -10.5], [A.aqua, -13.5]].forEach(([q, z]) => { for (const s of [-1, 1]) soft(k, 'gloss', q, 0.3, 4.4, 0.44, 0.08, GX + s * 2.45, 2.25, z); soft(k, 'gloss', q, 5.2, 0.6, 0.5, 0.14, GX, 4.6, z); }); }
            }
        }, dum);
        const kart = (x, y, z, r, hh) => { const g = make(k => { valec(k, r * 0.84, hh, 0, 0, 0); for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI; for (let j = 0; j < 6; j++) k.box('solid', j % 2 ? '#ffffff' : '#4aa0ff', r * 0.3, hh / 6 - 0.04, 0.06, Math.sin(a) * r * 0.9, j * hh / 6 + 0.02, Math.cos(a) * r * 0.9, a + PI / 2); } }, dum); g.position.set(x, y, z); kartace.push(g); };
        if (v === 2) for (const s of [-1, 1]) kart(GX + s * 1.5, 0.2, -4.4, 0.5, 3.5); if (v === 3) { kart(GX - w - 1.2, 8.8, -1.6, 0.85, 2.6); for (const s of [-1, 1]) kart(GX + s * 1.6, 0.2, -10.5, 0.5, 3.5); }
        if (v === 1) cedule('MYČKA JIRSTAN', 5.8, 0.85, GX, h + 0.97, 0.47); else if (v === 2) cedule('MYČKA JIRSTAN', 7.1, 1.05, GX, h + 1.12, 0.69); else { cedule('MYČKA JIRSTAN', 9, 1.3, GX, h + 1.52, 0.72); cedule('VELKÁ LINKA', 3.6, 0.5, GX, 5.26, 1.62); }
        cedule('ČEKÁRNA', 2.9, 0.56, v === 1 ? GX + w + 2.6 : GX + w + (v === 3 ? 4.3 : 3.5), (v === 1 ? 2.9 : v === 3 ? 3.5 : 3.2) + 0.84, -0.02); doplnkyPostav(); c.stin(3);
    }

    // --- Vybavení ke koupi ---
    function doplnkyPostav() {
        const pravo = velikost === 1 ? GX + 8 : GX + (velikost === 3 ? 14.6 : 12.7); for (const n in doplnky) { big.remove(doplnky[n]); uklid(doplnky[n]); } doplnky = {}; barva = null; const W = velikost === 1 ? 3.3 : velikost === 2 ? 5.6 : 5.9, H = velikost === 1 ? 4.5 : velikost === 2 ? 5.7 : 6.7, L = velikost === 1 ? 9 : velikost === 2 ? 14 : 24;
        const pridej = (n, f) => { const g = doplnky[n] = new T.Group(); g.visible = !!vyb[n]; big.add(g); f(g); return g; };
        pridej('svetla', g => { // trubice kolem vrat a po hraně střechy, barva se pomalu přelévá
            const k = new BaseKit(T), x = velikost === 1 ? W - 0.3 : velikost === 2 ? 2.55 : 3.42, y = velikost === 1 ? H - 0.35 : velikost === 2 ? 5.0 : 5.9, z = velikost === 1 ? 0.12 : velikost === 2 ? 0.34 : 0.92; for (const s of [-1, 1]) k.tube('neon', '#ffffff', 0.07, y - 0.3, GX + s * x, y / 2 + 0.15, z, 'y', 8).tube('neon', '#ffffff', 0.06, L + 0.6, GX + s * (W + (velikost === 1 ? 0.76 : 0.4)), H + 0.55, -L / 2, 'z', 8); k.tube('neon', '#ffffff', 0.07, 2 * x, GX, y, z, 'x', 8).tube('neon', '#ffffff', 0.06, 2 * W + 0.9, GX, H + (velikost === 1 ? 0.62 : 0.55), velikost === 1 ? 0.45 : 0.5, 'x', 8); for (let i = 0; i < 4; i++) k.box('neon', '#ffffff', 2 * Math.min(W, 4) - 1, 0.07, 0.12, GX, (velikost === 1 ? H - 0.14 : 4.5), -1.6 - i * 2); barva = new T.MeshBasicMaterial({ color: '#ff8fce', toneMapped: false }); g.add(new T.Mesh(k.geometry().neon, barva));
            const t = c.zar, m = new T.Mesh(new T.PlaneGeometry(9, 7), new T.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.5, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); m.rotation.x = -PI / 2; m.position.set(GX, 0.07, 1.6); g.add(m); g.userData.zar = m.material; });
        pridej('vysavace', g => make(k => { // dva vysavače pod barevnými stříškami
            for (let i = 0; i < 2; i++) { const x = Math.max(pravo + 3.4, 6.5) + i * 5.4, q = i ? A.pink : C.orange; soft(k, 'solid', '#b9c8d8', 4.2, 0.16, 4.6, 0.06, x, 0.02, -1.9); soft(k, 'gloss', q, 1.0, 2.1, 0.8, 0.16, x - 1.25, 1.15, -3); k.box('solid', C.dark, 0.66, 0.42, 0.05, x - 1.25, 1.5, -2.59).tube('metal', '#e9eef6', 0.16, 0.06, x - 1.25, 1.1, -2.58, 'z', 16).box('gloss', '#ffffff', 1.02, 0.14, 0.82, x - 1.25, 0.62, -3).cyl('gloss', '#ffffff', 0.09, 0.09, 3.6, x + 1.4, 0, -3, 12).cyl('gloss', '#ffffff', 0.09, 0.09, 3.6, x - 1.75, 0, -3.2, 12); const st = new T.BoxGeometry(4, 0.16, 3.2); st.rotateX(0.14); k.add('gloss', q, st, x - 0.15, 3.65, -2.3); for (let j = 0; j < 4; j++) { const p = new T.BoxGeometry(0.5, 0.17, 3.22); p.rotateX(0.14); k.add('gloss', '#ffffff', p, x - 1.65 + j, 3.655, -2.3); }
                const h = new T.CatmullRomCurve3([[x - 1.25, 2.2, -3], [x - 1.0, 3.0, -2.5], [x + 0.1, 2.7, -1.6], [x + 0.7, 1.3, -1.1], [x + 0.9, 0.7, -0.9]].map(a => new V3(...a))); k.add('solid', C.rubber, new T.TubeGeometry(h, 18, 0.07, 7), 0, 0, 0).tube('gloss', q, 0.08, 0.7, x + 0.98, 0.62, -0.8, 'y', 10); }
        }, g));
        pridej('kavovar', g => make(k => { // stolky se slunečníky a pojízdný kávový bar
            const x = pravo - (velikost === 1 ? 0.6 : 2.6), z = 1.1; soft(k, 'gloss', A.aqua, 1.9, 0.95, 0.8, 0.1, x, 0.58, z); k.box('solid', C.wood, 2.1, 0.08, 1.0, x, 1.06, z); soft(k, 'gloss', '#d92f45', 0.72, 0.62, 0.52, 0.07, x - 0.45, 1.46, z); k.box('metal', '#e9eef6', 0.6, 0.06, 0.5, x - 0.45, 1.3, z + 0.14).cyl('metal', '#e9eef6', 0.1, 0.1, 0.14, x - 0.6, 1.77, z, 12).box('solid', C.dark, 0.5, 0.14, 0.03, x - 0.45, 1.58, z + 0.27); for (let i = 0; i < 4; i++) k.cyl('gloss', ['#ffffff', A.yellow, A.pink, '#ffffff'][i], 0.075, 0.055, 0.13, x + 0.15 + i * 0.2, 1.14, z + (i % 2) * 0.16, 12); for (const s of [-1, 1]) k.cyl('gloss', '#ffffff', 0.035, 0.035, 1.5, x + s * 0.95, 1.1, z - 0.36, 8); for (let i = 0; i < 8; i++) { const q = new T.BoxGeometry(0.29, 0.06, 1.3); q.rotateX(0.25); k.add('solid', i % 2 ? '#ffffff' : C.orange, q, x - 1.01 + i * 0.29, 2.62, z); }
            if (velikost > 1) { const a = x - 3.4; k.cyl('gloss', '#ffffff', 0.55, 0.55, 0.06, a, 0.82, z, 22).cyl('metal', C.steel, 0.05, 0.05, 2.5, a, 0.1, z, 10).cyl('metal', C.steel, 0.3, 0.34, 0.06, a, 0.12, z, 16); const s = new T.ConeGeometry(1.45, 0.55, 8); k.add('solid', A.pink, s, a, 2.7, z); k.ball('gloss', A.yellow, 0.09, a, 3.02, z); for (const q of [-1, 1]) k.cyl('gloss', C.blue, 0.24, 0.24, 0.07, a + q * 0.95, 0.52, z, 16).cyl('metal', C.steel, 0.03, 0.03, 0.4, a + q * 0.95, 0.12, z, 8).cyl('gloss', '#ffffff', 0.07, 0.05, 0.12, a + q * 0.25, 0.88, z + 0.1, 12); }
        }, g));
        pridej('radio', g => { const x = velikost === 1 ? GX + 3.7 : GX + W + 0.45, y = velikost === 1 ? 3.3 : 4.2, z = 0.55; make(k => { k.box('metal', C.steel, 0.1, 0.1, 0.7, x, y, z - 0.3); for (const s of [-1, 1]) { const q = new T.CylinderGeometry(0.42, 0.13, 0.55, 20, 1); q.rotateX(PI / 2); q.rotateY(s * 0.45); k.add('gloss', s > 0 ? A.yellow : A.pink, q, x + s * 0.34, y + 0.05, z + 0.18); const e = new T.CylinderGeometry(0.35, 0.35, 0.02, 20); e.rotateX(PI / 2); e.rotateY(s * 0.45); k.add('solid', C.dark, e, x + s * (0.34 + Math.sin(0.45) * 0.28), y + 0.05, z + 0.18 + 0.255); } }, g);
            noty = []; [A.pink, A.yellow, '#1f6fe0', '#ff7a1c', '#12b886'].forEach((q, i) => { const m = new T.Mesh(c.nota(), new T.MeshBasicMaterial({ color: q, toneMapped: false })); m.userData = { x, y, z: z + 0.9, i }; g.add(m); noty.push(m); }); });
        lidi.forEach(p => { if (p.kdy === 'vysavace') p.q.mesh.position.set(Math.max(pravo + 3.4, 6.5) + 1.5, 0, -0.55); if (p.kdy === 'kavovar') p.q.mesh.position.set(pravo + (velikost === 1 ? 0.9 : -1.0), 0, 1.65); if (p.kdy === '') p.q.mesh.position.set(GX + (velikost === 1 ? 3.9 : 3.6), 0, 2.4); }); ukaz(); c.stin(3);
    }
    const ukaz = () => { for (const n in doplnky) doplnky[n].visible = !!vyb[n]; lidi.forEach(p => { p.q.mesh.visible = on && (!p.kdy || !!vyb[p.kdy]); }); };

    // --- Mýdlové bubliny stoupají nad vraty ---
    const B = c.phone ? 9 : 16, bub = new T.InstancedMesh(new T.SphereGeometry(1, 14, 10), new T.MeshStandardMaterial({ color: '#dff6ff', transparent: true, opacity: 0.42, roughness: 0.05, metalness: 0.2, envMapIntensity: 2.4, depthWrite: false }), B), M4 = new T.Matrix4(); bub.frustumCulled = false; big.add(bub);
    function zivot(cas, dt) {
        const calm = c.calm(), H = velikost === 1 ? 5.6 : velikost === 2 ? 7.2 : 8; for (let i = 0; i < B; i++) { const q = (i * 0.618 + (calm ? 0 : cas * (0.022 + i % 4 * 0.006))) % 1, r = (0.12 + i % 5 * 0.06) * Math.min(1, q * 8) * Math.min(1, (1 - q) * 8); M4.makeScale(r, r, r).setPosition(GX - 3 + (i * 0.382 % 1) * 6 + Math.sin((calm ? 0 : cas) * 0.5 + i) * 0.5 + q * 2, H - 1.4 + q * 5, 0.9 + (i * 0.27 % 1) * 1.6); bub.setMatrixAt(i, M4); } bub.instanceMatrix.needsUpdate = true;
        if (!calm) kartace.forEach((g, i) => { g.rotation.y += dt * (i % 2 ? -1.1 : 1.1); }); if (barva) { barva.color.setHSL((0.9 + (calm ? 0 : cas * 0.025)) % 1, 1, 0.68); if (doplnky.svetla) doplnky.svetla.userData.zar.color.copy(barva.color); }
        noty.forEach(m => { const { x, y, z, i } = m.userData, q = (i / 5 + (calm ? 0 : cas * 0.09)) % 1; m.position.set(x + 0.2 + Math.sin(q * 5 + i) * 0.35 + q * 0.8, y + q * 2.1, z + q * 0.5); m.scale.setScalar(0.55 * Math.min(1, q * 6) * Math.min(1, (1 - q) * 5) + 0.001); m.rotation.z = Math.sin(q * 7 + i) * 0.2; });
    }

    // --- Jízda: popojetí ve frontě a zatáčka do vrat ---
    function krok(dt, cas) {
        let busy = false; zivot(cas, dt); for (const a of rada) { const d = a.cil - a.x; if (Math.abs(d) > 0.004) { const k = c.calm() ? 1 : 1 - Math.exp(-dt * 1.7); a.x += Math.sign(d) * Math.min(Math.abs(d), Math.max(Math.abs(d) * k, c.calm() ? 99 : dt * 0.25), c.calm() ? 99 : dt * 9); postav(a); busy = true; } }
        if (jede) { const j = jede; j.t += c.calm() ? 99 : dt / j.cas; const q = Math.min(1, j.t), e = q * q * (3 - 2 * q) * 0.55 + q * 0.45, p = j.draha.getPointAt(e), s = j.draha.getTangentAt(e); j.a.g.position.copy(p); j.a.g.rotation.y = Math.atan2(s.x, s.z); busy = true; if (j.t >= 1) { const a = j.a; jede = null; zahod(a); c.tell(); if (j.hotovo) j.hotovo(a.z); } }
        return busy;
    }
    return {
        big, krok,
        zobraz(v) { on = !!v; big.visible = on; if (on) { if (!postaveno) { postaveno = true; postavOkoli(); const S = (h, a, b, q) => roomLook(h, a, b, '#1f9fd0', '#1f3f78', { vest: '#ff7a1c', ...q }); lidi = [{ kdy: '', act: 'point', q: c.osoba(S('bun', 5, 0, { cap: '#ffffff' }), 0.35) }, { kdy: 'vysavace', act: 'mix', q: c.osoba(roomLook('short', 2, 1, '#e0406a', '#33406e', {}), 2.6) }, { kdy: 'kavovar', act: 'look', q: c.osoba(roomLook('curly', 1, 2, '#ffb020', '#2a3350', {}), 2.2) }]; lidi.forEach(p => big.add(p.q.mesh)); } if (!dum) postavDum(velikost); const s = c.sun; s.target.position.set(2, 0, 0); s.position.set(-9, 24, 17); Object.assign(s.shadow.camera, { left: -27, right: 27, top: 20, bottom: -20, near: 2, far: 70 }); s.shadow.camera.updateProjectionMatrix(); } else { const s = c.sun; s.target.position.set(0, 0, 0); s.position.set(7, 17, 9); Object.assign(s.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 2, far: 42 }); s.shadow.camera.updateProjectionMatrix(); } ukaz(); },
        dum(v) { if (v === velikost && dum) return; velikost = v; if (postaveno) postavDum(v); }, vybaveni(q) { vyb = { ...q }; ukaz(); c.stin(2); },
        fronta(l) { rada.forEach(zahod); if (jede) { zahod(jede.a); jede = null; } rada = l.slice(0, 3).map(postavAuto); mista(); rada.forEach(a => { a.x = a.cil; postav(a); }); },
        prijede(z) { if (rada.length > 2) return; const a = postavAuto(z); rada.push(a); mista(); a.x = c.calm() ? a.cil : Math.max(a.cil, 24) + 14; postav(a); }, // nové auto na konec fronty
        vjede(i, hotovo) { const a = rada[i]; if (!a || jede) return; rada.splice(i, 1); const x = a.x, b = []; b.push([x, PRUH]); if (i) b.push([x - 1.2, PRUH + 1.5], [x - 3.4, PRUH + 4.5], [x - 5.9, PRUH + 4.8], [-5.5, PRUH + 4.7], [-8.3, PRUH + 1.2]); else b.push([x - 2.5, PRUH], [-7.8, PRUH - 1.7]); b.push( [GX, 1.6], [GX, -2], [GX, -7]); const d = new T.CatmullRomCurve3(b.map(p => new V3(p[0], 0, p[1])), false, 'centripetal'); jede = { a, t: 0, draha: d, cas: d.getLength() / 5.2, hotovo }; c.tell(); setTimeout(() => { mista(); c.wake(); }, c.calm() ? 0 : 1700); },
        bod: i => rada[i] ? [rada[i].x, rada[i].vyska + 0.5, PRUH] : null, kde: (ray, p) => { let n = -1, b = 1e9; rada.forEach((a, i) => { const x = new T.Box3(new V3(a.x - a.d / 2, 0, PRUH - 1.3), new V3(a.x + a.d / 2, a.vyska, PRUH + 1.3)), h = ray.ray.intersectBox(x, p); if (h && h.distanceTo(ray.ray.origin) < b) { b = h.distanceTo(ray.ray.origin); n = i; } }); return n; },
        zaber(pomer) { const u = pomer < 1; return u ? { a: 0.42, e: 0.24, x: -3.4, y: 3.2, z: 3, sx: 16.5, sy: 8, sz: 6 } : { a: -0.36, e: 0.21, x: 0.1, y: 3.4, z: 2.5, sx: 35, sy: 9, sz: 8 }; },
        pozy: f => lidi.forEach((p, i) => f({ act: p.act, B: p.q.bones, i })),
        state: () => ({ velikost, jede: !!jede, auta: rada.map(a => a.z), vybaveni: { ...vyb } }),
        zahod() { mapa.dispose(); stinMat.dispose(); sady.forEach(s => Object.values(s.mats).forEach(m => m.dispose())); }
    };
}
