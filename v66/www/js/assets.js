function renderGasNetwork() {
    const el = document.getElementById('tab-gas');
    if (!el) return;
    const gn = state.gasNetwork;

    const levelUpCost = getGasLevelCost(gn.level);
    const dinerCost = GAS_COST.diner;
    const shopCost = GAS_COST.shop;
    const bistroCost = GAS_COST.bistro;

    const income = getGasIncome(gn);

    let html = `
        <div class="banner">
            <img src="JIRSTAN BENZINKA.jpg" alt="Benzínka" style="width:100%; height:200px; object-fit:cover; border-radius:8px;" onerror="imgFallback(this)">
             <div class="banner-overlay"><h2>⛽ SÍŤ ČERPACÍCH STANIC JIRSTAN</h2></div>
        </div>
        <p style="color:var(--text-muted); margin-bottom:30px; font-size:15px">Buduj vlastní impérium čerpacích stanic. Generují pasivní příjem a poskytují slevy a bonusy pro tvou flotilu.</p>
        
        <div class="grid" style="grid-template-columns: repeat(4, 1fr); gap: 25px;">
            <!-- Upgrade 1: Network Level -->
            <div class="card hq-building ${gn.level >= STATION_MAX ? 'hq-maxed' : ''}" ${gn.level < STATION_MAX ? `onclick="openStationModal()"` : ''}>
                <div class="card-body">
                    <div style="font-size:32px;margin-bottom:10px">⛽</div>
                    <h3>NOVÁ STANICE</h3>
                    <p style="font-size:12px; color:var(--text-muted);min-height:40px;">Vybereš město. Cizí auta ti nechají zisk, tvoje tankují za nákupní cenu a nezajíždějí si k cizí pumpě.</p>
                    <div style="font-size:12px;color:var(--teal);margin-bottom:10px">Zisk zhruba ${kc(STATION_SALES * STATION_TRAFFIC.small * getStationMargin())} až ${kc(STATION_SALES * STATION_TRAFFIC.big * getStationMargin())} denně | ${fxSentence(GAS_FX.level)} za stanici</div>
                    <div style="display:flex;justify-content:space-between;align-items:center; margin-top: auto;">
                        <b>Stanic ${gn.level}/${STATION_MAX}</b> 
                        ${gn.level >= STATION_MAX ? '<span style="color:var(--green)">MAX</span>' : `<span style="color:var(--orange)">${Math.floor(levelUpCost).toLocaleString()} Kč</span>`}
                    </div>
                    <div class="hq-lvl-bar"><div class="hq-lvl-fill" style="width:${(gn.level/STATION_MAX)*100}%"></div></div>
                </div>
            </div>

            <!-- Upgrade 2: Diner -->
            <div class="card hq-building ${gn.hasDiner ? 'hq-maxed' : ''}" ${!gn.hasDiner ? `onclick="buyGasUpgrade('diner', ${dinerCost})"` : ''}>
                <div class="card-body">
                    <div style="font-size:32px;margin-bottom:10px">🍔</div>
                    <h3>MOTOREST U VOLANTU</h3>
                    <p style="font-size:12px; color:var(--text-muted);min-height:40px;">Řidiči se mají kde najíst. Zpomaluje jejich únavu a generuje extra zisk.</p>
                    <div style="font-size:12px;color:var(--teal);margin-bottom:10px">Zisk +${kc(GAS_INCOME.diner)}/den | ${fxSentence(GAS_FX.diner)}</div>
                    <div style="display:flex;justify-content:space-between;align-items:center; margin-top: auto;">
                        <b>Jednorázový nákup</b>
                        ${gn.hasDiner ? '<span style="color:var(--green)">VLASTNĚNO</span>' : `<span style="color:var(--orange)">${dinerCost.toLocaleString()} Kč</span>`}
                    </div>
                </div>
            </div>

            <!-- Upgrade 3: Shop -->
            <div class="card hq-building ${gn.hasShop ? 'hq-maxed' : ''}" ${!gn.hasShop ? `onclick="buyGasUpgrade('shop', ${shopCost})"` : ''}>
                <div class="card-body">
                    <div style="font-size:32px;margin-bottom:10px">🛒</div>
                    <h3>OBCHOD (SHOP)</h3>
                    <p style="font-size:12px; color:var(--text-muted);min-height:40px;">Kdo tankuje, ten i nakoupí. Zvyšuje zisk z každého prodaného litru.</p>
                    <div style="font-size:12px;color:var(--teal);margin-bottom:10px">Zisk z prodané nafty +${pct(GAS_INCOME.shop)}</div>
                    <div style="display:flex;justify-content:space-between;align-items:center; margin-top: auto;">
                        <b>Jednorázový nákup</b> 
                        ${gn.hasShop ? '<span style="color:var(--green)">VLASTNĚNO</span>' : `<span style="color:var(--orange)">${shopCost.toLocaleString()} Kč</span>`}
                    </div>
                </div>
            </div>

            <!-- Upgrade 4: Bistro -->
            <div class="card hq-building ${gn.hasBistro ? 'hq-maxed' : ''}" ${!gn.hasBistro ? `onclick="buyGasUpgrade('bistro', ${bistroCost})"` : ''}>
                <div class="card-body">
                    <div style="font-size:32px;margin-bottom:10px">☕</div>
                    <h3>BISTRO</h3>
                    <p style="font-size:12px; color:var(--text-muted);min-height:40px;">Kavárna s občerstvením pro řidiče a cestující. Generuje pasivní příjem.</p>
                    <div style="font-size:12px;color:var(--teal);margin-bottom:10px">Zisk: +${kc(GAS_INCOME.bistro)}/den</div>
                    <div style="display:flex;justify-content:space-between;align-items:center; margin-top: auto;">
                        <b>Jednorázový nákup</b>
                        ${gn.hasBistro ? '<span style="color:var(--green)">VLASTNĚNO</span>' : `<span style="color:var(--orange)">${bistroCost.toLocaleString()} Kč</span>`}
                    </div>
                </div>
            </div>
        </div>

        ${renderStations()}
        <div class="stat-card" style="margin-top: 30px; text-align:left; padding: 25px; border-left: 4px solid var(--orange);">
            <h3 style="margin-top:0; color:var(--orange)">SOUHRNNÉ STATISTIKY SÍTĚ</h3>
            <p style="margin:0; font-size:14px; color:var(--text-main)">Běžný denní zisk: <b style="color:var(--green); font-size: 18px;">+${Math.floor(income).toLocaleString()} Kč</b></p>
            <p style="margin:5px 0 0 0; font-size:14px; color:var(--text-main)">Spotřeba flotily díky síti: <b style="color:var(--teal); font-size: 18px;">${gn.level ? fxNumber(GAS_FX.level.fuel * gn.level, true) : 'zatím beze změny'}</b></p>
        </div>
    `;
    el.innerHTML = html;
}

