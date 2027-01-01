function renderBank() {
    try {
        state.loans = state.loans || { overdraft: 0, dev: [], shark: null };
        updateDebtSum();
        
        // 1. Shark banner in bank tab
        const sharkBanner = document.getElementById('bank-shark-banner');
        if (sharkBanner) {
            if (state.loans && state.loans.shark && state.loans.shark.amount > 0) {
                let s = state.loans.shark;
                let amt = Math.floor(s.amount || 0);
                let days = s.daysRemaining || 0;
                sharkBanner.style.display = 'block';
                sharkBanner.innerHTML = `<div class="fi-row hot"><i class="ikona">${homeIcon('stit')}</i><span><b>Lichvář chce ${kc(amt)}</b><small>Za ${daysText(days)} si peníze vybere z účtu, a když nestačí, odveze auta za zbytek. Každý den přibude úrok ${pct(SHARK_RATE)}.</small></span>
                    <button type="button" class="btn btn-orange" onclick="repayShark()">${state.money >= amt ? `Splatit ${kc(amt)}` : 'Splatit, kolik jde'}</button><button type="button" class="btn btn-dark" onclick="openUsurerModal()">Podrobnosti</button></div>`;
            } else {
                sharkBanner.style.display = 'none';
                sharkBanner.innerHTML = '';
            }
        }
        
        // 2. Dluh, limit a důvěra banky
        renderCreditBox();
        
        // 3. Child components
        renderInsurance();
        renderTermDeposits();
        renderInvestments();
        renderIPO();
        updateFuelUI();
        updateBankThreatVisuals(); renderFinance();
    } catch(err) {
        console.error("Chyba v renderBank:", err);
    }
}

function renderInsurance() {
    const el = document.getElementById('insurance-status');
    if(!el) return;
    renderFinance();
    const buyBtn = document.getElementById('insurance-buy');
    const ins = state.insurance || {};
    if (buyBtn) buyBtn.innerText = `${ins.active ? 'Prodloužit o 7 dní' : 'Pojistit na 7 dní'} · ${kc(getInsurancePrice())}`;
    el.innerHTML = ins.active
        ? `<p><b class="ok">Auta jsou pojištěná ještě ${daysText(ins.days || 0)}.</b> Pojišťovna zaplatí ${Math.round(-INSURANCE_FX.damage * 100)} % pokut, škod a poruch na cestách.</p>`
        : `<p><b class="zle">Auta nejsou pojištěná.</b> Poruchy a pokuty platíš v plné výši. S pojištěním by ${Math.round(-INSURANCE_FX.damage * 100)} % zaplatila pojišťovna.</p>`;
}
function buyInsurance() {
    const price = getInsurancePrice();
    if (state.money >= price) {
        addMoney(-price);
        state.insurance = state.insurance || { active: false, days: 0 };
        state.insurance.active = true;
        state.insurance.days += 7;
        notify("POJIŠŤOVNA", "Flotila pojištěna na 7 dní!", "info");
        renderInsurance();
        saveGame();
    } else notify("CHYBA", "Nemáš peníze na zaplacení pojištění.", "warning");
}

function updateBankThreatVisuals() {
    let bankTabEl = document.getElementById('tab-bank');
    if (bankTabEl) {
        if (state.loans && state.loans.shark) {
            bankTabEl.classList.add('usurer-threat-active');
        } else {
            bankTabEl.classList.remove('usurer-threat-active');
        }
    }
}

