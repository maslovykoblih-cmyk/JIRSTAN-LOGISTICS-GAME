// ============================================================
// POBOČKA V AMERICE
// Vlastní auta na druhém kontinentu. Ceny a kapacity jsou v balance.js.
// ============================================================

function canCrossOcean() { return (state.ships || []).length + (state.planes || []).length > 0; }

function upgradeBranch() {
    const level = getBranchLevel(), cost = getBranchCost(level);
    if (level >= BRANCH_MAX_LEVEL) return notify("POBOČKA", "Americká pobočka už má nejvyšší úroveň.", "info");
    if (!canCrossOcean()) return notify("POBOČKA", "Nejdřív potřebuješ vlastní loď nebo letadlo.", "warning");
    if (state.money < cost) return notify("FINANCE", `Na pobočku potřebuješ ${kc(cost)}.`, "warning");
    addMoney(-cost, 'asset');
    state.branches = state.branches || {};
    state.branches.usa = level + 1;
    notify("POBOČKA V AMERICE", level ? `Pobočka má úroveň ${level + 1}.` : `Otevřeno! V Americe máš místo pro ${BRANCH_TRUCKS} aut.`, "gold");
    pushToTicker(level ? `<b>AMERIKA:</b> Pobočka v New Yorku se rozrostla na úroveň ${level + 1}.` : '<b>AMERIKA:</b> Jirstan Logistics otevřel pobočku v New Yorku!', 'gold');
    genOffers(true); // ať jsou americké zakázky na burze hned
    renderOverseas(); updateUI(); saveGame();
}

// Proč auto převézt nejde. Prázdný text znamená, že jde.
function getTransferBlock(v, toUsa) {
    if (v.type !== 'solo' && v.type !== 'semi') return 'Přes oceán se vozí jen sóla a tahače.';
    if (v.moveTo) return 'Auto už je k převozu objednané.';
    if ((v.base === 'usa') === toUsa) return 'Auto už tam je.';
    if (!canCrossOcean()) return 'K převozu potřebuješ vlastní loď nebo letadlo.';
    if (v.isBroken) return 'Auto je porouchané, nejdřív ho nech opravit.';
    if (toUsa && getBranchFleet().length >= getBranchCapacity()) return 'Pobočka je plná, nejdřív ji rozšiř.';
    if (toUsa && getHomeFleetCount() <= 1) return 'Aspoň jedno auto musí zůstat v Evropě.';
    if (!toUsa && getHomeFleetCount() >= (state.garageCapacity || 5)) return 'Garáž v Evropě je plná.';
    return '';
}

function orderTransfer(vid, toUsa) {
    const v = state.vehicles.find(x => String(x.id) === String(vid));
    if (!v) return;
    const block = getTransferBlock(v, toUsa);
    if (block) return notify("PŘEVOZ", block, "warning");
    if (state.money < BRANCH_SHIPPING) return notify("FINANCE", `Převoz stojí ${kc(BRANCH_SHIPPING)}.`, "warning");
    addMoney(-BRANCH_SHIPPING);
    v.moveTo = toUsa ? 'usa' : 'home';
    if (v.job) notify("PŘEVOZ", `${v.model} nejdřív dojede rozdělané zakázky a pak se nalodí.`, "info");
    processTransfers();
    renderOverseas(); renderOverview(); updateUI(); saveGame();
}

// Objednaná auta, která už dojela své zakázky, vyplují. Volá se i každou herní hodinu.
function processTransfers() {
    (state.vehicles || []).forEach(v => {
        if (!v.moveTo || v.job || (v.queue && v.queue.length) || v.isBroken) return;
        v.base = v.moveTo;
        delete v.moveTo;
        v.loc = getHomeCity(v);
        v.handlingUntil = getGameMinute() + BRANCH_SHIPPING_DAYS * 1440;
        pushToTicker(`<b>PŘEVOZ:</b> ${v.model} vyplul ${v.base === 'usa' ? 'do Ameriky' : 'do Evropy'}, na místě bude za ${daysText(BRANCH_SHIPPING_DAYS)}.`, 'info');
    });
}