function buyGasUpgrade(type, cost, city) {
    if (type === 'level' && state.gasNetwork.level >= STATION_MAX) return;
    if (state.money < cost) {
        return notify("FINANCE", "Nemáš dostatek peněz na toto vylepšení!", "warning");
    }

    addMoney(-cost, 'asset');
    const gn = state.gasNetwork;

    if (type === 'level') {
        const stations = getStations(), free = getFreeStationCities();
        const s = { city: free.includes(city) ? city : free[0], fuel: 0 };
        gn.level++;
        stations.push(s);
        const litres = gn.autoSupply !== false ? supplyStation(s, STATION_CASH) : 0;
        notify("ČERPACÍ STANICE", `Otevřeno ve městě ${s.city}! ${litres ? `První cisterna dovezla ${litres.toLocaleString('cs-CZ')} l.` : 'Nádrž je prázdná, objednej cisternu.'}`, "success");
    } else if (type === 'diner') {
        if (!gn.hasDiner) {
            gn.hasDiner = true;
            notify("SÍŤ BENZÍNEK", "Motorest 'U Volantu' byl úspěšně zakoupen a otevřen!", "success");
        }
    } else if (type === 'shop') {
        if (!gn.hasShop) {
            gn.hasShop = true;
            notify("SÍŤ BENZÍNEK", "Obchod na benzínce byl otevřen, zisky porostou!", "success");
        }
    } else if (type === 'bistro') {
        if (!gn.hasBistro) {
            gn.hasBistro = true;
            notify("SÍŤ BENZÍNEK", "Bistro bylo otevřeno, hosté si užívají kávu a zákusky!", "success");
        }
    }

    renderGasNetwork();
    saveGame();
}

