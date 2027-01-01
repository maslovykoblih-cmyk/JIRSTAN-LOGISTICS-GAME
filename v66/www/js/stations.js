// ============================================================
// ČERPACÍ STANICE
// Každá stanice stojí v konkrétním městě a má vlastní nádrž. Nafta se kupuje ve velkoobchodě.
// Vlastní auta tankují za nákupní cenu, cizí za cenu z totemu. Sazby jsou v balance.js.
// ============================================================

// Hry uložené dřív znají jen úroveň sítě. Dostanou tolik stanic, kolik mají úrovní, s plnou nádrží.
function getStations() {
    const gn = state.gasNetwork;
    if (!gn) return [];
    gn.stations = gn.stations || [];
    while (gn.stations.length < (gn.level || 0)) {
        const city = getFreeStationCities()[0];
        if (!city) break;
        gn.stations.push({ city, fuel: STATION_TANK });
    }
    return gn.stations;
}
function getStation(city) { return getStations().find(s => s.city === city) || null; }

// Kolik cizích litrů se ve městě denně prodá
function getStationDemand(city) {
    const c = CITIES[city] || {};
    return Math.round(STATION_SALES * (c.isAirport || c.isPort ? STATION_TRAFFIC.big : STATION_TRAFFIC.small));
}
// Volná města, nejrušnější a nejbližší domovu první. Americká jen s tamní pobočkou.
function getFreeStationCities() {
    const taken = ((state.gasNetwork || {}).stations || []).map(s => s.city);
    return Object.keys(CITIES)
        .filter(c => !taken.includes(c) && (!CITIES[c].isOverseas || getBranchLevel() > 0))
        .sort((a, b) => getStationDemand(b) - getStationDemand(a) || CITIES[a].isOverseas - CITIES[b].isOverseas || getRouteKm('Jirstanov', a) - getRouteKm('Jirstanov', b));
}
function getHeadingCount(city) {
    return state.vehicles.reduce((n, v) => n + [v.job, ...(v.queue || [])].filter(j => j && j.dest === city).length, 0);
}

// --- Ceny ---
function getPumpPrice() { return state.fuelPrice || 35.5; }
function getWholesalePrice() { return Math.min(getFuelUnitPrice(), getPumpPrice() * getGlobalFx().fuelPrice) * (1 - STATION_WHOLESALE); }
function getStationMargin() { return getPumpPrice() - getWholesalePrice(); }

// Očekávaný čistý denní zisk celé sítě
function getGasIncome(gn = state.gasNetwork) {
    if (!gn || !(gn.level > 0)) return 0;
    let income = getStations().reduce((sum, s) => sum + getStationDemand(s.city), 0) * getStationMargin();
    if (gn.hasShop) income *= 1 + GAS_INCOME.shop;
    if (gn.hasDiner) income += GAS_INCOME.diner;
    if (gn.hasBistro) income += GAS_INCOME.bistro;
    return Math.floor(income);
}

// --- Zásobování ---
// Dokoupí naftu do nádrže, kolik dovolí peníze nad rezervou. Vrací litry.
function supplyStation(s, keep = 0) {
    const unit = getWholesalePrice();
    const litres = Math.floor(Math.min(STATION_TANK - s.fuel, Math.max(0, state.money - keep) / unit));
    if (litres < 1) return 0;
    addMoney(-Math.ceil(litres * unit));
    s.fuel += litres;
    return litres;
}
// Bez města doplní všechny stanice
function refillStations(city) {
    const list = getStations().filter(s => !city || s.city === city), cost = getRefillCost(list);
    if (cost < 1) return notify("STANICE", city ? "Nádrž je plná." : "Všechny nádrže jsou plné.", "info");
    const litres = list.reduce((sum, s) => sum + supplyStation(s), 0);
    if (!litres) return notify("FINANCE", "Na naftu do stanic nemáš peníze.", "warning");
    notify("STANICE", `Cisterny dovezly ${litres.toLocaleString('cs-CZ')} l po ${getWholesalePrice().toLocaleString('cs-CZ', { maximumFractionDigits: 2 })} Kč.`, "success");
    renderGasNetwork(); updateUI(); saveGame();
}
function getRefillCost(list = getStations()) { return Math.ceil(list.reduce((sum, s) => sum + STATION_TANK - s.fuel, 0) * getWholesalePrice()); }
function toggleAutoSupply() {
    state.gasNetwork.autoSupply = state.gasNetwork.autoSupply === false;
    renderGasNetwork(); saveGame();
}

// --- Provoz ---
// Auto, které dorazí do města s vlastní stanicí, si tam natankuje do plna
function refuelAtStation(v) {
    const s = getStation(v.loc);
    if (!s || s.fuel <= 0) return;
    const tank = getTankLitres(v), litres = Math.min(s.fuel, (100 - numOr(v.fuel, 100)) / 100 * tank);
    if (litres < 1) return;
    s.fuel -= litres;
    v.fuel = Math.min(100, numOr(v.fuel, 0) + litres / tank * 100); addBook(v, 'f', litres * getWholesalePrice());
    s.own = numOr(s.own, 0) + litres;
    renderPumps();
    state.gasNetwork.saved = numOr(state.gasNetwork.saved, 0) + litres * Math.max(0, getFuelUnitPrice() - getWholesalePrice());
}

