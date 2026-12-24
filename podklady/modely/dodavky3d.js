// ============================================================
// PODOBA DODÁVEK A MENŠÍCH NÁKLAĎÁKŮ VE 3D
// Pět dodávek a šest sólo vozů z CAR_DB podle jejich fotek. Barvy a výšky střech bere z TRUCK_LOOKS (models3d.js),
// stavebnici oblých karoserií z tahace3d.js. Rozměry drží meze z getBaseRig (dodávka z -2,65 až 2,5, sólo z -4,3 až 4,15).
// Hosté na vrátnici se staví dál jako dřív. Načíst po tahace3d.js.
// ============================================================

(function () {
    const { Shell, side, soft, arch, wheels, star } = window.TRUCK_KIT;
    const win = '#22324f', dark = '#1b1f28', coal = '#0f1218', trim = '#2b303b', frame = '#2a3040', steel = '#98a3bd', slat = '#59617a', chrome = '#d3d9e6', lamp = '#fff6d8', amber = '#ffb020', red = '#e0303f', white = '#f1f3f7', navy = '#1c2f63', gold = '#ffc21a';
    const both = f => { f(-1); f(1); };
    const plateNo = (k, z, y, back) => k.box('solid', white, 0.46, 0.11, 0.02, 0, y, z).box('solid', '#2a5bd0', 0.05, 0.11, 0.022, back ? 0.2 : -0.2, y, z);
    const badge = (k, h, color, y, r, off = 0.05) => k.tube('solid', chrome, r, 0.04, 0, y, h.front(0, y) + off, 'z', 18).tube('solid', color, r * 0.8, 0.05, 0, y, h.front(0, y) + off, 'z', 18);

    // Nárazník obepínající rohy: o chlup větší plát kolem karoserie do výšky y1
    function bumper(k, h, color, y1, z, out = 0.02) {
        const ys = [h.cuts[0].y - 0.02, ...h.cuts.map(c => c.y).filter(y => y > h.cuts[0].y && y < y1), y1];
        new Shell(k, ys.map(y => { const c = h.at(y); return { ...c, y, f: c.f + out, w: c.w + 0.012, z }; })).body(color);
    }

    // ---------------- DODÁVKY ----------------
    function van(k, s) {
        const r = s.roof, n = s.nose, yt = r - 0.34, ft = n - (yt - 1.47) * 0.8, zb = -2.58, W = 1.0;
        const h = new Shell(k, [
            { y: 0.32, f: 2.36, r: 0.32 }, { y: 0.52, f: 2.43, r: 0.34 }, { y: 0.92, f: 2.43, r: 0.34 }, { y: 1.12, f: 2.36, r: 0.36 }, { y: 1.22, f: 2.2, r: 0.38 }, { y: 1.35, f: (n + 2.2) / 2, r: 0.38 }, { y: 1.47, f: n, r: 0.36 },
            { y: yt, f: ft, r: 0.32 }, { y: r - 0.12, f: ft - 0.32, r: 0.32, w: 0.955 }, { y: r - 0.03, f: ft - 0.62, r: 0.3, w: 0.88, z: zb + 0.05 }, { y: r, f: ft - 0.9, r: 0.3, w: 0.78, z: zb + 0.14 }
        ].map(c => ({ w: W, b: 0.09, z: zb, ...c }))).body(s.c); h.fine = true;

        // Čelní sklo, stěrače, spára kapoty
        h.bar('solid', coal, 0.9, 0.84, 1.475, yt - 0.005, 0.02, 0.03).bar('glass', win, 0.86, 0.8, 1.53, yt - 0.05, 0.035, 0.02);
        for (const x of [-0.62, 0.08]) h.panel('solid', coal, [[x, 1.5], [x + 0.55, 1.55], [x + 0.55, 1.58], [x, 1.53]], 0.05, 0.02);
        // Boční okno kabiny a dveře
        const wb = n - 1.32, wf = n - 0.36, wt = yt - 0.04, wtf = ft - 0.36;
        side(k, 'solid', coal, [[wb, 1.4], [wf + 0.06, 1.36], [wtf + 0.05, wt], [wb, wt]], W - 0.008, 0.02); side(k, 'glass', win, [[wb + 0.05, 1.46], [wf - 0.04, 1.43], [wtf, wt - 0.06], [wb + 0.05, wt - 0.06]], W + 0.002, 0.02);
        both(q => {
            const x = q * W;
            for (const z of [wb - 0.04, wb - 1.32]) k.box('solid', dark, 0.012, r - 0.92, 0.022, x, 0.6, z); // přední a posuvné dveře
            k.box('solid', dark, 0.014, 0.03, 1.15, x, 1.36, wb - 1.94).box('solid', dark, 0.012, 0.02, 1.28, x, r - 0.32, wb - 0.68); // kolejnice
            for (const z of [wb + 0.12, wb - 0.2]) k.box('solid', s.trim ? trim : dark, 0.04, 0.05, 0.17, x, 1.27, z);
            k.box('neon', '#ff9f2e', 0.02, 0.05, 0.1, x, 0.86, 0.95).box('neon', '#ff9f2e', 0.02, 0.05, 0.1, x, 0.86, -1.05);
            // zrcátko
            k.box('solid', dark, 0.16, 0.07, 0.1, q * 1.05, 1.44, wf + 0.02); soft(k, 'solid', s.mirror || dark, 0.17, 0.32, 0.13, 0.06, q * 1.13, 1.62, wf + 0.03); k.box('glass', '#a9bdd6', 0.12, 0.24, 0.01, q * 1.13, 1.5, wf - 0.04);
        });
        // Plastové lemování boku a podběhy
        const zs = [1.62, -1.68], low = s.trim ? trim : dark, lowTop = s.trim ? 0.7 : 0.45;
        side(k, 'solid', low, [[-1.1, 0.32], [1.06, 0.32], [1.06, lowTop], [-1.1, lowTop]], W - 0.01, 0.03); side(k, 'solid', low, [[-2.58, 0.3], [-2.16, 0.3], [-2.16, lowTop], [-2.58, lowTop]], W - 0.01, 0.03);
        if (s.stripe) side(k, 'solid', s.stripe, [[-1.08, 0.74], [1.04, 0.74], [1.04, 0.84], [-1.08, 0.84]], W - 0.01, 0.03);
        for (const z of zs) { arch(k, coal, z, 0.43, 0.01, 0.52, 0.04, W - 0.012); arch(k, s.trim ? trim : s.c, z, 0.43, 0.5, 0.57, 0.05, W, -0.12, Math.PI + 0.12); k.box('solid', coal, 2.0, 0.2, 1.02, 0, 0.27, z); }
        wheels(k, zs, 0.41, 0.87, 0.3, s.rim || chrome);
        // Záď: dvoukřídlé dveře, svislá světla, nárazník
        k.box('solid', dark, 0.02, r - 0.75, 0.02, 0, 0.6, zb - 0.01).box('solid', s.trim ? trim : dark, 1.94, 0.2, 0.09, 0, 0.36, zb - 0.02); plateNo(k, zb - 0.02, 0.86, true);
        if (s.glassBack !== false) both(q => k.box('glass', win, 0.66, 0.5, 0.02, q * 0.42, r - 0.95, zb - 0.01));
        both(q => { k.box('neon', red, 0.13, 0.36, 0.04, q * 0.9, 1.0, zb - 0.01).box('neon', '#ff9f2e', 0.13, 0.12, 0.04, q * 0.9, 1.36, zb - 0.01).box('solid', dark, 0.04, 0.12, 0.04, q * 0.08, 1.12, zb - 0.02); for (const y of [0.8, r - 0.6]) k.box('solid', dark, 0.05, 0.1, 0.05, q * 0.98, y, zb); });
        k.box('neon', red, 0.3, 0.04, 0.02, 0, r - 0.13, zb - 0.0);
        VAN[s.id](k, h, s);
        plateNo(k, h.front(0, 0.5) + 0.075, s.no || 0.42);
        k.tube('solid', dark, 0.012, 0.2, 0, r + 0.08, ft - 0.95, 'y', 5); // anténa
    }

    const VAN = {
        // Ducato: velký tmavý nárazník s úzkou maskou a světla protažená nahoru
        fiat(k, h) {
            bumper(k, h, trim, 0.76, 2.12); h.bar('solid', trim, 0.62, 0.76, 0.76, 1.08, 0.025).bar('solid', coal, 0.55, 0.64, 0.62, 0.98, 0.045); for (let i = 0; i < 3; i++) h.bar('solid', slat, 0.54 + i * 0.025, 0.55 + i * 0.025, 0.67 + i * 0.1, 0.695 + i * 0.1, 0.075, 0.04);
            h.pair('solid', coal, [[0.66, 0.98], [0.92, 1.0], [0.95, 1.3], [0.78, 1.18]], 0.03).pair('lit', lamp, [[0.72, 1.02], [0.89, 1.04], [0.92, 1.22], [0.8, 1.14]], 0.05);
        },
        // Transit: velká šestihranná maska s modrým oválem
        ford(k, h) {
            bumper(k, h, trim, 0.66, 2.12); h.bar('solid', coal, 0.46, 0.58, 0.58, 0.82, 0.045).bar('solid', coal, 0.58, 0.46, 0.82, 1.08, 0.045);
            for (let i = 0; i < 4; i++) h.bar('solid', slat, [0.48, 0.54, 0.55, 0.49][i], [0.49, 0.55, 0.54, 0.48][i], 0.64 + i * 0.105, 0.665 + i * 0.105, 0.075, 0.04);
            h.pair('solid', coal, [[0.6, 0.86], [0.92, 0.88], [0.95, 1.2], [0.64, 1.08]], 0.03).pair('lit', lamp, [[0.67, 0.91], [0.88, 0.93], [0.91, 1.11], [0.7, 1.03]], 0.05);
        },
        // Master: široká maska se svislými pruty a světla do písmene C
        renault(k, h, s) {
            bumper(k, h, trim, 0.6, 2.12); h.bar('solid', coal, 0.66, 0.68, 0.62, 1.08, 0.045); for (let i = -5; i <= 5; i++) if (i) h.panel('solid', slat, [[i * 0.115 - 0.014, 0.67], [i * 0.115 + 0.014, 0.67], [i * 0.115 + 0.014, 1.04], [i * 0.115 - 0.014, 1.04]], 0.07, 0.04);
            const z = h.front(0, 0.87) + 0.08; k.add('solid', chrome, new k.T.CylinderGeometry(0.15, 0.15, 0.05, 4), 0, 0.87, z, Math.PI / 2).add('solid', coal, new k.T.CylinderGeometry(0.08, 0.08, 0.06, 4), 0, 0.87, z, Math.PI / 2);
            h.pair('solid', coal, [[0.68, 0.7], [0.92, 0.72], [0.95, 1.16], [0.69, 1.08]], 0.03).pair('lit', '#ffffff', [[0.7, 0.72], [0.74, 0.72], [0.75, 1.05], [0.71, 1.05]], 0.05).pair('lit', lamp, [[0.75, 0.97], [0.92, 1.0], [0.93, 1.1], [0.75, 1.05]], 0.05);
        },
        // Crafter: tmavý nárazník, dvě chromové linky mezi světly a kulatý znak
        vw(k, h) {
            bumper(k, h, trim, 0.78, 2.12); h.bar('solid', coal, 0.6, 0.6, 0.5, 0.7, 0.04).bar('solid', coal, 0.6, 0.58, 0.82, 1.08, 0.03); for (const y of [0.87, 1.0]) h.bar('solid', chrome, 0.6, 0.6, y, y + 0.022, 0.05, 0.03);
            badge(k, h, dark, 0.95, 0.135, 0.07);
            h.pair('solid', coal, [[0.6, 0.82], [0.92, 0.84], [0.95, 1.16], [0.61, 1.08]], 0.03).pair('lit', lamp, [[0.64, 0.87], [0.78, 0.88], [0.79, 1.05], [0.65, 1.02]], 0.05).pair('lit', lamp, [[0.81, 0.96], [0.92, 0.97], [0.93, 1.09], [0.82, 1.06]], 0.05);
        },
        // Sprinter: lamely s hvězdou a oválná světla
        mb(k, h) {
            h.bar('solid', coal, 0.7, 0.72, 0.4, 0.58, 0.035).bar('solid', chrome, 0.5, 0.62, 0.64, 1.1, 0.03).bar('solid', coal, 0.47, 0.59, 0.665, 1.075, 0.045); for (const y of [0.74, 0.85, 0.96]) h.bar('solid', chrome, 0.47 + (y - 0.7) * 0.25, 0.48 + (y - 0.7) * 0.25, y, y + 0.028, 0.07, 0.03);
            star(k, 0.87, h.front(0, 0.87) + 0.09, 0.16);
            h.pair('solid', coal, [[0.62, 0.84], [0.9, 0.84], [0.95, 1.2], [0.68, 1.1]], 0.03).pair('lit', lamp, [[0.68, 0.89], [0.87, 0.9], [0.91, 1.11], [0.72, 1.04]], 0.05);
        }
    };

    // ---------------- MENŠÍ NÁKLAĎÁKY ----------------
    function solo(k, s) {
        const top = s.roof, f = 4.04, zb = 1.95, sb = 1.72, st = 2.56, slope = 0.2, wz = f - 0.4;
        const h = new Shell(k, [
            { y: 0.4, f: f - 0.05, r: 0.3 }, { y: 0.62, f, r: 0.26 }, { y: 1.3, f: f + 0.01, r: 0.26 }, { y: sb, f: f - 0.03, r: 0.26 }, { y: st, f: f - slope, r: 0.28 },
            { y: top - 0.14, f: f - slope - 0.14, r: 0.32, w: 1.13 }, { y: top - 0.03, f: f - slope - 0.32, r: 0.34, w: 1.05, z: zb + 0.04 }, { y: top, f: f - slope - 0.5, r: 0.34, w: 0.94, z: zb + 0.12 }
        ].map(c => ({ w: 1.17, b: 0.06, z: zb, ...c }))).body(s.c); h.fine = true;
        // Sklo, stěrače, clona
        h.bar('solid', coal, 1.09, 1.06, sb - 0.05, st + 0.05, 0.008, 0.02).bar('glass', win, 1.04, 1.01, sb + 0.03, st, 0.02, 0.02);
        for (const x of [-0.85, 0.05]) h.panel('solid', coal, [[x, sb + 0.02], [x + 0.75, sb + 0.08], [x + 0.75, sb + 0.115], [x, sb + 0.055]], 0.05, 0.02);
        if (s.visor) h.bar('solid', s.visor, 1.05, 1.02, st - 0.03, st + 0.15, 0.14, 0.17);
        // Dveře a zrcátka
        side(k, 'solid', coal, [[wz - 1.02, sb + 0.02], [wz + 0.04, sb - 0.12], [wz - 0.1, st - 0.02], [wz - 1.02, st - 0.02]], 1.158, 0.02); side(k, 'glass', win, [[wz - 0.97, sb + 0.07], [wz - 0.02, sb - 0.06], [wz - 0.14, st - 0.07], [wz - 0.97, st - 0.07]], 1.168, 0.02);
        both(q => {
            k.box('solid', dark, 0.012, st - 1.14, 0.022, q * 1.17, 1.16, wz - 1.07).box('solid', chrome, 0.04, 0.05, 0.22, q * 1.18, sb - 0.2, wz - 0.88).box('neon', '#ff9f2e', 0.02, 0.06, 0.12, q * 1.172, 1.24, zb + 0.16);
            for (const y of [sb + 0.06, sb + 0.68]) k.box('solid', dark, 0.22, 0.045, 0.05, q * 1.25, y, wz + 0.1); soft(k, 'solid', dark, 0.18, 0.46, 0.14, 0.06, q * 1.36, sb + 0.5, wz + 0.1); soft(k, 'solid', dark, 0.18, 0.2, 0.14, 0.06, q * 1.36, sb + 0.14, wz + 0.1); k.box('glass', '#a9bdd6', 0.13, 0.38, 0.01, q * 1.36, sb + 0.31, wz + 0.024);
            for (let i = 0; i < 2; i++) k.box('solid', dark, 0.05, 0.08, 0.26, q * 1.15, 0.48 + i * 0.28, 3.83);
        });
        const R = s.tipper ? 0.56 : 0.5; arch(k, coal, 3, 0.53, 0.01, R + 0.11, 0.05, 1.158); k.box('solid', coal, 2.34, 0.2, 1.2, 0, 0.36, 3); arch(k, s.arch || dark, 3, 0.53, R + 0.09, R + 0.17, 0.07, 1.17, -0.08, Math.PI + 0.08);
        SOLO[s.id](k, h, s); plateNo(k, h.front(0, 0.5) + 0.08, s.no || 0.45);
        // Podvozek
        both(q => k.box('solid', frame, 0.14, 0.26, 6.3, q * 0.42, 0.7, -1.1)); for (let z = -4; z < 2; z += 1.2) k.box('solid', frame, 0.9, 0.12, 0.12, 0, 0.76, z);
        both(q => { k.box('neon', red, 0.3, 0.14, 0.04, q * 0.95, 0.66, -4.27).box('neon', '#ff9f2e', 0.14, 0.14, 0.04, q * 0.7, 0.66, -4.27).box('solid', dark, 0.6, 0.2, 0.08, q * 0.88, 0.63, -4.21); }); k.box('solid', dark, 2.3, 0.1, 0.08, 0, 0.42, -4.2); plateNo(k, -4.23, 0.66, true);
        s.tipper ? tipper(k, s) : box(k, s, top);
    }

    // Skříň: lišty, pruh v barvě kabiny, zadní vrata a zvedací čelo. Firemní nápis se věší na 1,29 do výšky 2,7.
    function box(k, s, top) {
        const z0 = -4.18, z1 = 1.55, L = z1 - z0, m = (z0 + z1) / 2, y0 = 1.02, y1 = 3.5;
        k.box('solid', '#f4f6fa', 2.46, y1 - y0, L, 0, y0, m).box('solid', steel, 2.5, 0.1, L + 0.03, 0, y0 - 0.05, m).box('solid', chrome, 2.5, 0.07, L + 0.03, 0, y1 - 0.03, m);
        both(q => {
            for (const z of [z0 + 0.04, z1 - 0.04]) k.box('solid', chrome, 0.06, y1 - y0, 0.09, q * 1.225, y0, z);
            for (let z = z0 + 0.6; z < z1; z += 1.5) k.box('neon', '#ff9f2e', 0.03, 0.06, 0.13, q * 1.25, y0 - 0.03, z);
            for (const y of [0.46, 0.7]) k.box('solid', steel, 0.05, 0.1, 2.0, q * 1.16, y, -0.95); // zábrana proti podjetí
        });
        side(k, 'solid', s.stripe || s.c, [[z0 + 0.1, 1.2], [z1 - 0.1, 1.2], [z1 - 0.1, 1.86], [z0 + 2.3, 1.62], [z0 + 0.1, 1.62]], 1.225, 0.02); side(k, 'solid', gold, [[z0 + 0.1, 1.68], [z0 + 2.28, 1.68], [z1 - 0.1, 1.92], [z1 - 0.1, 1.98], [z0 + 2.28, 1.74], [z0 + 0.1, 1.74]], 1.225, 0.02);
        k.box('solid', dark, 0.03, y1 - y0 - 0.1, 0.02, 0, y0 + 0.02, z0 - 0.01); both(q => { for (const x of [0.34, 0.86]) k.tube('solid', chrome, 0.025, y1 - y0 - 0.2, q * x, (y0 + y1) / 2, z0 - 0.03, 'y', 6); k.box('solid', dark, 0.26, 0.06, 0.04, q * 0.34, y0 + 0.75, z0 - 0.05); k.box('neon', red, 0.16, 0.06, 0.02, q * 1.05, y1 - 0.14, z0 - 0.02); });
        // Spojler na střeše kabiny vyrovná rozdíl výšek
        new Shell(k, [{ y: top - 0.06, f: 3.35, r: 0.5, w: 1.05 }, { y: top + 0.14, f: 3.0, r: 0.5, w: 1.05 }, { y: y1 - 0.12, f: 2.45, r: 0.35, w: 1.05 }, { y: y1 - 0.04, f: 2.25, r: 0.2, w: 0.98 }].map(c => ({ b: 0.05, z: 1.98, ...c }))).body(s.c);
        both(q => { soft(k, 'solid', dark, 0.4, 0.5, 0.75, 0.08, q * 0.95, 0.7, 0.72); k.tube('solid', chrome, 0.27, 0.75, q * 0.93, 0.7, 1.52 - 0.0, 'z', 16); }); // schránka a nádrž
        wheels(k, [3], 0.5, 0.99, 0.42, s.rim || chrome); wheels(k, [-2.95], 0.5, 0.94, 0.56, s.rim || chrome); arch(k, dark, -2.95, 0.5, 0.55, 0.59, 0.5, 0.94, 0.15, Math.PI - 0.15); both(q => k.box('solid', dark, 0.5, 0.36, 0.03, q * 0.94, 0.32, -3.58));
    }

    // Tatra: hliníková korba se žebry, naložená obilím, čtyři nápravy
    function tipper(k) {
        const z0 = -4.2, z1 = 1.45, L = z1 - z0, m = (z0 + z1) / 2, y0 = 1.2, y1 = 3.28;
        k.box('solid', '#d5dbe5', 2.4, y1 - y0, L, 0, y0, m).box('solid', frame, 2.46, 0.14, L + 0.04, 0, y0 - 0.08, m).box('solid', '#2a3a3a', 2.5, 0.12, L + 0.05, 0, y1 - 0.04, m);
        both(q => { for (let i = 0; i < 12; i++) k.box('solid', i % 3 ? '#a7b1c2' : '#7f8aa0', 0.05, y1 - y0 - 0.06, 0.1, q * 1.215, y0 + 0.04, z0 + 0.12 + i * (L - 0.24) / 11); });
        const T = k.T, g = new T.ExtrudeGeometry(new T.Shape([[-1.12, y1], [1.12, y1], [0.6, y1 + 0.22], [0, y1 + 0.3], [-0.6, y1 + 0.22]].map(p => new T.Vector2(p[0], p[1]))), { depth: L - 0.3, bevelEnabled: false }); k.add('solid', '#e0b04a', g, 0, 0, z0 + 0.15);
        k.box('solid', '#b9c2d0', 2.3, y1 - y0 - 0.2, 0.05, 0, y0 + 0.08, z0 - 0.02); both(q => k.box('solid', '#7f8aa0', 0.08, y1 - y0 - 0.1, 0.06, q * 0.7, y0 + 0.06, z0 - 0.04)); k.box('solid', frame, 2.1, 0.08, 0.6, 0, y1 + 0.02, z1 + 0.2);
        k.tube('solid', chrome, 0.12, 1.5, 0, 1.9, z1 + 0.2, 'y', 12); both(q => { soft(k, 'solid', dark, 0.4, 0.55, 1.0, 0.08, q * 0.95, 0.78, 0.65); k.tube('neon', amber, 0.09, 0.16, q * 0.7, 3.1, 2.5, 'y', 12); });
        k.tube('solid', steel, 0.09, 1.7, 1.02, 2.2, 1.72, 'y', 10);
        wheels(k, [3], 0.56, 0.98, 0.44); wheels(k, [-1.45, -2.62, -3.72], 0.54, 0.94, 0.52); for (const z of [-1.45, -2.62, -3.72]) arch(k, dark, z, 0.54, 0.555, 0.6, 0.54, 0.94, 0.35, Math.PI - 0.35);
    }

    const SOLO = {
        // Eurocargo: hladké čelo, úzký černý průduch do úsměvu, světla v nárazníku
        iveco(k, h) {
            h.pair('solid', coal, [[0, 1.0], [0.92, 1.16], [0.96, 1.34], [0, 1.18]], 0.03).pair('solid', slat, [[0, 1.07], [0.9, 1.225], [0.91, 1.255], [0, 1.1]], 0.055, 0.03);
            bumper(k, h, trim, 0.9, 3.68); h.bar('solid', coal, 0.55, 0.6, 0.62, 0.84, 0.045); for (const y of [0.68, 0.76]) h.bar('solid', slat, 0.54, 0.54, y, y + 0.03, 0.065, 0.03);
            h.pair('solid', coal, [[0.68, 0.56], [1.06, 0.58], [1.1, 0.88], [0.7, 0.84]], 0.04).pair('lit', lamp, [[0.73, 0.61], [0.88, 0.62], [0.89, 0.8], [0.74, 0.78]], 0.06).pair('lit', lamp, [[0.92, 0.63], [1.04, 0.64], [1.06, 0.82], [0.93, 0.8]], 0.06);
        },
        // DAF LF: chromovaná maska se jménem nahoře
        daf(k, h) {
            h.bar('solid', chrome, 0.56, 0.78, 0.6, 1.44, 0.03).bar('solid', coal, 0.51, 0.7, 0.66, 1.22, 0.05).bar('solid', coal, 0.71, 0.75, 1.25, 1.41, 0.05); for (let i = 0; i < 4; i++) h.bar('solid', chrome, 0.53 + i * 0.045, 0.54 + i * 0.045, 0.73 + i * 0.13, 0.77 + i * 0.13, 0.08, 0.05);
            h.pair('solid', coal, [[0.68, 0.56], [1.06, 0.6], [1.12, 1.0], [0.8, 0.9]], 0.03).pair('lit', lamp, [[0.76, 0.63], [1.02, 0.66], [1.06, 0.88], [0.83, 0.82]], 0.05); h.bar('solid', dark, 0.98, 1.0, 0.38, 0.47, 0.03, 0.08);
        },
        // MAN TGL: černé pole se jménem a šikmé průduchy dole
        man(k, h, s) {
            h.bar('solid', coal, 0.56, 0.66, 1.18, 1.52, 0.03).bar('solid', chrome, 0.56, 0.56, 1.14, 1.175, 0.055).bar('solid', coal, 0.62, 0.72, 0.58, 0.86, 0.03); for (const y of [0.65, 0.75]) h.bar('solid', slat, 0.62, 0.63, y, y + 0.035, 0.065, 0.04);
            h.pair('solid', coal, [[0.74, 0.62], [1.06, 0.66], [1.12, 1.04], [0.92, 0.94]], 0.03); for (let i = 0; i < 2; i++) h.pair('lit', lamp, [[0.82 + i * 0.05, 0.69 + i * 0.13], [1.03 + i * 0.03, 0.71 + i * 0.15], [1.04 + i * 0.03, 0.8 + i * 0.15], [0.84 + i * 0.05, 0.77 + i * 0.13]], 0.05); h.bar('solid', dark, 0.98, 1.0, 0.38, 0.47, 0.03, 0.08);
        },
        // Volvo FL: velká černá maska přes půlku čela, šikmá příčka, zaoblená světla
        volvo(k, h) {
            h.bar('solid', coal, 0.9, 1.05, 1.34, 1.69, 0.03).bar('solid', coal, 0.66, 0.74, 0.72, 1.26, 0.03); for (let i = 0; i < 4; i++) h.bar('solid', slat, 0.64 + i * 0.018, 0.65 + i * 0.018, 0.79 + i * 0.12, 0.825 + i * 0.12, 0.06, 0.04);
            h.panel('solid', chrome, [[-0.36, 1.36], [-0.3, 1.36], [0.36, 1.66], [0.3, 1.66]], 0.05, 0.03); badge(k, h, dark, 1.51, 0.1, 0.07);
            bumper(k, h, trim, 0.62, 3.68); h.pair('solid', coal, [[0.76, 0.66], [1.07, 0.68], [1.12, 1.1], [0.84, 1.02]], 0.03).pair('lit', lamp, [[0.82, 0.72], [1.03, 0.74], [1.07, 0.98], [0.88, 0.92]], 0.05);
        },
        // Atego: lamely s hvězdou uprostřed, stříbrný nárazník
        atego(k, h) {
            h.bar('solid', coal, 0.74, 0.86, 1.02, 1.54, 0.03); for (let i = 0; i < 3; i++) h.bar('solid', slat, 0.74 + i * 0.03, 0.75 + i * 0.03, 1.09 + i * 0.15, 1.14 + i * 0.15, 0.06, 0.04); star(k, 1.29, h.front(0, 1.29) + 0.09, 0.2);
            bumper(k, h, '#c3cad6', 0.92, 3.68); h.bar('solid', coal, 0.56, 0.6, 0.6, 0.78, 0.045).bar('solid', dark, 0.98, 1.0, 0.38, 0.5, 0.03, 0.08);
            h.pair('solid', coal, [[0.7, 0.6], [1.05, 0.62], [1.09, 0.92], [0.76, 0.88]], 0.045).pair('lit', lamp, [[0.76, 0.65], [1.01, 0.67], [1.04, 0.85], [0.8, 0.82]], 0.065);
        },
        // Tatra Phoenix: tmavá maska s kulatým znakem, mohutný plastový nárazník
        tatra(k, h) {
            h.bar('solid', '#123f3c', 0.96, 1.04, 0.94, 1.66, 0.02).bar('solid', coal, 0.62, 0.72, 1.0, 1.56, 0.035); for (let i = 0; i < 5; i++) h.bar('solid', slat, 0.6 + i * 0.02, 0.61 + i * 0.02, 1.05 + i * 0.1, 1.085 + i * 0.1, 0.06, 0.04); badge(k, h, '#c0261f', 1.28, 0.13, 0.08);
            bumper(k, h, trim, 0.92, 3.68, 0.03); h.bar('solid', coal, 0.5, 0.5, 0.62, 0.82, 0.05); h.pair('lit', lamp, [[0.68, 0.62], [0.84, 0.63], [0.85, 0.82], [0.7, 0.8]], 0.055).pair('lit', lamp, [[0.88, 0.64], [1.01, 0.65], [1.03, 0.83], [0.89, 0.82]], 0.055);
        }
    };

    // Odchylky modelů od TRUCK_LOOKS a jméno na masce: šířka, výška, y, odstup od čela
    const MORE = {
        'Fiat Ducato': { id: 'fiat', trim: true, mirror: '#eef0f3', glassBack: false, name: [0.42, 0.12, 0.88, 0.09] },
        'Ford Transit Custom': { id: 'ford', trim: true, name: [0.4, 0.13, 0.955, 0.09, '#1d4fa8'] },
        'Renault Master': { id: 'renault', trim: true },
        'VW Crafter 35': { id: 'vw', trim: true, name: [0.15, 0.1, 0.95, 0.115, dark] },
        'MB Sprinter 319': { id: 'mb', stripe: '#6d7484', rim: '#c3cad6' },
        'Iveco Eurocargo': { id: 'iveco', visor: dark, name: [0.8, 0.19, 1.48, 0.03] },
        'DAF LF 210': { id: 'daf', visor: '#1f5f92', name: [0.5, 0.15, 1.33, 0.075] },
        'MAN TGL 12.250': { id: 'man', name: [0.7, 0.22, 1.35, 0.06] },
        'Volvo FL 250': { id: 'volvo', visor: '#3c424e', stripe: '#2f8f6b', name: [0.6, 0.13, 1.19, 0.08] },
        'Mercedes-Benz Atego': { id: 'atego' },
        'Tatra Phoenix': { id: 'tatra', visor: '#17635f', name: [0.62, 0.14, 1.6, 0.05] }
    };
    const find = v => { if (v.paint || (v.type !== 'van' && v.type !== 'solo')) return null; const n = Object.keys(MORE).find(x => String(v.model).startsWith(x)), look = n && getTruckLook(v.model); return look ? { ...look, ...MORE[n] } : null; };

    const stock = BASE_BUILD.truck;
    BASE_BUILD.truck = function (k, v, part = 'cab') {
        const s = part === 'cab' && find(v);
        return s ? void (v.type === 'van' ? van(k, s) : solo(k, s)) : stock.call(this, k, v, part);
    };
    const stockPlate = window.getTruckPlate;
    window.getTruckPlate = function (v) {
        const s = find(v); if (!s) return stockPlate(v);
        if (!s.name || !s.plate) return null;
        const [w, h, y, off, bg] = s.name; return { text: s.plate, w, h, y, z: (v.type === 'van' ? 2.43 : 4.045) + off, bg: bg || coal, fg: white };
    };
})();
