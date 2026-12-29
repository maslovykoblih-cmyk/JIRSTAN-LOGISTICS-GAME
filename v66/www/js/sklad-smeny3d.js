// ============================================================
// SMĚNY NA JEŠTĚRCE: sedm druhů práce a živá jízda
// Řízení je stejné jako v play() ze sklad3d.js. Navíc: vidle zvedá hráč podržením tlačítka, dvě palety najednou,
// klakson, kocour, úklidový robot, kaluž, ztracené balíčky a přání skladníka.
// Potřebuje sklad3d.js a sklad-zbozi3d.js.
//   const smeny = createSkladSmeny(THREE, hala, zbozi);
//   const hra = smeny.play('trideni', { cold: 1, on(událost, co) {} });
//   hra.input(x, y); hra.act(); hra.hold(true / false); hra.horn();   // act = tlačítko stisknuto, hold = drží se
//   smeny.update(dt);  // z onFrame haly
// Události: near, lift (zvedej), exact (přesně), pick, put, bump, wrong, clink (sklo), wobble (dvě palety se kymácí),
//   horn, cat, catrun, robot, puddle, slip, wiped, parcels, parcel, wish (přání splněno), done.
// Čas neběží, nic se nerozbije, zvedání nejde pokazit.
// ============================================================

const SKLAD_SMENY = {
    prijem: { n: 'Příjem', say: 'Vylož dodávku. Každá paleta má svůj regál.', pack: 'food', two: 1, legs: [['firm', 'rack:food', 'food'], ['firm', 'season', 'season'], ['firm', 'rack:electronics', 'electronics'], ['firm', 'rack:fresh_food', 'fresh_food']] },
    vydej: { n: 'Výdej', say: 'Nalož naše auto podle seznamu.', pack: 'sudy', two: 1, legs: [['rack:parts', 'mine', 'parts'], ['season', 'mine', 'season'], ['pad:1', 'mine', 'sudy'], ['pad:0', 'mine', 'prepravky']] },
    dilna: { n: 'Díly do servisu', say: 'Přivez na polici pneumatiky, olej a baterie.', pack: 'pneu', two: 1, legs: [['firm', 'shelf', 'pneu'], ['firm', 'shelf', 'olej'], ['firm', 'shelf', 'baterie']] },
    krehke: { n: 'Křehké zboží', say: 'Vezeš sklo. V zatáčkách pomalu, jinak to cinká.', pack: 'sklo', legs: [['pad:0', 'mine', 'sklo'], ['firm', 'mine', 'sklo'], ['pad:1', 'mine', 'sklo']] },
    trideni: { n: 'Třídění', say: 'Každá značka patří na svůj pruh.', pack: 'kruh', two: 1, legs: [['firm', 'lanes', 'trojuhelnik'], ['firm', 'lanes', 'kruh'], ['firm', 'lanes', 'ctverec'], ['firm', 'lanes', 'kruh'], ['firm', 'lanes', 'trojuhelnik']] },
    dlouhe: { n: 'Dlouhé kusy', say: 'Trubky jsou široké. Projeď brankami rovně.', pack: 'trubky', legs: [['pipes', 'stand', 'trubky'], ['pipes', 'stand', 'trubky']] },
    inventura: { n: 'Inventura', say: 'Tři palety stojí jinde, než mají. Najdi je.', pack: 'parts', legs: [['lost:0', 'rack:food', 'food'], ['lost:1', 'rack:electronics', 'electronics'], ['lost:2', 'rack:parts', 'parts']] }
};

// Přání skladníka: jedno na směnu, nepovinné. ok = splněno, bad = už to nejde.
const SKLAD_PRANI = {
    presne: { n: 'Zvedni vidle dvakrát přesně', for: ['prijem', 'dilna', 'inventura'], ok: g => g.exact >= 2, k: g => Math.min(2, g.exact) + '/2' },
    dve: { n: 'Odvez dvě palety najednou', for: ['prijem', 'vydej', 'dilna', 'trideni'], ok: g => g.doubles > 0 },
    balicky: { n: 'Posbírej ztracené balíčky', for: ['prijem', 'vydej', 'trideni', 'dlouhe', 'krehke', 'inventura'], ok: g => g.parcels >= 4, k: g => g.parcels + '/4' },
    kocour: { n: 'Zatrub na kocoura, ať uhne', for: ['vydej', 'dilna', 'dlouhe', 'krehke', 'trideni'], ok: g => g.shoo > 0 },
    cisto: { n: 'Projeď to bez ťuknutí', for: ['vydej', 'krehke', 'dlouhe', 'dilna'], ok: g => g.ended && !g.bumps && !g.clinks, bad: g => g.bumps + g.clinks > 0 }
};

