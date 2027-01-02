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
            if (def && state.hqBuild && state.hqBuild[k]) assets += def.baseCost * (lvl + 1); // zaplacená stavba, která ještě běží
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

// Která auta dispečer řídí a které zakázky nechá hráči, rozhoduje dispecer.js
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
        renewOffers();
        pushToTicker(`<b>DISPEČER:</b> Žádné nabídky, právě hledám nové zakázky...`, "info");
        SysLog('DISPEČINK', `Burza byla prázdná, vygenerováno ${state.offers.length} nových nabídek.`);
    } else if (state.offers.length < 5) {
        renewOffers();
        SysLog('DISPEČINK', `Nízký počet nabídek, doplněno na ${state.offers.length}.`);
    }

    // 2. Find all vehicles that can accept more jobs
    const availableVehicles = getDispatchedCars().filter(v => {
        if (v.stayHome) return false; // hráč chce auto doma (garaz.js)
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
        if (isCourseBooked(d)) return false; // zapsaný na kurz nebo už na něm (akademie.js)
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
        const maxJobs = Math.min(DISPATCH_QUEUE, 2 + Math.floor(dispatcherLevel / 2));
        const currentJobs = (v.job ? 1 : 0) + v.queue.length;
        if (currentJobs >= maxJobs) {
            SysLog('DISPEČINK', `Vozidlo ${v.model}: plná fronta (${currentJobs}/${maxJobs}).`);
            return false;
        }
        return true;
    });

    SysLog('DISPEČINK', `Dostupná vozidla pro dispečink: ${availableVehicles.length} / ${state.vehicles.length}.`);
    if (availableVehicles.length === 0) return;

    let assignedCount = dispatchOwnRides(availableVehicles); // nejdřív stálí zákazníci a smlouvy (customers.js)
    const sortedOffers = getDispatcherOffers();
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
            const back = loadRide(vehicle, offer).back;
            if (vehicle.job === offer) {
                notify("CHYTRÝ DISPEČINK", `${vehicle.model} automaticky vyslán do ${offer.dest}.`, "info");
                SysLog('DISPEČINK', `🚀 ${vehicle.model} [${vehicle.type}] vyslán do ${offer.dest} (Odměna: ${(offer.pay||0).toLocaleString('cs-CZ')} Kč).`);
            } else {
                notify("CHYTRÝ DISPEČINK", `Zakázka do ${offer.dest} přidána do fronty vozu ${vehicle.model}.`, "info");
                SysLog('DISPEČINK', `📑 Zakázka do ${offer.dest} přidána do fronty vozu ${vehicle.model}.`);
            }
            
            if (back) SysLog('DISPEČINK', `↩ ${vehicle.model} zpátky přiveze: ${back.cargo} z města ${back.from}.`);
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
    if (type === 'truck' && isConvoyWaiting(v)) return false; // v konvoji nikdo neujíždí (konvoj.js)
    if (type === 'truck' && isRoadStop(v, absTime)) return false; // řidič volá, nebo se událost na cestě ještě vyřizuje
    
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

        if (isOnCourse(d)) return false; // celý den na kurzu (akademie.js)

        // 2. PAUZA / SPÁNEK = STOP (PŘESNĚ 0 KILOMETRŮ, ŽÁDNÝ POSUN)
        if (d.restUntil && d.restUntil > absTime) {
            return false;
        }
        
        // 3. ZERO ENERGY = STOP (PŘESNĚ 0 KILOMETRŮ, ŽÁDNÝ POSUN)
        if (d.energy <= 0) {
            d.energy = 0;
            const sleep = getSleepHours(9, v); // povinný AETR spánek
            d.restUntil = absTime + sleep * 60;
            notify(bySex(d, "ŘIDIČ VYČERPÁN", "ŘIDIČKA VYČERPÁNA"), `${d.name} ${bySex(d, 'zastavil', 'zastavila')} na odpočívadle a spí ${sleep} hodin.`, "warning");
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

        if (numOr(v.cleanliness, 100) < 50) d.morale = Math.max(getMoodFloor(d), numOr(d.morale, 100) - 0.05);
        if (v.partQuality === 'cheap') d.morale = Math.max(getMoodFloor(d), numOr(d.morale, 100) - 0.05);
        else if (v.partQuality === 'premium') d.morale = Math.min(100, numOr(d.morale, 100) + 0.02);
        if (isFavCar(v, d)) d.morale = Math.min(100, numOr(d.morale, 100) + FAV_MORALE);
        if (stats.mood) d.morale = Math.min(100, numOr(d.morale, 100) + stats.mood * 100 / 60); // pohodlná kabina, číslo je za hodinu

        // Spotřeba energie řidiče: 100 energie = ~540 minut (9 hodin jízdy)
        const _eLoss = 0.185 * stats.fatigue;
        
        d.energy = Math.max(0, numOr(d.energy, 100) - _eLoss);
        
        if (d.energy <= 0) {
            d.energy = 0;
            const sleep = getSleepHours(9, v); // povinný AETR spánek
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
    v.wear = Math.min(100, (Number(v.wear) || 0) + (wearRate * wearKm * (v.underUntil > state.day ? WASH_UNDER : 1)));
    state.stats.fuelUsed = (Number(state.stats.fuelUsed) || 0) + fuelLoss / 100 * getTankLitres(v, type);
    
    if (v.wear > 80 && !v.job.convoy && Math.random() < 0.0005 * (v.wear - 75) * breakdownRisk) {
        v.isBroken = true; playNews('broken');
        notify("PORUCHA STROJE", `Vozidlo ${v.model} se porouchalo na trase! Odtáhni jej do Autodílny Jirstanov.`, "danger");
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
    
    if (deliveredType && !v.job.unitPrice && !v.job.back && state.cityPrices && state.cityPrices[v.job.dest]) { // domluvená dodávka cenu ve městě nesráží
        let oldP = state.cityPrices[v.job.dest][deliveredType];
        let pctDrop = v.job.isCustomCommodity ? Math.max(0.70, 1 - (v.job.qty * 0.006)) : 0.95;
        state.cityPrices[v.job.dest][deliveredType] = Math.max(10, Math.floor(oldP * pctDrop));
        if (v.job.isCustomCommodity) pushToTicker(`<b>TRH:</b> Tvoje dodávka srazila cenu ve městě ${v.job.dest}: ${v.job.cargo}, teď ${cs(state.cityPrices[v.job.dest][deliveredType])} Kč za kus.`, "info");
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
    const dirtyPenalty = Math.max(0, Math.floor((50 - numOr(v.cleanliness, 100)) / 10) * 10), late = isJobLate(v.job);
    if (type === 'truck') { noteRide(v, late); countTrialRide(v); } // z čeho je firma známá (povest.js) a zkouška z laboratoře (vyzkum-objevy.js)
    if (late) {
        pay = Math.floor(pay * (1 - LATE_PAY_CUT));
        const lateLoss = complain(REP_LATE * (getWayFx('jizdy', 'calm') || 1), 'pozdní doručení');
        state.stats.lateDeliveries = (state.stats.lateDeliveries || 0) + 1;
        notify("ZPOŽDĚNÍ", `${v.model} dojel do města ${v.job.dest} po termínu: −${pct(LATE_PAY_CUT)} odměny, −${lateLoss} reputace.`, "warning");
        pushToTicker(`<b>STÍŽNOST:</b> Zákazník z města ${v.job.dest} čekal déle, než bylo domluveno (−${lateLoss} reputace).`, "warning");
    } else if (!isPrSabotage() && !dirtyPenalty) {
        addReputation(getDeliveryRep(type), 'doručení včas');
    }

    if (dirtyPenalty) {
        pay = Math.floor(pay * (1 - dirtyPenalty / 100));
        // Zákazníci si na jeden vůz stěžují nejvýš jednou denně
        const loss = v.dirtyComplaintDay === state.day ? 0 : complain(REP_DIRTY, 'špinavé auto');
        v.dirtyComplaintDay = state.day;
        SysLog('FLOTILA', `${v.model} přijel špinavý (−${dirtyPenalty} % odměny, −${loss} reputace).`);
        tellOnceADay('dirty', 'ŠPINAVÁ AUTA', n => n === 1 ? `${v.model} přijel špinavý, zákazník strhl ${dirtyPenalty} % odměny. Pomůže myčka.` : `Dnes už ${n}× strhl zákazník část odměny kvůli špíně, naposled za ${v.model}. Pomůže myčka.`, "warning");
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
        
        SysLog('ZÁMOŘÍ', `🚢 Loď ${v.model} dorazila do přístavu ${v.job.dest}. Hodnota nákladu: ${pay.toLocaleString('cs-CZ')} Kč.`);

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

    if (type === 'plane') v.handlingUntil = getGameMinute() + getHandlingHours('plane') * 60;

    // Radimrd Completion for Trucks & Planes
    addMoney(pay);
    if (typeof playCashSound === 'function') playCashSound();
    state.stats.totalEarned += pay;
    state.stats.deliveries++;
    state.stats.distance += v.job.dist || 0;
    v.loc = v.job.dest; 
    v.lastTrip = { to: v.job.dest, pay, cargo: v.job.cargo || '', at: getGameMinute() }; // co a za kolik dovezl naposledy (karta na mapě)
    if (type === 'truck') { countChapterCity(v.type, v.job.dest); refuelAtStation(v); }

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
    
    notify("DORUČENO", `${icon} ${v.model} → ${v.job.dest}. +${pay.toLocaleString('cs-CZ')} Kč`, "success");
    SysLog('DISPEČINK', `📦 ${icon} ${v.model} doručil zakázku do ${v.job.dest}. Výdělek: +${pay.toLocaleString('cs-CZ')} Kč.`);

    if (v.job.factionId && !v.job.isBlackMarket) {
        state.factions[v.job.factionId] = (state.factions[v.job.factionId] || 0) + Math.round((Math.floor(Math.random() * 5) + 5) * getGlobalFx().partnerRep);
        if(state.factions[v.job.factionId] > 1000) state.factions[v.job.factionId] = 1000;
        renderCompetition(); renderServis(); renderWarehouse(); renderGarage();
    }

    if (type === 'truck') {
        const d = state.drivers.find(x => x.id == v.driverId);
        if (d) {
            let xpGain = getDeliveryXp();
            d.xp += xpGain; 
            d.deliveries = numOr(d.deliveries, 0) + 1; countWeekTrip(v, d, pay);
            if(d.xp >= d.req) { 
                d.level++; 
                d.xp = 0; 
                d.req = Math.floor(d.req * 1.5); 
                d.skills.spd = (d.skills.spd || 0) + 1; 
                notify("NOVÁ ÚROVEŇ", `${d.name} má úroveň ${d.level}.`, "gold"); 
                SysLog('HR', `⭐ ${driverWord(d)} ${d.name} ${bySex(d, 'dosáhl', 'dosáhla')} Levelu ${d.level}!`);
                renderHR(); 
            }
        }
    }
    
    gainDispatcherXP(DISPATCH_XP);
    if (v.base !== 'usa') progressContracts(v.loc, v.job); // smlouvy se plní zbožím z Evropy
    if (v.job.customerId) customerDelivered(v, v.job, late, dirtyPenalty > 0);
    if (v.job.convoy) convoyDelivered(v, pay); // konvoj.js
    if (v.job.town) townDelivered(v.job); // městečko (mestecko.js)
    if (v.job.depotLoad || v.job.depotRun) depotDelivered(v, v.job, pay); // prekladiste.js
    if (v.job.fest) festDelivered(v.job); // slavnost v Jirstanově (slavnosti.js)
    if (v.job.townOrder) townOrderDelivered(v, v.job, late); // přání hotové stavby (mestecko-zakazky.js)
    if (v.job.daily) dailyDelivered(v.job); // denní zakázka (today.js)
    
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
        <p>Odměna za okamžitý prodej: <b style="color:var(--green)">${offer.pay.toLocaleString('cs-CZ')} Kč</b></p>
        <p><i>Uložený náklad můžeš do 7 dní rozvézt do vlastní sítě čerpaček s motorestem (+30 % příjem ze zakázek na 2 dny), nebo ho později prodat se srážkou.</i></p>
        <p style="font-size:12px; color:var(--text-muted)">Když se nerozhodneš, náklad se za ${getShipHoursLeft(v)} h prodá sám.</p>
        <div style="display:flex; gap:10px; margin-top:20px; flex-wrap:wrap">
            <button class="btn btn-green" onclick="sellShipCargo('${v.id}', ${offer.pay})">Prodat hned</button>
            <button class="btn btn-blue" onclick="storeShipCargo('${v.id}')">Uložit do skladu</button>
            <button class="btn btn-dark" onclick="closeModal()">Rozhodnu se později</button>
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
    notify("PRODEJ NÁKLADU", `Náklad z lodi ${v.model} prodán za ${pay.toLocaleString('cs-CZ')} Kč.`, "success");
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
    v.handlingUntil = getGameMinute() + getHandlingHours('ship') * 60;
    v.loc = v.job.dest;
    
    if (v.job.factionId && !v.job.isBlackMarket) {
        state.factions[v.job.factionId] = (state.factions[v.job.factionId] || 0) + Math.round((Math.floor(Math.random() * 5) + 5) * getGlobalFx().partnerRep);
        if(state.factions[v.job.factionId] > 1000) state.factions[v.job.factionId] = 1000;
        renderCompetition(); renderServis(); renderWarehouse(); renderGarage();
    }
    
    gainDispatcherXP(DISPATCH_XP);
    
    // Progress active contracts
    progressContracts(v.loc, v.job);
    
    if (v.queue && v.queue.length > 0) {
        v.job = v.queue.shift();
        v.progress = 0;
        notify("PLÁNOVAČ TRAS", `${v.model} ihned pokračuje další zakázkou → ${v.job.dest}.`, "info");
    } else {
        v.job = null;
        v.progress = 0;
    }
}

// Všechno, co se stane uvnitř, je běh času, ne odpověď hráči (klid.js)
function tick() {
    klid.deep++;
    try { runMinute(); } finally { klid.deep--; }
    if (!klid.jump && !klid.deep && state.minute % 5 === 0) renderBell();
}
function runMinute() {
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
    tickHqBuild(); // stavba budov (hq_tower.js)
    serviceMinute(); // práce v autoservisu běží i bez hráče (opravny.js)

    const absTime = state.day * 1440 + state.hour * 60 + state.minute;
    const w = WEATHER_TYPES.find(x => x.id === state.weather) || WEATHER_TYPES[0];
    let mapUpdate = false;
    const fx = getGlobalFx(); // pro všechny vozy v této minutě stejné
    const patrol = getPatrolProtection();

    if (state.money > state.stats.maxMoney) { state.stats.maxMoney = state.money; renderStats(); }
    
    if (state.researching) {
        state.researching.progress += 1 + fx.research; labTick(state.researching);
        if (state.researching.progress >= state.researching.duration) { 
            state.researching.progress = state.researching.duration; // cap it 
            state.tech.push(state.researching.id); 
            notify("VÝZKUM DOKONČEN", `Výzkum technologie dokončen!`, "success"); 
            labDone(state.researching.id); state.researching = null; 
            renderTech(); updateUI();
            saveGame(); 
        } else if (state.minute % 10 === 0 && document.getElementById('tab-tech')?.classList.contains('active')) {
            renderTech();
        }
    }

    if (state.minute % 10 === 0 && document.getElementById('tab-achievements')?.classList.contains('active')) renderAchievements();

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
    doStartSteps(); doChapters();
    tickRoad(absTime); tickWeek();

    // Kamiony
    state.vehicles.forEach(v => {
        if(!v.job) return;
        // Black Market
        if (v.job.isBlackMarket && Math.random() < 0.005 * (1 - patrol)) { 
            let fine = Math.floor(v.job.pay * 1.5 * fx.damage);
            if (fx.damage < 0.45) {
                notify("POLICIE ZASAHUJE!", `Auto ${v.model} chyceno! Pojištění nebo Bezpečnostní oddělení uhradilo většinu pokuty. Stálo tě to jen ${fine.toLocaleString('cs-CZ')} Kč!`, "warning");
            } else {
                notify("POLICIE ZASAHUJE!", `Vozidlo ${v.model} chyceno! Pokuta ${fine.toLocaleString('cs-CZ')} Kč a obří pokles reputace!`, "danger");
                addReputation(-Math.round(15 * fx.damage), 'policie chytla černý náklad');
            }
            addMoney(-fine);
            v.job = null; v.progress = 0; if (getTripStart(v) === 'Jirstanov') dropFarRides(v);
            if(v.queue && v.queue.length > 0) { v.job = v.queue.shift(); }
            updateUI(); return; 
        }

        if(processMovement(v, 'truck', w, absTime, fx)) {
            mapUpdate = true;
            if(v.progress >= 100) completeJob(v, 'truck');
        }
    });
    convoyTick(); depotTick(); courseTick();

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
    renderCustomers();
    renderHome(); refreshDots(); if (document.getElementById('tab-dispatch')?.classList.contains('active')) renderNow(); // přehled vedle mapy (now.js)
}

// Řidič zavolá z cesty a hráč mu poradí. Všechny situace a jejich účinky jsou v road.js.
function triggerInteractiveEvent() { startRoadEvent(); }

// Drobnost, o které se nerozhoduje. Stane se jednomu řidiči na cestě a platí jen pro něj.
function triggerRandomEvent() {
    const pickNo = Math.floor(Math.random() * 7), crew = d => state.drivers.find(x => String(x.id) === String(d));
    const cars = state.vehicles.filter(v => v.job && crew(v.driverId)); if (!cars.length) return;
    const v = pickOne(cars), d = crew(v.driverId), who = txt(d.name), k = ROAD_SIZE[v.type] || 0.5;
    const ev = [
        { msg: `${who} ${bySex(d, 'dostal', 'dostala')} pokutu za rychlost.`, cost: -15000 * k, rep: -1, type: "bad" },
        { msg: `${who} ${bySex(d, 'uvízl', 'uvízla')} v dlouhé zácpě. Stálo to síly i náladu.`, energy: -10, morale: -15, type: "bad" },
        { msg: `${who} ${bySex(d, 'pomohl', 'pomohla')} uvízlému vozidlu. Skvělé PR pro Jirstan.`, rep: 3, reward: 5000 * k, type: "good" },
        { msg: `Zákazník ocenil bleskové doručení. ${who} veze do firmy extrémní dýško.`, reward: 25000 * k, type: "good" },
        { msg: `Silniční kontrola proběhla bez problému. ${who} má všechno v pořádku.`, type: "neutral" },
        { msg: `Od kola odletěl kamínek a rozbil čelní sklo (${txt(v.model)}). Servis přijel rovnou na cestu.`, cost: -8000 * k, type: "bad" },
        { msg: `${who} ${bySex(d, 'našel', 'našla')} skvělou zkratku a ušetřené síly se hodí.`, energy: 15, type: "good" }
    ][pickNo];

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

    const damage = getGlobalFx().damage, story = ev.msg;
    if (ev.cost && ev.cost < 0 && damage < 1) {
        ev.cost = -Math.floor(-ev.cost * damage);
        ev.msg += ` (Pojištění a bezpečnost uhradily ${Math.round((1 - damage) * 100)} % škody!)`;
    }

    if (ev.cost) addMoney(ev.cost);
    if (ev.reward) addMoney(ev.reward);
    tellWeek(d, story, { money: ev.cost || ev.reward, rep: ev.rep });
    if (ev.rep) addReputation(ev.rep, 'příhoda ve firmě');
    if (ev.energy) d.energy = Math.min(100, Math.max(0, numOr(d.energy, 100) + ev.energy));
    if (ev.morale) d.morale = Math.min(100, Math.max(getMoodFloor(d), numOr(d.morale, 100) + ev.morale));

    let color = ev.type === "good" ? "success" : (ev.type === "bad" ? "warning" : "info");
    notify("UDÁLOST", ev.msg, color);
    pushToTicker(`<b>DISPEČINK HLÁSÍ:</b> ${ev.msg}`, color);
    updateUI();
}

