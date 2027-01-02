function showModal(html) {
    if (window.__IS_SIMULATION__) return;
    const content = document.getElementById('modal-content');
    const overlay = document.getElementById('modal-overlay');
    closeRoad3d();
    if (content) content.innerHTML = html;
    if (overlay) overlay.style.display = 'flex';
}

// ==========================================
// SYSTÉM (TABS, UTILS, SAVING)
// ==========================================
function switchTab(tabId, btn) {
    const before = getActiveTab(); if (tabId !== 'town') leaveTown(); if (tabId === 'growth' && before && before !== 'growth') growth.back = before; // kam vede Zpět ze srovnání
    if (tabId === 'hq') {
        tabId = 'tower';
        btn = document.querySelector('.nav-btn[onclick*="tower"]');
    }
    if (tabId === 'carwash') { // myčka je teď součást autoservisu
        tabId = 'workshop';
        btn = document.querySelector('.nav-btn[onclick*="workshop"]');
    }
    const partners = tabId === 'factions';
    if (partners) {
        tabId = 'competition';
        btn = document.querySelector('.nav-btn[onclick*="competition"]');
    }

    const pane = document.getElementById('tab-' + tabId), isNew = !pane.classList.contains('active');
    document.querySelectorAll('.tab-pane').forEach(el => el.classList.remove('active'));
    pane.classList.add('active');
    // Nová záložka začíná nahoře, ne tam, kam byla odrolovaná ta předchozí
    if (isNew) { const page = document.querySelector('.content'); if (page) page.scrollTo({ top: 0, behavior: 'instant' }); }
    if (typeof base3d !== 'undefined' && base3d.big && tabId !== 'tower' && tabId !== 'gate') setBaseBig(false);
    if (map3d.big && tabId !== 'dispatch') setMapBig(false);
    if (tabId !== 'achievements') closeFame();
    if (tabId !== 'trailers') closeTrailerCenter();
    document.querySelectorAll('.nav-btn').forEach(el => el.classList.remove('active'));
    if (btn) btn.classList.add('active');
    
    if (tabId === 'dispatch') { 
        setTimeout(fixMapSize, 50); 
        openMapSide();
        setTimeout(() => {
            if (typeof leafletMap !== 'undefined' && leafletMap !== null) {
                leafletMap.invalidateSize();
            }
            if (typeof map !== 'undefined' && map !== null) {
                map.invalidateSize();
            }
        }, 300);
        if (!megaHqVisualizer) {
            megaHqVisualizer = new MegaHqVisualizer();
        }
        renderHqFloorDetails();
        if (megaHqVisualizer) megaHqVisualizer.draw();
    }
    else if (tabId === 'auction') { renderAuction(); }
    else if (tabId === 'customers') { renderCustomers(true); }
    else if (tabId === 'bazaar') { renderBazaar(); }
    else if (tabId === 'warehouse') { renderWarehouse(); }
    else if (tabId === 'stats') { renderStats(); }
    else if (tabId === 'hr') { showPeopleTab('ridici'); renderHR(); renderStaffHire(); }
    else if (tabId === 'gas') { renderGasNetwork(); }
    else if (tabId === 'competition') { openMarket(partners ? 'partners' : ''); }
    // Ceny v obchodech závisí na slevách, proto se při otevření vždy přepočítají
    else if (tabId === 'workshop') { openServis(); }
    else if (tabId === 'dealer') { renderDealer(); }
    else if (tabId === 'fleet') { renderFleet(); }
    else if (tabId === 'trailers') { renderTrailers(); }
    else if (tabId === 'machines') { renderMachines(); }
    else if (tabId === 'buses') { renderBuses(); }
    else if (tabId === 'bank') { renderBank(); renderInsurance(); updateFuelUI(); startFinance(); }
    else if (tabId === 'overseas') { renderOverseas(); }
    else if (tabId === 'achievements') { renderAchievements(); }
    else if (tabId === 'multiplayer') { renderMultiplayer(); }
    else if (tabId === 'tech') { renderTech(); }
    else if (tabId === 'tower') { renderTower(); }
    else if (tabId === 'gate') { renderGate(); }
    else if (tabId === 'about') { renderFestPhotos(); }
    if (tabId === 'dispatch') getStart().map = true;
    refreshWorld(); if (tabId === 'home') renderHome(); if (tabId === 'today') openToday(); if (tabId === 'convoy') renderConvoy(); if (tabId === 'town') renderTown(); if (tabId === 'depots') renderDepots(); if (tabId === 'povest') renderRenown(); if (tabId === 'growth') renderGrowth(); else hideThen(); if (tabId === 'career') renderCareer();
    renderTabLock(tabId); doStartSteps(); renderStartSteps(); doChapters();
    
    document.querySelector('.content').scrollTo(0,0);
}

function old_switchTab(tabId, btn) {} /*
    document.querySelectorAll('.tab-pane').forEach(el => el.classList.remove('active'));
    document.getElementById('tab-' + tabId).classList.add('active');
    document.querySelectorAll('.nav-btn').forEach(el => el.classList.remove('active'));
        btn.classList.add('active');
        
        if (tabId === 'dispatch') { setTimeout(fixMapSize, 50); } else if (tabId === 'auction') { renderAuction(); } else if (tabId === 'bazaar') { renderBazaar(); } else if (tabId === 'warehouse') { renderWarehouse(); }        if (tabId === 'stats') renderStats();
        if (tabId === 'hr') renderHR();
        if (tabId === 'hq') renderHQ();
        if (tabId === 'gas') renderGasNetwork();
        if (tabId === 'competition') { renderCompetition(); renderChallenges(); }    if (tabId === 'bank') { drawMarketChart(); drawFuelChart(); renderTermDeposits(); renderInsurance(); }
    if (tabId === 'overseas') renderOverseas();
    if (tabId === 'achievements') renderAchievements();
    if (tabId === 'multiplayer') renderMultiplayer();
    
    document.querySelector('.content').scrollTo(0,0);
*/

