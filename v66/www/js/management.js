// TECH
function renderTech() {
    const status = document.getElementById('tech-status'); const el = document.getElementById('tech-grid'); if(!status || !el) return;
    if(state.researching) status.innerHTML = `<div style="background:rgba(255,215,0,0.1);border-left:4px solid var(--gold);padding:15px;border-radius:6px"><b>Probíhá výzkum: ${state.researching.n}</b><div class="xp-bar-bg"><div class="xp-bar-fill" style="width:${(state.researching.progress/state.researching.duration)*100}%;background:var(--gold)"></div></div></div>`;
    else status.innerHTML = `<div style="color:#555">Aktuálně nic nevyzkoumáváš. Zvol projekt níže.</div>`;

    el.innerHTML = TECH_DB.map(t => {
        let has = state.tech.includes(t.id); let reqMet = !t.req || state.tech.includes(t.req); let repMet = state.reputation >= t.minRep;
        let cls = has ? 'owned' : ((!reqMet || !repMet || state.researching) ? 'locked' : '');
        let stTxt = has ? 'VYZKOUMÁNO' : (!reqMet ? `Chybí predrekvizita: ${TECH_DB.find(x=>x.id===t.req)?.n}` : (!repMet ? `Potřeba Reputace: ${t.minRep}` : `${t.cost.toLocaleString()} Kč | ${t.time} min`));
        return `<div class="tech-node ${cls}" ${cls==='' ? `onclick="startResearch('${t.id}', ${t.cost}, ${t.time}, '${t.n}')"` : ''}><h3 style="margin:0;font-size:15px">${t.n}</h3><div style="font-size:11px;color:var(--text-muted);margin:8px 0">${t.desc}</div><b style="font-size:12px;color:${has?'var(--green)':'var(--gold)'}">${stTxt}</b></div>`;
    }).join('');
}

