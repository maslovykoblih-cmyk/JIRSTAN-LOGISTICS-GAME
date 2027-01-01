// --- INICIALIZACE ---
function init() {
    try {
        console.log("JIRSTAN: Inicializace hry spuštěna...");
        menu.fresh = !loadGame() && menu.open; // nový hráč nic neukládá, dokud v menu neklikne na Začít hrát
        console.log("JIRSTAN: Načtení z localStorage úspěšné. Stav:", state);
        
        getChapters(); // stará rozehraná hra zůstane bez zámků, nová začne první kapitolou (kapitoly.js)
        prepareMessages(); // starší zprávy (now.js)
        prepareCustomers(); // stálí zákazníci a jejich první objednávky (customers.js)
        prepareDaily(); prepareAsk(); prepareService(); // denní zakázka, žádosti řidičů a zákazníci autoservisu (today.js, requests.js, opravny.js)
        if (state.offers.length < 5) genOffers(true);
        if (state.availableContracts.length === 0) genContracts();
        
        state.vehicles.forEach(v => { if(!v.queue) v.queue = []; });
        if (!state.usedCars || state.usedCars.length === 0) genUsedCars(); 
        if (!state.bazaarMarket || state.bazaarMarket.length === 0) generateBazaarMarket();
        
        // Zajištění kompatibility pro V4.0 při načtení starého savu
        if(!state.ships) state.ships = [];
        if(!state.planes) state.planes = [];
        if(state.hq.port_hub === undefined) state.hq.port_hub = 0;
        if(state.hq.airport_hangar === undefined) state.hq.airport_hangar = 0;
        if(state.garageCapacity === undefined) state.garageCapacity = 5 + (state.hq.garage || 0) * 2;

        renderAll();
        if (window.gameInterval) clearInterval(window.gameInterval);
        window.gameInterval = setInterval(tick, 3000);
        setTimeout(fixMapSize, 500);
        window.addEventListener('resize', fixMapSize);
        
        try {
            initMegaHqVisualizer();
        } catch(vErr) {
            console.error("JIRSTAN: Chyba při startu Mega-Centrály:", vErr);
        }

        try {
            initLiveAuction();
        } catch(aErr) {
            console.error("JIRSTAN: Chyba při startu Živé aukce:", aErr);
        }
        console.log("JIRSTAN: Inicializace úspěšně dokončena!");
    } catch(err) {
        console.error("JIRSTAN: ZÁVAŽNÁ CHYBA PŘI INICIALIZACI HRY:", err);
        alert("Chyba při startu hry: " + err.message + "\nViz detaily v konzoli vývojáře (F12).");
    }
}


// Dokud je otevřené úvodní menu, čas ve hře stojí
function pauseGame() { clearInterval(window.gameInterval); clearInterval(window.liveAuctionTimer); }
function resumeGame() {
    if (pwa.closing) return; // hra běží v jiném okně nebo se právě načítá znovu
    pauseGame(); window.gameInterval = setInterval(tick, 3000);
    if (window.liveAuctionTimer) window.liveAuctionTimer = setInterval(liveAuctionTick, 1000);
}

function deepMerge(target, source) {
    for (const key in source) {
        if (source[key] && typeof source[key] === "object" && !Array.isArray(source[key])) {
            if (!target[key]) target[key] = {};
            deepMerge(target[key], source[key]);
        } else {
            if (source[key] !== undefined && source[key] !== null) {
                target[key] = source[key];
            }
        }
    }
    return target;
}

const LAST_SLOT_KEY = 'jirstan_v66_last_slot';

// Pozice, ve které se hrálo naposledy (výchozí je 1).
function getLastSlot() {
    try {
        const n = parseInt(localStorage.getItem(LAST_SLOT_KEY), 10);
        if (n >= 1 && n <= 3) return n;
    } catch(e) {}
    return 1;
}

function readSlot(slot) {
    let s = localStorage.getItem(`jirstan_v66_slot${slot}`);
    if (!s && Number(slot) === 1) s = localStorage.getItem("jirstan_v66_save");
    return s;
}