// kind říká týdennímu přehledu, co je to za peníze: 'asset' = nákup nebo prodej vybavení, 'bank' = půjčky, vklady a podíly, jinak běžný provoz
function addMoney(amt, kind) { 
    state.money += amt; countWeekMoney(amt, kind);
    if (amt < 0) state.stats.totalSpent += Math.abs(amt); 
    updateUI(); 
}

function pad(num) { 
    return num.toString().padStart(2, '0'); 
}

function openSaveManager() {
    let slotsHtml = '';
    for(let i=1; i<=3; i++) {
        let sData = localStorage.getItem(`jirstan_v66_slot${i}`);
        let info = "Prázdný slot";
        if (sData) {
            try {
                let d = JSON.parse(sData);
                info = `Den ${d.day} | ${Math.floor(d.money).toLocaleString('cs-CZ')} Kč | Auta: ${d.vehicles?.length || 0}`;
            } catch(e) {}
        }
        slotsHtml += `<div style="background:rgba(0,0,0,0.5); padding:15px; border:1px solid var(--border-light); border-radius:8px; margin-bottom:10px; display:flex; flex-wrap:wrap; gap:10px; justify-content:space-between; align-items:center">
            <div style="flex:1 1 180px"><h3 style="margin:0; color:var(--orange)">💾 SLOT ${i}</h3><div style="font-size:12px; color:var(--text-muted); margin-top:5px">${info}</div>${Number(state.currentSaveSlot) === i ? '<div style="font-size:12px; color:var(--green); margin-top:3px">● tady právě hraješ</div>' : ''}</div>
            <div style="display:flex; flex-wrap:wrap; gap:10px">
                <button class="btn btn-sm btn-green" onclick="saveToSlot(${i})">Uložit zde</button>
                ${sData ? `<button class="btn btn-sm btn-blue" onclick="loadFromSlot(${i})">Načíst</button> <button class="btn btn-sm btn-red" onclick="deleteSlot(${i})">Smazat</button>` : ''}
            </div>
        </div>`;
    }
    let h = `<h2 style="color:var(--orange)">Správce uložení</h2><p>Hra se ukládá automaticky do aktuálního slotu. Zde můžeš spravovat více pozic.</p>${slotsHtml}${getAppPanel()}<button class="btn btn-dark" style="margin-top:20px" onclick="closeModal()">Zavřít</button>`;
    document.getElementById('modal-content').innerHTML = h;
    refreshAppStatus();
    document.getElementById('modal-overlay').style.display = 'flex';
}

function saveToSlot(slot) { state.currentSaveSlot = slot; menu.fresh = menu.gone = false; saveGame(); notify("ULOŽENO", `Hra byla manuálně uložena do slotu ${slot}.`, "success"); openSaveManager(); }
function loadFromSlot(slot) { if (!loadGame(slot)) { notify("CHYBA", `Slot ${slot} se nepodařilo načíst. Ostatní uložené hry jsou v pořádku.`, "danger"); return; } notify("NAČTENO", `Hra načtena ze slotu ${slot}.`, "success"); closeModal(); renderAll(); if (menu.open) { menu.fresh = false; closeMenu(); } }
function deleteSlot(slot) { askConfirm(`Smazat slot ${slot}?`, () => { localStorage.removeItem(`jirstan_v66_slot${slot}`); if (menu.open && slot === getCurrentSlot()) menu.gone = true; openSaveManager(); notify("SMAZÁNO", `Slot ${slot} byl smazán.`, "info"); }, 'Smazat'); }

function resetGame() {
    askConfirm('OPRAVDU RESETOVAT CELOU HRU? Přijdeš o všechen postup!', () => {
        const slot = Number(state.currentSaveSlot) || 1;
        localStorage.removeItem(`jirstan_v66_slot${slot}`);
        if (slot === 1) localStorage.removeItem('jirstan_v66_save');
        state = JSON.parse(JSON.stringify(defaultState));
        state.currentSaveSlot = slot; // reset se týká jen právě hrané pozice
        window.gameState = state;
        window.state = state;
        saveGame();
        skipMenuOnce(); window.location.reload();
    }, 'Začít znovu');
}

function manualRefresh() { 
    renderAll(); 
    notify("SYSTÉM", "UI bylo manuálně obnoveno.", "info"); 
}

function skipTime(hours) {
    if (klid.jump) endJump();
    const old = getNewsCount();
    for(let i=0; i<hours*60; i++) tick();
    flushNews(); renderBell();
    const n = getDeliveries() - old.n; if (n) showNews(hours === 1 ? 'Uběhla hodina' : `Uběhlo ${hours} h`, `${deliveredText(n)}, ${moneyText(state.money - old.money)}`, 'success');
}

function closeModal() { 
    const overlay = document.getElementById('modal-overlay');
    if (overlay) overlay.style.display = 'none'; 
    closeRoad3d(); // scéna z okna události
}

