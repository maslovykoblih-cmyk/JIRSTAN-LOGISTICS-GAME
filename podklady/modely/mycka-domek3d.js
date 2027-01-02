// ============================================================
// DOMEK MYČKY NA ZÁKLADNU VE TŘECH VELIKOSTECH
// Nahrazuje BASE_BUILD.carwash, místo i půdorys zůstávají (nejvýš 7,5 × 13 m). Vrata míří dopředu (+z), boční stěna -x je na základně vidět nejvíc.
// Úroveň 1 = jedno stání, 2 a 3 = portál, 4 a 5 = velká linka. Jde poslat i s.velikost 1 až 3.
// Načíst za base3d.js. Kartáče a cedule přidá myckaDomekDoplnky(), viz mycka-domek.patch.
// ============================================================

const myckaVelikost = s => s.velikost || (s.level > 3 ? 3 : s.level > 1 ? 2 : 1);
BASE_BUILD.carwash = function (k, s) {
    const v = myckaVelikost(s), l = 9 + s.level * 0.6, f = l / 2, C = { blue: '#1f6fe0', navy: '#18307a', orange: '#ff7a1c', aqua: '#14b4d8', yellow: '#ffc21a', pink: '#ff4f9f', white: '#f7fafd' };
    const bubliny = (x, y, z, w, n, podel) => { for (let i = 0; i < n; i++) { const q = -w / 2 + w * i / (n - 1), r = 0.24 + (i * 7 % 5) * 0.045; k.add('solid', ['#ffffff', '#ffc9e2', '#c4efff', '#fff0ae'][i % 4], new k.T.IcosahedronGeometry(r, 1), podel ? x : x + q, y, podel ? z + q : z); } };
    k.box('solid', C.aqua, 6, 0.08, l, 0.5, 0.05, 0).box('solid', C.navy, 0.5, 0.03, l - 0.4, 0.5, 0.13, 0); for (const x of [-1.7, 2.7]) k.box('solid', C.yellow, 0.14, 0.03, l - 0.6, x, 0.13, 0);
    if (v === 1) { // přístřešek na čtyřech sloupech, vzadu stěna z kachliček a tři barevné sudy
        k.box('solid', C.aqua, 0.3, 3, l - 0.8, 3.4, 0, 0).box('solid', C.navy, 0.34, 0.8, l - 0.78, 3.4, 0, 0).box('solid', C.orange, 0.36, 0.16, l - 0.76, 3.4, 0.8, 0); for (const x of [-2.6, 3.4]) for (const z of [-f + 0.5, f - 0.5]) k.cyl('solid', C.white, 0.17, 0.17, 4.1, x, 0, z, 10).cyl('solid', C.orange, 0.25, 0.28, 0.8, x, 0, z, 10);
        k.box('solid', C.blue, 7, 0.7, l + 0.2, 0.2, 4.15, 0).box('solid', C.yellow, 7.08, 0.16, l + 0.28, 0.2, 4.05, 0).box('solid', C.white, 5.8, 0.1, l - 1, 0.2, 4.84, 0); k.box('solid', C.navy, 0.3, 1.15, 5.4, -3.3, 4.85, 0); bubliny(-3.3, 6.05, 0, 5, 11, true);
        ['#ff5fa8', '#22a7ee', '#ffd21f'].forEach((q, i) => k.cyl('solid', q, 0.36, 0.36, 1, 2.8, 0.1, -2.6 + i * 0.85, 10)); k.box('solid', C.orange, 0.7, 1.5, 1.1, 2.8, 0.1, 0.9).cyl('solid', C.navy, 0.05, 0.05, 2.2, 0.9, 1.95, 0, 6);
        return;
    }
    const h = v === 3 ? 5.1 : 4.7; for (const s2 of [-1, 1]) { const x = s2 < 0 ? -2.95 : 3.4; // boční stěny, na straně k nám velká okna na kartáče
        k.box('solid', C.navy, 0.44, 0.9, l, x, 0, 0).box('solid', C.orange, 0.48, 0.16, l + 0.02, x, 0.9, 0).box('solid', C.white, 0.4, h - 3.7, l, x, 3.7, 0); const n = v === 3 ? 4 : 3, w = l / n; for (let i = 0; i <= n; i++) k.box('solid', C.white, 0.42, 2.7, 0.42, x, 1.06, Math.max(-f + 0.21, Math.min(f - 0.21, -f + i * w))); if (s2 > 0) k.box('solid', C.aqua, 0.3, 2.7, l, x, 1.05, 0); else for (let i = 0; i < n; i++) k.box('solid', C.blue, 0.46, 0.14, w, x, 3.62, -f + (i + 0.5) * w); }
    for (const z of [-f + 0.15, f - 0.15]) { for (const x of [-2.55, 3.0]) k.box('solid', C.white, 1.1, h, 0.34, x, 0, z).box('solid', C.navy, 1.14, 0.9, 0.4, x, 0, z); k.box('solid', C.white, 5.6, h - 3.9, 0.34, 0.2, 3.9, z); }
    k.box('solid', C.blue, 7.2, 0.6, l + 0.5, 0.2, h, 0).box('solid', C.yellow, 7.28, 0.16, l + 0.56, 0.2, h - 0.04, 0).box('neon', '#7fe3ff', 7.34, 0.09, l + 0.62, 0.2, h + 0.24, 0);
    if (v === 2) { k.box('solid', C.navy, 0.3, 1.3, 6.6, -3.3, h + 0.5, 0); bubliny(-3.3, h + 1.85, 0, 6.2, 13, true); k.box('solid', C.white, 2.6, 0.24, 6, 1.4, h + 0.6, 0).box('glass', '#79d4f4', 2.2, 0.1, 5.6, 1.4, h + 0.82, 0); k.box('solid', C.orange, 4.9, 0.5, 0.5, 0.2, 3.7, f + 0.1); for (const x of [-2.05, 2.45]) k.box('solid', C.orange, 0.42, 3.9, 0.5, x, 0, f + 0.1); return; }
    for (const [z, q, a] of [[f + 0.42, C.pink, 0], [f + 0.02, C.orange, 0.32]]) { for (const x of [-2.1 - a, 2.5 + a]) k.box('solid', q, 0.42, 4.1 + a, 0.4, x, 0, z); k.box('solid', q, 5.02 + 2 * a, 0.56, 0.4, 0.2, 4 + a, z); } bubliny(0.2, 4.7, f + 0.42, 4.4, 9);
    k.box('solid', C.navy, 0.32, 1.45, 7.4, -3.3, h + 0.5, -1); for (let i = 0; i < 3; i++) k.box('solid', C.white, 3.6, 0.26, 1.9, 1.1, h + 0.6, -f + 1.6 + i * 2.7).box('glass', '#79d4f4', 3.2, 0.1, 1.5, 1.1, h + 0.84, -f + 1.6 + i * 2.7);
    k.box('solid', C.white, 1.9, 1.5, 1.9, -2.3, h + 0.5, f - 1.3).box('solid', C.orange, 1.98, 0.26, 1.98, -2.3, h + 1.5, f - 1.3); // podstavec pod otočným kartáčem
};
// Otočné kartáče a cedule do skupiny g; make2 a sign jsou z createBase3d. Točí se přes userData.spin jako dřív.
function myckaDomekDoplnky(g, s, make2, sign) {
    const v = myckaVelikost(s), l = 9 + s.level * 0.6, h = v === 3 ? 5.1 : 4.7, kartac = (x, y, z, r, vys, spin) => { const b = make2(k => { for (let j = 0; j < 4; j++) k.cyl('solid', j % 2 ? '#ffffff' : '#1f6fe0', r * 0.82, r * 0.82, vys / 4, 0, j * vys / 4, 0, 10); for (let a = 0; a < 6; a++) k.box('solid', a % 2 ? '#ff6bb5' : '#4aa0ff', 0.14, vys - 0.1, r * 0.5, Math.sin(a * Math.PI / 3) * r * 0.85, 0.05, Math.cos(a * Math.PI / 3) * r * 0.85, a * Math.PI / 3); }); b.position.set(x, y, z); b.userData.spin = spin; g.add(b); };
    if (v > 1) for (const sx of [-1, 1]) kartac(0.5 + sx * 1.75, 0.2, v === 3 ? 1.6 : 0, 0.62, 3.5, sx * 2.4); if (v === 3) { for (const sx of [-1, 1]) kartac(0.5 + sx * 1.75, 0.2, -2.4, 0.62, 3.5, -sx * 2.4); kartac(-2.3, h + 2, l / 2 - 1.3, 0.72, 2, 1.2); }
    const [w, hh, y, z] = [[5, 0.95, 5.42, 0], [6.2, 1.1, h + 1.15, 0], [7, 1.25, h + 1.22, -1]][v - 1], b = sign('MYČKA JIRSTAN', w, hh, '#18307a', '#ffffff'); b.position.set(-3.49, y, z); b.rotation.y = -Math.PI / 2; g.add(b);
}
