// ============================================================
// ÚSPĚCHY JAKO SÍŇ SLÁVY
// Obrazovka kolem stěny trofejí (trofeje3d.js): jmenovky, postup a karta vybraného úspěchu.
// Seznam, podmínky a odměny bere z ACH_DB (core.js). Stav hry nemění, dostává ho přes get().
// ============================================================

// step(s) = [kolik máš, kolik je potřeba], text = jak to říct, tip = co udělat, go = záložka, kam tlačítko vede
const ACH_VIEW = {
    first_mil: { goal: 'Měj na účtu milion korun.', step: s => [s.money, 1e6], unit: 'Kč', tip: 'Vyplatí se nechat si před nákupem něco stranou.', go: ['dispatch', 'Na zakázky'] },
    multi_mil: { goal: 'Měj na účtu deset milionů korun.', step: s => [s.money, 1e7], unit: 'Kč', tip: 'Pomůžou výzkumy, které zvedají odměny.', go: ['tech', 'Do výzkumu'] },
    veteran: { goal: 'Veď firmu sto dní.', step: s => [s.day, 100], unit: 'den', tip: 'Stačí vydržet, dny přibývají samy.' },
    fleet_boss: { goal: 'Měj aspoň pět aut.', step: s => [s.vehicles.length, 5], unit: 'aut', tip: 'Počítá se dodávka, sólo i tahač.', go: ['dealer', 'Koupit auto'] },
    collector: { goal: 'Měj aspoň patnáct aut.', step: s => [s.vehicles.length, 15], unit: 'aut', tip: 'Počítá se dodávka, sólo i tahač, i z bazaru.', go: ['dealer', 'Koupit auto'] },
    buyout: { goal: 'Převezmi první konkurenční firmu.', step: s => [Object.values(s.competitors).some(c => c.boughtOut) ? 1 : 0, 1], unit: 'firma', tip: 'Skupuj její akcie, dokud ve firmě nemáš hlavní slovo.', go: ['competition', 'Na konkurenci'] },
    tech_guru: { goal: 'Vyzkoumej úplně všechno.', step: s => [s.tech.length, TECH_DB.length], unit: 'výzkumů', tip: 'Laboratoř umí jen jeden výzkum najednou, ať nestojí.', go: ['tech', 'Do výzkumu'] },
    global_empire: { goal: 'Měj aspoň jednu loď a jedno letadlo.', step: s => [(s.ships.length > 0) + (s.planes.length > 0), 2], parts: s => [['Loď', s.ships.length > 0], ['Letadlo', s.planes.length > 0]], tip: 'V sídle na ně musíš mít volné místo v přístavu a v hangáru.', go: ['overseas', 'Na lodě a letadla'] }
};
function getAchStep(a, s) { const v = ACH_VIEW[a.id], q = v ? v.step(s) : [a.check(s) ? 1 : 0, 1]; return { now: Math.max(0, Math.min(q[0], q[1])), goal: q[1], part: Math.max(0, Math.min(1, q[0] / q[1])) }; }
function getAchText(a, s) { const v = ACH_VIEW[a.id], q = getAchStep(a, s), n = x => Math.floor(x).toLocaleString('cs-CZ'); return !v ? '' : v.unit === 'Kč' ? `${n(q.now)} z ${n(q.goal)} Kč` : v.unit === 'den' ? `${n(q.now)}. den ze ${q.goal}` : v.unit === 'firma' ? 'zatím žádná' : v.parts ? v.parts(s).map(([t, ok]) => `${t}: ${ok ? 'máš' : 'chybí'}`).join(', ') : `${n(q.now)} z ${q.goal} ${v.unit}`; }
// Úspěch, ke kterému zbývá nejmíň
function getNextAch(s) { return ACH_DB.filter(a => !s.achievements.includes(a.id)).sort((a, b) => getAchStep(b, s).part - getAchStep(a, s).part)[0] || null; }

