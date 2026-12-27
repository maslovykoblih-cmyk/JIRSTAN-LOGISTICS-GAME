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
function renderTowerFloors(t) {
    const uc = t.underConstruction, lock = getLock('veci', 'patra'), no = n => `<span class="ve-no">${n}</span>`;
    return [towerRow('floor-0', no('P'), '#ffd0a0', 'Přízemí: garáž a dílna', `Obsazeno ${getHomeFleetCount()} z ${state.garageCapacity || 5} míst`, '', 'Otevřít'), towerRow('floor-1', no(1), '#ffe08a', 'Vedení firmy', 'Jirstan, Vojtěch a Simona', '', 'Otevřít'),
        ...TOWER_FLOORS_DB.map(f => {
            const own = t.floors.includes(f.id), building = uc && uc.floorId === f.id, l = towerLevel(f.id);
            return towerRow('floor-' + f.id, no(f.id), own || building ? BASE_COLORS[f.id] : '#e4e0f2', f.name, building ? 'Jeřáb pracuje' : f.bonus, own ? l < 5 ? kc(floorUpgradeCost(f)) : '' : building ? `${Math.floor(uc.progress)} %` : kc(f.cost), own ? l < 5 ? `úroveň ${l} z 5` : 'nejvyšší úroveň' : building ? 'staví se' : lock ? `kapitola ${lock}` : 'postavit', own && l >= 5 ? 'done' : !own && !building && (lock || state.money < f.cost) ? 'poor' : '');
        }),
        towerRow('floor-crypto', hallIcon('cip'), '#e2ccff', 'Suterén: serverovna', getFarmCount() ? `Běží ${getRunningServers()} z ${getFarmCount()} serverů` : 'Zatím žádný server', '', 'Otevřít')].join('');
}
function renderTower() {
    const box = document.getElementById('shelter-tower-container'); if (!box) return; const t = prepareTower();
    putTower(box.querySelector('.ve-now'), renderTowerTeam(t)); putTower(box.querySelector('.ve-rows'), renderTowerFloors(t)); renderHQ();
    if (typeof renderBase3d === 'function') renderBase3d();
}
function showTowerTab(tab) {
    tower.tab = tab; document.querySelectorAll('.ve-tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.ve === 'tab-' + tab));
    document.querySelectorAll('#tab-tower [data-ve-part]').forEach(s => { s.hidden = s.dataset.vePart !== tab; });
}
document.querySelector('#tab-tower .ve').addEventListener('click', e => {
    const b = e.target.closest('button[data-ve]'); if (!b) return; const [a, id] = b.dataset.ve.split('-');
    if (a === 'tab') return showTowerTab(id); if (a === 'hq') return showHqModal(id); if (a === 'use') return useTowerFloor(+id);
    if (a === 'care') return interactTowerStat(id, id === 'coffee' ? 10000 : 15000); if (a === 'floor') return id === 'crypto' ? showCryptoModal() : openBaseItem('floor' + id);
});

// --- Okna ---
// lines = [co, hodnota], keys = [text, akce, třída, vypnuto]
function showTowerModal(title, say, lines, keys, more = '') {
    showModal(`<div class="ve-modal"><h2>${title}</h2>${say ? `<p>${say}</p>` : ''}${lines.length || more ? `<div class="ve-lines">${lines.map(([n, v]) => `<div><span>${n}</span><b>${v}</b></div>`).join('')}${more}</div>` : ''}
        <div class="ve-keys">${keys.filter(Boolean).map(([t, run, cls = 'btn-green', off]) => `<button type="button" class="btn ${cls}" ${off ? 'disabled' : ''} onclick="${run}">${t}</button>`).join('')}<button type="button" class="btn btn-dark" onclick="closeModal()">Zavřít</button></div></div>`);
}
const towerPrice = (say, cost) => state.money < cost ? `${say}: chybí ${kc(cost - state.money)}` : `${say} za ${kc(cost)}`;

// Okno jedné budovy: co dělá teď a co bude dělat po vylepšení
function showHqModal(id) {
    const def = HQ_DB.find(h => h.id === id); if (!def) return;
    const l = hqLevel(id), max = l >= def.maxLvl, cost = hqCost(def), stands = hqStands(id), tab = HQ_TABS[id], [, , say, next] = HQ_LOOK[id];
    showTowerModal(noEmoji(def.n), def.desc, [['Úroveň', stands ? `${l} z ${def.maxLvl}` : 'zatím nestojí'], ['Teď', say(l)], max ? ['Dál', 'Nejvyšší úroveň'] : [stands ? 'Po vylepšení' : 'Po postavení', next || say(l + 1)]],
        [!max && [towerPrice(stands ? 'Vylepšit' : 'Postavit', cost), `upgradeHQ('${id}'); showHqModal('${id}')`, 'btn-green', state.money < cost], tab && [noEmoji(tab[1]), `closeModal(); openTab('${tab[0]}')`, 'btn-blue']]);
}
function showTowerFloorModal(id) {
    const f = TOWER_FLOORS_DB.find(x => x.id === id); if (!f) return; const t = prepareTower();
    const own = t.floors.includes(id), uc = t.underConstruction, building = uc && uc.floorId === id, l = towerLevel(id), lock = getLock('veci', 'patra'), used = isTowerFloorUsedToday(id), [act, gives] = FLOOR_ACTIONS[id], up = floorUpgradeCost(f);
    const lines = [['Co přináší firmě', f.bonus]]; if (own) lines.push(['Úroveň', l < 5 ? `${l} z 5` : 'nejvyšší'], ['Jednou denně', `${act}, ${gives()}`]);
    const say = building ? `Jeřáb pracuje, hotovo je ${Math.floor(uc.progress)} %.` : own ? l < 5 ? 'Vyšší úroveň zvýší to, co patro přinese jednou denně.' : '' : lock ? getLockText(lock) + '.' : uc ? 'Jeřáb má teď práci na jiném patře. Tohle půjde postavit, až bude hotové.' : `Stavba trvá ${TOWER_BUILD_MINUTES} herních minut.`;
    showTowerModal(`${id}. patro: ${f.name}`, say, lines, own ? [[used ? 'Dnes už hotovo, zítra znovu' : t.energy < 10 ? 'Tým je unavený, dej mu kávu' : `${act}: ${gives()}`, `useTowerFloor(${id}); showTowerFloorModal(${id})`, 'btn-green', used || t.energy < 10], l < 5 && [towerPrice('Vylepšit', up), `upgradeTowerFloor(${id}, ${up}); showTowerFloorModal(${id})`, 'btn-orange', state.money < up]]
        : building ? [] : [[towerPrice('Postavit', f.cost), `buyTowerFloor(${id}); closeModal(); renderTower()`, 'btn-green', !!lock || !!uc || state.money < f.cost]]);
}
function showOfficeModal() {
    showTowerModal('1. patro: Vedení firmy', '', [['Jirstan', 'majitel, vymýšlí, kam firma pojede dál'], ['Vojtěch Lipan', 'stará se o auta a provoz'], ['Simona Vránová', 'hlídá peníze']],
        [[`Vylepšit kancelář`, `showHqModal('office')`], [`Káva pro dispečera, +20 zkušeností za ${kc(5000)}`, 'buyCoffeeVojta(); closeModal()', 'btn-blue', state.money < 5000], [`Čokoláda pro Simonu, nálada týmu +${CHOCOLATE_MOOD} % za ${kc(5000)}`, 'buyChocolate(); renderTower()', 'btn-blue', state.money < 5000]]);
}
function showGarageModal() {
    const garageDef = HQ_DB.find(x => x.id === 'garage'), fuelDef = HQ_DB.find(x => x.id === 'fuel_depot'), slot = getGarageSlotCost(), big = hqCost(garageDef), fuel = hqCost(fuelDef), again = '; showGarageModal()';
    showTowerModal('Přízemí: garáž a dílna', '', [['Garáž', HQ_LOOK.garage[2]()], ['Dílna', HQ_LOOK.workshop[2](hqLevel('workshop'))], ['Nafta', HQ_LOOK.fuel_depot[2](hqLevel('fuel_depot'))]],
        [[towerPrice('Jedno místo navíc', slot), 'buyGarageSlot()' + again, 'btn-green', state.money < slot], hqLevel('garage') < garageDef.maxLvl && [towerPrice('Dvě místa navíc', big), `upgradeHQ('garage')` + again, 'btn-green', state.money < big],
            hqLevel('fuel_depot') < fuelDef.maxLvl && [towerPrice('Větší nádrž', fuel), `upgradeHQ('fuel_depot')` + again, 'btn-orange', state.money < fuel], ['Přejít do autoservisu', `closeModal(); openTab('workshop')`, 'btn-blue']]);
}
function showCryptoModal() {
    const cz = (n, d) => Number(n || 0).toLocaleString('cs-CZ', { maximumFractionDigits: d }), m = state.market || {}, own = state.investments || {};
    showTowerModal('Suterén: serverovna', '', [['JirstanCoin', `${cz(own.crypto, 2)} JC, kurz ${cz((m.crypto && m.crypto.price) || 50, 2)} Kč`], ['Bitcoin', `${cz(own.bitcoin, 4)} BTC, kurz ${cz(m.bitcoin && m.bitcoin.price, 0)} Kč`]],
        [['Koupit další server', `closeModal(); openTab('machines')`], ['Prodat mince na burze', `closeModal(); openFinance('investice')`, 'btn-blue']], `<div class="ve-farm">${renderFarmSummary()}</div>`);
}
