function hourly() {
    SysLog('TICK', `⏱️ Nová herní hodina: ${String(state.hour).padStart(2,'0')}:00 (Den ${state.day})`);

    processTransfers(); // auta objednaná k převozu přes oceán
    rivalsHourly();
    serviceHourly(); // zákazníci autoservisu (opravny.js)

    // 1. Idle & resting driver passive energy regeneration
    const absTime = state.day * 1440 + state.hour * 60 + state.minute;
    (state.drivers || []).forEach(d => {
        const assignedVehicle = (state.vehicles || []).find(v => v.driverId == d.id && v.job);
        if (!assignedVehicle) {
            if (d.restUntil && d.restUntil <= absTime) {
                d.restUntil = 0;
                d.energy = 100;
                SysLog('HR', `💤 ${driverWord(d)} ${d.name} se ${bySex(d, 'probudil', 'probudila')} z odpočinku. Energie: 100%.`);
            } else if (!d.restUntil || d.restUntil <= absTime) {
                if (d.energy < 100) {
                    d.energy = Math.min(100, d.energy + 8);
                    SysLog('HR', `⚡ ${driverWord(d)} ${d.name} v depu ${bySex(d, 'regeneroval', 'regenerovala')} energii (+8% -> ${Math.floor(d.energy)}%).`);
                }
            }
        }
    });

    // 2. Fuel price market shift
    if (state.jirstanPressure && state.jirstanPressure.eventType === 'fuel_monopoly') {
        state.fuelPrice = 45.00;
    } else {
        state.fuelPrice = Math.max(29.5, Math.min(45, Number(state.fuelPrice || 35.5) + (Math.random() - 0.5) * 1.5));
    }
    fuelHistory.push(state.fuelPrice); if (fuelHistory.length > 24) fuelHistory.shift();
    updateFuelUI();
    if (document.getElementById('tab-bank') && document.getElementById('tab-bank').classList.contains('active')) drawFuelChart();
    
    // 3. Jirstan Tower Hourly Simulation
    state.tower = state.tower || { floors: [], levels: {}, happiness: 80, energy: 80 };
    state.tower.energy = Math.max(0, state.tower.energy - 1);
    if (state.tower.energy < 20) {
        state.tower.happiness = Math.max(0, state.tower.happiness - 1);
    } else if (state.tower.energy > 80) {
        state.tower.happiness = Math.min(100, state.tower.happiness + 0.5);
    }
    SysLog('VĚŽ', `Tower vitals: Energie ${state.tower.energy}%, Spokojenost ${Math.floor(state.tower.happiness)}%`);
    if (document.getElementById('tab-tower') && document.getElementById('tab-tower').classList.contains('active')) renderTower();
    
    // 4. Dispečer aktualizuje burzu zakázek
    if (state.staff && state.staff.dispatcher && state.staff.dispatcher.active) {
        let refreshRate = Math.max(1, 6 - Math.floor((state.staff.dispatcher.level || 1) / 2));
        if (state.hour % refreshRate === 0) {
            renewOffers();
            pushToTicker(`<b>DISPEČINK:</b> Hlavní dispečer prohledal trh a aktualizoval Burzu zakázek.`, "info");
            SysLog('DISPEČINK', `Hlavní dispečer prohledal trh (Lvl ${state.staff.dispatcher.level||1}) - burza obnovena.`);
        }
    }

    // 5. Automatická údržba a tankování vozidel (Zamezení uvíznutí flotily)
    if (state.vehicles && Array.isArray(state.vehicles)) {
        const machines = [...state.vehicles.map(v => [v, 'truck']), ...(state.ships || []).map(v => [v, 'ship']), ...(state.planes || []).map(v => [v, 'plane'])];
        machines.forEach(([v, kind]) => {
            // Servis při poruše nebo opotřebení
            if (v.isBroken || v.cond < 40 || v.wear > 60) {
                const repairCost = getAutoServiceCost(v);
                if (state.money >= repairCost) {
                    addMoney(-repairCost);
                    v.cond = 100;
                    v.wear = 0;
                    v.isBroken = false;
                    gainStaffXP('mechanic', 5);
                    SysLog('DÍLNA', `🔧 Proveden servis stroje ${v.model} za ${repairCost.toLocaleString('cs-CZ')} Kč.`);
                } else if (state.money > 1000) {
                    let partial = Math.min(state.money, 5000);
                    addMoney(-partial);
                    if (typeof v.wear !== 'number') v.wear = 0;
                    v.cond = Math.max(v.cond, 70);
                    v.wear = Math.min(v.wear, 30);
                    v.isBroken = false;
                    SysLog('DÍLNA', `🔧 Nouzový servis vozu ${v.model} - vozidlo zprovozněno.`);
                }
            }

            // Dotankování při nízké hladině paliva
            if (v.fuel < 15) {
                if (refuelVehicle(v, kind)) {
                    SysLog('FLOTILA', `⛽ ${v.model} dotankoval, v nádrži má ${Math.floor(v.fuel)} %.`);
                } else if (kind === 'truck' && v.fuel <= 0 && v.job && v.emergencyFuelDay !== state.day) {
                    // Bez paliva i peněz: 1x denně přijede nouzová cisterna na dluh, aby se firma mohla odrazit ode dna
                    const litres = 30;
                    const emergencyCost = Math.ceil(litres * getFuelUnitPrice() * 1.5);
                    v.fuel = Math.min(100, litres / getTankLitres(v) * 100);
                    v.emergencyFuelDay = state.day;
                    state.loans = state.loans || { overdraft: 0, dev: [], shark: null };
                    state.loans.overdraft += emergencyCost;
                    updateDebtSum();
                    notify("NOUZOVÁ CISTERNA", `${v.model} stál bez paliva. Dostal ${cs(litres)} l na dluh (+${emergencyCost.toLocaleString('cs-CZ')} Kč na kontokorent).`, "warning");
                    SysLog('FLOTILA', `⛽ Nouzová cisterna pro ${v.model}: ${cs(litres)} l na dluh (${emergencyCost.toLocaleString('cs-CZ')} Kč).`);
                }
            }
        });
    }
    
    // 6. Náhodná změna počasí (20% šance za hodinu)
    if (Math.random() < 0.20) {
        const oldW = state.weather || 'sun';
        const wTypes = getSeason().sky; // v zimě sněží, ve zbytku roku prší
        const newW = wTypes[Math.floor(Math.random() * wTypes.length)];
        if (newW !== oldW) {
            state.weather = newW;
            const wObj = WEATHER_TYPES.find(x => x.id === newW) || WEATHER_TYPES[0];
            if (newW !== 'sun') {
                const speedLoss = Math.round((1 - (wObj.speedMod || 1.0)) * 100);
                pushToTicker(`<b>POČASÍ:</b> ${wObj.n.split(' ')[1]}. Auta jedou o ${speedLoss} % pomaleji.`, 'info');
                notify("POČASÍ", `Změna počasí na: ${wObj.n}!`, "info");
            } else {
                pushToTicker('<b>POČASÍ:</b> Vyjasnilo se, cesty jsou suché.', 'info');
            }
            updateUI();
        }
    }

    if (isRoadCallDue()) {
        triggerInteractiveEvent();
    } else if (Math.random() < RANDOM_CHANCE) {
        triggerRandomEvent();
    }
}

