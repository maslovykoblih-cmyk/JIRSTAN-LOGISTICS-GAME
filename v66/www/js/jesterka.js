// ============================================================
// SMĚNA NA JEŠTĚRCE: minihra ve velkoskladu
// Hráč vyloží dodávku u rampy 2 do regálů a naloží naše auto u rampy 1. Žádný časový limit, prohrát nejde, hvězdy jsou jen za opatrnost.
// Jízdu, narážení a nabírání dělá play() v sklad3d.js, tady je obrazovka kolem: páčka, tlačítko, úkoly, zvuky a odměna. Zásoby skladu se nemění. Vzhled jesterka.css, předloha podklady/jesterka.html.
// Odměna je společná s Expresním tříděním (core.js), jednou denně přes state.minigamePlayedToday.
// ============================================================

const RIDE_SHIFTS = { short: { n: 'Krátká', say: '4 palety', out: ['food', 'electronics'], load: ['parts', 'fresh_food'] }, long: { n: 'Dlouhá', say: '8 palet', out: ['fresh_food', 'parts', 'food', 'electronics'], load: ['electronics', 'food', 'parts', 'fresh_food'] } };
const RIDE_KEYS = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1] };
const RIDE_ICONS = { up: '<path d="M12 16V5M7 9.500l5-5 5 5M5 20h14"/>', down: '<path d="M12 4v11M7 10.500l5 5 5-5M5 20h14"/>', star: '<path d="M12 3l2.700 5.800 6.300.8-4.600 4.300 1.200 6.300L12 17.100l-5.600 3.100 1.200-6.300L3 9.600l6.300-.8z"/>' };
const rideIcon = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${RIDE_ICONS[n] || HALL_ICONS[n]}</svg>`;
const getRideStars = bumps => bumps <= 1 ? 3 : bumps <= 4 ? 2 : 1;

// on = obrazovka je otevřená, game = jede se, plan = co je vyložit a naložit, carry = co ještěrka veze ({ g, from }), want = směna čeká, až se hala postaví, calm = hala byla postavená pro klidný režim
const ride = { on: false, box: null, game: null, plan: null, kind: 'short', want: '', carry: null, from: '', bumps: 0, start: 0, finger: null, x0: 0, y0: 0, keys: new Set(), motor: null, timer: 0, over: 0, touch: false, small: false };
const $ride = s => ride.box.querySelector(s);

// --- Otevření a zavření ---
function openRide() {
    if (ride.on) return; if (getActiveTab() !== 'warehouse') openTab('warehouse');
    Object.assign(ride, { on: true, want: '', plan: null, game: null, touch: matchMedia('(pointer: coarse)').matches, small: innerWidth < 769 }); sklad.work = null; sklad.place = 'all'; pauseGame();
    const b = ride.box = document.createElement('div'); b.id = 'ride';
    b.innerHTML = `<div class="rd-field" tabindex="-1" role="application" aria-label="Řízení ještěrky"></div><div class="rd-ways"></div><div class="rd-tasks rd-glass" hidden></div>
        <div class="rd-top"><button type="button" class="rd-glass rd-sound" data-r="sound">${SPEAKER}</button><button type="button" class="rd-glass" data-r="stop" hidden>Konec</button></div>
        <div class="rd-tip rd-glass" role="status" hidden></div><div class="rd-stick" hidden><i></i></div><button type="button" class="rd-act" hidden></button><div class="rd-win"></div>`;
    document.body.append(b); document.body.classList.add('riding'); listenRide(); showRideSound();
    if (sklad.hall && sklad.still) dropHall(sklad); // v klidném režimu se hala sama nehýbe, na jízdu se postaví znovu
    showRideIntro(); refreshHalls(); if (isHallOn(sklad)) { sklad.hall.inset({}); sklad.hall.look('all'); }
}
function closeRide() {
    if (!ride.on) return; stopRideMotor(); endRide(); ride.on = false; ride.want = ''; ride.box.remove(); ride.box = null; document.body.classList.remove('riding'); document.getElementById('hala').style.transform = '';
    if (sklad.hall && isBaseCalm()) dropHall(sklad); else if (sklad.hall) fillSklad(true); resumeGame();
    openSklad('more'); const k = getHallKey(sklad, 'do-ride'); if (k && getActiveTab() === 'warehouse') k.focus({ preventScroll: true, focusVisible: false });
}
function endRide() { clearTimeout(ride.timer); clearTimeout(ride.over); if (ride.game) { ride.game.input(0, 0); sklad.hall.stopPlay(); } ride.game = ride.plan = ride.carry = null; ride.keys.clear(); ride.finger = null; if (ride.box) { ['.rd-act', '.rd-stick', '.rd-tasks', '[data-r=stop]'].forEach(s => { $ride(s).hidden = true; }); tellRide(''); $ride('.rd-ways').innerHTML = ''; } }

// --- Okna před směnou a po ní ---
function showRideWindow(html) { const w = $ride('.rd-win'); w.hidden = false; w.innerHTML = `<div role="dialog" aria-modal="true" aria-labelledby="rd-head">${html}</div>`; w.querySelector('button').focus({ preventScroll: true, focusVisible: false }); }
function showRideIntro() {
    showRideWindow(`<h2 id="rd-head">Směna na ještěrce</h2><p>Vylož dodávku do regálů a nalož naše auto.</p>
        <div class="rd-how"><span><b>Jízda:</b> ${ride.touch ? 'polož palec kamkoli a táhni' : 'šipky, WASD nebo tažení myší'}</span><span><b>Paleta:</b> ${ride.touch ? 'zelené tlačítko u kruhu' : 'mezerník u zeleného kruhu'}</span></div>
        <div class="rd-pick">${Object.entries(RIDE_SHIFTS).map(([k, s]) => `<button type="button" data-r="start-${k}">${s.n}<small>${s.say}</small></button>`).join('')}</div><button type="button" class="rd-back" data-r="close">Zpět do skladu</button>`);
}
function startRide(kind) {
    ride.kind = kind; if (!isHallOn(sklad)) { ride.want = kind; $ride('.rd-pick').innerHTML = '<p class="rd-wait">Otevírám sklad…</p>'; return; } // hala se staví, rozjede se sama
    ride.want = ''; const s = RIDE_SHIFTS[kind], cap = getWarehouseCapacity(), copy = Object.fromEntries(goodsKeys.map(k => [k, Math.max(cap / 3 * 0.3, Math.min(cap / 3 * 0.75, getStock(k)))])), docks = getSkladDocks(), h = sklad.hall; endRide();
    Object.assign(ride, { plan: { out: s.out, load: s.load, put: 0, loaded: [] }, carry: null, bumps: 0, start: performance.now() });
    h.stock(copy, cap, { level: state.warehouse.level, cold: state.warehouse.cold_storage, now: true });
    h.park('mine', docks.mine.model || { id: 'ride1', v: { type: 'solo', model: 'Iveco Eurocargo' }, sign: 'JIRSTAN LOGISTICS' }, true); h.park('firm', docks.firm.model || { id: 'ride2', v: { type: 'van', model: 'VW Crafter 35' }, sign: 'FRESHFLOW', bg: SKLAD_FIRMS.FRESHFLOW[0], fg: SKLAD_FIRMS.FRESHFLOW[1] }, true);
    ride.game = h.play({ out: s.out, load: s.load, on: onRide }); h.inset(ride.small ? { bottom: 120 } : {}); h.look('play', true);
    $ride('.rd-win').hidden = true; $ride('.rd-tasks').hidden = $ride('.rd-act').hidden = $ride('[data-r=stop]').hidden = false; $ride('.rd-stick').hidden = !ride.touch; moveStick(); drawRideTasks(); setRideKey(null); $ride('.rd-field').focus({ preventScroll: true }); startRideMotor();
}
function finishRide() {
    if (!ride.plan) return; const sec = Math.round((performance.now() - ride.start) / 1000), stars = getRideStars(ride.bumps), n = ride.plan.out.length + ride.plan.load.length, first = !state.minigamePlayedToday, b = ride.bumps; endRide(); stopRideMotor(); playRide('win');
    if (first) { setOrderBuff(MINIGAME_BUFF, 24); state.minigamePlayedToday = true; saveGame(); }
    showRideWindow(`<div class="rd-stars" role="img" aria-label="${stars} ze 3 hvězd">${[1, 2, 3].map(i => rideIcon('star', i <= stars ? 'on' : '')).join('')}</div><h2 id="rd-head">${stars === 3 ? 'Čistá práce!' : 'Směna hotová'}</h2><p>${n} ${n > 4 ? 'palet' : 'palety'} za ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}, ${b ? `${b}× ťuknutí` : 'bez jediného ťuknutí'}</p>
        <div class="rd-prize">${first ? `Odměny za zakázky a tržby autobusů ${fxNumber(MINIGAME_BUFF, true)} na 24 herních hodin` : 'Dnešní odměnu už máš, tohle bylo pro radost'}</div>
        <div class="rd-pick"><button type="button" data-r="start-${ride.kind}">Ještě jednou</button><button type="button" data-r="close">Zpět do skladu</button></div>`);
}

// --- Během jízdy ---
function onRide(what, g) {
    if (!ride.plan) return; const p = ride.plan;
    if (what === 'near') { setRideKey(g); if (g) playRide('forkNear'); }
    if (what === 'pick') { ride.carry = { g, from: ride.from }; playRide('forkPick'); setRideKey(null); }
    if (what === 'put') { if (ride.carry.from === 'out') p.put++; else p.loaded.push(g); ride.carry = null; playRide('forkPut'); drawRideTasks(); setRideKey(null); }
    if (what === 'bump') {
        ride.bumps++; playRide('forkBump'); tellRide('Opatrně, pomaleji'); clearTimeout(ride.timer); ride.timer = setTimeout(() => { if (ride.game) setRideKey(ride.game.near); }, 1600);
        const e = document.getElementById('hala'); if (!isBaseCalm() && e.animate) e.animate([{ transform: 'translate(0)' }, { transform: 'translate(5px,3px)' }, { transform: 'translate(-4px,-2px)' }, { transform: 'translate(0)' }], 180);
    }
    if (what === 'done') { ride.over = setTimeout(finishRide, isBaseCalm() ? 0 : 700); }
}
function drawRideTasks() {
    const p = ride.plan, e = $ride('.rd-tasks'), ok = rideIcon('ok', 'ok'), item = (g, now) => `<span class="${now ? 'now' : ''}" style="--c:${SKLAD_LOOK[g].c}" role="img" aria-label="${GOODS[g].n}">${rideIcon(SKLAD_LOOK[g].icon)}</span>`;
    e.classList.toggle('long', p.out.length > 2); e.innerHTML = `<div><b>Vyložit</b>${p.out.map((g, i) => i < p.put ? ok : item(g, i === p.put)).join('')}</div><div><b>Naložit</b>${p.load.map(g => p.loaded.includes(g) ? ok : item(g)).join('')}</div>`;
}
function tellRide(t) { const e = $ride('.rd-tip'); e.hidden = !t; if (t && e.textContent !== t) e.textContent = t; }
function setRideKey(near) {
    const b = $ride('.rd-act'), c = ride.carry; b.disabled = !near; b.classList.toggle('ready', !!near); b.innerHTML = rideIcon(c ? 'down' : 'up') + (c ? 'Položit' : 'Nabrat');
    if (near) tellRide((c ? 'Tady ji polož' : 'Tady nabereš paletu') + (ride.touch ? '' : ', stiskni mezerník')); else tellRide(c ? c.from === 'out' ? `Odvez ji do regálu ${GOODS[c.g].n}` : 'Odvez ji do auta u rampy 1' : ride.plan.put + ride.plan.loaded.length ? '' : 'Jeď k zelenému kruhu');
}
function actRide() { const g = ride.game, near = g && g.near; if (!near) return; if (!ride.carry) ride.from = near.dock === 'firm' ? 'out' : 'load'; if (g.act()) { tellRide(''); const b = $ride('.rd-act'); b.disabled = true; b.classList.remove('ready'); } }
// Kam jet: štítek nad kruhem. Když je kruh mimo obraz, drží se u kraje.
function paintRide() {
    if (!ride.on) return; if (ride.want && isHallOn(sklad)) return startRide(ride.want); const list = ride.game ? ride.game.aims() : [], box = $ride('.rd-ways'), h = sklad.hall, hot = [], far = q => Math.hypot(q.x - h.fork.x, q.z - h.fork.z), first = list.length > 1 && ride.small ? [...list].sort((a, b) => far(a) - far(b))[0] : null;
    while (box.children.length < list.length) box.append(document.createElement('div')); while (box.children.length > list.length) box.lastChild.remove();
    list.forEach((q, i) => {
        const e = box.children[i], short = first && q !== first && !q.dock, html = rideIcon(SKLAD_LOOK[q.g].icon) + (short ? '' : q.dock === 'mine' ? 'Naše auto' : q.dock ? 'Vyložit' : GOODS[q.g].n.split(' ')[0]); e.classList.toggle('short', !!short);
        if (e.dataset.html !== html) { e.innerHTML = html; e.dataset.html = html; } e.style.setProperty('--c', SKLAD_LOOK[q.g].c); const w = e.offsetWidth, [px, py] = h.at('', [q.x, 3.3, q.z]), x = Math.max(10, Math.min(innerWidth - w - 10, px - w / 2)); let y = Math.max(ride.small ? 122 : 130, Math.min(innerHeight - (ride.small ? 250 : 200), py - 50));
        for (let n = 0; n < 5; n++) { const k = hot.find(r => x < r[0] + r[2] + 4 && x + w + 4 > r[0] && y < r[1] + 48 && y + 48 > r[1]); if (!k) break; y = k[1] + 50; } hot.push([x, y, w]); e.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
    });
}

// --- Ovládání: palec kdekoli na ploše, nebo klávesy ---
function moveStick(x = ride.small ? 92 : 130, y = innerHeight - (ride.small ? 96 : 120), dx = 0, dy = 0) { const e = $ride('.rd-stick'); e.style.left = x + 'px'; e.style.top = y + 'px'; e.firstChild.style.transform = `translate(${dx * 42}px,${dy * 42}px)`; }
function steerRide() { if (!ride.game) return; let x = 0, y = 0; ride.keys.forEach(k => { x += RIDE_KEYS[k][0]; y += RIDE_KEYS[k][1]; }); ride.game.input(x, y); }
function listenRide() {
    const f = $ride('.rd-field'), b = $ride('.rd-act'), drop = e => { if (e.pointerId !== ride.finger) return; ride.finger = null; moveStick(); $ride('.rd-stick').hidden = !ride.touch || !ride.game; if (ride.game) ride.game.input(0, 0); };
    f.onpointerdown = e => { if (!ride.game || ride.finger !== null) return; ride.finger = e.pointerId; ride.x0 = e.clientX; ride.y0 = e.clientY; try { f.setPointerCapture(e.pointerId); } catch (x) { /* prst už je pryč */ } $ride('.rd-stick').hidden = false; moveStick(ride.x0, ride.y0); };
    f.onpointermove = e => { if (e.pointerId !== ride.finger || !ride.game) return; let x = (e.clientX - ride.x0) / 52, y = (e.clientY - ride.y0) / 52; const l = Math.max(1, Math.hypot(x, y)); x /= l; y /= l; moveStick(ride.x0, ride.y0, x, y); ride.game.input(x, -y); };
    f.onpointerup = f.onpointercancel = drop; b.onpointerdown = e => { e.preventDefault(); actRide(); }; b.onclick = e => { if (e.detail === 0) actRide(); };
    ride.box.addEventListener('click', e => { const k = e.target.closest('[data-r]'); if (!k) return; const a = k.dataset.r; if (a === 'close') closeRide(); else if (a === 'stop') { endRide(); stopRideMotor(); sklad.hall.inset({}); sklad.hall.look('all'); showRideIntro(); } else if (a === 'sound') { saveSettings({ ride: !getSettings().ride }); showRideSound(); if (ride.game) f.focus({ preventScroll: true }); } else startRide(a.slice(6)); });
}
document.addEventListener('keydown', e => {
    if (!ride.on) return; if (e.key === 'Escape') { e.stopImmediatePropagation(); return ride.game ? $ride('[data-r=stop]').click() : closeRide(); }
    if (e.key === 'Tab') { const l = [...ride.box.querySelectorAll('button')].filter(b => b.getClientRects().length && !b.disabled), i = l.indexOf(document.activeElement); e.preventDefault(); if (l.length) l[(i + (e.shiftKey ? l.length - (i < 0 ? 0 : 1) : 1)) % l.length].focus(); return; }
    if (!ride.game) return; if (RIDE_KEYS[e.code]) { ride.keys.add(e.code); steerRide(); e.preventDefault(); } else if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && !e.target.closest('.rd-top')) { actRide(); e.preventDefault(); }
}, true);
document.addEventListener('keyup', e => { if (ride.keys.delete(e.code)) steerRide(); });
window.addEventListener('blur', () => { ride.keys.clear(); steerRide(); });
window.addEventListener('resize', () => { if (!ride.on) return; ride.small = innerWidth < 769; if (ride.finger === null) moveStick(); if (ride.game) sklad.hall.inset(ride.small ? { bottom: 120 } : {}); });

// --- Zvuky: krátké tiché tóny ze SOUND_KIT a tichý motor. Vypínač je tady i v nabídce Zvuky. ---
const isRideHeard = () => air.touched && !document.hidden && getVolume() > 0 && getSettings().ride;
function playRide(kind) { return isRideHeard() && playKit(SOUND_KIT[kind]); }
function showRideSound() { const b = $ride('.rd-sound'), on = getSettings().ride && getVolume() > 0; b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Vypnout zvuk ještěrky' : 'Zapnout zvuk ještěrky'); }
function startRideMotor() {
    stopRideMotor(); try {
        const ctx = getAudioContext(); if (!ctx) return; const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = 52; f.type = 'lowpass'; f.frequency.value = 190; g.gain.value = 0; o.connect(f); f.connect(g); g.connect(getSoundOut(ctx)); o.start();
        const timer = setInterval(() => { const v = ride.game ? ride.game.speed : 0; g.gain.setTargetAtTime(ride.game && isRideHeard() ? 0.012 + v * 0.004 : 0, ctx.currentTime, 0.12); o.frequency.setTargetAtTime(52 + v * 13, ctx.currentTime, 0.1); }, 100); ride.motor = { o, g, ctx, timer };
    } catch (e) { ride.motor = null; /* zvuk není nutný */ }
}
function stopRideMotor() { const m = ride.motor; if (!m) return; ride.motor = null; clearInterval(m.timer); m.g.gain.setTargetAtTime(0, m.ctx.currentTime, 0.08); m.o.stop(m.ctx.currentTime + 0.6); }