// BUS & IPO (NEW)
function renderIPO() {
    const el = document.getElementById('ipo-section'); if (!el) return;
    const ipo = state.ipo;
    let html = '';
    if (!ipo.active) {
        const value = getNetWorth(), open = value >= IPO_MIN_VALUE;
        html = `<p style="font-size:13px;color:var(--text-muted)">Investoři koupí ${IPO_SOLD} % firmy za její skutečnou hodnotu. Peníze přijdou hned, potom jim ale denně vyplácíš část zisku.</p>
                <p style="font-size:13px">Hodnota firmy: <b>${kc(value)}</b><br>${open ? `Po poplatku ${pct(IPO_FEE)} dostaneš <b style="color:var(--green)">${kc(getIpoCapital())}</b>.` : `Burza otevře od hodnoty <b>${kc(IPO_MIN_VALUE)}</b>.`}</p>
                <button class="btn btn-gold" style="margin-top:15px" onclick="goPublic()" ${open ? '' : 'disabled'}>VSTOUPIT NA BURZU</button>`;
    } else {
        html = `<p style="font-size:13px;color:var(--text-muted)">Tvá firma je nyní veřejně obchodovaná. Vlastníš <b>${ipo.sharesOwned.toFixed(2)}%</b> akcií.</p>
                <p style="font-size:12px;color:var(--red)">Akcionářům denně vyplácíš ${(getDividendRate() * 100).toFixed(2)} % ze zisku. Čím víc akcií odkoupíš zpět, tím míň platíš.${ipo.lastDividend ? ` Naposledy: ${ipo.lastDividend.toLocaleString()} Kč.` : ''}</p>
                <button class="btn btn-dark" style="margin-top:15px" onclick="buyBackShares()">Odkoupit 1 % akcií zpět (${kc(getBuybackPrice())})</button>${renderRaidInfo(true)}`;
    }
    el.innerHTML = html;
}

// Zisk se měří na celém finančním majetku (hotovost, vklady, investice, mínus dluhy)
function getFinancialWealth() {
    updateDebtSum();
    let w = state.money + (state.bankDeposit || 0) - (state.debt || 0);
    (state.termDeposits || []).forEach(d => { w += d.initialAmount || 0; });
    Object.keys(state.investments || {}).forEach(id => {
        const m = state.market && state.market[id];
        if (m) w += (state.investments[id] || 0) * (m.price || 0);
    });
    w += getSharesValue();
    return w;
}

// Po vstupu na burzu 5 % ze zisku (při 60 % akcií u investorů), s každou odkoupenou akcií míň
function getDividendRate() {
    const outside = Math.max(0, 100 - numOr(state.ipo.sharesOwned, 100));
    return 0.05 * outside / 60;
}

function payDividends() {
    if (!state.ipo || !state.ipo.active) return;
    const wealth = getFinancialWealth();
    const last = state.ipo.lastWealth;
    state.ipo.lastWealth = wealth;
    if (typeof last !== 'number' || isNaN(last)) return; // stará hra: první den se jen změří základ
    const dividend = Math.floor(Math.max(0, wealth - last) * getDividendRate());
    state.ipo.lastDividend = dividend;
    if (dividend <= 0) return;
    addMoney(-dividend, 'bank');
    state.ipo.lastWealth = wealth - dividend;
    pushToTicker(`<b>AKCIONÁŘI:</b> Vyplaceny dividendy -${dividend.toLocaleString()} Kč z denního zisku.`, "warning");
    SysLog('EKONOMIKA', `📉 Dividendy akcionářům: -${dividend.toLocaleString()} Kč.`);
    renderIPO();
}

function goPublic() {
    if (state.ipo.active) return;
    const value = getNetWorth(), capital = getIpoCapital();
    if (value < IPO_MIN_VALUE) return notify("FINANCE", `Burza otevře od hodnoty firmy ${kc(IPO_MIN_VALUE)}, teď máš ${kc(value)}.`, "warning");
    askConfirm(`Opravdu chceš vstoupit na burzu? Získáš ${kc(capital)} za ${IPO_SOLD} % firmy, ale budeš muset vyplácet dividendy!`, () => {
        if (state.ipo.active) return;
        addMoney(capital, 'bank');
        state.ipo.active = true;
        state.ipo.sharesOwned = 100 - IPO_SOLD;
        state.ipo.lastWealth = getFinancialWealth(); // získaný kapitál není zisk, dividenda se z něj neplatí
        notify("IPO", `Vstup na burzu byl úspěšný! Na účet přiteklo ${kc(capital)} kapitálu.`, "gold");
        pushToTicker(`<b>JIRSTAN, a.s.</b> je nyní na burze! Cena akcií raketově roste!`, "gold");
        renderIPO();
        saveGame();
    }, 'Vstoupit na burzu');
}

