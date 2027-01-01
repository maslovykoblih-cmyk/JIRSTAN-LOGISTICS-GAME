// ============================================================
// VRÁTNICE: KAMERY A KNIHA PRŮJEZDŮ
// Okno přímo v obraze vrátnice. Pět živých záběrů kreslí gate.kamera z vratnice3d.js, jen když je okno otevřené a záložka vidět.
// Kniha drží pár posledních průjezdů jen v paměti, do uložené hry se nic nezapisuje. V plochém zobrazení je bez fotek.
// ============================================================

const GATE_LOG_MAX = 6;
const gateCams = { open: false, id: 'brana', log: [], timer: 0 };
const hasGateLog = () => hasGateUp('camera') || hasGateUp('scale');

// Jeden průjezd bránou: { name, way: 'in' | 'out', guest, kg, img }
function addGatePass(p) {
    gateCams.log.unshift({ ...p, day: state.day, hour: state.hour, minute: Math.floor(state.minute) }); gateCams.log.length = Math.min(gateCams.log.length, GATE_LOG_MAX);
    if (gateCams.open) { if (p.img) gateSound('snap'); renderGateLog(); }
}
function showGateCams(on) {
    gateCams.open = !!on && hasGateLog(); if (gateCams.open && gateLive.shop) { gateLive.shop = false; renderGateShop(); }
    renderGateCams(); updateGateHud(); if (base3d.view) base3d.view.wake();
}
function pickGateCam(id) { gateCams.id = id; gateSound('camera'); renderGateCams(); }
function renderGateCams() {
    const el = base3d.box && base3d.box.querySelector('.gate-cams'); clearInterval(gateCams.timer); if (!el) return;
    el.hidden = !gateCams.open; if (el.hidden) { el.innerHTML = ''; return; } const live = gateIn3d() && hasGateUp('camera');
    el.innerHTML = `<header><div><b>${live ? 'Kamery' : 'Kniha průjezdů'}</b><span></span></div><button type="button" data-cam="end" aria-label="Zavřít kamery">✕</button></header>
        ${live ? `<canvas role="img" aria-label="Živý záběr: ${GATE_KAMERY.find(k => k.id === gateCams.id).n}"></canvas><div class="gate-cam-keys" role="group" aria-label="Záběr kamery">${GATE_KAMERY.map(k => `<button type="button" data-cam="${k.id}" aria-label="${k.n}" aria-pressed="${k.id === gateCams.id}">${k.at ? k.n : 'Auto'}</button>`).join('')}</div>` : ''}<ul></ul>`;
    renderGateLog(); if (!live) return; drawGateCam();
    gateCams.timer = setInterval(drawGateCam, matchMedia('(max-width: 768px)').matches || !base3d.view.fine ? 1000 : 300);
}
function drawGateCam() {
    if (!gateCams.open || !isGateTab() || !gateIn3d()) return clearInterval(gateCams.timer);
    const el = base3d.box.querySelector('.gate-cams'), c = el.querySelector('canvas'); if (document.hidden || !c || !c.offsetParent) return;
    const cam = base3d.view.kamera, car = gateCams.id === 'auto' && cam.car(); cam.draw(c, gateCams.id); el.querySelector('header span').textContent = gateCams.id !== 'auto' ? 'Živý obraz' : car || 'Zrovna nic nejede';
}
function renderGateLog() {
    const ul = base3d.box && base3d.box.querySelector('.gate-cams ul'); if (!ul) return;
    ul.innerHTML = gateCams.log.map(p => `<li>${p.img ? `<img src="${p.img}" alt="">` : `<i aria-hidden="true">${p.way === 'in' ? '⬅️' : '➡️'}</i>`}<div><b>${gateEsc(p.name)}</b><span>${p.guest ? 'Návštěva, ' : ''}${p.way === 'in' ? 'dovnitř' : 'ven'} v ${p.hour}:${String(p.minute).padStart(2, '0')}${p.kg ? `, ${(p.kg / 1000).toFixed(1).replace('.', ',')} t` : ''}</span></div></li>`).join('') || '<li><div><span>Jakmile někdo projede bránou, zapíše se sem.</span></div></li>';
}