function updateUI() {
    if (window.__IS_SIMULATION__) return;
    const uiMoney = document.getElementById('ui-money');
    if (uiMoney) uiMoney.innerText = Math.floor(state.money || 0).toLocaleString('cs-CZ');
    renderSeasonChip();
    renderConvoy(); renderTown(); // jen když je stránka otevřená
    if (document.getElementById('tab-tech')?.classList.contains('active') && research.map && research.money !== Math.floor(state.money)) renderTech(); // částka na mapě výzkumu sedí s horní lištou
    if (typeof salon !== 'undefined' && salon.box) renderSalon(); // na co teď peníze a garáž stačí
    if (typeof trailerYard !== 'undefined' && trailerYard.box) renderTrailerCenter();
    if(document.getElementById('bank-deposit-val')) document.getElementById('bank-deposit-val').innerText = Math.floor(state.bankDeposit || 0).toLocaleString('cs-CZ');
    let repNum = Number(state.reputation !== undefined ? state.reputation : 100);
    if (isNaN(repNum)) repNum = 100;
    let repVal = Math.round(repNum);
    if (repVal === 0) repVal = 0;
    const uiRep = document.getElementById('ui-rep');
    if (uiRep) uiRep.innerText = repVal;
    if(document.getElementById('ui-rep2')) document.getElementById('ui-rep2').innerText = repVal;
    if(document.getElementById('ui-rep-bar')) {
        let pct = Math.max(0, Math.min(100, (repVal / 150) * 100));
        document.getElementById('ui-rep-bar').style.width = `${pct}%`;
        
    }
    
    if(document.getElementById('pr-active-campaigns')) {
        const running = Object.keys(CAMPAIGNS).filter(k => CAMPAIGNS[k].daily && state.marketingCampaigns && state.marketingCampaigns[k] > 0);
        const activeHTML = running.length ? running.map(k => `<p><b>${document.getElementById('camp-' + k).textContent.split('\n')[0]}</b> běží ještě ${daysText(state.marketingCampaigns[k])}, reputace +${CAMPAIGNS[k].daily.toLocaleString('cs-CZ')} denně.</p>`).join('') : '<p>Žádná kampaň teď neběží. Reputace sama neklesá, jen za zpoždění a stížnosti.</p>';
        document.getElementById('pr-active-campaigns').innerHTML = activeHTML;
    }
    
    updateBankThreatVisuals();
    renderBalanceTexts(); renderFinance();
    
    const fuelPriceStr = Number(state.fuelPrice || 35.5).toFixed(2).replace('.', ',');
    if (document.getElementById('ui-fuel-price')) document.getElementById('ui-fuel-price').innerText = fuelPriceStr;
    if (document.getElementById('bank-fuel-price')) document.getElementById('bank-fuel-price').innerText = fuelPriceStr;
    
    const s = state.staff;
    if(document.getElementById('st-disp')) document.getElementById('st-disp').innerHTML = s.dispatcher.active ? `<span style="color:var(--green)">pracuje</span>` : '<span style="color:var(--red)">volné místo</span>';
    if(document.getElementById('st-mech')) document.getElementById('st-mech').innerHTML = s.mechanic.active ? `<span style="color:var(--green)">pracuje</span>` : '<span style="color:var(--red)">volné místo</span>';
    if(document.getElementById('st-kat')) document.getElementById('st-kat').innerHTML = s.accountant.active ? `<span style="color:var(--pink)">${s.accountant.trial ? 'na zkoušku' : 'pracuje'}</span>` : '<span style="color:var(--red)">volné místo</span>';

    const usaBtn = document.getElementById('filter-usa-btn');
    if (usaBtn) usaBtn.style.display = getBranchLevel() > 0 ? 'block' : 'none';
    const bmBtn = document.getElementById('filter-bm-btn');
    if(bmBtn) {
        if(state.tech.includes('darkweb')) bmBtn.style.display = 'block';
        else bmBtn.style.display = 'none';
    }
    
    if (typeof renderTermDeposits === 'function') renderTermDeposits();
    
    // Dluh, limit a důvěra banky na kartě půjček
    renderCreditBox();
    
    // Tlak firmy Apex: klidný řádek nahoře, u mapy je ve vlastním přehledu (now.js)
    const prBanner = document.getElementById('jirstan-pressure-banner'), press = getPressure();
    if (prBanner) {
        prBanner.style.display = press ? 'flex' : 'none';
        if (press) { document.getElementById('jirstan-pressure-desc').textContent = `${press.t}. ${press.s}`; document.getElementById('jirstan-pressure-timer').textContent = `Ještě ${press.days}`; }
    }
}