function buyBackShares(n = 1) {
    if (state.ipo.sharesOwned >= 100) return notify("AKCIE", "Již vlastníš 100% firmy.", "info");
    // Co drží soupeř, na burze není. To se dá získat jen vykoupením jeho podílu.
    const free = 100 - state.ipo.sharesOwned - (state.raid ? state.raid.share : 0);
    if (free < n) return notify("AKCIE", `Na burze zbývá jen ${Math.max(0, free).toFixed(0)} % tvých akcií, zbytek drží soupeř. Vykup jeho podíl.`, "warning");
    const price = getBuybackPrice() * n;
    if (state.money < price) return notify("FINANCE", `Nemáš dostatek hotovosti (${kc(price)}) na odkup akcií.`, "warning");
    
    addMoney(-price, 'bank');
    state.ipo.sharesOwned = Math.min(100, state.ipo.sharesOwned + n);
    if (typeof state.ipo.lastWealth === 'number') state.ipo.lastWealth -= price; // odkup akcií není ztráta
    if (state.raid && !canBeRaided()) raidDaily(); // polovina firmy je zpátky, soupeř to vzdává
    notify("AKCIE", `Odkoupil jsi ${n} % akcií za ${kc(price)}. Nyní vlastníš ${state.ipo.sharesOwned.toFixed(2)}%.`, "success");
    renderIPO();
    saveGame();
}

