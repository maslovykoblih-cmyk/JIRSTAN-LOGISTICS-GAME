// WORKSHOP & TUNING
// Cena opravy v dílně po všech slevách (dílna, mechanik, věž, vedení)
function getRepairPrice(v, type, fx = getGlobalFx()) {
    if (v.cond >= 100 && !(v.wear > 0) && !v.isBroken) return 0;
    return Math.floor(getServiceBase(v) * fx.service * fx.repair);
}

function renderWorkshop() {
    const el = document.getElementById('workshop-grid'); if(!el) return;
    let html = '';
    const fx = getGlobalFx();
    const renderItem = (v, type) => {
        if(getRepairPrice(v, type, fx) === 0 && type !== 'truck') return ''; // Auta ukazujeme vždy kvůli tuningu
        const cost = getRepairPrice(v, type, fx);

        let icon = type==='ship'?'🚢':type==='plane'?'✈️':'🚛';
        
        return `<div class="card"><div class="card-body"><div style="display:flex;justify-content:space-between"><h3>${icon} ${v.model}</h3><b style="color:${v.cond<50?'var(--red)':'var(--green)'}">Stav: ${Math.floor(v.cond)}%</b></div>${v.cond<100 ? `<div style="margin-top:10px;display:flex;justify-content:space-between;align-items:center"><span>Oprava: <b>${cost.toLocaleString()} Kč</b></span><button class="btn btn-sm btn-green" onclick="repairVehicle(${v.id}, '${type}', ${cost})">OPRAVIT</button></div>` : '<div style="margin-top:10px;color:var(--text-muted);font-size:12px">V perfektním stavu</div>'} ${type==='truck' ? renderTruckStats(v, fx) + renderUpgrades(v) : ''}</div></div>`;
    };
    state.vehicles.forEach(v => html += renderItem(v, 'truck'));
    state.ships.forEach(v => html += renderItem(v, 'ship'));
    state.planes.forEach(v => html += renderItem(v, 'plane'));
    el.innerHTML = html || '<div style="color:#555">Flotila je plně opravena.</div>';
}

// Výsledek všech bonusů na jednom voze: 100 % = vůz a řidič bez vylepšení
function renderTruckStats(v, fx) {
    const d = state.drivers.find(x => x.id == v.driverId);
    const s = getTruckStats(v, d, fx);
    const pct = x => Math.round(x * 100) + '\u00A0%';
    return `<div style="margin-top:12px;font-size:12px;line-height:1.7;color:var(--text-muted)" title="Bonusy vozu, řidiče, výzkumu, věže a partnerů dohromady. Vůz jede nejvýš 80 km/h, rychlost navíc zkracuje nakládku a zdržení.">
        Rychlost zakázek <b style="color:var(--green)">${pct(s.speed * (v.spd || 1))}</b> · Spotřeba <b style="color:var(--teal)">${pct(s.fuel)}</b> · Opotřebení <b style="color:var(--teal)">${pct(s.wear)}</b>${d ? ` · Únava <b style="color:var(--teal)">${pct(s.fatigue)}</b>` : ''}</div>`;
}

function renderUpgrades(v) {
    if(!v.upgrades) v.upgrades = [];
    return `<div style="margin-top:15px;padding-top:10px;border-top:1px solid var(--border-light)"><div style="font-size:11px;color:#888;margin-bottom:5px">TUNING:</div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:6px">` + UPGRADES_DB.map(u => {
        const has = v.upgrades.includes(u.id);
        const missing = !has && u.requires && !v.upgrades.includes(u.requires) ? UPGRADES_DB.find(x => x.id === u.requires).n : '';
        const price = has ? '✅ Koupeno' : (missing ? `🔒 Nejdřív ${missing}` : getBuyPrice(u.cost).toLocaleString() + ' Kč');
        return `<button class="btn btn-sm tuning-btn ${has||missing?'btn-dark':'btn-purple'}" ${has||missing?'disabled':''} onclick="upgradeVehicle(${v.id}, '${u.id}')"><b>${u.n}</b><span>${u.desc}</span><span class="tuning-price">${price}</span></button>`;
    }).join('') + `</div></div>`;
}

// Ruční oprava srovná stav i opotřebení a zprovozní porouchaný stroj
function fixMachine(v) { v.cond = 100; v.wear = 0; v.isBroken = false; }

function repairVehicle(vid, type, cost) {
    if(state.money >= cost) {
        addMoney(-cost);
        let v = type==='ship' ? state.ships.find(x=>x.id===vid) : (type==='plane' ? state.planes.find(x=>x.id===vid) : state.vehicles.find(x=>x.id===vid));
        if(v) { fixMachine(v); notify("OPRAVA", "Stroj kompletně opraven!", "success"); renderWorkshop(); saveGame(); }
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
        addMoney(-totalCost);
        [...state.vehicles, ...state.ships, ...state.planes].forEach(fixMachine);
        notify("DÍLNA", `Celá flotila hromadně opravena za ${totalCost.toLocaleString()} Kč.`, "success"); renderWorkshop(); saveGame();
    } else notify("FINANCE", "Nemáš dost peněz na kompletní servis!", "warning");
}

