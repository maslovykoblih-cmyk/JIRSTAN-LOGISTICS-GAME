// ============================================================
// VELKOSKLAD JIRSTAN
// Vzadu hala s regály a dvěma rampami, vpředu panel: Zboží, Kdo co chce, Rozšíření. Všechno jde udělat i z panelu, 3D není podmínka.
// Pravidla jsou dál ve warehouse.js, trade.js a quarry.js, halu kreslí sklad3d.js a co je společné s ostatními halami, je v hala.js. Předloha podklady/sklad.html.
// ============================================================

// Jak které zboží vypadá: icon = ikona, c = barva kolečka, bar = barva v pruhu zaplnění
const SKLAD_LOOK = { food: { icon: 'obili', c: '#ffd97a', bar: '#e0a62c' }, parts: { icon: 'ocel', c: '#bcd2f5', bar: '#5b7fb8' }, electronics: { icon: 'cip', c: '#d3c6ff', bar: '#7a5cd6' }, fresh_food: { icon: 'jablko', c: '#bdeed6', bar: '#2f9e5a' } };
const SKLAD_FIRMS = { FRESHFLOW: ['#7cc242', '#10321a'], NEXUS: ['#7a5cd6', '#ffffff'], GLOBEX: ['#1f7fc4', '#ffffff'], 'META-LOG': ['#23283a', '#ffd166'], 'ECO-TRANS': ['#2f9e8a', '#ffffff'] };
const SKLAD_GOALS = 4, SKLAD_STAY = 3800; // kolik měst je vidět hned a jak dlouho se kamera dívá na odjezd auta
// item = otevřené zboží, firm = otevřená firma, car = vybrané auto, goal = vybrané město (d:poptávka nebo c:město), qty = ručně zadaný počet, all = všechna města, work = co se zrovna nakládá
const sklad = addHall('warehouse', {
    box: 'sklad-box', key: 'jirstan_sklad', wait: 'Otevírám sklad…', tab: 'goods', item: '', firm: '', car: '', goal: '', qty: 0, all: false, work: null, typing: true,
    render: () => renderWarehouse(), click: clickSklad, back: () => { if (sklad.item || sklad.firm || sklad.place !== 'all') openSklad(sklad.tab); }, labels: () => getSkladTags(), fill: fillSklad,
    build: (T, host, o) => createSklad3d(T, host, { ...o, calm: sklad.still = o.calm && !ride.on }), sign: () => sklad.place + (sklad.hall ? !!sklad.hall.docks.mine.now + '' + !!sklad.hall.docks.firm.now : ''),
    busy: () => ride.on, paint: () => paintRide(), pickMore: n => { if (n === 'fork') openRide(); }, failed: () => { closeRide(); notify('SKLAD', 'Tohle zařízení 3D neumí, na ještěrce se tu svézt nejde.', 'info'); },
    leave: () => { if (ride.on) closeRide(); if (sklad.work) { sklad.work = null; sklad.place = 'all'; dropHall(sklad); } } // auto už dávno jede, příště hala začne v pořádku
});

