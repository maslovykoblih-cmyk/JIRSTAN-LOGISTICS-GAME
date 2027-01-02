// ============================================================
// ŘIDIČ A PRODEJ: jedno okno pro výměnu řidiče a prodej auta. Otevírá se z Přehledu, z garáže i z karty vozu.
// Auto na cestě se nemění ani neprodává: okno ho umí nechat po návratu doma (v.stayHome, garaz.js).
// Pravidla jsou dál ve fleet.js (sellCar) a drivers.js (seatDriver), tady je jen okno. Vzhled sprava.css.
// ============================================================
const manage = { id: '', sell: false };
const getManagedCar = () => state.vehicles.find(v => String(v.id) === manage.id);

function openCarManage(id, sell = false) {
    manage.id = String(id); manage.sell = sell; if (!getManagedCar()) return;
    showModal(getCarManageHtml()); const box = document.querySelector('.modal-box'); if (box) box.scrollTop = 0;
}
function getCarManageHtml() {
    const v = getManagedCar(), d = getGarageDriver(v), away = isCarAway(v), convoy = inConvoy(v), no = v.isBroken ? 'Porouchané auto prodat nejde. Nejdřív ho dej opravit.' : getSellBlockReason(v), price = kc(getVehicleSellPrice(v));
    const key = (k, n, cls = 'btn-dark', off = false) => `<button type="button" class="btn ${cls}" data-sp="${k}" ${off ? 'disabled' : ''}>${n}</button>`;
    const where = v.job ? `Jede do města ${txt(v.job.dest)}, ${Math.floor(numOr(v.progress, 0))} %` : away ? 'Je na moři' : v.isBroken ? 'Má poruchu' : `Stojí: ${txt(v.loc || 'Jirstanov')}`;
    let body;
    if (convoy) body = '<p>Auto jede v konvoji. Měnit ho půjde, až se konvoj vrátí.</p>';
    else if (away) {
        const rest = (v.queue || []).length;
        body = v.stayHome ? `<p><b>Po návratu zůstane doma.</b> Dám ti vědět a pak mu vyměníš řidiče nebo ho prodáš.${rest ? ` Nejdřív ještě doveze, co má ve frontě (${ridesText(rest)}).` : ''}</p><div class="sp-keys">${key('go', 'Zrušit, ať jezdí dál')}</div>`
            : `<p>Auto je na cestě. Vyměnit řidiče i prodat ho půjde, až bude doma.</p><p class="sp-note">Dispečer ho pak nikam nepošle a dám ti vědět, až dorazí.</p><div class="sp-keys">${key('stay', 'Po návratu nechat doma', 'btn-green')}</div>`;
    } else {
        const rows = state.drivers.map(x => {
            const other = state.vehicles.find(o => o !== v && String(o.driverId) === String(x.id)), busy = other && isCarAway(other);
            const say = x === d ? 'Teď v něm jezdí' : other ? busy ? 'Je na cestě' : `Jezdí s ${txt(other.model)}${d ? ', auta si vymění' : ''}` : 'Zatím bez auta';
            return `<button type="button" data-sp="who-${txt(x.id)}" aria-pressed="${x === d}" ${x === d || busy || v.isBroken ? 'disabled' : ''}><img src="${txt(getDriverPortrait(x))}" alt="" onerror="imgFallback(this)"><span><b>${txt(x.name)}</b><small>${say}</small></span></button>`;
        }).join('');
        const who = `<h3>Kdo bude řídit</h3><div class="sp-who">${rows || '<p>Ve firmě zatím nikdo řídit nemůže.</p>'}</div><div class="sp-keys">${d ? key('who-', 'Nikdo, auto zůstane doma', 'btn-dark', v.isBroken) : ''}${rows ? '' : key('hire', 'Najmout řidiče', 'btn-green')}</div>`;
        const sale = `<h3>Prodej</h3>${no ? `<p class="sp-note">${no}</p>` : manage.sell ? `<p><b>Opravdu prodat ${txt(v.model)}?</b> Dostaneš ${price}.</p><div class="sp-keys">${key('sell-yes', 'Prodat', 'btn-red')}${key('sell-no', 'Nechat si ho')}</div>` : `<div class="sp-keys">${key('sell', `Prodat za ${price}`, 'btn-red')}</div>`}`;
        body = (manage.sell ? sale + who : who + sale) + (v.stayHome ? `<div class="sp-keys">${key('go', 'Pustit ho zase do práce')}</div>` : '');
    }
    return `<div class="sp" data-id="sprava"><header><img src="${txt(getCarImage(v))}" alt="" onerror="imgFallback(this)"><div><h2>${txt(v.model)}</h2><p>${where}. ${d ? txt(d.name) : 'Bez řidiče'}.</p></div></header>${body}<div class="sp-keys sp-end">${key('close', 'Zavřít')}</div></div>`;
}
function redrawCarManage() {
    const box = document.querySelector('#modal-content [data-id=sprava]'); if (!box || !getManagedCar()) return;
    document.getElementById('modal-content').innerHTML = getCarManageHtml();
}
function renderCarPages() { renderHR(); renderOverview(); renderFleet(); }
document.getElementById('modal-content').addEventListener('click', e => {
    const b = e.target.closest('[data-sp]'); if (!b) return; const k = b.dataset.sp, v = getManagedCar();
    if (k === 'close' || !v) return closeModal();
    if (k === 'hire') return openHireModal();
    if (k === 'stay' || k === 'go') { setStayHome(v.id, k === 'stay'); renderOverview(); }
    else if (k === 'sell' || k === 'sell-no') manage.sell = k === 'sell';
    else if (k === 'sell-yes') { sellCar(v.id); if (!state.vehicles.includes(v)) return closeModal(); }
    else if (k.startsWith('who-') && !isCarAway(v)) {
        const did = k.slice(4);
        if (did) seatDriver(did, v.id); else { assignDriver(v.id, ''); renderCarPages(); }
        return openCarManage(v.id); // seatDriver okno zavírá, tady zůstane otevřené a ukáže nový stav
    }
    redrawCarManage();
    const same = document.querySelector(`#modal-content [data-sp="${k === 'sell' ? 'sell-no' : k === 'sell-no' ? 'sell' : k === 'stay' ? 'go' : 'stay'}"]`); if (same) same.focus({ preventScroll: true });
});
// Tlačítka pod trasou na kartě v Přehledu
const getCarKeys = v => `<div class="sp-acts"><button type="button" onclick="openCarManage('${v.id}')">Řidič</button><button type="button" onclick="openCarManage('${v.id}', true)">Prodat</button><button type="button" onclick="openCar('${v.id}')">Detail</button></div>`;
