function buyCoffeeVojtaSilent() {
    if (state.money >= 5000) {
        addMoney(-5000);
        if (state.staff.dispatcher && state.staff.dispatcher.active) {
            state.staff.dispatcher.xp = (state.staff.dispatcher.xp || 0) + 20;
            notify("DISPEČINK", "Hlavní dispečer dostal čerstvou kávu! (+20 XP)", "success");
        } else {
            notify("DISPEČINK", "Dispečer není najatý, ale káva provoněla prázdnou kancelář.", "info");
        }
        saveGame();
        renderStaffHire();
    } else {
        notify("CHYBA", "Nedostatek peněz na kávu!", "warning");
    }
}

function buyCoffeeVojta() {
    buyCoffeeVojtaSilent();
    if (megaHqVisualizer) {
        megaHqVisualizer.vojtaDrink = 60;
        megaHqVisualizer.draw();
    }
}

function buyHqUpgrade(id, cost) {
    upgradeHQ(id, cost);
    renderHqFloorDetails();
    if (megaHqVisualizer) megaHqVisualizer.draw();
}

function renderHqFloorDetails() {
    const el = document.getElementById('hq-floor-details');
    if (!el) return;
    
    let key = state.selectedHqFloor || 'office';
    
    if (key === 'garage_workshop') {
        let garageLvl = state.hq.garage || 1;
        let maxCars = state.garageCapacity || 5;
        let garageCost = getGarageSlotCost();
        
        let workshopLvl = state.hq.workshop || 0;
        let workshopUpgrade = HQ_DB.find(x => x.id === 'workshop');
        let workshopCost = workshopUpgrade.baseCost * (workshopLvl + 1);
        
        let fuelLvl = state.hq.fuel_depot || 0;
        let fuelUpgrade = HQ_DB.find(x => x.id === 'fuel_depot');
        let fuelCost = fuelUpgrade.baseCost * (fuelLvl + 1);
        let fuelCap = typeof getFuelTankCapacity === 'function' ? getFuelTankCapacity() : (fuelLvl === 1 ? 10000 : (fuelLvl === 2 ? 25000 : (fuelLvl >= 3 ? 50000 : 5000)));

        let portLvl = state.hq.port_hub || 0;
        let portUpgrade = HQ_DB.find(x => x.id === 'port_hub');
        let portCost = portUpgrade.baseCost * (portLvl + 1);

        let planeLvl = state.hq.airport_hangar || 0;
        let planeUpgrade = HQ_DB.find(x => x.id === 'airport_hangar');
        let planeCost = planeUpgrade.baseCost * (planeLvl + 1);

        let busLvl = state.hq.bus_terminal || 0;
        let busUpgrade = HQ_DB.find(x => x.id === 'bus_terminal');
        let busCost = busUpgrade.baseCost * (busLvl + 1);
        
        el.innerHTML = `
            <h3 style="color:var(--green); margin-top:0; font-size:16px;">🚛 GARÁŽ & DÍLNA</h3>
            <p style="font-size:11px; color:#aaa; margin-bottom:12px;">Spravuj garáže, servis a zámořské terminály.</p>
            
            <div style="background:rgba(0,0,0,0.3); padding:10px; border-radius:6px; margin-bottom:12px; font-size:12px;">
                <div>Kapacita garáže: <b>${state.vehicles.length} / ${maxCars}</b> vozidel</div>
                <div>Kapacita nádrže: <b>${fuelCap.toLocaleString()} l</b></div>
                <div>Sleva na opravy: <b>${workshopLvl * 10}%</b></div>
            </div>
            
            <div style="display:flex; flex-direction:column; gap:8px;">
                <button class="btn btn-xs btn-green" onclick="buyGarageSlot()">
                    ➕ KOUPIT PARKOVACÍ MÍSTO (Stojí: ${garageCost.toLocaleString()} Kč)
                </button>
                <button class="btn btn-xs btn-purple" onclick="buyHqUpgrade('workshop', ${workshopCost})" ${workshopLvl >= 5 ? 'disabled' : ''}>
                    ⚙️ UPGRADE DÍLNA (Lvl ${workshopLvl+1}: ${workshopCost.toLocaleString()} Kč)
                </button>
                <button class="btn btn-xs btn-orange" onclick="buyHqUpgrade('fuel_depot', ${fuelCost})" ${fuelLvl >= 5 ? 'disabled' : ''}>
                    ⛽ UPGRADE NÁDRŽ (Lvl ${fuelLvl+1}: ${fuelCost.toLocaleString()} Kč)
                </button>
                <button class="btn btn-xs btn-blue" onclick="buyHqUpgrade('port_hub', ${portCost})" ${portLvl >= 5 ? 'disabled' : ''}>
                    🚢 DOKY (Lvl ${portLvl+1}: ${portCost.toLocaleString()} Kč)
                </button>
                <button class="btn btn-xs btn-teal" onclick="buyHqUpgrade('airport_hangar', ${planeCost})" ${planeLvl >= 5 ? 'disabled' : ''}>
                    🛫 HANGÁR (Lvl ${planeLvl+1}: ${planeCost.toLocaleString()} Kč)
                </button>
                <button class="btn btn-xs btn-dark" onclick="buyHqUpgrade('bus_terminal', ${busCost})" ${busLvl >= 5 ? 'disabled' : ''}>
                    🚌 BUS TERMINÁL (Lvl ${busLvl+1}: ${busCost.toLocaleString()} Kč)
                </button>
            </div>
        `;
    } 
    else if (key === 'office') {
        let officeLvl = state.hq.office || 0;
        let officeUpgrade = HQ_DB.find(x => x.id === 'office');
        let officeCost = officeUpgrade.baseCost * (officeLvl + 1);
        
        let logLvl = state.hq.logistics_center || 0;
        let logUpgrade = HQ_DB.find(x => x.id === 'logistics_center');
        let logCost = logUpgrade.baseCost * (logLvl + 1);
        
        let relaxLvl = state.hq.relax_zone || 0;
        let relaxUpgrade = HQ_DB.find(x => x.id === 'relax_zone');
        let relaxCost = relaxUpgrade.baseCost * (relaxLvl + 1);
        
        el.innerHTML = `
            <h3 style="color:var(--orange); margin-top:0; font-size:16px;">💼 KANCELÁŘ VEDENÍ</h3>
            <p style="font-size:11px; color:#aaa; margin-bottom:12px;">Zde pracují CEO Radim, Vojtěch a Simona.</p>
            
            <div style="background:rgba(0,0,0,0.3); padding:10px; border-radius:6px; margin-bottom:12px; font-size:12px;">
                <div>Bonus k odměnám: <b>+${getHqBonus('logistics_center')}%</b></div>
                <div>Únava řidičů: <b>-${getHqBonus('relax_zone')}%</b></div>
                <div>Generování reputace: <b>${officeLvl >= OFFICE_REP_FROM ? `+${officeLvl - OFFICE_REP_FROM + 1} denně` : `od úrovně ${OFFICE_REP_FROM}`}</b></div>
            </div>
            
            <div style="display:flex; flex-direction:column; gap:8px;">
                <button class="btn btn-xs btn-orange" onclick="buyHqUpgrade('office', ${officeCost})" ${officeLvl >= 5 ? 'disabled' : ''}>
                    📋 UPGRADE KANCELÁŘ (Lvl ${officeLvl+1}: ${officeCost.toLocaleString()} Kč)
                </button>
                <button class="btn btn-xs btn-green" onclick="buyHqUpgrade('logistics_center', ${logCost})" ${logLvl >= 5 ? 'disabled' : ''}>
                    📦 LOGISTICKÉ CENTRUM (Lvl ${logLvl+1}: ${logCost.toLocaleString()} Kč)
                </button>
                <button class="btn btn-xs btn-blue" onclick="buyHqUpgrade('relax_zone', ${relaxCost})" ${relaxLvl >= 5 ? 'disabled' : ''}>
                    🌴 RELAX ZÓNA (Lvl ${relaxLvl+1}: ${relaxCost.toLocaleString()} Kč)
                </button>
                
                <h4 style="margin:10px 0 5px 0; font-size:11px; color:var(--pink)">MANAŽERSKÉ AKCE</h4>
                <button class="btn btn-xs btn-pink" onclick="buyChocolate()">🍫 ČOKOLÁDA PRO SIMONU (5k Kč)</button>
                <button class="btn btn-xs btn-pink" onclick="buyCoffeeVojta()">☕ KÁVA PRO DISPEČERA (5k Kč)</button>
                <button class="btn btn-xs btn-green" onclick="runAudit()" ${state.staff.accountant.active ? '' : 'disabled'}>🔎 PROVÉST FINANČNÍ AUDIT</button>
            </div>
        `;
    }
    else if (key.startsWith('tower_')) {
        let floorId = parseInt(key.replace('tower_', ''));
        const floor = TOWER_FLOORS_DB.find(f => f.id === floorId);
        if (!floor) return;
        
        state.tower = state.tower || { floors: [], levels: {}, happiness: 80, energy: 80, underConstruction: null };
        state.tower.floors = state.tower.floors || [];
        state.tower.levels = state.tower.levels || {};
        
        const isUnlocked = state.tower.floors.includes(floor.id);
        const isLocked = floor.req && !state.tower.floors.includes(floor.req);
        const lvl = state.tower.levels[floor.id] || 1;
        const isBuilding = state.tower.underConstruction && state.tower.underConstruction.floorId === floor.id;
        const upgradeCost = floor.price * (lvl + 1) * 0.5;
        const canBuy = !isUnlocked && !isLocked && !state.tower.underConstruction && state.money >= floor.price;
        
        let actionBtn = '';
        if (isUnlocked) {
            if (state.tower.energy >= 10) {
                switch(floor.id) {
                    case 1: actionBtn = `<button class="btn btn-xs btn-green" onclick="useTowerFloor(${floor.id})">📡 Sledovat trasy (+${10 * lvl} XP)</button>`; break;
                    case 2: actionBtn = `<button class="btn btn-xs btn-green" onclick="useTowerFloor(${floor.id})">💰 Optimalizace (+${(2500 * lvl).toLocaleString()} Kč)</button>`; break;
                    case 3: actionBtn = `<button class="btn btn-xs btn-green" onclick="useTowerFloor(${floor.id})">🛠️ Servis motoru (+${1 * lvl}% kondice)</button>`; break;
                    case 4: actionBtn = `<button class="btn btn-xs btn-green" onclick="useTowerFloor(${floor.id})">☕ Uvařit kávu (+${5 * lvl} E řidičům)</button>`; break;
                    case 5: actionBtn = `<button class="btn btn-xs btn-green" onclick="useTowerFloor(${floor.id})">🍖 Catering (+${5 * lvl} morálka řidičů)</button>`; break;
                    case 6: actionBtn = `<button class="btn btn-xs btn-green" onclick="useTowerFloor(${floor.id})">💪 Posilovna (+${20 * lvl} XP řidiči)</button>`; break;
                    case 7: actionBtn = `<button class="btn btn-xs btn-green" onclick="useTowerFloor(${floor.id})">🛰️ Test sítí (+${1 * lvl} Reputace)</button>`; break;
                    case 8: actionBtn = `<button class="btn btn-xs btn-green" onclick="useTowerFloor(${floor.id})">💻 Simulátor (+${250 * lvl} výzkum)</button>`; break;
                }
            } else {
                actionBtn = `<span style="color:var(--red); font-size:11px;">Zaměstnanci jsou příliš unavení! Kup jim kávu v Kanceláři.</span>`;
            }
        }
        
        el.innerHTML = `
            <h3 style="color:var(--gold); margin-top:0; font-size:16px;">${floor.icon} ${floor.name.toUpperCase()}</h3>
            <p style="font-size:11px; color:#aaa; margin-bottom:12px;">Bonus: <b>${floor.bonus}</b></p>
            
            ${isUnlocked ? `
                <div style="background:rgba(0,0,0,0.3); padding:10px; border-radius:6px; margin-bottom:12px; font-size:12px;">
                    <div>Úroveň patra: <b>Level ${lvl}</b></div>
                    <div>Stat bonusu: <b>x${lvl} účinnost</b></div>
                </div>
                
                <div style="display:flex; flex-direction:column; gap:8px;">
                    ${actionBtn}
                    ${lvl < 5 ? `<button class="btn btn-xs btn-orange" onclick="upgradeTowerFloor(${floor.id}, ${upgradeCost})">⚡ VYLEPŠIT PATRO (${upgradeCost.toLocaleString()} Kč)</button>` : '<span style="color:var(--gold); font-size:11px; font-weight:bold; text-align:center;">MAXIMÁLNÍ ÚROVEŇ (5)</span>'}
                </div>
            ` : isBuilding ? `
                <div style="background:rgba(255, 157, 0, 0.1); padding:10px; border-radius:6px; margin-bottom:12px; border:1px dashed #ff9d00; text-align:center;">
                    <span style="color:var(--gold); font-size:11px; font-weight:bold; animation:blink 1.5s infinite">🏗️ AKTIVNÍ VÝSTAVBA (${Math.floor(state.tower.underConstruction.progress)}%)</span>
                </div>
            ` : `
                <p style="font-size:12px; color:var(--red); margin:10px 0;">Patro je uzamčené.</p>
                <button class="btn btn-xs btn-gold" onclick="buyTowerFloor(${floor.id})" ${canBuy ? '' : 'disabled'}>
                    🏗️ KOUPIT PATRO (${floor.price.toLocaleString()} Kč)
                </button>
            `}
        `;
    }
}

