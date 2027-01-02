// ============================================================
// VĚŽ A BUDOVY
// Pod 3D základnou jsou dva krátké seznamy: Budovy (HQ_DB) a Patra věže (TOWER_FLOORS_DB). Klepnutí na řádek otevře okno, teprve v něm se kupuje.
// Pravidla, ceny a nákupy jsou v hq_tower.js, čísla v balance.js a effects.js, vzhled ve vez.css.
// ============================================================

Object.assign(HALL_ICONS, {
    letadlo: '<path d="M12 3c1 0 1.500 1.200 1.500 2.500V9l7 4v2l-7-2v4l2.500 2v1.500L12 19.500 8 20.500V19l2.500-2v-4l-7 2v-2l7-4V5.500C10.500 4.200 11 3 12 3z"/>',
    bus: '<rect x="4" y="4" width="16" height="14" rx="2.500"/><path d="M4 12h16M12 4v8M7 18v2M17 18v2M7.500 15h.01M16.500 15h.01"/>'
});
const tower = { tab: 'budovy' };
const noEmoji = t => String(t).replace(/^[^\p{L}\d]+/u, ''); // názvy v tabulkách začínají obrázkem, v řádku je místo něj ikona

// Ikona, barva a co budova dělá na dané úrovni. Na nule řekne, k čemu je.
const HQ_LOOK = {
    garage: ['auto', '#9fd0ff', () => `Obsazeno ${getHomeFleetCount()} z ${state.garageCapacity || 5} míst`, 'O dvě místa pro auta víc'],
    office: ['lide', '#ffd9a8', l => l ? `${l * 2} zakázek na burze navíc${l >= OFFICE_REP_FROM ? `, reputace +${l - OFFICE_REP_FROM + 1} denně` : ''}` : 'Přivede víc zakázek na burzu'],
    workshop: ['klic', '#ffc0b0', l => l ? `Opravy o ${l * 10} % levnější` : 'Zlevní opravy'],
    logistics_center: ['krabice', '#ffe08a', l => l ? `Odměny za zakázky o ${l * 3} % vyšší` : 'Zvýší odměny za zakázky'],
    fuel_depot: ['nafta', '#ffcf9a', l => `Nádrž na ${FUEL_TANK_LITRES[Math.min(l, FUEL_TANK_LITRES.length - 1)].toLocaleString('cs-CZ')} litrů nafty`],
    relax_zone: ['hrnek', '#bdeed6', l => l ? `Řidiči se unaví o ${l * 5} % míň` : 'Řidiči si líp odpočinou'],
    port_hub: ['lod', '#a9dcf5', l => l ? `Místo pro ${l} ${plural(l, 'loď', 'lodě', 'lodí')}` : 'Odemkne nákladní lodě'],
    airport_hangar: ['letadlo', '#d3ccff', l => l ? `Místo pro ${l} ${plural(l, 'letadlo', 'letadla', 'letadel')}` : 'Odemkne nákladní letadla'],
    bus_terminal: ['bus', '#ffc9dd', l => l ? `Místo pro ${l * 2} ${plural(l * 2, 'autobus', 'autobusy', 'autobusů')}` : 'Odemkne autobusy']
};
// Co s kterou úrovní přibude. Odpovídá tomu, co je na budově a uvnitř vidět ve 3D (houses3d.js a BASE_BUILD v base3d.js).
const HQ_STEPS = {
    office: ['Stůl pro plánování', 'Druhá telefonní linka', 'Zasedačka pro zákazníky', 'Zákaznická linka', 'Velká recepce'],
    workshop: ['Vyvažovačka kol', 'Diagnostika', 'Elektrikářský stůl', 'Učňovské místo', 'Sklad náhradních dílů'],
    logistics_center: ['Třídicí pás', 'Čtečka štítků', 'Druhé třídění', 'Expedice', 'Rychlé rampy'],
    fuel_depot: ['Druhá nádrž', 'Měření hladiny', 'Třetí nádrž', 'Vyšší nádrže', 'Stáčení z cisterny'],
    relax_zone: ['Jezírko a altán', 'Lavičky se slunečníky', 'Stromy pro stín', 'Posezení u vody', 'Zahrada kolem jezírka'],
    port_hub: ['Molo s jeřábem', 'Vázání lodí', 'Větší plocha na kontejnery', 'Zázemí pro posádky', 'Druhá řada kontejnerů'],
    airport_hangar: ['Hangár a dráha', 'Pozorovatelna', 'Vyhlídka pro návštěvy', 'Radar s větším dosahem', 'Nejvyšší řídicí věž'],
    bus_terminal: ['Nástupiště a čekárna', 'Jízdní řády', 'Další nástupiště', 'Občerstvení', 'Velké nádraží']
};
// Co budova přidává k hlavnímu účinku. Čísla jsou v balance.js a HQ_DB.
const HQ_ALSO = {
    workshop: l => `auta se opotřebí o ${l * 2} % míň`, fuel_depot: l => `litr do nádrže o ${Math.round(l * DEPOT_BULK * 100)} % levnější`, relax_zone: l => `nálada řidičů každou noc +${l * RELAX_MORALE} %`,
    logistics_center: l => `lodě a letadla odbavené o ${Math.round(l * LOGISTICS_HANDLING * 100)} % rychleji`
};
const hqLevel = id => numOr(state.hq[id], 0), hqCost = def => def.baseCost * (hqLevel(def.id) + 1), hqStands = id => hqLevel(id) > 0 || HQ_FROM_START.includes(id);

