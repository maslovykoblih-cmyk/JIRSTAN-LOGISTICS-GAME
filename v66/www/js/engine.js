function getCompanyValue() {
    let assets = 0;
    
    // 1. Vehicles
    if (state.vehicles && Array.isArray(state.vehicles)) {
        state.vehicles.forEach(v => {
            let db = (typeof CAR_DB !== 'undefined') ? CAR_DB.find(x => x.model === v.model) : null;
            if (!db && typeof VEHICLE_CATALOG !== 'undefined') db = VEHICLE_CATALOG.find(x => x.model === v.model);
            let val = (db && typeof db.price === 'number') ? db.price : (v.price || 500000);
            assets += Number(val) || 500000;
        });
    }
    if (state.ships && Array.isArray(state.ships)) {
        state.ships.forEach(s => {
            let db = (typeof SHIP_DB !== 'undefined') ? SHIP_DB.find(x => x.model === s.model) : null;
            let val = (db && typeof db.price === 'number') ? db.price : (s.price || 25000000);
            assets += Number(val) || 25000000;
        });
    }
    if (state.planes && Array.isArray(state.planes)) {
        state.planes.forEach(p => {
            let db = (typeof PLANE_DB !== 'undefined') ? PLANE_DB.find(x => x.model === p.model) : null;
            let val = (db && typeof db.price === 'number') ? db.price : (p.price || 75000000);
            assets += Number(val) || 75000000;
        });
    }
    if (state.buses && Array.isArray(state.buses)) {
        state.buses.forEach(b => {
            let db = (typeof BUS_DB !== 'undefined') ? BUS_DB.find(x => x.model === b.model) : null;
            if (!db && typeof BUS_CATALOG !== 'undefined') db = BUS_CATALOG.find(x => x.model === b.model);
            let val = (db && typeof db.price === 'number') ? db.price : (b.price || 4000000);
            assets += Number(val) || 4000000;
        });
    }
    
    // 2. Trailers
    if (state.trailers && Array.isArray(state.trailers)) {
        state.trailers.forEach(t => {
            let db = (typeof TRAILERS_DB !== 'undefined') ? TRAILERS_DB.find(x => x.id === t.id) : null;
            if (!db && typeof SEMI_TRAILER_CATALOG !== 'undefined') db = SEMI_TRAILER_CATALOG.find(x => x.id === t.id);
            let val = (db && (typeof db.price === 'number' || typeof db.cost === 'number')) ? (db.price || db.cost) : (t.price || 300000);
            assets += Number(val) || 300000;
        });
    }
    
    // 3. HQ Buildings
    if (state.hq) {
        Object.keys(state.hq).forEach(k => {
            let lvl = Number(state.hq[k]) || 0;
            const def = HQ_DB.find(h => h.id === k);
            assets += def ? def.baseCost * lvl * (lvl + 1) / 2 : 0; // tolik budova skutečně stála
        });
    }
    
    // 4. Tower Floors (cost property in DB)
    if (state.tower && state.tower.floors && Array.isArray(state.tower.floors)) {
        state.tower.floors.forEach(fid => {
            let db = (typeof TOWER_FLOORS_DB !== 'undefined') ? TOWER_FLOORS_DB.find(x => x.id === fid) : null;
            let val = (db && typeof db.cost === 'number') ? db.cost : (db && typeof db.price === 'number' ? db.price : 1000000);
            assets += Number(val) || 1000000;
        });
    }

    // Stroje v prodejní ceně a pobočka v ceně výstavby
    (state.machines || []).forEach(m => { assets += (Number(m.c) || 0) * MACHINE_SELL; });
    assets += BRANCH_COST * getBranchLevel() * (getBranchLevel() + 1) / 2;
    assets += getSharesValue(); // podíly u soupeřů v prodejní ceně

    // 5. Cash and deposits
    assets += (Number(state.money) || 0);
    assets += (Number(state.bankDeposit) || 0);
    
    return (isNaN(assets) || assets <= 0) ? 1000000 : assets;
}