function getTransferState(v) {
    if (v.moveTo) return v.job ? 'dojíždí zakázky, pak se nalodí' : 'čeká na nalodění';
    const left = (v.handlingUntil || 0) - getGameMinute();
    if (left > 0) return `na moři, zbývá ${Math.ceil(left / 60)} h`;
    return v.job ? `na cestě do města ${v.job.dest}` : `čeká na zakázku (${v.loc})`;
}

function renderBranch() {
    const el = document.getElementById('branch-section');
    if (!el) return;
    const level = getBranchLevel(), cost = getBranchCost(level), full = level >= BRANCH_MAX_LEVEL;
    const fleet = getBranchFleet();
    const nextText = `${level ? 'Další úroveň přidá' : 'Získáš'} místo pro ${BRANCH_TRUCKS} aut, ${BRANCH_OVERSEAS} loď a ${BRANCH_OVERSEAS} letadlo navíc a ${BRANCH_OFFERS} amerických zakázek na burze. Denní provoz ${kc(BRANCH_UPKEEP)}.`;
    const button = full ? '<b style="color:var(--gold)">Nejvyšší úroveň</b>'
        : `<button class="btn btn-gold" onclick="upgradeBranch()" ${canCrossOcean() ? '' : 'disabled'}>${level ? `ROZŠÍŘIT NA ÚROVEŇ ${level + 1}` : 'OTEVŘÍT POBOČKU'} (${kc(cost)})</button>`
        + (canCrossOcean() ? '' : '<div style="color:var(--orange); font-size:12px; margin-top:8px">Nejdřív potřebuješ vlastní loď nebo letadlo.</div>');
    const ready = level ? state.vehicles.filter(v => !getTransferBlock(v, true)) : [];
    const send = !level ? '' : ready.length
        ? `<div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center; margin-top:15px">
             <select id="branch-vehicle" class="btn-dark" style="padding:9px; min-width:0; max-width:100%; flex:1 1 200px">${ready.map(v => `<option value="${v.id}">${v.model}${v.job ? ' (na cestě)' : ''}</option>`).join('')}</select>
             <button class="btn btn-blue" onclick="orderTransfer(document.getElementById('branch-vehicle').value, true)">🚢 POSLAT DO AMERIKY (${kc(BRANCH_SHIPPING)})</button>
           </div>`
        : `<div style="color:var(--text-muted); font-size:12px; margin-top:15px">${fleet.length >= getBranchCapacity() ? 'Pobočka je plná. Další auta pošleš, až ji rozšíříš.' : 'Teď nemáš žádné volné sólo ani tahač, které by se daly poslat.'}</div>`;
    el.innerHTML = `
        <h3 style="color:var(--gold); border-bottom:1px solid var(--border-light); padding-bottom:10px;">Pobočka v Americe</h3>
        <div class="card" style="border-top:3px solid var(--gold)"><div class="card-body">
            <p style="margin-top:0; font-size:14px; line-height:1.6; color:var(--text-muted)">Základna v New Yorku s vlastními auty. Trasy po Americe jsou delší a za stejnou vzdálenost se platí o ${pct(BRANCH_PAY - 1)} víc než v Evropě. Auta tu nezabírají místo v garáži v Jirstanově. Auta přes oceán doveze tvoje loď nebo letadlo za ${daysText(BRANCH_SHIPPING_DAYS)}.</p>
            ${level ? `<div style="font-size:14px; margin-bottom:10px">Úroveň <b style="color:var(--gold)">${level} / ${BRANCH_MAX_LEVEL}</b> · auta <b style="color:#fff">${fleet.length} / ${getBranchCapacity()}</b></div>` : ''}
            ${full ? '' : `<p style="font-size:13px; line-height:1.6">${nextText}</p>`}
            ${button}
            ${send}
        </div></div>
        ${fleet.length ? `<div class="grid" style="margin-top:15px">${fleet.map(v => `
            <div class="card"><div class="card-body">
                <h3 style="margin-top:0">🇺🇸 ${v.model}</h3>
                <div style="font-size:12px; color:var(--text-muted); margin-bottom:12px">${getTransferState(v)}</div>
                ${v.moveTo || v.base !== 'usa' ? '' : `<button class="btn btn-dark btn-sm" onclick="orderTransfer('${v.id}', false)">↩️ VRÁTIT DO EVROPY (${kc(BRANCH_SHIPPING)})</button>`}
            </div></div>`).join('')}</div>` : ''}`;
}
