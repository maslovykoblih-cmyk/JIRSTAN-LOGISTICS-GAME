// WORKSHOP & TUNING
// Cena opravy v dílně po všech slevách (dílna, mechanik, věž, vedení, vlastní zvedák)
function getRepairPrice(v, type, fx = getGlobalFx()) {
    if (v.cond >= 100 && !(v.wear > 0) && !v.isBroken) return 0;
    return Math.floor(getServiceBase(v) * fx.service * fx.repair * getOwnLift(v)); // vlastní jáma nebo zvedák pro dodávky (opravny.js)
}

// Výsledek všech bonusů na jednom voze: 100 % = vůz a řidič bez vylepšení
function renderTruckStats(v, fx) {
    const d = state.drivers.find(x => x.id == v.driverId);
    const s = getTruckStats(v, d, fx);
    const pct = x => Math.round(x * 100) + '\u00A0%';
    return `<p title="Bonusy vozu, řidiče, výzkumu, věže a partnerů dohromady. Vůz jede nejvýš 80 km/h, rychlost navíc zkracuje nakládku a zdržení.">
        Rychlost zakázek <b style="color:var(--green)">${pct(s.speed * (v.spd || 1))}</b> · Spotřeba <b style="color:var(--teal)">${pct(s.fuel)}</b> · Opotřebení <b style="color:var(--teal)">${pct(s.wear)}</b>${d ? ` · Únava <b style="color:var(--teal)">${pct(s.fatigue)}</b>` : ''}</p>`;
}

// Ruční oprava srovná stav i opotřebení a zprovozní porouchaný stroj
function fixMachine(v) { v.cond = 100; v.wear = 0; v.isBroken = false; }

function repairVehicle(vid, type, cost) {
    if(state.money >= cost) {
        addMoney(-cost);
        let v = type==='ship' ? state.ships.find(x=>x.id===vid) : (type==='plane' ? state.planes.find(x=>x.id===vid) : state.vehicles.find(x=>x.id===vid));
        if(v) { if (type !== 'ship' && type !== 'plane') addBook(v, 'r', cost); fixMachine(v); notify("OPRAVA", "Stroj kompletně opraven!", "success"); renderWorkshop(); saveGame(); }
    } else notify("FINANCE", "Nemáš dost peněz!", "warning");
}

function repairAll() {
    let totalCost = 0;
    const fx = getGlobalFx();
    const calcCost = (v, t) => getRepairPrice(v, t, fx);
    state.vehicles.forEach(v => totalCost += calcCost(v, 'truck'));
    state.ships.forEach(v => totalCost += calcCost(v, 'ship'));
    state.planes.forEach(v => totalCost += calcCost(v, 'plane'));
    
    if(totalCost === 0) return notify("DÍLNA", "Všechny stroje jsou již opravené.", "info");
    
    if(state.money >= totalCost) {
        addMoney(-totalCost); state.vehicles.forEach(v => addBook(v, 'r', calcCost(v, 'truck')));
        [...state.vehicles, ...state.ships, ...state.planes].forEach(fixMachine);
        notify("DÍLNA", `Celá flotila hromadně opravena za ${totalCost.toLocaleString('cs-CZ')} Kč.`, "success"); renderWorkshop(); saveGame();
    } else notify("FINANCE", "Nemáš dost peněz na kompletní servis!", "warning");
}