function autoDispatch(absTime) {
    state.staff = state.staff || {};
    state.staff.dispatcher = state.staff.dispatcher || { active: false, level: 1, days: 0, skills: { negotiator: false, routing: false } };
    
    const dispatcherActive = state.staff.dispatcher.active;
    const dispatcherLevel = dispatcherActive ? (state.staff.dispatcher.level || 1) : 0;
    
    if (dispatcherLevel < 1) {
        return;
    }

    SysLog('DISPEČINK', `🔍 Automatický dispečink zahájen. Lvl: ${dispatcherLevel}, Čas: ${absTime} min.`);

    // 1. Ensure there are offers to choose from
    if (!state.offers || state.offers.length === 0) {
        genOffers(true);
        pushToTicker(`<b>DISPEČER:</b> Žádné nabídky, právě hledám nové zakázky...`, "info");
        SysLog('DISPEČINK', `Burza byla prázdná, vygenerováno ${state.offers.length} nových nabídek.`);
    } else if (state.offers.length < 5) {
        genOffers(true);
        SysLog('DISPEČINK', `Nízký počet nabídek, doplněno na ${state.offers.length}.`);
    }

    // 2. Find all vehicles that can accept more jobs
    const availableVehicles = state.vehicles.filter(v => {
        if (v.autoDispatch === false) {
            return false; // Player explicitly disabled auto-dispatch for this vehicle
        }
        if (!v.driverId) {
            SysLog('DISPEČINK', `Vozidlo ${v.model} (${v.type}) nemá přiřazeného řidiče.`);
            return false;
        }
        const d = state.drivers.find(x => x.id == v.driverId);
        if (!d) {
            SysLog('DISPEČINK', `Vozidlo ${v.model}: řidič ID ${v.driverId} nenalezen.`);
            return false;
        }
        if (d.restUntil && d.restUntil > absTime) {
            const leftMin = d.restUntil - absTime;
            SysLog('DISPEČINK', `Vozidlo ${v.model}: ${driverWord(d).toLowerCase()} ${d.name} odpočívá (zbývá ${leftMin} min).`);
            return false;
        }
        if (d.energy < 20) {
            SysLog('DISPEČINK', `Vozidlo ${v.model}: ${driverWord(d).toLowerCase()} ${d.name} je ${bySex(d, 'vyčerpaný', 'vyčerpaná')} (${Math.floor(d.energy)}% energie < 20%).`);
            return false;
        }
        if (v.isBroken) {
            SysLog('DISPEČINK', `Vozidlo ${v.model} je porouchané.`);
            return false;
        }

        v.queue = v.queue || [];
        const maxJobs = 2 + Math.floor(dispatcherLevel / 2);
        const currentJobs = (v.job ? 1 : 0) + v.queue.length;
        if (currentJobs >= maxJobs) {
            SysLog('DISPEČINK', `Vozidlo ${v.model}: plná fronta (${currentJobs}/${maxJobs}).`);
            return false;
        }
        return true;
    });

    SysLog('DISPEČINK', `Dostupná vozidla pro dispečink: ${availableVehicles.length} / ${state.vehicles.length}.`);
    if (availableVehicles.length === 0) return;

    let assignedCount = 0;
    const sortedOffers = [...state.offers].sort((a, b) => (b.pay || 0) - (a.pay || 0));
    let offersToRemove = [];

    const filters = state.staff.dispatcher.filters || { minPay: 0, minPayPerKm: 0, allowBlackMarket: false };

    // 3. Iterate through offers and assign them
    for (const offer of sortedOffers) {
        if (offer.isBlackMarket && !filters.allowBlackMarket) continue;
        if (offer.pay < filters.minPay) continue;
        
        let dist = Math.max(1, Number(offer.dist) || 100);
        let payPerKm = (Number(offer.pay) || 0) / dist;
        if (payPerKm < filters.minPayPerKm) continue;

        const vehicle = availableVehicles.find(v => {
            if (v.newlyAssigned) return false;
            if (v.type !== offer.type) return false;
            const elig = getEligibility(v, offer);
            return elig.eligible;
        });

        if (vehicle) {
            vehicle.queue = vehicle.queue || [];
            if (!vehicle.job) {
                vehicle.job = offer;
                vehicle.progress = 0;
                notify("CHYTRÝ DISPEČINK", `${vehicle.model} automaticky vyslán do ${offer.dest}.`, "info");
                SysLog('DISPEČINK', `🚀 ${vehicle.model} [${vehicle.type}] vyslán do ${offer.dest} (Odměna: ${(offer.pay||0).toLocaleString()} Kč).`);
            } else {
                vehicle.queue.push(offer);
                notify("CHYTRÝ DISPEČINK", `Zakázka do ${offer.dest} přidána do fronty vozu ${vehicle.model}.`, "info");
                SysLog('DISPEČINK', `📑 Zakázka do ${offer.dest} přidána do fronty vozu ${vehicle.model}.`);
            }
            
            addSeriesRides(vehicle, offer);
            vehicle.newlyAssigned = true;
            offersToRemove.push(offer.id);
            assignedCount++;
        }
    }

    // 4. Clean up state
    state.vehicles.forEach(v => delete v.newlyAssigned);
    if (offersToRemove.length > 0) {
        state.offers = state.offers.filter(o => !offersToRemove.includes(o.id));
    }

    if (assignedCount > 0) {
        SysLog('DISPEČINK', `✅ Celkem úspěšně přiřazeno ${assignedCount} zakázek.`);
        if (document.getElementById('tab-overview')?.classList.contains('active')) renderOverview();
        if (document.getElementById('tab-dispatch')?.classList.contains('active')) renderDispatch();
        if (document.getElementById('tab-auction')?.classList.contains('active')) renderAuction();
        saveGame();
    }
}