function gainDispatcherXP(amount) {
    if(!state.staff.dispatcher.active) return;
    state.staff.dispatcher.xp += amount;
    
    let reqXp = state.staff.dispatcher.level * 100;
    if(state.staff.dispatcher.xp >= reqXp) {
        state.staff.dispatcher.xp -= reqXp;
        state.staff.dispatcher.level++;
        const can = carsText(getDispatcherLimit());
        pushToTicker(`<b>PERSONÁL:</b> Dispečer je na úrovni ${state.staff.dispatcher.level} a zvládne ${can}.`, "success");
        notify("DISPEČER", `Je na úrovni ${state.staff.dispatcher.level} a zvládne ${can}.`, "success");
        updateUI();
    }
}

// Obrázek, který se nepodařilo načíst, nahradí popisek. Funguje i bez internetu.
// Obrázek, který se napoprvé nestáhl (slabý signál, vytížený server), se zkusí ještě dvakrát. Teprve pak platí náhrada.
window.addEventListener('error', e => {
    const img = e.target; if (!(img instanceof HTMLImageElement) || !/^https?:/.test(img.src)) return; const src = img.src, n = img.again && img.again.src === src ? img.again.n + 1 : 1; if (n > 2) return;
    img.again = { src, n }; e.stopImmediatePropagation(); setTimeout(() => { if (img.isConnected && img.src === src) img.src = src; }, n * 2000);
}, true);
function imgFallback(img) {
    img.onerror = null;
    const text = (img.alt || img.closest('.card')?.querySelector('h3')?.textContent || 'JIRSTAN').trim().slice(0, 28).replace(/[<>&]/g, '');
    img.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240"><rect width="400" height="240" fill="#1a1830"/><text x="200" y="128" fill="#ffa463" font-family="sans-serif" font-size="24" text-anchor="middle">${text}</text></svg>`);
}

// Dotaz přímo ve hře. Okna prohlížeče (confirm, prompt) v nainstalované aplikaci vypadají cize a někde je prohlížeč vůbec neukáže.
function askPlayer({ title = '', text = '', yes = 'Ano', no = 'Zrušit', value }, then) {
    const box = document.createElement('dialog');
    box.className = 'ask';
    box.innerHTML = `<form method="dialog"><h2></h2><p></p>${value === undefined ? '' : '<input type="number" inputmode="numeric" min="1" step="1">'}<div><button class="btn btn-green" value="ano"></button>${no ? '<button class="btn btn-dark" value="ne" type="button"></button>' : ''}</div></form>`;
    const [h, p, input, ok, cancel] = ['h2', 'p', 'input', '[value=ano]', '[value=ne]'].map(s => box.querySelector(s));
    h.textContent = title;
    h.hidden = !title;
    p.textContent = text;
    p.hidden = !text;
    ok.textContent = yes;
    if (cancel) { cancel.textContent = no; cancel.onclick = () => box.close(); }
    if (input) input.value = value;
    box.onclose = () => { box.remove(); if (box.returnValue === 'ano' && then) then(input ? parseInt(input.value, 10) : true); };
    document.body.appendChild(box);
    box.showModal();
    if (input) input.select();
}
function askConfirm(text, then, yes = 'Ano') { askPlayer({ text, yes }, then); }

