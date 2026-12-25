// ============================================================
// CESTA VOZU: spojuje základnu, bránu a mapu do jedné jízdy
// Vůz naloží na dvoře, projede bránou, na mapě dojede do cíle a k bráně se zase vrátí. Tady se jen přepínají obrazy, stav hry se nemění.
// ============================================================

const journey = { no: 0 };

const getJourneyCar = id => (state.vehicles || []).find(v => String(v.id) === String(id));
const isBaseMoving = () => getBaseMode() !== 'flat' && !isBaseCalm(); // na ploché základně ani s omezeným pohybem auta po dvoře nejezdí

// Auto, které vyráží ze dvora. Kdo má další zakázku ve frontě, jede rovnou z města, kde vyložil.
function isStartingHome(v) { return !isBranchVehicle(v) && (!CITIES[v.loc] || v.loc === getHomeCity(v)); }

// Vyrazilo teprve před chvilkou? Krátká cesta se počítá na kilometry, jinak by auto bylo pryč dřív, než ho hráč zahlédne.
function isJustStarted(v) { const p = numOr(v.progress, 0); return p < 3 || p / 100 * numOr(v.job && v.job.dist, 0) < 15; }

// Je na základně ještě vidět, jak nakládá nebo jede k bráně?
function canSeeDeparture(v) {
    if (!v || !v.job || v.isBroken || !isBaseMoving() || !isStartingHome(v)) return false;
    const view = base3d.view, c = view && view.cars.get(String(v.id));
    return !!(c && c.route) || (isJustStarted(v) && !(view && view.traffic.hasLeft(v)));
}

// Počká, až se obraz na záložce připraví. Když hráč mezitím odejde jinam, nic se nestane.
function whenView(tab, ready, go) {
    const no = ++journey.no, until = Date.now() + 20000;
    (function look() {
        if (no !== journey.no || !document.getElementById('tab-' + tab).classList.contains('active')) return;
        if (ready()) go(); else if (Date.now() < until) setTimeout(look, 60);
    })();
}

// „Jet s ním“ z kterékoliv záložky: dokud auto nevyjelo, začíná se na dvoře, jinak rovnou na mapě
function goWithCar(id) {
    const v = getJourneyCar(id); if (!v || !v.job) return;
    document.querySelectorAll('#toast-box .toast-ride').forEach(b => b.closest('.toast').remove()); // tlačítko z hlášky už posloužilo
    if (!canSeeDeparture(v)) return followOnMap(id);
    const big = map3d.big; base3d.want = String(id);
    openTab('tower');
    whenView('tower', () => base3d.view || getBaseMode() === 'flat', () => {
        const view = getBaseMode() === 'flat' ? null : base3d.view;
        if (!view || !view.cars.get(String(id))) return followOnMap(id);
        if (big) setBaseBig(true);
        if (window.THREE && !window.JIRSTAN_MAPA) loadScriptOnce('lib/mapa.js').catch(() => {}); // za bránou se pak nečeká na mapu
        view.setView('base'); view.ride(String(id));
    });
}

// Mapa s kamerou u vozu. fromGate = právě projel bránou, takže se jede od základny.
function followOnMap(id, fromGate = false, kind = 'truck') {
    const big = base3d.big, flat = isMapFlat();
    openTab('dispatch');
    if (flat) return void setTimeout(() => showOnFlatMap(kind, id), 120);
    whenView('dispatch', () => map3d.view || isMapFlat(), () => {
        if (isMapFlat()) return showOnFlatMap(kind, id);
        if (big) setMapBig(true);
        map3d.view.refresh(); showOnMap(kind, id); if (fromGate) map3d.view.depart();
    });
}

// Po doručení: vůz přijede k bráně a hráč mu může otevřít
function waitAtGate(id) {
    const big = map3d.big; gateLive.spot = 'gate';
    openTab('gate');
    if (!isBaseMoving()) return;
    whenView('gate', () => base3d.view || getBaseMode() === 'flat', () => {
        if (!base3d.view || getBaseMode() === 'flat') return;
        if (big) setBaseBig(true);
        base3d.view.setView('gate'); base3d.view.expect(String(id));
    });
}

// Tlačítko do hlášky o přijaté zakázce
function getRideButton(v) { return v && v.job && !isBranchVehicle(v) && state.vehicles.includes(v) ? `<button type="button" class="btn btn-sm btn-dark toast-ride" onclick="goWithCar('${v.id}')">Jet s ním</button>` : ''; }
