// TECH
function renderTech() {
    if (typeof renderResearchPage === 'function') return renderResearchPage(); // mapa výzkumu (vyzkum.js), seznam níže je záloha bez ní
    const status = document.getElementById('tech-status'); const el = document.getElementById('tech-grid'); if(!status || !el) return;
    if(state.researching) status.innerHTML = `<div style="background:rgba(255,215,0,0.1);border-left:4px solid var(--gold);padding:15px;border-radius:6px"><b>Probíhá výzkum: ${state.researching.n}</b><div class="xp-bar-bg"><div class="xp-bar-fill" style="width:${(state.researching.progress/state.researching.duration)*100}%;background:var(--gold)"></div></div></div>`;
    else status.innerHTML = `<div style="color:#555">Aktuálně nic nevyzkoumáváš. Zvol projekt níže.</div>`;

    el.innerHTML = TECH_DB.map(t => {
        let has = state.tech.includes(t.id); let reqMet = !t.req || state.tech.includes(t.req); let repMet = state.reputation >= t.minRep;
        let cls = has ? 'owned' : ((!reqMet || !repMet || state.researching) ? 'locked' : '');
        let stTxt = has ? 'Vyzkoumáno' : (!reqMet ? `Chybí predrekvizita: ${TECH_DB.find(x=>x.id===t.req)?.n}` : (!repMet ? `Potřeba Reputace: ${t.minRep}` : `${t.cost.toLocaleString('cs-CZ')} Kč | ${t.time} min`));
        return `<div class="tech-node ${cls}" data-tech="${t.id}" ${cls==='' ? `onclick="startResearch('${t.id}', ${t.cost}, ${t.time}, '${t.n}')"` : ''}><h3 style="margin:0;font-size:15px">${t.n}</h3><div style="font-size:11px;color:var(--text-muted);margin:8px 0">${t.desc}</div><b style="font-size:12px;color:${has?'var(--green)':'var(--gold)'}">${stTxt}</b></div>`;
    }).join('');
}

function startResearch(id, cost, time, n) {
    if(state.money >= cost) {
        addMoney(-cost, 'asset');
        // Body nastřádané v laboratoři věže výzkum rovnou posunou
        const saved = numOr(state.tower && state.tower.researchPoints, 0);
        state.researching = {id, n, duration: time, progress: Math.min(saved, time)};
        if (saved > 0) state.tower.researchPoints = saved - state.researching.progress;
        notify("VÝZKUM", "Technologický výzkum zahájen!", "info"); renderTech(); saveGame(); }
    else notify("FINANCE", "Nemáš dost peněz na tento výzkum!", "warning");
}

// ACHIEVEMENTS
function checkAchievements() {
    ACH_DB.forEach(a => {
        if(!state.achievements.includes(a.id) && a.check(state)) {
            state.achievements.push(a.id);
            addMoney(a.reward);
            playNews('win');
            notify("🏆 ÚSPĚCH ODBLOKOVÁN", `${a.n}! Získáváš ${a.reward.toLocaleString('cs-CZ')} Kč.`, "gold");
        }
    });
    renderAchievements();
}

function getAchievementProgress(id) {
    switch (id) {
        case 'first_mil': return Math.min(100, Math.floor((state.money / 1000000) * 100));
        case 'multi_mil': return Math.min(100, Math.floor((state.money / 10000000) * 100));
        case 'veteran': return Math.min(100, Math.floor((state.day / 100) * 100));
        case 'buyout': return Object.values(state.competitors).some(c => c.boughtOut) ? 100 : 0;
        case 'fleet_boss': return Math.min(100, Math.floor((state.vehicles.length / 5) * 100));
        case 'collector': return Math.min(100, Math.floor((state.vehicles.length / 15) * 100));
        case 'tech_guru': return Math.min(100, Math.floor((state.tech.length / TECH_DB.length) * 100));
        case 'global_empire': return ((state.ships.length > 0 ? 50 : 0) + (state.planes.length > 0 ? 50 : 0));
        default: return 0;
    }
}