function createSkladSmeny(T, hall, zbozi) {
    const PI = Math.PI, L = -15, R = 14.5, B = -9, F = 8.5, fk = hall.fork, HOME = { x: 10.2, z: 5.6, a: PI, y: 0 }, DOCK = { firm: -4.6, mine: 3.8 }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
    const root = new T.Group(); hall.scene.add(root); let G = null, time = 0;
    const WALLS = [[L, 10.6, B, -6.45], [10.6, R, B, -6.45], [L, -13.3, -4.5, 0.05], [-13.4, -10.6, 3.4, 4.6], [-10.45, -9.95, 1.65, 2.15], [-6.8, -2.8, 3, 4.6], [-1.5, 1.5, 2.75, 4.9], [3.8, 6.6, 5, 6.3], [12.4, 13.2, 7.3, 7.9], [8.35, 8.85, 6.95, 7.45], [R - 1.25, R, -0.7, -0.1], [R - 2.65, R - 2.15, DOCK.mine - 2.85, DOCK.mine - 2.35], [R - 2.45, R - 1.95, DOCK.firm + 2.45, DOCK.firm + 2.95]];

    // --- Místa. x, z = kruh; a = kam ještěrka kouká; into = kolik popojede k paletě; back = kolik couvne; up = výška vidlí ---
    const pads = { 'pad:0': [-8.55, 1.0, 0], 'pad:1': [3.0, 1.0, 0], pipes: [6.6, 1.1, 0], 'lost:0': [-12.2, 7.1, -PI / 2], 'lost:1': [3.1, 1.2, 0], 'lost:2': [6.5, 2.4, 0] };
    function station(id, to) {
        const [n, q] = id.split(':'), putting = !!to || (to === undefined && G.hold.some(l => l.to === id));
        // Do regálu se jede k opravdovému místu: jiný sloupec i patro podle toho, co je zrovna volné
        if (n === 'rack') { const r = hall.racks[q], cold = q === 'fresh_food' && G.cold > 0, max = 4 * hall.levels - 1; let i = putting ? r.want : r.want - 1; if (SKLAD_RACKS[q].x < -11 && i % 4 === 0) { r.want++; i++; } /* krajní sloupec je za sezónním regálem */ i = Math.max(0, Math.min(max, i)); return { id, slot: i, x: SKLAD_RACKS[q].x + (i % 4 - 1.5) * 1.37, z: -3.7, a: PI, into: cold ? 0.65 : 2.5, back: 0.7, up: Math.floor(i / 4) * 1.72 + 0.12 }; }
        if (n === 'season') { const [, y, z] = zbozi.next('season', putting); return { id, x: -10.35, z, a: -PI / 2, into: 2.4, back: 0.9, up: y }; }
        if (n === 'shelf') { const [, y] = zbozi.next('shelf', putting); return { id, x: zbozi.SH.x - 0.68, z: -2.9, a: PI, into: 3.3, back: 0.4, up: y }; }
        if (n === 'firm') return { id, x: R - 3.6, z: DOCK.firm, a: PI / 2, into: 1.35, back: 0.2 }; if (n === 'mine') return { id, x: R - 3.6, z: DOCK.mine, a: PI / 2, into: 3, back: 0.2 };
        if (n === 'lane') { const k = G.lane[q]; return { id, mark: q, x: SKLAD_MARKS[q].x, z: -0.3, a: 0, into: k ? 0.2 : 1.5, back: 0.9 }; }
        if (n === 'stand') return { id, x: -9.6, z: -3.4, a: -PI / 2, into: G.stand ? 0.45 : 1.3, back: 1.2 };
        const [x, z, a] = pads[id]; return { id, x: x - Math.sin(a) * 2.55, z: z - Math.cos(a) * 2.55, a, into: 1.2, back: 0.6 };
    }
    // --- Zelené kruhy, čekající palety a náklad na vidlích ---
    const rings = [...Array(7)].map(() => { const g = zbozi.make(k => k.add('neon', '#2fe08a', new T.TorusGeometry(1.05, 0.07, 8, 40), 0, 0.05, 0, PI / 2), root), a = zbozi.make(k => k.add('neon', '#2fe08a', new T.ConeGeometry(0.34, 0.6, 20), 0, 0, 0, PI), g); g.visible = false; return { g, a }; });
    const hold = new T.Group(), load = new T.Group(); hold.add(load); hall.scene.add(hold); hold.visible = false; load.position.set(0, 0.08, 1.35);
    const sit = hold.updateMatrixWorld; hold.updateMatrixWorld = function (f) { hold.position.set(fk.x, fk.y, fk.z); hold.rotation.y = fk.a; hold.updateMatrix(); sit.call(hold, f); }; // náklad drží přesně na vidlích i mezi snímky
    const gates = zbozi.make(k => { for (const x of [3.3, -3.4]) for (const z of [-5.85, -0.95]) k.box('solid', '#ff8126', 0.5, 0.05, 0.5, x, 0, z).rock('solid', '#ff8126', 0.2, 0.8, x, 0.05, z, 18).cyl('solid', '#ffffff', 0.115, 0.15, 0.15, x, 0.32, z, 18); for (const x of [3.3, -3.4]) k.box('solid', '#ffc21a', 0.14, 0.014, 4.3, x, 0.004, -3.4); k.box('solid', '#c4935a', 0.16, 0.1, 3.0, -12.7, 0, -3.4).box('solid', '#c4935a', 0.16, 0.1, 3.0, -11.9, 0, -3.4); }, root); gates.visible = false;
    let props = []; const clear = () => { if (G && G.floor) root.remove(G.floor); props.forEach(p => root.remove(p.g)); props = []; while (load.children.length) load.remove(load.children[0]); };
    const prop = (n, x, z, a, id) => { const g = zbozi.pack(n); g.position.set(x, 0.02, z); g.rotation.y = a; root.add(g); const wide = n === 'trubky' ? 1.8 : 0.6, side = Math.abs(Math.sin(a)) > 0.5, p = { g, id, box: side ? [x - 0.5, x + 0.5, z - wide, z + wide] : [x - wide, x + wide, z - 0.5, z + 0.5] }; props.push(p); return p; };
    const packOf = leg => leg.pack === 'season' ? zbozi.seasonId || 'food' : leg.pack;

    // --- Vysunutý stožár a světelný rám na místě, kam mají vidle dojet ---
    const mast = zbozi.make(k => { for (const x of [-0.22, 0.22]) k.box('metal', '#a3adc0', 0.07, 2.1, 0.08, x, -1.3, 0.62); k.box('metal', '#a3adc0', 0.52, 0.08, 0.08, 0, 0.74, 0.62).box('gloss', '#ff8126', 0.52, 0.05, 0.1, 0, 0.68, 0.62); }, root); mast.visible = false;
    const frame = zbozi.make(k => { for (const x of [-0.66, 0.66]) k.box('neon', '#2fe08a', 0.07, 1.36, 0.07, x, 0, 0); for (const y of [0, 1.3]) k.box('neon', '#2fe08a', 1.39, 0.07, 0.07, 0, y, 0); }, root); frame.visible = false;

    // --- Kocour, úklidový robot, kaluž a ztracené balíčky ---
    const FUR = '#f08a3c', PALE = '#ffd9ae', cat = new T.Group(); root.add(cat);
    const catWalk = zbozi.make(k => { k.add('solid', FUR, new T.SphereGeometry(0.17, 16, 12).scale(0.85, 0.85, 1.7), 0, 0.33, 0).add('solid', FUR, new T.SphereGeometry(0.15, 16, 12), 0, 0.52, 0.33).add('solid', PALE, new T.SphereGeometry(0.07, 10, 8), 0, 0.48, 0.45); for (const s of [-1, 1]) k.add('solid', FUR, new T.ConeGeometry(0.06, 0.13, 4), s * 0.09, 0.68, 0.32).add('solid', '#1b1d24', new T.SphereGeometry(0.022, 8, 6), s * 0.055, 0.55, 0.465); for (let i = 0; i < 3; i++) k.add('solid', '#c9642a', new T.SphereGeometry(0.1, 10, 8).scale(1.2, 0.35, 0.35), 0, 0.46, -0.16 + i * 0.13); }, cat);
    const legs4 = [[-0.08, 0.17], [0.08, 0.17], [-0.08, -0.17], [0.08, -0.17]].map(([x, z]) => { const g = zbozi.make(k => k.cyl('solid', FUR, 0.04, 0.035, 0.24, 0, -0.24, 0, 8).add('solid', PALE, new T.SphereGeometry(0.045, 8, 6), 0, -0.22, 0.015), cat); g.position.set(x, 0.26, z); return g; });
    const tail = zbozi.make(k => k.add('solid', FUR, new T.CylinderGeometry(0.03, 0.045, 0.42, 8), 0, 0.2, 0).add('solid', PALE, new T.SphereGeometry(0.04, 8, 6), 0, 0.42, 0), cat); tail.position.set(0, 0.38, -0.27);
    const catSit = zbozi.make(k => { k.add('solid', FUR, new T.SphereGeometry(0.2, 16, 12).scale(1, 1.25, 1), 0, 0.23, -0.04).add('solid', PALE, new T.SphereGeometry(0.12, 12, 10).scale(1, 1.3, 0.6), 0, 0.25, 0.11).add('solid', FUR, new T.SphereGeometry(0.15, 16, 12), 0, 0.57, 0.06).add('solid', PALE, new T.SphereGeometry(0.07, 10, 8), 0, 0.53, 0.18); for (const s of [-1, 1]) k.add('solid', FUR, new T.ConeGeometry(0.06, 0.13, 4), s * 0.09, 0.73, 0.05).add('solid', '#1b1d24', new T.SphereGeometry(0.022, 8, 6), s * 0.055, 0.6, 0.195).add('solid', PALE, new T.SphereGeometry(0.05, 8, 6).scale(1, 0.7, 1.4), s * 0.08, 0.035, 0.16); k.add('solid', FUR, new T.TorusGeometry(0.17, 0.035, 8, 16, 2.6).rotateX(PI / 2), 0.05, 0.04, -0.12); }, cat);
    const bot = zbozi.make(k => { k.cyl('gloss', '#38b6b0', 0.42, 0.46, 0.34, 0, 0.1, 0, 28).cyl('solid', '#23283a', 0.48, 0.48, 0.09, 0, 0.05, 0, 28).cyl('gloss', '#ffffff', 0.3, 0.4, 0.14, 0, 0.44, 0, 28).box('solid', '#1b2440', 0.42, 0.17, 0.06, 0, 0.24, 0.42); for (const s of [-1, 1]) k.add('neon', '#7fe3ff', new T.SphereGeometry(0.042, 10, 8), s * 0.1, 0.33, 0.455); k.box('neon', '#7fe3ff', 0.13, 0.02, 0.02, 0, 0.265, 0.455).cyl('metal', '#8d97aa', 0.015, 0.015, 0.3, 0.18, 0.55, -0.12, 8).cyl('neon', '#ff9b2e', 0.05, 0.05, 0.08, 0.18, 0.85, -0.12, 10).cyl('solid', '#ffc21a', 0.17, 0.17, 0.05, -0.24, 0.0, 0.3, 14).cyl('solid', '#ffc21a', 0.17, 0.17, 0.05, 0.24, 0.0, 0.3, 14); }, root);
    const pool = zbozi.make(k => { for (const [x, z, a, b] of [[0, 0, 0.95, 0.7], [0.62, 0.24, 0.5, 0.4], [-0.58, -0.26, 0.55, 0.38]]) k.add('gloss', '#58b4e6', new T.CylinderGeometry(1, 1, 0.012, 30).scale(a, 1, b), x, 0.012, z); for (const [x, z] of [[-0.25, 0.1], [0.4, 0.1]]) k.add('gloss', '#d6f1ff', new T.CylinderGeometry(1, 1, 0.012, 20).scale(0.22, 1, 0.09), x, 0.02, z); }, root), sign = zbozi.make(k => { for (const s of [-1, 1]) k.add('gloss', '#ffc21a', new T.BoxGeometry(0.42, 0.72, 0.03), 0, 0.35, s * 0.12, s * -0.3).add('solid', '#1b2440', new T.ConeGeometry(0.08, 0.2, 3), 0, 0.38, s * 0.145, s * -0.3); }, root);
    const boxes = [...Array(4)].map((_, i) => zbozi.make(k => { const c = ['#cf4a80', '#2f7fd0', '#37b46a', '#ffc21a'][i]; k.box('solid', '#d8ac74', 0.46, 0.34, 0.38, 0, 0, 0).box('solid', c, 0.1, 0.345, 0.386, 0, 0, 0).box('solid', c, 0.466, 0.345, 0.09, 0, 0, 0); k.add('neon', c, new T.TorusGeometry(0.46, 0.03, 6, 30).rotateX(PI / 2), 0, -0.24, 0); }, root));
    const actors = [cat, bot, pool, sign, ...boxes], hide = () => actors.forEach(g => { g.visible = false; }); hide();

    const strong = { zahrada: 0, hracky: 0, skola: 0, sklo: 0, napoje: 1 }, tall = {}, tallOf = n => { if (!tall[n]) { const g = zbozi.pack(n); tall[n] = new T.Box3().setFromObject(g).max.y; } return tall[n]; };
    // Náklad na vidlích: pevnější paleta dole, křehčí nahoře
    function pile() { while (load.children.length) load.remove(load.children[0]); const l = G ? G.hold.filter(q => q !== G.aside).map(packOf).sort((a, b) => (strong[b] === undefined ? 2 : strong[b]) - (strong[a] === undefined ? 2 : strong[a])) : []; let y = 0; l.forEach(n => { const g = zbozi.pack(n); g.position.y = y; y += tallOf(n); load.add(g); }); hold.visible = l.length > 0; }

    function play(id, q = {}) {
        stop(); const S = SKLAD_SMENY[id]; hall.play({ out: [], load: [] }); hall.stopPlay(); /* Mirek uhne z uličky */ Object.assign(fk, HOME, { ops: [], carry: null, rest: 1e9 });
        const wishes = Object.keys(SKLAD_PRANI).filter(k => SKLAD_PRANI[k].for.includes(id)), wish = q.wish === undefined ? wishes[Math.floor(Math.random() * wishes.length)] : q.wish;
        G = { id, on: q.on || (() => {}), cold: q.cold === undefined ? 1 : q.cold, two: !!S.two, legs: (q.legs || S.legs).filter(l => zbozi.seasonId || l[2] !== 'season').map(([from, to, pack]) => ({ from, to, pack, state: 'wait' })), hold: [], aside: null, lift: null, held: false, lane: { kruh: 0, trojuhelnik: 0, ctverec: 0 }, stand: 0, ix: 0, iz: 0, v: 0, dir: HOME.a, fast: 0, back: 0, bump: 0, clink: 0, near: null, turn: 0, shake: 0, lean: 0, wob: 0, slip: 0, since: 0, bumps: 0, clinks: 0, wrongs: 0, wobbles: 0, exact: 0, doubles: 0, parcels: 0, shoo: 0, ended: false, wish, wished: false, ev: null, wait: 2.5, bag: [] };
        if (!q.legs && !['dlouhe', 'krehke'].includes(id)) for (let i = G.legs.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [G.legs[i], G.legs[j]] = [G.legs[j], G.legs[i]]; }
        G.plan = (q.events || ['kocour', 'kaluz', 'balicky', 'robot'].sort(() => Math.random() - 0.5)).slice(); if (['kocour', 'balicky'].includes(wish)) G.plan = [wish, ...G.plan.filter(e => e !== wish)];
        zbozi.lanes(id === 'trideni'); gates.visible = id === 'dlouhe'; for (const l of G.legs) if (pads[l.from] && !props.some(p => p.id === l.from)) { const [x, z, a] = pads[l.from]; prop(packOf(l), x, z, a, l.from); } else if (l.from === 'firm') waitFirm();
        follow(); hall.look('play', true);
        return { input(x, y) { if (!G) return; const l = Math.max(1, Math.hypot(x, y)); G.ix = x / l; G.iz = -y / l; }, act, horn, hold(on) { if (G) G.held = !!on; }, auto() { if (G && G.lift) G.lift.auto = true; }, aims, get near() { return G && G.near; }, get carry() { return G && G.hold.length ? packOf(G.hold[0]) : ''; }, get count() { return G ? G.hold.length : 0; }, get speed() { return G ? Math.abs(G.v) : 0; },
            get lift() { return G && G.lift ? { y: fk.y, up: G.lift.up, max: G.lift.up + 0.9, ok: Math.abs(fk.y - G.lift.up) <= OK } : null; },
            get wish() { if (!G || !G.wish) return null; const w = SKLAD_PRANI[G.wish]; return { id: G.wish, n: w.n, k: w.k ? w.k(G) : '', state: G.wished ? 'ok' : w.bad && w.bad(G) ? 'bad' : '' }; },
            get event() { return G && G.ev ? G.ev.kind : ''; }, get tasks() { return G ? G.legs.map(l => ({ pack: packOf(l), from: l.from, to: l.to, state: l.state })) : []; }, get result() { return G ? result() : null; } };
    }
    const result = () => ({ bumps: G.bumps, clinks: G.clinks, wrongs: G.wrongs, wobbles: G.wobbles, exact: G.exact, doubles: G.doubles, parcels: G.parcels, wish: G.wish ? SKLAD_PRANI[G.wish].n : '', wished: G.wished });
    function stop() { if (!G) return; clear(); G = null; hide(); hold.visible = gates.visible = mast.visible = frame.visible = false; zbozi.lanes(false); rings.forEach(r => { r.g.visible = false; }); follow(); Object.assign(fk, HOME, { ops: [], carry: null, rest: 3 }); }
    function waitFirm() { const n = G.legs.find(l => l.state === 'wait' && l.from === 'firm'); if (n && !props.some(p => p.id === 'firm')) prop(packOf(n), R - 0.9, DOCK.firm, PI / 2, 'firm'); }

    // Kam se dá jet: cíle nákladu, a když je na vidlích jedna paleta a směna to dovolí, i pro druhou.
    // Zatoulaná paleta se prozradí, až je ještěrka blízko, nebo po chvíli hledání.
    function aims() {
        if (!G || fk.ops.length || G.lift || G.ended) return []; const l = [], add = s => { if (!l.some(q => q.id === s.id)) l.push(s); };
        for (const h of G.hold) if (h.to === 'lanes') Object.keys(SKLAD_MARKS).forEach(n => add(station('lane:' + n))); else add(station(h.to, true));
        if (G.hold.length < (G.two ? 2 : 1)) for (const q of G.legs) if (q.state === 'wait') { const s = { ...station(q.from, false), leg: q, more: G.hold.length > 0 }; if (q.from.startsWith('lost') && Math.hypot(s.x - fk.x, s.z - fk.z) > 4.6 && G.since < 30) continue; add(s); } return l;
    }
    const isAway = p => { const [a, b, c, d] = p.box, x = Math.max(a, Math.min(b, fk.x)), z = Math.max(c, Math.min(d, fk.z)); return Math.hypot(fk.x - x, fk.z - z) > 0.8; };
    const OK = 0.26, GOOD = 0.11;
    function act() {
        if (!G || fk.ops.length || G.lift || G.ended || !G.near) return false; const s = G.near, putting = !s.leg;
        if (putting && s.mark && !G.hold.some(h => h.pack === s.mark)) { G.wrongs++; G.on('wrong', { want: G.hold[0].pack, got: s.mark }); return false; }
        const legs = !putting ? [s.leg] : s.id === 'mine' ? G.hold.filter(h => h.to === 'mine') : [G.hold.find(h => s.mark ? h.pack === s.mark : h.to === s.id)];
        G.v = 0; G.near = null; G.on('near', null); const dx = Math.sin(s.a), dz = Math.cos(s.a), at = d => [s.x + dx * d, s.z + dz * d], me = G, high = s.up > 0.6, other = G.hold.find(h => !legs.includes(h));
        // Druhá paleta počká na zemi vedle, aby se první vešla do regálu nebo na pruh. Při nakládání ze země se jen zvedne a posadí navrch.
        const park = other && (putting || s.up !== undefined), over = other && !park ? tallOf(packOf(s.leg)) + 0.16 : 0.12; let put2 = null;
        const rest = [{ go: at(s.into) }, { do: () => { if (G === me) legs.forEach(l => (putting ? put : pick)(l, s)); } }, { go: at(-s.back), back: 1 }, { lift: 0.12 }, { do: () => { if (G !== me) return; if (put2) { root.remove(put2); put2 = null; } G.aside = null; pile(); G.on(putting ? 'put' : 'pick', { pack: packOf(legs[0]), from: legs[0].from, to: legs[0].to, count: G.hold.length }); if (G.hold.length === 2 && !putting) { G.doubles++; wishes(); } G.wait = Math.min(G.wait, 1.2); if (G.legs.every(l => l.state === 'done')) { G.ended = true; wishes(); G.on('done', result()); } } }];
        const aside = () => { if (G !== me || !park) return; G.aside = other; put2 = zbozi.pack(packOf(other)); const side = s.a === PI ? (s.x > 11 ? 1 : -1) : -1; put2.position.set(s.x + dz * 1.5 * side - dx * 0.4, 0.02, s.z - dx * 1.5 * side - dz * 0.4); put2.rotation.y = s.a; root.add(put2); me.floor = put2; pile(); };
        fk.ops = [{ go: at(0) }, { face: s.a }, { do: aside }, ...(high ? [{ do: () => { if (G !== me) return; G.lift = { up: s.up, rest, s, asked: 0 }; const d = s.into + 1.35; frame.position.set(s.x + dx * (d - 0.6), s.up - 0.02, s.z + dz * (d - 0.6)); frame.rotation.y = s.a; G.on('lift', { up: s.up }); } }] : [{ lift: over }, ...rest])]; return true;
    }
    // Zvedání: drží se = vidle jedou nahoru, u cíle zpomalí. Puštěno v zeleném = hotovo. Moc vysoko = samy sjedou. Pokazit to nejde.
    function lifting(dt) {
        const l = G.lift, d = l.up - fk.y, near = Math.abs(d) <= OK; if (l.auto ? d > 0.02 : G.held) { l.moved = true; fk.y = Math.min(l.up + 0.9, fk.y + (Math.abs(d) < 0.55 ? 1.0 : 2.5) * dt); return; }
        if (!l.moved && !l.auto) return; if (near) { const good = !l.auto && !l.over && Math.abs(d) <= GOOD; if (good) { G.exact++; G.on('exact', { n: G.exact }); wishes(); } fk.ops = [{ lift: l.up }, ...l.rest]; G.lift = null; } else if (d < 0) { l.over = true; fk.y = Math.max(l.up, fk.y - 1.1 * dt); }
    }
    function pick(leg, s) {
        leg.state = 'carry'; G.hold.push(leg); G.since = 0; pile(); const [n, g] = s.id.split(':'); if (n === 'rack') { const r = hall.racks[g]; r.want = Math.max(0, r.want - 1); r.now[s.slot] = 0; r.dirty = true; } else if (n === 'season') zbozi.move('season', -1); else if (n === 'shelf') zbozi.move('shelf', -1);
        const p = props.find(q => q.id === s.id); if (p) { root.remove(p.g); props.splice(props.indexOf(p), 1); } if (pads[s.id]) { const next = G.legs.find(l => l.state === 'wait' && l.from === s.id); if (next) G.later = { id: s.id, pack: packOf(next) }; } else if (n === 'firm') G.supply = 1.6;
    }
    function put(leg, s) {
        leg.state = 'done'; G.hold.splice(G.hold.indexOf(leg), 1); pile(); const [n, g] = s.id.split(':'), d = s.into + 1.35, x = s.x + Math.sin(s.a) * d, z = s.z + Math.cos(s.a) * d;
        if (n === 'rack') { const r = hall.racks[g]; r.now[s.slot] = 1; r.want = Math.min(4 * hall.levels, r.want + 1); r.dirty = true; } else if (n === 'season') zbozi.move('season', 1); else if (n === 'shelf') zbozi.move('shelf', 1, packOf(leg)); else if (n === 'lane') { G.lane[g]++; prop(leg.pack, x, z, s.a, 'done'); } else if (n === 'stand') { G.stand++; prop(leg.pack, x, z, s.a, 'done'); }
        waitFirm(); if (G.later) { const [px, pz, pa] = pads[G.later.id]; prop(G.later.pack, px, pz, pa, G.later.id); G.later = null; }
    }
    function wishes() { if (G.wish && !G.wished && SKLAD_PRANI[G.wish].ok(G)) { G.wished = true; G.on('wish', { n: SKLAD_PRANI[G.wish].n }); } }

    // --- Co se děje v hale: vždy nejvýš jedna věc, další až po chvíli ---
    const far = (x, z) => Math.hypot(x - fk.x, z - fk.z), clearAt = (x, z, r) => [...WALLS, ...props.map(p => p.box), ...(gates.visible ? [[3, 3.6, -6.2, -0.6], [-3.7, -3.1, -6.2, -0.6]] : [])].every(([a, b, c, d]) => Math.hypot(x - Math.max(a, Math.min(b, x)), z - Math.max(c, Math.min(d, z))) > r);
    function spot(r, min = 3, taken = []) { // volné místo na cestě mezi ještěrkou a cílem, jinak kdekoli v uličce
        const l = aims(), q = l.length ? l[Math.floor(Math.random() * l.length)] : { x: 0, z: -2 }; for (let i = 0; i < 60; i++) { const u = 0.35 + Math.random() * 0.5, wide = i > 25, x = wide ? -9 + Math.random() * 18 : fk.x + (q.x - fk.x) * u + (Math.random() - 0.5) * 2, z = wide ? -4.6 + Math.random() * 6 : Math.max(-4.4, Math.min(0.8, fk.z + (q.z - fk.z) * u + (Math.random() - 0.5) * 2)); if (Math.abs(x) < 10 && far(x, z) > min && clearAt(x, z, r) && taken.every(t => Math.hypot(t[0] - x, t[1] - z) > 1.8)) return [x, z]; } return null;
    }
    function begin() {
        if (!G.plan.length) { G.plan = ['kocour', 'kaluz', 'robot'].filter(e => e !== G.last).sort(() => Math.random() - 0.5); G.wait = 9; return; } const kind = G.plan.shift(); G.last = kind;
        if (kind === 'balicky') { const l = []; for (let i = 0; i < 4; i++) { const p = spot(0.9, 2, l); if (p) l.push(p); } if (l.length < 4) { G.plan.push(kind); G.wait = 2; return; } l.forEach(([x, z], i) => { boxes[i].position.set(x, 0.3, z); boxes[i].visible = true; }); G.found = 0; G.wait = 7; G.on('parcels'); return; }
        const p = spot(kind === 'kaluz' ? 1.3 : 0.8); if (!p) { G.plan.push(kind); G.wait = 2; return; }
        if (kind === 'kocour') { const e = G.ev = { kind, x: p[0] < 0 ? -1.9 : 3.2, z: 7.6, to: p, t: 0, step: 'walk', a: PI }; cat.position.set(e.x, 0, e.z); cat.visible = true; G.on('cat'); }
        else { G.ev = { kind, x: 9.6, z: 6.6, to: p, t: 0, step: kind === 'kaluz' ? 'wet' : 'drive', a: PI, n: 0 }; if (kind === 'kaluz') { pool.position.set(p[0], 0, p[1]); pool.scale.set(0.01, 1, 0.01); sign.position.set(p[0] + 1.25, 0, p[1] + 0.75); pool.visible = sign.visible = true; G.on('puddle'); } else { bot.position.set(G.ev.x, 0, G.ev.z); bot.visible = true; G.on('robot'); } }
    }
    const roll = (e, x, z, v, dt, w = 6) => { const dx = x - e.x, dz = z - e.z, d = Math.hypot(dx, dz); if (d < 0.08) return true; e.a += wrap(Math.atan2(dx, dz) - e.a) * Math.min(1, dt * w); const s = Math.min(d, v * dt); e.x += dx / d * s; e.z += dz / d * s; return false; };
    function end() { hideOne(); G.ev = null; G.wait = 5 + Math.random() * 4; } const hideOne = () => { cat.visible = bot.visible = pool.visible = sign.visible = false; };
    function happen(dt) {
        if (G.ended) return; const e = G.ev; boxes.forEach((b, i) => { if (!b.visible) return; b.rotation.y = time * 1.4 + i; b.position.y = 0.3 + Math.sin(time * 3 + i) * 0.06; if (Math.min(far(b.position.x, b.position.z), Math.hypot(b.position.x - fk.x - Math.sin(fk.a) * 1.2, b.position.z - fk.z - Math.cos(fk.a) * 1.2)) < 1.05) { b.visible = false; G.parcels++; G.on('parcel', { n: ++G.found, of: 4 }); wishes(); } });
        if (!e) { G.wait -= dt; if (G.wait < 0 && !fk.ops.length && !G.lift) begin(); return; } e.t += dt;
        if (e.kind === 'kocour') {
            if (e.step === 'walk' && roll(e, ...e.to, 1.5, dt)) { e.step = 'sit'; e.t = 0; }
            if (e.step !== 'run' && far(e.x, e.z) < (e.step === 'sit' ? 1.75 : 1.5) && Math.abs(G.v) > 0.3) flee(e, false); if (e.step === 'sit') { e.a += wrap(Math.atan2(fk.x - e.x, fk.z - e.z) - e.a) * Math.min(1, dt * 3); if (e.t > 22) { e.step = 'leave'; } }
            if (e.step === 'leave' && roll(e, 3.2, 7.8, 1.6, dt)) return end(); if (e.step === 'run' && roll(e, ...(e.path[0]), 5.6, dt, 12)) { e.path.shift(); if (!e.path.length) return end(); }
            const sit = e.step === 'sit', run = e.step === 'run', w = run ? 17 : 9; catSit.visible = sit; catWalk.visible = tail.visible = !sit; legs4.forEach((g, i) => { g.visible = !sit; g.rotation.x = Math.sin(time * w + (i === 0 || i === 3 ? 0 : PI)) * (run ? 0.9 : 0.5); }); tail.rotation.set(run ? -1.3 : -0.35, 0, Math.sin(time * 3) * 0.3); cat.position.set(e.x, run ? Math.abs(Math.sin(time * 8.5)) * 0.14 : 0, e.z); cat.rotation.set(sit ? Math.max(0, Math.sin(time * 1.3)) * 0.05 : 0, e.a, 0); cat.scale.setScalar(1.25);
        } else {
            if (e.kind === 'kaluz') { const k = e.dry === undefined ? Math.min(1, pool.scale.x + dt * 1.2) : Math.max(0.01, 1 - e.dry); pool.scale.set(k, 1, k); if (e.dry === undefined && G.slip <= 0 && Math.abs(G.v) > 2 && far(...e.to) < 1.05) { G.slip = 0.85; G.skid = (Math.random() < 0.5 ? -1 : 1); G.on('slip'); } if (e.step === 'wet' && e.t > 14) { e.step = 'drive'; bot.visible = true; } }
            if (bot.visible) { const ahead = far(e.x, e.z) < 2.1 && e.step !== 'home', shy = e.shy > 0; e.shy = (e.shy || 0) - dt; if (shy) roll(e, ...e.off, 2.6, dt); else if (ahead && Math.abs(G.v) > 0.2) e.stop = 0.7; else if ((e.stop = (e.stop || 0) - dt) > 0) { /* stojí a dává přednost */ }
                else if (e.step === 'drive' && roll(e, ...e.to, 1.5, dt)) { if (e.kind === 'kaluz') { e.step = 'mop'; e.dry = 0; } else if (++e.n > 3) e.step = 'home'; else e.to = spot(0.9, 2) || [0, -2.6]; }
                else if (e.step === 'mop') { e.dry += dt * 0.45; e.a += dt * 5; if (e.dry >= 1) { pool.visible = sign.visible = false; e.step = 'home'; G.on('wiped'); } } else if (e.step === 'home' && roll(e, 9.6, 7.6, 1.9, dt)) return end();
                bot.position.set(e.x, 0, e.z); bot.rotation.set(0, e.a, Math.sin(time * 9) * 0.015); }
        }
    }
    function flee(e, horned) { e.step = 'run'; e.path = [[e.x + (e.x < 0 ? -1.6 : 1.6), Math.max(-1, e.z + 1.6)], [3.2, 6.2], [3.2, 7.9]]; G.on('catrun', { horned }); if (horned) { G.shoo++; wishes(); } }
    function horn() { if (!G) return; G.on('horn'); const e = G.ev; if (!e || far(e.x, e.z) > 7.5) return; if (e.kind === 'kocour' && e.step !== 'run') flee(e, true); else if (bot.visible && e.step !== 'home') { const s = Math.sin(fk.a) * (e.z - fk.z) - Math.cos(fk.a) * (e.x - fk.x) > 0 ? -1 : 1; e.off = [e.x + Math.cos(fk.a) * 2.2 * s, e.z - Math.sin(fk.a) * 2.2 * s]; if (!clearAt(...e.off, 0.6)) e.off = [e.x - Math.cos(fk.a) * 2.2 * s, e.z + Math.sin(fk.a) * 2.2 * s]; e.shy = 1.4; } }

    function steer(dt) { // základ stejný jako v sklad3d.js: páčka určuje směr, dozadu chvíli couvá, potom se otočí
        const n = G.hold.length, pack = n && G.hold[0].pack, wide = pack === 'trubky', glass = pack === 'sklo', two = n > 1, m = Math.hypot(G.ix, G.iz), a0 = fk.a, top = wide ? 3.4 : two ? 4.3 : 4.8 + (n ? 0 : G.fast * 1.7); let wish = 0; if (m > 0.12) { let d = wrap(Math.atan2(G.ix, G.iz) - fk.a); const rev = Math.abs(d) > 1.95 && G.back < 1.1; G.back = rev ? G.back + dt : Math.abs(d) > 1.2 ? G.back : 0; if (rev) d = wrap(d + PI); fk.a += Math.sign(d) * Math.min(Math.abs(d), (wide ? 1.9 : 2.9) * dt * (0.5 + m / 2)); G.fast = !rev && m > 0.9 && Math.abs(d) < 0.25 ? Math.min(1, G.fast + dt * 0.9) : Math.max(0, G.fast - dt * 3); wish = m * (rev ? -2.6 : top * Math.max(0.12, Math.cos(d))); } else { G.back = 0; G.fast = 0; }
        G.v += (wish - G.v) * Math.min(1, dt * (G.slip > 0 ? 0.6 : wish ? 4 : 7)); if (G.slip > 0) { G.slip -= dt; fk.a += G.skid * 1.5 * dt; G.dir += wrap(fk.a - G.dir) * Math.min(1, dt * 1.6); } else G.dir = Math.abs(wrap(fk.a - G.dir)) < 0.02 || G.grip ? fk.a : G.dir + wrap(fk.a - G.dir) * Math.min(1, dt * 9); G.grip = G.slip <= 0 && Math.abs(wrap(fk.a - G.dir)) < 0.05;
        fk.x += Math.sin(G.dir) * G.v * dt; fk.z += Math.cos(G.dir) * G.v * dt; fk.y += (0.12 - fk.y) * Math.min(1, dt * 5); G.bump -= dt; G.clink -= dt; G.wob -= dt; let hit = 0;
        const solid = [...WALLS, ...props.filter(p => p.id !== 'done' || isAway(p)).map(p => p.box)]; if (gates.visible) for (const x of [3.3, -3.4]) for (const z of [-5.85, -0.95]) solid.push([x - 0.2, x + 0.2, z - 0.2, z + 0.2]); if (bot.visible) solid.push([bot.position.x - 0.3, bot.position.x + 0.3, bot.position.z - 0.3, bot.position.z + 0.3]);
        const parts = [[-0.1, 0.72, 0]]; if (!n) parts.push([1.1, 0.4, 0]); else if (wide) for (const s of [-1.5, -0.75, 0, 0.75, 1.5]) parts.push([1.35, 0.32, s]); else parts.push([1.35, 0.62, 0]);
        for (const [ahead, r, side] of parts) { const cx = fk.x + Math.sin(fk.a) * ahead + Math.cos(fk.a) * side, cz = fk.z + Math.cos(fk.a) * ahead - Math.sin(fk.a) * side; let px = 0, pz = 0; if (cx < L + r) px = L + r - cx; if (cx > R - r) px = R - r - cx; if (cz > F - r) pz = F - r - cz;
            for (const [a, b, c, d] of solid) { const nx = Math.max(a, Math.min(b, cx)), nz = Math.max(c, Math.min(d, cz)), dx = cx - nx, dz = cz - nz, l = Math.hypot(dx, dz); if (l >= r) continue; if (l > 0.001) { px += dx / l * (r - l); pz += dz / l * (r - l); } else { const s = [cx - a, b - cx, cz - c, d - cz], i = s.indexOf(Math.min(...s)); if (i < 2) px += (i ? 1 : -1) * (s[i] + r); else pz += (i > 2 ? 1 : -1) * (s[i] + r); } }
            fk.x += px; fk.z += pz; hit = Math.max(hit, Math.hypot(px, pz)); }
        const ring = () => { if (glass && G.clink <= 0) { G.clink = 1.3; G.clinks++; G.shake = 1; G.on('clink'); } };
        if (hit > 0.004) { if (Math.abs(G.v) > 2.2 && G.bump <= 0) { G.bump = 1.2; G.bumps++; G.on('bump'); ring(); } G.v *= Math.max(0, 1 - dt * 14); }
        G.turn += (Math.abs(wrap(fk.a - a0)) / Math.max(dt, 0.001) - G.turn) * Math.min(1, dt * 9); if (glass && G.turn > 1.2 && Math.abs(G.v) > 2.8) ring();
        G.lean += (wrap(fk.a - a0) / Math.max(dt, 0.001) * Math.abs(G.v) * 0.011 - G.lean) * Math.min(1, dt * 6); if (two && G.turn > 1.7 && Math.abs(G.v) > 3.1 && G.wob <= 0) { G.wob = 1.6; G.wobbles++; G.shake = 1; G.on('wobble'); }
        let best = null, bd = 2.1; for (const q of aims()) { const d = Math.min(Math.hypot(q.x - fk.x, q.z - fk.z), Math.hypot(q.x - fk.x - Math.sin(fk.a), q.z - fk.z - Math.cos(fk.a)) + 0.3); if (d < bd) { bd = d; best = q; } } if ((best && best.id) !== (G.near && G.near.id)) { G.near = best; G.on('near', best); }
    }
    const FLAT = { ...hall.VIEWS.play };
    function follow() { // při zvedání se kamera přiblíží a sklopí, aby bylo vidět vidle i místo v regálu
        const up = G && (G.lift ? G.lift.up : fk.ops.length && fk.y > 0.9 ? fk.y : 0), side = G && G.lift && Math.abs(Math.sin(G.lift.s.a)) > 0.5; if (up) Object.assign(hall.VIEWS.play, { x: fk.x + (side ? -1.6 : 0.3), y: 0.9 + up * 0.52, z: side ? fk.z : fk.z - 1.6, w: 7.2, h: 5.4 + up * 0.8, a: side ? 0.32 : 0.62, e: 0.2 });
        else Object.assign(hall.VIEWS.play, FLAT, { x: Math.max(L + 3, Math.min(R + 1, fk.x)), z: Math.max(-4.5, Math.min(5, fk.z - 0.8)) });
    }
    function update(dt) {
        if (!G) return false; time += dt; if (G.lift) lifting(dt); else if (!fk.ops.length && !G.ended) { if (!G.hold.length) G.since += dt; steer(dt); } if (!G) return false; G.supply = (G.supply || 0) - dt; if (G.supply < 0 && far(R - 0.9, DOCK.firm) > 2.4) waitFirm(); happen(dt); if (!G) return false; follow();
        G.shake = Math.max(0, G.shake - dt * 1.4); load.rotation.z = Math.sin(time * (G.hold.length > 1 ? 13 : 26)) * 0.045 * G.shake + (G.hold.length > 1 ? G.lean : G.lean * 0.3); mast.visible = fk.y > 1.5; mast.position.set(fk.x, fk.y + 0.5, fk.z); mast.rotation.y = fk.a; frame.visible = !!G.lift; const ok = G.lift && Math.abs(fk.y - G.lift.up) <= OK; frame.scale.setScalar(ok ? 1.06 : 1);
        const l = aims(); rings.forEach(({ g, a }, i) => { const q = l[i]; g.visible = !!q; if (!q) return; const s = (q.more ? 0.78 : 1) * (1 + Math.sin(time * 4) * 0.06); g.position.set(q.x, 0, q.z); g.scale.set(s, 1, s); a.position.y = 2.6 + Math.sin(time * 4) * 0.18; }); return true;
    }
    return { play, stop, update, station: id => G && station(id), get on() { return !!G; }, dispose() { stop(); hall.scene.remove(root, hold); } };
}
