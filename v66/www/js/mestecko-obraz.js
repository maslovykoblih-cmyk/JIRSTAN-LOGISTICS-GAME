// ============================================================
// JIRSTANOV: OBRÁZEK MĚSTA
// Krajina a na ní vrstvy staveb z hotových obrázků (složka jirstanov/, předloha podklady/jirstanov.html). Bez 3D.
// Plátno má 2400 × 1029 bodů. Každá stavba má fáze základy, stavba, dokončení, hotovo a vylepšeno, vidět je vždycky jen jedna a jen ta se stahuje.
// Auta, lidi, vlak a dělníky kreslí tři lehká plátna, nejvýš 30× za vteřinu a jen když je záložka vidět. V klidném režimu se nehýbe nic.
// Stránka je v mestecko.js. Scéna se staví jednou (townScene.show), potom se jen přepínají vrstvy.
// ============================================================

// Kam patří která vrstva: [x, y, šířka, výška]
const TOWN_LAYERS = {'rozhledna':{'hotovo':[277,155,247,378],'vylepseno':[277,155,356,378],'stavba':[374,315,172,218],'zaklady':[356,356,225,177],'dokonceni':[272,155,310,378]},
    'nadrazi':{'hotovo':[1484,333,391,360],'vylepseno':[1484,333,393,360],'stavba':[1484,398,362,284],'zaklady':[1484,320,376,361],'dokonceni':[1484,320,393,362]},
    'skola':{'hotovo':[470,360,412,324],'vylepseno':[399,360,483,324],'bedna':[673,375,42,70],'stavba':[471,314,428,370],'zaklady':[470,436,429,257],'dokonceni':[470,358,412,326]},
    'knihovna':{'hotovo':[1166,377,255,205],'vylepseno':[1166,377,261,205],'bedna':[1296,379,38,69],'stavba':[1160,312,304,271],'zaklady':[1160,441,303,142],'dokonceni':[1166,356,255,226]},
    'kino':{'hotovo':[1372,473,275,216],'vylepseno':[1372,447,275,242],'stavba':[1392,510,290,177],'zaklady':[1390,510,292,178],'dokonceni':[1388,473,277,216]},
    'pekarna':{'hotovo':[733,395,218,295],'vylepseno':[641,395,331,295],'stavba':[720,543,231,145],'zaklady':[720,543,231,146],'dokonceni':[733,397,224,294]},
    'kasna':{'hotovo':[934,544,240,142],'vylepseno':[934,544,240,142],'stavba':[934,560,253,121],'zaklady':[935,560,252,121],'dokonceni':[933,542,241,139]},
    'trznice':{'hotovo':[1152,571,259,119],'vylepseno':[1152,548,259,142],'stavba':[1178,556,219,127],'zaklady':[1178,556,219,127],'dokonceni':[1162,571,249,111]},
    'park':{'hotovo':[81,693,406,240],'vylepseno':[81,693,406,243],'stavba':[129,693,358,235],'zaklady':[44,687,443,266],'dokonceni':[44,685,443,268]},
    'hriste':{'hotovo':[478,711,398,221],'vylepseno':[478,711,398,221],'stavba':[478,745,397,189],'zaklady':[478,684,410,269],'dokonceni':[478,684,410,269]},
    'koupaliste':{'hotovo':[1269,712,446,238],'vylepseno':[1269,712,446,238],'stavba':[1307,746,401,207],'zaklady':[1256,736,455,217],'dokonceni':[1260,712,455,241]},
    'hasicarna':{'hotovo':[1652,593,741,436],'vylepseno':[1652,593,741,436],'stavba':[1682,620,523,409],'zaklady':[1682,716,704,313],'dokonceni':[1672,597,714,432]}};
