// ============================================================
// VÝZKUM JAKO MAPA SILNIC
// Každý výzkum je zastávka, cesta k němu je silnice. Hotové silnice jsou vyasfaltované a k tomu, co se právě zkoumá, jede auto.
// Seznam, ceny a účinky bere z TECH_DB (core.js) a fxSentence (effects.js). Stav hry nečte ani nemění, dostává ho přes get().
// Nový výzkum v TECH_DB bez místa v RESEARCH_MAP se zařadí sám pod ostatní.
// ============================================================

// at = [sloupec, řada] na širokém displeji, c = barva větve, say = co to pro firmu znamená
const RESEARCH_MAP = {
    bulk_buy: { at: [0, 3], c: '#ff8f3a', icon: 'sud', say: 'Nakupuješ naftu ve velkém a za litr zaplatíš míň.' },
    logistics: { at: [1, 3], c: '#ff8f3a', icon: 'trasa', say: 'Lepší plánování tras. Auta jsou dřív u zákazníka.' },
    branding: { at: [2, 1], c: '#f0608f', icon: 'hlas', say: 'Firmu lidé znají a za přepravu zaplatí víc.' },
    eco_trucks: { at: [3, 0], c: '#35b06f', icon: 'list', say: 'Úspornější jízda, všechna auta spálí míň nafty.' },
    aero_design: { at: [4, 0], c: '#35b06f', icon: 'vitr', say: 'Hladší kabiny. Auta se míň opotřebí a vydrží déle.' },
    global_lic: { at: [3, 1], c: '#f0608f', icon: 'zeme', say: 'S mezinárodní licencí dostaneš za zakázky víc.' },
    corp_network: { at: [3, 2], c: '#f0608f', icon: 'ruce', say: 'Začnou ti volat velcí partneři. Čím lepší vztah, tím víc výhod.' },
    mega_trailers: { at: [2, 2], c: '#e2a100', icon: 'naves', say: 'Vlastní vývoj návěsů. Každá jízda s návěsem vynese víc.' },
    gps_fleet: { at: [2, 3], c: '#2f8fe8', icon: 'druzice', say: 'Satelit vidí každé auto a posílá ho nejrychlejší cestou.' },
    quantum_gps: { at: [3, 3], c: '#2f8fe8', icon: 'obeh', say: 'Vlastní síť satelitů. Zrychlí lodě a letadla.' },
    nightshift: { at: [2, 4], c: '#6a5be0', icon: 'mesic', say: 'Když auto doručí v noci, zaplatí ti o hodně víc.' },
    darkweb: { at: [2, 5], c: '#55607f', icon: 'maska', say: 'Občas se objeví zakázka z černého trhu. Platí hodně, ale je riskantní.', gain: 'Zakázky z černého trhu' },
    recruit: { at: [0, 6], c: '#1ba39c', icon: 'clovek', say: 'Vlastní personální oddělení. Nový řidič tě přijde levněji.' },
    sim: { at: [1, 6], c: '#1ba39c', icon: 'volant', say: 'Řidiči trénují nanečisto a rychleji se zlepšují.' },
    ai_disp: { at: [2, 6], c: '#1ba39c', icon: 'cip', say: 'Počítač hlídá, aby každá zakázka zaplatila co nejvíc.' },
    drone_delivery: { at: [3, 6], c: '#1ba39c', icon: 'dron', say: 'Drony hlídají provoz a auta se vyhnou zácpám.' }
};
const RESEARCH_ICONS = {
    sud: '<path d="M6 4.500h12M6 19.500h12M7 4.500c1.300 5 1.300 10 0 15M17 4.500c-1.300 5-1.300 10 0 15M8 9.500h8M8 14.500h8"/>',
    trasa: '<circle cx="6" cy="18" r="2.300"/><circle cx="18" cy="6" r="2.300"/><path d="M8.300 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.700"/>',
    hlas: '<path d="M4 10v4h3l9 4.500v-13L7 10zM8 14l1.500 5.500H12L10.800 15.500M19 9.500a4 4 0 0 1 0 5"/>',
    list: '<path d="M5 19C4 10 9 4.500 20 4.500c0 10-5 15.500-13 13.500M5 19.500c2-5 5-8 9.500-10"/>',
    vitr: '<path d="M3 9h11a2.700 2.700 0 1 0-2.700-2.700M3 13h15a2.700 2.700 0 1 1-2.700 2.700M3 17h7.500a2 2 0 1 1-2 2"/>',
    zeme: '<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c3 2.600 3.500 5.500 3.500 8.500s-.5 5.900-3.500 8.500c-3-2.600-3.500-5.500-3.500-8.500s.5-5.900 3.500-8.500z"/>',
    ruce: '<path d="M2.500 8l4-2 5 2.500L16 6l5.500 2.500v7H19M2.500 15H5l5 4 2-.8 1.700.3 1.500-1.300 1.700-.2L19 15.500l-5-4.500-3 2c-1.500.8-2.700-.8-1.600-2L12 8.500"/>',
    naves: '<path d="M2.500 6.500h19v9h-19zM8 6.500v9M14 6.500v9"/><circle cx="14" cy="18" r="1.700"/><circle cx="18.500" cy="18" r="1.700"/><path d="M5 15.500V19"/>',
    druzice: '<path d="M10 10l4 4M9 13.500l5-5 1.500 1.500-5 5zM12.800 7.200L16.500 3.500l4 4-3.700 3.700M11.200 16.800L7.500 20.500l-4-4 3.700-3.700M16.500 16a3 3 0 0 1-2.500 2.500M19.500 16a6 6 0 0 1-5.500 5.500"/>',
    obeh: '<circle cx="12" cy="12" r="4"/><path d="M8.300 13.800C4.800 16.500 2.700 18.700 3.300 19.700c1 1.500 6.500-1.200 11.500-5.300s7.500-8.600 6.300-10c-.7-.9-3.200.2-6 2.200"/><circle cx="19.500" cy="17.500" r="1.200"/><circle cx="5" cy="6" r="1.200"/>',
    mesic: '<path d="M19.500 14.500A8.500 8.500 0 1 1 10 4a6.700 6.700 0 0 0 9.500 10.500z"/><path d="M16.500 3.500v4M14.500 5.500h4"/>',
    maska: '<path d="M3 11h18M6 11l1.500-6 4.500 1.200L16.500 5 18 11"/><circle cx="7.500" cy="16" r="3"/><circle cx="16.500" cy="16" r="3"/><path d="M10.500 15.500c1-.7 2-.7 3 0"/>',
    clovek: '<circle cx="10" cy="8" r="3.500"/><path d="M3.500 20c0-4 2.800-6.500 6.500-6.500s6.500 2.500 6.500 6.500M18.500 6v6M15.500 9h6"/>',
    volant: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="2.300"/><path d="M3.700 10.500L9.800 11.500M20.300 10.500l-6.100 1M12 14.300v6.200"/>',
    cip: '<rect x="6.500" y="6.500" width="11" height="11" rx="2"/><path d="M10 10.500h4v3h-4zM9 3.500v3M15 3.500v3M9 17.500v3M15 17.500v3M3.500 9h3M3.500 15h3M17.500 9h3M17.500 15h3"/>',
    dron: '<rect x="9" y="10" width="6" height="5" rx="1.500"/><path d="M9 11L5 8.500M15 11l4-2.500M2.500 7.500h5M16.500 7.500h5M5 8.500v-1M19 8.500v-1M10 15l-1.500 3M14 15l1.500 3"/>',
    baňka: '<path d="M9.500 3.500h5M10.500 3.500v6L5 18a1.700 1.700 0 0 0 1.500 2.500h11A1.700 1.700 0 0 0 19 18l-5.500-8.500v-6M7.500 15h9"/>',
    zamek: '<rect x="5.500" y="10.500" width="13" height="9" rx="2"/><path d="M8.500 10.500V8a3.500 3.500 0 0 1 7 0v2.500"/>', ok: '<path d="M5.500 12.500l4.300 4.300L18.500 8"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>'
};
const researchIcon = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${RESEARCH_ICONS[n] || RESEARCH_ICONS.baňka}</svg>`;

// Jak na tom výzkum je: hotovo | bezi | jde | penize | reputace | zamek
function getResearchState(t, s) {
    if (s.tech.includes(t.id)) return 'hotovo'; if (s.researching && s.researching.id === t.id) return 'bezi';
    if (t.req && !s.tech.includes(t.req)) return 'zamek'; if (s.reputation < t.minRep) return 'reputace'; return s.money < t.cost ? 'penize' : 'jde';
}
// Co všechno se musí vyzkoumat předtím, od nejbližšího kroku
function getResearchPath(t, s) { const l = []; for (let q = TECH_DB.find(x => x.id === t.req); q && !s.tech.includes(q.id); q = TECH_DB.find(x => x.id === q.req)) l.unshift(q); return l; }
function getResearchHours(min) { const h = Math.floor(min / 60), m = Math.round(min % 60); return [h ? `${h} h` : '', m ? `${m} min` : ''].filter(Boolean).join(' ') || 'chvilka'; }
// Součet toho, co hotové výzkumy dávají, každý účinek zvlášť
function getResearchGain(s) {
    const list = TECH_DB.filter(t => s.tech.includes(t.id) && t.id !== s.trial), fx = [...list.map(t => t.fx || {}), ...(s.paths || [])], sum = combineFx(fx), keys = [...new Set(fx.flatMap(x => Object.keys(x)))];
    return [...keys.map(k => fxSentence({ [k]: FX_ADD.includes(k) ? sum[k] : sum[k] - 1 })), ...list.map(t => (RESEARCH_MAP[t.id] || {}).gain)].filter(Boolean);
}

// host = kam se mapa nakreslí. o: get() stav, start(id) spustí výzkum, end(minuty) text „hotovo v…“, img = složka obrázků, calm, speed = kolik minut výzkumu uběhne za minutu
function createResearch(host, o) {
    const KC = n => Math.round(n).toLocaleString('cs-CZ') + '\u00a0Kč', cut = n => n >= 1e6 ? (n / 1e6).toLocaleString('cs-CZ', { maximumFractionDigits: 2 }) + '\u00a0mil.' : Math.round(n / 1000) + '\u00a0tis.';
    host.innerHTML = '<div class="vy-mapa"><svg class="vy-silnice" aria-hidden="true"></svg><ul class="vy-klic"><li class="k1">hotovo</li><li class="k2">můžeš začít</li><li class="k3">zatím zamčeno</li></ul><div class="vy-uzly"></div><img class="vy-auto" alt="" hidden></div><section class="vy-karta" aria-label="Vybraný výzkum" tabindex="-1"></section>';
    const map = host.querySelector('.vy-mapa'), svg = host.querySelector('svg'), box = host.querySelector('.vy-uzly'), car = host.querySelector('.vy-auto'), card = host.querySelector('.vy-karta'); car.src = o.car;
    let pick = '', open = false, sheet = false, narrow = null, W = 0, spots = {}, fresh = null, html = '', shown = null;
    const kids = id => TECH_DB.filter(t => (t.req || '') === id), order = []; (function walk(id, d) { kids(id).sort((a, b) => at(a)[1] - at(b)[1] || at(a)[0] - at(b)[0]).forEach(t => { order.push([t, d]); walk(t.id, d + 1); }); })('', 0);
    function at(t) { if (RESEARCH_MAP[t.id]) return RESEARCH_MAP[t.id].at; const i = TECH_DB.filter(x => !RESEARCH_MAP[x.id]).indexOf(t); return [i % 5, 7 + Math.floor(i / 5)]; }
    const look = t => RESEARCH_MAP[t.id] || { c: '#2f8fe8', icon: 'baňka', say: t.note || '' };

    function place() { // kde zastávky stojí
        spots = {}; if (narrow) { order.forEach(([t, d], i) => { spots[t.id] = [32 + d * 27, 38 + i * 72]; }); map.style.height = order.length * 72 + 6 + 'px'; }
        else { const cols = 5, rows = Math.max(...TECH_DB.map(t => at(t)[1])) + 1, step = W / cols; TECH_DB.forEach(t => { const [x, y] = at(t); spots[t.id] = [step * (x + 0.5), 46 + y * 112]; }); map.style.height = rows * 112 + 18 + 'px'; }
    }
    function road(t) { // silnice od předchozího výzkumu
        const [x, y] = spots[t.id]; if (!t.req) return ''; const [a, b] = spots[t.req], r = 16;
        if (narrow) return `M${a} ${b}V${y - 12}Q${a} ${y} ${a + 12} ${y}H${x}`;
        if (y === b) return `M${a} ${b}H${x}`; const m = x - W / 10, s = Math.sign(y - b); return `M${a} ${b}H${m - r}Q${m} ${b} ${m} ${b + r * s}V${y - r * s}Q${m} ${y} ${m + r} ${y}H${x}`;
    }
    const says = { hotovo: () => 'hotovo', bezi: (t, s) => Math.floor(s.researching.progress / s.researching.duration * 100) + '\u00a0%', jde: t => cut(t.cost), penize: t => cut(t.cost), reputace: t => `reputace ${t.minRep}`, zamek: t => cut(t.cost) };
    const words = { hotovo: 'hotovo', bezi: 'právě se zkoumá', jde: 'můžeš začít', penize: 'chybí peníze', reputace: 'chybí reputace', zamek: 'nejdřív něco jiného' };

    // Louka kolem silnic: stromy a rybník tam, kde žádná zastávka není
    function land() {
        const tree = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="0" cy="17" rx="17" ry="5" fill="#1f154714"/><rect x="-2.500" y="6" width="5" height="11" rx="2" fill="#8a6242"/><circle cx="0" cy="-3" r="14" fill="#6fbf73"/><circle cx="-4" cy="-7" r="7" fill="#8ed08a"/></g>`;
        if (narrow) return order.map(([t, d], i) => i % 3 === 1 ? tree(W - 26 - i % 4 * 9, spots[t.id][1] + 8, 0.8 + i % 2 * 0.25) : '').join('');
        const H = parseFloat(map.style.height), X = q => W / 5 * q; return `<ellipse cx="${X(4.35)}" cy="${H - 190}" rx="${X(0.42)}" ry="46" fill="#a9dcf3"/><ellipse cx="${X(4.27)}" cy="${H - 200}" rx="${X(0.24)}" ry="20" fill="#c5e9f8"/>` + [[0.25, 175, 1.2], [0.6, 210, 0.9], [1.45, 150, 1], [1.2, 250, 1.3], [0.35, 505, 1], [0.95, 560, 1.3], [1.5, 610, 0.9], [4.75, 250, 1.2], [4.4, 300, 0.9], [4.8, 395, 1], [3.7, 520, 1.3], [3.35, 570, 0.9], [4.85, H - 270, 1.1], [3.95, H - 120, 1], [4.8, H - 105, 1.3], [4.55, H - 60, 0.9]].map(p => tree(X(p[0]), p[1], p[2])).join('');
    }
    function drawMap(s) {
        const run = s.researching, base = [], done = [], now = [];
        for (const [t] of order) { const d = road(t); if (!d) continue; const st = getResearchState(t, s); if (st === 'hotovo') done.push(`<path class="as" d="${d}"/>`); else if (st === 'bezi') now.push(d); base.push([st, d]); }
        const plan = base.filter(b => b[0] !== 'hotovo').map(b => `<path class="pl" d="${b[1]}"/>`).join('') + base.filter(b => b[0] !== 'hotovo').map(b => `<path class="pc" d="${b[1]}"/>`).join('');
        svg.setAttribute('width', W); svg.setAttribute('height', parseFloat(map.style.height));
        svg.innerHTML = land() + plan + now.map(d => `<path class="as jede" d="${d}"/>`).join('') + done.join('') + base.filter(b => b[0] === 'hotovo').map(b => `<path class="ca" d="${b[1]}"/>`).join('');
        box.innerHTML = order.map(([t]) => { const st = getResearchState(t, s), [x, y] = spots[t.id], q = look(t), p = st === 'bezi' ? run.progress / run.duration : 0;
            return `<button type="button" class="vy-uzel ${st}${fresh === t.id ? ' nove' : ''}" data-id="${t.id}" data-tech="${t.id}" aria-pressed="${pick === t.id}" aria-label="${t.n}, ${words[st]}" style="--c:${q.c};--p:${p * 360}deg;left:${x}px;top:${y}px"><i>${researchIcon(q.icon)}${st === 'hotovo' ? `<u>${researchIcon('ok')}</u>` : st === 'zamek' || st === 'reputace' ? `<u>${researchIcon('zamek')}</u>` : ''}</i><span><b>${t.n}</b><small>${says[st](t, s)}</small></span></button>`; }).join('');
        fresh = null; moveCar(s);
    }
    // Auto ujede takový kus silnice, jaký kus výzkumu je hotový. První výzkumy silnici nemají, tam stojí auto vedle.
    function moveCar(s) {
        const r = s.researching; car.hidden = !r; if (!r) return; const p = Math.min(1, r.progress / r.duration), path = svg.querySelector('.jede'), [x, y] = spots[r.id]; let q = { x: x - (narrow ? -6 : 46), y: y + (narrow ? 20 : 6) };
        if (path) { const L = path.getTotalLength(), gap = narrow ? 14 : 34, from = narrow ? 24 : 40, len = Math.max(from, from + (L - gap - from) * p); q = path.getPointAtLength(len); path.style.strokeDasharray = `${len} ${L}`; }
        car.style.transform = `translate(${q.x}px,${q.y}px)`;
    }
    function drawCard(s) {
        const t = TECH_DB.find(x => x.id === pick); if (!t) return; const st = getResearchState(t, s), q = look(t), run = s.researching, path = getResearchPath(t, s), next = kids(t.id), pts = !run && st !== 'hotovo' ? Math.min(numOr(s.points, 0), t.time) : 0, fx = fxSentence(t.fx) || q.gain || '';
        const need = [t.req && [`${TECH_DB.find(x => x.id === t.req).n}`, s.tech.includes(t.req)], t.minRep > 0 && [`Reputace ${t.minRep}, máš ${Math.floor(s.reputation)}`, s.reputation >= t.minRep], [`${KC(t.cost)}, máš ${KC(s.money)}`, s.money >= t.cost]].filter(Boolean);
        const why = run ? `Laboratoř teď zkoumá ${run.n}. Další může začít, až bude hotovo.` : st === 'penize' ? `Zbývá našetřit ${KC(t.cost - s.money)}.` : st === 'reputace' ? `Zbývá získat ${Math.ceil(t.minRep - s.reputation)} bodů reputace. Přibývají za včas doručené zakázky.` : st === 'zamek' ? path.length > 1 ? `Nejdřív jsou před ním ${path.length} jiné výzkumy.`.replace(/([5-9]) jiné/, '$1 jiných').replace(/jsou před ním ([5-9])/, 'je před ním $1') : '' : pts ? `Laboratoř má nastřádáno ${pts} bodů, výzkum bude o ${getResearchHours(pts)} kratší.` : '';
        const act = st === 'hotovo' ? `<p class="vy-ok">${researchIcon('ok')}<b>${s.trial === t.id ? 'Hotovo, teď se zkouší.' : 'Hotovo, výhoda platí napořád.'}</b></p>` : st === 'bezi' ? `<div class="vy-prubeh"><div style="--c:${q.c}"><i style="width:${run.progress / run.duration * 100}%"></i></div><p><b>${Math.floor(run.progress / run.duration * 100)}\u00a0%</b><span>${o.end((run.duration - run.progress) / (o.speed ? o.speed() : 1))}</span></p></div>`
            : `<button type="button" class="vy-start" data-start="${t.id}" ${run || st !== 'jde' ? 'disabled' : ''}>Začít za ${KC(t.cost)}</button>${why ? `<p class="vy-proc">${why}</p>` : ''}${path.length ? `<button type="button" class="vy-krok" data-id="${path[0].id}">Ukázat, čím začít: ${path[0].n}</button>` : ''}`;
        const now = `<button type="button" class="vy-zavri" aria-label="Zavřít">${researchIcon('x')}</button><header style="--c:${q.c}"><i>${researchIcon(q.icon)}</i><h2>${t.n}</h2></header><p>${q.say}</p>${fx ? `<p class="vy-zisk">${fx}</p>` : ''}${act}${o.extra ? o.extra(t, st) : ''}${st === 'hotovo' || st === 'bezi' ? '' : `<ul>${need.map(([n, ok]) => `<li class="${ok ? 'ma' : 'nema'}">${researchIcon(ok ? 'ok' : 'x')}<span>${n}</span></li>`).join('')}</ul><p class="vy-doba">Trvá <b>${getResearchHours(t.time)}</b> herního času.</p>`}${next.length ? `<div class="vy-dal"><span>${st === 'hotovo' ? 'Otevřelo cestu k' : 'Otevře cestu k'}</span>${next.map(n => `<button type="button" data-id="${n.id}" style="--c:${look(n).c}"><i>${researchIcon(look(n).icon)}</i>${n.n}</button>`).join('')}</div>` : ''}`;
        if (now !== html) { const f = card.contains(document.activeElement); html = card.innerHTML = now; if (f) card.focus({ preventScroll: true }); } card.classList.toggle('je', open);
    }
    function draw() {
        const s = o.get(), full = host.clientWidth; if (!full) return; const small = full < 620; sheet = full < 940; host.classList.toggle('uzka', small); host.classList.toggle('spod', sheet); // rozhoduje šířka celé stránky, ne mapy, jinak by se rozložení přetahovala
        const w = map.clientWidth; if (w !== W || small !== narrow) { W = w; narrow = small; place(); }
        if (!pick) pick = (s.researching && s.researching.id) || (order.find(([t]) => getResearchState(t, s) === 'jde') || order.find(([t]) => getResearchState(t, s) !== 'hotovo') || order[0])[0].id;
        const el = document.activeElement, key = box.contains(el) && el.dataset.id; if (shown) TECH_DB.forEach(t => { if (s.tech.includes(t.id) && !shown.includes(t.id)) fresh = t.id; }); shown = s.tech.slice(); drawMap(s); if (key) box.querySelector(`[data-id="${key}"]`).focus({ preventScroll: true }); drawCard(s);
    }
    function choose(id, show = true) { pick = id; open = show; draw(); if (show && sheet) card.focus({ preventScroll: true }); }
    function shut() { if (!open) return; open = false; card.classList.remove('je'); const b = box.querySelector(`[data-id="${pick}"]`); if (b && sheet) b.focus({ preventScroll: true }); }
    host.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) { if (!card.contains(e.target)) shut(); return; } if (b.dataset.lab) { o.click(b); return draw(); } if (b.dataset.id) return choose(b.dataset.id); if (b.dataset.start) { o.start(b.dataset.start); open = false; return draw(); } if (b.classList.contains('vy-zavri')) shut(); });
    host.addEventListener('keydown', e => { if (e.key === 'Escape') shut(); });
    const ro = new ResizeObserver(() => { if (map.clientWidth !== W || (host.clientWidth < 940) !== sheet) draw(); }); ro.observe(map); ro.observe(host); draw();
    return { draw, choose, shut, dispose: () => { ro.disconnect(); host.innerHTML = ''; }, get pick() { return pick; } };
}

