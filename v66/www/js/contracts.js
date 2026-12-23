const SUPPLY_CHAINS = [
    {
        name: "Dřevařský průmysl Jirstan",
        stages: [
            { stage: 1, label: "Fáze 1: Těžba dřeva (Pila)", cargo: "Dřevo", from: "Brno", to: "Ostrava" },
            { stage: 2, label: "Fáze 2: Zpracování (Nábytkárna)", cargo: "Desky", from: "Ostrava", to: "Plzeň" },
            { stage: 3, label: "Fáze 3: Distribuce (Nábytek Jirstan)", cargo: "Nábytek", from: "Plzeň", to: "Praha" }
        ]
    },
    {
        name: "Automobilový koncern Jirstan",
        stages: [
            { stage: 1, label: "Fáze 1: Surová ocel (Slévárna)", cargo: "Ocel", from: "Ostrava", to: "Mladá Boleslav" },
            { stage: 2, label: "Fáze 2: Výroba karoserií (Škoda)", cargo: "Díly", from: "Mladá Boleslav", to: "Kolín" },
            { stage: 3, label: "Fáze 3: Distribuce vozů (Autosalon)", cargo: "Auta", from: "Kolín", to: "Praha" }
        ]
    },
    {
        name: "Potravinový řetězec Jirstan",
        stages: [
            { stage: 1, label: "Fáze 1: Sběr mléka (Mlékárna)", cargo: "Mléko", from: "České Budějovice", to: "Hradec Králové" },
            { stage: 2, label: "Fáze 2: Výroba sýrů (Balírna)", cargo: "Sýry", from: "Hradec Králové", to: "Ústí nad Labem" },
            { stage: 3, label: "Fáze 3: Zásobování supermarketu (Fresh)", cargo: "Delikatesy", from: "Ústí nad Labem", to: "Praha" }
        ]
    }
];

// Příplatek za jednu zásilku v řetězci vychází z délky trasy, vyšší fáze platí líp (balance.js)
function getStagePay(stage) {
    return Math.round(getContractBase(stage.from, stage.to) * (CONTRACT_STAGE[stage.stage] || 1) / 100) * 100;
}

function genContracts() {
    state.availableContracts = [];
    // Do zámoří jen tehdy, když tam firma má čím doručit
    const dests = Object.keys(CITIES).filter(k => k !== 'Zájezd').filter(k => !CITIES[k].isOverseas || (CITIES[k].isPort && state.ships.length) || (CITIES[k].isAirport && state.planes.length));
    
    // 1 standardní kontrakt
    let dest = dests[Math.floor(Math.random() * dests.length)];
    let count = Math.floor(Math.random() * 8) + 4;
    let reward = count * getContractBase('Zájezd', dest);
    let isVip1 = Math.random() < (state.reputation / 150);
    if (isVip1) {
        let vipMult = getVipMultiplier();
        reward = Math.floor(reward * vipMult);
    }
    let time = state.day + Math.floor(count * 1.5) + 5;
    state.availableContracts.push({id: Date.now(), dest, count, progress: 0, reward, deadlineDay: time, isVip: isVip1});
    
    // 2 kontrakty z výrobních řetězců (Fáze 1)
    for (let i = 1; i <= 2; i++) {
        let chain = SUPPLY_CHAINS[Math.floor(Math.random() * SUPPLY_CHAINS.length)];
        let stage = chain.stages[0];
        let cCount = Math.floor(Math.random() * 5) + 4;
        let cReward = cCount * getStagePay(stage);
        let isVip2 = Math.random() < (state.reputation / 150);
        if (isVip2) {
            let vipMult = getVipMultiplier();
            cReward = Math.floor(cReward * vipMult);
        }
        let cTime = state.day + Math.floor(cCount * 1.5) + 8;
        
        state.availableContracts.push({
            id: Date.now() + i,
            dest: stage.to,
            from: stage.from,
            count: cCount,
            progress: 0,
            reward: cReward,
            deadlineDay: cTime,
            chainName: chain.name,
            stageNum: stage.stage,
            cargo: stage.cargo,
            label: stage.label,
            basePay: getStagePay(stage),
            isVip: isVip2
        });
    }
    
    renderContracts();
}