function fitUpgrade(v, id) {
    const litres = numOr(v.fuel, 100) * getTankLitres(v); v.upgrades = v.upgrades || []; if (!v.upgrades.includes(id)) v.upgrades.push(id);
    v.fuel = litres / getTankLitres(v); // do větší nádrže se nafta sama nenalije
}
// Díly jedné části auta, které ještě chybí, a kolik stojí dohromady
function getMissingUpgrades(v, part) { const list = getUpgradesFor(v).filter(u => u.part === part && !hasUpgrade(v, u.id) && !getUpgradesFor(v).some(o => o.replaces === u.id && hasUpgrade(v, o.id))); return { list, cost: list.reduce((a, u) => a + getBuyPrice(u.cost), 0) }; }
function fitWholePart(vid, part) {
    const v = state.vehicles.find(x => String(x.id) === String(vid)); if (!v) return; const { list, cost } = getMissingUpgrades(v, part); if (!list.length) return;
    if (state.money < cost) return notify('FINANCE', `Na všechny díly chybí ${kc(cost - state.money)}.`, 'warning');
    addMoney(-cost, 'asset'); list.forEach(u => fitUpgrade(v, u.id)); notify('AUTOSERVIS', `${v.model}: namontováno ${list.length} ${list.length === 1 ? 'díl' : list.length < 5 ? 'díly' : 'dílů'} za ${kc(cost)}.`, 'success'); renderWorkshop(); saveGame();
}
// Vybavení kabiny pro kartu auta a řidiče
function getCabKit(v) { const all = getUpgradesFor(v).filter(u => u.part === 2), own = all.filter(u => hasUpgrade(v, u.id)); return { all, own, say: own.length ? `${own.length} z ${all.length} dílů` : 'Zatím jen základ', fx: own.length ? fxText({ fatigue: getVehicleFx(v).fatigue - 1 }) : '' }; }

// Výbava ze starších her: účinky jsou teď blíž skutečnosti a ceny nižší, tak se rozdíl v ceně vrátí
const OLD_TUNING = { chip: 50000, chip2: 120000, ecotires: 40000, aero: 60000, seats: 30000, bed: 25000, ac: 40000, coffee: 15000, fridge: 18000, gps: 45000, frame: 150000, bigtank: 85000 };
function prepareTuning(ld) {
    if (ld.tuning) return; state.tuning = 2; let back = 0;
    (state.vehicles || []).forEach(v => {
        if (!Array.isArray(v.upgrades)) { v.upgrades = []; return; }
        v.upgrades = [...new Set(v.upgrades.map(u => u === 'CHIPTUNING' ? 'chip' : u))]; if (!ld.vehicles.find(x => String(x.id) === String(v.id))) return;
        v.upgrades.forEach(id => { const u = UPGRADES_DB.find(x => x.id === id); if (u && OLD_TUNING[id]) back += Math.max(0, OLD_TUNING[id] - getUpgradeFor(u, v).cost); });
        if (v.upgrades.includes('coffee') && !v.upgrades.includes('inverter')) v.upgrades.push('inverter'); // kávovar potřebuje měnič, dostane ho zdarma
    });
    if (back > 0) { state.money += back; setTimeout(() => notify('AUTOSERVIS', `Výbava aut zlevnila. Za díly, které už máš, se ti vrátilo ${kc(back)}.`, 'success'), 1500); }
}

function upgradeVehicle(vid, upId) {
    const v = state.vehicles.find(x => String(x.id) === String(vid)), def = v && getUpgradesFor(v).find(u => u.id === upId);
    if (!def) return;
    v.upgrades = v.upgrades || [];
    if (v.upgrades.includes(upId)) return;
    if (def.requires && !v.upgrades.includes(def.requires)) { const first = UPGRADES_DB.find(u => u.id === def.requires); return notify("TUNING", `Nejdřív potřebuješ ${first.short || first.n}.`, "warning"); }
    const cost = getBuyPrice(def.cost);
    if(state.money >= cost) {
        addMoney(-cost, 'asset'); fitUpgrade(v, upId); notify("TUNING", `${def.n} je namontovaný. ${def.desc}`, "success"); renderWorkshop(); saveGame();
    } else notify("FINANCE", "Nemáš peníze!", "warning");
}

// DEALER
// Celý autosalon včetně seznamu aut kreslí salon.js. Tady se jen doplní odhad stavu u ojetin ze starších her.
function renderDealer() {
    (state.usedCars || []).forEach(c => { if (c.estimatedCond === undefined) c.estimatedCond = c.cond; if (c.deviation === undefined) c.deviation = 15; });
    renderSalon();
}