// --- Stránka ve hře: záhlaví s laboratoří a mapa. Kreslí ji renderTech() v management.js, výzkum spouští startResearch() tamtéž. ---
const research = { map: null, seen: null, novy: '' }; // seen = hotové výzkumy při posledním kreslení, novy = co se právě dozkoumalo
const getResearchSave = () => ({ tech: state.tech, researching: state.researching, money: state.money, reputation: state.reputation, points: numOr(state.tower && state.tower.researchPoints, 0), paths: getLabFx(), trial: getLab().trial ? getLab().trial.id : '' });
function getResearchSay(s) {
    const r = s.researching, all = s.tech.length >= TECH_DB.length, free = TECH_DB.filter(t => getResearchState(t, s) === 'jde').length;
    if (r) return `Právě zkoumáme: ${r.n}, ${doneAt(getGameMinute() + (r.duration - r.progress) / (1 + getGlobalFx().research))}.`;
    if (all) return 'Všechno máme vyzkoumané. Skvělá práce!'; if (research.novy) return `Hotovo: ${research.novy}! Co zkusíme dál?`;
    return free ? `Laboratoř je volná. Začít teď ${free === 1 ? 'můžeme jeden výzkum' : `můžeme ${free} ${free < 5 ? 'výzkumy' : 'výzkumů'}, ale vždy jen jeden`}.` : 'Laboratoř je volná, teď ale na další výzkum nemáme.';
}
function renderResearchPage() {
    const head = document.getElementById('tech-status'), host = document.getElementById('tech-grid'), pane = document.getElementById('tab-tech'); if (!head || !host) return;
    research.money = Math.floor(state.money);
    const s = getResearchSave(), gain = getResearchGain(s), lab = !!(state.tower && state.tower.floors || []).includes(7), was = head.querySelector('details'), open = was ? was.open : window.innerWidth > 760;
    if (research.seen) TECH_DB.forEach(t => { if (s.tech.includes(t.id) && !research.seen.includes(t.id)) research.novy = t.n; }); if (s.researching) research.novy = ''; research.seen = s.tech.slice();
    const html = `<div class="vy-lab${lab ? ' stoji' : ''}"><div><h2>Výzkum</h2><div class="vy-rec"><img src="styl/mala.webp" alt="" onerror="imgFallback(this)"><p><small>Doktorka Malá</small>${txt(getResearchSay(s))}</p></div>
        <p class="vy-mam"><span>Hotovo <b>${TECH_DB.filter(t => s.tech.includes(t.id)).length} z ${TECH_DB.length}</b></span><span>Máš <b>${kc(s.money)}</b></span><span>Reputace <b>${Math.floor(s.reputation)}</b></span></p>
        ${gain.length ? `<details${open ? ' open' : ''}><summary>Co ti výzkum už dává (${gain.length})</summary><p class="vy-dava">${gain.map(g => `<span>${g}</span>`).join('')}</p></details>` : ''}</div>${lab ? '<img class="vy-foto" src="styl/vyzkum_laborator.webp" alt="Laboratoř v 7. patře věže">' : ''}</div>`;
    if (head._html !== html) { const f = head.contains(document.activeElement); head.innerHTML = head._html = html; if (f) head.querySelector('summary')?.focus({ preventScroll: true }); }
    renderLabLog();
    if (!pane.classList.contains('active')) return; // mapa potřebuje znát svoji šířku
    if (!research.map) {
        host.className = 'vy'; host.setAttribute('aria-label', 'Mapa výzkumu');
        research.map = createResearch(host, { get: getResearchSave, start: id => { const t = TECH_DB.find(x => x.id === id); if (t && getResearchState(t, getResearchSave()) === 'jde') startResearch(t.id, t.cost, t.time, t.n); }, end: min => doneAt(getGameMinute() + min), speed: () => 1 + getGlobalFx().research, car: 'styl/vyzkum_auto.webp', extra: getLabCard, click: clickLab });
    } else research.map.draw();
    const ask = getLab().ask; if (ask) { getLab().ask = ''; research.map.choose(ask); } // laboratoř se na něco ptá (vyzkum-objevy.js)
}