function renderContracts() {
    const elAct = document.getElementById('active-contracts');
    const elAv = document.getElementById('available-contracts');
    if (!elAct || !elAv) return;

    elAct.innerHTML = state.contracts.map(c => {
        let borderStyle = c.isVip ? 'border-left:4px solid var(--purple)' : 'border-left:4px solid var(--gold)';
        let vipLabel = c.isVip ? `<span style="color:var(--purple); font-weight:bold; letter-spacing:0.5px">👑 VIP PARTNER (Zvýšený zisk)</span><br>` : '';
        let title = c.chainName ? `<b style="color:var(--gold)">[ŘETĚZEC] ${c.chainName}</b><br><span style="color:var(--orange)">${c.label} (${c.cargo})</span>` : `Cíl: ${c.dest}`;
        let route = c.from ? `Trasa: ${c.from} → ${c.dest}` : `Cíl: ${c.dest}`;
        return `<div class="card" style="margin-bottom:10px; ${borderStyle}">
                    <div class="card-body">
                        ${vipLabel}
                        <h4 style="margin:0; color:var(--gold)">${title}</h4>
                        <div style="font-size:12px; margin:5px 0">${route}<br>Pokrok: ${c.progress}/${c.count} zásilek | Limit do Dne: ${c.deadlineDay} (nesplnění: −${REP_CONTRACT_FAIL} reputace)</div>
                        <div class="xp-bar-bg"><div class="xp-bar-fill" style="width:${(c.progress/c.count)*100}%; background:var(--gold)"></div></div>
                        <b style="color:white; display:block; margin-top:5px">Celková odměna: ${getContractReward(c).toLocaleString()} Kč</b>
                    </div>
                </div>`;
    }).join('') || '<div style="color:#555">Nemáš aktivní smlouvy.</div>';

    elAv.innerHTML = state.availableContracts.map((c, i) => {
        let cardStyle = c.isVip ? 'margin-bottom:10px; border-left:4px solid var(--purple); background:rgba(128,0,128,0.03)' : 'margin-bottom:10px';
        let vipLabel = c.isVip ? `<span style="color:var(--purple); font-weight:bold; letter-spacing:0.5px">👑 VIP ZAKÁZKA</span><br>` : '';
        let title = c.chainName ? `<span style="color:var(--gold)">[ŘETĚZEC] ${c.chainName}</span><br><b style="color:var(--orange)">${c.label}</b>` : `<b style="color:var(--orange)">Trasa do ${c.dest}</b>`;
        let desc = c.from ? `Trasa: ${c.from} → ${c.dest} (${c.cargo}) | ${c.count}x zásilka` : `${c.dest} (${c.count}x)`;
        return `<div class="card" style="${cardStyle}">
                    <div class="card-body">
                        <div style="display:flex; justify-content:space-between; align-items:flex-start">
                            <div>
                                ${vipLabel}
                                ${title}
                                <div style="font-size:12px; margin-top:5px; color:var(--text-muted)">${desc}</div>
                            </div>
                            <button class="btn btn-sm btn-gold" onclick="signContract(${i})">PODEPSAT</button>
                        </div>
                        <div style="font-size:12px; margin-top:5px">Odměna: ${getContractReward(c).toLocaleString()} Kč | Limit do Dne: ${c.deadlineDay} (nesplnění: −${REP_CONTRACT_FAIL} reputace)</div>
                    </div>
                </div>`;
    }).join('');
}

function signContract(idx) {
    state.contracts.push(state.availableContracts[idx]);
    state.availableContracts.splice(idx, 1);
    notify("SMLOUVA", "Smlouva podepsána!", "success"); renderContracts(); saveGame();
}