const TOWN_FRONT = {'popredi-vlak':[48,358,2352,128],'popredi-silnice':[0,685,2399,71]};
// Výřezy v atlasu postavy.webp: [x, y, šířka, výška, kotva x, kotva y]. Koncovka -p jede doprava, -l doleva, -s je stín člověka.
const TOWN_PARTS = {'balon':[0,0,121,170,60.5,170.0],'vlajka-z-1':[123,0,80,130,40.0,130.0],'vlajka-z-2':[205,0,80,130,40.0,130.0],'vlajka-z-3':[287,0,80,130,40.0,130.0],'mrak1':[369,0,182,110,91.0,110.0],'mrak2':[553,0,186,110,93.0,110.0],'mrak3':[741,0,188,110,94.0,110.0],'kamion-l':[0,172,196,109,110.5,102.0],'hasici-l':[198,172,262,102,153.5,96.0],'kamion-p':[462,172,222,101,118.5,98.0],'autobus-l':[686,172,207,94,121.5,86.0],'autobus-p':[0,283,218,91,133.0,87.0],'holka-p':[220,283,36,91,18.0,89.0],'dodavka-p':[258,283,196,88,103.0,84.0],'dodavka-l':[456,283,168,87,93.5,84.0],'vlak':[0,376,742,84,741.0,83.0],'holka-l':[744,376,38,84,19.0,82.0],'pan-p':[784,376,76,84,38.0,82.0],'pani-p':[862,376,70,82,34.5,80.0],'pani-l':[934,376,70,80,34.5,78.0],'deda-p':[0,462,83,80,41.0,78.0],'bagr-rameno':[85,462,74,80,37.0,80.0],'pan-l':[161,462,39,79,19.0,77.0],'deda-l':[202,462,57,75,28.0,73.0],'bagr':[261,462,81,74,40.5,74.0],'kluk-l':[344,462,54,65,26.5,63.0],'kluk-p':[400,462,57,65,28.0,63.0],'cervene-p':[459,462,127,64,69.5,58.0],'d-chuze-1':[588,462,38,64,19.0,64.0],'d-chuze-2':[628,462,38,64,19.0,64.0],'d-chuze-3':[668,462,38,64,19.0,64.0],'d-chuze-4':[708,462,38,64,19.0,64.0],'d-prkno-1':[748,462,54,64,27.0,64.0],'d-prkno-2':[804,462,54,64,27.0,64.0],'d-prkno-3':[860,462,54,64,27.0,64.0],'d-prkno-4':[916,462,54,64,27.0,64.0],'d-kladivo1':[972,462,45,64,22.5,64.0],'d-kladivo2':[0,544,49,64,24.5,64.0],'d-zdeni':[51,544,52,64,26.0,64.0],'d-mava':[105,544,39,64,19.5,64.0],'pes-1':[146,544,57,64,28.5,64.0],'pes-2':[205,544,57,64,28.5,64.0],'pes-3':[264,544,57,64,28.5,64.0],'pes-4':[323,544,57,64,28.5,64.0],'kolo-p':[382,544,99,62,67.0,51.0],'zelene-p':[483,544,126,61,68.0,55.0],'modre-l':[611,544,131,58,72.5,54.0],'oranzove-l':[744,544,137,58,81.0,54.0],'ovce1':[883,544,65,56,32.5,56.0],'ovce2':[0,610,78,56,39.0,56.0],'ovce3':[80,610,66,56,33.0,56.0],'ovce4':[148,610,67,56,33.5,56.0],'michacka':[217,610,55,52,27.5,52.0],'kocka1':[274,610,32,40,16.0,40.0],'kocka2':[308,610,38,40,19.0,40.0],'buben':[348,610,43,38,21.5,38.0],'ptak-1':[393,610,39,34,19.5,34.0],'ptak-2':[434,610,39,34,19.5,34.0],'ptak-3':[475,610,39,34,19.5,34.0],'ptak-4':[516,610,39,34,19.5,34.0],'deda-p-s':[557,610,86,33,45.0,26.0],'pani-l-s':[645,610,89,31,52.5,26.0],'deda-l-s':[736,610,61,31,29.0,26.0],'pani-p-s':[799,610,87,31,49.5,26.0],'pan-p-s':[888,610,93,30,57.0,26.0],'kluk-p-s':[0,668,75,30,40.0,25.0],'kachna1':[77,668,35,30,17.5,30.0],'pan-l-s':[114,668,86,29,64.0,26.0],'holka-p-s':[202,668,77,29,68.0,26.0],'kluk-l-s':[281,668,53,28,26.5,24.0],'holka-l-s':[336,668,57,28,42.0,24.0],'kachna2':[395,668,40,26,20.0,26.0]};
const TOWN_STAGE = ['', 'zaklady', 'stavba', 'dokonceni', 'hotovo', 'vylepseno'];
// Který kousek města je na kartě: [x, y, šířka], poměr stran 4 : 3
const TOWN_CROP = { park: [75, 660, 420], hriste: [470, 660, 410], pekarna: [650, 395, 390], kasna: [940, 520, 240], skola: [475, 352, 410], trznice: [1155, 535, 255], knihovna: [1160, 372, 285], hasicarna: [1660, 590, 440], koupaliste: [1265, 680, 450], kino: [1375, 455, 300], rozhledna: [265, 150, 390], nadrazi: [1550, 325, 300] };
const townSrc = n => `jirstanov/${n}.webp`, townBox = r => `left:${r[0] / 24}%;top:${r[1] / 10.29}%;width:${r[2] / 24}%;height:${r[3] / 10.29}%`;
// Obrázek stavby na kartě: výřez krajiny a v něm hotová stavba
const townArt = (id, up) => { const [x, y, w] = TOWN_CROP[id], f = up ? 'vylepseno' : 'hotovo'; return `<span class="mt-art" aria-hidden="true"><span style="width:${240000 / w}%;left:${-x / w * 100}%;top:${-y / (w * 0.75) * 100}%"><img src="${townSrc('krajina')}" alt="" style="left:0;top:0;width:100%;height:100%"><img src="${townSrc(`${id}-${f}`)}" alt="" style="${townBox(TOWN_LAYERS[id][f])}"></span></span>`; };

