// ============================================================
// VELKOSKLAD JIRSTAN
// Vzadu hala s regály a dvěma rampami, vpředu panel: Zboží, Kdo co chce, Rozšíření. Všechno jde udělat i z panelu, 3D není podmínka.
// Pravidla jsou dál ve warehouse.js, trade.js a quarry.js, halu kreslí sklad3d.js a co je společné s ostatními halami, je v hala.js. Předloha podklady/sklad.html.
// ============================================================

Object.assign(HALL_ICONS, {
    kvet: '<circle cx="12" cy="8" r="2"/><path d="M12 6c-1.500-4 1.500-4 0 0M14 8c4-1.500 4 1.500 0 0M10 8c-4 1.500-4-1.500 0 0M12 10v11M12 17c-4 0-5-2-5-4 3 0 5 1.500 5 4zM12 15c3 0 4-1.500 4-3.500-2.500 0-4 1.500-4 3.500z"/>', lahev: '<path d="M10 3h4v4l2 3v10a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V10l2-3zM8 12h8v5H8M10 5h4"/>', sesit: '<path d="M6 3h11a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6zM9 3v18M12 8h4M12 12h4"/>',
    medved: '<circle cx="12" cy="12" r="7"/><circle cx="6" cy="6" r="2.500"/><circle cx="18" cy="6" r="2.500"/><path d="M9.500 10.500v.1M14.500 10.500v.1M10 15c1.300 1 2.700 1 4 0M12 13v.8"/>', police: '<path d="M4 3v18M20 3v18M4 9h16M4 16h16M7 9V6h4v3M14 16v-4h4v4M7 16v-3h3v3"/>', kocour: '<path d="M5 20V9l1-5 4 3h4l4-3 1 5v11M9 12v.1M15 12v.1M10.500 15.500l1.500 1 1.500-1M3 14h3M18 14h3"/>', barva: '<path d="M12 3a9 9 0 1 0 0 18c2 0 2-1.500 1.500-2.500-.6-1.300.3-2.500 1.700-2.500H18a3 3 0 0 0 3-3c0-5.500-4-10-9-10z"/><path d="M8 9v.1M12.500 7v.1M7.500 13.500v.1M16.500 10v.1"/>'
});
// Jak které zboží vypadá: icon = ikona, c = barva kolečka, bar = barva v pruhu zaplnění
const SKLAD_LOOK = { food: { icon: 'obili', c: '#ffd97a', bar: '#e0a62c' }, parts: { icon: 'ocel', c: '#bcd2f5', bar: '#5b7fb8' }, electronics: { icon: 'cip', c: '#d3c6ff', bar: '#7a5cd6' }, fresh_food: { icon: 'jablko', c: '#bdeed6', bar: '#2f9e5a' },
    zahrada: { icon: 'kvet', c: '#cdeab8', bar: '#4f9a3c' }, napoje: { icon: 'lahev', c: '#b5e1f7', bar: '#2391c7' }, skola: { icon: 'sesit', c: '#ffd3ae', bar: '#d9752b' }, hracky: { icon: 'medved', c: '#ffc3da', bar: '#cf4a80' } };
const SHELF_LOOK = { icon: 'police', c: '#d8dcec', bar: '#8b93ab' };
const SKLAD_FIRMS = { FRESHFLOW: ['#7cc242', '#10321a'], NEXUS: ['#7a5cd6', '#ffffff'], GLOBEX: ['#1f7fc4', '#ffffff'], 'META-LOG': ['#23283a', '#ffd166'], 'ECO-TRANS': ['#2f9e8a', '#ffffff'] };
const SKLAD_GOALS = 4, SKLAD_STAY = 3800; // kolik měst je vidět hned a jak dlouho se kamera dívá na odjezd auta
// item = otevřené zboží, firm = otevřená firma, car = vybrané auto, goal = vybrané město (d:poptávka nebo c:město), qty = ručně zadaný počet, all = všechna města, work = co se zrovna nakládá
const sklad = addHall('warehouse', {
    box: 'sklad-box', key: 'jirstan_sklad', wait: 'Otevírám sklad…', tab: 'goods', item: '', firm: '', car: '', goal: '', qty: 0, all: false, work: null, typing: true,
    render: () => renderWarehouse(), click: clickSklad, back: () => { if (sklad.item || sklad.firm || sklad.place !== 'all' || SKLAD_BACK[sklad.tab]) openSklad(SKLAD_BACK[sklad.tab] || sklad.tab); }, labels: () => getSkladTags(), fill: fillSklad,
    build: (T, host, o) => buildSklad(T, host, { ...o, calm: sklad.still = o.calm && !ride.on }), sign: () => sklad.place + (sklad.hall ? !!sklad.hall.docks.mine.now + '' + !!sklad.hall.docks.firm.now : ''),
    busy: () => ride.on, paint: () => paintRide(), pickMore: n => { if (n === 'fork') openRide(); }, failed: () => { closeRide(); notify('SKLAD', 'Tohle zařízení 3D neumí, na ještěrce se tu svézt nejde.', 'info'); },
    leave: () => { if (ride.on) closeRide(); if (sklad.work) { sklad.work = null; sklad.place = 'all'; dropHall(sklad); } } // auto už dávno jede, příště hala začne v pořádku
});