function notify(title, msg, type = 'info') {
    if (window.__IS_SIMULATION__) return;
    const box = document.getElementById('toast-box');
    if(!box) return;
    if (quietNotice(title, msg, type)) return; // co se stane samo, nevyskakuje (klid.js)
    soundNotice(type);
    const toast = document.createElement('div');
    toast.className = 'toast'; toast.dataset.type = type;
    const bColor = type === 'success' ? 'var(--green)' : (type === 'warning' ? 'var(--gold)' : (type === 'danger' ? 'var(--red)' : (type === 'pink' ? 'var(--pink)' : 'var(--blue)')));
    toast.style.borderLeftColor = bColor;
    toast.innerHTML = `<div style="flex:1"><b style="color:${bColor}; font-size:11px; letter-spacing:1px; text-transform:uppercase">${title}</b><div style="margin-top:4px">${msg}</div></div>`;
    box.appendChild(toast); trimToasts(box);
    setTimeout(() => { 
        if (toast.parentElement) { 
            toast.style.animation = 'slideInRight 0.4s reverse forwards'; 
            setTimeout(() => toast.remove(), 400); 
        }
    }, toast.querySelector('button') ? 9000 : 4000); // hláška s tlačítkem počká déle
}

// ==========================================
// INICIALIZACE HRY
// ==========================================
let leaderboardData = [
    { rank: 1, ceo: "Stanislav Srnka", name: "Srnka Global Express", day: 140, deliveries: 1250, money: 850000000 },
    { rank: 2, ceo: "Jirka Silák", name: "Silák Trans s.r.o.", day: 120, deliveries: 980, money: 540000000 },
    { rank: 3, ceo: "Oldřich K.", name: "Olda Heavy Cargo", day: 95, deliveries: 640, money: 120000000 },
    { rank: 4, ceo: "Fastex Logistika", name: "Fastex Logistika", day: 80, deliveries: 510, money: 85000000 },
    { rank: 5, ceo: "Greenroad Cargo", name: "Greenroad EKO Cargo", day: 75, deliveries: 430, money: 45000000 }
];

function renderMultiplayer() {
    const tbody = document.getElementById('multiplayer-leaderboard-body');
    if (!tbody) return;
    
    // Sort and rank leaderboard
    leaderboardData.sort((a, b) => b.money - a.money);
    
    // Append player's current firm dynamically
    let playerCeo = state.drivers.find(d => d.id === 1)?.name || 'CEO';
    let playerMoney = state.money;
    let playerDeliveries = state.stats.deliveries || 0;
    let playerDay = state.day;
    
    let entries = leaderboardData.map(e => ({ ...e }));
    
    // Find if player already exists in leaderboardData (by CEO name)
    let exists = entries.find(e => e.ceo === playerCeo);
    if (exists) {
        exists.money = Math.max(exists.money, playerMoney);
        exists.deliveries = Math.max(exists.deliveries, playerDeliveries);
        exists.day = Math.max(exists.day, playerDay);
    } else {
        entries.push({ rank: 0, ceo: playerCeo, name: "Tvoje Jirstan Firma", day: playerDay, deliveries: playerDeliveries, money: playerMoney });
    }
    
    // Recalculate ranks
    entries.sort((a, b) => b.money - a.money);
    entries.forEach((e, idx) => e.rank = idx + 1);
    
    tbody.innerHTML = entries.map(e => {
        const isPlayer = e.ceo === playerCeo;
        const rowStyle = isPlayer ? 'background: rgba(0, 242, 96, 0.1); font-weight: bold; border-left: 3px solid var(--green);' : '';
        return `<tr style="${rowStyle}">
                    <td style="padding: 10px; border-bottom: 1px solid rgba(255,255,255,0.03); color:${e.rank === 1 ? 'var(--gold)' : 'white'}">#${e.rank}</td>
                    <td style="padding: 10px; border-bottom: 1px solid rgba(255,255,255,0.03);">
                        <div style="font-size:13px">${e.name}</div>
                        <div style="font-size:10px; color:var(--text-muted)">CEO: ${e.ceo} (Den ${e.day})</div>
                    </td>
                    <td style="padding: 10px; border-bottom: 1px solid rgba(255,255,255,0.03);">${e.deliveries}</td>
                    <td style="padding: 10px; border-bottom: 1px solid rgba(255,255,255,0.03); color:var(--green)">${e.money.toLocaleString('cs-CZ')} Kč</td>
                </tr>`;
    }).join('');
}

function exportCompanyProfile() {
    const profile = {
        ceo: state.drivers.find(d => d.id === 1)?.name || 'CEO',
        money: state.money,
        day: state.day,
        reputation: state.reputation,
        achCount: state.achievements.length,
        vehiclesCount: state.vehicles.length
    };
    const jsonStr = JSON.stringify(profile);
    const base64Code = btoa(unescape(encodeURIComponent(jsonStr)));
    const area = document.getElementById('multiplayer-code-area');
    if (area) {
        area.value = base64Code;
        area.select();
        notify("MULTIPLAYER", "Unikátní kód firmy byl vykopírován do schránky!", "success");
        navigator.clipboard.writeText(base64Code).catch(err => console.error("Nelze kopírovat:", err));
    }
}