function simulateMarkets() {
    state.market = state.market || {};
    state.marketPrices = state.marketPrices || { electronics: 1000, food: 200, parts: 500, fresh_food: 300 };
    state.cityPrices = state.cityPrices || {};

    // 5% šance na extrémní globální událost
    let isGlobalCrash = false;
    let isBullMarket = false;
    if (Math.random() < 0.05) {
        if (Math.random() < 0.5) {
            isGlobalCrash = true;
            pushToTicker(`<b>[TRH] 🚨 GLOBÁLNÍ KRACH TRHŮ:</b> Panika na burze srazila ceny akcií, komodit i krypto o 20 %!`, 'danger');
            notify("TRŽNÍ KRACH", "Globální pokles trhů o -20%!", "danger");
            SysLog('TRH', `🚨 GLOBÁLNÍ KRACH: Všechny trhy klesly o 20%.`);
        } else {
            isBullMarket = true;
            pushToTicker(`<b>[TRH] 🚀 BÝČÍ TRH (BULL RUN):</b> Obrovský optimismus vyhnal krypto, akcie a komodity o +20 %!`, 'gold');
            notify("BÝČÍ TRH", "Globální růst trhů o +20%!", "gold");
            SysLog('TRH', `🚀 BÝČÍ TRH: Všechny trhy vyletěly o +20%.`);
        }
    }

    // 1. Finanční a Krypto trhy (state.market)
    Object.keys(state.market).forEach(id => {
        const db = (typeof MARKET_DB !== 'undefined' && MARKET_DB[id]) ? MARKET_DB[id] : { risk: 0.05, drift: 0.001 };
        const m = state.market[id];
        if (!m) return;
        const oldPrice = m.price || 100;
        
        let vol = id === 'crypto' ? 0.15 : (db.risk || 0.05);
        let change = 1 + (Math.random() - 0.5) * (vol * 2) + (db.drift || 0.002);

        if (isGlobalCrash) change *= 0.80;
        if (isBullMarket) change *= 1.20;

        m.price = Math.max(id === 'crypto' ? 15 : 1, Math.round(oldPrice * change * 100) / 100);
        m.history = m.history || [];
        m.history.push(m.price);
        if (m.history.length > 30) m.history.shift();

        let pctDiff = Math.round(((m.price - oldPrice) / oldPrice) * 100);
        if (!isGlobalCrash && !isBullMarket) {
            if (id === 'crypto') {
                if (pctDiff <= -10) {
                    pushToTicker(`<b>[TRH] 🚨 KRYPTO KRACH:</b> JirstanCoin se propadl o ${Math.abs(pctDiff)} %! (Nová cena: ${Math.round(m.price)} Kč)`, 'danger');
                } else if (pctDiff >= 10) {
                    pushToTicker(`<b>[TRH] 🚀 KRYPTO RŮST:</b> JirstanCoin vystřelil o +${pctDiff} %! (Nová cena: ${Math.round(m.price)} Kč)`, 'gold');
                }
            } else if (Math.abs(pctDiff) >= 10) {
                let assetName = db.n || id;
                let tColor = pctDiff > 0 ? 'success' : 'warning';
                pushToTicker(`<b>[TRH] 📈 ZMĚNA:</b> ${assetName} zaznamenal pohyb ${pctDiff > 0 ? '+' : ''}${pctDiff} % (Cena: ${Math.round(m.price)} Kč)`, tColor);
            }
        }
    });

    // 2. Komoditní trhy (Velkosklad & Města)
    const commKeys = ['food', 'parts', 'electronics', 'fresh_food'];
    const commVols = { food: 0.05, parts: 0.05, electronics: 0.08, fresh_food: 0.06 };
    const commNames = { food: 'obilí', parts: 'ocel', electronics: 'elektronika', fresh_food: 'čerstvé potraviny' };

    commKeys.forEach(ck => {
        let oldP = state.marketPrices[ck] || (ck === 'electronics' ? 1000 : (ck === 'parts' ? 500 : (ck === 'fresh_food' ? 300 : 200)));
        let vol = commVols[ck] || 0.05;
        let change = 1 + (Math.random() - 0.5) * (vol * 2);

        if (isGlobalCrash) change *= 0.80;
        if (isBullMarket) change *= 1.20;

        let newP = Math.max(10, Math.round(oldP * change));
        state.marketPrices[ck] = newP;
        
        state.marketHistory = state.marketHistory || {};
        state.marketHistory[ck] = state.marketHistory[ck] || [];
        state.marketHistory[ck].push(newP);
        if (state.marketHistory[ck].length > 30) state.marketHistory[ck].shift();

        let pctDiff = Math.round(((newP - oldP) / oldP) * 100);
        if (!isGlobalCrash && !isBullMarket) {
            if (pctDiff >= 10) {
                if (ck === 'electronics') {
                    pushToTicker(`<b>[TRH] 📈 RŮST:</b> Poptávka po elektronice vystřelila cenu nahoru (+${pctDiff} %)!`, 'gold');
                } else {
                    pushToTicker(`<b>[TRH] 📈 RŮST:</b> Poptávka po komoditě ${commNames[ck]} vzrostla o +${pctDiff} %! (Cena: ${newP} Kč)`, 'success');
                }
            } else if (pctDiff <= -10) {
                pushToTicker(`<b>[TRH] 📉 POKLES:</b> Přebytek komodity ${commNames[ck]} na trhu srazil cenu o ${Math.abs(pctDiff)} %! (Cena: ${newP} Kč)`, 'warning');
            }
        }
    });

    // Lokální ceny v městech s jemným driftem
    if (state.cityPrices) {
        Object.keys(state.cityPrices).forEach(city => {
            let cp = state.cityPrices[city];
            if (cp) {
                ['food', 'parts', 'electronics'].forEach(ck => {
                    if (cp[ck]) {
                        let base = state.marketPrices[ck] || cp[ck];
                        let cityRand = 1 + (Math.random() - 0.5) * 0.06;
                        cp[ck] = Math.max(10, Math.round(base * cityRand));
                    }
                });
            }
        });
    }

    renderInvestments();
    if (document.getElementById('tab-warehouse')?.classList.contains('active')) {
        renderWarehouse();
    }
}