// Jeden den: cizí auta natankují, pak dorazí cisterny. Poslední díl nádrže zůstává pro vlastní auta.
function runStations() {
    const gn = state.gasNetwork;
    if (!gn || !(gn.level > 0)) return;
    const pump = getPumpPrice(), margin = getStationMargin();
    let litres = 0;
    getStations().forEach(s => {
        s.sold = Math.floor(Math.max(0, Math.min(getStationDemand(s.city), s.fuel - STATION_TANK * STATION_RESERVE)));
        s.fuel -= s.sold;
        s.ownLast = Math.round(numOr(s.own, 0));
        s.own = 0;
        litres += s.sold;
    });
    const extra = (gn.hasShop ? litres * margin * GAS_INCOME.shop : 0) + (gn.hasDiner ? GAS_INCOME.diner : 0) + (gn.hasBistro ? GAS_INCOME.bistro : 0);
    const cash = Math.floor(litres * pump + extra), profit = Math.floor(litres * margin + extra);
    if (cash > 0) {
        addMoney(cash);
        playCashSound();
        state.stats.totalEarned += profit;
        pushToTicker(`<b>ČERPACÍ STANICE:</b> Prodáno ${litres.toLocaleString('cs-CZ')} l, zisk +${kc(profit)}.`, "success");
        SysLog('EKONOMIKA', `⛽ Stanice prodaly ${cs(litres)} l cizím autům, tržba ${kc(cash)}, zisk ${kc(profit)}.`);
    }
    if (gn.autoSupply !== false) getStations().forEach(s => { if (s.fuel < STATION_TANK * STATION_REFILL) supplyStation(s, STATION_CASH); });
    const dry = getStations().filter(s => s.fuel < STATION_TANK * STATION_RESERVE + 1);
    if (dry.length) pushToTicker(`<b>ČERPACÍ STANICE:</b> Dochází nafta (${dry.map(s => s.city).join(', ')}). Objednej cisternu.`, "warning");
    if (document.getElementById('tab-gas')?.classList.contains('active')) renderGasNetwork();
}

function openStationModal() {
    const gn = state.gasNetwork;
    if (gn.level >= STATION_MAX) return notify("STANICE", "Víc stanic už postavit nejde.", "info");
    const cost = getGasLevelCost(gn.level), margin = getStationMargin();
    showModal(`<h2 style="color:var(--orange); margin-top:0">Kde postavíš stanici?</h2>
        <p style="font-size:13px; color:var(--text-muted)">Stavba stojí ${kc(cost)}, první cisterna až ${kc(STATION_TANK * getWholesalePrice())}. Tvoje auta tu natankují pokaždé, když do města něco přivezou.</p>
        <div style="display:flex; flex-direction:column; gap:8px; max-height:55vh; overflow-y:auto">${getFreeStationCities().map(c => {
            const own = getHeadingCount(c);
            return `<button class="btn btn-dark" style="text-align:left; display:flex; justify-content:space-between; gap:10px" onclick="closeModal(); buyGasUpgrade('level', ${cost}, '${c}')">
                <span><b>${c}</b>${own ? `<br><span style="font-size:11px; color:var(--text-muted)">teď sem míří tvoje zakázky: ${own}</span>` : ''}</span>
                <span style="color:var(--green); text-align:right">≈ +${kc(getStationDemand(c) * margin)}/den</span></button>`;
        }).join('')}</div>
        <button class="btn btn-dark" style="margin-top:15px" onclick="closeModal()">Zavřít</button>`);
}

function renderStations() {
    const list = getStations(), gn = state.gasNetwork;
    if (!list.length) return '';
    const cz = (n, d = 0) => n.toLocaleString('cs-CZ', { maximumFractionDigits: d }), auto = gn.autoSupply !== false, refill = getRefillCost();
    return `<h3 style="margin-top:30px; color:var(--orange)">Tvoje stanice</h3>
        <p style="font-size:13px; color:var(--text-muted); line-height:1.6">Cizím prodáváš za <b>${cz(getPumpPrice(), 2)} Kč/l</b>, ve velkoobchodě kupuješ za <b>${cz(getWholesalePrice(), 2)} Kč/l</b> a za tolik tankují i tvoje auta. Posledních ${pct(STATION_RESERVE)} nádrže zůstává jen pro ně.</p>
        <div style="display:flex; gap:10px; flex-wrap:wrap; margin-bottom:15px">
            <button class="btn btn-sm btn-blue" onclick="refillStations()" ${refill > 0 ? '' : 'disabled'}>🚛 DOPLNIT VŠECHNY (${kc(refill)})</button>
            <button class="btn btn-sm btn-dark" onclick="toggleAutoSupply()">CISTERNY SAMY: ${auto ? 'ANO' : 'NE'}</button>
        </div>
        <div class="grid">${list.map(s => `<div class="card"><div class="card-body">
            <h3 style="margin-top:0">⛽ ${s.city}</h3>
            <div style="font-size:12px">V nádrži <b>${cz(s.fuel)} / ${cz(STATION_TANK)} l</b></div>
            <div class="progress-track" style="height:8px; margin:8px 0"><div style="width:${s.fuel / STATION_TANK * 100}%; height:100%; border-radius:4px; background:${s.fuel > STATION_TANK * STATION_RESERVE ? 'var(--green)' : 'var(--red)'}"></div></div>
            <div style="font-size:12px; color:var(--text-muted); line-height:1.6">Cizím denně až ${cz(getStationDemand(s.city))} l${s.sold === undefined ? '' : `, včera ${cz(s.sold)} l`}<br>Tvoje auta dnes ${cz(numOr(s.own, 0))} l${s.ownLast === undefined ? '' : `, včera ${cz(s.ownLast)} l`}</div>
        </div></div>`).join('')}</div>`;
}