function renderBuses() {
    const el = document.getElementById('tab-buses'); if(!el) return;

    if (state.hq.bus_terminal === 0) {
        el.innerHTML = `<div style="text-align:center; padding: 50px 20px; background: var(--surface-1); border-radius:12px;">
            <h2 style="color:var(--green)">🚌 DIVIZE OSOBNÍ DOPRAVY JE ZAMČENÁ</h2>
            <p style="color:var(--text-muted)">Pro odemčení této funkce musíš nejprve postavit "Autobusový terminál" v záložce Jirstan Tower & HQ.</p>
            <button class="btn btn-green" onclick="showHqModal('bus_terminal')">Postavit terminál</button>
        </div>`;
        return;
    }
    
    el.innerHTML = `
        <h2 style="color:var(--green)">🚌 OSOBNÍ DOPRAVA</h2>
        <p style="color:var(--text-muted); margin-bottom:30px; font-size:15px">Spravuj flotilu autobusů, obsluhuj pravidelné linky a voz turisty na lukrativní zájezdy.</p>
        
        <h3 style="margin-top:40px;">TVOJE AUTOBUSY</h3>
        <div class="grid" id="bus-fleet-grid"></div>

        <h3 style="margin-top:40px; border-bottom:1px solid var(--border-light); padding-bottom:10px;">PRODEJNA AUTOBUSŮ</h3>
        <div class="grid" id="bus-shop-grid"></div>
    `;

    const fleetEl = document.getElementById('bus-fleet-grid');
    const shopEl = document.getElementById('bus-shop-grid');

    if (fleetEl) {
        fleetEl.innerHTML = state.buses.map(b => {
            const route = BUS_ROUTES.find(r => r.id === b.routeId);
            return `
            <div class="card">
                <div class="card-body">
                    <h3 style="color:var(--green);margin:0">${b.model}</h3>
                    <div style="font-size:12px;color:var(--text-muted);margin:5px 0">Stav: ${Math.floor(b.cond)}% | Palivo: ${Math.floor(b.fuel)}%</div>
                    <div style="font-size:12px;color:var(--text-muted);margin:5px 0">Čistota: ${Math.floor(b.cleanliness)}%</div>
                    <div class="progress-bar" style="width:100%; height:6px; background:var(--surface-2); border-radius:3px; margin:5px 0;">
                        <div style="width:${b.cleanliness}%; height:100%; background:linear-gradient(90deg, #ff6b6b, #4ecdc4); border-radius:3px;"></div>
                    </div>
                    <div style="font-size:12px;color:var(--text-muted);margin:5px 0">Linka: ${route ? route.name : '<span style=\"color:#bbb\">žádná</span>'}</div>
                    <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">
                        <select id="bus-route-${b.id}" style="flex:1;min-width:150px;">${BUS_ROUTES.map(rt => `<option value='${rt.id}' ${b.routeId===rt.id?'selected':''}>${rt.name} (${kc(rt.dailyIncome * getMachineLoad(b))}/den, −${rt.condLoss} % stavu)</option>`).join('')}</select>
                        <button class="btn btn-sm btn-blue" onclick="assignBusRoute(${b.id}, document.getElementById('bus-route-${b.id}').value)">Přiřadit linku</button>
                    </div>
                    <div style="margin-top:10px; display:flex; gap:8px; flex-wrap:wrap;">
                        <button class="btn btn-sm btn-green" onclick="repairBus(${b.id})">Opravit (+20 % stav, ${getBusRepairPrice(b).toLocaleString()} Kč)</button>
                        <button class="btn btn-sm btn-orange" onclick="refuelBus(${b.id})">Natankovat (+50 %, ${getBusFuelPrice().toLocaleString()} Kč)</button>
                        <button class="btn btn-sm btn-blue" onclick="washBus(${b.id})">Umyť (100% čistota)</button>
                    </div>
                    <div style="margin-top:8px; display:flex; gap:8px; flex-wrap:wrap;">
                        <button class="btn btn-sm ${b.upgrades.engine ? 'btn-disabled' : 'btn-purple'}" onclick="upgradeBus(${b.id}, 'engine')" ${b.upgrades.engine ? 'disabled' : ''}>Motor +10%</button>
                        <button class="btn btn-sm ${b.upgrades.interior ? 'btn-disabled' : 'btn-purple'}" onclick="upgradeBus(${b.id}, 'interior')" ${b.upgrades.interior ? 'disabled' : ''}>Interiér +5%</button>
                    </div>
                </div>
            </div>
            `;
        }).join('') || '<div style="color:var(--text-muted); grid-column: span 3;">Zatím nevlastníš žádné autobusy.</div>';
    }

    if (shopEl) {
        shopEl.innerHTML = BUS_DB.map(b => `
            <div class="card">
                <img src="${b.img}" class="card-img" onerror="this.style.display='none'; this.parentElement.style.background='linear-gradient(45deg, #333, #555)'; this.parentElement.innerHTML+='<span style=&quot;position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);background:rgba(0,0,0,0.8);padding:10px 15px;border-radius:6px;font-size:12px;color:#999&quot;>Foto chybí</span>'">
                <div class="card-body">
                    <h3>${b.model}</h3>
                    <div style="font-size:12px;color:var(--text-muted);margin-bottom:10px">Kapacita: ${b.capacity} | Luxus: ${'⭐'.repeat(b.luxury)}<br>Tržby linek ×${b.load.toLocaleString('cs-CZ')}</div>
                    <b style="color:var(--orange);font-size:18px">${getBuyPrice(b.price).toLocaleString()} Kč</b>
                    <button class="btn btn-green" onclick="buyBus('${b.model}')">KOUPIT</button>
                </div>
            </div>
        `).join('');
    }
}

function buyBus(model) {
    const busData = BUS_DB.find(b => b.model === model);
    if (!busData) return;

    const maxBuses = state.hq.bus_terminal * 2;
    if (state.buses.length >= maxBuses) {
        return notify("KAPACITA", `Autobusový terminál je plný! Vylepši ho v HQ pro více míst.`, "warning");
    }

    const price = getBuyPrice(busData.price);
    if (state.money >= price) {
        addMoney(-price, 'asset');
        state.buses.push({
            id: Date.now(),
            ...busData,
            cond: 100,
            fuel: 100,
            cleanliness: 100,
            upgrades: {},
            driverId: null,
            routeId: null,
            tourId: null 
        });
        notify("NÁKUP", `Zakoupen nový autobus: ${model}!`, "success");
        renderBuses();
        saveGame();
    } else {
        notify("FINANCE", "Nemáš dost peněz na nákup tohoto autobusu.", "warning");
    }
}

function assignBusRoute(busId, routeId) {
    const bus = state.buses.find(b => b.id === busId);
    const route = BUS_ROUTES.find(r => r.id === routeId);
    if (!bus || !route) {
        return notify("AUTOBUSY", "Chybná linka nebo autobus nebyl nalezen.", "warning");
    }

    bus.routeId = route.id;
    notify("AUTOBUSY", `Linka ${route.name} byla přiřazena k ${bus.model}.`, "success");
    renderBuses();
    saveGame();
}