// --- TICK & ČAS ---
function processMovement(v, type, w, absTime, fx = getGlobalFx()) {
    if (!v.job) return false;
    startJobClock(v, type, absTime); // lhůta běží i při poruše nebo spánku řidiče
    if (v.isBroken) return false;
    if (v.handlingUntil && absTime < v.handlingUntil) return false; // loď se vykládá, letadlo se připravuje
    
    let speedBonus = 1;
    let fuelRate = 0;
    let condRate = 0.01;
    let wearRate = 0.05;
    let breakdownRisk = 1;

    if (type === 'truck') {
        const d = (state.drivers && Array.isArray(state.drivers)) ? state.drivers.find(x => x.id == v.driverId) : null;
        if (!d) return false;
        
        // 1. Probuzení ze spánku (po uplynutí AETR doby odpočinku)
        if (d.restUntil && d.restUntil <= absTime) {
            d.restUntil = 0;
            d.energy = 100;
        }

        // 2. PAUZA / SPÁNEK = STOP (PŘESNĚ 0 KILOMETRŮ, ŽÁDNÝ POSUN)
        if (d.restUntil && d.restUntil > absTime) {
            return false;
        }
        
        // 3. ZERO ENERGY = STOP (PŘESNĚ 0 KILOMETRŮ, ŽÁDNÝ POSUN)
        if (d.energy <= 0) {
            d.energy = 0;
            const sleep = getSleepHours(9); // povinný AETR spánek
            d.restUntil = absTime + sleep * 60;
            notify(bySex(d, "ŘIDIČ VYČERPÁN", "ŘIDIČKA VYČERPÁNA"), `${d.name} ${bySex(d, 'zastavil', 'zastavila')} na odpočívadle a spí (AETR pauza ${sleep} h).`, "warning");
            SysLog('HR', `💤 ${driverWord(d)} ${d.name} ${bySex(d, 'vyčerpal', 'vyčerpala')} energii (9h jízdy). Automaticky spí na ${sleep}h.`);
            return false;
        }

        // 4. DENNÍ FYZIKÁLNÍ LIMIT (AETR STROP: MAX 800 KM ZA DEN NA JEDNO AUTO)
        v.dayKm = (typeof v.dayKm === 'number' && !isNaN(v.dayKm)) ? v.dayKm : 0;
        if (v.dayKm >= 800) {
            return false; // Dosažen maximální možný denní nájezd (10h jízdy)
        }
        
        d.skills = d.skills || { spd: 0 };
        // Všechny bonusy a postihy jsou v effects.js, stejná čísla vidí hráč v popisech
        const stats = getTruckStats(v, d, fx);
        speedBonus = stats.speed;
        fuelRate = stats.fuel; // násobek spotřeby daného typu vozu (balance.js)
        condRate *= stats.wear;
        wearRate *= stats.wear;
        breakdownRisk = stats.breakdown;

        if (numOr(v.cleanliness, 100) < 50) d.morale = Math.max(0, numOr(d.morale, 100) - 0.05);
        if (v.partQuality === 'cheap') d.morale = Math.max(0, numOr(d.morale, 100) - 0.05);
        else if (v.partQuality === 'premium') d.morale = Math.min(100, numOr(d.morale, 100) + 0.02);
        if (isFavCar(v, d)) d.morale = Math.min(100, numOr(d.morale, 100) + FAV_MORALE);

        // Spotřeba energie řidiče: 100 energie = ~540 minut (9 hodin jízdy)
        const _eLoss = 0.185 * stats.fatigue;
        
        d.energy = Math.max(0, numOr(d.energy, 100) - _eLoss);
        
        if (d.energy <= 0) {
            d.energy = 0;
            const sleep = getSleepHours(9); // povinný AETR spánek
            d.restUntil = absTime + sleep * 60;
            notify(bySex(d, "ŘIDIČ VYČERPÁN", "ŘIDIČKA VYČERPÁNA"), `${d.name} ${bySex(d, 'zastavil', 'zastavila')} na odpočívadle a spí ${sleep} hodin.`, "warning");
            SysLog('HR', `💤 ${driverWord(d)} ${d.name} ${bySex(d, 'vyčerpal', 'vyčerpala')} energii (9h jízdy). Automaticky spí na ${sleep}h.`);
        }

    } else if (type === 'ship') {
        fuelRate = 1;
        condRate = 0.0015;
        wearRate = 0.0042;
        speedBonus += fx.overseasSpeed;
    } else if (type === 'plane') {
        fuelRate = 1;
        condRate = 0.004;
        wearRate = 0.012;
        speedBonus += fx.overseasSpeed;
    }

    let speedMod = (w && typeof w.speedMod === 'number') ? w.speedMod : 1.0;
    let vehicleSpeed = (typeof v.spd === 'number' && !isNaN(v.spd)) ? v.spd : 1.0;

    // FYZIKÁLNÍ MODEL RYCHLOSTÍ (km/h) A MATEMATICKÝ CLAMP
    // Náklaďáky mají pevný strop 80 km/h, lodě plují kolem 35 km/h, letadla létají kolem 650 km/h (násobí je rychlost stroje)
    const baseSpeedKmH = BASE_KMH[type];

    let rawKmPerMinute = (baseSpeedKmH / 60.0) * vehicleSpeed * (speedBonus || 1.0) * speedMod;
    // Události: zácpa v přístavu zdrží lodě, nepřízeň počasí všechny trasy
    if (type === 'ship' && state.shipPenalty && state.shipPenalty.active && state.day <= state.shipPenalty.endDay) rawKmPerMinute /= state.shipPenalty.multiplier;
    if (state.weatherPenalty && state.weatherPenalty.active && state.day <= state.weatherPenalty.endDay) rawKmPerMinute /= state.weatherPenalty.multiplier;
    let kmPerMinute = rawKmPerMinute;
    let routeKm = rawKmPerMinute; // o kolik se posune zakázka

    // TVRDÝ MATEMATICKÝ LIMIT (CLAMP) PRO NÁKLAĎÁKY:
    // 1. Minutový strop: max 1.3333333333333333 km / minutu (odpovídá 80 km/h)
    // 2. Denní strop: max 800 km za den celkem
    if (type === 'truck') {
        const MAX_KM_PER_MINUTE = 80.0 / 60.0; // 1.3333333333333333 km/min
        kmPerMinute = Math.min(MAX_KM_PER_MINUTE, kmPerMinute);
        
        let remainingDayKm = Math.max(0, 800.0 - (v.dayKm || 0));
        kmPerMinute = Math.min(remainingDayKm, kmPerMinute);
        if (kmPerMinute <= 0) return false;
        v.dayKm = (v.dayKm || 0) + kmPerMinute;
        // Vůz jede nejvýš 80 km/h, na tom se nic nemění. Rychlost navíc zkrátí nakládku, čekání a zdržení,
        // takže zakázka je hotová dřív, i když najeté kilometry za den zůstanou v limitu.
        routeKm = rawKmPerMinute * (kmPerMinute / Math.min(MAX_KM_PER_MINUTE, rawKmPerMinute));
    }

    // Spotřeba a opotřebení kamionu se počítají z trasy, takže rychlejší zakázka stojí stejně, jen je dřív hotová.
    // Lodě a letadla se opotřebují podle hodin v provozu.
    const wearKm = type === 'truck' ? routeKm / (80.0 / 60.0) : 1;
    let routeDist = (v.job && typeof v.job.dist === 'number' && v.job.dist > 0) ? v.job.dist : 500;
    let progressGain = (routeKm / routeDist) * 100.0;
    if (isNaN(progressGain) || progressGain <= 0) progressGain = 0;

    let currentProgress = (typeof v.progress === 'number' && !isNaN(v.progress)) ? v.progress : 0;
    v.progress = Math.min(100, Math.max(0, currentProgress + progressGain)); 
    const fuelLoss = fuelRate * routeKm * getFuelPercentPerKm(v, type);
    v.fuel = Math.max(0, numOr(v.fuel, 100) - fuelLoss); 
    v.cond = Math.max(0, numOr(v.cond, 100) - condRate); 
    v.wear = Math.min(100, (Number(v.wear) || 0) + (wearRate * wearKm));
    state.stats.fuelUsed = (Number(state.stats.fuelUsed) || 0) + fuelLoss / 100 * getTankLitres(v, type);
    
    if (v.wear > 80 && Math.random() < 0.0005 * (v.wear - 75) * breakdownRisk) {
        v.isBroken = true;
        notify("PORUCHA STROJE", `Vozidlo ${v.model} se porouchalo na trase! Odtáhni jej do Autodílny Zájezd.`, "danger");
        pushToTicker(`<b>PORUCHA:</b> Vozidlo ${v.model} se porouchalo na trase! Vyžaduje odtah.`, "danger");
        SysLog('FLOTILA', `⚠️ Porucha vozidla ${v.model} na trase!`);
    }

    if (v.fuel <= 0) {
        v.fuel = 0; 
        if (refuelVehicle(v, type)) {
            SysLog('EKONOMIKA', `⛽ ${v.model} dotankoval, v nádrži má ${Math.floor(v.fuel)} %.`);
        } else { 
            v.progress = Math.max(0, v.progress - progressGain);
        }
    }

    return true;
}

