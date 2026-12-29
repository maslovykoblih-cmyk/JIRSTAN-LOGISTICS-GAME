// ============================================================
// POCTIVÁ OPRAVA: KAŽDÝ KROK Z VÍC MALÝCH POHYBŮ
// Čtyři kroky opravy ze servis-prace3d.js a servis-opravy3d.js rozdělí na malé pohyby: šrouby jeden po druhém, díl nejdřív
// rozhýbat, místo vyčistit, nový díl zaklapnout, šrouby dotáhnout a nakonec všechno vyzkoušet. Občas přijde malé překvapení.
// Nic neběží na čas a nic nejde pokazit.
//
//   const moves = createServisMoves(THREE, hall, work, { calm, phone, tell(text), sound });
//   moves.open('tlumice', 'van', hall.bays.van, { surprise: 'nalez' });   // surprise: '' = nic, bez něj se vybere samo
//   createServisHands(rodič, { hall, work: moves, ... });                  // ruce dostanou moves místo work
//   v každém snímku moves.update(dt) (volá i work.update), na konci moves.close()
//
// Ven: moves.list (všechny pohyby), moves.next (kolikátý je na řadě), moves.done, moves.title (název kroku), moves.say (pokyn), moves.found (co se našlo).
// ============================================================

// Vlastní rozdělení kroků: [kam až krok dojde, pohyb, pokyn, jak dlouhý]. Co tu není, rozdělí se samo.
const SERVIS_SPLIT = {
    brzdy: { 2: [[0.2, 'tahni', 'Odklop třmen'], [0.32, 'drhni', 'Rozhýbej destičky', 0.8], [0.47, 'tahni', 'Vyndej staré destičky'], [0.8, 'tahni', 'Vlož nové destičky'], [1, 'klep', 'Zaklapni třmen']] },
    gumy: { 2: [[0.33, 'tahni', 'Stáhni starou gumu'], [0.62, 'tahni', 'Navleč novou'], [1, 'toc', 'Vyvaž kolo', 1.4]] },
    olej: { 1: [[0.34, 'toc', 'Povol šroub vany'], [1, 'drz', 'Nech olej vytéct', 1.4]], 2: [[0.47, 'toc', 'Odšroubuj filtr', 1.2], [0.78, 'tahni', 'Nasaď nový filtr'], [1, 'toc', 'Utáhni ho rukou']], 3: [[0.28, 'tahni', 'Zvedni kanystr'], [1, 'drz', 'Nalij nový olej', 1.4]] },
    baterie: { 0: [[0.35, 'klep', 'Otevři kryt'], [0.68, 'tahni', 'Vysuň baterii'], [1, 'toc', 'Povol svorky']], 3: [[0.34, 'toc', 'Utáhni svorky'], [0.72, 'tahni', 'Zasuň baterii'], [1, 'klep', 'Zavři kryt']] },
    navesgumy: { 1: [[0.52, 'tahni', 'Stáhni starou gumu'], [1, 'tahni', 'Navleč novou']], 2: [[1, 'toc', 'Vyvaž kolo', 1.4]] },
    klima: { 1: [[0.1, 'drhni', 'Rozhýbej těsnění', 0.7], [0.5, 'tahni', 'Vyndej staré těsnění'], [0.9, 'tahni', 'Vlož nové'], [1, 'klep', 'Zamáčkni ho']] },
    skrabance: { 0: [[1, 'drhni', 'Přebruš škrábance', 1.7]], 2: [[0.5, 'drz', 'První vrstva'], [1, 'drz', 'Druhá vrstva']], 3: [[1, 'drhni', 'Vylešti lak', 1.4]] },
    rez: { 0: [[1, 'drhni', 'Vybruš rez', 1.7]], 1: [[0.85, 'tahni', 'Přilož nový plech'], [1, 'klep', 'Přitiskni ho']], 3: [[0.5, 'drz', 'První vrstva'], [1, 'drz', 'Druhá vrstva']] },
    napis: { 0: [[0.12, 'drhni', 'Odlep růžek', 0.7], [1, 'tahni', 'Strhni starý nápis']], 1: [[1, 'drhni', 'Očisti plochu', 1.4]] },
    naraznik: { 0: [[0.1, 'drhni', 'Rozhýbej nárazník', 0.8], [1, 'tahni', 'Sundej ho']], 1: [[0.25, 'klep', 'Ťuk!'], [0.5, 'klep', 'Ťuk, ťuk!'], [0.75, 'klep', 'Ještě jednou!'], [1, 'klep', 'A naposledy!']], 3: [[0.85, 'tahni', 'Nasaď nárazník'], [1, 'klep', 'Zaklapni ho']] },
    tocnice: { 1: [[1, 'drhni', 'Setři starou mastnotu', 1.7]], 3: [[0.9, 'tahni', 'Přisuň návěs'], [1, 'klep', 'Zamkni točnici']] },
    spojka: { 0: [[0.45, 'drz', 'Zvedni hever'], [1, 'tahni', 'Odsuň převodovku']], 3: [[0.6, 'tahni', 'Přisuň převodovku'], [1, 'drz', 'Spusť hever']] },
    vzduch: { 0: [[1, 'drhni', 'Natři hadici pěnou', 1.4]] },
    sterace: { 3: [[1, 'drhni', 'Setři vodu ze skla', 1.5]] },
    kapota: { 0: [[1, 'drhni', 'Přebruš kapotu', 1.7]], 2: [[0.5, 'drz', 'První vrstva'], [1, 'drz', 'Druhá vrstva']], 3: [[1, 'drhni', 'Vylešti kapotu', 1.4]] },
    plachta: { 0: [[1, 'tahni', 'Shrň starou plachtu']], 1: [[1, 'drhni', 'Umyj rám', 1.4]], 2: [[0.7, 'tahni', 'Přetáhni novou plachtu'], [1, 'toc', 'Napni ji', 1.4]] },
    svetlanavesu: { 3: [[0.7, 'tahni', 'Nasaď sklo zpátky'], [1, 'klep', 'Rozsviť!']] }, posuvne: { 3: [[1, 'tahni', 'Rozjeď dveře']] },
    geometrie: { 0: [[0.9, 'tahni', 'Nasaď laser na kolo'], [1, 'klep', 'Zaklapni ho']], 1: [[1, 'toc', 'Toč, až paprsek míří doprostřed', 1.6]], 2: [[1, 'toc', 'A teď sklon', 1.6]] },
    zamek: { 3: [[0.85, 'drz', 'Namaž zámek'], [1, 'klep', 'Zaklapni ho']] }
};
// Čím se oprava na konci vyzkouší
const SERVIS_TRY = { start: 'remen starter alternator cidlo vstriky chladic cerpadlo klima olej baterie svicky vzfiltr kuna kote vyfuk palivo kardan spojka turbo termostat kapalina', houpni: 'tlumice tocnice rizeni stabilizator', kolo: 'gumy navesgumy lozisko', brzda: 'brzdy kotouce', houk: 'klakson' };
// Co všechno se dá v autě najít: [název, co se napíše, co řekne zákazník]
const SERVIS_FINDS = {
    kachna: ['Gumová kachnička', 'Je tu gumová kachnička!', 'Ta se ztratila u rybníka!'], klice: ['Svazek klíčů', 'Něco tu cinká. Klíče!', 'Ty hledám od Vánoc!'], ponozka: ['Pruhovaná ponožka', 'Ponožka? Tady?', 'Konečně mám zase pár!'],
    medved: ['Plyšový medvídek', 'Medvídek se tu schovával!', 'Doma kvůli němu nikdo nespal!'], rohlik: ['Zkamenělý rohlík', 'Tenhle rohlík už něco pamatuje.', 'To byla moje svačina!']
};

