// ============================================================
// SMĚNA NA JEŠTĚRCE: minihra ve velkoskladu
// Osm směn podle toho, co se dnes ve skladu děje. Žádný časový limit, prohrát nejde, hvězdy jsou jen za opatrnost.
// Jízdu, zvedání a události v hale dělá sklad-smeny3d.js, co se dnes jede, říká sklad-plan.js a co z toho je, sklad-provoz.js. Tady je obrazovka kolem: páčka, tlačítka, úkoly, zvuky a okna.
// Zboží na paletách je jen obrázek, zásoby mění až odměna. Vzhled jesterka.css. Bonus k odměnám je společný s Expresním tříděním (core.js), jednou denně přes state.minigamePlayedToday.
// ============================================================

const RIDE_PACKS = { pneu: 'Pneumatiky', olej: 'Olej', baterie: 'Baterie', desticky: 'Destičky', sklo: 'Sklo', kruh: 'Kruh', trojuhelnik: 'Trojúhelník', ctverec: 'Čtverec', trubky: 'Trubky', sudy: 'Sudy', prepravky: 'Přepravky' };
const getPackName = p => GOODS[p] ? GOODS[p].n : RIDE_PACKS[p] || '';
const RIDE_KEYS = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1] };
const RIDE_ICONS = { horn: '<path d="M4 10v4h3l7 4V6l-7 4zM17.500 9a4 4 0 0 1 0 6M20 6.500a8 8 0 0 1 0 11"/>', up: '<path d="M12 16V5M7 9.500l5-5 5 5M5 20h14"/>', down: '<path d="M12 4v11M7 10.500l5 5 5-5M5 20h14"/>', star: '<path d="M12 3l2.700 5.800 6.300.8-4.600 4.300 1.200 6.300L12 17.100l-5.600 3.100 1.200-6.300L3 9.600l6.300-.8z"/>' };
const rideIcon = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${RIDE_ICONS[n] || HALL_ICONS[n]}</svg>`;
const getRideStars = bumps => bumps <= 1 ? 3 : bumps <= 4 ? 2 : 1;

// on = obrazovka je otevřená, game = jede se, plan = směna, která se jede, want = směna čeká, až se hala postaví, sum = výsledek, hush = do kdy je vidět hláška, tx a ty = kam hráč páčkou míří
const ride = { on: false, box: null, game: null, plan: null, kind: '', want: '', sum: null, special: null, hush: 0, tx: 0, ty: 0, px: 0, py: 0, start: 0, finger: null, x0: 0, y0: 0, keys: new Set(), motor: null, timer: 0, over: 0, touch: false, small: false };
const $ride = s => ride.box.querySelector(s);

// --- Otevření a zavření ---
function openRide(what) {
    if (ride.on) return; if (getActiveTab() !== 'warehouse') openTab('warehouse');
    Object.assign(ride, { on: true, want: '', plan: null, game: null, touch: matchMedia('(pointer: coarse)').matches, small: innerWidth < 769 }); sklad.work = null; sklad.place = 'all'; pauseGame();
    const b = ride.box = document.createElement('div'); b.id = 'ride';
    b.innerHTML = `<div class="rd-field" tabindex="-1" role="application" aria-label="Řízení ještěrky"></div><div class="rd-ways"></div><div class="rd-tasks rd-glass" hidden></div>
        <div class="rd-top"><button type="button" class="rd-glass rd-sound" data-r="sound">${SPEAKER}</button><button type="button" class="rd-glass" data-r="stop" hidden>Konec</button></div>
        <div class="rd-tip rd-glass" role="status" hidden></div><div class="rd-stick" hidden><i></i></div><button type="button" class="rd-act" hidden></button><button type="button" class="rd-horn" aria-label="Klakson" hidden>${rideIcon('horn')}Klakson</button><div class="rd-wish rd-glass" hidden></div><div class="rd-lift" hidden><i></i><u></u><b></b></div><div class="rd-win"></div>`;
    document.body.append(b); document.body.classList.add('riding'); listenRide(); showRideSound();
    if (sklad.hall && sklad.still) dropHall(sklad); // v klidném režimu se hala sama nehýbe, na jízdu se postaví znovu
    if (what === 'pack') showPacking(); else showRideIntro(); refreshHalls(); if (isHallOn(sklad)) { sklad.hall.inset({}); sklad.hall.look('all'); }
}
function closeRide() {
    if (!ride.on) return; stopRideMotor(); endRide(); ride.on = false; ride.want = ''; ride.box.remove(); ride.box = null; document.body.classList.remove('riding'); document.getElementById('hala').style.transform = '';
    if (sklad.hall && isBaseCalm()) dropHall(sklad); else if (sklad.hall) fillSklad(true); resumeGame();
    openSklad('shifts'); const k = getHallKey(sklad, 'do-ride'); if (k && getActiveTab() === 'warehouse') k.focus({ preventScroll: true, focusVisible: false });
}
function endRide() {
    clearTimeout(ride.timer); clearTimeout(ride.over); if (ride.game) { ride.game.input(0, 0); if (sklad.hall) sklad.hall.shifts.stop(); } ride.game = ride.plan = null; ride.hush = ride.tx = ride.ty = ride.px = ride.py = 0; ride.keys.clear(); ride.finger = null;
    if (ride.box) { ['.rd-act', '.rd-horn', '.rd-wish', '.rd-lift', '.rd-stick', '.rd-tasks', '[data-r=stop]'].forEach(s => { $ride(s).hidden = true; }); tellRide(''); $ride('.rd-ways').innerHTML = ''; }
}

// --- Okna před směnou a po ní ---
function showRideWindow(html, cls = '') { const w = $ride('.rd-win'); w.hidden = false; w.innerHTML = `<div class="${cls}" role="dialog" aria-modal="true" aria-labelledby="rd-head">${html}</div>`; w.querySelector('button').focus({ preventScroll: true, focusVisible: false }); }
// Obrázek palety umí nakreslit hala. Než stojí, je tu prázdný čtverec a potom se obrázky doplní po jednom.
const ridePhoto = p => `<i class="rd-photo" data-p="${p}"></i>`;
function fillPhotos(all) { if (!ride.box || !isHallOn(sklad)) return; for (const e of ride.box.querySelectorAll('.rd-photo[data-p]')) { const p = e.dataset.p; e.removeAttribute('data-p'); e.style.backgroundImage = `url(${sklad.hall.goods.photo(p === 'season' ? getSeasonRack() : p, 164)})`; if (!all) return; } }
function showRideIntro() {
    const p = getSkladPlan(), t = getSkladDay(), w = state.warehouse, sp = getSpecial(), next = STAMPS.find(x => w.stamps < x[0]), locked = Object.keys(PLAN_FROM).filter(k => w.stamps < PLAN_FROM[k]), pic = id => id === 'inventura' ? '<i class="rd-photo ask">?</i>' : ridePhoto(planShift(id, getSkladFacts(), p.day).legs[0][2]);
    const gives = id => t.perk || id === 'inventura' && isFoundDone() ? '' : `<em>${SHIFT_INFO[id].gives}</em>`; ride.special = sp;
    showRideWindow(`<h2 id="rd-head">${p.day.n}</h2><p>${p.day.say}</p>${sp ? `<p class="rd-extra"><b>Dorazilo: ${sp.n}.</b> ${sp.say} Čeká na směně ${SHIFT_INFO[sp.shift].n}.</p>` : ''}
        <h3>Dnes se hodí</h3><div class="dve">${p.offers.map(o => `<button type="button" class="smena" data-r="start-${o.id}">${pic(o.id)}<span>${SHIFT_INFO[o.id].n}<small>${SHIFT_INFO[o.id].say}</small>${gives(o.id)}</span></button>`).join('')}</div>
        <h3>Další směny</h3><div class="ost">${p.more.map(k => `<button type="button" data-r="start-${k}">${pic(k)}${SHIFT_INFO[k].n}</button>`).join('')}<button type="button" data-r="pack"><i class="rd-photo">${rideIcon('auto')}</i>Ložení auta</button></div>
        ${locked.length ? `<p>S razítky přijde i ${locked.map(k => `${SHIFT_INFO[k].n} (${PLAN_FROM[k]})`).join(', ')}.</p>` : ''}
        <div class="rd-how"><span><b>Jízda:</b> ${ride.touch ? 'polož palec kamkoli a táhni' : 'šipky, WASD nebo tažení myší'}</span><span><b>Paleta:</b> ${ride.touch ? 'zelené tlačítko, do regálu ho podrž' : 'mezerník, do regálu ho podrž'}</span>${ride.touch ? '' : '<span><b>Klakson:</b> klávesa H</span>'}<span><b>Razítka:</b> ${w.stamps}${next ? `, od ${next[0]} máš ${{ 5: 'vlastní barvu ještěrky', 15: 'jméno na boku', 30: 'klakson se znělkou', 50: 'pohodlnou sedačku', 80: 'zlatou ještěrku' }[next[0]]}` : ''}</span></div>
        <button type="button" class="rd-back" data-r="close">Zpět do skladu</button>`, 'menu');
}
function startRide(kind) {
    ride.kind = kind; if (!isHallOn(sklad)) { ride.want = kind; $ride('.rd-win > div').innerHTML = '<p class="rd-wait">Otevírám sklad…</p>'; return; } // hala se staví, rozjede se sama
    ride.want = ''; const s = getShiftPlan(kind), cap = getWarehouseCapacity(), copy = Object.fromEntries(RACK_ALL.map(k => [k, Math.max(cap / 3 * 0.3, Math.min(cap / 3 * 0.75, getStock(k)))])), docks = getSkladDocks(), h = sklad.hall; endRide(); ride.special = getSpecial();
    if (ride.special && ride.special.shift !== kind) ride.special = null; Object.assign(ride, { plan: s, sum: null, start: performance.now() });
    h.goods.season(getSeasonRack(), Math.max(3, Math.min(6, h.goods.seasonCount)), true); h.goods.shelf(Math.max(0.17, Math.min(0.5, getShelf() / SHELF.max)), true); h.stock(copy, cap, { level: state.warehouse.level, cold: state.warehouse.cold_storage, now: true });
    h.park('mine', docks.mine.model || { id: 'ride1', v: { type: 'solo', model: 'Iveco Eurocargo' }, sign: 'JIRSTAN LOGISTICS' }, true); h.park('firm', docks.firm.model || { id: 'ride2', v: { type: 'van', model: 'VW Crafter 35' }, sign: 'FRESHFLOW', bg: SKLAD_FIRMS.FRESHFLOW[0], fg: SKLAD_FIRMS.FRESHFLOW[1] }, true);
    ride.game = h.shifts.play(s.play, { cold: numOr(state.warehouse.cold_storage, 0), legs: s.legs, events: s.events, wish: s.wish, on: onRide }); h.inset(ride.small ? { bottom: 120 } : {}); h.look('play', true);
    $ride('.rd-win').hidden = true; $ride('.rd-horn').hidden = $ride('.rd-tasks').hidden = $ride('.rd-act').hidden = $ride('[data-r=stop]').hidden = false; $ride('.rd-stick').hidden = !ride.touch; moveStick(); drawRideTasks(); setRideKey(); $ride('.rd-field').focus({ preventScroll: true }); startRideMotor();
    if (ride.special) sayRide(`Dnes vezeš i ${ride.special.n.toLowerCase()}`, 2600);
}
const times = (n, one, few, many) => n ? `, ${n} ${n === 1 ? one : n < 5 ? few : many}` : '';
function finishRide() {
    if (!ride.plan || !ride.sum) return; const sec = Math.round((performance.now() - ride.start) / 1000), r = ride.sum, id = ride.plan.id, n = ride.plan.legs.length, special = ride.special, wish = ride.plan.wish; endRide(); stopRideMotor(); playRide('win'); const e = finishShift(id, r, wish, special);
    showRideWindow(`<div class="rd-stars" role="img" aria-label="${e.stars} ze 3 hvězd">${[1, 2, 3].map(i => rideIcon('star', i <= e.stars ? 'on' : '')).join('')}</div><h2 id="rd-head">${e.stars === 3 ? 'Čistá práce!' : 'Směna hotová'}</h2><p>${SHIFT_INFO[id].n}: ${n} ${n > 4 ? 'palet' : id === 'dlouhe' ? 'svazky trubek' : 'palety'} za ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}${times(r.bumps, 'ťuknutí', 'ťuknutí', 'ťuknutí')}${times(r.clinks, 'cinknutí', 'cinknutí', 'cinknutí')}${times(r.parcels, 'balíček navíc', 'balíčky navíc', 'balíčků navíc')}</p>
        ${r.wished ? `<div class="rd-prize od">${hasKeeper() ? `<img src="${KEEPER.img}" alt="${KEEPER.n}">` : ''}<span>${hasKeeper() ? 'Přání splněno' : 'Úkol navíc splněn'}: ${r.wish}</span></div>` : ''}${special ? `<div class="rd-prize"><b>${special.n}:</b> ${special.thanks}</div>` : ''}
        <div class="rd-prize">${e.first ? `Odměny za zakázky a tržby autobusů ${fxNumber(MINIGAME_BUFF, true)} na 24 herních hodin` : e.perk || 'Dnešní odměnu už máš, tohle bylo pro radost'}${e.first && e.perk ? `<br>${e.perk}` : ''}</div>
        <p>Razítka: +${e.stamps}, dohromady ${state.warehouse.stamps}.${e.won.length ? ` <b>Nově máš: ${e.won.join(', ')}.</b>` : ''}</p>
        <div class="rd-pick"><button type="button" data-r="start-${id}">Ještě jednou</button><button type="button" data-r="menu">Jiná směna</button></div><button type="button" class="rd-back" data-r="close">Zpět do skladu</button>`); if (e.won.length) paintFork();
}

// --- Během jízdy ---
const sayRide = (t, ms = 1700) => { ride.hush = performance.now() + ms; tellRide(t); clearTimeout(ride.timer); ride.timer = setTimeout(() => { ride.hush = 0; setRideKey(); }, ms); };
const RIDE_SAYS = {
    exact: () => ['Přesně!', 1000], clink: () => ['Cink! V zatáčce pomaleji'], wobble: () => ['Kymácí se to, zvolni'], wrong: c => [`Sem patří ${getPackName(c.got).toLowerCase()}. Zkus jiný pruh`], cat: () => [`Do uličky jde ${getCat()}. Zatrub na něj`, 2600], catrun: c => [c.horned ? 'Kocour uhnul' : 'Kocour ti utekl z cesty'],
    puddle: () => ['Pozor, kaluž. Klouže to', 2300], slip: () => ['Smyk!', 1100], robot: () => ['Jede uklízecí robot. Klaksonem ho pošleš stranou', 2600], wiped: () => ['Robot kaluž vytřel'], parcels: () => ['Po hale leží čtyři ztracené balíčky', 2300], parcel: c => c.n === c.of ? ['Máš všechny balíčky!'] : null, wish: () => [hasKeeper() ? `${KEEPER.n} má splněné přání!` : 'Úkol navíc splněn!', 2000]
};
const RIDE_NOISE = { near: 'forkNear', pick: 'forkPick', put: 'forkPut', bump: 'forkBump', exact: 'forkExact', clink: 'forkClink', wobble: 'forkWobble', wrong: 'forkWobble', cat: 'forkCat', catrun: 'forkCat', robot: 'forkRobot', parcel: 'forkNear', wish: 'ok' };
function onRide(what, c) {
    if (!ride.plan) return; if (what === 'done') { ride.sum = c; ride.over = setTimeout(finishRide, isBaseCalm() ? 0 : 700); return; }
    if (what === 'horn') playRide(hasStamp(2) ? 'forkTune' : 'forkHorn'); else if (RIDE_NOISE[what] && (what !== 'near' || c)) playRide(RIDE_NOISE[what]);
    if (what === 'pick' || what === 'put') drawRideTasks(); const say = RIDE_SAYS[what] && RIDE_SAYS[what](c || {}); if (say) sayRide(...say);
    if (what === 'bump') {
        sayRide('Opatrně, pomaleji', 1600);
        const e = document.getElementById('hala'); if (!isBaseCalm() && e.animate) e.animate([{ transform: 'translate(0)' }, { transform: 'translate(5px,3px)' }, { transform: 'translate(-4px,-2px)' }, { transform: 'translate(0)' }], 180);
    }
    setRideKey();
}
function drawRideTasks() {
    const e = $ride('.rd-tasks'), hide = ride.kind === 'inventura'; e.classList.add('list');
    e.innerHTML = `<b>${SHIFT_INFO[ride.kind].n}</b>${ride.game.tasks.map(t => `<span class="${t.state === 'wait' ? '' : t.state}" role="img" aria-label="${hide && t.state === 'wait' ? 'Ztracená paleta' : getPackName(t.pack)}${t.state === 'done' ? ', hotovo' : ''}">${hide && t.state === 'wait' ? '<i class="ask">?</i>' : ridePhoto(t.pack)}${t.state === 'done' ? rideIcon('ok') : ''}</span>`).join('')}`; fillPhotos(true);
}
function tellRide(t) { const e = $ride('.rd-tip'); e.hidden = !t; if (t && e.textContent !== t) e.textContent = t; }
function getRideWay(to, pack) { const [n, g] = to.split(':'); return n === 'rack' ? `do regálu ${GOODS[g].n}` : n === 'season' ? `do regálu ${GOODS[getSeasonRack()].n}` : n === 'shelf' ? 'na polici pro servis' : n === 'mine' ? 'do auta u rampy 1' : n === 'stand' ? 'na stojan vlevo. Projeď brankami' : `na pruh, kde je ${getPackName(pack).toLowerCase()}`; }
function setRideKey() {
    const g = ride.game; if (!g) return; const b = $ride('.rd-act'), near = g.near, lift = g.lift, carry = g.tasks.filter(t => t.state === 'carry'), down = near ? !near.leg : carry.length > 0, html = lift ? rideIcon('up') + 'Zvedat' : rideIcon(down ? 'down' : 'up') + (down ? 'Položit' : near && near.more ? 'Přidat' : 'Nabrat');
    b.disabled = !near && !lift; b.classList.toggle('ready', !!near || !!lift); if (b.dataset.html !== html) { b.innerHTML = html; b.dataset.html = html; } drawRideWish();
    if (lift) return tellRide(`${ride.touch ? 'Podrž tlačítko' : 'Podrž mezerník'} a pusť v zeleném`); if (performance.now() < ride.hush) return;
    if (near) tellRide((near.leg ? near.more ? 'Můžeš přidat druhou paletu' : 'Tady nabereš paletu' : 'Tady ji polož') + (ride.touch ? '' : ', stiskni mezerník')); else if (carry.length > 1) tellRide('Vezeš dvě. V zatáčkách opatrně'); else if (carry.length) tellRide(`Odvez ${ride.kind === 'dlouhe' ? 'je' : 'ji'} ${getRideWay(carry[0].to, carry[0].pack)}`);
    else tellRide(g.tasks.some(t => t.state === 'done') && ride.kind !== 'inventura' ? '' : SHIFT_INFO[ride.kind].say);
}
function drawRideWish() {
    const e = $ride('.rd-wish'), w = ride.game.wish; e.hidden = !w; if (!w) return; e.className = `rd-wish rd-glass ${w.state}`; const html = `${w.state === 'ok' ? rideIcon('ok') : hasKeeper() ? `<img src="${KEEPER.img}" alt="">` : rideIcon('star')}<span><b>${hasKeeper() ? KEEPER.n : 'Navíc'}:</b> ${w.n}${w.k && w.state !== 'ok' ? ` ${w.k}` : ''}</span>`; if (e.dataset.html !== html) { e.innerHTML = html; e.dataset.html = html; }
}
// Tlačítko: stisk nabere nebo položí, u regálu se drží a vidle jedou nahoru
function actRide() { const g = ride.game; if (!g) return; const on = g.act(); g.hold(true); if (on) setRideKey(); }
function holdRide(on) { if (ride.game) ride.game.hold(on); }
function hornRide() { if (ride.game) ride.game.horn(); }
// Každý snímek: kam jet (štítek nad kruhem, mimo obraz se drží u kraje), ukazatel zvedání a volání klaksonu
function paintRide() {
    if (!ride.on) return; if (ride.want && isHallOn(sklad)) return startRide(ride.want); fillPhotos(); const g = ride.game, list = g ? g.aims() : [], box = $ride('.rd-ways'), h = sklad.hall, hot = []; if (g) feedRide();
    while (box.children.length < list.length) box.append(document.createElement('div')); while (box.children.length > list.length) box.lastChild.remove();
    const carry = g ? g.tasks.filter(t => t.state === 'carry') : [];
    list.forEach((q, i) => {
        const e = box.children[i], t = q.leg ? null : carry.find(x => x.to === q.id) || carry[0], p = t ? t.pack : q.leg.pack === 'season' ? getSeasonRack() : q.leg.pack, n = q.id.split(':')[0], name = q.mark ? getPackName(q.mark) : t ? { mine: 'Naše auto', shelf: 'Police pro servis', stand: 'Stojan' }[n] || getPackName(p) : q.more ? 'Přidat druhou' : n === 'firm' ? 'Vyložit' : getPackName(p), html = (q.mark ? '' : `<img src="${h.goods.photo(p, 164)}" alt="">`) + name;
        e.classList.toggle('plain', !!q.mark); if (e.dataset.html !== html) { e.innerHTML = html; e.dataset.html = html; } const w = e.offsetWidth, [px, py] = h.at('', [q.x, 3.3, q.z]), x = Math.max(10, Math.min(innerWidth - w - 10, px - w / 2)); let y = Math.max(ride.small ? 130 : 92, Math.min(innerHeight - (ride.small ? 250 : 200), py - 50));
        for (let k = 0; k < 5; k++) { const r = hot.find(r => x < r[0] + r[2] + 4 && x + w + 4 > r[0] && y < r[1] + 52 && y + 52 > r[1]); if (!r) break; y = r[1] + 54; } hot.push([x, y, w]); e.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
    });
    const l = g && g.lift, e = $ride('.rd-lift'); e.hidden = !l; if (l) { const p = v => v / l.max * 100; e.children[0].style.cssText = `bottom:${p(l.up - 0.26)}%;height:${p(0.52)}%`; e.children[1].style.bottom = `calc(${p(l.up)}% - 2px)`; e.children[2].style.bottom = Math.max(0, p(l.y)) + '%'; }
    if (g) $ride('.rd-horn').classList.toggle('call', ['kocour', 'robot'].includes(g.event));
}
// Pohodlná sedačka (50 razítek): ještěrka se rozjíždí a zatáčí plynuleji
function pushRide(x, y) { ride.tx = x; ride.ty = y; if (!ride.game || hasStamp(3)) return; ride.game.input(x, y); }
function feedRide() { if (!hasStamp(3)) return; const k = ride.tx || ride.ty ? 0.2 : 0.4; ride.px += (ride.tx - ride.px) * k; ride.py += (ride.ty - ride.py) * k; if (Math.hypot(ride.px, ride.py) < 0.03 && !ride.tx && !ride.ty) ride.px = ride.py = 0; ride.game.input(ride.px, ride.py); }

// --- Ovládání: palec kdekoli na ploše, nebo klávesy ---
function moveStick(x = ride.small ? 92 : 130, y = innerHeight - (ride.small ? 96 : 120), dx = 0, dy = 0) { const e = $ride('.rd-stick'); e.style.left = x + 'px'; e.style.top = y + 'px'; e.firstChild.style.transform = `translate(${dx * 42}px,${dy * 42}px)`; }
function steerRide() { if (!ride.game) return; let x = 0, y = 0; ride.keys.forEach(k => { x += RIDE_KEYS[k][0]; y += RIDE_KEYS[k][1]; }); pushRide(x, y); }
function listenRide() {
    const f = $ride('.rd-field'), b = $ride('.rd-act'), drop = e => { if (e.pointerId !== ride.finger) return; ride.finger = null; moveStick(); $ride('.rd-stick').hidden = !ride.touch || !ride.game; pushRide(0, 0); };
    f.onpointerdown = e => { if (!ride.game || ride.finger !== null) return; ride.finger = e.pointerId; ride.x0 = e.clientX; ride.y0 = e.clientY; try { f.setPointerCapture(e.pointerId); } catch (x) { /* prst už je pryč */ } $ride('.rd-stick').hidden = false; moveStick(ride.x0, ride.y0); };
    f.onpointermove = e => { if (e.pointerId !== ride.finger || !ride.game) return; let x = (e.clientX - ride.x0) / 52, y = (e.clientY - ride.y0) / 52; const l = Math.max(1, Math.hypot(x, y)); x /= l; y /= l; moveStick(ride.x0, ride.y0, x, y); pushRide(x, -y); };
    f.onpointerup = f.onpointercancel = drop; b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* prst už je pryč */ } actRide(); }; b.onpointerup = b.onpointercancel = () => holdRide(false); b.oncontextmenu = e => e.preventDefault();
    b.onclick = e => { if (e.detail || !ride.game) return; if (ride.game.lift) ride.game.auto(); else { ride.game.act(); setRideKey(); } }; // klávesnicí nebo čtečkou se vidle zvednou samy
    const horn = $ride('.rd-horn'); horn.onpointerdown = e => { e.preventDefault(); hornRide(); }; horn.onclick = e => { if (!e.detail) hornRide(); };
    ride.box.addEventListener('click', e => { const k = e.target.closest('[data-r]'); if (!k) return; const a = k.dataset.r; if (a === 'close') closeRide(); else if (a === 'stop') { endRide(); stopRideMotor(); sklad.hall.inset({}); sklad.hall.look('all'); showRideIntro(); } else if (a === 'menu') showRideIntro(); else if (a === 'pack') showPacking(); else if (a === 'sound') { saveSettings({ ride: !getSettings().ride }); showRideSound(); if (ride.game) f.focus({ preventScroll: true }); } else if (a.startsWith('start-')) startRide(a.slice(6)); else clickPacking(a); });
}
document.addEventListener('keydown', e => {
    if (!ride.on) return; if (e.key === 'Escape') { e.stopImmediatePropagation(); return ride.game ? $ride('[data-r=stop]').click() : closeRide(); }
    if (e.key === 'Tab') { const l = [...ride.box.querySelectorAll('button')].filter(b => b.getClientRects().length && !b.disabled), i = l.indexOf(document.activeElement); e.preventDefault(); if (l.length) l[(i + (e.shiftKey ? l.length - (i < 0 ? 0 : 1) : 1)) % l.length].focus(); return; }
    if (!ride.game) return; if (RIDE_KEYS[e.code]) { ride.keys.add(e.code); steerRide(); e.preventDefault(); } else if ((e.code === 'Space' || e.code === 'Enter') && !e.target.closest('.rd-top, .rd-horn')) { if (!e.repeat) actRide(); e.preventDefault(); } else if (e.code === 'KeyH' && !e.repeat) hornRide();
}, true);
document.addEventListener('keyup', e => { if (e.code === 'Space' || e.code === 'Enter') holdRide(false); if (ride.keys.delete(e.code)) steerRide(); });
window.addEventListener('blur', () => { holdRide(false); ride.keys.clear(); steerRide(); });
window.addEventListener('resize', () => { if (!ride.on) return; ride.small = innerWidth < 769; if (ride.finger === null) moveStick(); if (ride.game) sklad.hall.inset(ride.small ? { bottom: 120 } : {}); });

// --- Zvuky: krátké tiché tóny ze SOUND_KIT a tichý motor. Vypínač je tady i v nabídce Zvuky. ---
const isRideHeard = () => air.touched && !document.hidden && getVolume() > 0 && getSettings().ride;
function playRide(kind) { return isRideHeard() && playKit(SOUND_KIT[kind]); }
function showRideSound() { const b = $ride('.rd-sound'), on = getSettings().ride && getVolume() > 0; b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Vypnout zvuk ještěrky' : 'Zapnout zvuk ještěrky'); }
function startRideMotor() {
    stopRideMotor(); try {
        const ctx = getAudioContext(); if (!ctx) return; const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); const quiet = hasExtra('elektro'), low = quiet ? 96 : 52; o.type = quiet ? 'sine' : 'sawtooth'; o.frequency.value = low; f.type = 'lowpass'; f.frequency.value = 190; g.gain.value = 0; o.connect(f); f.connect(g); g.connect(getSoundOut(ctx)); o.start();
        const timer = setInterval(() => { const v = ride.game ? ride.game.speed : 0; g.gain.setTargetAtTime(ride.game && isRideHeard() ? (0.012 + v * 0.004) * (quiet ? 0.4 : 1) : 0, ctx.currentTime, 0.12); o.frequency.setTargetAtTime(low + v * 13 + (ride.game && ride.game.lift ? 40 : 0), ctx.currentTime, 0.1); }, 100); ride.motor = { o, g, ctx, timer };
    } catch (e) { ride.motor = null; /* zvuk není nutný */ }
}
function stopRideMotor() { const m = ride.motor; if (!m) return; ride.motor = null; clearInterval(m.timer); m.g.gain.setTargetAtTime(0, m.ctx.currentTime, 0.08); m.o.stop(m.ctx.currentTime + 0.6); }