// 1 % stavu stojí část ceny autobusu, dražší vůz má dražší servis
function getBusRepairPrice(bus) { return Math.floor(20 * (getMachineSpec(bus).price || bus.price || 4000000) * BUS_REPAIR_RATE * getGlobalFx().service); }
function getBusFuelPrice() { return Math.floor(getFuelUnitPrice() * BUS_FUEL_LITRES / 2); }

function repairBus(busId) {
    const bus = state.buses.find(b => b.id === busId);
    if (!bus) return;
    const cost = getBusRepairPrice(bus);
    if (state.money < cost) return notify("AUTOBUSY", `Potřebuješ ${cost.toLocaleString()} Kč na servis.`, "warning");
    addMoney(-cost);
    bus.cond = Math.min(100, bus.cond + 20);
    notify("SERVIS", `${bus.model} opraven na ${Math.floor(bus.cond)}%.`, "success");
    renderBuses(); saveGame();
}

function refuelBus(busId) {
    const bus = state.buses.find(b => b.id === busId);
    if (!bus) return;
    const cost = getBusFuelPrice();
    if (state.money < cost) return notify("AUTOBUSY", "Nemáš peníze na natankování autobusu.", "warning");
    addMoney(-cost);
    bus.fuel = Math.min(100, bus.fuel + 50);
    notify("PALIVO", `${bus.model} natankován o 50%.`, "success");
    renderBuses(); saveGame();
}

function washBus(busId) {
    const bus = state.buses.find(b => b.id === busId);
    if (!bus) return;
    const cost = getWashPrice();
    if (state.money < cost) return notify("AUTOBUSY", `Potřebuješ ${cost.toLocaleString()} Kč na umytí autobusu.`, "warning");
    addMoney(-cost);
    bus.cleanliness = 100;
    notify("ÚKLID", `${bus.model} kompletně umyt a vyleštěn!`, "success");
    renderBuses(); saveGame();
}

function upgradeBus(busId, type) {
    const bus = state.buses.find(b => b.id === busId);
    if (!bus) return;
    if (bus.upgrades[type]) return notify("UPGRADES", "Tento upgrade už máš!", "warning");
    
    const costs = { engine: 1000000, interior: 750000 };
    const cost = costs[type];
    if (state.money < cost) return notify("AUTOBUSY", `Potřebuješ ${cost.toLocaleString()} Kč na upgrade.`, "warning");
    
    addMoney(-cost, 'asset');
    bus.upgrades[type] = true;
    const names = { engine: "Motor", interior: "Interiér" };
    notify("UPGRADE", `${bus.model} vylepšen: ${names[type]}!`, "success");
    renderBuses(); saveGame();
}

