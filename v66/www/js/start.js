// ============================================================
// PRVNÍ KROKY: provedou novou firmu začátkem hry a za každý krok přidají peníze do rozjezdu
// Žádný časový limit. Kdo je nechce, schová je tlačítkem. Zavedené firmy ze starších her je nevidí.
// ============================================================

const START_STEPS = [
    { n: 'Vezmi první zakázku', t: 'Dodávka stojí na základně a řidič Stanislav má volno.', b: 'Vybrat zakázku', pay: 10000, go: () => { openTab('auction'); showMyOffers(); }, ok: () => getDeliveries() > 0 || state.vehicles.some(v => v.job) },
    { n: 'Podívej se, kudy jede', t: 'Na mapě uvidíš svoje auto na silnici.', b: 'Otevřít mapu', pay: 10000, go: () => openTab('dispatch'), ok: () => state.start.map },
    { n: 'Doruč první zakázku', t: 'Auto dojede samo. Když nechceš čekat, posuň čas.', b: 'O hodinu dál', pay: 25000, go: () => skipTime(1), ok: () => getDeliveries() > 0 },
    { n: 'Pošli zboží ze skladu', t: 'V regálech leží první obilí a ocel. Města za ně zaplatí víc, než stojí u nás.', b: 'Do skladu', pay: 25000, go: () => openTab('warehouse'), ok: () => numOr(state.warehouse.sent, 0) > 0 },
    { n: 'Kup druhé auto', t: 'Řidiče už máš, čekají na práci.', b: 'Do autosalonu', pay: 40000, go: () => openTab('dealer'), ok: () => state.vehicles.length > 1 },
    { n: 'Posaď do něj řidiče', t: 'U nového auta vyber, kdo ho bude řídit.', b: 'Moje auta', pay: 20000, go: () => openTab('fleet'), ok: () => state.vehicles.filter(v => v.driverId).length > 1 },
    { n: 'Doruč deset zakázek', t: 'Zakázky označené Do začátku jsou blízko a platí líp.', b: 'Zakázky', pay: 70000, go: () => { openTab('auction'); showMyOffers(); }, ok: () => getDeliveries() >= 10 }
];
const START_TABS = ['overview', 'fleet', 'auction', 'dealer', 'hr']; // na základně, na mapě a v halách by lišta ubírala místo

function getDeliveries() { return numOr(state.stats && state.stats.deliveries, 0); }
function getStart() { const s = state.start = state.start || { hidden: false, map: false }; if (!Array.isArray(s.done)) s.done = []; return s; }
// Kroky jde splnit v libovolném pořadí, lišta ukazuje první nesplněný
function getStartStep() { const s = getStart(); return s.hidden ? -1 : START_STEPS.findIndex((x, i) => !s.done.includes(i)); }
function doStartSteps() {
    const s = getStart(); if (s.hidden || s.done.length >= START_STEPS.length) return;
    const now = START_STEPS.map((x, i) => i).filter(i => !s.done.includes(i) && START_STEPS[i].ok()); if (!now.length) return;
    s.done.push(...now);
    const paid = now.reduce((sum, i) => sum + START_STEPS[i].pay, 0);
    addMoney(paid); if (state.stats) state.stats.totalEarned += paid;
    notify('PRVNÍ KROKY', `${START_STEPS[now[now.length - 1]].n}: hotovo. Firma dostala ${kc(paid)} do rozjezdu.`, 'success');
    renderStartSteps(); saveGame();
}
function hideStartSteps() { getStart().hidden = true; renderStartSteps(); saveGame(); }
function renderStartSteps() {
    const n = getStartStep(), pane = document.querySelector('.tab-pane.active'), step = START_STEPS[n]; let bar = document.getElementById('start-steps');
    if (!step || !pane || !START_TABS.includes(pane.id.slice(4))) { if (bar) bar.remove(); return; }
    if (!bar) { bar = document.createElement('section'); bar.id = 'start-steps'; bar.setAttribute('aria-label', 'První kroky'); }
    if (bar.parentElement !== pane) pane.prepend(bar);
    if (bar.dataset.step === String(n)) return;
    bar.dataset.step = n;
    bar.innerHTML = `<div><small>První kroky: hotovo ${getStart().done.length} z ${START_STEPS.length} · odměna ${kc(step.pay)}</small><b>${step.n}</b><span>${step.t}</span></div><button type="button" class="btn btn-green btn-sm">${step.b}</button><button type="button" class="start-hide">Schovat</button>`;
    const [go, hide] = bar.querySelectorAll('button'); go.onclick = step.go; hide.onclick = hideStartSteps;
}
// Burza jen s tím, co moje auta a řidiči zvládnou
// Co si hráč na burze vybral sám, zůstane, dokud v tom je co vzít. type = druh auta, pro které se zakázka hledá.
function showMyOffers(type) {
    const f = state.auctionFilter; if (!type && state.auctionOwn && (f === 'all' || state.offers.some(o => canTakeOffer(o) && (f === 'mine' || o.type === f || (f === 'usa' && o.region === 'usa') || (f === 'blackmarket' && o.isBlackMarket))))) return renderAuction();
    filterAuction(type || 'mine');
}
function canTakeOffer(o) { return [...state.vehicles, ...state.ships, ...state.planes].some(v => getEligibility(v, o).eligible); }
