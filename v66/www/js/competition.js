// ==========================================
// KONKURENCE A ODKUPY
// ==========================================
function renderCompetition() {
    const el = document.getElementById('competitor-list'); if (!el) return;
    
    const raid = document.getElementById('raid-section');
    if (raid) raid.innerHTML = renderRaidInfo();

    // Render Jirstan separate dashboard
    renderJirstanDashboard();
    
    // Calculate total rep including competitors
    let totalRep = state.reputation;
    Object.keys(state.competitors).forEach(id => {
        let comp = state.competitors[id];
        if (!comp.boughtOut) {
            totalRep += comp.reputation;
        }
    });

    // Render regular competitors (excluding Jirstan)
    el.innerHTML = Object.keys(state.competitors).filter(id => id !== 'jirstan').map(id => {
        let c = state.competitors[id]; let db = COMPETITORS_DB.find(x => x.id === id);
        let share = Math.max(1, Math.floor((c.reputation / (totalRep + 1)) * 100));
        if (c.boughtOut) share = 0;
        return `<div class="competitor-card ${c.boughtOut ? 'comp-bought' : ''}" style="border-top:4px solid ${db.color}">
            <h3 style="color:${db.color}; margin-top:0">${db.n}</h3>
            <p style="font-size:12px; color:var(--text-muted)">${db.desc}</p>
            <div style="display:flex; justify-content:space-between; margin:10px 0; font-size:13px">
                <span>Tržní podíl: <b>${share}%</b></span>
                <span>Hodnota: <b>${kc(getRivalValue(id))}</b></span>
            </div>
            ${renderShares(id)}
        </div>`;
    }).join('');
}