function importCompanyProfile() {
    const input = document.getElementById('import-company-code');
    if (!input || !input.value.trim()) return notify("CHYBA", "Zadej platný kód firmy!", "warning");
    try {
        const base64Code = input.value.trim();
        const jsonStr = decodeURIComponent(escape(atob(base64Code)));
        const profile = JSON.parse(jsonStr);
        if (!profile.ceo || profile.money === undefined || profile.day === undefined) {
            throw new Error("Invalid format");
        }
        notify("POROVNÁNÍ", `Načten profil firmy hráče ${profile.ceo}. Kapitál: ${profile.money.toLocaleString('cs-CZ')} Kč, Den ${profile.day}, Úspěchy: ${profile.achCount}.`, "info");
        addSimulatedLeaderboardEntry(profile);
    } catch (e) {
        notify("CHYBA", "Neplatný kód firmy nebo poškozená data!", "danger");
    }
}

function addSimulatedLeaderboardEntry(profile) {
    let exists = leaderboardData.find(e => e.ceo === profile.ceo);
    if (exists) {
        exists.money = profile.money;
        exists.day = profile.day;
        exists.deliveries = profile.achCount * 25 + profile.vehiclesCount * 12;
    } else {
        leaderboardData.push({
            rank: 0,
            ceo: profile.ceo,
            name: `${profile.ceo} Logistics`,
            day: profile.day,
            deliveries: profile.achCount * 25 + profile.vehiclesCount * 12,
            money: profile.money
        });
    }
    renderMultiplayer();
}

function compareCompanyStats() {
    let playerMoney = state.money;
    let playerDeliveries = state.stats.deliveries || 0;
    
    let topCompetitor = leaderboardData[0];
    if (topCompetitor.ceo === (state.drivers.find(d => d.id === 1)?.name)) {
        topCompetitor = leaderboardData[1];
    }
    
    let moneyDiff = playerMoney - topCompetitor.money;
    let deliveryDiff = playerDeliveries - topCompetitor.deliveries;
    
    let comparisonText = `Srovnání s lídrem žebříčku (${topCompetitor.name}):\n\n`;
    comparisonText += `Kapitál: ${playerMoney.toLocaleString('cs-CZ')} Kč vs ${topCompetitor.money.toLocaleString('cs-CZ')} Kč `;
    comparisonText += `(${moneyDiff >= 0 ? '+' : ''}${moneyDiff.toLocaleString('cs-CZ')} Kč)\n`;
    
    comparisonText += `Doručeno zakázek: ${playerDeliveries} vs ${topCompetitor.deliveries} `;
    comparisonText += `(${deliveryDiff >= 0 ? '+' : ''}${deliveryDiff})\n\n`;
    
    if (moneyDiff > 0 && deliveryDiff > 0) {
        comparisonText += "🏆 Jsi absolutní jednička na trhu! Gratulujeme!";
    } else {
        comparisonText += "💪 Ještě ti kousek chybí k dosažení vrcholu. Pokračuj v expanzi!";
    }
    
    askPlayer({ text: comparisonText, yes: 'Zavřít', no: null });
}

function refreshLeaderboard() {
    notify("MULTIPLAYER", "Připojování k API serveru JIRSTAN...", "info");
    setTimeout(() => {
        notify("MULTIPLAYER", "Leaderboard úspěšně aktualizován!", "success");
        renderMultiplayer();
    }, 800);
}

/**
 * ============================================================
 * AUTOMATIZOVANÝ DIAGNOSTICKÝ AUDIT & SIMULAČNÍ BOT
 * ============================================================
 * Spustitelný v konzoli: runWorldSimulation(30)
 * @param {number} days - Počet herních dní pro bleskovou simulaci
 * @param {object} options - Konfigurace chování bota
 * @returns {object} - Detailní telemetrický report
 */