function renderAchievements() {
    if (typeof renderFamePage === 'function') return renderFamePage(); // síň slávy (uspechy.js), karty níže jsou záloha bez ní
    const el = document.getElementById('achievements-list'); if(!el) return;
    let c = 0;
    el.innerHTML = ACH_DB.map(a => {
        let has = state.achievements.includes(a.id); if(has) c++;
        let progress = getAchievementProgress(a.id);
        let statusText = has ? '🔓 Odemčeno' : '🔒 Zamčeno';
        let statusColor = has ? 'var(--green)' : 'var(--text-muted)';
        let cardBorder = has ? 'border: 1px solid var(--gold); box-shadow: 0 0 10px rgba(255,195,0,0.15)' : 'border: 1px solid var(--border-light)';
        
        return `<div class="card" style="padding: 15px; display: flex; flex-direction: column; justify-content: space-between; min-height: 160px; ${cardBorder}">
                    <div style="display:flex; gap:12px; align-items:flex-start">
                        <div style="font-size:32px; filter: drop-shadow(0 0 5px rgba(255,255,255,0.1))">${a.icon}</div>
                        <div style="flex:1">
                            <h3 style="margin:0; font-size:15px; color:${has ? 'var(--gold)' : 'white'}; font-family:'Rajdhani'; font-weight:700">${a.n}</h3>
                            <p style="font-size:12px; color:var(--text-muted); margin:4px 0">${a.desc}</p>
                        </div>
                    </div>
                    <div style="margin-top:12px">
                        <div style="display:flex; justify-content:space-between; font-size:11px; margin-bottom:4px">
                            <span style="color:${statusColor}">${statusText}</span>
                            <span style="color:var(--text-muted)">${progress}%</span>
                        </div>
                        <div class="xp-bar-bg" style="height:6px; margin:0">
                            <div class="xp-bar-fill" style="width:${progress}%; background:${has ? 'var(--gold)' : 'var(--blue)'}"></div>
                        </div>
                        <div style="font-size:10px; color:var(--green); text-align:right; margin-top:5px">Odměna: ${a.reward.toLocaleString('cs-CZ')} Kč</div>
                    </div>
                </div>`;
    }).join('');
    document.getElementById('ach-count').innerText = c; document.getElementById('ach-total').innerText = ACH_DB.length;
}

// HR & DRIVERS
function renderHR() {
    renderPeople();
    renderTeam();
}

// Simona (CFO) je v personálu, ne mezi řidiči. Každá její úroveň přidá k úroku spořicího účtu.
function getCfoTrainingPrice() { return 20000 * ((state.staff.accountant && state.staff.accountant.level) || 1); }
function trainCfo() {
    const a = state.staff.accountant, cost = getCfoTrainingPrice();
    if (!a || !a.active) return notify("SIMONA", "Nejdřív Simonu najmi na stránce Lidé.", "info");
    if (state.money < cost) return notify("FINANCE", `Školení stojí ${kc(cost)}.`, "warning");
    addMoney(-cost);
    a.level = (a.level || 1) + 1;
    state.stats.trainings = (state.stats.trainings || 0) + 1;
    notify("LEVEL UP", `Simona je na úrovni ${a.level}. Spořicí účet teď nese ${pct(getSavingsRate())} denně.`, "gold");
    renderStaffHire(); updateUI(); saveGame();
}