function completeJob(v, type) {
    if (!v.job) return;
    // Loď, která už čeká na rozhodnutí o nákladu, se podruhé nezapočítává
    if (type === 'ship' && v.awaitingUnload && !window.__IS_SIMULATION__) return;
    let pay = v.job.pay || 0;
    
    if (v.job.isCustomCommodity) {
        state.cityPrices = state.cityPrices || {};
        ensureCityPrices();
        let destPrices = state.cityPrices[v.job.dest] || state.marketPrices;
        let localPrice = destPrices[v.job.commodityType] || COMMODITY_BASE[v.job.commodityType] || 150;
        pay = (v.job.unitPrice || localPrice) * v.job.qty + numOr(v.job.freight, 0); // poptávka má domluvenou cenu, k tomu dopravné
    }
    
    let cargoLower = (v.job.cargo || "").toLowerCase();
    let deliveredType = null;
    if (v.job.isCustomCommodity) {
        deliveredType = v.job.commodityType;
    } else if (cargoLower.includes("obilí") || cargoLower.includes("food") || cargoLower.includes("mléko") || cargoLower.includes("sýry") || cargoLower.includes("potravin")) {
        deliveredType = 'food';
    } else if (cargoLower.includes("ocel") || cargoLower.includes("parts") || cargoLower.includes("železo") || cargoLower.includes("desky") || cargoLower.includes("díl")) {
        deliveredType = 'parts';
    } else if (cargoLower.includes("elektronika") || cargoLower.includes("electronics") || cargoLower.includes("čipy")) {
        deliveredType = 'electronics';
    }
    
    if (deliveredType && !v.job.unitPrice && state.cityPrices && state.cityPrices[v.job.dest]) { // domluvená dodávka cenu ve městě nesráží
        let oldP = state.cityPrices[v.job.dest][deliveredType];
        let pctDrop = v.job.isCustomCommodity ? Math.max(0.70, 1 - (v.job.qty * 0.006)) : 0.95;
        state.cityPrices[v.job.dest][deliveredType] = Math.max(10, Math.floor(oldP * pctDrop));
        pushToTicker(`<b>LOKÁLNÍ TRH:</b> Dodávka ${v.job.cargo} do ${v.job.dest} snížila lokální cenu na ${state.cityPrices[v.job.dest][deliveredType]} Kč.`, "info");
    }
    
    if (state.jirstanPressure && state.jirstanPressure.eventType === 'dumping' && (v.job.dest === state.jirstanPressure.targetCity || v.loc === state.jirstanPressure.targetCity)) {
        pay = Math.floor(pay * 0.6);
    }
    
    // Návěs, vylepšení, výzkum, partneři, věž, vedení a dočasné bonusy (čísla v effects.js)
    // Vlastní zboží se prodá za cenu ve městě, bonusy k odměnám platí jen pro přepravu cizího nákladu
    if (!v.job.isCustomCommodity) pay = Math.floor(pay * getJobPayMultiplier(v, type));
    if (state.tech.includes('nightshift') && (state.hour >= 20 || state.hour < 6)) {
        state.stats.nightDeliveries = (state.stats.nightDeliveries || 0) + 1;
    }

    // Reputace roste za doručení včas a čistým vozem. Klesá jen za zpoždění nebo stížnost.
    const dirtyPenalty = Math.max(0, Math.floor((50 - numOr(v.cleanliness, 100)) / 10) * 10);
    if (isJobLate(v.job)) {
        pay = Math.floor(pay * (1 - LATE_PAY_CUT));
        const lateLoss = complain(REP_LATE);
        state.stats.lateDeliveries = (state.stats.lateDeliveries || 0) + 1;
        notify("ZPOŽDĚNÍ", `${v.model} doručil do ${v.job.dest} po termínu: −${pct(LATE_PAY_CUT)} odměny, −${lateLoss} reputace.`, "warning");
        pushToTicker(`<b>STÍŽNOST:</b> Zákazník z města ${v.job.dest} čekal déle, než bylo domluveno (−${lateLoss} reputace).`, "warning");
    } else if (!isPrSabotage() && !dirtyPenalty) {
        addReputation(getDeliveryRep(type));
    }

    if (dirtyPenalty) {
        pay = Math.floor(pay * (1 - dirtyPenalty / 100));
        // Zákazníci si na jeden vůz stěžují nejvýš jednou denně
        const loss = v.dirtyComplaintDay === state.day ? 0 : complain(REP_DIRTY);
        v.dirtyComplaintDay = state.day;
        pushToTicker(`<b>${loss ? 'STÍŽNOST' : 'ŠPINAVÝ VŮZ'}:</b> ${v.model} přijel špinavý (−${dirtyPenalty} % odměny${loss ? `, −${loss} reputace` : ''}). Pomůže myčka.`, "warning");
    }
    
    if (v.shinyUntil && v.shinyUntil > state.day) {
        pay = Math.floor(pay * 1.05);
    }

    if (type === 'plane' && state.planeBonus && state.planeBonus.active && state.day <= state.planeBonus.endDay) {
        pay = Math.floor(pay * state.planeBonus.multiplier);
    }
    if (state.roadPenalty && state.roadPenalty.active && state.day <= state.roadPenalty.endDay && type === 'truck') {
        pay = Math.floor(pay * (1 - state.roadPenalty.costIncrease));
    }
    if (state.synergyBonus && state.synergyBonus.active && state.day <= state.synergyBonus.endDay) {
        pay = Math.floor(pay * state.synergyBonus.multiplier);
    }

    let icon = type === 'ship' ? '🚢' : (type === 'plane' ? '✈️' : '🚛');

    if (type === 'ship') {
        const cargoType = v.job.cargoType || 'sea';
        const cargoItems = (typeof CARGO_TYPES !== 'undefined' && CARGO_TYPES[cargoType]) ? CARGO_TYPES[cargoType] : ['Neznámý kontejnerový náklad'];
        const cargoName = cargoItems[Math.floor(Math.random() * cargoItems.length)];
        
        SysLog('ZÁMOŘÍ', `🚢 Loď ${v.model} dorazila do přístavu ${v.job.dest}. Hodnota nákladu: ${pay.toLocaleString()} Kč.`);

        if (window.__IS_SIMULATION__ || !document.getElementById('modal-content')) {
            sellShipCargo(v.id, pay);
            return;
        }

        v.awaitingUnload = true;
        v.unloadOffer = { pay: pay, cargoType: cargoType, cargoName: cargoName, since: state.day * 1440 + state.hour * 60 + state.minute };
        notify("ZÁMOŘÍ", `Loď ${v.model} čeká v přístavu ${v.job.dest} na vyložení. Najdeš ji v záložce Zámoří.`, "info");
        renderOverseas();
        saveGame();
        // Otevřené okno (událost, jiná loď) nepřepisovat, loď počká
        const overlay = document.getElementById('modal-overlay');
        if (!overlay || getComputedStyle(overlay).display === 'none') showShipUnloadModal(v.id);
        return;
    }

    if (type === 'plane') v.handlingUntil = getGameMinute() + HANDLING_HOURS.plane * 60;

    // Radimrd Completion for Trucks & Planes
    addMoney(pay);
    if (typeof playCashSound === 'function') playCashSound();
    state.stats.totalEarned += pay;
    state.stats.deliveries++;
    state.stats.distance += v.job.dist || 0;
    v.loc = v.job.dest; 
    v.lastTrip = { to: v.job.dest, pay, cargo: v.job.cargo || '', at: getGameMinute() }; // co a za kolik dovezl naposledy (karta na mapě)
    if (type === 'truck') refuelAtStation(v);

    // Telemetrie divize
    let divKey = type === 'ship' ? 'ships' : (type === 'plane' ? 'planes' : 'trucks');
    state.stats.byDivision = state.stats.byDivision || {
        trucks: { deliveries: 0, distance: 0, earned: 0 },
        ships: { deliveries: 0, distance: 0, earned: 0 },
        planes: { deliveries: 0, distance: 0, earned: 0 }
    };
    state.stats.byDivision[divKey].deliveries = (state.stats.byDivision[divKey].deliveries || 0) + 1;
    state.stats.byDivision[divKey].distance = (state.stats.byDivision[divKey].distance || 0) + (v.job.dist || 0);
    state.stats.byDivision[divKey].earned = (state.stats.byDivision[divKey].earned || 0) + pay;
    
    notify("DORUČENO", `${icon} ${v.model} → ${v.job.dest}. +${pay.toLocaleString()} Kč`, "success");
    SysLog('DISPEČINK', `📦 ${icon} ${v.model} doručil zakázku do ${v.job.dest}. Výdělek: +${pay.toLocaleString()} Kč.`);

    if (v.job.factionId && !v.job.isBlackMarket) {
        state.factions[v.job.factionId] = (state.factions[v.job.factionId] || 0) + Math.round((Math.floor(Math.random() * 5) + 5) * getGlobalFx().partnerRep);
        if(state.factions[v.job.factionId] > 1000) state.factions[v.job.factionId] = 1000;
        renderFactions();
    }

    if (type === 'truck') {
        const d = state.drivers.find(x => x.id == v.driverId);
        if (d) {
            let xpGain = getDeliveryXp();
            d.xp += xpGain; 
            d.deliveries = numOr(d.deliveries, 0) + 1;
            if(d.xp >= d.req) { 
                d.level++; 
                d.xp = 0; 
                d.req = Math.floor(d.req * 1.5); 
                d.skills.spd = (d.skills.spd || 0) + 1; 
                notify("LEVEL UP", `${d.name} ${bySex(d, 'dosáhl', 'dosáhla')} levelu ${d.level}!`, "gold"); 
                SysLog('HR', `⭐ ${driverWord(d)} ${d.name} ${bySex(d, 'dosáhl', 'dosáhla')} Levelu ${d.level}!`);
                renderHR(); 
            }
        }
    }
    
    gainDispatcherXP(15);
    if (v.base !== 'usa') progressContracts(v.loc); // smlouvy se plní zbožím z Evropy
    
    if (v.queue && v.queue.length > 0) {
        v.job = v.queue.shift();
        v.progress = 0;
        notify("PLÁNOVAČ TRAS", `${v.model} ihned pokračuje další zakázkou → ${v.job.dest}.`, "info");
        SysLog('DISPEČINK', `🔄 ${v.model} zahájil další zakázku z fronty → ${v.job.dest}.`);
    } else {
        v.job = null;
        v.progress = 0;
        if (type === 'truck') v.loc = getHomeCity(v); // bez další zakázky se vrací na základnu
    }
}

