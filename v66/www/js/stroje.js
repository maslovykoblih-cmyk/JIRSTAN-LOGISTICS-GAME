// ============================================================
// STROJE A SERVERY
// Každý druh stroje je na stránce jednou: řádek říká, kolik jich máš a co přidá další kus. Koupě a prodej jsou v okně.
// Nahoře je skládka štěrku (quarry.js) a krypto farma. Výnosy jsou v balance.js, koupě a prodej v contracts.js.
// ============================================================

const MACHINE_JOBS = {
    desta: 'Skládá palety ve skladech firem z okolí.', nakladac: 'Vozí a nakládá zeminu na stavbách.', jerab: 'Zvedá těžké díly na stavbách.',
    bagr: 'Těží štěrk na tvoji skládku.', drtic: 'Drtí kámen na štěrk pro tvoji skládku.', tezebni: 'Těží štěrk na skládku ve velkém.', server: 'Ve dne v noci těží JirstanCoin. Stojí v serverovně pod věží.'
};

const getMachinesOf = kind => (state.machines || []).filter(m => getMachineKind(m) === kind);
// Kolik denně přidá další kus: u serveru po zaplacení elektřiny
function getMachineGain(kind) {
    return kind.inc > 0 ? getMachineIncome(kind, getMachinesOf(kind).length + 1) : getFarmProfit(getFarmCount() + 1) - getFarmProfit();
}
function getMachineTotal(kind) {
    const incomes = getMachineIncomes(); if (!(kind.inc > 0)) return getFarmProfit();
    return state.machines.reduce((sum, m, i) => sum + (getMachineKind(m) === kind ? incomes[i] : 0), 0);
}

function renderMachines() {
    const shop = document.getElementById('mach-shop'); if (!shop) return;
    const incomes = getMachineIncomes(), machines = state.machines || [], tons = Math.floor(getQuarryTons()), farm = getFarmCount();
    // Peníze ze strojů, které netěží štěrk ani mince
    const rent = machines.reduce((sum, m, i) => sum + (isQuarryMachine(m) ? 0 : incomes[i]), 0);
    const parts = [rent > 0 ? kc(rent) : '', tons > 0 ? `${cs(tons)} t štěrku` : '', farm ? `${cs(getFarmCoins(getRunningServers()))} JC` : ''].filter(Boolean);
    document.getElementById('mach-say').textContent = parts.length ? `Každý den ti přinesou ${parts.join(', ').replace(/, ([^,]*)$/, ' a $1')}.` : 'Vydělávají každý den samy, řidiče k nim nepotřebuješ.';
    const quarry = renderQuarry(), summary = farm ? `<section class="ma-card"><h3>Krypto farma</h3>${renderFarmSummary()}<div class="ma-keys"><button type="button" class="btn btn-dark" onclick="openFinance('investice')">Prodat mince na burze</button></div></section>` : '';
    putTower(document.getElementById('quarry-summary'), quarry); putTower(document.getElementById('farm-summary'), summary);
    putTower(shop, MACHINES_DB.map(kind => {
        const n = getMachinesOf(kind).length, price = getBuyPrice(kind.c), gain = getMachineGain(kind);
        const say = gain > 0 ? `${n ? 'Další ' : ''}+${kc(gain)} denně` : 'Další by si na elektřinu nevydělal';
        return towerRow('mach-' + kind.id, `<img src="${kind.img}" loading="lazy" alt="" onerror="imgFallback(this)">`, kind.bg || '#fff', kind.n, say, kc(price), n ? `máš ${n}` : 'zatím nemáš', 'ma-row' + (n ? ' own' : '') + (state.money < price ? ' poor' : ''));
    }).join(''));
    // Podíly a trasy po převzatých firmách se koupit ani prodat nedají
    const other = machines.map((m, i) => getMachineKind(m) ? '' : `<div class="ve-row done"><i class="ikona" style="--c:#ffe08a">${hallIcon('stavba')}</i><span><b>${txt(m.n)}</b><small>${incomes[i] > 0 ? `Vydělá ${kc(incomes[i])} denně` : 'Máš z převzetí firmy'}</small></span></div>`).join('');
    putTower(document.getElementById('mach-grid'), other ? `<h3>Z převzatých firem</h3><div class="ve-rows">${other}</div>` : '');
    const open = document.querySelector('.modal-box .ve-modal[data-id^="mach-"]');
    if (open && open.offsetParent) showMachineWindow(open.dataset.id.slice(5)); // po koupi zůstane okno na místě a ukáže nová čísla
}

