// ============================================================
// PROKLIKY: stejná věc vede všude na stejné místo
//   auto → jeho karta v garáži, řidič → jeho karta v Lidech, město → 3D mapa, zákazník → Zákazníci, jízda → auto na mapě
// Odkaz v textu dělá jit('auto', id, 'Fiat Ducato'), celý řádek getRow(). Klepnutí na obojí řeší jedno místo dole. Vzhled v napoveda.css.
// ============================================================

const jit = (kind, id, text) => `<button type="button" class="jit" data-jit="${kind}:${txt(id)}">${txt(text)}</button>`;
// Řádek jako na Domů: obrázek nebo ikona v barvě místa, kam vede, nadpis, vysvětlení a šipka
function getRow({ tab, img, c, icon, t, s, more = '', cls = '', attr = '', end = '' }) {
    const [look, tint] = HOME_LOOK[tab] || ['bedna', '#7fe3bf'];
    return `<button type="button" class="radek ${cls}" ${attr}>${img ? `<img src="${txt(img)}" alt="" style="--c:${c || tint}" onerror="imgFallback(this)">` : `<i class="ikona" style="--c:${c || tint}">${homeIcon(icon || look)}</i>`}<span><b>${txt(t)}</b><small>${txt(s)}</small>${more}</span>${end}</button>`;
}

// Auto stojí v garáži. Auta z americké pobočky v ní nejsou, ta mají jen kartu v seznamu.
function openCar(id) {
    const v = state.vehicles.find(x => String(x.id) === String(id)); if (!v) return openTab('fleet');
    garage.cards = isBranchVehicle(v); openTab('fleet'); if (garage.cards) return vyberAuto(v.id); openGarageCar(v.id);
}
function openCity(name) {
    if (!CITIES[name]) return openTab('dispatch'); openTab('dispatch');
    whenView('dispatch', () => map3d.view || isMapFlat(), () => { if (map3d.view && !isMapFlat()) { map3d.view.refresh(); map3d.view.choose({ city: name }); } });
}
function goTo(kind, id) {
    closeModal();
    return ({ auto: openCar, ridic: openDriver, mesto: openCity, jizda: x => showOnMap(['ships', 'planes'].find(k => state[k].some(v => String(v.id) === x)) ? state.ships.some(v => String(v.id) === x) ? 'ship' : 'plane' : 'truck', x), zakaznik: () => openTab('customers'), zalozka: openTab })[kind](id);
}
document.addEventListener('click', e => {
    const b = e.target.closest('[data-jit]'); if (!b || b.disabled) return;
    const at = b.dataset.jit.indexOf(':'); goTo(b.dataset.jit.slice(0, at), b.dataset.jit.slice(at + 1));
});