const SHIP_UNLOAD_HOURS = 6; // po kolika herních hodinách se náklad prodá sám

// Nabídka na vyložení je uložená u lodi, takže přežije zavření okna i načtení hry.
function getShipOffer(v) {
    if (!v.unloadOffer) {
        const cargoType = (v.job && v.job.cargoType) || 'sea';
        const items = (typeof CARGO_TYPES !== 'undefined' && CARGO_TYPES[cargoType]) ? CARGO_TYPES[cargoType] : ['Kontejnerový náklad'];
        v.unloadOffer = { pay: Math.floor((v.job && v.job.pay) || 0), cargoType: cargoType, cargoName: items[0], since: state.day * 1440 + state.hour * 60 + state.minute };
    }
    return v.unloadOffer;
}

function getShipHoursLeft(v, absTime) {
    const now = absTime !== undefined ? absTime : state.day * 1440 + state.hour * 60 + state.minute;
    return Math.max(0, Math.ceil((getShipOffer(v).since + SHIP_UNLOAD_HOURS * 60 - now) / 60));
}

function showShipUnloadModal(vid) {
    const v = state.ships.find(s => String(s.id) === String(vid));
    if (!v || !v.job || !v.awaitingUnload) return;
    const offer = getShipOffer(v);
    showModal(`
        <h2>🚢 Loď ${v.model} dorazila do přístavu</h2>
        <p>Cílový přístav: <b>${v.job.dest}</b></p>
        <p>Náklad: <b>${offer.cargoName}</b></p>
        <p>Odměna za okamžitý prodej: <b style="color:var(--green)">${offer.pay.toLocaleString()} Kč</b></p>
        <p><i>Uložený náklad můžeš do 7 dní rozvézt do vlastní sítě čerpaček s motorestem (+30 % příjem ze zakázek na 2 dny), nebo ho později prodat se srážkou.</i></p>
        <p style="font-size:12px; color:var(--text-muted)">Když se nerozhodneš, náklad se za ${getShipHoursLeft(v)} h prodá sám.</p>
        <div style="display:flex; gap:10px; margin-top:20px; flex-wrap:wrap">
            <button class="btn btn-green" onclick="sellShipCargo('${v.id}', ${offer.pay})">💰 PRODAT IHNED</button>
            <button class="btn btn-blue" onclick="storeShipCargo('${v.id}')">📦 ULOŽIT DO SKLADU</button>
            <button class="btn btn-dark" onclick="closeModal()">ROZHODNU SE POZDĚJI</button>
        </div>
    `);
}