function renderInvestments() {
    const list = document.getElementById('invest-list');
    if(!list) return;
    
    let totalPortfolioVal = 0;
    
    list.innerHTML = Object.keys(MARKET_DB).map(id => {
        const db = MARKET_DB[id]; 
        const m = state.market[id] || { price: db.base, history: [db.base] }; 
        const shares = state.investments[id] || 0;
        const val = shares * m.price;
        totalPortfolioVal += val;

        let prevPrice = m.history && m.history.length > 1 ? m.history[m.history.length - 2] : m.price;
        let diffPct = prevPrice > 0 ? (((m.price - prevPrice) / prevPrice) * 100) : 0;
        let diffColor = diffPct > 0 ? 'var(--green)' : (diffPct < 0 ? 'var(--red)' : '#aaa');
        let diffSign = diffPct > 0 ? '+' : '';

        return `
        <div class="invest-card">
            <div>
                <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
                    <b style="color:${db.color}; font-size:16px; font-family:'Orbitron', sans-serif;">${db.n}</b>
                    <span style="font-size:12px; font-weight:bold; color:${diffColor}; background:rgba(0,0,0,0.3); padding:2px 6px; border-radius:4px;">
                        ${diffSign}${diffPct.toFixed(2)} %
                    </span>
                </div>
                <div style="font-size:13px; color:#fff; font-weight:600;">Kurz: <span style="color:${db.color}">${m.price.toLocaleString(undefined, {minimumFractionDigits:2, maximumFractionDigits:2})} Kč</span> / ks</div>
                <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">${db.desc || 'Kapitálové aktivum'}</div>
            </div>
            
            <div style="text-align:right">
                <div style="color:#fff; font-weight:bold; font-size:16px; font-family:'Rajdhani', sans-serif;">
                    Hodnota: <b style="color:var(--gold)">${Math.floor(val || 0).toLocaleString()} Kč</b>
                </div>
                <div style="font-size:11px; color:#94a3b8; margin-bottom:8px">
                    Vlastníš: <b>${shares.toLocaleString(undefined, {minimumFractionDigits:2, maximumFractionDigits:4})}</b> ks
                </div>
                
                <div class="invest-actions">
                    <button class="btn btn-sm btn-dark" onclick="buyFund('${id}', 50000)" title="Koupit za 50 000 Kč">+50k</button>
                    <button class="btn btn-sm btn-dark" onclick="buyFund('${id}', 250000)" title="Koupit za 250 000 Kč">+250k</button>
                    <button class="btn btn-sm btn-dark" onclick="buyFund('${id}', 1000000)" title="Koupit za 1 000 000 Kč">+1M</button>
                    <button class="btn btn-sm btn-blue" onclick="buyFund('${id}', 'max')" title="Investovat maximum volné hotovosti">MAX</button>
                    ${shares > 0 ? `
                        <button class="btn btn-sm btn-orange" onclick="sellFund('${id}', 0.5)" title="Prodat 50% svých podílů">50%</button>
                        <button class="btn btn-sm btn-red" onclick="sellFund('${id}', 1.0)" title="Prodat veškeré své podíly">VŠE</button>
                    ` : ''}
                </div>
            </div>
        </div>`;
    }).join('');

    const totalEl = document.getElementById('invest-total-val');
    if (totalEl) totalEl.innerText = `${Math.floor(totalPortfolioVal).toLocaleString()} Kč`;
}