// --- Co, kam a čím ---
const goodsKeys = Object.keys(GOODS), piecesText = n => `${Math.round(n).toLocaleString('cs-CZ')} ks`;
const getStock = k => numOr(state.warehouse.stock[k], 0), getSkladRoom = () => Math.max(0, getWarehouseCapacity() - getStockTotal());
function getPriceSay(k) { const x = getHomePrice(k) / COMMODITY_BASE[k]; return x < 0.95 ? 'dnes levně' : x > 1.08 ? 'dnes draze' : 'obvyklá cena'; }
const getSpoil = (cold = numOr(state.warehouse.cold_storage, 0)) => Math.max(0, 30 - 10 * cold);
function getSkladCar() { const c = getTradeCars().find(x => !x.why && String(x.v.id) === String(sklad.car)); return c ? c.v : getTradeCar(); }
// Města pro jedno zboží: nejdřív ta, která ho shánějí, potom nejlepší podle zisku za čas cesty. Zisk je navíc proti tomu, co zboží stojí u nás.
function getSkladGoals(item, car, all = true) {
    ensureCityPrices(); const type = car || { type: 'van', model: '' }, load = getLoadPieces(type), have = getStock(item), home = getHomePrice(item);
    const row = (key, city, demand) => { const max = Math.min(load, demand ? demand.qty : Infinity), qty = Math.min(max, have || max), pay = getTradePay(type, item, city, qty, demand); return { key, city, demand, qty, pay, gain: pay - home * qty, price: demand ? demand.price : state.cityPrices[city][item], km: getRouteKm('Zájezd', city) }; };
    const wish = getDemand().filter(d => d.item === item && d.qty > 0), rate = c => (getTradePay(type, item, c, load) - home * load) / (getRouteKm('Zájezd', c) + 60), rest = getTradeCities().filter(c => !wish.some(d => d.city === c)).map(c => [c, rate(c)]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
    return [...wish.map(d => row('d:' + d.id, d.city, d)), ...(all ? rest : rest.slice(0, Math.max(1, SKLAD_GOALS - wish.length))).map(c => row('c:' + c, c))];
}
function getSkladBest(car) { return goodsKeys.map(item => ({ item, ...getSkladGoals(item, car, false).sort((a, b) => b.gain - a.gain)[0] })).sort((a, b) => b.gain - a.gain)[0]; }
function getSkladFirms() { return (state.warehouse.b2bContracts || []).filter(c => c.expiresDay >= state.day); }
const getFirmPay = c => Math.floor(c.qty * (state.marketPrices[c.itemType] || 0) * c.multiplier);
function getSkladFirm() { return getSkladFirms().find(c => String(c.id) === String(sklad.firm)) || null; }

// --- Panel ---
const skladRow = (k, icon, c, name, say, num, plus) => `<button type="button" class="sv-row" data-k="${k}" style="--c:${c}">${hallIcon(icon)}<span><b>${name}</b><small>${say}</small></span><span class="cislo${plus ? ' plus' : ''}">${num}</span></button>`;
const gainText = n => (n > 0 ? '+' : n < 0 ? '−' : '') + kc(Math.abs(n));
function skladBuy(k, n, text) { const cost = n * getHomePrice(k), no = getSkladRoom() < n ? 'nevejde se' : state.money < cost ? 'málo peněz' : ''; return `<button type="button" data-k="buy-${k}-${n}" ${no || n < 1 ? 'disabled' : ''}>${text || `Koupit ${n}`}<small>${no || kc(cost)}</small></button>`; }
function renderSkladTabs() { return renderHallTabs(sklad, [['goods', 'Zboží'], ['wish', 'Kdo co chce'], ['more', 'Rozšíření']]); }
function renderSkladGoods() {
    const car = getSkladCar(), best = getSkladBest(car), total = getStockTotal(), cap = getWarehouseCapacity(), pen = state.warehouse.penalty, tidy = pen && state.day <= pen.endDay, start = getStartStep() === START_STEPS.findIndex(x => x.b === 'Do skladu')
    return `${renderSkladTabs()}<h2>${Math.round(total).toLocaleString('cs-CZ')} z ${piecesText(cap)}</h2>
        <div class="sk-bar" role="img" aria-label="Sklad je plný na ${Math.round(total / cap * 100)} %">${goodsKeys.map(k => `<i style="width:${Math.min(100, getStock(k) / cap * 100)}%;background:${SKLAD_LOOK[k].bar}"></i>`).join('')}</div>${tidy ? `<p class="sv-sub">Uklízí se, do dne\u00A0${pen.endDay} se vejde o ${pct(STORAGE_PENALTY)} míň.</p>` : ''}
        <div class="sv-rows">${goodsKeys.map(k => skladRow('item-' + k, SKLAD_LOOK[k].icon, SKLAD_LOOK[k].c, GOODS[k].n, `${kc(getHomePrice(k))} za kus, ${getPriceSay(k)}`, piecesText(getStock(k)))).join('')}</div>
        ${car ? `<button type="button" class="sv-say sk-tip" data-k="tip">${start ? 'Pošli první zboží a dostaneš odměnu. ' : ''}Nejvíc teď vynese odvézt ${GOODS[best.item].koho} do města ${best.city}.<small>${txt(car.model)} odveze ${piecesText(best.qty)} a vynese navíc <b>${kc(best.gain)}</b>.</small></button>` : '<div class="sv-say">Žádné auto teď nemůže vyjet.<small>Podívej se, jestli není v servisu nebo bez návěsu.</small></div>'}`;
}
function renderSkladWish() {
    const car = getSkladCar(), firms = getSkladFirms(), wish = getDemand().filter(d => d.qty > 0), gain = d => getSkladGoals(d.item, car).find(g => g.demand === d).gain;
    const home = state.cityPrices['Zájezd'], top = c => Math.max(...goodsKeys.map(k => state.cityPrices[c][k] / home[k]));
    return `${renderSkladTabs()}<h2>Kdo co chce</h2><div class="sv-rows">${firms.map(f => skladRow('firm-' + f.id, 'auto', SKLAD_LOOK[f.itemType].c, txt(f.company), `stojí u rampy, chce ${piecesText(f.qty)} ${GOODS[f.itemType].ceho}`, gainText(getFirmPay(f) - f.qty * getHomePrice(f.itemType)), true)).join('')}${wish.map(d => skladRow('wish-' + d.id, SKLAD_LOOK[d.item].icon, SKLAD_LOOK[d.item].c, d.city, `${piecesText(d.qty)} ${GOODS[d.item].ceho}, do dne\u00A0${d.until}`, car ? gainText(gain(d)) : `${kc(d.price)} za kus`, true)).join('')}</div>
        <p class="sv-sub">${!firms.length && !wish.length ? 'Teď nikdo nic neshání. Zítra se někdo ozve.' : car ? `Kolik to vynese navíc, je spočítané s autem ${txt(car.model)}.` : 'Teď nemá co jet. Až bude auto v pořádku, uvidíš i zisk.'}</p>
        <details class="sv-how"><summary data-k="prices">Ceny ve všech městech</summary><p>Za kus v Kč. Zeleně je aspoň o 15 % víc než u nás.</p><div class="sk-prices"><table><thead><tr><th scope="col">Město</th>${goodsKeys.map(k => `<th scope="col" aria-label="${GOODS[k].n}" title="${GOODS[k].n}" style="--c:${SKLAD_LOOK[k].c}">${hallIcon(SKLAD_LOOK[k].icon)}</th>`).join('')}</tr></thead><tbody>${['Zájezd', ...getTradeCities().sort((a, b) => top(b) - top(a))].map(c => `<tr><th scope="row">${c === 'Zájezd' ? 'U nás' : c}</th>${goodsKeys.map(k => { const q = state.cityPrices[c][k]; return `<td class="${q / home[k] >= 1.15 ? 'plus' : ''}">${q.toLocaleString('cs-CZ')}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div></details>`;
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
    const w = state.warehouse, cold = numOr(w.cold_storage, 0), poor = c => state.money < c ? `Chybí ${kc(c - state.money)}` : kc(c), size = 500000 * (w.level || 1), net = state.gasNetwork, canSpread = !!net && net.level > 0 && !!net.hasDiner, played = !!state.minigamePlayedToday;
    const list = [['size', 'krabice', '#ffd97a', 'Větší sklad', `Přibude místo na 500 ks${(w.level || 1) < 3 ? ' a další patro regálů' : ''}.`, [['size', poor(size), state.money >= size]]],
        ['cold', 'snih', '#bfe6ff', cold ? 'Lepší chlazení' : 'Chladicí box', cold < 3 ? `Přes noc se zkazí ${getSpoil(cold + 1)}\u00A0% čerstvého místo ${getSpoil(cold)}\u00A0%.` : 'Čerstvé zboží už se nekazí.', cold < 3 ? [['cold', poor(2000000), state.money >= 2000000]] : 'Máš']];
    (w.shipCargo || []).forEach((c, i) => { const left = 7 - (state.day - c.storedDay), bad = left < 0; list.push(['ship', 'lod', '#a9d8ff', txt(c.name), bad ? 'Náklad z lodě se zkazil, prodat jde už jen za zlomek ceny.' : `Náklad z lodě. ${left ? `Zbývá ${daysText(left)}, potom ztratí cenu.` : 'Zítra ztratí cenu.'} ${canSpread ? 'Rozvoz do tvých čerpaček zvedne na dva dny příjem o 30 %.' : 'S vlastním motorestem ho půjde i rozvézt.'}`, [[`cargo-${i}`, '+' + kc(getStoredCargoPrice(c)), true], ...(canSpread && !bad ? [[`spread-${i}`, 'Rozvézt', true]] : [])]]); });
    list.push(['sort', 'krabice', '#ffc4d8', 'Třídění zásilek', `Krátká hra u balicího stolu. Výhra zvedne odměny o ${pct(MINIGAME_BUFF)} na celý den.`, played ? 'Zítra zase' : [['sort', 'Hrát', true]]],
        ['ride', 'jesterka', '#ffe08a', 'Směna na ještěrce', played ? 'Dnešní odměnu už máš, jízda je pro radost.' : 'Vylož dodávku a nalož naše auto. Odměna je stejná jako za třídění, jednou za den.', [['ride', 'Jet', true]]]);
    if (hasQuarry() || getGravel() > 0) { const t = getGravel(), day = Math.floor(getQuarryTons()); list.push(['gravel', 'kamen', '#d9cfc0', `Štěrk: ${t.toLocaleString('cs-CZ')} z ${getGravelCapacity().toLocaleString('cs-CZ')} t`, `${day ? `Denně vytěžíš ${day.toLocaleString('cs-CZ')} t. ` : ''}${isGravelStored() ? 'Ukládá se na skládku' : 'Prodává se rovnou z lomu'}, tuna za ${kc(GRAVEL_PRICE)}. ${getQuarryHint()}`, [['stone-sell', t ? '+' + kc(t * GRAVEL_PRICE) : 'Prázdná', t > 0], ['stone-keep', isGravelStored() ? 'Neukládat' : 'Ukládat', true]]]); }
    return list;
}
function renderSkladMore() {
    return `${renderSkladTabs()}<h2>Rozšíření</h2><div class="sv-list tools">${getSkladMore().map(([, icon, c, n, say, keys]) => `<div><i class="ikona" style="--c:${c}">${hallIcon(icon)}</i><div><b>${n}</b><p>${say}</p></div>${typeof keys === 'string' ? hallDone(keys) : `<div class="sk-keys">${keys.map(([k, t, ok]) => `<button type="button" data-k="do-${k}" ${ok ? '' : 'disabled'}>${t}</button>`).join('')}</div>`}</div>`).join('')}</div>
        <details class="sv-how"><summary data-k="chart">Jak se sklad plnil</summary>${renderSkladChart()}</details>`;
}
function renderWarehouse() {
    ensureCityPrices(); getDemand(); // ceny a poptávka se připraví i bez otevřené stránky
    if (getActiveTab() !== 'warehouse' || ride.plan) return; const f = getSkladFirm(); if (sklad.firm && !f) { sklad.firm = ''; if (!sklad.work) sklad.place = 'all'; }
    const w = sklad.work, watch = w && sklad.place === w.dock;
    putHallPanel(sklad, watch ? renderSkladWork(w) : sklad.item ? renderSkladItem() : f ? renderSkladFirm(f) : ({ wish: renderSkladWish, more: renderSkladMore }[sklad.tab] || renderSkladGoods)());
    drawHall(sklad);
}

// --- Klepnutí ---
function openSklad(tab = 'goods', place = 'all') { leaveCount(); Object.assign(sklad, { tab, item: '', firm: '', goal: '', qty: 0, all: false, place }); renderWarehouse(); getHallPanel(sklad).scrollTop = 0; }
function openSkladItem(item, goal = '') {
    Object.assign(sklad, { item, firm: '', goal, qty: 0, all: false, place: item }); renderWarehouse(); getHallPanel(sklad).scrollTop = 0; const b = getHallKey(sklad, 'back'); if (b) b.focus({ preventScroll: true, focusVisible: false });
}
function openSkladFirm(id) { Object.assign(sklad, { item: '', firm: id, place: 'firm' }); renderWarehouse(); getHallPanel(sklad).scrollTop = 0; const b = getHallKey(sklad, 'back'); if (b) b.focus({ preventScroll: true, focusVisible: false }); }
function clickSklad(k) {
    leaveCount();     const i = k.indexOf('-'), a = i < 0 ? k : k.slice(0, i), x = i < 0 ? '' : k.slice(i + 1);
    if (a === 'tab') return openSklad(x); if (a === 'item') return openSkladItem(x); if (a === 'firm') return openSkladFirm(x);
    if (a === 'tip') { const b = getSkladBest(getSkladCar()); return openSkladItem(b.item, b.key); } if (a === 'wish') { const d = getDemand().find(q => String(q.id) === x); return d && openSkladItem(d.item, 'd:' + d.id); }
    if (a === 'auto') { sklad.car = x; sklad.qty = 0; return renderWarehouse(); } if (a === 'goal') { sklad.goal = x; sklad.qty = 0; return renderWarehouse(); } if (a === 'all') { sklad.all = !sklad.all; return renderWarehouse(); }
    if (a === 'buy' || a === 'sell') { const [item, n] = x.split('-'); (a === 'buy' ? buyCommodity : sellCommodity)(item, Number(n)); const b = document.querySelector(`#sklad-box [data-k^="${a}-${item}"]:not(:disabled)`); if (b && document.activeElement === document.body) b.focus({ preventScroll: true, focusVisible: false }); return; }
    if (a === 'send') return sendFromSklad(); if (a === 'give') return giveToFirm();
    if (a === 'do') { const [q, n] = x.split('-'); ({ size: upgradeWarehouse, cold: () => { sklad.place = 'fresh_food'; upgradeColdStorage(); }, cargo: () => sellStoredCargo(+n), spread: () => distributeCargo(+n), sort: startMinigame, ride: openRide, stone: () => n === 'sell' ? sellGravel() : toggleGravelStore() })[q](); renderWarehouse(); }
}
// Přesný počet se bere hned při psaní, panel se kvůli tomu nepřekresluje
document.getElementById('sklad-box').addEventListener('input', e => {
    if (e.target.dataset.k !== 'count') return; const max = Number(e.target.max), n = Math.floor(Number(e.target.value)); sklad.qty = n > 0 ? Math.min(max, n) : 0;
    const b = getHallKey(sklad, 'send'); b.textContent = b.textContent.replace(/[\d\s]+ ks/, ' ' + piecesText(sklad.qty || max));
});
const leaveCount = () => { const e = document.activeElement; if (e && e.dataset.k === 'count') e.blur(); };

// Hra zboží odečte a auto pošle hned. Nakládka v hale je k tomu jen obrázek a na nic se nečeká.
function showLoading(work, act) {
    const on = isHallOn(sklad) && !sklad.work && !!sklad.hall.docks[work.dock].now, before = getStock(work.item); if (on) { sklad.work = { hot: 0, ...work }; sklad.place = work.dock; }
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

// ------------------------------------------------------------
// HALA VE 3D
// ------------------------------------------------------------
const getSkladModel = v => ({ id: 'a' + v.id, v: { type: v.type, model: v.model, color: v.color, trailer: v.trailer ? String(v.trailer.n || '') : '' }, sign: v.type === 'van' ? 'JIRSTAN' : 'JIRSTAN LOGISTICS' });
const getFirmModel = f => { const [bg, fg] = SKLAD_FIRMS[f.company] || ['#5b7fb8', '#ffffff']; return { id: 'f' + f.id, v: { type: 'van', model: 'VW Crafter 35' }, sign: f.company, bg, fg }; };
// U rampy 1 stojí vybrané auto, když je doma, u rampy 2 firma, která si přijela
function getSkladDocks() {
    const w = sklad.work, car = getSkladCar(), firm = getSkladFirm() || getSkladFirms()[0], dock = d => w && w.dock === d ? { busy: true, model: w.gone ? null : w.car } : null;
    return { mine: dock('mine') || { car, model: car && !car.job ? getSkladModel(car) : null }, firm: dock('firm') || { firm, model: firm ? getFirmModel(firm) : null } };
}
function fillSklad(now) {
    if (!isHallOn(sklad) || ride.plan) return; const w = sklad.work, d = getSkladDocks(), stock = Object.fromEntries(goodsKeys.map(k => [k, getStock(k) + (w && !w.picked && w.item === k ? w.qty : 0)])); // zboží zmizí z regálu, až ho ještěrka odveze
    sklad.hall.stock(stock, getWarehouseCapacity(), { level: state.warehouse.level, cold: state.warehouse.cold_storage, now }); sklad.hall.park('mine', d.mine.model, now); sklad.hall.park('firm', d.firm.model, now); sklad.hall.ship((state.warehouse.shipCargo || []).length > 0);
}
function getSkladTags() {
    const list = [], add = (...a) => list.push(hallTag(...a)), h = sklad.hall, w = sklad.work, d = getSkladDocks(), all = sklad.place === 'all', bar = () => `<small>nakládá se</small><i style="--p:${Math.round(w.hot * 100)}%"></i>`;
    if (all) {
        goodsKeys.forEach(k => add(k, [0, h.levels * 1.72 * 0.7, 0.6], SKLAD_LOOK[k].icon, piecesText(getStock(k)), () => openSkladItem(k), { c: SKLAD_LOOK[k].c }));
        if ((state.warehouse.shipCargo || []).length) add('ship', [0, 2.9, 0], 'lod', 'Z lodě<small>k prodeji</small>', () => openSklad('more', 'ship'), { c: '#a9d8ff' });
        if (!sklad.phone && !w) add('fork', [0, 2.5, 0], 'jesterka', 'Svézt se', () => openRide(), { c: '#ffe08a' });
        const n = getDemand().length + getSkladFirms().length; if (n) add('boss', [0, 2.1, 0], 'misto', `Kdo co chce<small>${n} ${n === 1 ? 'zájemce' : n < 5 ? 'zájemci' : 'zájemců'}</small>`, () => openSklad('wish'), { c: '#ffc4d8' });
    }
    if ((all || sklad.place === 'mine') && h.docks.mine.now && (d.mine.model || d.mine.busy)) { const c = d.mine.car, y = (d.mine.busy ? w.car : d.mine.model).v.type === 'van' ? 2.9 : 4.2; add('mine', [sklad.phone ? -2 : 0, y, 0], d.mine.busy ? 'krabice' : 'auto', d.mine.busy ? `${txt(w.label)}${w.gone ? '<small>odjíždí</small>' : bar()}` : `${txt(c.model)}<small>uveze ${piecesText(getLoadPieces(c))}</small>`, all ? () => { if (d.mine.busy) { sklad.place = 'mine'; return renderWarehouse(); } const b = getSkladBest(c); openSkladItem(b.item, b.key); } : null, { c: '#ffe08a', far: 120 }); }
    if ((all || sklad.place === 'firm') && h.docks.firm.now && (d.firm.model || d.firm.busy)) { const f = d.firm.firm; add('firm', [0, 2.9, 0], d.firm.busy ? 'krabice' : SKLAD_LOOK[f.itemType].icon, d.firm.busy ? `${txt(w.label)}${w.gone ? '<small>odjíždí</small>' : bar()}` : `${txt(f.company)}<small>chce ${piecesText(f.qty)} ${GOODS[f.itemType].ceho}</small>`, all ? () => { if (d.firm.busy) { sklad.place = 'firm'; return renderWarehouse(); } openSkladFirm(f.id); } : null, { c: '#d2f0b0', far: 120 }); }
    if (sklad.item && sklad.place === sklad.item) {
        add(sklad.item, [-1.4, 1.9, 1], 'krabice', `1 paleta<small>asi ${cs(Math.round(getWarehouseCapacity() / 3 / (4 * h.levels)))} ks</small>`, null, { c: '#ffe08a' });
        if (sklad.item === 'fresh_food' && getSpoil()) add('fresh_food', [1.5, 4.6, 1], 'snih', `Přes noc se zkazí ${getSpoil()} %`, () => openSklad('more', 'fresh_food'), { c: '#bfe6ff' });
    }
    return list;
}