function sellShipCargo(vid, pay) {
    const v = state.ships.find(s => String(s.id) === String(vid));
    if (!v || !v.job) return;
    if (!v.awaitingUnload && !(v.progress >= 100)) return; // náklad už je prodaný (dvojklik)
    if (v.unloadOffer) pay = v.unloadOffer.pay;
    pay = Math.max(0, Math.floor(Number(pay) || 0));
    
    addMoney(pay);
    if (typeof playCashSound === 'function') playCashSound();
    state.stats.totalEarned += pay;
    state.stats.deliveries++;
    state.stats.distance += v.job.dist || 0;

    state.stats.byDivision = state.stats.byDivision || {
        trucks: { deliveries: 0, distance: 0, earned: 0 },
        ships: { deliveries: 0, distance: 0, earned: 0 },
        planes: { deliveries: 0, distance: 0, earned: 0 }
    };
    state.stats.byDivision.ships.deliveries = (state.stats.byDivision.ships.deliveries || 0) + 1;
    state.stats.byDivision.ships.distance = (state.stats.byDivision.ships.distance || 0) + (v.job.dist || 0);
    state.stats.byDivision.ships.earned = (state.stats.byDivision.ships.earned || 0) + pay;
    
    // Pokračovat v dokončení jobu
    finishShipJob(v);
    if (!window.__IS_SIMULATION__) {
        closeModal();
        renderOverseas();
        saveGame();
    }
    notify("PRODEJ NÁKLADU", `Náklad z lodi ${v.model} prodán za ${pay.toLocaleString()} Kč.`, "success");
}

function storeShipCargo(vid, cargoType, cargoName, pay) {
    const v = state.ships.find(s => String(s.id) === String(vid));
    if (!v || !v.job || !v.awaitingUnload) return;
    const offer = getShipOffer(v);
    cargoType = offer.cargoType; cargoName = offer.cargoName; pay = offer.pay;
    
    // Uložit do skladu
    if (!state.warehouse.shipCargo) state.warehouse.shipCargo = [];
    state.warehouse.shipCargo.push({
        type: cargoType,
        name: cargoName,
        value: pay,
        storedDay: state.day
    });
    
    // Pokračovat v dokončení jobu bez peněz
    finishShipJob(v);
    closeModal();
    notify("ULOŽENÍ NÁKLADU", `Náklad z lodi ${v.model} uložen do skladu.`, "info");
    renderWarehouse(); // Aktualizovat zobrazení skladu
    renderOverseas();
    saveGame();
}

function finishShipJob(v) {
    v.awaitingUnload = false;
    delete v.unloadOffer;
    if (!v.job) return;
    v.handlingUntil = getGameMinute() + HANDLING_HOURS.ship * 60;
    v.loc = v.job.dest;
    
    if (v.job.factionId && !v.job.isBlackMarket) {
        state.factions[v.job.factionId] = (state.factions[v.job.factionId] || 0) + Math.round((Math.floor(Math.random() * 5) + 5) * getGlobalFx().partnerRep);
        if(state.factions[v.job.factionId] > 1000) state.factions[v.job.factionId] = 1000;
        renderFactions();
    }
    
    gainDispatcherXP(15);
    
    // Progress active contracts
    progressContracts(v.loc);
    
    if (v.queue && v.queue.length > 0) {
        v.job = v.queue.shift();
        v.progress = 0;
        notify("PLÁNOVAČ TRAS", `${v.model} ihned pokračuje další zakázkou → ${v.job.dest}.`, "info");
    } else {
        v.job = null;
        v.progress = 0;
    }
}

function tick() {
    // INTERMODALNÍ SYNERGIE: Kontrola expirace synergického bonusu
    if (state.synergyBonus && state.synergyBonus.active && state.day > state.synergyBonus.endDay) {
        state.synergyBonus.active = false;
        notify('SYNERGIE VYPRŠELA', 'Synergický bonus z rozvodu nákladu skončil.', 'info');
    }

    // DENNÍ UDÁLOSTI: Kontrola expirace efektů
    if (state.planeBonus && state.planeBonus.active && state.day > state.planeBonus.endDay) {
        state.planeBonus.active = false;
    }
    if (state.fuelDiscount && state.fuelDiscount.active && state.day > state.fuelDiscount.endDay) {
        state.fuelDiscount.active = false;
    }
    if (state.shipPenalty && state.shipPenalty.active && state.day > state.shipPenalty.endDay) {
        state.shipPenalty.active = false;
    }
    if (state.roadPenalty && state.roadPenalty.active && state.day > state.roadPenalty.endDay) {
        state.roadPenalty.active = false;
    }
    if (state.weatherPenalty && state.weatherPenalty.active && state.day > state.weatherPenalty.endDay) {
        state.weatherPenalty.active = false;
    }
    if (state.insurancePenalty && state.insurancePenalty.active && state.day > state.insurancePenalty.endDay) {
        state.insurancePenalty.active = false;
    }

    state.minute++;
    if (state.minute >= 60) { state.minute = 0; state.hour++; hourly(); }
    if (state.hour >= 24) { state.hour = 0; state.day++; daily(); }

    const absTime = state.day * 1440 + state.hour * 60 + state.minute;
    const w = WEATHER_TYPES.find(x => x.id === state.weather) || WEATHER_TYPES[0];
    let mapUpdate = false;
    const fx = getGlobalFx(); // pro všechny vozy v této minutě stejné
    const patrol = getPatrolProtection();

    if (state.money > state.stats.maxMoney) { state.stats.maxMoney = state.money; renderStats(); }
    
    if (state.researching) {
        state.researching.progress += 1 + fx.research;
        if (state.researching.progress >= state.researching.duration) { 
            state.researching.progress = state.researching.duration; // cap it 
            state.tech.push(state.researching.id); 
            notify("VÝZKUM DOKONČEN", `Výzkum technologie dokončen!`, "success"); 
            state.researching = null; 
            renderTech(); updateUI();
            saveGame(); 
        } else if (state.minute % 10 === 0 && document.getElementById('tab-tech')?.classList.contains('active')) {
            renderTech();
        }
    }

    // Progresivní stavba patra Jirstan Tower
    if (state.tower && state.tower.underConstruction) {
        state.tower.underConstruction.progress += 100 / TOWER_BUILD_MINUTES;
        if (state.tower.underConstruction.progress >= 100) {
            let buildId = state.tower.underConstruction.floorId;
            state.tower.floors.push(buildId);
            state.tower.levels = state.tower.levels || {};
            state.tower.levels[buildId] = 1;
            state.tower.underConstruction = null;
            const floorObj = TOWER_FLOORS_DB.find(f => f.id === buildId);
            notify("TOWER DOKONČENA", `Výstavba patra ${floorObj?.name || buildId} byla úspěšně dokončena!`, "success");
            pushToTicker(`<b>JIRSTAN TOWER:</b> Patro ${floorObj?.name || buildId} bylo dokončeno a zprovozněno!`, "success");
            saveGame();
        }
        if (document.getElementById('tab-tower')?.classList.contains('active')) renderTower();
    }

    if (state.staff.dispatcher.active && state.minute % 15 === 0) autoDispatch(absTime);
    doStartSteps();

    // Kamiony
    state.vehicles.forEach(v => {
        if(!v.job) return;
        // Black Market
        if (v.job.isBlackMarket && Math.random() < 0.005 * (1 - patrol)) { 
            let fine = Math.floor(v.job.pay * 1.5 * fx.damage);
            if (fx.damage < 0.45) {
                notify("POLICIE ZASAHUJE!", `Auto ${v.model} chyceno! Pojištění nebo Bezpečnostní oddělení uhradilo většinu pokuty. Stálo tě to jen ${fine.toLocaleString()} Kč!`, "warning");
            } else {
                notify("POLICIE ZASAHUJE!", `Vozidlo ${v.model} chyceno! Pokuta ${fine.toLocaleString()} Kč a obří pokles reputace!`, "danger");
                addReputation(-Math.round(15 * fx.damage));
            }
            addMoney(-fine);
            v.job = null; v.progress = 0;
            if(v.queue && v.queue.length > 0) { v.job = v.queue.shift(); }
            updateUI(); return; 
        }

        if(processMovement(v, 'truck', w, absTime, fx)) {
            mapUpdate = true;
            if(v.progress >= 100) completeJob(v, 'truck');
        }
    });

    // Lodě
    state.ships.forEach(s => {
        if(!s.job) return;
        if (s.awaitingUnload) {
            // Loď kotví: nejede, nespotřebovává palivo a po několika hodinách prodá náklad sama
            if (getShipHoursLeft(s, absTime) <= 0) {
                const modalOpen = document.getElementById('modal-overlay')?.style.display === 'flex';
                const isMine = modalOpen && document.getElementById('modal-content')?.innerHTML.includes(`sellShipCargo('${s.id}'`);
                const keepModal = modalOpen && !isMine;
                sellShipCargo(s.id, getShipOffer(s).pay);
                if (keepModal) document.getElementById('modal-overlay').style.display = 'flex';
            }
            return;
        }
        if(processMovement(s, 'ship', w, absTime, fx)) {
            mapUpdate = true;
            if(s.progress >= 100) completeJob(s, 'ship');
        }
    });

    // Letadla
    state.planes.forEach(p => {
        if(!p.job) return;
        if(processMovement(p, 'plane', w, absTime, fx)) {
            mapUpdate = true;
            if(p.progress >= 100) completeJob(p, 'plane');
        }
    });

    const uiTime = document.getElementById('ui-time');
    const uiDay = document.getElementById('ui-day');
    if (uiTime) uiTime.innerText = `${pad(state.hour)}:${pad(state.minute)}`;
    if (uiDay) uiDay.innerText = state.day;
    updateUI();
    if (mapUpdate && document.getElementById('tab-dispatch')?.classList.contains('active')) renderMap();
    if (state.minute % 5 === 0 && document.getElementById('tab-dispatch')?.classList.contains('active')) renderDispatch();
    if (document.getElementById('tab-hr')?.classList.contains('active')) renderPeople();
}