function buyFund(id, amount) { 
    state.market = state.market || {};
    state.investments = state.investments || {};
    if (!state.market[id]) return;

    let buyAmount = amount;
    if (amount === 'max') {
        buyAmount = Math.max(0, state.money);
    }
    if (buyAmount <= 0) {
        notify("CHYBA", "Zadej platnou částku!", "warning");
        return;
    }

    if (state.money >= buyAmount) { 
        let fee = Math.floor(buyAmount * 0.015); // 1.5% poplatek
        let investAmount = buyAmount - fee;
        
        addMoney(-buyAmount); 
        
        let priceImpact = 1 + (buyAmount / 25000000); // 1.04 max
        state.market[id].price *= priceImpact;
        
        const boughtShares = investAmount / state.market[id].price;
        state.investments[id] = (state.investments[id] || 0) + boughtShares;
        if (id === 'crypto') state.jirstancoin = state.investments.crypto;

        const assetName = MARKET_DB[id]?.n || id;
        pushToTicker(`<b>[TRH]</b> Nákup ${assetName} za ${buyAmount.toLocaleString()} Kč (+${boughtShares.toFixed(2)} ks).`, 'success');
        notify("BURZA", `Nakoupeno ${assetName} za ${buyAmount.toLocaleString()} Kč!`, "success"); 
        
        renderInvestments(); 
        drawMarketChart();
        saveGame(); 
    } else {
        notify("FINANCE", `Nemáš dost peněz na nákup (${buyAmount.toLocaleString()} Kč)!`, "warning"); 
    }
}

function sellFund(id, fraction = 1.0) { 
    state.market = state.market || {};
    state.investments = state.investments || {};
    const totalShares = state.investments[id] || 0; 
    if(totalShares > 0) { 
        let sharesToSell = totalShares * fraction;
        let rawVal = sharesToSell * state.market[id].price; 
        
        let priceImpact = 1 - (rawVal / 25000000);
        if (priceImpact < 0.7) priceImpact = 0.7;
        state.market[id].price *= priceImpact;
        
        let finalVal = rawVal * priceImpact;
        let fee = Math.floor(finalVal * 0.015);
        let netVal = Math.floor(finalVal - fee);
        
        state.investments[id] = Math.max(0, totalShares - sharesToSell);
        if (id === 'crypto') state.jirstancoin = state.investments.crypto;

        addMoney(netVal); 
        const assetName = MARKET_DB[id]?.n || id;
        pushToTicker(`<b>[TRH]</b> Prodej ${assetName}: Získáno +${netVal.toLocaleString()} Kč.`, 'gold');
        notify("BURZA PRODEJ", `Prodáno ${sharesToSell.toFixed(2)} ks ${assetName} za +${netVal.toLocaleString()} Kč!`, "gold"); 
        
        renderInvestments(); 
        drawMarketChart();
        saveGame(); 
    } 
}
let chartFinance = null;
let chartFuel = null;
let chartWarehouse = null;
let chartMarket = null;
let selectedMarketAsset = 'all';

function getMarketDatasets() {
    if (selectedMarketAsset === 'all') {
        return Object.keys(MARKET_DB).map(id => {
            const m = state.market[id] || { history: [MARKET_DB[id].base] };
            const color = MARKET_DB[id].color || '#00d4ff';
            let bgColor = 'rgba(255, 255, 255, 0.04)';
            if (color.startsWith('#')) {
                const r = parseInt(color.slice(1, 3), 16) || 100;
                const g = parseInt(color.slice(3, 5), 16) || 100;
                const b = parseInt(color.slice(5, 7), 16) || 100;
                bgColor = `rgba(${r}, ${g}, ${b}, 0.08)`;
            }
            return {
                label: MARKET_DB[id].n || id.toUpperCase(),
                data: m.history || [],
                borderColor: color,
                backgroundColor: bgColor,
                borderWidth: 2,
                pointRadius: 2.5,
                pointHoverRadius: 5,
                pointBackgroundColor: color,
                tension: 0.35,
                fill: true
            };
        });
    } else {
        const id = selectedMarketAsset;
        const db = MARKET_DB[id] || { n: id, color: '#00d4ff', base: 100 };
        const m = state.market[id] || { history: [db.base] };
        const color = db.color || '#00d4ff';
        let bgColor = 'rgba(0, 212, 255, 0.15)';
        if (color.startsWith('#')) {
            const r = parseInt(color.slice(1, 3), 16) || 100;
            const g = parseInt(color.slice(3, 5), 16) || 100;
            const b = parseInt(color.slice(5, 7), 16) || 100;
            bgColor = `rgba(${r}, ${g}, ${b}, 0.2)`;
        }
        return [{
            label: db.n || id.toUpperCase(),
            data: m.history || [],
            borderColor: color,
            backgroundColor: bgColor,
            borderWidth: 3,
            pointRadius: 4,
            pointHoverRadius: 7,
            pointBackgroundColor: color,
            tension: 0.35,
            fill: true
        }];
    }
}
window.getMarketDatasets = getMarketDatasets;