// Fáze každé stavby podle toho, co je postavené a kolik fůr je na místě
function getTownStages(t) {
    const st = {}, n = t.now; for (const id in TOWN_LAYERS) { const b = t.have.find(x => x.id === id); st[id] = b ? b.up ? 5 : 4 : 0; }
    if (n && !n.up) st[n.id] = !n.got ? 1 : n.got < n.need && n.got / n.need < 0.67 ? 2 : 3; return st;
}

// Šňůra praporků mezi lampami na náměstí
const townFlags = () => { const y = x => 8 + 44 * (1 - ((x - 300) / 300) ** 2), c = ['#ff5d5d', '#ffc933', '#3f8cff', '#35b06f', '#ff8527']; return `<path d="M0 8Q300 96 600 8" fill="none" stroke="#fff6dd" stroke-width="3"/>${Array.from({ length: 17 }, (_, i) => { const x = 28 + i * 34; return `<path d="M${x - 11} ${y(x - 11)}L${x + 11} ${y(x + 11)}L${x} ${y(x) + 24}Z" fill="${c[i % 5]}"/>`; }).join('')}`; };

const townScene = (() => {
    const AUTA = [['cervene-p',.82,66,0,0],['autobus-l',.8,46,1,0],['kamion-p',.8,50,0,0],['dodavka-l',.8,58,1,0],['modre-l',.82,70,1,2],['dodavka-p',.8,58,0,3],['kolo-p',.85,30,0,1],['oranzove-l',.82,66,1,5],['autobus-p',.8,46,0,6],['kamion-l',.8,50,1,8],['zelene-p',.82,68,0,9],['hasici-l',.72,92,1,0,'hasicarna']], LIDE = [['pani',15,0,0],['pan',17,1,0],['kluk',20,0,1],['deda',9,1,1],['holka',17,0,0],['pan',16,0,1],['pani',14,1,1],['kluk',19,1,0],['holka',16,1,1],['deda',9,0,0]];
    const DELA = {park:[165,385,908],hriste:[520,830,905],pekarna:[770,915,680],kasna:[960,1130,682],skola:[560,720,664],trznice:[1205,1365,684],knihovna:[1190,1350,574],hasicarna:[1790,2040,920],koupaliste:[1370,1660,934],kino:[1440,1640,678],rozhledna:[415,550,432],nadrazi:[1540,1760,502]}; // dělníci chodí od x do x, zem
    const BAGR = {park:[330,880],hriste:[640,886],koupaliste:[1500,914],hasicarna:[1985,900]}, MICH = {skola:[690,652],hasicarna:[2085,905],kino:[1625,672],hriste:[560,880]};
    const KOMIN = [['pekarna', 892, 478, 3], ['rozhledna', 527, 325, 5], ['', 316, 457, 0], ['', 1862, 517, 0]], VODA = [['kasna', 1075, 612, 48, 14, 4], ['park', 318, 846, 66, 16, 4], ['koupaliste', 1540, 868, 78, 22, 4]];
    const names = Object.keys(TOWN_LAYERS), atlas = new Image();
    let root = null, el = {}, st = {}, rail, street, air, ctx, W = 0, cas = 0, last = 0, loop = 0, dust = [], bits = [], working = '', night = false, winter = false, svatek = {}, cars = [], people = [];

    // Zimní vrstva má jiný obrázek i místo. Dokončení zimní obrázek nemá, ukáže se místo něj hrubá stavba.
    function dress(i) { const n = i.dataset.n, z = winter && (TOWN_ZIMA[n] ? n : n.replace('dokonceni', 'stavba')), r = z && TOWN_ZIMA[z]; i.style.cssText = townBox(r || i._r); i.dataset.src = townSrc(r || winter && n === 'krajina' ? 'zima/' + z : n); }
    // Zima a zpátky: starý obrázek se přes nový pomalu rozplyne. Vrstvy, které nejsou vidět, se stáhnou, až budou potřeba.
    function setWinter(on, slow) {
        if (slow) { const old = root.cloneNode(true); old.querySelectorAll('button, canvas').forEach(e => e.remove()); old.classList.add('mt-prolni'); root.append(old); setTimeout(() => old.remove(), 1700); }
        winter = on; root.querySelectorAll(':scope > img[data-n]').forEach(i => { dress(i); if (!i.classList.contains('v') || i.classList.contains('on')) i.src = i.dataset.src; else i.removeAttribute('src'); });
    }
    // Slavnost: velká má kopec i náměstí, menší jen náměstí
    function setParty(f) { for (const k in svatek) { const n = f && (k === 'namesti' || f.full) ? `${f.id}-${k}` : '', i = svatek[k]; i.hidden = !n; if (n && i._n !== n) { i._n = n; i.style.cssText = townBox(TOWN_SLAVNOSTI[n]); i.src = townSrc('slavnosti/' + n); } } }
    function build(box) {
        box.innerHTML = '<div class="mt-map"><div class="mt-noc"></div></div>'; root = box.firstChild; el = {}; st = {}; dust = []; bits = [];
        const night = root.firstChild, add = e => { root.insertBefore(e, night); return e; }, pic = (n, r, cls = '') => { const i = new Image(); i.alt = ''; i.draggable = false; i.className = cls; i._r = r; i.dataset.n = n; dress(i); if (!cls) i.src = i.dataset.src; return add(i); };
        const party = () => { const i = new Image(); i.alt = ''; i.draggable = false; i.hidden = true; return add(i); };
        const strip = (y, h) => { const c = document.createElement('canvas'); c.y = y; c.h = h; c.style.cssText = townBox([0, y, 2400, h]); return add(c); };
        pic('krajina', [0, 0, 2400, 1029]).alt = 'Pohled na Jirstanov a základnu JIRSTAN'; svatek = { kopec: party() }; rail = strip(385, 80); pic('popredi-vlak', TOWN_FRONT['popredi-vlak']);
        for (const n of names) { st[n] = 0; el[n] = {}; for (const f of ['zaklady', 'stavba', 'bedna', 'dokonceni', 'hotovo', 'vylepseno']) if (TOWN_LAYERS[n][f]) el[n][f] = pic(n + '-' + f, TOWN_LAYERS[n][f], f === 'bedna' ? 'v bedna' : 'v'); if (n === 'trznice') { svatek.namesti = party(); street = strip(620, 140); pic('popredi-silnice', TOWN_FRONT['popredi-silnice']); } }
        root.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 2000 857" aria-hidden="true"><text x="920" y="642" font-size="23" letter-spacing="2" fill="#fff6dd">JIRSTANOV</text><text x="1733" y="157" font-size="26" letter-spacing="1" textLength="112" fill="#ffc93c">JIRSTAN</text></svg>');
        root.insertAdjacentHTML('beforeend', `<div class="mt-prapory" hidden><svg viewBox="0 0 600 70" aria-hidden="true">${townFlags()}</svg></div>`); air = strip(0, 1029); ctx = air.getContext('2d');
        root.insertAdjacentHTML('beforeend', `<button type="button" class="mt-cil" data-mt="base" aria-label="Základna JIRSTAN" style="${townBox([1890, 60, 510, 540])}"></button>${names.map(n => `<button type="button" class="mt-cil" data-mt="see" data-id="${n}" aria-label="${getTownBuild(n).n}" style="${townBox([TOWN_CROP[n][0], TOWN_CROP[n][1], TOWN_CROP[n][2], TOWN_CROP[n][2] * 0.75])}" hidden><span hidden></span></button>`).join('')}`);
        root.insertAdjacentHTML('beforeend', `<button type="button" class="mt-cil mt-plakat" data-mt="poster" aria-label="Plakát firmy" style="${townBox([1068, 128, 168, 142])}" hidden></button>`);
        cars = AUTA.map((a, i) => ({ n: a[0], k: a[1], r: a[2], zpet: a[3], od: a[4], kdy: a[5], d: TOWN_PARTS[a[0]][2] * a[1] * 0.78, x: (160 + i * 437) % 2700, jede: !a[4] && !a[5] })); people = LIDE.map((a, i) => ({ n: a[0] + (a[2] ? '-l' : '-p'), r: a[1], zpet: a[2], dole: a[3], x: (150 + i * 330) % 2400, f: i * 1.3 })); W = 0;
    }
    // Přepne stavbu do jiné fáze. slow = nechá ji vyrůst a zvedne prach.
    function stage(n, to, slow) {
        const f = TOWN_STAGE[to]; st[n] = to;
        for (const [k, i] of Object.entries(el[n])) {
            const on = k === f || k === 'bedna' && f === 'stavba', was = i.classList.contains('on'); i.classList.remove('roste', 'mizi');
            if (on) { if (!i.src) i.src = i.dataset.src; i.classList.add('on'); if (slow && k !== 'bedna') { void i.offsetWidth; i.classList.add('roste'); } }
            else if (was) { if (!slow) i.classList.remove('on'); else setTimeout(() => { if (k === TOWN_STAGE[st[n]] || k === 'bedna' && st[n] === 2) return; i.classList.remove('on'); i.classList.add('mizi'); }, k === 'bedna' ? 0 : 1700); }
        }
        if (slow && to) dust.push({ r: TOWN_LAYERS[n][f], t: 0, d: 1.9, konec: to > 3 });
    }
    // Štítek nad stavbou: co potřebuje, nebo že děkuje
    function wish(b, t) {
        const s = b.firstChild, n = b.dataset.id, o = getTownOrders().find(x => x.townOrder === n), thank = t.thanks && t.thanks.id === n, say = thank ? 'Děkujeme!' : o ? o.cargo : '';
        s.hidden = !say; if (s.textContent !== say) s.textContent = say; s.className = (thank ? 'dik ' : '') + (TOWN_CROP[n][1] > 580 ? 'dole' : ''); /* vepředu je štítek pod stavbou, ať nezakrývá silnici */ b.setAttribute('aria-label', getTownBuild(n).n + (say ? ': ' + say : ''));
    }
    // Auto, které splnilo přání: přijede ulicí, na chvilku zastaví u stavby a odjede
    function visit(n, type) {
        if (!root || root.classList.contains('klid') || !TOWN_CROP[n]) return; const cil = Math.max(260, Math.min(2140, TOWN_CROP[n][0] + TOWN_CROP[n][2] / 2)), z = cil > 1200 ? 1 : 0, big = type !== 'van', sprite = (big ? 'kamion' : 'dodavka') + (z ? '-l' : '-p'), side = z ? 1 : -1;
        const free = d => !cars.some(a => a.zpet === z && a.jede && Math.abs(a.x - cil - side * d) < 150), gap = [300, 240, 360, 180, 420, 120, 480, 60, 540].find(free); // objeví se v mezeře mezi auty, a když žádná není, přijede od kraje
        cars.push({ n: sprite, k: big ? 0.86 : 0.88, r: 84, zpet: z, od: 0, d: TOWN_PARTS[sprite][2] * 0.69, x: gap ? cil + side * gap : z ? 2561 : -161, jede: !!gap, cil, stoji: 4, a: 0 });
    }
    // Ukáže město ve stavu t. Poprvé se scéna postaví, potom se mění jen to, co se změnilo.
    function show(box, t, see) {
        const calm = isBaseCalm(), fresh = !root || !box.contains(root), want = getTownStages(t), h = numOr(state.hour, 12), fest = getFestToday(), cold = fest ? FESTS[fest.id].when === 'winter' : getSeasonLook().snow > 0.5; if (fresh) { winter = cold; build(box); } else if (cold !== winter) setWinter(cold, !calm); setParty(fest);
        for (const n of names) { let to = want[n]; if (fresh && !calm && t.news === n && to >= 4) { stage(n, to - 1); setTimeout(() => { if (root && box.contains(root) && st[n] < to) stage(n, to, true); }, 500); } else if (st[n] !== to) stage(n, to, !fresh && !calm); }
        root.querySelectorAll('[data-mt=see]').forEach(b => { b.hidden = want[b.dataset.id] < 4; b.classList.toggle('on', see === b.dataset.id); wish(b, t); });
        const sign = getRunningPoster(), board = root.querySelector('.mt-plakat'), face = sign ? posterHtml(sign) : ''; board.hidden = !sign || !!(fest && fest.full); if (board._html !== face) board.innerHTML = board._html = face; root.querySelector('.mt-prapory').hidden = !hasTownFlags(); // plakát na stráni a praporky nad náměstím (promo.js, povest.js)
        working = t.now ? t.now.id : ''; night = h < 5 || h >= 21; root.dataset.when = night ? 'night' : h < 7 || h >= 19 ? 'eve' : 'day'; root.classList.toggle('klid', calm);
        if (calm) { [rail, street, air].forEach(c => { c.width = c.width; }); return; } if (!atlas.src) atlas.src = townSrc('postavy'); if (!loop) { last = 0; loop = requestAnimationFrame(frame); }
    }

    // --- Kreslení dílů. Souřadnice jsou body plátna 2400 × 1029. ---
    function part(c, n, x, y, v, back, rot) { const r = TOWN_PARTS[n], w = v * r[2] / r[3]; c.save(); c.translate(x, y); if (back) c.scale(-1, 1); if (rot) c.rotate(rot); c.drawImage(atlas, r[0], r[1], r[2], r[3], -w / 2, -v, w, v); c.restore(); }
    function shade(c, x, y, w) { c.fillStyle = 'rgba(20,24,30,.28)'; c.beginPath(); c.ellipse(x, y, w, w * 0.13, 0, 0, 7); c.fill(); }
    function ride(c, n, x, y, k) { const r = TOWN_PARTS[n], z = k * 2400 / 3061; c.drawImage(atlas, r[0], r[1], r[2], r[3], x - r[4] * z, y - r[5] * z, r[2] * z, r[3] * z); } // kotva = střed kol nebo chodidel
    function heart(c, x, y) { c.fillStyle = '#ff4d6d'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x - 24, y - 15, x - 14, y - 32, x, y - 21); c.bezierCurveTo(x + 14, y - 32, x + 24, y - 15, x, y); c.stroke(); c.fill(); }
    // Chůze: tělo se pohupuje a nohy pod ním se střídavě rozkročí a sejdou
    function walk(c, n, x, y, k, t) {
        const r = TOWN_PARTS[n], z = k * 2400 / 3061, q = Math.sin(t), f = n.startsWith('deda') ? 0.82 + 0.18 * q * q : 0.45 + 0.55 * Math.abs(q), h = r[3] * (n.startsWith('pani') ? 0.86 : n.startsWith('holka') ? 0.84 : 0.7), up = (1 - Math.abs(q)) * 1.1;
        c.globalAlpha = 0.75; ride(c, n + '-s', x, y, k); c.globalAlpha = 1;
        c.drawImage(atlas, r[0], r[1] + h - 1, r[2], r[3] - h + 1, x - r[4] * z * f, y - (r[5] - h + 1) * z, r[2] * z * f, (r[3] - h + 1) * z); c.drawImage(atlas, r[0], r[1], r[2], h, x - r[4] * z, y - r[5] * z + 0.4 - up * 0.4, r[2] * z, h * z + up * 0.4);
    }
    function digger(c, x, y) {
        const P = TOWN_PARTS, v = 46, w = v * P.bagr[2] / P.bagr[3], a = v * 0.95, q = P['bagr-rameno'], aw = a * q[2] / q[3], t = Math.sin(cas * 0.9 + x);
        c.save(); c.translate(x + w * 0.17, y - v * 0.42); c.rotate(-0.16 + t * 0.2); c.drawImage(atlas, q[0], q[1], q[2], q[3], -aw * 0.08, -a * 0.83, aw, a); c.restore(); part(c, 'bagr', x, y, v);
    }
    function traffic(dt, s, done) {
        const K = rail.getContext('2d'), U = street.getContext('2d');
        K.setTransform(s, 0, 0, s, 0, -rail.y * s); K.clearRect(0, rail.y, 2400, rail.h); if (st.nadrazi > 3) ride(K, 'vlak', (cas * 95 + 900) % 5200 - 300, 445, 0.84);
        U.setTransform(s, 0, 0, s, 0, -street.y * s); U.clearRect(0, street.y, 2400, street.h);
        const walkers = d => people.forEach((l, i) => { if (l.dole !== d || done < i * 1.1 || night && i > 2) return; l.x += (l.zpet ? -1 : 1) * l.r * dt; if (l.x > 2440) l.x = -40; if (l.x < -40) l.x = 2440; walk(U, l.n, l.x, l.dole ? 747 : 686, 0.6, cas * l.r * 0.34 + l.f); });
        const rides = a => a.kdy ? st[a.kdy] > 3 : done >= a.od; walkers(0);
        for (const z of [1, 0]) { // každý směr jede ve svém pruhu, auta si drží rozestup a nové vždycky přijede od kraje
            const J = cars.filter(a => a.zpet === z && a.jede), nove = cars.find(a => a.zpet === z && !a.jede && rides(a)), kraj = z ? 2560 : -160; if (nove && J.every(b => Math.abs(b.x - kraj) > 230)) { nove.jede = true; nove.x = kraj; J.push(nove); }
            for (const a of J) {
                let v = a.r; for (const b of J) if (b !== a && b.x > -161 && b.x < 2561) { const d = (b.x - a.x) * (z ? -1 : 1), m = (a.d + b.d) / 2 + 14; if (d >= 0 && d < m + 34) v = Math.min(v, d < m ? 0 : b.v ?? b.r); }
                if (a.cil) { a.a = Math.min(1, a.a + dt * 1.6); const d = (a.cil - a.x) * (z ? -1 : 1); if (a.stoji > 0 && d < 90) { v = Math.min(v, Math.max(16, d * 1.1)); if (d < 6) { v = 0; a.stoji -= dt; } } } // host se zvolna objeví, dobrzdí a postojí
                a.v = v; a.x += (z ? -1 : 1) * v * dt; if (a.cil && (z ? a.x < -150 : a.x > 2550)) { a.pryc = true; continue; } if (z ? a.x < -160 : a.x > 2560) a.x = J.every(b => b === a || Math.abs(b.x - kraj) > 230) ? kraj : z ? -161 : 2561;
            }
            for (const a of J) { U.globalAlpha = a.a ?? 1; ride(U, a.n, a.x, (z ? 710 : 733) + (a.v ? Math.sin(cas * 9 + a.r) * 0.3 : 0), a.k); if (a.cil && a.stoji > 0 && a.stoji < 4) { U.globalAlpha = Math.min(1, (4 - a.stoji) * 1.5, a.stoji * 2); heart(U, a.x, (z ? 710 : 733) - TOWN_PARTS[a.n][3] * a.k * 0.78 - 9 - Math.sin(cas * 2) * 2); } } U.globalAlpha = 1; // srdíčko nad autem, které zastavilo
        }
        if (cars.some(a => a.pryc)) cars = cars.filter(a => !a.pryc); walkers(1);
    }
    function life() {
        const c = ctx; c.globalAlpha = 0.8; part(c, 'mrak1', (cas * 5 + 500) % 2700 - 150, 62, 46); part(c, 'mrak2', (cas * 3.4 + 1900) % 2700 - 150, 50, 34); c.globalAlpha = 1;
        part(c, 'vlajka-z-' + [1, 2, 3, 2][Math.floor(cas * 5) % 4], 2078, 104, 64);
        if (!night) { part(c, 'balon', (cas * 7 + 1180) % 2700 - 150, 178 + Math.sin(cas * 0.5) * 8, 96, 0, Math.sin(cas * 0.6) * 0.03); for (let i = 0; i < 4; i++) { const l = cas * (58 + i * 7) + i * 760; part(c, 'ptak-' + [1, 2, 4, 3, 3, 4][Math.floor(cas * 9 + i * 2) % 6], l % 3100 - 200, 215 + i * 34 + Math.sin(cas * 1.3 + i * 2) * 22, 15 + i % 2 * 3); } }
        if (!winter) for (const [a, y, o] of [[640, 1000, 0], [1330, 985, 5], [505, 968, 9]]) { const t = (cas + o) % 16, go = t > 10, z = Math.floor((cas + o) / 16) % 2, p = go ? (t - 10) * 6 : 0, x = a + (z ? 36 - p : p); shade(c, x, y, 17); part(c, go ? 'ovce' + (3 + Math.floor(cas * 4) % 2) : t > 3 ? 'ovce2' : 'ovce1', x, y, 34, z); }
        part(c, cas % 14 > 11 ? 'kocka2' : 'kocka1', 1500, 985, 20); if (st.park > 3 && !winter) part(c, cas % 9 > 6.5 ? 'kachna2' : 'kachna1', 330 + Math.sin(cas * 0.22) * 34, 853, 14, Math.cos(cas * 0.22) < 0);
        const n = working; if (!DELA[n] || night) return; const f = st[n], [a, b, y] = DELA[n], d = b - a, i = names.indexOf(n);
        if (f === 1 && BAGR[n]) digger(c, ...BAGR[n]); if (f === 2 && MICH[n]) { const [p, q] = MICH[n], D = TOWN_PARTS.buben; part(c, 'michacka', p, q, 30); c.save(); c.translate(p, q - 20); c.rotate(Math.sin(cas * 3) * 0.07); c.drawImage(atlas, D[0], D[1], D[2], D[3], -13, -11, 26, 26 * D[3] / D[2]); c.restore(); }
        const t = (cas * 20 + i * 37) % (2 * d), z = t > d, p = z ? a + 2 * d - t : a + t; shade(c, p, y, 9); part(c, (z ? 'd-chuze-' : 'd-prkno-') + (1 + Math.floor(cas * 6 + i) % 4), p, y - Math.abs(Math.sin(cas * 6.5 + i)) * 1.5, 32, z);
        const u = (cas * 0.5 + i * 0.37) % 3; part(c, u > 2 ? 'd-zdeni' : Math.floor(cas * 3) % 2 ? 'd-kladivo1' : 'd-kladivo2', b + (i % 2 ? 8 : -d / 2), y - 10 - i % 3 * 3, 31, i % 2);
    }
    // Prach při stavbě, konfety po dokončení, kouř z komínů, třpyt na vodě
    function sparks(dt) {
        const c = ctx;
        for (const P of dust) {
            P.t += dt; const [a, b, w, h] = P.r, p = Math.min(1, P.t / P.d), y = b + h * (1 - p * p * (3 - 2 * p)); if (bits.length < 110) for (let i = 0; i < 2; i++) bits.push({ x: a + Math.random() * w, y: P.konec && i ? y + Math.random() * 12 : b + h * (0.8 + Math.random() * 0.18), vx: (Math.random() - 0.5) * 36, vy: -12 - Math.random() * 26, r: 5 + Math.random() * 9, z: 1, d: 0.9 + Math.random() * 0.5, c: '214,190,150' });
            if (P.t > P.d && P.konec) for (let i = 0; i < 26; i++) bits.push({ x: a + w / 2 + (Math.random() - 0.5) * w * 0.7, y: b + h * 0.35, vx: (Math.random() - 0.5) * 150, vy: -60 - Math.random() * 130, g: 190, z: 1, d: 1.3 + Math.random() * 0.6, k: ['#ffc93c', '#f0483c', '#7a5ae0', '#2fa37a', '#2fa3d8'][i % 5], o: Math.random() * 6 });
        }
        dust = dust.filter(P => P.t <= P.d);
        for (const [n, a, b, f] of KOMIN) if ((!n || st[n] >= f) && Math.random() < dt * 2.2) bits.push({ x: a, y: b, vx: 5 + Math.random() * 6, vy: -20 - Math.random() * 8, r: 5, rr: 7, z: 0.55, d: 2.6, c: '255,255,255' });
        bits = bits.filter(p => (p.z -= dt / p.d * (p.rr ? 0.55 : 1)) > 0);
        for (const p of bits) {
            p.x += p.vx * dt; p.y += p.vy * dt; if (p.g) p.vy += p.g * dt; if (p.rr) p.r += p.rr * dt;
            if (p.k) { c.save(); c.globalAlpha = Math.min(1, p.z * 2); c.fillStyle = p.k; c.translate(p.x, p.y); c.rotate(p.o + cas * 5); c.fillRect(-5, -3, 10, 6); c.restore(); }
            else { const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r); g.addColorStop(0, `rgba(${p.c},${p.z * 0.6})`); g.addColorStop(1, `rgba(${p.c},0)`); c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill(); }
        }
        if (!winter) for (const [n, a, b, rx, ry, f] of VODA) if (st[n] >= f) for (let i = 0; i < 7; i++) { const z = Math.sin(cas * 1.7 + i * 2.1); if (z > 0.3) { const u = i * 2.4, k = 0.3 + 0.65 * (i * 37 % 10 / 10); c.fillStyle = `rgba(255,255,255,${(z - 0.3) * 0.5})`; c.beginPath(); c.ellipse(a + Math.cos(u) * rx * k, b + Math.sin(u) * ry * k, 5, 1.5, 0, 0, 7); c.fill(); } }
    }
    function frame(t) {
        loop = 0; if (!root || !root.isConnected || getActiveTab() !== 'town' || root.classList.contains('klid')) return; loop = requestAnimationFrame(frame); // jinde se nekreslí, rozjede to až show()
        if (document.hidden || t - last < 33) return; const dt = Math.min(0.1, last ? (t - last) / 1000 : 0.03); last = t; cas += dt;
        const w = Math.min(1600, Math.round(root.clientWidth * Math.min(devicePixelRatio || 1, 1.5))); if (!w) return; if (w !== W) { W = w; for (const c of [rail, street, air]) { c.width = W; c.height = Math.round(W * c.h / 2400); } }
        const s = W / 2400; ctx.setTransform(s, 0, 0, s, 0, 0); ctx.clearRect(0, 0, 2400, 1029);
        if (atlas.complete && atlas.naturalWidth) { traffic(dt, s, names.filter(n => st[n] > 3).length); life(); } sparks(dt);
    }
    return { show, visit, guests: () => cars.filter(a => a.cil).length, stage: () => ({ ...st }), runs: () => !!loop, step: n => { for (let i = 0; i < n; i++) frame((last || 1) + 40); } };
})();