function startResearch(id, cost, time, n) {
    if(state.money >= cost) {
        addMoney(-cost);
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
            notify("🏆 ÚSPĚCH ODBLOKOVÁN", `${a.n}! Získáváš ${a.reward.toLocaleString()} Kč.`, "gold");
        }
    });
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
    const el = document.getElementById('achievements-list'); if(!el) return;
    let c = 0;
    el.innerHTML = ACH_DB.map(a => {
        let has = state.achievements.includes(a.id); if(has) c++;
        let progress = getAchievementProgress(a.id);
        let statusText = has ? '🔓 ODEMČENO' : '🔒 ZAMČENO';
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
                        <div style="font-size:10px; color:var(--green); text-align:right; margin-top:5px">Odměna: ${a.reward.toLocaleString()} Kč</div>
                    </div>
                </div>`;
    }).join('');
    document.getElementById('ach-count').innerText = c; document.getElementById('ach-total').innerText = ACH_DB.length;
}

// HR & DRIVERS
function renderHR() {
    updateAstraUI();
    const el = document.getElementById('hr-grid'); if(!el) return;
    el.innerHTML = state.drivers.map(d => {
        let energyVal = Math.floor(numOr(d.energy, 100));
        let moraleVal = Math.floor(numOr(d.morale, 100));
        let traitObj = (typeof TRAITS !== 'undefined' ? TRAITS.find(t => t.id === d.trait) : null) || { n: 'Radimrdní' };
        
        let driverImg = d.img || (d.gender === 'f' ? 'cfo.jpg' : (d.trait === 'racer' ? 'ceo.jpg' : (d.trait === 'iron' ? 'coo.jpg' : 'staff_dispatcher.jpg')));

        return `
        <div class="card hr-driver-card" style="border-left: 4px solid ${energyVal < 30 ? 'var(--red)' : 'var(--green)'}; animation: slideIn .3s ease-out;">
            <div class="card-body" style="padding: 16px; display:flex; flex-direction:column; gap: 12px;">
                <div style="display:flex; gap:12px; align-items:center;">
                    <div style="width:52px; height:52px; border-radius:12px; overflow:hidden; border:1px solid rgba(255,255,255,0.15); flex-shrink:0; background:#000;">
                        <img src="${driverImg}" style="width:100%; height:100%; object-fit:cover;" onerror="this.src='staff_dispatcher.jpg'">
                    </div>
                    <div style="flex:1; overflow:hidden;">
                        <div style="display:flex; justify-content:space-between; align-items:center;">
                            <h3 style="margin:0; font-size:16px; color:#fff;">${d.name}</h3>
                            <span class="driver-badge badge-lvl">Lvl ${d.level}</span>
                        </div>
                        <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">
                            Vlastnost: <b style="color:var(--orange);">${traitObj.n}</b>${traitObj.desc ? ` (${traitObj.desc})` : ''}
                        </div>
                    </div>
                </div>

                <div style="font-size:11.5px; color:#cbd5e1; font-style:italic; background:rgba(0,0,0,0.3); padding:6px 10px; border-radius:6px; border-left:3px solid var(--gold); line-height:1.4;">
                    "${d.bio || (typeof BIOS !== 'undefined' ? BIOS[d.id % BIOS.length] : 'Zkušený řidič připravený na jakoukoliv trasu.')}"
                </div>

                <!-- Kompaktní pill bary: Energie & Morálka -->
                <div style="display:flex; flex-direction:column; gap:6px;">
                    <div class="stat-pill-item">
                        <div class="pill-title-row">
                            <span class="pill-label">⚡ ENERGIE</span>
                            <span class="pill-val" style="color:${energyVal > 50 ? 'var(--green)' : 'var(--red)'};">${energyVal}%</span>
                        </div>
                        <div class="pill-track">
                            <div class="pill-fill ${energyVal > 50 ? 'fill-energy' : 'fill-danger'}" style="width:${energyVal}%;"></div>
                        </div>
                    </div>

                    <div class="stat-pill-item">
                        <div class="pill-title-row">
                            <span class="pill-label">😊 MORÁLKA</span>
                            <span class="pill-val">${moraleVal}%</span>
                        </div>
                        <div class="pill-track">
                            <div class="pill-fill fill-morale" style="width:${moraleVal}%;"></div>
                        </div>
                    </div>
                </div>

                <div style="font-size:11px; display:flex; flex-wrap:wrap; gap:4px; margin-top:auto;">
                    ${d.lic.map(l => '<span class="lic-badge">' + ((typeof LICENSES !== 'undefined' ? LICENSES.find(x => x.id === l)?.n : l) || l) + '</span>').join('')}
                </div>

                <div style="display:flex; gap:6px; margin-top:8px;">
                    <button class="vcard-btn vcard-btn-train" style="flex:1.2; padding:6px;" onclick="upgradeDriver(${d.id})" title="Zvýšit level a doplnit morálku">🎓 TRÉNOVAT (${(20000 * (d.level || 1)).toLocaleString()} Kč)</button>
                    <button class="vcard-btn vcard-btn-coffee" style="flex:0.8; padding:6px;" onclick="giveCoffee(${d.id})">☕ KÁVA (5k)</button>
                    <button class="vcard-btn vcard-btn-sleep" style="flex:0.8; padding:6px;" onclick="forceRest(${d.id})">💤 SPÁT</button>
                    <button class="vcard-btn vcard-btn-cancel" style="padding:6px 10px;" onclick="fireDriver(${d.id})" title="Propustit řidiče">✖</button>
                </div>
            </div>
        </div>
        `;
    }).join('');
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

        const msg = `[HR] Řidič ${d.name} úspěšně dokončil výcvik a postoupil na Level ${d.level}! (Cena: ${cost.toLocaleString()} Kč)`;
        pushToTicker(msg, 'success');
        notify("LEVEL UP", `Řidič ${d.name} postoupil na Level ${d.level}!`, "gold");

        // VIP Vedení - Oznámení o pasivním globálním bonusu
        if (d.id === 1 || d.name?.includes("Radim")) {
            pushToTicker(`<b>[VIP VEDENÍ]</b> Radim (CEO) Level ${d.level}: Globální odměna ze všech zakázek zvýšena na +${d.level}%!`, 'gold');
        } else if (d.id === 2 || d.name?.includes("Vojtěch")) {
            pushToTicker(`<b>[VIP VEDENÍ]</b> Vojtěch (COO) Level ${d.level}: Sleva na ruční opravy v dílně zvýšena na -${Math.min(80, d.level * 2)}%!`, 'cyan');
        } else if (d.id === 3 || d.name?.includes("Simona")) {
            let totalRate = (1.5 + (d.level * 0.1)).toFixed(1);
            pushToTicker(`<b>[VIP VEDENÍ]</b> Simona (CFO) Level ${d.level}: Denní úrok spořicího účtu zvýšen na ${totalRate}%!`, 'pink');
        }

        renderHR();
        renderOverview();
        saveGame();

        const overlay = document.getElementById('modal-overlay');
        if (overlay && overlay.style.display === 'flex' && document.querySelector('#modal-overlay h2')?.innerText.includes('TRÉNINKOVÉ')) {
            openTrainingCenter();
        }
    } else {
        notify("FINANCE", `Nedostatek financí na výcvik! Potřebuješ ${cost.toLocaleString()} Kč.`, "warning");
        pushToTicker(`<b>[HR]</b> Nedostatek financí na výcvik řidiče ${d.name} (${cost.toLocaleString()} Kč).`, 'warning');
    }
}

function updateAstraUI() {
    state.securityDog = state.securityDog || { level: 1 };
    const lvl = state.securityDog.level || 1;
    const cost = Math.floor(15000 * lvl);
    
    const badge = document.getElementById('astra-lvl-badge');
    if (badge) badge.innerText = `Lvl ${lvl}`;
    
    const btn = document.getElementById('btn-upgrade-astra');
    if (btn) btn.innerText = `🎓 TRÉNOVAT ASTRU (${cost.toLocaleString()} Kč)`;
}

function upgradeAstra() {
    state.securityDog = state.securityDog || { level: 1 };
    const lvl = state.securityDog.level || 1;
    const cost = Math.floor(15000 * lvl);

    if (state.money >= cost) {
        addMoney(-cost);
        state.securityDog.level = lvl + 1;
        
        const msg = `[BEZPEČNOST] Astra absolvovala taktický výcvik a je nyní na Levelu ${state.securityDog.level}! 🐾`;
        pushToTicker(msg, 'cyan');
        notify("BEZPEČNOST", `🐾 Astra povýšena na Level ${state.securityDog.level}! Ochrana před sabotážemi posílena.`, "success");
        SysLog('BEZPEČNOST', `🐾 Astra vycvičena na Level ${state.securityDog.level}.`);
        
        updateAstraUI();
        saveGame();
    } else {
        notify("FINANCE", `Nedostatek financí na výcvik Astry! Potřebuješ ${cost.toLocaleString()} Kč.`, "warning");
        pushToTicker(`<b>[BEZPEČNOST]</b> Nedostatek financí na výcvik Astry (${cost.toLocaleString()} Kč).`, 'warning');
    }
}

function hireNewDriver() {
    const cost = getHirePrice();
    if(state.money >= cost) {
        addMoney(-cost);
        let n = (typeof NAMES_F !== 'undefined' && typeof NAMES_L !== 'undefined') ? (NAMES_F[Math.floor(Math.random()*NAMES_F.length)] + " " + NAMES_L[Math.floor(Math.random()*NAMES_L.length)]) : "Nový Řidič";
        let b = (typeof BIOS !== 'undefined' && BIOS.length > 0) ? BIOS[Math.floor(Math.random()*BIOS.length)] : "Najatý profesionální řidič.";
        let t = (typeof TRAITS !== 'undefined' && TRAITS.length > 0) ? TRAITS[Math.floor(Math.random()*TRAITS.length)].id : 'normal';
        state.drivers.push({id: Date.now(), name: n, level: 1, xp: 0, req: 100, skills: {spd:0}, energy: 100, morale: 100, tacho: 0, restUntil: 0, lic: ['express', 'stehovani'], bio: b, trait: t, deliveries: 0});
        notify("HR", `Najat nový řidič: ${n}!`, "success"); renderHR(); saveGame();
    } else notify("FINANCE", "Nemáš peníze na nábor!", "warning");
}

function fireDriver(id) { 
    if(confirm("Opravdu chceš propustit tohoto řidiče?")) { 
        state.drivers = state.drivers.filter(d=>d.id!==id); 
        state.vehicles.forEach(v=>{if(v.driverId===id)v.driverId=null;}); 
        renderHR(); renderFleet(); saveGame(); 
    } 
}

function openTrainingCenter() {
    let h = `
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid var(--border-light); padding-bottom:10px; margin-bottom:15px">
            <h2 style="color:var(--teal); margin:0">🎓 TRÉNINKOVÉ CENTRUM & LICENCE</h2>
            <button class="btn btn-sm btn-dark" onclick="closeModal()" style="font-size:16px; padding:4px 10px; cursor:pointer;">&times;</button>
        </div>
        <p style="color:var(--text-muted); font-size:13px; margin-bottom:15px">Vyber řidiče a zaplať mu odborný kurz, přímé navýšení levelu nebo rozšiřující přepravní licenci.</p>
        <div style="display:flex;flex-direction:column;gap:10px;max-height:55vh;overflow-y:auto; padding-right:5px">
    `;
    state.drivers.forEach(d => {
        let upgradeCost = Math.floor(20000 * (d.level || 1));
        h += `<div style="background:rgba(0,0,0,0.4);padding:12px;border-radius:10px;border:1px solid rgba(255,255,255,0.08); display:flex; flex-direction:column; gap:8px;">
            <div style="display:flex; justify-content:space-between; align-items:center">
                <div>
                    <b style="color:white; font-size:14px">${d.name}</b>
                    <span style="color:var(--text-muted); font-size:11px; margin-left:6px">(${d.bio || 'Řidič'})</span>
                </div>
                <div style="display:flex; align-items:center; gap:8px;">
                    <span style="color:var(--green); font-weight:bold; font-size:13px">Lvl ${d.level}</span>
                    <button class="btn btn-sm btn-green" onclick="upgradeDriver(${d.id})" style="padding:4px 10px; font-size:11px;">🎓 ZVÝŠIT LEVEL (${upgradeCost.toLocaleString()} Kč)</button>
                </div>
            </div>
            <div style="font-size:11px; color:var(--text-muted);">Aktuální licence: ${d.lic && d.lic.length > 0 ? d.lic.map(l => (typeof LICENSES !== 'undefined' ? LICENSES.find(x=>x.id===l)?.n : l) || l).join(', ') : 'Žádné'}</div>
            <div style="display:flex;gap:5px;flex-wrap:wrap">` + TRAINING_DB.map(t => `<button class="btn btn-sm btn-dark" onclick="trainDriver(${d.id}, '${t.id}', ${t.cost}, ${t.xp})">${t.icon} ${t.n} (${getTrainingPrice(t.cost).toLocaleString()} Kč)</button>`).join('') + `</div>
            <div style="display:flex;gap:5px;flex-wrap:wrap">` + LICENSES.map(l => `<button class="btn btn-sm ${d.lic.includes(l.id)?'btn-green':'btn-dark'}" ${d.lic.includes(l.id)||d.level<l.minLvl?'disabled':''} onclick="assignLicence(${d.id}, '${l.id}', ${l.cost})">${l.n} (L${l.minLvl} / ${(getTrainingPrice(l.cost)/1000).toLocaleString('cs-CZ')}k)</button>`).join('') + `</div>
        </div>`;
    });
    h += `</div>
        <div style="margin-top:15px; text-align:right">
            <button class="btn btn-dark" onclick="closeModal()">ZAVŘÍT</button>
        </div>
    `;
    showModal(h);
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
                notify("LEVEL UP", `${d.name} postoupil na Level ${d.level}!`, "gold"); 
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
            d.lic.push(lid); notify("LICENCE", "Rozšiřující licence získána!", "success"); 
            openTrainingCenter(); renderHR(); saveGame(); 
        } 
    } else notify("FINANCE", "Nemáš peníze na certifikát!", "warning");
}

function openMoraleCenter() {
    let h = `
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid var(--border-light); padding-bottom:10px; margin-bottom:15px">
            <h2 style="color:var(--cyan); margin:0">😊 CENTRUM POHODY</h2>
            <button class="btn btn-sm btn-dark" onclick="closeModal()" style="font-size:16px; padding:4px 10px; cursor:pointer;">&times;</button>
        </div>
        <p style="color:var(--text-muted); font-size:13px">Doplň morálku celému týmu řidičů. Pod ${MORALE_LIMIT} % se řidiči unaví rychleji, při nulové morálce o ${Math.round(MORALE_FATIGUE * 100)} %.</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap; margin-bottom:15px">
            <button class="btn btn-dark" onclick="boostMorale(20000, 20)">🍺 Pivo a Gril (20k / +20%)</button>
            <button class="btn btn-cyan" onclick="boostMorale(50000, 50)">🎉 Firemní večírek (50k / +50%)</button>
            <button class="btn btn-gold" onclick="boostMorale(150000, 100)">🏖️ Wellness Víkend (150k / MAX)</button>
        </div>
        <div style="text-align:right">
            <button class="btn btn-dark" onclick="closeModal()">ZAVŘÍT</button>
        </div>
    `;
    showModal(h);
}

function boostMorale(cost, amount) {
    if (state.money >= cost) {
        addMoney(-cost);
        state.drivers.forEach(d => {
            d.morale = Math.min(100, numOr(d.morale, 100) + amount);
        });
        notify("CENTRUM POHODY", `Morálka řidičů byla zvýšena o ${amount}%.`, "success");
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
    let cost = 0; let repBonus = 0;
    state.marketingCampaigns = state.marketingCampaigns || { paper: 0, radio: 0, tv: 0 };
    
    if (type === 'paper') { 
        cost = 15000; repBonus = 2; 
        state.marketingCampaigns.paper = 3; 
    }
    if (type === 'radio') { 
        cost = 45000; repBonus = 5; 
        state.marketingCampaigns.radio = 5; 
    }
    if (type === 'social') { cost = 100000; repBonus = 8; }
    if (type === 'tv') { 
        cost = 180000; repBonus = 15; 
        state.marketingCampaigns.tv = 7; 
    }
    if (type === 'esport') { cost = 500000; repBonus = 30; }
    if (type === 'viral') { cost = 1500000; repBonus = 60; }
    
    if (type === 'crisis') {
        if (state.money >= 250000) {
            addMoney(-250000);
            state.reputation = 100;
            notify("PR AGENTURA", "Krizový management úspěšně obnovil reputaci firmy na 100%.", "success");
            updateUI(); saveGame();
            return;
        } else return notify("FINANCE", "Na krizový management nemáš prostředky.", "warning");
    }

    if (state.money >= cost) {
        addMoney(-cost);
        addReputation(repBonus);
        
        if (type === 'paper') {
            notify("MARKETING", `Spuštěna kampaň v lokálním tisku! Reputace +${repBonus}% a na 3 dny je denní úpadek PR snížen o 0.5.`, "success");
        } else if (type === 'radio') {
            notify("MARKETING", `Spuštěna kampaň v rádiu! Reputace +${repBonus}% a na 5 dní je denní úpadek PR snížen o 1.0.`, "success");
        } else if (type === 'tv') {
            notify("MARKETING", `Spuštěna televizní kampaň! Reputace +${repBonus}% a na 7 dní je denní úpadek PR snížen o 2.0.`, "success");
        } else {
            notify("MARKETING", `Reklamní kampaň spuštěna! Reputace vzrostla o ${repBonus}%.`, "success");
        }
        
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

function buyFuelToTank(amt) {
    const maxTank = getFuelTankCapacity();
    state.fuelTank = state.fuelTank || 0;
    let maxCanBuy = maxTank - state.fuelTank;
    
    if (maxCanBuy <= 0) {
        return notify("NÁDRŽ", "Tvoje firemní nádrž je zcela plná! (Vylepši nádrž v Garáži/Depu pro větší kapacitu)", "warning");
    }
    
    if (amt > maxCanBuy) amt = maxCanBuy;
    if (amt <= 0) return;

    let cost = amt * getFuelUnitPrice();
    if (state.money >= cost) {
        addMoney(-cost);
        state.fuelTank += amt;
        notify("PALIVO", `Nakoupeno ${Math.floor(amt).toLocaleString()} l nafty do firemní zásoby (${Math.floor(cost).toLocaleString()} Kč).`, "success");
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
    if (state.money >= 50000) {
        addMoney(-50000);
        state.fuelHedge = state.fuelPrice || 35.50;
        notify("ZAJIŠTĚNÍ", `Cena nafty byla zafixována na ${state.fuelHedge.toFixed(2)} Kč/l.`, "success");
        updateFuelUI();
        saveGame();
    } else {
        notify("FINANCE", "Nemáš peníze na fixaci ceny nafty na burze (50 000 Kč).", "warning");
    }
}

function updateFuelUI() {
    const lvlEl = document.getElementById('fuel-tank-lvl');
    const maxEl = document.getElementById('fuel-tank-max');
    const barEl = document.getElementById('fuel-tank-bar');
    if (!lvlEl || !maxEl) return;
    
    state.fuelTank = state.fuelTank || 0;
    const maxTank = getFuelTankCapacity();
    
    lvlEl.innerText = Math.floor(state.fuelTank).toLocaleString();
    maxEl.innerText = maxTank.toLocaleString();
    
    let pct = maxTank > 0 ? Math.min(100, (state.fuelTank / maxTank) * 100) : 0;
    if (barEl) barEl.style.width = `${pct}%`;
    const myPriceEl = document.getElementById('fuel-my-price');
    if (myPriceEl) myPriceEl.innerText = getFuelUnitPrice().toLocaleString('cs-CZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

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
            hb.innerText = `CENA FIXOVÁNA (${state.fuelHedge.toFixed(2)} Kč/l)`;
            hb.classList.replace('btn-orange', 'btn-green');
            hb.onclick = null;
        } else {
            hb.innerText = "⚡ ZAJISTIT CENU (50k)";
            hb.classList.replace('btn-green', 'btn-orange');
            hb.onclick = hedgeFuel;
        }
    }
}

