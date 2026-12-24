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
    let c = CAR_DB[idx];
    if(getHomeFleetCount() >= (state.garageCapacity || 5)) return notify("GARÁŽ", "Tvá garáž je plná! Přikup nová stání.", "warning");
    const price = getBuyPrice(c.price);
    if(state.money >= price) { addMoney(-price, 'asset'); state.vehicles.push({id: Date.now(), type: c.cat, model: c.model, driverId: null, loc: 'Zájezd', job: null, queue: [], progress: 0, cond: 100, wear: 0, cleanliness: 100, fuel: 100, spd: c.spd, upgrades: [], trailer: null, buyPrice: price, ...(getCarColor(color) ? { color } : {})}); notify("NÁKUP", "Auto úspěšně zakoupeno!", "success"); checkAchievements(); renderDealer(); renderFleet(); saveGame(); }
    else notify("FINANCE", "Nemáš peníze!", "warning");
}

function buyUsedCar(id) {
    let c = state.usedCars.find(x=>x.id===id); if(!c) return;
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

function renderBazaar() {
    const elMarket = document.getElementById('baz-market');
    const elInventory = document.getElementById('baz-inventory');
    if (!elMarket || !elInventory) return;

    elMarket.innerHTML = state.bazaarMarket.length === 0 ? '<div style="color:#555; font-size:13px">Bazar je momentálně prázdný. Změna nabídky každé 3 dny.</div>' : state.bazaarMarket.map((c, idx) => {
        if (c.estimatedCondition === undefined) c.estimatedCondition = c.condition;
        if (c.deviation === undefined) c.deviation = 15;
        
        const estProgress = Math.max(0, Math.min(100, c.estimatedCondition));
        const progressColor = estProgress > 65 ? 'var(--green)' : estProgress > 35 ? 'var(--orange)' : 'var(--red)';
        
        let conditionText = estProgress > 70 ? 'Excelentní (Bez zjevných vad)' : (estProgress > 45 ? 'Průměrný (Běžné opotřebení)' : 'Špatný (Podezření na skryté vady)');
        
        let badgeHtml = '';
        if (c.isVeteran) {
            badgeHtml = `<span class="badge-discount" style="background:var(--gold); color:black; font-weight:800; right:auto; left:10px;">⚡ VETERÁN</span>`;
        } else if (c.superDiscount) {
            badgeHtml = `<span class="badge-discount" style="background:var(--red); animation:blink 1.5s infinite">🔥 RYCHLÝ KUP (Risk)</span>`;
        }
        
        const imgHtml = c.img ? `<img src="${c.img}" class="bazaar-card-img" onerror="this.style.display='none'; this.parentElement.classList.add('no-img');">` : `<div class="bazaar-card-img no-img"><span>🚗</span></div>`;
        
        return `
        <div class="card" style="margin-bottom:10px; border-left:4px solid var(--blue); animation: slideIn .35s ease-out; position:relative;">
            ${badgeHtml}
            <div class="card-img bazaar-card-img-wrapper">${imgHtml}</div>
            <div class="card-body">
                <h3 style="margin-top:0">${c.model}</h3>
                <div style="font-size:12px; color:var(--text-muted); margin-bottom:8px;">Čistota: ${c.cleanliness}% | Risk odhadu: ±${c.deviation}%</div>
                <div class="progress-track" style="height:12px; margin-bottom:6px; border-radius:6px; background:rgba(255,255,255,0.08);">
                    <div style="width:${estProgress}%; height:100%; border-radius:6px; background:${progressColor}; transition: width .25s ease;"></div>
                </div>
                <div style="font-size:12px; margin-bottom:12px; color:${progressColor};">Odhadovaný stav: <b>${estProgress}%</b> (${conditionText})</div>
                <div style="display:flex; justify-content:space-between; align-items:center; margin-top:auto;">
                    <b style="color:var(--orange); font-size:18px;">${c.buyPrice.toLocaleString()} Kč</b>
                    <button class="btn btn-blue btn-sm" onclick="buyBazaarCar(${idx})">Koupit</button>
                </div>
            </div>
        </div>`;
    }).join('');

    elInventory.innerHTML = state.bazaarInventory.length === 0 ? '<div style="color:#555; font-size:13px">Inventář je prázdný. Kup auto z trhu.</div>' : state.bazaarInventory.map((car, index) => {
        const progress = Math.max(0, Math.min(100, car.condition));
        const color = progress > 65 ? 'var(--green)' : progress > 35 ? 'var(--orange)' : 'var(--red)';
        
        let qualityText = car.partQuality === 'cheap' ? '<span style="color:var(--red)">Levné (Druhovýroba)</span>' : (car.partQuality === 'premium' ? '<span style="color:var(--green)">Prémiové</span>' : 'Radimrdní');
        
        return `
        <div class="card" style="margin-bottom:10px; border-left:4px solid var(--purple); animation: slideIn .35s ease-out;">
            <div class="card-img bazaar-card-img-wrapper">${car.img ? `<img src="${car.img}" class="bazaar-card-img" onerror="this.style.display='none'; this.parentElement.classList.add('no-img');">` : `<div class="bazaar-card-img no-img"><span>🚗</span></div>`}</div>
            <div class="card-body">
                <h3 style="margin-top:0">${car.model}</h3>
                <div style="margin-bottom:6px; font-size:12px;">Stav: <b style="color:${color}">${progress}%</b> | Čistota: <b>${car.cleanliness}%</b></div>
                <div style="margin-bottom:8px; font-size:12px;">Kvalita dílů: <b>${qualityText}</b></div>
                <div class="progress-track" style="height:10px; margin-bottom:10px; border-radius:5px; background:rgba(255,255,255,0.1)"> <div style="width:${progress}%; height:100%; background:${color}; border-radius:5px;"></div></div>
                <div style="font-size:12px; margin-bottom:10px; color:${car.isListed ? 'var(--green)' : 'var(--text-muted)'}">${car.isListed ? '✅ Vystaveno k prodeji' : '⛔ V garáži'}</div>
                <div style="display:flex; gap:5px; flex-wrap:wrap; margin-bottom:8px;">
                   <button class="btn btn-dark btn-sm" onclick="repairBazaarCar(${index})">🔧 OPRAVIT</button>
                   <button class="btn btn-dark btn-sm" onclick="washBazaarCar(${index})">🧽 UMÝT</button>
                   <button class="btn btn-green btn-sm" onclick="sellBazaarCar(${index})">💰 PRODAT HNED (${getBazaarSellPrice(car).toLocaleString()} Kč)</button>
                   ${car.isListed ? `<button class="btn btn-cyan btn-sm" onclick="testDriveBazaarCar(${index})" ${car.testDriveUsed ? 'disabled' : ''}>🧪 Testovací jízda</button>` : `<button class="btn btn-blue btn-sm" onclick="listBazaarCar(${index})">🏷️ Vystavit</button>`}
                   ${progress >= 90 ? `<button class="btn btn-orange btn-sm" onclick="transferBazaarCarToFleet(${index})">🚛 FLOTILA</button>` : ''}
                </div>
                ${car.mods && car.mods.length > 0 ? `<div style="font-size:12px; color:var(--gold);">Pokročilé tune: ${car.mods.join(', ')}</div>` : ''}
            </div>
        </div>`;
    }).join('');

    renderLiveAuction();
}

const LUXURY_AUCTION_VEHICLES = [
    { model: "Scania 770S V8 Black Edition", price: 3200000, startBid: 450000, spd: 1.65, img: 'semi_scania.jpg', desc: 'Exekučně zabavený vlajkový tahač zkrachovalého přepravce. Motor V8 770 HP, plná výbava.', seller: 'Exekutorský úřad Praha' },
    { model: "Volvo FH16 750 Globetrotter XXL", price: 3400000, startBid: 480000, spd: 1.70, img: 'semi_volvo.jpg', desc: 'Zabavený dálkový tahač s prodlouženou kabinou XXL a 750 koňmi. Perfektní stav!', seller: 'Insolvenční správce Brno' },
    { model: "Mercedes Actros Edition 2 630HP", price: 3100000, startBid: 420000, spd: 1.60, img: 'semi_mb.jpg', desc: 'Limitovaná edice luxusního tahače s MirrorCam a prémiovou výbavou kabiny.', seller: 'Exekuce Ostrava' },
    { model: "MAN TGX 640 Individual Lion", price: 2950000, startBid: 390000, spd: 1.55, img: 'semi_man.jpg', desc: 'Prémiová edice Individual Lion z insolvenční podstaty. Nízký nájezd.', seller: 'Dražební komora Plzeň' },
    { model: "DAF XG+ 530 Exclusive", price: 2800000, startBid: 360000, spd: 1.50, img: 'semi_daf.jpg', desc: 'Největší kabina na evropském trhu, kožená sedadla, top audio a radarový systém.', seller: 'Exekuční sklad Zdiby' }
];

function initLiveAuction() {
    state.liveAuction = state.liveAuction || { active: false, vehicle: null, currentBid: 0, highestBidder: null, isPlayerWinning: false, timeLeft: 60, totalTime: 60, bidHistory: [] };
    if (!state.liveAuction.vehicle || !state.liveAuction.active) {
        startNewLiveAuction(false);
    }
    if (!window.liveAuctionTimer) {
        window.liveAuctionTimer = setInterval(liveAuctionTick, 1000);
    }
}

function startNewLiveAuction(forceNew = false) {
    if (state.liveAuction && state.liveAuction.active && !forceNew && state.liveAuction.timeLeft > 0) {
        return;
    }
    const v = LUXURY_AUCTION_VEHICLES[Math.floor(Math.random() * LUXURY_AUCTION_VEHICLES.length)];
    state.liveAuction = {
        active: true,
        vehicle: JSON.parse(JSON.stringify(v)),
        currentBid: v.startBid,
        minIncrement: 50000,
        highestBidder: 'Vyvolávací cena',
        isPlayerWinning: false,
        timeLeft: 60,
        totalTime: 60,
        cooldown: 0,
        bidHistory: [
            { bidder: v.seller, amount: v.startBid, time: 'Zahájeno', isPlayer: false }
        ]
    };
    
    // Agresivní notifikace & alert hráči
    pushToTicker(`<b>[AUKCE]</b> 🚨 <b>V Autobazaru se objevila nová exekutorská aukce tahače (${v.model})! Tvá přítomnost je nutná.</b>`, 'warning');
    if (typeof notify === 'function') {
        notify("🚨 NOVÁ AUKCE", `🚨 [AUKCE] V Autobazaru se objevila nová exekutorská aukce tahače (${v.model})! Tvá přítomnost je nutná.`, "warning");
    }
    
    renderLiveAuction();
}

function liveAuctionTick() {
    if (!state.liveAuction) return;
    
    if (state.liveAuction.active && state.liveAuction.timeLeft > 0) {
        state.liveAuction.timeLeft--;
        
        // AI rivalové náhodně přihazují POUZE do 85 % původní pořizovací ceny nového vozu
        const v = state.liveAuction.vehicle;
        const originalPrice = v?.price || (v?.originalPrice || 3000000);
        const maxAiBid = originalPrice * 0.85;
        
        // AI smí přihodit POUZE pokud je aktuální cena pod 85% původní ceny
        if (state.liveAuction.currentBid < maxAiBid && Math.random() < 0.25) {
            const aiBidders = ['Apex Global Freight', 'Vanguard Transport', 'Obsidian Logistics', 'Karel (Doprava Plzeň)', 'Autodoprava Rychlý', 'VIP Sběratel Trans'];
            const chosenAi = aiBidders[Math.floor(Math.random() * aiBidders.length)];
            
            const inc = (Math.floor(Math.random() * 2) + 1) * 50000;
            const proposedBid = state.liveAuction.currentBid + inc;
            
            // Zastropení: Příhoz nesmí překročit 85% hranici, jinak se AI automaticky vzdává
            if (proposedBid <= maxAiBid) {
                state.liveAuction.currentBid = proposedBid;
                state.liveAuction.highestBidder = chosenAi;
                state.liveAuction.isPlayerWinning = false;
                
                state.liveAuction.bidHistory.unshift({
                    bidder: chosenAi,
                    amount: state.liveAuction.currentBid,
                    time: `${state.liveAuction.timeLeft}s`,
                    isPlayer: false
                });
                if (state.liveAuction.bidHistory.length > 8) state.liveAuction.bidHistory.pop();
                
                // Anti-sniping extension
                if (state.liveAuction.timeLeft < 4) {
                    state.liveAuction.timeLeft += 2;
                }
            } else {
                // Cena by překročila 85% limit -> AI karty zahazuje a vzdává se
                if (typeof pushToTicker === 'function') {
                    pushToTicker(`<b>[AUKCE]</b> 🤖 AI rivalové se vzdávají přihazování na vůz ${v.model} (překročen cenový limit 85%).`, 'info');
                }
            }
        }
        
        if (document.getElementById('tab-bazaar')?.classList.contains('active')) {
            renderLiveAuction();
        }
    } else if (state.liveAuction.active && state.liveAuction.timeLeft <= 0) {
        // Konec aukce!
        state.liveAuction.active = false;
        state.liveAuction.cooldown = 25; // 25s do další aukce
        const v = state.liveAuction.vehicle;
        
        if (state.liveAuction.isPlayerWinning) {
            if (state.money >= state.liveAuction.currentBid) {
                addMoney(-state.liveAuction.currentBid, 'asset');
                state.vehicles.push({
                    id: Date.now(),
                    type: 'semi',
                    model: v.model,
                    driverId: null,
                    loc: 'Zájezd',
                    job: null,
                    queue: [],
                    progress: 0,
                    cond: 98,
                    fuel: 100,
                    spd: v.spd,
                    upgrades: ['gps', 'bed', 'ac'],
                    trailer: null,
                    cleanliness: 100,
                    wear: 5,
                    partQuality: 'premium',
                    buyPrice: state.liveAuction.currentBid
                });
                pushToTicker(`<b>[AUKCE]</b> 🏆 Vyhrál jsi exekutorskou aukci vozu ${v.model} za ${state.liveAuction.currentBid.toLocaleString()} Kč!`, 'gold');
                notify("AUKCE VYHRÁNA", `Vůz ${v.model} byl zařazen do tvé flotily!`, "gold");
                if (typeof playCashSound === 'function') playCashSound();
                renderAll();
                saveGame();
            } else {
                pushToTicker(`<b>[AUKCE]</b> ❌ Neměl jsi hotovost na doplacení vydraženého vozu ${v.model}. Aukce propadla.`, 'danger');
            }
        } else {
            pushToTicker(`<b>[AUKCE]</b> 🔨 Vůz ${v.model} vydražil rival ${state.liveAuction.highestBidder} za ${state.liveAuction.currentBid.toLocaleString()} Kč.`, 'warning');
            notify("AUKCE UKONČENA", `Vůz ${v.model} vydražil ${state.liveAuction.highestBidder}.`, "info");
        }
        
        if (document.getElementById('tab-bazaar')?.classList.contains('active')) {
            renderLiveAuction();
        }
    } else if (!state.liveAuction.active) {
        // Cooldown před další aukcí
        if (state.liveAuction.cooldown > 0) {
            state.liveAuction.cooldown--;
            if (state.liveAuction.cooldown <= 0) {
                startNewLiveAuction(true);
            }
        }
    }
}

function bidAuction(amount) {
    if (!state.liveAuction || !state.liveAuction.active || state.liveAuction.timeLeft <= 0) {
        notify("AUKCE", "Aukce již skončila nebo není aktivní!", "warning");
        return;
    }
    
    const newBid = state.liveAuction.currentBid + amount;
    if (state.money < newBid) {
        notify("FINANCE", `Nemáš dost peněz na příhoz (${newBid.toLocaleString()} Kč)!`, "warning");
        return;
    }
    
    state.liveAuction.currentBid = newBid;
    state.liveAuction.highestBidder = `Hráč (Jirstan)`;
    state.liveAuction.isPlayerWinning = true;
    
    // Prodloužení času při příhozu hráče o 5 vteřin
    state.liveAuction.timeLeft = Math.min(60, state.liveAuction.timeLeft + 5);
    if (state.liveAuction.timeLeft > state.liveAuction.totalTime) {
        state.liveAuction.totalTime = state.liveAuction.timeLeft;
    }
    
    state.liveAuction.bidHistory.unshift({
        bidder: state.liveAuction.highestBidder,
        amount: newBid,
        time: `${state.liveAuction.timeLeft}s`,
        isPlayer: true
    });
    if (state.liveAuction.bidHistory.length > 8) state.liveAuction.bidHistory.pop();
    
    pushToTicker(`<b>[AUKCE]</b> ✋ Tvůj příhoz: ${newBid.toLocaleString()} Kč na vůz ${state.liveAuction.vehicle.model}! Čas navýšen o +5s.`, 'cyan');
    renderLiveAuction();
}

function renderLiveAuction() {
    const container = document.getElementById('live-auction-container');
    if (!container) return;
    
    if (!state.liveAuction || !state.liveAuction.vehicle) {
        startNewLiveAuction(false);
        return;
    }
    
    const a = state.liveAuction;
    const v = a.vehicle;
    const isWinning = a.isPlayerWinning;
    const isActive = a.active && a.timeLeft > 0;
    
    const timerPct = Math.max(0, Math.min(100, (a.timeLeft / 15) * 100));
    const timerColor = a.timeLeft > 7 ? 'var(--green)' : (a.timeLeft > 3 ? 'var(--orange)' : 'var(--red)');
    
    const dbCar = CAR_DB.find(x => x.model && v.model && x.model.includes(v.model.split(' ')[0])) || { img: 'semi_volvo.jpg' };
    const carImg = v.img || dbCar.img || 'semi_scania.jpg';

    const badgeEl = document.getElementById('auction-status-badge');
    if (badgeEl) {
        badgeEl.innerText = isActive ? (isWinning ? '👑 TY VYHRÁVÁŠ' : '⚡ PROBÍHÁ PŘIHAZOVÁNÍ') : '🏁 AUKCE UKONČENA';
        badgeEl.style.borderColor = isActive ? (isWinning ? 'var(--green)' : 'var(--gold)') : '#666';
        badgeEl.style.color = isActive ? (isWinning ? 'var(--green)' : 'var(--gold)') : '#aaa';
    }

    container.innerHTML = `
        <div style="display:grid; grid-template-columns: 1.2fr 1fr; gap:20px;">
            <!-- Levé okno: Informace o vozu a vizuál -->
            <div style="background:rgba(15, 23, 42, 0.6); border:1px solid rgba(255,255,255,0.08); border-radius:12px; padding:16px; display:flex; flex-direction:column; gap:12px;">
                <div style="display:flex; gap:14px; align-items:flex-start;">
                    <div style="width:160px; height:105px; border-radius:10px; overflow:hidden; border:1px solid rgba(255,255,255,0.15); flex-shrink:0; background:#000;">
                        <img src="${carImg}" style="width:100%; height:100%; object-fit:cover;" onerror="this.src='van_mb.jpg'">
                    </div>
                    <div style="flex:1;">
                        <span class="badge" style="background:rgba(255,65,108,0.2); border:1px solid #ff416c; color:#ff416c; font-size:11px; padding:2px 8px; border-radius:4px; font-weight:800;">
                            ⚖️ EXEKUCE & INSOLVENCE
                        </span>
                        <h3 style="margin:6px 0 2px 0; color:#fff; font-family:'Orbitron', sans-serif; font-size:17px;">${v.model}</h3>
                        <div style="font-size:12px; color:var(--text-muted); line-height:1.4;">${v.desc}</div>
                    </div>
                </div>

                <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:8px; background:rgba(0,0,0,0.3); padding:10px; border-radius:8px; border:1px solid rgba(255,255,255,0.05); font-size:12px;">
                    <div>Tržní cena: <b style="color:#aaa;">${v.price.toLocaleString()} Kč</b></div>
                    <div>Rychlost: <b style="color:var(--cyan);">${v.spd.toFixed(2)}x</b></div>
                    <div>Stav: <b style="color:var(--green);">98 % (Top)</b></div>
                </div>

                <!-- Časovač odpočtu -->
                <div>
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px; font-size:12px; font-weight:bold;">
                        <span>⏳ ODPOČET AUKCE:</span>
                        <span style="color:${timerColor}; font-size:14px; font-family:'Orbitron';">${isActive ? a.timeLeft + ' s' : 'UKONČENO'}</span>
                    </div>
                    <div class="progress-track" style="height:8px; border-radius:4px; background:rgba(0,0,0,0.5);">
                        <div style="width:${isActive ? timerPct : 0}%; height:100%; border-radius:4px; background:${timerColor}; transition: width 1s linear;"></div>
                    </div>
                </div>
            </div>

            <!-- Pravé okno: Příhozy a ovládání -->
            <div style="background:rgba(15, 23, 42, 0.6); border:1px solid rgba(255,255,255,0.08); border-radius:12px; padding:16px; display:flex; flex-direction:column; justify-content:space-between; gap:12px;">
                <div>
                    <div style="font-size:12px; color:var(--text-muted); margin-bottom:2px;">AKTUÁLNÍ NEJVYŠŠÍ NABÍDKA:</div>
                    <div style="font-size:28px; font-weight:900; font-family:'Orbitron', sans-serif; color:${isWinning ? 'var(--green)' : 'var(--gold)'}; text-shadow:0 0 15px ${isWinning ? 'rgba(0,242,96,0.3)' : 'rgba(255,195,0,0.3)'};">
                        ${a.currentBid.toLocaleString()} Kč
                    </div>
                    <div style="font-size:13px; margin-top:3px; color:${isWinning ? 'var(--green)' : '#cbd5e1'};">
                        Vede: <b style="color:${isWinning ? 'var(--green)' : '#38bdf8'}">${a.highestBidder}</b> ${isWinning ? '👑 (TY VYHRÁVÁŠ)' : ''}
                    </div>
                </div>

                <!-- Historie příhozů -->
                <div style="background:rgba(0,0,0,0.4); border-radius:8px; padding:8px 12px; border:1px solid rgba(255,255,255,0.05); max-height:95px; overflow-y:auto; font-size:11.5px; display:flex; flex-direction:column; gap:4px;">
                    ${a.bidHistory.map(b => `
                        <div style="display:flex; justify-content:space-between; color:${b.isPlayer ? 'var(--green)' : '#94a3b8'};">
                            <span>${b.bidder}</span>
                            <b>${b.amount.toLocaleString()} Kč <span style="color:#555; font-size:10px;">(${b.time})</span></b>
                        </div>
                    `).join('')}
                </div>

                <!-- Tlačítka příhozu -->
                <div style="display:flex; gap:8px;">
                    <button class="btn btn-gold" onclick="bidAuction(50000)" ${!isActive ? 'disabled' : ''} style="flex:1; font-weight:bold; font-family:'Orbitron'; padding:10px 6px;">
                        ✋ PŘIHODIT (+50k)
                    </button>
                    <button class="btn btn-blue" onclick="bidAuction(150000)" ${!isActive ? 'disabled' : ''} style="flex:1; font-weight:bold; font-family:'Orbitron'; padding:10px 6px;">
                        ⚡ PŘIHODIT (+150k)
                    </button>
                </div>
            </div>
        </div>
    `;
}