// Co jde v patře jednou denně udělat: název a co to přinese (počítá useTowerFloor v hq_tower.js)
const FLOOR_ACTIONS = {
    2: ['Optimalizace tras', () => '+' + kc(getTowerYield(2, TOWER_DAILY[2]))], 3: ['Školení řidičů', () => `+${getTowerYield(3, 50)} zkušeností každému`], 4: ['Reklamní kampaň', () => `+${getTowerYield(4, 2)} reputace`],
    5: ['Hlídání flotily', () => `dnes o ${40 + 10 * towerLevel(5)} % míň škod`], 6: ['Večer pro tým', () => `nálada +${10 * towerLevel(6)} %`], 7: ['Den v laboratoři', () => `+${getTowerYield(7, 100)} bodů výzkumu`], 8: ['Let pro hosty', () => '+' + kc(getTowerYield(8, TOWER_DAILY[8]))]
};
const towerLevel = id => (state.tower.levels && state.tower.levels[id]) || 1, floorUpgradeCost = f => Math.floor(f.cost * towerLevel(f.id) * 0.5);

// --- Seznamy ---
// Přepíše obsah jen při změně, ať řádky neblikají a klávesnice zůstane na stejném místě
function putTower(el, html) {
    if (!el || el.dataset.key === html) return; const on = el.contains(document.activeElement) ? document.activeElement.dataset.ve : '';
    el.innerHTML = html; el.dataset.key = html; if (on) (el.querySelector(`[data-ve="${on}"]`) || document.body).focus({ preventScroll: true });
}
const towerRow = (key, icon, color, name, say, right, under, cls = '') => `<button type="button" class="ve-row ${cls}" data-ve="${key}"><i class="ikona" style="--c:${color}">${icon}</i><span><b>${name}</b><small>${say}</small></span><em>${right ? `<b>${right}</b>` : ''}<small>${under}</small></em></button>`;