function upgradeDriver(driverId) {
    const d = state.drivers.find(x => x.id === driverId);
    if (!d) return;

    const basePrice = 20000;
    const cost = Math.floor(basePrice * (d.level || 1));

    if (state.money >= cost) {
        addMoney(-cost);
        d.level = (d.level || 1) + 1;
        d.morale = 100; // Bonus za dobré zacházení
        d.energy = 100;
        d.skills = d.skills || { spd: 0 };
        d.skills.spd = (d.skills.spd || 0) + 1;
        d.xp = 0;
        d.req = Math.round((d.req || 100) * 1.5);
        state.stats.trainings = (state.stats.trainings || 0) + 1;

        const msg = `[HR] ${driverWord(d)} ${d.name} úspěšně ${bySex(d, 'dokončil výcvik a postoupil', 'dokončila výcvik a postoupila')} na úroveň ${d.level} (${kc(cost)})`;
        pushToTicker(msg, 'success');
        notify("NOVÁ ÚROVEŇ", `${driverWord(d)} ${d.name} ${bySex(d, 'postoupil', 'postoupila')} na úroveň ${d.level}.`, "gold");

        // VIP Vedení - Oznámení o pasivním globálním bonusu
        if (d.id === 1 || d.name?.includes("Radim")) {
            pushToTicker(`<b>[VIP VEDENÍ]</b> Radim, úroveň ${d.level}: odměny za všechny zakázky +${d.level}%!`, 'gold');
        } else if (d.id === 2 || d.name?.includes("Vojtěch")) {
            pushToTicker(`<b>[VIP VEDENÍ]</b> Vojtěch, úroveň ${d.level}: ruční opravy −${pct(getCooDiscount(d.level))}!`, 'cyan');
        }

        renderHR(); renderStaffHire();
        renderOverview();
        saveGame();

        const overlay = document.getElementById('modal-overlay');
        if (overlay && overlay.style.display === 'flex' && document.querySelector('#modal-content [data-id=kurzy]')) {
            openTrainingCenter();
        }
    } else {
        notify("FINANCE", `Na výcvik chybí ${kc(cost - state.money)}.`, "warning");
        pushToTicker(`<b>[HR]</b> Na výcvik chybí peníze: ${d.name} (${kc(cost)}).`, 'warning');
    }
}

function upgradeAstra() {
    state.securityDog = state.securityDog || { level: 1 };
    const lvl = state.securityDog.level || 1;
    const cost = Math.floor(15000 * lvl);
    if (lvl >= ASTRA_MAX) return notify("ASTRA", "Astra už umí všechno, víc ji naučit nejde.", "info");

    if (state.money >= cost) {
        addMoney(-cost);
        state.securityDog.level = lvl + 1;
        
        const msg = `[BEZPEČNOST] Astra má za sebou výcvik, teď je na úrovni ${state.securityDog.level}. 🐾`;
        pushToTicker(msg, 'cyan');
        notify("BEZPEČNOST", `🐾 Astra je na úrovni ${state.securityDog.level}. Zastaví ${getAstraShare(state.securityDog.level)} nehod a sabotáží.`, "success");
        SysLog('BEZPEČNOST', `🐾 Astra vycvičena na úroveň ${state.securityDog.level}.`);
        
        renderStaffHire();
        saveGame();
    } else {
        notify("FINANCE", `Na výcvik Astry chybí ${kc(cost - state.money)}.`, "warning");
        pushToTicker(`<b>[BEZPEČNOST]</b> Na výcvik Astry chybí peníze (${kc(cost)}).`, 'warning');
    }
}

// Bez udání koho přijde náhodný člověk, výběr ze tří zájemců je v drivers.js
function hireNewDriver(who = createDriver()) {
    const cost = getHirePrice();
    if(state.money >= cost) {
        addMoney(-cost);
        who.id = Date.now(); while (state.drivers.some(d => d.id === who.id)) who.id++;
        state.drivers.push(who);
        notify("HR", bySex(who, `Najat nový řidič: ${who.name}!`, `Najata nová řidička: ${who.name}!`), "success"); renderHR(); saveGame();
        return true;
    } else notify("FINANCE", "Nemáš peníze na nábor!", "warning");
}

function fireDriver(id) { 
    askConfirm(`Opravdu chceš propustit ${bySex(state.drivers.find(d => d.id === id), 'řidiče', 'řidičku')} ${state.drivers.find(d => d.id === id)?.name || ''}?`, () => { 
        state.drivers = state.drivers.filter(d=>d.id!==id); 
        state.vehicles.forEach(v=>{if(v.driverId===id)v.driverId=null;}); 
        renderHR(); renderFleet(); saveGame(); 
    }, 'Propustit'); 
}

