// ============================================================
// TĚŽBA → SKLÁDKA → SKLÁPĚČE
// Rypadla a drtič plní skládku štěrkem. Stavební zakázka naložená z vlastní skládky platí líp.
// Sazby a kapacity jsou v balance.js.
// ============================================================

function isQuarryMachine(m) { const k = getMachineKind(m); return !!k && QUARRY_MACHINES.includes(k.id); }
function hasQuarry() { return (state.machines || []).some(isQuarryMachine); }

// Tuny za den odpovídají výnosu strojů, takže prodaný štěrk vynese přesně tolik, kolik je u stroje napsáno
function getQuarryTons() {
    const incomes = getMachineIncomes();
    return (state.machines || []).reduce((sum, m, i) => sum + (isQuarryMachine(m) ? incomes[i] : 0), 0) / GRAVEL_PRICE;
}
function getGravel() { return numOr(state.warehouse && state.warehouse.stock && state.warehouse.stock.gravel, 0); }
function getGravelCapacity() { return GRAVEL_YARD * (state.warehouse.level || 1); }
function isGravelStored() { return !state.quarry || state.quarry.store !== false; }

// --- Nakládka ---
function isTipper(v) {
    if (v.type === 'solo') return true;
    return v.type === 'semi' && !!v.trailer && v.trailer.n === TRAILERS_DB.find(t => t.id === 'sklopka').n;
}
function isSiteJob(job) { return !!job && !job.region && job.reqLic === 'sypky' && QUARRY_CARGO.some(c => (job.cargo || '').includes(c)); }
// Naloží vůz tuhle zakázku z vlastní skládky? Rozjetá zakázka už se nepřekládá.
function canLoadGravel(v, job) {
    return isSiteJob(job) && !job.deadline && isTipper(v) && getGravel() >= GRAVEL_LOAD[v.type];
}
// Volá se jednou, když se vůz se zakázkou rozjede
function loadGravel(v) {
    if (!canLoadGravel(v, v.job)) return;
    const tons = GRAVEL_LOAD[v.type];
    state.warehouse.stock.gravel = getGravel() - tons;
    v.job.ownLoad = tons;
    SysLog('SKLAD', `🪨 ${v.model} naložil ${cs(tons)} t štěrku z vlastní skládky (+${pct(QUARRY_PAY)} k odměně).`);
}

// --- Denní těžba. Co se na skládku nevejde, prodá se hned. ---
function runQuarry() {
    const tons = getQuarryTons();
    if (tons <= 0) return 0;
    const kept = isGravelStored() ? Math.max(0, Math.min(Math.floor(tons), getGravelCapacity() - getGravel())) : 0;
    state.warehouse.stock.gravel = getGravel() + kept;
    if (kept > 0) pushToTicker(`<b>TĚŽBA:</b> Na skládku přibylo ${kept.toLocaleString('cs-CZ')} t štěrku.`, 'info');
    return Math.round((tons - kept) * GRAVEL_PRICE);
}

function toggleGravelStore() {
    state.quarry = { ...state.quarry, store: !isGravelStored() };
    notify("TĚŽBA", isGravelStored() ? "Štěrk se ukládá na skládku pro tvoje sklápěče." : "Štěrk se prodává rovnou z lomu.", "info");
    renderMachines(); renderWarehouse(); saveGame();
}

function sellGravel() {
    const tons = getGravel(), money = tons * GRAVEL_PRICE;
    if (tons <= 0) return notify("SKLÁDKA", "Na skládce nic není.", "warning");
    state.warehouse.stock.gravel = 0;
    addMoney(money);
    state.stats.totalEarned += money;
    notify("SKLÁDKA", `Prodáno ${tons.toLocaleString('cs-CZ')} t štěrku za ${kc(money)}.`, "success");
    renderMachines(); renderWarehouse(); updateUI(); saveGame();
}

// --- Texty pro hráče ---
function getQuarryHint() {
    const lic = state.drivers.some(d => (d.lic || []).includes('sypky')), tipper = state.vehicles.some(v => !isBranchVehicle(v) && isTipper(v));
    if (lic && tipper) return `Stavební zakázky z vlastní skládky platí o ${pct(QUARRY_PAY)} víc. Sólo naloží ${GRAVEL_LOAD.solo} t, tahač se sklopkou ${GRAVEL_LOAD.semi} t.`;
    const chybi = [tipper ? '' : 'sólo nebo tahač s návěsem SKLOPKA', lic ? '' : 'řidič s licencí SYPKÉ'].filter(Boolean).join(' a ');
    return `Aby stavební zakázky z vlastní skládky platily o ${pct(QUARRY_PAY)} víc, chybí ti ještě ${chybi}.`;
}

function renderQuarry() {
    if (!hasQuarry() && getGravel() <= 0) return '';
    const tons = getGravel(), cap = getGravelCapacity(), perDay = Math.floor(getQuarryTons());
    return `<div class="card" style="margin-bottom:20px"><div class="card-body" style="font-size:13px; line-height:1.7">
        <h3 style="margin-top:0">🪨 Skládka štěrku</h3>
        <div>Na skládce: <b>${tons.toLocaleString('cs-CZ')} / ${cap.toLocaleString('cs-CZ')} t</b>${perDay ? `, denně vytěžíš ${perDay.toLocaleString('cs-CZ')} t` : ''}</div>
        <div class="progress-track" style="height:8px; margin:8px 0"><div style="width:${Math.min(100, tons / cap * 100)}%; height:100%; border-radius:4px; background:var(--orange)"></div></div>
        <div>${isGravelStored() ? `Štěrk se ukládá. Co se nevejde, prodá se hned za ${kc(GRAVEL_PRICE)}/t.` : `Štěrk se prodává rovnou za ${kc(GRAVEL_PRICE)}/t.`}</div>
        <div style="color:var(--text-muted)">${getQuarryHint()}</div>
        <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:12px">
            <button class="btn btn-sm btn-dark" onclick="toggleGravelStore()">${isGravelStored() ? 'PRODÁVAT ROVNOU' : 'UKLÁDAT NA SKLÁDKU'}</button>
            <button class="btn btn-sm btn-green" onclick="sellGravel()" ${tons > 0 ? '' : 'disabled'}>PRODAT SKLÁDKU (${kc(tons * GRAVEL_PRICE)})</button>
        </div>
    </div></div>`;
}

// Řádek u zakázky na burze
function renderSiteTag(o) {
    if (!isSiteJob(o) || !hasQuarry() && getGravel() <= 0) return '';
    const need = GRAVEL_LOAD[o.type] || 0, ok = getGravel() >= need;
    return `<span style="display:block; font-size:12px; color:${ok ? 'var(--green)' : 'var(--text-muted)'}">🪨 ${ok ? `Z vlastní skládky +${pct(QUARRY_PAY)} (${cs(need)} t${o.type === 'semi' ? ', návěs SKLOPKA' : ''})` : `Na vlastní štěrk chybí ${cs(need - getGravel())} t`}</span>`;
}