// Doplní fondy a akcie, které v uložené (nebo nové) hře chybí.
function ensureMarkets() {
    state.market = state.market || {};
    state.investments = state.investments || {};
    Object.keys(MARKET_DB).forEach(id => {
        if (!state.market[id]) {
            state.market[id] = { price: MARKET_DB[id].base, history: [MARKET_DB[id].base] };
        }
        if (state.investments[id] === undefined) {
            state.investments[id] = 0;
        }
    });
}

// Bez parametru načte naposledy hranou pozici, s parametrem přesně tu zvolenou.
// Vrací true, když se uložená hra opravdu načetla.
function loadGame(slot) {
    let useSlot = Number(slot) || getLastSlot();
    let s = readSlot(useSlot);
    if (!s && !slot && useSlot !== 1) {
        useSlot = 1;
        s = readSlot(1);
    }
    if (!s) {
        ensureMarkets();
        if (!state.financeHistory) {
            state.financeHistory = {
                money: [state.money],
                crypto: [state.investments.crypto || 0],
                day: [state.day]
            };
        }
        if (!state.warehouseHistory) {
            let totalStock = getStockTotal();
            state.warehouseHistory = {
                capacity: [state.warehouse.capacity],
                stock: [totalStock],
                day: [state.day]
            };
        }
        return false;
    }
    const rawSave = s;
    let ld;
    try {
        // Sanitize mojibake patterns from old browser saves using pure ASCII escape sequences
        s = s.replace(/K\u00C4\u0164|K\u00C4\u010D|K\u010D/g, "K\u010D")
             .replace(/\u0102\u013A\u017Asp\u00C4\u00E2\u20AC\u015Bch|\u00C4\u0103\u0161sp\u00C4\u203Ach|\u00FAsp\u011Bch/g, "\u00FAsp\u011Bch")
             .replace(/\u0102\u013A\u017Arove\u00C4\u0105\u00CB\u02C6|\u00FArove\u0148/g, "\u00FArove\u0148")
             .replace(/\u00C4\u0105\u00E2\u201E\u00A2idi\u00C4\u0164|\u0159idi\u010D/g, "\u0159idi\u010D")
             .replace(/V\u0102\u013A\u0161STAVBA|V\u00C3\u0165STAVBA|V\u00DDSTAVBA/g, "V\u00DDSTAVBA")
             .replace(/v\u0102\u00CB\u0165stavba|v\u00C3\u00BDstavba|v\u00FDstavba/g, "v\u00FDstavba")
             .replace(/CENTR\u0102 LA|CENTR\u00C3 LA|CENTR\u00C1LA/g, "CENTR\u00C1LA")
             .replace(/\u00C4\u0105\u00C2\u00A0KOLEN\u0102\u013A\u0164|\u0160KOLEN\u00CD/g, "\u0160KOLEN\u00CD")
             .replace(/ZAM\u00C4\u013A\u0161ENO|ZAM\u00C4\u015AENO|ZAM\u010CENO/g, "ZAM\u010CENO")
             .replace(/ODEM\u00C4\u013A\u0161ENO|ODEM\u00C4\u015AENO|ODEM\u010CENO/g, "ODEM\u010CENO");
        s = s.replace(/"Z\u00E1jezd"/g, '"Jirstanov"'); // město se základnou dostalo nové jméno: polohy aut, ceny ve městě i smlouvy
        ld = JSON.parse(s);
        if (!ld || !ld.version) throw new Error(`Pozice ${useSlot} neobsahuje platnou uloženou hru.`);
        
        if(ld.investments && typeof ld.investments.conservative === 'number' && !ld.market) {
            ld.market = JSON.parse(JSON.stringify(defaultState.market));
            ld.investments.conservative = ld.investments.conservative / 100;
            ld.investments.stock = ld.investments.stock / 500;
            ld.investments.crypto = ld.investments.crypto / 50;
        }
        
        state = JSON.parse(JSON.stringify(defaultState));
        deepMerge(state, ld);
        state.version = "V4.0";
        state.currentSaveSlot = useSlot;
        window.gameState = state;
        window.state = state;
    } catch(e) {
        // Vadnou pozici jen odložíme stranou, ostatní uložené hry zůstanou netknuté.
        console.error("Chyba načítání:", e);
        try { localStorage.setItem(`jirstan_v66_vadna_pozice${useSlot}`, rawSave); } catch(e2) {}
        if (!slot) { state.currentSaveSlot = useSlot; ensureMarkets(); }
        return false;
    }
    // Úrovně garáže v sídle dřív nepřidávaly slíbená místa. Zaplacené úrovně se započítají, a to jen jednou.
    if (!ld.hqGarageCounted) {
        state.garageCapacity = numOr(state.garageCapacity, 5) + (state.hq.garage || 0) * 2;
    }
    state.hqGarageCounted = true;
    // Bonus ředitele má strop. Kdo měl ve starší hře víc, tomu zůstane, co měl.
    if (!Number.isFinite(ld.ceoCap)) { const ceo = (state.drivers || []).find(d => isFounder(d, 1)); state.ceoCap = Math.max(CEO_FULL, numOr(ceo && ceo.level, 0)); }
    state.trailers = state.trailers || []; state.machines = state.machines || [];
    [...state.trailers, ...(state.vehicles || []).map(v => v && v.trailer)].forEach(t => { if (t && /radimrd/i.test(t.n || '')) t.n = 'PLACHTA'; }); // starší hra měla plachtu pod jiným jménem
    
    // Zajištění startovní licence pro řidiče #1 (Early game fix)
    if (state.drivers && state.drivers.length > 0) {
        if (!state.drivers[0].lic || state.drivers[0].lic.length === 0) {
            state.drivers[0].lic = ['express', 'stehovani'];
        }
    }
    
    if (state.bankDeposit === undefined) state.bankDeposit = 0;
    ensureMarkets();
    state.reputation = Math.min(MAX_REPUTATION, numOr(state.reputation, 100));
    if (!state.competitors) {
        state.competitors = JSON.parse(JSON.stringify(defaultState.competitors));
    } else {
        // Vyčistit neexistující konkurenty z uložení a doplnit chybějící
        for (let key in state.competitors) {
            if (!COMPETITORS_DB.some(x => x.id === key)) {
                delete state.competitors[key];
            }
        }
        COMPETITORS_DB.forEach(dbComp => {
            if (!state.competitors[dbComp.id]) {
                state.competitors[dbComp.id] = { power: dbComp.power, reputation: 100, boughtOut: false };
            }
        });
    }
    // Firma odkoupená podle starých pravidel je tvoje celá, výnos jejího podílu zůstává
    Object.values(state.competitors).forEach(c => { c.share = c.boughtOut && c.share === undefined ? 100 : numOr(c.share, 0); });
    if (state.hq.relax_zone === undefined) state.hq.relax_zone = 0;
    state.hqBuild = Object.fromEntries(Object.entries(ld.hqBuild || {}).filter(([id, until]) => HQ_DB.some(h => h.id === id) && Number.isFinite(until))); // rozestavěné budovy, stará hra žádné nemá
    if (!state.factions) state.factions = { nexus: 0, stavba: 0, fresh: 0 };
    
    if (!state.usedCars) state.usedCars = [];
    if (!state.bazaarMarket) state.bazaarMarket = [];
    if (!state.bazaarInventory) state.bazaarInventory = [];
    if (!state.warehouse) state.warehouse = { level: 1, capacity: 500, stock: { electronics: 0, food: 0, parts: 0, fresh_food: 0 }, cold_storage: 0, b2bContracts: [] };
    if (!state.warehouse.stock) state.warehouse.stock = { electronics: 0, food: 0, parts: 0, fresh_food: 0 };
    if (state.warehouse.stock.fresh_food === undefined) state.warehouse.stock.fresh_food = 0;
    state.warehouse.stock.gravel = numOr(state.warehouse.stock.gravel, 0);
    if (!state.quarry) state.quarry = { store: true };
    if (state.warehouse.cold_storage === undefined) state.warehouse.cold_storage = 0;
    if (!state.warehouse.b2bContracts) state.warehouse.b2bContracts = [];
    prepareDispatcher(); // kolik aut už řídil (dispecer.js)
    prepareSeason(); // střídání ročních období (season.js)
    prepareTrade(ld); // poptávka měst a první zboží pro prázdný sklad (trade.js)
    prepareTuning(ld); // nový ceník výbavy (workshop.js)
    if (!ld.start) state.start = { done: [], hidden: state.day > 5 || getDeliveries() >= 10, map: false }; // zavedená firma první kroky nepotřebuje
    if (!state.marketPrices) state.marketPrices = { electronics: 1000, food: 200, parts: 500, fresh_food: 300 };
    if (state.marketPrices.fresh_food === undefined) state.marketPrices.fresh_food = 300;
    if (!state.marketHistory) state.marketHistory = { electronics: [state.marketPrices?.electronics || 1000], food: [state.marketPrices?.food || 200], parts: [state.marketPrices?.parts || 500], fresh_food: [state.marketPrices?.fresh_food || 300] };
    if (!state.marketHistory.electronics) state.marketHistory.electronics = [state.marketPrices?.electronics || 1000];
    if (!state.marketHistory.food) state.marketHistory.food = [state.marketPrices?.food || 200];
    if (!state.marketHistory.parts) state.marketHistory.parts = [state.marketPrices?.parts || 500];
    if (!state.marketHistory.fresh_food) state.marketHistory.fresh_food = [state.marketPrices?.fresh_food || 300];
    if (state.carwash === undefined) state.carwash = { level: 1, autoWashStaff: false, incomeMultiplier: 1.0, waxActivated: false, waxUntil: 0, publicAccess: false, recycleWater: false };
    if (state.carwash.publicAccess === undefined) state.carwash.publicAccess = false;
    if (state.carwash.recycleWater === undefined) state.carwash.recycleWater = false;
    if (state.economyBuff === undefined || state.economyBuff === null) state.economyBuff = 0;
    // Starý bonus z minihry (+10 % po zbývající dny) se převede na nový dočasný bonus
    if (state.economyBuff > 0) {
        setOrderBuff(0.10, state.economyBuff * 24);
        state.economyBuff = 0;
    }
    if (state.minigamePlayedToday === undefined || state.minigamePlayedToday === null) state.minigamePlayedToday = false;
    if (!state.insurance) state.insurance = { active: false, days: 0 };

    // Add backward compatibility for Gas Network (NEW)
    state.gasNetwork = ld.gasNetwork || JSON.parse(JSON.stringify(defaultState.gasNetwork));
    if (state.gasNetwork.hasBistro === undefined) state.gasNetwork.hasBistro = false;
    getStations(); // starší síti přidělí města

    // Backward compatibility for Bus & IPO features
    state.buses = ld.buses || [];
    // Ensure all buses have new properties for management depth
    state.buses.forEach(bus => {
        if (bus.cleanliness === undefined) bus.cleanliness = 100;
        if (bus.upgrades === undefined) bus.upgrades = {};
    });
    state.busRoutes = ld.busRoutes || [];
    state.vipTours = ld.vipTours || [];
    state.ipo = ld.ipo || { active: false, sharesOwned: 100 };
    if (state.hq.bus_terminal === undefined) state.hq.bus_terminal = 0;

    if (!state.ships) state.ships = [];
    if (!state.planes) state.planes = [];
    if (!state.termDeposits) state.termDeposits = [];
    if (!state.securityDog) state.securityDog = { level: 1 };
    if (state.hq.port_hub === undefined) state.hq.port_hub = 0;
    if (state.hq.airport_hangar === undefined) state.hq.airport_hangar = 0;
    
    // FIX: Sanitize machines array to prevent errors from old/corrupt saves
    if (state.machines) {
        state.machines = state.machines.filter(m => m && m.id && m.n);
    }

    // Vyvážení: rychlost lodí a letadel platí podle aktuálního ceníku, zásoby skladu a fixace nafty se srovnají
    [...(state.ships || []), ...(state.planes || [])].forEach(v => { const spec = getMachineSpec(v); if (spec.spd) v.spd = spec.spd; });
    state.warehouse.capacity = Math.max(numOr(state.warehouse.capacity, 500), 500 * (state.warehouse.level || 1)); // dřív ji události snižovaly natrvalo
    if (state.fuelHedge && !state.fuelHedgeUntil) state.fuelHedgeUntil = state.day + HEDGE_DAYS;
    ensureCityPrices();

    // Migration for V4.0 ships/planes missing the 'type' property from 'cat'
    if (state.ships) state.ships.forEach(s => { if (!s.type && s.cat) s.type = s.cat; });
    if (state.planes) state.planes.forEach(p => { if (!p.type && p.cat) p.type = p.cat; });
    
    // NOVÁ V4.0 AUTOMYČKA — Bezpečná inicializace
    if (!state.carwash) {
        state.carwash = { level: 1, autoWashStaff: false, incomeMultiplier: 1.0, waxActivated: false, waxUntil: 0 };
    } else {
        // Ověření, že všechny properties existují
        if (state.carwash.level === undefined) state.carwash.level = 1;
        if (state.carwash.autoWashStaff === undefined) state.carwash.autoWashStaff = false;
        if (state.carwash.incomeMultiplier === undefined) state.carwash.incomeMultiplier = 1.0;
        if (state.carwash.waxActivated === undefined) state.carwash.waxActivated = false;
        if (state.carwash.waxUntil === undefined) state.carwash.waxUntil = 0;
    }

    // Zajistění, aby všechna vozidla měla cleanliness a platná data
    state.vehicles.forEach(v => {
        if (v.cleanliness === undefined) v.cleanliness = 100;
        if (v.wear === undefined) v.wear = 0;
        if (v.isBroken === undefined) v.isBroken = false;
        if (v.progress === undefined || isNaN(v.progress)) v.progress = 0;
        if (!v.loc || (typeof CITIES !== 'undefined' && CITIES[v.loc] && CITIES[v.loc].isOverseas && v.base !== 'usa')) v.loc = 'Jirstanov';
        if (!v.job && v.base !== 'usa') v.loc = 'Jirstanov'; // auto bez zakázky stojí doma na dvoře, starší hry ho nechávaly ve městě
        if (v.job && (!v.job.dest || isNaN(v.job.pay))) {
            if (!v.job.dest) v.job.dest = 'Brno';
            if (isNaN(v.job.pay)) v.job.pay = 10000;
        }
    });
    state.ships.forEach(s => {
        if (s.cleanliness === undefined) s.cleanliness = 100;
        if (s.wear === undefined) s.wear = 0;
        if (s.isBroken === undefined) s.isBroken = false;
        if (s.progress === undefined || isNaN(s.progress)) s.progress = 0;
        if (!s.loc) s.loc = 'Hamburk';
        if (!s.job) { s.awaitingUnload = false; delete s.unloadOffer; }
        if (s.job && (!s.job.dest || isNaN(s.job.pay))) {
            if (!s.job.dest) s.job.dest = 'New York';
            if (isNaN(s.job.pay)) s.job.pay = 500000;
        }
    });
    state.planes.forEach(p => {
        if (p.cleanliness === undefined) p.cleanliness = 100;
        if (p.wear === undefined) p.wear = 0;
        if (p.isBroken === undefined) p.isBroken = false;
        if (p.progress === undefined || isNaN(p.progress)) p.progress = 0;
        if (!p.loc) p.loc = 'Praha';
        if (p.job && (!p.job.dest || isNaN(p.job.pay))) {
            if (!p.job.dest) p.job.dest = 'New York';
            if (isNaN(p.job.pay)) p.job.pay = 300000;
        }
    });
    
    prepareMessages(); // starší zprávy (now.js)
    prepareCustomers(); // stálí zákazníci, i pro hru uloženou dřív, než tu byli (customers.js)
    prepareDaily(); prepareAsk(); prepareService(); // denní zakázka, žádosti řidičů a zákazníci autoservisu, i ve starší hře (today.js, requests.js, opravny.js)
    // Zamezení NaN chyb u investic z historických verzí uložení
    ['conservative', 'stock', 'crypto', 'realestate', 'techstocks'].forEach(k => {
        if (isNaN(state.investments[k]) || state.investments[k] === undefined) {
            state.investments[k] = 0;
        }
    });

    if (!state.fuelPrice || isNaN(state.fuelPrice) || state.fuelPrice <= 0) {
        state.fuelPrice = 35.50;
    }
    if (state.drivers) {
        state.drivers.forEach(d => {
            if (!d.skills) d.skills = { spd: 0 };
            if (typeof d.skills.spd !== 'number' || isNaN(d.skills.spd)) d.skills.spd = 0;
            if (d.energy === undefined || isNaN(d.energy)) d.energy = 100;
            if (d.morale === undefined || isNaN(d.morale)) d.morale = 100;
            if (!d.trait) d.trait = 'normal';
            renameFounder(d);
            getDriverPortrait(d); // starším hrám doplní tvář a oblíbené auto
            getFavCar(d);
        });
    }

    // INTERMODALNÍ SYNERGIE: Inicializace synergického bonusu
    if (!state.synergyBonus) state.synergyBonus = { active: false, endDay: 0, multiplier: 1.0 };
    if (!state.warehouse.shipCargo) state.warehouse.shipCargo = [];
    if (!state.tower) state.tower = { floors: [] };
    if (!state.tower.floors) state.tower.floors = [];
    if (!state.tower.levels) state.tower.levels = {};
    if (state.tower.happiness === undefined) state.tower.happiness = 80;
    if (state.tower.energy === undefined) state.tower.energy = 80;

    // DENNÍ UDÁLOSTI: Inicializace efektů
    if (!state.planeBonus) state.planeBonus = { active: false, endDay: 0, multiplier: 1.0 };
    if (!state.fuelDiscount) state.fuelDiscount = { active: false, endDay: 0, discount: 0.0 };
    if (!state.shipPenalty) state.shipPenalty = { active: false, endDay: 0, multiplier: 1.0 };
    if (!state.roadPenalty) state.roadPenalty = { active: false, endDay: 0, costIncrease: 0.0 };
    if (!state.weatherPenalty) state.weatherPenalty = { active: false, endDay: 0, multiplier: 1.0 };
    if (!state.insurancePenalty) state.insurancePenalty = { active: false, endDay: 0, multiplier: 1.0 };
    
    // Initialize history arrays if missing
    if (!state.financeHistory) {
        state.financeHistory = {
            money: [state.money],
            crypto: [state.investments.crypto || 0],
            day: [state.day]
        };
    }
    if (!state.warehouseHistory) {
        let totalStock = getStockTotal();
        state.warehouseHistory = {
            capacity: [state.warehouse.capacity],
            stock: [totalStock],
            day: [state.day]
        };
    }
    state.jirstanPressure = state.jirstanPressure || { eventType: null, daysLeft: 0, targetCity: null, originalFuelPrice: null };
    state.loans = state.loans || { overdraft: 0, dev: [], shark: null };
    state.marketingCampaigns = state.marketingCampaigns || { paper: 0, radio: 0, tv: 0 };
    try { localStorage.setItem(LAST_SLOT_KEY, String(useSlot)); } catch(e) {}
    return true;
}
function saveGame() { 
    if (window.__IS_SIMULATION__ || menu.fresh) return;
    try {
        localStorage.setItem(`jirstan_v66_slot${state.currentSaveSlot}`, JSON.stringify(state)); 
        localStorage.setItem(LAST_SLOT_KEY, String(state.currentSaveSlot));
    } catch(e) { onSaveFailed(e); } 
    
    let sb = window.supabaseClient || window.supabase;
    if (sb && typeof sb.from === 'function') {
        try {
            sb.from('jirstan_saves')
                .upsert({ 
                    slot: state.currentSaveSlot, 
                    money: state.money, 
                    debt: state.debt, 
                    day: state.day, 
                    state_json: state 
                }, { onConflict: 'slot' })
                .then(res => {
                    if (res && res.error) console.warn("Supabase Save Warn:", res.error);
                });
        } catch (e) {
            console.warn("Supabase exception:", e);
        }
    }
}

function renderAll() {
    if (window.__IS_SIMULATION__) return;
    updateUI(); renderStats(); renderOverview(); renderDispatch(); renderFleet(); renderTrailers(); 
    renderMachines(); renderAuction(); renderContracts(); renderWorkshop(); renderDealer(); renderHQ();
    renderTech(); renderAchievements(); renderHR(); renderStaffHire(); renderCompetition();
    renderBuses(); renderCarwash(); renderBank(); renderInvestments(); renderIPO(); updateFuelUI(); drawFuelChart(); drawMarketChart();
    renderInsurance(); renderOverseas(); renderGasNetwork(); renderBazaar(); renderTower(); renderWarehouse(); renderMultiplayer(); refreshCareer(); renderHome(); renderToday(); refreshWorld(); refreshDots();
}