function selectMarketAsset(assetId) {
    selectedMarketAsset = assetId;
    document.querySelectorAll('.market-tab-btn').forEach(btn => {
        btn.classList.remove('active');
        btn.style.background = 'rgba(0,0,0,0.4)';
        btn.style.borderColor = 'rgba(255,255,255,0.1)';
        btn.style.color = '#94a3b8';
    });
    const activeBtn = document.getElementById('m-btn-' + assetId);
    if (activeBtn) {
        activeBtn.classList.add('active');
        activeBtn.style.background = 'rgba(0, 212, 255, 0.2)';
        activeBtn.style.borderColor = 'var(--cyan)';
        activeBtn.style.color = '#fff';
    }
    drawMarketChart();
}
window.selectMarketAsset = selectMarketAsset;

function initCharts() {
    // 1. Finance Chart (Stats tab) - Čistě historie firemní hotovosti (Kč)
    const financeCanvas = document.getElementById('finance-chart');
    if (financeCanvas && !chartFinance) {
        state.financeHistory = state.financeHistory || { money: [state.money], day: [state.day] };
        chartFinance = new Chart(financeCanvas, {
            type: 'line',
            data: {
                labels: state.financeHistory.day.map(d => `Den ${d}`),
                datasets: [
                    {
                        label: 'Firemní hotovost (Kč)',
                        data: state.financeHistory.money,
                        borderColor: '#00f260', // Neon green
                        backgroundColor: 'rgba(0, 242, 96, 0.08)',
                        borderWidth: 2.5,
                        tension: 0.35,
                        fill: true
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { labels: { color: '#94a3b8', font: { family: 'Rajdhani', size: 12, weight: 'bold' } } },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return `Hotovost: ${Number(context.raw).toLocaleString()} Kč`;
                            }
                        }
                    }
                },
                scales: {
                    x: { grid: { color: 'rgba(255, 255, 255, 0.05)' }, ticks: { color: '#94a3b8' } },
                    y: {
                        grid: { color: 'rgba(255, 255, 255, 0.05)' },
                        ticks: {
                            color: '#00f260',
                            callback: function(value) {
                                return value.toLocaleString() + ' Kč';
                            }
                        }
                    }
                }
            }
        });
    }

    // 2. Fuel Chart (Bank/Finance tab)
    const fuelCanvas = document.getElementById('fuel-chart');
    if (fuelCanvas && !chartFuel) {
        chartFuel = new Chart(fuelCanvas, {
            type: 'line',
            data: {
                labels: fuelHistory.map((_, i) => `D${i + 1}`),
                datasets: [{
                    label: 'Cena nafty (Kč/l)',
                    data: fuelHistory,
                    borderColor: '#ff9d00', // Gold/orange
                    backgroundColor: 'rgba(255, 157, 0, 0.15)',
                    borderWidth: 2.5,
                    pointRadius: 3,
                    pointHoverRadius: 6,
                    pointBackgroundColor: '#ff9d00',
                    tension: 0.35,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: function(ctx) { return `Nafta: ${Number(ctx.raw).toFixed(2)} Kč/l`; }
                        }
                    }
                },
                scales: {
                    x: { 
                        grid: { color: 'rgba(255, 255, 255, 0.05)' }, 
                        ticks: { maxTicksLimit: 6, color: '#94a3b8', font: { family: 'Rajdhani', size: 11 } } 
                    },
                    y: { 
                        grid: { color: 'rgba(255, 255, 255, 0.05)' }, 
                        ticks: { 
                            color: '#ff9d00', 
                            font: { family: 'Rajdhani', size: 12 },
                            callback: function(v) { return v + ' Kč'; }
                        } 
                    }
                }
            }
        });
    }

    // 3. Warehouse Chart (Warehouse tab)
    const warehouseCanvas = document.getElementById('warehouse-chart');
    if (warehouseCanvas && !chartWarehouse) {
        state.warehouseHistory = state.warehouseHistory || { capacity: [state.warehouse.capacity], stock: [0], day: [state.day] };
        chartWarehouse = new Chart(warehouseCanvas, {
            type: 'line',
            data: {
                labels: state.warehouseHistory.day.map(d => `Den ${d}`),
                datasets: [
                    {
                        label: 'Celkové zásoby (ks)',
                        data: state.warehouseHistory.stock,
                        borderColor: '#ff9d00', // Neon orange
                        backgroundColor: 'rgba(255, 157, 0, 0.05)',
                        borderWidth: 2,
                        tension: 0.4,
                        fill: true
                    },
                    {
                        label: 'Celková kapacita (ks)',
                        data: state.warehouseHistory.capacity,
                        borderColor: '#00d4ff', // Cyan
                        backgroundColor: 'transparent',
                        borderWidth: 1.5,
                        borderDash: [5, 5],
                        tension: 0.1
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { labels: { color: '#94a3b8', font: { family: 'Rajdhani', size: 12 } } }
                },
                scales: {
                    x: { grid: { color: 'rgba(255, 255, 255, 0.05)' }, ticks: { color: '#94a3b8' } },
                    y: { grid: { color: 'rgba(255, 255, 255, 0.05)' }, ticks: { color: '#94a3b8' } }
                }
            }
        });
    }

    // 4. Market Chart (Trading Terminal tab)
    const marketCanvas = document.getElementById('market-chart');
    if (marketCanvas && !chartMarket) {
        chartMarket = new Chart(marketCanvas, {
            type: 'line',
            data: {
                labels: Array.from({ length: 30 }, (_, i) => `D${i + 1}`),
                datasets: getMarketDatasets()
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: function(ctx) {
                                return `${ctx.dataset.label}: ${Number(ctx.raw).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})} Kč`;
                            }
                        }
                    }
                },
                scales: {
                    x: { 
                        grid: { color: 'rgba(255, 255, 255, 0.05)' }, 
                        ticks: { maxTicksLimit: 8, color: '#94a3b8', font: { family: 'Rajdhani', size: 11 } } 
                    },
                    y: { 
                        type: selectedMarketAsset === 'all' ? 'logarithmic' : 'linear',
                        grid: { color: 'rgba(255, 255, 255, 0.05)' }, 
                        ticks: { 
                            color: '#94a3b8',
                            font: { family: 'Rajdhani', size: 12 },
                            callback: function(val) {
                                if (val >= 1000000) return (val / 1000000).toFixed(1) + 'M Kč';
                                if (val >= 1000) return (val / 1000).toFixed(0) + 'k Kč';
                                return Number(val).toLocaleString() + ' Kč';
                            }
                        } 
                    }
                }
            }
        });
    }
}

function drawMarketChart() {
    if (!chartMarket) {
        initCharts();
    } else {
        chartMarket.data.datasets = getMarketDatasets();
        chartMarket.options.scales.y.type = selectedMarketAsset === 'all' ? 'logarithmic' : 'linear';
        chartMarket.update();
    }
}

function drawFuelChart() {
    if (!chartFuel) {
        initCharts();
    } else {
        chartFuel.data.labels = fuelHistory.map((_, i) => `${i + 1}`);
        chartFuel.data.datasets[0].data = fuelHistory;
        chartFuel.update();
    }
}

