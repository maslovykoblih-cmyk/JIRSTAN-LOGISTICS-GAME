// ============================================================
// SOUPEŘI: PODÍLY, PŘEVZETÍ A PROTIÚTOK
// Co která firma vlastní, je v COMPETITORS_DB (core.js). Sazby jsou v balance.js.
// ============================================================

function getRivalDb(id) { return COMPETITORS_DB.find(x => x.id === id); }
function getRival(id) { return state.competitors[id]; }
function getRivalShare(id) { return numOr(getRival(id) && getRival(id).share, 0); }
function getActiveRivals() { return COMPETITORS_DB.filter(d => getRival(d.id) && !getRival(d.id).boughtOut).map(d => d.id); }

// --- Hodnota firmy: auta, trasy a dluh ---
function getRivalFleetValue(id) {
    return getRivalDb(id).fleet.reduce((sum, f) => sum + f.n * (getMachineSpec({ model: f.m }).price || 0), 0) * RIVAL_USED;
}
// Denní zisk z tras. Po převzetí se zastaví na tom, co firma vydělávala v ten den.
function getRivalRoutes(id) {
    const c = getRival(id), db = getRivalDb(id);
    return c.boughtOut ? numOr(c.routes, 0) : Math.round(db.routes * c.power / db.power);
}
function getRivalValue(id) {
    const routes = getRivalRoutes(id) * RIVAL_ROUTE_DAYS;
    if (getRival(id).boughtOut) return routes; // auta a dluh už jsou tvoje
    return Math.max(1000000, Math.round(getRivalFleetValue(id) + routes - getRivalDb(id).debt));
}

// Cena n procent. Čím větší podíl už máš, tím dráž ostatní prodávají.
function getSharePrice(id, n) {
    const one = getRivalValue(id) / 100, share = getRivalShare(id);
    let sum = 0;
    for (let i = 0; i < n; i++) sum += one * (1 + Math.min(RIVAL_PREMIUM_MAX, (share + i) / 100));
    return Math.ceil(sum);
}
function getShareSale(id) { return Math.floor(getRivalValue(id) / 100 * getRivalShare(id) * (1 - RIVAL_SPREAD)); }
// Kolik procent ještě dnes jde koupit
function getRivalFloat(id) {
    const c = getRival(id);
    return Math.max(0, Math.min(100 - getRivalShare(id), RIVAL_FLOAT - (c.floatDay === state.day ? numOr(c.floatUsed, 0) : 0)));
}
// Hodnota drženích podílů ve firmách, které ještě nejsou tvoje
function getSharesValue() { return getActiveRivals().reduce((sum, id) => sum + getShareSale(id), 0); }

function getRivalMachine(id) { return (state.machines || []).find(m => m.id === 'comp_' + id); }
function canBuyShares(id) { return !getRival(id).boughtOut || !!(getRival(id).routes && getRivalMachine(id)); }

function getRivalGains(id) {
    const db = getRivalDb(id);
    return `${db.fleet.map(f => `${f.n}× ${f.m}`).join(', ')}, trasy s výdělkem ${kc(getRivalRoutes(id) * RIVAL_CONTROL / 100)} denně a dluh ${kc(db.debt)}`;
}

// --- Nákup a prodej podílu ---
function buyShares(id, n, agreed) {
    const c = getRival(id), db = getRivalDb(id);
    n = Math.floor(n);
    if (!c || n < 1 || !canBuyShares(id)) return;
    if (n > getRivalFloat(id)) return notify("BURZA", `Dnes už je na prodej jen ${getRivalFloat(id)} % firmy ${db.n}. Další akcie se objeví zítra.`, "warning");
    const price = getSharePrice(id, n), takes = !c.boughtOut && getRivalShare(id) + n >= RIVAL_CONTROL;
    if (state.money < price) return notify("FINANCE", `Na ${n} % firmy ${db.n} potřebuješ ${kc(price)}.`, "warning");
    if (takes && !agreed) return askConfirm(`Tímhle nákupem firmu ${db.n} převezmeš. Dostaneš ${getRivalGains(id)}, který se splácí ${daysText(RIVAL_DEBT_DAYS)}. Koupit za ${kc(price)}?`, () => buyShares(id, n, true), 'Převzít firmu');
    addMoney(-price, 'bank');
    state.stats.totalSpent = numOr(state.stats.totalSpent, 0) + price;
    c.floatUsed = (c.floatDay === state.day ? numOr(c.floatUsed, 0) : 0) + n;
    c.floatDay = state.day;
    c.share = Math.min(100, getRivalShare(id) + n);
    if (takes) takeOverRival(id);
    else {
        if (c.boughtOut) updateRivalMachine(id);
        notify("BURZA", `Koupeno ${n} % firmy ${db.n} za ${kc(price)}. Teď máš ${c.share} %.`, "success");
    }
    renderCompetition(); renderMachines(); updateUI(); saveGame();
}