function progressContracts(dest) {
    state.contracts.forEach(c => {
        if (c.dest === dest && c.progress < c.count) {
            c.progress++;
            if (c.progress >= c.count) {
                const reward = getContractReward(c);
                addMoney(reward);
                state.stats.totalEarned += reward;
                state.stats.contractsDone = (state.stats.contractsDone || 0) + 1;
                notify("SMLOUVA SPLNĚNA", `Doručen poslední náklad pro ${c.dest}. Odměna: ${reward.toLocaleString()} Kč!`, "gold");
                pushToTicker(`<b>SMLOUVA SPLNĚNA:</b> Trasa do ${c.dest} byla dokončena.`, "gold");
                
                // Odemčení další fáze logistického řetězce
                if (c.chainName && c.stageNum < 3) {
                    const chain = SUPPLY_CHAINS.find(ch => ch.name === c.chainName);
                    if (chain) {
                        const nextStage = chain.stages.find(st => st.stage === c.stageNum + 1);
                        if (nextStage) {
                            let newCount = c.count + 2;
                            let nextReward = newCount * getStagePay(nextStage);
                            let deadline = state.day + Math.floor(newCount * 1.5) + 5;
                            
                            let newContract = {
                                id: Date.now() + Math.floor(Math.random() * 1000),
                                dest: nextStage.to,
                                from: nextStage.from,
                                count: newCount,
                                progress: 0,
                                reward: nextReward,
                                deadlineDay: deadline,
                                chainName: chain.name,
                                stageNum: nextStage.stage,
                                cargo: nextStage.cargo,
                                label: nextStage.label,
                                basePay: getStagePay(nextStage)
                            };
                            
                            state.contracts.push(newContract);
                            notify("NOVÁ FÁZE ŘETĚZCE", `Odemčena ${nextStage.label}! Smlouva byla automaticky podepsána.`, "gold");
                            pushToTicker(`<b>VÝROBNÍ ŘETĚZEC:</b> Odemčena a spuštěna ${nextStage.label}.`, "gold");
                        }
                    }
                }
            }
        }
    });
    state.contracts = state.contracts.filter(c => c.progress < c.count);
    renderContracts();
}

// FACTIONS
function renderFactions() {
    const el = document.getElementById('factions-grid'); if(!el) return;
    const partnersOpen = state.tech.includes('corp_network');
    el.innerHTML = `<p style="font-size:12px;color:var(--text-muted);margin:0">${partnersOpen ? 'Vztah roste s každou doručenou zakázkou partnera. Na burze ji poznáš podle štítku 🤝.' : '🔒 Zakázky partnerů odemkne výzkum Korporátní sítě. Za ně roste vztah a s ním bonusy.'}</p>` + Object.keys(FACTIONS_DB).map(k => {
        const f = FACTIONS_DB[k]; const rep = state.factions[k];
        const pks = f.perks.map(p => `<div class="faction-perk ${rep>=p.req?'unlocked':''}">${p.desc}<span>${rep>=p.req?'✅':'🔒'}</span></div>`).join('');
        return `<div class="faction-card"><div class="faction-header"><img src="${f.img}" class="faction-img" onerror="this.style.display='none'"><div class="faction-logo">${f.icon}</div></div><div class="faction-body"><h2 style="color:${f.color};margin:0">${f.n}</h2><p style="font-size:12px;color:var(--text-muted)">${f.desc}</p><div class="faction-rep-bar"><div class="faction-rep-fill" style="width:${(rep/1000)*100}%;background:${f.color}"></div></div><div style="font-size:12px;margin-bottom:15px">Reputace: <b>${rep} / 1000</b></div>${pks}</div></div>`;
    }).join('');
}