function runWorldSimulation(days = 30, options = {}) {
    const config = Object.assign({
        autoAssign: true,
        autoRestRecovery: true,
        autoRefuel: true,
        autoRepairBroken: true,
        autoPayLoans: true,
        autoExpandFleet: true,
        safetyBufferCash: 80000,
        silent: false,
        logIntervalDays: Math.max(1, Math.floor(days / 10))
    }, options);

    const startTime = Date.now();
    window.__IS_SIMULATION__ = true;

    // Resetovat případné staré přestřelené nabídky z burzy
    genOffers(true);

    // Inicializace statistik divizí
    state.stats = state.stats || {};
    state.stats.byDivision = state.stats.byDivision || {
        trucks: { deliveries: 0, distance: 0, earned: 0 },
        ships: { deliveries: 0, distance: 0, earned: 0 },
        planes: { deliveries: 0, distance: 0, earned: 0 }
    };

    // Snapshot výchozího stavu
    const initialStats = {
        day: state.day,
        money: state.money,
        debt: state.debt || 0,
        reputation: state.reputation,
        deliveries: state.stats.deliveries || 0,
        distance: state.stats.distance || 0,
        totalEarned: state.stats.totalEarned || 0,
        totalSpent: state.stats.totalSpent || 0,
        trucks: state.vehicles.length,
        ships: (state.ships || []).length,
        planes: (state.planes || []).length,
        buses: (state.buses || []).length,
        drivers: state.drivers.length,
        divTrucks: Object.assign({}, state.stats.byDivision.trucks),
        divShips: Object.assign({}, state.stats.byDivision.ships),
        divPlanes: Object.assign({}, state.stats.byDivision.planes)
    };

    const telemetry = {
        daysSimulated: days,
        dailyLogs: [],
        events: {
            jobsDispatched: 0,
            jobsCompleted: 0,
            repairsMade: 0,
            driverRests: 0,
            bankruptcyWarnings: 0,
            fuelRefills: 0,
            loansRepaidTotal: 0,
            vehiclesPurchased: 0,
            driversHired: 0,
            staffRenewed: 0
        },
        bottlenecks: {
            idleTrucksNoDriver: 0,
            idleTrucksFatiguedDriver: 0,
            idleVehiclesNoJobs: 0,
            brokenVehicles: 0
        }
    };

    console.log(`%c[SIMULAČNÍ BOT 2.0]%c Spouštím realistickou simulaci na ${days} herních dní...`, 'color:#ff9d00; font-weight:bold;', 'color:#fff;');

    // 1. Finanční AI: Inteligentní správa dluhů
    function simManageFinances() {
        if (!config.autoPayLoans) return;
        state.loans = state.loans || { overdraft: 0, dev: [], shark: null };
        updateDebtSum();
        
        if (state.debt > 0 && state.money > config.safetyBufferCash) {
            let availableForDebt = Math.floor(state.money - config.safetyBufferCash);
            if (availableForDebt > 0) {
                let startDebt = state.debt;
                payLoan(availableForDebt);
                let repaid = startDebt - (state.debt || 0);
                if (repaid > 0) {
                    telemetry.events.loansRepaidTotal += repaid;
                }
            }
        }
    }

    // 2. Flotilová AI: Expanze a údržba vozového parku
    function simManageFleet() {
        // Oprava a údržba všech vozidel (Priorita #1 - zamezení uváznutí)
        state.vehicles.forEach(v => {
            if (v.isBroken || (v.cond !== undefined && v.cond < 60) || (v.wear !== undefined && v.wear > 40)) {
                const repairCost = getAutoServiceCost(v);
                if (state.money >= repairCost) {
                    addMoney(-repairCost);
                    v.cond = 100;
                    v.wear = 0;
                    v.isBroken = false;
                    telemetry.events.repairsMade++;
                } else if (state.money > 1000) {
                    let partial = Math.min(state.money, 5000);
                    addMoney(-partial);
                    v.cond = Math.max(v.cond || 0, 70);
                    v.wear = Math.min(v.wear || 0, 30);
                    v.isBroken = false;
                    telemetry.events.repairsMade++;
                }
            }

            // Dotankování při nízkém stavu nádrže (< 20%)
            if (v.fuel !== undefined && v.fuel < 20) {
                if (refuelVehicle(v)) telemetry.events.fuelRefills++;
            }
        });

        // Expanze flotily při přebytku kapitálu
        if (config.autoExpandFleet && state.money > 450000 && state.vehicles.length < 20) {
            // Kontrola kapacity garáže
            if (getHomeFleetCount() >= (state.garageCapacity || 5)) {
                if (state.money > config.safetyBufferCash + 150000) {
                    state.hq.garage = (state.hq.garage || 0) + 1;
                    state.garageCapacity = (state.garageCapacity || 5) + 2;
                    addMoney(-100000, 'asset');
                }
            }

            if (getHomeFleetCount() < (state.garageCapacity || 5)) {
                // Vybrat vhodný model (střídat dodávky, sólo a tahače)
                let carChoice = null;
                if (state.vehicles.length < 4) {
                    carChoice = CAR_DB.find(c => c.cat === 'van') || CAR_DB[0];
                } else if (state.vehicles.length < 8) {
                    carChoice = CAR_DB.find(c => c.cat === 'solo') || CAR_DB[5];
                } else {
                    carChoice = CAR_DB.find(c => c.cat === 'semi') || CAR_DB[12];
                }

                if (carChoice && state.money > config.safetyBufferCash + carChoice.price) {
                    addMoney(-carChoice.price, 'asset');
                    let newVid = Date.now() + Math.floor(Math.random() * 1000);
                    let newVeh = {
                        id: newVid,
                        type: carChoice.cat,
                        model: carChoice.model,
                        driverId: null,
                        loc: 'Jirstanov',
                        job: null,
                        queue: [],
                        progress: 0,
                        cond: 100,
                        wear: 0,
                        fuel: 100,
                        spd: carChoice.spd,
                        dayKm: 0,
                        trailer: carChoice.cat === 'semi' ? (typeof TRAILERS_DB !== 'undefined' ? TRAILERS_DB[0] : { id: 'plachta', n: 'PLACHTA', bonus: 1.05 }) : null
                    };
                    state.vehicles.push(newVeh);
                    telemetry.events.vehiclesPurchased++;

                    // Najmout řidiče pro nové vozidlo
                    let newDid = state.drivers.length + 1;
                    let firstNames = ["Martin", "Tomáš", "Jakub", "Jan", "David", "Petr", "Lukáš", "Michal"];
                    let lastNames = ["Novák", "Svoboda", "Dvořák", "Černý", "Procházka", "Kučera", "Veselý"];
                    let rName = `${firstNames[Math.floor(Math.random()*firstNames.length)]} ${lastNames[Math.floor(Math.random()*lastNames.length)]}`;
                    let newDriver = {
                        id: newDid,
                        name: rName,
                        level: 1,
                        xp: 0,
                        req: 100,
                        skills: { spd: 1 },
                        energy: 100,
                        tacho: 0,
                        restUntil: 0,
                        lic: ['express', 'stehovani', 'sypky', 'wood', 'frigo', 'leky', 'cars', 'adr', 'heavy'],
                        bio: "Najatý profesionální řidič",
                        trait: 'iron',
                        deliveries: 0,
                        morale: 95
                    };
                    state.drivers.push(newDriver);
                    newVeh.driverId = newDid;
                    telemetry.events.driversHired++;
                }
            }
        }
    }

    // 3. Dispatcher bot helper pro simulaci
    function simAutoDispatch() {
        const absTime = state.day * 1440 + state.hour * 60 + state.minute;

        // 0. Probudit odpočívající řidiče
        (state.drivers || []).forEach(d => {
            if (d.restUntil && d.restUntil <= absTime) {
                d.restUntil = 0;
                d.energy = 100;
            }
        });

        // 1. Pozemní vozidla
        state.vehicles.forEach(v => {
            // Auto-Unload: Pokud vozidlo čeká na vykládku nebo má 100% postup
            if (v.awaitingUnload || (v.progress >= 100 && v.job)) {
                completeJob(v, 'truck');
                telemetry.events.jobsCompleted++;
            }

            if (v.isBroken) {
                telemetry.bottlenecks.brokenVehicles++;
                v.isBroken = false;
                v.cond = 100;
                v.wear = 0;
                let cost = Math.min(15000, Math.max(1000, Math.floor(state.money * 0.15)));
                addMoney(-cost);
                telemetry.events.repairsMade++;
            }

            // Pokud má hráč u tohoto vozidla vypnutý Auto-Dispečink, ignorovat ho!
            if (v.autoDispatch === false) {
                return;
            }

            // Zajištění řidiče pro vozidlo (Auto-Pairing)
            let assignedDriver = v.driverId ? state.drivers.find(x => x.id == v.driverId) : null;
            if (!assignedDriver) {
                telemetry.bottlenecks.idleTrucksNoDriver++;
                const freeDriver = state.drivers.find(d => !state.vehicles.some(veh => veh.driverId === d.id));
                if (freeDriver) {
                    v.driverId = freeDriver.id;
                    assignedDriver = freeDriver;
                } else {
                    let newDid = state.drivers.length + 1;
                    let newDriver = {
                        id: newDid,
                        name: `Řidič #${newDid}`,
                        level: 1,
                        xp: 0,
                        req: 100,
                        skills: { spd: 0 },
                        energy: 100,
                        tacho: 0,
                        restUntil: 0,
                        lic: ['express', 'stehovani'],
                        bio: "Nábor dispečinku",
                        trait: 'iron',
                        deliveries: 0,
                        morale: 90
                    };
                    state.drivers.push(newDriver);
                    v.driverId = newDid;
                    assignedDriver = newDriver;
                    telemetry.events.driversHired++;
                }
            }

            if (assignedDriver) {
                // Zámek spánku: Pokud spí, neposílat na novou zakázku
                if (assignedDriver.restUntil && assignedDriver.restUntil > absTime) {
                    telemetry.bottlenecks.idleTrucksFatiguedDriver++;
                    return;
                }

                // Pokud je unavený, odeslat na odpočinek
                if (assignedDriver.energy < 15) {
                    telemetry.bottlenecks.idleTrucksFatiguedDriver++;
                    assignedDriver.energy = 0;
                    assignedDriver.restUntil = absTime + getSleepHours(8, v) * 60;
                    telemetry.events.driverRests++;
                    return;
                }
            }

            // Dotankování před vyjetím
            if (v.fuel !== undefined && v.fuel < 20) {
                refuelVehicle(v);
            }
            // Běžný hráč špinavý vůz před další jízdou umyje
            if (!v.job && numOr(v.cleanliness, 100) < 50 && state.money > 20000) {
                addMoney(-getWashPrice());
                v.cleanliness = 100;
            }

            if (!v.job && (!v.queue || v.queue.length === 0)) {
                let offerIndex = state.offers.findIndex(o => {
                    if (o.type !== v.type) return false;
                    const elig = getEligibility(v, o);
                    return elig.eligible;
                });

                if (offerIndex !== -1) {
                    const offer = state.offers.splice(offerIndex, 1)[0];
                    v.job = offer;
                    v.progress = 0;
                    telemetry.events.jobsDispatched++;
                } else {
                    telemetry.bottlenecks.idleVehiclesNoJobs++;
                }
            }
        });

        // 2. Lodě (Auto-Unload)
        (state.ships || []).forEach(s => {
            if (s.awaitingUnload || (s.progress >= 100 && s.job)) {
                sellShipCargo(s.id, s.job ? s.job.pay : 0);
                telemetry.events.jobsCompleted++;
            }

            if (s.autoDispatch === false) return;

            if (!s.job && (!s.queue || s.queue.length === 0)) {
                const offerIndex = state.offers.findIndex(o => o.type === 'ship' && getEligibility(s, o).eligible);
                if (offerIndex !== -1) {
                    const offer = state.offers.splice(offerIndex, 1)[0];
                    s.job = offer;
                    s.progress = 0;
                    telemetry.events.jobsDispatched++;
                }
            }
        });

        // 3. Letadla (Auto-Unload)
        (state.planes || []).forEach(p => {
            if (p.awaitingUnload || (p.progress >= 100 && p.job)) {
                completeJob(p, 'plane');
                telemetry.events.jobsCompleted++;
            }

            if (p.autoDispatch === false) return;

            if (!p.job && (!p.queue || p.queue.length === 0)) {
                const offerIndex = state.offers.findIndex(o => o.type === 'plane' && getEligibility(p, o).eligible);
                if (offerIndex !== -1) {
                    const offer = state.offers.splice(offerIndex, 1)[0];
                    p.job = offer;
                    p.progress = 0;
                    telemetry.events.jobsDispatched++;
                }
            }
        });

        // Nové nabídky, když burza dochází nebo na ní volný stroj nemá co vézt (jen s rezervou aspoň 5 000 Kč)
        const idle = [...state.vehicles.filter(v => v.driverId), ...(state.ships || []), ...(state.planes || [])].some(v => !v.job && !v.isBroken && v.autoDispatch !== false && !state.offers.some(o => o.type === v.type && getEligibility(v, o).eligible));
        if (state.offers.length < 12 || (idle && state.minute === 0)) {
            if (state.money >= 5000) {
                genOffers(true);
            }
        }
    }

    const totalMinutes = days * 1440;
    const startDay = state.day;

    for (let m = 0; m < totalMinutes; m++) {
        // AI Bot zásah každých 15 minut
        if (state.minute % 15 === 0) {
            if (config.autoAssign) simAutoDispatch();
            simManageFinances();
        }

        // Každou hodinu kontrola flotily
        if (state.minute === 0) {
            simManageFleet();
        }

        // Standardní herní tick
        tick();

        // Denní logování
        if (state.minute === 0 && state.hour === 0) {
            const currentSimDay = state.day - startDay;
            if (currentSimDay > 0 && currentSimDay % config.logIntervalDays === 0 && !config.silent) {
                console.log(`[SIM DEN ${state.day}] Hotovost: ${Math.floor(state.money).toLocaleString('cs-CZ')} Kč | Dluh: ${Math.floor(state.debt || 0).toLocaleString('cs-CZ')} Kč | Flotila: ${state.vehicles.length} aut | Zakázky: ${state.stats.deliveries}`);
            }
            telemetry.dailyLogs.push({
                day: state.day,
                money: Math.floor(state.money),
                debt: Math.floor(state.debt || 0),
                reputation: Math.floor(state.reputation),
                deliveries: state.stats.deliveries,
                distance: Math.floor(state.stats.distance),
                fleetSize: state.vehicles.length
            });
        }
    }

    window.__IS_SIMULATION__ = false;

    state.stats.byDivision = state.stats.byDivision || {
        trucks: { deliveries: 0, distance: 0, earned: 0 },
        ships: { deliveries: 0, distance: 0, earned: 0 },
        planes: { deliveries: 0, distance: 0, earned: 0 }
    };

    const endStats = {
        day: state.day,
        money: state.money,
        debt: state.debt || 0,
        reputation: state.reputation,
        deliveries: state.stats.deliveries || 0,
        distance: state.stats.distance || 0,
        totalEarned: state.stats.totalEarned || 0,
        totalSpent: state.stats.totalSpent || 0,
        trucks: state.vehicles.length,
        ships: (state.ships || []).length,
        planes: (state.planes || []).length,
        drivers: state.drivers.length,
        divTrucks: Object.assign({}, state.stats.byDivision.trucks),
        divShips: Object.assign({}, state.stats.byDivision.ships),
        divPlanes: Object.assign({}, state.stats.byDivision.planes)
    };

    const deltaMoney = endStats.money - initialStats.money;
    const deltaDeliveries = endStats.deliveries - initialStats.deliveries;
    const deltaDistance = endStats.distance - initialStats.distance;
    const executionDuration = ((Date.now() - startTime) / 1000).toFixed(2);

    const deltaTrucksDeliv = (endStats.divTrucks.deliveries || 0) - (initialStats.divTrucks.deliveries || 0);
    const deltaTrucksDist = (endStats.divTrucks.distance || 0) - (initialStats.divTrucks.distance || 0);
    const deltaTrucksEarned = (endStats.divTrucks.earned || 0) - (initialStats.divTrucks.earned || 0);

    const deltaShipsDeliv = (endStats.divShips.deliveries || 0) - (initialStats.divShips.deliveries || 0);
    const deltaShipsDist = (endStats.divShips.distance || 0) - (initialStats.divShips.distance || 0);
    const deltaShipsEarned = (endStats.divShips.earned || 0) - (initialStats.divShips.earned || 0);

    const deltaPlanesDeliv = (endStats.divPlanes.deliveries || 0) - (initialStats.divPlanes.deliveries || 0);
    const deltaPlanesDist = (endStats.divPlanes.distance || 0) - (initialStats.divPlanes.distance || 0);
    const deltaPlanesEarned = (endStats.divPlanes.earned || 0) - (initialStats.divPlanes.earned || 0);

    const avgTruckKmPerDay = Math.floor(deltaTrucksDist / Math.max(1, endStats.trucks) / days);

    const report = {
        executionTimeSeconds: executionDuration,
        initialStats,
        endStats,
        delta: {
            money: deltaMoney,
            deliveries: deltaDeliveries,
            distance: deltaDistance,
            moneyPerDay: Math.floor(deltaMoney / days),
            deliveriesPerDay: (deltaDeliveries / days).toFixed(1),
            avgTruckKmPerDay
        },
        bottlenecks: telemetry.bottlenecks,
        events: telemetry.events,
        trajectory: deltaMoney >= 0 ? 'PROFITABILNÍ / UDRŽITELNÉ' : (endStats.money < 0 ? 'BANKROT' : 'ZTRÁTOVÉ')
    };

    // Formátovaný výstup do konzole s detailním rozdělením divizí
    console.group(`%c🏁 VÝSLEDEK REALISTICKÉ SIMULACE (${days} DNÍ za ${executionDuration}s)`, 'color:#00ff88; font-weight:bold; font-size:14px;');
    
    console.table({
        '🚛 Pozemní doprava (Auta)': {
            'Počet strojů': `${endStats.trucks} vozidel`,
            'Dokončeno zakázek': `${deltaTrucksDeliv}`,
            'Ujeto celkem': `${Math.floor(deltaTrucksDist).toLocaleString('cs-CZ')} km`,
            'Průměr km/auto/den': `${cs(avgTruckKmPerDay)} km/den (AETR limit)`,
            'Tržby': `${Math.floor(deltaTrucksEarned).toLocaleString('cs-CZ')} Kč`
        },
        '🚢 Námořní divize (Lodě)': {
            'Počet strojů': `${endStats.ships} lodí`,
            'Dokončeno zakázek': `${deltaShipsDeliv}`,
            'Ujeto celkem': `${Math.floor(deltaShipsDist).toLocaleString('cs-CZ')} km`,
            'Průměr km/stroj/den': `${cs(Math.floor(deltaShipsDist / Math.max(1, endStats.ships) / days))} km/den`,
            'Tržby': `${Math.floor(deltaShipsEarned).toLocaleString('cs-CZ')} Kč`
        },
        '✈️ Letecké cargo (Letadla)': {
            'Počet strojů': `${endStats.planes} letadel`,
            'Dokončeno zakázek': `${deltaPlanesDeliv}`,
            'Ujeto celkem': `${Math.floor(deltaPlanesDist).toLocaleString('cs-CZ')} km`,
            'Průměr km/stroj/den': `${cs(Math.floor(deltaPlanesDist / Math.max(1, endStats.planes) / days))} km/den`,
            'Tržby': `${Math.floor(deltaPlanesEarned).toLocaleString('cs-CZ')} Kč`
        },
        '🏢 Celé Impérium (Souhrn)': {
            'Počet strojů': `${endStats.trucks + endStats.ships + endStats.planes} celkem`,
            'Dokončeno zakázek': `${deltaDeliveries}`,
            'Ujeto celkem': `${Math.floor(deltaDistance).toLocaleString('cs-CZ')} km`,
            'Průměr km/auto/den': `${cs(avgTruckKmPerDay)} km/den (Pozemní)`,
            'Čistý zisk za období': `${Math.floor(deltaMoney).toLocaleString('cs-CZ')} Kč (${report.trajectory})`
        }
    });

    console.groupEnd();

    try {
        renderAll();
    } catch(e) {
        console.warn("UI render skipped after simulation:", e);
    }

    return report;
}