function drawWarehouseChart() {
    if (!chartWarehouse) {
        initCharts();
    } else {
        state.warehouseHistory = state.warehouseHistory || { capacity: [state.warehouse.capacity], stock: [0], day: [state.day] };
        chartWarehouse.data.labels = state.warehouseHistory.day.map(d => `Den ${d}`);
        chartWarehouse.data.datasets[0].data = state.warehouseHistory.stock;
        chartWarehouse.data.datasets[1].data = state.warehouseHistory.capacity;
        chartWarehouse.update();
    }
}

function drawFinanceChart() {
    if (!chartFinance) {
        initCharts();
    } else {
        state.financeHistory = state.financeHistory || { money: [state.money], day: [state.day] };
        chartFinance.data.labels = state.financeHistory.day.map(d => `Den ${d}`);
        if (chartFinance.data.datasets && chartFinance.data.datasets[0]) {
            chartFinance.data.datasets[0].data = state.financeHistory.money;
        }
        chartFinance.update();
    }
}

function updateDebtSum() {
    state.loans = state.loans || { overdraft: 0, dev: [], shark: null };
    let devSum = 0;
    if (state.loans.dev) {
        state.loans.dev.forEach(l => devSum += l.amount);
    }
    let sharkSum = state.loans.shark ? state.loans.shark.amount : 0;
    state.debt = Math.floor(state.loans.overdraft + devSum + sharkSum);
}

// Jaká část uložených peněz je opravdu tvoje (zbytek je krytý dluhem a úrok nenese).
function getOwnSavingsShare() {
    updateDebtSum();
    const saved = (state.bankDeposit || 0) + (state.termDeposits || []).reduce((sum, d) => sum + (d.initialAmount || 0), 0);
    if (saved <= 0) return 1;
    return Math.max(0, Math.min(1, 1 - (state.debt || 0) / saved));
}

function getTermDepositPayout(d) {
    return Math.floor(d.initialAmount + d.initialAmount * (d.rate - 1) * getOwnSavingsShare() * getGlobalFx().interest);
}

// Výtěžek exekuce: nejdřív srovná mínus na účtu, pak úvěr, za který věc ručila, a potom ostatní dluhy. Zbytek dostane firma.
function settleWithSeizure(value, seizedId) {
    state.loans = state.loans || { overdraft: 0, dev: [], shark: null };
    let rest = Math.max(0, Math.floor(value || 0));
    let paidDebt = 0;
    const cover = (owed) => { const p = Math.min(rest, Math.max(0, owed)); rest -= p; paidDebt += p; return p; };

    if (state.money < 0) {
        const p = Math.min(rest, Math.ceil(-state.money));
        rest -= p;
        state.money += p;
    }
    const loans = state.loans.dev || [];
    const isCollateral = l => seizedId !== null && seizedId !== undefined && String(l.collateralVehicleId) === String(seizedId);
    loans.filter(isCollateral).forEach(l => { l.amount -= cover(l.amount); });
    if (state.loans.overdraft > 0) state.loans.overdraft -= cover(state.loans.overdraft);
    if (state.loans.shark) {
        state.loans.shark.amount -= cover(state.loans.shark.amount);
        if (state.loans.shark.amount <= 0) state.loans.shark = null;
    }
    loans.forEach(l => { l.amount -= cover(l.amount); });
    state.loans.dev = loans.filter(l => l.amount > 0);
    if (rest > 0) state.money += rest;
    updateDebtSum();
    updateUI();
    let text = paidDebt > 0 ? `Dluhy klesly o ${Math.floor(paidDebt).toLocaleString()} Kč.` : 'Výtěžek šel na srovnání účtu.';
    if (rest > 0) text += ` Zbytek ${rest.toLocaleString()} Kč ti zůstal.`;
    return text;
}

function payLoan(amount) {
    state.loans = state.loans || { overdraft: 0, dev: [], shark: null };
    let totalPaid = 0;
    
    // Repay overdraft first
    if (state.loans.overdraft > 0) {
        let repayAmt = amount === 'all' ? state.loans.overdraft : Math.min(amount, state.loans.overdraft);
        if (state.money >= repayAmt) {
            state.loans.overdraft -= repayAmt;
            addMoney(-repayAmt);
            totalPaid += repayAmt;
            if (amount !== 'all') amount -= repayAmt;
        }
    }
    
    // Repay Usurer second
    if (state.loans.shark && (amount === 'all' || amount > 0)) {
        let repayAmt = amount === 'all' ? state.loans.shark.amount : Math.min(amount, state.loans.shark.amount);
        if (state.money >= repayAmt) {
            state.loans.shark.amount -= repayAmt;
            addMoney(-repayAmt);
            totalPaid += repayAmt;
            if (state.loans.shark.amount <= 0) state.loans.shark = null;
            if (amount !== 'all') amount -= repayAmt;
        }
    }
    
    // Repay Dev loans last
    if (state.loans.dev && state.loans.dev.length > 0 && (amount === 'all' || amount > 0)) {
        for (let i = state.loans.dev.length - 1; i >= 0; i--) {
            let loan = state.loans.dev[i];
            let repayAmt = amount === 'all' ? loan.amount : Math.min(amount, loan.amount);
            if (state.money >= repayAmt) {
                loan.amount -= repayAmt;
                addMoney(-repayAmt);
                totalPaid += repayAmt;
                if (loan.amount <= 0) {
                    state.loans.dev.splice(i, 1);
                }
                if (amount !== 'all') amount -= repayAmt;
                if (amount !== 'all' && amount <= 0) break;
            }
        }
    }
    
    updateDebtSum();
    updateUI();
    if (totalPaid > 0) {
        notify("SPLÁTKA", `Splatil jsi ${totalPaid.toLocaleString()} Kč ze svých úvěrů.`, "success");
        pushToTicker(`<b>BANKA:</b> Splaceno ${totalPaid.toLocaleString()} Kč ze zřízených úvěrů.`, "success");
    } else {
        notify("BANKA", "Nemáš žádné dluhy nebo nedostatek peněz k zaplacení.", "warning");
    }
}