function sellShares(id, agreed) {
    const c = getRival(id), db = getRivalDb(id), share = getRivalShare(id), price = getShareSale(id);
    if (!share || c.boughtOut) return;
    if (!agreed) return askConfirm(`Prodat celý podíl ${share} % ve firmě ${db.n} za ${kc(price)}?`, () => sellShares(id, true), 'Prodat podíl');
    c.share = 0;
    addMoney(price, 'bank');
    notify("BURZA", `Podíl ${share} % ve firmě ${db.n} prodán za ${kc(price)}.`, "success");
    renderCompetition(); updateUI(); saveGame();
}

// --- Převzetí ---
function updateRivalMachine(id) {
    const m = getRivalMachine(id), share = getRivalShare(id) / 100;
    if (!m) return;
    m.inc = Math.round(getRivalRoutes(id) * share);
    m.c = Math.round(getRivalValue(id) * share);
}

function takeOverRival(id) {
    const c = getRival(id), db = getRivalDb(id);
    c.routes = getRivalRoutes(id);
    c.boughtOut = true;
    let nextId = Math.max(Date.now(), ...[...state.vehicles, ...state.drivers, ...state.trailers, ...state.ships, ...state.planes].map(x => Number(x.id) || 0));
    const pick = list => list[Math.floor(Math.random() * list.length)], trucks = [];
    state.rivalDocks = state.rivalDocks || { ship: 0, plane: 0 };
    db.fleet.forEach(f => {
        const spec = getMachineSpec({ model: f.m });
        for (let i = 0; i < f.n; i++) {
            const base = { model: spec.model, spd: spec.spd, job: null, queue: [], progress: 0, cond: 75, wear: 25, cleanliness: 80, fuel: 80 };
            if (spec.cat === 'ship' || spec.cat === 'plane') {
                state[spec.cat + 's'].push({ ...spec, ...base, type: spec.cat, id: ++nextId });
                state.rivalDocks[spec.cat]++; // loď i letadlo přijde se svým kotvištěm
                continue;
            }
            const who = createDriver(), driver = { id: ++nextId, name: who.name, gender: who.gender, img: who.img, fav: who.fav, level: 5, xp: 0, req: 500, skills: { spd: 0 }, energy: 100, morale: 80, tacho: 0, restUntil: 0, lic: [...db.lic], bio: `${bySex(who, 'Přišel', 'Přišla')} z firmy ${db.n}.`, trait: 'normal', deliveries: 0 };
            const v = { ...base, id: ++nextId, type: spec.cat, driverId: driver.id, loc: db.home, upgrades: [], trailer: null, buyPrice: Math.round(spec.price * RIVAL_USED) };
            if (f.t) {
                v.trailer = { ...TRAILERS_DB.find(t => t.id === f.t), id: ++nextId };
                state.trailers.push(v.trailer);
            }
            state.drivers.push(driver);
            state.vehicles.push(v);
            trucks.push(v);
        }
    });
    state.garageCapacity = numOr(state.garageCapacity, 5) + trucks.length;
    state.rivalGarage = numOr(state.rivalGarage, 0) + trucks.length; // převzatá stání nezdražují přikoupená
    // Dluh se splácí jako rozvojový úvěr, ručí za něj nejdražší převzaté auto
    const pledge = [...trucks].sort((a, b) => b.buyPrice - a.buyPrice)[0];
    state.loans = state.loans || { overdraft: 0, dev: [], shark: null };
    state.loans.dev = state.loans.dev || [];
    state.loans.dev.push({ id: ++nextId, amount: db.debt, initialAmount: db.debt, collateralVehicleId: pledge.id, collateralVehicleModel: `${pledge.model} (${db.n})`, daysRemaining: RIVAL_DEBT_DAYS, dailyRepayment: Math.floor(db.debt / RIVAL_DEBT_DAYS) });
    updateDebtSum();
    state.machines.push({ id: 'comp_' + id, n: 'Trasy po firmě ' + db.n, c: 0, inc: 0, img: '' });
    updateRivalMachine(id);
    // Kdo skupoval tebe a sám padl, vrátí i tvoje akcie
    if (state.raid && state.raid.by === id) {
        state.ipo.sharesOwned = Math.min(100, state.ipo.sharesOwned + state.raid.share);
        endRaid();
        notify("PROTIÚTOK", `${db.n} držel část tvé firmy. Akcie jsou zpátky u tebe.`, "gold");
    }
    if (id === 'jirstan' && state.jirstanPressure && state.jirstanPressure.eventType) state.jirstanPressure.daysLeft = 1; // nátlak skončí dnešním dnem
    notify("PŘEVZETÍ DOKONČENO", `${db.n} patří tobě: ${getRivalGains(id)}.`, "gold");
    pushToTicker(`<b>BURZA:</b> Jirstan Logistics převzal firmu ${db.n}!`, "gold");
    SysLog('BURZA', `🏆 Převzetí ${db.n}: ${trucks.length} aut, dluh ${kc(db.debt)}.`);
    checkAchievements();
    renderFleet(); renderOverview();
}

