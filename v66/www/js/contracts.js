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
    for (let n = 1; n < (OFFER_NEAREST[getFirmType()] || 1); n++) { const other = pickOne(dests); if (getRouteKm('Zájezd', other) < getRouteKm('Zájezd', dest)) dest = other; } // malá auta častěji blíž, jako na burze
    let count = Math.floor(Math.random() * 8) + 4;
    let reward = count * getContractBase('Zájezd', dest);
    let isVip1 = Math.random() < (state.reputation / 150);
    if (isVip1) {
        let vipMult = getVipMultiplier();
        reward = Math.floor(reward * vipMult);
    }
    // Spokojený stálý zákazník nabídne smlouvu sám, místo cizí firmy
    const friends = CUSTOMERS.filter(c => getMoodLevel(numOr(((state.customers || {})[c.id] || {}).mood, 0)) >= 2 && getCustomerTypes(c).length), friend = friends.length ? pickOne(friends) : null;
    if (friend) { dest = pickOne(friend.cities); count = 4 + Math.floor(Math.random() * 4); isVip1 = false; reward = Math.floor(count * getContractBase('Zájezd', dest) * MOOD_PAY[getMoodLevel(state.customers[friend.id].mood)]); }
    let time = state.day + getContractDays(count, 'Zájezd', dest);
    state.availableContracts.push({id: Date.now(), dest, count, progress: 0, reward, deadlineDay: time, isVip: isVip1, ...(friend ? { customerId: friend.id, cargo: pickOne(friend.cargo) } : {})});
    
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

// --- Jízdy pro smlouvy ---
// Smlouva s vypsaným nákladem počítá jen jízdy vyslané přímo pro ni, smlouva bez nákladu všechno, co do města přijede
function isContractRide(c, job) { return !c.cargo || !!job && String(job.contractId) === String(c.id); }
function getContractCars(c) { return getRides(j => j.dest === c.dest && isContractRide(c, j)); }
// Další jízda ke každé smlouvě, které ještě nějaká chybí. Auto a cenu doplní getOfferFor (freight.js).
function getContractRides() {
    return state.contracts.filter(c => CITIES[c.dest] && (c.from || 'Zájezd') !== c.dest && c.count - c.progress > getContractCars(c).length).map(c => {
        const goods = getCommonCargo(), usual = key => goods[Math.floor(rollDay(key + c.id) * goods.length)], far = CITIES[c.from] && c.from !== 'Zájezd';
        return { id: 'smlouva-' + c.id, any: true, contractId: c.id, dest: c.dest, dist: getRouteKm(c.from, c.dest), cargo: c.cargo || usual('náklad'), reqLic: null,
            ...(far ? { from: c.from, lead: { contractLead: c.id, dest: c.from, dist: getRouteKm('Zájezd', c.from), cargo: usual('cesta'), reqLic: null } } : {}) }; // naložit se jede do jiného města, cestou tam veze běžný náklad
    });
}

function getContractHead(c) {
    const who = c.customerId && CUSTOMERS.find(x => x.id === c.customerId), km = getRouteKm(c.from, c.dest) + ' km', route = c.from && c.from !== 'Zájezd' ? `${c.from} → ${c.dest}, ${km}` : who || c.chainName ? `${c.dest}, ${km}` : km;
    return `<h4>${who ? `${who.i} ${who.n}` : c.chainName || `Trasa do města ${c.dest}`}${c.isVip ? ' <i class="ct-vip">VIP partner, vyšší odměna</i>' : ''}</h4>${c.label ? `<p>${c.label}</p>` : ''}<p>${route}. ${c.cargo ? `Počítá se jen tenhle náklad: ${c.cargo.toLowerCase()}.` : 'Počítá se každý náklad, který tam přivezeš.'}</p>`;
}
function renderContracts() {
    const elAct = document.getElementById('active-contracts');
    const elAv = document.getElementById('available-contracts');
    if (!elAct || !elAv) return;

    const put = (el, html) => { if (el.dataset.html !== html) { el.dataset.html = html; el.innerHTML = html; } }, open = getContractRides();
    put(elAct, state.contracts.map(c => {
        const ride = open.find(o => String(o.contractId) === String(c.id)), road = getContractCars(c).length, can = ride && getOfferCars(ride).length;
        return `<section class="ct on">${getContractHead(c)}
            <span class="cu-bar" role="img" aria-label="Hotovo ${c.progress} z ${c.count}"><i style="width:${c.progress / c.count * 100}%"></i></span>
            <p>Hotovo ${c.progress} z ${c.count}${road ? `, na cestě ${road}` : ''}. Platí do dne ${c.deadlineDay}, potom by firma ztratila ${REP_CONTRACT_FAIL} reputace.</p>
            <div class="cu-do"><span>Po poslední jízdě navíc<strong>+${getContractReward(c).toLocaleString('cs-CZ')} Kč</strong></span>${ride ? `<button type="button" class="btn btn-gold" onclick="takeJobModal('${ride.id}')" ${can ? '' : 'disabled'}>${can ? 'Poslat auto' : 'Chybí loď nebo letadlo'}</button>` : ''}</div></section>`;
    }).join('') || '<p class="cu-none">Zatím žádná smlouva. Vyber si jednu z nabídek níž.</p>');

    put(elAv, state.availableContracts.map((c, i) => `<section class="ct">${getContractHead(c)}
            <p>${ridesText(c.count)}, platí do dne ${c.deadlineDay}.</p>
            <div class="cu-do"><span>Po poslední jízdě navíc<strong>+${getContractReward(c).toLocaleString('cs-CZ')} Kč</strong></span><button type="button" class="btn btn-dark" onclick="signContract(${i})">Podepsat</button></div></section>`).join(''));
}

function signContract(idx) {
    state.contracts.push(state.availableContracts[idx]);
    state.availableContracts.splice(idx, 1);
    notify("SMLOUVA", "Smlouva podepsána!", "success"); renderContracts(); saveGame();
}

function progressContracts(dest, job) {
    state.contracts.forEach(c => {
        if (c.dest === dest && c.progress < c.count && isContractRide(c, job)) {
            c.progress++;
            if (c.progress >= c.count) {
                const reward = getContractReward(c);
                addMoney(reward);
                state.stats.totalEarned += reward;
                state.stats.contractsDone = (state.stats.contractsDone || 0) + 1;
                if (c.customerId) moveMood(c.customerId, MOOD_MOVE.deal);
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