function renderHQ() {
    putTower(document.getElementById('hq-grid'), HQ_DB.map(h => {
        const l = hqLevel(h.id), max = l >= h.maxLvl, cost = hqCost(h), [icon, color, say] = HQ_LOOK[h.id];
        if (state.hqBuild && state.hqBuild[h.id]) return towerRow('hq-' + h.id, hallIcon(icon), color, noEmoji(h.n), hqStands(h.id) ? `Přibude: ${getHqStep(h.id, l + 1)}` : say(l), 'Staví se', getBuildEnd(h.id), 'build');
        return towerRow('hq-' + h.id, hallIcon(icon), color, noEmoji(h.n), say(l), max ? '' : kc(cost), max ? 'nejvyšší úroveň' : hqStands(h.id) ? `úroveň ${l} z ${h.maxLvl}` : 'zatím nestojí', max ? 'done' : state.money < cost ? 'poor' : '');
    }).join(''));
}

function prepareTower() {
    const t = state.tower = state.tower || { floors: [], levels: {}, happiness: 80, energy: 80, underConstruction: null };
    t.floors = t.floors || [2, 3]; t.levels = t.levels || {}; if (t.happiness === undefined) t.happiness = 85; if (t.energy === undefined) t.energy = 90; return t;
}

// Tým: energie se spotřebuje denními akcemi, nálada mění, kolik přinesou
function renderTowerTeam(t) {
    const can = TOWER_FLOORS_DB.filter(f => t.floors.includes(f.id)), left = can.filter(f => !isTowerFloorUsedToday(f.id)), tired = t.energy < 10, bar = (n, v) => `<div><div>${n}<span class="cislo">${Math.floor(v)} %</span></div><div class="silnice small"><i style="--p:${Math.floor(v)}%;background:${v > 60 ? '#22b07d' : v > 25 ? '#f0a030' : '#e0446a'}"></i></div></div>`;
    const care = (key, n, cost, full) => `<button type="button" class="ve-care" data-ve="care-${key}" ${full || state.money < cost ? 'disabled' : ''}><b>${n}</b><small>${full ? 'není potřeba' : `+30 % za ${kc(cost)}`}</small></button>`, mood = getTowerMood();
    return `<div class="ve-team"><div class="sv-bars two">${bar('Energie týmu', t.energy)}${bar('Nálada týmu', t.happiness)}</div><div class="ve-cares">${care('coffee', 'Káva', 10000, t.energy >= 100)}${care('relax', 'Relax', 15000, t.happiness >= 100)}</div>
        <h3>Dnes ve věži</h3>${!can.length ? '<p>Až postavíš první patro, půjde tu každý den něco podniknout.</p>' : !left.length ? '<p>Na dnešek je všechno hotové. Zítra znovu.</p>' : `<div class="ve-today">${left.map(f => `<button type="button" data-ve="use-${f.id}" ${tired ? 'disabled' : ''}><b>${FLOOR_ACTIONS[f.id][0]}</b><small>${FLOOR_ACTIONS[f.id][1]()}</small></button>`).join('')}</div>
        <p>${tired ? 'Tým je unavený. Pomůže káva.' : `Každá akce vezme týmu 10 % energie.${mood > 1 ? ' Mají výbornou náladu, zvládnou o čtvrtinu víc.' : mood < 1 ? ' Mají špatnou náladu, zvládnou polovinu. Pomůže relax.' : ''}`}</p>`}</div>`;
}
const getFloorEnd = () => doneAt(getGameMinute() + Math.ceil((100 - state.tower.underConstruction.progress) * TOWER_BUILD_MINUTES / 100 - 1e-6)); // čas je celou stavbu stejný
const driversHomeText = () => { const n = houseDrivers().length; return n ? `Teď ${plural(n, 'čeká', 'čekají', 'čeká')} na jízdu ${n} ${plural(n, 'řidič', 'řidiči', 'řidičů')}` : 'Všichni řidiči jsou na cestách'; };
function renderTowerFloors(t) {
    const uc = t.underConstruction, no = n => `<span class="ve-no">${n}</span>`;
    return [towerRow('floor-0', no('P'), '#ffd0a0', 'Přízemí: recepce a řidiči', driversHomeText(), '', 'Otevřít'), towerRow('floor-1', no(1), '#ffe08a', 'Vedení firmy', 'Stanislav, Jirka a Simona', '', 'Otevřít'),
        ...TOWER_FLOORS_DB.map(f => {
            const own = t.floors.includes(f.id), building = uc && uc.floorId === f.id, l = towerLevel(f.id), lock = getFloorLock(f.id);
            return towerRow('floor-' + f.id, no(f.id), own || building ? BASE_COLORS[f.id] : '#e4e0f2', f.name, building ? 'Jeřáb pracuje, ' + getFloorEnd() : f.bonus, own ? l < 5 ? kc(floorUpgradeCost(f)) : '' : building ? 'Staví se' : kc(f.cost), own ? l < 5 ? `úroveň ${l} z 5` : 'nejvyšší úroveň' : building ? '' : lock ? `kapitola ${lock}` : 'postavit', own && l >= 5 ? 'done' : !own && !building && (lock || state.money < f.cost) ? 'poor' : '');
        }),
        towerRow('floor-crypto', hallIcon('cip'), '#e2ccff', 'Suterén: serverovna', getFarmCount() ? `Běží ${getRunningServers()} z ${getFarmCount()} serverů` : 'Zatím žádný server', '', 'Otevřít')].join('');
}
function renderTower() {
    const box = document.getElementById('shelter-tower-container'); if (!box) return; const t = prepareTower();
    putTower(box.querySelector('.ve-now'), renderTowerTeam(t)); putTower(box.querySelector('.ve-rows'), renderTowerFloors(t)); renderHQ(); renderRooms();
    if (typeof renderBase3d === 'function') renderBase3d();
}
function showTowerTab(tab) {
    tower.tab = tab; document.querySelectorAll('.ve-tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.ve === 'tab-' + tab));
    document.querySelectorAll('#tab-tower [data-ve-part]').forEach(s => { s.hidden = s.dataset.vePart !== tab; }); renderRooms();
}
document.querySelector('#tab-tower .ve').addEventListener('click', e => {
    const b = e.target.closest('button[data-ve]'); if (!b) return; const [a, id] = b.dataset.ve.split('-');
    if (a === 'tab') return showTowerTab(id); if (a === 'hq') return showHqModal(id); if (a === 'use') return useTowerFloor(+id);
    if (a === 'care') return interactTowerStat(id, id === 'coffee' ? 10000 : 15000); if (a === 'floor') return id === 'crypto' ? showCryptoModal() : openBaseItem('floor' + id);
});

// --- Co s čím souvisí ---
const getHqStep = (id, level) => HQ_STEPS[id] ? HQ_STEPS[id][level - 1] : 'dvě krytá stání';
const linkTab = (tab, icon, c, t, say, more = '') => { const lock = getLock('zalozky', tab); return { icon, c, t, say: lock ? getLockText(lock) : say, run: `closeModal(); openTab('${tab}')${more}`, off: !!lock }; };
const linkHq = (id, say) => ({ icon: HQ_LOOK[id][0], c: HQ_LOOK[id][1], t: noEmoji(HQ_DB.find(h => h.id === id).n), say: say || HQ_LOOK[id][2](hqLevel(id)), run: `showHqModal('${id}')` });
const linkFloor = (id, say) => ({ icon: 'stavba', c: BASE_COLORS[id], t: id === 1 ? 'Vedení firmy' : TOWER_FLOORS_DB.find(f => f.id === id).name, say, run: `openBaseItem('floor${id}')` });
const teamMean = k => { const d = state.drivers || []; return d.length ? Math.round(d.reduce((a, x) => a + numOr(x[k], 100), 0) / d.length) : 100; };
const HQ_LINKS = {
    garage: () => [linkTab('fleet', 'auto', '#9fd0ff', 'Vozy', `Obsazeno ${getHomeFleetCount()} z ${state.garageCapacity || 5} míst`), linkTab('dealer', 'auto', '#ffd9a8', 'Autosalon', getHomeFleetCount() < (state.garageCapacity || 5) ? 'V garáži je místo pro další auto' : 'Garáž je plná, další auto se nevejde'), linkHq('workshop')],
    office: () => [linkTab('auction', 'krabice', '#ffe08a', 'Burza zakázek', `Teď ${state.contracts.length} ${plural(state.contracts.length, 'nabídka', 'nabídky', 'nabídek')}`), linkTab('hr', 'lide', '#c4b2ff', 'Dispečer', state.staff.dispatcher.active ? 'Rozdává zakázky řidičům' : 'Zatím ho nemáš', `; openOffice('dispatcher')`), linkFloor(1, 'Sedí v 1. patře věže')],
    workshop: () => { const n = state.vehicles.filter(v => v.isBroken || numOr(v.wear, 0) >= 50).length, b = (state.buses || []).length; return [linkTab('workshop', 'klic', '#ffc0b0', 'Opravy a mytí', n ? `${n} ${plural(n, 'auto potřebuje', 'auta potřebují', 'aut potřebuje')} opravu` : 'Všechna auta jsou v pořádku'), linkTab('workshop', 'lide', '#ffd27a', 'Hlavní mechanik', state.staff.mechanic.active ? 'Pracuje, opravy jsou o 30 % levnější' : 'Zatím ho nemáš', `; showServisTab('tools')`), linkHq('bus_terminal', b ? `Autoservis opravuje i ${b} ${plural(b, 'autobus', 'autobusy', 'autobusů')}` : 'Autoservis opraví i autobusy')]; },
    logistics_center: () => [linkTab('auction', 'krabice', '#ffe08a', 'Burza zakázek', 'Příplatek je v každé doručené zakázce'), linkTab('warehouse', 'krabice', '#ffcf9a', 'Velkosklad', `Úroveň ${numOr(state.warehouse.level, 1)}, ukládá zboží z pásu`), linkHq('port_hub', `Vykládka lodi trvá ${getHandlingHours('ship').toLocaleString('cs-CZ')} h`), linkHq('airport_hangar', `Příprava letadla trvá ${getHandlingHours('plane').toLocaleString('cs-CZ')} h`)],
    fuel_depot: () => [{ icon: 'nafta', c: '#ffcf9a', t: 'Koupit naftu', say: `V nádrži ${Math.floor(numOr(state.fuelTank, 0)).toLocaleString('cs-CZ')} z ${getFuelTankCapacity().toLocaleString('cs-CZ')} l, litr za ${getTankFuelPrice().toLocaleString('cs-CZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Kč`, run: `closeModal(); openFinance('nafta')` }, linkTab('gas', 'nafta', '#bcdcff', 'Vlastní benzínky', getStations().length ? 'Na cestách tam auta tankují levněji' : 'Na cestách zatím tankuješ u cizích')],
    relax_zone: () => [linkTab('hr', 'lide', '#c4b2ff', 'Řidiči', `Průměrná nálada ${teamMean('morale')} %, energie ${teamMean('energy')} %`), linkFloor(6, 'Večer pro tým zvedne náladu taky')],
    port_hub: () => [linkTab('overseas', 'lod', '#a9dcf5', 'Lodě', `${state.ships.length} z ${getOverseasCapacity('ship')} míst obsazeno`), linkHq('logistics_center', `Vykládka lodi trvá ${getHandlingHours('ship').toLocaleString('cs-CZ')} h`)],
    airport_hangar: () => [linkTab('overseas', 'letadlo', '#d3ccff', 'Letadla', `${state.planes.length} z ${getOverseasCapacity('plane')} míst obsazeno`), linkHq('logistics_center', `Příprava letadla trvá ${getHandlingHours('plane').toLocaleString('cs-CZ')} h`)],
    bus_terminal: () => [linkTab('buses', 'bus', '#ffc9dd', 'Autobusy', `${(state.buses || []).length} z ${hqLevel('bus_terminal') * 2} míst obsazeno`), linkHq('workshop', 'Opravuje i autobusy')]
};
const FLOOR_LINKS = {
    2: () => [linkTab('dispatch', 'misto', '#bcdcff', 'Mapa jízd', 'Auta jezdí rychleji'), linkTab('auction', 'krabice', '#ffe08a', 'Burza zakázek', 'Kamiony dostanou lepší odměnu')], 3: () => [linkTab('hr', 'lide', '#c4b2ff', 'Řidiči', 'Rychleji se učí'), linkHq('workshop', 'Vyškolení řidiči auta šetří')],
    4: () => [linkTab('customers', 'lide', '#ffc9dd', 'Zákazníci', 'Lepší odměny z firemních smluv'), linkHq('office', 'Domlouvá zakázky')], 5: () => [linkTab('fleet', 'auto', '#9fd0ff', 'Vozy', 'Radar je hlídá na cestách')],
    6: () => [linkTab('customers', 'lide', '#ffc9dd', 'Zákazníci', 'Partneři ti víc věří'), linkHq('relax_zone')], 7: () => [linkTab('tech', 'cip', '#e2ccff', 'Výzkum', state.researching ? `Teď se zkoumá: ${state.researching.n}` : 'Teď se nic nezkoumá')], 8: () => [linkTab('tech', 'cip', '#e2ccff', 'Výzkum', 'Jde rychleji')]
};
const showLinks = list => list && list.length ? `<h3>S čím to souvisí</h3><div class="ve-links">${list.map(x => `<button type="button" ${x.off ? 'disabled' : ''} onclick="${x.run}"><i class="ikona" style="--c:${x.c}">${hallIcon(x.icon)}</i><span><b>${x.t}</b><small>${x.say}</small></span></button>`).join('')}</div>` : '';
// Dovnitř hotové budovy, nebo k lešení, když se zrovna staví. Kancelář je ve věži a plochá verze dovnitř nevidí.
function getLookKey(id) {
    if (id === 'office' || !base3d.view || getBaseMode() !== '3d') return null; const builds = state.hqBuild && state.hqBuild[id];
    return (builds || hqStands(id)) && [builds ? 'Ukázat stavbu' : 'Podívat se dovnitř', `lookAtHq('${id}')`, 'btn-blue'];
}
function lookAtHq(id) { closeModal(); openTab('tower'); document.querySelector('.content').scrollTop = 0; state.hqBuild && state.hqBuild[id] ? base3d.view.lookAtSite(id) : base3d.view.openPick(id); }

// --- Okna ---
// lines = [co, hodnota], keys = [text, akce, třída, vypnuto]
function showTowerModal(title, say, lines, keys, more = '', { after = '', side = '', links, id = '' } = {}) {
    const box = document.querySelector('.modal-box'), old = document.querySelector('#modal-content .ve-modal'), keep = id && old && old.dataset.id === id; // po objednání stavby zůstane okno na místě
    const top = keep ? box.scrollTop : 0;
    showModal(`<div class="ve-modal${links ? ' two' : ''}" data-id="${id}"><h2>${title}</h2><div class="ve-half">${say ? `<p>${say}</p>` : ''}${lines.length || more ? `<div class="ve-lines">${lines.map(([n, v]) => `<div><span>${n}</span><b>${v}</b></div>`).join('')}${more}</div>` : ''}
        ${after}<div class="ve-keys">${keys.filter(Boolean).map(([t, run, cls = 'btn-green', off]) => `<button type="button" class="btn ${cls}" ${off ? 'disabled' : ''} onclick="${run}">${t}</button>`).join('')}</div></div><div class="ve-half">${side}${showLinks(links)}<div class="ve-keys"><button type="button" class="btn btn-dark" onclick="closeModal()">Zavřít</button></div></div></div>`);
    box.scrollTop = top;
}
const towerPrice = (say, cost) => state.money < cost ? `${say}: chybí ${kc(cost - state.money)}` : `${say} za ${kc(cost)}`;

// Tlačítko na stavbu další úrovně: běží stavba, chybí jiná budova, chybí peníze, nebo se může začít
function hqUpKey(id, label, then = '', cls = 'btn-green') {
    const def = HQ_DB.find(h => h.id === id), l = hqLevel(id); if (l >= def.maxLvl) return null;
    if (state.hqBuild && state.hqBuild[id]) return [`Staví se, ${getBuildEnd(id)}`, '', cls, true];
    const need = getHqNeed(id, l + 1); if (need) return [getNeedText(need), need.id === 'warehouse' ? `closeModal(); openTab('warehouse')` : `showHqModal('${need.id}')`, 'btn-orange'];
    return [towerPrice(label, hqCost(def)), `upgradeHQ('${id}')${then}`, cls, state.money < hqCost(def)];
}
// Okno jedné budovy: co dělá, co už stojí, co přibude a s čím ve firmě souvisí
function showHqModal(id) {
    const def = HQ_DB.find(h => h.id === id); if (!def) return;
    const l = hqLevel(id), max = l >= def.maxLvl, stands = hqStands(id), [, , say, next] = HQ_LOOK[id], also = HQ_ALSO[id], slot = id === 'garage' ? getGarageSlotCost() : 0, builds = !!(state.hqBuild && state.hqBuild[id]), need = !max && !builds && getHqNeed(id, l + 1), steps = HQ_STEPS[id];
    const lines = [(max || !steps) && ['Úroveň', max ? 'Nejvyšší úroveň' : `${l} z ${def.maxLvl}`], [stands ? 'Teď' : 'Přinese', say(l)]].filter(Boolean); if (also && l) lines.push(['K tomu', also(l)]); if (id === 'garage' && !max) lines.push([builds ? 'Staví se' : 'Přibude', next]);
    const ladder = steps ? `<ol class="ve-steps">${steps.map((n, i) => `<li class="${i < l ? 'done' : i === l ? builds ? 'now build' : 'now' : ''}"><i>${i < l ? hallIcon('ok') : i + 1}</i><b>${n}</b>${i === l ? `<small>${builds ? getBuildEnd(id) : [say(l + 1), also && also(l + 1)].filter(Boolean).join(', ')}</small>` : ''}</li>`).join('')}</ol>` : '';
    showTowerModal(noEmoji(def.n), `${def.desc}${max || builds || need ? '' : ` Stavba potrvá ${hqBuildMinutes(l + 1)} herních minut.`}`, lines, [slot && [towerPrice('Jedno místo navíc', slot), `buyGarageSlot(); showHqModal('garage')`, 'btn-green', state.money < slot], hqUpKey(id, slot ? 'Dvě místa navíc' : stands ? 'Vylepšit' : 'Postavit', `; showHqModal('${id}')`), getLookKey(id)], '', { after: `${ladder}${need ? `<p class="ve-why">${need.why}</p>` : ''}`, links: HQ_LINKS[id](), id });
}
function refreshHqModal(id) { // stavba skončila a okno té budovy je otevřené
    const m = document.querySelector('#modal-content .ve-modal'); if (m && m.dataset.id === id && document.getElementById('modal-overlay').style.display === 'flex') showHqModal(id);
}
function showTowerFloorModal(id) {
    const f = TOWER_FLOORS_DB.find(x => x.id === id); if (!f) return; const t = prepareTower();
    const own = t.floors.includes(id), uc = t.underConstruction, building = uc && uc.floorId === id, l = towerLevel(id), lock = getFloorLock(id), used = isTowerFloorUsedToday(id), [act, gives] = FLOOR_ACTIONS[id], up = floorUpgradeCost(f);
    const lines = [['Co přináší firmě', f.bonus]]; if (own) lines.push(['Úroveň', l < 5 ? `${l} z 5` : 'nejvyšší'], ['Jednou denně', `${act}, ${gives()}`]);
    const say = building ? `Jeřáb pracuje, ${getFloorEnd()}.` : own ? (id === 7 ? 'Laboratoř vede doktorka Malá. ' : '') + (l < 5 ? 'Vyšší úroveň zvýší to, co patro přinese jednou denně.' : '') : lock ? getLockText(lock) + '.' : uc ? 'Jeřáb má teď práci na jiném patře. Tohle půjde postavit, až bude hotové.' : `Stavba trvá ${TOWER_BUILD_MINUTES} herních minut.`;
    showTowerModal(`${id}. patro: ${f.name}`, say, lines, own ? [[used ? 'Dnes už hotovo, zítra znovu' : t.energy < 10 ? 'Tým je unavený, dej mu kávu' : `${act}: ${gives()}`, `useTowerFloor(${id}); showTowerFloorModal(${id})`, 'btn-green', used || t.energy < 10], l < 5 && [towerPrice('Vylepšit', up), `upgradeTowerFloor(${id}, ${up}); showTowerFloorModal(${id})`, 'btn-orange', state.money < up]]
        : building ? [] : [[towerPrice('Postavit', f.cost), `buyTowerFloor(${id}); closeModal(); renderTower()`, 'btn-green', !!lock || !!uc || state.money < f.cost]], '', { links: FLOOR_LINKS[id](), after: id === 7 && own ? '<div class="ve-face"><img src="styl/mala.webp" alt="Doktorka Malá" onerror="imgFallback(this)"></div>' : '' });
}
function showOfficeModal() {
    showTowerModal('1. patro: Vedení firmy', '', [['Stanislav Srnka', 'majitel, vymýšlí, kam firma pojede dál'], ['Jirka Silák', 'stará se o auta a provoz'], ['Simona Vránová', 'hlídá peníze']],
        [[`Vylepšit kancelář`, `showHqModal('office')`], ['Vybavení a vitrína', 'closeModal(); openRooms()', 'btn-blue'], [`Káva pro dispečera, +20 zkušeností za ${kc(5000)}`, 'buyCoffeeVojta(); closeModal()', 'btn-blue', state.money < 5000], [`Čokoláda pro Simonu, nálada týmu +${CHOCOLATE_MOOD} % za ${kc(5000)}`, 'buyChocolate(); renderTower()', 'btn-blue', state.money < 5000]]);
}
const showGarageModal = () => showHqModal('garage');
// Přízemí věže: řidiči si tu berou klíče a čekají na jízdu. Garáž a autoservis stojí samostatně na dvoře.
function showGroundModal() {
    const free = houseDrivers().length, all = (state.drivers || []).length;
    showTowerModal('Přízemí: recepce a řidiči', 'Tady si řidiči berou klíče a čekají na jízdu.', [['Čekají na jízdu', free], ['Na cestách', all - free], ['Průměrná nálada', `${teamMean('morale')} %`]], [['Vybavení pro řidiče', 'closeModal(); openRooms()']], '',
        { links: [linkTab('hr', 'lide', '#c4b2ff', 'Řidiči', `Ve firmě ${plural(all, 'je', 'jsou', 'je')} ${all}`), linkHq('garage'), linkHq('relax_zone'), linkTab('gate', 'misto', '#ffe08a', 'Vrátnice', 'Tudy auta vyjíždějí')] });
}
function showCryptoModal() {
    const cz = (n, d) => Number(n || 0).toLocaleString('cs-CZ', { maximumFractionDigits: d }), m = state.market || {}, own = state.investments || {};
    showTowerModal('Suterén: serverovna', '', [['JirstanCoin', `${cz(own.crypto, 2)} JC, kurz ${cz((m.crypto && m.crypto.price) || 50, 2)} Kč`], ['Bitcoin', `${cz(own.bitcoin, 4)} BTC, kurz ${cz(m.bitcoin && m.bitcoin.price, 0)} Kč`]],
        [['Koupit další server', `closeModal(); openTab('machines')`], ['Prodat mince na burze', `closeModal(); openFinance('investice')`, 'btn-blue']], `<div class="ve-farm">${renderFarmSummary()}</div>`);
}