// --- Soupeři hrají také ---
// Jednou za pár hodin někdo sebere zakázku z burzy, pokud jich tam pořád dost zbude
function rivalsHourly() {
    const rivals = getActiveRivals();
    if (state.hour % RIVAL_JOB_HOURS || !rivals.length || state.offers.length <= RIVAL_JOB_KEEP) return;
    if (Math.random() > rivals.length / COMPETITORS_DB.length) return;
    const o = state.offers.splice(Math.floor(Math.random() * state.offers.length), 1)[0];
    const db = getRivalDb(rivals[Math.floor(Math.random() * rivals.length)]);
    pushToTicker(`<b>${db.n}:</b> Vzal z burzy zakázku do města ${o.dest} za ${kc(o.pay)}.`, 'info');
    if (document.getElementById('tab-auction')?.classList.contains('active')) renderAuction();
}

function rivalsDaily() {
    let dividends = 0;
    getActiveRivals().forEach(id => {
        const c = getRival(id);
        c.power = Math.min(getRivalDb(id).power * RIVAL_MAX, c.power * (1 + RIVAL_GROWTH));
        dividends += getRivalDividend(id);
    });
    dividends = Math.floor(dividends);
    if (dividends > 0) {
        addMoney(dividends);
        state.stats.totalEarned += dividends;
        pushToTicker(`<b>DIVIDENDY:</b> Podíly u soupeřů vynesly +${kc(dividends)}.`, 'success');
    }
    raidDaily();
    if (document.getElementById('tab-competition')?.classList.contains('active')) renderCompetition();
}
function getRivalDividend(id) { return getRivalRoutes(id) * getRivalShare(id) / 100 * RIVAL_DIVIDEND; }

// --- Soupeř skupuje tvoje akcie ---
// Hrozí jen firmě na burze, ve které držíš míň než polovinu. Od poloviny už nikdo nadpoloviční podíl nesežene.
function canBeRaided() { return !!(state.ipo && state.ipo.active) && 100 - state.ipo.sharesOwned >= RIVAL_CONTROL; }
function endRaid() { state.raid = null; state.raidPause = state.day + RAID_PAUSE; }

function raidDaily() {
    const raid = state.raid;
    if (raid && (!canBeRaided() || !getActiveRivals().includes(raid.by))) {
        const db = getRivalDb(raid.by);
        endRaid();
        notify("OBRANA USPĚLA", `${db.n} už nemůže získat většinu a tvoje akcie rozprodal.`, "success");
        renderIPO();
        return;
    }
    if (!raid) {
        if (!canBeRaided() || state.day < numOr(state.raidPause, 0) || Math.random() >= RAID_CHANCE) return;
        const rivals = getActiveRivals().sort((a, b) => getRivalValue(b) - getRivalValue(a));
        if (!rivals.length) return;
        state.raid = { by: rivals[0], share: 0 };
    }
    const r = state.raid, db = getRivalDb(r.by);
    r.share = Math.min(100 - state.ipo.sharesOwned, r.share + RAID_STEP);
    if (r.share >= RIVAL_CONTROL) return raidWin();
    const days = Math.ceil((RIVAL_CONTROL - r.share) / RAID_STEP);
    notify("SKUPUJÍ TVOJI FIRMU", `${db.n} drží ${r.share} % tvých akcií, většinu bude mít za ${daysText(days)}. Braň se v záložce Konkurence.`, "danger");
    pushToTicker(`<b>BURZA:</b> ${db.n} skupuje akcie Jirstan Logistics, drží už ${r.share} %.`, "danger");
    renderIPO();
}