function trainDriver(did, tid, cost, xp) {
    cost = getTrainingPrice(cost);
    if(state.money >= cost) { 
        addMoney(-cost); 
        let d = state.drivers.find(x=>x.id===did); 
        if(d) { 
            d.xp += xp; state.stats.trainings++; 
            if(d.xp >= d.req) { 
                d.level++; d.xp=0; d.req*=1.5; d.skills.spd++; 
                notify("NOVÁ ÚROVEŇ", `${d.name} ${bySex(d, 'postoupil', 'postoupila')} na úroveň ${d.level}.`, "gold"); 
            } else notify("TRÉNINK", "Školení úspěšně proběhlo.", "success"); 
            openTrainingCenter(); renderHR(); saveGame(); 
        } 
    } else notify("FINANCE", "Nemáš peníze!", "warning");
}

function assignLicence(did, lid, cost) {
    cost = getTrainingPrice(cost);
    if(state.money >= cost) { 
        addMoney(-cost); 
        let d = state.drivers.find(x=>x.id===did); 
        if(d && !d.lic.includes(lid)) { 
            d.lic.push(lid); notify("LICENCE", `${d.name} teď smí vozit: ${licName(LICENSES.find(l => l.id === lid))}.`, "success"); 
            openTrainingCenter(); renderHR(); saveGame(); 
        } 
    } else notify("FINANCE", "Nemáš peníze na certifikát!", "warning");
}

function boostMorale(cost, amount) {
    if (state.money >= cost) {
        addMoney(-cost);
        state.drivers.forEach(d => {
            d.morale = Math.min(100, numOr(d.morale, 100) + amount);
        });
        notify("TÝM", `Tým má radost, průměrná nálada je teď ${teamMean('morale')} %.`, "success");
        closeModal();
        renderHR();
        saveGame();
    } else {
        notify("FINANCE", "Nemáš dost peněz na tuto akci!", "warning");
    }
}

// ==========================================
// MARKETING A PR AGENTURA
// ==========================================
function buyMarketing(type) {
    const c = CAMPAIGNS[type];
    if (!c) return;
    state.marketingCampaigns = state.marketingCampaigns || { paper: 0, radio: 0, tv: 0 };
    
    if (type === 'crisis') {
        if (numOr(state.reputation, 100) >= 100) return notify("PR AGENTURA", "Reputace je v pořádku, krizový management není potřeba.", "info");
        if (state.money >= c.cost) {
            addMoney(-c.cost);
            state.reputation = 100;
            notify("PR AGENTURA", "Krizový management vrátil reputaci firmy na 100.", "success");
            updateUI(); saveGame();
            return;
        } else return notify("FINANCE", "Na krizový management nemáš prostředky.", "warning");
    }

    if (state.money >= c.cost) {
        addMoney(-c.cost);
        addReputation(c.rep);
        if (c.days) state.marketingCampaigns[type] = Math.max(state.marketingCampaigns[type] || 0, c.days);
        notify("MARKETING", `${c.n}: reputace +${c.rep}` + (c.daily ? ` a k tomu +${c.daily.toLocaleString('cs-CZ')} denně, ${daysText(c.days)}.` : '.'), "success");
        
        updateUI(); saveGame();
    } else {
        notify("FINANCE", "Na tuto marketingovou kampaň nemáš dost peněz.", "warning");
    }
}

// ==========================================
// PALIVO A NÁDRŽ
// ==========================================
function getFuelTankCapacity() {
    const lvl = (state.hq && state.hq.fuel_depot !== undefined) ? Number(state.hq.fuel_depot) : 0;
    return FUEL_TANK_LITRES[Math.max(0, Math.min(FUEL_TANK_LITRES.length - 1, lvl || 0))];
}