function depositMoney(amount) {
    state.bankDeposit = state.bankDeposit || 0;
    if (amount === undefined || amount === null) {
        return askPlayer({ title: 'Vklad na spořicí účet', text: `Kolik korun chceš uložit? K dispozici máš ${kc(Math.floor(state.money))}.`, yes: 'Vložit', value: Math.max(1, Math.min(100000, Math.floor(state.money))) }, n => depositMoney(n));
    }
    if (isNaN(amount) || amount <= 0) {
        notify("CHYBA", "Zadej platnou kladnou částku k uložení.", "warning");
        return;
    }
    if (state.money < amount) {
        notify("NEDOSTATEK PENĚZ", "Nemáš dostatek volné hotovosti na účtu.", "danger");
        return;
    }
    state.money -= amount;
    state.bankDeposit += amount;
    notify("SPOŘICÍ ÚČET", `Vloženo ${amount.toLocaleString('cs-CZ')} Kč na spořicí účet (úrok ${pct(getSavingsRate())} denně z vlastních peněz).`, "success");
    pushToTicker(`<b>SPOŘICÍ ÚČET:</b> Vložen vklad +${amount.toLocaleString('cs-CZ')} Kč.`, "success");
    updateUI();
    renderBank();
    saveGame();
}

function withdrawMoney(amount) {
    state.bankDeposit = state.bankDeposit || 0;
    if (state.bankDeposit <= 0) {
        notify("SPOŘICÍ ÚČET", "Na spořicím účtu nemáš žádné uložené prostředky.", "warning");
        return;
    }
    if (amount === 'all') {
        amount = state.bankDeposit;
    } else if (amount === undefined || amount === null) {
        return askPlayer({ title: 'Výběr ze spořicího účtu', text: `Kolik korun chceš vybrat? Na účtu máš ${kc(Math.floor(state.bankDeposit))}.`, yes: 'Vybrat', value: Math.floor(state.bankDeposit) }, n => withdrawMoney(n));
    }
    if (isNaN(amount) || amount <= 0) {
        notify("CHYBA", "Zadej platnou kladnou částku k výběru.", "warning");
        return;
    }
    if (amount > state.bankDeposit) {
        amount = state.bankDeposit;
    }
    state.bankDeposit -= amount;
    state.money += amount;
    notify("SPOŘICÍ ÚČET", `Vybráno ${amount.toLocaleString('cs-CZ')} Kč ze spořicího účtu do hotovosti.`, "info");
    pushToTicker(`<b>SPOŘICÍ ÚČET:</b> Vybráno ${amount.toLocaleString('cs-CZ')} Kč.`, "info");
    updateUI();
    renderBank();
    saveGame();
}

function createTermDeposit() {
    let amount = parseInt(document.getElementById('term-amount').value);
    let days = parseInt(document.getElementById('term-days').value);
    
    if(isNaN(amount) || amount <= 0 || amount > state.money) {
        notify("CHYBA", "Neplatná částka nebo nedostatek hotovosti pro vklad.", "danger");
        return;
    }
    
    let rate = getTermRate(days);
    addMoney(-amount, 'bank');
    
    state.termDeposits.push({ 
        id: Math.random().toString(36).substr(2, 5),
        amount: amount, 
        daysLeft: days, 
        rate: rate, 
        initialAmount: amount 
    });
    
    pushToTicker(`<b>BANKA:</b> Hotovost ${amount.toLocaleString('cs-CZ')} Kč uzamčena na ${days} dní.`, "success");
    renderTermDeposits();
    saveGame();
}

function renderTermDeposits() {
    const list = document.getElementById('term-list');
    if(!list) return;
    renderFinance();
    if(!state.termDeposits || state.termDeposits.length === 0) {
        list.innerHTML = '';
        return;
    }
    list.innerHTML = state.termDeposits.map(d => `<div class="fi-row vklad"><span><b>Vklad ${kc(d.initialAmount)}</b><small>Za ${daysText(d.daysLeft)} se vrátí ${kc(getTermDepositPayout(d))}</small></span></div>`).join('');
}

function renderStats() {
    if(!document.getElementById('stat-total-earned')) return;
    document.getElementById('stat-total-earned').innerText = Math.floor(state.stats.totalEarned).toLocaleString('cs-CZ') + ' Kč';
    document.getElementById('stat-deliveries').innerText = state.stats.deliveries;
    document.getElementById('stat-distance').innerText = Math.floor(state.stats.distance) + ' km';
    document.getElementById('stat-fuel-used').innerText = Math.floor(state.stats.fuelUsed) + ' l';
    document.getElementById('stat-events').innerText = state.stats.events;
    document.getElementById('stat-trainings').innerText = state.stats.trainings;
    document.getElementById('stat-contracts-done').innerText = state.stats.contractsDone;
    document.getElementById('stat-max-money').innerText = Math.floor(state.stats.maxMoney).toLocaleString('cs-CZ') + ' Kč';
    drawFinanceChart(); renderWeekNow();
}