function renderJirstanDashboard() {
    const el = document.getElementById('jirstan-corp-dashboard');
    if (!el) return;
    
    let jComp = state.competitors.jirstan;
    let jDb = COMPETITORS_DB.find(x => x.id === 'jirstan');
    
    let totalRep = state.reputation;
    Object.keys(state.competitors).forEach(id => {
        let c = state.competitors[id];
        if (!c.boughtOut) {
            totalRep += c.reputation;
        }
    });
    
    let share = jComp.boughtOut ? 0 : Math.max(1, Math.floor((jComp.reputation / (totalRep + 1)) * 100));
    
    let pressureInfo = '';
    if (state.jirstanPressure && state.jirstanPressure.eventType) {
        let label = '';
        let desc = '';
        if (state.jirstanPressure.eventType === 'dumping') {
            label = 'DUMPINGOVÉ CENY';
            desc = `Útočí na oblast <b>${state.jirstanPressure.targetCity}</b>. Snížení odměn o 40%!`;
        } else if (state.jirstanPressure.eventType === 'fuel_monopoly') {
            label = 'MONOPOL NA NAFTU';
            desc = 'Cena paliva zmrazena na 45 Kč/l!';
        } else if (state.jirstanPressure.eventType === 'pr_sabotage') {
            label = 'DISKREDITAČNÍ KAMPAŇ';
            desc = `Útok na reputaci: doručené zakázky nepřidávají body a stížnosti bolí ${SABOTAGE_FACTOR}×!`;
        }
        pressureInfo = `
            <div style="background:rgba(255,42,85,0.1); border:1px solid var(--red); padding:12px; border-radius:6px; margin-top:15px; animation:blink 2s infinite; display:flex; align-items:center; gap:12px;">
                <span style="font-size:24px;">🚨</span>
                <div style="text-align:left;">
                    <div style="color:var(--red); font-weight:bold; font-size:12px;">AKTIVNÍ EKONOMICKÝ TLAK: ${label}</div>
                    <div style="font-size:11px; color:#aaa;">${desc} (Zbývá dnů: ${state.jirstanPressure.daysLeft})</div>
                </div>
            </div>
        `;
    } else {
        pressureInfo = `
            <div style="background:rgba(0,255,102,0.05); border:1px dashed var(--green); padding:10px; border-radius:6px; margin-top:15px; text-align:center; font-size:11px; color:var(--green);">
                🟢 ŽÁDNÝ AKTIVNÍ TLAK (Aktuálně panuje klid na trhu)
            </div>
        `;
    }
    
    let jointVentureBtn = '';
    if (state.jirstanJointVenture) {
        jointVentureBtn = `
            <div style="background:rgba(0,242,96,0.1); border:1px solid var(--green); padding:10px; border-radius:6px; color:var(--green); font-size:12px; text-align:center; font-weight:bold; width:100%;">
                🤝 SPOLEČNÝ PODNIK AKTIVNÍ (+${kc(JOINT_VENTURE_DAILY)}/den, -50% šance na nátlak)
            </div>
        `;
    } else if (!jComp.boughtOut) {
        let canJV = state.reputation >= 60 && state.money >= JOINT_VENTURE_COST;
        jointVentureBtn = `
            <button class="btn btn-sm btn-blue" onclick="establishJointVenture()" ${canJV ? '' : 'disabled'} style="width:100%;">
                🤝 SPOLEČNÝ PODNIK (${kc(JOINT_VENTURE_COST)}, vynáší ${kc(JOINT_VENTURE_DAILY)}/den | Vyžaduje: 60% Rep)
            </button>
        `;
    }
    
    let actionArea = `<div style="text-align:left">${renderShares('jirstan')}</div>`;
    if (jComp.boughtOut) {
        actionArea = `
            <div style="color:var(--gold); font-size:20px; font-weight:800; text-align:center; padding:20px; border:2px dashed var(--gold); border-radius:8px; background:rgba(212,175,55,0.05); animation:glow 2s infinite;">
                🏆 MONOPOL DOSAŽEN: NEPŘÁTELSKÉ PŘEVZETÍ DOKONČENO!
                <div style="font-size:12px; font-weight:normal; color:#aaa; margin-top:5px;">APEX MONOLITH CORP byl plně integrován do vašeho logistického impéria.</div>
            </div>
        `;
        actionArea += `<div style="text-align:left">${renderShares('jirstan')}</div>`;
    }
    
    el.innerHTML = `
        <div class="competitor-card" style="border:2px solid var(--pink); background:rgba(181, 23, 158, 0.05); box-shadow: 0 0 20px rgba(181, 23, 158, 0.15); padding:20px; border-radius:8px; position:relative;">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:20px;">
                <div style="flex:1; min-width:300px; text-align:left;">
                    <span style="background:var(--pink); color:white; font-size:10px; font-weight:800; padding:2px 6px; border-radius:4px; font-family:'Orbitron'; letter-spacing:1px;">AI PROTIVNÍK / MONOPOL</span>
                    <h2 style="color:var(--pink); margin:5px 0 10px 0; font-family:'Orbitron'; font-size:24px; text-shadow: 0 0 10px rgba(181, 23, 158, 0.4);">${jDb.n}</h2>
                    <p style="font-size:13px; color:#ccc; margin-bottom:15px; line-height:1.5;">${jDb.desc}</p>
                    
                    <div style="display:flex; justify-content:space-between; font-size:13px; margin-bottom:5px; color:#eee;">
                        <span>Tržní podíl:</span>
                        <b>${share}%</b>
                    </div>
                    <div class="progress-track" style="height:14px; border-radius:7px; background:rgba(255,255,255,0.05); margin-bottom:15px; border:1px solid rgba(181, 23, 158, 0.2)">
                        <div style="width:${share}%; height:100%; border-radius:7px; background:linear-gradient(90deg, #7209b7, #b5179e); transition: width .35s ease;"></div>
                    </div>
                    
                    <div style="display:flex; gap:20px; font-size:13px;">
                        <div>Koeficient síly: <b style="color:var(--pink);">${jComp.power.toFixed(1)}x</b></div>
                        <div>Hodnota firmy: <b style="color:var(--gold);">${kc(getRivalValue('jirstan'))}</b></div>
                    </div>
                </div>
                
                <div style="flex:1; min-width:300px; display:flex; flex-direction:column; justify-content:space-between; height:100%; gap:15px;">
                    ${actionArea}
                    <div style="display:flex; gap:10px; margin-top:auto;">
                        ${jointVentureBtn}
                    </div>
                </div>
            </div>
            ${pressureInfo}
        </div>
    `;
}