// Soupeř získal většinu: vybere část hotovosti a aut a podíl zase rozprodá. Poslední auto a auta v zástavě nechá být.
function raidWin() {
    const db = getRivalDb(state.raid.by), cash = Math.floor(Math.max(0, state.money) * RAID_CASH);
    const free = state.vehicles.filter(v => !((state.loans && state.loans.dev) || []).some(l => String(l.collateralVehicleId) === String(v.id)));
    const count = Math.min(Math.floor(state.vehicles.length * RAID_FLEET), free.length, state.vehicles.length - 1);
    const home = state.vehicles.filter(v => !isBranchVehicle(v)).length;
    const taken = [];
    free.sort(() => Math.random() - 0.5).forEach(v => {
        if (taken.length >= count) return;
        if (!isBranchVehicle(v) && home - taken.filter(x => !isBranchVehicle(x)).length <= 1) return; // doma musí zůstat aspoň jedno
        taken.push(v);
    });
    const ids = taken.map(v => String(v.id));
    state.vehicles = state.vehicles.filter(v => !ids.includes(String(v.id)));
    if (cash > 0) addMoney(-cash, 'bank');
    endRaid();
    notify("NEPŘÁTELSKÉ PŘEVZETÍ", `${db.n} získal většinu tvých akcií. Vybral ${kc(cash)} a odvezl ${taken.length} aut, pak podíl rozprodal. Drž aspoň polovinu firmy a znovu se to nestane.`, "danger");
    pushToTicker(`<b>BURZA:</b> ${db.n} na chvíli ovládl Jirstan Logistics a odnesl si ${kc(cash)}.`, "danger");
    SysLog('BURZA', `🚨 Převzetí firmou ${db.n}: −${kc(cash)}, −${taken.length} aut.`);
    renderFleet(); renderOverview(); renderIPO(); renderCompetition();
}

function getRaidPrice() { return state.raid ? Math.ceil(getBuybackPrice() * state.raid.share * (1 + RAID_PREMIUM)) : 0; }
function buyOutRaid() {
    if (!state.raid) return;
    const price = getRaidPrice(), share = state.raid.share, db = getRivalDb(state.raid.by);
    if (state.money < price) return notify("FINANCE", `${db.n} chce za svůj podíl ${kc(price)}.`, "warning");
    addMoney(-price, 'bank');
    state.ipo.sharesOwned = Math.min(100, state.ipo.sharesOwned + share);
    if (typeof state.ipo.lastWealth === 'number') state.ipo.lastWealth -= price; // odkup akcií není ztráta
    endRaid();
    notify("OBRANA USPĚLA", `Vykoupil jsi ${share} % vlastní firmy od ${db.n}. Teď držíš ${state.ipo.sharesOwned.toFixed(0)} %.`, "success");
    renderIPO(); renderCompetition(); updateUI(); saveGame();
}

// --- Texty a tlačítka ---
// short = úzký sloupec v bance: jen varování a odkaz na obranu v záložce Konkurence
function renderRaidInfo(short) {
    if (!canBeRaided()) return '';
    if (short) {
        const r = state.raid, days = r && Math.ceil((RIVAL_CONTROL - r.share) / RAID_STEP);
        return `<div style="margin-top:15px; font-size:12px; line-height:1.6; color:${r ? 'var(--red)' : 'var(--text-muted)'}">${r
            ? `🚨 <b>${getRivalDb(r.by).n}</b> skupuje tvoji firmu. Drží ${r.share} %, většinu bude mít za ${daysText(days)}.`
            : `Držíš méně než polovinu firmy, soupeř ji může převzít.`}</div>
            <button class="btn btn-sm ${r ? 'btn-red' : 'btn-dark'}" style="margin-top:8px" onclick="switchTab('competition', null)">OBRANA</button>`;
    }
    const need = Math.ceil(100 - RIVAL_CONTROL + 1 - state.ipo.sharesOwned), r = state.raid;
    const back = `<button class="btn btn-sm btn-blue" onclick="buyBackShares(${need})">DOKOUPIT ${need} % (${kc(getBuybackPrice() * need)})</button>`;
    if (!r) return `<div class="card" style="border-left:4px solid var(--orange); margin-top:15px"><div class="card-body" style="font-size:13px; line-height:1.6">
        <b>Tvoji firmu může někdo převzít.</b> Držíš ${state.ipo.sharesOwned.toFixed(0)} %, soupeř potřebuje ${RIVAL_CONTROL} %. Od ${100 - RIVAL_CONTROL + 1} % ve tvých rukou nemá šanci.
        <div style="margin-top:10px">${back}</div></div></div>`;
    const db = getRivalDb(r.by), days = Math.ceil((RIVAL_CONTROL - r.share) / RAID_STEP);
    return `<div class="card" style="border-left:4px solid var(--red); margin-top:15px"><div class="card-body" style="font-size:13px; line-height:1.6">
        <h3 style="margin-top:0; color:var(--red)">🚨 ${db.n} skupuje tvoji firmu</h3>
        <div>Drží <b>${r.share} %</b>, většinu bude mít za <b>${daysText(days)}</b>. Pak vybere ${pct(RAID_CASH)} hotovosti a odveze čtvrtinu aut.</div>
        <div class="progress-track" style="height:8px; margin:8px 0"><div style="width:${Math.min(100, r.share / RIVAL_CONTROL * 100)}%; height:100%; border-radius:4px; background:var(--red)"></div></div>
        <div style="color:var(--text-muted)">Obrana: dokup akcie do poloviny, vykup jeho podíl, nebo ho převezmi dřív ty.</div>
        <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:10px">${back}
            <button class="btn btn-sm btn-gold" onclick="buyOutRaid()">VYKOUPIT JEHO PODÍL (${kc(getRaidPrice())})</button></div>
    </div></div>`;
}