// === KONTOKORENT MODAL & LOGIC ===
function openOverdraftModal() {
    state.loans = state.loans || { overdraft: 0, dev: [], shark: null };
    let compVal = getCompanyValue();
    let maxLimit = Math.floor(compVal * 0.20);
    let currentDrawn = state.loans.overdraft;
    let avail = Math.max(0, maxLimit - currentDrawn);
    
    showModal(`
        <h2>💳 KONTOKORENTNÍ REZERVA</h2>
        <p style="color:var(--text-muted)">Kontokorent je okamžitý finanční polštář s denním úročením 0.5%. Nemá fixní splátkový kalendář a lze jej čerpat i splácet kdykoliv.</p>
        <div style="background:rgba(0,0,0,0.4); padding:15px; border-radius:8px; border:1px solid var(--border-light); margin-bottom:20px">
            <div style="display:flex; justify-content:space-between; margin-bottom:8px"><span>Maximální limit (20% firmy):</span><b style="color:white">${maxLimit.toLocaleString()} Kč</b></div>
            <div style="display:flex; justify-content:space-between; margin-bottom:8px"><span>Aktuálně vyčerpáno:</span><b style="color:var(--red)">${currentDrawn.toLocaleString()} Kč</b></div>
            <div style="display:flex; justify-content:space-between"><span>Dostupná rezerva k čerpání:</span><b style="color:var(--green)">${avail.toLocaleString()} Kč</b></div>
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:15px; margin-bottom:15px">
            <div>
                <label style="font-size:12px; color:var(--text-muted)">ČERPAT HOTOVOST (Kč):</label>
                <div style="display:flex; gap:8px; margin-top:5px">
                    <input type="number" id="od-draw-amt" class="form-input" style="background:rgba(0,0,0,0.5); border:1px solid var(--border-light); color:white; padding:8px; border-radius:4px; flex:1" placeholder="Částka...">
                    <button class="btn btn-orange btn-sm" style="margin:0; width:auto" onclick="drawOverdraft()">ČERPAT</button>
                </div>
            </div>
            <div>
                <label style="font-size:12px; color:var(--text-muted)">SPLATIT HOTOVOST (Kč):</label>
                <div style="display:flex; gap:8px; margin-top:5px">
                    <input type="number" id="od-repay-amt" class="form-input" style="background:rgba(0,0,0,0.5); border:1px solid var(--border-light); color:white; padding:8px; border-radius:4px; flex:1" placeholder="Částka...">
                    <button class="btn btn-green btn-sm" style="margin:0; width:auto" onclick="repayOverdraft()">SPLATIT</button>
                </div>
            </div>
        </div>
        <button class="btn btn-dark" style="margin-top:15px" onclick="closeModal()">ZAVŘÍT</button>
    `);
}

function drawOverdraft() {
    let amt = parseInt(document.getElementById('od-draw-amt').value);
    if (isNaN(amt) || amt <= 0) return notify("CHYBA", "Zadej platnou částku.", "warning");
    
    state.loans = state.loans || { overdraft: 0, dev: [], shark: null };
    let compVal = getCompanyValue();
    let maxLimit = Math.floor(compVal * 0.20);
    let currentDrawn = state.loans.overdraft;
    
    if (currentDrawn + amt > maxLimit) {
        return notify("LIMIT PŘEKROČEN", "Částka překračuje tvůj maximální limit kontokorentu.", "danger");
    }
    
    state.loans.overdraft += amt;
    addMoney(amt);
    updateDebtSum();
    updateUI();
    closeModal();
    notify("KONTOKORENT", `Vyčerpáno +${amt.toLocaleString()} Kč z rezervy.`, "success");
    pushToTicker(`<b>KONTOKORENT:</b> Čerpáno ${amt.toLocaleString()} Kč z rezervy.`, "info");
}

function repayOverdraft() {
    let amt = parseInt(document.getElementById('od-repay-amt').value);
    if (isNaN(amt) || amt <= 0) return notify("CHYBA", "Zadej platnou částku.", "warning");
    
    state.loans = state.loans || { overdraft: 0, dev: [], shark: null };
    let currentDrawn = state.loans.overdraft;
    
    let payAmt = Math.min(amt, currentDrawn);
    if (state.money < payAmt) return notify("NEDOSTATEK FINANCÍ", "Nemáš dostatek hotovosti na splacení této částky.", "danger");
    
    state.loans.overdraft -= payAmt;
    addMoney(-payAmt);
    updateDebtSum();
    updateUI();
    closeModal();
    notify("KONTOKORENT", `Splatil jsi ${payAmt.toLocaleString()} Kč z kontokorentu.`, "success");
    pushToTicker(`<b>KONTOKORENT:</b> Splaceno ${payAmt.toLocaleString()} Kč.`, "success");
}

// === ROZVOJOVÝ ÚVĚR MODAL & LOGIC ===
function openDevLoanModal() {
    state.loans = state.loans || { overdraft: 0, dev: [], shark: null };
    let compVal = getCompanyValue();
    let maxLimit = compVal * 0.5;
    let availLimit = Math.max(0, maxLimit - state.debt);
    
    // Get list of eligible vehicles (not already collateralized)
    let collateralizedIds = (state.loans.dev || []).map(l => String(l.collateralVehicleId));
    let eligibleVehicles = (state.vehicles || []).filter(v => !collateralizedIds.includes(String(v.id)) && !v.job);
    
    let activeLoansHtml = '';
    if (state.loans.dev && state.loans.dev.length > 0) {
        activeLoansHtml = '<h3>AKTIVNÍ ROZVOJOVÉ ÚVĚRY</h3>';
        state.loans.dev.forEach(l => {
            activeLoansHtml += `
                <div style="background:rgba(0,212,255,0.05); border:1px solid var(--border-light); padding:12px; border-radius:6px; margin-bottom:8px; display:flex; justify-content:space-between; align-items:center">
                    <div>
                        <div style="font-weight:bold; color:white">Zůstatek: ${Math.floor(l.amount).toLocaleString()} Kč</div>
                        <div style="font-size:11px; color:var(--text-muted)">Ručení: <b>${l.collateralVehicleModel}</b> | Splátka: ${l.dailyRepayment.toLocaleString()} Kč/den</div>
                    </div>
                    <div style="font-size:12px; background:var(--blue); color:black; padding:2px 8px; border-radius:4px; font-weight:bold">
                        Zbývá: ${l.daysRemaining} dní
                    </div>
                </div>
            `;
        });
    } else {
        activeLoansHtml = '<p style="color:var(--text-muted); font-size:13px">Nemáš žádné aktivní rozvojové úvěry.</p>';
    }
    
    let vehicleSelectHtml = eligibleVehicles.map(v => `<option value="${v.id}">${v.model} (${v.loc})</option>`).join('');
    if (!vehicleSelectHtml) {
        vehicleSelectHtml = '<option value="" disabled>Žádné dostupné volné vozidlo v dílně k ručení</option>';
    }
    
    showModal(`
        <h2>🏗️ ROZVOJOVÉ ÚVĚRY</h2>
        <p style="color:var(--text-muted)">Úvěry pro rozvoj flotily s nízkým úrokem. Vyžadují ručení konkrétním vozidlem. Splatnost je 10 dní, splátky se strhávají automaticky každý den. Při nedostatku peněz je ručené vozidlo okamžitě exekuováno!</p>
        
        <div class="grid" style="grid-template-columns:1.2fr 1fr; gap:20px; margin-bottom:15px">
            <div>
                ${activeLoansHtml}
            </div>
            <div style="background:rgba(0,0,0,0.3); padding:15px; border-radius:8px; border:1px solid var(--border-light)">
                <h3 style="margin-top:0; color:var(--blue)">ZŘÍDIT NOVÝ ÚVĚR</h3>
                <div style="font-size:12px; color:var(--text-muted); margin-bottom:8px">Volná bonita úvěrů: <b style="color:var(--green)">${availLimit.toLocaleString()} Kč</b></div>
                
                <div style="margin-bottom:10px">
                    <label style="font-size:11px; color:var(--text-muted)">ČÁSTKA ÚVĚRU (Kč):</label>
                    <input type="number" id="dev-loan-amt" class="form-input" style="background:rgba(0,0,0,0.5); border:1px solid var(--border-light); color:white; padding:8px; border-radius:4px; width:100%; margin-top:4px" placeholder="Zadej částku...">
                </div>
                
                <div style="margin-bottom:15px">
                    <label style="font-size:11px; color:var(--text-muted)">VYBRAT VOZIDLO JAKO RUČENÍ:</label>
                    <select id="dev-loan-vehicle" style="background:rgba(6,12,24,0.9); border:1px solid var(--border-light); color:white; padding:8px; border-radius:4px; width:100%; margin-top:4px">
                        ${vehicleSelectHtml}
                    </select>
                </div>
                
                <button class="btn btn-blue" onclick="createDevLoan()">ZŘÍDIT ÚVĚR</button>
            </div>
        </div>
        <button class="btn btn-dark" onclick="closeModal()">ZAVŘÍT</button>
    `);
}