// Do vlastní nádrže vozí naftu cisterna, čím větší nádrž, tím levnější litr
function getTankFuelPrice() { return getFuelUnitPrice() * (1 - DEPOT_BULK * numOr(state.hq && state.hq.fuel_depot, 0)); }
function buyFuelToTank(amt) {
    const maxTank = getFuelTankCapacity();
    state.fuelTank = state.fuelTank || 0;
    let maxCanBuy = maxTank - state.fuelTank;
    
    if (maxCanBuy <= 0) {
        return notify("NÁDRŽ", "Tvoje firemní nádrž je zcela plná! (Vylepši nádrž v Garáži/Depu pro větší kapacitu)", "warning");
    }
    
    if (amt > maxCanBuy) amt = maxCanBuy;
    if (amt <= 0) return;

    let cost = amt * getTankFuelPrice();
    if (state.money >= cost) {
        addMoney(-cost);
        state.fuelTank += amt;
        notify("PALIVO", `Nakoupeno ${Math.floor(amt).toLocaleString('cs-CZ')} l nafty do firemní zásoby (${Math.floor(cost).toLocaleString('cs-CZ')} Kč).`, "success");
        updateFuelUI();
        saveGame();
    } else {
        notify("FINANCE", "Na nákup paliva do zásoby nemáš dostatek peněz.", "warning");
    }
}

// Alias pro univerzální volání
function buyFuel(amt) {
    return buyFuelToTank(amt || 1000);
}

function hedgeFuel() {
    if (state.fuelHedge) return notify("BURZA", "Už máš zafixovanou cenu nafty!", "info");
    if (state.money >= HEDGE_PRICE) {
        addMoney(-HEDGE_PRICE);
        state.fuelHedge = state.fuelPrice || 35.50;
        state.fuelHedgeUntil = state.day + HEDGE_DAYS;
        notify("ZAJIŠTĚNÍ", `Cena nafty je ${daysText(HEDGE_DAYS)} pevná: ${state.fuelHedge.toFixed(2).replace('.', ',')} Kč/l.`, "success");
        updateFuelUI();
        saveGame();
    } else {
        notify("FINANCE", `Nemáš peníze na fixaci ceny nafty na burze (${kc(HEDGE_PRICE)}).`, "warning");
    }
}

function updateFuelUI() {
    const lvlEl = document.getElementById('fuel-tank-lvl');
    const maxEl = document.getElementById('fuel-tank-max');
    const barEl = document.getElementById('fuel-tank-bar');
    if (!lvlEl || !maxEl) return;
    
    state.fuelTank = state.fuelTank || 0;
    const maxTank = getFuelTankCapacity();
    
    renderFinance();
    lvlEl.innerText = Math.floor(state.fuelTank).toLocaleString('cs-CZ');
    maxEl.innerText = maxTank.toLocaleString('cs-CZ');
    
    let pct = maxTank > 0 ? Math.min(100, (state.fuelTank / maxTank) * 100) : 0;
    if (barEl) barEl.style.width = `${pct}%`;
    const myPriceEl = document.getElementById('fuel-my-price');
    if (myPriceEl) myPriceEl.innerText = getTankFuelPrice().toLocaleString('cs-CZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    // Zablokování / odblokování tlačítek nákupu pokud je nádrž plná
    const isFull = state.fuelTank >= maxTank;
    const buyBtns = document.querySelectorAll('button[onclick*="buyFuelToTank"], button[onclick*="buyFuel"]');
    buyBtns.forEach(btn => {
        if (isFull) {
            btn.disabled = true;
            btn.style.opacity = '0.5';
            btn.title = "Firemní nádrž je plná!";
        } else {
            btn.disabled = false;
            btn.style.opacity = '1';
            btn.title = "";
        }
    });

    let hb = document.getElementById('hedge-btn');
    if (hb) {
        if (state.fuelHedge) {
            hb.innerText = `Cena je pevná: ${state.fuelHedge.toFixed(2).replace('.', ',')} Kč/l, ještě ${daysText(Math.max(1, (state.fuelHedgeUntil || state.day + 1) - state.day))}`;
            hb.classList.replace('btn-orange', 'btn-green');
            hb.onclick = null;
        } else {
            hb.innerText = `Zajistit cenu na ${daysText(HEDGE_DAYS)} (${kc(HEDGE_PRICE)})`;
            hb.classList.replace('btn-green', 'btn-orange');
            hb.onclick = hedgeFuel;
        }
    }
}