function upgradeVehicle(vid, upId) {
    const def = UPGRADES_DB.find(u => u.id === upId);
    const v = state.vehicles.find(x => String(x.id) === String(vid));
    if (!def || !v) return;
    v.upgrades = v.upgrades || [];
    if (v.upgrades.includes(upId)) return;
    if (def.requires && !v.upgrades.includes(def.requires)) return notify("TUNING", `Nejdřív potřebuješ ${UPGRADES_DB.find(u => u.id === def.requires).n}.`, "warning");
    const cost = getBuyPrice(def.cost);
    if(state.money >= cost) {
        addMoney(-cost, 'asset'); v.upgrades.push(upId); notify("TUNING", `${def.n} je namontovaný. ${def.desc}`, "success"); renderWorkshop(); saveGame();
    } else notify("FINANCE", "Nemáš peníze!", "warning");
}

// DEALER
function renderDealer() {
    const el = document.getElementById('dealer-grid'); const elU = document.getElementById('used-dealer-grid');
    if(!el || !elU) return;
    el.innerHTML = CAR_DB.map((c,i) => `<div class="card"><img src="${c.img}" class="card-img" onerror="this.style.display='none'"><div class="card-body"><h3>${c.model}</h3><div style="font-size:12px;margin-bottom:10px">Typ: ${c.cat.toUpperCase()} | Rychlostní index: ${c.spd} | Nosnost ×${c.load.toLocaleString('cs-CZ')}</div><b style="color:var(--orange)">${getBuyPrice(c.price).toLocaleString()} Kč</b><button class="btn btn-blue" onclick="buyCar(${i})">KOUPIT NOVÉ</button><button class="btn btn-dark" onclick="chooseSalonCar('new:${i}', true)">PROHLÉDNOUT</button></div></div>`).join('');
    elU.innerHTML = state.usedCars.map(c => {
        if (c.estimatedCond === undefined) c.estimatedCond = c.cond;
        if (c.deviation === undefined) c.deviation = 15;
        const estProgress = Math.max(0, Math.min(100, c.estimatedCond));
        const progressColor = estProgress > 65 ? 'var(--green)' : estProgress > 35 ? 'var(--orange)' : 'var(--red)';
        
        let conditionText = estProgress > 70 ? 'Excelentní' : (estProgress > 45 ? 'Průměrný' : 'Skryté vady');
        
        let badgeHtml = c.superDiscount ? `<span class="badge-discount" style="background:var(--red); animation:blink 1.5s infinite">🔥 VÝPRODEJ</span>` : '';
        
        return `
        <div class="card" style="margin-bottom:10px; border-left:4px solid var(--purple); position:relative;">
            ${badgeHtml}
            <img src="${c.img}" class="card-img" onerror="this.style.display='none'">
            <div class="card-body">
                <h3>${c.model}</h3>
                <div style="font-size:12px; color:var(--text-muted); margin-bottom:8px;">Typ: ${c.cat.toUpperCase()} | Nosnost ×${getMachineLoad({ model: c.model.replace(' (Ojetina)', '') }).toLocaleString('cs-CZ')} | Risk odhadu: ±${c.deviation}%</div>
                <div class="progress-track" style="height:12px; margin-bottom:6px; border-radius:6px; background:rgba(255,255,255,0.08);">
                    <div style="width:${estProgress}%; height:100%; border-radius:6px; background:${progressColor}; transition: width .25s ease;"></div>
                </div>
                <div style="font-size:12px; margin-bottom:12px; color:${progressColor};">Odhadovaný stav: <b>${estProgress}%</b> (${conditionText})</div>
                <div style="display:flex; justify-content:space-between; align-items:center; margin-top:auto;">
                    <b style="color:var(--orange); font-size:18px;">${getBuyPrice(c.price).toLocaleString()} Kč</b>
                    <button class="btn btn-dark" onclick="buyUsedCar(${c.id})">Koupit</button>
                </div>
                <button class="btn btn-dark" onclick="chooseSalonCar('used:${c.id}', true)">Prohlédnout</button>
            </div>
        </div>`;
    }).join('') || '<div style="color:#555">Bazar je momentálně prázdný. Změna nabídky každé 3 dny.</div>';
    renderSalon();
}

function buyCar(idx, color) { // color = id z CAR_COLORS, bez něj tovární barva
    let c = CAR_DB[idx]; if (isCarLocked(c.cat)) return;
    if(getHomeFleetCount() >= (state.garageCapacity || 5)) return notify("GARÁŽ", "Tvá garáž je plná! Přikup nová stání.", "warning");
    const price = getBuyPrice(c.price);
    if(state.money >= price) { addMoney(-price, 'asset'); state.vehicles.push({id: Date.now(), type: c.cat, model: c.model, driverId: null, loc: 'Zájezd', job: null, queue: [], progress: 0, cond: 100, wear: 0, cleanliness: 100, fuel: 100, spd: c.spd, upgrades: [], trailer: null, buyPrice: price, ...(getCarColor(color) ? { color } : {})}); notify("NÁKUP", "Auto úspěšně zakoupeno!", "success"); checkAchievements(); renderDealer(); renderFleet(); saveGame(); }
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
            loc: 'Zájezd', 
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
        notify("CHYBA", `Nedostatek peněz na nákup garážového stání. Potřebuješ ${cost.toLocaleString()} Kč.`, "warning");
    }
}