// ====== NEW: AUTOMYČKA JIRSTAN ======
function renderCarwash() {
    const el = document.getElementById('tab-carwash');
    if (!el || !el.classList.contains('active')) return;

    // Compute average cleanliness
    let totalClean = 0;
    let activeVehicles = state.vehicles.length + state.ships.length + state.buses.length;
    state.vehicles.forEach(v => { totalClean += numOr(v.cleanliness, 100); });
    state.ships.forEach(s => { totalClean += numOr(s.cleanliness, 100); });
    state.buses.forEach(b => { totalClean += numOr(b.cleanliness, 100); });
    let avgClean = activeVehicles > 0 ? Math.floor(totalClean / activeVehicles) : 100;

    // Update status section
    document.getElementById('cw-level').innerText = state.carwash.level;
    document.getElementById('cw-avg-cleanliness').innerText = avgClean;
    document.getElementById('cw-wax-status').innerText = state.carwash.waxActivated ? ('✅ AKTIVNÍ (' + (state.carwash.waxUntil - state.day) + ' dní)') : '❌ NE';
    document.getElementById('cw-auto-staff-status').innerText = state.carwash.autoWashStaff ? '✅ AKTIVNÍ' : '❌ NENÍ';

    const washCostDisplay = document.getElementById('cw-wash-cost');
    if (washCostDisplay) washCostDisplay.innerText = getWashPrice().toLocaleString();
    const washInfo = document.getElementById('cw-level-info');
    if (washInfo) washInfo.innerText = `Každá úroveň zlevní mytí o ${WASH_DISCOUNT.toLocaleString()} Kč.`;

    // Upgradable buttons
    document.getElementById('cw-upgrade-level-btn').innerText = state.carwash.level >= 5 ? '✅ MAX ÚROVEŇ' : `Koupit upgrade (+1 level) (${kc(CARWASH_COST.level * state.carwash.level)})`;
    document.getElementById('cw-upgrade-level-btn').disabled = state.carwash.level >= 5;
    
    document.getElementById('cw-wax-btn').innerText = state.carwash.waxActivated ? '✅ JIŽ KOUPEN' : `Koupit voskování (${kc(CARWASH_COST.wax)})`;
    document.getElementById('cw-wax-btn').disabled = state.carwash.waxActivated;
    
    document.getElementById('cw-auto-staff-btn').innerText = state.carwash.autoWashStaff ? '✅ JIŽ KOUPEN' : `Koupit tým (${kc(CARWASH_COST.staff)})`;
    document.getElementById('cw-auto-staff-btn').disabled = state.carwash.autoWashStaff;

    document.getElementById('cw-public-access-btn').innerText = state.carwash.publicAccess ? '✅ AKTIVNÍ' : `Koupit veřejný provoz (${kc(CARWASH_COST.publicAccess)})`;
    document.getElementById('cw-public-access-btn').disabled = state.carwash.publicAccess;

    document.getElementById('cw-recycle-water-btn').innerText = state.carwash.recycleWater ? '✅ AKTIVNÍ' : `Koupit recyklaci vody (${kc(CARWASH_COST.recycle)})`;
    document.getElementById('cw-recycle-water-btn').disabled = state.carwash.recycleWater;

    // Manual wash list (sorted by dirtiness)
    const allVehicles = [];
    state.vehicles.forEach(v => { allVehicles.push({...v, vType: 'truck', driverId: v.driverId || null}); });
    state.ships.forEach(s => { allVehicles.push({...s, vType: 'ship'}); });
    state.buses.forEach(b => { allVehicles.push({...b, vType: 'bus'}); });
    
    allVehicles.sort((a, b) => numOr(a.cleanliness, 100) - numOr(b.cleanliness, 100)); // Nejšpinavěji nahoře

    const manualList = document.getElementById('carwash-manual-list');
    manualList.innerHTML = allVehicles.map(v => {
        const washCost = getWashPrice();
        let icon = v.vType === 'truck' ? '🚛' : (v.vType === 'ship' ? '🚢' : '🚌');
        return `
            <div style="background:var(--surface-1); border:1px solid var(--border-light); border-radius:8px; padding:12px; display:flex; justify-content:space-between; align-items:center">
                <div style="flex:1">
                    <h4 style="margin:0; color:${numOr(v.cleanliness, 100) < 50 ? 'var(--red)' : 'white'}">${icon} ${v.model}</h4>
                    <div style="font-size:12px; color:var(--text-muted); margin:5px 0">Čistota: <b style="color:${numOr(v.cleanliness, 100) < 50 ? 'var(--red)' : 'var(--green)'}">${Math.floor(numOr(v.cleanliness, 100))}%</b></div>
                </div>
                <button class="btn btn-sm btn-teal" onclick="manualWashVehicle(${v.id}, '${v.vType}', ${washCost})">UMÝT (${washCost.toLocaleString()} Kč)</button>
            </div>
        `;
    }).join('') || '<div style="color:var(--text-muted); text-align:center; padding:20px">Žádná vozidla nejsou dostupná.</div>';
}

function manualWashVehicle(vehicleId, vType, cost) {
    if (state.money < cost) {
        return notify("AUTOMYČKA", `Nemáš dost peněz! Potřebuješ ${cost.toLocaleString()} Kč.`, "warning");
    }

    addMoney(-cost);
    
    if (vType === 'truck') {
        const v = state.vehicles.find(x => x.id === vehicleId);
        if (v) {
            v.cleanliness = 100;
            if (state.carwash.waxActivated && state.carwash.waxUntil > state.day) {
                v.shinyUntil = state.day + 3; // +5% bonus
            }
        }
    } else if (vType === 'ship') {
        const s = state.ships.find(x => x.id === vehicleId);
        if (s) {
            s.cleanliness = 100;
            if (state.carwash.waxActivated && state.carwash.waxUntil > state.day) {
                s.shinyUntil = state.day + 3;
            }
        }
    } else if (vType === 'bus') {
        const b = state.buses.find(x => x.id === vehicleId);
        if (b) {
            b.cleanliness = 100;
            if (state.carwash.waxActivated && state.carwash.waxUntil > state.day) {
                b.shinyUntil = state.day + 3;
            }
        }
    }

    let vObj = vType === 'truck' ? state.vehicles.find(x=>x.id===vehicleId) : (vType === 'ship' ? state.ships.find(x=>x.id===vehicleId) : state.buses.find(x=>x.id===vehicleId));
    let vName = vObj ? (vObj.spz || vObj.plate || vObj.model) : "Vozidlo";
    pushToTicker(`<b>[FLOTILA]</b> 🚿 Vozidlo ${vName} bylo kompletně umyto a je připraveno na cestu.`, "success");
    notify("AUTOMYČKA", "Vozidlo bylo umyto na 100% čistotu!", "success");
    renderCarwash();
    updateUI();
    saveGame();
}

