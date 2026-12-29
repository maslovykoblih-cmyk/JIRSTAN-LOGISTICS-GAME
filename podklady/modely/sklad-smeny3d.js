// ============================================================
// SMĚNY NA JEŠTĚRCE: sedm druhů práce
// Jízda, narážení, nabírání i kamera jsou stejné jako v play() ze sklad3d.js, mění se jen úkol.
// Potřebuje sklad3d.js a sklad-zbozi3d.js.
//   const smeny = createSkladSmeny(THREE, hala, zbozi);
//   const hra = smeny.play('trideni', { cold: 1, on(událost, co) {} });   // hra.input(x, y), hra.act()
//   smeny.update(dt);  // z onFrame haly
// Události: near, pick, put, bump, wrong (jiný pruh), clink (sklo cinklo), done. Čas neběží, nic se nerozbije.
// ============================================================

const SKLAD_SMENY = {
    prijem: { n: 'Příjem', say: 'Vylož dodávku. Každá paleta má svůj regál.', pack: 'food', legs: [['firm', 'rack:food', 'food'], ['firm', 'season', 'season'], ['firm', 'rack:electronics', 'electronics'], ['firm', 'rack:fresh_food', 'fresh_food']] },
    vydej: { n: 'Výdej', say: 'Nalož naše auto podle seznamu.', pack: 'sudy', legs: [['rack:parts', 'mine', 'parts'], ['season', 'mine', 'season'], ['pad:1', 'mine', 'sudy'], ['pad:0', 'mine', 'prepravky']] },
    dilna: { n: 'Díly do servisu', say: 'Přivez na polici pneumatiky, olej a baterie.', pack: 'pneu', legs: [['firm', 'shelf', 'pneu'], ['firm', 'shelf', 'olej'], ['firm', 'shelf', 'baterie']] },
    krehke: { n: 'Křehké zboží', say: 'Vezeš sklo. V zatáčkách pomalu, jinak to cinká.', pack: 'sklo', legs: [['pad:0', 'mine', 'sklo'], ['firm', 'mine', 'sklo'], ['pad:1', 'mine', 'sklo']] },
    trideni: { n: 'Třídění', say: 'Každá značka patří na svůj pruh.', pack: 'kruh', legs: [['firm', 'lanes', 'trojuhelnik'], ['firm', 'lanes', 'kruh'], ['firm', 'lanes', 'ctverec'], ['firm', 'lanes', 'kruh'], ['firm', 'lanes', 'trojuhelnik']] },
    dlouhe: { n: 'Dlouhé kusy', say: 'Trubky jsou široké. Projeď brankami rovně.', pack: 'trubky', legs: [['pipes', 'stand', 'trubky'], ['pipes', 'stand', 'trubky']] },
    inventura: { n: 'Inventura', say: 'Tři palety stojí jinde, než mají. Najdi je.', pack: 'parts', legs: [['lost:0', 'rack:food', 'food'], ['lost:1', 'rack:electronics', 'electronics'], ['lost:2', 'rack:parts', 'parts']] }
};