function buyCar(idx, color) { // color = id z CAR_COLORS, bez něj tovární barva
    let c = CAR_DB[idx]; if (isCarLocked(c.cat)) return;
    if(getHomeFleetCount() >= (state.garageCapacity || 5)) return notify("GARÁŽ", "Tvá garáž je plná! Přikup nová stání.", "warning");
    const price = getBuyPrice(c.price);
    if(state.money >= price) { addMoney(-price, 'asset'); state.vehicles.push({id: Date.now(), type: c.cat, model: c.model, driverId: null, loc: 'Jirstanov', job: null, queue: [], progress: 0, cond: 100, wear: 0, cleanliness: 100, fuel: 100, spd: c.spd, upgrades: [], trailer: null, buyPrice: price, ...(getCarColor(color) ? { color } : {})}); notify("NÁKUP", "Auto úspěšně zakoupeno!", "success"); checkAchievements(); renderDealer(); renderFleet(); saveGame(); }
    else notify("FINANCE", "Nemáš peníze!", "warning");
}

function buyUsedCar(id) {
    let c = state.usedCars.find(x=>x.id===id); if(!c || isCarLocked(c.cat)) return;
    if(getHomeFleetCount() >= (state.garageCapacity || 5)) return notify("GARÁŽ", "Tvá garáž je plná! Přikup nová stání.", "warning");
    
    const price = getBuyPrice(c.price);
    if(state.money >= price) { 
        addMoney(-price, 'asset'); 
        
        let est = c.estimatedCond !== undefined ? c.estimatedCond : c.cond;
        let actual = c.cond;
        let difference = actual - est;
        let diffText = difference > 0 
            ? `v lepším stavu (+${difference}%) než ukazoval odhad!` 
            : (difference < 0 ? `v horším stavu (${difference}%) kvůli skrytým vadám!` : `přesně v očekávaném stavu (${actual}%).`);
            
        state.vehicles.push({
            id: Date.now(), 
            type: c.cat, 
            model: c.model.replace(" (Ojetina)", ""), 
            driverId: null, 
            loc: 'Jirstanov', 
            job: null, 
            queue: [], 
            progress: 0, 
            cond: actual, 
            fuel: 100, 
            spd: c.spd, 
            upgrades: [], 
            trailer: null,
            buyPrice: price
        }); 
        
        state.usedCars = state.usedCars.filter(x=>x.id!==id); 
        notify("NÁKUP OJETINY", `Zakoupeno! Po prohlídce v Dílně je auto ${diffText}`, difference >= 0 ? 'success' : 'warning'); 
        checkAchievements(); 
        renderDealer(); 
        renderFleet(); 
        saveGame(); 
    }
    else notify("FINANCE", "Nemáš peníze!", "warning");
}

// Další parkovací místo zdražuje podle počtu míst dokoupených zvlášť (místa z úrovní sídla se nepočítají)
function getGarageSlotCost() {
    const bought = Math.max(0, (state.garageCapacity || 5) - 5 - (state.hq.garage || 0) * 2 - numOr(state.rivalGarage, 0));
    return Math.floor(50000 * Math.pow(1.5, bought));
}

function buyGarageSlot() {
    state.garageCapacity = state.garageCapacity || 5;
    let cost = getGarageSlotCost();
    if (state.money >= cost) {
        addMoney(-cost, 'asset');
        state.garageCapacity++;
        notify("GARÁŽ", `Kapacita garáže úspěšně navýšena na ${state.garageCapacity} míst!`, "success");
        updateUI();
        if (typeof renderHQ === 'function') renderHQ();
        if (document.getElementById('hq-floor-details') && document.getElementById('hq-floor-details').style.display !== 'none') {
            showHqFloorDetails('garage_workshop');
        }
        saveGame();
    } else {
        notify("CHYBA", `Nedostatek peněz na nákup garážového stání. Potřebuješ ${cost.toLocaleString('cs-CZ')} Kč.`, "warning");
    }
}