// Podíl v jedné firmě: společný kus pro kartu soupeře i pro velký panel
function renderShares(id) {
    const c = getRival(id), share = getRivalShare(id), left = getRivalFloat(id);
    const bar = `<div style="display:flex; justify-content:space-between; font-size:13px; margin-bottom:5px"><span>Tvůj podíl</span><b style="color:var(--gold)">${share} %</b></div>
        <div class="progress-track" style="height:10px; margin-bottom:10px; position:relative"><div style="width:${share}%; height:100%; border-radius:5px; background:var(--gold)"></div>${c.boughtOut ? '' : `<div style="position:absolute; left:${RIVAL_CONTROL}%; top:0; bottom:0; width:2px; background:#fff"></div>`}</div>`;
    const step = c.boughtOut ? left : Math.min(left, share < RIVAL_CONTROL ? RIVAL_CONTROL - share : left);
    const steps = [...new Set([1, 5, step])].filter(n => n >= 1 && n <= step).sort((a, b) => a - b);
    const buy = steps.map(n => `<button class="btn btn-sm btn-gold" onclick="buyShares('${id}', ${n})" ${state.money >= getSharePrice(id, n) ? '' : 'disabled'}>${!c.boughtOut && share + n >= RIVAL_CONTROL ? 'PŘEVZÍT' : 'KOUPIT'} ${n} % (${kc(getSharePrice(id, n))})</button>`).join('');
    const wait = !left && share < 100 ? '<div style="font-size:12px; color:var(--text-muted)">Dnešní akcie jsou vyprodané, další budou zítra.</div>' : '';
    if (c.boughtOut) {
        const m = getRivalMachine(id);
        const text = m ? `Trasy ti vydělávají <b style="color:var(--green)">+${kc(m.inc)}/den</b>.` : 'Trasy jsou prodané.';
        const more = canBuyShares(id) && share < 100;
        return `<div style="color:var(--gold); font-weight:bold; margin:10px 0">✅ FIRMA PATŘÍ TOBĚ</div>${bar}
            <div style="font-size:12px; line-height:1.6; margin-bottom:10px">${text}${more ? ` Zbylí akcionáři mají ${100 - share} % zisku, můžeš je vyplatit.` : ''}</div>
            ${more ? `<div style="display:flex; gap:8px; flex-wrap:wrap">${buy}</div>${wait}` : ''}`;
    }
    return `${bar}
        <div style="font-size:12px; line-height:1.6; color:var(--text-muted); margin-bottom:10px">${share ? `Dividenda <b style="color:var(--green)">+${kc(getRivalDividend(id))}/den</b>. ` : ''}Od ${RIVAL_CONTROL} % je firma tvoje i s řidiči a garáží: ${getRivalGains(id)}.</div>
        <div style="display:flex; gap:8px; flex-wrap:wrap">${buy}
            ${share ? `<button class="btn btn-sm btn-dark" onclick="sellShares('${id}')">PRODAT PODÍL (${kc(getShareSale(id))})</button>` : ''}
            <button class="btn btn-sm btn-dark" onclick="sabotageCompetitor('${id}')" ${c.sabotageDay === state.day ? 'disabled' : ''}>SABOTÁŽ (${kc(getSabotageCost(id))})</button>
        </div>${wait}`;
}

function getSabotageCost(id) { return Math.max(SABOTAGE_MIN, Math.round(getRivalValue(id) * SABOTAGE_SHARE)); }