function pushToTicker(msg, type) {
    if (window.__IS_SIMULATION__) return;
    const timeStr = `D${state.day} ${pad(state.hour)}:${pad(state.minute)}`;
    
    // 1. Spodní statický panel Live Feed (max 3 položky, nejnovější nahoře)
    const track = document.getElementById('ticker-track');
    if (track) {
        const row = document.createElement('div');
        row.className = `ticker-item ${type || 'info'}`;
        row.innerHTML = `<span class="ticker-time">[${timeStr}]</span> <span class="ticker-text">${msg}</span>`;
        track.insertBefore(row, track.firstChild);
        while (track.children.length > 3) {
            track.removeChild(track.lastChild);
        }
    }

    // 2. Dispečerský Terminál
    const term = document.getElementById('dispatch-terminal');
    if (term) {
        if(term.innerHTML.includes("Čekám na události")) term.innerHTML = "";
        let color = "var(--text-main)";
        if(type === 'success') color = "var(--green)";
        if(type === 'warning') color = "var(--gold)";
        if(type === 'danger') color = "var(--red)";
        if(type === 'info') color = "#38bdf8";
        
        const log = document.createElement('div');
        log.style.cssText = `border-left: 3px solid ${color}; padding-left: 12px; background: rgba(255,255,255,0.04); padding-top: 8px; padding-bottom: 8px; border-radius: 0 6px 6px 0; animation: fadeInScale 0.3s ease-out forwards;`;
        log.innerHTML = `<span style="color:#888; font-family:'Orbitron'; font-size:11px; margin-right:8px; display:block; margin-bottom:4px">[${timeStr}]</span> <span style="color:${color}; font-weight:600">${msg}</span>`;
        term.prepend(log);
        if(term.children.length > 50) term.removeChild(term.lastChild);
    }
}