// Řádky a okna kanceláře jsou v lide.js
function hireStaff(role) { if (role === 'accountant') return hireSimona(); const sDef = STAFF_DEFS[role], lock = role === 'dispatcher' && getDispatcherLock(); if (lock) return notify('DISPEČER', lock, 'info'); if (state.money >= sDef.cost) { addMoney(-sDef.cost); state.staff[role].active = true; state.staff[role].days = 7; notify("KANCELÁŘ", `${OFFICE_TEAM[role].n} nastoupil. První týden je v ceně, potom bere ${kc(OFFICE_WAGE[role])} týdně s ostatními výplatami.`, "success"); renderStaffHire(); saveGame(); } else notify("CHYBA", "Nedostatek peněz", "warning"); }
function extendStaff(role, days, cost) { if (state.money >= cost) { addMoney(-cost); state.staff[role].days += days; notify("KANCELÁŘ", `${OFFICE_TEAM[role].n}: smlouva prodloužená o ${daysText(days)}.`, "success"); renderStaffHire(); saveGame(); } else notify("CHYBA", "Nemáš peníze na prodloužení!", "warning"); }
function learnStaffSkill(role, skillId, cost) { if (state.money >= cost) { addMoney(-cost); state.stats.totalSpent += cost; state.staff[role].skills[skillId] = true; notify("KANCELÁŘ", `${OFFICE_TEAM[role].n} se naučí: ${STAFF_DEFS[role].skills.find(s => s.id === skillId).n}.`, "pink"); renderStaffHire(); saveGame(); } else notify("CHYBA", "Nemáš dost peněz!", "warning"); }
// Audit najde jednou denně malou část vlastní hotovosti (půjčené peníze se nepočítají), nejvýš do stropu za úroveň účetní
function getAuditCap() {
    const a = state.staff.accountant;
    return AUDIT_CAP * (a.level || 1) * (1 + getGlobalFx().audit);
}
function getAuditFind() {
    updateDebtSum();
    const own = Math.max(0, state.money - (state.debt || 0));
    const share = (AUDIT_RATE + (state.staff.accountant.level || 1) * AUDIT_LEVEL_RATE) * (1 + getGlobalFx().audit);
    return Math.min(Math.floor(own * share), getAuditCap());
}
function runAudit() { if (!state.staff.accountant.active) return; const now = state.day * 1440 + state.hour * 60 + state.minute; if (now - (state.staff.accountant.lastAudit || 0) < 1440) { notify("AUDIT", "Audit lze provést 1x denně.", "warning"); return; } if (state.money <= 0) { notify("AUDIT", "Účet je v mínusu, není co auditovat.", "warning"); return; } let bonus = getAuditFind(); addMoney(bonus); state.stats.totalEarned += bonus; state.staff.accountant.lastAudit = now; notify("AUDIT", `Simona našla ${kc(bonus)}.`, "gold"); gainStaffXP('accountant', 10); renderStaffHire(); }
// Čokoláda pro Simonu zlepší náladu celého týmu ve věži
const CHOCOLATE_MOOD = 5;
function buyChocolate() {
    if (state.money < 5000) return notify("FINANCE", "Nemáš peníze!", "warning");
    addMoney(-5000);
    state.tower.happiness = Math.min(100, numOr(state.tower.happiness, 80) + CHOCOLATE_MOOD);
    notify("SIMONA", `Simona dostala čokoládu, spokojenost týmu věže +${CHOCOLATE_MOOD} %.`, "pink");
    saveGame();
}