// --- Okno stroje ---
function getMachineLinks(kind) {
    if (isFarmServer(kind)) return [{ icon: 'cip', c: '#e2ccff', t: 'Serverovna', say: getFarmCount() ? `Běží ${getRunningServers()} z ${getFarmCount()} serverů` : 'Zatím je prázdná', run: 'closeModal(); showCryptoModal()' }, { icon: 'rychlost', c: '#c9f0d2', t: 'Burza mincí', say: `Jeden JirstanCoin stojí ${cs(getCoinPrice(), 2)} Kč`, run: `closeModal(); openFinance('investice')` }, linkTab('tech', 'cip', '#bcdcff', 'Výzkum', 'Nové technologie pro celou firmu')];
    if (!QUARRY_MACHINES.includes(kind.id)) return [linkTab('auction', 'krabice', '#ffe08a', 'Burza zakázek', 'Vydělávají na ní tvoje auta'), linkTab('warehouse', 'krabice', '#ffcf9a', 'Velkosklad', `Úroveň ${numOr(state.warehouse.level, 1)}`)];
    const tipper = state.vehicles.some(v => !isBranchVehicle(v) && isTipper(v)), able = state.drivers.filter(d => (d.lic || []).includes('sypky')).length;
    return [linkTab('auction', 'krabice', '#ffe08a', 'Stavební zakázky', `S vlastním štěrkem platí o ${pct(QUARRY_PAY)} víc`), linkTab('trailers', 'auto', '#9fd0ff', 'Návěs SKLOPKA', tipper ? 'Auto na štěrk už máš' : 'Bez sklopky nebo sóla štěrk nepovezeš'),
        linkTab('hr', 'lide', '#c4b2ff', 'Licence na sypké', able ? `Má ji ${able} ${plural(able, 'řidič', 'řidiči', 'řidičů')}` : 'Zatím ji nikdo nemá'), linkTab('warehouse', 'kamen', '#ffcf9a', 'Větší skládka', `Na skládku se vejde ${cs(getGravelCapacity())} t, roste se skladem`)];
}
function showMachineWindow(id) {
    const kind = MACHINES_DB.find(m => m.id === id); if (!kind) return;
    const own = getMachinesOf(kind), n = own.length, price = getBuyPrice(kind.c), gain = getMachineGain(kind), last = own[n - 1], back = last ? Math.floor(numOr(last.c, 0) * MACHINE_SELL) : 0, tons = QUARRY_MACHINES.includes(id) ? x => ` (${cs(Math.floor(x / GRAVEL_PRICE))} t)` : () => '';
    const lines = [['Máš', n ? `${n}×` : 'zatím žádný'], n ? ['Dohromady denně', kc(getMachineTotal(kind)) + tons(getMachineTotal(kind))] : null, [n ? 'Další kus přidá' : 'Vydělá denně', gain > 0 ? kc(gain) + tons(gain) : 'nic, elektřina by stála víc'], gain > 0 ? ['Zaplatí se za', daysText(Math.ceil(price / gain))] : null].filter(Boolean);
    const photo = place => `<span class="ma-photo ${place}" style="--c:${kind.bg || '#fff'}"><img src="${kind.img}" loading="lazy" alt="" onerror="imgFallback(this)"></span>`; // na telefonu nahoře, na počítači vpravo, aby byla koupě vidět bez posouvání
    showTowerModal(kind.n, `${photo('top')}${MACHINE_JOBS[id] || ''} ${kind.inc > 0 ? `Každý další stejný stroj vydělá o ${pct(1 - MACHINE_REPEAT)} míň, v okolí pro něj není tolik práce.` : 'Čím víc serverů, tím míň vytěží každý z nich.'}`, lines,
        [[towerPrice(n ? 'Koupit další' : 'Koupit', price), `buyMachine(${MACHINES_DB.indexOf(kind)})`, 'btn-green', state.money < price], back > 0 && [`Prodat jeden za ${kc(back)}`, `sellMachine('${last.id}', ${back})`, 'btn-dark']], '', { side: photo('side'), links: getMachineLinks(kind), id: 'mach-' + id });
}
document.querySelector('#mach-shop').addEventListener('click', e => { const b = e.target.closest('button[data-ve]'); if (b) showMachineWindow(b.dataset.ve.slice(5)); });