function triggerInteractiveEvent() {
    if (state.vehicles.filter(v => v.job).length === 0) return; 
    
    const scenarios = [
        {
            title: "🛑 PODEZŘELÝ STOPAŘ",
            desc: "Jeden z tvých řidičů hlásí, že u cesty stojí chlap v obleku s kufříkem a nabízí 50 000 Kč v hotovosti za okamžitý odvoz. Vypadá ale dost nervózně...",
            choices: [
                { text: "VZÍT HO (Šance na 50k, ale riziko)", action: () => {
                    if(Math.random() > 0.4) {
                        addMoney(50000); notify("STOPAŘ", "Chlápek zaplatil a zmizel. +50 000 Kč!", "success"); pushToTicker("<b>BOKOVKA:</b> Řidič vzal stopaře a získal tučnou odměnu v hotovosti.", "success");
                    } else {
                        const fine = Math.floor(20000 * getGlobalFx().damage); addMoney(-fine); addReputation(-10); notify("POLICIE!", `Chlápek byl hledaný zločinec! Pokuta ${fine.toLocaleString()} Kč a vyšetřování.`, "danger"); pushToTicker("<b>SKANDÁL:</b> Jirstan Logistics vyšetřován za napomáhání zločinci. Reputace klesá.", "danger");
                    }
                }},
                { text: "IGNOROVAT (Bezpečí)", action: () => {
                    notify("BEZPEČÍ", "Řidič projel kolem. Jistota je jistota.", "info"); pushToTicker("<b>DISPEČINK:</b> Podezřelý stopař nahlášen policii, jedeme dál bez zdržení.", "info");
                }}
            ]
        },
        {
            title: "⛈️ ZKRATKA PŘES HORY",
            desc: "Kamion s důležitým nákladem uvízl ve strašlivé koloně kvůli nehodě. Dispečer navrhuje riskantní zkratku přes neudržovaný horský průsmyk. Ušetříme čas?",
            choices: [
                { text: "RISKNOUT TO (Zrychlení zakázky)", action: () => {
                    if(Math.random() > 0.4) {
                        state.vehicles.filter(v=>v.job).forEach(v => v.progress = Math.min(99, v.progress + 15));
                        notify("ZKRATKA", "Vyšlo to! Kamiony se výrazně posunuly k cíli.", "success"); pushToTicker("<b>LOGISTIKA:</b> Riskantní zkratka ušetřila několik hodin cesty.", "success");
                    } else {
                        state.vehicles.filter(v=>v.job).forEach(v => v.cond = Math.max(0, v.cond - 25));
                        notify("NEHODA", "Špatný nápad. Extrémní poškození podvozků na kamenité cestě (-25% stav).", "warning"); pushToTicker("<b>NEHODA:</b> Pokus o zkratku skončil poškozením flotily.", "warning");
                    }
                }},
                { text: "POČKAT V KOLONĚ", action: () => {
                    notify("KOLONA", "Čekáme. Zdržíme se, ale auta jsou celá.", "info"); pushToTicker("<b>DOPRAVA:</b> Kamiony stojí v obrovské koloně, nabírají zpoždění.", "warning");
                }}
            ]
        },
        {
            title: "🤑 KORUPCE NA CELNICI",
            desc: "Celník na hranicích zdržuje náš kamion a zjevně očekává 'všimné'. Pokud nezaplatíme 20 000 Kč, prý vozidlo zdrží o půl dne.",
            choices: [
                { text: "ZAPLATIT ÚPLATEK (Rychlý průjezd)", action: () => {
                    addMoney(-20000);
                    notify("CELNICE", "Zaplaceno. Kamion okamžitě projel.", "success"); pushToTicker("<b>HRANICE:</b> Kamion prošel celnicí nečekaně rychle díky 'všimnému'.", "success");
                }},
                { text: "ODMÍTNOUT (Ztráta času)", action: () => {
                    state.vehicles.filter(v=>v.job).forEach(v => v.progress = Math.max(0, v.progress - 15));
                    notify("CELNICE", "Celník se naštval a kamion rozebral do šroubku. Obří zdržení.", "danger"); pushToTicker("<b>HRANICE:</b> Dlouhá a nepříjemná celní kontrola masivně zdržuje dodávku.", "danger");
                }}
            ]
        }
    ];
    
    let s = scenarios[Math.floor(Math.random() * scenarios.length)];
    let h = `<h2 style="color:var(--orange)">${s.title}</h2>
             <p style="font-size:15px; margin-bottom:25px; line-height:1.5; color:var(--text-main)">${s.desc}</p>
             <div style="display:flex; gap:15px; flex-wrap:wrap">`;
    
    s.choices.forEach((c, idx) => {
        window[`tempAction${idx}`] = () => { c.action(); closeModal(); updateUI(); saveGame(); };
        let btnClass = idx === 0 ? 'btn-orange' : 'btn-dark';
        h += `<button class="btn ${btnClass}" style="flex:1; padding:15px; font-size:13px" onclick="window.tempAction${idx}()"><b>${c.text}</b></button>`;
    });
    h += `</div>`;
    
    document.getElementById('modal-content').innerHTML = h;
    document.getElementById('modal-overlay').style.display = 'flex';
}

function triggerRandomEvent() {
    if (state.vehicles.filter(v => v.job).length === 0 && state.ships.filter(s=>s.job).length === 0 && state.planes.filter(p=>p.job).length === 0) return; 
    const events = [
        { msg: "Jeden z řidičů dostal pokutu za rychlost!", cost: -15000, rep: -1, type: "bad" },
        { msg: "Obrovská zácpa na dálnici zdržela dopravu. Řidiči jsou naštvaní.", energy: -10, morale: -15, type: "bad" },
        { msg: "Pomoc uvízlému vozidlu! Skvělé PR pro Jirstan.", rep: 3, reward: 5000, type: "good" },
        { msg: "Zákazník ocenil bleskové doručení extrémním dýškem.", reward: 25000, type: "good" },
        { msg: "Běžná silniční a celní kontrola proběhla bez problému.", type: "neutral" },
        { msg: "Prasklá pneumatika si vyžádala rychlý a drahý servis na cestě.", cost: -8000, type: "bad" },
        { msg: "Řidiči našli skvělou zkratku, ušetřili trochu paliva a energie.", energy: 15, type: "good" }
    ];
    let ev = JSON.parse(JSON.stringify(events[Math.floor(Math.random() * events.length)]));
    
    // Satelitní patrola z 5. patra věže
    if (ev.type === "bad" && Math.random() < getPatrolProtection()) {
        pushToTicker('<b>[BEZPEČNOST]</b> 🛡️ Satelitní patrola problém odhalila včas, firma nepřišla o nic.', 'cyan');
        return;
    }

    // Ochranná mechanika: Astra (Šéf bezpečnosti)
    if (ev.type === "bad") {
        const astraLvl = (state.securityDog && state.securityDog.level) ? state.securityDog.level : 1;
        const blockChance = Math.min(0.70, astraLvl * 0.05); // 5% za každý level
        if (Math.random() < blockChance) {
            pushToTicker(`<b>[BEZPEČNOST]</b> 🐕 Astra zachytila narušitele ve Velkoskladu! Sabotáž překažena.`, 'cyan');
            notify("BEZPEČNOST", "🐕 Astra zachytila incident a ochránila firmu!", "success");
            SysLog('BEZPEČNOST', '🐕 Astra zachytila narušitele ve Velkoskladu! Sabotáž překažena.');
            return;
        }
    }

    state.stats.events++;

    const damage = getGlobalFx().damage;
    if (ev.cost && ev.cost < 0 && damage < 1) {
        ev.cost = -Math.floor(-ev.cost * damage);
        ev.msg += ` (Pojištění a bezpečnost uhradily ${Math.round((1 - damage) * 100)} % škody!)`;
    }

    if (ev.cost) addMoney(ev.cost);
    if (ev.reward) addMoney(ev.reward);
    if (ev.rep) addReputation(ev.rep);
    if (ev.energy || ev.morale) {
        state.drivers.forEach(d => {
            if (ev.energy) d.energy = Math.min(100, Math.max(0, d.energy + ev.energy));
            if (ev.morale) d.morale = Math.min(100, Math.max(0, d.morale + ev.morale));
        });
    }

    let color = ev.type === "good" ? "success" : (ev.type === "bad" ? "warning" : "info");
    notify("UDÁLOST", ev.msg, color);
    pushToTicker(`<b>DISPEČINK HLÁSÍ:</b> ${ev.msg}`, color);
    updateUI();
}