function createSkladSmeny(T, hall, zbozi) {
    const PI = Math.PI, L = -15, R = 14.5, B = -9, F = 8.5, fk = hall.fork, HOME = { x: 10.2, z: 5.6, a: PI, y: 0 }, DOCK = { firm: -4.6, mine: 3.8 }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
    const root = new T.Group(); hall.scene.add(root); let G = null, time = 0;
    const WALLS = [[L, 10.6, B, -6.45], [10.6, R, B, -6.45], [L, -13.3, -4.5, 0.05], [-13.4, -10.6, 3.4, 4.6], [-10.45, -9.95, 1.65, 2.15], [-6.8, -2.8, 3, 4.6], [-1.5, 1.5, 2.75, 4.9], [3.8, 6.6, 5, 6.3], [12.4, 13.2, 7.3, 7.9], [8.35, 8.85, 6.95, 7.45], [R - 1.25, R, -0.7, -0.1], [R - 2.65, R - 2.15, DOCK.mine - 2.85, DOCK.mine - 2.35], [R - 2.45, R - 1.95, DOCK.firm + 2.45, DOCK.firm + 2.95]];

    // --- Místa. x, z = kruh; a = kam ještěrka kouká; into = kolik popojede k paletě; back = kolik couvne; up = výška vidlí ---
    const pads = { 'pad:0': [-8.55, 1.0, 0], 'pad:1': [3.0, 1.0, 0], pipes: [6.6, 1.1, 0], 'lost:0': [-12.2, 7.1, -PI / 2], 'lost:1': [3.1, 1.2, 0], 'lost:2': [6.5, 2.4, 0] };
    function station(id) {
        const [n, q] = id.split(':'); if (n === 'rack') { const x = SKLAD_RACKS[q].x + 0.68, cold = q === 'fresh_food' && G.cold > 0; return { id, x, z: -3.7, a: PI, into: cold ? 0.65 : 1.4, back: 0.7, up: 1.72 }; }
        if (n === 'season') return { id, x: -10.35, z: zbozi.SE.z - 0.68, a: -PI / 2, into: 1.25, back: 0.9, up: 1.72 }; if (n === 'shelf') return { id, x: zbozi.SH.x - 0.68, z: -3.7, a: PI, into: 1.4, back: 0.7, up: 1.72 };
        if (n === 'firm') return { id, x: R - 3.6, z: DOCK.firm, a: PI / 2, into: 1.35, back: 0.2 }; if (n === 'mine') return { id, x: R - 3.6, z: DOCK.mine, a: PI / 2, into: 3, back: 0.2 };
        if (n === 'lane') { const k = G.lane[q]; return { id, mark: q, x: SKLAD_MARKS[q].x, z: -0.3, a: 0, into: k ? 0.2 : 1.5, back: 0.9 }; }
        if (n === 'stand') return { id, x: -9.6, z: -3.4, a: -PI / 2, into: G.stand ? 0.45 : 1.3, back: 1.2 };
        const [x, z, a] = pads[id]; return { id, x: x - Math.sin(a) * 2.55, z: z - Math.cos(a) * 2.55, a, into: 1.2, back: 0.6 };
    }
    // --- Zelené kruhy, čekající palety a náklad na vidlích ---
    const rings = [...Array(4)].map(() => { const g = zbozi.make(k => k.add('neon', '#2fe08a', new T.TorusGeometry(1.05, 0.07, 8, 40), 0, 0.05, 0, PI / 2), root), a = zbozi.make(k => k.add('neon', '#2fe08a', new T.ConeGeometry(0.34, 0.6, 20), 0, 0, 0, PI), g); g.visible = false; return { g, a }; });
    const hold = new T.Group(), load = new T.Group(); hold.add(load); hall.scene.add(hold); hold.visible = false; load.position.set(0, 0.08, 1.35);
    const sit = hold.updateMatrixWorld; hold.updateMatrixWorld = function (f) { hold.position.set(fk.x, fk.y, fk.z); hold.rotation.y = fk.a; hold.updateMatrix(); sit.call(hold, f); }; // náklad drží přesně na vidlích i mezi snímky
    const gates = zbozi.make(k => { for (const x of [3.3, -3.4]) for (const z of [-5.85, -0.95]) k.box('solid', '#ff8126', 0.5, 0.05, 0.5, x, 0, z).rock('solid', '#ff8126', 0.2, 0.8, x, 0.05, z, 18).cyl('solid', '#ffffff', 0.115, 0.15, 0.15, x, 0.32, z, 18); for (const x of [3.3, -3.4]) k.box('solid', '#ffc21a', 0.14, 0.014, 4.3, x, 0.004, -3.4); k.box('solid', '#c4935a', 0.16, 0.1, 3.0, -12.7, 0, -3.4).box('solid', '#c4935a', 0.16, 0.1, 3.0, -11.9, 0, -3.4); }, root); gates.visible = false;
    let props = []; const clear = () => { props.forEach(p => root.remove(p.g)); props = []; while (load.children.length) load.remove(load.children[0]); };
    const prop = (n, x, z, a, id) => { const g = zbozi.pack(n); g.position.set(x, 0.02, z); g.rotation.y = a; root.add(g); const wide = n === 'trubky' ? 1.8 : 0.6, side = Math.abs(Math.sin(a)) > 0.5, p = { g, id, box: side ? [x - 0.5, x + 0.5, z - wide, z + wide] : [x - wide, x + wide, z - 0.5, z + 0.5] }; props.push(p); return p; };
    const packOf = leg => leg.pack === 'season' ? zbozi.seasonId || 'food' : leg.pack;

    function play(id, q = {}) {
        stop(); const S = SKLAD_SMENY[id]; hall.play({ out: [], load: [] }); hall.stopPlay(); /* Mirek uhne z uličky */ Object.assign(fk, HOME, { ops: [], carry: null, rest: 1e9 });
        G = { id, on: q.on || (() => {}), cold: q.cold === undefined ? 1 : q.cold, legs: (q.legs || S.legs).filter(l => zbozi.seasonId || l[2] !== 'season').map(([from, to, pack]) => ({ from, to, pack, state: 'wait' })), now: null, lane: { kruh: 0, trojuhelnik: 0, ctverec: 0 }, stand: 0, ix: 0, iz: 0, v: 0, back: 0, bump: 0, clink: 0, near: null, turn: 0, shake: 0, since: 0, bumps: 0, clinks: 0, wrongs: 0 };
        zbozi.lanes(id === 'trideni'); gates.visible = id === 'dlouhe'; for (const l of G.legs) if (pads[l.from] && !props.some(p => p.id === l.from)) { const [x, z, a] = pads[l.from]; prop(packOf(l), x, z, a, l.from); } else if (l.from === 'firm' && !props.some(p => p.id === 'firm')) prop(packOf(l), R - 0.9, DOCK.firm, PI / 2, 'firm');
        follow(); hall.look('play', true);
        return { input(x, y) { if (!G) return; const l = Math.max(1, Math.hypot(x, y)); G.ix = x / l; G.iz = -y / l; }, act, aims, get near() { return G && G.near; }, get carry() { return G && G.now ? packOf(G.now) : ''; }, get speed() { return G ? Math.abs(G.v) : 0; }, get tasks() { return G ? G.legs.map(l => ({ pack: packOf(l), from: l.from, to: l.to, state: l.state })) : []; }, get result() { return G ? { bumps: G.bumps, clinks: G.clinks, wrongs: G.wrongs } : null; } };
    }
    function stop() { if (!G) return; G = null; clear(); hold.visible = gates.visible = false; zbozi.lanes(false); rings.forEach(r => { r.g.visible = false; }); Object.assign(fk, HOME, { ops: [], carry: null, rest: 3 }); }
    // Kam se dá jet. Zatoulaná paleta se prozradí, až je ještěrka blízko, nebo po chvíli hledání.
    function aims() {
        if (!G || fk.ops.length) return []; if (G.now) return G.now.to === 'lanes' ? Object.keys(SKLAD_MARKS).map(n => station('lane:' + n)) : [station(G.now.to)];
        const seen = new Set(), l = []; for (const q of G.legs) if (q.state === 'wait' && !seen.has(q.from)) { seen.add(q.from); const s = { ...station(q.from), leg: q }; if (q.from.startsWith('lost') && Math.hypot(s.x - fk.x, s.z - fk.z) > 4.6 && G.since < 30) continue; l.push(s); } return l;
    }
    const isAway = p => { const [a, b, c, d] = p.box, x = Math.max(a, Math.min(b, fk.x)), z = Math.max(c, Math.min(d, fk.z)); return Math.hypot(fk.x - x, fk.z - z) > 0.8; };
    function act() {
        if (!G || fk.ops.length || !G.near) return false; const s = G.near, leg = G.now || s.leg, putting = !!G.now;
        if (putting && s.mark && s.mark !== leg.pack) { G.wrongs++; G.on('wrong', { want: leg.pack, got: s.mark }); return false; }
        G.v = 0; G.near = null; G.on('near', null); const dx = Math.sin(s.a), dz = Math.cos(s.a), at = d => [s.x + dx * d, s.z + dz * d], me = G;
        fk.ops = [{ go: at(0) }, { face: s.a }, ...(s.up ? [{ lift: s.up }] : []), { go: at(s.into) }, { do: () => { if (G === me) (putting ? put : pick)(leg, s); } }, { go: at(-s.back), back: 1 }, { lift: 0.12 }, { do: () => { if (G !== me) return; G.on(putting ? 'put' : 'pick', { pack: packOf(leg), from: leg.from, to: leg.to }); if (G.legs.every(l => l.state === 'done')) G.on('done', { bumps: G.bumps, clinks: G.clinks, wrongs: G.wrongs }); } }]; return true;
    }
    const seasonBy = d => zbozi.season(zbozi.seasonId, Math.max(0, zbozi.seasonCount + d));
    function pick(leg, s) {
        leg.state = 'carry'; G.now = leg; G.since = 0; load.add(zbozi.pack(packOf(leg))); hold.visible = true; const [n, g] = s.id.split(':'); if (n === 'rack') hall.racks[g].want = Math.max(0, hall.racks[g].want - 1); else if (n === 'season') seasonBy(-1);
        const p = props.find(q => q.id === s.id); if (p) { root.remove(p.g); props.splice(props.indexOf(p), 1); } if (pads[s.id]) { const next = G.legs.find(l => l.state === 'wait' && l.from === s.id); if (next) G.later = { id: s.id, pack: packOf(next) }; }
    }
    function put(leg, s) {
        leg.state = 'done'; G.now = null; while (load.children.length) load.remove(load.children[0]); hold.visible = false; const [n, g] = s.id.split(':'), d = s.into + 1.35, x = s.x + Math.sin(s.a) * d, z = s.z + Math.cos(s.a) * d;
        if (n === 'rack') hall.racks[g].want++; else if (n === 'season') seasonBy(1); else if (n === 'shelf') zbozi.shelf((zbozi.shelfCount + 1) / 6); else if (n === 'lane') { G.lane[g]++; prop(leg.pack, x, z, s.a, 'done'); } else if (n === 'stand') { G.stand++; prop(leg.pack, x, z, s.a, 'done'); }
        const next = G.legs.find(l => l.state === 'wait' && l.from === 'firm'); if (next && !props.some(p => p.id === 'firm')) prop(packOf(next), R - 0.9, DOCK.firm, PI / 2, 'firm'); if (G.later) { const [px, pz, pa] = pads[G.later.id]; prop(G.later.pack, px, pz, pa, G.later.id); G.later = null; }
    }
    function steer(dt) { // stejné jako v sklad3d.js: páčka určuje směr, dozadu chvíli couvá, potom se otočí
        const pack = G.now && G.now.pack, wide = pack === 'trubky', glass = pack === 'sklo', m = Math.hypot(G.ix, G.iz), a0 = fk.a; let wish = 0; if (m > 0.12) { let d = wrap(Math.atan2(G.ix, G.iz) - fk.a); const rev = Math.abs(d) > 1.95 && G.back < 1.1; G.back = rev ? G.back + dt : Math.abs(d) > 1.2 ? G.back : 0; if (rev) d = wrap(d + PI); fk.a += Math.sign(d) * Math.min(Math.abs(d), (wide ? 1.9 : 2.9) * dt * (0.5 + m / 2)); wish = m * (rev ? -2.6 : (wide ? 3.4 : 4.8) * Math.max(0.12, Math.cos(d))); } else G.back = 0;
        G.v += (wish - G.v) * Math.min(1, dt * (wish ? 4 : 7)); fk.x += Math.sin(fk.a) * G.v * dt; fk.z += Math.cos(fk.a) * G.v * dt; fk.y += (0.12 - fk.y) * Math.min(1, dt * 5); G.bump -= dt; G.clink -= dt; let hit = 0;
        const solid = [...WALLS, ...props.filter(p => p.id !== 'done' || isAway(p)).map(p => p.box)]; if (gates.visible) for (const x of [3.3, -3.4]) for (const z of [-5.85, -0.95]) solid.push([x - 0.2, x + 0.2, z - 0.2, z + 0.2]);
        const parts = [[-0.1, 0.72, 0]]; if (!G.now) parts.push([1.1, 0.4, 0]); else if (wide) for (const s of [-1.5, -0.75, 0, 0.75, 1.5]) parts.push([1.35, 0.32, s]); else parts.push([1.35, 0.62, 0]);
        for (const [ahead, r, side] of parts) { const cx = fk.x + Math.sin(fk.a) * ahead + Math.cos(fk.a) * side, cz = fk.z + Math.cos(fk.a) * ahead - Math.sin(fk.a) * side; let px = 0, pz = 0; if (cx < L + r) px = L + r - cx; if (cx > R - r) px = R - r - cx; if (cz > F - r) pz = F - r - cz;
            for (const [a, b, c, d] of solid) { const nx = Math.max(a, Math.min(b, cx)), nz = Math.max(c, Math.min(d, cz)), dx = cx - nx, dz = cz - nz, l = Math.hypot(dx, dz); if (l >= r) continue; if (l > 0.001) { px += dx / l * (r - l); pz += dz / l * (r - l); } else { const s = [cx - a, b - cx, cz - c, d - cz], i = s.indexOf(Math.min(...s)); if (i < 2) px += (i ? 1 : -1) * (s[i] + r); else pz += (i > 2 ? 1 : -1) * (s[i] + r); } }
            fk.x += px; fk.z += pz; hit = Math.max(hit, Math.hypot(px, pz)); }
        const ring = () => { if (glass && G.clink <= 0) { G.clink = 1.3; G.clinks++; G.shake = 1; G.on('clink'); } };
        if (hit > 0.004) { if (Math.abs(G.v) > 2.2 && G.bump <= 0) { G.bump = 1.2; G.bumps++; G.on('bump'); ring(); } G.v *= Math.max(0, 1 - dt * 14); }
        G.turn += (Math.abs(wrap(fk.a - a0)) / Math.max(dt, 0.001) - G.turn) * Math.min(1, dt * 9); if (glass && G.turn > 1.2 && Math.abs(G.v) > 2.8) ring();
        let best = null, bd = 2.1; for (const q of aims()) { const d = Math.min(Math.hypot(q.x - fk.x, q.z - fk.z), Math.hypot(q.x - fk.x - Math.sin(fk.a), q.z - fk.z - Math.cos(fk.a)) + 0.3); if (d < bd) { bd = d; best = q; } } if ((best && best.id) !== (G.near && G.near.id)) { G.near = best; G.on('near', best); }
    }
    function follow() { Object.assign(hall.VIEWS.play, { x: Math.max(L + 3, Math.min(R + 1, fk.x)), z: Math.max(-4.5, Math.min(5, fk.z - 0.8)) }); }
    function update(dt) {
        if (!G) return false; time += dt; if (!fk.ops.length) { if (!G.now) G.since += dt; steer(dt); } follow(); G.shake = Math.max(0, G.shake - dt * 1.4); load.rotation.z = Math.sin(time * 26) * 0.045 * G.shake;
        const l = aims(); rings.forEach(({ g, a }, i) => { const q = l[i]; g.visible = !!q; if (!q) return; const s = 1 + Math.sin(time * 4) * 0.06; g.position.set(q.x, 0, q.z); g.scale.set(s, 1, s); a.position.y = 2.6 + Math.sin(time * 4) * 0.18; }); return true;
    }
    return { play, stop, update, station: id => G && station(id), get on() { return !!G; }, dispose() { stop(); hall.scene.remove(root, hold); } };
}