function createDevLoan() {
    let amt = parseInt(document.getElementById('dev-loan-amt').value);
    let vid = document.getElementById('dev-loan-vehicle').value;
    
    if (isNaN(amt) || amt <= 0) return notify("CHYBA", "Zadej platnou částku.", "warning");
    if (!vid) return notify("CHYBA", "Musíš vybrat vozidlo k ručení.", "warning");
    
    state.loans = state.loans || { overdraft: 0, dev: [], shark: null };
    let compVal = getCompanyValue();
    let maxLimit = compVal * 0.5;
    let availLimit = Math.max(0, maxLimit - state.debt);
    
    if (amt > availLimit) return notify("BONITA ZAMÍTNUTA", "Částka překračuje tvůj volný úvěrový limit.", "danger");
    
    let v = (state.vehicles || []).find(x => String(x.id) === String(vid));
    if (!v) return notify("CHYBA", "Vozidlo k ručení nebylo nalezeno.", "danger");
    
    // Add loan
    state.loans.dev.push({
        id: Date.now(),
        amount: Math.round(amt * 1.05), // 5% flat interest added
        initialAmount: Math.round(amt * 1.05),
        collateralVehicleId: v.id,
        collateralVehicleModel: `${v.model} (${v.loc})`,
        daysRemaining: 10,
        dailyRepayment: Math.floor(Math.round(amt * 1.05) / 10)
    });
    
    addMoney(amt);
    updateDebtSum();
    updateUI();
    closeModal();
    notify("ÚVĚR ZŘÍZEN", `Zřízen rozvojový úvěr s ručením ${v.model}. Získáno +${amt.toLocaleString()} Kč.`, "success");
    pushToTicker(`<b>BANKA:</b> Zřízen rozvojový úvěr s ručením ${v.model}.`, "success");
}

// === LICHVÁŘ MODAL & LOGIC ===
function openUsurerModal() {
    state.loans = state.loans || { overdraft: 0, dev: [], shark: null };
    let active = state.loans.shark;
    
    let innerHtml = '';
    if (active) {
        innerHtml = `
            <div style="background:rgba(255,42,85,0.05); border:1px solid var(--red); padding:20px; border-radius:8px; margin-bottom:20px">
                <h3 style="margin-top:0; color:var(--red)">AKTIVNÍ DLUH U LICHVÁŘE</h3>
                <div style="font-size:28px; font-weight:bold; color:white; margin-bottom:10px">${Math.floor(active.amount).toLocaleString()} Kč</div>
                <p>Do splacení zbývá: <b style="color:var(--orange)">${active.daysRemaining} dní</b></p>
                <div style="font-size:11px; color:var(--text-muted); margin-bottom:15px">Pokud neodevzdáš celou částku do vypršení lhůty, lichváři si naúčtují 50% tvé flotily!</div>
                
                <div style="display:flex; gap:8px">
                    <button class="btn btn-green" onclick="repayShark()">SPLACENÍ LICHVÁŘI (${Math.floor(active.amount).toLocaleString()} Kč)</button>
                </div>
            </div>
        `;
    } else {
        innerHtml = `
            <p style="color:var(--text-muted); font-size:13px">Lichvář ti půjčí okamžitě peníze bez ověřování bonity, ale s likvidačními podmínkami.</p>
            <div class="grid" style="grid-template-columns:1fr 1fr; gap:15px; margin-bottom:20px">
                <div style="background:rgba(255,42,85,0.03); border:1px solid rgba(255,42,85,0.1); padding:15px; border-radius:6px; text-align:center">
                    <h3 style="color:white; margin-top:0">PŮJČKA BRATŘÍ</h3>
                    <div style="font-size:24px; font-weight:bold; color:var(--red); margin-bottom:8px">1 000 000 Kč</div>
                    <div style="font-size:11px; color:var(--text-muted); margin-bottom:15px">Splatnost: 5 dní | Vrátit: 1.1M Kč + 2% denní úrok</div>
                    <button class="btn btn-red btn-sm" onclick="drawShark(1000000)">ČERPAT 1M</button>
                </div>
                <div style="background:rgba(255,42,85,0.03); border:1px solid rgba(255,42,85,0.1); padding:15px; border-radius:6px; text-align:center">
                    <h3 style="color:white; margin-top:0">LICHVA MAX</h3>
                    <div style="font-size:24px; font-weight:bold; color:var(--red); margin-bottom:8px">2 000 000 Kč</div>
                    <div style="font-size:11px; color:var(--text-muted); margin-bottom:15px">Splatnost: 5 dní | Vrátit: 2.2M Kč + 2% denní úrok</div>
                    <button class="btn btn-red btn-sm" onclick="drawShark(2000000)">ČERPAT 2M</button>
                </div>
            </div>
        `;
    }
    
    showModal(`
        <h2>☠️ LICHVÁŘ ("Temná ulička")</h2>
        ${innerHtml}
        <button class="btn btn-dark" onclick="closeModal()">ZAVŘÍT</button>
    `);
}

function drawShark(amount) {
    state.loans = state.loans || { overdraft: 0, dev: [], shark: null };
    if (state.loans.shark) return notify("CHYBA", "Už máš aktivní půjčku u lichváře.", "warning");
    
    state.loans.shark = {
        amount: amount * 1.10, // 10% flat fee added immediately
        daysRemaining: 5
    };
    
    addMoney(amount);
    updateDebtSum();
    updateUI();
    closeModal();
    notify("LICHVÁŘ", "Půjčil sis peníze od lichváře. Radši je včas vrať!", "danger");
    pushToTicker(`<b>LICHVÁŘ:</b> Načerpána krizová půjčka ${amount.toLocaleString()} Kč z temné uličky.`, "danger");
}

function repayShark() {
    state.loans = state.loans || { overdraft: 0, dev: [], shark: null };
    let active = state.loans.shark;
    if (!active) return;
    
    if (state.money >= active.amount) {
        addMoney(-active.amount);
        state.loans.shark = null;
        updateDebtSum();
        updateUI();
        closeModal();
        notify("DLUH SPLACEN", "Lichvářský dluh byl plně splacen!", "success");
        pushToTicker(`<b>LICHVÁŘ:</b> Dluh byl plně splacen a zlikvidován.`, "success");
    } else {
        notify("NEDOSTATEK FINANCÍ", "Nemáš dostatek hotovosti na splacení dluhu u lichváře.", "danger");
    }
}


