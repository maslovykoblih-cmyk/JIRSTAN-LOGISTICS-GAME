// ============================================================
// ZÁKLADNA, VĚŽ A VRÁTNICE VE 2D: vyfotí skutečnou 3D scénu jedním snímkem a dá na ni klepací místa
// Fotí zakladna2d-foto.js, ukazuje zakladna2d.js. Volá se ze showFlatBase() a renderFlatGate(), 3D přitom stojí.
// Když zařízení 3D vůbec neumí, zůstane tabulka pater a kreslená brána.
// ============================================================

const PLOCHA_GAP = 1500; // nejčastěji jedna fotka za tolik milisekund

// what = base | tower, shots = hotové fotky podle místa, key = z čeho vznikly, off = 3D tu nejde
const plocha = { host: null, show: null, photo: null, from: null, what: 'base', shown: '', shots: {}, key: {}, last: 0, timer: 0, off: false, down: false };

const isPlocha = () => !!plocha.shown && base3d.box.classList.contains('has-2d') && getBaseMode() === 'flat';
const getPlochaPlace = () => base3d.place === 'gate' ? 'gate' : plocha.what;
const isPlochaSeen = () => getBaseMode() === 'flat' && !!base3d.box && ['tower', 'gate'].includes(base3d.place) && !!base3d.box.offsetParent;

function pickPlocha(id) {
    if (plocha.shown === 'gate') return id === 'gate' ? toggleGate() : callGate();
    if (id === 'tower') return goBaseView('tower');
    if (/^car:/.test(id)) return openCar(id.slice(4));
    openBaseItem(id);
}
function getPlochaKey(what, m) { // co je na fotce vidět. Otevřenou bránu dělají vrstvy, na tu nová fotka není potřeba
    const night = Math.round(m.night * 10) / 10; if (what === 'gate') return JSON.stringify([{ ...state.gate, open: 0 }, m.season, m.weather, night, m.hall]);
    return JSON.stringify({ ...m, night });
}
function getPlochaTags(m) {
    const up = m.floors.find(f => f.status === 'building'), done = m.floors.filter(f => f.status === 'built').length;
    return m.site.map(s => ({ id: s.id, n: s.n, note: s.level || s.build ? s.note : 'zatím nestojí', cls: s.build ? 'build' : s.level ? '' : 'plan', rank: s.build ? 1 : s.level ? 2 : 3 }))
        .concat({ id: 'tower', n: 'Věž', note: up ? `staví se ${up.id}. patro` : `stojí ${done} z ${m.floors.length} pater`, cls: 'key', rank: 0 }, { id: 'gate', n: 'Vrátnice', note: getGate().open ? 'otevřeno' : 'zavřeno', rank: 1 });
}

// Překreslí obraz z hotové fotky. Kam je posunutý a co je vybrané, zůstane.
function drawPlocha(what) {
    const { show, shots } = plocha, m = getBaseModel(), bad = !['sun', undefined].includes(m.weather), same = plocha.shown === what, win = same && show.el.querySelector('.z2-win'), at = win && [win.scrollLeft, win.scrollTop], on = same && show.el.contains(document.activeElement) && document.activeElement.dataset.id;
    if (what === 'base') show.base(shots.base, getPlochaTags(m), m.night, bad);
    else if (what === 'tower') show.tower(shots.tower, m.floors.map(f => ({ id: f.id, n: f.n, note: getFloorNote(f), status: f.status, c: BASE_COLORS[f.id] })), m.night, bad);
    else show.gate(shots.gate, [], m.night, bad, getGate().open);
    plocha.shown = what; base3d.box.classList.remove('waits-2d');
    if (at) { const w = show.el.querySelector('.z2-win'); w.scrollLeft = at[0]; w.scrollTop = at[1]; } if (on) { const b = show.el.querySelector(`button[data-id="${on}"]`); if (b) b.focus({ preventScroll: true }); }
}
function takePlocha() {
    plocha.timer = 0; if (!isPlochaSeen()) return; if (plocha.down) return askPlocha(400); // obraz se právě posouvá prstem
    const what = getPlochaPlace(), m = getBaseModel(), key = getPlochaKey(what, m); if (what === 'gate' && gateLive.flat) return; // u brány je auto, po odjezdu se zkusí znovu
    if (plocha.shots[what] && plocha.key[what] === key) { if (plocha.shown !== what) drawPlocha(what); return; }
    try {
        if (!base3d.view) base3d.view = createBase3d(window.THREE, base3d.box.querySelector('.b3-scene'));
        const v = base3d.view; if (plocha.from !== v) { plocha.photo = createPhoto2d(v, window.THREE); plocha.from = v; }
        if (v.riding()) v.endRide(); v.setView('base'); v.stop(); v.refresh(); plocha.shots[what] = what === 'gate' ? plocha.photo.gate() : plocha.photo[what](m); plocha.key[what] = key; plocha.last = performance.now();
        drawPlocha(what); setBaseHint(); updateGateHud();
    } catch (e) { console.warn('2D základna:', e); plocha.off = true; hidePlocha(); }
}
function askPlocha(wait) {
    if (plocha.timer) return;
    plocha.timer = setTimeout(() => {
        if (window.THREE) return takePlocha();
        loadScriptOnce('lib/three.min.js').then(takePlocha).catch(() => { plocha.timer = 0; plocha.off = true; hidePlocha(); });
    }, wait === undefined ? Math.max(30, plocha.last + PLOCHA_GAP - performance.now()) : wait);
}
const getPlochaHint = () => ({ gate: 'Klepni na bránu a otevře se. Klepnout jde i na vrátnici.', tower: 'Klepni na patro nebo na jeho řádek.', base: 'Klepni na budovu nebo na auto. Obraz posuneš tahem, + a − ho přiblíží.' })[getPlochaPlace()];
function hidePlocha() { if (base3d.box) base3d.box.classList.remove('has-2d', 'waits-2d'); plocha.shown = ''; }

// Ukáže 2D obraz místa, kde hráč právě je, a když se něco změnilo, vyfotí ho znovu
function showPlocha() {
    if (plocha.off || typeof createPhoto2d !== 'function' || !['tower', 'gate'].includes(base3d.place)) return;
    const box = base3d.box, what = getPlochaPlace();
    if (!plocha.host) {
        plocha.host = document.createElement('div'); plocha.host.className = 'b3-2d'; plocha.host.innerHTML = '<div class="b3-wait">Fotím základnu…</div>'; box.querySelector('.b3-flat').before(plocha.host);
        plocha.show = createBase2d(plocha.host, { calm: isBaseCalm(), onPick: pickPlocha, views: goBaseView });
        plocha.host.addEventListener('pointerdown', () => { plocha.down = true; }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { plocha.down = false; });
    }
    box.classList.add('has-2d'); if (plocha.shown !== what) { if (plocha.shots[what]) drawPlocha(what); else { box.classList.add('waits-2d'); plocha.shown = ''; } }
    setBaseHint(); askPlocha();
}

// --- Brána: křídla a auto návštěvy ---

function setPlochaGate(open) { if (isPlocha() && plocha.shown === 'gate' && plocha.show.isOpen() !== open) plocha.show.setGate(open); }
function movePlochaGuest(step, guest) { // auto přijede, počká a projede
    if (!isPlocha() || plocha.shown !== 'gate') return;
    try { if (step === 'gate') plocha.show.arrive(plocha.photo.guest({ ...guest.v }), () => {}); else if (step === 'in') plocha.show.enter(() => askPlocha()); } catch (e) { console.warn('2D návštěva:', e); }
}
