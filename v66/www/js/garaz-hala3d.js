// ============================================================
// BUDOVA GARÁŽE
// Jeden model pro základnu (base3d.js) i pro pohled dovnitř (garaz3d.js), proto je garáž zvenku stejně velká jako uvnitř.
// Stojí nad řadou dlouhých stání (BASE_ROWS.long). S každým místem je o jedno stání delší, nejvýš o tolik (max), aby nezakryla autoservis.
// Další auta parkují venku: malá v přední řadě, kamiony na zbylých dlouhých stáních.
// ============================================================

// Metry. Nula je střed prvního stání. x, z = kde tahle nula leží na základně.
const GARAZ = { pitch: 4.25, nose: 4.6, L: -7.4, B: -11.5, F: 5.6, W: 2.4, H: 5.8, max: 6, x: -17.5, z: 11.15 }; // W = kde vpředu končí boční stěny, dál je jen přečnívající střecha, ať mají auta místo na otáčení
const garazKonec = n => (n - 1) * GARAZ.pitch + 2.4; // pravý kraj haly s n místy
const garazSloupy = n => Array.from({ length: n }, (_, i) => i).filter(i => i % 3 === 0).map(i => (i - 0.5) * GARAZ.pitch); // sloupy stojí uvnitř na čarách mezi stáními

// Stěny, sloupy a podlaha. up = o kolik je podlaha nad nulou: na základně leží na asfaltu a ve stejné výšce by s ním problikávala.
function garazStavba(k, n, up = 0) {
    const { L, B, F, W: E, H } = GARAZ, dw = E - B, wz = (E + B) / 2, R = garazKonec(n), mid = (L + R) / 2, len = R - L, deep = F - B, mz = (F + B) / 2, W = '#e3e8f2', N = '#1c2f63', I = '#4a5fa6';
    k.box('solid', '#7f889f', len, 0.12, deep, mid, up - 0.12, mz);
    // Zadní stěna s pásem oken, zvenku světlá, zevnitř modrá
    k.box('solid', W, len, H - 1.9, 0.24, mid, 0, B - 0.12).box('solid', N, len + 0.1, 0.9, 0.3, mid, 0, B - 0.14).box('solid', W, len, 0.5, 0.24, mid, H - 0.5, B - 0.12).box('glass', '#7fb6e6', len, 1.4, 0.08, mid, H - 1.9, B - 0.1).box('solid', I, len - 0.4, H - 2, 0.04, mid, 0, B + 0.02).box('solid', '#22346e', len - 0.4, 0.8, 0.06, mid, 0, B + 0.03);
    for (let x = L + 1.4; x < R; x += 2.125) k.box('solid', W, 0.12, 1.4, 0.2, x, H - 1.9, B - 0.1);
    for (const [x, s] of [[L, 1], [R, -1]]) { k.box('solid', W, 0.24, H, dw, x + s * 0.12, 0, wz).box('solid', N, 0.3, 0.9, dw + 0.06, x + s * 0.12, 0, wz).box('solid', '#8294cf', 0.04, H - 0.3, dw - 0.3, x + s * 0.26, 0, wz).box('solid', '#22346e', 0.06, 0.8, dw - 0.3, x + s * 0.26, 0, wz); for (let z = B + 2.4; z < E - 1; z += 3.4) k.box('glass', '#7fb6e6', 0.3, 1.3, 2, x + s * 0.12, H - 2.3, z); }
    for (const x of garazSloupy(n)) k.box('solid', '#dfe5f0', 0.22, H - 0.1, 0.3, x, 0, -2.7).box('solid', '#ffc21a', 0.28, 0.85, 0.36, x, 0, -2.7).box('solid', '#262b45', 0.3, 0.22, 0.38, x, 0.3, -2.7);
}
// Střecha a čelní nosník. Při pohledu dovnitř se odklopí, proto je zvlášť.
function garazStrecha(k, n) {
    const { L, B, F, H, pitch } = GARAZ, R = garazKonec(n), mid = (L + R) / 2, len = R - L, deep = F - B, mz = (F + B) / 2, W = '#f0f3f9', N = '#1c2f63';
    k.box('solid', N, len + 0.5, 1.3, 0.34, mid, H - 1.0, F + 0.05).box('neon', '#ff8f3a', len + 0.52, 0.13, 0.08, mid, H - 1.06, F + 0.22).box('solid', W, len + 0.6, 0.2, 0.6, mid, H + 0.3, F).box('solid', W, len + 0.6, 0.24, 0.7, mid, H + 0.1, B).box('solid', W, 0.7, 0.24, deep, L + 0.1, H + 0.12, mz).box('solid', W, 0.7, 0.24, deep, R - 0.1, H + 0.12, mz);
    k.box('solid', W, 0.3, 0.2, deep, L + 2.65, H + 0.08, mz); for (let i = 0; i <= n; i++) if (i < n) k.box('solid', W, 0.62, 0.22, deep, (i - 0.5) * pitch, H + 0.1, mz);
    for (const z of [B + 4.2, B + 8.5, B + 12.8]) k.box('solid', '#c3ccdd', len, 0.14, 0.18, mid, H + 0.02, z);
    for (let i = 0; i < n; i++) k.tube('solid', '#98a3bd', 0.2, pitch - 0.5, i * pitch, H - 0.72, F - 0.42, 'x', 10).box('lit', '#fff3d0', 0.14, 0.05, 6.5, i * pitch - 1.5, H - 0.1, mz).box('lit', '#fff3d0', 0.14, 0.05, 6.5, i * pitch + 1.5, H - 0.1, mz);
}
// Sklo střechy, průhledné, aby byla auta vidět i shora
function garazSklo(T, n) { const g = new T.PlaneGeometry(garazKonec(n) - GARAZ.L, GARAZ.F - GARAZ.B); g.rotateX(-Math.PI / 2); g.translate((GARAZ.L + garazKonec(n)) / 2, GARAZ.H + 0.2, (GARAZ.F + GARAZ.B) / 2); return g; }
