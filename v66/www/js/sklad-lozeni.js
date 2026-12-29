// ============================================================
// LOŽENÍ AUTA: krátký hlavolam bez času. Palety na dvě zastávky se rozmístí v autě při pohledu shora.
// Co se vykládá první, patří ke dveřím, a těžké palety se rozloží na obě strany. Špatně to udělat nejde, jen řidič chvíli přerovnává.
// Běží v okně směny (jesterka.js), odměna je jednou za den. Zásob se netýká.
// ============================================================

const PACK_SLOTS = { van: 4, solo: 8, semi: 12 }, PACK_WORTH = 2500, PACK_PAY = [0, 1000, 1800, PACK_WORTH], PACK_WEIGHT = ['', 'lehká', 'střední', 'těžká'];
const packing = { items: [], truck: [], pick: -1, end: false, car: '', type: 'solo', note: '' };

function showPacking() {
    const car = getSkladCar(), type = car ? car.type : 'solo', n = PACK_SLOTS[type] || 8, pairs = { 4: [[1], [3]], 8: [[1, 3], [2, 2]], 12: [[1, 2, 3], [1, 2, 3]] }[n]; // každá váha jde po dvou, takže rovně naložit jde vždycky
    const items = pairs.flatMap((l, s) => l.flatMap(w => [{ w, s: s + 1 }, { w, s: s + 1 }])); for (let i = items.length - 1; i; i--) { const j = Math.floor(Math.random() * (i + 1)); [items[i], items[j]] = [items[j], items[i]]; }
    Object.assign(packing, { items, truck: Array(n).fill(-1), pick: 0, end: false, car: car ? car.model : 'náš náklaďák', type, note: '' }); drawPacking();
}
const packKey = (i, k, on) => { const q = packing.items[i]; return `<button type="button" class="pk s${q.s}" data-r="${k}" aria-pressed="${!!on}" aria-label="${q.s}. zastávka, ${PACK_WEIGHT[q.w]}${on ? ', vybraná' : ''}"><b>${q.s}.</b><span>${'●'.repeat(q.w)}</span></button>`; };
function drawPacking() {
    const p = packing, now = document.activeElement && document.activeElement.dataset.r, cols = p.truck.length / 2, left = p.items.map((q, i) => i).filter(i => !p.truck.includes(i)), full = !left.length;
    showRideWindow(`<h2 id="rd-head">Ložení auta</h2><p>${p.note || 'Palety pro 1. zastávku patří ke dveřím. Těžké rozlož na obě strany.'}</p>
        <div class="pk-car" style="--cols:${cols}"><i class="cab">Kabina</i><div>${p.truck.map((i, n) => i < 0 ? `<button type="button" class="pk free" data-r="slot-${n}" aria-label="Volné místo ${n + 1}" ${p.end ? 'disabled' : ''}></button>` : packKey(i, 'slot-' + n)).join('')}</div><i class="door">Dveře</i></div>
        ${p.end ? '' : `<div class="pk-rest">${left.map(i => packKey(i, 'item-' + i, i === p.pick)).join('') || '<p>Všechno je v autě. Palety jdou ještě přehodit.</p>'}</div>`}
        <div class="rd-how"><span><b>●●●</b> těžká, <b>●</b> lehká</span></div>
        <div class="rd-pick">${p.end ? '<button type="button" data-r="pack">Další auto</button><button type="button" data-r="menu">Směny</button>' : `<button type="button" data-r="doors" ${full ? '' : 'disabled'}>Zavřít dveře<small>${full ? txt(p.car) + ' může vyjet' : `zbývá ${left.length}`}</small></button><button type="button" data-r="menu">Směny</button>`}</div><button type="button" class="rd-back" data-r="close">Zpět do skladu</button>`, 'pack');
    const b = now && ride.box.querySelector(`[data-r="${now}"]:not(:disabled)`) || ride.box.querySelector('.pk[aria-pressed=true], .pk, .rd-pick button'); if (b) b.focus({ preventScroll: true, focusVisible: false });
}
// Místa jdou po řadách: horní strana auta, potom spodní. Ke dveřím jsou blíž vyšší sloupce.
function ratePacking() {
    const { truck, items } = packing, cols = truck.length / 2, at = i => items[truck[i]], side = r => Array.from({ length: cols }, (_, k) => at(r * cols + k).w).reduce((a, b) => a + b, 0), order = [0, 1].every(r => Array.from({ length: cols }, (_, k) => at(r * cols + k).s).every((s, k, l) => !k || l[k - 1] >= s)), even = Math.abs(side(0) - side(1)) <= 1;
    return { order, even, stars: 1 + (order ? 1 : 0) + (even ? 1 : 0) };
}
function clickPacking(a) {
    const p = packing, i = a.indexOf('-'), n = Number(a.slice(i + 1)); if (p.end) return;
    if (a.startsWith('item-')) p.pick = n;
    else if (a.startsWith('slot-')) { const was = p.truck[n]; if (was >= 0) { p.truck[n] = -1; p.pick = was; } else if (p.pick >= 0 && !p.truck.includes(p.pick)) { p.truck[n] = p.pick; p.pick = p.items.findIndex((q, k) => !p.truck.includes(k)); playRide('forkPut'); } }
    else if (a === 'doors' && !p.truck.includes(-1)) return closePacking(); drawPacking();
}
function closePacking() {
    const r = ratePacking(), t = getSkladDay(), pay = t.packed ? 0 : PACK_PAY[r.stars]; packing.end = true; if (pay) { t.packed = true; addMoney(pay); state.stats.totalEarned += pay; saveGame(); }
    packing.note = `<span class="rd-stars" role="img" aria-label="${r.stars} ze 3 hvězd">${[1, 2, 3].map(i => rideIcon('star', i <= r.stars ? 'on' : '')).join('')}</span>${r.order ? 'Na první zastávce sáhne řidič rovnou po správných paletách.' : 'Na první zastávce bude řidič chvíli přerovnávat.'} ${r.even ? 'Auto stojí rovně.' : 'Auto se trochu naklání, řidič pojede opatrně.'}<br><b>${pay ? `Za naložení máš ${kc(pay)}.` : 'Dnešní odměnu už máš, tohle bylo pro radost.'}</b>`; playRide('win'); drawPacking();
}