// MACHINES
function renderMachines() {
    const my = document.getElementById('mach-grid'); const shop = document.getElementById('mach-shop');
    if(!my || !shop) return;
    const incomes = getMachineIncomes();
    my.innerHTML = (state.machines || []).map((m, i) => {
        const sellPrice = m.c ? Math.floor(m.c * MACHINE_SELL) : 0;
        const income = isFarmServer(m) ? 'těží JirstanCoin (součet nahoře)' : isQuarryMachine(m) ? `${Math.floor(incomes[i] / GRAVEL_PRICE).toLocaleString('cs-CZ')} t štěrku denně (${kc(incomes[i])})` : incomes[i] > 0 ? `+${kc(incomes[i])}/den` : 'z akvizice';
        return `<div class="card"><div class="card-body"><h3>${m.n}</h3><div style="color:var(--green); margin-bottom:15px">Výnos: ${income}</div>` + 
        (sellPrice > 0 ? `<button class="btn btn-red btn-sm" onclick="sellMachine('${m.id}', ${sellPrice})">PRODAT STROJ (${sellPrice.toLocaleString()} Kč)</button>` : '') +
        `</div></div>`
    }).join('') || '<div style="color:#555">Zatím žádné stroje.</div>';
    const quarry = document.getElementById('quarry-summary');
    if (quarry) quarry.innerHTML = renderQuarry();
    const farm = document.getElementById('farm-summary');
    if (farm) farm.innerHTML = getFarmCount() ? `<div class="card" style="margin-bottom:20px"><div class="card-body" style="font-size:13px; line-height:1.7"><h3 style="margin-top:0">🪙 Krypto farma</h3>${renderFarmSummary()}</div></div>` : '';
    shop.innerHTML = MACHINES_DB.map((m, i) => {
        const owned = (state.machines || []).filter(x => getMachineKind(x) === m).length;
        const price = getBuyPrice(m.c);
        const gain = m.inc > 0 ? getMachineIncome(m, owned + 1) : getFarmProfit(getFarmCount() + 1) - getFarmProfit();
        const text = m.inc > 0
            ? `${owned ? `Další kus vydělá` : 'Vydělá'} +${kc(gain)}/den${owned ? ` (máš ${owned})` : ''}. Každý další stejný stroj má o ${pct(1 - MACHINE_REPEAT)} míň práce.${QUARRY_MACHINES.includes(m.id) ? ` Těží štěrk, který jde prodat nebo vozit na stavby za o ${pct(QUARRY_PAY)} víc.` : ''}`
            : gain > 0 ? `${owned ? 'Další server' : 'Server'} dnes přidá +${kc(gain)}/den po zaplacení elektřiny${owned ? ` (máš ${owned})` : ''}. Čím víc serverů, tím míň na každý.`
            : `Další server se teď nevyplatí, elektřina by stála víc, než vytěží (máš ${owned}).`;
        return `<div class="card"><img src="${m.img}" class="card-img" onerror="this.style.display='none'"><div class="card-body"><h3>${m.n}</h3><div style="font-size:12px;margin-bottom:10px">${text}</div><b style="color:var(--orange)">${price.toLocaleString()} Kč</b><button class="btn btn-orange" onclick="buyMachine(${i})">KOUPIT</button></div></div>`;
    }).join('');
}

// Dnešní provoz krypto farmy v číslech (záložka strojů a trezor ve věži)
function renderFarmSummary() {
    const count = getFarmCount(), price = getCoinPrice();
    if (!count) return '<div>Nemáš zatím žádný server. Koupíš ho v záložce strojů.</div>';
    const running = getRunningServers(), coins = getFarmCoins(running), profit = getFarmProfit();
    const usual = MARKET_DB.crypto.base, mood = price > usual * 1.15 ? 'dražší než obvykle, dobrá chvíle prodat' : price < usual * 0.85 ? 'levnější než obvykle, vyplatí se počkat' : 'kolem obvyklé ceny';
    return `<div>Běží <b>${running} z ${count}</b> serverů${running < count ? ' (zbytek stojí, nevydělal by si na elektřinu)' : ''}</div>
        <div>Za den: <b style="color:var(--cyan)">${coins.toLocaleString('cs-CZ')} JC</b> ≈ ${kc(coins * price)}, elektřina −${kc(running * FARM_POWER)}</div>
        <div>Čistý zisk: <b style="color:var(--green)">+${kc(profit)}/den</b></div>
        <div style="color:var(--text-muted)">JirstanCoin stojí ${price.toLocaleString('cs-CZ', { maximumFractionDigits: 2 })} Kč: ${mood}. Mince prodáš na burze v bance.</div>`;
}

function buyMachine(idx) {
    let m = MACHINES_DB[idx];
    const price = getBuyPrice(m.c);
    if(state.money >= price) { 
        addMoney(-price, 'asset'); 
        state.machines.push({...m, typeId: m.id, id: Date.now()}); 
        notify("NÁKUP", `Zakoupen stroj ${m.n}`, "success"); 
        renderMachines(); 
        saveGame(); 
    }
    else notify("FINANCE", "Nemáš peníze!", "warning");
}

function sellMachine(id, sellPrice) {
    askConfirm(`Opravdu chceš prodat tenhle stroj za ${kc(sellPrice)}?`, () => {
        const machineIndex = state.machines.findIndex(m => m.id == id);
        if (machineIndex > -1) {
            state.machines.splice(machineIndex, 1);
            addMoney(sellPrice, 'asset');
            notify("PRODEJ", `Položka prodána za ${sellPrice.toLocaleString()} Kč.`, "success");
            renderMachines();
            saveGame();
        }
    }, 'Prodat');
}