window.runWorldSimulation = runWorldSimulation;

window.onload = init;

// ============================================================
// EVENT DELEGATION LISTENER PRO MYČKU (HARDCORE DEBUGGING)
// ============================================================
document.body.addEventListener('click', function(e) {
    const washBtn = e.target.closest('.btn-wash-action');
    
    // Zjistíme, jestli vůbec klikáme na tlačítko
    if (e.target.closest('button')) {
        console.log('KLIK NA TLAČÍTKO DETEKOVÁN:', e.target.innerText);
    }

    if (!washBtn) return; // Ignorovat ostatní kliknutí

    const vehicleId = washBtn.getAttribute('data-id');
    console.log('✅ ZACHYCEN KLIK NA MYČKU! Data-id z tlačítka:', vehicleId);

    const vehicle = ((window.gameState || state).vehicles || []).find(v => String(v.id) === String(vehicleId));
    
    if (!vehicle) {
        console.error('❌ VOZIDLO NENALEZENO! Hledané ID:', vehicleId);
        console.table(((window.gameState || state).vehicles || []).map(v => ({ id: v.id, name: v.name || v.model })));
        return;
    }

    console.log('🚗 Vozidlo úspěšně nalezeno:', vehicle.name || vehicle.model, '| Peníze:', (window.gameState || state).money);

    // Blokace pouze pro případ poruchy
    if (vehicle.isBroken) {
        if (typeof notify === 'function') notify("CHYBA", "Porouchané auto nelze umýt v myčce, pošli ho do servisu!", "warning");
        return;
    }

    const currentMoney = (window.gameState || state).money || 0;
    const washCost = getWashPrice();

    if (currentMoney >= washCost) {
        if (typeof addMoney === 'function') {
            addMoney(-washCost);
        } else {
            (window.gameState || state).money -= washCost;
        }
        vehicle.cleanliness = 100;
        
        console.log('🚿 Peníze odečteny, čistota 100%. Překresluji UI...');
        
        if (typeof renderGarage === 'function') renderGarage();
        if (typeof renderFleet === 'function') renderFleet();
        if (typeof renderOverview === 'function') renderOverview();
        if (typeof renderCarwash === 'function') renderCarwash();
        if (typeof updateUI === 'function') updateUI();
        if (typeof saveGame === 'function') saveGame();
        
        const logMsg = `[FLOTILA] 🚿 Vozidlo ${vehicle.name || vehicle.model || vehicle.id} bylo kompletně umyto.`;
        if (typeof pushToTicker === 'function') pushToTicker(logMsg, 'success');
        if (typeof notify === 'function') notify("MYČKA", `Vozidlo ${vehicle.name || vehicle.model || vehicle.id} bylo kompletně umyto.`, "success");
    } else {
        console.warn('❌ Nedostatek financí!');
        if (typeof notify === 'function') notify("FINANCE", `Nedostatek financí na umytí (${washCost.toLocaleString('cs-CZ')} Kč)!`, "warning");
    }
});