function upgradeCarwashLevel() {
    if (state.carwash.level >= 5) {
        return notify("AUTOMYČKA", "Myčka už je na maximální úrovni!", "info");
    }

    const cost = CARWASH_COST.level * state.carwash.level;
    if (state.money < cost) {
        return notify("AUTOMYČKA", `Nemáš dost peněz! Potřebuješ ${cost.toLocaleString()} Kč.`, "warning");
    }

    addMoney(-cost, 'asset');
    state.carwash.level++;
    notify("AUTOMYČKA", `Úroveň myčky zvýšena na ${state.carwash.level}!`, "success");
    renderCarwash();
    updateUI();
    saveGame();
}

function buyCarwashWax() {
    if (state.carwash.waxActivated) {
        return notify("AUTOMYČKA", "Voskování je již aktivní!", "info");
    }

    const cost = CARWASH_COST.wax;
    if (state.money < cost) {
        return notify("AUTOMYČKA", `Nemáš dost peněz! Potřebuješ ${cost.toLocaleString()} Kč.`, "warning");
    }

    addMoney(-cost);
    state.carwash.waxActivated = true;
    state.carwash.waxUntil = state.day + 3;
    notify("AUTOMYČKA", "Voskování PREMIUM bylo zakoupeno! Nove umytá vozidla budou mít +5% bonus k zisku na 3 dny.", "success");
    renderCarwash();
    updateUI();
    saveGame();
}

function buyAutoWashStaff() {
    if (state.carwash.autoWashStaff) {
        return notify("AUTOMYČKA", "Automatický personál je již koupen!", "info");
    }

    const cost = CARWASH_COST.staff;
    if (state.money < cost) {
        return notify("AUTOMYČKA", `Nemáš dost peněz! Potřebuješ ${cost.toLocaleString()} Kč.`, "warning");
    }

    addMoney(-cost, 'asset');
    state.carwash.autoWashStaff = true;
    notify("AUTOMYČKA", "Automatický personál koupen! Myčka nyní automaticky umyje každé vozidlo, které klesne pod " + AUTO_WASH_BELOW + " % čistoty.", "success");
    renderCarwash();
    updateUI();
    saveGame();
}

function buyPublicAccessCarwash() {
    if (state.carwash.publicAccess) {
        return notify('AUTOMYČKA', 'Veřejný provoz je již aktivní.', 'info');
    }
    const cost = CARWASH_COST.publicAccess;
    if (state.money < cost) return notify('AUTOMYČKA', `Nemáš ${cost.toLocaleString()} Kč na veřejný provoz.`, 'warning');
    addMoney(-cost, 'asset');
    state.carwash.publicAccess = true;
    notify('AUTOMYČKA', `Automyčka nyní přijímá veřejnost a generuje +${kc(CARWASH_INCOME)}/den.`, 'success');
    renderCarwash();
    updateUI();
    saveGame();
}

function buyRecycleWaterUpgrade() {
    if (state.carwash.recycleWater) {
        return notify('AUTOMYČKA', 'Recyklace vody je již aktivní.', 'info');
    }
    const cost = CARWASH_COST.recycle;
    if (state.money < cost) return notify('AUTOMYČKA', `Nemáš ${cost.toLocaleString()} Kč na recyklaci vody.`, 'warning');
    addMoney(-cost, 'asset');
    state.carwash.recycleWater = true;
    notify('AUTOMYČKA', 'Recyklace vody aktivována! Nyní je mytí zdarma.', 'success');
    renderCarwash();
    updateUI();
    saveGame();
}