// host = kam se obrazovka nakreslí. o: get() stav, go(záložka) přepne obrazovku, T = THREE, calm, keep
function createHallOfFame(host, o) {
    const KC = n => Math.round(n).toLocaleString('cs-CZ') + '\u00a0Kč', S = (p, w = 24) => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`, OK = S('<path d="M5.500 12.500l4.300 4.300L18.500 8"/>'), X = S('<path d="M6 6l12 12M18 6L6 18"/>'), CUP = S('<path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H4c0 3.500 1.200 5 3.500 5M17 6h3c0 3.500-1.200 5-3.500 5M12 15v3M8 20h8"/>');
    host.innerHTML = '<div class="us-stena"><div class="us-scena"></div><div class="us-mista"></div></div><section class="us-karta" aria-label="Vybraný úspěch" tabindex="-1"></section>';
    const box = host.querySelector('.us-stena'), stage = host.querySelector('.us-scena'), spots = host.querySelector('.us-mista'), card = host.querySelector('.us-karta');
    let pick = '', open = false, sheet = false, v = null, cols = 0, html = '';
    const place = l => l.forEach(q => { const b = spots.querySelector(`[data-id="${q.id}"]`); if (b) { b.style.cssText = `left:${q.x}px;top:${q.y}px;width:${q.w}px;height:${q.h}px;--sill:${q.sill}px`; } });
    try { v = createTrophies3d(o.T || THREE, stage, { calm: o.calm, phone: host.clientWidth < 620, keep: o.keep, onPlace: place }); } catch (e) { box.classList.add('bez3d'); }

    function drawSpots(s) {
        const key = spots.contains(document.activeElement) && document.activeElement.dataset.id;
        ACH_DB.forEach(a => { let b = spots.querySelector(`[data-id="${a.id}"]`); if (!b) { b = document.createElement('button'); b.type = 'button'; b.dataset.id = a.id; spots.append(b); }
            const has = s.achievements.includes(a.id), p = getAchStep(a, s).part, t = `${v ? '' : `<i>${CUP}</i>`}<span><b>${a.n}</b>${has ? `<small class="ma">${OK}získáno</small>` : `<small class="kolik"><u><i style="width:${p * 100}%"></i></u>${Math.floor(p * 100)}\u00a0%</small>`}</span>`; if (b.dataset.t !== t) { b.dataset.t = t; b.innerHTML = t; } b.classList.toggle('mam', has); b.setAttribute('aria-pressed', pick === a.id); b.setAttribute('aria-label', `${a.n}, ${has ? 'získáno' : `hotovo ${Math.floor(p * 100)} %`}`); });
        if (key) spots.querySelector(`[data-id="${key}"]`).focus({ preventScroll: true });
    }
    function drawCard(s) {
        const a = ACH_DB.find(x => x.id === pick); if (!a) return; const has = s.achievements.includes(a.id), w = ACH_VIEW[a.id] || { goal: a.desc }, q = getAchStep(a, s);
        const now = `<button type="button" class="us-zavri" aria-label="Zavřít">${X}</button><h2>${a.n}</h2><p>${w.goal}</p>${has ? `<p class="us-ok">${OK}<b>Trofej je tvoje</b></p>` : w.parts ? `<ul>${w.parts(s).map(([t, ok]) => `<li class="${ok ? 'ma' : ''}">${ok ? OK : X}<span>${t}</span></li>`).join('')}</ul>` : `<div class="us-postup"><div><i style="width:${q.part * 100}%"></i></div><p>${getAchText(a, s)}</p></div>`}<p class="us-odmena"><span>${has ? 'Odměna vyplacena' : 'Odměna'}</span><b>${KC(a.reward)}</b></p>${has || !w.tip ? '' : `<p>${w.tip}</p>`}${has || !w.go ? '' : `<button type="button" class="us-jdi" data-go="${w.go[0]}">${w.go[1]}</button>`}`;
        if (now !== html) { const f = card.contains(document.activeElement); html = card.innerHTML = now; if (f) card.focus({ preventScroll: true }); } card.classList.toggle('je', open);
    }
    function draw() {
        const full = host.clientWidth; if (!full) return; const s = o.get(), n = full < 620 ? 2 : 4; sheet = full < 940; host.classList.toggle('spod', sheet); host.classList.toggle('uzka', full < 620);
        if (!pick) pick = (getNextAch(s) || ACH_DB[0]).id; drawSpots(s);
        if (v) { if (n !== cols) { cols = n; stage.style.aspectRatio = v.ratio(ACH_DB.length, n); } v.size(); v.set(ACH_DB.map(a => ({ id: a.id, has: s.achievements.includes(a.id) })), n); v.pick(sheet && !open ? '' : pick); }
        drawCard(s);
    }
    function choose(id) { pick = id; open = true; draw(); if (!sheet) return; host.style.paddingBottom = card.offsetHeight + 'px'; // místo pod stěnou, ať jde i spodní řada posunout nad kartu
        card.focus({ preventScroll: true }); const b = spots.querySelector(`[data-id="${id}"]`).getBoundingClientRect(), free = innerHeight - parseFloat(getComputedStyle(card).bottom) - card.offsetHeight - 8, top = host.closest('.content') ? host.closest('.content').getBoundingClientRect().top + 8 : 8, y = b.top < top ? b.top - top : b.bottom > free ? Math.min(b.top - top, b.bottom - free) : 0; if (y) (host.closest('.content') || window).scrollBy({ top: y, behavior: o.calm ? 'auto' : 'smooth' }); }
    function shut() { if (!open) return; open = false; host.style.paddingBottom = ''; draw(); if (sheet) spots.querySelector(`[data-id="${pick}"]`).focus({ preventScroll: true }); }
    // Tažení po vybrané trofeji s ní otáčí, svislý posun stránky zůstává
    let grab = null, moved = 0; spots.addEventListener('pointerdown', e => { const b = e.target.closest('button'); moved = 0; if (v && b && b.dataset.id === pick && (open || !sheet)) { grab = e.clientX; } });
    const drag = e => { if (grab === null) return; const d = e.clientX - grab; if (!moved && Math.abs(d) < 5) return; if (!moved) v.hold(true); moved += Math.abs(d); grab = e.clientX; v.twist(d * 0.012); }, drop = () => { if (grab !== null && v) v.hold(false); grab = null; };
    addEventListener('pointermove', drag); addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
    host.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return card.contains(e.target) ? 0 : shut(); if (b.dataset.go) return o.go(b.dataset.go); if (b.classList.contains('us-zavri')) return shut(); if (b.dataset.id) { if (moved > 5) return; choose(b.dataset.id); } });
    host.addEventListener('keydown', e => { if (e.key === 'Escape') shut(); });
    const ro = new ResizeObserver(draw); ro.observe(host); draw();
    return { draw, choose, shut, dispose() { ro.disconnect(); removeEventListener('pointermove', drag); removeEventListener('pointerup', drop); removeEventListener('pointercancel', drop); if (v) v.dispose(); host.innerHTML = ''; }, get pick() { return pick; }, get v() { return v; } };
}

// --- Stránka ve hře: záhlaví a stěna. Kreslí ji renderAchievements() v management.js, odměny dál připisuje checkAchievements(). ---
const fame = { hall: null, busy: false };
function drawFameHead() {
    const box = document.getElementById('ach-head'), next = getNextAch(state), sum = ACH_DB.filter(a => state.achievements.includes(a.id)).reduce((n, a) => n + a.reward, 0); if (!box) return;
    const html = `<h2>Síň slávy</h2><p><b><span id="ach-count">${ACH_DB.filter(a => state.achievements.includes(a.id)).length}</span> z <span id="ach-total">${ACH_DB.length}</span></b>trofejí</p><p><b>${kc(sum)}</b>získáno na odměnách</p>${next ? `<button type="button" class="us-dal" onclick="fame.hall && fame.hall.choose('${next.id}')"><small>Nejblíž máš k trofeji</small><span><b>${next.n}</b>: ${getAchText(next, state)}</span></button>` : ''}`;
    if (box._html !== html) box.innerHTML = box._html = html;
}
function renderFamePage() {
    drawFameHead(); const host = document.getElementById('achievements-list'), pane = document.getElementById('tab-achievements'); if (!host || !pane.classList.contains('active') || fame.busy) return;
    if (fame.hall) return fame.hall.draw();
    const run = () => { fame.busy = false; if (fame.hall || !pane.classList.contains('active')) return; host.className = 'us'; host.removeAttribute('style'); fame.hall = createHallOfFame(host, { get: () => state, go: t => openTab(t), calm: isBaseCalm() }); };
    if (window.THREE) return run(); fame.busy = true; loadScriptOnce('lib/three.min.js').then(run, run); // bez 3D se ukáže mřížka s poháry
}
function closeFame() { if (fame.hall) { fame.hall.dispose(); fame.hall = null; } }