// --- Co, kam a čím ---
const goodsKeys = Object.keys(GOODS), piecesText = n => `${Math.round(n).toLocaleString('cs-CZ')} ks`;
const getStock = k => numOr(state.warehouse.stock[k], 0), getSkladRoom = getSkladSpace;
function getPriceSay(k) { if (SEASON_GOODS[k]) return getSeasonSay(k); const x = getHomePrice(k) / COMMODITY_BASE[k]; return x < 0.95 ? 'dnes levně' : x > 1.08 ? 'dnes draze' : 'obvyklá cena'; }
const getSpoil = (cold = numOr(state.warehouse.cold_storage, 0)) => Math.max(0, 30 - 10 * cold);
function getSkladCar() { const c = getTradeCars().find(x => !x.why && String(x.v.id) === String(sklad.car)); return c ? c.v : getTradeCar(); }
// Města pro jedno zboží: nejdřív ta, která ho shánějí, potom nejlepší podle zisku za čas cesty. Zisk je navíc proti tomu, co zboží stojí u nás.
function getSkladGoals(item, car, all = true) {
    ensureCityPrices(); const type = car || { type: 'van', model: '' }, load = getLoadPieces(type), have = getStock(item), home = getHomePrice(item);
    const row = (key, city, demand) => { const max = Math.min(load, demand ? demand.qty : Infinity), qty = Math.min(max, have || max), pay = getTradePay(type, item, city, qty, demand); return { key, city, demand, qty, pay, gain: pay - home * qty, price: demand ? demand.price : state.cityPrices[city][item], km: getRouteKm('Jirstanov', city) }; };
    const wish = getDemand().filter(d => d.item === item && d.qty > 0), rate = c => (getTradePay(type, item, c, load) - home * load) / (getRouteKm('Jirstanov', c) + 60), rest = getTradeCities().filter(c => !wish.some(d => d.city === c)).map(c => [c, rate(c)]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
    return [...wish.map(d => row('d:' + d.id, d.city, d)), ...(all ? rest : rest.slice(0, Math.max(1, SKLAD_GOALS - wish.length))).map(c => row('c:' + c, c))];
}
function getSkladBest(car) { return getSkladKinds().map(item => ({ item, ...getSkladGoals(item, car, false).sort((a, b) => b.gain - a.gain)[0] })).sort((a, b) => b.gain - a.gain)[0]; }
function getSkladFirms() { return (state.warehouse.b2bContracts || []).filter(c => c.expiresDay >= state.day); }
const getFirmPay = c => Math.floor(c.qty * (state.marketPrices[c.itemType] || 0) * c.multiplier);
function getSkladFirm() { return getSkladFirms().find(c => String(c.id) === String(sklad.firm)) || null; }

// --- Panel ---
const skladRow = (k, icon, c, name, say, num, plus) => `<button type="button" class="sv-row" data-k="${k}" style="--c:${c}">${hallIcon(icon)}<span><b>${name}</b><small>${say}</small></span><span class="cislo${plus ? ' plus' : ''}">${num}</span></button>`;
const gainText = n => (n > 0 ? '+' : n < 0 ? '−' : '') + kc(Math.abs(n));
function skladBuy(k, n, text) { const cost = n * getHomePrice(k), no = getSkladRoom() < n ? 'nevejde se' : state.money < cost ? 'málo peněz' : ''; return `<button type="button" data-k="buy-${k}-${n}" ${no || n < 1 ? 'disabled' : ''}>${text || `Koupit ${n}`}<small>${no || kc(cost)}</small></button>`; }
function renderSkladTabs() { return renderHallTabs(sklad, [['goods', 'Zboží'], ['wish', 'Zájemci'], ['shifts', 'Směny'], ['more', 'Rozšíření']]); }
function renderSkladGoods() {
    const car = getSkladCar(), best = getSkladBest(car), total = getSkladUsed(), shelf = Math.floor(getShelf()), kinds = getSkladKinds(), cap = getWarehouseCapacity(), pen = state.warehouse.penalty, tidy = pen && state.day <= pen.endDay, start = getStartStep() === START_STEPS.findIndex(x => x.b === 'Do skladu')
    return `${renderSkladTabs()}<h2>${Math.round(total).toLocaleString('cs-CZ')} z ${piecesText(cap)}</h2>
        <div class="sk-bar" role="img" aria-label="Sklad je plný na ${Math.round(total / cap * 100)} %">${goodsKeys.map(k => `<i style="width:${Math.min(100, getStock(k) / cap * 100)}%;background:${SKLAD_LOOK[k].bar}"></i>`).join('')}<i style="width:${shelf / cap * 100}%;background:${SHELF_LOOK.bar}"></i></div>${tidy ? `<p class="sv-sub">Uklízí se, do dne\u00A0${pen.endDay} se vejde o ${pct(STORAGE_PENALTY)} míň.</p>` : ''}
        <div class="sv-rows">${kinds.map(k => skladRow('item-' + k, SKLAD_LOOK[k].icon, SKLAD_LOOK[k].c, GOODS[k].n, `${kc(getHomePrice(k))} za kus, ${getPriceSay(k)}`, piecesText(getStock(k)))).join('')}${skladRow('open-shelf', SHELF_LOOK.icon, SHELF_LOOK.c, 'Díly pro servis', shelf ? 'servis si je bere sám' : 'opravy potom vyjdou levněji', piecesText(shelf))}</div>
        ${car ? `<button type="button" class="sv-say sk-tip" data-k="tip">${start ? 'Pošli první zboží a dostaneš odměnu. ' : ''}Nejvíc teď vynese odvézt ${GOODS[best.item].koho} do města ${best.city}.<small>${txt(car.model)} odveze ${piecesText(best.qty)} a vynese navíc <b>${kc(best.gain)}</b>.</small></button>` : '<div class="sv-say">Žádné auto teď nemůže vyjet.<small>Podívej se, jestli není v servisu nebo bez návěsu.</small></div>'}`;
}
function renderSkladWish() {
    const car = getSkladCar(), firms = getSkladFirms(), wish = getDemand().filter(d => d.qty > 0), gain = d => getSkladGoals(d.item, car).find(g => g.demand === d).gain;
    const kinds = getSkladKinds(), home = state.cityPrices['Jirstanov'], top = c => Math.max(...kinds.map(k => state.cityPrices[c][k] / home[k]));
    return `${renderSkladTabs()}<h2>Kdo co chce</h2><div class="sv-rows">${firms.map(f => skladRow('firm-' + f.id, 'auto', SKLAD_LOOK[f.itemType].c, txt(f.company), `stojí u rampy, chce ${piecesText(f.qty)} ${GOODS[f.itemType].ceho}`, gainText(getFirmPay(f) - f.qty * getHomePrice(f.itemType)), true)).join('')}${wish.map(d => skladRow('wish-' + d.id, SKLAD_LOOK[d.item].icon, SKLAD_LOOK[d.item].c, d.city, `${piecesText(d.qty)} ${GOODS[d.item].ceho}, do dne\u00A0${d.until}`, car ? gainText(gain(d)) : `${kc(d.price)} za kus`, true)).join('')}</div>
        <p class="sv-sub">${!firms.length && !wish.length ? 'Teď nikdo nic neshání. Zítra se někdo ozve.' : car ? `Kolik to vynese navíc, je spočítané s autem ${txt(car.model)}.` : 'Teď nemá co jet. Až bude auto v pořádku, uvidíš i zisk.'}</p>
        <details class="sv-how"><summary data-k="prices">Ceny ve všech městech</summary><p>Za kus v Kč. Zeleně je aspoň o 15 % víc než u nás.</p><div class="sk-prices"><table><thead><tr><th scope="col">Město</th>${kinds.map(k => `<th scope="col" aria-label="${GOODS[k].n}" title="${GOODS[k].n}" style="--c:${SKLAD_LOOK[k].c}">${hallIcon(SKLAD_LOOK[k].icon)}</th>`).join('')}</tr></thead><tbody>${['Jirstanov', ...getTradeCities().sort((a, b) => top(b) - top(a))].map(c => `<tr><th scope="row">${c === 'Jirstanov' ? 'U nás' : c}</th>${kinds.map(k => { const q = state.cityPrices[c][k]; return `<td class="${q / home[k] >= 1.15 ? 'plus' : ''}">${q.toLocaleString('cs-CZ')}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div></details>`;
}
function renderSkladItem() {
    const k = sklad.item, g = GOODS[k], cars = getTradeCars(), car = getSkladCar(), have = getStock(k), load = getLoadPieces(car || { type: 'van', model: '' }), sell = Math.min(have, load), goals = getSkladGoals(k, car, sklad.all), more = getTradeCities().length;
    if (!goals.some(x => x.key === sklad.goal)) sklad.goal = goals[0].key;
    const goal = goals.find(x => x.key === sklad.goal), qty = sklad.qty ? Math.min(sklad.qty, goal.qty) : goal.qty;
    const say = !car ? 'Žádné auto nemůže vyjet' : !have ? 'Nejdřív zboží nakup' : car.job ? `Naložit ${piecesText(qty)} po návratu` : `Naložit ${piecesText(qty)} do auta`;
    return `${hallBack('Celý sklad')}<h2>${g.n}</h2><p class="sv-sub">Máš ${piecesText(have)}. Kus stojí ${kc(getHomePrice(k))}, ${getPriceSay(k)}.</p><div class="sk-buy">${skladBuy(k, load)}${skladBuy(k, load * 3)}<button type="button" data-k="sell-${k}-${sell}" ${sell ? '' : 'disabled'}>Prodat ${sell || ''}<small>${sell ? '+' + kc(sell * getHomePrice(k)) : 'nic nemáš'}</small></button></div>
        ${cars.length ? `<h3 id="sk-cim">Které auto pojede</h3><div class="sk-cars sv-slide" role="radiogroup" aria-labelledby="sk-cim">${cars.map(({ v, why }) => `<button type="button" role="radio" aria-checked="${v === car}" data-k="auto-${v.id}" ${why ? 'disabled' : ''}>${txt(v.model)}<small>${why ? why === 'Je porouchané.' ? 'porouchané' : 'chybí návěs' : v.job ? `jede: ${v.job.dest}` : `uveze ${piecesText(getLoadPieces(v))}`}</small></button>`).join('')}</div>` : ''}
        <h3 id="sk-kam">Kam zboží zavézt</h3><div class="sv-choice" role="radiogroup" aria-labelledby="sk-kam">${goals.map(x => `<button type="button" role="radio" aria-checked="${x === goal}" data-k="goal-${x.key}"><b>${x.city}</b><span class="cislo${x.gain > 0 ? ' plus' : ''}">${gainText(x.gain)}</span><small>${x.demand ? `shání ${piecesText(x.demand.qty)} do dne\u00A0${x.demand.until}, ` : ''}${cs(x.km)} km, ${kc(x.price)} za kus</small></button>`).join('')}</div>
        ${more > SKLAD_GOALS ? `<button type="button" class="sv-more" data-k="all">${sklad.all ? 'Ukázat jen nejlepší' : 'Ukázat všechna města'}</button>` : ''}
        ${have && car ? `<details class="sv-how"><summary data-k="exact">Naložit přesný počet</summary><label class="sk-count">Kolik kusů<input type="number" inputmode="numeric" min="1" max="${goal.qty}" value="${qty}" data-k="count"></label></details>` : ''}
        <div class="sv-keys sk-down"><button type="button" class="sv-main" data-k="send" ${car && have ? '' : 'disabled'}>${say}</button></div>`;
}
function renderSkladFirm(f) {
    const miss = Math.max(0, f.qty - getStock(f.itemType));
    return `${hallBack('Celý sklad')}<h2>${txt(f.company)}</h2><p class="sv-sub">Přijeli si pro ${piecesText(f.qty)} ${GOODS[f.itemType].ceho}. Počkají do dne\u00A0${f.expiresDay}.</p><div class="sv-say">Zaplatí <b class="cislo">${kc(getFirmPay(f))}</b><small>U nás by stejné zboží stálo ${kc(f.qty * getHomePrice(f.itemType))}.</small></div>
        ${miss ? `<div class="sk-buy one">${skladBuy(f.itemType, miss, `Dokoupit ${piecesText(miss)}`)}</div>` : '<div class="sv-keys"><button type="button" class="sv-main" data-k="give">Předat zboží</button></div>'}`;
}
function renderSkladWork(w) { return `${hallBack('Celý sklad')}<h2>${txt(w.who)}</h2><p class="sv-sub">${w.what}</p><div class="sv-bars one"><div>${getRoad(w.hot)}</div></div><p class="sv-sub">Můžeš odejít, ještěrka to dodělá.</p>`; }
// Jak se sklad plnil posledních 30 dní: plocha je zboží, čára kapacita
function renderSkladChart() {
    const h = state.warehouseHistory, n = h && h.stock ? h.stock.length : 0; if (n < 2) return '<p>První čára se tu ukáže zítra.</p>';
    const max = Math.max(1, ...h.capacity, ...h.stock), x = i => (i / (n - 1) * 300).toFixed(1), y = v => (92 - v / max * 84).toFixed(1), line = l => l.map((v, i) => `${x(i)} ${y(v)}`).join('L');
    return `<svg class="sk-chart" viewBox="0 0 300 96" preserveAspectRatio="none" role="img" aria-label="Zboží ve skladu od dne ${h.day[0]} do dne\u00A0${h.day[n - 1]}: od ${h.stock[0]} do ${h.stock[n - 1]} kusů"><path d="M0 92L${line(h.stock)}L300 92Z" fill="var(--s)" opacity=".55"/><path d="M${line(h.stock)}" class="stock"/><path d="M${line(h.capacity)}" class="cap"/></svg><p>Den ${h.day[0]} až ${h.day[n - 1]}. Čárkovaně je, kolik se vejde.</p>`;
}
// Rozšíření: [klíč, ikona, barva, název, co dělá, tlačítka [klíč, text, jde to] nebo text místo nich]
function getSkladMore() {
    const w = state.warehouse, cold = numOr(w.cold_storage, 0), poor = c => state.money < c ? `Chybí ${kc(c - state.money)}` : kc(c), size = 500000 * (w.level || 1), net = state.gasNetwork, canSpread = !!net && net.level > 0 && !!net.hasDiner;
    const list = [['size', 'krabice', '#ffd97a', 'Větší sklad', `Přibude místo na 500 ks${(w.level || 1) < 3 ? ' a další patro regálů' : ''}.`, [['size', poor(size), state.money >= size]]],
        ['cold', 'snih', '#bfe6ff', cold ? 'Lepší chlazení' : 'Chladicí box', cold < 3 ? `Přes noc se zkazí ${getSpoil(cold + 1)}\u00A0% čerstvého místo ${getSpoil(cold)}\u00A0%.` : 'Čerstvé zboží už se nekazí.', cold < 3 ? [['cold', poor(2000000), state.money >= 2000000]] : 'Máš'],
        ['keeper', 'lide', '#ffd0a8', `Skladník ${KEEPER.n}`, hasKeeper() ? `Každé ráno dokoupí, co mu nastavíš. Bere ${kc(OFFICE_WAGE.matous)} týdně.` : `Bude ráno doplňovat zboží i díly pro servis, jen podle tebe. Bere ${kc(OFFICE_WAGE.matous)} týdně.`, hasKeeper() ? [['open-keeper', 'Nastavit', true]] : [['hire', poor(KEEPER.cost), state.money >= KEEPER.cost]]],
        ['racks', 'krabice', '#d3c6ff', 'Rozmístění regálů', 'Co stojí nejblíž rampě, má na směně nejkratší cestu.', [['open-racks', 'Přestavět', true]]]];
    (w.shipCargo || []).forEach((c, i) => { const left = 7 - (state.day - c.storedDay), bad = left < 0; list.push(['ship', 'lod', '#a9d8ff', txt(c.name), bad ? 'Náklad z lodě se zkazil, prodat jde už jen za zlomek ceny.' : `Náklad z lodě. ${left ? `Zbývá ${daysText(left)}, potom ztratí cenu.` : 'Zítra ztratí cenu.'} ${canSpread ? 'Rozvoz do tvých čerpaček zvedne na dva dny příjem o 30 %.' : 'S vlastním motorestem ho půjde i rozvézt.'}`, [[`cargo-${i}`, '+' + kc(getStoredCargoPrice(c)), true], ...(canSpread && !bad ? [[`spread-${i}`, 'Rozvézt', true]] : [])]]); });
    if (hasQuarry() || getGravel() > 0) { const t = getGravel(), day = Math.floor(getQuarryTons()); list.push(['gravel', 'kamen', '#d9cfc0', `Štěrk: ${t.toLocaleString('cs-CZ')} z ${getGravelCapacity().toLocaleString('cs-CZ')} t`, `${day ? `Denně vytěžíš ${day.toLocaleString('cs-CZ')} t. ` : ''}${isGravelStored() ? 'Ukládá se na skládku' : 'Prodává se rovnou z lomu'}, tuna za ${kc(GRAVEL_PRICE)}. ${getQuarryHint()}`, [['stone-sell', t ? '+' + kc(t * GRAVEL_PRICE) : 'Prázdná', t > 0], ['stone-keep', isGravelStored() ? 'Neukládat' : 'Ukládat', true]]]); }
    return list;
}
const skladTools = list => `<div class="sv-list tools">${list.map(([, icon, c, n, say, keys]) => `<div><i class="ikona" style="--c:${c}">${hallIcon(icon)}</i><div><b>${n}</b><p>${say}</p></div>${typeof keys === 'string' ? hallDone(keys) : `<div class="sk-keys">${keys.map(([k, t, ok]) => `<button type="button" data-k="do-${k}" ${ok ? '' : 'disabled'}>${t}</button>`).join('')}</div>`}</div>`).join('')}</div>`;
function renderSkladMore() {
    return `${renderSkladTabs()}<h2>Rozšíření</h2>${skladTools(getSkladMore())}
        <details class="sv-how"><summary data-k="chart">Jak se sklad plnil</summary>${renderSkladChart()}</details>`;
}
function renderWarehouse() {
    if (!state.warehouse.log) prepareWarehouse(); ensureCityPrices(); getDemand(); // ceny a poptávka se připraví i bez otevřené stránky
    if (getActiveTab() !== 'warehouse' || ride.plan) return; const f = getSkladFirm(); if (sklad.firm && !f) { sklad.firm = ''; if (!sklad.work) sklad.place = 'all'; }
    const w = sklad.work, watch = w && sklad.place === w.dock;
    putHallPanel(sklad, watch ? renderSkladWork(w) : sklad.item ? renderSkladItem() : f ? renderSkladFirm(f) : ({ wish: renderSkladWish, more: renderSkladMore, shifts: renderSkladShifts, shelf: renderSkladShelf, keeper: renderSkladKeeper, racks: renderSkladRacks, look: renderForkLook, album: renderSkladAlbum }[sklad.tab] || renderSkladGoods)());
    drawHall(sklad);
}

// --- Klepnutí ---
function openSklad(tab = 'goods', place = 'all') { leaveCount(); Object.assign(sklad, { tab, item: '', firm: '', goal: '', qty: 0, all: false, place }); renderWarehouse(); getHallPanel(sklad).scrollTop = 0; }
function openSkladItem(item, goal = '') {
    Object.assign(sklad, { item, firm: '', goal, qty: 0, all: false, place: SEASON_GOODS[item] ? 'season' : item }); renderWarehouse(); getHallPanel(sklad).scrollTop = 0; const b = getHallKey(sklad, 'back'); if (b) b.focus({ preventScroll: true, focusVisible: false });
}
function openSkladFirm(id) { Object.assign(sklad, { item: '', firm: id, place: 'firm' }); renderWarehouse(); getHallPanel(sklad).scrollTop = 0; const b = getHallKey(sklad, 'back'); if (b) b.focus({ preventScroll: true, focusVisible: false }); }
function clickSklad(k) {
    leaveCount();     const i = k.indexOf('-'), a = i < 0 ? k : k.slice(0, i), x = i < 0 ? '' : k.slice(i + 1);
    if (a === 'tab') return openSklad(x); if (a === 'item') return openSkladItem(x); if (a === 'firm') return openSkladFirm(x);
    if (a === 'tip') { const b = getSkladBest(getSkladCar()); return openSkladItem(b.item, b.key); } if (a === 'wish') { const d = getDemand().find(q => String(q.id) === x); return d && openSkladItem(d.item, 'd:' + d.id); }
    if (a === 'auto') { sklad.car = x; sklad.qty = 0; return renderWarehouse(); } if (a === 'goal') { sklad.goal = x; sklad.qty = 0; return renderWarehouse(); } if (a === 'all') { sklad.all = !sklad.all; return renderWarehouse(); }
    if (a === 'buy' || a === 'sell') { const [item, n] = x.split('-'); (a === 'buy' ? buyCommodity : sellCommodity)(item, Number(n)); const b = document.querySelector(`#sklad-box [data-k^="${a}-${item}"]:not(:disabled)`); if (b && document.activeElement === document.body) b.focus({ preventScroll: true, focusVisible: false }); return; }
    if (a === 'open') return openSklad(x, x === 'shelf' ? 'shelf' : 'all'); if (clickSkladRoom(a, x)) return;
    if (a === 'send') return sendFromSklad(); if (a === 'give') return giveToFirm();
    if (a === 'do') { const [q, n] = x.split('-'); ({ size: upgradeWarehouse, cold: () => { sklad.place = 'fresh_food'; upgradeColdStorage(); }, cargo: () => sellStoredCargo(+n), spread: () => distributeCargo(+n), sort: startMinigame, ride: openRide, pack: () => openRide('pack'), hire: hireKeeper, extra: () => buySkladExtra(n), open: () => openSklad(n), stone: () => n === 'sell' ? sellGravel() : toggleGravelStore() })[q](); renderWarehouse(); }
}
// Jméno ještěrky a kocoura se uloží po dopsání
document.getElementById('sklad-box').addEventListener('change', e => { const k = String(e.target.dataset.k || ''); if (!k.startsWith('name-')) return; state.warehouse.fork[k.slice(5) === 'cat' ? 'cat' : 'name'] = e.target.value = cutName(e.target.value); paintFork(); saveGame(); });
// Přesný počet se bere hned při psaní, panel se kvůli tomu nepřekresluje
document.getElementById('sklad-box').addEventListener('input', e => {
    if (e.target.dataset.k !== 'count') return; const max = Number(e.target.max), n = Math.floor(Number(e.target.value)); sklad.qty = n > 0 ? Math.min(max, n) : 0;
    const b = getHallKey(sklad, 'send'); b.textContent = b.textContent.replace(/[\d\s]+ ks/, ' ' + piecesText(sklad.qty || max));
});
const leaveCount = () => { const e = document.activeElement; if (e && e.matches('#sklad-box input')) e.blur(); };

// Hra zboží odečte a auto pošle hned. Nakládka v hale je k tomu jen obrázek a na nic se nečeká.
function showLoading(work, act) {
    const on = isHallOn(sklad) && !SEASON_GOODS[work.item] && !sklad.work && !!sklad.hall.docks[work.dock].now, before = getStock(work.item); if (on) { sklad.work = { hot: 0, ...work }; sklad.place = work.dock; }
    act(); if (!on) return renderWarehouse(); if (getStock(work.item) === before) { sklad.work = null; sklad.place = 'all'; return renderWarehouse(); }
    const w = sklad.work, h = sklad.hall, live = () => sklad.work === w && sklad.hall === h; sklad.item = ''; sklad.firm = ''; renderWarehouse();
    h.load(work.dock, work.item, work.qty <= 50 ? 1 : work.qty <= 120 ? 2 : 3, { pick() { if (live()) { w.picked = true; fillSklad(); } }, tick(x) { if (live()) { w.hot = x; renderWarehouse(); } },
        done() { if (!live()) return; w.gone = true; w.hot = 1; renderWarehouse(); setTimeout(() => { if (!live()) return; sklad.work = null; if (sklad.place === w.dock) sklad.place = 'all'; renderWarehouse(); }, h.calm || isBaseCalm() ? 0 : SKLAD_STAY); } });
}
function sendFromSklad() {
    const k = sklad.item, car = getSkladCar(), goal = car && getSkladGoals(k, car).find(x => x.key === sklad.goal); if (!goal || !getStock(k)) return; const qty = sklad.qty ? Math.min(sklad.qty, goal.qty) : goal.qty, act = () => dispatchCustomCommodity(car.id, k, goal.city, qty, goal.demand && goal.demand.id);
    sklad.car = car.id; if (car.job) { act(); return renderWarehouse(); }
    showLoading({ dock: 'mine', item: k, qty, car: getSkladModel(car), who: `Nakládá se ${car.model}`, label: car.model, what: `${piecesText(qty)} ${GOODS[k].ceho}, pojede do města ${goal.city}.` }, act);
}
function giveToFirm() {
    const f = getSkladFirm(); if (!f) return; const pay = getFirmPay(f);
    showLoading({ dock: 'firm', item: f.itemType, qty: f.qty, car: getFirmModel(f), who: `Nakládá se ${f.company}`, label: f.company, what: `${piecesText(f.qty)} ${GOODS[f.itemType].ceho}. Zaplaceno ${kc(pay)}.` }, () => fulfillB2BContract(getSkladFirms().indexOf(f)));
}

// --- Stránky navíc: police, skladník, směny, ještěrka, album a regály. Pravidla jsou v sklad-provoz.js. ---
const SKLAD_BACK = { shelf: 'goods', keeper: 'more', racks: 'more', look: 'shifts', album: 'shifts' };
const skladPicks = (key, list, on, say) => `<div class="sk-cars sv-slide" role="radiogroup" aria-label="${say}">${list.map(([v, t]) => `<button type="button" role="radio" aria-checked="${v === on}" data-k="${key}-${v}">${t}</button>`).join('')}</div>`;
function renderSkladShelf() {
    const n = Math.floor(getShelf()), room = getShelfRoom(), full = SHELF.max - n, key = q => { const cost = getShelfCost(q), no = q < 1 ? '' : room < q ? 'nevejde se' : state.money < cost ? 'málo peněz' : ''; return `<button type="button" data-k="shelf-${q}" ${no || q < 1 ? 'disabled' : ''}>${q < 1 ? 'Plná police' : `Koupit ${q}`}<small>${q < 1 ? 'víc se nevejde' : no || kc(cost)}</small></button>`; }, cheap = numOr(getSkladDay().cheap, 0);
    return `${hallBack('Celý sklad')}<h2>Díly pro servis</h2><p class="sv-sub">Na polici je ${n} z ${SHELF.max} ks.</p><div class="sk-bar"><i style="width:${n / SHELF.max * 100}%;background:${SHELF_LOOK.bar}"></i></div>
        <div class="sv-say">Když je na polici dílů dost, oprava v servisu si je vezme a ty za ně nic neplatíš.<small>Kus stojí ${kc(getHomePrice('parts'))} a nahradí díly za ${kc(SHELF.unit)}. Když je police prázdná, platíš díly u opravy jako vždycky.${cheap ? ` Dnes máš ještě ${cheap} ks o desetinu levněji.` : ''}</small></div>
        <div class="sk-buy">${[...new Set([Math.min(25, full), Math.min(100, full), full])].map(key).join('')}</div>`;
}
function renderSkladKeeper() {
    const min = state.warehouse.keeper.min, row = (k, n, list) => `<h3>${n}</h3>${skladPicks('min-' + k, list.map(v => [String(v), v ? `${v} ks` : 'Nehlídat']), String(numOr(min[k], 0)), n)}`;
    return `${hallBack('Rozšíření')}<div class="sv-face"><img src="${KEEPER.img}" alt=""><div><h2>${KEEPER.n}</h2><p class="sv-sub">skladník</p></div></div><div class="sv-say">„Řekni mi, kolik toho má vždycky být. Ráno to dorovnám.“<small>Za den utratí nejvýš desetinu peněz na účtu. Co má „Nehlídat“, to nekupuje.</small></div>
        ${row('shelf', 'Díly pro servis', KEEPER.steps.shelf)}${getSkladKinds().map(k => row(k, GOODS[k].n, KEEPER.steps.goods)).join('')}`;
}
function renderSkladShifts() {
    const w = state.warehouse, p = getSkladPlan(), t = getSkladDay(), next = STAMPS.find(x => w.stamps < x[0]), played = !!state.minigamePlayedToday, poor = c => state.money < c ? `Chybí ${kc(c - state.money)}` : kc(c), ex = SKLAD_EXTRAS, sp = getSpecial();
    const buy = (k, icon, c, say, done) => [k, icon, c, ex[k].n, say, hasExtra(k) ? done : [['extra-' + k, poor(ex[k].cost), state.money >= ex[k].cost]]];
    return `${renderSkladTabs()}<h2>${p.day.n}</h2><p class="sv-sub">${p.day.say}</p>${sp ? `<div class="sv-say">Dorazilo: <b>${sp.n}</b><small>${sp.say} Čeká na směně ${SHIFT_INFO[sp.shift].n}.</small></div>` : ''}
        ${skladTools([['ride', 'jesterka', '#ffe08a', 'Směna na ještěrce', `${played ? 'Dnešní odměnu už máš, jízda je pro radost a razítka.' : `První směna zvedne odměny o ${pct(MINIGAME_BUFF)} na celý den.`}`, [['ride', 'Jet', true]]],
            ['pack', 'auto', '#ffd97a', 'Ložení auta', t.packed ? 'Dnes už je naloženo, zkusit to jde pořád.' : `Rozmísti palety v autě. Odměna až ${kc(PACK_WORTH)}, jednou za den.`, [['pack', 'Ložit', true]]],
            ['sort', 'krabice', '#ffc4d8', 'Třídění zásilek', `Krátká hra u balicího stolu. Výhra zvedne odměny o ${pct(MINIGAME_BUFF)} na celý den.`, played ? 'Zítra zase' : [['sort', 'Hrát', true]]]])}
        <h3>Razítka: ${w.stamps}</h3><p class="sv-sub">${next ? `Až jich bude ${next[0]}: ${next[1].charAt(0).toLowerCase() + next[1].slice(1)}.` : 'Máš úplně všechno, co se za ně dá získat.'}</p>
        ${next ? `<div class="sk-bar" role="img" aria-label="${w.stamps} z ${next[0]} razítek"><i style="width:${w.stamps / next[0] * 100}%;background:#e0a62c"></i></div>` : ''}
        ${skladTools([['look', 'barva', '#d2f0b0', 'Vzhled ještěrky', hasStamp(0) ? 'Barva a jméno na boku.' : `Barvu si vybereš od ${STAMPS[0][0]} razítek.`, hasStamp(0) ? [['open-look', 'Upravit', true]] : [['none', `${w.stamps} z ${STAMPS[0][0]}`, false]]],
            buy('elektro', 'jesterka', '#bfe6ff', ex.elektro.say, 'Máš'), buy('pelisek', 'kocour', '#ffd0a8', hasExtra('pelisek') ? `Spí v něm ${txt(getCat())}.` : ex.pelisek.say, [['open-look', 'Pojmenovat', true]]), buy('nastenka', 'misto', '#d3c6ff', hasExtra('nastenka') ? `Máš ${w.album.length} z ${SPECIALS.length}.` : ex.nastenka.say + '.', [['open-album', 'Podívat se', true]])])}`;
}
function renderForkLook() {
    const f = state.warehouse.fork, name = (k, label, v) => `<label class="sk-count sk-name">${label}<input type="text" maxlength="12" value="${txt(v)}" data-k="name-${k}" autocomplete="off"></label>`;
    return `${hallBack('Směny')}<h2>Vzhled ještěrky</h2>${hasStamp(0) ? `<h3>Barva</h3><div class="sk-colors" role="radiogroup" aria-label="Barva ještěrky">${FORK_COLORS.map(([c, n], i) => isForkColor(i) ? `<button type="button" role="radio" aria-checked="${f.color === i}" aria-label="${n}" title="${n}" data-k="fork-${i}" style="--c:${c}"></button>` : '').join('')}</div>` : ''}${hasStamp(4) ? '' : `<p class="sv-sub">Zlatá přijde s ${STAMPS[4][0]} razítky.</p>`}
        ${hasStamp(1) ? name('fork', 'Jméno na boku', f.name) : `<p class="sv-sub">Jméno na bok napíšeš od ${STAMPS[1][0]} razítek.</p>`}${hasExtra('pelisek') ? name('cat', 'Jméno kocoura', f.cat) : ''}`;
}
function renderSkladAlbum() { const a = state.warehouse.album; return `${hallBack('Směny')}<h2>Nástěnka</h2><p class="sv-sub">Zvláštní náklad dorazí jednou za tři dny. Máš ${a.length} z ${SPECIALS.length}.</p><div class="sk-album">${SPECIALS.map(s => a.includes(s.id) ? `<div><b>${s.n}</b><p>${s.thanks}</p></div>` : '<div class="no"><b>?</b><p>Ještě nedorazilo.</p></div>').join('')}</div>`; }
function renderSkladRacks() { const r = state.warehouse.racks; return `${hallBack('Rozšíření')}<h2>Rozmístění regálů</h2><p class="sv-sub">Vyber, co bude nejblíž rampě. Na penězích ani na zásobách to nic nemění.</p>${skladPicks('rack', RACK_GOODS.map(k => [k, GOODS[k].n]), r[2], 'Co stojí nejblíž rampě')}<p class="sv-sub">Teď zleva: ${r.map(k => GOODS[k].n).join(', ')}. Čerstvé zůstává u chlazení.</p>`; }
function clickSkladRoom(a, x) { // vrátí ano, když tlačítko patřilo sem
    if (a === 'shelf') buyShelf(+x); else if (a === 'min') { const i = x.lastIndexOf('-'); setKeeper(x.slice(0, i), +x.slice(i + 1)); } else if (a === 'fork') { if (isForkColor(+x)) { state.warehouse.fork.color = +x; paintFork(); saveGame(); } } else if (a === 'rack') putRackNear(x); else return false; renderWarehouse(); return true;
}

// ------------------------------------------------------------
// HALA VE 3D
// ------------------------------------------------------------
const RACK_ALL = Object.keys(SKLAD_RACKS); // čtyři stálé regály, které umí hala sama
// K hale se přidá sezónní regál, police, skladník a směny. Ven se to tváří jako jedna hala.
function buildSklad(T, host, o) {
    const kit = {}; let last = 0; const move = dt => { kit.goods.update(dt); kit.shifts.update(dt); };
    const hall = createSklad3d(T, host, { ...o, onFrame: () => { if (kit.shifts) { const t = performance.now(), dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016); last = t; if (!o.calm) move(dt); } o.onFrame(); } });
    const fork = hall.scene.children.find(g => g.isGroup && g.position.x === hall.fork.x && g.position.z === hall.fork.z && g.rotation.y === hall.fork.a), body = []; if (fork) fork.children.filter(g => g.isGroup).forEach(g => g.children.forEach(m => { if (m.isMesh && !m.isSkinnedMesh && m.geometry.attributes.color) body.push(m); }));
    kit.goods = createSkladZbozi(T, hall, o); kit.shifts = createSkladSmeny(T, hall, kit.goods);
    const all = Object.assign(Object.create(hall), { goods: kit.goods, shifts: kit.shifts, body, yellow: null, sign: null, forkGroup: fork, T,
        frame(sec = 0) { hall.frame(sec); for (let i = 0; i < sec * 30; i++) move(1 / 30); hall.frame(0); },
        dispose() { if (all.sign) all.sign.forEach(m => { m.material.map.dispose(); m.material.dispose(); m.geometry.dispose(); }); kit.shifts.dispose(); kit.goods.dispose(); hall.dispose(); } });
    paintFork(all); return all;
}
// Vlastní barva a jméno na boku ještěrky (razítka)
function paintFork(h = sklad.hall) {
    if (!h || !h.body) return; const T = h.T, f = state.warehouse.fork || { color: 0, name: '' }, from = new T.Color(FORK_COLORS[0][0]), to = new T.Color(FORK_COLORS[isForkColor(f.color) ? f.color : 0][0]);
    if (!h.yellow) h.yellow = h.body.map(m => { const c = m.geometry.attributes.color.array, l = []; for (let i = 0; i < c.length; i += 3) if (Math.abs(c[i] - from.r) + Math.abs(c[i + 1] - from.g) + Math.abs(c[i + 2] - from.b) < 0.01) l.push(i); return l; });
    h.body.forEach((m, j) => { const a = m.geometry.attributes.color; h.yellow[j].forEach(i => { a.array[i] = to.r; a.array[i + 1] = to.g; a.array[i + 2] = to.b; }); a.needsUpdate = true; });
    const name = hasStamp(1) ? f.name : ''; if (h.sign) { h.sign.forEach(m => { h.forkGroup.remove(m); m.material.map.dispose(); m.material.dispose(); m.geometry.dispose(); }); h.sign = null; }
    if (name && h.forkGroup) h.sign = [-1, 1].map(s => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 512; c.height = 112; x.fillStyle = '#1c2f63'; x.font = '700 84px Cedule, Barlow, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(name, 256, 60, 490); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(new T.PlaneGeometry(1.1, 0.24), new T.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false })); m.position.set(s * 0.535, 0.6, -0.35); m.rotation.y = s * Math.PI / 2; h.forkGroup.add(m); return m; });
    h.look(sklad.place);
}
const getSkladModel = v => ({ id: 'a' + v.id, v: { type: v.type, model: v.model, color: v.color, trailer: v.trailer ? String(v.trailer.n || '') : '' }, sign: v.type === 'van' ? 'JIRSTAN' : 'JIRSTAN LOGISTICS' });
const getFirmModel = f => { const [bg, fg] = SKLAD_FIRMS[f.company] || ['#5b7fb8', '#ffffff']; return { id: 'f' + f.id, v: { type: 'van', model: 'VW Crafter 35' }, sign: f.company, bg, fg }; };
// U rampy 1 stojí vybrané auto, když je doma, u rampy 2 firma, která si přijela
function getSkladDocks() {
    const w = sklad.work, car = getSkladCar(), firm = getSkladFirm() || getSkladFirms()[0], dock = d => w && w.dock === d ? { busy: true, model: w.gone ? null : w.car } : null;
    return { mine: dock('mine') || { car, model: car && !car.job ? getSkladModel(car) : null }, firm: dock('firm') || { firm, model: firm ? getFirmModel(firm) : null } };
}
function fillSklad(now) {
    if (!isHallOn(sklad) || ride.plan) return; const w = sklad.work, d = getSkladDocks(), stock = Object.fromEntries(goodsKeys.map(k => [k, getStock(k) + (w && !w.picked && w.item === k ? w.qty : 0)])); // zboží zmizí z regálu, až ho ještěrka odveze
    const kind = getSeasonRack(), third = getWarehouseCapacity() / 3, now9 = getStock(kind); sklad.hall.goods.season(kind, now9 ? Math.max(1, Math.round(Math.min(1, now9 / third) * 9)) : 0, now); sklad.hall.goods.shelf(getShelf() / SHELF.max, now); sklad.hall.goods.keeper(hasKeeper());
    sklad.hall.stock(stock, getWarehouseCapacity(), { level: state.warehouse.level, cold: state.warehouse.cold_storage, now }); sklad.hall.park('mine', d.mine.model, now); sklad.hall.park('firm', d.firm.model, now); sklad.hall.ship((state.warehouse.shipCargo || []).length > 0);
}
function getSkladTags() {
    const list = [], add = (...a) => list.push(hallTag(...a)), h = sklad.hall, w = sklad.work, d = getSkladDocks(), all = sklad.place === 'all', bar = () => `<small>nakládá se</small><i style="--p:${Math.round(w.hot * 100)}%"></i>`;
    if (all) {
        RACK_ALL.forEach(k => add(k, [0, h.levels * 1.72 * 0.7, 0.6], SKLAD_LOOK[k].icon, piecesText(getStock(k)), () => openSkladItem(k), { c: SKLAD_LOOK[k].c }));
        const s = getSeasonRack(); add('', h.goods.spot('season'), SKLAD_LOOK[s].icon, `${piecesText(getStock(s))}<small>${GOODS[s].n}</small>`, () => openSkladItem(s), { c: SKLAD_LOOK[s].c });
        add('', h.goods.spot('shelf'), SHELF_LOOK.icon, `${piecesText(Math.floor(getShelf()))}<small>pro servis</small>`, () => openSklad('shelf', 'shelf'), { c: SHELF_LOOK.c });
        if (hasKeeper()) add('', h.goods.spot('man'), 'lide', KEEPER.n, () => openSklad('keeper'), { img: KEEPER.img });
        if ((state.warehouse.shipCargo || []).length) add('ship', [0, 2.9, 0], 'lod', 'Z lodě<small>k prodeji</small>', () => openSklad('more', 'ship'), { c: '#a9d8ff' });
        if (!sklad.phone && !w) add('fork', [0, 2.5, 0], 'jesterka', 'Svézt se', () => openRide(), { c: '#ffe08a' });
        const n = getDemand().length + getSkladFirms().length; if (n) add('boss', [0, 2.1, 0], 'misto', `Zájemci<small>${n === 1 ? 'čeká jeden' : `čeká jich ${n}`}</small>`, () => openSklad('wish'), { c: '#ffc4d8' });
    }
    if ((all || sklad.place === 'mine') && h.docks.mine.now && (d.mine.model || d.mine.busy)) { const c = d.mine.car, y = (d.mine.busy ? w.car : d.mine.model).v.type === 'van' ? 2.9 : 4.2; add('mine', [sklad.phone ? -2 : 0, y, 0], d.mine.busy ? 'krabice' : 'auto', d.mine.busy ? `${txt(w.label)}${w.gone ? '<small>odjíždí</small>' : bar()}` : `${txt(c.model)}<small>uveze ${piecesText(getLoadPieces(c))}</small>`, all ? () => { if (d.mine.busy) { sklad.place = 'mine'; return renderWarehouse(); } const b = getSkladBest(c); openSkladItem(b.item, b.key); } : null, { c: '#ffe08a', far: 120 }); }
    if ((all || sklad.place === 'firm') && h.docks.firm.now && (d.firm.model || d.firm.busy)) { const f = d.firm.firm; add('firm', [0, 2.9, 0], d.firm.busy ? 'krabice' : SKLAD_LOOK[f.itemType].icon, d.firm.busy ? `${txt(w.label)}${w.gone ? '<small>odjíždí</small>' : bar()}` : `${txt(f.company)}<small>chce ${piecesText(f.qty)} ${GOODS[f.itemType].ceho}</small>`, all ? () => { if (d.firm.busy) { sklad.place = 'firm'; return renderWarehouse(); } openSkladFirm(f.id); } : null, { c: '#d2f0b0', far: 120 }); }
    if (SEASON_GOODS[sklad.item] && sklad.place === 'season') add('', h.goods.spot('season'), 'krabice', `1 paleta<small>asi ${cs(Math.round(getWarehouseCapacity() / 27))} ks</small>`, null, { c: '#ffe08a' });
    if (sklad.item && sklad.place === sklad.item && RACK_ALL.includes(sklad.item)) {
        add(sklad.item, [-1.4, 1.9, 1], 'krabice', `1 paleta<small>asi ${cs(Math.round(getWarehouseCapacity() / 3 / (4 * h.levels)))} ks</small>`, null, { c: '#ffe08a' });
        if (sklad.item === 'fresh_food' && getSpoil()) add('fresh_food', [1.5, 4.6, 1], 'snih', `Přes noc se zkazí ${getSpoil()} %`, () => openSklad('more', 'fresh_food'), { c: '#bfe6ff' });
    }
    return list;
}