function createServisMoves(T, hall, work, { calm = false, phone = false, tell = () => {}, sound = null } = {}) {
    const PI = Math.PI, mix = (a, b, q) => a + (b - a) * q, seg = (t, a, b) => { const q = Math.max(0, Math.min(1, (t - a) / (b - a))); return q * q * (3 - 2 * q); }, play = (n, x) => sound && sound.play(n, x), PAINT = 'skrabance rez napis naraznik kroupy kapota sklo'.split(' ');
    const pic = draw => { const c = document.createElement('canvas'); c.width = c.height = 128; draw(c.getContext('2d')); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
    const TEX = {
        spina: pic(x => { for (let i = 0; i < 26; i++) { x.fillStyle = i % 3 ? 'rgba(70,46,28,.55)' : 'rgba(34,24,18,.6)'; x.beginPath(); x.ellipse(64 + Math.cos(i * 2.4) * (8 + i * 1.6), 64 + Math.sin(i * 2.4) * (8 + i * 1.5), 7 + i % 5 * 2, 5 + i % 4 * 2, i, 0, 7); x.fill(); } }),
        jiskra: pic(x => { x.translate(64, 64); x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 11 : 56, a = i * PI / 4; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); }),
        kour: pic(x => { const g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }),
        kruh: pic(x => { x.lineWidth = 12; x.strokeStyle = '#fff'; x.beginPath(); x.arc(64, 64, 52, 0, 7); x.stroke(); })
    };
    const FX = new T.Group(); FX.visible = false; hall.scene.add(FX); let sprites = [], temp = [];
    const sprite = (tex, color, s, p, alpha = 1) => { const m = new T.Sprite(new T.SpriteMaterial({ map: TEX[tex], color, transparent: true, opacity: alpha, depthTest: false, depthWrite: false, toneMapped: false })); m.scale.setScalar(s); m.position.set(...p); m.renderOrder = 18; FX.add(m); sprites.push(m); return m; };
    const wipe = () => { sprites.splice(0).forEach(m => { FX.remove(m); m.material.dispose(); }); temp.splice(0).forEach(g => g.parent && g.parent.remove(g)); };
    // Dočasná pomůcka v osách auta, kreslí se přes otvory
    const prop = (draw, p, size = 1, on = work.kit.car) => { const g = work.kit.make(draw, on, false); g.traverse(m => { if (m.isMesh) { m.renderOrder = 5; m.receiveShadow = false; } }); g.position.set(...p); g.scale.setScalar(size); temp.push(g); return g; };

    let plan = [], n = 0, v = 0, run = null, clock = 0, wait = false, found = null, bay = null, shake = 0, shakeTo = 0, bounce = 0, wheel = null, spin = 0, speed = 0, alive = [], fault = '', type = '', held = 0, ticks = 0, after = null;
    const cur = () => plan[n], eyeDir = () => { const w = cur() && cur().view || work.now.view(Math.min(3, work.next)); return [Math.sin(w.a) * Math.cos(w.e), Math.sin(w.e), Math.cos(w.a) * Math.cos(w.e)]; }, toward = (p, d) => { const e = eyeDir(); return p.map((q, i) => q + e[i] * d); }, wide = () => work.now.view(Math.min(3, work.next)).w;

    // --- Pohyby navíc. start() postaví pomůcky, set(t) je hýbe, end() uklidí. ---
    const EXTRA = {
        // Než přijde nový díl, místo se vyčistí
        cisti: at => ({ hand: 'drhni', say: 'Vyčisti místo', load: 1.2, at, fx() { const s = wide() / 2, p = toward(at, 0.12), b = [...Array(6)].map((_, i) => sprite('spina', '#ffffff', s * (0.2 + i % 3 * 0.05), work.world([p[0] + Math.cos(i * 1.1) * 0.13 * s, p[1] + Math.sin(i * 1.9) * 0.12 * s, p[2] + Math.sin(i * 1.1) * 0.1 * s]))), brush = prop(q => { work.kit.soft(q, 'gloss', '#ff8126', 0.3, 0.09, 0.12, 0.03, 0, 0.1, 0); for (let i = 0; i < 14; i++) q.box('solid', i % 2 ? '#f6e3b4' : '#e2c98d', 0.022, 0.1, 0.09, -0.13 + i * 0.02, 0, 0); }, p, s), star = sprite('jiskra', '#ffffff', 0.001, work.world(p));
            return t => { b.forEach((m, i) => { m.material.opacity = 1 - seg(t, i * 0.13, 0.3 + i * 0.13); }); const q = toward(at, 0.2); brush.position.set(q[0] + Math.sin(t * 26) * 0.15 * s, q[1] + 0.02 + Math.cos(t * 9) * 0.09 * s, q[2]); brush.rotation.z = Math.sin(t * 26) * 0.3; const u = seg(t, 0.85, 1); star.scale.setScalar(0.001 + Math.sin(u * PI * 0.8) * 0.5 * s); star.material.opacity = 1 - u * 0.3; }; } }),
        // Zarezlý šroub: nejdřív olej, potom povolí
        rez: at => ({ hand: 'drz', say: 'Zarezlý! Přidej olej', load: 0.9, at, tell: 'Tenhle šroub se ani nehne.', noise: 'sprej', fx() { const s = wide() / 2, p = toward(at, 0.06), r = [0, 1, 2].map(i => sprite('spina', '#d9712c', 0.17 * s, work.world([p[0], p[1] + (i - 1) * 0.03, p[2]]))), can = prop(q => q.cyl('gloss', '#2466c9', 0.075, 0.075, 0.26, 0, -0.28, 0, 20).cyl('solid', '#ffc21a', 0.077, 0.077, 0.08, 0, -0.2, 0, 20).cyl('metal', '#dfe6f2', 0.05, 0.075, 0.04, 0, -0.02, 0, 18).cyl('gloss', '#cf3527', 0.03, 0.03, 0.05, 0, 0.02, 0, 12), p, s), fog = [...Array(6)].map(() => sprite('kour', '#ffe9b0', 0.1 * s, work.world(p), 0));
            return t => { const e = eyeDir(), q = [at[0] + e[0] * 0.3 - e[2] * 0.2 * s, at[1] + 0.02, at[2] + e[2] * 0.3 + e[0] * 0.2 * s]; can.position.set(...q); fog.forEach((m, i) => { const u = (t * 5 + i / 6) % 1; m.position.set(...work.world(q.map((c, j) => mix(c, at[j], u)))); m.scale.setScalar(s * (0.05 + u * 0.12)); m.material.opacity = t > 0.02 && t < 0.98 ? 0.8 * (1 - u) : 0; }); r.forEach((m, i) => { m.material.opacity = 1 - seg(t, 0.3 + i * 0.15, 0.7 + i * 0.15); }); }; } }),
        // Matka uteče a kutálí se. Klepnutí ji chytí vždycky.
        utekla: at => { const m = { hand: 'klep', say: 'Chyť ji!', bare: true, at, tell: 'Matka utekla!' }; m.fx = () => { const s = wide() / 2, e = eyeDir(), side = [e[2], 0, -e[0]], nut = prop(q => q.tube('metal', '#ffd062', 0.075, 0.05, 0, 0, 0, 'z', 6).tube('solid', '#23283a', 0.035, 0.054, 0, 0, 0, 'z', 14), at, s); let from = null;
            alive.push(() => { if (from) return; const c = calm ? 0 : Math.sin(clock * 1.5), p = toward(at, 0.35); m.at = p.map((q, i) => q + side[i] * c * 0.42 * s); m.at[1] -= (0.16 - Math.abs(Math.sin(clock * 3)) * (calm ? 0 : 0.07)) * s; nut.position.set(...m.at); nut.rotation.set(0, Math.atan2(e[0], e[2]), -c * 9); });
            return t => { if (t <= 0) return; from = from || m.at.slice(); nut.position.set(...from.map((q, i) => mix(q, at[i], t))); nut.scale.setScalar(s * (1 - t * 0.7)); }; }; return m; },
        // Něco se v autě zapomnělo
        nalez: (at, id) => ({ hand: 'tahni', say: 'Co to tam je?', at, tell: 'Počkej, něco tam vzadu je.', fx() { const s = wide() / 2, it = prop(q => ITEM[id](q), at, 0.6 * s), st = [0, 1, 2, 3, 4].map(i => sprite('jiskra', '#ffd257', 0.12 * s, work.world(at), 0)); it.rotation.y = Math.atan2(eyeDir()[0], eyeDir()[2]);
            return t => { const p = toward(at, t * 0.75 * s); p[1] += Math.sin(t * PI * 0.6) * 0.12 * s; it.position.set(...p); it.scale.setScalar(s * mix(0.6, 1.35, t)); it.rotation.z = Math.sin(t * PI * 3) * 0.25; st.forEach((m, i) => { const a = i * PI * 0.4 + t * 2; m.position.set(...work.world([p[0] + Math.cos(a) * 0.3 * s, p[1] + 0.1 + Math.sin(a) * 0.3 * s, p[2]])); m.material.opacity = seg(t, 0.5, 0.9); }); }; }, end() { found = { id, n: SERVIS_FINDS[id][0], say: SERVIS_FINDS[id][2] }; tell(SERVIS_FINDS[id][1], true); play('hura'); } }),
        // Na čerstvý lak si sedla moucha
        moucha: at => ({ hand: 'klep', say: 'Kšá!', bare: true, at, tell: 'Na lak si sedla moucha!', fx() { const s = wide() / 2, p = toward(at, 0.05), e = eyeDir(), f = prop(q => { q.ball('solid', '#23283a', 0.05, 0, 0, 0).ball('solid', '#3b4666', 0.036, 0, 0.06, 0.01).ball('gloss', '#cf3527', 0.018, -0.022, 0.075, 0.03).ball('gloss', '#cf3527', 0.018, 0.022, 0.075, 0.03); q.add('glass', '#dff1ff', new T.SphereGeometry(1, 12, 8).scale(0.055, 0.075, 0.008), -0.06, -0.02, 0.03, 0, 0, -0.6).add('glass', '#dff1ff', new T.SphereGeometry(1, 12, 8).scale(0.055, 0.075, 0.008), 0.06, -0.02, 0.03, 0, 0, 0.6); }, p, s * 1.2); f.rotation.y = Math.atan2(e[0], e[2]); let gone = false;
            alive.push(() => { if (!gone && !calm) f.rotation.z = Math.sin(clock * 5) * 0.12; }); return t => { if (t <= 0) return; gone = true; const u = t * t; f.position.set(p[0] + e[2] * Math.sin(t * 9) * 0.25 * s + e[0] * u, p[1] + u * 1.5 * s, p[2] - e[0] * Math.sin(t * 9) * 0.25 * s + e[2] * u); }; } }),
        // Sušení laku lampou
        sus: at => ({ hand: 'drz', say: 'Usuš lak lampou', load: 1.1, at, fx() { const s = wide() / 2, p = toward(at, 0.62 * s), e = eyeDir(), l = prop(q => { work.kit.soft(q, 'gloss', '#cf3527', 0.5, 0.2, 0.09, 0.03, 0, 0, 0); q.box('neon', '#ffb13d', 0.42, 0.12, 0.012, 0, -0.06, -0.05).box('metal', '#aab4c8', 0.04, 0.5, 0.04, 0, -0.6, 0.02); }, [p[0], p[1] - 0.34 * s, p[2]], s), g = sprite('kour', '#ff9a3d', 1.1 * s, work.world(at), 0); l.rotation.y = Math.atan2(e[0], e[2]); return t => { g.material.opacity = Math.sin(Math.min(1, t * 1.15) * PI) * 0.75; l.position.y = p[1] - (0.62 - seg(t, 0, 0.15) * 0.28) * s; }; } }),
        // Zavřít kapotu nebo dveře: potom je auto zase celé
        zavri: g => { const lid = g.lid || g.flap, at = g.w([0, g.lid ? 0.1 : 0, 0.1]); return { hand: 'klep', say: g.lid ? 'Zavři kapotu' : 'Zavři dveře', at, slow: 0.7, fx() { const p = lid.position.clone(), r = lid.rotation.clone(), home = g.lid ? [0, 0.34, 0.03] : [0, -0.3, 0.05]; return t => { const u = t * t; lid.position.set(...home.map((c, i) => mix(p.getComponent(i), c, u))); lid.rotation.set(r.x * (1 - u), r.y * (1 - u), r.z * (1 - u)); }; }, end() { g.visible = false; g.parts.forEach(m => { m.visible = false; }); play('bouch'); if (!calm) bounce = 0.4; } }; },
        // Zkoušky
        start: () => { const z = work.now.g && work.now.g.lid ? work.now.g.position.z : (work.kit.findWheels(list())[0] || { z: 1.75 }).z + 0.9, van = type === 'van', cz = Math.max(2.3, z), lamps = [-1, 1].map(s => [s * (van ? 0.62 : 0.85), van ? 0.88 : 0.86, cz + 0.32]); return { hand: 'toc', say: 'Otoč klíčkem', load: 0.8, slow: 0.9, noise: 'startuj', at: [0, van ? 1.0 : 1.4, cz + 0.1], view: { x: 0, y: van ? 0.95 : 1.4, z: cz - 0.2, w: van ? 3.6 : 4.4, h: van ? 2.6 : 3.3, a: -0.42, e: 0.2, front: 3 }, fx() { const g = lamps.map(p => sprite('kour', '#ffe9a3', 0.8, work.world(p), 0)), st = [0, 1, 2, 3, 4, 5].map(i => sprite('jiskra', '#ffd257', 0.3, work.world([Math.cos(i * 1.05) * 1.1, (van ? 1.4 : 2) + Math.sin(i * 1.05) * 0.7, cz + 0.4]), 0)); return t => { shakeTo = t < 0.85 ? t * 0.6 : 1; const on = t < 0.85 ? Math.abs(Math.sin(t * 22)) * 0.35 * Math.min(1, t * 6) : 0.95; g.forEach(m => { m.material.opacity = on; }); st.forEach((m, i) => { const u = seg(t, 0.8 + i * 0.02, 1); m.material.opacity = u; m.scale.setScalar(0.05 + u * 0.28); }); }; }, end() { play('motor'); } }; },
        houpni: () => { const P = work.now.spot(3); return { hand: 'klep', say: 'Zhoupni autem', at: P, slow: 1.5, fx() { const st = [0, 1, 2, 3].map(i => sprite('jiskra', '#ffd257', 0.1, work.world(toward([P[0] + Math.cos(i * 1.57 + 0.7) * 0.5, P[1] + Math.sin(i * 1.57 + 0.7) * 0.32, P[2]], 0.2)), 0)); let hit = false; return t => { if (t > 0.02 && !hit) { hit = true; bounce = 1.3; play('bouch'); } st.forEach((m, i) => { const u = seg(t, 0.6 + i * 0.05, 1); m.material.opacity = u; m.scale.setScalar(0.03 + u * 0.18); }); }; } }; },
        kolo: () => ({ hand: 'toc', say: 'Roztoč kolo', load: 1, slow: 1.1, at: work.now.spot(0), noise: 'kolo', fx: () => { let was = 0; return t => { speed = Math.max(speed, Math.min(9, t * 9)); if (calm) spin += (t - was) * 6; was = t; }; }, end() { if (calm) speed = 0; } }),
        brzdi: () => ({ hand: 'drz', say: 'Sešlápni brzdu', load: 0.7, slow: 0.6, at: work.now.spot(0), fx: () => { const from = calm ? 0 : 9, P = toward(work.now.spot(0), 0.2), s = sprite('jiskra', '#5fe39a', 0.1, work.world(P), 0); return t => { speed = from * (1 - t); s.material.opacity = seg(t, 0.8, 1); s.scale.setScalar(0.05 + seg(t, 0.8, 1) * 0.5); }; }, end() { speed = 0; play('klap'); } }),
        houk: () => { const van = type === 'van', cz = Math.max(2.3, work.now.g ? work.now.g.position.z : 2.6); return { hand: 'drz', say: 'Zatrub!', load: 0.7, noise: 'houk', at: [0, van ? 0.7 : 0.8, cz + 0.3], view: { x: 0, y: van ? 0.95 : 1.4, z: cz - 0.2, w: van ? 3.6 : 4.4, h: van ? 2.6 : 3.3, a: -0.42, e: 0.2, front: 3 }, fx() { const r = [0, 1, 2].map(() => sprite('kruh', '#ffffff', 0.3, work.world([0, van ? 0.7 : 0.8, cz + 0.4]), 0)); return t => r.forEach((m, i) => { const u = (t * 3 + i / 3) % 1; m.scale.setScalar(0.3 + u * 2.4); m.material.opacity = t > 0.02 && t < 0.98 ? 1 - u : 0; }); } }; }
    };
    const ITEM = {
        kachna: q => { q.add('gloss', '#ffd02e', new T.SphereGeometry(1, 20, 14).scale(0.16, 0.11, 0.12), 0, 0, 0); q.ball('gloss', '#ffd02e', 0.085, 0.08, 0.14, 0).add('gloss', '#ff8126', new T.SphereGeometry(1, 14, 8).scale(0.055, 0.018, 0.04), 0.17, 0.13, 0).ball('solid', '#1b1d24', 0.015, 0.12, 0.17, 0.06).add('gloss', '#ffd02e', new T.ConeGeometry(0.05, 0.12, 12), -0.17, 0.05, 0, 0, 0, 0.9).add('gloss', '#f2b41c', new T.SphereGeometry(1, 14, 10).scale(0.08, 0.05, 0.03), -0.02, 0.01, 0.11); },
        klice: q => { q.add('metal', '#dfe6f2', new T.TorusGeometry(0.09, 0.012, 8, 28), 0, 0.1, 0); [['#ffd062', -0.45], ['#dfe6f2', 0.05], ['#c98a4a', 0.5]].forEach(([c, a], i) => { const x = Math.sin(a) * 0.12, y = 0.03 - Math.cos(a) * 0.06; q.tube('metal', c, 0.045, 0.014, x, y - 0.02, i * 0.012, 'z', 18).box('metal', c, 0.026, 0.17, 0.014, x + Math.sin(a) * 0.08, y - 0.22, i * 0.012, 0, 0, a * 0.5).box('metal', c, 0.05, 0.02, 0.014, x + Math.sin(a) * 0.1 + 0.02, y - 0.19, i * 0.012); }); q.ball('gloss', '#cf3527', 0.05, 0.13, 0.12, 0.02); },
        ponozka: q => { for (let i = 0; i < 6; i++) q.cyl('solid', i % 2 ? '#f2f4f9' : '#cf3527', 0.07, 0.07, 0.045, -0.05, 0.2 - i * 0.045, 0, 18); q.add('solid', '#cf3527', new T.CapsuleGeometry(0.068, 0.13, 6, 16), 0.02, -0.07, 0, 0, 0, PI / 2 - 0.15); q.ball('solid', '#f2f4f9', 0.066, 0.11, -0.08, 0).ball('solid', '#f2f4f9', 0.066, -0.06, -0.06, 0); },
        medved: q => { const c = '#b9824c', d = '#e6c08d'; q.add('solid', c, new T.SphereGeometry(1, 18, 14).scale(0.12, 0.14, 0.1), 0, -0.08, 0); q.ball('solid', c, 0.1, 0, 0.12, 0).ball('solid', c, 0.04, -0.08, 0.2, 0).ball('solid', c, 0.04, 0.08, 0.2, 0).ball('solid', d, 0.045, 0, 0.1, 0.075).ball('solid', '#1b1d24', 0.016, 0, 0.115, 0.118).ball('solid', '#1b1d24', 0.013, -0.04, 0.15, 0.087).ball('solid', '#1b1d24', 0.013, 0.04, 0.15, 0.087); for (const s of [-1, 1]) q.ball('solid', c, 0.05, s * 0.13, -0.04, 0.03).ball('solid', c, 0.055, s * 0.08, -0.2, 0.05).ball('solid', d, 0.032, s * 0.08, -0.2, 0.09); q.add('solid', d, new T.SphereGeometry(1, 14, 10).scale(0.07, 0.085, 0.03), 0, -0.08, 0.085); q.box('gloss', '#cf3527', 0.1, 0.04, 0.03, 0, 0.0, 0.09); },
        rohlik: q => { for (let i = 0; i < 9; i++) { const a = PI * 0.15 + i / 8 * PI * 0.7, r = 0.075 - Math.abs(i - 4) * 0.011; q.ball('solid', i % 2 ? '#c98a4a' : '#d99c58', r, Math.cos(a) * 0.2, Math.sin(a) * 0.14 - 0.1, 0); } for (let i = 0; i < 8; i++) q.box('solid', '#fff', 0.014, 0.014, 0.014, Math.cos(0.7 + i * 0.25) * 0.2, Math.sin(0.7 + i * 0.25) * 0.14 - 0.03, 0.05); q.ball('solid', '#7fae6a', 0.03, 0.05, 0.02, 0.06).ball('solid', '#7fae6a', 0.02, -0.08, 0.0, 0.06); }
    };
    const list = () => work.kit.carMeshes(bay);

    // --- Rozdělení kroků ---
    function core(i) {
        const H = SERVIS_HANDS[fault], now = work.now, out = [], own = SERVIS_SPLIT[fault] && SERVIS_SPLIT[fault][i], S = now.S, name = SERVIS_WORK[fault][i], spot = now.spot(i); let a = 0;
        const add = (b, hand, say, load, at) => { out.push({ i, a, b, hand, say, load, at: at || spot }); a = b; };
        if (own) { own.forEach(q => add(...q)); return out; }
        const part = (b, h) => { const l = b - a; if (h === 'tahni' && i === 1 && H[2] === 'tahni') { add(a + l * 0.12, 'drhni', 'Rozhýbej to', 0.8); add(b, 'tahni', 'Vytáhni to ven'); } else if (h === 'tahni' && i === 2 && H[1] !== 'klep') { add(a + l * 0.84, 'tahni', 'Dej tam nový díl'); add(b, 'klep', 'Zaklapni to'); } else add(b, h, name, h === 'toc' ? 1.4 : h === 'drhni' ? 1.4 : 1); };
        // Kolo: šest šroubů do hvězdy, při nasazování po třech
        if (S && S.nuts && (i === 0 || i === 3)) {
            const pts = [0, 3, 1, 4, 2, 5].map(j => S.nuts[j].home), half = /kotouce|lozisko|navesgumy/.test(fault), len = half ? 0.5 : 1;
            if (i === 0) { pts.forEach((p, j) => add(j === 5 ? len : (0.3 + j * 0.12) * len, 'toc', `Povol šroub ${j + 1} ze 6`, 0.6, p)); if (half) add(1, 'tahni', 'Sundej kolo'); }
            else { add(0.48, 'tahni', 'Nasaď kolo'); const u = q => 0.45 + 0.55 * q; add(u(0.54), 'toc', 'Našroubuj první tři', 1, pts[1]); add(u(0.88), 'toc', 'A další tři', 1, pts[4]); add(1, 'drz', 'Pořádně dotáhni', 0.9, pts[5]); }
            return out;
        }
        const B = now.B && now.B[i];
        if (B) { const [from, to, pts, dir = 1, h = 'toc', word] = B, N = pts.length; if (from > 0) part(from, H[i] === 'toc' ? 'tahni' : H[i]); const e = dir < 0 ? to - (to - from) * 0.08 : to, start = a;
            for (let j = 0; j < N; j++) add(start + (e - start) * (j + 1) / N, h, word || `${dir < 0 ? 'Utáhni' : 'Povol'} šroub${N > 1 ? ` ${j + 1} ze ${N}` : ''}`, N > 2 ? 0.6 : 0.8, pts[dir < 0 ? N - 1 - j : j]); if (dir < 0) add(to, 'drz', 'Pořádně dotáhni', 0.8, pts[0]); if (to < 1) part(1, H[i] === 'toc' ? 'tahni' : H[i]); return out; }
        part(1, H[i]); return out;
    }
    function build(wish) {
        const H = SERVIS_HANDS[fault], steps = [0, 1, 2, 3].map(core), g = work.now.g, paint = PAINT.includes(fault), bolt = steps.flat().findIndex(m => m.i < 2 && m.hand === 'toc' && /Povol šroub/.test(m.say)), swapped = H[1] === 'tahni' && !paint && !/tocnice|navesgumy|^gumy|kote/.test(fault), can = [...(bolt >= 0 ? ['rez', 'utekla'] : []), ...(swapped ? ['nalez'] : []), ...(paint && fault !== 'sklo' ? ['moucha'] : [])];
        const pick = wish !== undefined ? wish : Math.random() < 0.7 && can.length ? can[Math.floor(Math.random() * can.length)] : ''; let use = can.includes(pick.split(':')[0]) ? pick : '';
        const out = []; for (let i = 0; i < 4; i++) {
            const s = steps[i].slice(), k = s.map(m => /^Povol šroub/.test(m.say)).lastIndexOf(true);
            if (k >= 0 && i < 2 && use === 'rez') { s.splice(k, 0, EXTRA.rez(s[k].at)); s[k + 1].load = 1.4; use = ''; }
            if (k >= 0 && i < 2 && use === 'utekla') { s.splice(k + 1, 0, EXTRA.utekla(s[k].at)); use = ''; }
            out.push(...s.map(m => ({ step: i, title: SERVIS_WORK[fault][i], ...m, i: m.i === undefined ? -1 : m.i })));
            const put = (m, title) => out.push({ step: i, title, i: -1, ...m });
            if (i === 1 && use.startsWith('nalez')) { const ids = Object.keys(SERVIS_FINDS), id = use.split(':')[1]; put(EXTRA.nalez(work.now.spot(1), SERVIS_FINDS[id] ? id : ids[Math.floor(Math.random() * ids.length)]), 'Překvapení'); use = ''; }
            if (i === 1 && swapped && fault !== 'okno') put(EXTRA.cisti(work.now.spot(1)), 'Vyčistit místo');
            if (i === 1 && fault === 'brzdy') out.pop();
            if (paint && H[i] === 'drz' && i === (fault === 'rez' || fault === 'napis' ? 3 : 2) && fault !== 'sklo') { if (use === 'moucha') { put(EXTRA.moucha(work.now.spot(i)), 'Překvapení'); use = ''; } put(EXTRA.sus(work.now.spot(i)), 'Usušit lak'); }
        }
        const end = (m, title) => out.push({ step: 4, title, i: -1, ...m }); if (g && (g.lid || g.flap)) end(EXTRA.zavri(g), 'Zavřít');
        const t = Object.keys(SERVIS_TRY).find(q => SERVIS_TRY[q].split(' ').includes(fault)); if (t === 'brzda') { end(EXTRA.kolo(), 'Vyzkoušet'); end(EXTRA.brzdi(), 'Vyzkoušet'); } else if (t) end(EXTRA[t](), 'Vyzkoušet');
        return out;
    }

    // --- Chod ---
    function begin() { v = 0; ticks = 0; alive = []; wipe(); const m = cur(); if (!m) { work.aim = null; return; } work.aim = m.view || null; if (m.i >= 0) { held = m.a; work.hold(m.a); m.go = null; } else { if (work.next < 4) work.hold(held); FX.visible = true; m.go = m.fx(); m.go(0); alive.forEach(f => f()); } if (m.tell) tell(m.tell); if (fault === 'kote' && (m.i === 0 || m.i === 1)) play('mnau'); }
    function apply(t) { const m = cur(); v = t; if (m.i >= 0) work.hold(held = m.a + (m.b - m.a) * t); else m.go(t); const k = Math.floor(t * (m.hand === 'toc' ? 10 : 6)); if (k > ticks) { ticks = k; if (m.hand === 'toc' && m.noise !== 'startuj') play('cvak'); if (m.hand === 'drhni') play('drhni'); } }
    function finish() { const m = cur(), r = run; run = null; apply(1); if (m.end) m.end(); else if (m.hand === 'klep' || /klapni/.test(m.say)) play('klap'); else if (m.hand === 'tahni') play('tup'); if (m.i >= 0 && m.b >= 1) { held = 0; work.drop(null, true); } n++; wait = true; const next = () => { wait = false; begin(); if (r && r.done) r.done(); }; if (m.i >= 0 && m.b >= 1 && work.running) after = next; else next(); }
    const ready = () => !!plan.length && !run && !wait && n < plan.length && work.ready;
    function update(dt = 0) {
        clock += dt; let busy = work.update(dt); if (!plan.length) return busy;
        if (after && !work.running) { const f = after; after = null; f(); busy = true; }
        if (run) { busy = true; run.t += dt / run.time; if (run.t >= 1) finish(); else apply(run.t); }
        if (alive.length && !calm) { alive.forEach(f => f()); busy = true; }
        // Auto se třese, když běží motor, a zhoupne se, když do něj někdo strčí
        shake += (shakeTo - shake) * Math.min(1, dt * 5); bounce = Math.max(0, bounce - dt * 0.75); if (bay && bay.car) { const z = calm ? 0 : Math.sin(clock * 47) * 0.0035 * shake, x = calm ? 0 : Math.sin(clock * 9) * 0.028 * bounce * bounce; for (const g of [bay.car, work.kit.car]) { g.rotation.z = z; g.rotation.x = x; } if (shake > 0.01 || bounce > 0) busy = true; }
        if (wheel) { if (speed > 0) { spin += dt * speed; if (n >= plan.length) speed = Math.max(0, speed - dt * 5); busy = true; } wheel(spin); }
        return busy;
    }
    // Kolo se točí i se šrouby a gumou
    function wheelOf() { const S = work.now.S; if (!S || !S.nuts) return null; const w = S.w, all = [S.wheel, work.now.tyre].filter(Boolean); return a => { if (!a) return; all.forEach(g => { g.rotation.x = a; }); S.nuts.forEach(m => { const y = m.home[1] - w.r, z = m.home[2] - w.z; m.position.y = w.r + y * Math.cos(a) - z * Math.sin(a); m.position.z = w.z + y * Math.sin(a) + z * Math.cos(a); }); }; }
    function calmCar() { shake = shakeTo = bounce = speed = spin = 0; if (bay && bay.car) bay.car.rotation.x = bay.car.rotation.z = 0; work.kit.car.rotation.x = work.kit.car.rotation.z = 0; }

    return {
        open(f, t, b, o = {}) { this.close(); if (!work.open(f, t, b)) return false; fault = f; type = t; bay = b; found = null; n = 0; plan = build(o.surprise); wheel = wheelOf(); begin(); return true; },
        close() { wipe(); FX.visible = false; calmCar(); plan = []; n = 0; run = null; wait = false; after = null; alive = []; wheel = null; held = 0; work.aim = null; work.close(); if (sound) sound.stop(); },
        update, view: () => work.view(), hold(t) { if (!ready()) return false; apply(Math.max(0, Math.min(1, t))); const m = cur(); if (m.noise && sound) sound.loop(m.noise, true); return true; },
        drop(done, go = true) { if (!ready()) return false; const m = cur(); if (sound) sound.stop(); if (!go) { apply(0); return true; } run = { t: v, done, time: m.slow || (m.hand === 'toc' ? 0.4 : 0.55) }; if (calm) finish(); return true; },
        step(i, done) { if (!ready()) return false; const m = cur(); run = { t: 0, done, time: m.slow || 0.8 }; if (calm) finish(); return true; },
        rest() { if (sound) sound.stop(); }, // prst je pryč, zvuk utichne
        spot: () => cur() && !wait ? work.world(cur().at) : null,
        get ready() { return ready(); }, get running() { return !!run || wait; }, get hand() { return cur() ? cur().hand : ''; }, get say() { return cur() ? cur().say : ''; }, get load() { return cur() && cur().load || 1; }, get bare() { return !!(cur() && cur().bare); }, get key() { return fault + n; }, get fault() { return fault; },
        get title() { return cur() ? cur().title : 'Hotovo'; }, get next() { return n; }, get list() { return plan; }, get done() { return !!plan.length && n >= plan.length; }, get found() { return found; },
        dispose() { this.close(); hall.scene.remove(FX); for (const t in TEX) TEX[t].dispose(); }
    };
}