function daily() {
    SysLog('TICK', `🌅 ================== ZAČÁTEK DNE ${state.day} ==================`);

    const rest = numOr(state.hq.relax_zone, 0) * RELAX_MORALE; if (rest) state.drivers.forEach(d => { d.morale = Math.min(100, numOr(d.morale, 100) + rest); }); // noc v relax zóně

    // Reset denního nájezdu pro všechna vozidla (tvrdý strop max 800 km/den)
    if (state.vehicles && Array.isArray(state.vehicles)) {
        state.vehicles.forEach(v => { v.dayKm = 0; });
    }
    if (state.buses && Array.isArray(state.buses)) {
        state.buses.forEach(b => { b.dayKm = 0; });
    }

    // --- VELKOSKLAD / EKONOMIKA ---
    // Ceny se posouvají v simulateMarkets(): vracejí se k průměru a každé město má vlastní hladinu
    ensureCityPrices();

    // Simulace Jirstan dodávek do 2 náhodných měst
    let cityKeys = Object.keys(CITIES);
    if (cityKeys.length > 0) {
        for (let i = 0; i < 2; i++) {
            let randCity = cityKeys[Math.floor(Math.random() * cityKeys.length)];
            let commodities = ['food', 'parts', 'electronics'];
            let randComm = commodities[Math.floor(Math.random() * commodities.length)];
            if (state.cityPrices[randCity]) {
                let oldPrice = state.cityPrices[randCity][randComm];
                state.cityPrices[randCity][randComm] = Math.max(10, Math.floor(oldPrice * 0.85));
                pushToTicker(`<b>LOKÁLNÍ TRH:</b> Apex Monolith navozil zboží do města ${randCity}, cena tam klesla o 15 %.`, "info");
            }
        }
    }

    if (Math.random() < 0.05) {
        let event = Math.random();
        if (event < 0.5) {
            shiftCommodity('electronics', CHIP_CRISIS);
            notify('EKONOMIKA', `Krize: Nedostatek čipů! Elektronika +${pct(CHIP_CRISIS - 1)}, cena se bude postupně vracet.`, 'warning');
            pushToTicker('<b>EKONOMICKÁ UDÁLOST:</b> Nedostatek čipů! Ceny elektroniky vyletěly.', 'danger');
            SysLog('EKONOMIKA', '⚡ Globální krize čipů: ceny elektroniky vyletěly.');
        } else {
            shiftCommodity('food', FOOD_GLUT);
            notify('EKONOMIKA', `Nadbytek potravin! Cena obilí −${pct(1 - FOOD_GLUT)}.`, 'success');
            pushToTicker('<b>EKONOMICKÁ UDÁLOST:</b> Přebytek potravin, ceny klesají.', 'info');
            SysLog('EKONOMIKA', '🌾 Přebytek úrody: ceny potravin klesly.');
        }
    }

    if (state.carwash && state.carwash.publicAccess) {
        addMoney(CARWASH_INCOME);
        if (typeof playCashSound === 'function') playCashSound();
        pushToTicker(`<b>AUTOMYČKA:</b> Veřejný provoz přinesl +${kc(CARWASH_INCOME)}.`, 'success');
        SysLog('MYČKA', `💰 Veřejný provoz myčky vygeneroval +${kc(CARWASH_INCOME)}.`);
    }

    if (state.jirstanJointVenture) {
        addMoney(JOINT_VENTURE_DAILY);
        pushToTicker(`<b>SPOLEČNÝ PODNIK:</b> Podíl z tras s firmou Apex Monolith přinesl +${kc(JOINT_VENTURE_DAILY)}.`, 'success');
        SysLog('EKONOMIKA', `🤝 Společný podnik s firmou Apex Monolith: výnos +${kc(JOINT_VENTURE_DAILY)}.`);
    }

    // Spoilage pro čerstvé potraviny
    state.warehouse = state.warehouse || { stock: {}, capacity: 1000, level: 1, cold_storage: 0 };
    let spoilRate = 0.30 - (0.10 * (state.warehouse.cold_storage || 0));
    spoilRate = Math.max(0, spoilRate);
    if ((state.warehouse.stock.fresh_food || 0) > 0 && spoilRate > 0) {
        let lost = Math.floor(state.warehouse.stock.fresh_food * spoilRate);
        lost = Math.min(lost, state.warehouse.stock.fresh_food);
        state.warehouse.stock.fresh_food -= lost;
        if (lost > 0) {
            pushToTicker(`<b>VELKOSKLAD:</b> Zkažené čerstvé potraviny -${cs(lost)} ks (${Math.round(spoilRate*100)}%).`, 'warning');
            SysLog('SKLAD', `⚠️ Zkažené potraviny ve skladu: -${cs(lost)} ks.`);
        }
    }

    refreshDemand(); // města, která zrovna něco shánějí (trade.js)
    customersDaily(); // ranní objednávky stálých zákazníků (customers.js)
    auctionDaily(); // nový tahač do dražby (auction.js)
    prepareDaily(); prepareAsk(); // denní zakázka a žádost řidiče (today.js, requests.js)

    // B2B korporátní požadavky každé 3 dny
    state.warehouse.b2bContracts = (state.warehouse.b2bContracts || []).filter(c => c.expiresDay >= state.day);
    if (state.day % 3 === 0) {
        const corpNames = ['NEXUS', 'FRESHFLOW', 'GLOBEX', 'META-LOG', 'ECO-TRANS'];
        const types = ['electronics', 'food', 'parts', 'fresh_food'];
        let itemType = types[Math.floor(Math.random() * types.length)];
        let qty = 200 + Math.floor(Math.random() * 301);
        let multiplier = B2B_BONUS;
        let id = `b2b_${Date.now()}_${Math.floor(Math.random()*10000)}`;
        state.warehouse.b2bContracts = state.warehouse.b2bContracts || [];
        state.warehouse.b2bContracts.push({ id, company: corpNames[Math.floor(Math.random() * corpNames.length)], itemType, qty, multiplier, expiresDay: state.day + 7 });
        notify('KORPORÁTNÍ POPTÁVKA', `${GOODS[itemType].n}: firma si přijede pro ${cs(qty)} ks a zaplatí o ${pct(multiplier - 1)} víc.`, 'info');
        SysLog('SKLAD', `🏢 Generován nový B2B kontrakt pro ${itemType} (${cs(qty)} ks).`);
    }

    // Reset minigame availability
    state.minigamePlayedToday = false;

    // Daily Maintenance Costs
    const cost = getDailyUpkeep();
    addMoney(-cost);
    SysLog('EKONOMIKA', `📉 Denní fixní provozní náklady flotily: -${cost.toLocaleString('cs-CZ')} Kč.`);
    
    if (state.bankDeposit > 0) {
        const currentRate = getSavingsRate(); // základ + bonus Simony, vždy pod kontokorentem
        // Úrok nesou jen vlastní peníze, půjčené (dluhy) se odečítají
        const ownShare = getOwnSavingsShare();
        const interest = Math.floor(state.bankDeposit * ownShare * currentRate);
        state.bankDeposit += interest;
        SysLog('BANKA', `🏦 Spořicí účet: připsán denní úrok ${pct(currentRate)} (+${interest.toLocaleString('cs-CZ')} Kč).`);
    }
    
    runLoans(); // úroky, splátky, lichvář a mínus na účtu (loans.js)
    
    // BANKROT A EXEKUCE (OCHRANA POSLEDNÍHO VOZIDLA)
    if (state.money < 0) {
        state.bankruptDays = (state.bankruptDays || 0) + 1;
        let daysRemaining = 3 - state.bankruptDays;
        if (daysRemaining > 0) {
            notify("BANKROT VÝSTRAHA", `Firma je v záporném zůstatku! Máš ${daysRemaining} dny na vyrovnání financí, jinak banka zahájí exekuci majetku!`, "danger");
            pushToTicker(`<b>VÝSTRAHA BANKROTU:</b> Firma je v mínusu. Zbývá ${daysRemaining} dní do exekuce.`, "danger");
            SysLog('EKONOMIKA', `🚨 VÝSTRAHA BANKROTU: ${daysRemaining} dní do nucené exekuce!`);
        } else {
            let totalVehicles = (state.vehicles?.length || 0) + (state.ships?.length || 0) + (state.planes?.length || 0) + (state.buses?.length || 0);
            
            // Pokud má firma více než 1 vozidlo, banka jedno zabaví
            if (totalVehicles > 1) {
                let allOwned = [];
                // Pozemní vozidla přidat jen pokud jich je více než 1 (poslední vůz se nikdy nezabavuje)
                if (state.vehicles && state.vehicles.length > 1) {
                    state.vehicles.forEach(v => allOwned.push({ref: v, type: 'truck', db: CAR_DB}));
                }
                if (state.ships) state.ships.forEach(s => allOwned.push({ref: s, type: 'ship', db: SHIP_DB}));
                if (state.planes) state.planes.forEach(p => allOwned.push({ref: p, type: 'plane', db: PLANE_DB}));
                if (state.buses) state.buses.forEach(b => allOwned.push({ref: b, type: 'bus', db: BUS_DB}));
                
                if (allOwned.length > 0) {
                    let target = allOwned[Math.floor(Math.random() * allOwned.length)];
                    let dbRef = target.db.find(x => x.model === target.ref.model);
                    let price = dbRef ? dbRef.price : 500000;
                    // Vůz se prodá za skutečnou výkupní cenu (stav, nákupní cena), lodě, letadla a autobusy za 75 % ceníku
                    let debtReduction = target.type === 'truck' ? getVehicleSellPrice(target.ref) : Math.floor(price * 0.75);
                    
                    if (target.type === 'truck') {
                        state.vehicles = state.vehicles.filter(x => String(x.id) !== String(target.ref.id));
                    } else if (target.type === 'ship') {
                        state.ships = state.ships.filter(x => String(x.id) !== String(target.ref.id));
                    } else if (target.type === 'plane') {
                        state.planes = state.planes.filter(x => String(x.id) !== String(target.ref.id));
                    } else if (target.type === 'bus') {
                        state.buses = state.buses.filter(x => String(x.id) !== String(target.ref.id));
                    }
                    
                    const used = settleWithSeizure(debtReduction, target.ref.id);
                    state.bankruptDays = 0;
                    notify("BANKOVNÍ EXEKUCE", `Banka exekuovala vozidlo ${target.ref.model} a prodala ho za ${debtReduction.toLocaleString('cs-CZ')} Kč. ${used}`, "danger");
                    pushToTicker(`<b>EXEKUCE MAJETKU:</b> Zabaveno vozidlo ${target.ref.model} pro splacení dluhu.`, "danger");
                    SysLog('BANKA', `🚨 EXEKUCE BANKROTU: Zabaveno ${target.ref.model}.`);
                }
            } else if (state.machines && state.machines.length > 0) {
                let m = state.machines.pop();
                const machineDb = (typeof MACHINES_DB !== 'undefined') ? MACHINES_DB.find(x => x.id === m.typeId || x.id === m.id) : null;
                const machineValue = Math.floor(((machineDb && machineDb.c) || m.c || 0) * 0.75);
                const used = settleWithSeizure(machineValue, null);
                state.bankruptDays = 0;
                notify("BANKOVNÍ EXEKUCE", `Banka exekuovala tvůj stroj ${m.n} a prodala ho za ${machineValue.toLocaleString('cs-CZ')} Kč. ${used}`, "danger");
                pushToTicker(`<b>EXEKUCE MAJETKU:</b> Zabaven stroj ${m.n}.`, "danger");
            } else {
                // POSLEDNÍ VOZIDLO UŠETŘENO
                state.reputation = Math.max(0, state.reputation - 30);
                state.bankruptDays = 0;
                notify("BANKROT: OCHRANA", `Banka ušetřila tvé poslední vozidlo, abys mohl firmu zachránit zakázkami! Reputace firmy klesla o 30 bodů.`, "warning");
                pushToTicker(`<b>BANKROT:</b> Poslední vozidlo ušetřeno exekuce. Reputace snížena o 30 bodů.`, "warning");
                SysLog('EKONOMIKA', `⚠️ Ochrana posledního vozidla před likvidací.`);
            }
        }
    } else {
        state.bankruptDays = 0;
    }
    
    // Vyplácení termínovaných vkladů
    if (state.termDeposits && state.termDeposits.length > 0) {
        for(let i = state.termDeposits.length - 1; i >= 0; i--) {
            let d = state.termDeposits[i];
            d.daysLeft--;
            if(d.daysLeft <= 0) {
                let payout = getTermDepositPayout(d);
                addMoney(d.initialAmount || 0, 'bank'); addMoney(payout - (d.initialAmount || 0)); // vklad se vrátil, výnos je výdělek
                pushToTicker(`<b>BANKA:</b> Termínovaný vklad vypršel. Na účet připsáno +${payout.toLocaleString('cs-CZ')} Kč!`, "success");
                SysLog('BANKA', `💰 Termínovaný vklad vyplacen: +${payout.toLocaleString('cs-CZ')} Kč.`);
                state.termDeposits.splice(i, 1);
            }
        }
    }
    
    // Automatické vklady - Účetní Simona
    if (state.staff && state.staff.accountant && state.staff.accountant.active) {
        let lvl = state.staff.accountant.level || 1;
        let threshold = 1000000;
        let percent = 0.10;
        let depositDays = 3;
        
        if (lvl >= 5) {
            threshold = 500000;
            percent = 0.35;
            depositDays = 14;
        } else if (lvl >= 3) {
            threshold = 800000;
            percent = 0.20;
            depositDays = 7;
        }
        
        if (state.money > threshold) {
            let surplus = state.money - threshold;
            let investAmount = Math.floor(surplus * percent);
            if (investAmount >= 50000) {
                let rate = getTermRate(depositDays);
                addMoney(-investAmount, 'bank');
                state.termDeposits = state.termDeposits || [];
                state.termDeposits.push({
                    id: Math.random().toString(36).substr(2, 5),
                    amount: investAmount,
                    daysLeft: depositDays,
                    rate: rate,
                    initialAmount: investAmount
                });
                pushToTicker(`<b>ÚČETNÍ SIMONA:</b> Automaticky uložila nadbytečnou hotovost ${investAmount.toLocaleString('cs-CZ')} Kč na ${depositDays} dní s úrokem ${pct(rate - 1)}.`, "success");
                SysLog('BANKA', `Simona reinvestovala ${investAmount.toLocaleString('cs-CZ')} Kč do termínovaného vkladu.`);
                if (typeof renderTermDeposits === 'function') renderTermDeposits();
            }
        }
    }
    
    // Stroje & Dividendy
    const machInc = getMachineIncomes().reduce((sum, inc, i) => sum + (isQuarryMachine(state.machines[i]) ? 0 : inc), 0) + runQuarry();
    if(machInc > 0) { 
        addMoney(machInc); 
        state.stats.totalEarned += machInc; 
        notify("TĚŽBA & DIVIDENDY", `Pasivní příjmy přes noc vydělaly +${machInc.toLocaleString('cs-CZ')} Kč!`, "success"); 
        SysLog('EKONOMIKA', `⚙️ Pasivní dividendy ze strojů a podílů: +${machInc.toLocaleString('cs-CZ')} Kč.`);
    }

    // ČÁST 2: BUGFIX TĚŽBY JIRSTANCOINU (KRYPTO SERVEROVNA)
    // Běží jen tolik serverů, kolik se dnes vyplatí a na kolik je na elektřinu
    const servers = getFarmCount();
    const running = Math.min(getRunningServers(servers), Math.floor(Math.max(0, state.money) / FARM_POWER));
    const totalMiningPower = getFarmCoins(running), farmPower = running * FARM_POWER;
    if (totalMiningPower > 0) {
        addMoney(-farmPower);
        state.investments = state.investments || {};
        state.investments.crypto = (state.investments.crypto || 0) + totalMiningPower;
        state.jirstancoin = state.investments.crypto; 
        pushToTicker(`<b>[VĚŽ]</b> Serverovna vytěžila ${totalMiningPower.toLocaleString('cs-CZ')} JC, elektřina −${kc(farmPower)}.`, 'gold');
        notify("SERVEROVNA", `Vytěženo +${totalMiningPower.toLocaleString('cs-CZ')} JC (${running} z ${servers} serverů), elektřina −${kc(farmPower)}.`, "gold"); 
        SysLog('VĚŽ', `🪙 [VĚŽ] Serverovna vytěžila ${totalMiningPower} JC (${running}/${servers} serverů), elektřina −${kc(farmPower)}.`);
        renderInvestments(); 
    }

    // ČÁST 3: ŽIVÉ TRHY (AKCIE & KRYPTO & KOMODITY SIMULACE)
    simulateMarkets();

    // Personál contracts countdown & Auto-Renew (Vyvážené náklady)
    state.staff = state.staff || {};
    Object.keys(state.staff).forEach(k => {
        if(state.staff[k] && state.staff[k].active) {
            state.staff[k].days--;
            if (k !== 'dispatcher') gainStaffXP(k, STAFF_XP_DAILY); // dispečer se učí doručenými zakázkami
            if(state.staff[k].days <= 0) { 
                const sDef = typeof STAFF_DEFS !== 'undefined' ? STAFF_DEFS[k] : null;
                const roleName = OFFICE_TEAM[k] ? OFFICE_TEAM[k].n : sDef ? sDef.n : k;
                const renewCost = STAFF_RENEW[k] || 25000;

                if (state.money >= renewCost) {
                    addMoney(-renewCost);
                    state.staff[k].days = 30;
                    state.staff[k].active = true;
                    notify("HR ODDĚLENÍ", `${roleName}: smlouva se sama prodloužila o 30 dní za ${kc(renewCost)}.`, "success");
                    pushToTicker(`<b>KANCELÁŘ:</b> ${roleName}: smlouva se sama prodloužila o 30 dní.`, "success");
                    SysLog('HR', `Smlouva s ${roleName} byla automaticky prodloužena o 30 dní.`);
                } else if (state.money >= 10000) {
                    // Nouzové týdenní prodloužení
                    addMoney(-10000);
                    state.staff[k].days = 7;
                    state.staff[k].active = true;
                    notify("HR ODDĚLENÍ", `${roleName}: smlouva prodloužená jen o 7 dní, na delší teď nebylo dost peněz.`, "info");
                    SysLog('HR', `Smlouva s ${roleName} prodloužena o 7 dní.`);
                } else {
                    state.staff[k].active = false; 
                    notify("HR ODDĚLENÍ", `${roleName}: smlouva skončila a na novou nejsou peníze.`, "warning"); 
                    pushToTicker(`<b>KANCELÁŘ:</b> ${roleName}: smlouva skončila.`, "danger");
                    SysLog('HR', `⚠️ Vypršela pracovní smlouva personálu: ${roleName}.`);
                }
            }
        }
    });
    
    if (state.insurance && state.insurance.active) {
        state.insurance.days--;
        if (state.insurance.days <= 0) {
            state.insurance.active = false;
            notify("POJIŠŤOVNA", "Vypršela ti platnost firemního pojištění!", "warning");
        }
        renderInsurance();
    }
    
    // Gas Network Income
    runStations();
    rivalsDaily();

    // Autobusová divize
    state.buses = state.buses || [];
    state.buses.forEach(bus => {
        if(!bus.routeId) return;
        const route = (typeof BUS_ROUTES !== 'undefined') ? BUS_ROUTES.find(r => r.id === bus.routeId) : null;
        if(!route) return;

        bus.cleanliness = Math.max(0, numOr(bus.cleanliness, 100) - 5);

        let economyMultiplier = 1 + getOrderBuff(getGameMinute() - 1); // tržby za právě skončený den
        let incomeMultiplier = (1 + getHqBonus('logistics_center') / 100) * economyMultiplier * getMachineLoad(bus);
        
        if (bus.cleanliness < 50) {
            incomeMultiplier *= 0.8;
        }
        
        if (bus.shinyUntil && bus.shinyUntil > state.day) incomeMultiplier *= 1.05; // voskování
        if (bus.upgrades && bus.upgrades.engine) incomeMultiplier *= 1.1;
        if (bus.upgrades && bus.upgrades.interior) incomeMultiplier *= 1.05;
        
        const revenue = Math.floor(route.dailyIncome * incomeMultiplier);
        addMoney(revenue);
        state.stats.totalEarned += revenue;

        bus.fuel = Math.max(0, numOr(bus.fuel, 100) - route.fuelCost);
        bus.cond = Math.max(0, numOr(bus.cond, 100) - route.condLoss);

        SysLog('FLOTILA', `🚌 Autobus ${bus.model} na lince ${route.name}: tržba +${revenue.toLocaleString('cs-CZ')} Kč, palivo ${bus.fuel}%.`);

        if(bus.fuel <= 5 || bus.cond <= 10 || bus.cleanliness <= 20) {
            notify("AUTOBUSY", `Autobus ${bus.model} potřebuje doplnit palivo, servis nebo úklid na trase ${route.name}.`, "warning");
            if(bus.fuel <= 5) bus.routeId = null;
            if(bus.cond <= 10) bus.routeId = null;
            if(bus.cleanliness <= 20) bus.routeId = null;
        }
    });

    // Autobazar – obnovení nabídky každé 3 dny
    if (state.day % 3 === 0 || !state.bazaarMarket || state.bazaarMarket.length === 0 || !state.usedCars || state.usedCars.length === 0) {
        generateBazaarMarket();
        genUsedCars();
        notify("BAZAR OJETIN", "Trh ojetých vozidel byl obměněn novou nabídkou!", "info");
        SysLog('AUTOBAZAR', '🚗 Trh ojetin a autobazaru kompletně obměněn.');
    }
    generateBazaarOffers();

    if(document.getElementById('tab-dealer') && document.getElementById('tab-dealer').classList.contains('active')) renderDealer();

    const beforeCount = (state.contracts || []).length;
    (state.contracts || []).filter(c => c.deadlineDay <= state.day && c.customerId).forEach(c => moveMood(c.customerId, MOOD_MOVE.late));
    state.contracts = (state.contracts || []).filter(c => c.deadlineDay > state.day);
    const expired = beforeCount - state.contracts.length;
    if (expired > 0) {
        const loss = complain(REP_CONTRACT_FAIL * expired);
        notify("PENÁLE", `Nesplněné smlouvy: ${expired}. Reputace −${loss}.`, "warning");
        pushToTicker(`<b>STÍŽNOST:</b> Firma nesplnila smlouvu v termínu (−${loss} reputace).`, "danger");
    }

    // Cleanliness decay for active jobs
    (state.vehicles || []).forEach(v => {
        if(v.job) v.cleanliness = Math.max(0, numOr(v.cleanliness, 100) - 5);
    });
    
    (state.ships || []).forEach(s => {
        if(s.job) s.cleanliness = Math.max(0, numOr(s.cleanliness, 100) - 8);
    });
    
    // Auto wash staff
    state.carwash = state.carwash || { level: 1, autoWashStaff: false, waxActivated: false, waxUntil: 0 };
    if (state.carwash.autoWashStaff) {
        let autoWashCost = 0;
        (state.vehicles || []).forEach(v => {
            if (numOr(v.cleanliness, 100) < AUTO_WASH_BELOW) {
                let washCost = getWashPrice();
                if (state.money >= washCost) {
                    if (washCost > 0) addMoney(-washCost);
                    v.cleanliness = 100;
                    autoWashCost += washCost;
                    if (state.carwash.waxActivated && state.carwash.waxUntil > state.day) {
                        v.shinyUntil = state.day + 3;
                    }
                }
            }
        });
        
        (state.ships || []).forEach(s => {
            if (numOr(s.cleanliness, 100) < AUTO_WASH_BELOW) {
                let washCost = getWashPrice();
                if (state.money >= washCost) {
                    if (washCost > 0) addMoney(-washCost);
                    s.cleanliness = 100;
                    autoWashCost += washCost;
                    if (state.carwash.waxActivated && state.carwash.waxUntil > state.day) {
                        s.shinyUntil = state.day + 3;
                    }
                }
            }
        });
        
        if (autoWashCost > 0) {
            pushToTicker(`<b>AUTOMYČKA:</b> Automatický personál umyl vozidla. Výdaje: -${autoWashCost.toLocaleString('cs-CZ')} Kč`, "info");
            SysLog('MYČKA', `🚿 AutoWash personál umyl znečištěná vozidla (-${autoWashCost.toLocaleString('cs-CZ')} Kč).`);
        }
    }

    if (state.carwash.waxActivated && state.carwash.waxUntil <= state.day) {
        state.carwash.waxActivated = false;
        pushToTicker(`<b>AUTOMYČKA:</b> Voskování PREMIUM vypršelo.`, "warning");
    }

    // Denní náhodné události (10% šance)
    if (Math.random() < 0.1) {
        const dailyEvents = [
            { msg: "Letiště stávkují. Letecké zakázky platí tři dny o 50 % víc.", type: "good", effect: () => { state.planeBonus = { active: true, endDay: state.day + 3, multiplier: 1.5 }; } },
            { msg: "Nafta je dva dny o 20 % levnější.", type: "good", effect: () => { state.fuelDiscount = { active: true, endDay: state.day + 2, discount: 0.2 }; } },
            { msg: "Přístavy jsou plné. Lodím to dva dny potrvá o 50 % déle.", type: "bad", effect: () => { state.shipPenalty = { active: true, endDay: state.day + 2, multiplier: 1.5 }; } },
            { msg: "Zdražilo mýto. Kamiony tři dny vydělají o 15 % míň.", type: "bad", effect: () => { state.roadPenalty = { active: true, endDay: state.day + 3, costIncrease: 0.15 }; } },
            { msg: "Obchodům se daří. Všechny zakázky platí 24 hodin o 25 % víc.", type: "good", effect: () => { setOrderBuff(0.25, 24); } },
            { msg: "Silnice jsou plné. Všechny cesty trvají do zítřka o 20 % déle.", type: "bad", effect: () => { state.weatherPenalty = { active: true, endDay: state.day + 1, multiplier: 1.2 }; } },
            { msg: "Řidiči si dobře odpočinuli, mají o 20 bodů energie víc.", type: "good", effect: () => { state.drivers.forEach(d => d.energy = Math.min(100, d.energy + 20)); } },
            { msg: "Pojišťovny zdražily. Nové pojištění stojí pět dní o 50 % víc.", type: "bad", effect: () => { state.insurancePenalty = { active: true, endDay: state.day + 5, multiplier: 1.5 }; } },
            { msg: "Zboží je všude dost, jeho ceny klesly o 15 %.", type: "good", effect: () => { Object.keys(COMMODITY_BASE).forEach(k => shiftCommodity(k, 0.85)); } },
            { msg: `Ve skladu se uklízí. Kapacita je ${daysText(STORAGE_PENALTY_DAYS)} o ${pct(STORAGE_PENALTY)} nižší.`, type: "bad", effect: () => { state.warehouse.penalty = { endDay: state.day + STORAGE_PENALTY_DAYS }; } }
        ];
        
        const event = dailyEvents[Math.floor(Math.random() * dailyEvents.length)];
        event.effect();
        
        const color = event.type === "good" ? "success" : "warning";
        notify("NOVINKY", event.msg, color);
        pushToTicker(`<b>NOVINKY:</b> ${event.msg}`, color);
        SysLog('SYSTÉM', `📰 Náhodná událost: ${event.msg}`);
    }

    // Akciová společnost: denní dividendy ze zisku
    payDividends();

    // Update finance and warehouse history
    state.financeHistory = state.financeHistory || { money: [state.money], crypto: [state.investments.crypto || 0], day: [state.day] };
    state.financeHistory.money.push(state.money);
    state.financeHistory.crypto.push(state.investments.crypto || 0);
    state.financeHistory.day.push(state.day);
    if (state.financeHistory.money.length > 30) {
        state.financeHistory.money.shift();
        state.financeHistory.crypto.shift();
        state.financeHistory.day.shift();
    }

    state.warehouseHistory = state.warehouseHistory || { capacity: [state.warehouse.capacity], stock: [0], day: [state.day] };
    let totalStock = (state.warehouse.stock.electronics || 0) + (state.warehouse.stock.food || 0) + (state.warehouse.stock.parts || 0) + (state.warehouse.stock.fresh_food || 0);
    state.warehouseHistory.capacity.push(getWarehouseCapacity());
    state.warehouseHistory.stock.push(totalStock);
    state.warehouseHistory.day.push(state.day);
    if (state.warehouseHistory.capacity.length > 30) {
        state.warehouseHistory.capacity.shift();
        state.warehouseHistory.stock.shift();
        state.warehouseHistory.day.shift();
    }

    // Reputace z kanceláře (od 3. úrovně) a z 5. patra věže
    const repDaily = getGlobalFx().repDaily;
    if (repDaily > 0) {
        addReputation(repDaily);
        pushToTicker(`<b>PR:</b> Kancelář a věž zvýšily reputaci firmy o +${repDaily}.`, "success");
        SysLog('VĚŽ', `🏢 Kancelář a věž vygenerovaly +${repDaily} reputace.`);
    }

    // Běžící kampaně přidávají reputaci každý den. Sama od sebe reputace neklesá.
    state.marketingCampaigns = state.marketingCampaigns || { paper: 0, radio: 0, tv: 0 };
    const campaignRep = getCampaignRep();
    Object.keys(state.marketingCampaigns).forEach(k => { if (state.marketingCampaigns[k] > 0) state.marketingCampaigns[k]--; });
    if (campaignRep > 0) {
        addReputation(campaignRep);
        pushToTicker(`<b>PR AGENTURA:</b> Kampaně dnes přidaly +${campaignRep.toLocaleString('cs-CZ')} reputace.`, "success");
    }

    // Fixace nafty platí jen po sjednanou dobu
    if (state.fuelHedge && state.fuelHedgeUntil && state.day >= state.fuelHedgeUntil) {
        state.fuelHedge = null;
        state.fuelHedgeUntil = 0;
        notify("BURZA", "Zajištěná cena nafty skončila, tankuje se zase za tržní cenu.", "info");
        updateFuelUI();
    }

    // Ekonomický tlak Jirstan Corp
    state.jirstanPressure = state.jirstanPressure || { eventType: null, daysLeft: 0, targetCity: null, originalFuelPrice: null };
    if (state.jirstanPressure.daysLeft > 0) {
        state.jirstanPressure.daysLeft--;
        if (state.jirstanPressure.daysLeft === 0) {
            if (state.jirstanPressure.eventType === 'fuel_monopoly') {
                if (state.jirstanPressure.originalFuelPrice !== null) {
                    state.fuelPrice = state.jirstanPressure.originalFuelPrice;
                }
            }
            pushToTicker(`<b>Apex Monolith:</b> Tlak na trh skončil.`, "success");
            notify("Apex Monolith", "Tlak na trh skončil, všechno je zase normální.", "success");
            state.jirstanPressure.eventType = null;
            state.jirstanPressure.targetCity = null;
        }
    }
    
    // Spuštění nového eventu pokud žádný neběží a máme šanci (15% šance každý den, nebo 7% pokud máme Joint Venture)
    let astraLvl = (state.securityDog && state.securityDog.level) ? state.securityDog.level : 1;
    let astraSabotageReduction = (astraLvl * 0.015); // -1.5% šance na sabotáž za každý level
    let basePressureChance = state.jirstanJointVenture ? 0.07 : 0.15;
    let pressureChance = Math.max(0.02, basePressureChance - astraSabotageReduction);

    if (!state.competitors.jirstan.boughtOut && (!state.jirstanPressure || !state.jirstanPressure.eventType) && Math.random() < pressureChance) {
        // Kontrola, zda Astra sabotáž aktivně neodrazí
        let astraIntercept = Math.min(0.65, astraLvl * 0.05);
        if (Math.random() < astraIntercept) {
            pushToTicker(`<b>[BEZPEČNOST]</b> 🐕 Astra zachytila narušitele ve Velkoskladu! Sabotáž překažena.`, 'cyan');
            notify("BEZPEČNOST", "🐕 Astra odhalila záškodníky a překazila plánovanou sabotáž!", "success");
            SysLog('BEZPEČNOST', '🐕 Astra zachytila narušitele ve Velkoskladu! Sabotáž překažena.');
        } else {
            const events = ['dumping', 'fuel_monopoly', 'pr_sabotage'];
            const chosen = events[Math.floor(Math.random() * events.length)];
            
            state.jirstanPressure = state.jirstanPressure || {};
            state.jirstanPressure.eventType = chosen;
            
            if (chosen === 'dumping') {
                // Dumpingové ceny: vybereme město, kde má hráč aktuálně nejvíce aut, nebo náhodné město z CITIES
                let citiesWithTrucks = state.vehicles.map(v => v.job ? v.job.dest : v.loc).filter(loc => CITIES[loc] && loc !== 'Zájezd'); // domov se neútočí, to by zlevnilo úplně všechno
                let target = 'Praha';
                if (citiesWithTrucks.length > 0) {
                    target = citiesWithTrucks[Math.floor(Math.random() * citiesWithTrucks.length)];
                } else {
                    let keys = Object.keys(CITIES).filter(k => k !== 'Zájezd');
                    target = keys[Math.floor(Math.random() * keys.length)];
                }
                state.jirstanPressure.daysLeft = 3;
                state.jirstanPressure.targetCity = target;
                notify("Apex Monolith", `Tlačí dolů ceny ve městě ${target}. ${daysText(3)} platí jízdy tam a odtamtud o 40 % míň.`, "danger");
                pushToTicker(`<b>Apex Monolith:</b> Tlačí dolů ceny ve městě ${target}, ještě ${daysText(3)}.`, "danger");
            } else if (chosen === 'fuel_monopoly') {
                state.jirstanPressure.daysLeft = 2;
                state.jirstanPressure.originalFuelPrice = state.fuelPrice;
                state.fuelPrice = 45.00;
                notify("Apex Monolith", `Skoupil naftu. Litr stojí 45 Kč, za ${daysText(2)} se cena vrátí.`, "danger");
                pushToTicker(`<b>Apex Monolith:</b> Skoupil naftu, ${daysText(2)} stojí litr 45 Kč.`, "danger");
            } else if (chosen === 'pr_sabotage') {
                state.jirstanPressure.daysLeft = SABOTAGE_DAYS;
                notify("Apex Monolith", `Šíří o firmě pomluvy. ${daysText(SABOTAGE_DAYS)} doručené zakázky nepřidají reputaci a každá stížnost bolí ${SABOTAGE_FACTOR}×.`, "danger");
                pushToTicker(`<b>Apex Monolith:</b> Šíří pomluvy. ${daysText(SABOTAGE_DAYS)} bez bodů za doručení, stížnosti bolí ${SABOTAGE_FACTOR}×.`, "danger");
            }
        }
    }

    seasonDaily();
    weekDaily();
    checkAchievements(); renderInvestments(); renderIPO(); renderStaffHire(); drawMarketChart(); renderStats(); renderContracts(); saveGame();
}