function establishJointVenture() {
    if (state.money >= JOINT_VENTURE_COST && state.reputation >= 60) {
        addMoney(-JOINT_VENTURE_COST, 'asset');
        state.jirstanJointVenture = true;
        notify("SPOLEČNÝ PODNIK", "Byla uzavřena aliance s APEX MONOLITH CORP! Získáváš pasivní příjem +150k Kč/den a sabotáže budou méně časté.", "success");
        pushToTicker("<b>SYSTÉM:</b> Uzavřen Společný Podnik (Joint Venture) s APEX MONOLITH CORP.", "success");
        saveGame();
        renderCompetition();
    } else {
        notify("CHYBA", "Nedostatečné prostředky nebo nízká reputace!", "danger");
    }
}

function sabotageCompetitor(id) {
    const c = state.competitors[id], cost = getSabotageCost(id);
    if (c.boughtOut) return;
    if (c.sabotageDay === state.day) return notify("SABOTÁŽ", "Dnes už jsou ve střehu, zkus to zítra.", "warning");
    if (state.money >= cost) {
        addMoney(-cost);
        c.sabotageDay = state.day;
        if (Math.random() > 0.3) {
            c.reputation = Math.max(10, c.reputation - 30);
            c.power = Math.max(getRivalDb(id).power * 0.5, c.power * (1 - SABOTAGE_HIT));
            notify("SABOTÁŽ", `Úspěch! ${getRivalDb(id).n} přišel o část tras a jeho hodnota klesla.`, "success");
            pushToTicker(`<b>PR ODDĚLENÍ:</b> Konkurent ${getRivalDb(id).n} utrpěl mediální skandál.`, "success");
        } else {
            addReputation(-20);
            notify("KATASTROFA", "Sabotáž byla odhalena! Ztrácíš obrovské množství reputace a klienti odchází.", "danger");
            pushToTicker(`<b>POLICIE:</b> Jirstan Logistics vyšetřován za nekalé praktiky!`, "danger");
        }
        renderCompetition(); saveGame();
    } else {
        notify("FINANCE", `Na takovou špinavou operaci potřebuješ ${kc(cost)}.`, "warning");
    }
}

// ==========================================
// TÝDENNÍ VÝZVY
// ==========================================
function renderChallenges() {
    const el = document.getElementById('challenge-list'); if (!el) return;
    el.innerHTML = CHALLENGE_DB.map(c => {
        let active = state.activeChallenges.includes(c.id);
        let progress = 0;
        if (c.type === 'deliveries') progress = state.stats.deliveries;
        if (c.type === 'earned') progress = state.stats.totalEarned;
        if (c.type === 'distance') progress = state.stats.distance;
        if (c.type === 'contracts') progress = state.stats.contractsDone;
        
        let pct = Math.min(100, (progress / c.target) * 100);
        
        return `<div class="card" style="border-left:4px solid var(--gold); ${active ? 'opacity:0.5' : ''}">
            <div class="card-body">
                <div style="display:flex; justify-content:space-between">
                    <h3 style="color:var(--gold); margin:0">${c.n}</h3>
                    ${active ? '<span style="color:var(--green); font-weight:bold">HOTOVO</span>' : ''}
                </div>
                <p style="font-size:12px; color:var(--text-muted); margin:10px 0">${c.desc}</p>
                <div class="xp-bar-bg" style="margin-bottom:10px">
                    <div class="xp-bar-fill" style="width:${pct}%; background:var(--gold)"></div>
                </div>
                <div style="font-size:11px; margin-bottom:10px">Pokrok: ${Math.floor(progress).toLocaleString()} / ${c.target.toLocaleString()}</div>
                ${!active && progress >= c.target ? `<button class="btn btn-gold" onclick="claimChallenge('${c.id}', ${c.reward}, ${c.repReward})">VYZVEDNOUT ODMĚNU (${c.reward.toLocaleString()} Kč)</button>` : ''}
            </div>
        </div>`;
    }).join('');
}
function claimChallenge(id, reward, repReward) {
    if (state.activeChallenges.includes(id)) return;
    state.activeChallenges.push(id);
    addMoney(reward);
    addReputation(repReward);
    notify("VÝZVA SPLNĚNA", `Gratulujeme! Získáváš ${reward.toLocaleString()} Kč a +${repReward} reputace!`, "gold");
    renderChallenges(); updateUI(); saveGame();
}

